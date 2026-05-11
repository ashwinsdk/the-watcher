import { SCORER_VERSION } from '@/lib/risk-scorer'
import { SectionHeader } from '@/components/ui/SectionHeader'

export const metadata = { title: 'METHODOLOGY / THE WATCHER' }

const FACTORS = [
  {
    name: 'IDENTITY_UNVERIFIABLE',
    weight: 20,
    rationale:
      'Cannot confirm the reviewer is a real publishing researcher. Triggers when no OpenAlex/Scholar profile is found, or when fewer than 5 publications exist. Hard-overridden to 0 if a verified ORCID iD is provided.'
  },
  {
    name: 'RETRACTED_WORKS',
    weight: 15,
    rationale:
      'Reviewer has retracted papers in their publication record (OpenAlex is_retracted flag). Any retraction adds material risk; multiple retractions push the score above the HIGH floor.'
  },
  {
    name: 'NO_CREDENTIAL_HISTORY',
    weight: 12,
    rationale:
      'No verified review history on the network. Soft signal — early-career reviewers will trigger it. Lower weight than the relationship factors so it cannot single-handedly elevate a score.'
  },
  {
    name: 'HIGH_MUTUAL_CITATIONS',
    weight: 18,
    rationale:
      'Reviewer and submitting author cite each other heavily. Threshold-banded: >2, >5, >10 mutual citations escalate the sub-score. Captures the most common conflict-of-interest pattern.'
  },
  {
    name: 'PRIOR_COAUTHORSHIP',
    weight: 17,
    rationale:
      'Direct co-authorship between reviewer and author. Recency matters — collaborations within 3 years score higher. The COPE conflict-of-interest threshold is co-authorship within 5 years; we score gradually.'
  },
  {
    name: 'SUSPICIOUS_EMAIL',
    weight: 8,
    rationale:
      'Personal-domain or new-domain email. Domain age now derived from the WhoisXML API (was a stub heuristic in v1). Domains < 90 days old are weighted heavily.'
  },
  {
    name: 'FIELD_MISMATCH',
    weight: 5,
    rationale:
      'Claimed field not in the reviewer\'s publication concepts. Down-weighted from v1 because the substring match in fieldMatchScore is naive — a future version will use OpenAlex concept-tree distance.'
  },
  {
    name: 'AI_TEXT_INDICATORS',
    weight: 5,
    rationale:
      'Tortured phrases or LLM-disclosure phrases in the reviewer\'s recent paper titles. Local detector based on the public Problematic Paper Screener corpus. Limited scope today; will expand to abstract scanning.'
  }
]

const FLOORS = [
  { rule: 'Confirmed prior fraud flag in our database', floor: 75 },
  { rule: 'Multiple confirmed prior flags', floor: 85 },
  { rule: 'Reviewer reviews only papers by this author', floor: 80 },
  { rule: 'Same institution AND prior co-authorship', floor: 60 },
  { rule: 'Retraction Watch dataset hit', floor: 90 },
  { rule: 'More than 5 retracted works in OpenAlex', floor: 80 }
]

const CHANGELOG = [
  {
    version: 'v2.0.0',
    date: '2026-05-06',
    summary:
      'Added RETRACTED_WORKS and AI_TEXT_INDICATORS factors. Added Retraction Watch and Sepolia retraction-works hard floors. Added ORCID identity override (verified ORCID zeros out IDENTITY_UNVERIFIABLE). Replaced estimateEmailDomainAge with live WhoisXML API. Re-weighted v1 factors to make room: 25/20/20/15/10/10 → 20/18/17/12/8/5 with two new 15/5 factors.'
  },
  {
    version: 'v1.0.0',
    date: '2026-05-04',
    summary:
      'Initial six-factor weighted model: IDENTITY 25%, MUTUAL 20%, COAUTHOR 20%, CREDENTIAL 15%, EMAIL 10%, FIELD 10%. Hard floors for prior fraud (75/85), single-author review pattern (80), same-institution co-authorship (60).'
  }
]

const TOTAL = FACTORS.reduce((s, f) => s + f.weight, 0)

export default function MethodologyPage() {
  return (
    <div className="space-y-10">
      <div>
        <SectionHeader subtitle={`Current scorer: ${SCORER_VERSION}. The algorithm decides; the LLM only explains.`}>
          METHODOLOGY
        </SectionHeader>
      </div>

      <section>
        <SectionHeader index="A" subtitle={`${FACTORS.length} weighted factors. Total: ${TOTAL}%.`}>
          FACTOR WEIGHTS
        </SectionHeader>
        <div className="border-2 border-watcher-border bg-watcher-surface divide-y divide-watcher-border">
          {FACTORS.map((f, i) => (
            <div key={f.name} className="p-5 grid grid-cols-12 gap-4">
              <div className="col-span-1 font-mono text-xs text-watcher-dim">
                {String(i + 1).padStart(2, '0')}
              </div>
              <div className="col-span-3 font-mono text-sm font-bold text-white">
                {f.name}
              </div>
              <div className="col-span-1 font-mono text-sm font-bold text-white">
                {f.weight}%
              </div>
              <div className="col-span-7 text-sm text-watcher-muted leading-relaxed">
                {f.rationale}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionHeader index="B" subtitle="Override the weighted average when evidence is overwhelming">
          HARD FLOORS
        </SectionHeader>
        <div className="border-2 border-watcher-border bg-watcher-surface divide-y divide-watcher-border">
          {FLOORS.map(f => (
            <div key={f.rule} className="p-4 grid grid-cols-12 gap-4">
              <div className="col-span-2 font-mono text-2xl font-bold text-white">
                {f.floor}
              </div>
              <div className="col-span-10 text-sm text-white">{f.rule}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionHeader index="C" subtitle="Score-to-level cutoffs (constants/index.ts)">
          RISK LEVELS
        </SectionHeader>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {[
            { level: 'CRITICAL', range: '80–100', color: 'border-watcher-critical text-watcher-critical' },
            { level: 'HIGH', range: '60–79', color: 'border-watcher-high text-watcher-high' },
            { level: 'MEDIUM', range: '40–59', color: 'border-watcher-medium text-watcher-medium' },
            { level: 'LOW', range: '20–39', color: 'border-watcher-low text-watcher-low' },
            { level: 'CLEAR', range: '0–19', color: 'border-white text-white' }
          ].map(l => (
            <div key={l.level} className={`border-2 p-4 text-center ${l.color}`}>
              <div className="font-mono font-bold text-lg uppercase tracking-[0.1em]">
                {l.level}
              </div>
              <div className="font-mono text-sm mt-1">{l.range}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionHeader index="D" subtitle="Every saved verification stores its scorer version, so historical results stay explainable when weights change.">
          VERSION CHANGELOG
        </SectionHeader>
        <div className="border-2 border-watcher-border bg-watcher-surface divide-y divide-watcher-border">
          {CHANGELOG.map(c => (
            <div key={c.version} className="p-5 grid grid-cols-12 gap-4">
              <div className="col-span-2">
                <div className="font-mono text-base font-bold text-white">{c.version}</div>
                <div className="font-mono text-xs text-watcher-muted">{c.date}</div>
              </div>
              <div className="col-span-10 text-sm text-watcher-muted leading-relaxed">
                {c.summary}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionHeader index="E" subtitle="What the LLM is and is not allowed to do">
          ALGORITHM / LLM CONTRACT
        </SectionHeader>
        <div className="border-2 border-watcher-border bg-watcher-surface p-6 space-y-3 text-sm leading-relaxed">
          <p>
            <span className="font-bold text-white">The deterministic score is canonical.</span>{' '}
            All weights and floors live in <span className="font-mono">lib/risk-scorer.ts</span>{' '}
            and are versioned. Two identical inputs produce identical scores.
          </p>
          <p>
            <span className="font-bold text-white">The LLM cannot lower the score.</span>{' '}
            It receives the factor breakdown plus the deterministic score, and is
            constrained to align its narrative with the deterministic level. If
            it returns a lower score, the route handler clamps the final value to
            <span className="font-mono"> max(deterministic, llm)</span>.
          </p>
          <p>
            <span className="font-bold text-white">Every flag must cite evidence.</span>{' '}
            Each flag in the AI report carries a <span className="font-mono">finding</span>{' '}
            and an <span className="font-mono">evidence</span> field. Flags without grounded
            evidence are rejected.
          </p>
          <p>
            <span className="font-bold text-white">Provenance is recorded.</span>{' '}
            Each verification stores its scorer version, factor breakdown, prescreen
            flags, data source trace, and a unique share token. Re-runs against future
            scorer versions can be compared on the dashboard.
          </p>
        </div>
      </section>
    </div>
  )
}
