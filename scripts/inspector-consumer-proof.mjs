import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstat, readFile, readdir, readlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

const labels = ['baseline-source', 'candidate-source', 'candidate-packed'];
const digest = value => createHash('sha256').update(value).digest('hex');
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
const result = { statuses: process.argv.slice(2).map(Number), fixtureContentSha256: digest(JSON.stringify(fixtureRows)), fixtureFileCount: fixtureRows.length, reports: {} };
let reference;
for (const label of labels) {
  const output = path.join('reports', label);
  const report = normalize(JSON.parse(await readFile(path.join(output, 'plugin-inspector-report.json'), 'utf8')), output);
  result.reports[label] = { sha256: digest(JSON.stringify(report)), status: report.status, summary: report.summary, breakages: report.breakages };
  reference ??= report;
  result.reports[label].matchesBaseline = JSON.stringify(reference) === JSON.stringify(report);
}
await writeFile('inspector-consumer-proof.json', JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
assert.equal(result.statuses.length, 3);
assert.ok(result.statuses.every(status => status === 0), 'all three owning smoke commands must pass');
assert.ok(Object.values(result.reports).every(report => report.matchesBaseline), 'complete normalized reports must match');
