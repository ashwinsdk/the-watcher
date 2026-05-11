import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getVerificationById, getReviewerByEmail } from '@/lib/db'
import { redactEmail, redactName } from '@/lib/redact'
import { ScoreDisplay } from '@/components/verification/ScoreDisplay'
import { FlagList } from '@/components/verification/FlagList'
import { FactorBreakdown } from '@/components/verification/FactorBreakdown'
import { QuickFlagList } from '@/components/verification/QuickFlagList'
import { DataSourcesPanel } from '@/components/verification/DataSourcesPanel'
import { DecisionCapture } from '@/components/verification/DecisionCapture'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { StatusLine } from '@/components/ui/StatusLine'
import { readSessionKey } from '@/lib/session'
import type {
  RiskFlag,
  RiskLevel,
  ScoringFactor,
  DataSourceTrace
} from '@/types'

export const dynamic = 'force-dynamic'

interface VerificationDetailPageProps {
  params: { id: string }
}

export default async function VerificationDetailPage({
  params
}: VerificationDetailPageProps) {
  const row = await getVerificationById(params.id)
  if (!row) notFound()

  const reviewer = await getReviewerByEmail(row.reviewer_email)
  const profileSlug = reviewer?.slug || reviewer?.id || null

  const flags: RiskFlag[] = Array.isArray(row.flags) ? row.flags : []
  const factors: ScoringFactor[] = Array.isArray(row.factors) ? row.factors : []
  const prescreenFlags: string[] = Array.isArray(row.prescreen_flags)
    ? row.prescreen_flags
    : []
  const claudeAnalysis = row.claude_analysis || {}
  const dataSourceTrace: DataSourceTrace | null = claudeAnalysis?.data_source_trace || null
  const isLoggedIn = !!readSessionKey()

  // One-click "issue credential" link pre-fills the credentials form via ?from
  const issueLink = `/credentials?from=${encodeURIComponent(row.id)}`

  return (
    <div className="space-y-10">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <div className="font-mono text-xs text-watcher-muted tracking-[0.2em] mb-2">
            VERIFICATION DETAIL / {row.id}
          </div>
          <SectionHeader
            subtitle={`Verified ${new Date(row.created_at).toISOString().slice(0, 16).replace('T', ' ')} — scorer ${row.scorer_version || 'unknown'}`}
          >
            REPORT
          </SectionHeader>
        </div>
        <div className="flex gap-3 flex-wrap">
          <Link
            href="/dashboard"
            className="font-mono text-xs uppercase tracking-[0.15em] text-watcher-muted hover:text-white border border-watcher-border hover:border-white px-3 py-2"
          >
            &larr; DASHBOARD
          </Link>
          {profileSlug && (
            <Link
              href={`/profile/${profileSlug}`}
              className="font-mono text-xs uppercase tracking-[0.15em] text-watcher-muted hover:text-white border border-watcher-border hover:border-white px-3 py-2"
            >
              REVIEWER PROFILE
            </Link>
          )}
          {row.share_token && (
            <Link
              href={`/share/${row.share_token}`}
              className="font-mono text-xs uppercase tracking-[0.15em] text-watcher-muted hover:text-white border border-watcher-border hover:border-white px-3 py-2"
            >
              PUBLIC SHARE
            </Link>
          )}
          {isLoggedIn ? (
            <Link
              href={issueLink}
              className="font-mono text-xs uppercase tracking-[0.15em] text-watcher-low hover:bg-watcher-low hover:text-black border-2 border-watcher-low px-3 py-2"
            >
              ISSUE CREDENTIAL &rarr;
            </Link>
          ) : (
            <Link
              href={`/login?next=${encodeURIComponent(issueLink)}`}
              className="font-mono text-xs uppercase tracking-[0.15em] text-white hover:bg-white hover:text-black border-2 border-white px-3 py-2"
            >
              LOG IN TO ISSUE
            </Link>
          )}
        </div>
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

      <section>
        <SectionHeader index="A" subtitle="Identity is shown only to logged-in publishers and editors. PII is masked.">
          IDENTITY (REDACTED)
        </SectionHeader>
        <div className="border-2 border-watcher-border bg-watcher-surface p-6 space-y-1">
          <StatusLine
            label="REVIEWER"
            value={`${redactName(row.reviewer_name)} / ${redactEmail(row.reviewer_email)}`}
            status="ok"
          />
          {profileSlug && (
            <StatusLine
              label="PROFILE"
              value={`/profile/${profileSlug}`}
              status="ok"
            />
          )}
          <StatusLine label="ORCID" value={row.reviewer_orcid || 'NOT PROVIDED'} status="idle" />
          <StatusLine label="AUTHOR" value={redactName(row.author_name)} status="ok" />
          <StatusLine label="JOURNAL" value={row.journal_id || '—'} status="idle" />
          <StatusLine label="PAPER" value={row.paper_title || '—'} status="idle" />
          <StatusLine
            label="EDITOR DECISION"
            value={row.editor_decision || 'NOT YET RECORDED'}
            status={row.editor_decision ? 'ok' : 'warn'}
          />
        </div>
      </section>

      {claudeAnalysis.summary && (
        <section>
          <SectionHeader index="B">SUMMARY</SectionHeader>
          <div className="border-2 border-watcher-border bg-watcher-surface p-6">
            <p className="text-base text-white leading-relaxed">
              {claudeAnalysis.summary}
            </p>
          </div>
        </section>
      )}

      {flags.length > 0 && (
        <section>
          <SectionHeader index="C" subtitle={`${flags.length} flag(s) raised`}>
            FLAGS
          </SectionHeader>
          <FlagList flags={flags} />
        </section>
      )}

      {factors.length > 0 && (
        <section>
          <SectionHeader index="D" subtitle="Deterministic — replayable from scorer version below.">
            FACTOR BREAKDOWN
          </SectionHeader>
          <FactorBreakdown factors={factors} scorerVersion={row.scorer_version} />
        </section>
      )}

      {prescreenFlags.length > 0 && (
        <section>
          <SectionHeader index="E">PRESCREEN GATE</SectionHeader>
          <QuickFlagList flags={prescreenFlags} />
        </section>
      )}

      {dataSourceTrace && (
        <section>
          <SectionHeader index="F">DATA SOURCES</SectionHeader>
          <DataSourcesPanel trace={dataSourceTrace} />
        </section>
      )}

      <section>
        <SectionHeader index="G" subtitle="Update or override your prior decision; this changes the audit log.">
          EDITOR DECISION
        </SectionHeader>
        <DecisionCapture
          verificationId={row.id}
          initial={row.editor_decision || null}
          initialAt={row.editor_decision_at || null}
        />
      </section>
    </div>
  )
}
