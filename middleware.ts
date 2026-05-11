import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Editor-only routes. Without a tw_session cookie these redirect to /login
// with ?next=<original-url> so the editor lands back where they started.
const PROTECTED = [
  '/verify',
  '/dashboard',
  '/credentials',
  '/verifications'
]

export function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname
  const isProtected = PROTECTED.some(
    p => path === p || path.startsWith(p + '/')
  )
  if (!isProtected) return NextResponse.next()

  const session = req.cookies.get('tw_session')?.value
  if (!session) {
    const url = req.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('next', path + req.nextUrl.search)
    return NextResponse.redirect(url)
  }
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/verify',
    '/dashboard/:path*',
    '/credentials',
    '/credentials/:path*',
    '/verifications/:path*'
  ]
}
