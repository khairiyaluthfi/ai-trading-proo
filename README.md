# AI Trading Pro — XAUUSD

Aplikasi starter self-hosted, tanpa iklan, dengan dashboard PWA, backend analisis teknikal, webhook TradingView, dan titik integrasi MetaTrader 5.

## Yang sudah berfungsi
- Dashboard responsif untuk HP/laptop dan bisa dipasang sebagai PWA dari browser Android.
- API menerima candle OHLC dari webhook.
- Mesin analisis menghitung EMA 9/21/50, RSI 14, ATR 14 dan membuat keputusan BUY/SELL/WAIT dengan SL dan tiga TP berbasis ATR.
- Refresh sinyal otomatis setiap 15 detik.
- Token API untuk melindungi endpoint penerimaan candle.

## Batasan penting
Ini **bukan AI prediktif yang sudah terlatih** dan belum memiliki feed harga bawaan. Sinyal baru muncul setelah minimal 60 candle valid masuk dari TradingView/MT5. Engine saat ini adalah strategi teknikal berbasis aturan, bukan jaminan akurasi atau profit. Data disimpan di memori server; restart server akan menghapus histori. Untuk produksi, tambahkan database, autentikasi pengguna, rate limit, HTTPS, monitoring, dan backtest.

## Menjalankan lokal
1. Install Node.js 20+.
2. Salin `.env.example` menjadi `.env`.
3. Isi `API_TOKEN` dengan secret acak yang panjang.
4. Jalankan:
   ```bash
   npm install
   npm start
   ```
5. Buka `http://localhost:3000`, masukkan token pada Pengaturan Koneksi.

## Deploy
Deploy ke VPS atau layanan Node.js yang mendukung proses server persisten. Gunakan domain + HTTPS. Jangan expose server tanpa mengganti token contoh. Atur firewall dan batasi akses. Untuk webhook TradingView, URL harus publik HTTPS.

## TradingView
1. Buka Pine Editor di TradingView, salin `integrations/tradingview-alert.pine`, ganti token.
2. Add to chart XAUUSD dan buat alert dengan kondisi indikator ini: **Any alert() function call**.
3. Isi Webhook URL: `https://DOMAIN-ANDA/api/candles`.
4. TradingView akan mengirim candle saat bar selesai. Pastikan timeframe alert sesuai pilihan dashboard.
5. Nama simbol dari broker bisa berbeda (mis. XAUUSD, GOLD); gunakan konsisten dengan feed dashboard.

Catatan: alert webhook TradingView memerlukan paket TradingView yang mendukung webhook. Jangan menaruh token rahasia di script publik atau membagikannya.

## MetaTrader 5
Untuk MT5, gunakan source Expert Advisor `integrations/AI_Trading_Pro_Bridge.mq5`. Buka di MetaEditor, isi `InpEndpoint` dan `InpApiToken`, compile, lalu pasang pada chart. EA mengirim OHLC candle yang sudah selesai ke `POST /api/candles`. Tambahkan domain ke Tools > Options > Expert Advisors > Allow WebRequest for listed URL. Payload:
```json
{"symbol":"XAUUSD","timeframe":"M5","time":"2026-12-02T10:00:00Z","open":4200.1,"high":4201.2,"low":4199.8,"close":4200.9,"volume":125}
```
Gunakan timestamp unik per candle. Kirim hanya candle yang sudah close, bukan tick berjalan. Source EA adalah bridge awal dan tetap perlu dikompilasi serta diuji pada akun demo sesuai broker, simbol, digit harga, dan kebijakan WebRequest broker.

## Android
Di Chrome Android buka URL HTTPS aplikasi > menu ⋮ > **Add to Home screen / Install app**. Ini memasang PWA seperti aplikasi. APK native membutuhkan tahap pembungkusan tambahan (misalnya Capacitor) dan signing Android.

## Risiko
Sinyal tidak memeriksa spread, slippage, swap, kalender berita, atau kondisi likuiditas broker. Jangan otomatis mengeksekusi order dengan uang riil sebelum backtest, forward test di akun demo, dan validasi ukuran lot serta nilai tick XAUUSD broker. Angka SL/TP adalah harga instrumen, bukan rekomendasi personal.
