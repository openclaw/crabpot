import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

// One whole-corpus inspection (~6 min on ubuntu-latest at 59 fixtures) feeds
// every compatibility producer. Profilers measure that inspection once, then
// let each producer reuse it so their samples isolate the producer's own cost.
export const inspectionSnapshotEnv = "CRABPOT_INSPECTION_SNAPSHOT";
const snapshotVersion = 1;

/** Inputs that select what an inspection observes; a snapshot is valid only for the same selection. */
export function inspectionSnapshotKey(options = {}) {
  return {
    fixtureSet: options.fixtureSet ?? process.env.CRABPOT_FIXTURE_SET ?? null,
    pluginTrack: process.env.CRABPOT_PLUGIN_TRACK || null,
    openclawPath: options.openclawPath === undefined ? null : options.openclawPath,
    generatedAt: options.generatedAt ?? process.env.CRABPOT_REPORT_GENERATED_AT ?? "deterministic",
    executionResultsPath: options.executionResultsPath ?? null,
  };
}

export function writeInspectionSnapshot(snapshotPath, input, options = {}) {
  writeFileSync(snapshotPath, JSON.stringify({ version: snapshotVersion, key: inspectionSnapshotKey(options), input }));
}

/** Read the snapshot named by CRABPOT_INSPECTION_SNAPSHOT; null when none is configured. */
export function readInspectionSnapshot(options = {}, env = process.env) {
  const snapshotPath = env[inspectionSnapshotEnv];
  if (!snapshotPath) return null;
  let snapshot;
  try {
    snapshot = JSON.parse(readFileSync(path.resolve(snapshotPath), "utf8"));
  } catch (error) {
    throw new Error(`${inspectionSnapshotEnv} is set but ${snapshotPath} is unreadable: ${error.message}`);
  }
  const expected = JSON.stringify(inspectionSnapshotKey(options));
  if (snapshot?.version !== snapshotVersion || JSON.stringify(snapshot.key) !== expected) {
    throw new Error(`${inspectionSnapshotEnv} ${snapshotPath} was captured for ${JSON.stringify(snapshot?.key)}, not ${expected}`);
  }
  return snapshot.input;
}
