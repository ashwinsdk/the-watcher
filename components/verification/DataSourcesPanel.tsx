import type { DataSourceTrace } from '@/types'
import { StatusLine } from '@/components/ui/StatusLine'

interface DataSourcesPanelProps {
  trace: DataSourceTrace
}

export function DataSourcesPanel({ trace }: DataSourcesPanelProps) {
  return (
    <div className="border-2 border-watcher-border bg-watcher-surface">
      <div className="border-b-2 border-watcher-border px-4 py-2 text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted">
        DATA SOURCE TRACE
      </div>
      <div className="p-4 space-y-1">
        <StatusLine
          label="OPENALEX"
          value={trace.openalex_used ? 'USED' : 'EMPTY'}
          status={trace.openalex_used ? 'ok' : 'idle'}
        />
        <StatusLine
          label="SCHOLAR FALLBACK"
          value={trace.scholar_fallback_used ? 'FIRED' : 'NOT NEEDED'}
          status={trace.scholar_fallback_used ? 'warn' : 'idle'}
        />
        <StatusLine
          label="ORCID"
          value={
            trace.orcid_resolved
              ? trace.orcid_verified
                ? 'VERIFIED'
                : 'RESOLVED / UNVERIFIED'
              : 'NOT PROVIDED'
          }
          status={
            trace.orcid_verified ? 'ok' : trace.orcid_resolved ? 'warn' : 'idle'
          }
        />
        <StatusLine
          label="WHOIS API"
          value={trace.whois_used ? 'LIVE' : 'FALLBACK HEURISTIC'}
          status={trace.whois_used ? 'ok' : 'warn'}
        />
        <StatusLine
          label="RETRACTION WATCH"
          value={`${trace.retraction_watch_hits} HIT(S)`}
          status={trace.retraction_watch_hits > 0 ? 'error' : 'ok'}
        />
        <StatusLine
          label="RETRACTED WORKS"
          value={String(trace.retracted_works_count)}
          status={trace.retracted_works_count > 0 ? 'error' : 'ok'}
        />
        <StatusLine
          label="AI TEXT LIKELIHOOD"
          value={`${Math.round(trace.ai_text_likelihood * 100)}%`}
          status={trace.ai_text_likelihood > 0.3 ? 'warn' : 'idle'}
        />
        <StatusLine
          label="SCORER VERSION"
          value={trace.scorer_version}
          status="idle"
        />
      </div>
    </div>
  )
}
