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
| p50WallMs                      | 7246     |
| p95WallMs                      | 7267     |
| p50PluginWallDeltaMs           | 78       |
| p95PluginWallDeltaMs           | 99       |
| maxPluginPeakRssDeltaMb        | 9.1 MB   |
| maxPluginCpuDeltaMsEstimate    | 217 ms   |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 71.2 ms  |
| p95OpenClawImportMs            | 73.1 ms  |
| p50OpenClawActivationMs        | 1.4 ms   |
| p95OpenClawActivationMs        | 1.5 ms   |
| maxPeakRssMb                   | 811.5 MB |
| maxCpuMsEstimate               | 9813 ms  |
| baselineReferenceWallMs        | 7168 ms  |
| baselineReferencePeakRssMb     | 802.4 MB |
| baselineReferenceCpuMsEstimate | 9596 ms  |
| statSampleCount                | 859      |
| rssSampleCount                 | 859      |
| cpuSampleCount                 | 859      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 7168 ms                                  |
| referencePeakRssMb     | 802.4 MB                                 |
| referenceCpuMsEstimate | 9596 ms                                  |
| maxWallMs              | 14721 ms                                 |
| maxPeakRssMb           | 974.7 MB                                 |
| maxCpuMsEstimate       | 12870 ms                                 |
| statSampleCount        | 1150                                     |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 73.1 ms         | 1.5 ms            | 78 ms             | 5.2 MB           | 217 ms           | 7246 ms  | 807.6 MB     | 9813 ms          | 287/287         | 0    |
| 1   | captured | 2        | 69.9 ms         | 1.4 ms            | 99 ms             | 9.1 MB           | 133 ms           | 7267 ms  | 811.5 MB     | 9729 ms          | 288/288         | 0    |
| 2   | captured | 2        | 71.2 ms         | 1.3 ms            | 0 ms              | 3.9 MB           | 66 ms            | 7149 ms  | 806.3 MB     | 9662 ms          | 284/284         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-0VeGuK` in the system temp directory.
