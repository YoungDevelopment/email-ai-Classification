import { db } from "@/lib/store";
import { prisma } from "@/lib/db";
import { enqueueSyncJob } from "@/lib/sync-runner";
import { genId } from "@/lib/store";

export async function POST() {
  const inboxes = db().inboxes;
  
  if (inboxes.length === 0) {
    return Response.json({ message: "No inboxes configured" }, { status: 400 });
  }

  const jobs = [];
  for (const inbox of inboxes) {
    const job = await prisma.syncJob.create({
      data: {
        id: genId("sync"),
        inboxId: inbox.id,
        status: "queued",
        totalEmails: 0,
        processedEmails: 0,
        matchedEmails: 0,
        errorCount: 0,
      },
    });
    
    // Add to JSON store for UI dashboard rendering
    db().syncJobs.push({
      ...(job as any),
      inboxName: inbox.name,
    });

    enqueueSyncJob(job.id);
    jobs.push(job);
  }

  return Response.json({ jobs });
}
