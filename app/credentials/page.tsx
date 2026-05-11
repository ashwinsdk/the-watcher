'use client'

import { Suspense, useEffect, useRef, useState, FormEvent } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { AnchorProgress } from '@/components/credentials/AnchorProgress'
import { useFormStorage } from '@/lib/hooks/useFormStorage'

export default function CredentialsPage() {
  return (
    <Suspense fallback={<div className="font-mono text-xs text-watcher-muted">LOADING…</div>}>
      <CredentialsPageInner />
    </Suspense>
  )
}

interface IssueResult {
  credentialId: string
  signature: string
  txHash: string | null
  contentHash: string
  publisherId: string
  anchorError: string | null
}

interface IssueForm {
  reviewerEmail: string
  reviewerName: string
  journalId: string
  field: string
  quality: 'high' | 'acceptable' | 'poor'
  turnaroundDays: string
  // Carries provenance back to the audit log when set
  fromVerificationId: string
}

const DEFAULTS: IssueForm = {
  reviewerEmail: '',
  reviewerName: '',
  journalId: '',
  field: '',
  quality: 'high',
  turnaroundDays: '14',
  fromVerificationId: ''
}

function CredentialsPageInner() {
  const search = useSearchParams()
  const fromId = search.get('from') || null

  const [form, setForm, clearForm] = useFormStorage<IssueForm>(
    'tw-credentials-form',
    DEFAULTS
  )
  const [loading, setLoading] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<IssueResult | null>(null)
  const [prefilling, setPrefilling] = useState<string | null>(null)
  const inFlight = useRef(false)
  const prefilledRef = useRef<string | null>(null)

  // Pre-fill from a verification when ?from=<id> is present.
  useEffect(() => {
    if (!fromId) return
    if (prefilledRef.current === fromId) return
    prefilledRef.current = fromId
    setPrefilling(fromId)
    fetch(`/api/verifications/${fromId}`, { credentials: 'include' })
      .then(async res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const body = await res.json()
        const v = body.data
        setForm(prev => ({
          ...prev,
          reviewerEmail: v.reviewer_email || prev.reviewerEmail,
          reviewerName: v.reviewer_name || prev.reviewerName,
          journalId: v.journal_id || prev.journalId,
          field: v.claimed_field || prev.field,
          fromVerificationId: v.id
        }))
      })
      .catch(err =>
        setError(err instanceof Error ? err.message : 'Could not load verification')
      )
      .finally(() => setPrefilling(null))
  }, [fromId, setForm])

  function update<K extends keyof IssueForm>(key: K, value: IssueForm[K]) {
    setForm({ ...form, [key]: value })
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (inFlight.current || loading) return
    inFlight.current = true
    setLoading(true)
    setResult(null)
    setError(null)
    setAuthError(null)
    try {
      const res = await fetch('/api/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          reviewerEmail: form.reviewerEmail,
          reviewerName: form.reviewerName,
          journalId: form.journalId,
          field: form.field,
          quality: form.quality,
          turnaroundDays: parseInt(form.turnaroundDays, 10) || 0
        })
      })
      const body = await res.json().catch(() => ({}))
      if (res.status === 401) {
        setAuthError(
          body.message || 'Publisher login required to issue credentials.'
        )
        return
      }
      if (!res.ok) {
        throw new Error(body.message || `HTTP ${res.status}`)
      }
      setResult(body.data)
      clearForm()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
      inFlight.current = false
    }
  }

  function reset() {
    clearForm()
    setResult(null)
    setError(null)
    setAuthError(null)
  }

  const showProgress = !!result

  return (
    <div className="space-y-10">
      <SectionHeader subtitle="Sign a verified review credential and anchor its hash on Sepolia.">
        CREDENTIAL ISSUANCE
      </SectionHeader>

      {fromId && form.fromVerificationId && (
        <div className="border-2 border-watcher-low bg-watcher-surface p-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="font-mono text-xs">
            <span className="text-watcher-muted">PRE-FILLED FROM VERIFICATION / </span>
            <Link
              href={`/verifications/${form.fromVerificationId}`}
              className="text-watcher-low hover:underline"
            >
              {form.fromVerificationId}
            </Link>
          </div>
          <button
            type="button"
            onClick={reset}
            className="font-mono text-xs uppercase tracking-[0.15em] text-watcher-muted hover:text-watcher-critical"
          >
            CLEAR &amp; START OVER
          </button>
        </div>
      )}

      {prefilling && (
        <div className="border-2 border-watcher-border bg-watcher-surface p-4 font-mono text-xs text-watcher-muted">
          LOADING VERIFICATION {prefilling}…
        </div>
      )}

      {authError && (
        <div className="border-2 border-watcher-critical bg-black p-5 space-y-3">
          <div className="font-mono text-xs uppercase tracking-[0.15em] text-watcher-critical">
            AUTHENTICATION REQUIRED
          </div>
          <div className="text-sm text-white">{authError}</div>
          <Link
            href={`/login?next=${encodeURIComponent(`/credentials${fromId ? `?from=${fromId}` : ''}`)}`}
            className="inline-block font-mono text-xs uppercase tracking-[0.15em] text-white border-2 border-white px-4 py-2 hover:bg-white hover:text-black"
          >
            LOG IN TO CONTINUE &rarr;
          </Link>
        </div>
      )}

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
            placeholder="J-COMP-SCI-001 or journal name"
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
          <div className="lg:col-span-2 pt-4 border-t-2 border-watcher-border space-y-2">
            <Button type="submit" disabled={loading} fullWidth aria-busy={loading}>
              {loading ? 'BROADCASTING. PLEASE WAIT...' : 'SIGN AND ANCHOR'}
            </Button>
            <button
              type="button"
              onClick={reset}
              disabled={loading}
              className="block w-full font-mono text-xs uppercase tracking-[0.15em] text-watcher-muted hover:text-white py-2 disabled:opacity-50"
            >
              Clear form &middot; values are saved automatically across reloads
            </button>
            <p className="font-mono text-xs text-watcher-muted text-center">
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
            <div className="flex gap-3 flex-wrap">
              <Button variant="ghost" onClick={reset}>
                ISSUE ANOTHER
              </Button>
              <Link href="/credentials/history">
                <Button variant="ghost">VIEW HISTORY</Button>
              </Link>
              {form.fromVerificationId && (
                <Link href={`/verifications/${form.fromVerificationId}`}>
                  <Button variant="ghost">BACK TO VERIFICATION</Button>
                </Link>
              )}
            </div>
          </div>

          <div className="space-y-3 font-mono text-sm border-2 border-watcher-border bg-watcher-surface p-5">
            <div className="text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted mb-2">
              CREDENTIAL ARTIFACT
            </div>
            <Field label="ID" value={result.credentialId} />
            <Field label="PUBLISHER" value={result.publisherId} />
            <Field label="HASH" value={result.contentHash} truncate />
            <Field
              label="SIGNATURE"
              value={result.signature.slice(0, 64) + '…'}
            />
            <Field
              label="TX HASH"
              value={result.txHash || 'OFF-CHAIN ONLY'}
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
