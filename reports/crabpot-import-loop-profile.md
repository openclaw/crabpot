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
| p50WallMs                      | 5156     |
| p95WallMs                      | 5157     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 0        |
| maxPluginPeakRssDeltaMb        | 1.4 MB   |
| maxPluginCpuDeltaMsEstimate    | 0 ms     |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 69.1 ms  |
| p95OpenClawImportMs            | 72.1 ms  |
| p50OpenClawActivationMs        | 0.9 ms   |
| p95OpenClawActivationMs        | 1 ms     |
| maxPeakRssMb                   | 818.1 MB |
| maxCpuMsEstimate               | 7383 ms  |
| baselineReferenceWallMs        | 5233 ms  |
| baselineReferencePeakRssMb     | 816.7 MB |
| baselineReferenceCpuMsEstimate | 7522 ms  |
| statSampleCount                | 612      |
| rssSampleCount                 | 612      |
| cpuSampleCount                 | 612      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 5233 ms                                  |
| referencePeakRssMb     | 816.7 MB                                 |
| referenceCpuMsEstimate | 7522 ms                                  |
| maxWallMs              | 10793 ms                                 |
| maxPeakRssMb           | 1058.2 MB                                |
| maxCpuMsEstimate       | 9751 ms                                  |
| statSampleCount        | 841                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 72.1 ms         | 0.9 ms            | 0 ms              | 1.4 MB           | 0 ms             | 5156 ms  | 818.1 MB     | 7337 ms          | 205/205         | 0    |
| 1   | captured | 2        | 69.1 ms         | 0.9 ms            | 0 ms              | 0 MB             | 0 ms             | 5157 ms  | 808.9 MB     | 7383 ms          | 204/204         | 0    |
| 2   | captured | 2        | 68.9 ms         | 1 ms              | 0 ms              | 0 MB             | 0 ms             | 5123 ms  | 808 MB       | 7258 ms          | 203/203         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-T0Y84J` in the system temp directory.
