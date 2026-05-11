import { NextRequest, NextResponse } from 'next/server'
import { clearSessionCookies } from '@/lib/session'

export const runtime = 'nodejs'

export async function POST(_req: NextRequest) {
  const res = NextResponse.json({ data: { ok: true }, error: null })
  clearSessionCookies(res)
  return res
}
