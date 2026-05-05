import Link from 'next/link'
import { getCredentialHistory } from '@/lib/db'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { sepoliaTxUrl } from '@/lib/blockchain'

export const dynamic = 'force-dynamic'

export default async function CredentialHistoryPage() {
  const rows = await getCredentialHistory(100)

  const totals = {
    total: rows.length,
    anchored: rows.filter(r => !!r.tx_hash).length,
    revoked: rows.filter(r => r.is_revoked).length
  }

  return (
    <div className="space-y-10">
      <div className="flex items-end justify-between">
        <SectionHeader subtitle="Sign + anchor log. Most recent first.">
          CREDENTIAL HISTORY
        </SectionHeader>
        <Link
          href="/credentials"
          className="font-mono text-xs uppercase tracking-[0.15em] text-watcher-muted hover:text-white border border-watcher-border hover:border-white px-3 py-2"
        >
          ISSUE NEW
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'TOTAL ISSUED', value: totals.total },
          { label: 'ANCHORED ON-CHAIN', value: totals.anchored },
          { label: 'REVOKED', value: totals.revoked }
        ].map(s => (
          <div key={s.label} className="border-2 border-watcher-border bg-watcher-surface p-5">
            <div className="font-mono text-3xl font-bold text-white mb-2">{s.value}</div>
            <div className="text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">
              {s.label}
            </div>
          </div>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="border-2 border-watcher-border p-10 text-center font-mono text-sm uppercase tracking-[0.1em] text-watcher-muted">
          NO CREDENTIALS ISSUED YET
          <div className="mt-3">
            <Link
              href="/credentials"
              className="text-white underline hover:no-underline"
            >
              ISSUE THE FIRST ONE
            </Link>
          </div>
        </div>
      ) : (
        <div className="border-2 border-watcher-border overflow-x-auto">
          <table className="w-full text-sm font-mono">
            <thead>
              <tr className="border-b-2 border-watcher-border bg-watcher-surface">
                <Th>ISSUED</Th>
                <Th>REVIEWER</Th>
                <Th>JOURNAL</Th>
                <Th>FIELD</Th>
                <Th>QUALITY</Th>
                <Th>TURN</Th>
                <Th>SIG</Th>
                <Th>HASH</Th>
                <Th>TX</Th>
                <Th>STATE</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr
                  key={r.id}
                  className="border-b border-watcher-border last:border-b-0 hover:bg-watcher-raised transition-colors"
                >
                  <Td>{new Date(r.issued_at).toISOString().slice(0, 16).replace('T', ' ')}</Td>
                  <Td>
                    <div className="text-white">{r.reviewer_name || '—'}</div>
                    <div className="text-watcher-muted text-xs truncate max-w-[180px]">
                      {r.reviewer_email || '—'}
                    </div>
                  </Td>
                  <Td>{r.journal_id}</Td>
                  <Td>{r.field}</Td>
                  <Td>
                    <QualityBadge quality={r.quality} />
                  </Td>
                  <Td>{r.turnaround_days}d</Td>
                  <Td title={r.signature}>{r.signature.slice(0, 10)}…</Td>
                  <Td title={r.content_hash}>{r.content_hash.slice(0, 10)}…</Td>
                  <Td>
                    {r.tx_hash ? (
                      <a
                        href={sepoliaTxUrl(r.tx_hash)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-watcher-low hover:underline"
                        title={r.tx_hash}
                      >
                        {r.tx_hash.slice(0, 10)}…
                      </a>
                    ) : (
                      <span className="text-watcher-dim">OFF-CHAIN</span>
                    )}
                  </Td>
                  <Td>
                    {r.is_revoked ? (
                      <span className="text-watcher-critical">REVOKED</span>
                    ) : r.tx_hash ? (
                      <span className="text-watcher-low">ANCHORED</span>
                    ) : (
                      <span className="text-watcher-medium">PENDING</span>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="text-left px-3 py-3 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">
      {children}
    </th>
  )
}

function Td({
  children,
  title
}: {
  children: React.ReactNode
  title?: string
}) {
  return (
    <td className="px-3 py-3 text-white align-top" title={title}>
      {children}
    </td>
  )
}

function QualityBadge({ quality }: { quality: 'high' | 'acceptable' | 'poor' }) {
  const color =
    quality === 'high'
      ? 'border-watcher-low text-watcher-low'
      : quality === 'acceptable'
      ? 'border-white text-white'
      : 'border-watcher-medium text-watcher-medium'
  return (
    <span
      className={`border px-2 py-0.5 text-xs uppercase tracking-[0.1em] font-bold ${color}`}
    >
      {quality}
    </span>
  )
}
