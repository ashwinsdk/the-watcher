import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'

// Publisher auth for credential issuance. Accepts any of:
//   Authorization: Bearer <key>
//   x-publisher-api-key: <key>
//   tw_session cookie (set by /api/auth/login from the web UI)
// Constant-time comparison; rejects with 401 if missing/wrong.

export interface AuthFailure {
  ok: false
  response: NextResponse
}

export interface AuthSuccess {
  ok: true
}

export function requirePublisherAuth(req: NextRequest): AuthFailure | AuthSuccess {
  const expected = process.env.PUBLISHER_API_KEY
  if (!expected) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'AUTH_NOT_CONFIGURED', message: 'PUBLISHER_API_KEY not set' },
        { status: 503 }
      )
    }
  }

  const headerBearer = req.headers.get('authorization')
  const headerKey = req.headers.get('x-publisher-api-key')
  const cookieKey = req.cookies.get('tw_session')?.value
  let presented: string | null = null
  if (headerBearer && headerBearer.toLowerCase().startsWith('bearer ')) {
    presented = headerBearer.slice(7).trim()
  } else if (headerKey) {
    presented = headerKey.trim()
  } else if (cookieKey) {
    presented = cookieKey.trim()
  }

  if (!presented) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'AUTH_MISSING', message: 'Bearer token required' },
        { status: 401 }
      )
    }
  }

  if (!constantTimeEqual(presented, expected)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'AUTH_INVALID', message: 'Invalid publisher key' },
        { status: 401 }
      )
    }
  }

  return { ok: true }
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
