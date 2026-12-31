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
| p50WallMs                      | 7120     |
| p95WallMs                      | 7301     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 102      |
| maxPluginPeakRssDeltaMb        | 0 MB     |
| maxPluginCpuDeltaMsEstimate    | 0 ms     |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 74.5 ms  |
| p95OpenClawImportMs            | 74.7 ms  |
| p50OpenClawActivationMs        | 1.3 ms   |
| p95OpenClawActivationMs        | 1.3 ms   |
| maxPeakRssMb                   | 806.8 MB |
| maxCpuMsEstimate               | 9639 ms  |
| baselineReferenceWallMs        | 7199 ms  |
| baselineReferencePeakRssMb     | 807.2 MB |
| baselineReferenceCpuMsEstimate | 9740 ms  |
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
| referenceWallMs        | 7199 ms                                  |
| referencePeakRssMb     | 807.2 MB                                 |
| referenceCpuMsEstimate | 9740 ms                                  |
| maxWallMs              | 14568 ms                                 |
| maxPeakRssMb           | 969.8 MB                                 |
| maxCpuMsEstimate       | 12843 ms                                 |
| statSampleCount        | 1149                                     |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 74.5 ms         | 1.3 ms            | 102 ms            | 0 MB             | 0 ms             | 7301 ms  | 806.8 MB     | 9639 ms          | 291/291         | 0    |
| 1   | captured | 2        | 74.7 ms         | 1.3 ms            | 0 ms              | 0 MB             | 0 ms             | 7120 ms  | 799.5 MB     | 9585 ms          | 283/283         | 0    |
| 2   | captured | 2        | 69.2 ms         | 1.3 ms            | 0 ms              | 0 MB             | 0 ms             | 7072 ms  | 799.7 MB     | 9509 ms          | 280/280         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-3ZtQ5t` in the system temp directory.
