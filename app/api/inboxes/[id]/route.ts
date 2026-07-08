import { db, genId, persist } from "@/lib/store";
import { prisma } from "@/lib/db";
import type { EmailTemplate } from "@/lib/types";

interface TemplateBody {
  id?: string;
  name: string;
  subjectLines: string[];
  accountIdKeyword: string;
  secondaryKeywords: string[];
}

interface InboxPatch {
  name?: string;
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  tls?: boolean;
  templates?: TemplateBody[];
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const inbox = db().inboxes.find((i) => i.id === id);
  if (!inbox) return new Response("Not found", { status: 404 });

  const body = (await req.json()) as InboxPatch;
  if (body.name?.trim()) inbox.name = body.name.trim();
  if (body.host?.trim()) inbox.host = body.host.trim();
  if (body.port !== undefined) inbox.port = Number(body.port) || 993;
  if (body.username?.trim()) inbox.username = body.username.trim();
  if (body.password !== undefined) inbox.password = body.password;
  if (typeof body.tls === "boolean") inbox.tls = body.tls;

  if (body.templates) {
    const now = new Date().toISOString();
    const templates: EmailTemplate[] = body.templates.map((t) => ({
      id: t.id || genId("tmpl"),
      inboxId: inbox.id,
      name: t.name || "Default Template",
      subjectLines: t.subjectLines || [],
      accountIdKeyword: t.accountIdKeyword || "Account ID:",
      secondaryKeywords: t.secondaryKeywords || [],
      createdAt: now,
    }));
    inbox.templates = templates;
  }

  persist();

  // Update Prisma
  await prisma.inbox.update({
    where: { id: inbox.id },
    data: {
      name: inbox.name,
      host: inbox.host,
      port: inbox.port,
      username: inbox.username,
      password: inbox.password || "",
      tls: inbox.tls,
      templates: body.templates
        ? {
            deleteMany: {},
            create: (inbox.templates || []).map((t) => ({
              id: t.id,
              name: t.name,
              subjectLines: JSON.stringify(t.subjectLines),
              accountIdKeyword: t.accountIdKeyword,
              secondaryKeywords: JSON.stringify(t.secondaryKeywords),
            })),
          }
        : undefined,
    },
  });

  return Response.json({ inbox });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const data = db();
  data.inboxes = data.inboxes.filter((i) => i.id !== id);
  persist();

  await prisma.inbox.delete({ where: { id } }).catch(() => {});

  return Response.json({ ok: true });
}
