#!/bin/bash
# stajyer.app analytics from D1.   bash scripts/stats.sh [days=14]
set -euo pipefail
cd "$(dirname "$0")/../deploy"
D=${1:-14}
q() {
  echo; echo "== $1"
  npx wrangler d1 execute stajyer-analytics --remote --json --command "$2" 2>/dev/null | python3 -c '
import sys, json
rows = json.load(sys.stdin)[0]["results"]
if not rows: print("  (none)"); sys.exit()
cols = list(rows[0]); w = {c: max(len(c), *(len(str(r[c])) for r in rows)) for c in cols}
print("  " + "  ".join(c.ljust(w[c]) for c in cols))
for r in rows: print("  " + "  ".join(str(r[c]).ljust(w[c]) for c in cols))'
}
SINCE="day >= date('now', '-$D days')"
q "Per day (last $D days)" "SELECT day, SUM(kind='view') AS views, COUNT(DISTINCT CASE WHEN kind='view' THEN vid END) AS visitors, SUM(kind='download') AS downloads, SUM(kind='star') AS star_clicks FROM events WHERE $SINCE GROUP BY day ORDER BY day DESC"
q "Totals" "SELECT SUM(kind='view') AS views, COUNT(DISTINCT CASE WHEN kind='view' THEN day||vid END) AS visitor_days, SUM(kind='download') AS downloads, SUM(kind='star') AS star_clicks FROM events WHERE $SINCE"
q "Sources" "SELECT COALESCE(ref,'(direct)') AS source, COUNT(*) AS views, COUNT(DISTINCT vid) AS visitors FROM events WHERE kind='view' AND $SINCE GROUP BY 1 ORDER BY 2 DESC LIMIT 15"
q "Countries" "SELECT country, COUNT(DISTINCT day||vid) AS visitors FROM events WHERE kind='view' AND $SINCE GROUP BY 1 ORDER BY 2 DESC LIMIT 12"
q "Languages · devices" "SELECT lang, device, COUNT(DISTINCT day||vid) AS visitors FROM events WHERE kind='view' AND $SINCE GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 12"
q "Clicks by place" "SELECT kind, detail, COUNT(*) AS n FROM events WHERE kind NOT IN ('view') AND $SINCE GROUP BY 1, 2 ORDER BY 3 DESC"
