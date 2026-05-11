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
  reviewer_orcid?: string | null
  author_name: string
  journal_id?: string
  paper_title?: string
  risk_score: number
  risk_level: string
  recommendation: string
  flags: unknown
  claude_analysis: unknown
  data_sources: unknown
  factors?: unknown
  prescreen_flags?: unknown
  scorer_version?: string
  share_token?: string | null
  processing_ms: number
}): Promise<string | null> {
  const rows = await query<{ id: string }>(
    `INSERT INTO verifications
       (reviewer_email, reviewer_name, reviewer_orcid, author_name, journal_id,
        paper_title, risk_score, risk_level, recommendation, flags,
        claude_analysis, data_sources, factors, prescreen_flags, scorer_version,
        share_token, processing_ms)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb,
             $12::jsonb, $13::jsonb, $14::jsonb, $15, $16, $17)
     RETURNING id`,
    [
      payload.reviewer_email,
      payload.reviewer_name,
      payload.reviewer_orcid || null,
      payload.author_name,
      payload.journal_id || null,
      payload.paper_title || null,
      payload.risk_score,
      payload.risk_level,
      payload.recommendation,
      JSON.stringify(payload.flags ?? null),
      JSON.stringify(payload.claude_analysis ?? null),
      JSON.stringify(payload.data_sources ?? null),
      JSON.stringify(payload.factors ?? null),
      JSON.stringify(payload.prescreen_flags ?? null),
      payload.scorer_version || null,
      payload.share_token || null,
      payload.processing_ms
    ]
  )
  return rows[0]?.id || null
}

export async function getPreviousVerification(
  email: string
): Promise<{ risk_score: number; created_at: string } | null> {
  const rows = await query<{ risk_score: number; created_at: string }>(
    `SELECT risk_score, created_at FROM verifications
     WHERE reviewer_email = $1
     ORDER BY created_at DESC
     LIMIT 1`,
    [email]
  )
  return rows[0] || null
}

export async function getVerificationByShareToken(
  token: string
): Promise<any | null> {
  const rows = await query(
    `SELECT * FROM verifications WHERE share_token = $1 LIMIT 1`,
    [token]
  )
  return rows[0] || null
}

export async function getVerificationById(id: string): Promise<any | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return null
  }
  const rows = await query(
    `SELECT * FROM verifications WHERE id = $1 LIMIT 1`,
    [id]
  )
  return rows[0] || null
}

export async function getVerificationsByOrcid(
  orcid: string,
  limit = 20
): Promise<any[]> {
  return query(
    `SELECT * FROM verifications
     WHERE reviewer_orcid = $1
     ORDER BY created_at DESC
     LIMIT $2`,
    [orcid, limit]
  )
}

export async function setEditorDecision(
  verificationId: string,
  decision: 'INVITED' | 'DISCLOSED' | 'DECLINED',
  note?: string
): Promise<boolean> {
  const rows = await query<{ id: string }>(
    `UPDATE verifications
     SET editor_decision = $2,
         editor_decision_note = $3,
         editor_decision_at = NOW()
     WHERE id = $1
     RETURNING id`,
    [verificationId, decision, note || null]
  )
  return rows.length > 0
}

export async function createEmailVerification(payload: {
  email: string
  token: string
  context: string
  expiresAt: Date
}): Promise<string | null> {
  const rows = await query<{ id: string }>(
    `INSERT INTO email_verifications (email, token, context, expires_at)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [payload.email, payload.token, payload.context, payload.expiresAt.toISOString()]
  )
  return rows[0]?.id || null
}

export async function consumeEmailVerification(
  token: string
): Promise<{ email: string; context: string } | null> {
  const rows = await query<{ email: string; context: string; verified_at: string | null; expires_at: string }>(
    `SELECT email, context, verified_at, expires_at FROM email_verifications WHERE token = $1`,
    [token]
  )
  const row = rows[0]
  if (!row) return null
  if (new Date(row.expires_at).getTime() < Date.now()) return null
  if (!row.verified_at) {
    await query(
      `UPDATE email_verifications SET verified_at = NOW() WHERE token = $1`,
      [token]
    )
  }
  return { email: row.email, context: row.context }
}

export async function isEmailRecentlyVerified(
  email: string,
  context: string,
  maxAgeMs = 7 * 24 * 60 * 60 * 1000
): Promise<boolean> {
  const cutoff = new Date(Date.now() - maxAgeMs).toISOString()
  const rows = await query<{ id: string }>(
    `SELECT id FROM email_verifications
     WHERE email = $1
       AND context = $2
       AND verified_at IS NOT NULL
       AND verified_at >= $3
     LIMIT 1`,
    [email, context, cutoff]
  )
  return rows.length > 0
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

export function slugifyName(name: string): string {
  const base = (name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return base || 'reviewer'
}

async function reserveSlug(name: string, email: string): Promise<string> {
  // Preserve any existing slug already assigned to this email.
  const existing = await query<{ slug: string | null }>(
    `SELECT slug FROM reviewers WHERE email = $1`,
    [email]
  )
  if (existing[0]?.slug) return existing[0].slug

  const base = slugifyName(name)
  let candidate = base
  let n = 1
  while (true) {
    const rows = await query<{ id: string }>(
      `SELECT id FROM reviewers WHERE slug = $1`,
      [candidate]
    )
    if (rows.length === 0) return candidate
    n += 1
    candidate = `${base}-${n}`
    if (n > 999) return `${base}-${Date.now()}`
  }
}

export async function upsertReviewer(payload: {
  email: string
  name: string
  openalex_id?: string
  orcid?: string
  institution?: string
  primary_field?: string
}): Promise<string | null> {
  const slug = await reserveSlug(payload.name, payload.email)
  const rows = await query<{ id: string }>(
    `INSERT INTO reviewers (email, name, openalex_id, orcid, institution, primary_field, slug, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
     ON CONFLICT (email) DO UPDATE SET
       name           = EXCLUDED.name,
       openalex_id    = COALESCE(EXCLUDED.openalex_id, reviewers.openalex_id),
       orcid          = COALESCE(EXCLUDED.orcid, reviewers.orcid),
       institution    = COALESCE(EXCLUDED.institution, reviewers.institution),
       primary_field  = COALESCE(EXCLUDED.primary_field, reviewers.primary_field),
       slug           = COALESCE(reviewers.slug, EXCLUDED.slug),
       updated_at     = NOW()
     RETURNING id`,
    [
      payload.email,
      payload.name,
      payload.openalex_id || null,
      payload.orcid || null,
      payload.institution || null,
      payload.primary_field || null,
      slug
    ]
  )
  return rows[0]?.id || null
}

export async function getReviewerBySlug(slug: string): Promise<any | null> {
  const rows = await query(`SELECT * FROM reviewers WHERE slug = $1 LIMIT 1`, [slug])
  return rows[0] || null
}

export async function getReviewerByEmail(email: string): Promise<any | null> {
  const rows = await query(`SELECT * FROM reviewers WHERE email = $1 LIMIT 1`, [email])
  return rows[0] || null
}

export async function searchReviewers(q: string, limit = 30): Promise<any[]> {
  const cleaned = q.trim()
  if (!cleaned) {
    return query(
      `SELECT id, name, slug, institution, primary_field, orcid, updated_at
       FROM reviewers
       ORDER BY updated_at DESC NULLS LAST
       LIMIT $1`,
      [limit]
    )
  }
  const pattern = `%${cleaned.toLowerCase()}%`
  return query(
    `SELECT id, name, slug, institution, primary_field, orcid, updated_at
     FROM reviewers
     WHERE LOWER(name) LIKE $1
        OR LOWER(slug) LIKE $1
        OR LOWER(COALESCE(institution, '')) LIKE $1
     ORDER BY updated_at DESC NULLS LAST
     LIMIT $2`,
    [pattern, limit]
  )
}

export async function getVerificationsByReviewerEmail(
  email: string,
  limit = 30
): Promise<any[]> {
  return query(
    `SELECT * FROM verifications
     WHERE reviewer_email = $1
     ORDER BY created_at DESC
     LIMIT $2`,
    [email, limit]
  )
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
