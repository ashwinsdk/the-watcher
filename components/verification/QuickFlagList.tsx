interface QuickFlagListProps {
  flags: string[]
}

export function QuickFlagList({ flags }: QuickFlagListProps) {
  if (!flags || flags.length === 0) {
    return (
      <div className="border-2 border-watcher-border p-4 font-mono text-xs uppercase tracking-[0.1em] text-watcher-muted text-center">
        NO PRESCREEN FLAGS
      </div>
    )
  }
  return (
    <div className="border-2 border-watcher-border bg-watcher-surface">
      <div className="border-b-2 border-watcher-border px-4 py-2 text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted">
        PRESCREEN QUICK FLAGS
      </div>
      <div className="p-4 flex flex-wrap gap-2">
        {flags.map((f, i) => (
          <span
            key={i}
            className="font-mono text-xs uppercase tracking-[0.1em] border-2 border-watcher-medium text-watcher-medium px-2 py-1"
          >
            {f}
          </span>
        ))}
      </div>
    </div>
  )
}
