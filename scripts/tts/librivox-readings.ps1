# Readings for scripts/tts/librivox-nightly.sh, in one PowerShell start (each start costs ~1 s):
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/tts/librivox-readings.ps1
#     -> "<free RAM GB> <commit GB> <C: free GB> <align processes>"
# Align processes: python.exe whose command line runs librivox-sets.py, trim-intros or word-times, plus their python.exe
# children (the .venv python.exe is only a launcher; the real Python312 process is its child and lives on after it).
# Matching on Name = python.exe means this PowerShell (whose own command line holds the pattern) never counts itself.
#
#   ... -Children <windows pid>   -> the PIDs of every process under that one (by ParentProcessId), one per line
#   ... -KillTree "<pid> <pid> ..." -> taskkill /F /T on each: the runner's own launcher and the children it recorded.
#   Never stops anything by name or command line (HOUSE-RULES section 1): only trees rooted at PIDs the runner started.
param([int]$Children = 0, [string]$KillTree = "")
$inv = [System.Globalization.CultureInfo]::InvariantCulture
if ($Children -gt 0) {
  $all = @(Get-CimInstance Win32_Process)
  $ids = New-Object System.Collections.Generic.List[int]
  $ids.Add($Children)
  $grew = $true
  while ($grew) {
    $grew = $false
    foreach ($p in $all) { if ($ids.Contains([int]$p.ParentProcessId) -and -not $ids.Contains([int]$p.ProcessId) -and [int]$p.ProcessId -ne 0) { $ids.Add([int]$p.ProcessId); $grew = $true } }
  }
  $ids | Where-Object { $_ -ne $Children } | ForEach-Object { "$_" }
  exit 0
}
if ($KillTree) {
  foreach ($t in ($KillTree -split '\s+' | Where-Object { $_ -match '^\d+$' })) { & taskkill.exe /F /T /PID $t 2>$null | Out-Null; "tree $t" }
  exit 0
}
$o = Get-CimInstance Win32_OperatingSystem
$d = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='C:'"
$py = @(Get-CimInstance Win32_Process -Filter "Name='python.exe'")
$m = @($py | Where-Object { $_.CommandLine -match 'librivox-sets\.py|trim-intros|word-times' })
$ids = @($m | ForEach-Object { $_.ProcessId })
$kids = @($py | Where-Object { ($ids -contains $_.ParentProcessId) -and -not ($ids -contains $_.ProcessId) })
$free = [math]::Round($o.FreePhysicalMemory / 1MB, 1).ToString($inv)
$commit = [math]::Round(($o.TotalVirtualMemorySize - $o.FreeVirtualMemory) / 1MB, 1).ToString($inv)
$disk = [math]::Round($d.FreeSpace / 1GB, 1).ToString($inv)
"$free $commit $disk $($m.Count + $kids.Count)"
