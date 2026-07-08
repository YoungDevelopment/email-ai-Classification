import { db, genId, persist } from "@/lib/store";
import { CLASSIFICATION_PALETTE } from "@/lib/shared";
import type { Classification, Keyword } from "@/lib/types";

export async function GET() {
  return Response.json({ classifications: db().classifications });
}

interface ClassificationBody {
  name: string;
  color?: string;
  overallThreshold?: number;
  autoFire?: boolean;
  confidenceThreshold?: number;
  actionId?: string | null;
  keywords?: { word: string; weight: number }[];
}

export async function POST(req: Request) {
  const body = (await req.json()) as ClassificationBody;
  if (!body.name?.trim()) return new Response("Name required", { status: 400 });

  const data = db();
  const color =
    body.color ?? CLASSIFICATION_PALETTE[data.classifications.length % CLASSIFICATION_PALETTE.length];

  const keywords: Keyword[] = (body.keywords ?? []).map((k) => ({
    id: genId("kw"),
    word: k.word,
    weight: Number(k.weight) || 0,
  }));

  const classification: Classification = {
    id: genId("cls"),
    name: body.name.trim(),
    color,
    overallThreshold: Number(body.overallThreshold) || 30,
    autoFire: Boolean(body.autoFire),
    confidenceThreshold: Number(body.confidenceThreshold) || 0.6,
    actionId: body.actionId ?? null,
    keywords,
    createdAt: new Date().toISOString(),
  };
  data.classifications.push(classification);
  persist();
  return Response.json({ classification });
}
