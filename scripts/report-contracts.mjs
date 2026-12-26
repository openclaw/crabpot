import path from "node:path";
import { fixtureSourceRoot, repoRoot } from "./manifest-lib.mjs";

const sessionAction = "registerSessionAction";

// Inspector 0.5.2 lists direct api.register* calls separately from SDK member calls.
function sessionActionCalls(fixture, config) {
  const member = fixture.sdkUsage?.entries?.find((item) =>
    item.kind === "api-member" && item.identity === "api.session.controls.registerSessionAction");
  if (!config?.path || !member?.referenceKinds?.includes("call")) return [];
  // Inspector groups reference kinds by member, not by evidence line. For
  // mixed reads and calls, cite the inventory key without guessing a call site.
  const calls = new Map();
  function addCall(detail) {
    if (!fixture.registrationDetails.some((item) => item.name === sessionAction && item.ref === detail.ref)) {
      calls.set(detail.ref, { name: sessionAction, ...detail });
    }
  }
  const aggregate = { ref: member.key ?? `api-member:${member.identity}` };
  if (member.referenceKinds.length > 1 || !member.evidence?.length) {
    addCall(aggregate);
    return [...calls.values()];
  }
  const sourceRoot = path.relative(repoRoot, fixtureSourceRoot(config)).replaceAll("\\", "/");
  // A source-only subdirectory inherits its checkout's package entrypoints.
  const nestedPackage = fixture.packages?.some((pkg) =>
    pkg.path.replaceAll("\\", "/") === path.posix.join(sourceRoot, "package.json"));
  const root = config.package || nestedPackage ? sourceRoot : path.posix.normalize(config.path);
  for (const { path: source, line } of member.evidence) {
    const relative = typeof source === "string" ? path.posix.normalize(source.replaceAll("\\", "/")) : "";
    const file = relative && !relative.startsWith("../") && !path.posix.isAbsolute(relative) &&
      fixture.sourceFiles?.find((item) => item.replaceAll("\\", "/") === path.posix.join(root, relative));
    // The SDK inventory also scans files omitted by the legacy registration scan.
    if (file && Number.isInteger(line) && line > 0) addCall({ file, line, ref: `${file}:${line}` });
    else addCall(aggregate);
  }
  return [...calls.values()];
}

export function qualifyReportContracts(report, manifest) {
  const configs = new Map(manifest.fixtures.map((fixture) => [fixture.id, fixture]));
  const callsByFixture = new Map();
  const fixtures = report.fixtures.map((fixture) => {
    const calls = sessionActionCalls(fixture, configs.get(fixture.id));
    if (!calls.length) return fixture;
    callsByFixture.set(fixture.id, calls);
    return {
      ...fixture,
      registrations: [...new Set([...fixture.registrations, sessionAction])].sort(),
      registrationDetails: [...fixture.registrationDetails, ...calls],
    };
  });
  const byId = new Map(fixtures.map((fixture) => [fixture.id, fixture]));
  const logs = report.logs?.map((item) => {
    if (item.code !== "seam-inventory" || !callsByFixture.has(item.fixture)) return item;
    const fixture = byId.get(item.fixture);
    return {
      ...item,
      message: `observed ${fixture.hooks.length} hooks, ${fixture.registrations.length} registrations, and ${fixture.manifestContracts.length} manifest contracts`,
      evidence: [...new Set([...item.evidence, `registration:${sessionAction}`])],
    };
  });
  const unsupported = new Set((report.decisions ?? [])
    .filter((item) => item.seam === "manifest-contract" && item.decision === "plugin-upstream-fix")
    .map((item) => item.fixture));
  const supported = new Set(report.targetOpenClaw.manifestContractFields);
  const decisions = (report.decisions ?? []).flatMap((item) => {
    if (item.seam !== "manifest-contract" || item.decision !== "no-action" || !unsupported.has(item.fixture)) {
      return [item];
    }
    const evidence = byId.get(item.fixture).manifestContracts.filter((key) => supported.has(key)).join(", ");
    return evidence ? [{ ...item, evidence }] : [];
  });
  const contractProbes = [...(report.contractProbes ?? [])];
  if (!report.targetOpenClaw.capturedRegistrars?.includes(sessionAction)) {
    for (const [fixture, calls] of callsByFixture) {
      addCaptureFollowUp(decisions, contractProbes, fixture, calls);
    }
  }
  return {
    ...report,
    fixtures,
    decisions,
    logs,
    contractProbes,
    summary: { ...report.summary, decisionCount: decisions.length, contractProbeCount: contractProbes.length },
  };
}

function addCaptureFollowUp(decisions, probes, fixture, calls) {
  const index = decisions.findIndex((row) => row.fixture === fixture && row.seam === "registration-capture");
  if (index === -1) {
    decisions.push({
      fixture, seam: "registration-capture", decision: "inspector-follow-up",
      action: "Capture the session control registration before claiming runtime coverage.",
      evidence: sessionAction,
    });
  } else {
    const row = decisions[index];
    decisions[index] = { ...row, evidence: [...new Set([...row.evidence.split(", "), sessionAction])].join(", ") };
  }

  const id = `api.capture.runtime-registrars:${fixture}`;
  const probe = probes.findIndex((row) => row.id === id);
  const evidence = calls.map((call) => `${call.name} @ ${call.ref}`);
  if (probe === -1) {
    probes.push({
      id, fixture, priority: "P2", target: "inspector-capture-api",
      contract: "Inspector capture records session action registrations.", evidence,
    });
  } else {
    const row = probes[probe];
    probes[probe] = { ...row, evidence: [...new Set([...row.evidence, ...evidence])] };
  }
}
