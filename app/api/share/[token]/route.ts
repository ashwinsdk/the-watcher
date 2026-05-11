import { NextRequest, NextResponse } from 'next/server'
import { getVerificationByShareToken } from '@/lib/db'
import { redactEmail, redactName } from '@/lib/redact'
import { rateLimit } from '@/lib/rate-limit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(
  req: NextRequest,
  { params }: { params: { token: string } }
) {
  const limit = rateLimit(req, { max: 60, windowMs: 60_000, bucket: 'share' })
  if (!limit.ok) return limit.response

  const row = await getVerificationByShareToken(params.token)
  if (!row) {
    return NextResponse.json(
      { error: 'NOT_FOUND', data: null },
      { status: 404 }
    )
  }

  // Redact PII before returning. The share endpoint is public.
  const redacted = {
    request_id: row.id,
    verified_at: row.created_at,
    risk_score: row.risk_score,
    risk_level: row.risk_level,
    recommendation: row.recommendation,
    flags: row.flags || [],
    factors: row.factors || [],
    prescreen_flags: row.prescreen_flags || [],
    data_sources: row.data_sources || {},
    scorer_version: row.scorer_version || null,
    summary: row.claude_analysis?.summary || null,
    expertise_match: row.claude_analysis?.expertise_match || null,
    relationship_assessment: row.claude_analysis?.relationship_assessment || null,
    redacted: {
      reviewer_email: redactEmail(row.reviewer_email),
      reviewer_name: redactName(row.reviewer_name),
      author_name: redactName(row.author_name),
      journal_id: row.journal_id || null
    }
  }

  return NextResponse.json({ data: redacted, error: null })
}
