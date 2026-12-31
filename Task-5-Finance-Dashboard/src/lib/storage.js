// storage.js — save/load entries in the browser (localStorage).
//
// SEEDING RULE (same pattern as Task 2 TaskFlow):
// Sample entries are seeded ONLY when the storage key has never
// existed (first visit). Once the key exists — even as an empty
// list after the user deletes/clears everything — their data is
// respected and samples never come back.

const STORAGE_KEY = 'northledger-entries-v1';

/**
 * Load entries for first render.
 * Returns { entries, seeded } — seeded=true only on the very
 * first visit, when the sample data was just written.
 */
export function loadInitialEntries(sampleEntries) {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      // First visit ever: seed the labelled sample data.
      saveEntries(sampleEntries);
      return { entries: sampleEntries, seeded: true };
    }
    const parsed = JSON.parse(raw);
    return { entries: Array.isArray(parsed) ? parsed : [], seeded: false };
  } catch {
    // Corrupted/blocked storage must never crash the app.
    return { entries: sampleEntries, seeded: true };
  }
}

export function saveEntries(entries) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Storage full/blocked: app keeps working in memory.
  }
}
