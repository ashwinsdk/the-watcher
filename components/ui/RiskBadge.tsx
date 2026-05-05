import type { RiskLevel } from '@/types'

interface RiskBadgeProps {
  level: RiskLevel
  size?: 'sm' | 'md' | 'lg'
}

const COLOR_CLASSES: Record<RiskLevel, string> = {
  CRITICAL: 'border-watcher-critical text-watcher-critical',
  HIGH: 'border-watcher-high text-watcher-high',
  MEDIUM: 'border-watcher-medium text-watcher-medium',
  LOW: 'border-watcher-low text-watcher-low',
  CLEAR: 'border-white text-white'
}

const SIZE_CLASSES: Record<NonNullable<RiskBadgeProps['size']>, string> = {
  sm: 'px-2 py-1 text-xs',
  md: 'px-3 py-1.5 text-sm',
  lg: 'px-4 py-2 text-base'
}

export function RiskBadge({ level, size = 'md' }: RiskBadgeProps) {
  return (
    <span
      className={`inline-block border-2 font-mono font-bold uppercase tracking-[0.1em] ${COLOR_CLASSES[level]} ${SIZE_CLASSES[size]}`}
    >
      {level}
    </span>
  )
}
