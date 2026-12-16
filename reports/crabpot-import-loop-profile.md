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
| p50WallMs                      | 5196     |
| p95WallMs                      | 5223     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 0        |
| maxPluginPeakRssDeltaMb        | 0 MB     |
| maxPluginCpuDeltaMsEstimate    | 0 ms     |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 72.6 ms  |
| p95OpenClawImportMs            | 86.1 ms  |
| p50OpenClawActivationMs        | 0.9 ms   |
| p95OpenClawActivationMs        | 0.9 ms   |
| maxPeakRssMb                   | 813.5 MB |
| maxCpuMsEstimate               | 7505 ms  |
| baselineReferenceWallMs        | 5421 ms  |
| baselineReferencePeakRssMb     | 816.9 MB |
| baselineReferenceCpuMsEstimate | 7757 ms  |
| statSampleCount                | 619      |
| rssSampleCount                 | 619      |
| cpuSampleCount                 | 619      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 5421 ms                                  |
| referencePeakRssMb     | 816.9 MB                                 |
| referenceCpuMsEstimate | 7757 ms                                  |
| maxWallMs              | 11510 ms                                 |
| maxPeakRssMb           | 989.1 MB                                 |
| maxCpuMsEstimate       | 10293 ms                                 |
| statSampleCount        | 878                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 72.1 ms         | 0.9 ms            | 0 ms              | 0 MB             | 0 ms             | 5196 ms  | 812.9 MB     | 7505 ms          | 206/206         | 0    |
| 1   | captured | 2        | 86.1 ms         | 0.9 ms            | 0 ms              | 0 MB             | 0 ms             | 5196 ms  | 806.6 MB     | 7450 ms          | 206/206         | 0    |
| 2   | captured | 2        | 72.6 ms         | 0.9 ms            | 0 ms              | 0 MB             | 0 ms             | 5223 ms  | 813.5 MB     | 7472 ms          | 207/207         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-wULZBo` in the system temp directory.
