// Vercel Serverless Function — securely relays "Book a call" briefs via Resend.
// RESEND_API_KEY lives strictly in Vercel encrypted Environment Variables.

const ALLOWED_ORIGINS = new Set([
  'https://jeremybareh.me',
  'https://www.jeremybareh.me',
  'https://jeremygideonbareh.github.io',
]);

function corsOrigin(origin) {
  if (!origin) return 'https://jeremybareh.me';
  if (ALLOWED_ORIGINS.has(origin)) return origin;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;
  return '';
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  const allowed = corsOrigin(origin);
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', allowed);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (origin && !allowed) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { return res.status(400).json({ error: 'Invalid JSON' }); }
  }
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ error: 'Missing request body' });
  }

  // Honeypot trap: quietly pretend success so bots don't retry.
  if (String(body.company || body._gotcha || '').trim()) {
    return res.status(200).json({ ok: true });
  }

  const name = String(body.name || '').trim().slice(0, 120);
  const email = String(body.email || '').trim().slice(0, 180);
  const phone = String(body.phone || '').trim().slice(0, 60);
  const type = String(body.type || 'Website').trim().slice(0, 80);
  const budget = String(body.budget || 'Ask for a fixed quote').trim().slice(0, 120);
  const message = String(body.message || '').trim().slice(0, 4000);

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || message.length < 10) {
    return res.status(400).json({ error: 'Please provide your name, a valid email, and a short project summary.' });
  }

  const apiKey = String(process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(500).json({ error: 'Email service is not configured yet.' });
  }

  const toEmail = String(process.env.RESEND_TO || 'cloudlyconfusing@gmail.com').trim();
  const fromEmail = String(process.env.RESEND_FROM || 'Jeremy Bareh Portfolio <onboarding@resend.dev>').trim();
  const subject = `New ${type.toLowerCase()} enquiry from ${name}`;

  const text = [
    `New Book-a-Call enquiry from jeremybareh.me`,
    ``,
    `Name: ${name}`,
    `Email: ${email}`,
    `WhatsApp / Phone: ${phone || '—'}`,
    `Project type: ${type}`,
    `Scope: ${budget}`,
    ``,
    `Message:`,
    message,
  ].join('\n');

  const html = `
    <div style="background:#141411;color:#f4f1ea;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:32px 20px;">
      <div style="max-width:600px;margin:0 auto;background:#1c1b18;border:1px solid rgba(244,241,234,0.14);border-radius:10px;overflow:hidden;">
        <div style="padding:20px 24px;border-bottom:1px solid rgba(244,241,234,0.12);background:#141411;">
          <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#f53d17;margin-right:8px;"></span>
          <span style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#bab7ae;">jeremybareh.me · Book a call</span>
          <h1 style="margin:10px 0 0;font-size:22px;line-height:1.2;color:#f4f1ea;">${escapeHtml(subject)}</h1>
        </div>
        <div style="padding:24px;">
          <table style="width:100%;border-collapse:collapse;font-size:14px;color:#f4f1ea;">
            <tr><td style="padding:6px 0;color:#bab7ae;width:140px;">Name</td><td style="padding:6px 0;font-weight:600;">${escapeHtml(name)}</td></tr>
            <tr><td style="padding:6px 0;color:#bab7ae;">Email</td><td style="padding:6px 0;"><a href="mailto:${escapeHtml(email)}" style="color:#ff8264;text-decoration:none;">${escapeHtml(email)}</a></td></tr>
            <tr><td style="padding:6px 0;color:#bab7ae;">WhatsApp / Phone</td><td style="padding:6px 0;">${escapeHtml(phone || '—')}</td></tr>
            <tr><td style="padding:6px 0;color:#bab7ae;">Project type</td><td style="padding:6px 0;">${escapeHtml(type)}</td></tr>
            <tr><td style="padding:6px 0;color:#bab7ae;">Scope</td><td style="padding:6px 0;">${escapeHtml(budget)}</td></tr>
          </table>
          <div style="margin-top:20px;padding:16px;background:#141411;border-left:3px solid #f53d17;border-radius:4px;white-space:pre-line;font-size:14px;line-height:1.6;color:#f4f1ea;">${escapeHtml(message)}</div>
          <p style="margin:20px 0 0;font-size:12px;color:#8f8c84;">Hit Reply to respond directly to ${escapeHtml(name)} (${escapeHtml(email)}).</p>
        </div>
      </div>
    </div>`;

  try {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject,
        text,
        html,
      }),
    });

    if (!resendRes.ok) {
      const detail = await resendRes.text().catch(() => '');
      return res.status(502).json({ error: 'Resend rejected the email.', detail: detail.slice(0, 300) });
    }
    const result = await resendRes.json().catch(() => ({}));
    return res.status(200).json({ ok: true, id: result.id || null });
  } catch {
    return res.status(502).json({ error: 'Unable to reach email service.' });
  }
}
