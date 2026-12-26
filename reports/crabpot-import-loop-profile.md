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
| p50WallMs                      | 4244     |
| p95WallMs                      | 5046     |
| p50PluginWallDeltaMs           | 1        |
| p95PluginWallDeltaMs           | 803      |
| maxPluginPeakRssDeltaMb        | 2.5 MB   |
| maxPluginCpuDeltaMsEstimate    | 1154 ms  |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 46.4 ms  |
| p95OpenClawImportMs            | 49.1 ms  |
| p50OpenClawActivationMs        | 0.7 ms   |
| p95OpenClawActivationMs        | 0.8 ms   |
| maxPeakRssMb                   | 814.3 MB |
| maxCpuMsEstimate               | 7316 ms  |
| baselineReferenceWallMs        | 4243 ms  |
| baselineReferencePeakRssMb     | 811.8 MB |
| baselineReferenceCpuMsEstimate | 6162 ms  |
| statSampleCount                | 496      |
| rssSampleCount                 | 496      |
| cpuSampleCount                 | 496      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 4243 ms                                  |
| referencePeakRssMb     | 811.8 MB                                 |
| referenceCpuMsEstimate | 6162 ms                                  |
| maxWallMs              | 9041 ms                                  |
| maxPeakRssMb           | 1009.3 MB                                |
| maxCpuMsEstimate       | 8519 ms                                  |
| statSampleCount        | 694                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 49.1 ms         | 0.8 ms            | 1 ms              | 2.5 MB           | 9 ms             | 4244 ms  | 814.3 MB     | 6171 ms          | 169/169         | 0    |
| 1   | captured | 2        | 46.4 ms         | 0.7 ms            | 0 ms              | 0.5 MB           | 0 ms             | 4177 ms  | 812.3 MB     | 6055 ms          | 166/166         | 0    |
| 2   | captured | 2        | 44 ms           | 0.6 ms            | 803 ms            | 0 MB             | 1154 ms          | 5046 ms  | 807.4 MB     | 7316 ms          | 161/161         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-OcW67Y` in the system temp directory.
