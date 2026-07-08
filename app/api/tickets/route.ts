import { db } from "@/lib/store";
import { ensureStarted } from "@/lib/server";
import type { Ticket } from "@/lib/types";

export async function GET(req: Request) {
  ensureStarted();
  const data = db();
  const { searchParams } = new URL(req.url);

  const status = searchParams.get("status");
  const classificationId = searchParams.get("classificationId");
  const engine = searchParams.get("engine");
  const assignedTo = searchParams.get("assignedTo");
  const inboxId = searchParams.get("inboxId");
  const escalation = searchParams.get("escalation");
  const flagged = searchParams.get("flagged");
  const syncJobId = searchParams.get("syncJobId");
  const q = (searchParams.get("q") ?? "").toLowerCase();

  let tickets: Ticket[] = data.tickets;

  if (status) tickets = tickets.filter((t) => t.status === status);
  if (classificationId) {
    tickets = tickets.filter((t) =>
      classificationId === "unclassified"
        ? t.classificationId === null
        : t.classificationId === classificationId
    );
  }
  if (engine) tickets = tickets.filter((t) => t.engine === engine);
  if (assignedTo) tickets = tickets.filter((t) => t.assignedTo === assignedTo);
  if (inboxId) tickets = tickets.filter((t) => t.inboxId === inboxId);
  if (escalation) tickets = tickets.filter((t) => t.escalation === escalation);
  if (flagged === "true") tickets = tickets.filter((t) => t.flagged);
  if (syncJobId) tickets = tickets.filter((t) => t.syncJobId === syncJobId);
  if (q) {
    tickets = tickets.filter(
      (t) =>
        t.emailBody.toLowerCase().includes(q) ||
        t.accountId.toLowerCase().includes(q)
    );
  }

  return Response.json({ tickets: tickets.slice(0, 300), total: tickets.length });
}
