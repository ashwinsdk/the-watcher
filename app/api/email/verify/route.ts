import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { randomBytes } from 'crypto'
import { sendBrevoEmail, buildVerificationEmail } from '@/lib/brevo'
import { createEmailVerification } from '@/lib/db'
import { rateLimit, checkOrigin } from '@/lib/rate-limit'

export const runtime = 'nodejs'

const Schema = z.object({
  email: z.string().email(),
  reviewerName: z.string().min(2),
  context: z.enum(['credential_issuance', 'reviewer_claim']).default('credential_issuance')
})

export async function POST(req: NextRequest) {
  const limit = rateLimit(req, { max: 5, windowMs: 60_000, bucket: 'email-verify' })
  if (!limit.ok) return limit.response
  const origin = checkOrigin(req)
  if (!origin.ok) return origin.response

  try {
    const body = await req.json()
    const parsed = Schema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_INPUT', details: parsed.error.issues },
        { status: 400 }
      )
    }

    const { email, reviewerName, context } = parsed.data
    const token = randomBytes(24).toString('base64url')
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24h

    const id = await createEmailVerification({
      email,
      token,
      context,
      expiresAt
    })
    if (!id) {
      return NextResponse.json(
        { error: 'DB_INSERT_FAILED' },
        { status: 503 }
      )
    }

    const baseUrl = process.env.APP_BASE_URL || 'http://localhost:3000'
    const verifyUrl = `${baseUrl}/api/email/confirm?token=${encodeURIComponent(token)}`
    const tpl = buildVerificationEmail({
      reviewerName,
      verifyUrl,
      publisherId: process.env.PUBLISHER_ID || 'taylor_francis',
      expiresInHours: 24
    })

    const send = await sendBrevoEmail({
      to: email,
      toName: reviewerName,
      subject: tpl.subject,
      htmlContent: tpl.html
    })

    if (!send.ok) {
      console.error('[EMAIL VERIFY] send failed:', send.error)
      return NextResponse.json(
        { data: { sent: false, token, verifyUrl }, error: send.error },
        { status: 200 }
      )
    }

    return NextResponse.json({
      data: { sent: true, messageId: send.messageId, verifyUrl: undefined },
      error: null
    })
  } catch (err) {
    console.error('[EMAIL VERIFY]', err)
    return NextResponse.json(
      { error: 'EMAIL_VERIFY_FAILED' },
      { status: 500 }
    )
  }
}
