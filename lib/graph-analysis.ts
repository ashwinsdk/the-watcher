import type { GraphData, GraphLink, GraphNode } from '@/types'

interface RawAuthor {
  id: string
  name: string
  publicationCount: number
  riskScore?: number
}

interface RawCitation {
  source: string
  target: string
  count: number
}

export function buildGraph(
  authors: RawAuthor[],
  citations: RawCitation[]
): GraphData {
  const nodes: GraphNode[] = authors.map(a => ({
    id: a.id,
    name: a.name,
    openalex_id: a.id,
    risk_score: a.riskScore ?? 0,
    publication_count: a.publicationCount
  }))

  const edgeMap = new Map<string, RawCitation>()
  for (const c of citations) {
    const key = `${c.source}->${c.target}`
    const existing = edgeMap.get(key)
    if (existing) existing.count += c.count
    else edgeMap.set(key, { ...c })
  }

  const links: GraphLink[] = []
  const reciprocalKeys = new Set<string>()

  for (const [key, c] of edgeMap.entries()) {
    const reverseKey = `${c.target}->${c.source}`
    const isReciprocal = edgeMap.has(reverseKey)
    if (isReciprocal) {
      const pairKey = [c.source, c.target].sort().join('|')
      reciprocalKeys.add(pairKey)
    }
    links.push({
      source: c.source,
      target: c.target,
      citation_count: c.count,
      is_reciprocal: isReciprocal
    })
  }

  const totalEdges = links.length
  const reciprocalPairs = reciprocalKeys.size
  const reciprocityRate =
    totalEdges > 0 ? Math.round(((reciprocalPairs * 2) / totalEdges) * 100) : 0

  const internalNodeIds = new Set(nodes.map(n => n.id))
  const internalCount = links.filter(
    l =>
      internalNodeIds.has(typeof l.source === 'string' ? l.source : l.source.id) &&
      internalNodeIds.has(typeof l.target === 'string' ? l.target : l.target.id)
  ).length
  const internalRate = totalEdges > 0 ? Math.round((internalCount / totalEdges) * 100) : 0

  return {
    nodes,
    links,
    statistics: {
      reciprocity_rate: reciprocityRate,
      internal_citation_rate: internalRate,
      total_reciprocal_pairs: reciprocalPairs
    }
  }
}

export function detectReciprocalCluster(graph: GraphData, minSize = 3): string[] {
  const adj = new Map<string, Set<string>>()
  for (const link of graph.links) {
    if (!link.is_reciprocal) continue
    const s = typeof link.source === 'string' ? link.source : link.source.id
    const t = typeof link.target === 'string' ? link.target : link.target.id
    if (!adj.has(s)) adj.set(s, new Set())
    if (!adj.has(t)) adj.set(t, new Set())
    adj.get(s)!.add(t)
    adj.get(t)!.add(s)
  }

  const visited = new Set<string>()
  let largest: string[] = []

  for (const start of adj.keys()) {
    if (visited.has(start)) continue
    const queue = [start]
    const cluster: string[] = []
    while (queue.length > 0) {
      const node = queue.shift()!
      if (visited.has(node)) continue
      visited.add(node)
      cluster.push(node)
      for (const next of adj.get(node) || []) {
        if (!visited.has(next)) queue.push(next)
      }
    }
    if (cluster.length >= minSize && cluster.length > largest.length) {
      largest = cluster
    }
  }

  return largest
}

export function placeholderGraphForAuthor(
  authorId: string,
  authorName: string
): GraphData {
  const nodes: GraphNode[] = [
    {
      id: authorId,
      name: authorName,
      openalex_id: authorId,
      risk_score: 0,
      publication_count: 0
    }
  ]
  return {
    nodes,
    links: [],
    statistics: {
      reciprocity_rate: 0,
      internal_citation_rate: 0,
      total_reciprocal_pairs: 0
    }
  }
}
