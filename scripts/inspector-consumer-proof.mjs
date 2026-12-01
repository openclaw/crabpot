import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstat, readFile, readdir, readlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fixtureSourceRoot, readManifest } from './manifest-lib.mjs';

const labels = ['baseline-source', 'candidate-source', 'candidate-packed'];
const digest = value => createHash('sha256').update(value).digest('hex');
function differences(before, after) {
  const changes = [];
  let count = 0;
  function visit(left, right, location) {
    if (JSON.stringify(left) === JSON.stringify(right)) return;
    if (left && right && typeof left === 'object' && typeof right === 'object' && Array.isArray(left) === Array.isArray(right)) {
      for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) {
        visit(left[key], right[key], `${location}.${key}`);
      }
    } else {
      count++;
      if (changes.length < 100) changes.push({ path: location, before: String(left).slice(0, 250), after: String(right).slice(0, 250) });
    }
  }
  visit(before, after, 'report');
  return { count, truncated: count > changes.length, changes };
}
function normalize(value, output) {
  if (Array.isArray(value)) return value.map(item => normalize(item, output));
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, key === 'generatedAt' ? '<timestamp>' : normalize(value[key], output)]));
  return typeof value === 'string' ? value.replaceAll(path.resolve(output), '<output>') : value;
}
const fixtureRows = [];
async function visit(relative) {
  const absolute = path.join('plugins', relative), info = await lstat(absolute);
  if (info.isSymbolicLink()) fixtureRows.push([relative, 'symlink', await readlink(absolute)]);
  else if (info.isDirectory()) { for (const name of (await readdir(absolute)).sort()) await visit(path.join(relative, name)); }
  else if (info.isFile()) fixtureRows.push([relative, info.size, digest(await readFile(absolute))]);
}
await visit('');
const inspectorRoots = process.argv.slice(5);
assert.equal(inspectorRoots.length, 3, 'identify all three inspector installations');
const manifest = await readManifest();
const configuredFixtures = new Map(manifest.fixtures.map(fixture => [fixture.id, fixture]));
const libraryPaths = inspectorRoots.map(root => createRequire(path.resolve(root, 'package.json')).resolve('typescript/lib/lib.es5.d.ts'));
const libraryHashes = await Promise.all(libraryPaths.map(async file => digest(await readFile(file))));
assert.equal(new Set(libraryHashes).size, 1, 'compared TypeScript standard libraries must have identical bytes');
const result = { statuses: process.argv.slice(2, 5).map(Number), fixtureContentSha256: digest(JSON.stringify(fixtureRows)), fixtureFileCount: fixtureRows.length, standardLibrarySha256: libraryHashes[0], normalizedStandardLibraryPaths: [], reports: {} };
let reference;
let candidateSource;
for (const label of labels) {
  const output = path.join('reports', label);
  const report = normalize(JSON.parse(await readFile(path.join(output, 'plugin-inspector-report.json'), 'utf8')), output);
  for (const fixture of report.fixtures) {
    const configured = configuredFixtures.get(fixture.id);
    assert.ok(configured, `unknown report fixture: ${fixture.id}`);
    assert.equal(fixture.path, configured.path);
    for (const [index, unknown] of (fixture.sdkUsage?.unknowns ?? []).entries()) {
      if (unknown.reason !== 'SDK provenance analysis exceeded its per-plugin limit of 2,000,000 steps; usage inventory may be incomplete') continue;
      if (path.resolve(fixtureSourceRoot(configured), unknown.path) !== libraryPaths[labels.indexOf(label)]) continue;
      result.normalizedStandardLibraryPaths.push({ label, fixture: fixture.id, index, before: unknown.path });
      unknown.path = '<typescript-lib>/lib.es5.d.ts';
    }
  }
  result.reports[label] = { sha256: digest(JSON.stringify(report)), status: report.status, summary: report.summary, breakages: report.breakages };
  reference ??= report;
  result.reports[label].matchesBaseline = JSON.stringify(reference) === JSON.stringify(report);
  result.reports[label].baselineDifferences = differences(reference, report);
  if (label === 'candidate-source') candidateSource = report;
  if (label === 'candidate-packed') result.sourcePackedDifferences = differences(candidateSource, report);
}
await writeFile('inspector-consumer-proof.json', JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
assert.equal(result.statuses.length, 3);
assert.ok(result.statuses.every(status => status === 0), 'all three owning smoke commands must pass');
assert.ok(Object.values(result.reports).every(report => report.matchesBaseline), 'complete normalized reports must match');
