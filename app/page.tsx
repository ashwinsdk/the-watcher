import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/Button'
import { SectionHeader } from '@/components/ui/SectionHeader'

const PROBLEMS = [
  {
    code: '01',
    title: 'FAKE REVIEWER FRAUD',
    body: 'Authors create fake email identities to pose as expert reviewers, then review their own submitted papers. Taylor & Francis retracted 35+ papers from a single fraud ring discovered in 2014. No systematic prevention exists today.'
  },
  {
    code: '02',
    title: 'INVISIBLE REVIEWER REPUTATION',
    body: 'Reviewers who complete hundreds of reviews over their career have no portable, verifiable record of this work. Good reviewers burn out from overuse. Bad or fake reviewers fill the gap.'
  }
]

const PIPELINE = [
  { code: '01', label: 'IDENTITY VERIFICATION', detail: 'Academic profile lookup, publication history, ORCID' },
  { code: '02', label: 'RELATIONSHIP ANALYSIS', detail: 'Mutual citations, co-authorship, institution overlap' },
  { code: '03', label: 'CREDENTIAL CHECK', detail: 'Postgres store + on-chain Sepolia verification' },
  { code: '04', label: 'NETWORK FORENSICS', detail: 'Citation ring detection, reciprocity rate analysis' },
  { code: '05', label: 'AI RISK REPORT', detail: 'Groq Llama-3.3 70B — plain English explanation' },
  { code: '06', label: 'DETERMINISTIC SCORE', detail: '0–100 weighted score, recommendation issued' }
]

export default function HomePage() {
  return (
    <div className="space-y-16">
      <section className="border-2 border-watcher-border bg-watcher-surface grid-pattern">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-10 items-center p-10 md:p-16">
          <div>
            <div className="font-mono text-xs text-watcher-muted tracking-[0.2em] mb-6">
              THE WATCHER / v0.1 / TAYLOR &amp; FRANCIS
            </div>
            <h1 className="font-bold text-5xl md:text-7xl uppercase tracking-tight leading-[0.95] mb-6">
              OBSERVE.<br />ANALYZE.<br />FLAG.
            </h1>
            <p className="max-w-2xl text-base md:text-lg text-watcher-muted mb-10">
              Academic peer review integrity verification. We protect editors against
              fabricated reviewer identities, conflicts of interest, and citation rings —
              across publishers, on a verifiable cryptographic substrate.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/verify">
                <Button>RUN VERIFICATION</Button>
              </Link>
              <Link href="/dashboard">
                <Button variant="ghost">VIEW DASHBOARD</Button>
              </Link>
            </div>
          </div>
          <div className="hidden md:block">
            <div className="border-2 border-watcher-border bg-black p-6 invert">
              <Image
                src="/the-watcher.png"
                alt="The Watcher emblem"
                width={220}
                height={220}
                priority
              />
            </div>
          </div>
        </div>
      </section>

      <section>
        <SectionHeader index="A" subtitle="Two documented, expensive problems in academic publishing">
          THE PROBLEM
        </SectionHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PROBLEMS.map(p => (
            <div key={p.code} className="border-2 border-watcher-border bg-watcher-surface p-6">
              <div className="font-mono text-xs text-watcher-dim mb-2">{p.code}</div>
              <h3 className="font-bold text-xl uppercase tracking-[0.05em] mb-3">{p.title}</h3>
              <p className="text-sm text-watcher-muted leading-relaxed">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionHeader index="B" subtitle="Six deterministic stages, ~5 seconds end-to-end">
          THE PIPELINE
        </SectionHeader>
        <div className="border-2 border-watcher-border bg-watcher-surface divide-y-2 divide-watcher-border">
          {PIPELINE.map(s => (
            <div key={s.code} className="grid grid-cols-12 gap-4 px-6 py-4 items-center">
              <span className="col-span-1 font-mono text-xs text-watcher-dim">{s.code}</span>
              <span className="col-span-4 font-bold uppercase tracking-[0.1em] text-sm">
                {s.label}
              </span>
              <span className="col-span-7 font-mono text-xs text-watcher-muted">
                {s.detail}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { stat: '35+', label: 'PAPERS RETRACTED', body: 'In a single 2014 T&F fraud ring discovery' },
          { stat: '$0', label: 'PER VERIFICATION', body: 'Free-tier infrastructure end-to-end' },
          { stat: '~5s', label: 'AVERAGE LATENCY', body: 'Llama-3.1 prescreen + Llama-3.3 70B deep analysis' }
        ].map(s => (
          <div key={s.label} className="border-2 border-watcher-border bg-watcher-surface p-6">
            <div className="font-mono font-bold text-5xl text-white mb-2">{s.stat}</div>
            <div className="text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted mb-2">
              {s.label}
            </div>
            <div className="text-sm text-watcher-muted">{s.body}</div>
          </div>
        ))}
      </section>
    </div>
  )
}
