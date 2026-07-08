// Runs once when the Next.js server boots (Node runtime only).
// Starts the in-process worker that polls the inbox folder.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return

  const { startSyncLoop } = await import("@/lib/sync-runner")
  startSyncLoop()
}
