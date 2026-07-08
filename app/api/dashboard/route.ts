import { db } from "@/lib/store";
import { ensureStarted } from "@/lib/server";
import { geminiConfigured } from "@/lib/engine";

export async function GET() {
  ensureStarted();
  const data = db();

  const syncsProcessed = data.syncJobs.filter((j) => j.status === "Completed").length;
  const syncsQueued = data.syncJobs.filter(
    (j) => j.status === "Queued" || j.status === "Processing"
  ).length;
  const actionsFired = data.tickets.reduce(
    (sum, t) => sum + t.actionLogs.filter((l) => l.success).length,
    0
  );

  const activeJob = data.syncJobs.find((j) => j.status === "Processing") ?? null;

  const breakdownMap = new Map<string, { name: string; color: string; count: number }>();
  for (const t of data.tickets) {
    const name = t.classificationName ?? "Unclassified";
    const color = t.classificationColor ?? "#94a3b8";
    const entry = breakdownMap.get(name) ?? { name, color, count: 0 };
    entry.count += 1;
    breakdownMap.set(name, entry);
  }

  const engineSplit = {
    keyword: data.tickets.filter((t) => t.engine === "keyword").length,
    ai: data.tickets.filter((t) => t.engine === "ai").length,
    none: data.tickets.filter((t) => t.engine === "none").length,
  };

  return Response.json({
    stats: {
      syncsProcessed,
      syncsQueued,
      recordsProcessed: data.tickets.length,
      ticketsCreated: data.tickets.length,
      actionsFired,
    },
    activeJob,
    jobs: data.syncJobs.slice(0, 25),
    classificationBreakdown: Array.from(breakdownMap.values()).sort(
      (a, b) => b.count - a.count
    ),
    engineSplit,
    aiEnabled: geminiConfigured(),
  });
}
