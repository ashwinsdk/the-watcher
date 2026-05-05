import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { analyzeRisk } from '@/lib/llm'
import { scoreToLevel } from '@/constants'
import type { RiskLevel } from '@/types'

export const runtime = 'nodejs'

const Schema = z.object({
  reviewer: z.object({
    reviewer_email: z.string().email(),
    reviewer_name: z.string(),
    claimed_field: z.string(),
    claimed_institution: z.string().optional(),
    author_name: z.string(),
    author_institution: z.string().optional(),
    journal_name: z.string().optional(),
    paper_title: z.string().optional()
  }),
  reviewerOpenAlex: z.any().nullable(),
  authorOpenAlex: z.any().nullable(),
  mutualCitations: z.object({
    reviewerCitedAuthor: z.number(),
    authorCitedReviewer: z.number()
  }),
  coauthorCount: z.number(),
  credentials: z.array(z.any()).default([]),
  scoringFactors: z.array(z.any()).default([]),
  deterministicScore: z.number().min(0).max(100)
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = Schema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_INPUT', details: parsed.error.issues },
        { status: 400 }
      )
    }

    const level: RiskLevel = scoreToLevel(parsed.data.deterministicScore)
    const report = await analyzeRisk(
      {
        reviewer: parsed.data.reviewer,
        reviewerOpenAlex: parsed.data.reviewerOpenAlex,
        authorOpenAlex: parsed.data.authorOpenAlex,
        mutualCitations: parsed.data.mutualCitations,
        coauthorCount: parsed.data.coauthorCount,
        credentials: parsed.data.credentials,
        scoringFactors: parsed.data.scoringFactors
      },
      parsed.data.deterministicScore,
      level
    )

    return NextResponse.json({ data: report, error: null })
  } catch (err) {
    console.error('[ANALYZE]', err)
    return NextResponse.json(
      { error: 'ANALYZE_FAILED', data: null },
      { status: 500 }
    )
  }
}
