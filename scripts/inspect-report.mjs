#!/usr/bin/env node
import { pathToFileURL } from "node:url";
import { readOptionValue } from "./cli-args.mjs";
import { inspectionSnapshotEnv, writeInspectionSnapshot } from "./inspection-snapshot.mjs";
import { inspectReport } from "./report-lib.mjs";

// Run the whole-corpus compatibility inspection once and persist it so the
// report producers can be profiled without repeating it.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}

async function main(argv = process.argv.slice(2)) {
  let openclawPath;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--openclaw") {
      openclawPath = readOptionValue(argv, index, arg);
      index += 1;
    } else if (arg === "--no-openclaw") {
      openclawPath = false;
    }
  }
  const snapshotPath = process.env[inspectionSnapshotEnv];
  if (!snapshotPath) throw new Error(`${inspectionSnapshotEnv} must name the snapshot to write`);
  const input = await inspectReport({ openclawPath, useSnapshot: false });
  writeInspectionSnapshot(snapshotPath, input, { openclawPath });
  console.log(`compatibility inspection: ${input.inspected.fixtures.length} fixtures -> ${snapshotPath}`);
}
