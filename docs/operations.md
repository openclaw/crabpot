# Operations

## Adding a fixture

1. Add an entry to `crabpot.config.json`.
2. Run `node scripts/sync-fixtures.mjs --materialize`.
3. Run `npm test`.
4. Review `.gitmodules` and the pinned submodule commit.
5. Commit the manifest and submodule pointer together.

Repo-backed fixtures use `repo` and are pinned as shallow git submodules.
Npm-only fixtures use `package.name` plus a pinned `package.version`; their code
is unpacked into ignored `plugins/<id>` directories during materialization.
Every fixture must declare exactly one acquisition source: `repo` or `package`.
`node scripts/sync-fixtures.mjs --check` requires each repo-backed fixture's
exact path and URL together in one unambiguous `.gitmodules` entry. Missing,
commented-out, or mismatched entries fail validation before fixture checks run.

Materialization collects requested npm pack failures, processes the remaining
fixtures, and writes `reports/crabpot-package-availability.json` before exiting
nonzero. The report labels the resolved fixture selection, including selection
passed through the environment. It does not announce success or allow the
static runner to continue past that failed prerequisite. A missing dist-tag that
successfully falls back to the pinned shim version still succeeds, with its
existing availability evidence; a failed fallback pack does not.

`--no-package-availability-report` suppresses report writes, not failure:
failed packs still exit nonzero and any existing report stays byte-identical.
Failed acquisition creates no empty payload directory and leaves stale payload
bytes untouched; their presence does not make the requested acquisition usable.
`--check` remains manifest/shim validation, not an acquisition check. Best-effort
reports can retain unavailable-package findings after materialization fails;
successful report generation does not make the failed prerequisite pass.

## Updating fixtures

```bash
git submodule update --remote --recursive plugins/<fixture-id>
npm test
npm run report
```

Then inspect the diff. A fixture update is only useful if it either:

- tracks a plugin release we care about,
- adds coverage for a new seam,
- reproduces a compatibility break,
- or proves a contract migration path still works.

Keep npm fixture source references in the manifest and shim aligned with the
published artifact. When an official package omits `gitHead`, verify the prepared
package source SHA in its publication qualification and artifact manifest. The
release workflow SHA and public release tag can identify different commits.
The 2026.10.9 fallback refresh uses prepared source
`8b18b5578f66eab1501cba4cef2310d88bfb9a41`. The packed-runtime-qualified
manifest from run `40863636659` identifies all 22 packages; its artifact
`12892419359` has SHA-256
`aa7686c555e2582c9755f97022238314f1641ac3f69039838d1cf83380eb3cb8`.
All 22 individual publication qualification artifacts from run `40890894348`
were checked against their GitHub SHA-256 digests, package names, versions, and
prepared source. Registry metadata independently identifies the published
package versions, tarball URLs, and integrity values. That publication run
failed overall; its successful per-package qualifications establish these 22
packages, not success for every package in the upstream release campaign.
The configured refresh advances 21 fallbacks. Brave retains the reviewed
2026.10.6 artifact and prepared source
`fe06181dc5ecc01cf8904abbfc26925925efefbc`. Both integrity-verified archives
contain the same ten existing non-package files; 2026.10.9 adds a source-module
map and raises the declared host floor without a demonstrated runtime benefit.
This preserves the [maintainer impact bar](https://github.com/openclaw/crabpot/pull/528#issuecomment-6262078780).
Moving track selection and the separately qualified Default Track host pin are
unchanged; the newer packages' declared host compatibility remains visible.
The OpenClaw 2026.12.14 fixture fallbacks use prepared source
`2ad2a3b440dc5618bc078e3c1d30f26b43990d70`. The npm tarball digests
match the attestations from
[plugin publication run 49990972975](https://github.com/openclaw/openclaw/actions/runs/49990972975).
The fallback batch retains the reviewed Codex, Twitch, and Teams lock constraints.

Regenerate reports against the pinned Default Track after changing fixture pins.
The normal Default Track follows npm `latest`, so its observed package versions
can advance beyond the shim pins used when tag resolution falls back. Treat
those reports as evidence for the recorded artifact versions, not the fallback pins.
Honcho uses its published 1.8.0 npm package. The source checkout expects
OpenClaw workspace dependencies during a standalone install. The published
package includes compiled entry points and uses registry dependencies. Keep the
existing hook and registration expectations when refreshing the Honcho pin.
Pinned npm fixtures with `package.installFromShim` run `npm ci --ignore-scripts`
from the fixture shim lock. Capture and synthetic probes use the installed
package. The audit uses its lock. Honcho's shim pins the SDK's Zod dependency
to 4.6.7.

TencentDB memory is pinned to 1.0.2. Its top-level entry runs in isolation.
The nested published plugin still lacks Node types and the offload client
module. Its three existing build and import blockers remain visible.

On newer OpenClaw source checkouts, the manifest contract keys are
re-exported from `packages/plugin-package-contract/src/capabilities.ts`.
When Inspector returns no keys, Crabpot checks the mapped manifest type,
its import and the named re-export before reading the literal tuple. This
does not execute host code. Missing or computed tuples still fail surface
validation.

Lossless Claw 0.15.1 registers the optional `lcm-control` session action.
The pinned host exposes the registrar but omits `sessionActions` from its
manifest contract keys. Preserve the metadata warning even when the plugin
registers successfully. The capture plan records calls to
`api.session.controls.registerSessionAction` from the SDK inventory. This is
static evidence. It does not prove that an optional handler ran. When the
inventory groups reads and calls together, the plan cites the member key
because the inventory does not classify individual lines. A contract
flagged for upstream repair stays out of the no-action row.

Isolated workspace plans show a lockfile only when the prepare step copies
it alongside the package. A fixture shim can have its own lock for dependency
checks even when the extracted plugin has none.

The Discord fallback uses 2026.12.15 with bundled ws 8.23.0. The
[publication qualification](https://github.com/openclaw/openclaw/actions/runs/50250330182)
and [package manifest](https://github.com/openclaw/openclaw/actions/runs/50083891519)
identify prepared source `5a832c27afe8ceb5d5b6b5c215d6f2199bf7d7a8`.
The npm tarball matches the tarball inside artifact 17130183548 byte for byte.
The embedded Discord SDK declares uuid 11 but ships with uuid 14.0.3.
The shim mirrors that bundled version for SDK 2.5.0 so npm can validate
the lock without requesting an absent uuid 11 copy. Discord Activities
binds `runtime.state.openKeyedStoreV2` at `dist/activities-api.js:380:102`
in both 2026.12.15 and 2026.12.18. The host supplies that API. The Inspector
mock lacks it, so capture and synthetic registration report that exact stack
as blocked. Both setup entrypoints still run. Recheck the call site if it
moves and remove both blockers once the mock provides the store.

The HAPI fixture lock uses host-linked OpenClaw 2026.10.6 for patched MCP SDK
dependencies. Its mutable Hono dependency is pinned to 4.13.26 and
`@hono/node-server` to 2.1.11 for request-path, static-file, and routing security
fixes. This does not promote the Default Track host pin.
Its npm dependency is overridden to 12.2.2 to refresh the published bundle's HTTP
cache, Undici and selector-parser dependencies, including Undici 6.29.1 for
TLS validation, renegotiation and WebSocket buffering fixes. The npm bundle still
contains older tar, glob and minimatch releases; overrides cannot replace those
publisher-bundled copies. npm 12.2.3 also contains tar 7.5.22, glob 13.0.6 and
minimatch 10.2.5, so a patch bump alone does not clear those advisories.
HAPI's mutable dependencies use tar 8.1.8, minimatch 11.0.13, cross-spawn 7.1.2
and css-what 8.1.0. Both htmlparser2 12 and LinkeDOM's nested htmlparser2 10
use domutils 4.1.2. The override replaces the nested 3.2.2 copy because the
3.x line has no patched release. HAPI, Microsoft Teams and Yuanbao select
semver 7.8.6.
The Codex, HAPI, Twitch and Yuanbao locks retain ws 8.23.4. These updates
preserve the plugin and host versions and leave npm's bundled copies intact.
HAPI uses npm's bundled promzard 4.0.0 and postcss-selector-parser 7.1.6.
npm 12.2.3 still bundles both versions. LightClawBot 1.3.1 through 1.3.6
bundle Hono 4.12.28. Check the next publisher tarballs for fixes before
refreshing these locks. Top-level overrides cannot patch those copies.
The cross-spawn pin includes the Windows command-injection fix for
GHSA-w3gc-668g-rf8f; 7.1.0 remains affected (the advisory requires 7.1.1 or newer).
The lock-refresh gate follows npm's propagated dependency findings back to their
source nodes, so an immutable bundled advisory does not become lock-fixable just
because npm repeats it on the mutable package owner. Direct advisories, mutable
source copies, missing evidence and cycles retain their blocking behavior.
LightClawBot 1.3.4 remains unqualified because its `message_received` probe
requires the missing `getChildLogger` runtime API. Keep this update held
until its isolated fixture lane passes.
Mutable fixture dependencies also pin patched Zod and Undici releases; Microsoft
Teams pins body-parser 2.4.0 and MSAL Node 7.2.4. Published plugin bundles remain
publisher-owned and cannot be replaced by npm overrides.
HAPI's locked OpenClaw 2026.10.6 requires Node `>=24.22.1 <25 || >=26.12.1`.
HAPI's credential-free synthetic probe remains blocked on its required
`hapiBaseUrl` operator configuration. Its diagnostic contract accepts Node's
exact `stripTypeScriptTypes` warning preamble while rejecting unrelated output.
When a moving artifact lacks a Git head, reports leave its evidence as a payload
path instead of borrowing a different fallback version's source link. SDK export
gaps outside the artifact's declared plugin API range remain visible at their
original severity, with an inspector follow-up to recheck an eligible host before
prescribing a core compatibility repair.

## CI model

Main dashboard publication waits for each retained report PR to be resolved.
Merge a current, qualified report, or close an obsolete report PR to decline its
exact retained commit. Closing does not delete the report branch or publish its
contents. If the branch advances beyond the closed PR's head, it blocks again
until that new payload is reviewed. Fresh generation still requires the current
source and the normal Default Track checks.

A2A Gateway's empty-request probes assert the exact missing task, webhook URL,
and peer responses for its three guarded methods. The handlers still execute;
these rejection contracts do not qualify live peer messaging or webhook delivery.

Diffs now supplies agent guidance through its tool registration in development
sources, while published artifacts can still use `before_prompt_build`. Its
fixture therefore requires the shared plugin entry, HTTP route, tool
registration, and manifest tool contract. Hook observations remain in reports;
the legacy hook is no longer a requirement for every selected artifact.

Scheduled development-dashboard refreshes keep the active run and only the newest
pending run. This prevents the 15-minute schedule from repeatedly canceling a
longer refresh. Manual refreshes use separate concurrency groups and still
supersede earlier manual runs for the same selection.

Default Track validates the prospective merge, including pinned submodules,
before resolving the OpenClaw host. Marking a draft ready starts fresh checks.
Use **Update branch** when GitHub reports that the pull request is behind its
target. The bot only merges pull requests targeting the default branch, and a
successful Default Track run must match both the pull request head and target
commit. If a separate check clears later, recheck the live head and target before
merging through GitHub. Report generation uses the CI plugin track: latest,
beta, or source-packed development fixtures.
Unit tests run separately against the complete manifest before that selection.

Default Track, dashboard and manual ref jobs that run the host use Node
24.24.0. Fixture audits and fixture selection use Node 22.24.0. Crabpot's
private package engine remains `>=22`. Manual remediation comparisons retain
their original runtime versions and container digest so results stay comparable.

The [Default Track pin](../.github/openclaw-default-track.json) selects the
host checkout independently of the npm fixture locks and the prepared package
source recorded above. Matching package versions can come from different commits.

Kitchen Sink 0.4.0 requires OpenClaw `>=2026.9.5` and covers 42 hooks,
56 active registrars, and 22 manifest contracts. The host exposes 57 registrars;
the fixture intentionally omits
`registerDetachedTaskRuntime` to avoid replacing the host's durable task owner.
The generic generated mock surface still covers all 57 registrars.

CI report-producing suites use `--write-reports` to publish their checked
outputs once. `reports/crabpot-ci-run.json` binds selected steps and output
hashes to the current job and attempt. Summary steps only read that handoff;
they never provision Plugin Inspector or repeat inspection. Missing, changed,
failed, skipped, or interrupted selected work is reported as incomplete, with
no links to stale reports. Unselected reports are listed separately. If Inspector
was not prepared, the summary records failure without a compatibility verdict.
The dashboard also uses that summary's available-artifact list for links and
metrics, including retained failure evidence. Older report snapshots without
coverage metadata keep their existing dashboard behavior.

Canary and manual-ref jobs still run the separate OpenClaw lifecycle profile;
its output replaces the fixture-only profile while retaining both step outcomes.
Manual strict comparisons consume the freshly written runtime profile. Isolated
jobs require the selected policy to succeed; a skipped or incomplete policy no
longer qualifies. Default Track remains required and the HEAD canary advisory.

Use a cheap default workflow first:

- validate the manifest
- ensure `.gitmodules` agrees with `crabpot.config.json`
- initialize pinned submodules
- inspect expected hooks, registrations, and manifest contracts
- run registration-capture smoke checks
- generate the compatibility report in check mode
- generate the contract capture plan in check mode
- generate the synthetic hook and registrar probe plan in check mode
- generate the cold-import readiness report in check mode
- generate the isolated workspace plan in check mode
- profile CLI boot time, wall time, and peak RSS in check mode
- gate issue evidence, P1 probe coverage, compat-record reconciliation, target
  hook/API/capture parsing, SDK export parsing, and manifest type parsing

Add heavier lanes later for SDK compilation against specific OpenClaw refs:

- `openclaw@main`
- latest stable release tag
- active beta branch or release candidate

The `OpenClaw Ref Compatibility` workflow is the manual ref lane. Dispatch it
with:

- `openclaw_repository`: usually `openclaw/openclaw`, or a fork.
- `openclaw_ref`: branch, tag, or SHA.
- `run_isolated_fixture`: `false` for static-only, `true` to run one opt-in
  workspace fixture.
- `fixture`: required only when `run_isolated_fixture` is enabled.

The static job uploads `reports/`. The isolated fixture job uploads
`.crabpot/results/` and `reports/crabpot-execution-results.*`.

## Reading the report

Use `reports/crabpot-report.md` for full human review,
`reports/crabpot-report.json` for downstream tooling, and
`reports/crabpot-issues.md` for the short issue/probe queue.
Use `reports/crabpot-capture.md` when you need the concrete hook, registrar,
SDK import, and package-entrypoint assertions the future inspector should run.
Use `reports/crabpot-synthetic-probes.md` when you need the concrete hook
events and registrar arguments that can be invoked after a guarded cold import.
Use `reports/crabpot-cold-import.md` when you need to see which fixture
entrypoints are directly executable and which are blocked by build output,
TypeScript loader support, dependency installation, SDK aliases, or side-effect
review.
Use `reports/crabpot-workspace-plan.md` when you need the concrete opt-in
workspace commands for dependency install, build, capture execution, and
synthetic handler probes. Opt-in runs write JSON artifacts under
`.crabpot/results/<fixture>/`.
Use `reports/crabpot-execution-results.md` after an opt-in run to review which
capture and synthetic probe artifacts passed, failed, or stayed blocked.
Use `reports/crabpot-runtime-profile.md` to compare command boot/wall/RSS costs
against the selected OpenClaw registry surface.
Use `npm run workspace:execute -- --fixture <id> --dry-run` to inspect the exact
selected commands. Real execution additionally requires
`CRABPOT_EXECUTE_ISOLATED=1`.

Decision classes mean:

- `core-compat-adapter`: preserve or add OpenClaw compatibility behavior.
- `plugin-upstream-fix`: open an upstream plugin issue or migration PR.
- `inspector-follow-up`: add deeper inspector coverage before deciding.
- `intentional-break`: document a versioned migration and accept the break.
- `no-action`: the seam is covered by current default checks.

Hard breakages should block contract changes. Warnings are old or sensitive
seams that currently still work but need compat coverage before OpenClaw changes
the relevant API.

Track metadata requires a Git checkout at the supplied OpenClaw root. When
packing fixtures from a source archive, Crabpot falls back to the fixture's
declared source ref. It never borrows the enclosing repository's commit.

Crabpot compares fixture seams against target hook names, public
registrars, captured-registration support, plugin SDK package exports, compat
records, and manifest fields.

Run the quality gate directly when changing classifiers:

```bash
npm run plugin-inspector:smoke
npm run contract:coverage
npm run contract:capture -- --check
npm run contract:synthetic -- --check
npm run cold-import -- --check
npm run workspace:plan -- --check
npm run execution:report -- --check
npm run profile -- --check
node scripts/check-contract-coverage.mjs --openclaw ../openclaw
```

Reports and registration capture use the Inspector commit that
`pluginInspectorRef` selects in [the source configuration](../scripts/plugin-inspector-source.mjs).
When you change this pin, regenerate both workspace plans with
`npm run workspace:plan -- --write`. The commands in each plan include the commit.
Each SDK scan keeps its own module lookups. A missing file in one plugin cannot
mask a file in the next scan.
Repeated synthetic runs in one process share an exit listener and keep mock SDK
workspaces until the process exits.
The source also retains SDK discovery inside packaged `.setup` directories,
composed Zod enums, bundled import classification, target-owned conversation
contract proof, lazy runtime loading, and method-scoped Gateway prerequisites.
Both pins preserve entrypoint and referenced host-type resolution on Windows.
`npm run plugin-inspector:smoke` uses the published
package pinned by `pluginInspectorPackage` in `scripts/plugin-inspector-source.mjs`
by default. Use
`CRABPOT_PLUGIN_INSPECTOR_CLI=source npm run plugin-inspector:smoke` only when
validating local inspector source changes. Set `CRABPOT_PLUGIN_INSPECTOR_DIR`
to the candidate checkout to avoid selecting a different sibling checkout.
For a published-package check, unset `CRABPOT_PLUGIN_INSPECTOR_BIN`,
`CRABPOT_PLUGIN_INSPECTOR_CLI`, and `CRABPOT_PLUGIN_INSPECTOR_DIR`, and use a
fresh `npm_config_cache`. Run this separately from the source-mode smoke.
The npm smoke forwards `--check`, so reported compatibility breakages produce
a failing exit status. Direct wrapper calls without `--check` only write reports.
CI also installs the exact published package pin and runs `--retirements` against
that installation, alongside source and locally packed smoke. This verifies
non-blocking deprecated-member notices, replacement guidance, and the final
compatibility day through both source and packed OpenClaw targets.

Both source mode and the published 0.4.4 package include the additive `sdkUsage`
inventory alongside existing findings.

Both pins preserve bounded stdout/stderr and truncation metadata
for failed runtime-profile and import-loop process samples in JSON artifacts.
The source pin additionally prunes implementation-only imports from mixed
inferred host facades while preserving declaration effects. This bounds the
development corpus's host type graph within its existing 2 GiB heap limit.
It also generates CI with Node 24.22.1 and uses pnpm 12.15.0
for Inspector hydration. The published package keeps its existing behavior
until a separately qualified npm release is available.
Previews, command order, heap limits, and deadlines are unchanged. Raw captured
output is not automatically redacted; use credential-free workloads and review
diagnostics before sharing them publicly.

`npm test` and the static suite run cheap unit tests followed by separate host,
no-host, beta-subset, and runtime-evidence corpus steps. Each test process keeps the
2 GiB V8 heap limit and each step keeps the 600-second deadline. All fixture
assertions remain required; the aggregate suite can take more than 600 seconds.
Runtime profiling retains all nine commands and all requested samples (three
per command in CI). Each profiled child now uses the static command's 600-second
deadline instead of Inspector's 30-second default, with a 2 GiB V8 heap. Full
59-plugin commands measured 118–178 seconds, so the old child deadline could
not complete them. The profiler wrapper allows `(2 + 9 × runs) × 600` seconds
for two metadata inspections and every sample: 290 minutes at three runs.
Ordinary static and test steps still have their own 600-second deadlines.

Required Check jobs have a 240-minute job limit and a 225-minute static-suite
step limit. Recent green runs took about 122 minutes in the container and
150–217 minutes on the host runners, including the separate Ubuntu Inspector
smoke. The full-corpus profiler is silent between its 27 samples; that alone
does not indicate a hang. These ceilings retain every sample while bounding
stalled jobs below GitHub's six-hour limit. HEAD Canary retains its existing
360-minute ceiling. The source/packed/published Inspector smoke step allows
40 minutes for its three complete artifact checks,
package preparation and runtime/resource/retirement probes; each inspection
and probe retains its own 600-second command deadline. No samples, fixtures,
assertions or artifact forms are omitted.
Before publication, use `CRABPOT_PLUGIN_INSPECTOR_BIN` to smoke-test a locally
packed and installed candidate without implying it is available from npm.

Issue severity means:

- `P0`: current hard breakage.
- `P1`: high-risk contract seam where OpenClaw should not change behavior until
  the inspector has a probe or a compat adapter.
- `P2`: compatibility debt that should stay visible but does not block all
  contract work.
- `P3`: low-risk follow-up.
