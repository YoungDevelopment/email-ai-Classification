import path from "node:path"

export const TICKET_STATUSES = [
  "New",
  "In Review",
  "Action Pending",
  "Done",
] as const

export type TicketStatus = (typeof TICKET_STATUSES)[number]

export const ESCALATION_TARGETS = ["Compliance", "Operations"] as const
export type EscalationTarget = (typeof ESCALATION_TARGETS)[number]

export const ENGINES = ["keyword", "ai", "none"] as const
export type Engine = (typeof ENGINES)[number]

export const FILE_STATUSES = [
  "queued",
  "processing",
  "completed",
  "canceled",
  "error",
] as const
export type FileStatus = (typeof FILE_STATUSES)[number]

// Tailwind-ish tone keys used for status pills / classification badges.
export const STATUS_TONE: Record<string, string> = {
  New: "blue",
  "In Review": "amber",
  "Action Pending": "purple",
  Done: "green",
}

export const FILE_STATUS_TONE: Record<string, string> = {
  queued: "slate",
  processing: "blue",
  completed: "green",
  canceled: "slate",
  error: "red",
}

// Selectable color tones for classifications.
export const CLASSIFICATION_COLORS = [
  "blue",
  "green",
  "amber",
  "purple",
  "red",
  "orange",
  "teal",
  "pink",
] as const

// Column-mapping shape persisted as JSON on Vendor.columnMapping.
export type ColumnMapping = {
  accountId: string
  receivedAt: string
  response: string
  extraColumns: string[]
}

// Param-mapping entry persisted as JSON on ApiAction.paramMappings (helper doc).
export type ParamMapping = {
  key: string
  source: "field" | "system" | "static"
  value: string
}

export const DATA_DIR = path.join(process.cwd(), "data")
export const DB_FILE = path.join(DATA_DIR, "db.json")
export const INBOX_DIR = path.join(DATA_DIR, "inbox")
export const PROCESSED_DIR = path.join(DATA_DIR, "processed")
export const SAMPLES_DIR = path.join(DATA_DIR, "samples")

export const POLL_INTERVAL_MS = 3000
export const ROW_DELAY_MS = 140
