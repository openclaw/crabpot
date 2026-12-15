#!/bin/bash
set -euo pipefail
pin="$(node -p "require('./.github/openclaw-default-track.json').sha")"
if [ ! -d openclaw/.git ]; then
  mkdir -p openclaw
  git -C openclaw init -q
  git -C openclaw -c gc.auto=0 -c maintenance.auto=false fetch --no-tags --depth=1 https://github.com/openclaw/openclaw.git "$pin"
  git -C openclaw checkout --detach FETCH_HEAD
fi
test "$(git -C openclaw rev-parse HEAD)" = "$pin"
corepack enable
corepack prepare "$(node -p "require('./openclaw/package.json').packageManager.split('+')[0]")" --activate
pnpm --dir openclaw install --frozen-lockfile --ignore-scripts
node scripts/sync-fixtures.mjs --materialize --openclaw ./openclaw
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const producers = ['generate-report', 'capture-contracts', 'synthetic-probes', 'cold-import-readiness', 'workspace-plan', 'platform-probes'];
const stems = ['report', 'capture', 'synthetic-probes', 'cold-import', 'workspace-plan', 'platform-probes'];
const files = [...stems.flatMap(stem => [`reports/crabpot-${stem}.json`, `reports/crabpot-${stem}.md`]), 'reports/crabpot-issues.md'];
const hash = value => createHash('sha256').update(value).digest('hex');
const receipt = { status: 'failed', candidateHead: process.env.CRABPOT_PARITY_CANDIDATE, sourceHead: spawnSync('git', ['rev-parse', 'HEAD'], {encoding:'utf8'}).stdout.trim(), host: spawnSync('git', ['-C', 'openclaw', 'rev-parse', 'HEAD'], {encoding:'utf8'}).stdout.trim(), node: process.version, normalization: 'none', files: [], commands: [] };
function run(args) {
  console.log('publication parity: ' + args.join(' '));
  const child = spawnSync(process.execPath, args, {env:{...process.env, CRABPOT_REPORT_GENERATED_AT:'deterministic'}, encoding:'utf8', timeout:900000, maxBuffer:32*1024*1024});
  receipt.commands.push({args, status:child.status, signal:child.signal, error:child.error?.message});
  if(child.error || child.status!==0) {
    console.error(child.stdout.slice(-16000));
    console.error(child.stderr.slice(-16000));
    throw child.error ?? new Error(`command exited ${child.status}`);
  }
}
try {
  for(const producer of producers) run([`scripts/${producer}.mjs`, '--openclaw', './openclaw']);
  const baseline = new Map(files.map(file => [file, readFileSync(file)]));
  run(['scripts/run-static-suite.mjs', '--publication-reports', '--openclaw', './openclaw']);
  for(const file of files) {
    const after = readFileSync(file);
    const before = baseline.get(file);
    const equal = before.equals(after);
    receipt.files.push({file, baseline:hash(before), candidate:hash(after), bytes:after.length, equal});
    if (!equal) {
      mkdirSync('.crabpot/parity-differences', {recursive:true});
      const name = file.split('/').at(-1);
      writeFileSync(`.crabpot/parity-differences/baseline-${name}`, before);
      writeFileSync(`.crabpot/parity-differences/candidate-${name}`, after);
    }
  }
  const handoff = JSON.parse(readFileSync('reports/crabpot-ci-run.json','utf8'));
  assert.deepEqual(handoff.steps.map(step => step.id), producers.map(name => `report-${name}`));
  assert.ok(handoff.steps.every(step => step.state==='passed'));
  assert.ok(receipt.files.every(file=>file.equal),'report bytes differ');
  receipt.status='passed';
} catch(error) {
  receipt.error=error.message;
  process.exitCode=1;
} finally {
  writeFileSync('.crabpot/publication-parity.json', JSON.stringify(receipt,null,2)+'\n');
  console.log(JSON.stringify(receipt,null,2));
}
JS
