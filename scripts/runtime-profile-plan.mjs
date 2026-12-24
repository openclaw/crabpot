export const profileCommands = [
  {
    id: "node-boot",
    label: "Node boot",
    category: "baseline",
    args: ["-e", "0"],
    openclaw: false,
  },
  {
    // Whole-corpus scans are measured once per profile: each takes minutes,
    // and their variance is small next to their cost.
    id: "fixture-inspection",
    label: "Fixture inspection",
    category: "fixture-scan",
    args: ["scripts/inspect-fixtures.mjs", "--check"],
    openclaw: false,
    once: true,
  },
  {
    // Shared by every compatibility producer below. Writes the snapshot they
    // read through CRABPOT_INSPECTION_SNAPSHOT, so their samples measure only
    // their own work on top of this inspection.
    id: "compat-inspection",
    label: "Compatibility inspection plus target registry parse",
    category: "compat-inspection",
    args: ["scripts/inspect-report.mjs"],
    openclaw: true,
    once: true,
    writesInspectionSnapshot: true,
  },
  {
    id: "compat-report-registry",
    label: "Compatibility report",
    category: "target-registry",
    args: ["scripts/generate-report.mjs", "--check"],
    openclaw: true,
    readsInspectionSnapshot: true,
  },
  {
    id: "contract-capture",
    label: "Contract capture inventory",
    category: "contract-capture",
    args: ["scripts/capture-contracts.mjs", "--check"],
    openclaw: true,
    readsInspectionSnapshot: true,
  },
  {
    id: "synthetic-probe-plan",
    label: "Synthetic probe plan",
    category: "synthetic-probes",
    args: ["scripts/synthetic-probes.mjs", "--check"],
    openclaw: true,
    readsInspectionSnapshot: true,
  },
  {
    id: "cold-import-readiness",
    label: "Cold import readiness",
    category: "cold-import",
    args: ["scripts/cold-import-readiness.mjs", "--check"],
    openclaw: true,
    readsInspectionSnapshot: true,
  },
  {
    id: "workspace-plan",
    label: "Workspace execution plan",
    category: "workspace-plan",
    args: ["scripts/workspace-plan.mjs", "--check"],
    openclaw: true,
    readsInspectionSnapshot: true,
  },
  {
    id: "platform-probes",
    label: "Platform and loader probes",
    category: "platform-probes",
    args: ["scripts/platform-probes.mjs", "--check"],
    openclaw: true,
    readsInspectionSnapshot: true,
  },
  {
    id: "import-loop-profile",
    label: "Repeated cold import capture loop",
    category: "import-loop",
    args: ["scripts/import-loop-profile.mjs", "--check", "--runs", "2"],
    openclaw: false,
  },
];

/** Samples the profiler takes of one command at the requested run count. */
export function profileCommandRuns(command, runs) {
  return command.once ? 1 : runs;
}

// Every measured child owns its individual command limit; the aggregate
// budget covers each sample the profiler will take.
export function runtimeProfileStepTimeoutMs(args, commandTimeoutMs) {
  const index = args.indexOf("--runs");
  const runs = index < 0 ? 1 : Number.parseInt(args[index + 1], 10);
  if (!Number.isInteger(runs) || runs < 1 || runs > 10) {
    throw new Error("--runs must be an integer between 1 and 10");
  }
  const samples = profileCommands.reduce((sum, command) => sum + profileCommandRuns(command, runs), 0);
  const timeout = samples * commandTimeoutMs;
  if (!Number.isSafeInteger(timeout) || timeout > 2_147_483_647) {
    throw new Error("runtime profile aggregate timeout exceeds the supported timer limit");
  }
  return timeout;
}
