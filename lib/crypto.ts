import { createSign, createVerify, createHash } from 'crypto'

export interface CredentialPayload {
  reviewerId: string
  publisherId: string
  journalId: string
  field: string
  quality: 'high' | 'acceptable' | 'poor'
  turnaroundDays: number
  issuedAt: number
}

function canonicalSerialize(payload: CredentialPayload): string {
  const source = payload as unknown as Record<string, unknown>
  const sorted: Record<string, unknown> = {}
  for (const key of Object.keys(source).sort()) {
    sorted[key] = source[key]
  }
  return JSON.stringify(sorted)
}

// Accept PEM with either real newlines (multi-line .env value) or the literal
// two-character sequence \n (single-line .env value). Both formats appear in
// the wild; Node's crypto module requires real newlines, so normalise here.
function normalisePem(pem: string): string {
  return pem.includes('\\n') ? pem.replace(/\\n/g, '\n') : pem
}

export function signCredential(
  payload: CredentialPayload,
  privateKeyPem: string
): string {
  const data = canonicalSerialize(payload)
  const sign = createSign('SHA256')
  sign.update(data)
  sign.end()
  return sign.sign(normalisePem(privateKeyPem), 'base64')
}

export function verifySignature(
  payload: CredentialPayload,
  signature: string,
  publicKeyPem: string
): boolean {
  try {
    const data = canonicalSerialize(payload)
    const verify = createVerify('SHA256')
    verify.update(data)
    verify.end()
    return verify.verify(normalisePem(publicKeyPem), signature, 'base64')
  } catch {
    return false
  }
}

export function hashCredential(payload: CredentialPayload): string {
  const data = canonicalSerialize(payload)
  return createHash('sha256').update(data).digest('hex')
}

export function generateCredentialId(payload: CredentialPayload): string {
  const data = `${payload.reviewerId}-${payload.publisherId}-${payload.issuedAt}`
  return createHash('sha256').update(data).digest('hex').slice(0, 32)
}
