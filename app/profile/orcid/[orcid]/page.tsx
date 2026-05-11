import { notFound } from 'next/navigation'
import { getOrcidProfile, isValidOrcid } from '@/lib/orcid'
import { getVerificationsByOrcid } from '@/lib/db'
import { redactEmail, redactName } from '@/lib/redact'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { StatusLine } from '@/components/ui/StatusLine'
import { RiskBadge } from '@/components/ui/RiskBadge'
import type { RiskLevel } from '@/types'

export const dynamic = 'force-dynamic'

interface OrcidProfilePageProps {
  params: { orcid: string }
}

export default async function OrcidProfilePage({ params }: OrcidProfilePageProps) {
  if (!isValidOrcid(params.orcid)) notFound()

  const [profile, verifications] = await Promise.all([
    getOrcidProfile(params.orcid),
    getVerificationsByOrcid(params.orcid, 20)
  ])

  if (!profile) notFound()

  return (
    <div className="space-y-10">
      <section className="border-2 border-watcher-border bg-watcher-surface p-8">
        <div className="font-mono text-xs text-watcher-muted tracking-[0.2em] mb-3">
          PUBLIC REVIEWER PROFILE / ORCID
        </div>
        <h1 className="font-bold text-4xl uppercase tracking-tight mb-2">
          {profile.displayName}
        </h1>
        <div className="font-mono text-sm text-watcher-muted">
          ORCID:{' '}
          <a
            href={`https://orcid.org/${profile.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-watcher-low hover:underline"
          >
            {profile.id}
          </a>
        </div>
      </section>

      <section>
        <SectionHeader index="A" subtitle="Live data from the ORCID public API">
          IDENTITY SIGNALS
        </SectionHeader>
        <div className="border-2 border-watcher-border bg-watcher-surface p-6 space-y-1">
          <StatusLine
            label="VERIFIED INSTITUTIONAL EMAILS"
            value={
              profile.verifiedInstitutionalEmails.length > 0
                ? profile.verifiedInstitutionalEmails
                    .map(e => redactEmail(e))
                    .join(', ')
                : 'NONE ON RECORD'
            }
            status={
              profile.verifiedInstitutionalEmails.length > 0 ? 'ok' : 'idle'
            }
          />
          <StatusLine
            label="EMPLOYMENTS"
            value={String(profile.employments.length)}
            status={profile.employments.length > 0 ? 'ok' : 'idle'}
          />
          <StatusLine
            label="WORKS ON RECORD"
            value={String(profile.worksCount)}
            status={profile.worksCount > 0 ? 'ok' : 'idle'}
          />
          <StatusLine
            label="PEER REVIEWS ON RECORD"
            value={String(profile.peerReviewCount)}
            status={profile.peerReviewCount > 0 ? 'ok' : 'idle'}
          />
        </div>
      </section>

      {profile.employments.length > 0 && (
        <section>
          <SectionHeader index="B">EMPLOYMENTS</SectionHeader>
          <div className="border-2 border-watcher-border bg-watcher-surface divide-y divide-watcher-border">
            {profile.employments.map((e, i) => (
              <div key={i} className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-white">{e.organisation || '—'}</div>
                  <div className="font-mono text-xs text-watcher-muted">
                    {e.role || ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionHeader
          index="C"
          subtitle={`${verifications.length} verification(s) recorded against this ORCID`}
        >
          WATCHER ACTIVITY (PII REDACTED)
        </SectionHeader>
        {verifications.length === 0 ? (
          <div className="border-2 border-watcher-border p-6 text-center font-mono text-sm uppercase tracking-[0.1em] text-watcher-muted">
            NO VERIFICATIONS LOGGED FOR THIS ORCID
          </div>
        ) : (
          <div className="border-2 border-watcher-border overflow-x-auto">
            <table className="w-full text-sm font-mono">
              <thead>
                <tr className="border-b-2 border-watcher-border bg-watcher-surface">
                  <th className="text-left px-3 py-3 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">
                    DATE
                  </th>
                  <th className="text-left px-3 py-3 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">
                    AUTHOR
                  </th>
                  <th className="text-left px-3 py-3 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">
                    JOURNAL
                  </th>
                  <th className="text-left px-3 py-3 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">
                    LEVEL
                  </th>
                  <th className="text-left px-3 py-3 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">
                    SCORE
                  </th>
                  <th className="text-left px-3 py-3 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">
                    DECISION
                  </th>
                </tr>
              </thead>
              <tbody>
                {verifications.map(v => (
                  <tr
                    key={v.id}
                    className="border-b border-watcher-border last:border-b-0 hover:bg-watcher-raised"
                  >
                    <td className="px-3 py-3 text-white">
                      {new Date(v.created_at).toISOString().slice(0, 10)}
                    </td>
                    <td className="px-3 py-3 text-white">
                      {redactName(v.author_name)}
                    </td>
                    <td className="px-3 py-3 text-white">{v.journal_id || '—'}</td>
                    <td className="px-3 py-3">
                      <RiskBadge level={v.risk_level as RiskLevel} size="sm" />
                    </td>
                    <td className="px-3 py-3 text-white">
                      {String(v.risk_score).padStart(3, '0')}
                    </td>
                    <td className="px-3 py-3 text-watcher-muted">
                      {v.editor_decision || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
