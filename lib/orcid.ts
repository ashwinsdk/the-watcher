// ORCID public API client.
// Free, no key required. Rate-limited but generous for prototype use.
// https://info.orcid.org/documentation/api-tutorials/

const ORCID_PUB_API = 'https://pub.orcid.org/v3.0'

export interface OrcidProfile {
  id: string
  givenName: string | null
  familyName: string | null
  displayName: string
  emails: string[]
  verifiedInstitutionalEmails: string[]
  employments: { organisation: string; role: string | null }[]
  peerReviewCount: number
  worksCount: number
}

const ORCID_REGEX = /^(\d{4}-){3}\d{3}[\dX]$/

export function isValidOrcid(orcid: string): boolean {
  return ORCID_REGEX.test(orcid.trim())
}

export function normaliseOrcid(input: string): string | null {
  const cleaned = input.trim().replace(/^https?:\/\/(sandbox\.)?orcid\.org\//, '')
  return isValidOrcid(cleaned) ? cleaned : null
}

async function orcidFetch<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${ORCID_PUB_API}${path}`, {
      headers: { Accept: 'application/json' },
      next: { revalidate: 3600 }
    })
    if (!res.ok) {
      if (res.status === 404) return null
      console.error('[ORCID] HTTP', res.status, path)
      return null
    }
    return (await res.json()) as T
  } catch (err) {
    console.error('[ORCID]', err)
    return null
  }
}

export async function getOrcidProfile(orcidInput: string): Promise<OrcidProfile | null> {
  const orcid = normaliseOrcid(orcidInput)
  if (!orcid) return null

  const record = await orcidFetch<any>(`/${orcid}/record`)
  if (!record) return null

  const givenName = record?.person?.name?.['given-names']?.value || null
  const familyName = record?.person?.name?.['family-name']?.value || null
  const displayName =
    [givenName, familyName].filter(Boolean).join(' ') ||
    record?.person?.name?.['credit-name']?.value ||
    orcid

  // Trust Marker: emails the researcher has added with verification status.
  // ORCID 2024 added institutional-email Trust Marker — `source-name` is the
  // verifying institution; `verified` is the boolean flag.
  const emailEntries: any[] = record?.person?.emails?.email || []
  const emails = emailEntries.map(e => e.email).filter(Boolean)
  const verifiedInstitutionalEmails = emailEntries
    .filter(
      e =>
        e.verified === true &&
        (e.source?.['source-name']?.value || e.source?.['source-orcid'])
    )
    .map(e => e.email)

  // Employments — used as additional identity signal
  const employmentSummaries: any[] =
    record?.['activities-summary']?.employments?.['affiliation-group']?.flatMap(
      (g: any) => g?.summaries || []
    ) || []
  const employments = employmentSummaries.map((s: any) => ({
    organisation:
      s?.['employment-summary']?.organization?.name ||
      s?.organization?.name ||
      '',
    role:
      s?.['employment-summary']?.['role-title'] ||
      s?.['role-title'] ||
      null
  }))

  const peerReviewGroups: any[] =
    record?.['activities-summary']?.['peer-reviews']?.group || []
  const peerReviewCount = peerReviewGroups.reduce(
    (sum, g) => sum + (g?.['peer-review-group']?.length || 0),
    0
  )

  const worksGroups: any[] = record?.['activities-summary']?.works?.group || []
  const worksCount = worksGroups.length

  return {
    id: orcid,
    givenName,
    familyName,
    displayName,
    emails,
    verifiedInstitutionalEmails,
    employments,
    peerReviewCount,
    worksCount
  }
}

export interface OrcidVerification {
  verified: boolean
  reason: string
  emailMatchesOrcidVerified: boolean
}

// Hard identity-binding check: does the claimed email/name align with the ORCID
// record? An ORCID is only treated as "verified identity" if the email the
// editor entered appears in the ORCID record's verified email list, OR if the
// claimed name matches the ORCID display name and the ORCID record has at
// least one verified institutional email.
export function verifyOrcidBinding(
  profile: OrcidProfile,
  claimedEmail: string,
  claimedName: string
): OrcidVerification {
  const emailLower = claimedEmail.toLowerCase().trim()
  const verifiedLower = profile.verifiedInstitutionalEmails.map(e =>
    e.toLowerCase().trim()
  )

  const emailMatchesOrcidVerified = verifiedLower.includes(emailLower)
  if (emailMatchesOrcidVerified) {
    return {
      verified: true,
      reason: 'Email matches ORCID-verified institutional email',
      emailMatchesOrcidVerified: true
    }
  }

  // Soft binding: name matches and ORCID has at least one verified email
  const nameNorm = claimedName.toLowerCase().replace(/[^a-z]/g, '')
  const orcidNameNorm = profile.displayName.toLowerCase().replace(/[^a-z]/g, '')
  if (
    nameNorm.length > 4 &&
    (nameNorm.includes(orcidNameNorm) || orcidNameNorm.includes(nameNorm)) &&
    profile.verifiedInstitutionalEmails.length > 0
  ) {
    return {
      verified: true,
      reason: 'ORCID display name matches and ORCID has verified institutional email',
      emailMatchesOrcidVerified: false
    }
  }

  return {
    verified: false,
    reason:
      'ORCID record exists but no Trust Marker binds the claimed email/name to it',
    emailMatchesOrcidVerified: false
  }
}
