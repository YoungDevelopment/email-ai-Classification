import { safeParse } from "@/lib/json"
import type { ColumnMapping, ParamMapping } from "@/lib/constants"

type AnyRecord = Record<string, unknown>

export function serializeVendor(v: AnyRecord) {
  return {
    id: v.id as string,
    name: v.name as string,
    columnMapping: safeParse<ColumnMapping>(v.columnMapping as string, {
      accountId: "",
      receivedAt: "",
      response: "",
      extraColumns: [],
    }),
    createdAt: v.createdAt,
  }
}

export function serializeAction(a: AnyRecord) {
  return {
    id: a.id as string,
    name: a.name as string,
    method: a.method as string,
    url: a.url as string,
    headers: safeParse<Record<string, string>>(a.headers as string, {}),
    bodyTemplate: a.bodyTemplate as string,
    paramMappings: safeParse<ParamMapping[]>(a.paramMappings as string, []),
    createdAt: a.createdAt,
  }
}

export function serializeClassification(c: AnyRecord) {
  return {
    id: c.id as string,
    name: c.name as string,
    color: c.color as string,
    overallThreshold: c.overallThreshold as number,
    autoFire: c.autoFire as boolean,
    confidenceThreshold: c.confidenceThreshold as number,
    actionId: (c.actionId as string) ?? null,
    keywords: Array.isArray(c.keywords)
      ? (c.keywords as AnyRecord[]).map((k) => ({
          id: k.id as string,
          word: k.word as string,
          weight: k.weight as number,
        }))
      : [],
    action: c.action ? serializeAction(c.action as AnyRecord) : null,
  }
}

export function serializeTicket(t: AnyRecord) {
  return {
    id: t.id as string,
    fileJobId: t.fileJobId as string,
    accountId: t.accountId as string,
    responseText: t.responseText as string,
    receivedAt: t.receivedAt,
    engine: t.engine as string,
    score: t.score as number,
    confidence: t.confidence as number,
    status: t.status as string,
    assignedTo: (t.assignedTo as string) ?? null,
    flagged: t.flagged as boolean,
    escalatedTo: (t.escalatedTo as string) ?? null,
    rawRow: safeParse<Record<string, string>>(t.rawRow as string, {}),
    createdAt: t.createdAt,
    classificationId: (t.classificationId as string) ?? null,
    classification: t.classification
      ? {
          id: (t.classification as AnyRecord).id as string,
          name: (t.classification as AnyRecord).name as string,
          color: (t.classification as AnyRecord).color as string,
        }
      : null,
    vendor: t.vendor
      ? { id: (t.vendor as AnyRecord).id as string, name: (t.vendor as AnyRecord).name as string }
      : null,
    fileJob: t.fileJob
      ? { id: (t.fileJob as AnyRecord).id as string, fileName: (t.fileJob as AnyRecord).fileName as string }
      : null,
    remarks: Array.isArray(t.remarks)
      ? (t.remarks as AnyRecord[]).map((r) => ({
          id: r.id as string,
          userName: r.userName as string,
          text: r.text as string,
          createdAt: r.createdAt,
        }))
      : [],
    actionLogs: Array.isArray(t.actionLogs)
      ? (t.actionLogs as AnyRecord[]).map((l) => ({
          id: l.id as string,
          requestPayload: safeParse<Record<string, unknown>>(l.requestPayload as string, {}),
          responseStatus: l.responseStatus as number,
          responseBody: l.responseBody as string,
          success: l.success as boolean,
          trigger: l.trigger as string,
          attemptedAt: l.attemptedAt,
        }))
      : [],
  }
}

export function serializeFileJob(f: AnyRecord) {
  const total = (f.totalRows as number) || 0
  const keyword = (f.keywordCount as number) || 0
  const ai = (f.aiCount as number) || 0
  const classified = keyword + ai
  return {
    id: f.id as string,
    fileName: f.fileName as string,
    filePath: f.filePath as string,
    source: f.source as string,
    status: f.status as string,
    totalRows: total,
    processedRows: (f.processedRows as number) || 0,
    keywordCount: keyword,
    aiCount: ai,
    errorCount: (f.errorCount as number) || 0,
    cancelRequested: f.cancelRequested as boolean,
    errorMessage: (f.errorMessage as string) ?? null,
    pctKeyword: classified > 0 ? Math.round((keyword / classified) * 100) : 0,
    pctAi: classified > 0 ? Math.round((ai / classified) * 100) : 0,
    createdAt: f.createdAt,
    startedAt: f.startedAt ?? null,
    finishedAt: f.finishedAt ?? null,
    vendor: f.vendor
      ? { id: (f.vendor as AnyRecord).id as string, name: (f.vendor as AnyRecord).name as string }
      : null,
  }
}
