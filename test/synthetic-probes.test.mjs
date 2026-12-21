import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { createCaptureApi } from "../scripts/capture-shim.mjs";
import { readConfiguredManifest } from "../scripts/manifest-lib.mjs";
import {
  applyFixtureSyntheticFailurePolicy,
  buildSyntheticProbePlan,
  runCapturedSyntheticProbes,
  runEntrypointSyntheticProbes,
  validateSyntheticProbePlan,
} from "../scripts/synthetic-probes.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("Gateway response declarations apply to captured and entrypoint probes without waiving mismatches", async (t) => {
  const manifest = { fixtures: [{ id: "fixture-contract", execution: {
    gatewayMethodExpectations: { "fixture.guard": { ok: false, payload: { error: "missing account" } } },
  } }] };
  const api = createCaptureApi({ retainHandlers: true });
  api.registerGatewayMethod("fixture.guard", ({ respond }) => respond(false, { error: "missing account" }));
  api.registerGatewayMethod("fixture.unexpected", ({ respond }) => respond(false, { error: "unexpected" }));
  const capture = {
    entrypoint: path.join(repoRoot, ".crabpot/workspaces/fixture-contract/index.mjs"),
    status: "captured", captured: api.getCapturedContracts(), retained: api.getRetainedContracts(),
  };
  const result = await runCapturedSyntheticProbes(capture, { manifest });
  assert.deepEqual(result.results.map((row) => row.status), ["pass", "fail"]);
  assert.deepEqual(result.results[0].gatewayResponse, {
    method: "fixture.guard", expectedOk: false, observedOk: false, matched: true,
  });
  const overridden = await runCapturedSyntheticProbes(capture, { manifest, gatewayMethodExpectations: {} });
  assert.equal(overridden.summary.failCount, 2);
  const unrelated = await runCapturedSyntheticProbes({ ...capture, entrypoint: "/fixture/other/index.mjs" }, { manifest });
  assert.equal(unrelated.summary.failCount, 2);
  const mismatched = await runCapturedSyntheticProbes(capture, { manifest, gatewayMethodExpectations: {
    "fixture.guard": { ok: false, payload: { error: "different contract" } },
  } });
  assert.equal(mismatched.summary.failCount, 2);

  const root = await mkdtemp(path.join(os.tmpdir(), "crabpot-response-contract-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const directory = path.join(root, ".crabpot/workspaces/fixture-contract");
  await mkdir(directory, { recursive: true });
  const entrypoint = path.join(directory, "index.mjs");
  await writeFile(entrypoint, 'export function register(api) { api.registerGatewayMethod("fixture.guard", ({respond}) => respond(false, {error:"missing account"})); }');
  const entryResult = await runEntrypointSyntheticProbes(entrypoint, { manifest, mockSdk: false });
  assert.equal(entryResult.summary.passCount, 1);
  assert.equal(entryResult.results[0].gatewayResponse.matched, true);
});

test("Google Meet participation probes require session state and preserve configured failures", async () => {
  const manifest = await readConfiguredManifest({ fixtureSet: "google-meet" });
  for (const options of [{}, { gatewayMethodPrerequisites: {} }]) {
    const api = createCaptureApi({ retainHandlers: true });
    let participationCalls = 0;
    for (const method of ["googlemeet.participationContext", "googlemeet.participate"]) {
      api.registerGatewayMethod(method, ({ respond }) => {
        participationCalls += 1;
        respond(false, undefined, { code: "INVALID_REQUEST", message: "sessionId required" });
      });
    }
    api.registerGatewayMethod("googlemeet.status", ({ respond }) => respond(true, {}));
    api.registerGatewayMethod("googlemeet.unrelated", ({ respond }) => {
      respond(false, undefined, { code: "UNAVAILABLE", message: "real failure" });
    });
    const result = await runCapturedSyntheticProbes({
      entrypoint: path.join(repoRoot, ".crabpot/workspaces/google-meet/index.ts"),
      status: "captured", captured: api.getCapturedContracts(), retained: api.getRetainedContracts(),
    }, { manifest, ...options });
    const configured = options.gatewayMethodPrerequisites !== undefined;
    assert.equal(participationCalls, configured ? 2 : 0);
    assert.deepEqual(result.summary, {
      probeCount: 4, passCount: 1, failCount: configured ? 3 : 1, blockedCount: configured ? 0 : 2,
    });
    assert.match(result.results.at(-1).error, /Gateway response error: real failure/);
    for (const row of result.results.slice(0, 2)) {
      if (configured) assert.match(row.error, /Gateway response error: sessionId required/);
      else assert.match(row.reason, /requires an active meeting session/);
    }
  }
});

test("fixture Gateway prerequisites are scoped to the owning fixture and method", async () => {
  const manifest = await readConfiguredManifest({ fixtureSet: "codex,diagnostics-prometheus,google-meet,matrix,voice-call" });
  for (const fixture of manifest.fixtures) {
    const api = createCaptureApi({ retainHandlers: true });
    const methods = Object.keys(fixture.execution?.gatewayMethodPrerequisites ?? {});
    assert.ok(methods.length > 0, `${fixture.id} must declare its Gateway prerequisites`);
    let calls = 0;
    for (const method of methods) {
      api.registerGatewayMethod(method, () => { throw new Error("prerequisite must precede handler"); });
    }
    api.registerGatewayMethod("fixture.status", ({ respond }) => { calls += 1; respond(true, {}); });
    api.registerGatewayMethod("fixture.failure", ({ respond }) => {
      calls += 1;
      respond(false, undefined, { code: "UNAVAILABLE", message: "real failure" });
    });
    const result = await runCapturedSyntheticProbes({
      entrypoint: path.join(repoRoot, `.crabpot/workspaces/${fixture.id}/index.ts`),
      status: "captured", captured: api.getCapturedContracts(), retained: api.getRetainedContracts(),
    }, { manifest });
    assert.deepEqual(result.summary, { probeCount: methods.length + 2, passCount: 1, failCount: 1, blockedCount: methods.length });
    assert.equal(calls, 2);
    assert.deepEqual(result.results.slice(0, methods.length).map((row) => row.method), methods);
    assert.match(result.results.at(-1).error, /Gateway response error: real failure/);
  }
});

for (const [fixture, method, message] of [
  ["voice-call", "voicecall.steer", "active call required"],
  ["diagnostics-prometheus", "diagnostics.prometheus.controlUi.interactions", "Diagnostics metrics are off. Enable diagnostics.enabled."],
]) {
  test(`${method} blocks missing prerequisites but executes explicit probes`, async () => {
    const manifest = await readConfiguredManifest({ fixtureSet: fixture });
    const api = createCaptureApi({ retainHandlers: true });
    let calls = 0;
    api.registerGatewayMethod(method, ({ respond }) => {
      calls += 1;
      respond(false, undefined, { code: "UNAVAILABLE", message });
    });
    const capture = {
      entrypoint: path.join(repoRoot, ".crabpot/workspaces", fixture, "index.ts"),
      status: "captured", captured: api.getCapturedContracts(), retained: api.getRetainedContracts(),
    };
    const blocked = await runCapturedSyntheticProbes(capture, { manifest });
    assert.deepEqual(blocked.summary, { probeCount: 1, passCount: 0, failCount: 0, blockedCount: 1 });
    assert.equal(calls, 0);
    assert.equal(blocked.results[0].method, method);

    const explicit = await runCapturedSyntheticProbes(capture, { manifest, gatewayMethodPrerequisites: {} });
    assert.equal(explicit.summary.failCount, 1);
    assert.equal(calls, 1);
    assert.equal(explicit.results[0].error, `Gateway response error: ${message}`);
  });
}

test("same-name Gateway methods outside the fixture and explicitly configured probes still fail truthfully", async () => {
  const manifest = await readConfiguredManifest({ fixtureSet: "google-meet,matrix,voice-call" });
  for (const [fixtureId, method] of [["google-meet", "googlemeet.join"], ["matrix", "matrix.verify.status"], ["voice-call", "voicecall.status"]]) {
    for (const [fixture, options] of [["unrelated", {}], [fixtureId, { gatewayMethodPrerequisites: {} }]]) {
      const api = createCaptureApi({ retainHandlers: true });
      let calls = 0;
      api.registerGatewayMethod(method, ({ respond }) => {
        calls += 1;
        respond(false, undefined, { code: "INVALID_REQUEST", message: "Meeting input is required" });
      });
      const result = await runCapturedSyntheticProbes({
        entrypoint: path.join(repoRoot, `.crabpot/workspaces/${fixture}/index.ts`),
        status: "captured", captured: api.getCapturedContracts(), retained: api.getRetainedContracts(),
      }, { ...options, manifest });
      assert.equal(calls, 1);
      assert.deepEqual(result.summary, { probeCount: 1, passCount: 0, failCount: 1, blockedCount: 0 });
      assert.match(result.results[0].error, /Gateway response error: Meeting input is required/);
    }
  }
});

test("synthetic probe plan marks HTTP routes blocked until descriptor inputs exist", async () => {
  const plan = await buildSyntheticProbePlan({
    capture: {
      generatedAt: "deterministic",
      summary: { fixtureCount: 1 },
      fixtures: [
        {
          id: "fixture",
          hooks: [],
          registrations: [
            {
              id: "registration.registerHttpRoute:fixture",
              registrar: "registerHttpRoute",
              assertions: ["route descriptor input is available"],
              syntheticArguments: [{}],
              ref: "fixture.js:1",
            },
          ],
        },
      ],
    },
  });

  assert.deepEqual(validateSyntheticProbePlan(plan), []);
  assert.equal(plan.summary.readyCount, 0);
  assert.equal(plan.summary.blockedCount, 1);
  assert.equal(plan.summary.directExecutionCount, 1);
  assert.equal(plan.probes[0].status, "blocked");
  assert.equal(plan.probes[0].blocker, "captured HTTP route probe requires route descriptor input");
});

test("synthetic probe plans normalize stale captured subagent_ended events", async () => {
  const plan = await buildSyntheticProbePlan({
    capture: {
      generatedAt: "deterministic",
      summary: { fixtureCount: 1 },
      fixtures: [
        {
          id: "fixture",
          hooks: [
            {
              id: "hook.subagent_ended:fixture",
              hook: "subagent_ended",
              assertions: ["subagent completion payload is preserved"],
              syntheticEvent: {
                childSessionKey: "child-session",
                agentId: "agent-child",
                status: "completed",
              },
              syntheticContext: {},
              ref: "fixture.js:1",
            },
          ],
          registrations: [],
        },
      ],
    },
  });

  assert.deepEqual(validateSyntheticProbePlan(plan), []);
  assert.equal(plan.probes[0].syntheticEvent.targetSessionKey, "child-session");
  assert.equal(plan.probes[0].syntheticEvent.targetKind, "subagent");
  assert.equal(plan.probes[0].syntheticEvent.reason, "completed");
  assert.equal(plan.probes[0].syntheticEvent.sendFarewell, false);
});

test("synthetic probe plan treats descriptor registrars as metadata-only", async () => {
  const registrars = [
    "registerEmbeddingProvider",
    "registerHostedMediaResolver",
    "registerMeetingNotesSourceProvider",
    "registerModelCatalogProvider",
    "registerNodeCliFeature",
    "registerSessionAction",
    "registerTranscriptSourceProvider",
  ];
  const plan = await buildSyntheticProbePlan({
    capture: {
      generatedAt: "deterministic",
      summary: { fixtureCount: 1 },
      fixtures: [
        {
          id: "fixture",
          hooks: [],
          registrations: registrars.map((registrar) => ({
            id: `registration.${registrar}:fixture`,
            registrar,
            assertions: ["registration arguments are captured"],
            syntheticArguments: [{ id: `fixture-${registrar}` }],
            ref: "fixture.js:1",
          })),
        },
      ],
    },
  });

  assert.deepEqual(validateSyntheticProbePlan(plan), []);
  assert.equal(plan.summary.readyCount, registrars.length);
  assert.equal(plan.summary.blockedCount, 0);
  assert.equal(plan.summary.metadataOnlyCount, registrars.length);
  assert.deepEqual(
    plan.probes.map((probe) => [probe.seam, probe.status, probe.execution.mode]),
    registrars.map((registrar) => [registrar, "ready", "metadata-only"]),
  );
});

test("synthetic probe CLI refuses isolated execution without opt-in", async (context) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "crabpot-probes-"));
  context.after(() => rm(dir, { recursive: true, force: true, maxRetries: 3 }));
  const entrypoint = path.join(dir, "fixture.mjs");
  await writeFile(entrypoint, "export function register(api) { api.registerTool({ name: 'fixture' }); }\n", "utf8");

  const result = spawnSync(process.execPath, ["scripts/synthetic-probes.mjs", "--entrypoint", entrypoint], {
    cwd: repoRoot,
    encoding: "utf8",
    timeout: 60_000,
    killSignal: "SIGKILL",
    env: { ...process.env, CRABPOT_EXECUTE_ISOLATED: "" },
  });

  assert.ifError(result.error);
  assert.equal(result.signal, null);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /CRABPOT_EXECUTE_ISOLATED=1/);
});

test("synthetic probe CLI honors mock SDK for OpenClaw SDK imports", async (context) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "crabpot-probes-sdk-"));
  context.after(() => rm(dir, { recursive: true, force: true, maxRetries: 3 }));
  const entrypoint = path.join(dir, "index.mjs");
  await writeFile(
    entrypoint,
    [
      "import { definePluginEntry } from 'openclaw/plugin-sdk';",
      "process.exitCode = 1;",
      "export default definePluginEntry({",
      "  register(api) {",
      "    api.registerProvider({ id: 'fixture-provider' });",
      "  },",
      "});",
    ].join("\n"),
    "utf8",
  );

  const result = spawnSync(
    process.execPath,
    ["scripts/synthetic-probes.mjs", "--entrypoint", entrypoint, "--mock-sdk", "--plugin-root", dir],
    {
      cwd: repoRoot,
      encoding: "utf8",
      timeout: 60_000,
      killSignal: "SIGKILL",
      env: { ...process.env, CRABPOT_EXECUTE_ISOLATED: "1" },
    },
  );

  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  const probes = JSON.parse(result.stdout);
  assert.equal(probes.status, "captured");
  assert.equal(probes.summary.failCount, 0);
});

test("synthetic probe CLI keeps HTTP route handlers blocked without route descriptors", async (context) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "crabpot-probes-http-"));
  context.after(() => rm(dir, { recursive: true, force: true, maxRetries: 3 }));
  const entrypoint = path.join(dir, "index.mjs");
  await writeFile(
    entrypoint,
    [
      "export function register(api) {",
      "  api.registerHttpRoute({",
      "    method: 'GET',",
      "    path: '/metrics',",
      "    handler() {",
      "      throw new Error('handler should not be called without descriptor-aware probe input');",
      "    },",
      "  });",
      "}",
    ].join("\n"),
    "utf8",
  );

  const result = spawnSync(process.execPath, ["scripts/synthetic-probes.mjs", "--entrypoint", entrypoint], {
    cwd: repoRoot,
    encoding: "utf8",
    timeout: 60_000,
    killSignal: "SIGKILL",
    env: { ...process.env, CRABPOT_EXECUTE_ISOLATED: "1" },
  });

  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  const probes = JSON.parse(result.stdout);
  assert.equal(probes.status, "captured");
  assert.equal(probes.summary.failCount, 0);
  assert.equal(probes.summary.blockedCount, 1);
  assert.equal(probes.results[0].status, "blocked");
  assert.equal(probes.results[0].blockedBy, "http-route-descriptor-input");
});

test("synthetic probes send Discord-compatible subagent_ended events", async () => {
  const seen = [];
  const result = await runCapturedSyntheticProbes({
    entrypoint: path.join(repoRoot, ".crabpot/workspaces/discord/index.js"),
    status: "captured",
    captured: [
      {
        kind: "hook",
        name: "subagent_ended",
      },
    ],
    retained: [
      {
        captureIndex: 0,
        handler(event) {
          seen.push(event);
        },
      },
    ],
  });

  assert.deepEqual(result.summary, { probeCount: 1, passCount: 1, failCount: 0, blockedCount: 0 });
  assert.equal(seen[0].targetSessionKey, "child-session");
  assert.equal(seen[0].targetKind, "subagent");
  assert.equal(seen[0].reason, "completed");
  assert.equal(seen[0].sendFarewell, false);
});

test("fixture execution policy classifies known live tool failures as blocked", () => {
  const result = applyFixtureSyntheticFailurePolicy(
    {
      entrypoint: path.join(repoRoot, ".crabpot/workspaces/clawrouter/dist/index.js"),
      status: "captured",
      summary: { probeCount: 2, passCount: 0, failCount: 2, blockedCount: 0 },
      results: [
        {
          captureIndex: 0,
          kind: "registration",
          seam: "registerTool",
          label: "registerTool.execute",
          status: "fail",
          error: "fetch failed",
        },
        {
          captureIndex: 1,
          kind: "registration",
          seam: "registerTool",
          label: "registerTool.execute",
          status: "fail",
          error: "boom",
        },
      ],
    },
    {
      fixtures: [
        {
          id: "clawrouter",
          execution: {
            blockedFailures: [
              {
                id: "clawrouter-live-network-tools",
                seam: "registerTool",
                errorIncludes: "fetch failed",
                reason: "captured tool requires live network access",
              },
            ],
          },
        },
      ],
    },
  );

  assert.deepEqual(result.summary, { probeCount: 2, passCount: 0, failCount: 1, blockedCount: 1 });
  assert.equal(result.results[0].status, "blocked");
  assert.equal(result.results[0].reason, "captured tool requires live network access");
  assert.equal(result.results[1].status, "fail");
});

test("fixture execution policy classifies beta dashboard harness gaps", async () => {
  const manifest = await readConfiguredManifest();
  const cases = [
    {
      fixture: "clawrouter",
      seam: "registerTool",
      error: "predexon_endpoint_call: invalid path ''",
      blockedBy: "clawrouter-endpoint-path-runtime",
    },
    {
      fixture: "codex-app-server",
      seam: "registerCommand",
      error: "Cannot read properties of undefined (reading 'trim')",
      blockedBy: "codex-app-server-command-text-runtime",
    },
    {
      fixture: "discord",
      seam: "subagent_ended",
      error: 'The "path" argument must be of type string. Received function resolveStateDir.name',
      blockedBy: "discord-subagent-state-dir-runtime",
    },
    {
      fixture: "memory-tencentdb",
      seam: "before_message_write",
      error: "Cannot read properties of undefined (reading 'content')",
      blockedBy: "memory-tencentdb-message-content-runtime",
    },
  ];

  for (const item of cases) {
    const result = applyFixtureSyntheticFailurePolicy(
      {
        entrypoint: path.join(repoRoot, `.crabpot/workspaces/${item.fixture}/index.js`),
        status: "captured",
        summary: { probeCount: 1, passCount: 0, failCount: 1, blockedCount: 0 },
        results: [
          {
            captureIndex: 0,
            kind: item.seam.startsWith("register") ? "registration" : "hook",
            seam: item.seam,
            label: item.seam,
            status: "fail",
            error: item.error,
          },
        ],
      },
      manifest,
    );

    assert.deepEqual(result.summary, { probeCount: 1, passCount: 0, failCount: 0, blockedCount: 1 });
    assert.equal(result.results[0].status, "blocked");
    assert.equal(result.results[0].blockedBy, item.blockedBy);
  }
});
