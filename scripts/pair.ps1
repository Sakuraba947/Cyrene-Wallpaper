# SPDX-License-Identifier: AGPL-3.0-only
# Optional Windows-only offline build. Nothing is installed or launched.
[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$AudioFile)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$dest = Join-Path $root 'dist'
$helper = Join-Path $root 'local-reminder'
$timer = Join-Path $dest 'countdown.js'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$wpf = Join-Path (Split-Path $compiler -Parent) 'WPF'
$source = Join-Path $root 'native\CyreneReminder.cs'
$music = Get-Item -LiteralPath $AudioFile
if ($music.PSIsContainer -or $music.Extension -ne '.mp3' -or !$music.Length) { throw 'Provide a local MP3.' }
if (Test-Path -LiteralPath $helper) { throw 'local-reminder exists. Preserve the previous pair before continuing.' }
if (!(Test-Path -LiteralPath (Join-Path $dest 'TruE-vocal.ogg') -PathType Leaf)) { throw 'First build dist with a vocal cue.' }
if (!(Test-Path -LiteralPath $compiler -PathType Leaf)) { throw 'Requires the 64-bit .NET Framework 4 compiler and WPF.' }
$code = [IO.File]::ReadAllText($timer)
if (!$code.Contains("const reminderURL=''")) { throw 'Expected an unpaired build.' }
$null = New-Item -ItemType Directory -Path $helper
$exe = Join-Path $helper 'CyreneReminder.exe'
& $compiler /nologo /target:winexe /optimize+ "/out:$exe" /reference:System.Drawing.dll /reference:System.Windows.Forms.dll "/reference:$wpf\PresentationCore.dll" "/reference:$wpf\WindowsBase.dll" $source
if ($LASTEXITCODE -ne 0) { throw 'Compilation failed.' }
Copy-Item -LiteralPath $music.FullName -Destination (Join-Path $helper 'alert.mp3')
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$bytes = New-Object byte[] 24
try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
$key = [BitConverter]::ToString($bytes).Replace('-','').ToLowerInvariant()
[IO.File]::WriteAllText((Join-Path $helper 'local.key'),$key,[Text.Encoding]::ASCII)
$paired = $code.Replace("const reminderURL=''","const reminderURL='http://127.0.0.1:47381/cyrene/$key/'")
[IO.File]::WriteAllText($timer,$paired,(New-Object Text.UTF8Encoding($false)))
Write-Output 'Private local build complete. Keep both dist and local-reminder private. Nothing has been started.'
