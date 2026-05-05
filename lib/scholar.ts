import type { OpenAlexAuthor } from '@/types'

const BASE_URL = 'https://api.semanticscholar.org/graph/v1'

interface ScholarAuthor {
  authorId: string
  name: string
  affiliations?: string[]
  paperCount?: number
  citationCount?: number
  hIndex?: number
  papers?: Array<{
    paperId: string
    title: string
    year?: number
    fieldsOfStudy?: string[]
  }>
}

const HEADERS: HeadersInit = process.env.SEMANTIC_SCHOLAR_API_KEY
  ? { 'x-api-key': process.env.SEMANTIC_SCHOLAR_API_KEY }
  : {}

async function scholarFetch<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      headers: HEADERS,
      next: { revalidate: 3600 }
    })
    if (!res.ok) {
      if (res.status === 404) return null
      console.error('[SCHOLAR] HTTP', res.status, path)
      return null
    }
    return (await res.json()) as T
  } catch (err) {
    console.error('[SCHOLAR]', err)
    return null
  }
}

function mapToOpenAlex(s: ScholarAuthor): OpenAlexAuthor {
  const fields = new Map<string, number>()
  for (const p of s.papers || []) {
    for (const f of p.fieldsOfStudy || []) {
      fields.set(f, (fields.get(f) || 0) + 1)
    }
  }
  const concepts = Array.from(fields.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({
      display_name: name,
      score: Math.min(1, count / Math.max(1, (s.papers || []).length)),
      level: 1
    }))

  return {
    id: `https://www.semanticscholar.org/author/${s.authorId}`,
    display_name: s.name,
    works_count: s.paperCount || 0,
    cited_by_count: s.citationCount || 0,
    x_concepts: concepts,
    last_known_institution: s.affiliations?.[0]
      ? { display_name: s.affiliations[0], country_code: '' }
      : null,
    works_api_url: `${BASE_URL}/author/${s.authorId}/papers`
  }
}

export async function searchAuthorByName(name: string): Promise<OpenAlexAuthor[]> {
  if (!name || name.trim().length < 2) return []
  const data = await scholarFetch<{ data: ScholarAuthor[] }>(
    `/author/search?query=${encodeURIComponent(name)}&limit=5&fields=name,affiliations,paperCount,citationCount,hIndex,papers.title,papers.fieldsOfStudy,papers.year`
  )
  if (!data?.data) return []
  return data.data.map(mapToOpenAlex)
}

export async function getAuthorById(authorId: string): Promise<OpenAlexAuthor | null> {
  const id = authorId.replace(/^https?:\/\/.*\/author\//, '')
  const data = await scholarFetch<ScholarAuthor>(
    `/author/${id}?fields=name,affiliations,paperCount,citationCount,hIndex,papers.title,papers.fieldsOfStudy,papers.year`
  )
  return data ? mapToOpenAlex(data) : null
}
