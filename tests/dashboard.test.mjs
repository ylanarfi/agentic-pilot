// dashboard.mjs reads a version from GitHub and writes one HTML page with the
// data inlined. A fake gh serves a small milestone; the test reads the data back.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tempDir, fakeGh } from "./helpers.mjs";

const script = new URL("../plugins/pilot/skills/dashboard/scripts/dashboard.mjs", import.meta.url).pathname;
const HEAD10 = "1".repeat(40);
const HEAD11 = "2".repeat(40);

const issues = [
  { number: 1, title: "Onboarding", state: "CLOSED", labels: [], url: "u1", createdAt: "2026-12-01T00:00:00Z", closedAt: "2026-12-02T00:00:00Z" },
  { number: 2, title: "Paywall", state: "OPEN", labels: [], url: "u2", createdAt: "2026-12-01T00:00:00Z", closedAt: null },
  { number: 3, title: "Settings", state: "OPEN", labels: [], url: "u3", createdAt: "2026-12-01T00:00:00Z", closedAt: null },
];
const pr10 = { number: 10, title: "Paywall", body: "Closes #2", state: "MERGED", url: "p10", headRefOid: HEAD10, headRefName: "paywall",
  baseRefName: "release/1.2.0", mergedAt: "2026-12-03T00:00:00Z", isDraft: false, additions: 40, deletions: 2,
  statusCheckRollup: [{ conclusion: "SUCCESS", status: "COMPLETED" }] };
const pr11 = { number: 11, title: "Settings", body: "Part of #3", state: "OPEN", url: "p11", headRefOid: HEAD11, headRefName: "settings",
  baseRefName: "release/1.2.0", mergedAt: null, isDraft: false, additions: 80, deletions: 5,
  statusCheckRollup: [{ conclusion: "FAILURE", status: "COMPLETED" }, { conclusion: "SUCCESS", status: "COMPLETED" }] };
const reviews = {
  10: [],
  11: [{ id: 7, user: { login: "chatgpt-codex-connector[bot]" }, body: "P1.1 the toggle is not saved.\nVerdict: changes needed.", commit_id: HEAD11, html_url: "r11", submitted_at: "2026-12-03T00:00:00Z" }],
};
const comments = {
  10: [{ user: { login: "chatgpt-codex-connector[bot]" }, body: "Codex Review: Didn't find any major issues.\n\nReviewed commit: `1111111`", html_url: "c10", created_at: "2026-12-02T12:00:00Z" }],
  11: [],
};

const ghSource = (issueList) => `
const data = ${JSON.stringify({ issues: issueList, prs: [pr10, pr11], reviews, comments })};
const out = (v) => { console.log(JSON.stringify(v)); process.exit(0); };
const [a, b] = args;
if (a === "repo" && b === "view") out({ nameWithOwner: "owner/app", url: "https://github.com/owner/app" });
if (a === "issue" && b === "list") out(data.issues);
if (a === "pr" && b === "list") {
  const search = args[args.indexOf("--search") + 1];
  // Both searches find PR 10: the dashboard must list it once.
  out(search.startsWith("milestone:") ? [data.prs[0]] : data.prs);
}
if (a === "api") {
  let m = b.match(/pulls\\/(\\d+)\\/reviews\\/\\d+\\/comments$/);
  if (m) out([[]]);
  m = b.match(/pulls\\/(\\d+)\\/reviews$/);
  if (m) out([data.reviews[m[1]]]);
  m = b.match(/issues\\/(\\d+)\\/comments$/);
  if (m) out([data.comments[m[1]]]);
}
console.error("unexpected gh " + args.join(" ")); process.exit(99);
`;

function build(t, issueList = issues) {
  const dir = tempDir(t);
  const env = fakeGh(dir, ghSource(issueList));
  const repo = join(dir, "repo");
  spawnSync("git", ["init", "-q", repo]);
  const pilot = join(dir, "PILOT.md");
  writeFileSync(pilot, "## Workstreams\n- A · paywall · merged\n");
  const out = join(dir, "dash.html");
  const r = spawnSync(process.execPath, [script, "1.2.0", "--out", out, "--pilot", pilot], { cwd: repo, env, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const html = readFileSync(out, "utf8");
  const json = html.match(/const DATA = (.*);\n/)[1];
  return { html, data: JSON.parse(json) };
}

test("writes the version's issues, PRs and pilot notes into the page", (t) => {
  const { data } = build(t);
  assert.equal(data.version, "1.2.0");
  assert.equal(data.releaseBranch, "release/1.2.0");
  assert.deepEqual(data.issues.map((i) => i.number), [1, 2, 3]);
  assert.deepEqual(data.prs.map((p) => p.number).sort(), [10, 11], "a PR found by both searches is listed once");
  assert.match(data.pilot, /A · paywall · merged/);
  assert.ok(data.prs.every((p) => !("body" in p)), "PR bodies are not published");
});

test("an open issue closed by a merged PR into the release branch counts as delivered", (t) => {
  const { data } = build(t);
  const byNumber = Object.fromEntries(data.issues.map((i) => [i.number, i]));
  assert.equal(byNumber[2].deliveredIn.pr, 10);
  assert.equal(byNumber[3].deliveredIn, undefined, "\"Part of #3\" does not close it");
});

test("reads the Codex verdict and the checks of each PR", (t) => {
  const { data } = build(t);
  const pr = Object.fromEntries(data.prs.map((p) => [p.number, p]));
  assert.equal(pr[10].codex.verdict, "favorable");
  assert.equal(pr[10].codex.onHead, true);
  assert.equal(pr[11].codex.verdict, "changes");
  assert.equal(pr[11].codex.findings, 1);
  assert.deepEqual(pr[11].checks, { total: 2, failed: 1, pending: 0 });
});

test("escapes markup so a title cannot close the inline script", (t) => {
  const { html, data } = build(t, [{ ...issues[0], title: "</script><b>x" }, ...issues.slice(1)]);
  assert.equal(html.includes("</script><b>x"), false);
  assert.equal(data.issues[0].title, "</script><b>x");
});
