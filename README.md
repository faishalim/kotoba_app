# Kotoba Flashcard App — Panduan Setup

Struktur file:

```
kotoba-app/
├── index.html
├── manifest.json
├── sw.js
├── Code.gs                 ← ini yang di-paste ke Apps Script, BUKAN di-hosting bareng frontend
├── css/
│   └── style.css
├── js/
│   ├── config.js            ← isi URL Apps Script di sini
│   ├── db.js
│   ├── api.js
│   ├── sync.js
│   ├── progress.js
│   └── app.js
└── icons/
    ├── icon-192.png
    ├── icon-512.png
    ├── icon-maskable-192.png
    ├── icon-maskable-512.png
    └── apple-touch-icon.png
```

---

## Langkah 1 — Siapkan Google Sheet

1. Buat Google Sheet baru, kasih nama file **"Kotoba Flashcard - Data"**.
2. Rename tab pertama jadi **"Kotoba"** (harus persis, huruf besar/kecil sama — Code.gs mencarinya dengan nama ini).
3. Isi header di baris 1: `ID | Bab | Kotoba | Arti | Level`
4. Paste data dari xlsx kamu (kolom Bab, Kotoba, Arti) mulai baris 2.
5. Generate kolom `ID` pakai formula ini di sel pertama kolom ID (asumsi Bab ada di kolom B setelah ID disisipkan di kolom A — sesuaikan referensi kolom kalau posisinya beda):
   ```
   ="B"&TEXT(VALUE(MID(B2,4,10)),"00")&"-"&TEXT(COUNTIF($B$2:B2,B2),"000")
   ```
   Drag ke bawah, lalu **Copy → Paste Special → Values only** supaya jadi teks statis.
6. Isi kolom `Level` dengan `Baru` di semua baris.

---

## Langkah 2 — Deploy Code.gs sebagai Web App

1. Di Google Sheet tadi: **Extensions → Apps Script**.
2. Hapus kode default, paste isi file `Code.gs` dari folder ini.
3. Save (Ctrl+S / Cmd+S).
4. Klik **Deploy → New deployment**.
5. Pilih tipe: **Web app**.
6. Pengaturan:
   - **Execute as:** Me
   - **Who has access:** Anyone with the link
7. Klik **Deploy**, izinkan permission yang diminta.
8. Copy URL yang muncul (formatnya `https://script.google.com/macros/s/XXXXX/exec`).

> Setiap kali kamu edit `Code.gs` di kemudian hari, kamu perlu buat **New deployment** lagi (atau manage deployment → edit) supaya perubahan ter-apply ke URL yang sama.

---

## Langkah 3 — Hubungkan Frontend ke Apps Script

Buka `js/config.js`, ganti baris:

```js
export const APPS_SCRIPT_URL = "PASTE_URL_WEB_APP_DI_SINI";
```

dengan URL dari Langkah 2.

---

## Langkah 4 — Host Frontend

Frontend ini murni HTML/CSS/JS statis (tidak butuh build step), tapi **tidak bisa dibuka langsung via `file://`** karena:
- Pakai ES Modules (`import`/`export`)
- Service Worker butuh dijalankan lewat `http(s)://`

Pilihan hosting gratis (pilih salah satu):

- **GitHub Pages** — push folder ini ke repo, aktifkan Pages dari branch tsb.
- **Cloudflare Pages** — drag & drop folder ini di dashboard Cloudflare Pages.
- **Vercel** — `vercel deploy` dari dalam folder ini (pilih "no framework / static").

Setelah live, buka URL-nya dari **browser HP** → menu browser → **"Add to Home Screen" / "Install App"**. Karena `manifest.json` dan `sw.js` sudah disiapkan, app akan terpasang seperti aplikasi native.

---

## Cara Kerja Singkat

- **First open:** app fetch semua data dari Sheet via Apps Script, simpan ke `localStorage`.
- **Open berikutnya:** app baca langsung dari `localStorage` — instan, tanpa nunggu network.
- **Refresh manual:** tombol refresh (ikon panah) di header — narik ulang data terbaru dari Sheet.
- **Update level:** begitu kamu stamp level di sesi review, UI langsung update (optimistic), lalu dikirim ke Sheet di background. Kalau gagal (offline dll), masuk antrian dan otomatis di-retry tiap 15 detik atau saat koneksi balik online — ada badge titik merah di header selama masih ada yang pending.

---

## Testing Lokal (opsional, sebelum deploy)

Dari dalam folder `kotoba-app/`, jalankan static server sederhana, misalnya:

```bash
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000` di browser. Service worker & ES modules jalan normal di `localhost`.
