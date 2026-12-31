import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

const hostNodeVersion = /^\s+node-version: 24\.24\.0$/m;
const hostFreeNodeVersion = /^\s+node-version: 22\.24\.0$/m;

async function readWorkflow(path) {
  return (await readFile(path, "utf8")).replace(/\r\n/g, "\n");
}

async function readOpenClawRefWorkflows() {
  return [
    await readWorkflow(".github/workflows/openclaw-ref-compat.yml"),
    await readWorkflow(".github/workflows/openclaw-ref-compat-stage.yml"),
    await readWorkflow(".github/workflows/openclaw-ref-compat-run.yml"),
  ].join("\n");
}

test("PR checks supersede only the same workflow and pull request", async () => {
  for (const file of ["check.yml", "openclaw-head-canary.yml"]) {
    const workflow = await readWorkflow(`.github/workflows/${file}`);
    const concurrency = workflow.match(/^concurrency:\n((?:  .*\n)+)/m)?.[1];

    assert.ok(concurrency, `${file} must scope concurrency at workflow level`);
    assert.equal(
      concurrency,
      "  group: ${{ github.workflow }}-${{ github.event_name == 'pull_request' && format('pr-{0}', github.event.pull_request.number) || format('run-{0}-{1}', github.run_id, github.run_attempt) }}\n" +
        "  cancel-in-progress: ${{ github.event_name == 'pull_request' }}\n",
    );
    assert.doesNotMatch(workflow.slice(workflow.indexOf("jobs:")), /\n\s+concurrency:/);
  }
});

test("cancelled checks keep existing artifacts without regenerating reports", async () => {
  const check = await readWorkflow(".github/workflows/check.yml");
  const canary = await readWorkflow(".github/workflows/openclaw-head-canary.yml");
  const stepCondition = (workflow, name) => {
    const block = workflow.match(new RegExp(`- name: ${name}\\n((?:        .*\\n)+)`))?.[1];
    assert.ok(block, `missing step: ${name}`);
    return block.match(/^        if: (.+)$/m)?.[1];
  };

  for (const [workflow, name] of [
    [check, "Write CI summary artifacts"],
    [check, "Write isolated summary"],
    [canary, "Write canary reports"],
  ]) {
    assert.equal(stepCondition(workflow, name), "always()", name);
    const block = workflow.slice(workflow.indexOf(`- name: ${name}`)).split("\n      - ")[0];
    assert.match(block, /node scripts\/write-ci-summary\.mjs --run-report/);
    assert.doesNotMatch(block, /generate-report|capture-contracts|profile-contract-runtime|check-ci-policy/);
  }
  for (const [workflow, name] of [
    [check, "Upload CI reports"], [check, "Upload isolated execution artifacts"],
    [canary, "Upload HEAD canary reports"],
  ]) assert.equal(stepCondition(workflow, name), "always()", name);
  assert.equal(stepCondition(check, "Reconcile compatibility report with runtime evidence"), "${{ !cancelled() && steps.execution.outcome == 'success' }}");
  assert.equal(stepCondition(check, "Run execution policy"), "${{ !cancelled() && steps.compatibility.outcome == 'success' }}");
  const aggregate = check.slice(check.indexOf("  default-track:"), check.indexOf("  dashboard:"));
  assert.match(aggregate, /^    if: always\(\)$/m);
  assert.match(aggregate, /test "\$\{MANIFEST_RESULT\}" = success/);
  assert.match(aggregate, /test "\$\{CONTAINER_RESULT\}" = success/);
});

function readShellStep(workflow, name) {
  const step = workflow.split("\n      - name: " + name + "\n")[1]?.split("\n      - ")[0];
  const script = step?.match(/^        run: \|\n((?:^ {10}[^\n]*(?:\n|$)|^\n)+)/m)?.[1];
  assert.ok(script, "missing shell step " + name);
  return script.replace(/^ {10}/gm, "");
}

test("Default Track classifies only a verified regular shared guide edit", async (t) => {
  const check = await readWorkflow(".github/workflows/check.yml");
  const script = readShellStep(check, "Validate an isolated shared skill guide edit");
  const guideJob = check.split("\n  guide-check:\n")[1].split(/\n  \S/)[0];
  assert.match(guideJob, /if: \$\{\{ github\.event_name == 'pull_request' && github\.event\.pull_request\.base\.ref == 'main' && github\.event\.pull_request\.user\.login != 'dependabot\[bot\]' \}\}/);
  assert.match(guideJob, /fetch-depth: 2/);
  assert.doesNotMatch(guideJob, /needs:|fixture-security/);
  assert.match(check, /guide-only: \$\{\{ steps\.guide\.outputs\.guide-only \}\}/);
  for (const job of ["manifest", "container-smoke", "changed-fixture-plan"]) {
    const jobBlock = check.split("\n  " + job + ":\n")[1].split(/\n  \S/)[0];
    assert.match(jobBlock, /^\s+needs: guide-check$/m);
    assert.match(jobBlock, /^\s+if: \$\{\{ !cancelled\(\) && needs\.guide-check\.result != 'failure' && needs\.guide-check\.outputs\.guide-only != 'true'/m);
    assert.doesNotMatch(jobBlock, /fixture-security/);
  }
  const isolatedJob = check.split("\n  changed-isolated-fixture:\n")[1].split(/\n  \S/)[0];
  assert.match(isolatedJob, /needs: changed-fixture-plan/);
  assert.match(isolatedJob, /!cancelled\(\) && needs\.changed-fixture-plan\.result == 'success' && needs\.changed-fixture-plan\.outputs\.count != '0'/);

  const cwd = await mkdtemp(path.join(tmpdir(), "crabpot-guide-scope-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const git = (args, input) => {
    const result = spawnSync("git", [
      "-c", "user.name=Crabpot Test",
      "-c", "user.email=crabpot@example.invalid",
      "-c", "commit.gpgSign=false",
      "-c", "core.hooksPath=/dev/null",
      ...args,
    ], { cwd, encoding: "utf8", input });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  const setFile = (file, content, mode = "100644") => {
    const oid = git(["hash-object", "-w", "--stdin"], content);
    git(["update-index", "--add", "--cacheinfo", mode + "," + oid + "," + file]);
  };
  const guide = ".agents/skills/AGENTS.md";
  const output = path.join(cwd, "scope-output");
  git(["init", "--quiet"]);
  git(["config", "diff.ignoreSubmodules", "all"]);
  setFile(guide, "# Original guide\n");
  setFile("README.md", "README\n");
  const fixture = git(["commit-tree", git(["write-tree"]), "-m", "Fixture pin"]);
  git(["update-index", "--add", "--cacheinfo", "160000," + fixture + ",plugins/example"]);
  const base = git(["commit-tree", git(["write-tree"]), "-m", "Base"]);

  for (const [name, edit, result, mismatch] of [
    ["guide edit", () => setFile(guide, "# Updated guide\n"), "guide"],
    ["root docs", () => setFile("AGENTS.md", "# Other guidance\n"), "full"],
    ["mixed", () => { setFile(guide, "# Updated guide\n"); setFile("README.md", "Changed\n"); }, "full"],
    ["workflow edit", () => setFile(".github/workflows/check.yml", "name: Check\n"), "full"],
    ["gitlink update", () => {
      setFile(guide, "# Updated guide\n");
      git(["update-index", "--add", "--cacheinfo", "160000," + base + ",plugins/example"]);
    }, "full"],
    ["deletion", () => git(["update-index", "--force-remove", "--", guide]), "full"],
    ["rename", () => {
      git(["update-index", "--force-remove", "--", guide]);
      setFile(".agents/skills/RULES.md", "# Original guide\n");
    }, "full"],
    ["mode change", () => setFile(guide, "# Updated guide\n", "100755"), "full"],
    ["symlink", () => setFile(guide, "../../README.md", "120000"), "full"],
    ["no change", () => {}, "full"],
    ["mismatched checkout", () => setFile(guide, "# Updated guide\n"), "full", true],
    ["bad whitespace", () => setFile(guide, "# Updated guide  \n"), "invalid"],
    ["binary guide", () => setFile(guide, "\x00\x01"), "invalid"],
    ["empty guide", () => setFile(guide, ""), "invalid"],
  ]) {
    git(["read-tree", base]);
    edit();
    const tree = git(["write-tree"]);
    const head = git(["commit-tree", tree, "-p", base, "-m", name]);
    const merge = git(["commit-tree", tree, "-p", base, "-p", head, "-m", "Merge " + name]);
    git(["update-ref", "HEAD", merge]);
    await writeFile(path.join(cwd, ".git", "shallow"), merge + "\n");
    await writeFile(output, "");
    const run = spawnSync("bash", ["-c", script], {
      cwd,
      encoding: "utf8",
      env: { ...process.env, BASE_SHA: base, HEAD_SHA: mismatch ? fixture : head, GITHUB_OUTPUT: output },
    });
    if (result === "invalid") assert.notEqual(run.status, 0, name);
    else assert.equal(run.status, 0, name + "\n" + run.stderr);
    assert.equal(await readFile(output, "utf8"), result === "guide" ? "guide-only=true\n" : "", name);
  }
});

test("required Default Track succeeds only when the selected validation succeeds", async () => {
  const check = await readWorkflow(".github/workflows/check.yml");
  const script = readShellStep(check, "Require the selected validation");
  const outcomes = {
    FIXTURE_SECURITY_RESULT: "success",
    GUIDE_RESULT: "success",
    GUIDE_ONLY: "",
    MANIFEST_RESULT: "success",
    CONTAINER_RESULT: "success",
    PLAN_RESULT: "success",
    ISOLATED_RESULT: "skipped",
  };
  const guide = {
    GUIDE_ONLY: "true",
    MANIFEST_RESULT: "skipped",
    CONTAINER_RESULT: "skipped",
    PLAN_RESULT: "skipped",
  };
  for (const [name, changes, expected] of [
    ["validated guide", guide, true],
    ["failed guide check", { ...guide, GUIDE_RESULT: "failure" }, false],
    ["missing guide check", { ...guide, GUIDE_RESULT: "skipped" }, false],
    ["unexpected lane on guide", { ...guide, PLAN_RESULT: "success" }, false],
    ["skipped full lanes without guide proof", { ...guide, GUIDE_ONLY: "" }, false],
    ["passing full suite", {}, true],
    ["passing full suite when guide check is inapplicable", { GUIDE_RESULT: "skipped" }, true],
    ["failing fixture audit with full diagnostics", { FIXTURE_SECURITY_RESULT: "failure" }, false],
    ["failed guide check cannot pass with successful fixture results", { GUIDE_RESULT: "failure" }, false],
    ["full suite with an isolated fixture", { ISOLATED_RESULT: "success" }, true],
    ["failed matrix", { MANIFEST_RESULT: "failure" }, false],
    ["failed container", { CONTAINER_RESULT: "failure" }, false],
    ["failed fixture plan", { PLAN_RESULT: "failure" }, false],
    ["failed isolated fixture", { ISOLATED_RESULT: "failure" }, false],
  ]) {
    const run = spawnSync("bash", ["-c", script], { env: { ...process.env, ...outcomes, ...changes } });
    assert.ok(Number.isInteger(run.status), String(run.error ?? run.signal));
    assert.equal(run.status === 0, expected, name);
  }
});

test("manual OpenClaw ref workflow accepts branch tag or SHA inputs", async () => {
  const workflow = await readOpenClawRefWorkflows();
  const staticBlock = workflow.slice(workflow.indexOf("  static-contract:"), workflow.indexOf("  ref-diff:"));

  assert.match(staticBlock, hostNodeVersion);
  assert.match(workflow, /openclaw_repository:/);
  assert.match(workflow, /openclaw_ref:/);
  assert.match(workflow, /base_openclaw_ref:/);
  assert.match(workflow, /head_openclaw_ref:/);
  assert.match(workflow, /TARGET_REF:/);
  assert.match(workflow, /ref: \$\{\{ env\.TARGET_REF \}\}/);
  assert.match(workflow, /strict_contract:[\s\S]*default: true/);
  assert.match(workflow, /SUITE_POLICY: \$\{\{ needs\.request\.outputs\.strict_contract == 'true' && 'release' \|\| 'dashboard' \}\}/);
  assert.match(workflow, /node scripts\/run-static-suite\.mjs --write-reports --openclaw \.\/openclaw --policy "\$\{SUITE_POLICY\}"/);
  assert.match(workflow, /--plugin-inspector-smoke/);
  assert.match(workflow, /node scripts\/check-contract-coverage\.mjs --openclaw \.\/openclaw/);
});

test("manual OpenClaw ref workflow keeps isolated fixture execution opt-in", async () => {
  const workflow = await readOpenClawRefWorkflows();
  const planBlock = workflow.slice(workflow.indexOf("  fixture-plan:"), workflow.indexOf("  isolated-fixture:"));
  const isolatedBlock = workflow.slice(workflow.indexOf("  isolated-fixture:"), workflow.indexOf("  cleanup:"));

  assert.match(planBlock, hostFreeNodeVersion);
  assert.match(isolatedBlock, hostNodeVersion);
  assert.match(workflow, /run_isolated_fixture:/);
  assert.match(workflow, /fixture:/);
  assert.match(workflow, /fixture_set:/);
  assert.match(workflow, /Resolve fixture matrix/);
  assert.match(planBlock, /node scripts\/resolve-fixture-set\.mjs[\s\S]*--materialize[\s\S]*--github-output/);
  assert.match(
    isolatedBlock,
    /Materialize fixture payload[\s\S]*CRABPOT_FIXTURE_SET: \$\{\{ matrix\.id \}\}[\s\S]*node scripts\/sync-fixtures\.mjs --materialize --openclaw \.\/openclaw[\s\S]*Validate workspace plan[\s\S]*Execute fixture lane/,
  );
  assert.match(workflow, /CRABPOT_EXECUTE_ISOLATED: "1"/);
  assert.match(workflow, /npm run workspace:execute -- --fixture/);
  assert.match(workflow, /npm run execution:report/);
});

test("manual OpenClaw ref workflow has diff and profile modes", async () => {
  const workflow = await readOpenClawRefWorkflows();
  const diffBlock = workflow.slice(workflow.indexOf("  ref-diff:"), workflow.indexOf("  fixture-plan:"));

  assert.match(diffBlock, hostNodeVersion);
  assert.match(workflow, /mode:/);
  assert.match(workflow, /Compare base and head OpenClaw refs/);
  assert.match(workflow, /node scripts\/compare-openclaw-refs\.mjs/);
  assert.match(workflow, /node scripts\/compare-runtime-profile\.mjs/);
  assert.match(workflow, /node scripts\/check-ci-policy\.mjs --run-report \$\{\{ needs\.request\.outputs\.strict_contract == 'true' && '--strict' \|\| '' \}\}/);
  assert.match(workflow, /node scripts\/write-ci-summary\.mjs/);
});

test("manual OpenClaw ref execution uses a branch-scoped cache boundary", async () => {
  const dispatch = await readWorkflow(".github/workflows/openclaw-ref-compat.yml");
  const stage = await readWorkflow(".github/workflows/openclaw-ref-compat-stage.yml");
  const run = await readWorkflow(".github/workflows/openclaw-ref-compat-run.yml");
  const check = await readWorkflow(".github/workflows/check.yml");

  assert.match(dispatch, /workflow_dispatch:/);
  assert.match(dispatch, /actions\/upload-artifact@v7/);
  assert.match(dispatch, /name: openclaw-ref-compat-request/);
  assert.doesNotMatch(dispatch, /CLAWSWEEPER_APP_PRIVATE_KEY/);
  assert.doesNotMatch(dispatch, /permission-contents: write/);
  assert.doesNotMatch(dispatch, /actions\/create-github-app-token/);
  assert.doesNotMatch(dispatch, /Checkout target OpenClaw/);
  assert.doesNotMatch(dispatch, /npm (?:run|test)/);
  assert.match(stage, /workflow_run:/);
  assert.match(stage, /workflows: \["OpenClaw Ref Compatibility"\]/);
  assert.match(stage, /github\.event\.workflow_run\.event == 'workflow_dispatch'/);
  assert.match(stage, /github\.event\.workflow_run\.head_repository\.full_name == github\.repository/);
  assert.match(stage, /gh run download "\$\{SOURCE_RUN_ID\}"/);
  assert.doesNotMatch(stage, /CLAWSWEEPER_APP_PRIVATE_KEY|create-github-app-token/);
  assert.match(stage, /stage:[\s\S]*permissions:\n      actions: write\n      contents: write/);
  assert.match(stage, /ref: \$\{\{ github\.event\.repository\.default_branch \}\}/);
  assert.match(stage, /GH_TOKEN: \$\{\{ github\.token \}\}/);
  assert.match(stage, /RUN_BRANCH: openclaw-ref-run\/\$\{\{ github\.event\.workflow_run\.id \}\}-\$\{\{ github\.event\.workflow_run\.run_attempt \}\}-\$\{\{ github\.run_attempt \}\}/);
  assert.match(stage, /gh api --method POST --include --silent "\$\{workflow\}\/dispatches" -f ref="\$\{RUN_BRANCH\}"/);
  assert.match(stage, /\.github\/openclaw-ref-request\.json/);
  assert.match(run, /push:\n\s+branches:\n\s+- "openclaw-ref-run\/\*\*"/);
  assert.match(run, /workflow_dispatch:/);
  assert.match(run, /request:\n    name: Validate compatibility request\n    if: \$\{\{ github\.ref_type == 'branch' && startsWith\(github\.ref_name, 'openclaw-ref-run\/'\) \}\}/);
  assert.match(run, /cleanup:[\s\S]*if: \$\{\{ always\(\) && github\.ref_type == 'branch' && startsWith\(github\.ref_name, 'openclaw-ref-run\/'\) \}\}/);
  assert.match(run, /name: Delete ephemeral compatibility branch/);
  assert.match(run, /permissions:\n\s+contents: write[\s\S]*RUN_BRANCH: \$\{\{ github\.ref_name \}\}/);
  assert.doesNotMatch(check, /workflow_dispatch:/);
});

test("default check workflow uploads policy and summary reports", async () => {
  const check = await readWorkflow(".github/workflows/check.yml");
  const dashboardBlock = await readWorkflow(".github/workflows/publish-dashboard.yml");
  const workflow = check + "\n" + dashboardBlock;

  assert.match(workflow, /node scripts\/run-static-suite\.mjs[\s\S]*--openclaw \.\/openclaw[\s\S]*--plugin-inspector-smoke/);
  assert.match(workflow, /node scripts\/check-ci-policy\.mjs/);
  assert.match(workflow, /node scripts\/write-ci-summary\.mjs/);
  assert.match(workflow, /node scripts\/update-track-metadata\.mjs --default-pin-openclaw \.\/openclaw/);
  assert.match(dashboardBlock, hostNodeVersion);
  assert.match(check, /if: \$\{\{ !cancelled\(\) && github\.event_name != 'pull_request'/);
  assert.match(dashboardBlock, /permissions:[\s\S]*contents: write[\s\S]*statuses: write/);
  assert.match(dashboardBlock, /pnpm --dir openclaw install --frozen-lockfile --ignore-scripts/);
  assert.match(dashboardBlock, /^          source scripts\/dashboard-profile-step\.sh$/m);
  assert.match(dashboardBlock, /node scripts\/run-static-suite\.mjs --publication-reports --openclaw \.\/openclaw/);
  assert.doesNotMatch(dashboardBlock, /^          node scripts\/(?:generate-report|capture-contracts|synthetic-probes|cold-import-readiness|workspace-plan|platform-probes)\.mjs/m);
  assert.match(dashboardBlock, /run_profile_step 180 "OpenClaw lifecycle import-loop profile failed or timed out; falling back to fixture-only import-loop profile" node scripts\/import-loop-profile\.mjs --openclaw \.\/openclaw --runs 3/);
  assert.match(dashboardBlock, /local profile_json="reports\/crabpot-import-loop-profile\.json"[\s\S]*local profile_markdown="reports\/crabpot-import-loop-profile\.md"[\s\S]*rm -f "\$\{profile_json\}" "\$\{profile_markdown\}"/);
  assert.match(dashboardBlock, /if ! run_profile_step 90 "fixture-only import-loop profile failed or timed out; continuing without refreshed import-loop metrics" node scripts\/import-loop-profile\.mjs --runs 3; then[\s\S]*rm -f "\$\{profile_json\}" "\$\{profile_markdown\}"/);
  assert.match(dashboardBlock, /run_profile_step 240 "OpenClaw runtime profile failed or timed out; falling back to fixture-only runtime profile" node scripts\/profile-contract-runtime\.mjs --openclaw \.\/openclaw --runs 3/);
  assert.match(dashboardBlock, /local profile_json="reports\/crabpot-runtime-profile\.json"[\s\S]*local profile_markdown="reports\/crabpot-runtime-profile\.md"[\s\S]*runtime_profile_refreshed=0[\s\S]*rm -f "\$\{profile_json\}" "\$\{profile_markdown\}"/);
  assert.match(dashboardBlock, /if run_profile_step 120 "fixture-only runtime profile failed or timed out; continuing without refreshed runtime metrics" node scripts\/profile-contract-runtime\.mjs --runs 3; then[\s\S]*runtime_profile_refreshed=1[\s\S]*else[\s\S]*rm -f "\$\{profile_json\}" "\$\{profile_markdown\}"/);
  assert.match(dashboardBlock, /if \[ "\$\{runtime_profile_refreshed\}" = 1 \]; then[\s\S]*node scripts\/compare-runtime-profile\.mjs[\s\S]*Runtime profile was not refreshed; skipping runtime profile diff/);
  assert.match(workflow, /--baseline-data \.crabpot\/baseline\/main-dashboard-data\.json/);
  assert.match(workflow, /node scripts\/update-readme-summary\.mjs "\$\{baseline_arg\[@\]\}"/);
  assert.match(workflow, /chore\(readme\): update crabpot dashboard \[skip ci\]/);
  assert.match(dashboardBlock, /staging_branch="dashboard-staging-\$\{GITHUB_RUN_ID\}-\$\{GITHUB_RUN_ATTEMPT\}"/);
  assert.match(dashboardBlock, /git push origin "HEAD:refs\/heads\/\$\{staging_branch\}"/);
  assert.match(dashboardBlock, /gh api --method POST "repos\/\$\{GITHUB_REPOSITORY\}\/statuses\/\$\{dashboard_sha\}"[\s\S]*context="Default Track \(pinned OpenClaw\)"/);
  assert.match(dashboardBlock, /git push origin --delete "\$\{staging_branch\}"/);
  assert.match(dashboardBlock, /git push origin "HEAD:refs\/heads\/\$\{DASHBOARD_TARGET_BRANCH\}"/);
  assert.match(workflow, /Skipped stale dashboard push/);
  assert.match(workflow, /actions\/upload-artifact@v7/);
});

test("default check workflow retests plugin submodule gitlink changes", async () => {
  const workflow = await readWorkflow(".github/workflows/check.yml");
  const triggerBlock = workflow.slice(workflow.indexOf("on:"), workflow.indexOf("permissions:"));

  assert.match(triggerBlock, /pull_request:/);
  assert.match(triggerBlock, /push:\n\s+branches: \[main, crab-beta, crab-development\]/);
  assert.match(workflow, /submodules: recursive/);
  assert.doesNotMatch(triggerBlock, /paths:/);
  assert.doesNotMatch(triggerBlock, /paths-ignore:/);
  assert.match(workflow, /plugins\/\*\* must retest/);
});

test("track dashboard workflow refreshes branch dashboards by OpenClaw track", async () => {
  const workflow = await readWorkflow(".github/workflows/track-dashboard.yml");

  assert.match(workflow, hostNodeVersion);
  assert.doesNotMatch(workflow, /node-version:\s+22(?:\.|$)/m);
  assert.match(workflow, /schedule:/);
  assert.match(workflow, /cron: "7,22,37,52 \* \* \* \*"/);
  assert.ok(workflow.includes("format('crabpot-track-dashboard-{0}-{1}-{2}', github.event_name == 'workflow_dispatch' && 'manual' || 'schedule', github.event_name == 'workflow_dispatch' && inputs.track || matrix.track, matrix.track)"));
  assert.doesNotMatch(workflow, /inputs\.track == 'all' && matrix\.track \|\| inputs\.track/);
  assert.match(workflow, /cancel-in-progress: \$\{\{ matrix\.branch != 'main' && github\.event_name == 'workflow_dispatch' \}\}/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /track:/);
  assert.match(workflow, /branch: crab-beta/);
  assert.match(workflow, /branch: crab-development/);
  assert.match(workflow, /fixture_set: openclaw-beta/);
  assert.match(workflow, /track: latest[\s\S]*plugin_track: latest/);
  assert.match(workflow, /track: beta[\s\S]*plugin_track: beta/);
  assert.match(workflow, /plugin_track: source-pack/);
  assert.match(workflow, /ref: main/);
  assert.match(workflow, /node scripts\/resolve-openclaw-track\.mjs --track "\$\{\{ matrix\.track \}\}" --github-output/);
  assert.match(workflow, /ref: \$\{\{ steps\.openclaw-track\.outputs\.ref \}\}/);
  assert.match(workflow, /node scripts\/run-static-suite\.mjs[\s\S]*--openclaw \.\/openclaw[\s\S]*--plugin-inspector-smoke/);
  assert.match(workflow, /CRABPOT_FIXTURE_SET: \$\{\{ matrix\.fixture_set \}\}/);
  assert.match(workflow, /CRABPOT_PLUGIN_TRACK: \$\{\{ matrix\.plugin_track \}\}/);
  assert.match(workflow, /CRABPOT_WORKSPACE_STEP_TIMEOUT_MS: "300000"/);
  assert.match(workflow, /corepack prepare "\$\(node -p "require\('\.\/openclaw\/package\.json'\)\.packageManager\.split\('\+'\)\[0\]"\)" --activate/);
  assert.match(workflow, /pnpm --dir openclaw install --frozen-lockfile --ignore-scripts/);
  assert.match(workflow, /execution_fixture_set="all"/);
  assert.match(workflow, /rm -rf reports[\s\S]*mkdir -p reports[\s\S]*execution_fixture_set/);
  assert.match(workflow, /node scripts\/execute-workspace-plan\.mjs --fixture-set "\$\{execution_fixture_set\}" --openclaw \.\/openclaw --continue-on-error/);
  assert.match(workflow, /node scripts\/summarize-execution-results\.mjs --write/);
  assert.match(workflow, /execution_results_args=\(--execution-results reports\/crabpot-execution-results\.json\)/);
  assert.match(workflow, /node scripts\/generate-report\.mjs --openclaw \.\/openclaw "\$\{execution_results_args\[@\]\}"/);
  assert.match(workflow, /^          source scripts\/dashboard-profile-step\.sh$/m);
  assert.match(workflow, /run_openclaw_import_loop_profile\(\)/);
  assert.match(workflow, /run_profile_step 180 "OpenClaw lifecycle import-loop profile failed or timed out; falling back to fixture-only import-loop profile" node scripts\/import-loop-profile\.mjs --openclaw \.\/openclaw --runs 3/);
  assert.match(workflow, /run_profile_step 90 "fixture-only import-loop profile failed or timed out; continuing without refreshed import-loop metrics" node scripts\/import-loop-profile\.mjs --runs 3 \|\| true/);
  assert.match(workflow, /run_openclaw_runtime_profile\(\)/);
  assert.match(workflow, /run_profile_step 240 "OpenClaw runtime profile failed or timed out; falling back to fixture-only runtime profile" node scripts\/profile-contract-runtime\.mjs --openclaw \.\/openclaw --runs 3/);
  assert.match(workflow, /run_profile_step 120 "fixture-only runtime profile failed or timed out; continuing without refreshed runtime metrics" node scripts\/profile-contract-runtime\.mjs --runs 3 \|\| true/);
  assert.match(workflow, /if \[ -f reports\/crabpot-runtime-profile\.json \]; then[\s\S]*node scripts\/compare-runtime-profile\.mjs[\s\S]*Runtime profile was not refreshed; skipping runtime profile diff/);
  assert.match(
    workflow,
    /node scripts\/update-track-metadata\.mjs --track "\$\{\{ matrix\.track \}\}" --openclaw \.\/openclaw/,
  );
  assert.match(workflow, /origin\/main:reports\/crabpot-dashboard-data\.json/);
  assert.match(workflow, /baseline_args=\(\)/);
  assert.match(workflow, /node scripts\/update-readme-summary\.mjs "\$\{baseline_args\[@\]\}"/);
  assert.match(workflow, /node scripts\/publish-dashboard\.mjs publish/);
  assert.match(workflow, /git fetch --no-tags --depth=1 origin "\+refs\/heads\/\$\{\{ matrix\.branch \}\}:refs\/remotes\/origin\/\$\{\{ matrix\.branch \}\}"/);
  assert.match(workflow, /lease="\$\(git rev-parse "refs\/remotes\/origin\/\$\{\{ matrix\.branch \}\}"\)"/);
  assert.match(workflow, /git push --force-with-lease="refs\/heads\/\$\{\{ matrix\.branch \}\}:\$\{lease\}" origin HEAD:\$\{\{ matrix\.branch \}\}/);
  assert.match(workflow, /always\(\) && !cancelled\(\) && steps\.select\.outputs\.run == 'true'/);
});

test("default check workflow runs OS and container static lanes", async () => {
  const workflow = await readWorkflow(".github/workflows/check.yml");
  const securityBlock = workflow.slice(workflow.indexOf("  fixture-security:"), workflow.indexOf("  manifest:"));
  const manifestBlock = workflow.slice(workflow.indexOf("  manifest:"), workflow.indexOf("  container-smoke:"));

  assert.match(securityBlock, hostFreeNodeVersion);
  assert.match(manifestBlock, hostNodeVersion);
  assert.match(workflow, /fixture-security:/);
  assert.match(workflow, /id: scope/);
  assert.match(workflow, /steps\.scope\.outputs\.audit == 'true'/);
  assert.match(workflow, /while IFS= read -r changed_path/);
  assert.match(workflow, /plugins\/\[\^\/\]\+\/package\(-lock\)\?\\\.json\$/);
  assert.doesNotMatch(workflow, /git diff[^\n]*\|[^\n]*grep/);
  assert.match(workflow, /npm run check:fixture-security/);
  assert.match(workflow, /FIXTURE_SECURITY_RESULT: \$\{\{ needs\.fixture-security\.result \}\}/);
  assert.match(workflow, /test "\$\{FIXTURE_SECURITY_RESULT\}" = success/);
  assert.match(workflow, /name: Default Track \/ Static checks \(\$\{\{ matrix\.os \}\}\)/);
  // TEMP: macOS lane disabled (org xcode-27 pool starvation); restore with the workflow.
  assert.match(workflow, /os: \[ubuntu-latest, windows-latest\]/);
  assert.match(workflow, /container-smoke:/);
  assert.match(workflow, /^\s+image: node:24\.24\.0-bookworm$/m);
  assert.match(workflow, /node scripts\/openclaw-pin\.mjs --github-output/);
  assert.doesNotMatch(workflow, /node scripts\/resolve-openclaw-track\.mjs --github-output/);
  assert.doesNotMatch(workflow, /node scripts\/update-track-metadata\.mjs\n/);
  assert.match(workflow, /node scripts\/run-static-suite\.mjs[\s\S]*--openclaw \.\/openclaw[\s\S]*--plugin-inspector-smoke/);
  assert.match(workflow, /--plugin-track "\$\{plugin_track\}"/);
  assert.match(workflow, /--fixture-set openclaw-beta --plugin-track source-pack/);
  assert.match(workflow, /crabpot-default-track-reports-\$\{\{ matrix\.os \}\}/);
  assert.match(workflow, /name: Default Track \(pinned OpenClaw\)/);
  assert.match(workflow, /needs: \[fixture-security, guide-check, manifest, container-smoke, changed-fixture-plan, changed-isolated-fixture\]/);
});

test("fixture security runs on relevant changes and a daily schedule", async () => {
  const workflow = await readWorkflow(".github/workflows/fixture-security.yml");

  assert.match(workflow, /schedule:/);
  assert.match(workflow, /cron: "17 5 \* \* \*"/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /name: Audit committed fixture locks/);
  assert.match(workflow, /npm run check:fixture-security/);
});

test("HEAD canary is advisory, runs the Default Track suite on main, and uploads reports", async () => {
  const workflow = await readWorkflow(".github/workflows/openclaw-head-canary.yml");

  assert.match(workflow, /name: OpenClaw HEAD Canary \(Advisory\)/);
  assert.match(workflow, /name: HEAD Canary \/ Resolve OpenClaw HEAD/);
  assert.match(workflow, /sha: \$\{\{ steps\.openclaw-head\.outputs\.sha \}\}/);
  assert.match(workflow, /name: HEAD Canary \(advisory, \$\{\{ matrix\.os \}\}\)/);
  assert.match(workflow, /needs: resolve-head/);
  assert.match(workflow, /continue-on-error: true/);
  const resolve = workflow.slice(workflow.indexOf("  resolve-head:"), workflow.indexOf("  head-canary:"));
  assert.match(resolve, /git ls-remote --exit-code --refs https:\/\/github\.com\/openclaw\/openclaw\.git refs\/heads\/main/);
  assert.doesNotMatch(resolve, /actions\/checkout/);
  assert.match(workflow, /repository: openclaw\/openclaw\n\s+ref: \$\{\{ needs\.resolve-head\.outputs\.sha \}\}/);
  assert.match(workflow, /pnpm --dir openclaw install --frozen-lockfile --ignore-scripts/);
  assert.match(workflow, /Check npm latest metadata[\s\S]*continue-on-error: true[\s\S]*node scripts\/resolve-openclaw-track\.mjs --track latest --warn-missing-tag/);
  assert.match(workflow, /Run Default Track suite against HEAD/);
  assert.match(workflow, /--openclaw-track latest/);
  assert.match(workflow, /--plugin-track latest/);
  assert.match(workflow, /id: lifecycle[\s\S]*timeout-minutes: 10[\s\S]*ci-report-handoff\.mjs run lifecycle/);
  assert.match(workflow, /node scripts\/import-loop-profile\.mjs --openclaw \.\/openclaw --runs 3/);
  assert.match(workflow, /ci-report-handoff\.mjs run comparison node scripts\/compare-runtime-profile\.mjs/);
  assert.match(workflow, /Upload HEAD canary reports/);
  assert.match(workflow, /crabpot-openclaw-head-canary-\$\{\{ matrix\.os \}\}/);
});

test("HEAD canary resolver retries transport failures and publishes only a valid main SHA", async (t) => {
  const workflow = await readWorkflow(".github/workflows/openclaw-head-canary.yml");
  const resolver = workflow.split("- name: Record OpenClaw HEAD revision")[1].split("\n  head-canary:")[0];
  const script = resolver.split("        run: |\n")[1].replace(/^          /gm, "");
  const dir = await mkdtemp(path.join(tmpdir(), "crabpot-canary-ref-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const outputPath = path.join(dir, "github-output");
  const sha = "a".repeat(40);
  const ref = `${sha}\trefs/heads/main`;
  const stub = `
    git() {
      echo lookup >&2
      [[ "$GIT_TERMINAL_PROMPT" == 0 ]] || return 99
      local status
      read -r status || return 99
      printf '%s\\n' "$REF_LINE"
      return "$status"
    }
    sleep() { echo pause >&2; }
  `;
  for (const [name, replies, line, expectedStatus] of [
    ["valid main", [0], ref, 0],
    ["transient then success", [128, 0], ref, 0],
    ["third attempt succeeds", [1, 128, 0], ref, 0],
    ["repeated transport failure", [128, 128, 128], ref, 128],
    ["missing ref", [2], "", 2],
    ["unexpected Git error", [129], ref, 129],
    ["empty success", [0], "", 1],
    ["wrong ref", [0], ref.replace("main", "other"), 1],
    ["malformed SHA", [0], ref.slice(1), 1],
    ["ambiguous response", [0], [ref, ref].join("\n"), 1],
  ]) {
    await t.test(name, async () => {
      await writeFile(outputPath, "");
      const result = spawnSync(process.platform === "win32" ? "bash" : "/bin/bash", ["-c", stub + script], {
        env: { PATH: process.env.PATH, GITHUB_OUTPUT: outputPath, REF_LINE: line },
        input: replies.join("\n") + "\n",
        encoding: "utf8",
        timeout: 10_000,
      });
      assert.ifError(result.error);
      assert.equal(result.status, expectedStatus, result.stderr);
      assert.equal((result.stderr.match(/^lookup$/gm) ?? []).length, replies.length);
      assert.equal((result.stderr.match(/^pause$/gm) ?? []).length, replies.length - 1);
      assert.equal(await readFile(outputPath, "utf8"), expectedStatus === 0 ? `sha=${sha}\n` : "");
    });
  }
});

test("frozen remediation comparisons require manual opt-in and preserve failing verdicts", async () => {
  const workflow = await readWorkflow(".github/workflows/openclaw-head-canary.yml");
  const block = workflow.slice(workflow.indexOf("  remediation-regression:"));
  assert.match(workflow, /remediation_regression:[\s\S]*type: boolean[\s\S]*default: false/);
  assert.match(workflow, /resolve-head:\n    if: \$\{\{ !inputs\.remediation_regression \}\}/);
  assert.match(workflow, /remediation_tls_only:[\s\S]*type: boolean[\s\S]*default: false/);
  assert.match(block, /if: \$\{\{ github\.event_name == 'workflow_dispatch' && inputs\.remediation_regression && !inputs\.remediation_tls_only \}\}/);
  assert.doesNotMatch(block, /continue-on-error:/);
  assert.match(block, /if: always\(\)/);
});

test("scheduled Default Track pin age gate enforces the 14-day SLA", async () => {
  const workflow = await readWorkflow(".github/workflows/openclaw-pin-age.yml");

  assert.match(workflow, /schedule:/);
  assert.match(workflow, /name: Default Track pin age \(14-day SLA\)/);
  assert.match(workflow, /node scripts\/openclaw-pin\.mjs --check-age --max-age-days 14/);
});

test("default check workflow resolves changed submodules into an isolated fixture matrix", async () => {
  const workflow = await readWorkflow(".github/workflows/check.yml");
  const planBlock = workflow.slice(workflow.indexOf("  changed-fixture-plan:"), workflow.indexOf("  changed-isolated-fixture:"));
  const isolatedBlock = workflow.slice(workflow.indexOf("  changed-isolated-fixture:"), workflow.indexOf("  default-track:"));

  assert.match(planBlock, hostFreeNodeVersion);
  assert.match(isolatedBlock, hostNodeVersion);
  assert.match(workflow, /changed-fixture-plan:/);
  assert.match(workflow, /set -euo pipefail/);
  assert.match(workflow, /git fetch --no-tags --depth=1 origin "\$\{refs\[@\]\}"/);
  assert.doesNotMatch(workflow, /git fetch --no-tags --depth=1 origin "\$base" "\$head" \|\| true/);
  assert.match(workflow, /--fixture-set changed-submodules/);
  assert.match(workflow, /--base-ref "\$\{\{ steps\.refs\.outputs\.base \}\}"/);
  assert.match(workflow, /changed-isolated-fixture:/);
  assert.match(workflow, /matrix: \$\{\{ fromJson\(needs\.changed-fixture-plan\.outputs\.matrix\) \}\}/);
  assert.match(
    workflow,
    /Materialize fixture payload[\s\S]*CRABPOT_FIXTURE_SET: \$\{\{ matrix\.id \}\}[\s\S]*CRABPOT_PLUGIN_TRACK: \$\{\{ steps\.openclaw-track\.outputs\.track == 'development' && 'source-pack' \|\| steps\.openclaw-track\.outputs\.track \}\}[\s\S]*node scripts\/sync-fixtures\.mjs --materialize --openclaw \.\/openclaw/,
  );
  assert.match(workflow, /npm run workspace:execute -- --fixture "\$\{\{ matrix\.id \}\}" --allow-empty/);
  assert.match(workflow, /node scripts\/generate-report\.mjs --openclaw \.\/openclaw --execution-results reports\/crabpot-execution-results\.json --fixture-set "\$\{\{ matrix\.id \}\}"/);
  assert.match(workflow, /Fail if isolated policy failed/);
  assert.match(workflow, /steps\.policy\.outcome != 'success'/);
  assert.doesNotMatch(workflow, /steps\.execute\.outcome == 'failure' \|\| steps\.policy\.outcome != 'success'/);
});

test("normal pushes and bot merges publish reports from the verified commit", async () => {
  const workflow = await readWorkflow(".github/workflows/dependabot-auto-merge.yml");
  const check = await readWorkflow(".github/workflows/check.yml");
  const dashboard = await readWorkflow(".github/workflows/publish-dashboard.yml");

  for (const caller of [workflow, check]) {
    assert.match(caller, /uses: \.\/\.github\/workflows\/publish-dashboard\.yml/);
  }
  assert.match(check, /needs: \[default-track\]/);
  assert.ok(workflow.includes("if: ${{ needs.merge.outputs.merged-sha != '' }}"));
  assert.ok(workflow.includes("source-sha: ${{ needs.merge.outputs.merged-sha }}"));
  assert.ok(workflow.includes("target-branch: ${{ needs.merge.outputs.base-ref }}"));
  assert.match(dashboard, /workflow_call:/);
  assert.doesNotMatch(dashboard, /workflow_dispatch:|schedule:|github\.actor|npm publish|gh release/);
  assert.match(dashboard, /ref: \$\{\{ inputs\.source-sha \}\}/);
  assert.match(workflow, /gh pr merge "\$PR_NUMBER" --repo "\$GITHUB_REPOSITORY" --squash --delete-branch --match-head-commit "\$PR_HEAD_SHA"/);
  assert.doesNotMatch(workflow, /actions\/checkout|npm |git (?:merge|commit|push|add|config)|--admin|--auto/);
});

test("Dependabot reuses the read-only Default Track and its installed-host proof", async () => {
  const workflow = await readWorkflow(".github/workflows/check.yml");
  const manifest = workflow.slice(workflow.indexOf("  manifest:"), workflow.indexOf("  container-smoke:"));
  assert.match(workflow, /^permissions:\n  contents: read$/m);
  assert.match(manifest, /Install pinned OpenClaw lifecycle dependencies/);
  assert.match(manifest, /github\.event\.pull_request\.user\.login == 'dependabot\[bot\]'/);
  assert.match(manifest, /github\.event\.pull_request\.head\.repo\.full_name == github\.repository/);
  assert.match(manifest, /pnpm --dir openclaw install --frozen-lockfile --ignore-scripts/);
  assert.ok(manifest.indexOf("Install pinned OpenClaw lifecycle dependencies") < manifest.indexOf("node scripts/run-static-suite.mjs"));
});

test("the Dependabot completion workflow merges only verified current heads", async (t) => {
  const jq = spawnSync("jq", ["--version"], { encoding: "utf8" });
  if (jq.error?.code === "ENOENT") {
    t.skip("GitHub Actions runner jq is unavailable locally");
    return;
  }
  assert.ifError(jq.error);
  assert.equal(jq.status, 0, jq.stderr);

  const workflow = await readWorkflow(".github/workflows/dependabot-auto-merge.yml");
  const check = await readWorkflow(".github/workflows/check.yml");
  assert.ok(check.includes("Dependabot target ${{ github.event.pull_request.base.ref }} @ ${{ github.event.pull_request.base.sha }}"));
  assert.match(workflow, /workflow_run:\n    workflows: \[Check, CodeQL\]/);
  assert.match(workflow, /github\.event\.workflow_run\.pull_requests\[0\]\.base\.ref == github\.event\.repository\.default_branch/);
  assert.ok(workflow.includes("group: crabpot-dependabot-automerge-${{ github.event.workflow_run.pull_requests[0].base.ref || github.run_id }}"));
  assert.match(check, /pull_request:\n    types: \[opened, synchronize, reopened, ready_for_review\]/);
  const codeqlWorkflow = await readWorkflow(".github/workflows/codeql.yml");
  assert.match(codeqlWorkflow, /pull_request:\n    branches: \[main\]\n    types: \[opened, synchronize, reopened, ready_for_review\]/);
  assert.doesNotMatch(workflow, /pull_request_target:/);
  assert.ok(workflow.includes("PR_HEAD_SHA: ${{ github.event.workflow_run.head_sha }}"));
  assert.match(workflow, /^  queue: max$/m);
  const script = workflow.split("- name: Merge Dependabot PR")[1]
    .split("        run: |\n")[1].split("\n  dashboard:")[0].replace(/^          /gm, "");
  const stub = [
    "sleep() { :; }",
    "gh() {",
    '  if [[ "$1 $2" == "pr merge" ]]; then printf "MERGE %s\\n" "$*"; touch "$GITHUB_OUTPUT.merged";',
    '  elif [[ "$1 $2" == "pr view" ]]; then',
    '    count=0; if [[ -f "$GITHUB_OUTPUT.checked" ]]; then read -r count < "$GITHUB_OUTPUT.checked"; fi;',
    '    printf "%s\\n" "$((count + 1))" > "$GITHUB_OUTPUT.checked";',
    '    if [[ -n "${CHECK_STATE_FIRST:-}" ]] && (( count < ${CHECK_STATE_FIRST_POLLS:-1} )); then',
    '      printf "%s\\n" "$CHECK_STATE_FIRST"; else printf "%s\\n" "$CHECK_STATE"; fi;',
    '  elif [[ "$2" == */files ]]; then printf "%s\\n" "$FILES";',
    '  elif [[ "$2" == */check-runs\\?* ]]; then printf "%s\\n" "$SCAN";',
    '  elif [[ "$2" == */jobs\\?* ]]; then',
    '    if [[ -n "${JOBS_FIRST:-}" && ! -f "$GITHUB_OUTPUT.checked" ]]; then',
    '      printf "%s\\n" "$JOBS_FIRST"; else printf "%s\\n" "$JOBS"; fi;',
    '  elif [[ "$2" == --method ]]; then printf "%s\\n" "$CHECK_RUNS";',
    '  elif [[ "$2" == */git/ref/heads/* ]]; then printf "%s\\n" "$BASE_SHA";',
    '  elif [[ "$2" == */git/commits/"$PR_HEAD_SHA" ]]; then printf "%s\\n" "$HEAD_TREE";',
    '  elif [[ "$2" == */git/commits/* ]]; then printf "%s\\n" "$MERGE_TREE";',
    '  elif [[ "${4:-}" == .base.ref ]]; then printf "%s\\n" "$LIVE_BASE_REF";',
    '  elif [[ "${4:-}" == ".merge_commit_sha // empty" ]]; then printf "%s\\n" "$MERGE_REF_SHA";',
    '  elif [[ "${4:-}" == .merge_commit_sha ]]; then printf "%s\\n" "$LIVE_MERGE_REF_SHA";',
    '  elif [[ -f "$GITHUB_OUTPUT.merged" ]]; then printf "%s\\n" "$MERGED";',
    '  else printf "%s\\n" "$PR"; fi;',
    "};\n",
  ].join("\n");
  const sha = "a".repeat(40);
  const mergeSha = "b".repeat(40);
  const baseSha = "d".repeat(40);
  const mergeRefSha = "f".repeat(40);
  const repo = "openclaw/crabpot";
  const pr = { state: "open", draft: false, user: { login: "dependabot[bot]" }, head: { sha, repo: { full_name: repo } }, base: { ref: "main", repo: { full_name: repo } }, merge_commit_sha: mergeRefSha };
  const runRecord = { id: 100, head_sha: sha, head_repository: { full_name: repo }, event: "pull_request", status: "completed", conclusion: "success", pull_requests: [{ number: 123, base: { ref: "main" } }] };
  const checkRuns = (...records) => JSON.stringify([{ workflow_runs: records }]);
  const steps = [{ name: "Dependabot target main @ " + baseSha, conclusion: "success" }];
  const jobs = { jobs: [{ name: "Default Track (pinned OpenClaw)", head_sha: sha, status: "completed", conclusion: "success", steps }] };
  const codeql = ["Analyze (actions)", "Analyze (javascript-typescript)"].map((name) => ({
    __typename: "CheckRun", name, workflowName: "CodeQL", status: "COMPLETED", conclusion: "SUCCESS",
  }));
  const state = { headRefOid: sha, mergeable: "MERGEABLE", mergeStateStatus: "CLEAN", statusCheckRollup: codeql };
  const codeqlVerdict = { head_sha: sha, name: "CodeQL", app: { slug: "github-advanced-security" }, conclusion: "success" };
  const scan = (...checks) => JSON.stringify({ check_runs: checks });
  const dir = await mkdtemp(path.join(tmpdir(), "crabpot-merge-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const scriptFile = "merge-dependabot-pr.sh";
  await writeFile(path.join(dir, scriptFile), stub + script);
  let runs = 0;
  const run = async (name, override = {}) => {
    const output = "github-output-" + ++runs;
    await writeFile(path.join(dir, output), "");
    const start = performance.now();
    const result = spawnSync(process.platform === "win32" ? "bash" : "/bin/bash", [scriptFile], {
      cwd: dir,
      encoding: "utf8",
      timeout: 10_000,
      env: {
        PATH: process.env.PATH, GITHUB_OUTPUT: output, GITHUB_REPOSITORY: repo,
        PR_NUMBER: "123", PR_HEAD_SHA: sha, PR_BASE_REF: "main",
        PR: JSON.stringify(pr), BASE_SHA: baseSha, LIVE_BASE_REF: "main",
        HEAD_TREE: baseSha, MERGE_TREE: baseSha, MERGE_REF_SHA: mergeRefSha, LIVE_MERGE_REF_SHA: mergeRefSha,
        FILES: "plugins/example/package-lock.json", CHECK_RUNS: checkRuns(runRecord),
        JOBS: JSON.stringify(jobs),
        SCAN: scan(codeqlVerdict),
        CHECK_STATE: JSON.stringify(state), MERGED: JSON.stringify({ merged: true, merge_commit_sha: mergeSha, base: { ref: "main" } }),
        ...override,
      },
    });
    if (result.error) {
      const elapsed = Math.round(performance.now() - start);
      throw new Error(name + " failed after " + elapsed + "ms", { cause: result.error });
    }
    return { ...result, output: await readFile(path.join(dir, output), "utf8") };
  };

  for (const [name, override] of [
    ["head moved", { PR: JSON.stringify({ ...pr, head: { ...pr.head, sha: "c".repeat(40) } }) }],
    ["different author", { PR: JSON.stringify({ ...pr, user: { login: "another-user" } }) }],
    ["different target", { PR_BASE_REF: "crab-beta" }],
    ["missing Check run", { CHECK_RUNS: checkRuns() }],
    ["failed latest Check run", { CHECK_RUNS: checkRuns({ ...runRecord, conclusion: "failure" }, runRecord) }],
    ["Check run on another head", { CHECK_RUNS: checkRuns({ ...runRecord, head_sha: "c".repeat(40) }) }],
    ["missing jobs", { JOBS: JSON.stringify({ jobs: [] }) }],
    ["Default Track on another target", { JOBS: JSON.stringify({ jobs: jobs.jobs.map((job) => ({ ...job, steps: [{ ...steps[0], name: "Dependabot target crab-beta @ " + baseSha }] })) }) }],
    ["base moved", { BASE_SHA: "e".repeat(40) }],
    ["target moved", { LIVE_BASE_REF: "crab-beta" }],
    ["missing CodeQL verdict", { SCAN: scan() }],
    ["failed CodeQL verdict", { SCAN: scan({ ...codeqlVerdict, conclusion: "failure" }) }],
    ["CodeQL verdict from another app", { SCAN: scan({ ...codeqlVerdict, app: { slug: "github-actions" } }) }],
    ["pending merge CodeQL verdict", { SCAN: scan({ ...codeqlVerdict, head_sha: mergeRefSha, conclusion: null }, codeqlVerdict) }],
    ["different merge tree", { MERGE_TREE: mergeSha }],
    ["merge ref moved", { LIVE_MERGE_REF_SHA: mergeSha }],
    ["incomplete CodeQL checks", { CHECK_STATE: JSON.stringify({ ...state, statusCheckRollup: codeql.slice(0, 1) }) }],
    ["head behind base", { CHECK_STATE: JSON.stringify({ ...state, mergeStateStatus: "BEHIND" }) }],
    ["failed check", { CHECK_STATE: JSON.stringify({ ...state, statusCheckRollup: [{ __typename: "CheckRun", status: "COMPLETED", conclusion: "FAILURE" }] }) }],
    ["running check", { CHECK_STATE: JSON.stringify({ ...state, statusCheckRollup: [{ __typename: "CheckRun", status: "IN_PROGRESS" }] }) }],
  ]) {
    const skipped = await run(name, override);
    assert.equal(skipped.status, 0, skipped.stderr);
    assert.doesNotMatch(skipped.stdout + skipped.output, /MERGE |merged-sha=/);
  }
  const prohibited = await run("prohibited workflow edit", { FILES: ".github/workflows/check.yml" });
  assert.equal(prohibited.status, 1);
  assert.doesNotMatch(prohibited.stdout + prohibited.output, /MERGE |merged-sha=/);

  const merged = await run("verified current head");
  assert.equal(merged.status, 0, merged.stderr);
  assert.ok(merged.stdout.includes("--match-head-commit " + sha));
  assert.equal(merged.output, "merged-sha=" + mergeSha + "\nbase-ref=main\n");

  const mergedRefScan = await run("verified merge ref", {
    MERGE_TREE: mergeSha,
    SCAN: scan({ ...codeqlVerdict, head_sha: mergeRefSha }),
  });
  assert.equal(mergedRefScan.status, 0, mergedRefScan.stderr);
  assert.equal(mergedRefScan.output, merged.output);

  const otherTarget = await run("irrelevant Check runs", {
    CHECK_RUNS: checkRuns(
      { ...runRecord, id: 102, pull_requests: [{ number: 123, base: { ref: "crab-beta" } }] },
      { ...runRecord, id: 101, pull_requests: [{ number: 124, base: { ref: "main" } }] },
      runRecord,
    ),
  });
  assert.equal(otherTarget.status, 0, otherTarget.stderr);
  assert.equal(otherTarget.output, merged.output);

  const reconciled = await run("mergeability reconciles", {
    CHECK_STATE_FIRST: JSON.stringify({ ...state, mergeable: "UNKNOWN", mergeStateStatus: "UNKNOWN" }),
  });
  assert.equal(reconciled.status, 0, reconciled.stderr);
  assert.equal(reconciled.output, merged.output);

  const delayedStatus = await run("pending status resolves", {
    CHECK_STATE_FIRST: JSON.stringify({ ...state, statusCheckRollup: [
      ...state.statusCheckRollup,
      { __typename: "StatusContext", state: "PENDING" },
    ] }),
    CHECK_STATE_FIRST_POLLS: "7",
  });
  assert.equal(delayedStatus.status, 0, delayedStatus.stderr);
  assert.equal(delayedStatus.output, merged.output);

  const delayedValidation = await run("validation becomes visible", {
    JOBS_FIRST: JSON.stringify({ jobs: [] }),
    CHECK_STATE_FIRST: JSON.stringify({ ...state, statusCheckRollup: [] }),
  });
  assert.equal(delayedValidation.status, 0, delayedValidation.stderr);
  assert.equal(delayedValidation.output, merged.output);

  const advisoryFailure = await run("advisory failure", {
    CHECK_STATE: JSON.stringify({ ...state, statusCheckRollup: [
      ...state.statusCheckRollup,
      { __typename: "CheckRun", workflowName: "OpenClaw HEAD Canary (Advisory)", status: "COMPLETED", conclusion: "FAILURE" },
    ] }),
  });
  assert.equal(advisoryFailure.status, 0, advisoryFailure.stderr);
  assert.equal(advisoryFailure.output, merged.output);

  const unconfirmed = await run("merge unconfirmed", { MERGED: JSON.stringify({ merged: false }) });
  assert.equal(unconfirmed.status, 1);
  assert.doesNotMatch(unconfirmed.output, /merged-sha=/);
});


test("crabbox hydrate validates the job key before writing state", async () => {
  const workflow = await readWorkflow(".github/workflows/crabbox-hydrate.yml");

  assert.match(workflow, /case "\$job" in/);
  assert.match(workflow, /Invalid crabbox_job/);
  assert.match(workflow, /JOB=\$\{job\}/);
});

test("manual workflow enforces strict runtime profile policy before best-effort summaries", async () => {
  const workflow = await readOpenClawRefWorkflows();
  const policySteps = [...workflow.matchAll(/- name: Run runtime profile policy\n(?<body>(?:        .*\n)+)/g)].map(
    (match) => match.groups.body,
  );

  assert.equal(policySteps.length, 2);
  for (const step of policySteps) {
    assert.match(step, /node scripts\/compare-runtime-profile\.mjs \$\{\{ needs\.request\.outputs\.strict_perf == 'true' && '--strict' \|\| '' \}\}/);
    assert.doesNotMatch(step, /continue-on-error/);
  }
  assert.match(workflow, /id: profile[\s\S]*ci-report-handoff\.mjs run profile node scripts\/profile-contract-runtime\.mjs --openclaw \.\/openclaw-head/);
});

test("manual workflow writes OpenClaw lifecycle import profile artifacts", async () => {
  const workflow = await readOpenClawRefWorkflows();

  assert.match(workflow, /pnpm --dir openclaw install --frozen-lockfile --ignore-scripts/);
  assert.match(workflow, /node scripts\/import-loop-profile\.mjs --openclaw \.\/openclaw --runs "\$\{PROFILE_RUNS\}"/);
});

test("manual workflow keeps isolated execution artifacts and failure policy wired", async () => {
  const workflow = await readOpenClawRefWorkflows();

  assert.match(
    workflow,
    /id: execute[\s\S]*continue-on-error: true[\s\S]*CRABPOT_EXECUTE_ISOLATED: "1"[\s\S]*npm run workspace:execute -- --fixture "\$\{\{ matrix\.id \}\}" --allow-empty/,
  );
  assert.match(workflow, /id: policy[\s\S]*continue-on-error: true[\s\S]*node scripts\/check-ci-policy\.mjs/);
  assert.match(workflow, /node scripts\/generate-report\.mjs --openclaw \.\/openclaw --execution-results reports\/crabpot-execution-results\.json --fixture-set "\$\{\{ matrix\.id \}\}"/);
  assert.match(workflow, /path: \|[\s\S]*\.crabpot\/results\/[\s\S]*reports\/crabpot-execution-results\.\*[\s\S]*reports\/crabpot-ci-policy\.\*[\s\S]*reports\/crabpot-ci-summary\.\*/);
  assert.match(workflow, /steps\.execute\.outcome == 'failure' \|\| steps\.policy\.outcome != 'success'/);
});


test("main dashboards use the shared PR publisher while nonmain tracks keep their existing writes", async () => {
  const check = await readWorkflow(".github/workflows/check.yml");
  const dependabot = await readWorkflow(".github/workflows/dependabot-auto-merge.yml");
  const publisher = await readWorkflow(".github/workflows/publish-dashboard.yml");
  const tracks = await readWorkflow(".github/workflows/track-dashboard.yml");
  for (const caller of [check, dependabot]) {
    assert.match(caller, /statuses: write\n      pull-requests: write\n    uses: \.\/\.github\/workflows\/publish-dashboard\.yml/);
  }
  assert.match(publisher, /DASHBOARD_SOURCE_SHA: \$\{\{ inputs\.source-sha \}\}/);
  assert.match(publisher, /inputs\.target-branch == 'main' && 'crabpot-main-dashboard-writer'/);
  // Job concurrency is acquired before any step runs. Only a selected main
  // track can share the writer used by the reusable publisher.
  const selection = "contains(matrix.requests, inputs.track || 'development')";
  assert.ok(tracks.includes(`matrix.branch == 'main' && ${selection} && 'crabpot-main-dashboard-writer' ||`));
  assert.ok(tracks.includes(`echo "run=\${{ ${selection} }}" >> "$GITHUB_OUTPUT"`));
  const lanes = [...tracks.matchAll(/- track: (\w+)\n +requests: (\[[^\n]+\])\n +branch: ([\w-]+)/g)]
    .map(([, track, requests, branch]) => ({ track, requests: JSON.parse(requests), branch }));
  for (const [request, selected, mainWriters] of [
    [undefined, ["development"], 0],
    ["development", ["development"], 0],
    ["beta", ["beta"], 0],
    ["latest", ["latest"], 1],
    ["all", ["latest", "beta", "development"], 1],
  ]) {
    const active = lanes.filter((lane) => lane.requests.includes(request ?? "development"));
    assert.deepEqual(active.map((lane) => lane.track), selected);
    assert.equal(active.filter((lane) => lane.branch === "main").length, mainWriters);
  }
  assert.match(publisher, /cancel-in-progress: false/);
  assert.match(publisher, /if \[ "\$\{DASHBOARD_TARGET_BRANCH\}" = main \]; then\n            node scripts\/publish-dashboard\.mjs publish --validated\n          else/);
  assert.match(tracks, /if \[ "\$\{\{ matrix\.branch \}\}" = main \]; then\n            node scripts\/publish-dashboard\.mjs publish\n          else/);
  assert.match(publisher, /node scripts\/publish-dashboard\.mjs preflight/);
  assert.match(tracks, /DASHBOARD_SOURCE_SHA="\$\{source_sha\}" node scripts\/publish-dashboard\.mjs preflight/);
});
