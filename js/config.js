// ============================================================
// KONFIGURASI — isi setelah Code.gs di-deploy sebagai Web App
// ============================================================
// Cara dapetin URL ini:
// 1. Buka project Apps Script (Extensions > Apps Script dari Google Sheet).
// 2. Deploy > New deployment > pilih type "Web app".
// 3. Execute as: Me | Who has access: Anyone with the link.
// 4. Copy URL yang dihasilkan (diakhiri /exec) ke bawah ini.

export const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbykfOJc1K4gMe2Q19YXmx8cj7Mf2Y2mNwBhAEZ2dn5rFSaJvjP3Hm2ZcEsQnnwD8G6S/exec";

export const VALID_LEVELS = ["Baru", "Belajar", "Hafal", "Mahir"];

// "Baru" = belum pernah dipelajari sama sekali, jadi tidak masuk bucket
// review "belum dihafal" (yang isinya kata yang sudah pernah dipelajari
// tapi belum nempel). Baru hanya ada sebagai status awal dari Sheet dan
// tidak lagi bisa dipilih ulang lewat rating di sesi review.
export const UNMEMORIZED_LEVELS = ["Belajar"];
