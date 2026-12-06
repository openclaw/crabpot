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
| p50WallMs                      | 6745     |
| p95WallMs                      | 7015     |
| p50PluginWallDeltaMs           | 99       |
| p95PluginWallDeltaMs           | 369      |
| maxPluginPeakRssDeltaMb        | 11.9 MB  |
| maxPluginCpuDeltaMsEstimate    | 402 ms   |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 89 ms    |
| p95OpenClawImportMs            | 92.3 ms  |
| p50OpenClawActivationMs        | 1.3 ms   |
| p95OpenClawActivationMs        | 1.4 ms   |
| maxPeakRssMb                   | 812 MB   |
| maxCpuMsEstimate               | 9777 ms  |
| baselineReferenceWallMs        | 6646 ms  |
| baselineReferencePeakRssMb     | 800.1 MB |
| baselineReferenceCpuMsEstimate | 9375 ms  |
| statSampleCount                | 806      |
| rssSampleCount                 | 806      |
| cpuSampleCount                 | 806      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 6646 ms                                  |
| referencePeakRssMb     | 800.1 MB                                 |
| referenceCpuMsEstimate | 9375 ms                                  |
| maxWallMs              | 14257 ms                                 |
| maxPeakRssMb           | 1028.1 MB                                |
| maxCpuMsEstimate       | 12611 ms                                 |
| statSampleCount        | 1092                                     |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 92.3 ms         | 1.4 ms            | 369 ms            | 10.8 MB          | 402 ms           | 7015 ms  | 810.9 MB     | 9777 ms          | 276/276         | 0    |
| 1   | captured | 2        | 88.6 ms         | 1.3 ms            | 99 ms             | 11.9 MB          | 125 ms           | 6745 ms  | 812 MB       | 9500 ms          | 267/267         | 0    |
| 2   | captured | 2        | 89 ms           | 1.2 ms            | 10 ms             | 2 MB             | 42 ms            | 6656 ms  | 802.1 MB     | 9417 ms          | 263/263         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-hOiBtu` in the system temp directory.
