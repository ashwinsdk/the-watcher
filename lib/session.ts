import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

// Minimal cookie-based session for the publisher login.
//   tw_session  HttpOnly cookie holding the publisher API key (never read by JS)
//   tw_user     Regular cookie holding a display name, readable for UI
//
// HttpOnly + SameSite=Lax means the API key cannot be exfiltrated by XSS or
// cross-origin requests. For real production we'd add a rotating server-side
// session token; for the prototype the HttpOnly cookie is enough.

const SESSION_COOKIE = 'tw_session'
const USER_COOKIE = 'tw_user'
const MAX_AGE_SECONDS = 8 * 60 * 60 // 8 hours

interface CookieAttrs {
  httpOnly: boolean
  secure: boolean
  sameSite: 'lax'
  path: string
  maxAge: number
}

const baseAttrs: Omit<CookieAttrs, 'httpOnly'> = {
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  maxAge: MAX_AGE_SECONDS
}

export function setSessionCookies(
  res: NextResponse,
  publisherKey: string,
  displayName: string
) {
  res.cookies.set(SESSION_COOKIE, publisherKey, { ...baseAttrs, httpOnly: true })
  res.cookies.set(USER_COOKIE, encodeURIComponent(displayName), {
    ...baseAttrs,
    httpOnly: false
  })
}

export function clearSessionCookies(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, '', { ...baseAttrs, httpOnly: true, maxAge: 0 })
  res.cookies.set(USER_COOKIE, '', { ...baseAttrs, httpOnly: false, maxAge: 0 })
}

// Read the publisher key from cookies (server-side only).
export function readSessionKey(): string | null {
  try {
    return cookies().get(SESSION_COOKIE)?.value || null
  } catch {
    return null
  }
}

// Read the display name (server-side, for layout-rendered UI).
export function readSessionUser(): string | null {
  try {
    const raw = cookies().get(USER_COOKIE)?.value
    return raw ? decodeURIComponent(raw) : null
  } catch {
    return null
  }
}
