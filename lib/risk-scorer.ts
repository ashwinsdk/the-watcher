import type { RiskLevel } from '@/types'
import { scoreToLevel } from '@/constants'

// Bumped when weights, factors, or floors change. Persisted on every
// verification row so historical results stay explainable.
export const SCORER_VERSION = 'v2.0.0'

export interface RiskInputs {
  hasOpenAlexProfile: boolean
  publicationCount: number
  yearsActive: number

  emailType: 'institutional' | 'personal' | 'suspicious'
  emailDomainAgeDays: number

  fieldMatchScore: number

  mutualCitationCount: number
  coauthorCount: number
  sameInstitution: boolean
  lastCollaborationYears: number

  credentialCount: number
  priorFraudFlags: number
  reviewsOnlyForThisAuthor: boolean

  // v2 additions
  orcidVerified: boolean
  retractedWorksCount: number
  retractionWatchHits: number
  aiTextLikelihood: number // 0-1
}

export interface RiskFactor {
  name: string
  weight: number
  score: number
  triggered: boolean
  description: string
}

export interface ScoringResult {
  total: number
  level: RiskLevel
  factors: RiskFactor[]
  version: string
}

export function calculateRiskScore(inputs: RiskInputs): ScoringResult {
  // ORCID-verified reviewers cannot trigger the identity factor regardless of
  // publication count. Verified ORCID is a hard identity-binding signal.
  const identityScore = inputs.orcidVerified
    ? 0
    : !inputs.hasOpenAlexProfile
    ? 100
    : inputs.publicationCount < 2
    ? 80
    : inputs.publicationCount < 5
    ? 40
    : 0

  const factors: RiskFactor[] = [
    {
      name: 'IDENTITY_UNVERIFIABLE',
      description: 'Cannot confirm reviewer is a real, publishing researcher.',
      weight: 20,
      score: identityScore,
      triggered: identityScore > 0
    },
    {
      name: 'RETRACTED_WORKS',
      description: 'Reviewer has retracted papers in their publication record.',
      weight: 15,
      score:
        inputs.retractedWorksCount > 5
          ? 100
          : inputs.retractedWorksCount > 0
          ? 70
          : 0,
      triggered: inputs.retractedWorksCount > 0
    },
    {
      name: 'NO_CREDENTIAL_HISTORY',
      description: 'No verified review history on the network.',
      weight: 12,
      score:
        inputs.credentialCount === 0 ? 65 : inputs.credentialCount < 3 ? 30 : 0,
      triggered: inputs.credentialCount < 3
    },
    {
      name: 'HIGH_MUTUAL_CITATIONS',
      description: 'Reviewer and author cite each other heavily.',
      weight: 18,
      score:
        inputs.mutualCitationCount > 10
          ? 90
          : inputs.mutualCitationCount > 5
          ? 65
          : inputs.mutualCitationCount > 2
          ? 35
          : 0,
      triggered: inputs.mutualCitationCount > 2
    },
    {
      name: 'PRIOR_COAUTHORSHIP',
      description: 'Reviewer has co-authored papers with this author.',
      weight: 17,
      score:
        inputs.coauthorCount > 3
          ? 90
          : inputs.coauthorCount > 0
          ? inputs.lastCollaborationYears < 3
            ? 70
            : 45
          : 0,
      triggered: inputs.coauthorCount > 0
    },
    {
      name: 'SUSPICIOUS_EMAIL',
      description: 'Personal-domain or new-domain reviewer email.',
      weight: 8,
      score:
        inputs.emailType === 'suspicious'
          ? 95
          : inputs.emailType === 'personal' && inputs.emailDomainAgeDays < 90
          ? 85
          : inputs.emailType === 'personal'
          ? 40
          : 0,
      triggered: inputs.emailType !== 'institutional'
    },
    {
      name: 'FIELD_MISMATCH',
      description: 'Claimed field not in reviewer publication concepts.',
      weight: 5,
      score:
        inputs.fieldMatchScore < 20 ? 80 : inputs.fieldMatchScore < 50 ? 40 : 0,
      triggered: inputs.fieldMatchScore < 50
    },
    {
      name: 'AI_TEXT_INDICATORS',
      description: 'Tortured phrases / AI-generation signals in publication text.',
      weight: 5,
      score: Math.min(100, Math.round(inputs.aiTextLikelihood * 100)),
      triggered: inputs.aiTextLikelihood > 0.3
    }
  ]

  let total = Math.round(
    factors.reduce((sum, f) => sum + (f.score * f.weight) / 100, 0)
  )

  // Hard floors — non-negotiable evidence pulls score above any weighted average
  if (inputs.priorFraudFlags > 0) total = Math.max(total, 75)
  if (inputs.priorFraudFlags > 1) total = Math.max(total, 85)
  if (inputs.reviewsOnlyForThisAuthor) total = Math.max(total, 80)
  if (inputs.sameInstitution && inputs.coauthorCount > 0) total = Math.max(total, 60)
  if (inputs.retractionWatchHits > 0) total = Math.max(total, 90)
  if (inputs.retractedWorksCount > 5) total = Math.max(total, 80)

  total = Math.min(100, Math.max(0, total))

  return { total, level: scoreToLevel(total), factors, version: SCORER_VERSION }
}
