// merge-pr.sh is the only way the pilot merges: it must refuse every PR that
// is not open, on the expected base, at the reviewed SHA, with green checks.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tempDir, fakeGh } from "./helpers.mjs";

const script = new URL("../plugins/pilot/skills/setup/scripts/merge-pr.sh", import.meta.url).pathname;
const SHA = "a".repeat(40);
const OTHER = "b".repeat(40);

// The fake gh answers from env: PR_STATE, PR_BASE, PR_HEAD, CHECKS_EXIT, and logs merges.
const GH = `
const fs = require("node:fs");
const [a, b] = args;
if (a === "repo" && b === "view") { console.log("owner/repo"); process.exit(0); }
if (a === "pr" && b === "view") { console.log(env.PR_STATE + " " + env.PR_BASE + " " + env.PR_HEAD); process.exit(0); }
if (a === "pr" && b === "checks") process.exit(Number(env.CHECKS_EXIT));
if (a === "pr" && b === "merge") { fs.writeFileSync(env.MERGE_LOG, args.join(" ")); process.exit(0); }
console.error("unexpected gh " + args.join(" ")); process.exit(99);
`;

function run(t, cliArgs, pr = {}) {
  const dir = tempDir(t);
  const log = join(dir, "merge.log");
  const env = {
    ...fakeGh(dir, GH),
    PR_STATE: "OPEN", PR_BASE: "main", PR_HEAD: SHA, CHECKS_EXIT: "0", MERGE_LOG: log, ...pr,
  };
  const r = spawnSync("bash", [script, ...cliArgs], { env, encoding: "utf8" });
  return { status: r.status, stderr: r.stderr, merged: existsSync(log) ? readFileSync(log, "utf8") : null };
}

test("merges an open PR at the reviewed SHA with green checks, pinned to that SHA", (t) => {
  const r = run(t, ["12", SHA, "--base", "main", "--method", "squash"]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.merged, /pr merge 12 --repo owner\/repo --squash --match-head-commit a{40}/);
});

const refusals = [
  ["a short SHA", ["12", "abc1234", "--base", "main"], {}, /40-character/],
  ["a missing --base", ["12", SHA], {}, /--base is required/],
  ["an unknown merge method", ["12", SHA, "--base", "main", "--method", "rebase"], {}, /merge or squash/],
  ["a closed PR", ["12", SHA, "--base", "main"], { PR_STATE: "CLOSED" }, /not OPEN/],
  ["another base", ["12", SHA, "--base", "main"], { PR_BASE: "develop" }, /targets develop/],
  ["a head pushed after the review", ["12", SHA, "--base", "main"], { PR_HEAD: OTHER }, /not the reviewed/],
  ["failing checks", ["12", SHA, "--base", "main"], { CHECKS_EXIT: "1" }, /checks are not all green/],
  ["pending checks", ["12", SHA, "--base", "main"], { CHECKS_EXIT: "8" }, /checks are not all green/],
];

for (const [what, cliArgs, pr, message] of refusals) {
  test(`refuses ${what} and merges nothing`, (t) => {
    const r = run(t, cliArgs, pr);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, message);
    assert.equal(r.merged, null);
  });
}
