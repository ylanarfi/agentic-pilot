#!/usr/bin/env node
// The tests a branch's changes can break, run before every push by
// .githooks/pre-push. Born of an incident (Kumo Quest, build 19): a video
// replaced in one of its two copies broke a test that compares them; the
// workstream had run only the tests of its feature, and nobody saw the red CI
// for an hour.
//
//   node scripts/pilot/related-tests.mjs [--run] [--head <sha>] [--base <ref>]
//
// Without --run it prints the plan. The changes are those of <head> (HEAD)
// since its merge base with <base> (the config's base, origin/main).
//
// The project describes its suites in scripts/pilot/related-tests.json:
// {
//   "base": "origin/main",
//   "format": ["npx", "prettier", "--check", "--ignore-unknown"],
//   "lint": ["npx", "eslint", "--no-warn-ignored"],
//   "lintWorkspaces": ["apps/mobile/", "apps/web/"],
//   "suites": [
//     { "name": "app tests", "cwd": "apps/mobile",
//       "code": ["apps/mobile/", "packages/shared/"],
//       "tests": "apps/mobile/__tests__", "pattern": "\\.test\\.tsx?$",
//       "related": ["npx", "jest", "--passWithNoTests", "--findRelatedTests"],
//       "command": ["npx", "jest"] },
//     { "name": "scripts tests", "when": ["scripts/", ".github/"],
//       "tests": "scripts", "pattern": "\\.test\\.mjs$",
//       "command": ["npm", "run", "test:scripts"] }
//   ]
// }
// A suite with `related` gets the changed code files (`code` prefixes, by
// import) plus its tests that name the path of a changed file that is not
// code (an image, a video, a design file: no import graph sees those); its
// `command`, the whole suite, when one of its code files was deleted. A
// suite with `command` runs whole when a changed file starts with one of its
// `when` prefixes, or one of its tests names a changed path.
// CI still runs everything: this only catches, before the push, what the
// changes can break.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const CODE = /\.(ts|tsx|js|jsx|mjs|cjs|json)$/;

/** The paths a test may use to name `file`: itself and its folders (2 levels or more). */
export function namesOf(file, roots = []) {
  const names = new Set([file]);
  const forms = [file];
  for (const root of roots) if (file.startsWith(root)) forms.push(file.slice(root.length));
  for (const form of forms) {
    names.add(form);
    const parts = form.split("/");
    for (let n = parts.length - 1; n >= 2; n--) names.add(parts.slice(0, n).join("/"));
  }
  for (const root of roots) names.delete(root.replace(/\/$/, ""));
  return [...names];
}

/** Whether `text` names `path` on its own, not as the end of a longer path. */
export function mentions(text, path) {
  for (let at = text.indexOf(path); at >= 0; at = text.indexOf(path, at + 1)) {
    const before = at === 0 ? "" : text[at - 1];
    const after = text[at + path.length] ?? "";
    if (!/[\w./-]/.test(before) && !/[\w-]/.test(after)) return true;
  }
  return false;
}

/** What to run: one entry per suite. `tests` maps a suite name to [{ path, text }]. */
export function plan(files, config, tests, deleted = []) {
  return config.suites.map((suite) => {
    const code = suite.code ?? [];
    const own = (tests[suite.name] ?? []).filter((test) =>
      files.some(
        (file) =>
          !(CODE.test(file) && code.some((prefix) => file.startsWith(prefix))) &&
          namesOf(file, code).some((name) => mentions(test.text, name)),
      ),
    );
    const isCode = (file) => CODE.test(file) && code.some((p) => file.startsWith(p));
    // A deleted module has no import graph left to follow: the whole suite runs.
    if (suite.related && suite.command && deleted.some(isCode)) return { suite, args: [], run: true, whole: true };
    if (suite.related) {
      const changed = files.filter((file) => isCode(file) && !deleted.includes(file));
      const args = [...new Set([...changed, ...own.map((test) => test.path)])].sort();
      return { suite, args, run: args.length > 0 };
    }
    const touched = files.some((file) => (suite.when ?? []).some((p) => file.startsWith(p)));
    return { suite, args: [], run: touched || own.length > 0 };
  });
}

function walk(dir, keep, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, keep, out);
    else if (keep(entry.name)) out.push(path);
  }
  return out;
}

function main(argv) {
  const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  const configPath = join(root, "scripts/pilot/related-tests.json");
  if (!existsSync(configPath)) {
    console.log("related-tests: no scripts/pilot/related-tests.json, nothing to run");
    return 0;
  }
  const config = JSON.parse(readFileSync(configPath, "utf8"));
  const value = (flag, fallback) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : fallback);
  const head = value("--head", "HEAD");
  const base = value("--base", config.base ?? "origin/main");
  const from = git("merge-base", base, head);
  const list = (...filter) => git("diff", "--name-only", ...filter, from, head).split("\n").filter(Boolean);
  const files = list();
  const deleted = list("--diff-filter=D");
  const tests = {};
  for (const suite of config.suites) {
    const pattern = new RegExp(suite.pattern ?? "\\.test\\.");
    tests[suite.name] = walk(join(root, suite.tests ?? "."), (name) => pattern.test(name)).map((path) => ({
      path: relative(root, path),
      text: readFileSync(path, "utf8"),
    }));
  }
  const todo = plan(files, config, tests, deleted);
  for (const item of todo) {
    console.log(`${item.run ? "run " : "skip"} ${item.suite.name}${item.args.length ? ` (${item.args.length} file(s))` : ""}`);
  }
  if (!argv.includes("--run")) return 0;
  if (git("rev-parse", head) !== git("rev-parse", "HEAD")) {
    console.log("the pushed commit is not the one checked out: nothing run");
    return 0;
  }
  const step = (label, [command, ...args], cwd = root) => {
    console.log(`\n▶ ${label}`);
    // Never the repository-local GIT_* variables a hook sets (see .githooks/pre-push).
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([name]) => !/^GIT_(DIR|WORK_TREE|INDEX_FILE|COMMON_DIR|OBJECT_DIRECTORY|PREFIX|NAMESPACE|QUARANTINE_PATH|CONFIG.*|INTERNAL_.*)$/.test(name)),
    );
    return spawnSync(command, args, { cwd, stdio: "inherit", env }).status === 0;
  };
  const failed = [];
  const present = files.filter((file) => !deleted.includes(file));
  if (config.format && present.length > 0 && !step("format", [...config.format, ...present])) failed.push("format");
  // Each workspace with its own lint config (config.lintWorkspaces, e.g. ["apps/web/"])
  // lints its files from its folder: a root config usually ignores them.
  const code = present.filter((file) => /\.(js|mjs|cjs|jsx|ts|tsx)$/.test(file));
  const groups = new Map();
  for (const file of code) {
    const ws = (config.lintWorkspaces ?? []).find((prefix) => file.startsWith(prefix));
    const cwd = ws ? ws.replace(/\/$/, "") : ".";
    groups.set(cwd, [...(groups.get(cwd) ?? []), ws ? file.slice(ws.length) : file]);
  }
  for (const [cwd, files] of config.lint ? groups : []) {
    if (!step(`lint (${cwd})`, [...config.lint, ...files], join(root, cwd))) failed.push(`lint (${cwd})`);
  }
  for (const item of todo.filter((entry) => entry.run)) {
    const command = item.suite.related && !item.whole
      ? [...item.suite.related, ...item.args.map((file) => resolve(root, file))]
      : item.suite.command;
    if (!step(item.suite.name, command, join(root, item.suite.cwd ?? "."))) failed.push(item.suite.name);
  }
  if (failed.length > 0) {
    console.error(`\n✖ push stopped: ${failed.join(", ")} failed. Fix them, then push again.`);
    return 1;
  }
  console.log("\n✔ related tests green");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
