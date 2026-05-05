import { Pool } from 'pg'
import type { ReviewerCredential } from '@/types'

let pool: Pool | null = null

export function getPool(): Pool | null {
  if (pool) return pool
  const url = process.env.DATABASE_URL
  if (!url) {
    console.warn('[DB] DATABASE_URL not set — falling back to localhost defaults')
  }
  try {
    pool = new Pool({
      connectionString: url || 'postgres://postgres@localhost:5432/the_watcher',
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000
    })
    pool.on('error', err => console.error('[DB POOL]', err))
    return pool
  } catch (err) {
    console.error('[DB] Failed to create pool:', err)
    return null
  }
}

async function query<T = any>(text: string, params: unknown[] = []): Promise<T[]> {
  const p = getPool()
  if (!p) return []
  try {
    const res = await p.query(text, params as any[])
    return res.rows as T[]
  } catch (err) {
    console.error('[DB QUERY]', err)
    return []
  }
}

export async function getCredentialsByEmail(
  email: string
): Promise<ReviewerCredential[]> {
  return query<ReviewerCredential>(
    `SELECT c.*
     FROM credentials c
     JOIN reviewers r ON c.reviewer_id = r.id
     WHERE r.email = $1 AND c.is_revoked = false
     ORDER BY c.issued_at DESC`,
    [email]
  )
}

export async function getCredentialsByReviewerId(
  reviewerId: string
): Promise<ReviewerCredential[]> {
  return query<ReviewerCredential>(
    `SELECT * FROM credentials WHERE reviewer_id = $1 ORDER BY issued_at DESC`,
    [reviewerId]
  )
}

export async function getRecentCredentials(limit = 50): Promise<ReviewerCredential[]> {
  return query<ReviewerCredential>(
    `SELECT * FROM credentials ORDER BY created_at DESC LIMIT $1`,
    [limit]
  )
}

export interface CredentialHistoryRow extends ReviewerCredential {
  reviewer_email: string
  reviewer_name: string
  created_at: string
}

export async function getCredentialHistory(
  limit = 100
): Promise<CredentialHistoryRow[]> {
  return query<CredentialHistoryRow>(
    `SELECT c.*, r.email AS reviewer_email, r.name AS reviewer_name
     FROM credentials c
     LEFT JOIN reviewers r ON r.id = c.reviewer_id
     ORDER BY c.created_at DESC
     LIMIT $1`,
    [limit]
  )
}

export async function logVerification(payload: {
  reviewer_email: string
  reviewer_name: string
  author_name: string
  journal_id?: string
  paper_title?: string
  risk_score: number
  risk_level: string
  recommendation: string
  flags: unknown
  claude_analysis: unknown
  data_sources: unknown
  processing_ms: number
}): Promise<string | null> {
  const rows = await query<{ id: string }>(
    `INSERT INTO verifications
       (reviewer_email, reviewer_name, author_name, journal_id, paper_title,
        risk_score, risk_level, recommendation, flags, claude_analysis,
        data_sources, processing_ms)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb, $11::jsonb, $12)
     RETURNING id`,
    [
      payload.reviewer_email,
      payload.reviewer_name,
      payload.author_name,
      payload.journal_id || null,
      payload.paper_title || null,
      payload.risk_score,
      payload.risk_level,
      payload.recommendation,
      JSON.stringify(payload.flags ?? null),
      JSON.stringify(payload.claude_analysis ?? null),
      JSON.stringify(payload.data_sources ?? null),
      payload.processing_ms
    ]
  )
  return rows[0]?.id || null
}

export async function getRecentVerifications(limit = 25): Promise<any[]> {
  return query(
    `SELECT * FROM verifications ORDER BY created_at DESC LIMIT $1`,
    [limit]
  )
}

export async function getReviewerById(id: string): Promise<any | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return null
  }
  const rows = await query(`SELECT * FROM reviewers WHERE id = $1`, [id])
  return rows[0] || null
}

export async function upsertReviewer(payload: {
  email: string
  name: string
  openalex_id?: string
  orcid?: string
  institution?: string
  primary_field?: string
}): Promise<string | null> {
  const rows = await query<{ id: string }>(
    `INSERT INTO reviewers (email, name, openalex_id, orcid, institution, primary_field, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW())
     ON CONFLICT (email) DO UPDATE SET
       name           = EXCLUDED.name,
       openalex_id    = COALESCE(EXCLUDED.openalex_id, reviewers.openalex_id),
       orcid          = COALESCE(EXCLUDED.orcid, reviewers.orcid),
       institution    = COALESCE(EXCLUDED.institution, reviewers.institution),
       primary_field  = COALESCE(EXCLUDED.primary_field, reviewers.primary_field),
       updated_at     = NOW()
     RETURNING id`,
    [
      payload.email,
      payload.name,
      payload.openalex_id || null,
      payload.orcid || null,
      payload.institution || null,
      payload.primary_field || null
    ]
  )
  return rows[0]?.id || null
}

export async function getPriorFraudFlagCount(email: string): Promise<number> {
  const rows = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM fraud_flags
     WHERE reviewer_email = $1 AND is_confirmed = true`,
    [email]
  )
  return parseInt(rows[0]?.count || '0', 10)
}

export async function insertCredential(payload: {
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
}): Promise<string | null> {
  const rows = await query<{ id: string }>(
    `INSERT INTO credentials
       (credential_id, reviewer_id, publisher_id, journal_id, field, quality,
        turnaround_days, issued_at, signature, content_hash, tx_hash)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING id`,
    [
      payload.credential_id,
      payload.reviewer_id,
      payload.publisher_id,
      payload.journal_id,
      payload.field,
      payload.quality,
      payload.turnaround_days,
      payload.issued_at,
      payload.signature,
      payload.content_hash,
      payload.tx_hash
    ]
  )
  return rows[0]?.id || null
}
