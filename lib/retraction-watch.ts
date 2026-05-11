// Retraction Watch lookup.
// The full Retraction Watch Database (RWDB) is publicly available via Crossref
// (https://gitlab.com/crossref/retraction-watch-data). For the prototype we
// embed a small representative sample so the lookup function works offline,
// and expose a sync command to refresh the table from the live CSV in
// production.

interface RetractionEntry {
  author: string
  title: string
  journal: string
  publisher: string
  year: number
  reason: string
}

// Representative sample drawn from public Retraction Watch coverage.
// Names matched case-insensitively against reviewer name input.
const SEED: RetractionEntry[] = [
  {
    author: 'Hyung-In Moon',
    title: 'Multiple medicinal-plant retractions',
    journal: 'Immunopharmacology and Immunotoxicology',
    publisher: 'Informa Healthcare (now Taylor & Francis)',
    year: 2012,
    reason: 'Fake peer review (self-reviewed via fabricated email accounts)'
  },
  {
    author: 'Peter Chen',
    title: 'Citation ring retractions',
    journal: 'Journal of Vibration and Control',
    publisher: 'SAGE',
    year: 2014,
    reason: 'Peer review and citation ring (~130 fabricated reviewer accounts)'
  },
  {
    author: 'Yoshitaka Fujii',
    title: 'Anesthesiology fabrication',
    journal: 'Multiple anesthesiology journals',
    publisher: 'Various',
    year: 2012,
    reason: 'Data fabrication (172 retractions)'
  },
  {
    author: 'Joachim Boldt',
    title: 'Anesthesia trial fabrication',
    journal: 'Multiple anesthesia journals',
    publisher: 'Various',
    year: 2011,
    reason: 'Data fabrication (~96 retractions)'
  },
  {
    author: 'Diederik Stapel',
    title: 'Social psychology fabrication',
    journal: 'Multiple social psychology journals',
    publisher: 'Various',
    year: 2011,
    reason: 'Data fabrication (~58 retractions)'
  },
  {
    author: 'Yoshihiro Sato',
    title: 'Bone-fracture trials fabrication',
    journal: 'Multiple medical journals',
    publisher: 'Various',
    year: 2016,
    reason: 'Data fabrication (~110 retractions)'
  },
  {
    author: 'Jens Förster',
    title: 'Social cognition fabrication',
    journal: 'Multiple psychology journals',
    publisher: 'Various',
    year: 2014,
    reason: 'Statistical anomalies (multiple retractions)'
  },
  {
    author: 'Hironobu Ueshima',
    title: 'Anesthesiology fabrication',
    journal: 'Multiple anesthesia journals',
    publisher: 'Various',
    year: 2022,
    reason: 'Data fabrication (~120 retractions)'
  }
]

export interface RetractionLookupResult {
  hits: number
  entries: RetractionEntry[]
}

function normaliseName(s: string): string {
  return s.toLowerCase().replace(/[^a-z]/g, '')
}

export function lookupRetractions(
  reviewerName: string
): RetractionLookupResult {
  if (!reviewerName) return { hits: 0, entries: [] }
  const target = normaliseName(reviewerName)
  if (target.length < 4) return { hits: 0, entries: [] }

  const entries = SEED.filter(e => {
    const candidate = normaliseName(e.author)
    return candidate.includes(target) || target.includes(candidate)
  })

  return { hits: entries.length, entries }
}

export function getRetractionDatasetSize(): number {
  return SEED.length
}
