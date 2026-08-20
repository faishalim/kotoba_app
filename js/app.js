// ============================================================
// app.js — orkestrasi utama aplikasi
// ============================================================
import * as db from "./db.js";
import { fetchAllFromSheet } from "./api.js";
import * as sync from "./sync.js";
import * as progress from "./progress.js";

// ---------- state ----------
let allRows = [];
let session = null; // { babLabel, queue: [...], index, results: {Baru:0,...} }

// ---------- element refs ----------
const el = (id) => document.getElementById(id);

const views = {
  loading: el("view-loading"),
  error: el("view-error"),
  dashboard: el("view-dashboard"),
  review: el("view-review"),
  summary: el("view-summary"),
};

function showView(name) {
  Object.values(views).forEach((v) => v.classList.add("hidden"));
  views[name].classList.remove("hidden");
}

// ============================================================
// BOOTSTRAP
// ============================================================
async function boot() {
  sync.onPendingChange(renderPendingBadge);
  renderPendingBadge(db.pendingCount());

  if (db.hasCache()) {
    // Instant load dari cache — tidak nunggu network sama sekali.
    allRows = db.loadAll();
    renderDashboard();
    showView("dashboard");
    sync.attemptFlush();
  } else {
    // First load — wajib fetch dari Sheet.
    showView("loading");
    await loadFromNetwork();
  }
}

async function loadFromNetwork() {
  try {
    const rows = await fetchAllFromSheet();
    // Merge: kalau ada update level lokal yang masih pending, jangan ketiban data lama dari Sheet.
    const pending = db.getPendingQueue();
    const pendingMap = new Map(pending.map((p) => [p.id, p.level]));
    const merged = rows.map((r) => (pendingMap.has(r.ID) ? { ...r, Level: pendingMap.get(r.ID) } : r));

    db.saveAll(merged);
    allRows = merged;
    renderDashboard();
    showView("dashboard");
  } catch (err) {
    el("error-message").textContent = err.message || "Terjadi kesalahan tak terduga.";
    showView("error");
  }
}

el("btn-retry").addEventListener("click", loadFromNetwork);

el("btn-refresh").addEventListener("click", async () => {
  const btn = el("btn-refresh");
  btn.disabled = true;
  btn.style.opacity = "0.5";
  try {
    await loadFromNetwork();
  } finally {
    btn.disabled = false;
    btn.style.opacity = "1";
  }
});

// ============================================================
// DASHBOARD
// ============================================================
function renderDashboard() {
  const overall = progress.overallProgress(allRows);
  el("overall-percent").textContent = overall.percent + "%";
  el("overall-bar-fill").style.width = overall.percent + "%";
  el("overall-count").textContent = `${overall.memorized} dari ${overall.total} kotoba sudah Hafal/Mahir`;

  const bucket = progress.unmemorizedRows(allRows);
  el("bucket-count").textContent = bucket.length;

  const babList = el("bab-list");
  babList.innerHTML = "";
  progress.sortedBabList(allRows).forEach((bab) => {
    const bp = progress.babProgress(allRows, bab);
    const li = document.createElement("li");
    li.className = "bab-row" + (bp.percent >= 100 ? " complete" : "");
    li.innerHTML = `
      <div class="bab-row-top">
        <span class="bab-name">${escapeHtml(bab)}</span>
        <span class="bab-percent">${bp.percent}%</span>
      </div>
      <div class="bab-mini-bar"><div class="bab-mini-fill" style="width:${bp.percent}%"></div></div>
    `;
    li.addEventListener("click", () => startSession(bab));
    babList.appendChild(li);
  });

  const lastSync = db.getLastSync();
  el("last-sync").textContent = lastSync ? "Data terakhir diambil: " + formatTime(lastSync) : "";
}

el("btn-lanjut").addEventListener("click", () => {
  const bab = progress.nextIncompleteBab(allRows);
  if (bab) startSession(bab);
});

el("btn-review-bucket").addEventListener("click", () => {
  startSession(null, true);
});

function formatTime(date) {
  return date.toLocaleString("id-ID", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short" });
}

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

// ============================================================
// PENDING SYNC BADGE
// ============================================================
function renderPendingBadge(count) {
  el("pending-badge").classList.toggle("hidden", count === 0);
}

// ============================================================
// REVIEW SESSION
// ============================================================
function startSession(babLabel, bucketMode = false) {
  const rows = bucketMode ? progress.unmemorizedRows(allRows) : progress.rowsForBab(allRows, babLabel);
  if (rows.length === 0) return;

  session = {
    title: bucketMode ? "Review Belum Dihafal" : babLabel,
    queue: progress.shuffle(rows),
    index: 0,
    results: { Baru: 0, Belajar: 0, Hafal: 0, Mahir: 0 },
  };

  el("review-title").textContent = session.title;
  showView("review");
  renderCurrentCard();
}

function renderCurrentCard() {
  const item = session.queue[session.index];
  el("review-progress").textContent = `${session.index + 1} / ${session.queue.length}`;
  el("card-kotoba").textContent = item.Kotoba;
  el("card-arti").textContent = item.Arti;
  el("card-arti").classList.add("hidden");
  el("reveal-zone").classList.remove("hidden");
  el("rating-zone").classList.add("hidden");
  document.querySelectorAll(".stamp-btn").forEach((b) => b.classList.remove("stamped"));
}

el("btn-reveal").addEventListener("click", () => {
  el("card-arti").classList.remove("hidden");
  el("reveal-zone").classList.add("hidden");
  el("rating-zone").classList.remove("hidden");
});

document.querySelectorAll(".stamp-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const level = btn.dataset.level;
    btn.classList.add("stamped");
    const item = session.queue[session.index];

    sync.submitLevelUpdate(item.ID, level);
    // reflect di allRows lokal juga biar dashboard konsisten kalau balik tanpa reload
    const row = allRows.find((r) => r.ID === item.ID);
    if (row) row.Level = level;

    session.results[level] = (session.results[level] || 0) + 1;

    setTimeout(() => {
      session.index += 1;
      if (session.index >= session.queue.length) {
        finishSession();
      } else {
        renderCurrentCard();
      }
    }, 320);
  });
});

el("btn-review-exit").addEventListener("click", () => {
  renderDashboard();
  showView("dashboard");
  session = null;
});

function finishSession() {
  const r = session.results;
  el("summary-breakdown").innerHTML = `
    <div class="summary-chip"><span class="summary-chip-count" style="color:#2C4A6E">${r.Belajar}</span><span class="summary-chip-label">Belajar</span></div>
    <div class="summary-chip"><span class="summary-chip-count" style="color:#5C7A5E">${r.Hafal}</span><span class="summary-chip-label">Hafal</span></div>
    <div class="summary-chip"><span class="summary-chip-count" style="color:#B23A2F">${r.Mahir}</span><span class="summary-chip-label">Mahir</span></div>
  `;
  showView("summary");
}

el("btn-summary-back").addEventListener("click", () => {
  renderDashboard();
  showView("dashboard");
  session = null;
});

// ============================================================
// SERVICE WORKER (installability)
// ============================================================
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {
      /* non-fatal — app tetap jalan tanpa SW */
    });
  });
}

boot();
