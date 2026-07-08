import { db, genId, persist } from "@/lib/store";
import type { Keyword } from "@/lib/types";

interface ClassificationPatch {
  name?: string;
  color?: string;
  overallThreshold?: number;
  autoFire?: boolean;
  confidenceThreshold?: number;
  actionId?: string | null;
  keywords?: { word: string; weight: number }[];
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const classification = db().classifications.find((c) => c.id === id);
  if (!classification) return new Response("Not found", { status: 404 });

  const body = (await req.json()) as ClassificationPatch;
  if (body.name?.trim()) classification.name = body.name.trim();
  if (body.color) classification.color = body.color;
  if (body.overallThreshold !== undefined)
    classification.overallThreshold = Number(body.overallThreshold) || 0;
  if (typeof body.autoFire === "boolean") classification.autoFire = body.autoFire;
  if (body.confidenceThreshold !== undefined)
    classification.confidenceThreshold = Number(body.confidenceThreshold) || 0;
  if (body.actionId !== undefined) classification.actionId = body.actionId;
  if (body.keywords) {
    const keywords: Keyword[] = body.keywords.map((k) => ({
      id: genId("kw"),
      word: k.word,
      weight: Number(k.weight) || 0,
    }));
    classification.keywords = keywords;
  }
  persist();
  return Response.json({ classification });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const data = db();
  data.classifications = data.classifications.filter((c) => c.id !== id);
  persist();
  return Response.json({ ok: true });
}
