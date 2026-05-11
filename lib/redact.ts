// PII redaction utilities. Used in the dashboard, audit log, and public share
// page so reviewer email addresses are not exposed in the clear.

export function redactEmail(email: string | null | undefined): string {
  if (!email) return ''
  const [local, domain] = email.split('@')
  if (!domain) return '***'
  const localRedacted =
    local.length <= 2
      ? local[0] + '*'
      : local[0] + '*'.repeat(Math.min(6, local.length - 2)) + local[local.length - 1]

  const parts = domain.split('.')
  if (parts.length < 2) return `${localRedacted}@${parts[0][0]}***`
  const tld = parts.pop()!
  const sld = parts.pop()!
  const sldRedacted =
    sld.length <= 2 ? sld[0] + '*' : sld[0] + '*'.repeat(Math.min(4, sld.length - 1))
  return `${localRedacted}@${sldRedacted}.${tld}`
}

export function redactName(name: string | null | undefined): string {
  if (!name) return ''
  const trimmed = name.trim()
  if (trimmed.length <= 2) return trimmed[0] + '.'
  // Show initial + last name's first letter (e.g. "Jane Smith" -> "J. S.")
  const parts = trimmed.split(/\s+/)
  if (parts.length === 1) return parts[0][0] + '.'
  return parts.map(p => p[0] + '.').join(' ')
}

export function redactOrcid(orcid: string | null | undefined): string {
  if (!orcid) return ''
  // ORCID iDs are public — the standard redaction is just the last group.
  // We show the last 4 chars only.
  return '****-****-****-' + orcid.slice(-4)
}
