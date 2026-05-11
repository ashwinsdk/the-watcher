import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import {
  signCredential,
  hashCredential,
  generateCredentialId,
  type CredentialPayload
} from '@/lib/crypto'
import { broadcastCredentialAnchor } from '@/lib/blockchain'
import {
  upsertReviewer,
  insertCredential,
  getRecentCredentials,
  isEmailRecentlyVerified
} from '@/lib/db'
import { requirePublisherAuth } from '@/lib/auth'
import { rateLimit, checkOrigin } from '@/lib/rate-limit'
import { PUBLISHER_ID } from '@/constants'

export const runtime = 'nodejs'

const Schema = z.object({
  reviewerEmail: z.string().email(),
  reviewerName: z.string().min(2),
  journalId: z.string().min(1),
  field: z.string().min(2),
  quality: z.enum(['high', 'acceptable', 'poor']),
  turnaroundDays: z.number().int().min(0).max(365),
  // Set when the publisher has confirmed the reviewer's email via the
  // verified-email handshake. If false, issuance is blocked unless the
  // BYPASS_EMAIL_VERIFICATION flag is set in env (development only).
  emailVerified: z.boolean().optional()
})

export async function GET() {
  try {
    const data = await getRecentCredentials(50)
    return NextResponse.json({ data, error: null })
  } catch (err) {
    console.error('[CREDENTIALS GET]', err)
    return NextResponse.json({ data: [], error: 'FETCH_FAILED' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const limit = rateLimit(req, { max: 10, windowMs: 60_000, bucket: 'credentials' })
  if (!limit.ok) return limit.response
  const origin = checkOrigin(req)
  if (!origin.ok) return origin.response

  const auth = requirePublisherAuth(req)
  if (!auth.ok) return auth.response

  try {
    const body = await req.json()
    const parsed = Schema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_INPUT', details: parsed.error.issues },
        { status: 400 }
      )
    }

    const input = parsed.data
    const privateKey = process.env.PUBLISHER_PRIVATE_KEY
    if (!privateKey) {
      return NextResponse.json(
        { error: 'PUBLISHER_KEY_MISSING', message: 'Publisher private key not configured' },
        { status: 503 }
      )
    }

    // Verified-email gate: do not issue a credential unless the reviewer's
    // email has been confirmed via Brevo handshake within the last 7 days.
    // Skip in development when BYPASS_EMAIL_VERIFICATION=true.
    const bypass = process.env.BYPASS_EMAIL_VERIFICATION === 'true'
    if (!bypass) {
      const verified = await isEmailRecentlyVerified(
        input.reviewerEmail,
        'credential_issuance'
      )
      if (!verified) {
        return NextResponse.json(
          {
            error: 'EMAIL_NOT_VERIFIED',
            message:
              'Reviewer email must be verified within the last 7 days. POST /api/email/verify first, then retry once the reviewer clicks the link.'
          },
          { status: 412 }
        )
      }
    }

    const reviewerId = await upsertReviewer({
      email: input.reviewerEmail,
      name: input.reviewerName
    })

    if (!reviewerId) {
      return NextResponse.json(
        { error: 'REVIEWER_UPSERT_FAILED', message: 'Could not record reviewer' },
        { status: 503 }
      )
    }

    const issuedAt = Date.now()
    const payload: CredentialPayload = {
      reviewerId,
      publisherId: PUBLISHER_ID,
      journalId: input.journalId,
      field: input.field,
      quality: input.quality,
      turnaroundDays: input.turnaroundDays,
      issuedAt
    }

    const credentialId = generateCredentialId(payload)
    const contentHash = hashCredential(payload)
    const signature = signCredential(payload, privateKey)

    let txHash: string | null = null
    let anchorError: string | null = null
    try {
      const result = await broadcastCredentialAnchor(credentialId, contentHash, '')
      txHash = result.txHash
    } catch (err) {
      console.error('[CREDENTIALS] anchor broadcast failed:', err)
      anchorError = err instanceof Error ? err.message : 'ANCHOR_FAILED'
    }

    await insertCredential({
      credential_id: credentialId,
      reviewer_id: reviewerId,
      publisher_id: PUBLISHER_ID,
      journal_id: input.journalId,
      field: input.field,
      quality: input.quality,
      turnaround_days: input.turnaroundDays,
      issued_at: new Date(issuedAt).toISOString(),
      signature,
      content_hash: contentHash,
      tx_hash: txHash
    })

    return NextResponse.json({
      data: {
        credentialId,
        signature,
        txHash,
        contentHash,
        publisherId: PUBLISHER_ID,
        anchorError
      },
      error: null
    })
  } catch (err) {
    console.error('[CREDENTIALS POST]', err)
    return NextResponse.json(
      { error: 'ISSUE_FAILED', message: 'Internal error during credential issuance' },
      { status: 500 }
    )
  }
}
