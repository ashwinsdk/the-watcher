import { getRecentVerifications } from '@/lib/db'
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
  created_at: string
}

export default async function DashboardPage() {
  const rows = (await getRecentVerifications(50)) as VerificationRow[]

  const total = rows.length
  const flagged = rows.filter(
    r => r.risk_level === 'CRITICAL' || r.risk_level === 'HIGH'
  ).length
  const cleared = rows.filter(r => r.risk_level === 'CLEAR' || r.risk_level === 'LOW').length
  const avgMs =
    total > 0 ? Math.round(rows.reduce((s, r) => s + (r.processing_ms || 0), 0) / total) : 0

  return (
    <div className="space-y-10">
      <SectionHeader subtitle="Recent verification activity, ranked by recency.">
        EDITOR DASHBOARD
      </SectionHeader>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'TOTAL VERIFICATIONS', value: total },
          { label: 'FLAGGED (HIGH/CRIT)', value: flagged },
          { label: 'CLEARED (LOW/CLEAR)', value: cleared },
          { label: 'AVG LATENCY (MS)', value: avgMs }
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
        columns={[
          {
            key: 'created_at',
            label: 'TIMESTAMP',
            render: v => new Date(v).toISOString().slice(0, 16).replace('T', ' ')
          },
          { key: 'reviewer_email', label: 'REVIEWER' },
          { key: 'author_name', label: 'AUTHOR' },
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
          { key: 'recommendation', label: 'RECOMMENDATION' }
        ]}
        rows={rows}
        emptyMessage="NO VERIFICATIONS LOGGED YET"
      />
    </div>
  )
}
