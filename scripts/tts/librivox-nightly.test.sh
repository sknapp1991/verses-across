#!/usr/bin/env bash
# Tests for the LibriVox nightly runner (light: dummy python processes that only sleep, no GPU, no downloads).
#   bash scripts/tts/librivox-nightly.test.sh
# State, log, heavy-jobs.md, hold.txt and the lock are test copies in a temp folder; only the test's own processes are
# ever stopped (by their PIDs).
#  1. the align-process count sees `python.exe -u scripts/tts/librivox-sets.py align --set lit-… --engine faster` run
#     through the .venv launcher: launcher + Python312 child = +2
#  2. run_step: launcher killed from outside -> 98 (interrupted), nothing of it left
#  3. run_step: the bash side of the step killed (what the reaper did on Nov 28) -> 98, nothing left
#  4. run_step: a Python traceback, nothing alive -> the step's rc (a real failure)
#  5. run_step: the watcher's hard stop (free RAM under the limit) -> 99, its own tree stopped
#  6. on_exit: kills our recorded tree and removes our heavy-jobs.md line; keeps the line if a process can't be stopped
#  7. stale "running" entry at start -> re-queued (an interrupt counted)
#  8. retry cap: the 3rd interrupt marks the book failed (and holds it)
#  9. the single-instance lock: a live owner blocks a second run; a stale lock is cleared
# 10. -Children never expands a token whose PID now has another start time (a reused PID); -Prune drops dead tokens
# 11. an unreadable identity ("ERR ...") is never stored as a token; a step that can't be identified -> 98, and on_exit
#     keeps the heavy-jobs.md line
# 12. safe_remove: a read error leaves the file as it was; only our own lines go
# 13. a low-RAM or quiet-window stop is not counted toward the retry cap
set -u
ROOT="/c/Users/sknap/Desktop/Claude Projects/Bible Idea"
cd "$ROOT" || exit 1
VPY="$ROOT/.venv-tts/Scripts/python.exe"
TMPD=$(mktemp -d)
mkdir -p "$TMPD/scripts/tts" "$TMPD/logs"
echo '{"books":{}}' > "$TMPD/state.json"
printf '| Session | Job | GPU / RAM | Started | Expected end |\n|---|---|---|---|---|\n| Someone else | a job | - | - | - |\n' > "$TMPD/heavy-jobs.md"
: > "$TMPD/hold.txt"
export LIBRIVOX_STATE="$TMPD/state.json" LIBRIVOX_LOG="$TMPD/log.md" LIBRIVOX_HEAVY_JOBS="$TMPD/heavy-jobs.md" LIBRIVOX_LOCK="$TMPD/nightly.lock"
export LIBRIVOX_WATCH_EVERY=4
# The dummy "librivox-sets.py": same file name and arguments as the real run; sleeps, or fails with a traceback.
cat > "$TMPD/scripts/tts/librivox-sets.py" <<'EOF'
import os, sys, time
if os.environ.get("PIDFILE"):
    open(os.environ["PIDFILE"], "w").write(str(os.getppid()))  # the .venv launcher's PID
if os.environ.get("FAIL"):
    raise RuntimeError("dummy failure")
time.sleep(int(os.environ.get("SLEEP", "60")))
EOF
LIBRIVOX_NIGHTLY_SOURCE=1 source scripts/tts/librivox-nightly.sh
HOLD="$TMPD/hold.txt"; LOGS="$TMPD/logs"
fails=0
check() { if [ "$2" = "$3" ]; then echo "ok   $1 ($2)"; else echo "FAIL $1: got '$2', want '$3'"; fails=$((fails + 1)); fi; }
count() { local x; x=($(readings)); echo "${x[3]:-ERR}"; }
status_of() { node -e "const s=require(process.argv[1]).books[process.argv[2]]||{};console.log((s.status||'')+' '+(s.interrupts||0))" "$TMPD/state.json" "$1"; }
LOGT="$TMPD/step.log"
# kill the .venv launcher (no /T, like an outside kill) once the dummy has written its PID
kill_launcher_later() { ( for i in $(seq 1 20); do [ -s "$1" ] && break; sleep 1; done; sleep 3; taskkill //F //PID "$(cat "$1")" >/dev/null 2>&1 ) & }
kill_bash_side_later() { ( for i in $(seq 1 20); do [ -s "$1" ] && break; sleep 1; done; sleep 3; l=$(cat "$1")
  for f in /proc/[0-9]*/winpid; do [ "$(cat "$f" 2>/dev/null)" = "$l" ] && { m=${f#/proc/}; kill -9 "${m%/winpid}"; }; done ) & }

base=$(count)
# --- 1 ---
( cd "$TMPD" && SLEEP=60 exec "$VPY" -u scripts/tts/librivox-sets.py align --set lit-adventures-of-sherlock-holmes --engine faster ) &
p=$!; sleep 4
STEP_TOKS=""; add_toks "$(ps1 -Ident "$(cat /proc/$p/winpid)")"; track_kids
check "1. count with a live align (launcher + Python312 child)" "$(count)" "$((base + 2))"
check "1. our tree is the launcher and one python child" "$(echo $STEP_TOKS | wc -w)" "2"
check "1. kill_ours leaves nothing" "$(kill_ours)" "0"
wait $p 2>/dev/null
check "1. count back to the baseline" "$(count)" "$base"

# --- 2 ---
kill_launcher_later "$TMPD/l2.pid"; k=$!
(cd "$TMPD"; PIDFILE="$TMPD/l2.pid" SLEEP=90 run_step align "$LOGT" "$VPY" -u scripts/tts/librivox-sets.py align --set lit-test-2 --engine faster; echo "$?" > "$TMPD/rc"; echo "$HARD" > "$TMPD/hard")
wait $k 2>/dev/null
check "2. launcher killed from outside: interrupted" "$(cat "$TMPD/rc")" "98"; echo "     ($(cat "$TMPD/hard"))"
check "2. nothing left" "$(count)" "$base"

# --- 3 ---
kill_bash_side_later "$TMPD/l3.pid"; k=$!
(cd "$TMPD"; PIDFILE="$TMPD/l3.pid" SLEEP=90 run_step align "$LOGT" "$VPY" -u scripts/tts/librivox-sets.py align --set lit-test-3 --engine faster; echo "$?" > "$TMPD/rc"; echo "$HARD" > "$TMPD/hard") 2>/dev/null
wait $k 2>/dev/null
check "3. bash side of the step killed: interrupted" "$(cat "$TMPD/rc")" "98"; echo "     ($(cat "$TMPD/hard"))"
check "3. nothing left" "$(count)" "$base"

# --- 4 ---
(cd "$TMPD"; FAIL=1 run_step align "$LOGT" "$VPY" -u scripts/tts/librivox-sets.py align --set lit-test-4 --engine faster; echo "$?" > "$TMPD/rc")
check "4. Python traceback, nothing alive: the step's rc" "$(cat "$TMPD/rc")" "1"

# --- 5 ---
(cd "$TMPD"; HARD_FREE=999; SLEEP=90 run_step align "$LOGT" "$VPY" -u scripts/tts/librivox-sets.py align --set lit-test-5 --engine faster; echo "$?" > "$TMPD/rc"; echo "$HARD" > "$TMPD/hard")
check "5. hard stop (free RAM under the limit)" "$(cat "$TMPD/rc")" "99"; echo "     ($(cat "$TMPD/hard"))"
check "5. its own tree stopped" "$(count)" "$base"

# --- 6 ---
( cd "$TMPD" && SLEEP=60 exec "$VPY" -u scripts/tts/librivox-sets.py align --set lit-test-6 --engine faster ) &
p=$!; sleep 4
(
  DRY=0; CUR=""; STEP_TOKS=""; add_toks "$(ps1 -Ident "$(cat /proc/$p/winpid)")"; track_kids
  heavy_add; on_exit >/dev/null
)
wait $p 2>/dev/null
check "6. on_exit stopped our tree" "$(count)" "$base"
check "6. on_exit removed only our line" "$(grep -c "LibriVox nightly" "$TMPD/heavy-jobs.md")/$(grep -c "Someone else" "$TMPD/heavy-jobs.md")" "0/1"
(
  DRY=0; CUR=""; STEP_TOKS="1:1:x.exe"; kill_ours() { echo 1; }   # a process that can't be stopped
  heavy_add; on_exit > "$TMPD/out6"
)
check "6. a process still alive: the line stays" "$(grep -c "LibriVox nightly" "$TMPD/heavy-jobs.md")" "1"
check "6. ...and the log says so" "$(grep -c "STILL ALIVE" "$TMPD/out6")" "1"
grep -v "LibriVox nightly" "$TMPD/heavy-jobs.md" > "$TMPD/hj" && mv "$TMPD/hj" "$TMPD/heavy-jobs.md"

# --- 7 ---
H record lit-adventures-of-sherlock-holmes status=running >/dev/null
DRY=0; requeue_stale >/dev/null
check "7. stale running entry re-queued (1 interrupt)" "$(status_of lit-adventures-of-sherlock-holmes)" "queued 1"

# --- 8 ---
T0=$(date +%s)
for i in 2 3; do CUR=lit-adventures-of-sherlock-holmes; CUR_V=pg1661; interrupted "test $i" >/dev/null; done
check "8. the 3rd interrupt marks the book failed" "$(status_of lit-adventures-of-sherlock-holmes)" "failed 3"
check "8. ...and holds it" "$(grep -c "^pg1661/librivox" "$HOLD")" "1"

# --- 9 ---
lock_take >/dev/null; check "9. lock taken" "$LOCKED/$([ -s "$LOCK/owner" ] && echo owner)" "1/owner"
( LOCKED=0; lock_take > "$TMPD/out9"; echo "$?" > "$TMPD/rc" )
check "9. a second run while the owner lives: refused" "$(cat "$TMPD/rc")" "1"
lock_release; mkdir "$LOCK"; echo "1:1:bash.exe" > "$LOCK/owner"
lock_take >/dev/null; check "9. a stale lock is cleared and taken" "$LOCKED/$(grep -c "bash.exe" "$LOCK/owner")" "1/1"
check "9. ...owned by this shell now" "$(cut -d: -f1 "$LOCK/owner")" "$(cat /proc/$$/winpid)"
lock_release; check "9. released" "$([ -d "$LOCK" ] && echo still || echo gone)" "gone"

# --- 10 ---
( cd "$TMPD" && SLEEP=60 exec "$VPY" -u scripts/tts/librivox-sets.py align --set lit-test-10 --engine faster ) &
p=$!; sleep 4
lt_tok=$(ps1 -Ident "$(cat /proc/$p/winpid)"); lpid=${lt_tok%%:*}
check "10. the real launcher token finds its python child" "$(ps1 -Children "$lt_tok" | wc -w)" "1"
check "10. the same PID with another start time (reused) finds nothing" "$(ps1 -Children "$lpid:1000:python.exe" | wc -w)" "0"
check "10. the same PID and start with another name finds nothing" "$(ps1 -Children "${lt_tok%:*}:other.exe" | wc -w)" "0"
check "10. -Prune drops a dead token and keeps the live one" "$(ps1 -Prune "1:1:gone.exe $lt_tok")" "OK $lt_tok"
STEP_TOKS=""; add_toks "$lt_tok" "4:1:dead.exe"; track_kids
check "10. track_kids: launcher + child, dead token pruned" "$(echo $STEP_TOKS | wc -w)/$(echo "$STEP_TOKS" | grep -c dead)" "2/0"
kill_ours >/dev/null; wait $p 2>/dev/null

# --- 11 ---
STEP_TOKS=""; add_toks "ERR some failure" "12:34" "1:2:ok.exe"
check "11. only well-formed tokens are stored" "$(echo $STEP_TOKS)" "1:2:ok.exe"
(
  eval "real_$(declare -f ps1)"
  ps1() { if [ "${1:-}" = "-Ident" ]; then echo "ERR CIM quota"; else real_ps1 "$@"; fi; }
  cd "$TMPD"; UNTRACKED=""
  SLEEP=30 run_step align "$LOGT" "$VPY" -u scripts/tts/librivox-sets.py align --set lit-test-11 --engine faster; echo "$?" > "$TMPD/rc"
  echo "$UNTRACKED" > "$TMPD/untracked"
  DRY=0; CUR=""; STEP_TOKS=""; heavy_add; on_exit > "$TMPD/out11"
)
check "11. an unidentifiable step: interrupted" "$(cat "$TMPD/rc")" "98"; echo "     ($(cat "$TMPD/untracked"))"
check "11. ...and on_exit keeps the heavy-jobs.md line" "$(grep -c "LibriVox nightly" "$TMPD/heavy-jobs.md")" "1"
sleep 3; check "11. the dummy itself was stopped (our own bash step)" "$(count)" "$base"
grep -v "LibriVox nightly" "$TMPD/heavy-jobs.md" > "$TMPD/hj" && mv "$TMPD/hj" "$TMPD/heavy-jobs.md"

# --- 12 ---
printf 'keep one\npg1/librivox   # LibriVox nightly: x\nkeep two\n' > "$TMPD/h12"
safe_remove "$TMPD/h12" '^pg1/librivox\b'
check "12. only our line removed" "$(tr '\n' '|' < "$TMPD/h12")" "keep one|keep two|"
printf 'keep one\nkeep two\n' > "$TMPD/h12"
safe_remove "$TMPD/h12" 'a\{' >/dev/null   # (an invalid pattern: grep rc 2, like a read error)
check "12. a grep error leaves the file as it was" "$(tr '\n' '|' < "$TMPD/h12")" "keep one|keep two|"
check "12. no temp file left behind" "$(ls "$TMPD" | grep -c librivox-nightly)" "0"

# --- 13 ---
echo '{"books":{}}' > "$TMPD/state.json"; : > "$HOLD"
for i in 1 2 3 4; do CUR=lit-moby-dick; CUR_V=pg2701; HARD="free RAM 3 GB"; HARD_KIND=system; stop_night >/dev/null; done
check "13. four low-RAM stops: still queued, none counted" "$(status_of lit-moby-dick)" "queued 0"
(cd "$TMPD"; LIBRIVOX_TEST_QUIET=1; H() { if [ "$1" = quiet ]; then echo "test window"; else node "$ROOT/scripts/tts/librivox-nightly.mjs" "$@"; fi; }
 run_step align "$LOGT" "$VPY" -u scripts/tts/librivox-sets.py align --set lit-test-13 --engine faster; echo "$?/$HARD_KIND" > "$TMPD/rc")
check "13. a quiet window before a step: 99, not the book's fault" "$(cat "$TMPD/rc")" "99/system"

rm -rf "$TMPD"
[ "$fails" = 0 ] && echo "all passed" || { echo "$fails failed"; exit 1; }
