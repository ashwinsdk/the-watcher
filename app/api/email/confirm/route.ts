import { NextRequest, NextResponse } from 'next/server'
import { consumeEmailVerification } from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const token = searchParams.get('token')
  if (!token) {
    return new NextResponse(html('error', 'Missing verification token.'), {
      status: 400,
      headers: { 'Content-Type': 'text/html' }
    })
  }

  const result = await consumeEmailVerification(token)
  if (!result) {
    return new NextResponse(
      html(
        'error',
        'This verification link is invalid or has expired. Ask the publisher to resend.'
      ),
      { status: 410, headers: { 'Content-Type': 'text/html' } }
    )
  }

  return new NextResponse(
    html(
      'ok',
      `Email verified for ${escapeHtml(result.email)}. The publisher can now anchor your credential.`
    ),
    { status: 200, headers: { 'Content-Type': 'text/html' } }
  )
}

function html(state: 'ok' | 'error', message: string): string {
  const stateColor = state === 'ok' ? '#22c55e' : '#ff0000'
  const stateLabel = state === 'ok' ? 'EMAIL VERIFIED' : 'VERIFICATION FAILED'
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${stateLabel} — The Watcher</title>
  <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;700&family=IBM+Plex+Mono:wght@400;700&display=swap" rel="stylesheet">
  <style>
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;border-radius:0!important;}
    body{background:#000;color:#fff;font-family:'Space Grotesk',sans-serif;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;}
    .card{border:2px solid ${stateColor};padding:40px;max-width:520px;width:100%;}
    .tag{font-family:'IBM Plex Mono',monospace;font-size:11px;color:#888;letter-spacing:0.25em;text-transform:uppercase;margin-bottom:24px;}
    .state{font-family:'IBM Plex Mono',monospace;font-size:24px;font-weight:700;color:${stateColor};letter-spacing:0.1em;text-transform:uppercase;margin-bottom:16px;}
    p{font-size:15px;line-height:1.6;color:#c8c8c8;}
    .footer{margin-top:32px;padding-top:16px;border-top:1px solid #333;font-family:'IBM Plex Mono',monospace;font-size:10px;color:#666;letter-spacing:0.2em;text-transform:uppercase;}
  </style>
</head>
<body>
  <div class="card">
    <div class="tag">THE WATCHER</div>
    <div class="state">${stateLabel}</div>
    <p>${message}</p>
    <div class="footer">Observe &middot; Analyze &middot; Flag</div>
  </div>
</body>
</html>`
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
