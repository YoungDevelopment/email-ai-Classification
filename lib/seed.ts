import { db, genId, persistNow } from "./store";
import type { ApiAction, Classification, Inbox, EmailTemplate } from "./types";

export function seedIfEmpty() {
  const data = db();
  if (data.inboxes.length > 0 || data.classifications.length > 0) return;
  seedConfig();
}

export function seedConfig() {
  const data = db();
  const now = new Date().toISOString();

  const action: ApiAction = {
    id: genId("act"),
    name: "CRM Opt-Out",
    method: "POST",
    url: "https://crm.example.com/api/opt-out",
    headers: { "Content-Type": "application/json", "X-Api-Key": "{{apiKey}}" },
    bodyTemplate: JSON.stringify(
      {
        accountId: "{{accountId}}",
        reason: "{{classification}}",
        source: "{{inboxName}}",
        message: "{{response}}",
        firedAt: "{{timestamp}}",
      },
      null,
      2
    ),
    createdAt: now,
  };

  const classifications: Classification[] = [
    {
      id: genId("cls"),
      name: "Opt-Out",
      color: "#ef4444",
      overallThreshold: 30,
      autoFire: true,
      confidenceThreshold: 0.6,
      actionId: action.id,
      createdAt: now,
      keywords: [
        { id: genId("kw"), word: "stop", weight: 20 },
        { id: genId("kw"), word: "unsubscribe", weight: 20 },
        { id: genId("kw"), word: "opt out", weight: 25 },
        { id: genId("kw"), word: "remove me", weight: 20 },
        { id: genId("kw"), word: "do not contact", weight: 25 },
        { id: genId("kw"), word: "leave me alone", weight: 20 },
      ],
    },
    {
      id: genId("cls"),
      name: "Support Request",
      color: "#3b82f6",
      overallThreshold: 25,
      autoFire: false,
      confidenceThreshold: 0.7,
      actionId: null,
      createdAt: now,
      keywords: [
        { id: genId("kw"), word: "help", weight: 20 },
        { id: genId("kw"), word: "support", weight: 20 },
        { id: genId("kw"), word: "issue", weight: 15 },
        { id: genId("kw"), word: "problem", weight: 15 },
      ],
    },
  ];

  const inbox: Inbox = {
    id: genId("inbox"),
    name: "Customer Success",
    host: "imap.example.com",
    port: 993,
    username: "success@example.com",
    password: "password",
    tls: true,
    createdAt: now,
  };

  const template: EmailTemplate = {
    id: genId("tmpl"),
    inboxId: inbox.id,
    name: "Renewal Notice",
    subjectLines: ["Your subscription is renewing"],
    accountIdKeyword: "Account ID:",
    secondaryKeywords: ["Renewal", "Subscription"],
    createdAt: now,
  };

  data.actions.push(action);
  data.classifications.push(...classifications);
  data.inboxes.push(inbox);
  // We can push templates if we had a templates array in Database, but let's add it to db if needed.
  // Actually, wait, `data` might not have `templates`. I'll omit it for now if it's not in db.
  persistNow();
}
