import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  getReviewerBySlug,
  getReviewerById,
  getCredentialsByReviewerId,
  getVerificationsByReviewerEmail
} from '@/lib/db'
import { redactEmail, redactName } from '@/lib/redact'
import { readSessionKey } from '@/lib/session'
import { CredentialList } from '@/components/credentials/CredentialList'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { StatusLine } from '@/components/ui/StatusLine'
import { RiskBadge } from '@/components/ui/RiskBadge'
import type { RiskLevel } from '@/types'

export const dynamic = 'force-dynamic'

interface ProfilePageProps {
  params: { slug: string }
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function ProfilePage({ params }: ProfilePageProps) {
  // Accept either a slug or a UUID (backward compat for /profile/<uuid>)
  const isUuid = UUID_RE.test(params.slug)
  const reviewer = isUuid
    ? await getReviewerById(params.slug)
    : await getReviewerBySlug(params.slug)
  if (!reviewer) notFound()

  const credentials = await getCredentialsByReviewerId(reviewer.id)
  const verifications = await getVerificationsByReviewerEmail(reviewer.email, 20)
  const loggedIn = !!readSessionKey()

  const verifiedReviews = credentials.filter(c => !c.is_revoked).length
  const publishers = Array.from(new Set(credentials.map(c => c.publisher_id)))

  return (
    <div className="space-y-10">
      <section className="border-2 border-watcher-border bg-watcher-surface p-8">
        <div className="font-mono text-xs text-watcher-muted tracking-[0.2em] mb-3">
          REVIEWER PROFILE / PUBLIC RECORD
        </div>
        <h1 className="font-bold text-4xl uppercase tracking-tight mb-2">
          {reviewer.name}
        </h1>
        <div className="font-mono text-sm text-watcher-muted">
          @{reviewer.slug || reviewer.id} ·{' '}
          {reviewer.institution || 'institution undisclosed'}
        </div>
      </section>

      <section>
        <SectionHeader index="A" subtitle="Identity attributes (full email hidden — PII protected)">
          IDENTITY
        </SectionHeader>
        <div className="border-2 border-watcher-border bg-watcher-surface p-6 space-y-1">
          <StatusLine
            label="EMAIL"
            value={loggedIn ? reviewer.email : redactEmail(reviewer.email)}
            status="ok"
          />
          <StatusLine
            label="ORCID"
            value={reviewer.orcid || 'NOT PROVIDED'}
            status={reviewer.orcid ? 'ok' : 'idle'}
          />
          {reviewer.orcid && (
            <StatusLine
              label="ORCID PROFILE"
              value={`/profile/orcid/${reviewer.orcid}`}
              status="idle"
            />
          )}
          <StatusLine
            label="OPENALEX"
            value={reviewer.openalex_id || 'NOT LINKED'}
            status={reviewer.openalex_id ? 'ok' : 'idle'}
          />
          <StatusLine
            label="PRIMARY FIELD"
            value={reviewer.primary_field || 'UNKNOWN'}
            status="idle"
          />
        </div>
      </section>

      <section>
        <SectionHeader
          index="B"
          subtitle={`${verifiedReviews} verified review(s) on file across ${publishers.length} publisher(s)`}
        >
          REVIEW TRACK RECORD
        </SectionHeader>
        <CredentialList credentials={credentials} />
      </section>

      <section>
        <SectionHeader
          index="C"
          subtitle={`${verifications.length} verification(s) recorded against this reviewer`}
        >
          WATCHER VERIFICATION HISTORY
        </SectionHeader>
        {verifications.length === 0 ? (
          <div className="border-2 border-watcher-border p-6 text-center font-mono text-sm uppercase tracking-[0.1em] text-watcher-muted">
            NO VERIFICATIONS LOGGED
          </div>
        ) : (
          <div className="border-2 border-watcher-border overflow-x-auto">
            <table className="w-full text-sm font-mono">
              <thead>
                <tr className="border-b-2 border-watcher-border bg-watcher-surface">
                  <th className="text-left px-3 py-3 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">DATE</th>
                  <th className="text-left px-3 py-3 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">AUTHOR</th>
                  <th className="text-left px-3 py-3 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">JOURNAL</th>
                  <th className="text-left px-3 py-3 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">LEVEL</th>
                  <th className="text-left px-3 py-3 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">SCORE</th>
                  <th className="text-left px-3 py-3 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">DECISION</th>
                  <th />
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
                    <td className="px-3 py-3 text-right">
                      {loggedIn ? (
                        <Link
                          href={`/verifications/${v.id}`}
                          className="text-watcher-muted hover:text-white"
                        >
                          &rarr;
                        </Link>
                      ) : v.share_token ? (
                        <Link
                          href={`/share/${v.share_token}`}
                          className="text-watcher-muted hover:text-white"
                        >
                          SHARE &rarr;
                        </Link>
                      ) : null}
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
