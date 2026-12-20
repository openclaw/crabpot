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
| p50WallMs                      | 6629     |
| p95WallMs                      | 6677     |
| p50PluginWallDeltaMs           | 13       |
| p95PluginWallDeltaMs           | 61       |
| maxPluginPeakRssDeltaMb        | 0 MB     |
| maxPluginCpuDeltaMsEstimate    | 10 ms    |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 87.3 ms  |
| p95OpenClawImportMs            | 88.3 ms  |
| p50OpenClawActivationMs        | 1.2 ms   |
| p95OpenClawActivationMs        | 1.4 ms   |
| maxPeakRssMb                   | 808.2 MB |
| maxCpuMsEstimate               | 9255 ms  |
| baselineReferenceWallMs        | 6616 ms  |
| baselineReferencePeakRssMb     | 809.9 MB |
| baselineReferenceCpuMsEstimate | 9245 ms  |
| statSampleCount                | 790      |
| rssSampleCount                 | 790      |
| cpuSampleCount                 | 790      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 6616 ms                                  |
| referencePeakRssMb     | 809.9 MB                                 |
| referenceCpuMsEstimate | 9245 ms                                  |
| maxWallMs              | 14469 ms                                 |
| maxPeakRssMb           | 1010.6 MB                                |
| maxCpuMsEstimate       | 12603 ms                                 |
| statSampleCount        | 1098                                     |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 88.3 ms         | 1.4 ms            | 0 ms              | 0 MB             | 10 ms            | 6597 ms  | 808.2 MB     | 9255 ms          | 262/262         | 0    |
| 1   | captured | 2        | 85 ms           | 1.2 ms            | 61 ms             | 0 MB             | 0 ms             | 6677 ms  | 802 MB       | 9189 ms          | 265/265         | 0    |
| 2   | captured | 2        | 87.3 ms         | 1.2 ms            | 13 ms             | 0 MB             | 0 ms             | 6629 ms  | 802.5 MB     | 9223 ms          | 263/263         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-wWuWCJ` in the system temp directory.
