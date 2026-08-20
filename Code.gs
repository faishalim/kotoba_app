/**
 * ============================================================
 * Code.gs — Apps Script Web App untuk aplikasi Kotoba Flashcard.
 *
 * SCOPE KETAT (sesuai PRD):
 *  - HANYA urus konektivitas antara app dan Google Sheet.
 *  - TIDAK membuat/generate sheet atau data apapun.
 *  - TIDAK menghitung agregat/progress (itu dilakukan di frontend).
 *
 * Sheet yang dipakai harus sudah ada duluan, dengan nama tab
 * "Kotoba" dan kolom: ID | Bab | Kotoba | Arti | Level
 * ============================================================
 */

const SHEET_NAME = "Kotoba";
const VALID_LEVELS = ["Baru", "Belajar", "Hafal", "Mahir"];

/**
 * GET — kembalikan seluruh data kotoba (termasuk Level saat ini)
 * sebagai JSON. Dipanggil app saat first load / tombol Refresh.
 */
function doGet(e) {
  try {
    const sheet = getSheet_();
    const data = sheet.getDataRange().getValues();

    if (data.length < 2) {
      return jsonResponse_({ ok: true, data: [] });
    }

    const headers = data[0].map((h) => String(h).trim());
    const rows = data.slice(1)
      .filter((row) => row.some((cell) => cell !== "")) // skip baris kosong
      .map((row) => {
        const obj = {};
        headers.forEach((h, i) => {
          obj[h] = row[i];
        });
        return obj;
      });

    return jsonResponse_({ ok: true, data: rows });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err.message || err) });
  }
}

/**
 * POST — update kolom Level untuk satu baris berdasarkan ID.
 * Body (text/plain, berisi JSON): { "id": "B01-001", "level": "Hafal" }
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error("Request body kosong");
    }
    const body = JSON.parse(e.postData.contents);
    const id = body.id;
    const level = body.level;

    if (!id || !level) throw new Error("Field 'id' dan 'level' wajib diisi");
    if (VALID_LEVELS.indexOf(level) === -1) {
      throw new Error("Level tidak valid: " + level);
    }

    const sheet = getSheet_();
    const data = sheet.getDataRange().getValues();
    const headers = data[0].map((h) => String(h).trim());
    const idCol = headers.indexOf("ID");
    const levelCol = headers.indexOf("Level");

    if (idCol === -1 || levelCol === -1) {
      throw new Error("Kolom 'ID' atau 'Level' tidak ditemukan di sheet");
    }

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idCol]) === String(id)) {
        sheet.getRange(i + 1, levelCol + 1).setValue(level);
        return jsonResponse_({ ok: true, id: id, level: level });
      }
    }

    throw new Error("ID tidak ditemukan: " + id);
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err.message || err) });
  }
}

/** Helper: ambil sheet tab "Kotoba", error jelas kalau tidak ada. */
function getSheet_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) {
    throw new Error("Tab '" + SHEET_NAME + "' tidak ditemukan di spreadsheet ini");
  }
  return sheet;
}

/** Helper: bungkus response sebagai JSON. */
function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
