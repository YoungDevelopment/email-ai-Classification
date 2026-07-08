import { ImapFlow } from "imapflow"
import { simpleParser } from "mailparser"
import { prisma } from "@/lib/db"
import { safeParse } from "@/lib/json"
import { classifyResponse, type EngineClassification } from "@/lib/engine"
import { executeActionForTicket } from "@/lib/action-executor"

type RunnerState = {
  processing: boolean
  queue: string[]
  activeJobId: string | null
}

const g = globalThis as unknown as { __syncRunner?: RunnerState }

function state(): RunnerState {
  if (!g.__syncRunner) {
    g.__syncRunner = { processing: false, queue: [], activeJobId: null }
  }
  return g.__syncRunner
}

export function getActiveSyncJobId(): string | null {
  return state().activeJobId
}

export function getSyncQueueLength(): number {
  return state().queue.length
}

export function enqueueSyncJob(jobId: string) {
  const s = state()
  if (!s.queue.includes(jobId) && s.activeJobId !== jobId) {
    s.queue.push(jobId)
  }
  void processQueue()
}

async function loadEngineClassifications(): Promise<EngineClassification[]> {
  const classifications = await prisma.classification.findMany({
    include: { keywords: true },
  })
  return classifications.map((c) => ({
    id: c.id,
    name: c.name,
    overallThreshold: c.overallThreshold,
    confidenceThreshold: c.confidenceThreshold,
    keywords: c.keywords.map((k) => ({ word: k.word, weight: k.weight })),
  }))
}

async function processSyncJob(jobId: string) {
  const job = await prisma.syncJob.findUnique({
    where: { id: jobId },
    include: { inbox: { include: { templates: true } } },
  })
  if (!job) return

  const classifications = await loadEngineClassifications()
  const classMeta = new Map(
    (
      await prisma.classification.findMany({
        select: { id: true, autoFire: true, confidenceThreshold: true, actionId: true },
      })
    ).map((c) => [c.id, c])
  )

  await prisma.syncJob.update({
    where: { id: jobId },
    data: {
      status: "processing",
      startedAt: new Date(),
    },
  })

  let processed = 0
  let matched = 0
  let errorCount = 0

  const client = new ImapFlow({
    host: job.inbox.host,
    port: job.inbox.port,
    secure: job.inbox.tls,
    auth: {
      user: job.inbox.username,
      pass: job.inbox.password,
    },
    logger: false,
  })

  try {
    await client.connect()
    const lock = await client.getMailboxLock("INBOX")
    try {
      const messages = await client.fetch({ seen: false }, { source: true, uid: true, envelope: true })
      
      let totalFetched = 0
      for await (const message of messages) {
        totalFetched++
      }

      await prisma.syncJob.update({
        where: { id: jobId },
        data: { totalEmails: totalFetched },
      })

      // Fetch again to process
      const msgStream = await client.fetch({ seen: false }, { source: true, uid: true, envelope: true })
      
      for await (const message of msgStream) {
        try {
          const parsed: any = await simpleParser(message.source as Buffer)
          const subject = parsed.subject || ""
          const textBody = parsed.text || ""
          const from = parsed.from?.value?.[0]?.address || "unknown"
          const receivedAt = parsed.date || new Date()

          let isMatched = false
          let matchedTemplateId: string | null = null
          let accountId = "unknown"

          for (const template of job.inbox.templates) {
            const subjectLines = safeParse<string[]>(template.subjectLines, [])
            const secondaryKeywords = safeParse<string[]>(template.secondaryKeywords, [])

            const subjectMatches = subjectLines.some((sl) => subject.toLowerCase().includes(sl.toLowerCase()))
            
            if (subjectMatches) {
              const secondaryMatches = secondaryKeywords.length === 0 || 
                secondaryKeywords.every((sk) => textBody.toLowerCase().includes(sk.toLowerCase()))

              if (secondaryMatches) {
                isMatched = true
                matchedTemplateId = template.id
                
                // Extract account ID
                const keywordIndex = textBody.toLowerCase().indexOf(template.accountIdKeyword.toLowerCase())
                if (keywordIndex !== -1) {
                  const afterKeyword = textBody.substring(keywordIndex + template.accountIdKeyword.length).trim()
                  // Match next word/number
                  const match = afterKeyword.match(/^([^\s\n\r]+)/)
                  if (match && match[1]) {
                    accountId = match[1]
                  }
                }
                break // Stop checking other templates
              }
            }
          }

          if (isMatched) {
            matched++
            const result = await classifyResponse(textBody, classifications)

            const ticket = await prisma.ticket.create({
              data: {
                syncJobId: job.id,
                inboxId: job.inboxId,
                templateId: matchedTemplateId,
                accountId,
                emailSubject: subject,
                emailBody: textBody,
                senderAddress: from,
                receivedAt,
                classificationId: result.classificationId,
                engine: result.engine,
                score: result.score,
                confidence: result.confidence,
                status: "New",
              },
            })

            const meta = result.classificationId ? classMeta.get(result.classificationId) : undefined
            if (
              meta?.autoFire &&
              meta.actionId &&
              result.confidence >= meta.confidenceThreshold &&
              result.engine !== "none"
            ) {
              const exec = await executeActionForTicket(ticket.id, "auto")
              if (exec.success) {
                await prisma.ticket.update({
                  where: { id: ticket.id },
                  data: { status: "Action Pending" },
                })
              }
            }
          }

          processed++
          await prisma.syncJob.update({
            where: { id: jobId },
            data: { processedEmails: processed, matchedEmails: matched, errorCount },
          })

          // Mark as seen
          await client.messageFlagsAdd(message.uid, ["\\Seen"])
        } catch (e) {
          errorCount++
          await prisma.syncJob.update({
            where: { id: jobId },
            data: { errorCount },
          })
        }
      }
    } finally {
      lock.release()
    }
    await client.logout()

    await prisma.syncJob.update({
      where: { id: jobId },
      data: { status: "completed", finishedAt: new Date() },
    })
  } catch (err) {
    await prisma.syncJob.update({
      where: { id: jobId },
      data: {
        status: "error",
        errorMessage: err instanceof Error ? err.message : "Failed to connect/sync",
        finishedAt: new Date(),
      },
    })
  }
}

async function processQueue() {
  const s = state()
  if (s.processing) return
  s.processing = true
  try {
    while (s.queue.length > 0) {
      const jobId = s.queue.shift()!
      s.activeJobId = jobId
      try {
        await processSyncJob(jobId)
      } catch {
        await prisma.syncJob
          .update({
            where: { id: jobId },
            data: { status: "error", finishedAt: new Date() },
          })
          .catch(() => {})
      }
      s.activeJobId = null
    }
  } finally {
    s.processing = false
  }
}

export async function requeueInterruptedSyncJobs() {
  const stuck = await prisma.syncJob.findMany({
    where: { status: { in: ["queued", "processing"] } },
    select: { id: true },
    orderBy: { createdAt: "asc" },
  })
  for (const j of stuck) enqueueSyncJob(j.id)
}

export function startSyncLoop() {
  const s = state()
  if (s.processing) return // or we can use a started flag
  
  // Requeue anything interrupted
  void requeueInterruptedSyncJobs()

  setInterval(() => {
    void processQueue()
  }, 2000)
}
