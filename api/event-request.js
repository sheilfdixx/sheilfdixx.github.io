// Vercel Serverless Function: POST /api/event-request
// Forwards event request form to Telegram Bot API. Secrets stay on the server.

const ALLOWED_ORIGINS = [
  'https://sheilfdixx.github.io',
  'http://localhost:3000',
  'http://127.0.0.1:3000'
];

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 8;
const hits = new Map();

function setCors(req, res) {
  const origin = req.headers.origin;
  if (origin && (ALLOWED_ORIGINS.includes(origin) || process.env.ALLOWED_ORIGIN === origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
}

function rateLimit(req, res) {
  const now = Date.now();
  const ip = (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown')
    .toString()
    .split(',')[0]
    .trim();

  const entry = hits.get(ip) || { count: 0, start: now };
  if (now - entry.start > RATE_WINDOW_MS) {
    entry.count = 0;
    entry.start = now;
  }
  entry.count += 1;
  hits.set(ip, entry);

  // Best effort cleanup so memory doesn't grow forever on a warm instance.
  if (hits.size > 5000) {
    for (const [key, value] of hits) {
      if (now - value.start > RATE_WINDOW_MS) hits.delete(key);
    }
  }

  return entry.count <= RATE_MAX;
}

function clean(value, maxLen) {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function validate(payload) {
  const data = {
    name: clean(payload.name, 80),
    contact: clean(payload.contact, 120),
    eventType: clean(payload.eventType, 80),
    date: clean(payload.date, 80),
    guests: clean(payload.guests, 40),
    details: clean(payload.details, 1500)
  };

  const errors = [];
  if (data.name.length < 2) errors.push('Укажите имя.');
  if (data.contact.length < 3) errors.push('Укажите контакт для связи.');
  if (data.eventType.length < 2) errors.push('Укажите тип события.');
  if (data.date.length < 2) errors.push('Укажите дату/время.');

  return { data, errors };
}

function buildMessage(data, submittedAt) {
  return [
    '<b>Новая заявка на событие</b>',
    '',
    `<b>Имя:</b> ${escapeHtml(data.name)}`,
    `<b>Контакт:</b> ${escapeHtml(data.contact)}`,
    `<b>Событие:</b> ${escapeHtml(data.eventType)}`,
    `<b>Дата/время:</b> ${escapeHtml(data.date)}`,
    `<b>Гостей:</b> ${escapeHtml(data.guests || '—')}`,
    '',
    '<b>Комментарий:</b>',
    escapeHtml(data.details || '—'),
    '',
    `<i>Отправлено: ${escapeHtml(submittedAt)}</i>`
  ].join('\n');
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 32768) {
        reject(new Error('BODY_TOO_LARGE'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
}

module.exports = async (req, res) => {
  setCors(req, res);

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  if (!rateLimit(req, res)) {
    res.status(429).json({
      ok: false,
      error: 'Слишком много попыток. Подождите пару минут и попробуйте снова.'
    });
    return;
  }

  let payload;
  try {
    const raw = await readBody(req);
    payload = JSON.parse(raw || '{}');
  } catch {
    res.status(400).json({ ok: false, error: 'Некорректный запрос.' });
    return;
  }

  const { data, errors } = validate(payload);
  if (errors.length > 0) {
    res.status(400).json({ ok: false, error: errors[0], errors });
    return;
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.error('[telegram] Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID');
    res.status(500).json({
      ok: false,
      error: 'Сервер не настроен: не задан токен/чат Telegram. Напишите владельцу сайта.'
    });
    return;
  }

  const submittedAt = new Date().toLocaleString('ru-RU', {
    timeZone: 'Europe/Moscow',
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  try {
    const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: buildMessage(data, submittedAt),
        parse_mode: 'HTML',
        disable_web_page_preview: true
      })
    });
    const tgJson = await tgRes.json().catch(() => ({}));
    if (!tgRes.ok || !tgJson.ok) {
      console.error('[telegram] send failed:', tgRes.status, tgJson.description || tgJson);
      res.status(502).json({
        ok: false,
        error: 'Не удалось отправить заявку. Попробуйте ещё раз чуть позже.'
      });
      return;
    }
    res.status(200).json({ ok: true, message: 'Заявка отправлена.' });
  } catch (err) {
    console.error('[telegram] network error:', err);
    res.status(502).json({
      ok: false,
      error: 'Не удалось отправить заявку. Попробуйте ещё раз чуть позже.'
    });
  }
};
