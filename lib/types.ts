export type Role = "Admin" | "Agent" | "Compliance" | "Operations";

export type EngineType = "keyword" | "ai" | "none";

export type TicketStatus =
  | "New"
  | "In Review"
  | "Action Pending"
  | "Done";

export type EscalationTarget = "None" | "Compliance" | "Operations";

export type SyncJobStatus =
  | "Queued"
  | "Processing"
  | "Completed"
  | "Canceled"
  | "Error"
  | "queued"
  | "processing"
  | "completed"
  | "canceled"
  | "error";

export interface User {
  id: string;
  name: string;
  role: Role;
}

export interface EmailTemplate {
  id: string;
  inboxId: string;
  name: string;
  subjectLines: string[];
  accountIdKeyword: string;
  secondaryKeywords: string[];
  createdAt: string;
}

export interface Inbox {
  id: string;
  name: string;
  host: string;
  port: number;
  username: string;
  password?: string;
  tls: boolean;
  templates?: EmailTemplate[];
  createdAt: string;
}

export interface Keyword {
  id: string;
  word: string;
  weight: number;
}

export interface Classification {
  id: string;
  name: string;
  color: string;
  overallThreshold: number;
  autoFire: boolean;
  confidenceThreshold: number;
  actionId: string | null;
  keywords: Keyword[];
  createdAt: string;
}

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiAction {
  id: string;
  name: string;
  method: HttpMethod;
  url: string;
  headers: Record<string, string>;
  bodyTemplate: string;
  createdAt: string;
}

export interface SyncJob {
  id: string;
  inboxId: string;
  inboxName?: string;
  status: SyncJobStatus;
  totalEmails: number;
  processedEmails: number;
  matchedEmails: number;
  errorCount: number;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  errorMessage?: string;
}

export interface Remark {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface ActionLog {
  id: string;
  apiActionId: string;
  apiActionName: string;
  requestMethod: string;
  requestUrl: string;
  requestBody: string;
  responseStatus: number | null;
  responseBody: string;
  success: boolean;
  trigger: "auto" | "manual";
  createdAt: string;
}

export interface Ticket {
  id: string;
  syncJobId: string;
  inboxId: string;
  inboxName: string;
  templateId: string | null;
  accountId: string;
  emailSubject: string;
  emailBody: string;
  senderAddress: string;
  receivedAt: string;
  classificationId: string | null;
  classificationName: string | null;
  classificationColor: string | null;
  engine: EngineType;
  score: number;
  confidence: number;
  status: TicketStatus;
  flagged: boolean;
  escalation: EscalationTarget;
  assignedTo: string | null;
  remarks: Remark[];
  actionLogs: ActionLog[];
  matchedKeywords: string[];
  createdAt: string;
}

export interface Database {
  inboxes: Inbox[];
  classifications: Classification[];
  actions: ApiAction[];
  syncJobs: SyncJob[];
  tickets: Ticket[];
  seenFiles: Record<string, number>;
}
