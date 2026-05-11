'use client'

import { useState } from 'react'
import type { EditorDecision } from '@/types'

interface DecisionCaptureProps {
  verificationId: string
  initial?: EditorDecision | null
  initialAt?: string | null
}

const OPTIONS: { decision: EditorDecision; label: string; help: string }[] = [
  { decision: 'INVITED', label: 'INVITED', help: 'Reviewer invitation sent.' },
  {
    decision: 'DISCLOSED',
    label: 'DISCLOSED',
    help: 'Invitation sent with conflict disclosure required.'
  },
  {
    decision: 'DECLINED',
    label: 'DECLINED',
    help: 'Reviewer rejected based on this report.'
  }
]

const COLOR: Record<EditorDecision, string> = {
  INVITED: 'border-watcher-low text-watcher-low',
  DISCLOSED: 'border-watcher-medium text-watcher-medium',
  DECLINED: 'border-watcher-critical text-watcher-critical'
}

const HOVER: Record<EditorDecision, string> = {
  INVITED: 'hover:bg-watcher-low hover:text-black',
  DISCLOSED: 'hover:bg-watcher-medium hover:text-black',
  DECLINED: 'hover:bg-watcher-critical hover:text-black'
}

export function DecisionCapture({
  verificationId,
  initial,
  initialAt
}: DecisionCaptureProps) {
  const [decision, setDecision] = useState<EditorDecision | null>(initial || null)
  const [decisionAt, setDecisionAt] = useState<string | null>(initialAt || null)
  const [editing, setEditing] = useState<boolean>(!initial)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function record(d: EditorDecision) {
    if (submitting) return
    setSubmitting(true)
    setError(null)
    try {
      const res = await fetch('/api/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ verificationId, decision: d })
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.message || `HTTP ${res.status}`)
      }
      setDecision(d)
      setDecisionAt(new Date().toISOString())
      setEditing(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record decision')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="border-2 border-watcher-border bg-watcher-surface">
      <div className="border-b-2 border-watcher-border px-4 py-2 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted">
          EDITOR DECISION CAPTURE
        </span>
        {decision && !editing && decisionAt && (
          <span className="font-mono text-xs text-watcher-muted">
            RECORDED {new Date(decisionAt).toISOString().slice(0, 16).replace('T', ' ')}
          </span>
        )}
      </div>

      <div className="p-4 space-y-3">
        {decision && !editing ? (
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <span
                className={`font-mono text-sm font-bold uppercase tracking-[0.15em] border-2 px-3 py-2 ${COLOR[decision]}`}
              >
                {decision}
              </span>
              <span className="font-mono text-xs text-watcher-muted">
                — labelled in audit log
              </span>
            </div>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="font-mono text-xs uppercase tracking-[0.15em] text-watcher-muted hover:text-white border border-watcher-border hover:border-white px-3 py-2"
            >
              CHANGE DECISION
            </button>
          </div>
        ) : (
          <>
            <div className="font-mono text-xs text-watcher-muted">
              Record what you decided. This builds the labelled dataset that
              tunes the scorer over time.
            </div>
            <div className="grid grid-cols-3 gap-3">
              {OPTIONS.map(o => (
                <button
                  key={o.decision}
                  onClick={() => record(o.decision)}
                  disabled={submitting}
                  className={`border-2 px-3 py-3 font-mono text-xs uppercase tracking-[0.1em] transition-colors disabled:cursor-not-allowed ${COLOR[o.decision]} ${HOVER[o.decision]}`}
                >
                  <div className="text-base font-bold">{o.label}</div>
                  <div className="mt-1 text-[10px] opacity-70 leading-tight">
                    {o.help}
                  </div>
                </button>
              ))}
            </div>
            {decision && (
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="block font-mono text-xs uppercase tracking-[0.15em] text-watcher-muted hover:text-white"
              >
                Cancel — keep current decision ({decision})
              </button>
            )}
            {error && (
              <div className="font-mono text-xs text-watcher-critical">
                {error}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
