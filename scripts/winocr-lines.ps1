<#
  Windows' built-in OCR (Windows.Media.Ocr, part of Windows 10/11, no download) over page images, with each line's
  full box: a second, independent reading of a scan for scripts/lib/winocr.ts (used by scripts/import-pindar.ts).

    powershell -NoProfile -ExecutionPolicy Bypass -File scripts/winocr-lines.ps1 -List <file listing PNG paths>

  Output (UTF-8 JSON on stdout): [ { "img": path, "lines": [ [x0, y0, x1, y1, "text"], ... ] }, ... ] in pixels.
  The paths come in a list file because "powershell -File" passes a comma list as one string.
#>
param([string]$List)
$ErrorActionPreference = 'Stop'
$Images = Get-Content -Encoding UTF8 $List | Where-Object { $_ }
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics, ContentType = WindowsRuntime]
$null = [Windows.Globalization.Language, Windows.Globalization, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Wait-Op($op, [Type]$t) { $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op)); $task.Wait(-1) | Out-Null; $task.Result }
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new('en-US'))
if (-not $engine) { throw 'Windows OCR has no en-US engine on this machine' }
$out = @()
foreach ($img in $Images) {
  $file = Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync(($img -replace '/', '\'))) ([Windows.Storage.StorageFile])
  $stream = Wait-Op ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
  $dec = Wait-Op ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bmp = Wait-Op ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $res = Wait-Op ($engine.RecognizeAsync($bmp)) ([Windows.Media.Ocr.OcrResult])
  $lines = @()
  foreach ($l in $res.Lines) {
    $ws = @($l.Words)
    $x0 = ($ws | ForEach-Object { $_.BoundingRect.X } | Measure-Object -Minimum).Minimum
    $y0 = ($ws | ForEach-Object { $_.BoundingRect.Y } | Measure-Object -Minimum).Minimum
    $x1 = ($ws | ForEach-Object { $_.BoundingRect.X + $_.BoundingRect.Width } | Measure-Object -Maximum).Maximum
    $y1 = ($ws | ForEach-Object { $_.BoundingRect.Y + $_.BoundingRect.Height } | Measure-Object -Maximum).Maximum
    $lines += , @([double][math]::Round($x0, 1), [double][math]::Round($y0, 1), [double][math]::Round($x1, 1), [double][math]::Round($y1, 1), [string]$l.Text)
  }
  $stream.Dispose()
  $out += , @{ img = [string]$img; lines = $lines }
}
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
ConvertTo-Json -InputObject $out -Depth 6 -Compress
