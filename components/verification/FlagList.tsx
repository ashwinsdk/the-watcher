import type { RiskFlag } from '@/types'
import { RiskBadge } from '@/components/ui/RiskBadge'

interface FlagListProps {
  flags: RiskFlag[]
}

export function FlagList({ flags }: FlagListProps) {
  if (flags.length === 0) {
    return (
      <div className="border-2 border-watcher-border p-6 font-mono text-sm uppercase tracking-[0.1em] text-watcher-muted text-center">
        NO FLAGS RAISED
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {flags.map((flag, idx) => (
        <div key={idx} className="border-2 border-watcher-border p-5 bg-watcher-surface">
          <div className="flex items-start justify-between mb-3 gap-4">
            <div>
              <div className="font-mono text-xs text-watcher-dim mb-1">
                {String(idx + 1).padStart(2, '0')} / {flag.category}
              </div>
              <div className="font-mono text-sm text-white">{flag.flag_id}</div>
            </div>
            <RiskBadge level={flag.severity} size="sm" />
          </div>
          <div className="space-y-2 text-sm">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">
                FINDING /{' '}
              </span>
              <span className="text-white">{flag.finding}</span>
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">
                EVIDENCE /{' '}
              </span>
              <span className="text-watcher-muted font-mono">{flag.evidence}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
