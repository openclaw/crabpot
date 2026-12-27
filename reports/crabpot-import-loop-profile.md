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
| p50WallMs                      | 7420     |
| p95WallMs                      | 7637     |
| p50PluginWallDeltaMs           | 5        |
| p95PluginWallDeltaMs           | 222      |
| maxPluginPeakRssDeltaMb        | 0 MB     |
| maxPluginCpuDeltaMsEstimate    | 114 ms   |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 75.7 ms  |
| p95OpenClawImportMs            | 77.1 ms  |
| p50OpenClawActivationMs        | 1.4 ms   |
| p95OpenClawActivationMs        | 1.5 ms   |
| maxPeakRssMb                   | 805.3 MB |
| maxCpuMsEstimate               | 10176 ms |
| baselineReferenceWallMs        | 7415 ms  |
| baselineReferencePeakRssMb     | 810 MB   |
| baselineReferenceCpuMsEstimate | 10062 ms |
| statSampleCount                | 888      |
| rssSampleCount                 | 888      |
| cpuSampleCount                 | 888      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 7415 ms                                  |
| referencePeakRssMb     | 810 MB                                   |
| referenceCpuMsEstimate | 10062 ms                                 |
| maxWallMs              | 15597 ms                                 |
| maxPeakRssMb           | 994.2 MB                                 |
| maxCpuMsEstimate       | 13656 ms                                 |
| statSampleCount        | 1203                                     |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 77.1 ms         | 1.5 ms            | 5 ms              | 0 MB             | 0 ms             | 7420 ms  | 791.1 MB     | 9925 ms          | 295/295         | 0    |
| 1   | captured | 2        | 73.3 ms         | 1.3 ms            | 222 ms            | 0 MB             | 114 ms           | 7637 ms  | 805.3 MB     | 10176 ms         | 303/303         | 0    |
| 2   | captured | 2        | 75.7 ms         | 1.4 ms            | 0 ms              | 0 MB             | 0 ms             | 7306 ms  | 801.1 MB     | 9888 ms          | 290/290         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-SR2vtX` in the system temp directory.
