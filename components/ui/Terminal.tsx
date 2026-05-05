'use client'

import { useEffect, useRef } from 'react'

interface TerminalProps {
  lines: string[]
  prompt?: string
  showCursor?: boolean
}

export function Terminal({ lines, prompt = '>', showCursor = false }: TerminalProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight
    }
  }, [lines])

  return (
    <div
      ref={containerRef}
      className="border-2 border-watcher-border bg-black p-4 font-mono text-sm h-64 overflow-y-auto"
    >
      {lines.map((line, idx) => (
        <div key={idx} className="text-watcher-muted whitespace-pre-wrap">
          <span className="text-watcher-dim mr-2">{prompt}</span>
          <span className="text-white">{line}</span>
        </div>
      ))}
      {showCursor && (
        <div className="text-white">
          <span className="text-watcher-dim mr-2">{prompt}</span>
          <span className="cursor-blink" />
        </div>
      )}
    </div>
  )
}
