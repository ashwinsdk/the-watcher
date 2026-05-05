import type { ReviewerCredential } from '@/types'
import { sepoliaTxUrl } from '@/lib/blockchain'

interface CredentialCardProps {
  credential: ReviewerCredential
}

const QUALITY_COLOR: Record<ReviewerCredential['quality'], string> = {
  high: 'text-watcher-low border-watcher-low',
  acceptable: 'text-white border-white',
  poor: 'text-watcher-medium border-watcher-medium'
}

export function CredentialCard({ credential }: CredentialCardProps) {
  const issuedDate = new Date(credential.issued_at).toISOString().slice(0, 10)

  return (
    <div className="border-2 border-watcher-border bg-watcher-surface p-5">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted mb-1">
            CREDENTIAL
          </div>
          <div className="font-mono text-xs text-watcher-muted break-all">
            {credential.credential_id}
          </div>
        </div>
        <span
          className={`border-2 px-2 py-1 text-xs font-mono font-bold uppercase tracking-[0.1em] ${QUALITY_COLOR[credential.quality]}`}
        >
          {credential.quality}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted mb-1">
            PUBLISHER
          </div>
          <div className="font-mono text-sm text-white">{credential.publisher_id}</div>
        </div>
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted mb-1">
            JOURNAL
          </div>
          <div className="font-mono text-sm text-white">{credential.journal_id}</div>
        </div>
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted mb-1">
            FIELD
          </div>
          <div className="font-mono text-sm text-white">{credential.field}</div>
        </div>
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted mb-1">
            TURNAROUND
          </div>
          <div className="font-mono text-sm text-white">{credential.turnaround_days}d</div>
        </div>
      </div>

      <div className="border-t border-watcher-border pt-3 space-y-1">
        <div className="flex justify-between font-mono text-xs">
          <span className="text-watcher-muted uppercase tracking-[0.1em]">ISSUED</span>
          <span className="text-white">{issuedDate}</span>
        </div>
        <div className="flex justify-between font-mono text-xs">
          <span className="text-watcher-muted uppercase tracking-[0.1em]">CONTENT HASH</span>
          <span className="text-white">{credential.content_hash.slice(0, 16)}…</span>
        </div>
        {credential.tx_hash && (
          <div className="flex justify-between font-mono text-xs">
            <span className="text-watcher-muted uppercase tracking-[0.1em]">ON-CHAIN</span>
            <a
              href={sepoliaTxUrl(credential.tx_hash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-watcher-low hover:underline"
            >
              {credential.tx_hash.slice(0, 12)}…
            </a>
          </div>
        )}
        {credential.is_revoked && (
          <div className="mt-2 border border-watcher-critical px-2 py-1 font-mono text-xs uppercase text-watcher-critical text-center">
            REVOKED
          </div>
        )}
      </div>
    </div>
  )
}
