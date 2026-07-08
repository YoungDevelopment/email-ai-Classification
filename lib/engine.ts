import { GoogleGenerativeAI } from "@google/generative-ai"
import type { Classification } from "./types"
import {
  scoreKeywords,
  matchesWord,
  type EngineClassification,
  type EngineKeyword,
} from "./scoring"

export type { EngineKeyword, EngineClassification }

export type ClassifyResult = {
  classificationId: string | null
  classificationName: string | null
  engine: "keyword" | "ai" | "none"
  score: number
  confidence: number
}

function clamp(n: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, n))
}

export function geminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim())
}

export function geminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash"
}

function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fenced) return fenced[1].trim()
  const brace = text.match(/\{[\s\S]*\}/)
  return brace ? brace[0] : text.trim()
}

async function classifyWithGemini(
  text: string,
  classifications: EngineClassification[]
): Promise<{ name: string; confidence: number } | null> {
  if (!geminiConfigured()) return null
  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!.trim())
    const model = genAI.getGenerativeModel({ model: geminiModel() })
    const names = classifications.map((c) => c.name)
    const prompt = [
      "You are an SMS response classifier.",
      `Classify the following SMS response into exactly one of these categories: ${names.join(", ")}.`,
      'Respond with strict JSON only, no markdown: {"classification": "<one of the categories>", "confidence": <number between 0 and 1>}.',
      "If none fit, choose the closest and use a low confidence.",
      "",
      `SMS response: "${text.replace(/"/g, "'")}"`,
    ].join("\n")

    const result = await model.generateContent(prompt)
    const raw = result.response.text().trim()
    const parsed = JSON.parse(extractJson(raw)) as {
      classification?: string
      confidence?: number
    }
    if (!parsed.classification) return null
    const matched = names.find(
      (n) => n.toLowerCase() === String(parsed.classification).toLowerCase()
    )
    if (!matched) return null
    return {
      name: matched,
      confidence: clamp(Number(parsed.confidence ?? 0.7)),
    }
  } catch (err) {
    console.error("[engine] Gemini classification failed:", err instanceof Error ? err.message : err)
    return null
  }
}

/**
 * Classify a single response.
 * Keyword scoring first; Gemini fallback only when keyword scoring is
 * inconclusive (no candidate over threshold, or a tie for the top score).
 * Falls back to keyword-only behavior when no Gemini key is configured.
 */
export async function classifyResponse(
  text: string,
  classifications: EngineClassification[]
): Promise<ClassifyResult> {
  if (classifications.length === 0) {
    return { classificationId: null, classificationName: null, engine: "none", score: 0, confidence: 0 }
  }

  const scored = scoreKeywords(text, classifications)
  const candidates = scored.filter((s) => s.score >= s.c.overallThreshold && s.score > 0)

  const top = scored[0]
  const second = scored[1]
  const hasTie = top && second && top.score === second.score && top.score > 0

  const inconclusive = candidates.length === 0 || hasTie

  if (!inconclusive && candidates.length > 0) {
    const winner = candidates[0]
    const sep =
      second && second.score > 0
        ? winner.score / (winner.score + second.score)
        : clamp(winner.score / (winner.c.overallThreshold * 1.5))
    return {
      classificationId: winner.c.id,
      classificationName: winner.c.name,
      engine: "keyword",
      score: winner.score,
      confidence: clamp(Math.max(sep, 0.6)),
    }
  }

  // Inconclusive -> try AI fallback.
  const ai = await classifyWithGemini(text, classifications)
  if (ai) {
    const matched = classifications.find((c) => c.name === ai.name)!
    const scoreForMatched = scored.find((s) => s.c.id === matched.id)?.score ?? 0
    return {
      classificationId: matched.id,
      classificationName: matched.name,
      engine: "ai",
      score: scoreForMatched,
      confidence: ai.confidence,
    }
  }

  // No AI available. If there were candidates (tie), pick highest score.
  if (candidates.length > 0) {
    const winner = candidates[0]
    return {
      classificationId: winner.c.id,
      classificationName: winner.c.name,
      engine: "keyword",
      score: winner.score,
      confidence: 0.55,
    }
  }

  return { classificationId: null, classificationName: null, engine: "none", score: 0, confidence: 0 }
}

function toEngineClassifications(classifications: Classification[]): EngineClassification[] {
  return classifications.map((c) => ({
    id: c.id,
    name: c.name,
    overallThreshold: c.overallThreshold,
    confidenceThreshold: c.confidenceThreshold,
    keywords: c.keywords.map((k) => ({ word: k.word, weight: k.weight })),
  }))
}

function matchedKeywordsFor(text: string, c: EngineClassification | undefined): string[] {
  if (!c) return []
  return c.keywords.filter((kw) => matchesWord(text, kw.word)).map((kw) => kw.word)
}

/** Worker-facing wrapper around classifyResponse with matched keyword list. */
export async function classify(text: string, classifications: Classification[]) {
  const engineClasses = toEngineClassifications(classifications)
  const result = await classifyResponse(text, engineClasses)
  const cls = result.classificationId
    ? engineClasses.find((c) => c.id === result.classificationId)
    : undefined
  return { ...result, matchedKeywords: matchedKeywordsFor(text, cls) }
}
