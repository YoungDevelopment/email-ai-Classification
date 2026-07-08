import { db, genId, persist } from "./store";
import type { ActionLog, ApiAction, Ticket } from "./types";

export function buildVariables(ticket: Ticket): Record<string, string> {
  return {
    accountId: ticket.accountId,
    response: ticket.emailBody,
    classification: ticket.classificationName ?? "Unknown",
    score: String(ticket.score),
    confidence: String(ticket.confidence),
    status: ticket.status,
    receivedAt: ticket.receivedAt,
    ticketId: ticket.id,
    timestamp: new Date().toISOString(),
    inboxName: ticket.inboxName,
    senderAddress: ticket.senderAddress,
  };
}

function renderTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? "");
}

export async function executeAction(
  action: ApiAction,
  ticket: Ticket,
  trigger: "auto" | "manual"
): Promise<ActionLog> {
  const vars = buildVariables(ticket);

  let requestBody = "";
  if (action.method !== "GET" && action.method !== "DELETE") {
    requestBody = renderTemplate(action.bodyTemplate, vars);
  }

  const renderedUrl = renderTemplate(action.url, vars);

  const renderedHeaders: Record<string, string> = {};
  for (const [k, v] of Object.entries(action.headers || {})) {
    renderedHeaders[k] = renderTemplate(v, vars);
  }

  let responseStatus: number | null = null;
  let responseBody = "";
  let success = false;

  try {
    const res = await fetch(renderedUrl, {
      method: action.method,
      headers: {
        "Content-Type": "application/json",
        ...renderedHeaders,
      },
      body: requestBody ? requestBody : undefined,
    });
    responseStatus = res.status;
    const isJson = res.headers.get("content-type")?.includes("application/json");
    if (isJson) {
      responseBody = JSON.stringify(await res.json());
    } else {
      responseBody = await res.text();
    }
    success = res.ok;
  } catch (err) {
    responseBody = err instanceof Error ? err.message : "Unknown Error";
  }

  const log: ActionLog = {
    id: genId("log"),
    apiActionId: action.id,
    apiActionName: action.name,
    requestMethod: action.method,
    requestUrl: renderedUrl,
    requestBody,
    responseStatus,
    responseBody,
    success,
    trigger,
    createdAt: new Date().toISOString(),
  };

  ticket.actionLogs.push(log);
  if (db().tickets.find((t) => t.id === ticket.id)) {
    persist();
  }

  return log;
}
