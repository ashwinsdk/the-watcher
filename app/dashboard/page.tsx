import { getRecentVerifications } from '@/lib/db'
import { redactEmail, redactName } from '@/lib/redact'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { DataTable } from '@/components/ui/DataTable'
import { RiskBadge } from '@/components/ui/RiskBadge'
import type { RiskLevel } from '@/types'

export const dynamic = 'force-dynamic'

interface VerificationRow {
  id: string
  reviewer_email: string
  reviewer_name: string
  author_name: string
  journal_id: string | null
  risk_score: number
  risk_level: string
  recommendation: string
  processing_ms: number
  editor_decision: string | null
  scorer_version: string | null
  created_at: string
}

export default async function DashboardPage() {
  const raw = (await getRecentVerifications(50)) as VerificationRow[]

  // PII redaction at the rendering boundary so the table never exposes raw email.
  const rows = raw.map(r => ({
    ...r,
    reviewer_email_redacted: redactEmail(r.reviewer_email),
    reviewer_name_redacted: redactName(r.reviewer_name),
    author_name_redacted: redactName(r.author_name)
  }))

  const total = rows.length
  const flagged = rows.filter(
    r => r.risk_level === 'CRITICAL' || r.risk_level === 'HIGH'
  ).length
  const cleared = rows.filter(r => r.risk_level === 'CLEAR' || r.risk_level === 'LOW').length
  const decided = rows.filter(r => r.editor_decision).length
  const avgMs =
    total > 0 ? Math.round(rows.reduce((s, r) => s + (r.processing_ms || 0), 0) / total) : 0

  return (
    <div className="space-y-10">
      <SectionHeader subtitle="Recent verification activity (PII redacted), ranked by recency.">
        EDITOR DASHBOARD
      </SectionHeader>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'TOTAL', value: total },
          { label: 'FLAGGED', value: flagged },
          { label: 'CLEARED', value: cleared },
          { label: 'DECIDED', value: decided },
          { label: 'AVG MS', value: avgMs }
        ].map(s => (
          <div key={s.label} className="border-2 border-watcher-border bg-watcher-surface p-5">
            <div className="font-mono text-3xl font-bold text-white mb-2">{s.value}</div>
            <div className="text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">
              {s.label}
            </div>
          </div>
        ))}
      </div>

      <DataTable
        rowHref={row => `/verifications/${row.id}`}
        columns={[
          {
            key: 'created_at',
            label: 'TIMESTAMP',
            render: v => new Date(v).toISOString().slice(0, 16).replace('T', ' ')
          },
          {
            key: 'reviewer_email_redacted',
            label: 'REVIEWER',
            render: (v, row) => (
              <div>
                <div className="text-white">{row.reviewer_name_redacted}</div>
                <div className="text-watcher-muted text-xs">{v}</div>
              </div>
            )
          },
          {
            key: 'author_name_redacted',
            label: 'AUTHOR',
            render: v => <span className="text-white">{v}</span>
          },
          { key: 'journal_id', label: 'JOURNAL' },
          {
            key: 'risk_level',
            label: 'RISK',
            render: v => <RiskBadge level={v as RiskLevel} size="sm" />
          },
          {
            key: 'risk_score',
            label: 'SCORE',
            render: v => <span className="font-mono">{String(v).padStart(3, '0')}</span>
          },
          { key: 'recommendation', label: 'RECOMMENDATION' },
          {
            key: 'editor_decision',
            label: 'DECISION',
            render: v =>
              v ? (
                <span
                  className={`font-mono text-xs uppercase border px-2 py-0.5 ${
                    v === 'DECLINED'
                      ? 'border-watcher-critical text-watcher-critical'
                      : v === 'DISCLOSED'
                      ? 'border-watcher-medium text-watcher-medium'
                      : 'border-watcher-low text-watcher-low'
                  }`}
                >
                  {v}
                </span>
              ) : (
                <span className="text-watcher-dim">—</span>
              )
          },
          {
            key: 'scorer_version',
            label: 'SCORER',
            render: v => <span className="text-watcher-muted">{v || '—'}</span>
          }
        ]}
        rows={rows}
        emptyMessage="NO VERIFICATIONS LOGGED YET"
      />
    </div>
  )
}
