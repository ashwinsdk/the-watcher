'use client'

import { FormEvent, Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { useFormStorage } from '@/lib/hooks/useFormStorage'

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="font-mono text-xs text-watcher-muted">LOADING…</div>}>
      <LoginPageInner />
    </Suspense>
  )
}

function LoginPageInner() {
  const router = useRouter()
  const search = useSearchParams()
  const next = search.get('next') || '/dashboard'

  const [form, setForm, clearForm] = useFormStorage('tw-login', {
    displayName: '',
    publisherKey: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
        credentials: 'include'
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(body.message || `HTTP ${res.status}`)
      }
      // Don't retain the publisher key in localStorage after success
      clearForm()
      router.push(next)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-8">
      <SectionHeader subtitle="Editor / publisher login. Use the PUBLISHER_API_KEY from your environment.">
        EDITOR LOGIN
      </SectionHeader>

      <form onSubmit={onSubmit} className="border-2 border-watcher-border bg-watcher-surface p-6 space-y-4">
        <Input
          label="Display Name"
          placeholder="J. Editor"
          value={form.displayName}
          onChange={e => setForm({ ...form, displayName: e.target.value })}
          disabled={loading}
          required
        />
        <Input
          label="Publisher API Key"
          type="password"
          placeholder="set in .env.local as PUBLISHER_API_KEY"
          value={form.publisherKey}
          onChange={e => setForm({ ...form, publisherKey: e.target.value })}
          disabled={loading}
          required
        />
        {error && (
          <div className="font-mono text-xs text-watcher-critical">{error}</div>
        )}
        <div className="pt-3 border-t-2 border-watcher-border">
          <Button type="submit" disabled={loading} fullWidth>
            {loading ? 'AUTHENTICATING…' : 'LOG IN'}
          </Button>
          <p className="mt-3 font-mono text-xs text-watcher-muted text-center">
            Reviewer profiles are public — no login needed. Browse them on{' '}
            <a href="/profiles" className="text-white underline hover:no-underline">
              the profiles directory
            </a>
            .
          </p>
        </div>
      </form>
    </div>
  )
}
