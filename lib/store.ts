import fs from "node:fs";
import path from "node:path";
import { DATA_DIR, DB_FILE, INBOX_DIR, PROCESSED_DIR, SAMPLES_DIR } from "./constants";
import type { Database } from "./types";

function emptyDb(): Database {
  return {
    inboxes: [],
    classifications: [],
    actions: [],
    syncJobs: [],
    tickets: [],
    seenFiles: {},
  };
}

function ensureDirs() {
  for (const dir of [DATA_DIR, INBOX_DIR, PROCESSED_DIR, SAMPLES_DIR]) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }
}

function loadDb(): Database {
  ensureDirs();
  if (!fs.existsSync(DB_FILE)) {
    const db = emptyDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
    return db;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<Database>;
    return { ...emptyDb(), ...parsed };
  } catch {
    return emptyDb();
  }
}

// Use a global singleton so the store is shared between route handlers,
// the background worker (instrumentation), and survives dev HMR reloads.
interface StoreState {
  db: Database;
  writeTimer: NodeJS.Timeout | null;
}

const globalForStore = globalThis as unknown as {
  __smsStore?: StoreState;
};

function getState(): StoreState {
  if (!globalForStore.__smsStore) {
    globalForStore.__smsStore = { db: loadDb(), writeTimer: null };
  }
  return globalForStore.__smsStore;
}

export function db(): Database {
  return getState().db;
}

// Debounced persistence to avoid thrashing the disk during row-by-row updates.
export function persist() {
  const state = getState();
  if (state.writeTimer) return;
  state.writeTimer = setTimeout(() => {
    state.writeTimer = null;
    try {
      ensureDirs();
      fs.writeFileSync(DB_FILE, JSON.stringify(state.db, null, 2));
    } catch (err) {
      console.error("[store] failed to persist db", err);
    }
  }, 300);
}

export function persistNow() {
  const state = getState();
  if (state.writeTimer) {
    clearTimeout(state.writeTimer);
    state.writeTimer = null;
  }
  ensureDirs();
  fs.writeFileSync(DB_FILE, JSON.stringify(state.db, null, 2));
}

let idCounter = 0;
export function genId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

export function resetDb() {
  const state = getState();
  state.db = emptyDb();
  persistNow();
}
