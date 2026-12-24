import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { readCrabpotTarget } from "../scripts/openclaw-target.mjs";
import { loadPluginInspectorPublicApi } from "../scripts/plugin-inspector-source.mjs";

const inspector = await loadPluginInspectorPublicApi();
const contractKeys = "PLUGIN_MANIFEST_CONTRACT_KEYS";
const manifest = "export type PluginManifest = {\n  id: string;\n  contracts?: PluginManifestContracts;\n};";
const mapped = `${manifest}
import type { ${contractKeys} } from "./manifest-contract-keys.js";
export type PluginManifestContracts = Partial<
  Record<(typeof ${contractKeys})[number], string[]>
>;`;
const reexport = `export { ${contractKeys} } from "../../packages/plugin-package-contract/src/capabilities.js";`;

async function host(t) {
  const rootDir = await mkdtemp(path.join(os.tmpdir(), "crabpot-contract-keys-"));
  t.after(() => rm(rootDir, { recursive: true, force: true, maxRetries: 3 }));
  const plugins = path.join(rootDir, "src/plugins");
  const shared = path.join(rootDir, "packages/plugin-package-contract/src");
  await mkdir(path.join(plugins, "compat"), { recursive: true });
  await mkdir(shared, { recursive: true });
  await writeFile(path.join(plugins, "compat/registry.ts"), "export const records = [];");
  const types = path.join(plugins, "manifest-types.ts");
  const keys = path.join(plugins, "manifest-contract-keys.ts");
  const capabilities = path.join(shared, "capabilities.ts");
  await writeFile(types, mapped);
  await writeFile(keys, reexport);
  await writeFile(capabilities, `export const ${contractKeys} = ["tools", "conversationAccess"] as const;
    throw new Error("host source must not execute");`);
  return { types, keys, capabilities, read: () => readCrabpotTarget(inspector, { rootDir, configuredPath: "." }) };
}

test("source contracts follow the shared literal tuple without running checkout code", async (t) => {
  const { read, keys } = await host(t);
  const result = await read();
  assert.deepEqual(result.manifestContractFields, ["conversationAccess", "tools"]);
  assert.equal(result.manifestContractFieldCount, 2);
  await writeFile(keys, `export const ${contractKeys} = ["speechProviders"] as const;`);
  assert.deepEqual((await read()).manifestContractFields, ["speechProviders"]);
});

test("unresolved contract declarations stay empty instead of importing unrelated keys", async (t) => {
  const { read, types, keys, capabilities } = await host(t);
  await writeFile(types, `${manifest}\nexport type PluginManifestContracts = Record<string, string[]>;`);
  assert.deepEqual((await read()).manifestContractFields, []);
  await writeFile(types, mapped);
  await writeFile(keys, `// ${reexport}\nexport { OTHER } from "./other.js";`);
  assert.deepEqual((await read()).manifestContractFields, []);
  await writeFile(keys, reexport);
  await writeFile(capabilities, `export const ${contractKeys} = ["tools", ...unresolved] as const;`);
  assert.deepEqual((await read()).manifestContractFields, []);
  await rm(capabilities);
  assert.deepEqual((await read()).manifestContractFields, []);
});
