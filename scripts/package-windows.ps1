param([string]$OutputDirectory)
$ErrorActionPreference = 'Stop'
$source = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if (!$OutputDirectory) { $OutputDirectory = Join-Path $source 'release/windows/共笔' }
$root = [IO.Path]::GetFullPath($OutputDirectory)
$csc = Join-Path $env:SystemRoot 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
if (!(Test-Path -LiteralPath $csc -PathType Leaf)) { throw 'Windows C# compiler not found' }
foreach ($leaf in 'app/web', 'app/server', 'app/desktop') { New-Item -ItemType Directory -Force -Path (Join-Path $root $leaf) | Out-Null }
foreach ($n in 'index.html','style.css','app.mjs','api.mjs','core.mjs','demo.mjs','mark.svg') {
  Copy-Item -LiteralPath (Join-Path $source ('web/'+$n)) -Destination (Join-Path $root ('app/web/'+$n)) -Force
}
Copy-Item -LiteralPath (Join-Path $source 'server/provider.mjs') -Destination (Join-Path $root 'app/server/provider.mjs') -Force
Copy-Item -LiteralPath (Join-Path $source 'desktop/local.mjs') -Destination (Join-Path $root 'app/desktop/local.mjs') -Force
Copy-Item -LiteralPath (Join-Path $source 'desktop/README.md') -Destination (Join-Path $root '使用说明.md') -Force
$exe = Join-Path $root '共笔.exe'
& $csc /nologo /target:winexe /codepage:65001 /optimize+ /reference:System.Windows.Forms.dll ("/out:"+$exe) (Join-Path $source 'desktop/Launcher.cs')
if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $exe -PathType Leaf)) { throw 'Launcher compilation failed' }
$vault = Join-Path $root 'app/desktop/GongbiVault.exe'
& $csc /nologo /target:exe /codepage:65001 /optimize+ /reference:System.Security.dll ("/out:"+$vault) (Join-Path $source 'desktop/Vault.cs')
if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $vault -PathType Leaf)) { throw 'Windows vault compilation failed' }
Write-Output $exe
