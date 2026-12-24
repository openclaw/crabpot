import assert from "node:assert/strict";
import { test } from "node:test";
import { buildReportFromInspection } from "../scripts/report-lib.mjs";

test("report composition preserves its inspection and runtime evidence inputs", async () => {
  const input = {
    manifest: { fixtures: [{ id: "example" }] },
    openclawPath: false,
    executionResultsPath: "runtime-evidence.json",
    executionResults: { summary: { artifactCount: 2, captureArtifactCount: 1, capturedRegistrationCount: 3 } },
    inspected: {
      generatedAt: "test", status: "pass", targetOpenClaw: { status: "disabled" },
      summary: { fixtureCount: 1 }, issues: [], decisions: [],
      fixtures: [{ id: "example", sdkUsage: { status: "complete", entries: [{ key: "api-member:api.registerTool" }] } }],
    },
  };
  const before = structuredClone(input);
  const report = await buildReportFromInspection(input);
  assert.deepEqual(report.fixtures, before.inspected.fixtures);
  assert.equal(report.generatedAt, "test");
  assert.deepEqual(report.crabpotContext.fixtureIds, ["example"]);
  assert.deepEqual(report.crabpotContext.runtimeEvidence, {
    path: "runtime-evidence.json", artifacts: 2, captureArtifacts: 1, capturedRegistrations: 3,
  });
  assert.deepEqual(input, before);
});

test("manifest decisions separate unsupported keys from the contracts that need no action", async () => {
  const manifest = { fixtures: [{ id: "one" }, { id: "two" }] };
  const decisions = manifest.fixtures.flatMap(({ id: fixture }) => [
    { fixture, seam: "manifest-contract", decision: "plugin-upstream-fix", evidence: "sessionActions" },
    { fixture, seam: "manifest-contract", decision: "no-action", evidence: fixture === "one" ? "sessionActions, tools" : "sessionActions" },
  ]);
  const inspected = {
    targetOpenClaw: { manifestContractFields: ["tools"] },
    summary: { decisionCount: 4 }, issues: [], decisions,
    fixtures: [
      { id: "one", manifestContracts: ["sessionActions", "tools"] },
      { id: "two", manifestContracts: ["sessionActions"] },
    ],
  };
  const report = await buildReportFromInspection({ inspected, manifest });
  assert.deepEqual(report.decisions, [decisions[0], { ...decisions[1], evidence: "tools" }, decisions[2]]);
  assert.equal(report.summary.decisionCount, 3);
  assert.equal(inspected.decisions[1].evidence, "sessionActions, tools");
});

test("session control calls become planned registrations without claiming runtime coverage", async () => {
  const manifest = { fixtures: [{ id: "example", path: "plugins/example" }] };
  const file = "plugins/example/src/index.ts";
  const call = { path: "src/index.ts", line: 7, snippet: "const register = api.session.controls.registerSessionAction; // .registerSessionAction(x)" };
  const fixture = {
    id: "example", hooks: [], manifestContracts: [], registrations: [], registrationDetails: [], sourceFiles: [file],
    sdkUsage: { entries: [{
      kind: "api-member", identity: "api.session.controls.registerSessionAction", referenceKinds: ["call", "member-access"],
      evidence: [call, { ...call, line: 11, snippet: "register(action);" }],
    }] },
  };
  const inspected = {
    targetOpenClaw: { capturedRegistrars: [] }, summary: {}, fixtures: [fixture], issues: [],
    logs: [{ fixture: "example", code: "seam-inventory", evidence: [] }],
    decisions: [{ fixture: "example", seam: "registration-capture", evidence: "registerCommand" }],
    contractProbes: [{ fixture: "example", id: "api.capture.runtime-registrars:example", evidence: [] }],
  };
  const report = await buildReportFromInspection({ manifest, inspected });
  assert.deepEqual(report.fixtures[0].registrations, ["registerSessionAction"]);
  const ref = "api-member:api.session.controls.registerSessionAction";
  assert.deepEqual(report.fixtures[0].registrationDetails, [{ name: "registerSessionAction", ref }]);
  assert.deepEqual(report.contractProbes[0].evidence, [`registerSessionAction @ ${ref}`]);
  assert.equal(report.decisions[0].evidence, "registerCommand, registerSessionAction");
  assert.deepEqual(report.logs[0].evidence, ["registration:registerSessionAction"]);
  assert.deepEqual(fixture.registrations, []);
  assert.deepEqual((await buildReportFromInspection({ manifest, inspected: report })).fixtures, report.fixtures);
});

test("a multiline session action call keeps its starting line in the capture plan", async () => {
  const manifest = { fixtures: [{ id: "wrapped", path: "plugins/wrapped" }] };
  const member = {
    kind: "api-member", identity: "api.session.controls.registerSessionAction", referenceKinds: ["call"],
    evidence: [{ path: "index.ts", line: 12, snippet: "api.session.controls" }],
  };
  const inspected = {
    targetOpenClaw: { capturedRegistrars: [] }, issues: [], summary: {},
    fixtures: [{
      id: "wrapped", registrations: [], registrationDetails: [], sourceFiles: ["plugins/wrapped/index.ts"],
      sdkUsage: { entries: [member] },
    }],
  };
  const report = await buildReportFromInspection({ manifest, inspected });
  assert.equal(report.fixtures[0].registrationDetails[0].ref, "plugins/wrapped/index.ts:12");
  assert.equal(report.summary.decisionCount, 1);
  assert.equal(report.decisions[0].seam, "registration-capture");
  assert.equal(report.summary.contractProbeCount, 1);
  assert.equal(report.contractProbes[0].id, "api.capture.runtime-registrars:wrapped");
  member.evidence = [{ path: "helper.mts", line: 4 }, { path: "other.tsx", line: 8 }];
  const sdkOnly = await buildReportFromInspection({ manifest, inspected });
  assert.deepEqual(sdkOnly.fixtures[0].registrationDetails, [
    { name: "registerSessionAction", ref: "api-member:api.session.controls.registerSessionAction" },
  ]);
  assert.equal(sdkOnly.contractProbes.length, 1);
  inspected.targetOpenClaw.capturedRegistrars = ["registerSessionAction"];
  const covered = await buildReportFromInspection({ manifest, inspected });
  assert.deepEqual(covered.contractProbes, []);
  assert.deepEqual(covered.decisions, []);
  member.referenceKinds = ["member-access"];
  assert.deepEqual((await buildReportFromInspection({ manifest, inspected })).fixtures, inspected.fixtures);
});

test("session action evidence uses the SDK root for both kinds of subdirectory", async () => {
  const manifest = { fixtures: [{ id: "nested", path: "plugins/nested", subdir: "src" }] };
  for (const standalone of [false, true]) {
    const inspected = {
      targetOpenClaw: {}, summary: {}, issues: [],
      fixtures: [{
        id: "nested", registrations: [], registrationDetails: [],
        packages: [{ path: standalone ? "plugins/nested/src/package.json" : "plugins/nested/package.json" }],
        sourceFiles: ["plugins\\nested\\src\\index.ts", "plugins\\nested\\src\\src\\index.ts"],
        sdkUsage: { entries: [{
          kind: "api-member", identity: "api.session.controls.registerSessionAction", referenceKinds: ["call"],
          evidence: [{ path: standalone ? "index.ts" : "src/index.ts", line: 9 }],
        }] },
      }],
    };
    const report = await buildReportFromInspection({ manifest, inspected });
    assert.equal(report.fixtures[0].registrationDetails[0].ref, "plugins\\nested\\src\\index.ts:9");
  }
});
