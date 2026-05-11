interface ScoreDeltaProps {
  current: number
  previous: number | null | undefined
  previousAt: string | null | undefined
}

export function ScoreDelta({ current, previous, previousAt }: ScoreDeltaProps) {
  if (previous === null || previous === undefined) {
    return (
      <div className="font-mono text-xs text-watcher-muted uppercase tracking-[0.1em]">
        FIRST VERIFICATION FOR THIS REVIEWER
      </div>
    )
  }
  const delta = current - previous
  const arrow = delta > 0 ? '+' : delta < 0 ? '-' : '='
  const color =
    delta > 10
      ? 'text-watcher-critical'
      : delta > 0
      ? 'text-watcher-medium'
      : delta < -10
      ? 'text-watcher-low'
      : 'text-white'
  const dateStr = previousAt
    ? new Date(previousAt).toISOString().slice(0, 10)
    : '?'
  return (
    <div className="font-mono text-xs uppercase tracking-[0.1em]">
      <span className="text-watcher-muted">RE-VERIFY DELTA / </span>
      <span className="text-white">{previous}</span>
      <span className="text-watcher-muted"> &rarr; </span>
      <span className="text-white">{current}</span>
      <span className={`ml-3 ${color}`}>
        {arrow}
        {Math.abs(delta)}
      </span>
      <span className="ml-3 text-watcher-muted">SINCE {dateStr}</span>
    </div>
  )
}
