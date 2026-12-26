import { readFile, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { resolvePluginInspectorCliPath } from "./plugin-inspector-source.mjs";

const keys = "PLUGIN_MANIFEST_CONTRACT_KEYS";
const capabilities = "packages/plugin-package-contract/src/capabilities";

// Inspector 0.5.2 understands the inline tuple, but newer hosts re-export it.
// Follow only the host's known declaration chain without importing host code.
export async function readCrabpotTarget(inspector, options) {
  const target = await inspector.reports.readOpenClawTargetSurface(options);
  if (target.status !== "ok" || target.manifestContractFields.length || !target.checkoutPath) return target;
  const checkout = path.resolve(options.rootDir, target.checkoutPath);
  if (!target.manifestTypesPath ||
      path.resolve(options.rootDir, target.manifestTypesPath) !== path.join(checkout, "src/plugins/manifest-types.ts")) {
    return target;
  }

  const ts = createRequire(resolvePluginInspectorCliPath())("typescript");
  const root = await realpath(checkout);
  async function statements(relative) {
    try {
      const file = await realpath(path.join(root, relative));
      if (!file.startsWith(root + path.sep)) return [];
      const unit = ts.createSourceFile(file, await readFile(file, "utf8"), ts.ScriptTarget.Latest, true);
      return unit.parseDiagnostics.length ? [] : unit.statements;
    } catch (error) {
      if (error.code === "ENOENT") return [];
      throw error;
    }
  }
  const exported = (node) => node.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword);
  const bindsKeys = (bindings) => bindings?.elements?.some((item) =>
    item.name.text === keys && (!item.propertyName || item.propertyName.text === keys));
  const types = await statements("src/plugins/manifest-types.ts");
  if (!types.some((node) => ts.isImportDeclaration(node) &&
      node.moduleSpecifier.text === "./manifest-contract-keys.js" && bindsKeys(node.importClause?.namedBindings)) ||
      !types.some((node) => ts.isTypeAliasDeclaration(node) && exported(node) && node.name.text === "PluginManifestContracts" &&
        node.type.getText(node.getSourceFile()).replaceAll(/\s/g, "") === `Partial<Record<(typeof${keys})[number],string[]>>`)) {
    return target;
  }
  const forwarding = await statements("src/plugins/manifest-contract-keys.ts");
  if (!forwarding.some((node) => ts.isExportDeclaration(node) &&
      node.moduleSpecifier?.text === `../../${capabilities}.js` && bindsKeys(node.exportClause))) return target;

  for (const node of await statements(`${capabilities}.ts`)) {
    if (!ts.isVariableStatement(node) || !exported(node) || !(node.declarationList.flags & ts.NodeFlags.Const)) continue;
    const declaration = node.declarationList.declarations.find((item) => item.name.text === keys);
    if (!declaration?.initializer) continue;
    const value = ts.isAsExpression(declaration.initializer) ? declaration.initializer.expression : declaration.initializer;
    if (!ts.isArrayLiteralExpression(value) ||
        !value.elements.every((item) => ts.isStringLiteral(item) && item.text.trim())) return target;
    const fields = [...new Set(value.elements.map((item) => item.text))].sort();
    return { ...target, manifestContractFields: fields, manifestContractFieldCount: fields.length };
  }
  return target;
}
