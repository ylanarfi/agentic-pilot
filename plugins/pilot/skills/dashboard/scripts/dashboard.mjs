#!/usr/bin/env node
// Build the dashboard of a version: milestone progress, workstreams from
// PILOT.md, PRs with their Codex verdict and checks, and what waits for the
// owner. Part of the "pilot" method. No dependencies: needs node and an
// authenticated gh (GH_TOKEN in CI). Run from inside the project repository.
//
//   node dashboard.mjs X.Y.Z [--out file.html] [--pilot PILOT.md] [--decisions DECISIONS.md]
//   node dashboard.mjs --site <dir>    one page per open milestone vX.Y.Z, for a static host
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i > -1 ? args[i + 1] : undefined; };
const usage = () => {
  console.error("usage: node dashboard.mjs X.Y.Z [--out file.html] | node dashboard.mjs --site <dir>");
  process.exit(2);
};

const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const gh = (...a) => JSON.parse(execFileSync("gh", a, { encoding: "utf8", maxBuffer: 64 << 20 }));
// Every page of a REST list: --paginate prints one JSON array per page, --slurp wraps them in one array.
const ghAll = (path) => gh("api", path, "--paginate", "--slurp").flat();
const repo = gh("repo", "view", "--json", "nameWithOwner,url");
const here = dirname(fileURLToPath(import.meta.url));
const template = readFileSync(join(here, "dashboard.template.html"), "utf8");
const semver = (v) => v.split(/[.-]/).slice(0, 3).map(Number);
const releaseBranch = (v) => process.env.PILOT_RELEASE_BRANCH_PREFIX ? `${process.env.PILOT_RELEASE_BRANCH_PREFIX}${v}` : `release/${v}`;
// Issue numbers a PR text closes: "Closes #12", "fixes #3, #4", "Résout #7", "(#12)" in a title.
const closingRefs = (text) => {
  const out = new Set();
  for (const m of text.matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?|r[ée]sou[dt]|ferme|corrige)\b:?\s+((?:#\d+[\s,;et&and]*)+)/gi))
    for (const n of m[1].matchAll(/#(\d+)/g)) out.add(Number(n[1]));
  return out;
};
const bySemver = (a, b) => { const x = semver(a), y = semver(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };

function collect(version, { pilot, decisions } = {}) {
  const milestone = `v${version}`;
  const versionDir = join(root, "docs", "versions", milestone);
  const issues = gh("issue", "list", "--milestone", milestone, "--state", "all", "--limit", "500",
    "--json", "number,title,state,labels,url,createdAt,closedAt");
  const prFields = "number,title,body,state,url,headRefOid,headRefName,baseRefName,mergedAt,isDraft,statusCheckRollup,additions,deletions";
  // PRs of the version: those in the milestone, plus every PR based on the release
  // branch (release/X.Y.Z), which often carry no milestone.
  const prs = [];
  for (const search of [`milestone:${milestone}`, `base:${releaseBranch(version)}`]) {
    for (const pr of gh("pr", "list", "--state", "all", "--limit", "200", "--search", search, "--json", prFields))
      if (!prs.some((p) => p.number === pr.number)) prs.push(pr);
  }

  // Latest review that looks like a Codex review, and whether it is on the head SHA.
  for (const pr of prs) {
    try {
      const reviews = ghAll(`repos/${repo.nameWithOwner}/pulls/${pr.number}/reviews`);
      const codex = reviews.filter((r) => /codex/i.test(`${r.user?.login || ""} ${r.body || ""}`)).pop();
      if (codex) {
        const body = codex.body || "";
        const verdict = /\b(favorable|favourable|approved?)\b/i.test(body.split("\n").slice(-40).join("\n"))
          && !/\bnot favorable|unfavorable|défavorable\b/i.test(body) ? "favorable" : "changes";
        // Findings: "P1.2" items in the body (Codex CLI script), or P0-P2 badges in the
        // review's inline comments (Codex in GitHub).
        let findings = (body.match(/\bP[0-2]\.\d+/g) || []).length;
        if (!findings) {
          const comments = ghAll(`repos/${repo.nameWithOwner}/pulls/${pr.number}/reviews/${codex.id}/comments`);
          findings = comments.filter((c) => /\bP[0-2] Badge\b|^\s*\**P[0-2]\b/m.test(c.body || "")).length;
        }
        pr.codex = { sha: codex.commit_id, onHead: codex.commit_id === pr.headRefOid, verdict, findings, url: codex.html_url, at: codex.submitted_at };
      }
      // Codex in GitHub answers a clean review with a PR comment, not a review:
      // "Didn't find any major issues" and "Reviewed commit: `<sha>`".
      const comments = ghAll(`repos/${repo.nameWithOwner}/issues/${pr.number}/comments`);
      const clean = comments.filter((c) => /codex/i.test(c.user?.login || "") && /didn.t find any major issues/i.test(c.body || "")).pop();
      const cleanSha = clean && (clean.body.match(/Reviewed commit:\**\s*`([0-9a-f]{7,40})`/i) || [])[1];
      if (cleanSha && (!pr.codex || clean.created_at > pr.codex.at)) {
        pr.codex = { sha: cleanSha, onHead: pr.headRefOid.startsWith(cleanSha), verdict: "favorable", findings: 0, url: clean.html_url, at: clean.created_at };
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

  // An issue is delivered when it is closed, or when a merged PR into the release branch
  // closes it ("Closes #N", "Fixes #N", "Resolves #N"). GitHub only closes issues when the
  // PR lands on the default branch, so release-branch work would otherwise stay "Todo"
  // until the release is merged back into main.
  const deliveredBy = new Map();
  for (const pr of prs) {
    if (pr.state !== "MERGED" || pr.baseRefName !== releaseBranch(version)) continue;
    for (const n of closingRefs(`${pr.title}\n${pr.body || ""}`)) if (!deliveredBy.has(n)) deliveredBy.set(n, { pr: pr.number, at: pr.mergedAt });
  }
  for (const i of issues) {
    const by = deliveredBy.get(i.number);
    if (i.state === "OPEN" && by) i.deliveredIn = by;
  }
  for (const pr of prs) delete pr.body;

  // The working copies may be named in English or in French (PILOTE.md, DECISIONS-<owner>.md).
  const read = (names, override) => {
    if (override) return existsSync(override) ? readFileSync(override, "utf8") : "";
    for (const n of names) { const p = join(versionDir, n); if (existsSync(p)) return readFileSync(p, "utf8"); }
    return "";
  };
  const decisionFiles = existsSync(versionDir) ? readdirSync(versionDir).filter((f) => /^DECISIONS-[\w-]+\.md$/i.test(f)).sort() : [];
  decisionFiles.unshift("DECISIONS.md"); // the canonical inbox wins over owner-specific files
  return {
    version, repo, generatedAt: new Date().toISOString(), releaseBranch: releaseBranch(version),
    issues, prs, pilot: read(["PILOT.md", "PILOTE.md"], pilot), decisions: read(decisionFiles, decisions),
  };
}

function write(out, data) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, template.replace("/*__DATA__*/null", () => json));
  console.log(out);
}

const site = opt("--site");
if (site) {
  // Every open milestone named vX.Y.Z, oldest version first; the oldest is also the home page.
  const milestones = ghAll(`repos/${repo.nameWithOwner}/milestones?state=open&per_page=100`);
  const versions = milestones.map((m) => m.title.match(/^v(\d+\.\d+\.\d+\S*)$/)?.[1]).filter(Boolean).sort(bySemver);
  if (!versions.length) {
    write(join(site, "index.html"), { version: null, versions, repo, generatedAt: new Date().toISOString(), issues: [], prs: [], pilot: "", decisions: "", base: "" });
  } else {
    for (const v of versions) {
      const data = { ...collect(v), versions };
      write(join(site, `v${v}`, "index.html"), { ...data, base: "../" });
      if (v === versions[0]) write(join(site, "index.html"), { ...data, base: "" });
    }
  }
  writeFileSync(join(site, ".nojekyll"), "");
} else {
  const version = (args[0] || "").replace(/^v/, "");
  if (!/^\d+\.\d+\.\d+/.test(version)) usage();
  const out = opt("--out") || join(root, "docs", "versions", `v${version}`, "dashboard.html");
  write(out, { ...collect(version, { pilot: opt("--pilot"), decisions: opt("--decisions") }), versions: [version], base: null });
}
