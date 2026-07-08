export type EngineKeyword = { word: string; weight: number }

export type EngineClassification = {
  id: string
  name: string
  overallThreshold: number
  confidenceThreshold: number
  keywords: EngineKeyword[]
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export function matchesWord(text: string, word: string): boolean {
  const trimmed = word.trim()
  if (!trimmed) return false
  const re = new RegExp(`\\b${escapeRegExp(trimmed)}\\b`, "i")
  return re.test(text)
}

type Scored = { c: EngineClassification; score: number }

export function scoreKeywords(
  text: string,
  classifications: EngineClassification[]
): Scored[] {
  return classifications
    .map((c) => {
      let score = 0
      for (const kw of c.keywords) {
        if (matchesWord(text, kw.word)) score += kw.weight
      }
      return { c, score }
    })
    .sort((a, b) => b.score - a.score)
}
