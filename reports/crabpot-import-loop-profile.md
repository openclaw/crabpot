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
| p50WallMs                      | 4220     |
| p95WallMs                      | 4226     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 0        |
| maxPluginPeakRssDeltaMb        | 0 MB     |
| maxPluginCpuDeltaMsEstimate    | 0 ms     |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 50.6 ms  |
| p95OpenClawImportMs            | 53.3 ms  |
| p50OpenClawActivationMs        | 0.7 ms   |
| p95OpenClawActivationMs        | 0.8 ms   |
| maxPeakRssMb                   | 811.3 MB |
| maxCpuMsEstimate               | 6196 ms  |
| baselineReferenceWallMs        | 4397 ms  |
| baselineReferencePeakRssMb     | 812.6 MB |
| baselineReferenceCpuMsEstimate | 6418 ms  |
| statSampleCount                | 499      |
| rssSampleCount                 | 499      |
| cpuSampleCount                 | 499      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 4397 ms                                  |
| referencePeakRssMb     | 812.6 MB                                 |
| referenceCpuMsEstimate | 6418 ms                                  |
| maxWallMs              | 9046 ms                                  |
| maxPeakRssMb           | 975.2 MB                                 |
| maxCpuMsEstimate       | 8606 ms                                  |
| statSampleCount        | 700                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 47.3 ms         | 0.7 ms            | 0 ms              | 0 MB             | 0 ms             | 4226 ms  | 811.3 MB     | 6196 ms          | 168/168         | 0    |
| 1   | captured | 2        | 50.6 ms         | 0.7 ms            | 0 ms              | 0 MB             | 0 ms             | 4104 ms  | 811.3 MB     | 6035 ms          | 163/163         | 0    |
| 2   | captured | 2        | 53.3 ms         | 0.8 ms            | 0 ms              | 0 MB             | 0 ms             | 4220 ms  | 803.7 MB     | 6120 ms          | 168/168         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-5BsjJE` in the system temp directory.
