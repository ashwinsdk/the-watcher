import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { getVerificationByShareToken } from '@/lib/db'
import { redactEmail, redactName } from '@/lib/redact'
import { ScoreDisplay } from '@/components/verification/ScoreDisplay'
import { FlagList } from '@/components/verification/FlagList'
import { FactorBreakdown } from '@/components/verification/FactorBreakdown'
import { SectionHeader } from '@/components/ui/SectionHeader'
import type { RiskLevel, RiskFlag, ScoringFactor } from '@/types'

export const dynamic = 'force-dynamic'

interface SharePageProps {
  params: { token: string }
}

export default async function SharePage({ params }: SharePageProps) {
  // Force header read so this page is treated as dynamic
  headers()
  const row = await getVerificationByShareToken(params.token)
  if (!row) notFound()

  const flags: RiskFlag[] = Array.isArray(row.flags) ? row.flags : []
  const factors: ScoringFactor[] = Array.isArray(row.factors) ? row.factors : []
  const claudeAnalysis = row.claude_analysis || {}

  return (
    <div className="space-y-10">
      <div>
        <div className="font-mono text-xs text-watcher-muted tracking-[0.2em] mb-2">
          PUBLIC SHARE / PII REDACTED
        </div>
        <SectionHeader subtitle={`Verified ${new Date(row.created_at).toISOString().slice(0, 16).replace('T', ' ')} — scorer ${row.scorer_version || 'unknown'}`}>
          VERIFICATION RECORD
        </SectionHeader>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ScoreDisplay
            score={row.risk_score}
            level={row.risk_level as RiskLevel}
          />
        </div>
        <div className="border-2 border-watcher-border bg-watcher-surface p-6">
          <div className="text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted mb-4">
            RECOMMENDATION
          </div>
          <div className="font-mono text-2xl font-bold text-white mb-3 break-all">
            {row.recommendation}
          </div>
          {claudeAnalysis.recommendation_reason && (
            <div className="text-sm text-watcher-muted">
              {claudeAnalysis.recommendation_reason}
            </div>
          )}
        </div>
      </div>

      <div>
        <SectionHeader index="A" subtitle="Identity is redacted; the structured signals are not.">
          REDACTED IDENTITY
        </SectionHeader>
        <div className="border-2 border-watcher-border bg-watcher-surface p-6 grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-sm">
          <Field label="REVIEWER" value={`${redactName(row.reviewer_name)} / ${redactEmail(row.reviewer_email)}`} />
          <Field label="AUTHOR" value={redactName(row.author_name)} />
          <Field label="JOURNAL" value={row.journal_id || '—'} />
          <Field label="EDITOR DECISION" value={row.editor_decision || 'NOT YET RECORDED'} />
        </div>
      </div>

      {claudeAnalysis.summary && (
        <div>
          <SectionHeader index="B">SUMMARY</SectionHeader>
          <div className="border-2 border-watcher-border bg-watcher-surface p-6">
            <p className="text-base text-white leading-relaxed">
              {claudeAnalysis.summary}
            </p>
          </div>
        </div>
      )}

      {flags.length > 0 && (
        <div>
          <SectionHeader index="C">FLAGS</SectionHeader>
          <FlagList flags={flags} />
        </div>
      )}

      {factors.length > 0 && (
        <div>
          <SectionHeader index="D">FACTOR BREAKDOWN</SectionHeader>
          <FactorBreakdown
            factors={factors}
            scorerVersion={row.scorer_version}
          />
        </div>
      )}
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-watcher-muted uppercase tracking-[0.1em] mb-1">
        {label}
      </div>
      <div className="text-white">{value}</div>
    </div>
  )
}
