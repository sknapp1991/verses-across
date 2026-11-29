#!/usr/bin/env bash
# LibriVox nightly batch for Library Across (Phase 3a, docs/librivox-roadmap.md; Skylar OK Nov 28: solo LibriVox books
# with faster-whisper, in the evenings, within the house memory rules). Run from Git Bash:
#
#   bash scripts/tts/librivox-nightly.sh              # books one at a time, until 02:30 or the queue is empty
#   bash scripts/tts/librivox-nightly.sh --dry-run    # walk the gates and print the first book's steps (no download, no GPU)
#   options: --end HH:MM (window end, default 02:30)  --from HH:MM (not before, default 18:00)
#            --max-books N  --set lit-<slug> (just that book)  --no-upload (stop after the gate: status awaiting-upload)
#   stop after the current book:  touch data/raw/librivox/nightly-stop   (deleted when a real run sees it)
#   tests (dummy processes only): bash scripts/tts/librivox-nightly.test.sh
#
# The queue is scripts/tts/librivox-lit.json (made by librivox-queue.py, most-downloaded first); results go to
# data/raw/librivox/nightly-state.json and nightly-log.md (both gitignored, under data/raw). Resumable: a book stopped
# halfway is picked up again next time (downloads, transcripts and .done marks are kept until it is published); a book
# interrupted 3 times is marked failed. One run at a time (data/raw/librivox/nightly.lock).
#
# Per book: gates (window, quiet windows, heavy-jobs.md, no align process left, 8 GB free RAM and commit under 48 GB,
# disk), hold the book (.cache-audio/hold.txt), download, align (--engine faster), trim intros, word times, quality gate
# (85% of chapters with 85%+ paragraphs heard), index + upload of that book only (checked with a dry run first), check it
# is live, delete the raw downloads. A watcher stops the step (only the process tree this script started, checked by PID
# and start time) and ends the night if free RAM drops under 4 GB or a quiet window starts. Our heavy-jobs.md line is
# removed on exit only once none of our processes is alive; if any is, the line stays and the log says so.
set -u
ROOT="/c/Users/sknap/Desktop/Claude Projects/Bible Idea"
cd "$ROOT" || exit 1
PY=".venv-tts/Scripts/python"
HJ="${LIBRIVOX_HEAVY_JOBS:-/c/Users/sknap/Desktop/Claude Projects/Claude HQ/state/heavy-jobs.md}"
HOLD=".cache-audio/hold.txt"
LOGS=".cache-audio/librivox-nightly-logs"   # (librivox-*: never uploaded or indexed)
STOPFILE="data/raw/librivox/nightly-stop"
LOCK="${LIBRIVOX_LOCK:-data/raw/librivox/nightly.lock}"
CHECK_BASE="${AUDIO_CHECK_BASE:-https://libraryacross.com/api/audio}"
H() { node "$ROOT/scripts/tts/librivox-nightly.mjs" "$@"; }
OURS="VA Claude (LibriVox nightly)"   # the unique token of our heavy-jobs.md line

DRY=0; END="02:30"; FROM="18:00"; MAX=0; ONLY=""; UPLOAD=1
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY=1 ;;
    --end) END=$2; shift ;;
    --from) FROM=$2; shift ;;
    --max-books) MAX=$2; shift ;;
    --set) ONLY=$2; shift ;;
    --no-upload) UPLOAD=0 ;;
    *) echo "unknown option $1"; exit 2 ;;
  esac
  shift
done
# Nov 28: Docker's vmmemWSL (~8.5 GB) and Windows Terminal (~4 GB) are always there, and the reaper still fired with
# ~10 GB free at a book's start: start a book (and its align) at 8 GB free; under 4 GB during a book ends the night.
MIN_FREE=8; MAX_COMMIT=48; HARD_FREE=4; MIN_DISK=30; MAX_INTERRUPTS=3
WATCH_EVERY=${LIBRIVOX_WATCH_EVERY:-20}   # seconds between the watcher's readings (tests use less)

say() { echo "[$(date +%H:%M:%S)] $*"; }
lt() { awk -v a="$1" -v b="$2" 'BEGIN{exit !(a < b)}'; }
ps1() { timeout 90 powershell -NoProfile -ExecutionPolicy Bypass -File "$ROOT/scripts/tts/librivox-readings.ps1" "$@" | tr -d '\r'; }
# "<free GB> <commit GB> <C: GB> <align processes>", or "ERR" when the readings fail 3 times: callers fail closed.
readings() {
  local o i
  for i in 1 2 3; do
    o=$(ps1)
    if echo "$o" | grep -Eq '^[0-9.]+ [0-9.]+ [0-9.]+ [0-9]+$'; then echo "$o"; return 0; fi
    sleep 5
  done
  echo "ERR"
}
r=()
r_ok() { [ "${r[0]:-ERR}" != "ERR" ] && [ -n "${r[3]:-}" ]; }
read_r() { r=($(readings)); }
show_r() { echo "free RAM ${r[0]:-?} GB, commit ${r[1]:-?} GB, C: ${r[2]:-?} GB free, align processes ${r[3]:-?}"; }

# The window end: the next END from now (today if still ahead, else tomorrow).
now=$(date +%s)
DEADLINE=$(date -d "today $END" +%s)
[ "$now" -ge "$DEADLINE" ] && DEADLINE=$(date -d "tomorrow $END" +%s)
FROM_TODAY=$(date -d "today $FROM" +%s)

# --- heavy-jobs.md: one line of ours, always the same text, removed only by exact match, written atomically ----------
HJ_LINE=""
heavy_add() {
  [ -n "$HJ_LINE" ] || HJ_LINE="| $OURS | faster-whisper int8, one book at a time | GPU ~2 GB VRAM, commit ~+3 GB | $(date '+%Y-%m-%d %H:%M') | $(date -d "@$DEADLINE" '+%Y-%m-%d %H:%M') |"
  # (checked before every book: on Nov 28 the line went missing mid-run, removed by something else)
  grep -qxF "$HJ_LINE" "$HJ" 2>/dev/null || echo "$HJ_LINE" >> "$HJ"
}
# Remove our own lines from a shared file: safe_remove <file> <grep options + pattern...>. The rewrite is written next
# to the file and renamed over it (atomic), and only when grep read the file (rc 0 or 1) and the new file lost exactly
# the lines matching our pattern and nothing else. Never replaces the file with an empty one because of a read error.
safe_remove() {
  local f=$1; shift
  [ -f "$f" ] || return 0
  local tmp="$f.librivox-nightly.$$" rc n_all n_ours n_keep
  grep -v "$@" "$f" > "$tmp"; rc=$?
  if [ "$rc" -gt 1 ]; then rm -f "$tmp"; say "!!! couldn't read $f (grep rc $rc): left as is"; return 1; fi
  n_all=$(grep -c '' "$f"); n_ours=$(grep -c "$@" "$f"); n_keep=$(grep -c '' "$tmp")
  if ! [[ "$n_all" =~ ^[0-9]+$ && "$n_ours" =~ ^[0-9]+$ && "$n_keep" =~ ^[0-9]+$ ]] || [ $((n_all - n_ours)) != "$n_keep" ]; then
    rm -f "$tmp"; say "!!! rewriting $f would lose other lines ($n_all lines, $n_ours ours, $n_keep left): left as is"; return 1
  fi
  [ "$n_ours" = 0 ] && { rm -f "$tmp"; return 0; }
  mv -f "$tmp" "$f"
}
heavy_remove() {
  [ -n "$HJ_LINE" ] || return 0
  safe_remove "$HJ" -xF "$HJ_LINE" && HJ_LINE=""
}
hold_add() { grep -q "^$1/librivox\b" "$HOLD" 2>/dev/null || echo "$1/librivox   # LibriVox nightly: $2" >> "$HOLD"; }
hold_remove() { safe_remove "$HOLD" "^$1/librivox\b"; }

# --- single-instance lock: a folder holding our identity token; a stale one (its process gone) is cleared ----------
LOCKED=0
lock_take() {
  local me tok alive i age
  me=$(ps1 -Ident "$(cat /proc/$$/winpid 2>/dev/null)")
  valid_tok "$me" || { say "lock: can't read this shell's own process identity (${me:-nothing})"; return 1; }
  if ! mkdir "$LOCK" 2>/dev/null; then   # (mkdir is atomic: of two runs starting together, one wins)
    # The winner writes its owner file right after its mkdir: wait for it a little (a same-second start).
    for i in 1 2 3 4 5; do tok=$(cat "$LOCK/owner" 2>/dev/null); valid_tok "$tok" && break; sleep 1; done
    if ! valid_tok "$tok"; then
      age=$(( $(date +%s) - $(stat -c %Y "$LOCK" 2>/dev/null || date +%s) ))
      [ "$age" -lt 120 ] && { say "lock: $LOCK has no owner yet (${age}s old): another run is starting: exiting"; return 1; }
      alive=0
    else
      alive=$(ps1 -Alive "$tok")
    fi
    if [ "$alive" != "0" ]; then say "lock: another run holds $LOCK (${tok:-?}, since $(cat "$LOCK/started" 2>/dev/null), alive: $alive): exiting"; return 1; fi
    say "lock: clearing a stale lock (${tok:-no owner})"
    rm -rf "$LOCK"; mkdir "$LOCK" 2>/dev/null || { say "lock: couldn't take $LOCK"; return 1; }
  fi
  date '+%F %T' > "$LOCK/started"
  echo "$me" > "$LOCK/owner.$$" && mv -f "$LOCK/owner.$$" "$LOCK/owner"
  LOCKED=1
}
lock_release() { [ "$LOCKED" = 1 ] && rm -rf "$LOCK"; LOCKED=0; }

# --- the step's own processes: identity tokens "<pid>:<start ms>:<name>" (global, so the exit trap can reach them) ---
STEP_TOKS=""; UNTRACKED=""   # UNTRACKED: a step whose processes couldn't be identified (then nothing is "clear")
valid_tok() { [[ "${1:-}" =~ ^[0-9]+:[0-9]+:[^[:space:]:]+$ ]]; }
add_toks() { local t; for t in "$@"; do valid_tok "$t" || continue; case " $STEP_TOKS " in *" $t "*) ;; *) STEP_TOKS="$STEP_TOKS $t" ;; esac; done; }
# Our launcher's whole tree: the real Python312 process and its ffmpeg children (children of the recorded pythons too),
# then the tokens of processes that have ended are dropped (so a reused PID can never be mistaken for one of ours).
track_kids() {
  [ -n "$STEP_TOKS" ] || return 0
  local k p t
  k=$(ps1 -Children "$STEP_TOKS"); add_toks $k
  p=$(ps1 -Prune "$STEP_TOKS")
  case "$p" in "OK"|"OK "*) ;; *) return 0 ;; esac   # only a complete answer may drop tokens (empty, ERR or a timeout keeps them all)
  p=${p#OK}
  STEP_TOKS=""; for t in $p; do add_toks "$t"; done
}
alive_count() { [ -n "$STEP_TOKS" ] || { echo 0; return; }; local a; a=$(ps1 -Alive "$STEP_TOKS"); [[ "$a" =~ ^[0-9]+$ ]] && echo "$a" || echo "ERR"; }
# Stop our recorded tree and check it's gone (twice). Prints the number still alive ("ERR" if it can't tell).
kill_ours() {
  local log=${1:-/dev/null} a i
  for i in 1 2; do
    a=$(alive_count); [ "$a" = "0" ] && { echo 0; return; }
    track_kids
    ps1 -KillTree "$STEP_TOKS" >> "$log"
    sleep 3
  done
  alive_count
}

T0=$(date +%s); CUR=""; CUR_V=""
on_exit() {
  local rc=$? a
  trap - EXIT INT TERM HUP
  if [ "$DRY" = 0 ]; then
    a=$(kill_ours)
    # The line goes only when none of our tracked processes lives AND a fresh count of align processes is 0.
    read_r
    if [ -n "$UNTRACKED" ]; then
      say "!!! $UNTRACKED: the heavy-jobs.md line STAYS until someone checks."
    elif [ "$a" != "0" ]; then
      say "!!! $a of our own processes are STILL ALIVE ($STEP_TOKS): the heavy-jobs.md line STAYS. Stop them by PID, then remove the line."
    elif ! r_ok || [ "${r[3]:-1}" != "0" ]; then
      say "!!! align processes still counted ($(show_r)): the heavy-jobs.md line STAYS until they end."
    else
      heavy_remove
    fi
    # (a signal is an operator's stop, not the book's fault)
    [ -n "$CUR" ] && interrupted "run ended mid-book (rc $rc)" "$([ "$rc" -ge 128 ] && echo system || echo book)"
  fi
  lock_release
  say "exit (rc $rc)"
}

# Wait (up to $1 s) until no align / trim / word-times python.exe is left (the launcher's Python312 child included).
wait_clear() {
  local lim=${1:-1200} t=0
  while :; do
    read_r; r_ok && [ "${r[3]:-1}" = "0" ] && return 0
    [ "$t" -ge "$lim" ] && { say "still ${r[3]:-?} align process(es) after ${lim}s ($(show_r))"; return 1; }
    sleep 15; t=$((t + 15))
  done
}
# Free RAM of 8 GB+ and commit under 48 GB, rechecking every 2 min for up to 20 min (an ERR reading is "not met").
mem_gate() {
  local t=0
  read_r
  while ! r_ok || lt "${r[0]:-0}" "$MIN_FREE" || ! lt "${r[1]:-999}" "$MAX_COMMIT"; do
    [ "$DRY" = 1 ] && { say "gate: memory not met ($(show_r)): would recheck every 2 min for 20 min, then stop"; return 0; }
    [ "$t" -ge 1200 ] && { say "gate: memory still not met after 20 min ($(show_r))"; return 1; }
    say "  waiting for memory ($(show_r))"; sleep 120; t=$((t + 120)); read_r
  done
}

# Run one step in the background and watch it. 0 = ok; the step's own rc = a real failure (a Python traceback in this
# step's part of the log, none of its processes alive); 99 = stopped by the watcher; 98 = killed or interrupted from
# outside (a signal rc, a process of the step still alive, or no traceback). For 98/99 our own tree is stopped and HARD
# says why; the caller ends the night.
HARD=""
# Wait for our own background bash step to end, at most $2 s (then kill -9 it).
wait_step() { local i; for i in $(seq 1 "${2:-30}"); do kill -0 "$1" 2>/dev/null || break; sleep 1; done; kill -0 "$1" 2>/dev/null && kill -9 "$1" 2>/dev/null; wait "$1" 2>/dev/null; }
HARD_KIND="book"   # "system": low RAM, a quiet window, readings failing, disk (not the book's fault); "book": anything else
run_step() {
  local name=$1 log=$2; shift 2
  HARD=""; HARD_KIND="book"
  local q0; q0=$(H quiet --margin 5)
  [ -n "$q0" ] && { HARD="quiet window ($q0) before $name"; HARD_KIND="system"; return 99; }
  say "  $name"
  touch "$log"
  local start; start=$(wc -l < "$log")
  echo "=== $(date '+%F %T') $name: $*" >> "$log"
  "$@" >> "$log" 2>&1 &
  local pid=$! wp="" tok="" q n=0 errs=0 rc alive i
  STEP_TOKS=""
  for i in 1 2 3 4 5; do wp=$(cat /proc/$pid/winpid 2>/dev/null); [ -n "$wp" ] && break; sleep 0.2; done
  [ -n "$wp" ] && tok=$(ps1 -Ident "$wp")
  if ! valid_tok "$tok" && { [ -n "$tok" ] || [ -z "$wp" ] || kill -0 "$pid" 2>/dev/null; }; then
    # Can't identify the step's processes (an ERR reading, or no Windows PID while it runs): stop our own bash step and
    # end the night, keeping the heavy-jobs.md line (its python may live on where we can't see it).
    kill -9 "$pid" 2>/dev/null; wait_step "$pid" 30
    UNTRACKED="the $name step's processes couldn't be identified (pid ${wp:-?}: ${tok:-no identity})"
    HARD="$UNTRACKED"; return 98
  fi
  valid_tok "$tok" && add_toks "$tok"   # (no identity and not running: it already ended; its rc and log decide below)
  while kill -0 "$pid" 2>/dev/null; do
    sleep 2; n=$((n + 2))
    # The launcher's Python312 child (and its ffmpeg children) appear within a second or two: record them early.
    if [ "$n" -le 6 ] || [ $((n % WATCH_EVERY)) = 0 ]; then track_kids; fi
    [ $((n % WATCH_EVERY)) -ne 0 ] && continue
    q=$(H quiet --margin 5)   # (acted on first, without waiting for the readings)
    if [ -n "$q" ]; then HARD="quiet window ($q)"
    else
      read_r
      if r_ok; then errs=0; else errs=$((errs + 1)); fi
      if [ "$errs" -ge 3 ]; then HARD="memory/process readings failing ($errs in a row)"
      elif ! r_ok; then :
      elif lt "${r[0]:-0}" "$HARD_FREE"; then HARD="free RAM ${r[0]:-?} GB, under $HARD_FREE"
      elif lt "${r[2]:-0}" 10; then HARD="C: has only ${r[2]:-?} GB free"
      fi
    fi
    if [ -n "$HARD" ]; then
      HARD_KIND="system"
      say "  HARD STOP: $HARD; stopping $name (our own tree:$STEP_TOKS)"
      alive=$(kill_ours "$log")
      [ "$alive" != "0" ] && { kill -9 "$pid" 2>/dev/null; HARD="$HARD; $alive of our processes STILL alive after the kill"; }
      wait_step "$pid" 30
      return 99
    fi
  done
  wait "$pid"; rc=$?
  track_kids   # (children keep their dead launcher's PID as parent, so they are still found)
  # The Python312 child can take a while to exit after the launcher returns (Nov 28: ~6 GB still held): give it 2 min.
  for i in $(seq 1 24); do alive=$(alive_count); [ "$alive" = "0" ] && break; sleep 5; done
  [ "$rc" = 0 ] && [ "$alive" = "0" ] && return 0
  if [ "$rc" != 0 ] && [ "$rc" -lt 128 ] && [ "$alive" = "0" ] && tail -n +"$((start + 1))" "$log" | grep -q "Traceback"; then
    return "$rc"   # a real failure: the book is marked failed
  fi
  HARD="$name ended with rc $rc, $alive of its processes still alive$([ "$rc" != 0 ] && echo ", no Python traceback"): killed or interrupted"
  if [ "$alive" != "0" ]; then
    say "  stopping the step's own tree ($STEP_TOKS)"
    alive=$(kill_ours "$log")
    [ "$alive" != "0" ] && HARD="$HARD; $alive STILL alive after the kill ($STEP_TOKS)"
  fi
  # The kill may have come from a memory reaper: if RAM is low now, it isn't the book's fault.
  read_r; r_ok && lt "${r[0]:-99}" "$MIN_FREE" && { HARD_KIND="system"; HARD="$HARD (free RAM ${r[0]} GB now)"; }
  return 98
}

# Killed, interrupted or hard-stopped mid-book: back in the queue (resumable); the 3rd time, the book is marked failed.
interrupted() {
  local why=$1 kind=${2:-book} n
  if [ "$kind" != "book" ]; then
    # Low RAM, a quiet window, failing readings or the stop file: not the book's fault, not counted.
    H record "$CUR" status=queued reason="stopped (not counted): $why" minutes=$(( ($(date +%s) - T0) / 60 ))
    CUR=""; CUR_V=""; return
  fi
  n=$(H bump "$CUR" interrupts)
  if [ "${n:-0}" -ge "$MAX_INTERRUPTS" ]; then
    hold_add "$CUR_V" "failed"
    H record "$CUR" status=failed reason="interrupted $n times (last: $why)" finished="$(date '+%F %T')"
    H log "$CUR"
    say "  $CUR: interrupted $n times: marked failed"
  else
    H record "$CUR" status=queued reason="interrupted ($n of $MAX_INTERRUPTS): $why" minutes=$(( ($(date +%s) - T0) / 60 ))
  fi
  CUR=""; CUR_V=""
}
stop_night() { say "  STOPPING THE NIGHT: $HARD"; interrupted "$HARD" "${1:-$HARD_KIND}"; }

# The book failed: keep it held (never published), record why, go on with the next one.
fail_book() {
  say "  FAILED: $1"
  hold_add "$CUR_V" "failed"
  H record "$CUR" status=failed reason="$1" finished="$(date '+%F %T')" minutes=$(( ($(date +%s) - T0) / 60 ))
  H log "$CUR"
  CUR=""; CUR_V=""
}

# A "running" (or "stopped") book at start is left over from a run that died: back in the queue (an interrupt), if
# nothing of it lives. 1 = align processes alive (or unreadable): don't start.
requeue_stale() {
  local s st
  while IFS=$'\t' read -r s st; do
    [ -z "$s" ] && continue
    read_r
    if r_ok && [ "${r[3]:-1}" = "0" ]; then
      say "stale \"$st\" entry: $s, re-queued$([ "$DRY" = 1 ] && echo " (dry run: not written)")"
      [ "$DRY" = 1 ] || { CUR=$s; CUR_V=$(H keys "$s" 2>/dev/null | cut -d/ -f1); interrupted "was $st at start, no align process alive"; }
    else
      say "stale \"$st\" entry $s while align processes are alive or unreadable ($(show_r))"; return 1
    fi
  done < <(H stale)
  return 0
}

# Publish one book: index, dry run (only this book's new files), upload, check it is live. 0 = done.
publish() {
  local v=$1 log=$2 keys chk out code k
  keys=($(H keys "$v"))
  [ "${#keys[@]}" -ge 3 ] || { PUB_ERR="no chapter keys for $v"; return 1; }
  # Already in R2? (then this would overwrite, which the dry run's "new" can't see if uploaded.json was reset)
  code=$(curl -s --max-time 30 -o /dev/null -w '%{http_code}' -r 0-0 "$CHECK_BASE/${keys[0]}")
  [ "$code" = "404" ] || { PUB_ERR="${keys[0]} is already in R2 (HTTP $code)"; return 1; }
  hold_remove "$v"
  timeout 600 npx tsx scripts/tts/catalog.ts >> "$log" 2>&1 || { hold_add "$v" "index failed"; PUB_ERR="catalog.ts failed"; return 1; }
  out=$(timeout 600 npx tsx scripts/tts/upload.ts --dry-run --list 2>&1); echo "$out" | head -5 >> "$log"
  chk=$(echo "$out" | H uploadcheck "$v/librivox/")
  say "  upload check: $chk"
  if [ "${chk%% *}" != "ok" ]; then
    hold_add "$v" "awaiting upload"
    timeout 600 npx tsx scripts/tts/catalog.ts >> "$log" 2>&1   # take it back out of the local index
    PUB_ERR="upload check: ${chk#abort }"; return 2
  fi
  timeout 600 npx tsx scripts/tts/upload.ts --only "$v/librivox/" >> "$log" 2>&1 || { PUB_ERR="upload.ts failed"; return 1; }
  # Verified: nothing of the book left to send, and its first and last chapters and the index are live.
  out=$(timeout 600 npx tsx scripts/tts/upload.ts --dry-run --only "$v/librivox/" 2>&1)
  case "$out" in "0 files to upload"*) ;; *) PUB_ERR="after upload: $out"; return 1 ;; esac
  for k in "${keys[@]}"; do
    code=$(curl -s --max-time 30 -o /dev/null -w '%{http_code}' -r 0-0 "$CHECK_BASE/$k")
    [ "$code" = "200" ] || [ "$code" = "206" ] || { PUB_ERR="$k not live (HTTP $code)"; return 1; }
  done
  curl -s --max-time 30 "$CHECK_BASE/index.json?nightly=$(date +%s)" | grep -qF "\"$v/librivox\"" || { PUB_ERR="index.json doesn't list $v/librivox yet"; return 1; }
  return 0
}
clean_raw() { local ia; for ia in $(H items "$1"); do [ -n "$ia" ] && [ -d ".cache-audio/librivox-$1/$ia" ] && rm -rf ".cache-audio/librivox-$1/$ia"; done; }

# (scripts/tts/librivox-nightly.test.sh sources this file for its functions only)
[ -n "${LIBRIVOX_NIGHTLY_SOURCE:-}" ] && return 0

trap on_exit EXIT
trap 'say "interrupted (signal)"; exit 130' INT TERM HUP
mkdir -p "$LOGS"
say "LibriVox nightly$([ "$DRY" = 1 ] && echo " (DRY RUN)"): window end $(date -d "@$DEADLINE" '+%a %H:%M'), not before $FROM"
if [ "$DRY" = 1 ]; then
  [ -d "$LOCK" ] && say "gate: lock $LOCK exists ($(cat "$LOCK/owner" 2>/dev/null), alive: $(ps1 -Alive "$(cat "$LOCK/owner" 2>/dev/null)"))" || say "gate: no lock held"
else
  lock_take || { trap - EXIT; exit 0; }
fi
if [ "$(date +%s)" -lt "$FROM_TODAY" ] && [ "$(date +%s)" -gt "$(date -d "today $END" +%s)" ]; then
  say "gate: it's $(date +%H:%M), before $FROM (evenings only; --from HH:MM to change)"
  [ "$DRY" = 1 ] || exit 0
fi
requeue_stale || { [ "$DRY" = 1 ] || exit 0; }

# Books that passed the gate on an earlier run but couldn't be uploaded then: try again (upload only, no GPU).
RETRY=1
[ -e "$STOPFILE" ] && RETRY=0
q=$(H quiet); [ -n "$q" ] && { say "gate: quiet window ($q): no upload retries now"; RETRY=0; }
[ -n "$(H heavy "$HJ")" ] && RETRY=0   # (the main loop reports and stops)
if [ "$DRY" = 0 ] && [ "$UPLOAD" = 1 ] && [ "$RETRY" = 1 ]; then
  while IFS=$'\t' read -r WSET WVER; do
    [ -z "$WSET" ] && continue
    say "retry upload: $WSET ($WVER)"
    PUB_ERR=""
    if publish "$WVER" "$LOGS/$WSET.log"; then
      clean_raw "$WSET"; H record "$WSET" status=done reason= published="$(date '+%F %T')"; H log "$WSET"; say "  published"
    else
      hold_add "$WVER" "awaiting upload"; H record "$WSET" reason="$PUB_ERR"; say "  still not published: $PUB_ERR"
    fi
  done < <(H waiting)
fi

BOOKS=0
while :; do
  # --- gates -------------------------------------------------------------------------------------------------------
  if [ -e "$STOPFILE" ]; then
    if [ "$DRY" = 1 ]; then say "gate: stop file present (a real run would stop here; dry run leaves it)"
    else say "stop file found: stopping"; rm -f "$STOPFILE"; exit 0; fi
  fi
  [ "$MAX" -gt 0 ] && [ "$BOOKS" -ge "$MAX" ] && { say "done $BOOKS book(s) (--max-books)"; exit 0; }
  SET=""; IFS=$'\t' read -r SET VER BOOK TITLE CHS HRS LVID QN STATUS < <(H next $ONLY)
  [ -z "${SET:-}" ] && { say "queue empty"; exit 0; }
  if [ -n "$ONLY" ]; then
    [ "$BOOKS" -ge 1 ] && exit 0
    case "$STATUS" in done|failed|too-long|awaiting-upload) say "$SET is $STATUS: nothing to do"; exit 0 ;; esac
  fi
  say "next: #$QN $TITLE ($VER, $CHS chapters, $HRS h, LibriVox $LVID, $STATUS)"
  [ "$(date +%s)" -ge "$DEADLINE" ] && { say "gate: past the window end $END: stopping"; exit 0; }
  others=$(H heavy "$HJ")
  if [ -n "$others" ]; then say "gate: heavy-jobs.md has another job:"; echo "$others"; [ "$DRY" = 1 ] || exit 0; else say "gate: heavy-jobs.md: no other job"; fi
  read_r
  say "gate: $(show_r) (need $MIN_FREE GB free, commit under $MAX_COMMIT GB, $MIN_DISK GB disk, 0 processes)"
  if ! r_ok || [ "${r[3]:-1}" != "0" ]; then
    if [ "$DRY" = 1 ]; then say "gate: would wait up to 20 min for them to end (or for readable readings)"
    else wait_clear 1200 || { say "stopping"; exit 0; }; fi
  fi
  mem_gate || exit 0
  if r_ok && lt "${r[2]:-0}" "$MIN_DISK"; then say "gate: disk under $MIN_DISK GB: stopping"; [ "$DRY" = 1 ] || exit 0; fi
  EST=$(H estimate "$SET"); P=$(H plan "$EST" "$DEADLINE")
  say "gate: about $EST min for this book: $P"
  case "$P" in
    go) ;;
    wait*) w=$(echo "$P" | cut -d' ' -f2)
           [ "$DRY" = 1 ] || { heavy_remove; say "waiting $(( ${w:-60} / 60 )) min"; sleep "${w:-60}"; continue; } ;;
    skip*) [ "$DRY" = 1 ] || { H record "$SET" status=too-long reason="${P#skip }"; [ -n "$ONLY" ] && exit 0; sleep 1; continue; } ;;
    *) [ "$DRY" = 1 ] || exit 0 ;;
  esac

  LOG="$LOGS/$SET.log"
  if [ "$DRY" = 1 ]; then
    say "DRY RUN, planned steps for $SET (nothing run):"
    echo "  heavy-jobs.md += | $OURS | faster-whisper int8, one book at a time | GPU ~2 GB VRAM, commit ~+3 GB | $(date '+%Y-%m-%d %H:%M') | $(date -d "@$DEADLINE" '+%Y-%m-%d %H:%M') |"
    echo "  hold.txt += $VER/librivox   # LibriVox nightly: in progress"
    echo "  1. $PY -u scripts/tts/librivox-sets.py fetch --set $SET          (64 kbps MP3s into .cache-audio/librivox-$SET/)"
    echo "     then check items.json has one reader; memory gate again (8 GB free, commit under 48 GB)"
    echo "  2. $PY -u scripts/tts/librivox-sets.py align --set $SET --engine faster   (watched: free RAM < $HARD_FREE GB or a quiet window = stop the night)"
    echo "  3. $PY -I scripts/tts/trim-intros.py $VER/librivox"
    echo "  4. $PY -I scripts/tts/word-times.py $VER/librivox"
    echo "  5. gate: 85% of $CHS chapters with 85%+ paragraphs heard (.cache-audio/lit-report.csv)"
    echo "  6. curl $CHECK_BASE/$(H keys "$VER" | cut -d' ' -f1) must be 404; hold.txt -= $VER; npx tsx scripts/tts/catalog.ts"
    echo "  7. npx tsx scripts/tts/upload.ts --dry-run --list: only new keys under $VER/librivox/, else abort"
    out=$(timeout 600 npx tsx scripts/tts/upload.ts --dry-run --list 2>&1)
    echo "     (now: $(echo "$out" | head -1); check for this book: $(echo "$out" | H uploadcheck "$VER/librivox/"))"
    echo "  8. npx tsx scripts/tts/upload.ts --only $VER/librivox/, then check: 0 left, first/last chapter live, index.json lists $VER/librivox"
    echo "  9. delete .cache-audio/librivox-$SET/<item>/ (raw MP3s, _trim, _joined.mp3); keep transcripts/, items.json and the cut chapters in .cache-audio/$VER/librivox"
    echo " 10. record in data/raw/librivox/nightly-state.json + a line in nightly-log.md"
    exit 0
  fi

  # --- the book ------------------------------------------------------------------------------------------------------
  heavy_add
  CUR=$SET; CUR_V=$VER; T0=$(date +%s); BOOKS=$((BOOKS + 1)); HARD=""
  hold_add "$VER" "in progress"
  H record "$SET" status=running started="$(date '+%F %T')" reason=
  say "BOOK #$QN $TITLE: log $LOG"

  run_step fetch "$LOG" "$PY" -u scripts/tts/librivox-sets.py fetch --set "$SET"; rc=$?
  [ $rc -ge 98 ] && { stop_night; exit 0; }
  [ $rc != 0 ] && { fail_book "download failed (rc $rc)"; continue; }
  NREAD=""; READERS=""; IFS=$'\t' read -r NREAD READERS < <(H solo "$SET")
  [ "${NREAD:-0}" != "1" ] && { fail_book "not a solo reading (${NREAD:-?} readers: ${READERS:-?})"; continue; }

  # The 8 GB rule right before align (the download can take a while; memory moves).
  wait_clear 600 || { HARD="align processes alive before align ($(show_r))"; stop_night system; exit 0; }
  mem_gate || { HARD="memory not met before align ($(show_r))"; stop_night system; exit 0; }
  run_step align "$LOG" "$PY" -u scripts/tts/librivox-sets.py align --set "$SET" --engine faster; rc=$?
  [ $rc -ge 98 ] && { stop_night; exit 0; }
  [ $rc != 0 ] && { fail_book "align failed (rc $rc, Python traceback in the log)"; wait_clear 300 || exit 0; continue; }
  wait_clear 600 || { HARD="align process still alive 10 min after the step"; stop_night; exit 0; }

  run_step trim "$LOG" "$PY" -I scripts/tts/trim-intros.py "$VER/librivox"; rc=$?
  [ $rc -ge 98 ] && { stop_night; exit 0; }
  [ $rc != 0 ] && { fail_book "trim-intros failed (rc $rc)"; wait_clear 300 || exit 0; continue; }
  wait_clear 300 || { HARD="trim-intros process still alive after the step"; stop_night; exit 0; }

  run_step words "$LOG" "$PY" -I scripts/tts/word-times.py "$VER/librivox"; rc=$?
  [ $rc -ge 98 ] && { stop_night; exit 0; }
  [ $rc != 0 ] && { fail_book "word-times failed (rc $rc)"; wait_clear 300 || exit 0; continue; }
  wait_clear 300 || { HARD="word-times process still alive after the step"; stop_night; exit 0; }
  WPCT=$(grep -o "verses timed word by word ([0-9]*%)" "$LOG" | tail -1 | grep -o "[0-9]*")

  G=""; GP=""; GT=""; PPCT=""; read -r G GP GT PPCT < <(H gate "$SET")
  MB=$(H size "$VER")
  H record "$SET" chapters_passed="${GP:-0}" paragraph_pct="${PPCT:-0}" word_pct="${WPCT:-0}" mb="${MB:-0}" reader="$READERS"
  say "  gate: ${G:-?}, ${GP:-?}/${GT:-?} chapters passed, ${PPCT:-?}% paragraphs heard, ${WPCT:-?}% word-timed, ${MB:-?} MB"
  [ "${G:-}" != "pass" ] && { fail_book "quality gate: ${GP:-?} of ${GT:-?} chapters passed"; continue; }

  if [ "$UPLOAD" = 0 ]; then
    hold_add "$VER" "awaiting upload"
    H record "$SET" status=awaiting-upload reason="--no-upload" finished="$(date '+%F %T')" minutes=$(( ($(date +%s) - T0) / 60 ))
    H log "$SET"; CUR=""; CUR_V=""; continue
  fi
  PUB_ERR=""
  publish "$VER" "$LOG"; rc=$?
  if [ $rc != 0 ]; then
    hold_add "$VER" "awaiting upload"
    say "  NOT PUBLISHED: $PUB_ERR"
    H record "$SET" status=awaiting-upload reason="$PUB_ERR" finished="$(date '+%F %T')" minutes=$(( ($(date +%s) - T0) / 60 ))
    H log "$SET"; CUR=""; CUR_V=""
    continue
  fi
  # Published: the raw downloads go (transcripts, items.json and the cut chapters stay: uploaded.json's dedupe and
  # catalog.ts's index both read the cut chapters in .cache-audio/<version>/librivox).
  clean_raw "$SET"
  H record "$SET" status=done finished="$(date '+%F %T')" minutes=$(( ($(date +%s) - T0) / 60 ))
  H log "$SET"
  say "  DONE in $(( ($(date +%s) - T0) / 60 )) min"
  CUR=""; CUR_V=""
done
