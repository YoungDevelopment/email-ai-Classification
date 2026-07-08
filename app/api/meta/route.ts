import { db } from "@/lib/store";
import { ensureStarted } from "@/lib/server";
import { geminiConfigured, geminiModel } from "@/lib/engine";
import { USERS } from "@/lib/shared";

export async function GET() {
  ensureStarted();
  const data = db();
  return Response.json({
    inboxes: data.inboxes,
    classifications: data.classifications,
    actions: data.actions,
    users: USERS,
    aiEnabled: geminiConfigured(),
    geminiModel: geminiConfigured() ? geminiModel() : null,
  });
}
