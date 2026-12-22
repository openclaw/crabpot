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
| p50WallMs                      | 4441     |
| p95WallMs                      | 4454     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 0        |
| maxPluginPeakRssDeltaMb        | 0 MB     |
| maxPluginCpuDeltaMsEstimate    | 76 ms    |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 50.2 ms  |
| p95OpenClawImportMs            | 51.6 ms  |
| p50OpenClawActivationMs        | 0.8 ms   |
| p95OpenClawActivationMs        | 0.8 ms   |
| maxPeakRssMb                   | 807.3 MB |
| maxCpuMsEstimate               | 6545 ms  |
| baselineReferenceWallMs        | 4511 ms  |
| baselineReferencePeakRssMb     | 809.5 MB |
| baselineReferenceCpuMsEstimate | 6469 ms  |
| statSampleCount                | 527      |
| rssSampleCount                 | 527      |
| cpuSampleCount                 | 527      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 4511 ms                                  |
| referencePeakRssMb     | 809.5 MB                                 |
| referenceCpuMsEstimate | 6469 ms                                  |
| maxWallMs              | 9893 ms                                  |
| maxPeakRssMb           | 849.7 MB                                 |
| maxCpuMsEstimate       | 9119 ms                                  |
| statSampleCount        | 748                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 50.2 ms         | 0.8 ms            | 0 ms              | 0 MB             | 76 ms            | 4454 ms  | 794.1 MB     | 6545 ms          | 176/176         | 0    |
| 1   | captured | 2        | 51.6 ms         | 0.8 ms            | 0 ms              | 0 MB             | 37 ms            | 4438 ms  | 807.3 MB     | 6506 ms          | 175/175         | 0    |
| 2   | captured | 2        | 49.3 ms         | 0.7 ms            | 0 ms              | 0 MB             | 23 ms            | 4441 ms  | 805.8 MB     | 6492 ms          | 176/176         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-wTrdwJ` in the system temp directory.
