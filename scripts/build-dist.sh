#!/bin/bash
# Builds the downloadable Stajyer for other Macs: a self-contained Stajyer.app (code inside the
# bundle, native helpers prebuilt, ring icon) in a DMG.   bash scripts/build-dist.sh
#   → dist/release/Stajyer-<version>-arm64.dmg  (+ Stajyer.dmg, the stable name the site links to)
# With a "Developer ID Application" identity in the keychain it is signed (hardened runtime), notarized
# (notarytool profile "stajyer") and stapled, so it opens without warnings. Without one: ad hoc, and
# macOS asks once to "Open Anyway" in Privacy & Security.
set -euo pipefail
cd "$(dirname "$0")/.."
VER=$(node -p "require('./package.json').version")
OUT=dist/release; STAGE=dist/stage; APP="$STAGE/Stajyer.app"
rm -rf "$OUT" "$STAGE" && mkdir -p "$OUT" "$STAGE"

# 1) Native helpers, compiled once here (most Macs have no swiftc).
mkdir -p src/native/prebuilt
for n in keys watch ax; do
  /usr/bin/swiftc -O -target arm64-apple-macos13 "src/native/stajyer-$n.swift" -o "src/native/prebuilt/stajyer-$n"
done

# 2) Icon from assets/icon.svg (rendered to 1024 px by scripts/render-icon.js).
npx electron scripts/render-icon.js "$STAGE/icon-1024.png" >/dev/null 2>&1
IS="$STAGE/Stajyer.iconset"; mkdir -p "$IS"
for s in 16 32 128 256 512; do
  sips -z $s $s "$STAGE/icon-1024.png" --out "$IS/icon_${s}x${s}.png" >/dev/null
  sips -z $((s*2)) $((s*2)) "$STAGE/icon-1024.png" --out "$IS/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$IS" -o "$STAGE/Stajyer.icns"

# 3) The bundle: Electron + our code inside Resources/app.
cp -R node_modules/electron/dist/Electron.app "$APP"
R="$APP/Contents/Resources"
rm -f "$R/default_app.asar" "$R/electron.icns"
# Chromium UI strings: keep the site's nine languages, drop the other ~210 (smaller download).
FR="$APP/Contents/Frameworks/Electron Framework.framework/Versions/A/Resources"
for d in "$FR"/*.lproj; do
  case "$(basename "$d" .lproj)" in en|en_GB|tr|de|es|fr|it|ja|pt_BR|zh_CN) ;; *) rm -rf "$d" ;; esac
done
mkdir -p "$R/app/node_modules"
rsync -a --exclude '.DS_Store' src/ "$R/app/src/"
rsync -a node_modules/marked/ "$R/app/node_modules/marked/"
node -e "const p=require('./package.json'); require('fs').writeFileSync(process.argv[1], JSON.stringify({ name: p.name, productName: p.productName, version: p.version, main: p.main, dependencies: p.dependencies }, null, 2))" "$R/app/package.json"
cp "$STAGE/Stajyer.icns" "$R/Stajyer.icns"
PL="$APP/Contents/Info.plist"
pb() { /usr/libexec/PlistBuddy -c "Set :$1 $2" "$PL" 2>/dev/null || /usr/libexec/PlistBuddy -c "Add :$1 ${3:-string} $2" "$PL"; }
pb CFBundleName Stajyer; pb CFBundleDisplayName Stajyer; pb CFBundleIdentifier app.stajyer.desktop
pb CFBundleShortVersionString "$VER"; pb CFBundleVersion "$VER"; pb CFBundleIconFile Stajyer.icns
pb LSUIElement true bool
pb NSMicrophoneUsageDescription "'Stajyer konuşmayı yerelde yazıya dökmek için mikrofonu kullanır.'"
mv "$APP/Contents/MacOS/Electron" "$APP/Contents/MacOS/Stajyer"; pb CFBundleExecutable Stajyer
IDENTITY=$(security find-identity -v -p codesigning | sed -n 's/.*"\(Developer ID Application: [^"]*\)".*/\1/p' | head -1)
if [[ -n "$IDENTITY" ]]; then
  echo "signing: $IDENTITY"
  ENT=assets/entitlements.mac.plist
  sig() { codesign --force --timestamp --options runtime --entitlements "$ENT" --sign "$IDENTITY" "$@"; }
  # inside-out: loose binaries, frameworks, helper apps, then the app itself
  find "$APP/Contents" -type f \( -name '*.dylib' -o -name '*.so' -o -name '*.node' \) -print0 | while IFS= read -r -d '' f; do sig "$f"; done
  for f in "$R/app/src/native/prebuilt/"*; do sig "$f"; done
  # every other Mach-O executable inside the frameworks (Helpers/*, Squirrel's Resources/ShipIt, ...)
  find "$APP/Contents/Frameworks" -type f -perm +111 -print0 | while IFS= read -r -d '' f; do
    file -b "$f" | grep -q Mach-O && sig "$f"
  done
  for f in "$APP/Contents/Frameworks/"*.framework; do sig "$f"; done
  for f in "$APP/Contents/Frameworks/"*.app; do sig "$f"; done
  sig "$APP"
  codesign --verify --deep --strict "$APP"
else
  echo "no Developer ID Application identity: signing ad hoc"
  codesign --force --deep --sign - "$APP"
  codesign --verify --deep "$APP"
fi

# 4) DMG (LZMA: the R2 upload API takes ~100 MB per object): the app and a shortcut to Applications.
ln -s /Applications "$STAGE/Applications"
rm -rf "$STAGE/Stajyer.iconset" "$STAGE/icon-1024.png" "$STAGE/Stajyer.icns"
hdiutil create -volname Stajyer -srcfolder "$STAGE" -fs HFS+ -format ULMO -ov "$OUT/Stajyer-$VER-arm64.dmg" >/dev/null
if [[ -n "$IDENTITY" ]]; then
  codesign --force --timestamp --sign "$IDENTITY" "$OUT/Stajyer-$VER-arm64.dmg"
  SUB=$(xcrun notarytool submit "$OUT/Stajyer-$VER-arm64.dmg" --keychain-profile stajyer --wait --output-format json)
  echo "$SUB"
  if ! grep -q '"status":"Accepted"' <<<"$SUB"; then
    xcrun notarytool log "$(sed -n 's/.*"id":"\([^"]*\)".*/\1/p' <<<"$SUB")" --keychain-profile stajyer
    echo "notarization failed" >&2; exit 1
  fi
  xcrun stapler staple "$OUT/Stajyer-$VER-arm64.dmg"
  spctl -a -t open --context context:primary-signature -v "$OUT/Stajyer-$VER-arm64.dmg"
fi
cp "$OUT/Stajyer-$VER-arm64.dmg" "$OUT/Stajyer.dmg"
ls -lh "$OUT"
