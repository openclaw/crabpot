import path from "node:path";
import { fixtureSourceRoot, repoRoot } from "./manifest-lib.mjs";

const sessionAction = "registerSessionAction";
const visibleCall = /(?:\.\s*registerSessionAction|\[\s*["'`]registerSessionAction["'`]\s*\])\s*(?:\?\.)?\s*\(/u;

// Inspector 0.5.2 lists direct api.register* calls separately from SDK member calls.
function sessionActionCalls(fixture, config) {
  const member = fixture.sdkUsage?.entries?.find((item) =>
    item.kind === "api-member" && item.identity === "api.session.controls.registerSessionAction");
  if (!config?.path || !member?.referenceKinds?.includes("call")) return [];
  const sourceRoot = path.relative(repoRoot, fixtureSourceRoot(config)).replaceAll("\\", "/");
  // A source-only subdirectory inherits its checkout's package entrypoints.
  const nestedPackage = fixture.packages?.some((pkg) =>
    pkg.path.replaceAll("\\", "/") === path.posix.join(sourceRoot, "package.json"));
  const root = config.package || nestedPackage ? sourceRoot : path.posix.normalize(config.path);
  const calls = new Map();
  for (const { path: source, line, snippet } of member.evidence ?? []) {
    // Inspector groups reference kinds by member and clips snippets to one line.
    // Call-only evidence includes wrapped calls. Mixed sites need a visible invocation.
    if (member.referenceKinds.length > 1 && !visibleCall.test(snippet)) continue;
    if (typeof source !== "string" || !Number.isInteger(line) || line < 1) continue;
    const relative = path.posix.normalize(source.replaceAll("\\", "/"));
    if (relative.startsWith("../") || path.posix.isAbsolute(relative)) continue;
    const file = fixture.sourceFiles?.find((item) => item.replaceAll("\\", "/") === path.posix.join(root, relative));
    if (!file) continue;
    const ref = `${file}:${line}`;
    if (!fixture.registrationDetails.some((item) => item.name === sessionAction && item.ref === ref)) {
      calls.set(ref, { name: sessionAction, file, line, ref });
    }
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
  const captured = report.targetOpenClaw.capturedRegistrars?.includes(sessionAction);
  const decisions = (report.decisions ?? []).flatMap((item) => {
    if (item.seam === "registration-capture" && callsByFixture.has(item.fixture) && !captured) {
      return [{ ...item, evidence: [...new Set([...item.evidence.split(", "), sessionAction])].join(", ") }];
    }
    if (item.seam !== "manifest-contract" || item.decision !== "no-action" || !unsupported.has(item.fixture)) {
      return [item];
    }
    const evidence = byId.get(item.fixture).manifestContracts.filter((key) => supported.has(key)).join(", ");
    return evidence ? [{ ...item, evidence }] : [];
  });
  const contractProbes = report.contractProbes?.map((probe) => {
    const calls = callsByFixture.get(probe.fixture);
    if (!calls || captured || probe.id !== `api.capture.runtime-registrars:${probe.fixture}`) return probe;
    return { ...probe, evidence: [...probe.evidence, ...calls.map((call) => `${call.name} @ ${call.ref}`)] };
  });
  return {
    ...report,
    fixtures,
    decisions,
    logs,
    contractProbes,
    summary: { ...report.summary, decisionCount: decisions.length },
  };
}
