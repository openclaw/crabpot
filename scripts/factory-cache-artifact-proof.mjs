import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const baselineBytes = await readFile('baseline-evidence/prepared-host-results.json');
assert.equal(createHash('sha256').update(baselineBytes).digest('hex'), '5443966a6d7cdaeefb0e9751cff91bb02fda194b3f81dc9ad85d071a7549d3bc');
const baseline = JSON.parse(baselineBytes);
const candidate = JSON.parse(await readFile('factory-artifact-screen.json', 'utf8'));
assert.equal(baseline.status, 'protocol-complete');
assert.equal(candidate.status, 'protocol-screen-only');
assert.equal(candidate.inputKind, 'artifact');
assert.equal(candidate.samples.length, 3);
assert.equal(new Set(candidate.samples.map(sample => sample.digest)).size, 1);
assert.deepEqual(candidate.inputs, baseline.inputs);

const changes = [];
function compare(left, right, location) {
  if (JSON.stringify(left) === JSON.stringify(right)) return;
  if (left && right && typeof left === 'object' && typeof right === 'object') {
    for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) compare(left[key], right[key], `${location}.${key}`);
  } else if (changes.length < 200) {
    changes.push({ path: location, before: String(left).slice(0, 200), after: String(right).slice(0, 200) });
  }
}
compare(baseline.exampleReports, candidate.exampleReports, 'reports');
const inventories = {};
for (const [name, report] of Object.entries(candidate.exampleReports)) {
  const before = baseline.exampleReports[name].sdkUsage;
  const after = report.sdkUsage;
  const oldKeys = new Set(before.entries.map(entry => entry.key));
  const newKeys = new Set(after.entries.map(entry => entry.key));
  inventories[name] = {
    beforeStatus: before.status, afterStatus: after.status,
    coverage: after.coverage,
    removedKeys: [...oldKeys].filter(key => !newKeys.has(key)),
    addedKeys: [...newKeys].filter(key => !oldKeys.has(key)),
    beforeUnknowns: before.unknowns.map(({ path, line, reason }) => ({ path, line, reason })),
    afterUnknowns: after.unknowns.map(({ path, line, reason }) => ({ path, line, reason })),
  };
}
const proof = {
  baselineSource: baseline.source, candidateSource: candidate.source,
  fullReportsEqual: changes.length === 0, changes, inventories,
  disposition: changes.length === 0 ? 'semantic-parity' : 'manual-semantic-review-required',
  performanceClaim: 'None: candidate screen and historical baseline are different runs.',
};
await writeFile('factory-artifact-proof.json', JSON.stringify(proof, null, 2) + '\n');
console.log(JSON.stringify(proof));
