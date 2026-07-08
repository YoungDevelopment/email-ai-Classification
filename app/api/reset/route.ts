import fs from "node:fs";
import { INBOX_DIR, PROCESSED_DIR } from "@/lib/constants";
import { resetDb } from "@/lib/store";
import { seedConfig } from "@/lib/seed";

export async function POST() {
  // Clear inbox/processed CSVs so the demo can start fresh.
  for (const dir of [INBOX_DIR, PROCESSED_DIR]) {
    try {
      if (fs.existsSync(dir)) {
        for (const f of fs.readdirSync(dir)) {
          if (f.toLowerCase().endsWith(".csv")) fs.rmSync(`${dir}/${f}`);
        }
      }
    } catch {
      // ignore
    }
  }
  resetDb();
  seedConfig();
  return Response.json({ ok: true });
}
