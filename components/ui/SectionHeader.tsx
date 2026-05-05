import { ReactNode } from 'react'

interface SectionHeaderProps {
  children: ReactNode
  index?: string
  subtitle?: string
}

export function SectionHeader({ children, index, subtitle }: SectionHeaderProps) {
  return (
    <div className="border-b-2 border-watcher-border pb-3 mb-6">
      <div className="flex items-baseline gap-3">
        {index && (
          <span className="font-mono text-xs text-watcher-dim tracking-[0.1em]">
            {index}
          </span>
        )}
        <h2 className="font-bold text-base uppercase tracking-[0.15em] text-white">
          {children}
        </h2>
      </div>
      {subtitle && (
        <p className="mt-1 text-xs font-mono text-watcher-muted">{subtitle}</p>
      )}
    </div>
  )
}
