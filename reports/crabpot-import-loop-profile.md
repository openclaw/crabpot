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
| p50WallMs                      | 6590     |
| p95WallMs                      | 6602     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 9        |
| maxPluginPeakRssDeltaMb        | 2.8 MB   |
| maxPluginCpuDeltaMsEstimate    | 22 ms    |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 86.6 ms  |
| p95OpenClawImportMs            | 88.2 ms  |
| p50OpenClawActivationMs        | 1.3 ms   |
| p95OpenClawActivationMs        | 1.9 ms   |
| maxPeakRssMb                   | 806.2 MB |
| maxCpuMsEstimate               | 9269 ms  |
| baselineReferenceWallMs        | 6593 ms  |
| baselineReferencePeakRssMb     | 803.4 MB |
| baselineReferenceCpuMsEstimate | 9247 ms  |
| statSampleCount                | 781      |
| rssSampleCount                 | 781      |
| cpuSampleCount                 | 781      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 6593 ms                                  |
| referencePeakRssMb     | 803.4 MB                                 |
| referenceCpuMsEstimate | 9247 ms                                  |
| maxWallMs              | 14528 ms                                 |
| maxPeakRssMb           | 1017.9 MB                                |
| maxCpuMsEstimate       | 12745 ms                                 |
| statSampleCount        | 1097                                     |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 86.6 ms         | 1.3 ms            | 9 ms              | 2.8 MB           | 22 ms            | 6602 ms  | 806.2 MB     | 9269 ms          | 261/261         | 0    |
| 1   | captured | 2        | 88.2 ms         | 1.3 ms            | 0 ms              | 0.4 MB           | 6 ms             | 6590 ms  | 803.8 MB     | 9253 ms          | 260/260         | 0    |
| 2   | captured | 2        | 85.9 ms         | 1.9 ms            | 0 ms              | 0 MB             | 0 ms             | 6575 ms  | 794 MB       | 9231 ms          | 260/260         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-3JfCGO` in the system temp directory.
