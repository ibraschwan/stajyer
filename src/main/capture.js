// Screenshot of the display the cursor is on, downscaled for the model.

const { desktopCapturer, screen, systemPreferences } = require('electron');

// Models locate things on screen most accurately around this size (Clicky uses the same); also faster.
const MAX_EDGE = 1280;

function screenPermission() {
  if (process.platform !== 'darwin') return 'granted';
  return systemPreferences.getMediaAccessStatus('screen');
}

/**
 * @param {Electron.BrowserWindow} overlay  hidden (opacity 0) during capture so it isn't in the shot
 * @returns {Promise<{ base64: string, mediaType: string, preview: string, width: number, height: number }>}
 */
async function captureScreen(overlay) {
  const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  const { width, height } = display.size;
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  const thumb = { width: Math.round(width * scale), height: Math.round(height * scale) };

  if (screenPermission() !== 'granted') {
    // Ask macOS to list the app under Screen Recording (shows the system prompt once).
    desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 1, height: 1 } }).catch(() => {});
    const err = new Error('Ekranı göremiyorum: Stajyer’e ekran kaydı izni verilmemiş. Sistem Ayarları → Gizlilik ve Güvenlik → Ekran ve Sistem Sesi Kaydı → Stajyer’i açın.');
    err.code = 'SCREEN_PERMISSION';
    throw err;
  }
  const wasVisible = overlay && !overlay.isDestroyed() && overlay.isVisible();
  if (wasVisible) {
    overlay.setOpacity(0);
    await new Promise((r) => setTimeout(r, 60));
  }
  let sources;
  try {
    sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: thumb });
  } catch (e) {
    const err = new Error(`Ekran görüntüsü alınamadı${e && e.message ? `: ${e.message}` : '.'}`);
    err.code = 'SCREEN_PERMISSION';
    throw err;
  } finally {
    if (wasVisible) overlay.setOpacity(1);
  }
  const src = sources.find((s) => String(s.display_id) === String(display.id)) || sources[0];
  if (!src || src.thumbnail.isEmpty()) {
    const err = new Error('Ekran görüntüsü alınamadı. Sistem Ayarları → Gizlilik ve Güvenlik → Ekran Kaydı iznini verin.');
    err.code = 'SCREEN_PERMISSION';
    throw err;
  }
  const jpeg = src.thumbnail.toJPEG(82);
  const size = src.thumbnail.getSize();
  const preview = src.thumbnail.resize({ width: 160 }).toDataURL();
  return { base64: jpeg.toString('base64'), mediaType: 'image/jpeg', preview, width: size.width, height: size.height, displayId: display.id };
}

module.exports = { captureScreen, screenPermission };
