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
| p50WallMs                      | 4668     |
| p95WallMs                      | 4721     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 0        |
| maxPluginPeakRssDeltaMb        | 0 MB     |
| maxPluginCpuDeltaMsEstimate    | 0 ms     |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 49.9 ms  |
| p95OpenClawImportMs            | 51.1 ms  |
| p50OpenClawActivationMs        | 0.9 ms   |
| p95OpenClawActivationMs        | 0.9 ms   |
| maxPeakRssMb                   | 808.4 MB |
| maxCpuMsEstimate               | 6634 ms  |
| baselineReferenceWallMs        | 4722 ms  |
| baselineReferencePeakRssMb     | 808.8 MB |
| baselineReferenceCpuMsEstimate | 6738 ms  |
| statSampleCount                | 557      |
| rssSampleCount                 | 557      |
| cpuSampleCount                 | 557      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 4722 ms                                  |
| referencePeakRssMb     | 808.8 MB                                 |
| referenceCpuMsEstimate | 6738 ms                                  |
| maxWallMs              | 10084 ms                                 |
| maxPeakRssMb           | 984.6 MB                                 |
| maxCpuMsEstimate       | 9061 ms                                  |
| statSampleCount        | 774                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 49.9 ms         | 0.8 ms            | 0 ms              | 0 MB             | 0 ms             | 4668 ms  | 808 MB       | 6570 ms          | 185/185         | 0    |
| 1   | captured | 2        | 49.9 ms         | 0.9 ms            | 0 ms              | 0 MB             | 0 ms             | 4664 ms  | 805.6 MB     | 6563 ms          | 185/185         | 0    |
| 2   | captured | 2        | 51.1 ms         | 0.9 ms            | 0 ms              | 0 MB             | 0 ms             | 4721 ms  | 808.4 MB     | 6634 ms          | 187/187         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-a9eDxd` in the system temp directory.
