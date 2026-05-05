import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import {
  searchAuthorByName,
  getCoauthorCount,
  getMutualCitationCount,
  extractPrimaryField,
  extractFields,
  checkFieldMatch,
  estimateYearsActive
} from '@/lib/openalex'
import { calculateRiskScore } from '@/lib/risk-scorer'
import {
  getCredentialsByEmail,
  logVerification,
  upsertReviewer,
  getPriorFraudFlagCount
} from '@/lib/db'
import { verifyCredentialOnChain } from '@/lib/blockchain'
import { analyzeRisk } from '@/lib/llm'
import { callGroqPrescreen } from '@/lib/groq'
import { CLEAR_THRESHOLD, PERSONAL_EMAIL_DOMAINS, INSTITUTIONAL_TLDS } from '@/constants'
import type { VerificationResult, RiskReport } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const RequestSchema = z.object({
  reviewer_email: z.string().email(),
  reviewer_name: z.string().min(2),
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

function estimateEmailDomainAge(email: string): number {
  const domain = email.split('@')[1]
  if (!domain) return 0
  if (INSTITUTIONAL_TLDS.some(tld => domain.endsWith(tld))) return 3650
  if (PERSONAL_EMAIL_DOMAINS.includes(domain)) return 7300
  return 365
}

function generateRequestId(): string {
  return `TW-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`
}

export async function POST(req: NextRequest) {
  const startTime = Date.now()

  try {
    const body = await req.json()
    const parsed = RequestSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_INPUT', details: parsed.error.issues },
        { status: 400 }
      )
    }

    const input = parsed.data
    const emailType = detectEmailType(input.reviewer_email)

    const [reviewerAuthors, authorAuthors, credentials, priorFraudFlags] = await Promise.all([
      searchAuthorByName(input.reviewer_name),
      searchAuthorByName(input.author_name),
      getCredentialsByEmail(input.reviewer_email),
      getPriorFraudFlagCount(input.reviewer_email)
    ])

    const reviewer = reviewerAuthors[0] || null
    const author = authorAuthors[0] || null

    let mutualCitations = { reviewerCitedAuthor: 0, authorCitedReviewer: 0 }
    let coauthorCount = 0
    if (reviewer && author) {
      const [mc, cc] = await Promise.all([
        getMutualCitationCount(reviewer.id, author.id),
        getCoauthorCount(reviewer.id, author.id)
      ])
      mutualCitations = mc
      coauthorCount = cc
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

    const prescreen = await callGroqPrescreen({
      email: input.reviewer_email,
      emailType,
      emailDomainAgeDays: estimateEmailDomainAge(input.reviewer_email),
      publicationCount: reviewer?.works_count || 0,
      yearsActive: estimateYearsActive(reviewer),
      fieldMatch,
      mutualCitations: totalMutual,
      coauthorCount,
      credentialCount: credentials.length
    })

    const sameInstitution =
      !!input.author_institution &&
      !!reviewer?.last_known_institution?.display_name &&
      reviewer.last_known_institution.display_name
        .toLowerCase()
        .includes(input.author_institution.toLowerCase())

    const scoring = calculateRiskScore({
      hasOpenAlexProfile: !!reviewer,
      publicationCount: reviewer?.works_count || 0,
      yearsActive: estimateYearsActive(reviewer),
      emailType,
      emailDomainAgeDays: estimateEmailDomainAge(input.reviewer_email),
      fieldMatchScore: fieldMatch ? 80 : 10,
      mutualCitationCount: totalMutual,
      coauthorCount,
      sameInstitution,
      lastCollaborationYears: 5,
      credentialCount: credentials.length,
      priorFraudFlags,
      reviewsOnlyForThisAuthor: false
    })

    if (
      scoring.total < CLEAR_THRESHOLD &&
      prescreen.pre_score < CLEAR_THRESHOLD &&
      !prescreen.needs_deep_analysis &&
      prescreen.quick_flags.length === 0
    ) {
      const matched = reviewer ? extractFields(reviewer, 3) : []
      const report: RiskReport = {
        risk_score: scoring.total,
        risk_level: scoring.level,
        summary:
          'No significant concerns identified. Reviewer profile and relationship to author appear consistent with a legitimate, independent peer reviewer.',
        flags: [],
        expertise_match: {
          score: fieldMatch ? 85 : 50,
          matched_fields: matched.length > 0 ? matched : [extractPrimaryField(reviewer)],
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
        processing_time_ms: Date.now() - startTime
      }

      if (reviewer) {
        await upsertReviewer({
          email: input.reviewer_email,
          name: input.reviewer_name,
          openalex_id: reviewer.id,
          institution: reviewer.last_known_institution?.display_name,
          primary_field: extractPrimaryField(reviewer)
        })
      }

      await logVerification({
        reviewer_email: input.reviewer_email,
        reviewer_name: input.reviewer_name,
        author_name: input.author_name,
        journal_id: input.journal_name,
        paper_title: input.paper_title,
        risk_score: scoring.total,
        risk_level: scoring.level,
        recommendation: 'APPROVE',
        flags: [],
        claude_analysis: null,
        data_sources: result.data_sources,
        processing_ms: result.processing_time_ms
      })

      return NextResponse.json(result)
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
      processing_time_ms: Date.now() - startTime
    }

    if (reviewer) {
      await upsertReviewer({
        email: input.reviewer_email,
        name: input.reviewer_name,
        openalex_id: reviewer.id,
        institution: reviewer.last_known_institution?.display_name,
        primary_field: extractPrimaryField(reviewer)
      })
    }

    await logVerification({
      reviewer_email: input.reviewer_email,
      reviewer_name: input.reviewer_name,
      author_name: input.author_name,
      journal_id: input.journal_name,
      paper_title: input.paper_title,
      risk_score: finalScore,
      risk_level: scoring.level,
      recommendation: aiReport.recommendation,
      flags: aiReport.flags,
      claude_analysis: aiReport,
      data_sources: result.data_sources,
      processing_ms: result.processing_time_ms
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('[VERIFY] Error:', error)
    return NextResponse.json(
      { error: 'VERIFICATION_FAILED', message: 'Internal error during verification' },
      { status: 500 }
    )
  }
}
