import type { ClaudeAnalysisInput, RiskLevel, RiskReport } from '@/types'
import { callClaudeAnalysis } from '@/lib/anthropic'
import { callGroqAnalysis } from '@/lib/groq'

export async function analyzeRisk(
  input: ClaudeAnalysisInput,
  deterministicScore: number,
  deterministicLevel: RiskLevel
): Promise<RiskReport> {
  if (process.env.ANTHROPIC_API_KEY) {
    return callClaudeAnalysis(input, deterministicScore, deterministicLevel)
  }
  return callGroqAnalysis(input, deterministicScore, deterministicLevel)
}

export function activeAnalysisBackend(): 'anthropic' | 'groq' | 'fallback' {
  if (process.env.ANTHROPIC_API_KEY) return 'anthropic'
  if (process.env.GROQ_API_KEY) return 'groq'
  return 'fallback'
}
