'use client'

import { useEffect, useRef } from 'react'
import * as d3 from 'd3'
import type { GraphData, GraphLink, GraphNode } from '@/types'

interface CitationGraphProps {
  data: GraphData
  width?: number
  height?: number
}

export function CitationGraph({ data, width = 720, height = 480 }: CitationGraphProps) {
  const svgRef = useRef<SVGSVGElement | null>(null)

  useEffect(() => {
    if (!svgRef.current) return

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    if (data.nodes.length === 0) {
      svg
        .append('text')
        .attr('x', width / 2)
        .attr('y', height / 2)
        .attr('text-anchor', 'middle')
        .attr('fill', '#444444')
        .attr('font-family', 'IBM Plex Mono, monospace')
        .attr('font-size', 12)
        .attr('letter-spacing', '0.1em')
        .text('NO NETWORK DATA')
      return
    }

    const nodes = data.nodes.map(n => ({ ...n })) as GraphNode[]
    const links = data.links.map(l => ({ ...l })) as GraphLink[]

    const simulation = d3
      .forceSimulation<GraphNode>(nodes)
      .force(
        'link',
        d3
          .forceLink<GraphNode, GraphLink>(links)
          .id(d => d.id)
          .distance(80)
          .strength(0.6)
      )
      .force('charge', d3.forceManyBody().strength(-220))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collide', d3.forceCollide().radius(28))

    const link = svg
      .append('g')
      .attr('stroke-opacity', 0.7)
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', d => (d.is_reciprocal ? '#ff4400' : '#333333'))
      .attr('stroke-width', d => Math.min(4, Math.max(1, Math.log(d.citation_count + 1))))

    const node = svg
      .append('g')
      .selectAll<SVGGElement, GraphNode>('g')
      .data(nodes)
      .join('g')
      .call(
        d3
          .drag<SVGGElement, GraphNode>()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart()
            d.fx = d.x
            d.fy = d.y
          })
          .on('drag', (event, d) => {
            d.fx = event.x
            d.fy = event.y
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0)
            d.fx = null
            d.fy = null
          })
      )

    node
      .append('rect')
      .attr('x', -10)
      .attr('y', -10)
      .attr('width', 20)
      .attr('height', 20)
      .attr('fill', '#000000')
      .attr('stroke', d =>
        d.risk_score >= 80
          ? '#ff0000'
          : d.risk_score >= 60
          ? '#ff4400'
          : d.risk_score >= 40
          ? '#ff8800'
          : '#ffffff'
      )
      .attr('stroke-width', 2)

    node
      .append('text')
      .attr('y', -16)
      .attr('text-anchor', 'middle')
      .attr('fill', '#ffffff')
      .attr('font-family', 'IBM Plex Mono, monospace')
      .attr('font-size', 10)
      .text(d => d.name.length > 18 ? d.name.slice(0, 16) + '..' : d.name)

    simulation.on('tick', () => {
      link
        .attr('x1', d => (typeof d.source === 'string' ? 0 : d.source.x ?? 0))
        .attr('y1', d => (typeof d.source === 'string' ? 0 : d.source.y ?? 0))
        .attr('x2', d => (typeof d.target === 'string' ? 0 : d.target.x ?? 0))
        .attr('y2', d => (typeof d.target === 'string' ? 0 : d.target.y ?? 0))
      node.attr('transform', d => `translate(${d.x ?? 0},${d.y ?? 0})`)
    })

    return () => {
      simulation.stop()
    }
  }, [data, width, height])

  return (
    <div className="border-2 border-watcher-border bg-black">
      <div className="border-b-2 border-watcher-border px-4 py-2 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted">
          CITATION NETWORK
        </span>
        <div className="flex gap-4 text-xs font-mono text-watcher-muted">
          <span>RECIPROCITY: {data.statistics.reciprocity_rate}%</span>
          <span>INTERNAL: {data.statistics.internal_citation_rate}%</span>
          <span>RECIPROCAL PAIRS: {data.statistics.total_reciprocal_pairs}</span>
        </div>
      </div>
      <svg ref={svgRef} width={width} height={height} className="block w-full" />
    </div>
  )
}
