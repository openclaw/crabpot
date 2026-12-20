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
| p50WallMs                      | 4256     |
| p95WallMs                      | 4298     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 0        |
| maxPluginPeakRssDeltaMb        | 3.4 MB   |
| maxPluginCpuDeltaMsEstimate    | 0 ms     |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 60.7 ms  |
| p95OpenClawImportMs            | 61 ms    |
| p50OpenClawActivationMs        | 0.8 ms   |
| p95OpenClawActivationMs        | 0.9 ms   |
| maxPeakRssMb                   | 817.7 MB |
| maxCpuMsEstimate               | 6208 ms  |
| baselineReferenceWallMs        | 4384 ms  |
| baselineReferencePeakRssMb     | 814.3 MB |
| baselineReferenceCpuMsEstimate | 6435 ms  |
| statSampleCount                | 508      |
| rssSampleCount                 | 508      |
| cpuSampleCount                 | 508      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 4384 ms                                  |
| referencePeakRssMb     | 814.3 MB                                 |
| referenceCpuMsEstimate | 6435 ms                                  |
| maxWallMs              | 10022 ms                                 |
| maxPeakRssMb           | 1007.8 MB                                |
| maxCpuMsEstimate       | 9010 ms                                  |
| statSampleCount        | 746                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 60 ms           | 0.9 ms            | 0 ms              | 0.1 MB           | 0 ms             | 4298 ms  | 814.4 MB     | 6208 ms          | 170/170         | 0    |
| 1   | captured | 2        | 60.7 ms         | 0.8 ms            | 0 ms              | 0 MB             | 0 ms             | 4246 ms  | 811.6 MB     | 6177 ms          | 169/169         | 0    |
| 2   | captured | 2        | 61 ms           | 0.8 ms            | 0 ms              | 3.4 MB           | 0 ms             | 4256 ms  | 817.7 MB     | 6131 ms          | 169/169         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-RT5U9R` in the system temp directory.
