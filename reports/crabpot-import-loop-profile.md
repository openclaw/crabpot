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
| p50WallMs                      | 4748     |
| p95WallMs                      | 4751     |
| p50PluginWallDeltaMs           | 39       |
| p95PluginWallDeltaMs           | 42       |
| maxPluginPeakRssDeltaMb        | 0 MB     |
| maxPluginCpuDeltaMsEstimate    | 62 ms    |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 51.2 ms  |
| p95OpenClawImportMs            | 52.2 ms  |
| p50OpenClawActivationMs        | 0.8 ms   |
| p95OpenClawActivationMs        | 0.9 ms   |
| maxPeakRssMb                   | 810.8 MB |
| maxCpuMsEstimate               | 6767 ms  |
| baselineReferenceWallMs        | 4709 ms  |
| baselineReferencePeakRssMb     | 817.9 MB |
| baselineReferenceCpuMsEstimate | 6705 ms  |
| statSampleCount                | 564      |
| rssSampleCount                 | 564      |
| cpuSampleCount                 | 564      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 4709 ms                                  |
| referencePeakRssMb     | 817.9 MB                                 |
| referenceCpuMsEstimate | 6705 ms                                  |
| maxWallMs              | 10156 ms                                 |
| maxPeakRssMb           | 989.8 MB                                 |
| maxCpuMsEstimate       | 9196 ms                                  |
| statSampleCount        | 778                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 51.2 ms         | 0.8 ms            | 42 ms             | 0 MB             | 20 ms            | 4751 ms  | 810.8 MB     | 6725 ms          | 188/188         | 0    |
| 1   | captured | 2        | 52.2 ms         | 0.8 ms            | 26 ms             | 0 MB             | 0 ms             | 4735 ms  | 808.8 MB     | 6690 ms          | 188/188         | 0    |
| 2   | captured | 2        | 50.1 ms         | 0.9 ms            | 39 ms             | 0 MB             | 62 ms            | 4748 ms  | 808 MB       | 6767 ms          | 188/188         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-9Esnq1` in the system temp directory.
