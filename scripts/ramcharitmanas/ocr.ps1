<#
  Step 2: Windows' OCR (scripts/windows-ocr.ps1) over a book's rendered pages, into the one file the importer reads,
  data/raw/ramcharitmanas/<book>-winocr.txt.

    powershell -NoProfile -ExecutionPolicy Bypass -File scripts/ramcharitmanas/ocr.ps1 -Book book2 -From 256 -To 443
#>
param([Parameter(Mandatory)][string]$Book, [Parameter(Mandatory)][int]$From, [Parameter(Mandatory)][int]$To, [string]$Out)
$ErrorActionPreference = "Stop"
$ocr = Join-Path (Split-Path $PSScriptRoot -Parent) "windows-ocr.ps1"
$raw = Join-Path (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent) "data\raw\ramcharitmanas"
if (-not $Out) { $Out = Join-Path $raw "$Book-winocr.txt" }
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$lines = @()
# 40 pages a call
for ($p = $From; $p -le $To; $p += 40) {
  $paths = @()
  for ($i = $p; $i -lt $p + 40 -and $i -le $To; $i++) { $paths += ("{0}\img\p{1:D3}.png" -f $raw, $i) }
  $lines += & $ocr -Pages $p -Paths $paths
}
[IO.File]::WriteAllLines($Out, [string[]]$lines)
"$($To - $From + 1) pages in $Out"
