import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { randomBytes } from 'crypto'
import {
  searchAuthorByName,
  getCoauthorCount,
  getMutualCitationCount,
  extractPrimaryField,
  checkFieldMatch,
  estimateYearsActive,
  getAuthorPublications
} from '@/lib/openalex'
import { calculateRiskScore, SCORER_VERSION } from '@/lib/risk-scorer'
import {
  getCredentialsByEmail,
  logVerification,
  upsertReviewer,
  getPriorFraudFlagCount,
  getPreviousVerification
} from '@/lib/db'
import { verifyCredentialOnChain } from '@/lib/blockchain'
import { analyzeRisk } from '@/lib/llm'
import { callGroqPrescreen } from '@/lib/groq'
import { getOrcidProfile, verifyOrcidBinding, normaliseOrcid } from '@/lib/orcid'
import { getDomainAge } from '@/lib/whois'
import { lookupRetractions } from '@/lib/retraction-watch'
import { detectAiText } from '@/lib/ai-detector'
import { rateLimit, checkOrigin } from '@/lib/rate-limit'
import { preflight, withCors } from '@/lib/cors'
import { CLEAR_THRESHOLD, PERSONAL_EMAIL_DOMAINS, INSTITUTIONAL_TLDS } from '@/constants'
import type {
  VerificationResult,
  RiskReport,
  DataSourceTrace,
  ScoringFactor
} from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function OPTIONS(req: NextRequest) {
  return preflight(req)
}

const RequestSchema = z.object({
  reviewer_email: z.string().email(),
  reviewer_name: z.string().min(2),
  reviewer_orcid: z.string().optional(),
  claimed_field: z.string().min(2),
  claimed_institution: z.string().optional(),
  author_name: z.string().min(2),
  author_institution: z.string().optional(),
  journal_name: z.string().optional(),
  paper_title: z.string().optional()
})

function detectEmailType(email: string): 'institutional' | 'personal' | 'suspicious' {
  const domain = email.split('@')[1]?.toLowerCase()
  if (!domain) return 'suspicious'
  if (PERSONAL_EMAIL_DOMAINS.includes(domain)) return 'personal'
  if (INSTITUTIONAL_TLDS.some(tld => domain.endsWith(tld))) return 'institutional'
  if (domain.split('.').length >= 2) return 'institutional'
  return 'suspicious'
}

function generateRequestId(): string {
  return `TW-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`
}

function generateShareToken(): string {
  return randomBytes(12).toString('base64url')
}

export async function POST(req: NextRequest) {
  const startTime = Date.now()
  const cors = (res: NextResponse) => withCors(res, req)

  const limit = rateLimit(req, { max: 30, windowMs: 60_000, bucket: 'verify' })
  if (!limit.ok) return cors(limit.response)
  const origin = checkOrigin(req)
  if (!origin.ok) return cors(origin.response)

  try {
    const body = await req.json()
    const parsed = RequestSchema.safeParse(body)
    if (!parsed.success) {
      return cors(NextResponse.json(
        { error: 'INVALID_INPUT', details: parsed.error.issues },
        { status: 400 }
      ))
    }

    const input = parsed.data
    const emailType = detectEmailType(input.reviewer_email)

    // Parallel: ORCID, OpenAlex (reviewer), OpenAlex (author), Postgres lookups,
    // WHOIS, prior verification.
    const orcidNorm = input.reviewer_orcid
      ? normaliseOrcid(input.reviewer_orcid)
      : null

    const [
      orcidProfile,
      reviewerAuthors,
      authorAuthors,
      credentials,
      priorFraudFlags,
      domainAge,
      previousVerification
    ] = await Promise.all([
      orcidNorm ? getOrcidProfile(orcidNorm) : Promise.resolve(null),
      searchAuthorByName(input.reviewer_name),
      searchAuthorByName(input.author_name),
      getCredentialsByEmail(input.reviewer_email),
      getPriorFraudFlagCount(input.reviewer_email),
      getDomainAge(input.reviewer_email),
      getPreviousVerification(input.reviewer_email)
    ])

    const reviewer = reviewerAuthors[0] || null
    const author = authorAuthors[0] || null

    let mutualCitations = { reviewerCitedAuthor: 0, authorCitedReviewer: 0 }
    let coauthorCount = 0
    let retractedWorksCount = 0
    let aiTextLikelihood = 0

    if (reviewer && author) {
      const [mc, cc] = await Promise.all([
        getMutualCitationCount(reviewer.id, author.id),
        getCoauthorCount(reviewer.id, author.id)
      ])
      mutualCitations = mc
      coauthorCount = cc
    }

    if (reviewer) {
      // Pull recent works to count retractions and run tortured-phrase
      // detection on the titles.
      const works = await getAuthorPublications(reviewer.id, 20)
      retractedWorksCount = works.filter((w: any) => w?.is_retracted === true).length
      const titles = works.map((w: any) => w?.title || '').filter(Boolean)
      aiTextLikelihood = detectAiText(titles).likelihood
    }

    let blockchainVerified = false
    if (credentials.length > 0) {
      const latest = credentials[0]
      const onChain = await verifyCredentialOnChain(
        latest.credential_id,
        latest.content_hash
      )
      blockchainVerified = onChain.isValid && !onChain.isRevoked
    }

    const fieldMatch = checkFieldMatch(reviewer, input.claimed_field)
    const totalMutual =
      mutualCitations.reviewerCitedAuthor + mutualCitations.authorCitedReviewer

    // ORCID identity binding
    const orcidVerification = orcidProfile
      ? verifyOrcidBinding(orcidProfile, input.reviewer_email, input.reviewer_name)
      : null
    const orcidVerified = orcidVerification?.verified === true

    // Retraction Watch hits
    const retractionLookup = lookupRetractions(input.reviewer_name)

    const sameInstitution =
      !!input.author_institution &&
      !!reviewer?.last_known_institution?.display_name &&
      reviewer.last_known_institution.display_name
        .toLowerCase()
        .includes(input.author_institution.toLowerCase())

    const prescreen = await callGroqPrescreen({
      email: input.reviewer_email,
      emailType,
      emailDomainAgeDays: domainAge.ageDays || 0,
      publicationCount: reviewer?.works_count || 0,
      yearsActive: estimateYearsActive(reviewer),
      fieldMatch,
      mutualCitations: totalMutual,
      coauthorCount,
      credentialCount: credentials.length
    })

    const scoring = calculateRiskScore({
      hasOpenAlexProfile: !!reviewer,
      publicationCount: reviewer?.works_count || 0,
      yearsActive: estimateYearsActive(reviewer),
      emailType,
      emailDomainAgeDays: domainAge.ageDays ?? 365,
      fieldMatchScore: fieldMatch ? 80 : 10,
      mutualCitationCount: totalMutual,
      coauthorCount,
      sameInstitution,
      lastCollaborationYears: 5,
      credentialCount: credentials.length,
      priorFraudFlags,
      reviewsOnlyForThisAuthor: false,
      orcidVerified,
      retractedWorksCount,
      retractionWatchHits: retractionLookup.hits,
      aiTextLikelihood
    })

    const dataSourceTrace: DataSourceTrace = {
      openalex_used: !!reviewer,
      scholar_fallback_used:
        !!reviewer && reviewer.id?.includes('semanticscholar.org'),
      orcid_resolved: !!orcidProfile,
      orcid_verified: orcidVerified,
      whois_used: domainAge.source === 'whoisxmlapi',
      retraction_watch_hits: retractionLookup.hits,
      retracted_works_count: retractedWorksCount,
      ai_text_likelihood: aiTextLikelihood,
      prescreen_quick_flags: prescreen.quick_flags,
      scorer_version: SCORER_VERSION
    }

    const factors: ScoringFactor[] = scoring.factors.map(f => ({
      name: f.name,
      description: f.description,
      weight: f.weight,
      score: f.score,
      triggered: f.triggered
    }))

    const shareToken = generateShareToken()

    // Cheap-exit branch
    if (
      scoring.total < CLEAR_THRESHOLD &&
      prescreen.pre_score < CLEAR_THRESHOLD &&
      !prescreen.needs_deep_analysis &&
      prescreen.quick_flags.length === 0 &&
      retractionLookup.hits === 0 &&
      retractedWorksCount === 0
    ) {
      const matched = reviewer
        ? [extractPrimaryField(reviewer)].filter(Boolean)
        : []
      const report: RiskReport = {
        risk_score: scoring.total,
        risk_level: scoring.level,
        summary:
          'No significant concerns identified. Reviewer profile and relationship to author appear consistent with a legitimate, independent peer reviewer.',
        flags: [],
        expertise_match: {
          score: fieldMatch ? 85 : 50,
          matched_fields: matched,
          assessment: fieldMatch
            ? 'Field expertise consistent with claimed area.'
            : 'Field expertise partially matches claimed area.'
        },
        relationship_assessment: {
          conflict_level: 'NONE',
          description:
            'No significant relationship detected between reviewer and submitting author.'
        },
        recommendation: 'APPROVE',
        recommendation_reason: 'No red flags identified across all verification checks.'
      }

      const result: VerificationResult = {
        request_id: generateRequestId(),
        verified_at: new Date().toISOString(),
        risk_score: scoring.total,
        risk_level: scoring.level,
        recommendation: 'APPROVE',
        report,
        data_sources: {
          openalex_found: !!reviewer,
          credentials_found: credentials.length,
          blockchain_verified: blockchainVerified
        },
        scoring_factors: factors,
        prescreen_flags: prescreen.quick_flags,
        data_source_trace: dataSourceTrace,
        scorer_version: SCORER_VERSION,
        share_token: shareToken,
        previous_score: previousVerification?.risk_score ?? null,
        previous_at: previousVerification?.created_at ?? null,
        processing_time_ms: Date.now() - startTime
      }

      if (reviewer) {
        await upsertReviewer({
          email: input.reviewer_email,
          name: input.reviewer_name,
          openalex_id: reviewer.id,
          orcid: orcidNorm || undefined,
          institution: reviewer.last_known_institution?.display_name,
          primary_field: extractPrimaryField(reviewer)
        })
      }

      const cheapId = await logVerification({
        reviewer_email: input.reviewer_email,
        reviewer_name: input.reviewer_name,
        reviewer_orcid: orcidNorm,
        author_name: input.author_name,
        journal_id: input.journal_name,
        paper_title: input.paper_title,
        risk_score: scoring.total,
        risk_level: scoring.level,
        recommendation: 'APPROVE',
        flags: [],
        claude_analysis: null,
        data_sources: result.data_sources,
        factors,
        prescreen_flags: prescreen.quick_flags,
        scorer_version: SCORER_VERSION,
        share_token: shareToken,
        processing_ms: result.processing_time_ms
      })
      result.verification_id = cheapId

      return cors(NextResponse.json(result))
    }

    const aiReport = await analyzeRisk(
      {
        reviewer: input,
        reviewerOpenAlex: reviewer,
        authorOpenAlex: author,
        mutualCitations,
        coauthorCount,
        credentials,
        scoringFactors: scoring.factors
      },
      scoring.total,
      scoring.level
    )

    const finalScore = Math.max(scoring.total, aiReport.risk_score)
    aiReport.risk_score = finalScore
    aiReport.risk_level = scoring.level

    const result: VerificationResult = {
      request_id: generateRequestId(),
      verified_at: new Date().toISOString(),
      risk_score: finalScore,
      risk_level: scoring.level,
      recommendation: aiReport.recommendation,
      report: aiReport,
      data_sources: {
        openalex_found: !!reviewer,
        credentials_found: credentials.length,
        blockchain_verified: blockchainVerified
      },
      scoring_factors: factors,
      prescreen_flags: prescreen.quick_flags,
      data_source_trace: dataSourceTrace,
      scorer_version: SCORER_VERSION,
      share_token: shareToken,
      previous_score: previousVerification?.risk_score ?? null,
      previous_at: previousVerification?.created_at ?? null,
      processing_time_ms: Date.now() - startTime
    }

    if (reviewer) {
      await upsertReviewer({
        email: input.reviewer_email,
        name: input.reviewer_name,
        openalex_id: reviewer.id,
        orcid: orcidNorm || undefined,
        institution: reviewer.last_known_institution?.display_name,
        primary_field: extractPrimaryField(reviewer)
      })
    }

    const deepId = await logVerification({
      reviewer_email: input.reviewer_email,
      reviewer_name: input.reviewer_name,
      reviewer_orcid: orcidNorm,
      author_name: input.author_name,
      journal_id: input.journal_name,
      paper_title: input.paper_title,
      risk_score: finalScore,
      risk_level: scoring.level,
      recommendation: aiReport.recommendation,
      flags: aiReport.flags,
      claude_analysis: aiReport,
      data_sources: result.data_sources,
      factors,
      prescreen_flags: prescreen.quick_flags,
      scorer_version: SCORER_VERSION,
      share_token: shareToken,
      processing_ms: result.processing_time_ms
    })
    result.verification_id = deepId

    return cors(NextResponse.json(result))
  } catch (error) {
    console.error('[VERIFY] Error:', error)
    return cors(NextResponse.json(
      { error: 'VERIFICATION_FAILED', message: 'Internal error during verification' },
      { status: 500 }
    ))
  }
}
