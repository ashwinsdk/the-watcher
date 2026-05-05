'use client'

interface Step {
  label: string
  status: 'pending' | 'active' | 'done' | 'error'
}

interface VerificationProgressProps {
  steps: Step[]
}

const STATUS_COLORS: Record<Step['status'], string> = {
  pending: 'text-watcher-dim border-watcher-dim',
  active: 'text-white border-white',
  done: 'text-watcher-low border-watcher-low',
  error: 'text-watcher-critical border-watcher-critical'
}

const STATUS_LABEL: Record<Step['status'], string> = {
  pending: 'WAIT',
  active: 'SCAN',
  done: 'DONE',
  error: 'FAIL'
}

export function VerificationProgress({ steps }: VerificationProgressProps) {
  return (
    <div className="border-2 border-watcher-border bg-watcher-surface">
      <div className="border-b-2 border-watcher-border px-4 py-2 text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted">
        VERIFICATION PIPELINE
      </div>
      <div className="divide-y divide-watcher-border">
        {steps.map((step, idx) => (
          <div key={idx} className="flex items-center gap-4 px-4 py-3">
            <span className="font-mono text-xs text-watcher-dim w-6">
              {String(idx + 1).padStart(2, '0')}
            </span>
            <span
              className={`font-mono text-xs border px-2 py-0.5 ${STATUS_COLORS[step.status]}`}
            >
              {STATUS_LABEL[step.status]}
            </span>
            <span
              className={`font-mono text-sm uppercase tracking-[0.05em] ${
                step.status === 'pending' ? 'text-watcher-dim' : 'text-white'
              }`}
            >
              {step.label}
            </span>
            {step.status === 'active' && (
              <span className="ml-auto font-mono text-xs text-watcher-muted">
                IN PROGRESS<span className="cursor-blink ml-1" />
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
