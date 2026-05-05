import type { RiskLevel } from '@/types'
import { scoreToLevel } from '@/constants'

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
}

export interface RiskFactor {
  name: string
  weight: number
  score: number
  triggered: boolean
}

export interface ScoringResult {
  total: number
  level: RiskLevel
  factors: RiskFactor[]
}

export function calculateRiskScore(inputs: RiskInputs): ScoringResult {
  const factors: RiskFactor[] = [
    {
      name: 'IDENTITY_UNVERIFIABLE',
      weight: 25,
      score: !inputs.hasOpenAlexProfile
        ? 100
        : inputs.publicationCount < 2
        ? 80
        : inputs.publicationCount < 5
        ? 40
        : 0,
      triggered: !inputs.hasOpenAlexProfile || inputs.publicationCount < 5
    },
    {
      name: 'NO_CREDENTIAL_HISTORY',
      weight: 15,
      score:
        inputs.credentialCount === 0 ? 65 : inputs.credentialCount < 3 ? 30 : 0,
      triggered: inputs.credentialCount < 3
    },
    {
      name: 'HIGH_MUTUAL_CITATIONS',
      weight: 20,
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
      weight: 20,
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
      weight: 10,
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
      weight: 10,
      score:
        inputs.fieldMatchScore < 20 ? 80 : inputs.fieldMatchScore < 50 ? 40 : 0,
      triggered: inputs.fieldMatchScore < 50
    }
  ]

  let total = Math.round(
    factors.reduce((sum, f) => sum + (f.score * f.weight) / 100, 0)
  )

  if (inputs.priorFraudFlags > 0) total = Math.max(total, 75)
  if (inputs.priorFraudFlags > 1) total = Math.max(total, 85)
  if (inputs.reviewsOnlyForThisAuthor) total = Math.max(total, 80)
  if (inputs.sameInstitution && inputs.coauthorCount > 0) {
    total = Math.max(total, 60)
  }

  total = Math.min(100, Math.max(0, total))

  return { total, level: scoreToLevel(total), factors }
}
