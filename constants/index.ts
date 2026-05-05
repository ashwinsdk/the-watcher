import type { RiskLevel } from '@/types'

export const RISK_THRESHOLDS: Record<RiskLevel, { min: number; max: number }> = {
  CRITICAL: { min: 80, max: 100 },
  HIGH: { min: 60, max: 79 },
  MEDIUM: { min: 40, max: 59 },
  LOW: { min: 20, max: 39 },
  CLEAR: { min: 0, max: 19 }
}

export const RISK_COLORS: Record<RiskLevel, string> = {
  CRITICAL: '#ff0000',
  HIGH: '#ff4400',
  MEDIUM: '#ff8800',
  LOW: '#22c55e',
  CLEAR: '#ffffff'
}

export function scoreToLevel(score: number): RiskLevel {
  if (score >= 80) return 'CRITICAL'
  if (score >= 60) return 'HIGH'
  if (score >= 40) return 'MEDIUM'
  if (score >= 20) return 'LOW'
  return 'CLEAR'
}

export const PERSONAL_EMAIL_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'hotmail.com',
  'outlook.com',
  'protonmail.com',
  'icloud.com',
  'aol.com',
  'mail.com',
  'live.com'
]

export const INSTITUTIONAL_TLDS = [
  '.edu',
  '.ac.uk',
  '.edu.au',
  '.ac.jp',
  '.edu.cn',
  '.ac.nz',
  '.edu.in',
  '.ac.za'
]

export const ACADEMIC_FIELDS = [
  'Computer Science',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Medicine',
  'Engineering',
  'Materials Science',
  'Economics',
  'Psychology',
  'Sociology',
  'Political Science',
  'Linguistics',
  'Philosophy',
  'History',
  'Environmental Science',
  'Earth Sciences',
  'Neuroscience'
]

export const PRESCREEN_THRESHOLD = 30
export const CLEAR_THRESHOLD = 20

export const PUBLISHER_ID = process.env.PUBLISHER_ID || 'taylor_francis'

export const OPENALEX_BASE_URL = 'https://api.openalex.org'
export const CROSSREF_BASE_URL = 'https://api.crossref.org'
export const ORCID_BASE_URL = 'https://pub.orcid.org/v3.0'
