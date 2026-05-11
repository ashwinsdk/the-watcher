import { NextRequest, NextResponse } from 'next/server'
import { getOrcidProfile, isValidOrcid } from '@/lib/orcid'
import { rateLimit } from '@/lib/rate-limit'

export const runtime = 'nodejs'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const limit = rateLimit(req, { max: 60, windowMs: 60_000, bucket: 'orcid' })
  if (!limit.ok) return limit.response

  if (!isValidOrcid(params.id)) {
    return NextResponse.json(
      { error: 'INVALID_ORCID', data: null },
      { status: 400 }
    )
  }
  const profile = await getOrcidProfile(params.id)
  if (!profile) {
    return NextResponse.json({ error: 'NOT_FOUND', data: null }, { status: 404 })
  }
  return NextResponse.json({ data: profile, error: null })
}
