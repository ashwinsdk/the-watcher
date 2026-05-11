import Link from 'next/link'
import { searchReviewers } from '@/lib/db'
import { redactEmail } from '@/lib/redact'
import { SectionHeader } from '@/components/ui/SectionHeader'

export const dynamic = 'force-dynamic'

interface ProfilesPageProps {
  searchParams: { q?: string }
}

export default async function ProfilesPage({ searchParams }: ProfilesPageProps) {
  const q = (searchParams.q || '').trim()
  const reviewers = await searchReviewers(q, 50)

  return (
    <div className="space-y-10">
      <SectionHeader subtitle="Search the public reviewer directory by name, username, or institution.">
        REVIEWER PROFILES
      </SectionHeader>

      <form action="/profiles" method="get" className="border-2 border-watcher-border bg-watcher-surface p-6">
        <label className="block mb-2 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">
          SEARCH
        </label>
        <div className="flex gap-3">
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="hinton, computational-biology, mit, …"
            className="flex-1 px-4 py-3 bg-black border-2 border-watcher-border text-white font-mono text-sm placeholder:text-watcher-dim focus:border-white focus:outline-none"
          />
          <button
            type="submit"
            className="px-6 py-3 border-2 border-white bg-black text-white font-mono text-xs font-bold uppercase tracking-[0.15em] hover:bg-white hover:text-black transition-colors"
          >
            SEARCH
          </button>
        </div>
        {q && (
          <p className="mt-3 font-mono text-xs text-watcher-muted">
            {reviewers.length} match(es) for &quot;{q}&quot; ·{' '}
            <Link href="/profiles" className="text-white underline hover:no-underline">
              clear
            </Link>
          </p>
        )}
      </form>

      {reviewers.length === 0 ? (
        <div className="border-2 border-watcher-border p-8 text-center font-mono text-sm uppercase tracking-[0.1em] text-watcher-muted">
          {q ? 'NO MATCHES' : 'NO REVIEWERS ON FILE YET'}
        </div>
      ) : (
        <div className="border-2 border-watcher-border bg-watcher-surface divide-y divide-watcher-border">
          {reviewers.map(r => (
            <Link
              key={r.id}
              href={`/profile/${r.slug || r.id}`}
              className="block hover:bg-watcher-raised transition-colors"
            >
              <div className="p-5 grid grid-cols-12 gap-4 items-center">
                <div className="col-span-4">
                  <div className="font-bold text-white">{r.name}</div>
                  <div className="font-mono text-xs text-watcher-muted">@{r.slug}</div>
                </div>
                <div className="col-span-3 font-mono text-xs text-watcher-muted truncate">
                  {r.institution || '—'}
                </div>
                <div className="col-span-3 font-mono text-xs text-watcher-muted truncate">
                  {r.primary_field || '—'}
                </div>
                <div className="col-span-1 font-mono text-xs">
                  {r.orcid ? (
                    <span className="text-watcher-low" title={r.orcid}>
                      ORCID
                    </span>
                  ) : (
                    <span className="text-watcher-dim">—</span>
                  )}
                </div>
                <div className="col-span-1 text-right font-mono text-xs text-watcher-muted">
                  &rarr;
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
