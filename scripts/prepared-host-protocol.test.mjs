import assert from 'node:assert/strict';
import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { canonical, contentIdentity, order, replayMetadata, runOwnedChild } from './prepared-host-benchmark.mjs';

test('20 pairs alternate order with equal first-arm counts', () => {
  const plan = order(20);
  assert.equal(plan.length, 20);
  assert.equal(plan.filter(pair => pair[0].arm === 'batch').length, 10);
  for (const [index, pair] of plan.entries()) {
    assert.deepEqual(pair.map(item => item.pair), [index, index]);
    assert.deepEqual(new Set(pair.map(item => item.arm)), new Set(['separate', 'batch']));
  }
  for (const value of [0, 21, NaN, 1.5]) assert.throws(() => order(value));
});

test('full reports normalize only approved roots and object-key order', () => {
  const left = { status: 'pass', sdkUsage: [{ key: 'sdk:a', evidence: ['/tmp/a/source.ts'] }], severity: 'P2' };
  const right = { severity: 'P2', sdkUsage: [{ evidence: ['/tmp/b/source.ts'], key: 'sdk:a' }], status: 'pass' };
  assert.deepEqual(canonical(left, [['/tmp/a', '<root>']]), canonical(right, [['/tmp/b', '<root>']]));
  for (const patch of [{ status: 'fail' }, { severity: 'P1' }, { sdkUsage: [{ key: 'sdk:b', evidence: ['/tmp/a/source.ts'] }] }]) {
    assert.notDeepEqual(canonical({ ...left, ...patch }, [['/tmp/a', '<root>']]), canonical(left, [['/tmp/a', '<root>']]));
  }
  assert.notDeepEqual(canonical([1, 2], []), canonical([2, 1], []));
  assert.throws(() => canonical({ path: '/home/unmapped/source.ts' }, []), /unmapped/);
});

test('metadata replay counts exact requests and rejects archive/network drift', async () => {
  const replay = replayMetadata('{"version":"2026.10.10"}');
  assert.deepEqual(await (await replay.fetch('https://registry.npmjs.org/openclaw/2026.10.10')).json(), { version: '2026.10.10' });
  assert.equal(replay.count(), 1);
  for (const url of ['https://registry.npmjs.org/openclaw/2026.10.11', 'https://example.invalid/archive.tgz']) {
    await assert.rejects(replay.fetch(url), /unexpected/);
  }
});

test('content identities detect mutation and reject symlinks', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'prepared-protocol-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(path.join(dir, 'input'), 'one');
  const before = await contentIdentity(dir);
  await writeFile(path.join(dir, 'input'), 'two');
  assert.notDeepEqual(await contentIdentity(dir), before);
  await symlink('input', path.join(dir, 'link'));
  await assert.rejects(contentIdentity(dir), /symlink/);
});

test('owned children reject timeout, failure, invalid and missing results', { timeout: 10000 }, async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'prepared-child-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const runner = path.join(dir, 'child.mjs'), output = path.join(dir, 'result.json');
  await writeFile(runner, 'setInterval(() => {}, 1000);');
  await assert.rejects(runOwnedChild('unused', output, 300, runner), /timeout=true/);
  await writeFile(runner, 'process.exit(2);');
  await assert.rejects(runOwnedChild('unused', output, 2000, runner), /code=2/);
  await writeFile(runner, '');
  await assert.rejects(runOwnedChild('unused', output, 2000, runner), /ENOENT/);
  await writeFile(output, '{');
  await assert.rejects(runOwnedChild('unused', output, 2000, runner), SyntaxError);
  await writeFile(output, '{}');
  await assert.rejects(runOwnedChild('unused', output, 2000, runner), /invalid child result/);
});
