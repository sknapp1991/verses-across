<#
  Windows' built-in OCR (Windows.Media.Ocr, no download) over page images: the second reading of the Diodorus scan that
  scripts/import-diodorus.ts merges with archive.org's. How data/raw/diodorus-booth/winocr-pages.txt was made:

    1. each PDF page rendered with PyMuPDF at 300 dpi, grey:  page.get_pixmap(dpi=300, colorspace=fitz.csGRAY).save(png)
       (python -I: the PDF is downloaded data)
    2. this script over the PNGs, 40 at a time:
         powershell -NoProfile -ExecutionPolicy Bypass -File scripts/windows-ocr.ps1 -Pages 0 -Paths 'a.png','b.png',...
    3. the outputs concatenated in page order.

  Output, per image: "### pdf page N" (N = -Pages + its place in -Paths, 0-based), then one line per OCR line:
  "x,y,w,h<TAB>text", x,y,w,h = the box of the line's first word in pixels (the importer reads paragraph indents from x).
#>
param([int]$Pages = 0, [string[]]$Paths)
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8 # æ, œ
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Wait-Op($op, [Type]$t) { $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op)); $task.Wait(-1) | Out-Null; $task.Result }
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
$n = $Pages
foreach ($p0 in $Paths) {
  $p = $p0 -replace "/", "\" # GetFileFromPathAsync wants backslashes
  $file = Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync($p)) ([Windows.Storage.StorageFile])
  $stream = Wait-Op ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
  $dec = Wait-Op ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bmp = Wait-Op ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $res = Wait-Op ($engine.RecognizeAsync($bmp)) ([Windows.Media.Ocr.OcrResult])
  "### pdf page $n"
  # the Rect's own text form is "x,y,w,h" (casting its fields to [int] fails on the WinRT struct). Windows PowerShell
  # 5.1 printed the boxes of all the line's words here, space-separated; winocr-pages.txt keeps only the first box.
  foreach ($l in $res.Lines) { "$($l.Words[0].BoundingRect)`t$($l.Text)" }
  $stream.Dispose()
  $n++
}
