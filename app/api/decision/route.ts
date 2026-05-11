import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { setEditorDecision } from '@/lib/db'
import { rateLimit, checkOrigin } from '@/lib/rate-limit'

export const runtime = 'nodejs'

const Schema = z.object({
  verificationId: z.string().uuid(),
  decision: z.enum(['INVITED', 'DISCLOSED', 'DECLINED']),
  note: z.string().max(500).optional()
})

export async function POST(req: NextRequest) {
  const limit = rateLimit(req, { max: 30, windowMs: 60_000, bucket: 'decision' })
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
    const ok = await setEditorDecision(
      parsed.data.verificationId,
      parsed.data.decision,
      parsed.data.note
    )
    if (!ok) {
      return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 })
    }
    return NextResponse.json({ data: { ok: true }, error: null })
  } catch (err) {
    console.error('[DECISION]', err)
    return NextResponse.json({ error: 'DECISION_FAILED' }, { status: 500 })
  }
}
