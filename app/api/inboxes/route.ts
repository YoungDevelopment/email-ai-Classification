import { db, genId, persist } from "@/lib/store";
import { prisma } from "@/lib/db";
import type { Inbox, EmailTemplate } from "@/lib/types";

export async function GET() {
  return Response.json({ inboxes: db().inboxes });
}

interface TemplateBody {
  id?: string;
  name: string;
  subjectLines: string[];
  accountIdKeyword: string;
  secondaryKeywords: string[];
}

interface InboxBody {
  name: string;
  host: string;
  port: number;
  username: string;
  password?: string;
  tls?: boolean;
  templates?: TemplateBody[];
}

export async function POST(req: Request) {
  const body = (await req.json()) as InboxBody;
  if (!body.name?.trim() || !body.host?.trim() || !body.username?.trim()) {
    return new Response("Missing required fields", { status: 400 });
  }

  const data = db();
  const now = new Date().toISOString();
  const inboxId = genId("inbox");

  const templates: EmailTemplate[] = (body.templates || []).map((t) => ({
    id: t.id || genId("tmpl"),
    inboxId,
    name: t.name || "Default Template",
    subjectLines: t.subjectLines || [],
    accountIdKeyword: t.accountIdKeyword || "Account ID:",
    secondaryKeywords: t.secondaryKeywords || [],
    createdAt: now,
  }));

  const inbox: Inbox = {
    id: inboxId,
    name: body.name.trim(),
    host: body.host.trim(),
    port: Number(body.port) || 993,
    username: body.username.trim(),
    password: body.password || "",
    tls: body.tls !== undefined ? Boolean(body.tls) : true,
    templates,
    createdAt: now,
  };

  // Create in Prisma
  await prisma.inbox.create({
    data: {
      id: inbox.id,
      name: inbox.name,
      host: inbox.host,
      port: inbox.port,
      username: inbox.username,
      password: inbox.password || "",
      tls: inbox.tls,
      templates: {
        create: templates.map((t) => ({
          id: t.id,
          name: t.name,
          subjectLines: JSON.stringify(t.subjectLines),
          accountIdKeyword: t.accountIdKeyword,
          secondaryKeywords: JSON.stringify(t.secondaryKeywords),
        })),
      },
    },
  });

  data.inboxes.push(inbox);
  persist();

  return Response.json({ inbox });
}
