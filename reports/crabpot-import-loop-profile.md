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
| p50WallMs                      | 6556     |
| p95WallMs                      | 6594     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 8        |
| maxPluginPeakRssDeltaMb        | 11.3 MB  |
| maxPluginCpuDeltaMsEstimate    | 0 ms     |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 65.4 ms  |
| p95OpenClawImportMs            | 66.9 ms  |
| p50OpenClawActivationMs        | 1.2 ms   |
| p95OpenClawActivationMs        | 1.2 ms   |
| maxPeakRssMb                   | 808 MB   |
| maxCpuMsEstimate               | 8978 ms  |
| baselineReferenceWallMs        | 6586 ms  |
| baselineReferencePeakRssMb     | 796.7 MB |
| baselineReferenceCpuMsEstimate | 9049 ms  |
| statSampleCount                | 782      |
| rssSampleCount                 | 782      |
| cpuSampleCount                 | 782      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 6586 ms                                  |
| referencePeakRssMb     | 796.7 MB                                 |
| referenceCpuMsEstimate | 9049 ms                                  |
| maxWallMs              | 13858 ms                                 |
| maxPeakRssMb           | 851.3 MB                                 |
| maxCpuMsEstimate       | 12156 ms                                 |
| statSampleCount        | 1072                                     |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 65.4 ms         | 1.1 ms            | 0 ms              | 0 MB             | 0 ms             | 6547 ms  | 787.2 MB     | 8978 ms          | 260/260         | 0    |
| 1   | captured | 2        | 66.9 ms         | 1.2 ms            | 8 ms              | 0 MB             | 0 ms             | 6594 ms  | 791.9 MB     | 8959 ms          | 262/262         | 0    |
| 2   | captured | 2        | 62.8 ms         | 1.2 ms            | 0 ms              | 11.3 MB          | 0 ms             | 6556 ms  | 808 MB       | 8964 ms          | 260/260         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-cuUvtc` in the system temp directory.
