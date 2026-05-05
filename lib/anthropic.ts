import type {
  ClaudeAnalysisInput,
  RiskReport,
  Recommendation,
  RiskLevel,
  FlagCategory,
  ConflictLevel
} from '@/types'
import { extractPrimaryField, extractFields } from '@/lib/openalex'

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages'
const MODEL = 'claude-opus-4-7'

const SYSTEM_PROMPT = `You are The Watcher — the peer review integrity analysis engine for Taylor & Francis.

Your function is precise: analyze data about a suggested peer reviewer and produce
a structured risk assessment for journal editors making real editorial decisions.

OPERATIONAL RULES:
- You analyze only the data provided. You do not speculate beyond the data.
- You do not soften findings to be polite. Fraud is fraud.
- Every flag you raise must cite specific data as evidence.
- Your risk score must align with the flags found. Do not give HIGH flags a LOW score.
- If data is absent (not found), that itself is a signal — note it as such.
- Use direct, clinical language. No hedging. No filler sentences.

RISK LEVEL DEFINITIONS:
  CRITICAL  (80-100): Strong evidence of fabricated identity or active fraud
  HIGH      (60-79):  Multiple significant red flags — likely problematic
  MEDIUM    (40-59):  Conflict of interest or concerning patterns — needs attention
  LOW       (20-39):  Minor concerns — acceptable with awareness
  CLEAR     (0-19):   No concerns identified — reviewer appears legitimate

FLAG CATEGORIES:
  IDENTITY    — Questions about whether this person is who they claim to be
  CONFLICT    — Relationship between reviewer and submitting author
  PATTERN     — Behavioral patterns consistent with fraud rings
  CREDENTIAL  — Missing or suspicious review history
  EXPERTISE   — Claimed field does not match publication record

RECOMMENDATION OPTIONS:
  APPROVE           — No concerns, proceed with invitation
  DISCLOSE_REQUIRED — Real person but conflict exists, require declaration
  MANUAL_REVIEW     — Ambiguous signals, editor should investigate further
  REJECT            — Strong evidence of fraud or disqualifying conflict

OUTPUT FORMAT:
Return only valid JSON. No markdown code blocks. No preamble. No text outside the JSON.
The downstream system parses this directly — any non-JSON text will cause an error.`

function buildUserPrompt(input: ClaudeAnalysisInput): string {
  const reviewer = input.reviewerOpenAlex
  const author = input.authorOpenAlex
  const totalMutual =
    input.mutualCitations.reviewerCitedAuthor + input.mutualCitations.authorCitedReviewer

  const payload = {
    reviewer: {
      email: input.reviewer.reviewer_email,
      name: input.reviewer.reviewer_name,
      claimed_field: input.reviewer.claimed_field,
      claimed_institution: input.reviewer.claimed_institution || 'NOT_PROVIDED'
    },
    submitting_author: {
      name: input.reviewer.author_name,
      institution: input.reviewer.author_institution || 'NOT_PROVIDED',
      openalex_id: author?.id || 'NOT_FOUND'
    },
    academic_identity: {
      openalex_profile_found: !!reviewer,
      openalex_id: reviewer?.id || 'NOT_FOUND',
      total_publications: reviewer?.works_count || 0,
      cited_by_count: reviewer?.cited_by_count || 0,
      primary_field: extractPrimaryField(reviewer),
      all_fields: extractFields(reviewer),
      institution: reviewer?.last_known_institution?.display_name || 'NOT_FOUND'
    },
    relationship_analysis: {
      reviewer_cited_author_count: input.mutualCitations.reviewerCitedAuthor,
      author_cited_reviewer_count: input.mutualCitations.authorCitedReviewer,
      total_mutual_citations: totalMutual,
      coauthored_papers: input.coauthorCount
    },
    credential_history: {
      credentials_found: input.credentials.length,
      verified_reviews_total: input.credentials.length,
      publishers_on_record: Array.from(
        new Set(input.credentials.map(c => c.publisher_id))
      ),
      last_review_completed:
        input.credentials.length > 0 ? input.credentials[0].issued_at : 'NONE'
    },
    deterministic_scoring_factors: input.scoringFactors
  }

  return `Analyze this reviewer verification request.

VERIFICATION REQUEST:
${JSON.stringify(payload, null, 2)}

Return exactly this JSON structure:
{
  "risk_score": <integer 0-100>,
  "risk_level": "<CRITICAL|HIGH|MEDIUM|LOW|CLEAR>",
  "summary": "<2-3 sentences. Most important finding first. No filler.>",
  "flags": [
    {
      "flag_id": "<CATEGORY_SHORTNAME e.g. IDENTITY_NO_PROFILE>",
      "severity": "<CRITICAL|HIGH|MEDIUM|LOW>",
      "category": "<IDENTITY|CONFLICT|PATTERN|CREDENTIAL|EXPERTISE>",
      "finding": "<one sentence — what was found>",
      "evidence": "<one sentence — specific data point that supports this>"
    }
  ],
  "expertise_match": {
    "score": <integer 0-100>,
    "matched_fields": ["<field1>", "<field2>"],
    "assessment": "<one sentence>"
  },
  "relationship_assessment": {
    "conflict_level": "<NONE|MINOR|SIGNIFICANT|DISQUALIFYING>",
    "description": "<one sentence>"
  },
  "recommendation": "<APPROVE|DISCLOSE_REQUIRED|MANUAL_REVIEW|REJECT>",
  "recommendation_reason": "<one sentence — direct actionable statement>",
  "editor_note": "<optional 1-2 sentences>"
}`
}

function fallbackReport(score: number, level: RiskLevel): RiskReport {
  return {
    risk_score: score,
    risk_level: level,
    summary:
      'Automated analysis unavailable. Deterministic scoring applied. Manual review recommended.',
    flags: [
      {
        flag_id: 'ANALYSIS_UNAVAILABLE',
        severity: 'MEDIUM',
        category: 'PATTERN',
        finding: 'AI risk analysis could not be completed.',
        evidence: 'Anthropic API call failed or returned malformed output.'
      }
    ],
    expertise_match: {
      score: 50,
      matched_fields: [],
      assessment: 'Expertise assessment unavailable.'
    },
    relationship_assessment: {
      conflict_level: 'NONE',
      description: 'Relationship analysis unavailable.'
    },
    recommendation: 'MANUAL_REVIEW',
    recommendation_reason: 'AI analysis failed; defer to human editor judgment.'
  }
}

function extractJson(text: string): any | null {
  if (!text) return null
  const trimmed = text.trim()
  try {
    return JSON.parse(trimmed)
  } catch {
    const start = trimmed.indexOf('{')
    const end = trimmed.lastIndexOf('}')
    if (start === -1 || end === -1 || end <= start) return null
    try {
      return JSON.parse(trimmed.slice(start, end + 1))
    } catch {
      return null
    }
  }
}

function validRisk(level: any): RiskLevel {
  const allowed: RiskLevel[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'CLEAR']
  return allowed.includes(level) ? level : 'MEDIUM'
}

function validRecommendation(rec: any): Recommendation {
  const allowed: Recommendation[] = ['APPROVE', 'DISCLOSE_REQUIRED', 'MANUAL_REVIEW', 'REJECT']
  return allowed.includes(rec) ? rec : 'MANUAL_REVIEW'
}

function validCategory(cat: any): FlagCategory {
  const allowed: FlagCategory[] = [
    'IDENTITY',
    'CONFLICT',
    'PATTERN',
    'CREDENTIAL',
    'EXPERTISE'
  ]
  return allowed.includes(cat) ? cat : 'PATTERN'
}

function validConflict(c: any): ConflictLevel {
  const allowed: ConflictLevel[] = ['NONE', 'MINOR', 'SIGNIFICANT', 'DISQUALIFYING']
  return allowed.includes(c) ? c : 'NONE'
}

export async function callClaudeAnalysis(
  input: ClaudeAnalysisInput,
  deterministicScore: number,
  deterministicLevel: RiskLevel
): Promise<RiskReport> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    console.error('[ANTHROPIC] ANTHROPIC_API_KEY not set')
    return fallbackReport(deterministicScore, deterministicLevel)
  }

  try {
    const userPrompt = buildUserPrompt(input)
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 30000)

    const res = await fetch(ANTHROPIC_API_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 2000,
        temperature: 0.1,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userPrompt }]
      })
    })
    clearTimeout(timeout)

    if (!res.ok) {
      const txt = await res.text()
      console.error('[ANTHROPIC] HTTP', res.status, txt)
      return fallbackReport(deterministicScore, deterministicLevel)
    }

    const data = await res.json()
    const text = data?.content?.[0]?.text || ''
    const parsed = extractJson(text)
    if (!parsed) {
      console.error('[ANTHROPIC] Failed to parse JSON output:', text)
      return fallbackReport(deterministicScore, deterministicLevel)
    }

    const report: RiskReport = {
      risk_score: Number.isFinite(parsed.risk_score)
        ? Math.min(100, Math.max(0, Math.round(parsed.risk_score)))
        : deterministicScore,
      risk_level: validRisk(parsed.risk_level),
      summary: parsed.summary || 'No summary provided.',
      flags: Array.isArray(parsed.flags)
        ? parsed.flags.map((f: any) => ({
            flag_id: String(f.flag_id || 'UNKNOWN'),
            severity: validRisk(f.severity),
            category: validCategory(f.category),
            finding: String(f.finding || ''),
            evidence: String(f.evidence || '')
          }))
        : [],
      expertise_match: {
        score: Number.isFinite(parsed.expertise_match?.score)
          ? Math.min(100, Math.max(0, Math.round(parsed.expertise_match.score)))
          : 50,
        matched_fields: Array.isArray(parsed.expertise_match?.matched_fields)
          ? parsed.expertise_match.matched_fields.map(String)
          : [],
        assessment: parsed.expertise_match?.assessment || 'No assessment provided.'
      },
      relationship_assessment: {
        conflict_level: validConflict(parsed.relationship_assessment?.conflict_level),
        description: parsed.relationship_assessment?.description || 'No description provided.'
      },
      recommendation: validRecommendation(parsed.recommendation),
      recommendation_reason: parsed.recommendation_reason || 'No reason provided.',
      editor_note: parsed.editor_note || undefined
    }

    return report
  } catch (err) {
    console.error('[ANTHROPIC] Error:', err)
    return fallbackReport(deterministicScore, deterministicLevel)
  }
}

export async function callClaudeNetworkAnalysis(payload: {
  subjectName: string
  journalName: string
  startYear: number
  endYear: number
  nodeCount: number
  edgeCount: number
  reciprocalPairs: number
  reciprocityRate: number
  clusterSize: number
  internalRate: number
  externalRate: number
  avgCitations: number
  temporalSpike: boolean
  spikePeriod: string
  clusterMembers: string[]
}): Promise<{
  manipulation_likelihood: 'HIGH' | 'MEDIUM' | 'LOW'
  pattern_type: string
  evidence_strength: 'STRONG' | 'MODERATE' | 'WEAK'
  key_finding: string
  statistical_basis: string
  analysis: string
  recommended_action: string
} | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) return null

  const system = `You are The Watcher. You analyze citation network patterns in academic publishing
to distinguish legitimate scholarly exchange from coordinated manipulation.

Citation rings are groups of researchers who cite each other excessively and
reciprocally to artificially inflate their citation counts and journal impact factors.
They damage the integrity of academic metrics that publishers and funders rely on.

Your analysis must be grounded in the network statistics provided.
Return only the JSON object specified. No text outside the JSON.`

  const user = `Analyze this citation network for manipulation patterns.

NETWORK DATA:
${JSON.stringify(
  {
    analysis_subject: payload.subjectName,
    journal: payload.journalName,
    analysis_period: `${payload.startYear}-${payload.endYear}`,
    network_statistics: {
      total_nodes: payload.nodeCount,
      total_edges: payload.edgeCount,
      reciprocal_pairs: payload.reciprocalPairs,
      reciprocity_rate_percent: payload.reciprocityRate,
      largest_suspicious_cluster_size: payload.clusterSize,
      internal_citation_rate_percent: payload.internalRate,
      external_citation_rate_percent: payload.externalRate,
      average_citations_per_author: payload.avgCitations,
      temporal_spike_detected: payload.temporalSpike,
      spike_period: payload.spikePeriod
    },
    flagged_cluster_members: payload.clusterMembers,
    baseline_comparison: {
      normal_reciprocity_rate: 'less than 15 percent',
      normal_internal_rate: 'less than 30 percent',
      this_network_reciprocity: `${payload.reciprocityRate} percent`,
      this_network_internal: `${payload.internalRate} percent`
    }
  },
  null,
  2
)}

Return exactly:
{
  "manipulation_likelihood": "<HIGH|MEDIUM|LOW>",
  "pattern_type": "<CITATION_RING|CITATION_CARTEL|SELF_CITATION_ABUSE|NORMAL|AMBIGUOUS>",
  "evidence_strength": "<STRONG|MODERATE|WEAK>",
  "key_finding": "<one sentence — most significant observation>",
  "statistical_basis": "<one sentence — which numbers deviate most from baseline>",
  "analysis": "<2-3 sentences — full pattern description>",
  "recommended_action": "<one specific action for the editorial team>"
}`

  try {
    const res = await fetch(ANTHROPIC_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 600,
        temperature: 0.1,
        system,
        messages: [{ role: 'user', content: user }]
      })
    })
    if (!res.ok) return null
    const data = await res.json()
    const text = data?.content?.[0]?.text || ''
    return extractJson(text)
  } catch (err) {
    console.error('[ANTHROPIC NETWORK]', err)
    return null
  }
}
