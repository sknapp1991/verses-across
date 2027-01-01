# usage: brief.sh <tid> : the reading packet without KJV lines and own-verse lines, plus Amen places
R="$(dirname "$0")/../read"; t=$1
grep -v "^     KJV\| own verse: " "$R/$t.packet.txt" | sed '/^== joins/,$d' | cut -c1-${2:-330}
awk -v t="$t" '$0=="######## "t{p=1;next} /^########/{p=0} p' "$R/endings.txt" | grep -A13 "inner Amen"
