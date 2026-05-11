import { NextRequest, NextResponse } from 'next/server'

// In-memory token-bucket rate limiter. Sufficient for a single-instance
// prototype; would need Redis or similar in a multi-instance deployment.

interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()

interface LimitOptions {
  windowMs?: number
  max?: number
  bucket?: string
}

export function rateLimit(
  req: NextRequest,
  opts: LimitOptions = {}
): { ok: true } | { ok: false; response: NextResponse } {
  const windowMs = opts.windowMs ?? 60_000
  const max = opts.max ?? 30
  const ip = clientIp(req)
  const key = `${opts.bucket || 'default'}:${ip}`

  const now = Date.now()
  let bucket = buckets.get(key)
  if (!bucket || now > bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs }
    buckets.set(key, bucket)
  }

  bucket.count += 1

  const remaining = Math.max(0, max - bucket.count)
  if (bucket.count > max) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: 'RATE_LIMITED',
          message: `Too many requests; retry after ${Math.ceil(
            (bucket.resetAt - now) / 1000
          )}s`
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(Math.ceil((bucket.resetAt - now) / 1000)),
            'X-RateLimit-Limit': String(max),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': String(Math.ceil(bucket.resetAt / 1000))
          }
        }
      )
    }
  }

  return { ok: true }
}

// Origin-based CSRF check for state-changing requests. Browser-issued POSTs
// always carry an Origin header; same-origin checks reject cross-origin form
// submissions and JS calls from third-party sites.
export function checkOrigin(
  req: NextRequest
): { ok: true } | { ok: false; response: NextResponse } {
  // API-key authenticated requests can skip the origin check (server-to-server).
  if (req.headers.get('authorization') || req.headers.get('x-publisher-api-key')) {
    return { ok: true }
  }
  // The Watcher browser extension opts out of the CSRF gate by sending an
  // explicit client header. The extension still goes through rate limiting.
  if (req.headers.get('x-watcher-client') === 'extension') {
    return { ok: true }
  }
  const origin = req.headers.get('origin')
  if (!origin) return { ok: true } // not a browser request

  const allowed = new Set<string>([
    process.env.APP_BASE_URL || '',
    'http://localhost:3000',
    'http://127.0.0.1:3000'
  ])

  if (!allowed.has(origin)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'BAD_ORIGIN', message: 'Cross-origin request rejected' },
        { status: 403 }
      )
    }
  }
  return { ok: true }
}

function clientIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'
  )
}
