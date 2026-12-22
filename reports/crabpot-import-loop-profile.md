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
| p50WallMs                      | 6659     |
| p95WallMs                      | 6902     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 200      |
| maxPluginPeakRssDeltaMb        | 7.9 MB   |
| maxPluginCpuDeltaMsEstimate    | 283 ms   |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 87.3 ms  |
| p95OpenClawImportMs            | 92.4 ms  |
| p50OpenClawActivationMs        | 1.2 ms   |
| p95OpenClawActivationMs        | 1.3 ms   |
| maxPeakRssMb                   | 815.1 MB |
| maxCpuMsEstimate               | 9716 ms  |
| baselineReferenceWallMs        | 6702 ms  |
| baselineReferencePeakRssMb     | 807.2 MB |
| baselineReferenceCpuMsEstimate | 9433 ms  |
| statSampleCount                | 798      |
| rssSampleCount                 | 798      |
| cpuSampleCount                 | 798      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 6702 ms                                  |
| referencePeakRssMb     | 807.2 MB                                 |
| referenceCpuMsEstimate | 9433 ms                                  |
| maxWallMs              | 14185 ms                                 |
| maxPeakRssMb           | 991.5 MB                                 |
| maxCpuMsEstimate       | 12687 ms                                 |
| statSampleCount        | 1093                                     |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 86.5 ms         | 1.3 ms            | 200 ms            | 0 MB             | 283 ms           | 6902 ms  | 805.3 MB     | 9716 ms          | 272/272         | 0    |
| 1   | captured | 2        | 92.4 ms         | 1.2 ms            | 0 ms              | 7.9 MB           | 0 ms             | 6641 ms  | 815.1 MB     | 9339 ms          | 263/263         | 0    |
| 2   | captured | 2        | 87.3 ms         | 1.2 ms            | 0 ms              | 0 MB             | 0 ms             | 6659 ms  | 805.3 MB     | 9328 ms          | 263/263         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-iyzZD9` in the system temp directory.
