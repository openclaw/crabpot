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
| p50WallMs                      | 3878     |
| p95WallMs                      | 3914     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 0        |
| maxPluginPeakRssDeltaMb        | 19.7 MB  |
| maxPluginCpuDeltaMsEstimate    | 0 ms     |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 60.3 ms  |
| p95OpenClawImportMs            | 63.4 ms  |
| p50OpenClawActivationMs        | 0.7 ms   |
| p95OpenClawActivationMs        | 0.7 ms   |
| maxPeakRssMb                   | 835.4 MB |
| maxCpuMsEstimate               | 5905 ms  |
| baselineReferenceWallMs        | 4085 ms  |
| baselineReferencePeakRssMb     | 815.7 MB |
| baselineReferenceCpuMsEstimate | 6197 ms  |
| statSampleCount                | 462      |
| rssSampleCount                 | 462      |
| cpuSampleCount                 | 462      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 4085 ms                                  |
| referencePeakRssMb     | 815.7 MB                                 |
| referenceCpuMsEstimate | 6197 ms                                  |
| maxWallMs              | 9720 ms                                  |
| maxPeakRssMb           | 1016.2 MB                                |
| maxCpuMsEstimate       | 8938 ms                                  |
| statSampleCount        | 706                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 60.3 ms         | 0.7 ms            | 0 ms              | 0 MB             | 0 ms             | 3878 ms  | 815.6 MB     | 5874 ms          | 154/154         | 0    |
| 1   | captured | 2        | 58.1 ms         | 0.7 ms            | 0 ms              | 18.4 MB          | 0 ms             | 3835 ms  | 834.1 MB     | 5859 ms          | 153/153         | 0    |
| 2   | captured | 2        | 63.4 ms         | 0.6 ms            | 0 ms              | 19.7 MB          | 0 ms             | 3914 ms  | 835.4 MB     | 5905 ms          | 155/155         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-VzbPHA` in the system temp directory.
