#!/usr/bin/env node
// Watches the CI of every open pull request, and of the default branch, and
// prints one line the moment a run fails. Born of an incident (Kumo Quest,
// build 19): a PR's CI failed and nobody saw it for more than an hour, the
// pilot having stopped.
//
//   node scripts/pilot/watch-prs.mjs [--once] [--every <seconds>] [--repo <owner/name>] [--branch <name>]
//
// The pilot runs it for the whole version under its Monitor tool (each line
// wakes it) and starts it again on every resume: on start it prints every PR
// whose latest run is already red, so a failure that happened while nobody
// watched is seen at once.
//
//   CI RED · #604 « title » · jobs: tests · <url>
//   CI GREEN again · #604 « title »
//   CI RED · main · <sha> · jobs: … · <url>
// --once prints the reds now and exits 1 if there is one.
//
// It reads GitHub with `gh` once a minute: no Actions minute.
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RED = new Set(["failure", "timed_out", "startup_failure"]);

/** For each head SHA, the latest run of each workflow (runs come newest first). */
export function latestBySha(runs) {
  const latest = new Map();
  for (const run of runs) {
    const byWorkflow = latest.get(run.headSha) ?? new Map();
    if (!byWorkflow.has(run.workflowName)) byWorkflow.set(run.workflowName, run);
    latest.set(run.headSha, byWorkflow);
  }
  return latest;
}

/** The events since the last look; `state` maps a target to the red run reported, updated in place. */
export function events(state, prs, runs, branch, branchSha) {
  const latest = latestBySha(runs);
  const out = [];
  const targets = [
    ...prs.map((pr) => ({ key: `#${pr.number}`, label: `#${pr.number} « ${pr.title} »`, sha: pr.headRefOid })),
    ...(branchSha ? [{ key: branch, label: `${branch} · ${branchSha.slice(0, 9)}`, sha: branchSha }] : []),
  ];
  const seen = new Set();
  for (const target of targets) {
    seen.add(target.key);
    const workflows = [...(latest.get(target.sha)?.values() ?? [])];
    const red = workflows.find((run) => run.status === "completed" && RED.has(run.conclusion));
    const allGreen =
      workflows.length > 0 &&
      workflows.every((run) => run.status === "completed" && ["success", "skipped", "neutral"].includes(run.conclusion));
    if (red) {
      if (state.get(target.key) !== red.databaseId) {
        state.set(target.key, red.databaseId);
        out.push({ kind: "red", target, run: red });
      }
    } else if (allGreen && state.has(target.key)) {
      state.delete(target.key);
      out.push({ kind: "green", target });
    }
  }
  for (const key of [...state.keys()]) if (!seen.has(key)) state.delete(key);
  return out;
}

export function line(event, jobs = []) {
  if (event.kind === "green") return `CI GREEN again · ${event.target.label}`;
  const failed = jobs.length > 0 ? ` · jobs: ${jobs.join(", ")}` : "";
  return `CI RED · ${event.target.label}${failed} · ${event.run.url}`;
}

const gh = (args) => JSON.parse(execFileSync("gh", args, { encoding: "utf8" }));

async function main(argv) {
  const value = (flag, fallback) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : fallback);
  const repoInfo = argv.includes("--repo") ? null : gh(["repo", "view", "--json", "nameWithOwner,defaultBranchRef"]);
  const repo = value("--repo", repoInfo?.nameWithOwner);
  const branch = value("--branch", repoInfo?.defaultBranchRef?.name ?? "main");
  const every = Number(value("--every", "60")) * 1000;
  const once = argv.includes("--once");
  const state = new Map();
  for (;;) {
    let found = [];
    try {
      const prs = gh(["pr", "list", "--repo", repo, "--state", "open", "--limit", "100", "--json", "number,title,headRefOid"]);
      const runs = gh(["run", "list", "--repo", repo, "--limit", "200", "--json", "databaseId,headSha,status,conclusion,url,workflowName"]);
      const branchSha = gh(["api", `repos/${repo}/commits/${branch}`, "--jq", "{sha: .sha}"]).sha;
      // A PR red for a day falls out of the last 200 runs: its head is read on its own.
      const known = new Set(runs.map((run) => run.headSha));
      for (const sha of [...prs.map((pr) => pr.headRefOid), branchSha]) {
        if (known.has(sha)) continue;
        runs.push(...gh(["run", "list", "--repo", repo, "--commit", sha, "--limit", "20", "--json", "databaseId,headSha,status,conclusion,url,workflowName"]));
      }
      found = events(state, prs, runs, branch, branchSha);
    } catch (error) {
      console.error(`watch-prs: GitHub unreadable (${String(error.message).split("\n")[0]})`);
    }
    for (const event of found) {
      let jobs = [];
      if (event.kind === "red") {
        try {
          jobs = gh(["run", "view", String(event.run.databaseId), "--repo", repo, "--json", "jobs"])
            .jobs.filter((job) => RED.has(job.conclusion))
            .map((job) => job.name);
        } catch {}
      }
      console.log(line(event, jobs));
    }
    if (once) return found.some((event) => event.kind === "red") ? 1 : 0;
    await new Promise((done) => setTimeout(done, every));
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
