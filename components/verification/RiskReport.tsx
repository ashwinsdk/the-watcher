import type { VerificationResult } from '@/types'
import { ScoreDisplay } from '@/components/verification/ScoreDisplay'
import { FlagList } from '@/components/verification/FlagList'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { StatusLine } from '@/components/ui/StatusLine'

interface RiskReportProps {
  result: VerificationResult
}

export function RiskReport({ result }: RiskReportProps) {
  const { report, data_sources } = result

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ScoreDisplay score={report.risk_score} level={report.risk_level} />
        </div>
        <div className="border-2 border-watcher-border bg-watcher-surface p-6">
          <div className="text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted mb-4">
            RECOMMENDATION
          </div>
          <div className="font-mono text-2xl font-bold text-white mb-3 break-all">
            {report.recommendation}
          </div>
          <div className="text-sm text-watcher-muted">{report.recommendation_reason}</div>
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
        <SectionHeader index="B" subtitle={`${report.flags.length} flag(s) raised`}>
          DETECTED FLAGS
        </SectionHeader>
        <FlagList flags={report.flags} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <SectionHeader index="C">EXPERTISE MATCH</SectionHeader>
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
          <SectionHeader index="D">RELATIONSHIP ASSESSMENT</SectionHeader>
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

      <div>
        <SectionHeader index="E" subtitle="Provenance of data used in this verification">
          DATA SOURCES
        </SectionHeader>
        <div className="border-2 border-watcher-border bg-watcher-surface p-6 space-y-1">
          <StatusLine
            label="OPENALEX PROFILE"
            value={data_sources.openalex_found ? 'FOUND' : 'NOT FOUND'}
            status={data_sources.openalex_found ? 'ok' : 'warn'}
          />
          <StatusLine
            label="CREDENTIALS ON FILE"
            value={String(data_sources.credentials_found)}
            status={data_sources.credentials_found > 0 ? 'ok' : 'idle'}
          />
          <StatusLine
            label="BLOCKCHAIN VERIFIED"
            value={data_sources.blockchain_verified ? 'CONFIRMED' : 'NONE'}
            status={data_sources.blockchain_verified ? 'ok' : 'idle'}
          />
          <StatusLine
            label="REQUEST ID"
            value={result.request_id}
            status="idle"
          />
          <StatusLine
            label="PROCESSING TIME"
            value={`${result.processing_time_ms} MS`}
            status="idle"
          />
        </div>
      </div>
    </div>
  )
}
