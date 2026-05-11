// Brevo (formerly Sendinblue) transactional email client.
// https://developers.brevo.com/docs/getting-started
// Used for the verified-email handshake before credential issuance.

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email'

interface SendEmailParams {
  to: string
  toName?: string
  subject: string
  htmlContent: string
  textContent?: string
}

export async function sendBrevoEmail(params: SendEmailParams): Promise<{
  ok: boolean
  messageId?: string
  error?: string
}> {
  const apiKey = process.env.BREVO_API_KEY
  if (!apiKey) {
    return { ok: false, error: 'BREVO_API_KEY not configured' }
  }

  const senderEmail = process.env.BREVO_SENDER_EMAIL || 'noreply@the-watcher.local'
  const senderName = process.env.BREVO_SENDER_NAME || 'The Watcher'

  try {
    const res = await fetch(BREVO_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'api-key': apiKey
      },
      body: JSON.stringify({
        sender: { email: senderEmail, name: senderName },
        to: [{ email: params.to, name: params.toName || params.to }],
        subject: params.subject,
        htmlContent: params.htmlContent,
        textContent: params.textContent || stripHtml(params.htmlContent)
      })
    })

    if (!res.ok) {
      const body = await res.text().catch(() => '')
      console.error('[BREVO] HTTP', res.status, body)
      return { ok: false, error: `HTTP ${res.status}` }
    }

    const data = await res.json()
    return { ok: true, messageId: data?.messageId }
  } catch (err) {
    console.error('[BREVO]', err)
    return { ok: false, error: err instanceof Error ? err.message : 'send failed' }
  }
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
}

// Branded verification email matching The Watcher's brutalist palette.
export function buildVerificationEmail(opts: {
  reviewerName: string
  verifyUrl: string
  publisherId: string
  expiresInHours: number
}): { subject: string; html: string } {
  const subject = 'Verify your email for The Watcher peer review credential'
  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:#000000;color:#ffffff;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#000;color:#fff;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#000;border:2px solid #333;">
          <tr>
            <td style="padding:24px 24px 16px 24px;border-bottom:2px solid #fff;">
              <div style="font-family:'IBM Plex Mono','Courier New',monospace;font-size:18px;font-weight:700;letter-spacing:0.18em;color:#fff;text-transform:uppercase;">THE WATCHER</div>
              <div style="font-family:'IBM Plex Mono','Courier New',monospace;font-size:10px;letter-spacing:0.25em;color:#888;text-transform:uppercase;margin-top:4px;">Observe &middot; Analyze &middot; Flag</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 24px 8px 24px;">
              <div style="font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:0.2em;color:#888;text-transform:uppercase;">Email Verification Required</div>
              <div style="font-size:18px;font-weight:700;color:#fff;margin-top:6px;line-height:1.4;text-transform:uppercase;letter-spacing:0.04em;">Confirm this is your address</div>
            </td>
          </tr>
          <tr>
            <td style="padding:0 24px 16px 24px;font-size:14px;line-height:1.6;color:#c8c8c8;">
              <p style="margin:0 0 12px 0;">Hello ${escapeHtml(opts.reviewerName)},</p>
              <p style="margin:0 0 12px 0;">${escapeHtml(opts.publisherId).toUpperCase()} has prepared a verified peer review credential in your name. Before it is signed and anchored on Sepolia, we need to confirm that this email address belongs to you.</p>
              <p style="margin:0 0 12px 0;">If you did not complete a review for this publisher, simply ignore this message. The credential will not be issued without your confirmation.</p>
            </td>
          </tr>
          <tr>
            <td align="left" style="padding:8px 24px 24px 24px;">
              <a href="${escapeHtml(opts.verifyUrl)}"
                style="display:inline-block;padding:14px 28px;border:2px solid #fff;background:#000;color:#fff;font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;text-decoration:none;">
                Verify Email &rarr;
              </a>
              <div style="margin-top:14px;font-family:'IBM Plex Mono',monospace;font-size:10px;color:#666;letter-spacing:0.05em;">Link expires in ${opts.expiresInHours} hours. If the button does not work, paste this URL:<br><span style="color:#888;word-break:break-all;">${escapeHtml(opts.verifyUrl)}</span></div>
            </td>
          </tr>
          <tr>
            <td style="padding:14px 24px;border-top:2px solid #333;font-family:'IBM Plex Mono',monospace;font-size:10px;color:#666;letter-spacing:0.1em;text-transform:uppercase;">
              The Watcher &middot; Peer Review Integrity Verification
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
  return { subject, html }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
