import { NextRequest, NextResponse } from 'next/server'
import { searchAuthorByName, getAuthorById } from '@/lib/openalex'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  const name = searchParams.get('name')

  if (!id && !name) {
    return NextResponse.json(
      { error: 'INVALID_INPUT', message: 'id or name required' },
      { status: 400 }
    )
  }

  try {
    if (id) {
      const author = await getAuthorById(id)
      return NextResponse.json({ data: author, error: null })
    }
    const results = await searchAuthorByName(name!)
    return NextResponse.json({ data: results, error: null })
  } catch (err) {
    console.error('[OPENALEX AUTHOR]', err)
    return NextResponse.json(
      { error: 'OPENALEX_FAILED', data: null },
      { status: 500 }
    )
  }
}
