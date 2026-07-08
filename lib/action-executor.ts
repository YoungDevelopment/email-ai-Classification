import { prisma } from "@/lib/db"
import { safeParse } from "@/lib/json"

export function getBaseUrl(): string {
  if (process.env.APP_BASE_URL) return process.env.APP_BASE_URL.replace(/\/$/, "")
  const port = process.env.PORT || "3000"
  return `http://localhost:${port}`
}

// Replace {{token}} occurrences using the provided context map.
export function resolveTemplate(
  template: string,
  context: Record<string, string>
): string {
  return template.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (_m, key: string) => {
    const v = context[key]
    return v === undefined || v === null ? "" : String(v)
  })
}

type ActionTicket = {
  id: string
  accountId: string
  emailBody: string
  score: number
  confidence: number
  inbox: { name: string }
  classification: {
    name: string
    action: {
      id: string
      method: string
      url: string
      headers: string
      bodyTemplate: string
    } | null
  } | null
}

function buildContext(ticket: ActionTicket): Record<string, string> {
  const ctx: Record<string, string> = {
    accountId: ticket.accountId,
    response: ticket.emailBody,
    score: String(ticket.score),
    confidence: String(ticket.confidence),
    classification: ticket.classification?.name ?? "",
    inboxName: ticket.inbox.name,
    timestamp: new Date().toISOString(),
  }
  return ctx
}

export type ExecuteResult = {
  success: boolean
  responseStatus: number
  responseBody: string
  requestPayload: Record<string, unknown>
  message?: string
}

/**
 * Resolve the action templates for a ticket and fire the HTTP request.
 * Records an ActionLog row. Used by both auto-fire and manual triggers.
 */
export async function executeActionForTicket(
  ticketId: string,
  trigger: "auto" | "manual"
): Promise<ExecuteResult> {
  const ticket = (await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: {
      inbox: { select: { name: true } },
      classification: { include: { action: true } },
    },
  })) as ActionTicket | null

  if (!ticket) {
    return { success: false, responseStatus: 0, responseBody: "", requestPayload: {}, message: "Ticket not found" }
  }

  const action = ticket.classification?.action
  if (!action) {
    return {
      success: false,
      responseStatus: 0,
      responseBody: "",
      requestPayload: {},
      message: "No API action linked to this classification",
    }
  }

  const ctx = buildContext(ticket)
  const headersTemplate = safeParse<Record<string, string>>(action.headers, {})
  const resolvedHeaders: Record<string, string> = {
    "Content-Type": "application/json",
  }
  for (const [k, v] of Object.entries(headersTemplate)) {
    resolvedHeaders[k] = resolveTemplate(v, ctx)
  }

  const resolvedBodyText = resolveTemplate(action.bodyTemplate, ctx)
  let requestPayload: Record<string, unknown>
  try {
    requestPayload = resolvedBodyText.trim() ? JSON.parse(resolvedBodyText) : {}
  } catch {
    requestPayload = { raw: resolvedBodyText }
  }

  const method = (action.method || "POST").toUpperCase()
  let url = resolveTemplate(action.url, ctx)
  if (url.startsWith("/")) url = `${getBaseUrl()}${url}`

  let responseStatus = 0
  let responseBody = ""
  let success = false
  let message: string | undefined

  try {
    const res = await fetch(url, {
      method,
      headers: resolvedHeaders,
      body: method === "GET" || method === "HEAD" ? undefined : JSON.stringify(requestPayload),
    })
    responseStatus = res.status
    responseBody = await res.text()
    success = res.ok
  } catch (err) {
    message = err instanceof Error ? err.message : "Request failed"
    responseBody = message
  }

  await prisma.actionLog.create({
    data: {
      ticketId: ticket.id,
      apiActionId: action.id,
      requestPayload: JSON.stringify(requestPayload),
      responseStatus,
      responseBody: responseBody.slice(0, 4000),
      success,
      trigger,
    },
  })

  return { success, responseStatus, responseBody, requestPayload, message }
}
