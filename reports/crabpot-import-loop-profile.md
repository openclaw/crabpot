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
| p50WallMs                      | 6549     |
| p95WallMs                      | 6587     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 0        |
| maxPluginPeakRssDeltaMb        | 0 MB     |
| maxPluginCpuDeltaMsEstimate    | 0 ms     |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 66 ms    |
| p95OpenClawImportMs            | 68.8 ms  |
| p50OpenClawActivationMs        | 1.2 ms   |
| p95OpenClawActivationMs        | 1.3 ms   |
| maxPeakRssMb                   | 800.7 MB |
| maxCpuMsEstimate               | 8985 ms  |
| baselineReferenceWallMs        | 6655 ms  |
| baselineReferencePeakRssMb     | 806.9 MB |
| baselineReferenceCpuMsEstimate | 9064 ms  |
| statSampleCount                | 779      |
| rssSampleCount                 | 779      |
| cpuSampleCount                 | 779      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 6655 ms                                  |
| referencePeakRssMb     | 806.9 MB                                 |
| referenceCpuMsEstimate | 9064 ms                                  |
| maxWallMs              | 13621 ms                                 |
| maxPeakRssMb           | 848 MB                                   |
| maxCpuMsEstimate       | 11942 ms                                 |
| statSampleCount        | 1061                                     |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 64.7 ms         | 1.2 ms            | 0 ms              | 0 MB             | 0 ms             | 6533 ms  | 800.7 MB     | 8890 ms          | 258/258         | 0    |
| 1   | captured | 2        | 66 ms           | 1.2 ms            | 0 ms              | 0 MB             | 0 ms             | 6587 ms  | 793.5 MB     | 8937 ms          | 261/261         | 0    |
| 2   | captured | 2        | 68.8 ms         | 1.3 ms            | 0 ms              | 0 MB             | 0 ms             | 6549 ms  | 798.8 MB     | 8985 ms          | 260/260         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-CGJhHP` in the system temp directory.
