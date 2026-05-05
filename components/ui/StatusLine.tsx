interface StatusLineProps {
  label: string
  value: string
  status?: 'ok' | 'warn' | 'error' | 'idle'
}

const STATUS_DOT: Record<NonNullable<StatusLineProps['status']>, string> = {
  ok: 'bg-watcher-low',
  warn: 'bg-watcher-medium',
  error: 'bg-watcher-critical',
  idle: 'bg-watcher-dim'
}

export function StatusLine({ label, value, status = 'idle' }: StatusLineProps) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-watcher-border last:border-b-0">
      <div className="flex items-center gap-3">
        <span className={`inline-block w-2 h-2 ${STATUS_DOT[status]}`} />
        <span className="text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">
          {label}
        </span>
      </div>
      <span className="font-mono text-sm text-white">{value}</span>
    </div>
  )
}
