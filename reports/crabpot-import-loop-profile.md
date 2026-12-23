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
| p50WallMs                      | 5555     |
| p95WallMs                      | 6571     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 946      |
| maxPluginPeakRssDeltaMb        | 8.3 MB   |
| maxPluginCpuDeltaMsEstimate    | 1297 ms  |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 56.8 ms  |
| p95OpenClawImportMs            | 63.4 ms  |
| p50OpenClawActivationMs        | 1 ms     |
| p95OpenClawActivationMs        | 1 ms     |
| maxPeakRssMb                   | 810.4 MB |
| maxCpuMsEstimate               | 9123 ms  |
| baselineReferenceWallMs        | 5625 ms  |
| baselineReferencePeakRssMb     | 802.1 MB |
| baselineReferenceCpuMsEstimate | 7826 ms  |
| statSampleCount                | 661      |
| rssSampleCount                 | 661      |
| cpuSampleCount                 | 661      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 5625 ms                                  |
| referencePeakRssMb     | 802.1 MB                                 |
| referenceCpuMsEstimate | 7826 ms                                  |
| maxWallMs              | 11144 ms                                 |
| maxPeakRssMb           | 980 MB                                   |
| maxCpuMsEstimate       | 10210 ms                                 |
| statSampleCount        | 888                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 56.8 ms         | 1 ms              | 0 ms              | 1.8 MB           | 0 ms             | 5529 ms  | 803.9 MB     | 7643 ms          | 220/220         | 0    |
| 1   | captured | 2        | 63.4 ms         | 1 ms              | 946 ms            | 8.3 MB           | 1297 ms          | 6571 ms  | 810.4 MB     | 9123 ms          | 221/221         | 0    |
| 2   | captured | 2        | 56.3 ms         | 1 ms              | 0 ms              | 7 MB             | 0 ms             | 5555 ms  | 809.1 MB     | 7701 ms          | 220/220         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-6FZhax` in the system temp directory.
