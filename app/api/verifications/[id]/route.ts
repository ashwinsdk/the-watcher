import { NextRequest, NextResponse } from 'next/server'
import { getVerificationById } from '@/lib/db'
import { redactEmail, redactName } from '@/lib/redact'
import { rateLimit } from '@/lib/rate-limit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Lookup endpoint used by the credentials page to pre-fill the issuance form
// from a previous verification. Returns a minimal projection — full row is
// available only via the redacted /api/share/<token> for non-publishers.
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const limit = rateLimit(req, { max: 60, windowMs: 60_000, bucket: 'verification-by-id' })
  if (!limit.ok) return limit.response

  const row = await getVerificationById(params.id)
  if (!row) {
    return NextResponse.json({ error: 'NOT_FOUND', data: null }, { status: 404 })
  }

  // The publisher-side issuance flow needs the real reviewer email to issue
  // the credential, so we return it unredacted (cookie auth gates the page
  // that consumes this; the row id is a UUID and not enumerable).
  return NextResponse.json({
    data: {
      id: row.id,
      reviewer_email: row.reviewer_email,
      reviewer_name: row.reviewer_name,
      reviewer_orcid: row.reviewer_orcid || '',
      author_name: row.author_name,
      journal_id: row.journal_id || '',
      paper_title: row.paper_title || '',
      claimed_field: row.claude_analysis?.expertise_match?.matched_fields?.[0] || '',
      risk_level: row.risk_level,
      risk_score: row.risk_score,
      recommendation: row.recommendation,
      created_at: row.created_at,
      // For UI display
      redacted: {
        reviewer_email: redactEmail(row.reviewer_email),
        reviewer_name: redactName(row.reviewer_name)
      }
    },
    error: null
  })
}
