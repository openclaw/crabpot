import { copyFile, lstat, mkdir, readFile, symlink } from "node:fs/promises";
import path from "node:path";

export const lockedNpmDirectory = ".crabpot-npm";

export function lockedNpmPackagePath(name) {
  return `${lockedNpmDirectory}/node_modules/${name}`;
}

export async function prepareLockedNpmInstall(workspace, fixtureDirectory, fixture) {
  const manifest = await readPackage(path.join(workspace, "package.json"));
  const shim = await readPackage(path.join(fixtureDirectory, "package.json"));
  const lock = await readPackage(path.join(fixtureDirectory, "package-lock.json"));
  if (manifest.name !== fixture.name || manifest.version !== fixture.version ||
      shim.dependencies?.[fixture.name] !== fixture.version ||
      lock.packages?.[`node_modules/${fixture.name}`]?.version !== fixture.version) {
    throw new Error("Published fixture and shim must select the same exact npm package");
  }

  const installRoot = path.join(workspace, lockedNpmDirectory);
  await mkdir(installRoot);
  for (const filename of ["package.json", "package-lock.json"]) {
    await copyFile(path.join(fixtureDirectory, filename), path.join(installRoot, filename));
  }
}

export async function finishLockedNpmInstall(workspace, fixture, hostSpecifier) {
  const installed = await readPackage(path.join(workspace, lockedNpmPackagePath(fixture.name), "package.json"));
  if (installed.name !== fixture.name || installed.version !== fixture.version) {
    throw new Error("Frozen npm install did not produce the selected fixture");
  }
  if (hostSpecifier) {
    if (!hostSpecifier.startsWith("file:")) {
      throw new Error("Frozen npm fixture requires a file-based OpenClaw host link");
    }
    const hostPath = path.resolve(workspace, hostSpecifier.slice("file:".length));
    const openclaw = await readPackage(path.join(hostPath, "package.json"));
    if (openclaw.name !== "openclaw") {
      throw new Error("Frozen npm fixture host link must point to an OpenClaw checkout");
    }
    await symlink(hostPath, path.join(workspace, lockedNpmDirectory, "node_modules", "openclaw"), "junction");
  }
}

async function readPackage(filename) {
  if (!(await lstat(filename)).isFile()) {
    throw new Error("Frozen npm fixture metadata must be a regular file");
  }
  return JSON.parse(await readFile(filename, "utf8"));
}

export function lockedNpmSteps(steps, fixture) {
  if (!steps.some((step) => step.kind === "install" && step.command.startsWith("npm install "))) {
    throw new Error("Frozen npm fixture requires a planned npm install");
  }
  if (steps.some((step) => step.kind === "build" || step.kind === "prune-dev-workspace-deps")) {
    throw new Error("Frozen npm fixture requires a compiled published entrypoint");
  }
  return steps.map((step) => {
    if (step.kind === "install") {
      return {
        ...step,
        command: `npm ci --prefix ${lockedNpmDirectory} --ignore-scripts --legacy-peer-deps --no-audit --no-fund`,
        reason: "install the exact published fixture and its frozen dependencies",
      };
    }
    if (step.kind === "audit") {
      if (!step.command.startsWith("npm audit --json > ")) {
        throw new Error("Frozen npm fixture requires a planned npm audit");
      }
      return {
        ...step,
        command: step.command.replace("npm audit --json",
        `npm audit --prefix ${lockedNpmDirectory} --package-lock-only --omit=dev --json`),
      };
    }
    if (step.kind === "capture" || step.kind === "synthetic-probe") {
      return {
        ...step,
        command: `${step.command} --cwd ${lockedNpmPackagePath(fixture.name)} --plugin-root .`,
      };
    }
    return step;
  });
}
