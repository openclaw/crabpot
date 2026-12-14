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
| p50WallMs                      | 6611     |
| p95WallMs                      | 6670     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 39       |
| maxPluginPeakRssDeltaMb        | 4.7 MB   |
| maxPluginCpuDeltaMsEstimate    | 61 ms    |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 88.3 ms  |
| p95OpenClawImportMs            | 97.1 ms  |
| p50OpenClawActivationMs        | 1.3 ms   |
| p95OpenClawActivationMs        | 1.5 ms   |
| maxPeakRssMb                   | 814.2 MB |
| maxCpuMsEstimate               | 9336 ms  |
| baselineReferenceWallMs        | 6631 ms  |
| baselineReferencePeakRssMb     | 809.5 MB |
| baselineReferenceCpuMsEstimate | 9275 ms  |
| statSampleCount                | 787      |
| rssSampleCount                 | 787      |
| cpuSampleCount                 | 787      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 6631 ms                                  |
| referencePeakRssMb     | 809.5 MB                                 |
| referenceCpuMsEstimate | 9275 ms                                  |
| maxWallMs              | 13870 ms                                 |
| maxPeakRssMb           | 1006.9 MB                                |
| maxCpuMsEstimate       | 12309 ms                                 |
| statSampleCount        | 1075                                     |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 97.1 ms         | 1.5 ms            | 39 ms             | 0 MB             | 61 ms            | 6670 ms  | 803.1 MB     | 9336 ms          | 264/264         | 0    |
| 1   | captured | 2        | 88.3 ms         | 1.3 ms            | 0 ms              | 4.7 MB           | 0 ms             | 6611 ms  | 814.2 MB     | 9153 ms          | 262/262         | 0    |
| 2   | captured | 2        | 86.4 ms         | 1.3 ms            | 0 ms              | 0 MB             | 0 ms             | 6584 ms  | 802 MB       | 9245 ms          | 261/261         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-U04x6T` in the system temp directory.
