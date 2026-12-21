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
| p50WallMs                      | 3660     |
| p95WallMs                      | 3726     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 54       |
| maxPluginPeakRssDeltaMb        | 0 MB     |
| maxPluginCpuDeltaMsEstimate    | 94 ms    |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 55 ms    |
| p95OpenClawImportMs            | 55.6 ms  |
| p50OpenClawActivationMs        | 0.7 ms   |
| p95OpenClawActivationMs        | 0.7 ms   |
| maxPeakRssMb                   | 832.3 MB |
| maxCpuMsEstimate               | 5594 ms  |
| baselineReferenceWallMs        | 3672 ms  |
| baselineReferencePeakRssMb     | 835.6 MB |
| baselineReferenceCpuMsEstimate | 5500 ms  |
| statSampleCount                | 436      |
| rssSampleCount                 | 436      |
| cpuSampleCount                 | 436      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 3672 ms                                  |
| referencePeakRssMb     | 835.6 MB                                 |
| referenceCpuMsEstimate | 5500 ms                                  |
| maxWallMs              | 8709 ms                                  |
| maxPeakRssMb           | 1007.5 MB                                |
| maxCpuMsEstimate       | 8121 ms                                  |
| statSampleCount        | 637                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 55.6 ms         | 0.7 ms            | 0 ms              | 0 MB             | 0 ms             | 3658 ms  | 832.3 MB     | 5445 ms          | 145/145         | 0    |
| 1   | captured | 2        | 54.6 ms         | 0.7 ms            | 54 ms             | 0 MB             | 94 ms            | 3726 ms  | 817.5 MB     | 5594 ms          | 146/146         | 0    |
| 2   | captured | 2        | 55 ms           | 0.6 ms            | 0 ms              | 0 MB             | 86 ms            | 3660 ms  | 815.8 MB     | 5586 ms          | 145/145         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-Rr3MAr` in the system temp directory.
