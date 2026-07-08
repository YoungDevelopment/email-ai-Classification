import { db } from "@/lib/store";
import { executeAction } from "@/lib/actions";
import type { Ticket } from "@/lib/types";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const action = db().actions.find((a) => a.id === id);
  if (!action) return new Response("Not found", { status: 404 });

  const sample: Ticket = {
    id: "tkt-sample",
    syncJobId: "sync-sample",
    inboxId: "inbox-sample",
    inboxName: "Acme Recoveries",
    templateId: null,
    accountId: "ACC-10001",
    emailSubject: "Re: Action Required",
    emailBody: "STOP emailing me",
    senderAddress: "customer@example.com",
    receivedAt: new Date().toISOString(),
    classificationId: "cls-sample",
    classificationName: "Opt-Out",
    classificationColor: "#ef4444",
    engine: "keyword",
    score: 40,
    confidence: 0.95,
    status: "Action Pending",
    flagged: false,
    escalation: "None",
    assignedTo: null,
    remarks: [],
    actionLogs: [],
    matchedKeywords: ["stop"],
    createdAt: new Date().toISOString(),
  };

  const log = await executeAction(action, sample, "manual");
  return Response.json({ log });
}
