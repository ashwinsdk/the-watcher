'use client'

import { useState } from 'react'
import { VerifyForm } from '@/components/verification/VerifyForm'
import { RiskReport } from '@/components/verification/RiskReport'
import { VerificationProgress } from '@/components/verification/VerificationProgress'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { Button } from '@/components/ui/Button'
import type { VerificationRequest, VerificationResult } from '@/types'

type StepStatus = 'pending' | 'active' | 'done' | 'error'

const PIPELINE_STEPS = [
  'PRESCREEN / GROQ LLAMA-3.1 8B',
  'ACADEMIC / IDENTITY LOOKUP',
  'ACADEMIC / RELATIONSHIP MAP',
  'POSTGRES / CREDENTIAL FETCH',
  'BLOCKCHAIN / SEPOLIA VERIFY',
  'RISK SCORER / DETERMINISTIC',
  'GROQ / LLAMA-3.3 70B ANALYSIS'
]

export default function VerifyPage() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<VerificationResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [steps, setSteps] = useState<StepStatus[]>(PIPELINE_STEPS.map(() => 'pending'))

  function advance(index: number, status: StepStatus) {
    setSteps(prev => {
      const next = [...prev]
      next[index] = status
      return next
    })
  }

  async function handleSubmit(data: VerificationRequest) {
    setLoading(true)
    setError(null)
    setResult(null)
    setSteps(PIPELINE_STEPS.map(() => 'pending'))

    let stepIdx = 0
    const ticker = setInterval(() => {
      if (stepIdx < PIPELINE_STEPS.length) {
        advance(stepIdx, 'active')
        if (stepIdx > 0) advance(stepIdx - 1, 'done')
        stepIdx++
      }
    }, 600)

    try {
      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })

      clearInterval(ticker)

      if (!res.ok) {
        setSteps(prev => prev.map(s => (s === 'active' ? 'error' : s)))
        const body = await res.json().catch(() => ({}))
        throw new Error(body.message || `Verification failed (HTTP ${res.status})`)
      }

      const json = (await res.json()) as VerificationResult
      setSteps(PIPELINE_STEPS.map(() => 'done'))
      setResult(json)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      setError(message)
      setSteps(prev => prev.map(s => (s === 'active' ? 'error' : s)))
    } finally {
      setLoading(false)
    }
  }

  function reset() {
    setResult(null)
    setError(null)
    setSteps(PIPELINE_STEPS.map(() => 'pending'))
  }

  return (
    <div className={`space-y-10 ${loading ? 'scan-line-active' : ''}`}>
      <div>
        <SectionHeader subtitle="Submit reviewer + author + field. Receive a deterministic risk report.">
          REVIEWER VERIFICATION
        </SectionHeader>
      </div>

      {!result && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <VerifyForm onSubmit={handleSubmit} loading={loading} />
          </div>
          <div className="lg:col-span-1 space-y-4">
            <VerificationProgress
              steps={PIPELINE_STEPS.map((label, i) => ({ label, status: steps[i] }))}
            />
            {error && (
              <div className="border-2 border-watcher-critical bg-black p-4 font-mono text-sm text-watcher-critical">
                <div className="text-xs font-bold uppercase tracking-[0.15em] mb-2">
                  ERROR
                </div>
                <div>{error}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {result && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="font-mono text-xs text-watcher-muted">
              VERIFIED / {new Date(result.verified_at).toISOString()}
            </div>
            <Button variant="ghost" onClick={reset}>
              NEW VERIFICATION
            </Button>
          </div>
          <RiskReport result={result} />
        </div>
      )}
    </div>
  )
}
