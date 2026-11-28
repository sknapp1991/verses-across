#!/usr/bin/env bash
# LibriVox nightly batch for Library Across (Phase 3a, docs/librivox-roadmap.md; Skylar OK Nov 28: solo LibriVox books
# with faster-whisper, in the evenings, within the house memory rules). Run from Git Bash:
#
#   bash scripts/tts/librivox-nightly.sh              # books one at a time, until 02:30 or the queue is empty
#   bash scripts/tts/librivox-nightly.sh --dry-run    # walk the gates and print the first book's steps (no download, no GPU)
#   options: --end HH:MM (window end, default 02:30)  --from HH:MM (not before, default 18:00)
#            --max-books N  --set lit-<slug> (just that book)  --no-upload (stop after the gate: status awaiting-upload)
#   stop after the current book:  touch data/raw/librivox/nightly-stop   (deleted when the run sees it)
#
# The queue is scripts/tts/librivox-lit.json (made by librivox-queue.py, most-downloaded first); results go to
# data/raw/librivox/nightly-state.json and nightly-log.md (both gitignored, under data/raw). Resumable: a book stopped
# halfway is picked up again next time (downloads, transcripts and .done marks are kept until it is published).
#
# Per book: gates (window, quiet windows, heavy-jobs.md, no align process left, RAM/commit, disk), hold the book
# (.cache-audio/hold.txt), download, align (--engine faster), trim intros, word times, quality gate (85% of chapters
# with 85%+ paragraphs heard), index + upload of that book only (checked with a dry run first), check it is live,
# delete the raw downloads. A watcher stops the job (only the process tree it started) if free RAM drops under 3 GB or a quiet
# window starts. Our heavy-jobs.md line is removed on every exit.
set -u
ROOT="/c/Users/sknap/Desktop/Claude Projects/Bible Idea"
cd "$ROOT" || exit 1
PY=".venv-tts/Scripts/python"
HJ="/c/Users/sknap/Desktop/Claude Projects/Claude HQ/state/heavy-jobs.md"
HOLD=".cache-audio/hold.txt"
LOGS=".cache-audio/librivox-nightly-logs"   # (librivox-*: never uploaded or indexed)
STOPFILE="data/raw/librivox/nightly-stop"
CHECK_BASE="${AUDIO_CHECK_BASE:-https://libraryacross.com/api/audio}"
H() { node scripts/tts/librivox-nightly.mjs "$@"; }
OURS="VA Claude (LibriVox nightly)"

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
MIN_FREE=6; MAX_COMMIT=48; HARD_FREE=3; MIN_DISK=30

say() { echo "[$(date +%H:%M:%S)] $*"; }
lt() { awk -v a="$1" -v b="$2" 'BEGIN{exit !(a < b)}'; }
readings() { powershell -NoProfile -ExecutionPolicy Bypass -File scripts/tts/librivox-readings.ps1 | tr -d '\r'; }

# The window end: the next END from now (today if still ahead, else tomorrow).
now=$(date +%s)
DEADLINE=$(date -d "today $END" +%s)
[ "$now" -ge "$DEADLINE" ] && DEADLINE=$(date -d "tomorrow $END" +%s)
FROM_TODAY=$(date -d "today $FROM" +%s)

HJ_ADDED=0; CUR=""; CUR_V=""
heavy_add() {
  [ "$HJ_ADDED" = 1 ] && return
  grep -qF "$OURS" "$HJ" 2>/dev/null || echo "| $OURS | faster-whisper int8, one book at a time | GPU ~2 GB VRAM, commit ~+3 GB | $(date '+%Y-%m-%d %H:%M') | $(date -d "@$DEADLINE" '+%Y-%m-%d %H:%M') |" >> "$HJ"
  HJ_ADDED=1
}
heavy_remove() {
  [ "$HJ_ADDED" = 1 ] || return 0
  grep -vF "$OURS" "$HJ" > "$HJ.tmp.$$" && mv "$HJ.tmp.$$" "$HJ"
  HJ_ADDED=0
}
hold_add() { grep -q "^$1/librivox\b" "$HOLD" 2>/dev/null || echo "$1/librivox   # LibriVox nightly: $2" >> "$HOLD"; }
hold_remove() { grep -v "^$1/librivox\b" "$HOLD" > "$HOLD.tmp.$$"; mv "$HOLD.tmp.$$" "$HOLD"; }

on_exit() {
  rc=$?
  if [ -n "$CUR" ] && [ "$DRY" = 0 ]; then
    H record "$CUR" status=stopped reason="run ended mid-book (rc $rc)" >/dev/null 2>&1
  fi
  [ "$DRY" = 0 ] && heavy_remove
  say "exit (rc $rc)"
}
trap on_exit EXIT
trap 'say "interrupted"; exit 130' INT TERM HUP

# Wait (up to $1 s) until no align / trim / word-times python.exe is left (the launcher's Python312 child included).
wait_clear() {
  local lim=${1:-1200} t=0 r
  while :; do
    r=($(readings)); [ "${r[3]:-1}" = "0" ] && return 0
    [ "$t" -ge "$lim" ] && { say "still ${r[3]} align process(es) after ${lim}s"; return 1; }
    sleep 15; t=$((t + 15))
  done
}

# Run one step in the background and watch it. 0 = ok, other = the step's rc, 99 = stopped by the watcher (HARD set).
HARD=""
run_step() {
  local name=$1 log=$2; shift 2
  say "  $name"
  echo "=== $(date '+%F %T') $name: $*" >> "$log"
  "$@" >> "$log" 2>&1 &
  local pid=$! wp r q n=0 kids="" c
  wp=$(cat /proc/$pid/winpid 2>/dev/null)
  while kill -0 "$pid" 2>/dev/null; do
    sleep 2; n=$((n + 2))
    # Our launcher's children (the venv python.exe starts the real Python312 one), recorded so they can be stopped even
    # if the launcher is already gone. Only processes under OUR pid: nothing is ever stopped by name or command line.
    if [ -n "$wp" ] && { [ "$n" = 4 ] || [ $((n % 20)) = 0 ]; }; then
      for c in $(powershell -NoProfile -ExecutionPolicy Bypass -File scripts/tts/librivox-readings.ps1 -Children "$wp" | tr -d '\r'); do
        case " $kids " in *" $c "*) ;; *) kids="$kids $c" ;; esac
      done
    fi
    [ $((n % 20)) -ne 0 ] && continue
    r=($(readings)); q=$(H quiet --margin 5)
    if lt "${r[0]:-0}" "$HARD_FREE"; then HARD="free RAM ${r[0]} GB, under $HARD_FREE"
    elif [ -n "$q" ]; then HARD="quiet window ($q)"
    elif lt "${r[2]:-0}" 10; then HARD="C: has only ${r[2]} GB free"
    fi
    if [ -n "$HARD" ]; then
      say "  HARD STOP: $HARD; stopping $name (pid $wp and its recorded children:$kids)"
      powershell -NoProfile -ExecutionPolicy Bypass -File scripts/tts/librivox-readings.ps1 -KillTree "$wp$kids" | tr -d '\r' >> "$log"
      wait "$pid" 2>/dev/null
      return 99
    fi
  done
  wait "$pid"
}

# The book failed: keep it held (never published), record why, go on with the next one.
fail_book() {
  say "  FAILED: $1"
  hold_add "$CUR_V" "failed"
  H record "$CUR" status=failed reason="$1" finished="$(date '+%F %T')" minutes=$(( ($(date +%s) - T0) / 60 ))
  H log "$CUR"
  CUR=""; CUR_V=""
}

# Publish one book: index, dry run (only this book's new files), upload, check it is live. 0 = done.
publish() {
  local v=$1 log=$2 keys chk out
  keys=($(H keys "$v"))
  # Already in R2? (then this would overwrite, which the dry run's "new" can't see if uploaded.json was reset)
  code=$(curl -s -o /dev/null -w '%{http_code}' -r 0-0 "$CHECK_BASE/${keys[0]}")
  [ "$code" = "404" ] || { PUB_ERR="${keys[0]} is already in R2 (HTTP $code)"; return 1; }
  hold_remove "$v"
  npx tsx scripts/tts/catalog.ts >> "$log" 2>&1 || { hold_add "$v" "index failed"; PUB_ERR="catalog.ts failed"; return 1; }
  out=$(npx tsx scripts/tts/upload.ts --dry-run --list 2>&1); echo "$out" | head -5 >> "$log"
  chk=$(echo "$out" | H uploadcheck "$v/librivox/")
  say "  upload check: $chk"
  if [ "${chk%% *}" != "ok" ]; then
    hold_add "$v" "awaiting upload"
    npx tsx scripts/tts/catalog.ts >> "$log" 2>&1   # take it back out of the local index
    PUB_ERR="upload check: ${chk#abort }"; return 2
  fi
  npx tsx scripts/tts/upload.ts --only "$v/librivox/" >> "$log" 2>&1 || { PUB_ERR="upload.ts failed"; return 1; }
  # Verified: nothing of the book left to send, and its first and last chapters and the index are live.
  out=$(npx tsx scripts/tts/upload.ts --dry-run --only "$v/librivox/" 2>&1)
  case "$out" in "0 files to upload"*) ;; *) PUB_ERR="after upload: $out"; return 1 ;; esac
  for k in "${keys[@]}"; do
    code=$(curl -s -o /dev/null -w '%{http_code}' -r 0-0 "$CHECK_BASE/$k")
    [ "$code" = "200" ] || [ "$code" = "206" ] || { PUB_ERR="$k not live (HTTP $code)"; return 1; }
  done
  curl -s "$CHECK_BASE/index.json?nightly=$(date +%s)" | grep -qF "\"$v/librivox\"" || { PUB_ERR="index.json doesn't list $v/librivox yet"; return 1; }
  return 0
}

mkdir -p "$LOGS"
say "LibriVox nightly$([ "$DRY" = 1 ] && echo " (DRY RUN)"): window end $(date -d "@$DEADLINE" '+%a %H:%M'), not before $FROM"
if [ "$(date +%s)" -lt "$FROM_TODAY" ] && [ "$(date +%s)" -gt "$(date -d "today $END" +%s)" ]; then
  say "gate: it's $(date +%H:%M), before $FROM (evenings only; --from HH:MM to change)"
  [ "$DRY" = 1 ] || exit 0
fi

# Books that passed the gate on an earlier run but couldn't be uploaded then: try again (upload only, no GPU).
clean_raw() { for ia in $(H items "$1"); do [ -n "$ia" ] && [ -d ".cache-audio/librivox-$1/$ia" ] && rm -rf ".cache-audio/librivox-$1/$ia"; done; }
if [ "$DRY" = 0 ] && [ "$UPLOAD" = 1 ]; then
  while IFS=$'	' read -r WSET WVER; do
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
  [ -e "$STOPFILE" ] && { say "stop file found: stopping"; rm -f "$STOPFILE"; exit 0; }
  [ "$MAX" -gt 0 ] && [ "$BOOKS" -ge "$MAX" ] && { say "done $BOOKS book(s) (--max-books)"; exit 0; }
  IFS=$'\t' read -r SET VER BOOK TITLE CHS HRS LVID QN STATUS < <(H next $ONLY)
  [ -z "${SET:-}" ] && { say "queue empty"; exit 0; }
  [ -n "$ONLY" ] && [ "$BOOKS" -ge 1 ] && exit 0
  say "next: #$QN $TITLE ($VER, $CHS chapters, $HRS h, LibriVox $LVID, $STATUS)"
  [ "$(date +%s)" -ge "$DEADLINE" ] && { say "gate: past the window end $END: stopping"; exit 0; }
  others=$(H heavy "$HJ")
  if [ -n "$others" ]; then say "gate: heavy-jobs.md has another job:"; echo "$others"; [ "$DRY" = 1 ] || exit 0; else say "gate: heavy-jobs.md: no other job"; fi
  r=($(readings))
  say "gate: free RAM ${r[0]} GB (need $MIN_FREE), commit ${r[1]} GB (need under $MAX_COMMIT), C: ${r[2]} GB free (need $MIN_DISK), align processes ${r[3]} (need 0)"
  lt "${r[2]}" "$MIN_DISK" && { say "gate: disk under $MIN_DISK GB: stopping"; [ "$DRY" = 1 ] || exit 0; }
  if [ "${r[3]}" != "0" ]; then
    [ "$DRY" = 1 ] && say "gate: would wait up to 20 min for them to end" || { wait_clear 1200 || { say "stopping"; exit 0; }; }
  fi
  t=0
  while lt "${r[0]}" "$MIN_FREE" || ! lt "${r[1]}" "$MAX_COMMIT"; do
    [ "$DRY" = 1 ] && { say "gate: memory not met: would recheck every 2 min for 20 min, then stop"; break; }
    [ "$t" -ge 1200 ] && { say "gate: memory still not met after 20 min: stopping for the night"; exit 0; }
    say "  waiting for memory (free ${r[0]} GB, commit ${r[1]} GB)"; sleep 120; t=$((t + 120)); r=($(readings))
  done
  EST=$(H estimate "$SET"); P=$(H plan "$EST" "$DEADLINE")
  say "gate: about $EST min for this book: $P"
  case "$P" in
    go) ;;
    wait*) w=$(echo "$P" | cut -d' ' -f2); [ "$DRY" = 1 ] || { heavy_remove; say "waiting $((w / 60)) min"; sleep "$w"; continue; } ;;
    skip*) [ "$DRY" = 1 ] || { H record "$SET" status=too-long reason="${P#skip }"; continue; } ;;
    *) [ "$DRY" = 1 ] || exit 0 ;;
  esac

  LOG="$LOGS/$SET.log"
  if [ "$DRY" = 1 ]; then
    say "DRY RUN, planned steps for $SET (nothing run):"
    echo "  heavy-jobs.md += | $OURS | faster-whisper int8, one book at a time | GPU ~2 GB VRAM, commit ~+3 GB | $(date '+%Y-%m-%d %H:%M') | $(date -d "@$DEADLINE" '+%Y-%m-%d %H:%M') |"
    echo "  hold.txt += $VER/librivox   # LibriVox nightly: in progress"
    echo "  1. $PY -u scripts/tts/librivox-sets.py fetch --set $SET          (64 kbps MP3s into .cache-audio/librivox-$SET/)"
    echo "     then check items.json has one reader"
    echo "  2. $PY -u scripts/tts/librivox-sets.py align --set $SET --engine faster   (watched: free RAM < $HARD_FREE GB or a quiet window = stop)"
    echo "  3. $PY -I scripts/tts/trim-intros.py $VER/librivox"
    echo "  4. $PY -I scripts/tts/word-times.py $VER/librivox"
    echo "  5. gate: 85% of $CHS chapters with 85%+ paragraphs heard (.cache-audio/lit-report.csv)"
    echo "  6. curl $CHECK_BASE/$(H keys "$VER" | cut -d' ' -f1) must be 404; hold.txt -= $VER; npx tsx scripts/tts/catalog.ts"
    echo "  7. npx tsx scripts/tts/upload.ts --dry-run --list: only new keys under $VER/librivox/, else abort"
    out=$(npx tsx scripts/tts/upload.ts --dry-run --list 2>&1)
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
  [ $rc = 99 ] && { H record "$SET" status=stopped reason="$HARD"; CUR=""; exit 0; }
  [ $rc != 0 ] && { fail_book "download failed (rc $rc)"; continue; }
  IFS=$'\t' read -r NREAD READERS < <(H solo "$SET")
  [ "$NREAD" != "1" ] && { fail_book "not a solo reading ($NREAD readers: $READERS)"; continue; }

  r=($(readings))
  lt "${r[0]}" "$MIN_FREE" && { say "free RAM ${r[0]} GB before align"; wait_clear 600; }
  run_step align "$LOG" "$PY" -u scripts/tts/librivox-sets.py align --set "$SET" --engine faster; rc=$?
  [ $rc = 99 ] && { H record "$SET" status=stopped reason="$HARD"; CUR=""; exit 0; }
  [ $rc != 0 ] && { fail_book "align failed (rc $rc)"; wait_clear 300; continue; }
  wait_clear 600 || { H record "$SET" status=stopped reason="align process still alive"; CUR=""; exit 0; }

  run_step trim "$LOG" "$PY" -I scripts/tts/trim-intros.py "$VER/librivox"; rc=$?
  [ $rc = 99 ] && { H record "$SET" status=stopped reason="$HARD"; CUR=""; exit 0; }
  [ $rc != 0 ] && { fail_book "trim-intros failed (rc $rc)"; continue; }
  wait_clear 300

  run_step words "$LOG" "$PY" -I scripts/tts/word-times.py "$VER/librivox"; rc=$?
  [ $rc = 99 ] && { H record "$SET" status=stopped reason="$HARD"; CUR=""; exit 0; }
  [ $rc != 0 ] && { fail_book "word-times failed (rc $rc)"; continue; }
  wait_clear 300
  WPCT=$(grep -o "verses timed word by word ([0-9]*%)" "$LOG" | tail -1 | grep -o "[0-9]*")

  read -r G GP GT PPCT < <(H gate "$SET")
  MB=$(H size "$VER")
  H record "$SET" chapters_passed="$GP" paragraph_pct="$PPCT" word_pct="${WPCT:-0}" mb="$MB" reader="$READERS"
  say "  gate: $G, $GP/$GT chapters passed, $PPCT% paragraphs heard, ${WPCT:-?}% word-timed, $MB MB"
  [ "$G" != "pass" ] && { fail_book "quality gate: $GP of $GT chapters passed"; continue; }

  if [ "$UPLOAD" = 0 ]; then
    hold_add "$VER" "awaiting upload"
    H record "$SET" status=awaiting-upload reason="--no-upload" finished="$(date '+%F %T')" minutes=$(( ($(date +%s) - T0) / 60 ))
    H log "$SET"; CUR=""; continue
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
