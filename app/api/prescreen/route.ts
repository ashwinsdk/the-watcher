import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { callGroqPrescreen } from '@/lib/groq'

export const runtime = 'nodejs'

const Schema = z.object({
  email: z.string().email(),
  emailType: z.enum(['institutional', 'personal', 'suspicious']),
  emailDomainAgeDays: z.number().optional(),
  publicationCount: z.number().int().min(0),
  yearsActive: z.number().int().min(0),
  fieldMatch: z.boolean().optional(),
  mutualCitations: z.number().int().min(0),
  coauthorCount: z.number().int().min(0),
  credentialCount: z.number().int().min(0)
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = Schema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_INPUT', details: parsed.error.issues },
        { status: 400 }
      )
    }
    const result = await callGroqPrescreen(parsed.data)
    return NextResponse.json({ data: result, error: null })
  } catch (err) {
    console.error('[PRESCREEN]', err)
    return NextResponse.json(
      { error: 'PRESCREEN_FAILED', data: null },
      { status: 500 }
    )
  }
}
