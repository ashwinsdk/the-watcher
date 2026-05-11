import { NextRequest, NextResponse } from 'next/server'

// Permissive CORS for endpoints invoked by the browser extension and embedded
// editorial-system iframes. /api/verify is read-only by nature (returns a
// risk report based on inputs the caller already knows) and is rate-limited
// per-IP, so the CSRF surface is limited.

const ALLOWED_HEADERS = 'Content-Type, X-Watcher-Client, Authorization'

export function corsHeaders(req: NextRequest): Record<string, string> {
  const origin = req.headers.get('origin') || '*'
  return {
    'Access-Control-Allow-Origin': origin === 'null' ? '*' : origin,
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': ALLOWED_HEADERS,
    'Access-Control-Max-Age': '3600',
    Vary: 'Origin'
  }
}

// Wraps a NextResponse with CORS headers in place.
export function withCors(res: NextResponse, req: NextRequest): NextResponse {
  const headers = corsHeaders(req)
  for (const [k, v] of Object.entries(headers)) {
    res.headers.set(k, v)
  }
  return res
}

export function preflight(req: NextRequest): NextResponse {
  return new NextResponse(null, { status: 204, headers: corsHeaders(req) })
}

// True when the request is from a trusted The Watcher client (browser
// extension content script). Used by lib/rate-limit.ts checkOrigin to bypass
// the origin gate for opt-in clients.
export function isWatcherClient(req: NextRequest): boolean {
  return req.headers.get('x-watcher-client') === 'extension'
}
