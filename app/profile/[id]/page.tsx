import { notFound } from 'next/navigation'
import { getReviewerById, getCredentialsByReviewerId } from '@/lib/db'
import { CredentialList } from '@/components/credentials/CredentialList'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { StatusLine } from '@/components/ui/StatusLine'

export const dynamic = 'force-dynamic'

interface ProfilePageProps {
  params: { id: string }
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const reviewer = await getReviewerById(params.id)
  if (!reviewer) notFound()

  const credentials = await getCredentialsByReviewerId(params.id)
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
          {reviewer.institution || 'INSTITUTION UNDISCLOSED'}
        </div>
      </section>

      <section>
        <SectionHeader index="A" subtitle="Identity attributes from public records">
          IDENTITY
        </SectionHeader>
        <div className="border-2 border-watcher-border bg-watcher-surface p-6 space-y-1">
          <StatusLine label="EMAIL" value={reviewer.email} status="ok" />
          <StatusLine label="ORCID" value={reviewer.orcid || 'NOT PROVIDED'} status={reviewer.orcid ? 'ok' : 'idle'} />
          <StatusLine label="OPENALEX" value={reviewer.openalex_id || 'NOT LINKED'} status={reviewer.openalex_id ? 'ok' : 'idle'} />
          <StatusLine label="PRIMARY FIELD" value={reviewer.primary_field || 'UNKNOWN'} status="idle" />
          <StatusLine label="WALLET" value={reviewer.wallet_address || 'NONE'} status="idle" />
        </div>
      </section>

      <section>
        <SectionHeader index="B" subtitle={`${verifiedReviews} verified review(s) on file across ${publishers.length} publisher(s)`}>
          REVIEW TRACK RECORD
        </SectionHeader>
        <CredentialList credentials={credentials} />
      </section>
    </div>
  )
}
