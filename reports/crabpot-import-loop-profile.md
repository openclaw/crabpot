# Crabpot Import Loop Profile

Generated: deterministic
Mode: openclaw-loader-lifecycle-profile
Entrypoint: test/fixtures/lazy-import-plugin.mjs

## Summary

| Metric                         | Value    |
| ------------------------------ | -------- |
| runs                           | 3        |
| baselineRuns                   | 3        |
| baselineFailCount              | 0        |
| p50WallMs                      | 7198     |
| p95WallMs                      | 8226     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 944      |
| maxPluginPeakRssDeltaMb        | 0 MB     |
| maxPluginCpuDeltaMsEstimate    | 1342 ms  |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 70.1 ms  |
| p95OpenClawImportMs            | 72.3 ms  |
| p50OpenClawActivationMs        | 1.4 ms   |
| p95OpenClawActivationMs        | 1.4 ms   |
| maxPeakRssMb                   | 808.3 MB |
| maxCpuMsEstimate               | 11136 ms |
| baselineReferenceWallMs        | 7282 ms  |
| baselineReferencePeakRssMb     | 809.5 MB |
| baselineReferenceCpuMsEstimate | 9794 ms  |
| statSampleCount                | 854      |
| rssSampleCount                 | 854      |
| cpuSampleCount                 | 854      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 7282 ms                                  |
| referencePeakRssMb     | 809.5 MB                                 |
| referenceCpuMsEstimate | 9794 ms                                  |
| maxWallMs              | 14550 ms                                 |
| maxPeakRssMb           | 850.1 MB                                 |
| maxCpuMsEstimate       | 12909 ms                                 |
| statSampleCount        | 1151                                     |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 70.1 ms         | 1.3 ms            | 0 ms              | 0 MB             | 0 ms             | 7186 ms  | 808.3 MB     | 9662 ms          | 284/284         | 0    |
| 1   | captured | 2        | 69.5 ms         | 1.4 ms            | 0 ms              | 0 MB             | 0 ms             | 7198 ms  | 808 MB       | 9660 ms          | 284/284         | 0    |
| 2   | captured | 2        | 72.3 ms         | 1.4 ms            | 944 ms            | 0 MB             | 1342 ms          | 8226 ms  | 808.2 MB     | 11136 ms         | 286/286         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-3FuOZ4` in the system temp directory.
