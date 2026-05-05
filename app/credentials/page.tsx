'use client'

import { useRef, useState, FormEvent } from 'react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { AnchorProgress } from '@/components/credentials/AnchorProgress'

interface IssueResult {
  credentialId: string
  signature: string
  txHash: string | null
  contentHash: string
  publisherId: string
  anchorError: string | null
}

const INITIAL_FORM = {
  reviewerEmail: '',
  reviewerName: '',
  journalId: '',
  field: '',
  quality: 'high' as 'high' | 'acceptable' | 'poor',
  turnaroundDays: '14'
}

export default function CredentialsPage() {
  const [form, setForm] = useState(INITIAL_FORM)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<IssueResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const inFlight = useRef(false)

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (inFlight.current || loading) return
    inFlight.current = true
    setLoading(true)
    setResult(null)
    setError(null)
    try {
      const res = await fetch('/api/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewerEmail: form.reviewerEmail,
          reviewerName: form.reviewerName,
          journalId: form.journalId,
          field: form.field,
          quality: form.quality,
          turnaroundDays: parseInt(form.turnaroundDays, 10) || 0
        })
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.message || `Issue failed (HTTP ${res.status})`)
      }
      const json = await res.json()
      setResult(json.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
      inFlight.current = false
    }
  }

  function reset() {
    setForm(INITIAL_FORM)
    setResult(null)
    setError(null)
  }

  const showProgress = !!result

  return (
    <div className="space-y-10">
      <SectionHeader subtitle="Sign a verified review credential and anchor its hash on Sepolia.">
        CREDENTIAL ISSUANCE
      </SectionHeader>

      {!showProgress && (
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 lg:grid-cols-2 gap-6 border-2 border-watcher-border bg-watcher-surface p-6"
        >
          <Input
            label="Reviewer Email"
            value={form.reviewerEmail}
            onChange={e => update('reviewerEmail', e.target.value)}
            placeholder="reviewer@institution.edu"
            required
            disabled={loading}
          />
          <Input
            label="Reviewer Name"
            value={form.reviewerName}
            onChange={e => update('reviewerName', e.target.value)}
            placeholder="Dr. Jane Smith"
            required
            disabled={loading}
          />
          <Input
            label="Journal ID"
            value={form.journalId}
            onChange={e => update('journalId', e.target.value)}
            placeholder="J-COMP-SCI-001"
            required
            disabled={loading}
          />
          <Input
            label="Field"
            value={form.field}
            onChange={e => update('field', e.target.value)}
            placeholder="Computer Science"
            required
            disabled={loading}
          />
          <div className="w-full">
            <label className="block mb-2 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">
              Quality
            </label>
            <select
              value={form.quality}
              onChange={e =>
                update('quality', e.target.value as 'high' | 'acceptable' | 'poor')
              }
              disabled={loading}
              className="block w-full px-4 py-3 bg-black border-2 border-watcher-border text-white font-mono text-sm focus:border-white focus:outline-none disabled:opacity-50"
            >
              <option value="high">HIGH</option>
              <option value="acceptable">ACCEPTABLE</option>
              <option value="poor">POOR</option>
            </select>
          </div>
          <Input
            label="Turnaround (days)"
            type="number"
            min={1}
            max={365}
            value={form.turnaroundDays}
            onChange={e => update('turnaroundDays', e.target.value)}
            required
            disabled={loading}
          />
          <div className="lg:col-span-2 pt-4 border-t-2 border-watcher-border">
            <Button
              type="submit"
              disabled={loading}
              fullWidth
              aria-busy={loading}
            >
              {loading ? 'BROADCASTING. PLEASE WAIT...' : 'SIGN AND ANCHOR'}
            </Button>
            <p className="mt-2 font-mono text-xs text-watcher-muted text-center">
              The button locks once submitted. Sepolia confirmation typically takes 12–30 seconds.
            </p>
          </div>
        </form>
      )}

      {error && !showProgress && (
        <div className="border-2 border-watcher-critical bg-black p-4 font-mono text-sm text-watcher-critical">
          {error}
        </div>
      )}

      {showProgress && result && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <AnchorProgress
              txHash={result.txHash}
              signed={true}
              stored={true}
              anchorError={result.anchorError}
            />
            <div className="flex gap-3">
              <Button variant="ghost" onClick={reset}>
                ISSUE ANOTHER
              </Button>
              <a href="/credentials/history" className="contents">
                <Button variant="ghost">VIEW HISTORY</Button>
              </a>
            </div>
          </div>

          <div className="space-y-3 font-mono text-sm border-2 border-watcher-border bg-watcher-surface p-5">
            <div className="text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted mb-2">
              CREDENTIAL ARTIFACT
            </div>
            <Field label="ID" value={result.credentialId} mono />
            <Field label="PUBLISHER" value={result.publisherId} mono />
            <Field label="HASH" value={result.contentHash} mono truncate />
            <Field
              label="SIGNATURE"
              value={result.signature.slice(0, 64) + '…'}
              mono
            />
            <Field
              label="TX HASH"
              value={result.txHash || 'OFF-CHAIN ONLY'}
              mono
              truncate
            />
          </div>
        </div>
      )}
    </div>
  )
}

function Field({
  label,
  value,
  truncate
}: {
  label: string
  value: string
  mono?: boolean
  truncate?: boolean
}) {
  return (
    <div>
      <div className="text-xs text-watcher-muted uppercase tracking-[0.1em]">{label}</div>
      <div
        className={`text-white text-xs ${truncate ? 'truncate' : 'break-all'}`}
        title={value}
      >
        {value}
      </div>
    </div>
  )
}
