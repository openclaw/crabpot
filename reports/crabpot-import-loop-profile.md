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
| p50WallMs                      | 4814     |
| p95WallMs                      | 4830     |
| p50PluginWallDeltaMs           | 0        |
| p95PluginWallDeltaMs           | 0        |
| maxPluginPeakRssDeltaMb        | 21.1 MB  |
| maxPluginCpuDeltaMsEstimate    | 0 ms     |
| openClawLifecycleCount         | 3        |
| p50OpenClawImportMs            | 50.1 ms  |
| p95OpenClawImportMs            | 57 ms    |
| p50OpenClawActivationMs        | 0.9 ms   |
| p95OpenClawActivationMs        | 1 ms     |
| maxPeakRssMb                   | 836.7 MB |
| maxCpuMsEstimate               | 6810 ms  |
| baselineReferenceWallMs        | 5838 ms  |
| baselineReferencePeakRssMb     | 815.6 MB |
| baselineReferenceCpuMsEstimate | 8189 ms  |
| statSampleCount                | 574      |
| rssSampleCount                 | 574      |
| cpuSampleCount                 | 574      |
| capturedCount                  | 6        |
| failCount                      | 0        |

## Harness Baseline

| Metric                 | Value                                    |
| ---------------------- | ---------------------------------------- |
| mode                   | minimal-plugin-capture                   |
| runs                   | 3                                        |
| entrypoint             | .crabpot/import-loop/baseline-plugin.mjs |
| referenceWallMs        | 5838 ms                                  |
| referencePeakRssMb     | 815.6 MB                                 |
| referenceCpuMsEstimate | 8189 ms                                  |
| maxWallMs              | 10329 ms                                 |
| maxPeakRssMb           | 993.7 MB                                 |
| maxCpuMsEstimate       | 9368 ms                                  |
| statSampleCount        | 795                                      |
| failCount              | 0                                        |

## Samples

| Run | Status   | Captured | OpenClaw Import | OpenClaw Activate | Plugin Wall Delta | Plugin RSS Delta | Plugin CPU Delta | Raw Wall | Raw Peak RSS | Raw CPU Estimate | RSS/CPU samples | Exit |
| --- | -------- | -------- | --------------- | ----------------- | ----------------- | ---------------- | ---------------- | -------- | ------------ | ---------------- | --------------- | ---- |
| 0   | captured | 2        | 50.1 ms         | 0.9 ms            | 0 ms              | 0 MB             | 0 ms             | 4830 ms  | 810.2 MB     | 6810 ms          | 192/192         | 0    |
| 1   | captured | 2        | 57 ms           | 1 ms              | 0 ms              | 21.1 MB          | 0 ms             | 4805 ms  | 836.7 MB     | 6756 ms          | 191/191         | 0    |
| 2   | captured | 2        | 49.7 ms         | 0.8 ms            | 0 ms              | 0 MB             | 0 ms             | 4814 ms  | 803.8 MB     | 6756 ms          | 191/191         | 0    |

## Capture cleanup

removed: `crabpot-lifecycle-capture-ns1IyP` in the system temp directory.
