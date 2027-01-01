# usage: dump.sh <tid> : brackets, parens, digits, english-run lines for one text (from the read/ scans)
R="$(dirname "$0")/../read"; t=$1
for f in parens brackets digits eng; do awk -v t="$t" '$0 ~ "^== "t"[: ]" {p=1; print; next} /^== / {p=0} p' "$R/$f.txt" | head -${2:-25}; done
