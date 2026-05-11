import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { timingSafeEqual } from 'crypto'
import { setSessionCookies } from '@/lib/session'
import { rateLimit, checkOrigin } from '@/lib/rate-limit'

export const runtime = 'nodejs'

const Schema = z.object({
  publisherKey: z.string().min(8),
  displayName: z.string().min(1).max(60)
})

export async function POST(req: NextRequest) {
  const limit = rateLimit(req, { max: 10, windowMs: 60_000, bucket: 'auth-login' })
  if (!limit.ok) return limit.response
  const origin = checkOrigin(req)
  if (!origin.ok) return origin.response

  try {
    const body = await req.json()
    const parsed = Schema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_INPUT' },
        { status: 400 }
      )
    }

    const expected = process.env.PUBLISHER_API_KEY
    if (!expected) {
      return NextResponse.json(
        { error: 'AUTH_NOT_CONFIGURED', message: 'PUBLISHER_API_KEY not set' },
        { status: 503 }
      )
    }

    if (!constantTimeEqual(parsed.data.publisherKey, expected)) {
      return NextResponse.json(
        { error: 'AUTH_INVALID', message: 'Wrong publisher key' },
        { status: 401 }
      )
    }

    const res = NextResponse.json({
      data: { displayName: parsed.data.displayName, role: 'publisher' },
      error: null
    })
    setSessionCookies(res, parsed.data.publisherKey, parsed.data.displayName)
    return res
  } catch (err) {
    console.error('[AUTH LOGIN]', err)
    return NextResponse.json({ error: 'LOGIN_FAILED' }, { status: 500 })
  }
}

function constantTimeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  if (ab.length !== bb.length) return false
  try {
    return timingSafeEqual(ab, bb)
  } catch {
    return false
  }
}
