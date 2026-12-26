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
| p50WallMs                      | 7168     |
| p95WallMs                      | 7182     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 0        |
| maxPluginPeakRssDeltaMb        | 7 MB     |
| maxPluginCpuDeltaMsEstimate    | 0 ms     |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 71.6 ms  |
| p95OpenClawImportMs            | 72.1 ms  |
| p50OpenClawActivationMs        | 1.4 ms   |
| p95OpenClawActivationMs        | 1.5 ms   |
| maxPeakRssMb                   | 805.5 MB |
| maxCpuMsEstimate               | 9737 ms  |
| baselineReferenceWallMs        | 7265 ms  |
| baselineReferencePeakRssMb     | 798.5 MB |
| baselineReferenceCpuMsEstimate | 9820 ms  |
| statSampleCount                | 852      |
| rssSampleCount                 | 852      |
| cpuSampleCount                 | 852      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 7265 ms                                  |
| referencePeakRssMb     | 798.5 MB                                 |
| referenceCpuMsEstimate | 9820 ms                                  |
| maxWallMs              | 14898 ms                                 |
| maxPeakRssMb           | 1027.5 MB                                |
| maxCpuMsEstimate       | 13159 ms                                 |
| statSampleCount        | 1161                                     |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 72.1 ms         | 1.4 ms            | 0 ms              | 4.3 MB           | 0 ms             | 7168 ms  | 802.8 MB     | 9737 ms          | 284/284         | 0    |
| 1   | captured | 2        | 71.6 ms         | 1.5 ms            | 0 ms              | 0 MB             | 0 ms             | 7158 ms  | 783.1 MB     | 9625 ms          | 283/283         | 0    |
| 2   | captured | 2        | 71.3 ms         | 1.3 ms            | 0 ms              | 7 MB             | 0 ms             | 7182 ms  | 805.5 MB     | 9605 ms          | 285/285         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-bnfe2A` in the system temp directory.
