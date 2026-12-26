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
| p50WallMs                      | 5605     |
| p95WallMs                      | 5626     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 0        |
| maxPluginPeakRssDeltaMb        | 4.5 MB   |
| maxPluginCpuDeltaMsEstimate    | 0 ms     |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 56 ms    |
| p95OpenClawImportMs            | 78.3 ms  |
| p50OpenClawActivationMs        | 1 ms     |
| p95OpenClawActivationMs        | 1.1 ms   |
| maxPeakRssMb                   | 828.4 MB |
| maxCpuMsEstimate               | 7799 ms  |
| baselineReferenceWallMs        | 5732 ms  |
| baselineReferencePeakRssMb     | 823.9 MB |
| baselineReferenceCpuMsEstimate | 7825 ms  |
| statSampleCount                | 665      |
| rssSampleCount                 | 665      |
| cpuSampleCount                 | 665      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 5732 ms                                  |
| referencePeakRssMb     | 823.9 MB                                 |
| referenceCpuMsEstimate | 7825 ms                                  |
| maxWallMs              | 11182 ms                                 |
| maxPeakRssMb           | 962.9 MB                                 |
| maxCpuMsEstimate       | 10080 ms                                 |
| statSampleCount        | 895                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 56 ms           | 1.1 ms            | 0 ms              | 0 MB             | 0 ms             | 5547 ms  | 815 MB       | 7584 ms          | 220/220         | 0    |
| 1   | captured | 2        | 78.3 ms         | 1 ms              | 0 ms              | 4.5 MB           | 0 ms             | 5626 ms  | 828.4 MB     | 7758 ms          | 223/223         | 0    |
| 2   | captured | 2        | 54.4 ms         | 0.9 ms            | 0 ms              | 0 MB             | 0 ms             | 5605 ms  | 801.5 MB     | 7799 ms          | 222/222         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-iccPPG` in the system temp directory.
