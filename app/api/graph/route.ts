import { NextRequest, NextResponse } from 'next/server'
import { searchAuthorByName, getAuthorPublications } from '@/lib/openalex'
import { buildGraph, placeholderGraphForAuthor } from '@/lib/graph-analysis'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const authorName = searchParams.get('author')
  const authorId = searchParams.get('authorId')

  if (!authorName && !authorId) {
    return NextResponse.json(
      { error: 'INVALID_INPUT', message: 'author or authorId required' },
      { status: 400 }
    )
  }

  try {
    let primary = null
    if (authorId) {
      primary = { id: authorId, display_name: authorName || authorId }
    } else {
      const results = await searchAuthorByName(authorName!)
      primary = results[0] || null
    }

    if (!primary) {
      return NextResponse.json({
        data: placeholderGraphForAuthor('unknown', authorName || 'UNKNOWN'),
        error: null
      })
    }

    const works = await getAuthorPublications(primary.id, 30)

    const referencedById = new Map<string, number>()
    for (const w of works) {
      for (const ref of w.referenced_works || []) {
        referencedById.set(ref, (referencedById.get(ref) || 0) + 1)
      }
    }

    const topReferenced = Array.from(referencedById.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)

    const authors = [
      {
        id: primary.id,
        name: primary.display_name,
        publicationCount: works.length
      },
      ...topReferenced.map(([id], idx) => ({
        id,
        name: `REF-${String(idx + 1).padStart(2, '0')}`,
        publicationCount: 1
      }))
    ]

    const citations = topReferenced.map(([id, count]) => ({
      source: primary.id,
      target: id,
      count
    }))

    const graph = buildGraph(authors, citations)
    return NextResponse.json({ data: graph, error: null })
  } catch (err) {
    console.error('[GRAPH]', err)
    return NextResponse.json(
      { error: 'GRAPH_FAILED', data: null },
      { status: 500 }
    )
  }
}
