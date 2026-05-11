import type { VerificationResult } from '@/types'
import { ScoreDisplay } from '@/components/verification/ScoreDisplay'
import { FlagList } from '@/components/verification/FlagList'
import { FactorBreakdown } from '@/components/verification/FactorBreakdown'
import { QuickFlagList } from '@/components/verification/QuickFlagList'
import { DataSourcesPanel } from '@/components/verification/DataSourcesPanel'
import { DecisionCapture } from '@/components/verification/DecisionCapture'
import { ScoreDelta } from '@/components/verification/ScoreDelta'
import { SectionHeader } from '@/components/ui/SectionHeader'

interface RiskReportProps {
  result: VerificationResult
}

export function RiskReport({ result }: RiskReportProps) {
  const { report } = result
  const shareUrl =
    typeof window !== 'undefined' && result.share_token
      ? `${window.location.origin}/share/${result.share_token}`
      : null

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ScoreDisplay score={report.risk_score} level={report.risk_level} />
          <div className="mt-3">
            <ScoreDelta
              current={result.risk_score}
              previous={result.previous_score ?? null}
              previousAt={result.previous_at ?? null}
            />
          </div>
        </div>
        <div className="border-2 border-watcher-border bg-watcher-surface p-6">
          <div className="text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted mb-4">
            RECOMMENDATION
          </div>
          <div className="font-mono text-2xl font-bold text-white mb-3 break-all">
            {report.recommendation}
          </div>
          <div className="text-sm text-watcher-muted">
            {report.recommendation_reason}
          </div>
        </div>
      </div>

      <div>
        <SectionHeader index="A" subtitle="Direct findings, ranked by severity">
          EXECUTIVE SUMMARY
        </SectionHeader>
        <div className="border-2 border-watcher-border bg-watcher-surface p-6">
          <p className="text-base text-white leading-relaxed">{report.summary}</p>
          {report.editor_note && (
            <div className="mt-4 pt-4 border-t border-watcher-border">
              <div className="text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted mb-2">
                EDITOR NOTE
              </div>
              <p className="text-sm text-watcher-muted">{report.editor_note}</p>
            </div>
          )}
        </div>
      </div>

      <div>
        <SectionHeader index="B" subtitle={`${report.flags.length} flag(s) raised by analysis`}>
          DETECTED FLAGS
        </SectionHeader>
        <FlagList flags={report.flags} />
      </div>

      {result.scoring_factors && result.scoring_factors.length > 0 && (
        <div>
          <SectionHeader index="C" subtitle="The deterministic algorithm. The LLM cannot lower these.">
            FACTOR BREAKDOWN
          </SectionHeader>
          <FactorBreakdown
            factors={result.scoring_factors}
            scorerVersion={result.scorer_version}
          />
        </div>
      )}

      {result.prescreen_flags && result.prescreen_flags.length > 0 && (
        <div>
          <SectionHeader index="D">PRESCREEN GATE</SectionHeader>
          <QuickFlagList flags={result.prescreen_flags} />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <SectionHeader index="E">EXPERTISE MATCH</SectionHeader>
          <div className="border-2 border-watcher-border bg-watcher-surface p-6">
            <div className="flex items-baseline gap-3 mb-3">
              <div className="font-mono text-4xl font-bold text-white">
                {report.expertise_match.score.toString().padStart(2, '0')}
              </div>
              <div className="text-sm text-watcher-muted">/ 100</div>
            </div>
            <p className="text-sm text-watcher-muted mb-3">
              {report.expertise_match.assessment}
            </p>
            <div className="flex flex-wrap gap-2">
              {report.expertise_match.matched_fields.map(f => (
                <span
                  key={f}
                  className="border border-watcher-border px-2 py-1 text-xs font-mono uppercase tracking-[0.1em] text-watcher-muted"
                >
                  {f}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div>
          <SectionHeader index="F">RELATIONSHIP ASSESSMENT</SectionHeader>
          <div className="border-2 border-watcher-border bg-watcher-surface p-6">
            <div className="font-mono text-2xl font-bold text-white mb-3">
              {report.relationship_assessment.conflict_level}
            </div>
            <p className="text-sm text-watcher-muted">
              {report.relationship_assessment.description}
            </p>
          </div>
        </div>
      </div>

      {result.data_source_trace && (
        <div>
          <SectionHeader index="G" subtitle="Provenance and data quality of every signal">
            DATA SOURCES
          </SectionHeader>
          <DataSourcesPanel trace={result.data_source_trace} />
        </div>
      )}

      {result.verification_id && (
        <div>
          <SectionHeader index="H" subtitle="Capture your decision. Builds the labelled dataset.">
            EDITOR DECISION
          </SectionHeader>
          <DecisionCapture verificationId={result.verification_id} />
        </div>
      )}

      {shareUrl && (
        <div className="border-2 border-watcher-border bg-watcher-surface p-4 flex items-center gap-4 flex-wrap">
          <span className="text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted">
            PUBLIC SHARE LINK (PII REDACTED)
          </span>
          <code className="font-mono text-xs text-watcher-low break-all">
            {shareUrl}
          </code>
        </div>
      )}
    </div>
  )
}
