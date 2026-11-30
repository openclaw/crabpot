// Research harness: fresh-process comparison of repeated preparation and batch reuse.
// This is deliberately separate from the cold ClawHub publish-memory benchmark.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { cp, lstat, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const self = fileURLToPath(import.meta.url);
const version = '2026.10.10';
const names = ['discord', 'matrix', 'whatsapp'];
const metadataUrl = `https://registry.npmjs.org/openclaw/${version}`;
const sha256 = value => createHash('sha256').update(value).digest('hex');

export function order(pairs) {
  if (!Number.isInteger(pairs) || pairs < 1 || pairs > 20) throw new Error('pairs must be 1..20');
  return Array.from({ length: pairs }, (_, pair) => (pair % 2 ? ['batch', 'separate'] : ['separate', 'batch']).map(arm => ({ pair, arm })));
}

export function canonical(value, prefixes) {
  if (Array.isArray(value)) return value.map(item => canonical(item, prefixes));
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key], prefixes)]));
  if (typeof value !== 'string') return value;
  for (const [prefix, token] of [...prefixes].sort((a, b) => b[0].length - a[0].length)) value = value.split(prefix).join(token);
  // Fail closed on common remaining host-local roots; retain all semantic content.
  if (/(?:\/Users\/|\/home\/|\/tmp\/|\/private\/|[A-Z]:[\\/])/.test(value)) throw new Error('unmapped host-local path in report');
  return value;
}

export function replayMetadata(bytes, url = metadataUrl) {
  let count = 0;
  return {
    fetch: async requested => {
      if (String(requested) !== url) throw new Error(`unexpected benchmark network request: ${requested}`);
      count++;
      return new Response(bytes, { status: 200, headers: { 'content-type': 'application/json' } });
    },
    count: () => count,
  };
}

export async function contentIdentity(root) {
  const entries = [];
  async function visit(relative) {
    const absolute = path.join(root, relative);
    const info = await lstat(absolute);
    if (info.isSymbolicLink()) throw new Error(`unexpected input symlink: ${relative}`);
    if (info.isDirectory()) {
      for (const name of (await readdir(absolute)).sort()) await visit(path.join(relative, name));
    } else if (info.isFile()) entries.push([relative.split(path.sep).join('/'), info.size, sha256(await readFile(absolute))]);
    else throw new Error(`unexpected input type: ${relative}`);
  }
  await visit('');
  return { files: entries.length, bytes: entries.reduce((sum, item) => sum + item[1], 0), sha256: sha256(JSON.stringify(entries)) };
}

export async function runOwnedChild(configPath, resultPath, timeoutMs = 120000, runner = self, signal) {
  signal?.throwIfAborted();
  const started = performance.now();
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [runner, '--child', configPath, '--out', resultPath], { stdio: ['ignore', 'inherit', 'inherit'] });
    let expired = false;
    const timer = setTimeout(() => { expired = true; child.kill('SIGKILL'); }, timeoutMs);
    const abort = () => child.kill('SIGKILL');
    signal?.addEventListener('abort', abort, { once: true });
    child.once('error', error => { clearTimeout(timer); signal?.removeEventListener('abort', abort); reject(error); });
    child.once('close', (code, signal) => {
      clearTimeout(timer);
      if (expired || code !== 0) reject(new Error(`child failed: timeout=${expired}, code=${code}, signal=${signal}`));
      else resolve();
    });
    child.once('close', () => signal?.removeEventListener('abort', abort));
  });
  const wallMs = performance.now() - started;
  const value = JSON.parse(await readFile(resultPath, 'utf8'));
  if (!Number.isFinite(value.apiWallMs) || !value.reports || !Array.isArray(value.events)) throw new Error('invalid child result');
  return { ...value, wallMs };
}

async function child(configPath, output) {
  const config = JSON.parse(await readFile(configPath, 'utf8'));
  const replay = replayMetadata(await readFile(config.metadata));
  globalThis.fetch = replay.fetch;
  const stages = [];
  async function stage(name, action) {
    const start = performance.now(), cpu = process.cpuUsage();
    const result = await action();
    stages.push({ name, wallMs: performance.now() - start, cpu: process.cpuUsage(cpu) });
    return result;
  }
  const { openClawTargets, pluginRoot, batch } = await stage('import', () => import(pathToFileURL(config.inspector).href));
  const events = [], reports = {};
  let invalidEvent = false;
  const onInspectionProgress = event => {
    if (events.length >= 10000 || !Number.isFinite(event.elapsedMs) || event.elapsedMs < 0) { invalidEvent = true; return; }
    events.push({ ...event, observedMs: performance.now(), cpu: process.cpuUsage() });
  };
  const prepare = async () => {
    const resolved = await stage('resolve', () => openClawTargets.resolveVersion(version, { fetch: replay.fetch }));
    const target = await stage('prepare', () => openClawTargets.prepare(resolved, { cacheDir: config.cache, fetch: replay.fetch }));
    assert.equal(target.cache.hit, true);
    return target;
  };
  const common = { openclawPath: false, capture: false, allowExecution: false, mockSdk: true, authorFacing: true, generatedAt: 'deterministic', onInspectionProgress, sdkUsageInputKind: 'artifact' };
  const started = performance.now(), cpuStarted = process.cpuUsage();
  let aggregate = null;
  if (config.arm === 'separate') {
    for (const name of names) {
      const targetOpenClaw = await prepare();
      const result = await stage('inspect', () => pluginRoot.runCheck({ ...common, targetOpenClaw, pluginRoot: path.join(config.corpus, name), outDir: path.join(config.outputs, name) }));
      reports[name] = JSON.parse(await readFile(result.paths.jsonPath, 'utf8'));
    }
  } else {
    const targetOpenClaw = await prepare();
    const result = await stage('inspect', () => batch.run({ ...common, rootDir: config.corpus, outDir: config.outputs, targetOpenClaw, concurrency: config.concurrency, keepPluginReports: true }));
    aggregate = result.report;
    assert.deepEqual(aggregate.plugins.map(plugin => plugin.relativePath), names);
    assert.equal(aggregate.summary.pluginCount, names.length);
    for (const name of names) {
      reports[name] = JSON.parse(await readFile(path.join(config.outputs, 'plugins', name, 'plugin-inspector-report.json'), 'utf8'));
      assert.equal(aggregate.plugins.find(plugin => plugin.relativePath === name).status, reports[name].status);
    }
  }
  const apiWallMs = performance.now() - started, cpu = process.cpuUsage(cpuStarted);
  assert.equal(invalidEvent, false, 'invalid or excessive phase events');
  assert.equal(replay.count(), config.arm === 'separate' ? names.length : 1);
  assert.ok(events.some(event => event.phase === 'fixture' && event.event === 'end'));
  assert.ok(events.some(event => event.phase === 'sdk' && event.event === 'end'));
  const fixtureEnds = events.filter(event => event.phase === 'fixture' && event.event === 'end');
  const sdkEnds = events.filter(event => event.phase === 'sdk' && event.event === 'end');
  for (const [name, report] of Object.entries(reports)) {
    assert.equal(report.sdkUsage.inputKind, 'artifact', `${name}: artifact option was not honored`);
    assert.ok(report.sdkUsage.coverage.filesAnalyzed > 2, `${name}: runtime code was not analyzed`);
    assert.ok(!report.sdkUsage.unknowns.some(item => item.reason.startsWith('Declared plugin entrypoint could not be resolved')), `${name}: unresolved declared runtime entrypoint`);
    const expected = report.fixtures?.map(fixture => fixture.id) ?? [];
    assert.ok(expected.length > 0, `${name}: no inspected fixtures`);
    for (const id of expected) {
      assert.ok(fixtureEnds.some(event => event.fixtureId === id), `${name}: missing fixture completion`);
      assert.ok(sdkEnds.some(event => event.fixtureId === id), `${name}: missing SDK completion`);
    }
  }
  assert.equal(fixtureEnds.length, Object.values(reports).reduce((n, report) => n + report.fixtures.length, 0));
  assert.ok(!events.some(event => event.event === 'error'), 'phase error invalidates performance sample');
  const prefixes = [[config.corpus, '<corpus>'], [config.outputs, '<outputs>'], [config.cache, '<cache>'], [path.dirname(path.dirname(config.inspector)), '<inspector>']];
  const normalized = canonical(reports, prefixes);
  const resource = process.resourceUsage();
  const reportTargets = Object.values(normalized).map(report => report.targetOpenClaw);
  const targetHashes = (config.arm === 'separate' ? reportTargets : reportTargets.slice(0, 1)).map(target => sha256(JSON.stringify(target)));
  await writeFile(output, JSON.stringify({ arm: config.arm, concurrency: config.concurrency, apiWallMs, cpu, resource, peakRssBytes: resource.maxRSS * 1024, stages, events, metadataRequests: replay.count(), targetHashes, reports: normalized, digest: sha256(JSON.stringify(normalized)), aggregate: canonical(aggregate, prefixes), outputIdentity: await contentIdentity(config.outputs) }));
}

async function parent(values) {
  const inspector = path.resolve(values.inspector), base = path.resolve(values.work), output = path.resolve(values.out);
  const pairs = Number(values.pairs ?? 20);
  const plan = order(pairs);
  assert.equal(process.version, 'v24.22.1', 'frozen experiment Node version');
  const sourceRoot = path.dirname(path.dirname(inspector));
  assert.equal(execFileSync('git', ['-C', sourceRoot, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), values.sha);
  await mkdir(base, { recursive: true });
  const scratch = await mkdtemp(path.join(base, 'prepared-host-'));
  const evidence = { schema: 1, version, inputKind: 'artifact', node: process.version, platform: `${process.platform}-${process.arch}`, source: values.sha, protocol: `fresh-process, warm-disk-cache; ${pairs} alternating AB/BA pairs; no claimed Rust comparison`, samples: [], status: 'preparing' };
  const started = Date.now();
  const cancellation = new AbortController();
  const cancel = () => cancellation.abort(new Error('experiment cancelled'));
  process.once('SIGINT', cancel);
  process.once('SIGTERM', cancel);
  const deadline = setTimeout(cancel, 50 * 60 * 1000);
  const nativeFetch = globalThis.fetch;
  const metadataRecords = new Map();
  const boundedFetch = async (url, init = {}) => {
    assert.equal(new URL(url).hostname, 'registry.npmjs.org', 'setup registry origin');
    const response = await nativeFetch(url, { ...init, signal: AbortSignal.any([cancellation.signal, AbortSignal.timeout(60000), ...(init.signal ? [init.signal] : [])]) });
    const reader = response.body?.getReader();
    const parts = [];
    let size = 0;
    try {
      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 256 * 1024 * 1024) throw new Error('setup response exceeded 256 MiB');
        parts.push(value);
      }
    } finally { if (reader) { await reader.cancel(); reader.releaseLock(); } }
    const bytes = Buffer.concat(parts);
    if (response.ok && !String(url).endsWith('.tgz')) {
      const item = JSON.parse(bytes);
      metadataRecords.set(String(url), { name: item.name, version: item.version, dist: item.dist });
    }
    return new Response(bytes, { status: response.status, headers: response.headers });
  };
  try {
    const { openClawTargets } = await import(pathToFileURL(inspector).href);
    const { downloadNpmPackage } = await import(pathToFileURL(path.join(path.dirname(path.dirname(inspector)), 'scripts/lib/npm-package.mjs')).href);
    const metadata = path.join(scratch, 'metadata.json'), cache = path.join(scratch, 'cache'), inputs = path.join(scratch, 'inputs');
    let metadataBytes;
    const requests = [];
    const recordingFetch = async (url, init) => {
      requests.push(String(url));
      const response = await boundedFetch(url, init);
      if (String(url) === metadataUrl) metadataBytes = Buffer.from(await response.clone().arrayBuffer());
      return response;
    };
    const target = await openClawTargets.prepare(await openClawTargets.resolveVersion(version, { fetch: recordingFetch }), { cacheDir: cache, fetch: recordingFetch });
    assert.ok(metadataBytes);
    await writeFile(metadata, metadataBytes);
    globalThis.fetch = boundedFetch;
    for (const name of names) {
      const root = await downloadNpmPackage(`@openclaw/${name}`, version, path.join(inputs, name));
      const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
      assert.equal(pkg.name, `@openclaw/${name}`);
      assert.equal(pkg.version, version);
      if (!existsSync(path.join(root, '.plugin-inspector.json')) && !existsSync(path.join(root, 'plugin-inspector.config.json')) && !pkg.pluginInspector && !pkg['plugin-inspector']) {
        await writeFile(path.join(root, '.plugin-inspector.json'), JSON.stringify({ version: 1, plugin: { id: name } }));
      }
    }
    globalThis.fetch = nativeFetch;
    evidence.inputs = { cache: await contentIdentity(cache), plugins: await contentIdentity(inputs), metadataSha256: sha256(metadataBytes), source: target.source, artifacts: [...metadataRecords.values()], requests };
    evidence.status = 'running';
    let reference, aggregate;
    for (const trial of [...plan.flat(), { pair: pairs, arm: 'batch', concurrency: 4 }]) {
      assert.ok(Date.now() - started < 50 * 60 * 1000, 'experiment exceeded 50-minute budget');
      const workspace = await mkdtemp(path.join(scratch, 'trial-'));
      try {
        const corpus = path.join(workspace, 'corpus'), outputs = path.join(workspace, 'reports');
        await mkdir(corpus);
        for (const name of names) await cp(path.join(inputs, name, 'package'), path.join(corpus, name), { recursive: true });
        const before = await contentIdentity(corpus);
        const config = { inspector, metadata, cache, corpus, outputs, arm: trial.arm, concurrency: trial.concurrency ?? 1 };
        const configPath = path.join(workspace, 'config.json'), resultPath = path.join(workspace, 'result.json');
        await writeFile(configPath, JSON.stringify(config));
        const result = await runOwnedChild(configPath, resultPath, 120000, self, cancellation.signal);
        assert.deepEqual(await contentIdentity(corpus), before, 'plugin input mutated');
        assert.deepEqual(await contentIdentity(cache), evidence.inputs.cache, 'prepared cache mutated');
        reference ??= result.reports;
        assert.deepEqual(result.reports, reference, 'full per-plugin reports differ');
        if (result.aggregate) {
          aggregate ??= result.aggregate;
          assert.deepEqual(result.aggregate, aggregate, 'batch aggregate differs');
        }
        const { reports, aggregate: ignored, ...sample } = result;
        evidence.samples.push({ ...trial, ...sample });
        evidence.exampleReports ??= reports;
        console.log(JSON.stringify({ pair: trial.pair, arm: trial.arm, concurrency: config.concurrency, wallMs: result.wallMs, apiWallMs: result.apiWallMs, peakRssBytes: result.peakRssBytes, digest: result.digest }));
        await persist(output, evidence);
      } finally { await rm(workspace, { recursive: true, force: true }); }
    }
    assert.deepEqual(await contentIdentity(inputs), evidence.inputs.plugins);
    evidence.status = pairs === 20 ? 'protocol-complete' : 'protocol-screen-only';
  } catch (error) {
    evidence.status = 'failed';
    evidence.failure = { name: error.name, message: error.message };
    process.exitCode = 1;
  } finally {
    clearTimeout(deadline);
    process.removeListener('SIGINT', cancel);
    process.removeListener('SIGTERM', cancel);
    globalThis.fetch = nativeFetch;
    evidence.elapsedMs = Date.now() - started;
    try { await persist(output, evidence); }
    finally { await rm(scratch, { recursive: true, force: true }); }
  }
}

async function persist(file, data) {
  const text = JSON.stringify(data, null, 2) + '\n';
  if (Buffer.byteLength(text) > 8 * 1024 * 1024) throw new Error('evidence exceeds 8 MiB budget');
  await writeFile(file, text);
}

if (process.argv[1] && path.resolve(process.argv[1]) === self) {
  const { values } = parseArgs({ options: { child: { type: 'string' }, inspector: { type: 'string' }, work: { type: 'string' }, out: { type: 'string' }, sha: { type: 'string' }, pairs: { type: 'string' } } });
  if (values.child) await child(values.child, values.out);
  else {
    for (const key of ['inspector', 'work', 'out', 'sha']) assert.ok(values[key], `--${key} required`);
    await parent(values);
  }
}
