// The downloadable app ships the three native helpers already compiled (src/native/prebuilt/,
// written by scripts/build-dist.sh): most Macs have no swiftc. Copy one into place if it's there;
// otherwise the callers fall back to compiling the .swift source as before.
const fs = require('node:fs');
const path = require('node:path');

function copyPrebuilt(name, dest) {
  const src = path.join(__dirname, '..', 'native', 'prebuilt', name);
  try {
    if (!fs.existsSync(src)) return false;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest); // a fresh mtime: newer than the source, so it isn't rebuilt
    fs.chmodSync(dest, 0o755);
    return true;
  } catch {
    return false;
  }
}

module.exports = { copyPrebuilt };
