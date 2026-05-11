# The Watcher — Browser Extension

Injects a risk-badge into reviewer-suggestion rows on editorial-system pages.
Clicking the badge runs a live verification against your Watcher instance and
shows the resulting score, level, recommendation, and top flags inline.

## How it works (end-to-end)

```
 1. Editor opens a page in ScholarOne / Editorial Manager / a local test page.
 2. content.js scans the DOM for rows that contain BOTH an email address
    and a capitalised name. Those rows look like reviewer suggestions.
 3. The script appends a "THE WATCHER / SCAN" badge to each such row.
 4. Editor clicks the badge.
 5. The script POSTs the reviewer email + name + author name to
        <WATCHER_BASE>/api/verify
    with the header `X-Watcher-Client: extension`.
 6. The Watcher server allows the cross-origin POST because of that header,
    runs the full verification pipeline (Groq prescreen, OpenAlex,
    Retraction Watch, scorer, deep analysis), and returns the result.
 7. The badge re-renders as the risk level + score (CRITICAL 091, CLEAR 008,
    etc.) with hover tooltip showing the top flags.
```

## Install (developer mode)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Toggle **Developer mode** (top-right).
3. Click **Load unpacked** and select this folder (`browser-extension/`).
4. Pin the extension to the toolbar.
5. Click the icon, set the Watcher base URL (default `http://localhost:3000`),
   click **Save Configuration**.

## Try it locally

1. Make sure the Next dev server is running at `http://localhost:3000`.
2. In a new tab, visit:

   ```
   http://localhost:3000/extension-test.html
   ```

   This is a mock ScholarOne reviewer-suggestion page that **is served by
   the dev server** (not opened as a `file://` URL). Content scripts only
   inject on http/https origins, so this matters.

3. You'll see four reviewer rows. Each row now has a `THE WATCHER / SCAN`
   badge appended.
4. Click any badge. After ~5 seconds the badge updates to the verification
   result (e.g. `CRITICAL 091`). Hover for the top flags.
5. The verification also appears in your `/dashboard` audit log.

## Real editorial systems

For ScholarOne (`*.manuscriptcentral.com`), Editorial Manager
(`*.editorialmanager.com`), or `*.scholarone.com`, the matches are already in
`manifest.json`. The extension's row-detection is heuristic (regex on
"email + capitalised name in the same DOM row"), so it will probably need
tuning per site. False positives are non-destructive — the badge just sits
there until clicked.

## Troubleshooting

- **No badges appear on the test page.** Make sure the page URL is
  `http://localhost:3000/extension-test.html`, not a `file://` path. The
  manifest only injects content scripts on http/https origins.
- **Badge clicks fail with 403 BAD_ORIGIN.** Check the request includes the
  `X-Watcher-Client: extension` header. The server only bypasses the
  cross-origin gate when that header is present.
- **Badge clicks fail with 429 RATE_LIMITED.** Per-IP limit on `/api/verify`
  is 30 requests per 60 seconds — wait a minute.
- **Badge clicks fail with CORS preflight error.** Make sure the server is
  running and `/api/verify` returns the `Access-Control-Allow-Origin`
  header. The route exports both `POST` and `OPTIONS` handlers; restart the
  dev server if you've just pulled new code.

## Files

| file               | purpose                                                  |
|--------------------|----------------------------------------------------------|
| manifest.json      | MV3 manifest, host permissions, content-script injection |
| content.js         | Scans DOM for rows, injects + drives the badge           |
| content.css        | Brutalist palette mirroring the main app                 |
| popup.html, popup.js | Configuration UI for the Watcher base URL              |
| icon-128.png       | Extension icon (project logo)                            |
