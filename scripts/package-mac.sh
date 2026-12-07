#!/bin/bash
# Builds a standalone Halo.app from the local Electron binary (no extra deps)
# and installs it to ~/Applications. Usage: npm run package
set -euo pipefail
cd "$(dirname "$0")/.."

OUT=dist/Halo.app
rm -rf dist && mkdir -p dist
cp -R node_modules/electron/dist/Electron.app "$OUT"

# App sources (only what runs: src + the one runtime dependency)
APP="$OUT/Contents/Resources/app"
mkdir -p "$APP/node_modules"
cp package.json "$APP/"
cp -R src "$APP/"
cp -R node_modules/marked "$APP/node_modules/"
rm -f "$OUT/Contents/Resources/default_app.asar"

# Identity: its own bundle id/name so macOS permissions belong to Halo, not Electron.
PL="$OUT/Contents/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleName Halo" "$PL"
/usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName Halo" "$PL" 2>/dev/null || /usr/libexec/PlistBuddy -c "Add :CFBundleDisplayName string Halo" "$PL"
/usr/libexec/PlistBuddy -c "Set :CFBundleIdentifier dev.halo.overlay" "$PL"
/usr/libexec/PlistBuddy -c "Add :LSUIElement bool true" "$PL" 2>/dev/null || /usr/libexec/PlistBuddy -c "Set :LSUIElement true" "$PL"
/usr/libexec/PlistBuddy -c "Set :NSMicrophoneUsageDescription 'Halo konuşmayı yerelde yazıya dökmek için mikrofonu kullanır.'" "$PL" 2>/dev/null || \
  /usr/libexec/PlistBuddy -c "Add :NSMicrophoneUsageDescription string 'Halo konuşmayı yerelde yazıya dökmek için mikrofonu kullanır.'" "$PL"
mv "$OUT/Contents/MacOS/Electron" "$OUT/Contents/MacOS/Halo"
/usr/libexec/PlistBuddy -c "Set :CFBundleExecutable Halo" "$PL"

# Ad-hoc signature (Info.plist changed). Rebuilding changes the signature, so macOS may ask for permissions again.
codesign --force --deep --sign - "$OUT" >/dev/null 2>&1

mkdir -p "$HOME/Applications"
rm -rf "$HOME/Applications/Halo.app"
cp -R "$OUT" "$HOME/Applications/Halo.app"
echo "Installed: $HOME/Applications/Halo.app"
