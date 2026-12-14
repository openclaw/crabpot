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
| p50WallMs                      | 5090     |
| p95WallMs                      | 5211     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 36       |
| maxPluginPeakRssDeltaMb        | 0 MB     |
| maxPluginCpuDeltaMsEstimate    | 171 ms   |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 70.7 ms  |
| p95OpenClawImportMs            | 71.4 ms  |
| p50OpenClawActivationMs        | 1 ms     |
| p95OpenClawActivationMs        | 1 ms     |
| maxPeakRssMb                   | 811.3 MB |
| maxCpuMsEstimate               | 7559 ms  |
| baselineReferenceWallMs        | 5175 ms  |
| baselineReferencePeakRssMb     | 811.4 MB |
| baselineReferenceCpuMsEstimate | 7388 ms  |
| statSampleCount                | 608      |
| rssSampleCount                 | 608      |
| cpuSampleCount                 | 608      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 5175 ms                                  |
| referencePeakRssMb     | 811.4 MB                                 |
| referenceCpuMsEstimate | 7388 ms                                  |
| maxWallMs              | 11141 ms                                 |
| maxPeakRssMb           | 1004.6 MB                                |
| maxCpuMsEstimate       | 10150 ms                                 |
| statSampleCount        | 851                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 70.7 ms         | 1 ms              | 36 ms             | 0 MB             | 171 ms           | 5211 ms  | 811.3 MB     | 7559 ms          | 205/205         | 0    |
| 1   | captured | 2        | 68.6 ms         | 1 ms              | 0 ms              | 0 MB             | 0 ms             | 5090 ms  | 806.8 MB     | 7333 ms          | 202/202         | 0    |
| 2   | captured | 2        | 71.4 ms         | 0.9 ms            | 0 ms              | 0 MB             | 0 ms             | 5083 ms  | 807.4 MB     | 7254 ms          | 201/201         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-9UamdL` in the system temp directory.
