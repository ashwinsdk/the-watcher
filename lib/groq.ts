import type {
  PrescreenInput,
  PrescreenResult,
  ClaudeAnalysisInput,
  RiskReport,
  RiskLevel,
  Recommendation,
  FlagCategory,
  ConflictLevel
} from '@/types'
import { extractPrimaryField, extractFields } from '@/lib/openalex'

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'
const PRESCREEN_MODEL = 'llama-3.1-8b-instant'
const ANALYSIS_MODEL = 'llama-3.3-70b-versatile'
const MODEL = PRESCREEN_MODEL

const SYSTEM_PROMPT = `You are a binary classifier for academic peer review fraud detection.
You receive data about a suggested reviewer and return only JSON.
No explanations. No preamble. No markdown. Return only the JSON object.`

function extractJson(text: string): any | null {
  if (!text) return null
  const trimmed = text.trim()
  try {
    return JSON.parse(trimmed)
  } catch {
    const start = trimmed.indexOf('{')
    const end = trimmed.lastIndexOf('}')
    if (start === -1 || end === -1) return null
    try {
      return JSON.parse(trimmed.slice(start, end + 1))
    } catch {
      return null
    }
  }
}

function heuristicFallback(input: PrescreenInput): PrescreenResult {
  const flags: string[] = []
  let score = 0

  if (input.publicationCount === 0) {
    flags.push('NO_PUBLICATIONS')
    score += 50
  } else if (input.publicationCount < 3) {
    flags.push('FEW_PUBLICATIONS')
    score += 25
  }

  if (input.emailType === 'suspicious') {
    flags.push('SUSPICIOUS_EMAIL')
    score += 30
  } else if (input.emailType === 'personal') {
    flags.push('PERSONAL_EMAIL')
    score += 15
  }

  if (input.mutualCitations > 5) {
    flags.push('HIGH_MUTUAL_CITATIONS')
    score += 20
  }

  if (input.coauthorCount > 0) {
    flags.push('PRIOR_COAUTHORSHIP')
    score += 25
  }

  if (input.credentialCount === 0) {
    flags.push('NO_CREDENTIALS')
    score += 10
  }

  return {
    needs_deep_analysis: score >= 30 || flags.length > 0,
    quick_flags: flags,
    pre_score: Math.min(100, score)
  }
}

export async function callGroqPrescreen(input: PrescreenInput): Promise<PrescreenResult> {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    console.warn('[GROQ] GROQ_API_KEY not set — using heuristic fallback')
    return heuristicFallback(input)
  }

  const userPrompt = `Classify this reviewer verification request.

REVIEWER DATA:
${JSON.stringify(
  {
    email: input.email,
    email_type: input.emailType,
    email_domain_age_days: input.emailDomainAgeDays || 'unknown',
    publications_found: input.publicationCount,
    years_active: input.yearsActive,
    field_match_to_claimed: input.fieldMatch ?? 'unknown',
    mutual_citations_with_author: input.mutualCitations,
    coauthored_papers_with_author: input.coauthorCount,
    credentials_on_file: input.credentialCount
  },
  null,
  2
)}

Return exactly:
{
  "needs_deep_analysis": true or false,
  "quick_flags": ["flag1", "flag2"],
  "pre_score": integer between 0 and 100
}`

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)
    const res = await fetch(GROQ_API_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0,
        max_tokens: 200,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt }
        ]
      })
    })
    clearTimeout(timeout)

    if (!res.ok) {
      console.error('[GROQ] HTTP', res.status)
      return heuristicFallback(input)
    }

    const data = await res.json()
    const text = data?.choices?.[0]?.message?.content || ''
    const parsed = extractJson(text)
    if (!parsed) return heuristicFallback(input)

    return {
      needs_deep_analysis: !!parsed.needs_deep_analysis,
      quick_flags: Array.isArray(parsed.quick_flags)
        ? parsed.quick_flags.map(String)
        : [],
      pre_score: Number.isFinite(parsed.pre_score)
        ? Math.min(100, Math.max(0, Math.round(parsed.pre_score)))
        : 0
    }
  } catch (err) {
    console.error('[GROQ]', err)
    return heuristicFallback(input)
  }
}

const ANALYSIS_SYSTEM_PROMPT = `You are The Watcher — the peer review integrity analysis engine for Taylor & Francis.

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

OUTPUT FORMAT: Return only valid JSON. No markdown code blocks. No preamble.`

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
        evidence: 'Groq API call failed or returned malformed output.'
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

function validRisk(level: any): RiskLevel {
  const allowed: RiskLevel[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'CLEAR']
  return allowed.includes(level) ? level : 'MEDIUM'
}

function validRecommendation(rec: any): Recommendation {
  const allowed: Recommendation[] = ['APPROVE', 'DISCLOSE_REQUIRED', 'MANUAL_REVIEW', 'REJECT']
  return allowed.includes(rec) ? rec : 'MANUAL_REVIEW'
}

function validCategory(cat: any): FlagCategory {
  const allowed: FlagCategory[] = ['IDENTITY', 'CONFLICT', 'PATTERN', 'CREDENTIAL', 'EXPERTISE']
  return allowed.includes(cat) ? cat : 'PATTERN'
}

function validConflict(c: any): ConflictLevel {
  const allowed: ConflictLevel[] = ['NONE', 'MINOR', 'SIGNIFICANT', 'DISQUALIFYING']
  return allowed.includes(c) ? c : 'NONE'
}

export async function callGroqAnalysis(
  input: ClaudeAnalysisInput,
  deterministicScore: number,
  deterministicLevel: RiskLevel
): Promise<RiskReport> {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    console.error('[GROQ ANALYSIS] GROQ_API_KEY not set')
    return fallbackReport(deterministicScore, deterministicLevel)
  }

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
      )
    },
    deterministic_scoring_factors: input.scoringFactors,
    deterministic_score: deterministicScore,
    deterministic_level: deterministicLevel
  }

  const userPrompt = `Analyze this reviewer verification request.

VERIFICATION REQUEST:
${JSON.stringify(payload, null, 2)}

Return a JSON object with this exact shape:
{
  "risk_score": integer 0-100,
  "risk_level": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "CLEAR",
  "summary": "2-3 sentences. Most important finding first. No filler.",
  "flags": [
    {
      "flag_id": "CATEGORY_SHORTNAME",
      "severity": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",
      "category": "IDENTITY" | "CONFLICT" | "PATTERN" | "CREDENTIAL" | "EXPERTISE",
      "finding": "one sentence",
      "evidence": "one sentence citing specific data"
    }
  ],
  "expertise_match": {
    "score": integer 0-100,
    "matched_fields": ["field1", "field2"],
    "assessment": "one sentence"
  },
  "relationship_assessment": {
    "conflict_level": "NONE" | "MINOR" | "SIGNIFICANT" | "DISQUALIFYING",
    "description": "one sentence"
  },
  "recommendation": "APPROVE" | "DISCLOSE_REQUIRED" | "MANUAL_REVIEW" | "REJECT",
  "recommendation_reason": "one sentence",
  "editor_note": "optional 1-2 sentences"
}`

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 25000)
    const res = await fetch(GROQ_API_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: ANALYSIS_MODEL,
        temperature: 0.1,
        max_tokens: 2000,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: ANALYSIS_SYSTEM_PROMPT },
          { role: 'user', content: userPrompt }
        ]
      })
    })
    clearTimeout(timeout)

    if (!res.ok) {
      const txt = await res.text()
      console.error('[GROQ ANALYSIS] HTTP', res.status, txt)
      return fallbackReport(deterministicScore, deterministicLevel)
    }

    const data = await res.json()
    const text = data?.choices?.[0]?.message?.content || ''
    const parsed = extractJson(text)
    if (!parsed) {
      console.error('[GROQ ANALYSIS] Failed to parse JSON output:', text)
      return fallbackReport(deterministicScore, deterministicLevel)
    }

    return {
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
        description:
          parsed.relationship_assessment?.description || 'No description provided.'
      },
      recommendation: validRecommendation(parsed.recommendation),
      recommendation_reason: parsed.recommendation_reason || 'No reason provided.',
      editor_note: parsed.editor_note || undefined
    }
  } catch (err) {
    console.error('[GROQ ANALYSIS]', err)
    return fallbackReport(deterministicScore, deterministicLevel)
  }
}
