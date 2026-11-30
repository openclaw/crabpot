param([ValidateSet('strict', 'vc14')][string]$Mode = 'strict')
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$knownInboxClr = @'
[
  {
    "path": "C:\\Windows\\system32\\msvcp120_clr0400.dll",
    "sha256": "9E5A0CA1C2B0344704409728DB0F38237BEFD7F4B5F67FE7E9924FE81CB1596F",
    "signer": "CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US"
  },
  {
    "path": "C:\\Windows\\system32\\msvcp140_clr0400.dll",
    "sha256": "852C3B1564C0E7412CF683BA8819494610B9DC0EBC117728FC0822BA1C3005EF",
    "signer": "CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US"
  },
  {
    "path": "C:\\Windows\\system32\\vcruntime140_clr0400.dll",
    "sha256": "21F7E6165CE8DD92DB8CDF48CEE83DE64B2B0807B7B499CF87678B70C6F8C32F",
    "signer": "CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US"
  },
  {
    "path": "C:\\Windows\\SysWOW64\\msvcp120_clr0400.dll",
    "sha256": "6411B98C6500D2E6BA5546A0F141AB7A4D185DBD6CE626C76DB4BE59514340A3",
    "signer": "CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US"
  },
  {
    "path": "C:\\Windows\\SysWOW64\\msvcp140_clr0400.dll",
    "sha256": "ED758454DDA83FA0ED4D3E3D9037752B4D800B0E2849A87A6E29726BFADA65DB",
    "signer": "CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US"
  },
  {
    "path": "C:\\Windows\\SysWOW64\\vcruntime140_clr0400.dll",
    "sha256": "932920FE06897C0B2ADAF7FA855E3B45498D213994E81AB8694D9EE5CA53AC0A",
    "signer": "CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US"
  },
  {
    "path": "C:\\Windows\\WinSxS\\amd64_netfx4-msvcp120_clr_dll_31bf3856ad364e35_4.0.15806.0_none_18f03c45f590b3e8\\msvcp120_clr0400.dll",
    "sha256": "9E5A0CA1C2B0344704409728DB0F38237BEFD7F4B5F67FE7E9924FE81CB1596F",
    "signer": "CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US"
  },
  {
    "path": "C:\\Windows\\WinSxS\\amd64_netfx4-msvcp140_clr_dll_31bf3856ad364e35_4.0.15806.0_none_1d5d106a723f1aca\\msvcp140_clr0400.dll",
    "sha256": "852C3B1564C0E7412CF683BA8819494610B9DC0EBC117728FC0822BA1C3005EF",
    "signer": "CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US"
  },
  {
    "path": "C:\\Windows\\WinSxS\\amd64_netfx4-vcruntime140_clr_dll_31bf3856ad364e35_4.0.15806.0_none_8b11c8cf1243bffa\\vcruntime140_clr0400.dll",
    "sha256": "21F7E6165CE8DD92DB8CDF48CEE83DE64B2B0807B7B499CF87678B70C6F8C32F",
    "signer": "CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US"
  },
  {
    "path": "C:\\Windows\\WinSxS\\x86_netfx4-msvcp120_clr_dll_31bf3856ad364e35_4.0.15806.0_none_bcd1a0c23d3342b2\\msvcp120_clr0400.dll",
    "sha256": "6411B98C6500D2E6BA5546A0F141AB7A4D185DBD6CE626C76DB4BE59514340A3",
    "signer": "CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US"
  },
  {
    "path": "C:\\Windows\\WinSxS\\x86_netfx4-msvcp140_clr_dll_31bf3856ad364e35_4.0.15806.0_none_c13e74e6b9e1a994\\msvcp140_clr0400.dll",
    "sha256": "ED758454DDA83FA0ED4D3E3D9037752B4D800B0E2849A87A6E29726BFADA65DB",
    "signer": "CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US"
  },
  {
    "path": "C:\\Windows\\WinSxS\\x86_netfx4-vcruntime140_clr_dll_31bf3856ad364e35_4.0.15806.0_none_2ef32d4b59e64ec4\\vcruntime140_clr0400.dll",
    "sha256": "932920FE06897C0B2ADAF7FA855E3B45498D213994E81AB8694D9EE5CA53AC0A",
    "signer": "CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US"
  }
]
'@ | ConvertFrom-Json

function Assert-CleanRuntime {
  $registrations = @(
    Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue
    Get-ItemProperty 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue
  ) | Where-Object { $_.DisplayName -match 'Visual C\+\+.*(Redistributable|Minimum Runtime|Additional Runtime)' -and ($Mode -eq 'strict' -or $_.DisplayVersion -match '^14\.' -or $_.DisplayName -match '20(15|17|19|2[0-9])') }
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
      $dlls += Get-ChildItem -LiteralPath $directory -Recurse:$recursive -File -Force -ErrorAction Stop | Where-Object { $_.Name -match '^(vcruntime|msvcp|msvcr|vccorlib|concrt|vcomp)[0-9].*\.dll$' }
    }
  }
  $unknown = @()
  if ($dlls.Count) {
    foreach ($dll in ($dlls | Sort-Object FullName -Unique)) {
      $signature = Get-AuthenticodeSignature -LiteralPath $dll.FullName
      $record = [ordered]@{ path=$dll.FullName; name=$dll.Name; version=$dll.VersionInfo.FileVersion; sha256=(Get-FileHash -LiteralPath $dll.FullName -Algorithm SHA256).Hash; signature=[string]$signature.Status; signer=$signature.SignerCertificate.Subject }
      if ($Mode -eq 'vc14' -and $dll.Name -notmatch '^(vcruntime|msvcp|msvcr|vccorlib|concrt|vcomp)14[0-9]') {
        Write-Output ('OLDER_VC_COMPONENT_OUTSIDE_SCOPE ' + ($record | ConvertTo-Json -Compress))
        continue
      }
      $known = @($knownInboxClr | Where-Object { $_.path -eq $record.path -and $_.sha256 -eq $record.sha256 -and $_.signer -eq $record.signer })
      if ($known.Count -eq 1 -and $record.signature -eq 'Valid') {
        Write-Output ('INBOX_CLR_COMPONENT ' + ($record | ConvertTo-Json -Compress))
      } else {
        $unknown += $record
        Write-Output ('VC_RUNTIME_REJECTED ' + ($record | ConvertTo-Json -Compress))
      }
    }
    if ($unknown.Count) { throw 'Unqualified loader-visible or packet-local VC runtime DLL found' }
  }
  Write-Output "clean-runtime-preflight: PASS scope=$Mode (exact signed inbox CLR allowlist and UCRT retained; older versions disclosed in vc14 mode)"
}

Assert-CleanRuntime
$platformProbe = Join-Path $env:TEMP (([Guid]::NewGuid().ToString()) + '.mjs')
@'
import assert from 'node:assert/strict';
assert.equal(process.platform, 'win32');
assert.equal(process.arch, 'x64');
console.log(JSON.stringify({ node: process.version, arch: process.arch, platform: process.platform }));
'@ | Set-Content -LiteralPath $platformProbe -Encoding ASCII
try {
foreach ($version in @('22.23.5', '24.22.3')) {
  $node = "C:\proof\node-v$version-win-x64\node.exe"
  & $node $platformProbe
  if ($LASTEXITCODE -ne 0) { throw 'Portable Node preflight failed' }
  & $node C:\proof\scripts\installed-smoke.mjs 0.8.1 --tarballs C:\proof\root.tgz C:\proof\platform.tgz
  if ($LASTEXITCODE -ne 0) { throw 'Installed package/container API proof failed' }
}
Assert-CleanRuntime
} finally {
  Remove-Item -LiteralPath $platformProbe -Force
}
