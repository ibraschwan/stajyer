# Gelişim günlüğü (stajyer.app)

Her tur: tek bir hata ya da deneyim sorunu → düzeltme → test (tsc, next build, `scripts/shot-tour.js` tur/ui senaryoları) → küçük commit.
Yeni özellik yok; yalnızca düzeltme. Geri alınanlar da burada.

## 2026-12-08

### 1. Demo şeridinde açıklama kayboluyordu
- **Sorun:** 1280×720'de tur oynarken alttaki şeritte açıklama metni bazen tamamen görünmez kalıyordu (aynı hata Stajyer panelinin sekmelerinde de olabilirdi). Sebep: `AnimatePresence mode="wait"` ile çıkış animasyonu, metin hızlı değişince takılıp yeni metni opaklık 0'da bırakıyordu.
- **Düzeltme:** Şeritteki açıklama ve panel sekmesi gövdesi artık yalnızca giriş animasyonuyla değişiyor (çıkış yok). Şeridin arka planı daha opak (0.78 → 0.92); arkadaki pencere yazısı okunmayı bozmuyor.
- **Test:** tsc + next build temiz; 1280×720'de tur iki kez baştan sona: 13/13 karede açıklama görünür.
- **Ek:** `shot-tour.js` dil verilince sessionStorage'ı temizliyor (yoksa tur ikinci yüklemede oynamıyordu, test yanıltıyordu) ve `W`/`H` ortam değişkenleriyle ekran boyutu alıyor.
