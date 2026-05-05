import { CROSSREF_BASE_URL } from '@/constants'

const HEADERS = {
  'User-Agent': 'TheWatcher/1.0 (mailto:admin@the-watcher.app)'
}

export async function getDoiMetadata(doi: string): Promise<any | null> {
  if (!doi) return null
  try {
    const cleaned = doi.replace(/^https?:\/\/(dx\.)?doi\.org\//, '')
    const res = await fetch(`${CROSSREF_BASE_URL}/works/${encodeURIComponent(cleaned)}`, {
      headers: HEADERS,
      next: { revalidate: 86400 }
    })
    if (!res.ok) return null
    const data = await res.json()
    return data?.message || null
  } catch (err) {
    console.error('[CROSSREF]', err)
    return null
  }
}

export async function searchWorksByTitle(title: string, limit = 5): Promise<any[]> {
  if (!title) return []
  try {
    const url = `${CROSSREF_BASE_URL}/works?query.title=${encodeURIComponent(title)}&rows=${limit}`
    const res = await fetch(url, { headers: HEADERS, next: { revalidate: 3600 } })
    if (!res.ok) return []
    const data = await res.json()
    return data?.message?.items || []
  } catch (err) {
    console.error('[CROSSREF]', err)
    return []
  }
}
