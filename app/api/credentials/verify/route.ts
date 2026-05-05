import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { verifySignature, type CredentialPayload } from '@/lib/crypto'
import { verifyCredentialOnChain } from '@/lib/blockchain'

export const runtime = 'nodejs'

const Schema = z.object({
  payload: z.object({
    reviewerId: z.string(),
    publisherId: z.string(),
    journalId: z.string(),
    field: z.string(),
    quality: z.enum(['high', 'acceptable', 'poor']),
    turnaroundDays: z.number(),
    issuedAt: z.number()
  }),
  signature: z.string(),
  credentialId: z.string(),
  contentHash: z.string()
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

    const publicKey = process.env.PUBLISHER_PUBLIC_KEY
    if (!publicKey) {
      return NextResponse.json(
        { error: 'PUBLIC_KEY_MISSING', data: null },
        { status: 503 }
      )
    }

    const sigValid = verifySignature(
      parsed.data.payload as CredentialPayload,
      parsed.data.signature,
      publicKey
    )

    const onChain = await verifyCredentialOnChain(
      parsed.data.credentialId,
      parsed.data.contentHash
    )

    return NextResponse.json({
      data: {
        signature_valid: sigValid,
        on_chain: onChain
      },
      error: null
    })
  } catch (err) {
    console.error('[CRED VERIFY]', err)
    return NextResponse.json(
      { error: 'VERIFY_FAILED', data: null },
      { status: 500 }
    )
  }
}
