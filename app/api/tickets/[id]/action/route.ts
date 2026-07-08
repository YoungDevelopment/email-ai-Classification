import { db } from "@/lib/store";
import { executeAction } from "@/lib/actions";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const ticket = db().tickets.find((t) => t.id === id);
  if (!ticket) return new Response("Not found", { status: 404 });

  if (!ticket.classificationId) {
    return new Response("Ticket has no classification", { status: 400 });
  }

  const classification = db().classifications.find((c) => c.id === ticket.classificationId);
  if (!classification || !classification.actionId) {
    return new Response("No action mapped to this classification", { status: 400 });
  }

  const action = db().actions.find((a) => a.id === classification.actionId);
  if (!action) {
    return new Response("Action not found", { status: 400 });
  }

  const log = await executeAction(action, ticket, "manual");
  return Response.json({ ticket, log });
}
