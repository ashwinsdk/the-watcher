import type { RiskLevel } from '@/types'
import { RISK_COLORS } from '@/constants'

interface ScoreDisplayProps {
  score: number
  level: RiskLevel
}

export function ScoreDisplay({ score, level }: ScoreDisplayProps) {
  const color = RISK_COLORS[level]

  return (
    <div className="border-2 p-8" style={{ borderColor: color }}>
      <div className="flex items-baseline gap-6">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted mb-2">
            RISK SCORE
          </div>
          <div className="font-mono font-bold text-7xl leading-none" style={{ color }}>
            {score.toString().padStart(3, '0')}
          </div>
        </div>
        <div className="border-l-2 border-watcher-border pl-6">
          <div className="text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted mb-2">
            LEVEL
          </div>
          <div
            className="font-mono font-bold text-2xl uppercase tracking-[0.1em]"
            style={{ color }}
          >
            {level}
          </div>
        </div>
      </div>
      <div className="mt-6 h-2 bg-watcher-raised relative">
        <div
          className="absolute top-0 left-0 h-full transition-all duration-700"
          style={{ width: `${score}%`, backgroundColor: color }}
        />
      </div>
    </div>
  )
}
