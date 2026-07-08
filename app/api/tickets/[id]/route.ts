import { db, genId, persist } from "@/lib/store";
import type { EscalationTarget, TicketStatus } from "@/lib/types";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const ticket = db().tickets.find((t) => t.id === id);
  if (!ticket) return new Response("Not found", { status: 404 });
  return Response.json({ ticket });
}

interface PatchBody {
  status?: TicketStatus;
  flagged?: boolean;
  escalation?: EscalationTarget;
  assignedTo?: string | null;
  remark?: { author: string; text: string };
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const ticket = db().tickets.find((t) => t.id === id);
  if (!ticket) return new Response("Not found", { status: 404 });

  const body = (await req.json()) as PatchBody;

  if (body.status) ticket.status = body.status;
  if (typeof body.flagged === "boolean") ticket.flagged = body.flagged;
  if (body.escalation) ticket.escalation = body.escalation;
  if (body.assignedTo !== undefined) ticket.assignedTo = body.assignedTo;
  if (body.remark && body.remark.text.trim()) {
    ticket.remarks.push({
      id: genId("rmk"),
      author: body.remark.author,
      text: body.remark.text.trim(),
      createdAt: new Date().toISOString(),
    });
  }

  persist();
  return Response.json({ ticket });
}
