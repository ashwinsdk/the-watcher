import { NextRequest, NextResponse } from 'next/server'
import { getTxStatus } from '@/lib/blockchain'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(
  _req: NextRequest,
  { params }: { params: { hash: string } }
) {
  const status = await getTxStatus(params.hash)
  if (!status) {
    return NextResponse.json(
      { error: 'INVALID_HASH', data: null },
      { status: 400 }
    )
  }
  return NextResponse.json({ data: status, error: null })
}
