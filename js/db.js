// ============================================================
// db.js — local cache layer (localStorage) supaya app instan
// setelah pemakaian pertama, tanpa nunggu network tiap buka.
// ============================================================

const KEY_DATA = "kotoba:data";
const KEY_PENDING = "kotoba:pending";
const KEY_LAST_SYNC = "kotoba:lastSync";

/**
 * @typedef {Object} Kotoba
 * @property {string} ID
 * @property {string} Bab
 * @property {string} Kotoba
 * @property {string} Arti
 * @property {"Baru"|"Belajar"|"Hafal"|"Mahir"} Level
 */

/** Simpan seluruh dataset (dipanggil setelah fetch dari Sheet). */
export function saveAll(rows) {
  localStorage.setItem(KEY_DATA, JSON.stringify(rows));
  localStorage.setItem(KEY_LAST_SYNC, String(Date.now()));
}

/** Ambil seluruh dataset dari cache. Return [] kalau belum ada. */
export function loadAll() {
  const raw = localStorage.getItem(KEY_DATA);
  return raw ? JSON.parse(raw) : [];
}

export function hasCache() {
  return localStorage.getItem(KEY_DATA) !== null;
}

export function getLastSync() {
  const raw = localStorage.getItem(KEY_LAST_SYNC);
  return raw ? new Date(Number(raw)) : null;
}

/** Update level satu kotoba di cache local (optimistic update). */
export function updateLocalLevel(id, level) {
  const rows = loadAll();
  const idx = rows.findIndex((r) => r.ID === id);
  if (idx !== -1) {
    rows[idx].Level = level;
    saveAll(rows);
  }
  return rows;
}

/** Antrian update yang belum berhasil dikirim ke Sheet. */
export function getPendingQueue() {
  const raw = localStorage.getItem(KEY_PENDING);
  return raw ? JSON.parse(raw) : [];
}

export function addToPendingQueue(id, level) {
  const queue = getPendingQueue();
  // Kalau ID yang sama udah ada di antrian, replace aja (ambil rating terakhir)
  const filtered = queue.filter((q) => q.id !== id);
  filtered.push({ id, level, ts: Date.now() });
  localStorage.setItem(KEY_PENDING, JSON.stringify(filtered));
  return filtered;
}

export function removeFromPendingQueue(id) {
  const queue = getPendingQueue().filter((q) => q.id !== id);
  localStorage.setItem(KEY_PENDING, JSON.stringify(queue));
  return queue;
}

export function pendingCount() {
  return getPendingQueue().length;
}
