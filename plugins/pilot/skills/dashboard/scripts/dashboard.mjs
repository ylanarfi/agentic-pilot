#!/usr/bin/env node
// Build a self-contained HTML dashboard of a version: milestone progress,
// workstreams from PILOT.md, PRs with their Codex verdict and checks, and what
// waits for the owner. Part of the "pilot" method. No dependencies: needs node
// and an authenticated gh. Run from inside the project repository.
//
//   node dashboard.mjs X.Y.Z [--out file.html] [--pilot PILOT.md] [--decisions DECISIONS.md]
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const version = (args[0] || "").replace(/^v/, "");
if (!/^\d+\.\d+\.\d+/.test(version)) {
  console.error("usage: node dashboard.mjs X.Y.Z [--out file.html]");
  process.exit(2);
}
const opt = (name) => { const i = args.indexOf(name); return i > -1 ? args[i + 1] : undefined; };
const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const versionDir = join(root, "docs", "versions", `v${version}`);
const out = opt("--out") || join(versionDir, "dashboard.html");

const gh = (...a) => JSON.parse(execFileSync("gh", a, { encoding: "utf8", maxBuffer: 64 << 20 }));
const repo = gh("repo", "view", "--json", "nameWithOwner,url");
const milestone = `v${version}`;

const issues = gh("issue", "list", "--milestone", milestone, "--state", "all", "--limit", "500",
  "--json", "number,title,state,labels,url,closedAt");

const prs = gh("pr", "list", "--state", "all", "--limit", "200", "--search", `milestone:${milestone}`,
  "--json", "number,title,state,url,headRefOid,headRefName,baseRefName,mergedAt,isDraft,statusCheckRollup,additions,deletions");

// Latest review that looks like a Codex review, and whether it is on the head SHA.
for (const pr of prs) {
  try {
    const reviews = gh("api", `repos/${repo.nameWithOwner}/pulls/${pr.number}/reviews`, "--paginate");
    const codex = reviews.filter((r) => /codex/i.test(r.body || "")).pop();
    if (codex) {
      const body = codex.body || "";
      const verdict = /\b(favorable|favourable|approved?)\b/i.test(body.split("\n").slice(-40).join("\n"))
        && !/\bnot favorable|unfavorable|défavorable\b/i.test(body) ? "favorable" : "changes";
      const open = (body.match(/\bP[0-2]\.\d+/g) || []).length;
      pr.codex = { sha: codex.commit_id, onHead: codex.commit_id === pr.headRefOid, verdict, findings: open, url: codex.html_url };
    }
  } catch { /* review lookup is best effort */ }
  const checks = pr.statusCheckRollup || [];
  pr.checks = {
    total: checks.length,
    failed: checks.filter((c) => ["FAILURE", "ERROR", "CANCELLED", "TIMED_OUT"].includes(c.conclusion || c.state)).length,
    pending: checks.filter((c) => !(c.conclusion || c.state) || ["PENDING", "IN_PROGRESS", "QUEUED", "EXPECTED"].includes(c.status || c.state)).length,
  };
  delete pr.statusCheckRollup;
}

const read = (f, override) => { const p = override || join(versionDir, f); return existsSync(p) ? readFileSync(p, "utf8") : ""; };
const data = {
  version, repo, generatedAt: new Date().toISOString(),
  issues, prs, pilot: read("PILOT.md", opt("--pilot")), decisions: read("DECISIONS.md", opt("--decisions")),
};

const here = dirname(fileURLToPath(import.meta.url));
const template = readFileSync(join(here, "dashboard.template.html"), "utf8");
const json = JSON.stringify(data).replace(/</g, "\\u003c");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, template.replace("/*__DATA__*/null", json));
console.log(out);
