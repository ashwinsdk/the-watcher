// WhoisXML API client. Replaces estimateEmailDomainAge stub.
// https://whois.whoisxmlapi.com/documentation/making-requests
// Free tier supports ~500 requests/month.

const WHOIS_API_URL = 'https://www.whoisxmlapi.com/whoisserver/WhoisService'

export interface DomainAge {
  domain: string
  ageDays: number | null
  createdDate: string | null
  source: 'whoisxmlapi' | 'fallback'
}

const DAY_MS = 24 * 60 * 60 * 1000

// Static fallback for known long-established domains. Used when the API key
// is missing or rate-limited so the rest of the pipeline still works.
const KNOWN_OLD_DOMAINS: Record<string, string> = {
  'gmail.com': '2004-04-01',
  'yahoo.com': '1995-01-18',
  'hotmail.com': '1996-03-27',
  'outlook.com': '2010-07-15',
  'protonmail.com': '2013-05-15',
  'icloud.com': '2011-04-08',
  'mail.com': '1995-04-25',
  'aol.com': '1995-06-22'
}

export async function getDomainAge(domainOrEmail: string): Promise<DomainAge> {
  const domain = domainOrEmail.includes('@')
    ? domainOrEmail.split('@')[1]?.toLowerCase()
    : domainOrEmail.toLowerCase()

  if (!domain) {
    return { domain: domainOrEmail, ageDays: null, createdDate: null, source: 'fallback' }
  }

  const apiKey = process.env.WHOIS_API_KEY
  if (!apiKey) {
    return staticFallback(domain)
  }

  try {
    const url = `${WHOIS_API_URL}?apiKey=${encodeURIComponent(
      apiKey
    )}&domainName=${encodeURIComponent(domain)}&outputFormat=JSON`

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)
    const res = await fetch(url, { signal: controller.signal })
    clearTimeout(timeout)

    if (!res.ok) {
      console.error('[WHOIS] HTTP', res.status, domain)
      return staticFallback(domain)
    }
    const data = await res.json()

    const created =
      data?.WhoisRecord?.createdDate ||
      data?.WhoisRecord?.registryData?.createdDate ||
      null
    if (!created) {
      return staticFallback(domain)
    }
    const ts = Date.parse(created)
    if (!Number.isFinite(ts)) return staticFallback(domain)

    const ageDays = Math.max(0, Math.floor((Date.now() - ts) / DAY_MS))
    return { domain, ageDays, createdDate: created, source: 'whoisxmlapi' }
  } catch (err) {
    console.error('[WHOIS]', err)
    return staticFallback(domain)
  }
}

function staticFallback(domain: string): DomainAge {
  const known = KNOWN_OLD_DOMAINS[domain]
  if (known) {
    const ageDays = Math.floor((Date.now() - Date.parse(known)) / DAY_MS)
    return { domain, ageDays, createdDate: known, source: 'fallback' }
  }
  // Unknown domain — assume institutional TLD heuristic
  if (
    domain.endsWith('.edu') ||
    domain.endsWith('.ac.uk') ||
    domain.endsWith('.edu.au') ||
    domain.endsWith('.ac.jp')
  ) {
    return { domain, ageDays: 3650, createdDate: null, source: 'fallback' }
  }
  return { domain, ageDays: null, createdDate: null, source: 'fallback' }
}
