export type RiskLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'CLEAR'

export type Recommendation = 'APPROVE' | 'DISCLOSE_REQUIRED' | 'MANUAL_REVIEW' | 'REJECT'

export type FlagCategory = 'IDENTITY' | 'CONFLICT' | 'PATTERN' | 'CREDENTIAL' | 'EXPERTISE'

export type ConflictLevel = 'NONE' | 'MINOR' | 'SIGNIFICANT' | 'DISQUALIFYING'

export interface RiskFlag {
  flag_id: string
  severity: RiskLevel
  category: FlagCategory
  finding: string
  evidence: string
}

export interface ExpertiseMatch {
  score: number
  matched_fields: string[]
  assessment: string
}

export interface RelationshipAssessment {
  conflict_level: ConflictLevel
  description: string
}

export interface RiskReport {
  risk_score: number
  risk_level: RiskLevel
  summary: string
  flags: RiskFlag[]
  expertise_match: ExpertiseMatch
  relationship_assessment: RelationshipAssessment
  recommendation: Recommendation
  recommendation_reason: string
  editor_note?: string
}

export interface VerificationRequest {
  reviewer_email: string
  reviewer_name: string
  reviewer_orcid?: string
  claimed_field: string
  claimed_institution?: string
  author_name: string
  author_institution?: string
  journal_name?: string
  paper_title?: string
}

export type EditorDecision = 'INVITED' | 'DISCLOSED' | 'DECLINED'

export interface ScoringFactor {
  name: string
  description: string
  weight: number
  score: number
  triggered: boolean
}

export interface DataSourceTrace {
  openalex_used: boolean
  scholar_fallback_used: boolean
  orcid_resolved: boolean
  orcid_verified: boolean
  whois_used: boolean
  retraction_watch_hits: number
  retracted_works_count: number
  ai_text_likelihood: number
  prescreen_quick_flags: string[]
  scorer_version: string
}

export interface VerificationResult {
  request_id: string
  verification_id?: string | null
  verified_at: string
  risk_score: number
  risk_level: RiskLevel
  recommendation: Recommendation
  report: RiskReport
  data_sources: {
    openalex_found: boolean
    credentials_found: number
    blockchain_verified: boolean
  }
  scoring_factors?: ScoringFactor[]
  prescreen_flags?: string[]
  data_source_trace?: DataSourceTrace
  scorer_version?: string
  share_token?: string | null
  previous_score?: number | null
  previous_at?: string | null
  processing_time_ms: number
}

export interface OpenAlexConcept {
  display_name: string
  score: number
  level: number
}

export interface OpenAlexAuthor {
  id: string
  display_name: string
  works_count: number
  cited_by_count: number
  x_concepts: OpenAlexConcept[]
  last_known_institution: { display_name: string; country_code: string } | null
  works_api_url: string
}

export interface ReviewerCredential {
  id: string
  credential_id: string
  reviewer_id: string
  publisher_id: string
  journal_id: string
  field: string
  quality: 'high' | 'acceptable' | 'poor'
  turnaround_days: number
  issued_at: string
  signature: string
  content_hash: string
  tx_hash: string | null
  is_revoked: boolean
}

export interface GraphNode {
  id: string
  name: string
  openalex_id: string
  risk_score: number
  publication_count: number
  x?: number
  y?: number
  fx?: number | null
  fy?: number | null
}

export interface GraphLink {
  source: string | GraphNode
  target: string | GraphNode
  citation_count: number
  is_reciprocal: boolean
}

export interface GraphData {
  nodes: GraphNode[]
  links: GraphLink[]
  statistics: {
    reciprocity_rate: number
    internal_citation_rate: number
    total_reciprocal_pairs: number
  }
}

export interface PrescreenResult {
  needs_deep_analysis: boolean
  quick_flags: string[]
  pre_score: number
}

export interface PrescreenInput {
  email: string
  emailType: 'institutional' | 'personal' | 'suspicious'
  emailDomainAgeDays?: number
  publicationCount: number
  yearsActive: number
  fieldMatch?: boolean
  mutualCitations: number
  coauthorCount: number
  credentialCount: number
}

export interface ClaudeAnalysisInput {
  reviewer: VerificationRequest
  reviewerOpenAlex: OpenAlexAuthor | null
  authorOpenAlex: OpenAlexAuthor | null
  mutualCitations: { reviewerCitedAuthor: number; authorCitedReviewer: number }
  coauthorCount: number
  credentials: ReviewerCredential[]
  scoringFactors: { name: string; weight: number; score: number; triggered: boolean }[]
}
