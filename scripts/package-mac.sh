#!/bin/bash
# Builds a standalone Stajyer.app from the local Electron binary (no extra deps)
# and installs it to ~/Applications. Usage: npm run package
set -euo pipefail
cd "$(dirname "$0")/.."

OUT=dist/Stajyer.app
rm -rf dist && mkdir -p dist
cp -R node_modules/electron/dist/Electron.app "$OUT"

# App sources (only what runs: src + the one runtime dependency)
APP="$OUT/Contents/Resources/app"
mkdir -p "$APP/node_modules"
cp package.json "$APP/"
cp -R src "$APP/"
cp -R node_modules/marked "$APP/node_modules/"
rm -f "$OUT/Contents/Resources/default_app.asar"

# Identity: its own bundle id/name so macOS permissions belong to Stajyer, not Electron.
PL="$OUT/Contents/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleName Stajyer" "$PL"
/usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName Stajyer" "$PL" 2>/dev/null || /usr/libexec/PlistBuddy -c "Add :CFBundleDisplayName string Stajyer" "$PL"
/usr/libexec/PlistBuddy -c "Set :CFBundleIdentifier dev.stajyer.overlay" "$PL"
/usr/libexec/PlistBuddy -c "Add :LSUIElement bool true" "$PL" 2>/dev/null || /usr/libexec/PlistBuddy -c "Set :LSUIElement true" "$PL"
/usr/libexec/PlistBuddy -c "Set :NSMicrophoneUsageDescription 'Stajyer konuşmayı yerelde yazıya dökmek için mikrofonu kullanır.'" "$PL" 2>/dev/null || \
  /usr/libexec/PlistBuddy -c "Add :NSMicrophoneUsageDescription string 'Stajyer konuşmayı yerelde yazıya dökmek için mikrofonu kullanır.'" "$PL"
mv "$OUT/Contents/MacOS/Electron" "$OUT/Contents/MacOS/Stajyer"
/usr/libexec/PlistBuddy -c "Set :CFBundleExecutable Stajyer" "$PL"

# Ad-hoc signature (Info.plist changed). Rebuilding changes the signature, so macOS may ask for permissions again.
codesign --force --deep --sign - "$OUT" >/dev/null 2>&1

mkdir -p "$HOME/Applications"
rm -rf "$HOME/Applications/Stajyer.app"
cp -R "$OUT" "$HOME/Applications/Stajyer.app"
echo "Installed: $HOME/Applications/Stajyer.app"
