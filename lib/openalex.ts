import type { OpenAlexAuthor } from '@/types'
import { OPENALEX_BASE_URL } from '@/constants'
import * as scholar from '@/lib/scholar'

const HEADERS = {
  'User-Agent': 'TheWatcher/1.0 (mailto:admin@the-watcher.app)'
}

async function fetchWithCache(url: string): Promise<any> {
  try {
    const res = await fetch(url, {
      headers: HEADERS,
      next: { revalidate: 3600 }
    })
    if (!res.ok) {
      if (res.status === 429) throw new Error('RATE_LIMITED')
      if (res.status === 404) return null
      throw new Error(`OpenAlex API error: ${res.status}`)
    }
    return res.json()
  } catch (err) {
    console.error('[OPENALEX]', url, err)
    return null
  }
}

export async function searchAuthorByName(name: string): Promise<OpenAlexAuthor[]> {
  if (!name || name.trim().length < 2) return []
  const url = `${OPENALEX_BASE_URL}/authors?search=${encodeURIComponent(name)}&per_page=5`
  const data = await fetchWithCache(url)
  const results: OpenAlexAuthor[] = data?.results || []
  if (results.length > 0) return results
  // Fallback to Semantic Scholar when OpenAlex returns nothing or rate-limits
  return scholar.searchAuthorByName(name)
}

export async function getAuthorById(openalexId: string): Promise<OpenAlexAuthor | null> {
  if (!openalexId) return null
  const id = openalexId.replace('https://openalex.org/', '')
  const url = `${OPENALEX_BASE_URL}/authors/${id}`
  return fetchWithCache(url)
}

export async function getAuthorPublications(
  openalexId: string,
  limit = 20
): Promise<any[]> {
  const id = openalexId.replace('https://openalex.org/', '')
  const url = `${OPENALEX_BASE_URL}/works?filter=author.id:${id}&per_page=${limit}&sort=publication_year:desc&select=id,title,publication_year,primary_topic,referenced_works,cited_by_count,is_retracted`
  const data = await fetchWithCache(url)
  return data?.results || []
}

export async function getCoauthorCount(
  reviewerOpenAlexId: string,
  authorOpenAlexId: string
): Promise<number> {
  const rid = reviewerOpenAlexId.replace('https://openalex.org/', '')
  const aid = authorOpenAlexId.replace('https://openalex.org/', '')
  const url = `${OPENALEX_BASE_URL}/works?filter=author.id:${rid},author.id:${aid}&per_page=1`
  const data = await fetchWithCache(url)
  return data?.meta?.count || 0
}

export async function getMutualCitationCount(
  reviewerOpenAlexId: string,
  authorOpenAlexId: string
): Promise<{ reviewerCitedAuthor: number; authorCitedReviewer: number }> {
  const rid = reviewerOpenAlexId.replace('https://openalex.org/', '')
  const aid = authorOpenAlexId.replace('https://openalex.org/', '')

  const [reviewerPapers, authorPapers] = await Promise.all([
    fetchWithCache(
      `${OPENALEX_BASE_URL}/works?filter=author.id:${rid}&per_page=50&select=id,referenced_works`
    ),
    fetchWithCache(
      `${OPENALEX_BASE_URL}/works?filter=author.id:${aid}&per_page=100&select=id`
    )
  ])

  const authorPaperIds = new Set<string>(
    (authorPapers?.results || []).map((p: { id: string }) => p.id)
  )

  let reviewerCitedAuthor = 0
  for (const paper of reviewerPapers?.results || []) {
    for (const ref of paper.referenced_works || []) {
      if (authorPaperIds.has(ref)) reviewerCitedAuthor++
    }
  }

  const reviewerPaperIds = new Set<string>(
    (reviewerPapers?.results || []).map((p: { id: string }) => p.id)
  )

  const authorPapersWithRefs = await fetchWithCache(
    `${OPENALEX_BASE_URL}/works?filter=author.id:${aid}&per_page=50&select=id,referenced_works`
  )

  let authorCitedReviewer = 0
  for (const paper of authorPapersWithRefs?.results || []) {
    for (const ref of paper.referenced_works || []) {
      if (reviewerPaperIds.has(ref)) authorCitedReviewer++
    }
  }

  return { reviewerCitedAuthor, authorCitedReviewer }
}

export function extractPrimaryField(author: OpenAlexAuthor | null): string {
  if (!author) return 'Unknown'
  const topConcept = author.x_concepts
    ?.filter(c => c.level === 1)
    ?.sort((a, b) => b.score - a.score)[0]
  return topConcept?.display_name || 'Unknown'
}

export function extractFields(author: OpenAlexAuthor | null, max = 5): string[] {
  if (!author) return []
  return (author.x_concepts || [])
    .filter(c => c.level <= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map(c => c.display_name)
}

export function checkFieldMatch(
  author: OpenAlexAuthor | null,
  claimedField: string
): boolean {
  if (!author) return false
  const normalised = claimedField.toLowerCase()
  return (
    author.x_concepts?.some(
      c =>
        c.display_name.toLowerCase().includes(normalised) ||
        normalised.includes(c.display_name.toLowerCase())
    ) || false
  )
}

export function estimateYearsActive(author: OpenAlexAuthor | null): number {
  if (!author) return 0
  if (author.works_count > 100) return 15
  if (author.works_count > 50) return 10
  if (author.works_count > 20) return 7
  if (author.works_count > 5) return 4
  if (author.works_count > 0) return 2
  return 0
}
