import { readFile } from "node:fs/promises";
import path from "node:path";
import { resourceWorkloadPlan } from "./resource-workload-contract.mjs";

export const repoRoot = path.resolve(import.meta.dirname, "..");
export const manifestPath = path.join(repoRoot, "crabpot.config.json");
export const defaultCiPolicyPath = path.join(repoRoot, "crabpot.ci-policy.json");
export const npmPackagePayloadDir = ".crabpot-package";

export async function readManifest() {
  const raw = await readFile(manifestPath, "utf8");
  const manifest = JSON.parse(raw);
  validateManifest(manifest);
  return manifest;
}

export async function readConfiguredManifest(options = {}) {
  const manifest = await readManifest();
  return selectManifestFixtures(manifest, {
    fixtureSet: options.fixtureSet ?? process.env.CRABPOT_FIXTURE_SET,
    policyPath: options.policyPath ?? defaultCiPolicyPath,
  });
}

export async function selectManifestFixtures(manifest, options = {}) {
  const fixtureSet = normalizeFixtureSet(options.fixtureSet);
  if (!fixtureSet) {
    return manifest;
  }
  const policy = JSON.parse(await readFile(options.policyPath ?? defaultCiPolicyPath, "utf8"));
  const ids = policy.fixtureSets?.[fixtureSet] ?? fixtureSet.split(",").map((value) => value.trim()).filter(Boolean);
  const fixturesById = new Map(manifest.fixtures.map((fixture) => [fixture.id, fixture]));
  const fixtures = ids.map((id) => fixturesById.get(id)).filter(Boolean);
  const missing = ids.filter((id) => !fixtures.some((fixture) => fixture.id === id));
  if (missing.length > 0) {
    throw new Error(`fixture set ${fixtureSet} references unknown fixture(s): ${missing.join(", ")}`);
  }
  return {
    ...manifest,
    fixtureSelection: {
      fixtureSet,
      ids,
    },
    fixtures,
  };
}

export function normalizeFixtureSet(value) {
  const normalized = String(value ?? "").trim();
  return normalized && normalized !== "all" ? normalized : "";
}

export function validateManifest(manifest) {
  const errors = [];

  if (manifest.version !== 1) {
    errors.push("manifest.version must be 1");
  }

  if (manifest.submoduleRoot !== "plugins") {
    errors.push('manifest.submoduleRoot must be "plugins"');
  }

  if (!Array.isArray(manifest.fixtures) || manifest.fixtures.length === 0) {
    errors.push("manifest.fixtures must be a non-empty array");
  }

  const ids = new Set();
  const workloadIds = new Set();
  if (manifest.resourceWorkloads !== undefined && !Array.isArray(manifest.resourceWorkloads)) {
    errors.push("resourceWorkloads must be an array");
  }
  for (const workload of Array.isArray(manifest.resourceWorkloads) ? manifest.resourceWorkloads : []) {
    if (!workload || typeof workload !== "object" || Array.isArray(workload)) {
      errors.push("resource workload must be an object");
      continue;
    }
    for (const key of ["id", "pluginId", "adapter"]) {
      if (typeof workload[key] !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(workload[key])) {
        errors.push(`resource workload ${key} must be a lowercase identifier`);
      }
    }
    if (workloadIds.has(workload.id)) errors.push(`duplicate resource workload: ${workload.id}`);
    workloadIds.add(workload.id);
    try { resourceWorkloadPlan(workload); } catch (error) { errors.push(error.message); }
    if (typeof workload.why !== "string" || !workload.why.trim()) errors.push("resource workload why must be set");
  }
  const paths = new Set();
  for (const fixture of manifest.fixtures ?? []) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(fixture.id ?? "")) {
      errors.push(`invalid fixture id: ${fixture.id}`);
    }
    if (ids.has(fixture.id)) {
      errors.push(`duplicate fixture id: ${fixture.id}`);
    }
    ids.add(fixture.id);

    if (!isRelativePathWithin(fixture.path, "plugins")) {
      errors.push(`${fixture.id}: path must live under plugins/`);
    }
    if (fixture.subdir !== undefined && !isRelativePathWithin(fixture.subdir, ".")) {
      errors.push(`${fixture.id}: subdir must live strictly beneath the fixture checkout`);
    }
    if (paths.has(fixture.path)) {
      errors.push(`duplicate fixture path: ${fixture.path}`);
    }
    paths.add(fixture.path);

    const hasRepo = typeof fixture.repo === "string";
    const hasPackage = Boolean(fixture.package && typeof fixture.package === "object");
    if (hasRepo === hasPackage) {
      errors.push(`${fixture.id}: fixture must declare exactly one of repo or package`);
    }
    if (hasRepo && (!fixture.repo.startsWith("https://github.com/") || !fixture.repo.endsWith(".git"))) {
      errors.push(`${fixture.id}: repo must be a GitHub HTTPS .git URL`);
    }
    if (hasPackage) {
      if (!fixture.package.name || typeof fixture.package.name !== "string") {
        errors.push(`${fixture.id}: package.name must be set`);
      }
      if (fixture.package.tag !== undefined && (typeof fixture.package.tag !== "string" || fixture.package.tag.length === 0)) {
        errors.push(`${fixture.id}: package.tag must be a non-empty string when present`);
      }
      if (fixture.package.version !== undefined && (typeof fixture.package.version !== "string" || fixture.package.version.length === 0)) {
        errors.push(`${fixture.id}: package.version must be a non-empty string when present`);
      }
      if (
        fixture.package.artifactSource !== undefined &&
        !["npm", "source-pack"].includes(fixture.package.artifactSource)
      ) {
        errors.push(`${fixture.id}: package.artifactSource must be npm or source-pack when present`);
      }
      if (fixture.package.installFromShim !== undefined && typeof fixture.package.installFromShim !== "boolean") {
        errors.push(`${fixture.id}: package.installFromShim must be a boolean`);
      }
      if (fixture.package.installFromShim && (
        !/^\d+\.\d+\.\d+(?:[-+][a-z0-9.+-]+)?$/i.test(fixture.package.version ?? "") ||
        !/^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/.test(fixture.package.name ?? "") ||
        fixture.package.artifactSource === "source-pack" || fixture.subdir
      )) {
        errors.push(`${fixture.id}: package.installFromShim requires an exact npm package at the fixture root`);
      }
      if (fixture.package.artifactSource === "source-pack" && fixture.source === undefined) {
        errors.push(`${fixture.id}: package.artifactSource source-pack requires source metadata`);
      }
    }
    if (fixture.source !== undefined) {
      if (!fixture.source || typeof fixture.source !== "object" || Array.isArray(fixture.source)) {
        errors.push(`${fixture.id}: source must be an object when present`);
      } else {
        if (
          typeof fixture.source.repo !== "string" ||
          !fixture.source.repo.startsWith("https://github.com/") ||
          !fixture.source.repo.endsWith(".git")
        ) {
          errors.push(`${fixture.id}: source.repo must be a GitHub HTTPS .git URL`);
        }
        if (typeof fixture.source.path !== "string" || fixture.source.path.length === 0 || fixture.source.path.includes("..")) {
          errors.push(`${fixture.id}: source.path must be a repo-relative path`);
        }
        if (typeof fixture.source.ref !== "string" || fixture.source.ref.length === 0) {
          errors.push(`${fixture.id}: source.ref must be set`);
        }
      }
    }
    if (!["high", "medium", "low"].includes(fixture.priority)) {
      errors.push(`${fixture.id}: priority must be high, medium, or low`);
    }
    if (!Array.isArray(fixture.seams) || fixture.seams.length === 0) {
      errors.push(`${fixture.id}: seams must be non-empty`);
    }
    for (const key of ["hooks", "registrations", "manifestContracts"]) {
      const values = fixture.expect?.[key];
      if (values !== undefined && (!Array.isArray(values) || values.length === 0)) {
        errors.push(`${fixture.id}: expect.${key} must be a non-empty array when present`);
      }
    }

    const gatewayPrerequisites = fixture.execution?.gatewayMethodPrerequisites;
    if (gatewayPrerequisites !== undefined) {
      if (!gatewayPrerequisites || typeof gatewayPrerequisites !== "object" || Array.isArray(gatewayPrerequisites)) {
        errors.push(`${fixture.id}: execution.gatewayMethodPrerequisites must be an object`);
      } else {
        for (const [method, reason] of Object.entries(gatewayPrerequisites)) {
          if (!method.trim() || typeof reason !== "string" || !reason.trim()) {
            errors.push(`${fixture.id}: gateway method prerequisites require a method and non-empty reason`);
          }
        }
      }
    }
    const gatewayExpectations = fixture.execution?.gatewayMethodExpectations;
    if (gatewayExpectations !== undefined) {
      if (!gatewayExpectations || typeof gatewayExpectations !== "object" || Array.isArray(gatewayExpectations)) {
        errors.push(`${fixture.id}: execution.gatewayMethodExpectations must be an object`);
      } else {
        for (const [method, expected] of Object.entries(gatewayExpectations)) {
          if (!method.trim() || method.length > 256 || !expected || typeof expected !== "object" ||
              Array.isArray(expected) || typeof expected.ok !== "boolean" ||
              Object.keys(expected).some((key) => !["ok", "payload", "error"].includes(key))) {
            errors.push(`${fixture.id}: gateway response expectations require a method and response frame`);
          }
          if (Object.hasOwn(gatewayPrerequisites ?? {}, method)) {
            errors.push(`${fixture.id}: gateway response expectation conflicts with a prerequisite`);
          }
          const error = expected?.error;
          if (error !== undefined && (!error || typeof error !== "object" || Array.isArray(error) ||
              typeof error.code !== "string" || !error.code.length ||
              typeof error.message !== "string" || !error.message.length ||
              (error.retryable !== undefined && typeof error.retryable !== "boolean") ||
              (error.retryAfterMs !== undefined && (!Number.isInteger(error.retryAfterMs) || error.retryAfterMs < 0)) ||
              Object.keys(error).some((key) => !["code", "message", "details", "retryable", "retryAfterMs"].includes(key)))) {
            errors.push(`${fixture.id}: gateway response expectation has an invalid error frame`);
          }
        }
      }
    }
    const blockedFailures = fixture.execution?.blockedFailures;
    if (blockedFailures !== undefined) {
      if (!Array.isArray(blockedFailures) || blockedFailures.length === 0) {
        errors.push(`${fixture.id}: execution.blockedFailures must be a non-empty array when present`);
      }
      for (const rule of blockedFailures ?? []) {
        if (typeof rule.id !== "string" || rule.id.length === 0) {
          errors.push(`${fixture.id}: execution.blockedFailures[].id must be set`);
        }
        if (typeof rule.seam !== "string" || rule.seam.length === 0) {
          errors.push(`${fixture.id}: execution.blockedFailures[].seam must be set`);
        }
        if (typeof rule.errorIncludes !== "string" || rule.errorIncludes.length === 0) {
          errors.push(`${fixture.id}: execution.blockedFailures[].errorIncludes must be set`);
        }
        if (typeof rule.reason !== "string" || rule.reason.length === 0) {
          errors.push(`${fixture.id}: execution.blockedFailures[].reason must be set`);
        }
        if (rule.exitCode !== undefined && (!Number.isInteger(rule.exitCode) || rule.exitCode <= 0)) {
          errors.push(`${fixture.id}: execution.blockedFailures[].exitCode must be a positive integer when present`);
        }
        if (rule.outputPattern !== undefined) {
          if (typeof rule.outputPattern !== "string" || rule.outputPattern.length === 0) {
            errors.push(`${fixture.id}: execution.blockedFailures[].outputPattern must be a non-empty string when present`);
          } else {
            try {
              new RegExp(rule.outputPattern, "u");
            } catch {
              errors.push(`${fixture.id}: execution.blockedFailures[].outputPattern must be a valid regular expression`);
            }
          }
        }
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(errors.join("\n"));
  }
}

export function fixtureCheckoutPath(fixture) {
  return path.join(repoRoot, fixture.path);
}

export function fixtureSourceRoot(fixture) {
  const checkoutPath = fixtureCheckoutPath(fixture);
  if (fixture.subdir) {
    return path.join(checkoutPath, fixture.subdir);
  }
  if (fixture.package) {
    return path.join(checkoutPath, npmPackagePayloadDir);
  }
  return checkoutPath;
}

function isRelativePathWithin(value, parent) {
  if (typeof value !== "string" || !value || value.includes("\\") || value.includes("\0") || /^[a-z]:/i.test(value)) {
    return false;
  }
  const normalized = path.posix.normalize(value);
  if (path.posix.isAbsolute(normalized) || /^[a-z]:/i.test(normalized)) {
    return false;
  }
  const relative = path.posix.relative(parent, normalized);
  return relative !== "" && relative !== ".." && !relative.startsWith("../");
}
