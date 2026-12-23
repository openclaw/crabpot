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
| p50WallMs                      | 7107     |
| p95WallMs                      | 8061     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 0        |
| maxPluginPeakRssDeltaMb        | 0 MB     |
| maxPluginCpuDeltaMsEstimate    | 0 ms     |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 69.7 ms  |
| p95OpenClawImportMs            | 70.2 ms  |
| p50OpenClawActivationMs        | 1.3 ms   |
| p95OpenClawActivationMs        | 1.4 ms   |
| maxPeakRssMb                   | 808.3 MB |
| maxCpuMsEstimate               | 10968 ms |
| baselineReferenceWallMs        | 8114 ms  |
| baselineReferencePeakRssMb     | 810.3 MB |
| baselineReferenceCpuMsEstimate | 11025 ms |
| statSampleCount                | 842      |
| rssSampleCount                 | 842      |
| cpuSampleCount                 | 842      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 8114 ms                                  |
| referencePeakRssMb     | 810.3 MB                                 |
| referenceCpuMsEstimate | 11025 ms                                 |
| maxWallMs              | 14500 ms                                 |
| maxPeakRssMb           | 1006.4 MB                                |
| maxCpuMsEstimate       | 12921 ms                                 |
| statSampleCount        | 1136                                     |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 69.1 ms         | 1.4 ms            | 0 ms              | 0 MB             | 0 ms             | 8061 ms  | 786.1 MB     | 10968 ms         | 280/280         | 0    |
| 1   | captured | 2        | 70.2 ms         | 1.3 ms            | 0 ms              | 0 MB             | 0 ms             | 7107 ms  | 795.9 MB     | 9586 ms          | 281/281         | 0    |
| 2   | captured | 2        | 69.7 ms         | 1.3 ms            | 0 ms              | 0 MB             | 0 ms             | 7098 ms  | 808.3 MB     | 9579 ms          | 281/281         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-50lgyk` in the system temp directory.
