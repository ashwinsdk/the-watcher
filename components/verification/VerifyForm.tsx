'use client'

import { useState, FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { useFormStorage } from '@/lib/hooks/useFormStorage'
import type { VerificationRequest } from '@/types'

interface VerifyFormProps {
  onSubmit: (data: VerificationRequest) => void
  loading: boolean
  storageKey?: string
}

const DEFAULTS: VerificationRequest = {
  reviewer_email: '',
  reviewer_name: '',
  reviewer_orcid: '',
  claimed_field: '',
  claimed_institution: '',
  author_name: '',
  author_institution: '',
  journal_name: '',
  paper_title: ''
}

export function VerifyForm({
  onSubmit,
  loading,
  storageKey = 'tw-verify-form'
}: VerifyFormProps) {
  const [form, setForm, clearForm] = useFormStorage<VerificationRequest>(
    storageKey,
    DEFAULTS
  )

  const [errors, setErrors] = useState<Partial<Record<keyof VerificationRequest, string>>>({})

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const newErrors: typeof errors = {}
    if (!form.reviewer_email.includes('@')) newErrors.reviewer_email = 'Valid email required'
    if (form.reviewer_name.trim().length < 2) newErrors.reviewer_name = 'Name required'
    if (form.claimed_field.trim().length < 2) newErrors.claimed_field = 'Field required'
    if (form.author_name.trim().length < 2) newErrors.author_name = 'Author name required'
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return
    onSubmit(form)
  }

  function update(key: keyof VerificationRequest, value: string) {
    setForm({ ...form, [key]: value })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div>
        <SectionHeader index="01" subtitle="The reviewer being suggested or invited">
          REVIEWER IDENTITY
        </SectionHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Reviewer Email"
            placeholder="reviewer@institution.edu"
            value={form.reviewer_email}
            onChange={e => update('reviewer_email', e.target.value)}
            error={errors.reviewer_email}
            disabled={loading}
          />
          <Input
            label="Reviewer Name"
            placeholder="Dr. Jane Smith"
            value={form.reviewer_name}
            onChange={e => update('reviewer_name', e.target.value)}
            error={errors.reviewer_name}
            disabled={loading}
          />
          <Input
            label="Claimed Field"
            placeholder="Computer Science"
            value={form.claimed_field}
            onChange={e => update('claimed_field', e.target.value)}
            error={errors.claimed_field}
            disabled={loading}
          />
          <Input
            label="Claimed Institution"
            placeholder="University of ..."
            value={form.claimed_institution || ''}
            onChange={e => update('claimed_institution', e.target.value)}
            disabled={loading}
          />
          <Input
            label="ORCID iD (optional, hard identity binding)"
            placeholder="0000-0002-1825-0097"
            value={form.reviewer_orcid || ''}
            onChange={e => update('reviewer_orcid', e.target.value)}
            disabled={loading}
          />
        </div>
      </div>

      <div>
        <SectionHeader index="02" subtitle="The author of the manuscript under review">
          SUBMITTING AUTHOR
        </SectionHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Author Name"
            placeholder="Dr. John Doe"
            value={form.author_name}
            onChange={e => update('author_name', e.target.value)}
            error={errors.author_name}
            disabled={loading}
          />
          <Input
            label="Author Institution"
            placeholder="University of ..."
            value={form.author_institution || ''}
            onChange={e => update('author_institution', e.target.value)}
            disabled={loading}
          />
        </div>
      </div>

      <div>
        <SectionHeader index="03" subtitle="Optional context for the audit log">
          SUBMISSION CONTEXT
        </SectionHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Journal"
            placeholder="Journal of ..."
            value={form.journal_name || ''}
            onChange={e => update('journal_name', e.target.value)}
            disabled={loading}
          />
          <Input
            label="Paper Title"
            placeholder="Title of submission"
            value={form.paper_title || ''}
            onChange={e => update('paper_title', e.target.value)}
            disabled={loading}
          />
        </div>
      </div>

      <div className="pt-4 border-t-2 border-watcher-border space-y-2">
        <Button type="submit" disabled={loading} fullWidth>
          {loading ? 'SCANNING...' : 'INITIATE VERIFICATION'}
        </Button>
        <button
          type="button"
          onClick={() => clearForm()}
          disabled={loading}
          className="block w-full font-mono text-xs uppercase tracking-[0.15em] text-watcher-muted hover:text-white py-2 disabled:opacity-50"
        >
          Clear form &middot; values are saved automatically across reloads
        </button>
      </div>
    </form>
  )
}
