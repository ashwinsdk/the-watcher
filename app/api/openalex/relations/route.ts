import { NextRequest, NextResponse } from 'next/server'
import { getCoauthorCount, getMutualCitationCount } from '@/lib/openalex'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const reviewerId = searchParams.get('reviewerId')
  const authorId = searchParams.get('authorId')

  if (!reviewerId || !authorId) {
    return NextResponse.json(
      { error: 'INVALID_INPUT', message: 'reviewerId and authorId required' },
      { status: 400 }
    )
  }

  try {
    const [mutual, coauthor] = await Promise.all([
      getMutualCitationCount(reviewerId, authorId),
      getCoauthorCount(reviewerId, authorId)
    ])

    return NextResponse.json({
      data: {
        mutual_citations: mutual,
        coauthor_count: coauthor,
        total_mutual: mutual.reviewerCitedAuthor + mutual.authorCitedReviewer
      },
      error: null
    })
  } catch (err) {
    console.error('[OPENALEX RELATIONS]', err)
    return NextResponse.json(
      { error: 'RELATIONS_FAILED', data: null },
      { status: 500 }
    )
  }
}
