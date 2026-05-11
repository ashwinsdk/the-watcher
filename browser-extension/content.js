// The Watcher content script.
// Scans the page for reviewer-suggestion structures (email + name pairs in
// the same row), injects a small risk badge that calls the Watcher /api/verify
// endpoint and shows the resulting level + score.
//
// This is intentionally generic: editorial systems vary widely. We look for
// rows that contain BOTH an email address and a person-name-like string, plus
// a "suggested reviewer" header somewhere above. False positives are
// acceptable for a prototype demo — the badge is non-destructive.

(function () {
  const WATCHER_BASE =
    window.localStorage.getItem('twWatcherBase') || 'http://localhost:3000'
  const PROCESSED_FLAG = 'twProcessed'
  const PERSON_REGEX =
    /^[A-Z][\p{L}.''-]+(?:\s+[A-Z][\p{L}.''-]+)+$/u

  function findReviewerRows() {
    const candidates = document.querySelectorAll(
      'tr, li, .row, [class*="reviewer"], [class*="suggested"]'
    )
    const rows = []
    candidates.forEach(el => {
      if (el.dataset[PROCESSED_FLAG]) return
      const text = el.textContent || ''
      const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)
      if (!emailMatch) return
      // Look for at least one person-name-like substring in the same row.
      const lines = text
        .split(/\n|\s{2,}/)
        .map(s => s.trim())
        .filter(Boolean)
      const nameLine = lines.find(l => PERSON_REGEX.test(l))
      if (!nameLine) return

      rows.push({
        el,
        email: emailMatch[0],
        name: nameLine
      })
    })
    return rows
  }

  function injectBadge(row) {
    row.el.dataset[PROCESSED_FLAG] = '1'
    const badge = document.createElement('span')
    badge.className = 'tw-badge tw-loading'
    badge.innerHTML = `THE WATCHER <span class="tw-score">SCAN</span>`
    badge.addEventListener('click', e => {
      e.preventDefault()
      e.stopPropagation()
      runVerification(badge, row)
    })
    // Place the badge as the last child of the row
    row.el.appendChild(badge)
  }

  async function runVerification(badge, row) {
    badge.className = 'tw-badge tw-loading'
    badge.querySelector('.tw-score').textContent = 'SCAN'
    try {
      const res = await fetch(`${WATCHER_BASE}/api/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Watcher-Client': 'extension'
        },
        body: JSON.stringify({
          reviewer_email: row.email,
          reviewer_name: row.name,
          claimed_field: 'unspecified',
          author_name: detectAuthorName() || 'unknown'
        })
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      const level = (json.risk_level || 'CLEAR').toLowerCase()
      const score = json.risk_score ?? 0
      badge.className = `tw-badge tw-${level}`
      badge.innerHTML = `${level.toUpperCase()} <span class="tw-score">${String(
        score
      ).padStart(3, '0')}</span>`
      attachTooltip(badge, json)
    } catch (err) {
      badge.className = 'tw-badge tw-medium'
      badge.querySelector('.tw-score').textContent = 'ERR'
      console.error('[THE WATCHER]', err)
    }
  }

  function detectAuthorName() {
    // Best-effort: look for "by <Name>" or "Submitting Author: <Name>"
    const text = document.body.textContent || ''
    const m =
      text.match(/Submitting Author[:\s]+([A-Z][\p{L}.''-]+(?:\s+[A-Z][\p{L}.''-]+)+)/u) ||
      text.match(/Corresponding Author[:\s]+([A-Z][\p{L}.''-]+(?:\s+[A-Z][\p{L}.''-]+)+)/u)
    return m ? m[1] : null
  }

  function attachTooltip(badge, result) {
    const tip = document.createElement('div')
    tip.className = 'tw-tooltip'
    const flags = (result?.report?.flags || [])
      .slice(0, 4)
      .map(f => `<li>[${f.severity}] ${escapeHtml(f.finding || '')}</li>`)
      .join('')
    tip.innerHTML = `
      <h4>${escapeHtml(result.risk_level)} &middot; ${result.risk_score}/100</h4>
      <div>${escapeHtml(result?.report?.recommendation || '')}</div>
      ${flags ? `<ul>${flags}</ul>` : ''}
      <div style="margin-top:8px;color:#888;">scorer ${escapeHtml(
        result.scorer_version || ''
      )}</div>
    `
    let visible = false
    badge.addEventListener('mouseenter', () => {
      if (visible) return
      const rect = badge.getBoundingClientRect()
      tip.style.top = `${rect.bottom + window.scrollY + 6}px`
      tip.style.left = `${rect.left + window.scrollX}px`
      document.body.appendChild(tip)
      visible = true
    })
    badge.addEventListener('mouseleave', () => {
      if (!visible) return
      tip.remove()
      visible = false
    })
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  }

  function scan() {
    const rows = findReviewerRows()
    rows.forEach(injectBadge)
  }

  // Initial pass + observe DOM mutations (editorial systems load AJAX-heavy)
  scan()
  const observer = new MutationObserver(() => {
    clearTimeout(observer._timer)
    observer._timer = setTimeout(scan, 400)
  })
  observer.observe(document.body, { childList: true, subtree: true })
})()
