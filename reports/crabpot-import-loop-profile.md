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
| p50WallMs                      | 5407     |
| p95WallMs                      | 5409     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 0        |
| maxPluginPeakRssDeltaMb        | 0.5 MB   |
| maxPluginCpuDeltaMsEstimate    | 0 ms     |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 54.7 ms  |
| p95OpenClawImportMs            | 54.9 ms  |
| p50OpenClawActivationMs        | 1 ms     |
| p95OpenClawActivationMs        | 1.2 ms   |
| maxPeakRssMb                   | 810 MB   |
| maxCpuMsEstimate               | 7469 ms  |
| baselineReferenceWallMs        | 5473 ms  |
| baselineReferencePeakRssMb     | 809.5 MB |
| baselineReferenceCpuMsEstimate | 7570 ms  |
| statSampleCount                | 644      |
| rssSampleCount                 | 644      |
| cpuSampleCount                 | 644      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 5473 ms                                  |
| referencePeakRssMb     | 809.5 MB                                 |
| referenceCpuMsEstimate | 7570 ms                                  |
| maxWallMs              | 11054 ms                                 |
| maxPeakRssMb           | 1009.5 MB                                |
| maxCpuMsEstimate       | 10064 ms                                 |
| statSampleCount        | 870                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 54.9 ms         | 1 ms              | 0 ms              | 0 MB             | 0 ms             | 5407 ms  | 805.9 MB     | 7469 ms          | 215/215         | 0    |
| 1   | captured | 2        | 54.1 ms         | 1 ms              | 0 ms              | 0 MB             | 0 ms             | 5409 ms  | 799.7 MB     | 7410 ms          | 215/215         | 0    |
| 2   | captured | 2        | 54.7 ms         | 1.2 ms            | 0 ms              | 0.5 MB           | 0 ms             | 5398 ms  | 810 MB       | 7388 ms          | 214/214         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-o5MUts` in the system temp directory.
