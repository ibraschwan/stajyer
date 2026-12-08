#!/bin/bash
# Uploads the built site (web/out) and the DMG (dist/release) to the R2 bucket that the
# stajyer.app worker serves.   bash deploy/upload.sh [--site-only]
set -euo pipefail
cd "$(dirname "$0")/.."
B=stajyer-app
type_of() {
  case "$1" in
    *.html) echo 'text/html; charset=utf-8' ;; *.js) echo 'text/javascript; charset=utf-8' ;;
    *.css) echo 'text/css; charset=utf-8' ;; *.json) echo 'application/json' ;; *.txt) echo 'text/plain; charset=utf-8' ;;
    *.svg) echo 'image/svg+xml' ;; *.jpg|*.jpeg) echo 'image/jpeg' ;; *.xml) echo 'application/xml; charset=utf-8' ;; *.png) echo 'image/png' ;; *.ico) echo 'image/x-icon' ;; *.woff2) echo 'font/woff2' ;;
    *.dmg) echo 'application/x-apple-diskimage' ;; *) echo 'application/octet-stream' ;;
  esac
}
put() { wrangler r2 object put "$B/$1" --file "$2" --content-type "$(type_of "$2")" --remote >/dev/null && echo "  $1"; }
echo "site:"
(cd web/out && find . -type f ! -name '.DS_Store' | sed 's|^\./||') | while read -r f; do put "$f" "web/out/$f"; done
if [[ "${1:-}" != "--site-only" ]]; then
  echo "download:"
  put download/Stajyer.dmg dist/release/Stajyer.dmg # one name the site links to (the API takes ~100 MB per object)
fi
