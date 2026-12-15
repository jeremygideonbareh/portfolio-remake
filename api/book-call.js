// Vercel Serverless Function — securely relays portfolio & Novark Studio enquiries via Resend.
// RESEND_API_KEY lives strictly in Vercel encrypted Environment Variables.

const ALLOWED_ORIGINS = new Set([
  'https://jeremybareh.me',
  'https://www.jeremybareh.me',
  'https://novarkstudio.in',
  'https://www.novarkstudio.in',
  'https://jeremygideonbareh.github.io',
]);

function corsOrigin(origin) {
  if (!origin) return 'https://novarkstudio.in';
  if (ALLOWED_ORIGINS.has(origin)) return origin;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;
  return '';
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function safeHttpUrl(value) {
  const s = String(value || '').trim();
  return /^https?:\/\/\S+$/i.test(s) ? s : '';
}

function whatsappHref(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 7) return '';
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}`;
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

  const source = String(body.source || '').trim().toLowerCase().slice(0, 60);
  const isNovark = source.startsWith('novark') || /^https:\/\/(www\.)?novarkstudio\.in$/i.test(origin);
  const isCanvas = source === 'novark-canvas' || Boolean(body.draft);

  const name = String(body.name || '').trim().slice(0, 120);
  const email = String(body.email || '').trim().slice(0, 180);
  const phone = String(body.phone || '').trim().slice(0, 60);
  const business = String(body.business || '').trim().slice(0, 140);
  const type = String(body.type || (isNovark ? 'Website enquiry' : 'Website')).trim().slice(0, 80);
  const budget = String(body.budget || '').trim().slice(0, 120);
  const draft = safeHttpUrl(body.draft);
  const message = String(body.message || '').trim().slice(0, 6000);

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || message.length < 5) {
    return res.status(400).json({ error: 'Please provide your name, a valid email, and a short message.' });
  }

  const apiKey = String(process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(500).json({ error: 'Email service is not configured yet.' });
  }

  const toEmail = String(process.env.RESEND_TO || 'cloudlyconfusing@gmail.com').trim();
  const defaultFrom = isNovark
    ? 'Novark Studio <onboarding@resend.dev>'
    : 'Jeremy Bareh Portfolio <onboarding@resend.dev>';
  const fromEmail = String(process.env.RESEND_FROM || defaultFrom).trim();

  const customSubject = String(body._subject || '').trim().replace(/[\r\n]+/g, ' ').slice(0, 160);
  const subject = customSubject || (
    isNovark
      ? `[Novark] New ${type.toLowerCase()} from ${name}`
      : `New ${type.toLowerCase()} enquiry from ${name}`
  );

  const badge = isCanvas
    ? 'novarkstudio.in · Canvas Draft'
    : isNovark
      ? 'novarkstudio.in · Contact Enquiry'
      : 'jeremybareh.me · Book a call';

  const accent = isNovark ? '#e74421' : '#f53d17';
  const waUrl = whatsappHref(phone);

  const textLines = [
    badge,
    '',
    `Name: ${name}`,
    `Email: ${email}`,
    `WhatsApp / Phone: ${phone || '—'}`,
    ...(business ? [`Business: ${business}`] : []),
    `Topic / Type: ${type}`,
    ...(budget ? [`Scope / Budget: ${budget}`] : []),
    ...(draft ? [`Editable Draft: ${draft}`] : []),
    '',
    'Message:',
    message,
  ];
  const text = textLines.join('\n');

  const rows = [
    ['Name', `<span style="font-weight:600;">${escapeHtml(name)}</span>`],
    ['Email', `<a href="mailto:${escapeHtml(email)}" style="color:#ff8264;text-decoration:none;">${escapeHtml(email)}</a>`],
    ['WhatsApp / Phone', waUrl
      ? `${escapeHtml(phone)} &nbsp; <a href="${escapeHtml(waUrl)}" style="color:#7ce2a4;text-decoration:none;">(Open WhatsApp ↗)</a>`
      : escapeHtml(phone || '—')],
    ...(business ? [['Business', escapeHtml(business)]] : []),
    ['Topic / Type', escapeHtml(type)],
    ...(budget ? [['Scope / Budget', escapeHtml(budget)]] : []),
  ];

  const html = `
    <div style="background:#141411;color:#f4f1ea;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:32px 20px;">
      <div style="max-width:600px;margin:0 auto;background:#1c1b18;border:1px solid rgba(244,241,234,0.14);border-radius:10px;overflow:hidden;">
        <div style="padding:20px 24px;border-bottom:1px solid rgba(244,241,234,0.12);background:#141411;">
          <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${accent};margin-right:8px;"></span>
          <span style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#bab7ae;">${escapeHtml(badge)}</span>
          <h1 style="margin:10px 0 0;font-size:22px;line-height:1.2;color:#f4f1ea;">${escapeHtml(subject)}</h1>
        </div>
        <div style="padding:24px;">
          <table style="width:100%;border-collapse:collapse;font-size:14px;color:#f4f1ea;">
            ${rows.map(([k, v]) => `<tr><td style="padding:6px 0;color:#bab7ae;width:140px;vertical-align:top;">${k}</td><td style="padding:6px 0;">${v}</td></tr>`).join('')}
          </table>
          ${draft ? `<div style="margin-top:16px;"><a href="${escapeHtml(draft)}" style="display:inline-block;padding:10px 16px;background:${accent};color:#ffffff;border-radius:999px;text-decoration:none;font-size:13px;font-weight:600;">Open editable Canvas draft ↗</a></div>` : ''}
          <div style="margin-top:20px;padding:16px;background:#141411;border-left:3px solid ${accent};border-radius:4px;white-space:pre-line;font-size:14px;line-height:1.6;color:#f4f1ea;">${escapeHtml(message)}</div>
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
