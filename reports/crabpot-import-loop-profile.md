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
| p50WallMs                      | 7108     |
| p95WallMs                      | 7291     |
| p50PluginWallDeltaMs           | 31       |
| p95PluginWallDeltaMs           | 214      |
| maxPluginPeakRssDeltaMb        | 10.1 MB  |
| maxPluginCpuDeltaMsEstimate    | 235 ms   |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 71.3 ms  |
| p95OpenClawImportMs            | 72.5 ms  |
| p50OpenClawActivationMs        | 1.4 ms   |
| p95OpenClawActivationMs        | 1.9 ms   |
| maxPeakRssMb                   | 808.8 MB |
| maxCpuMsEstimate               | 9763 ms  |
| baselineReferenceWallMs        | 7077 ms  |
| baselineReferencePeakRssMb     | 798.7 MB |
| baselineReferenceCpuMsEstimate | 9528 ms  |
| statSampleCount                | 851      |
| rssSampleCount                 | 851      |
| cpuSampleCount                 | 851      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 7077 ms                                  |
| referencePeakRssMb     | 798.7 MB                                 |
| referenceCpuMsEstimate | 9528 ms                                  |
| maxWallMs              | 15374 ms                                 |
| maxPeakRssMb           | 993.1 MB                                 |
| maxCpuMsEstimate       | 13803 ms                                 |
| statSampleCount        | 1130                                     |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 71.3 ms         | 1.4 ms            | 214 ms            | 0.8 MB           | 235 ms           | 7291 ms  | 799.5 MB     | 9763 ms          | 290/290         | 0    |
| 1   | captured | 2        | 70.8 ms         | 1.9 ms            | 31 ms             | 10.1 MB          | 11 ms            | 7108 ms  | 808.8 MB     | 9539 ms          | 281/281         | 0    |
| 2   | captured | 2        | 72.5 ms         | 1.4 ms            | 0 ms              | 0 MB             | 73 ms            | 7072 ms  | 795.3 MB     | 9601 ms          | 280/280         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-1qBIBQ` in the system temp directory.
