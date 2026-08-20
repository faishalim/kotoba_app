// ============================================================
// api.js — komunikasi ke Google Apps Script Web App (Code.gs)
// ============================================================
import { APPS_SCRIPT_URL } from "./config.js";

/**
 * Ambil seluruh data kotoba dari Google Sheet.
 * @returns {Promise<Array>} array of {ID, Bab, Kotoba, Arti, Level}
 */
export async function fetchAllFromSheet() {
  const res = await fetch(APPS_SCRIPT_URL, { method: "GET" });
  if (!res.ok) throw new Error("Gagal mengambil data (status " + res.status + ")");
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || "Response tidak valid dari server");
  return json.data;
}

/**
 * Kirim update level satu kotoba ke Sheet.
 * Pakai Content-Type text/plain supaya browser tidak melakukan CORS
 * preflight (OPTIONS) — Apps Script Web App tidak menghandle OPTIONS.
 * @param {string} id
 * @param {string} level
 */
export async function updateLevelOnSheet(id, level) {
  const res = await fetch(APPS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ id, level }),
  });
  if (!res.ok) throw new Error("Gagal sync (status " + res.status + ")");
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || "Sync ditolak server");
  return json;
}
