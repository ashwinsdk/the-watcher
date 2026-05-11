#!/usr/bin/env node
/**
 * Runs the labelled validation set against a running Watcher instance.
 * Reports per-case outcome and overall catch rate.
 *
 * Usage:
 *   npm run validate
 *   WATCHER_BASE=http://localhost:3000 npm run validate
 */
const fs = require('fs')
const path = require('path')

const BASE = process.env.WATCHER_BASE || 'http://localhost:3000'

async function runCase(c) {
  const res = await fetch(`${BASE}/api/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(c.input)
  })
  if (!res.ok) {
    const txt = await res.text().catch(() => '')
    return { ok: false, level: null, score: null, error: `HTTP ${res.status} ${txt}` }
  }
  const json = await res.json()
  const level = json.risk_level
  const score = json.risk_score
  const expected = c.expected.level_in
  const ok = expected.includes(level)
  return { ok, level, score, expected }
}

async function main() {
  const cleanPath = path.join(__dirname, 'fixtures', 'clean.json')
  const fraudPath = path.join(__dirname, 'fixtures', 'fraud.json')
  const clean = JSON.parse(fs.readFileSync(cleanPath, 'utf8'))
  const fraud = JSON.parse(fs.readFileSync(fraudPath, 'utf8'))

  console.log(`THE WATCHER - validation set vs ${BASE}`)
  console.log(`scorer cases: ${clean.length} clean + ${fraud.length} fraud\n`)

  const results = []
  let cleanPass = 0
  let fraudPass = 0

  for (const c of [...clean.map(x => ({ ...x, kind: 'CLEAN' })), ...fraud.map(x => ({ ...x, kind: 'FRAUD' }))]) {
    process.stdout.write(`[${c.kind}] ${c.label.padEnd(45)} `)
    try {
      const r = await runCase(c)
      results.push({ kind: c.kind, label: c.label, ...r })
      if (r.ok) {
        if (c.kind === 'CLEAN') cleanPass++
        else fraudPass++
        console.log(`PASS  ${r.level} ${String(r.score).padStart(3, '0')}`)
      } else if (r.error) {
        console.log(`ERROR ${r.error}`)
      } else {
        console.log(
          `FAIL  got ${r.level} ${String(r.score).padStart(3, '0')} expected ${r.expected.join('|')}`
        )
      }
    } catch (err) {
      console.log(`ERROR ${err.message}`)
    }
  }

  console.log('\n--- summary ---')
  console.log(`CLEAN  : ${cleanPass}/${clean.length} pass (${pct(cleanPass, clean.length)}%)`)
  console.log(`FRAUD  : ${fraudPass}/${fraud.length} pass (${pct(fraudPass, fraud.length)}%) -- catch rate`)
  console.log(
    `OVERALL: ${cleanPass + fraudPass}/${clean.length + fraud.length} (${pct(
      cleanPass + fraudPass,
      clean.length + fraud.length
    )}%)`
  )
  process.exit(cleanPass + fraudPass === clean.length + fraud.length ? 0 : 1)
}

function pct(n, d) {
  return d === 0 ? '0' : Math.round((n / d) * 100)
}

main().catch(err => {
  console.error(err)
  process.exit(2)
})
