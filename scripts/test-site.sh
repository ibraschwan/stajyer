#!/bin/bash
# All site checks in one go (needs the static site served on :4174, e.g. `npm run web:build` + a static server).
#   bash scripts/test-site.sh        → PASS/FAIL per check, exit 1 if anything failed
cd "$(dirname "$0")/.."
E=./node_modules/.bin/electron; U=${SITE_URL:-http://localhost:4174/}; OUT=.context/test-site; mkdir -p "$OUT"
fail=0
check() { if [ "$2" = "$3" ]; then echo "PASS  $1"; else echo "FAIL  $1  (got: $2, want: $3)"; fail=1; fi; }
t() { perl -e 'alarm shift; exec @ARGV' "$@" 2>/dev/null; }

check "tsc" "$( (cd web && npx tsc --noEmit -p . >/dev/null 2>&1) && echo ok || echo error)" ok
check "tour plays to the end (tr)" "$(t 120 $E scripts/shot-tour.js $U $OUT/tour tour tr | grep -E '^(3|7|11|15|19|23|28|33|38|42|46|50|55) ' | awk '$2 != "-"' | wc -l | tr -d ' ')" 12
for l in tr en de; do
  check "suggestion chips find their target ($l)" "$(t 90 $E scripts/shot-tour.js $U $OUT/chips chips $l | grep '^chip' | grep -c 'inView":true')" 4
done
check "keyboard: ⌘⏎ / type+Enter / Esc" "$(t 60 $E scripts/shot-tour.js $U $OUT/keys keys tr | grep -cE 'look answer: [^N]|answer: merhaba :: Ben|closed: true')" 3
check "settings search (mikrofon/api/opus/xyzzy)" "$(Q='mikrofon|api|opus|xyzzy' t 60 $E scripts/shot-tour.js $U $OUT/search search tr | grep -cE '"mikrofon" → \[İzinler\]|"api" → \[Gizlilik\]|"opus" → \[Ajanlar ve modeller\]|"xyzzy" → \[Sonuç yok\]')" 4
check "stopping the tour mid-scene" "$(t 120 $E scripts/shot-tour.js $U $OUT/stop stop tr | grep -c 'after.*: true')" 2
check "Control tap hides/shows, Control+click doesn't" "$(t 60 $E scripts/shot-tour.js $U $OUT/ctrl ctrl tr | grep -c ': true')" 3
check "reduced motion: no autoplay" "$(REDUCE=1 t 30 $E scripts/check-reduced-motion.js | grep -c '"tourPlaying":false')" 1
check "phone page: no horizontal overflow (360 px)" "$(t 30 $E scripts/check-mobile.js | grep -c '"overflow":\[\]')" 1
check "text: no null/undefined, no Turkish in the other 8 languages" "$(t 200 $E scripts/check-text.js | grep -c ' clean$')" 9
check "loads when the browser blocks site data (storage throws)" "$(t 30 $E scripts/check-nostorage.js | grep -c '"island":true,"errors":0')" 1
check "text contrast (AA) on desktop, island, panel, settings" "$(t 60 $E scripts/check-contrast.js | grep -c '^all pass$')" 4
check "404 page shows at once (non-Turkish visitor)" "$(t 30 $E scripts/check-404.js | grep -c '"visible":true,"heading":true')" 1
exit $fail
