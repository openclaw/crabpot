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
| p50WallMs                      | 4497     |
| p95WallMs                      | 4538     |
| p50PluginWallDeltaMs           | 1        |
| p95PluginWallDeltaMs           | 42       |
| maxPluginPeakRssDeltaMb        | 8.8 MB   |
| maxPluginCpuDeltaMsEstimate    | 83 ms    |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 51.7 ms  |
| p95OpenClawImportMs            | 54 ms    |
| p50OpenClawActivationMs        | 0.9 ms   |
| p95OpenClawActivationMs        | 0.9 ms   |
| maxPeakRssMb                   | 810.9 MB |
| maxCpuMsEstimate               | 6569 ms  |
| baselineReferenceWallMs        | 4496 ms  |
| baselineReferencePeakRssMb     | 802.1 MB |
| baselineReferenceCpuMsEstimate | 6486 ms  |
| statSampleCount                | 537      |
| rssSampleCount                 | 537      |
| cpuSampleCount                 | 537      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 4496 ms                                  |
| referencePeakRssMb     | 802.1 MB                                 |
| referenceCpuMsEstimate | 6486 ms                                  |
| maxWallMs              | 9769 ms                                  |
| maxPeakRssMb           | 994.1 MB                                 |
| maxCpuMsEstimate       | 9150 ms                                  |
| statSampleCount        | 743                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 51.7 ms         | 0.9 ms            | 1 ms              | 6.5 MB           | 52 ms            | 4497 ms  | 808.6 MB     | 6538 ms          | 179/179         | 0    |
| 1   | captured | 2        | 54 ms           | 0.8 ms            | 42 ms             | 8.8 MB           | 83 ms            | 4538 ms  | 810.9 MB     | 6569 ms          | 180/180         | 0    |
| 2   | captured | 2        | 50.9 ms         | 0.9 ms            | 0 ms              | 0 MB             | 74 ms            | 4486 ms  | 791.2 MB     | 6560 ms          | 178/178         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-s2KvNk` in the system temp directory.
