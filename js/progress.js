// ============================================================
// progress.js — semua kalkulasi progress dilakukan di frontend
// dari data mentah (Code.gs tidak menghitung agregat apapun).
// ============================================================
import { UNMEMORIZED_LEVELS } from "./config.js";

const MEMORIZED_LEVELS = ["Hafal", "Mahir"];

/** Urutan Bab alami: "Bab 1", "Bab 2", ... "Bab 10", bukan alfabet ("Bab 1", "Bab 10", "Bab 2"). */
export function babSortKey(babLabel) {
  const match = babLabel.match(/\d+/);
  return match ? parseInt(match[0], 10) : 0;
}

export function sortedBabList(rows) {
  const set = new Set(rows.map((r) => r.Bab));
  return Array.from(set).sort((a, b) => babSortKey(a) - babSortKey(b));
}

export function rowsForBab(rows, bab) {
  return rows.filter((r) => r.Bab === bab);
}

export function percentMemorized(rows) {
  if (rows.length === 0) return 0;
  const done = rows.filter((r) => MEMORIZED_LEVELS.includes(r.Level)).length;
  return Math.round((done / rows.length) * 100);
}

export function overallProgress(rows) {
  return {
    percent: percentMemorized(rows),
    total: rows.length,
    memorized: rows.filter((r) => MEMORIZED_LEVELS.includes(r.Level)).length,
  };
}

export function babProgress(rows, bab) {
  const babRows = rowsForBab(rows, bab);
  return {
    bab,
    percent: percentMemorized(babRows),
    total: babRows.length,
    memorized: babRows.filter((r) => MEMORIZED_LEVELS.includes(r.Level)).length,
  };
}

/** Kotoba dengan level Baru/Belajar — bucket "belum dihafal". */
export function unmemorizedRows(rows, bab = null) {
  const scoped = bab ? rowsForBab(rows, bab) : rows;
  return scoped.filter((r) => UNMEMORIZED_LEVELS.includes(r.Level));
}

/** Kotoba dengan level Hafal/Mahir — buat mode Quiz Maintenance. */
export function masteredRows(rows, bab = null) {
  const scoped = bab ? rowsForBab(rows, bab) : rows;
  return scoped.filter((r) => MEMORIZED_LEVELS.includes(r.Level));
}

const QUIZ_SESSION_SIZE = 15;

/**
 * Ambil sampel acak (maks `size`) dari kandidat quiz, biar tiap sesi
 * pendek & fokus — bukan ngetes ulang semua kotoba yang udah dihafal
 * sekaligus. Kalau kandidat lebih sedikit dari `size`, dipakai semua.
 */
export function sampleForQuiz(rows, size = QUIZ_SESSION_SIZE) {
  return shuffle(rows).slice(0, size);
}

const QUIZ_FIELDS = ["Arti", "Kotoba"];

/**
 * Pilih acak field yang diuji di quiz kali ini:
 * - "Arti"   -> kartu nampilin Kotoba, user nebak Arti-nya (arah normal)
 * - "Kotoba" -> kartu nampilin Arti, user nebak Kotoba-nya (arah kebalik,
 *   melatih recall aktif kata itu sendiri, bukan cuma ngenalin arti)
 */
export function pickQuizField() {
  return QUIZ_FIELDS[Math.floor(Math.random() * QUIZ_FIELDS.length)];
}

/**
 * Buat 4 opsi pilihan ganda untuk quiz: 1 jawaban benar (nilai `field`
 * dari `item`, yaitu "Arti" atau "Kotoba") + 3 distractor. Distractor
 * diprioritaskan dari bab yang sama (biar makin masuk akal / menantang);
 * kalau kurang, dilengkapi random dari seluruh data.
 * Return array of {text, correct} yang sudah di-shuffle urutannya.
 */
export function buildQuizOptions(item, allRows, field = "Arti") {
  const correctValue = item[field];

  const sameBabPool = allRows.filter(
    (r) => r.Bab === item.Bab && r.ID !== item.ID && r[field] !== correctValue
  );
  const otherPool = allRows.filter(
    (r) => r.Bab !== item.Bab && r.ID !== item.ID && r[field] !== correctValue
  );

  const distractorValues = new Set();
  for (const r of shuffle(sameBabPool)) {
    if (distractorValues.size >= 3) break;
    distractorValues.add(r[field]);
  }
  for (const r of shuffle(otherPool)) {
    if (distractorValues.size >= 3) break;
    distractorValues.add(r[field]);
  }

  const options = [
    { text: correctValue, correct: true },
    ...Array.from(distractorValues).map((text) => ({ text, correct: false })),
  ];

  return shuffle(options);
}

/** Bab pertama (urut 1->50) yang belum 100% — buat CTA "Lanjut Review". */
export function nextIncompleteBab(rows) {
  const babs = sortedBabList(rows);
  for (const bab of babs) {
    if (percentMemorized(rowsForBab(rows, bab)) < 100) return bab;
  }
  return babs[0] || null; // semua udah 100% -> tetap tawarkan bab pertama (spot-check)
}

export function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
