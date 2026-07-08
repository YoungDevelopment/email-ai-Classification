import { db, genId, persist } from "@/lib/store";
import type { ApiAction, HttpMethod } from "@/lib/types";

export async function GET() {
  return Response.json({ actions: db().actions });
}

interface ActionBody {
  name: string;
  method?: HttpMethod;
  url?: string;
  headers?: Record<string, string>;
  bodyTemplate?: string;
}

export async function POST(req: Request) {
  const body = (await req.json()) as ActionBody;
  if (!body.name?.trim()) return new Response("Name required", { status: 400 });

  const action: ApiAction = {
    id: genId("act"),
    name: body.name.trim(),
    method: body.method ?? "POST",
    url: body.url ?? "",
    headers: body.headers ?? {},
    bodyTemplate: body.bodyTemplate ?? "",
    createdAt: new Date().toISOString(),
  };
  db().actions.push(action);
  persist();
  return Response.json({ action });
}
