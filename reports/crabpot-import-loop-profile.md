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
| p50WallMs                      | 5492     |
| p95WallMs                      | 5499     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 0        |
| maxPluginPeakRssDeltaMb        | 0.4 MB   |
| maxPluginCpuDeltaMsEstimate    | 0 ms     |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 55.6 ms  |
| p95OpenClawImportMs            | 55.9 ms  |
| p50OpenClawActivationMs        | 1 ms     |
| p95OpenClawActivationMs        | 1.1 ms   |
| maxPeakRssMb                   | 807.9 MB |
| maxCpuMsEstimate               | 7553 ms  |
| baselineReferenceWallMs        | 5559 ms  |
| baselineReferencePeakRssMb     | 807.5 MB |
| baselineReferenceCpuMsEstimate | 7647 ms  |
| statSampleCount                | 651      |
| rssSampleCount                 | 651      |
| cpuSampleCount                 | 651      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 5559 ms                                  |
| referencePeakRssMb     | 807.5 MB                                 |
| referenceCpuMsEstimate | 7647 ms                                  |
| maxWallMs              | 11162 ms                                 |
| maxPeakRssMb           | 1010.3 MB                                |
| maxCpuMsEstimate       | 10130 ms                                 |
| statSampleCount        | 881                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 54.5 ms         | 1.1 ms            | 0 ms              | 0 MB             | 0 ms             | 5492 ms  | 793.1 MB     | 7533 ms          | 218/218         | 0    |
| 1   | captured | 2        | 55.9 ms         | 1 ms              | 0 ms              | 0.4 MB           | 0 ms             | 5416 ms  | 807.9 MB     | 7418 ms          | 215/215         | 0    |
| 2   | captured | 2        | 55.6 ms         | 1 ms              | 0 ms              | 0 MB             | 0 ms             | 5499 ms  | 786.5 MB     | 7553 ms          | 218/218         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-SnAYdf` in the system temp directory.
