import type { ScoringFactor } from '@/types'

interface FactorBreakdownProps {
  factors: ScoringFactor[]
  scorerVersion?: string
}

export function FactorBreakdown({ factors, scorerVersion }: FactorBreakdownProps) {
  return (
    <div className="border-2 border-watcher-border bg-watcher-surface">
      <div className="border-b-2 border-watcher-border px-4 py-2 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted">
          DETERMINISTIC FACTOR BREAKDOWN
        </span>
        {scorerVersion && (
          <span className="font-mono text-xs text-watcher-muted">
            SCORER {scorerVersion}
          </span>
        )}
      </div>
      <div className="divide-y divide-watcher-border">
        {factors.map(f => {
          const contribution = Math.round((f.score * f.weight) / 100)
          return (
            <div key={f.name} className="px-4 py-3 flex items-center gap-4">
              <span
                className={`font-mono text-xs border px-2 py-0.5 ${
                  f.triggered
                    ? 'border-watcher-medium text-watcher-medium'
                    : 'border-watcher-dim text-watcher-dim'
                }`}
              >
                {f.triggered ? 'FIRED' : 'CLEAR'}
              </span>
              <div className="flex-1 min-w-0">
                <div className="font-mono text-sm uppercase tracking-[0.05em] text-white">
                  {f.name}
                </div>
                <div className="font-mono text-xs text-watcher-muted truncate">
                  {f.description}
                </div>
              </div>
              <div className="w-24 h-2 bg-watcher-raised border border-watcher-border relative">
                <div
                  className="absolute inset-y-0 left-0 bg-white"
                  style={{ width: `${f.score}%` }}
                />
              </div>
              <span className="font-mono text-xs text-watcher-muted w-10 text-right">
                {f.weight}%
              </span>
              <span className="font-mono text-sm font-bold text-white w-10 text-right">
                +{contribution}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
