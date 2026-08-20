// ============================================================
// sync.js — background sync dengan retry sederhana.
// Update level: local dulu (instan), lalu fire-and-forget ke
// Sheet. Kalau gagal (offline/error), masuk antrian pending
// dan dicoba ulang secara berkala + saat koneksi balik online.
// ============================================================
import * as db from "./db.js";
import { updateLevelOnSheet } from "./api.js";

const RETRY_INTERVAL_MS = 15000;
let retryTimer = null;
let onQueueChange = () => {};

/** Daftarkan callback yang dipanggil tiap kali jumlah antrian pending berubah (buat update badge UI). */
export function onPendingChange(cb) {
  onQueueChange = cb;
}

function notify() {
  onQueueChange(db.pendingCount());
}

/** Update level: optimistic local update + coba kirim ke Sheet di background. */
export async function submitLevelUpdate(id, level) {
  db.updateLocalLevel(id, level);
  db.addToPendingQueue(id, level);
  notify();
  attemptFlush();
}

/** Coba kirim semua item di antrian pending ke Sheet. */
export async function attemptFlush() {
  const queue = db.getPendingQueue();
  if (queue.length === 0) return;

  for (const item of queue) {
    try {
      await updateLevelOnSheet(item.id, item.level);
      db.removeFromPendingQueue(item.id);
      notify();
    } catch (err) {
      // Gagal (offline/error) — biarkan di antrian, retry berikutnya akan coba lagi.
      break;
    }
  }
  ensureRetryLoop();
}

function ensureRetryLoop() {
  if (retryTimer) return;
  retryTimer = setInterval(() => {
    if (db.pendingCount() === 0) {
      clearInterval(retryTimer);
      retryTimer = null;
      return;
    }
    attemptFlush();
  }, RETRY_INTERVAL_MS);
}

// Coba flush begitu koneksi balik online.
window.addEventListener("online", () => attemptFlush());

// Mulai loop retry kalau ternyata ada antrian tersisa dari sesi sebelumnya.
if (db.pendingCount() > 0) {
  ensureRetryLoop();
}
