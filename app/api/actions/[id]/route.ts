import { db, persist } from "@/lib/store";
import type { HttpMethod } from "@/lib/types";

interface ActionPatch {
  name?: string;
  method?: HttpMethod;
  url?: string;
  headers?: Record<string, string>;
  bodyTemplate?: string;
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const action = db().actions.find((a) => a.id === id);
  if (!action) return new Response("Not found", { status: 404 });

  const body = (await req.json()) as ActionPatch;
  if (body.name?.trim()) action.name = body.name.trim();
  if (body.method) action.method = body.method;
  if (body.url !== undefined) action.url = body.url;
  if (body.headers) action.headers = body.headers;
  if (body.bodyTemplate !== undefined) action.bodyTemplate = body.bodyTemplate;
  persist();
  return Response.json({ action });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const data = db();
  data.actions = data.actions.filter((a) => a.id !== id);
  // Unlink from any classification referencing it.
  for (const c of data.classifications) {
    if (c.actionId === id) c.actionId = null;
  }
  persist();
  return Response.json({ ok: true });
}
