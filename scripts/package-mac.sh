#!/bin/bash
# Builds Stajyer.app and installs it to ~/Applications.  Usage: npm run package [-- --rebuild]
#
# The .app is a thin, stable shell: it only contains a loader that starts the code in
# ~/Library/Application Support/Stajyer/app. Updates just sync that folder, so the app's
# signature never changes and macOS keeps its permissions (screen, mic, input monitoring).
# The shell is (re)built only when missing or with --rebuild.
set -euo pipefail
cd "$(dirname "$0")/.."

APPS="$HOME/Applications"
BUNDLE="$APPS/Stajyer.app"
CODE="$HOME/Library/Application Support/Stajyer/app"

# 1) Code: sources + runtime dependency, synced in place.
mkdir -p "$CODE/node_modules"
rsync -a --delete src/ "$CODE/src/"
rsync -a --delete node_modules/marked/ "$CODE/node_modules/marked/"
cp package.json "$CODE/"
echo "Code synced: $CODE"

# 2) Shell: only when missing or asked.
if [[ -d "$BUNDLE" && "${1:-}" != "--rebuild" ]]; then
  echo "Shell unchanged: $BUNDLE (permissions kept)"
  exit 0
fi
OUT=dist/Stajyer.app
rm -rf dist && mkdir -p dist
cp -R node_modules/electron/dist/Electron.app "$OUT"
APP="$OUT/Contents/Resources/app"
mkdir -p "$APP"
echo "{ \"name\": \"stajyer\", \"productName\": \"Stajyer\", \"version\": \"$(node -p "require('./package.json').version")\", \"main\": \"loader.js\" }" > "$APP/package.json"
cat > "$APP/loader.js" <<'JS'
// Stajyer shell: start the installed code (kept outside the signed bundle so updates keep permissions).
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const entry = path.join(os.homedir(), 'Library/Application Support/Stajyer/app/src/main/main.js');
if (!fs.existsSync(entry)) {
  const { app, dialog } = require('electron');
  app.whenReady().then(() => {
    dialog.showErrorBox('Stajyer', `Uygulama kodu bulunamadı:\n${entry}\n\nKaynak klasöründe "npm run package" çalıştırın.`);
    app.quit();
  });
} else {
  require(entry);
}
JS
rm -f "$OUT/Contents/Resources/default_app.asar"

PL="$OUT/Contents/Info.plist"
# The copied Electron.app carries Electron's own version (Finder "Get Info", permission prompts
# showed "Stajyer 45.x"); stamp Stajyer's.
VER=$(node -p "require('./package.json').version")
/usr/libexec/PlistBuddy -c "Set :CFBundleShortVersionString $VER" "$PL"
/usr/libexec/PlistBuddy -c "Set :CFBundleVersion $VER" "$PL"
/usr/libexec/PlistBuddy -c "Set :CFBundleName Stajyer" "$PL"
/usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName Stajyer" "$PL" 2>/dev/null || /usr/libexec/PlistBuddy -c "Add :CFBundleDisplayName string Stajyer" "$PL"
/usr/libexec/PlistBuddy -c "Set :CFBundleIdentifier app.stajyer.desktop" "$PL"
/usr/libexec/PlistBuddy -c "Add :LSUIElement bool true" "$PL" 2>/dev/null || /usr/libexec/PlistBuddy -c "Set :LSUIElement true" "$PL"
MIC='Stajyer konuşmayı yerelde yazıya dökmek için mikrofonu kullanır.'
/usr/libexec/PlistBuddy -c "Set :NSMicrophoneUsageDescription $MIC" "$PL" 2>/dev/null || /usr/libexec/PlistBuddy -c "Add :NSMicrophoneUsageDescription string $MIC" "$PL"
mv "$OUT/Contents/MacOS/Electron" "$OUT/Contents/MacOS/Stajyer"
/usr/libexec/PlistBuddy -c "Set :CFBundleExecutable Stajyer" "$PL"
codesign --force --deep --sign - "$OUT" >/dev/null 2>&1

mkdir -p "$APPS"
rm -rf "$BUNDLE"
cp -R "$OUT" "$BUNDLE"
echo "Shell installed: $BUNDLE (macOS will ask for permissions once)"
