$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

function Assert-CleanRuntime {
  $registrations = @(
    Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue
    Get-ItemProperty 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue
  ) | Where-Object { $_.DisplayName -match 'Visual C\+\+.*Redistributable' }
  if ($registrations) { throw 'VC redistributable is registered in the container' }
  foreach ($key in @('HKLM:\SOFTWARE\Microsoft\VisualStudio\14.0\VC\Runtimes\x64', 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\VisualStudio\14.0\VC\Runtimes\x64')) {
    $runtime = Get-ItemProperty $key -ErrorAction SilentlyContinue
    if ($runtime.Installed -eq 1) { throw 'VC runtime registry flag is present' }
  }
  $dlls = @()
  $roots = @('C:\Windows', 'C:\Windows\System32', 'C:\Windows\SysWOW64', 'C:\Windows\WinSxS', 'C:\proof', (Get-Location).Path) + @($env:PATH -split ';')
  foreach ($directory in ($roots | Where-Object { $_ } | Select-Object -Unique)) {
    if (Test-Path $directory) {
      $recursive = $directory -eq 'C:\proof' -or $directory -eq 'C:\Windows\WinSxS'
      Write-Output "runtime-scan-root: $directory recursive=$recursive"
      $dlls += Get-ChildItem -LiteralPath $directory -Recurse:$recursive -File -Force -ErrorAction Stop | Where-Object { $_.Name -match '^(vcruntime|msvcp|concrt|vcomp)1[24][0-9].*\.dll$' }
    }
  }
  if ($dlls.Count) {
    foreach ($dll in ($dlls | Sort-Object FullName -Unique)) {
      $signature = Get-AuthenticodeSignature -LiteralPath $dll.FullName
      $record = [ordered]@{ path=$dll.FullName; name=$dll.Name; version=$dll.VersionInfo.FileVersion; sha256=(Get-FileHash -LiteralPath $dll.FullName -Algorithm SHA256).Hash; signature=[string]$signature.Status; signer=$signature.SignerCertificate.Subject }
      Write-Output ('VC_RUNTIME_MATCH ' + ($record | ConvertTo-Json -Compress))
    }
    throw 'Loader-visible or packet-local VC runtime DLL found'
  }
  Write-Output 'clean-runtime-preflight: PASS (UCRT allowed; VC redist/DLLs absent)'
}

Assert-CleanRuntime
foreach ($version in @('22.23.5', '24.22.3')) {
  $node = "C:\proof\node-v$version-win-x64\node.exe"
  & $node -e 'const a=require("node:assert/strict");a.equal(process.platform,"win32");a.equal(process.arch,"x64");console.log(JSON.stringify({node:process.version,arch:process.arch,platform:process.platform}))'
  if ($LASTEXITCODE -ne 0) { throw 'Portable Node preflight failed' }
  & $node C:\proof\scripts\installed-smoke.mjs 0.8.1 --tarballs C:\proof\root.tgz C:\proof\platform.tgz
  if ($LASTEXITCODE -ne 0) { throw 'Installed package/container API proof failed' }
}
Assert-CleanRuntime
