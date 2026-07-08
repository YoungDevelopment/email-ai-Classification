import { startSyncLoop } from "./sync-runner";

// Idempotent: ensures the background sync loop is running. Called from route
// handlers as a safety net in case instrumentation didn't run.
export function ensureStarted() {
  startSyncLoop();
}
