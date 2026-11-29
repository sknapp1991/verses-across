# Readings and process handling for scripts/tts/librivox-nightly.sh, one PowerShell start per call (~1 s).
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/tts/librivox-readings.ps1
#     -> "<free RAM GB> <commit GB> <C: free GB> <align processes>", or "ERR <why>" (exit 1): callers fail closed.
#   Align processes: python.exe whose command line runs librivox-sets.py, trim-intros or word-times, plus their python.exe
#   children (the .venv python.exe is a launcher; the real Python312 process is its child). Matching on Name = python.exe
#   means this PowerShell (whose own command line holds the pattern) never counts itself. Reading only: nothing is ever
#   stopped by name or command line. A python.exe whose command line can't be read, or one Get-Process sees but the CIM
#   list doesn't, counts as "maybe ours" (Nov 28: a count of 0 while an align was alive, under memory pressure).
#
# Processes are named by identity tokens "<pid>:<start, unix ms>:<name>", so a reused PID is never mistaken for ours:
#   -Ident <pid>            -> the token of that process (nothing if it doesn't exist)
#   -Children "<tok> ..."   -> tokens of every process under those (by ParentProcessId). A token is only expanded when
#                              it is still that same process (same PID AND start time in the snapshot), or when its PID
#                              is gone (a dead launcher's children keep its PID as parent; then only children started
#                              after it). A PID now used by another process is never expanded: its children aren't ours.
#   -Prune "<tok> ..."      -> the tokens that are still that same process (dead ones dropped); prints all if unsure
#   -Alive "<tok> ..."      -> how many of those still exist with the same start time and name ("ERR" if unsure)
#   -KillTree "<tok> ..."   -> taskkill /F /T on each token that is still that same process; others are skipped
param([int]$Ident = 0, [string]$Children = "", [string]$Prune = "", [string]$Alive = "", [string]$KillTree = "")
$inv = [System.Globalization.CultureInfo]::InvariantCulture
$epoch = [datetime]::new(1970, 1, 1, 0, 0, 0, [DateTimeKind]::Utc)
function StartMs($dt) { [int64](($dt.ToUniversalTime() - $epoch).TotalMilliseconds) }
function Tok($p) { "{0}:{1}:{2}" -f $p.ProcessId, (StartMs $p.CreationDate), $p.Name }
function Parse([string]$s) {
  foreach ($t in ($s -split '\s+')) {
    if ($t -match '^(\d+):(\d+):(\S+)$') { [pscustomobject]@{ Pid = [int]$Matches[1]; Start = [int64]$Matches[2]; Name = $Matches[3] } }
  }
}
# Is token $t still the same process? $true / $false; throws when it can't tell.
function Same($t) {
  $p = Get-CimInstance Win32_Process -Filter "ProcessId=$($t.Pid)" -OperationTimeoutSec 20 -ErrorAction Stop
  if (-not $p) {
    # Not in CIM: double-check with Get-Process (a second, independent look) before calling it gone.
    $g = Get-Process -Id $t.Pid -ErrorAction SilentlyContinue
    if (-not $g) { return $false }
    try { $gs = StartMs $g.StartTime } catch { throw "can't read the start time of $($t.Pid)" }
    return ([math]::Abs($gs - $t.Start) -lt 1500 -and ($g.ProcessName + ".exe") -ieq $t.Name)
  }
  return ([math]::Abs((StartMs $p.CreationDate) - $t.Start) -lt 1500 -and $p.Name -ieq $t.Name)
}

try {
  $ErrorActionPreference = "Stop"
  if ($Ident -gt 0) {
    $p = Get-CimInstance Win32_Process -Filter "ProcessId=$Ident" -OperationTimeoutSec 20
    if ($p) { Tok $p }
    exit 0
  }
  if ($Children) {
    $all = @(Get-CimInstance Win32_Process -OperationTimeoutSec 20)
    $snap = @{}
    foreach ($p in $all) { $snap[[int]$p.ProcessId] = $p }
    $known = @{}   # pid -> start ms, for verified parents only
    foreach ($r in @(Parse $Children)) {
      $cur = $snap[$r.Pid]
      if ($cur) {
        if ([math]::Abs((StartMs $cur.CreationDate) - $r.Start) -ge 1500 -or $cur.Name -ine $r.Name) { continue }  # PID reused
      }
      $known[$r.Pid] = $r.Start   # still the same process, or gone (its children may live on)
    }
    $grew = $true
    while ($grew) {
      $grew = $false
      foreach ($p in $all) {
        $pp = [int]$p.ParentProcessId; $id = [int]$p.ProcessId
        if ($id -eq 0 -or $known.ContainsKey($id) -or -not $known.ContainsKey($pp)) { continue }
        $st = StartMs $p.CreationDate
        if ($st -lt $known[$pp] - 1500) { continue }  # older than the parent: not its child
        $known[$id] = $st; $grew = $true
        Tok $p
      }
    }
    exit 0
  }
  if ($Prune) {
    $keep = @()
    foreach ($t in @(Parse $Prune)) { if (Same $t) { $keep += "{0}:{1}:{2}" -f $t.Pid, $t.Start, $t.Name } }
    ("OK " + ($keep -join " ")).TrimEnd()   # "OK" first: an empty or failed answer is never read as "none left"
    exit 0
  }
  if ($Alive) {
    $n = 0
    foreach ($t in @(Parse $Alive)) { if (Same $t) { $n++ } }
    "$n"
    exit 0
  }
  if ($KillTree) {
    foreach ($t in @(Parse $KillTree)) {
      if (Same $t) { & taskkill.exe /F /T /PID $t.Pid 2>$null | Out-Null; "tree $($t.Pid)" } else { "skip $($t.Pid) (gone or not ours)" }
    }
    exit 0
  }
  $o = Get-CimInstance Win32_OperatingSystem -OperationTimeoutSec 20
  $d = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='C:'" -OperationTimeoutSec 20
  $py = @(Get-CimInstance Win32_Process -Filter "Name='python.exe'" -OperationTimeoutSec 20)
  $gp = @(Get-Process -Name python -ErrorAction SilentlyContinue | ForEach-Object { [int]$_.Id })
  if ($null -eq $o -or $null -eq $d) { throw "no OS/disk reading" }
  $m = @($py | Where-Object { $_.CommandLine -match 'librivox-sets\.py|trim-intros|word-times' })
  $ids = @($m | ForEach-Object { [int]$_.ProcessId })
  $kids = @($py | Where-Object { ($ids -contains [int]$_.ParentProcessId) -and -not ($ids -contains [int]$_.ProcessId) })
  $blind = @($py | Where-Object { -not $_.CommandLine })
  $cim = @($py | ForEach-Object { [int]$_.ProcessId })
  $unseen = @($gp | Where-Object { $cim -notcontains $_ })
  $free = [math]::Round($o.FreePhysicalMemory / 1MB, 1).ToString($inv)
  $commit = [math]::Round(($o.TotalVirtualMemorySize - $o.FreeVirtualMemory) / 1MB, 1).ToString($inv)
  $disk = [math]::Round($d.FreeSpace / 1GB, 1).ToString($inv)
  "$free $commit $disk $($m.Count + $kids.Count + $blind.Count + $unseen.Count)"
} catch {
  "ERR $(($_.Exception.Message) -replace '\s+', ' ')"
  exit 1
}
