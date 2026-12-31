const path = require('path');
const express = require('express');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));
app.use(express.static(__dirname, { extensions: ['html'], index: 'index.html' }));

// Minimal in-memory rate limit: 8 requests per 10 minutes per IP.
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 8;
const hits = new Map();

function rateLimit(req, res, next) {
  const now = Date.now();
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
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

  if (entry.count > RATE_MAX) {
    return res.status(429).json({
      ok: false,
      error: 'Слишком много попыток. Подождите пару минут и попробуйте снова.'
    });
  }
  next();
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

function buildMessage(data, meta) {
  const lines = [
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
    `<i>Отправлено: ${escapeHtml(meta.submittedAt)}</i>`
  ];
  return lines.join('\n');
}

async function sendToTelegram(text) {
  if (!BOT_TOKEN || !CHAT_ID) {
    const err = new Error('Telegram is not configured');
    err.code = 'TG_NOT_CONFIGURED';
    throw err;
  }

  const endpoint = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: CHAT_ID,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true
    })
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) {
    const err = new Error('Telegram API request failed');
    err.code = 'TG_API_ERROR';
    err.details = result;
    err.status = response.status;
    throw err;
  }
  return result;
}

app.post('/api/event-request', rateLimit, async (req, res) => {
  const { data, errors } = validate(req.body || {});
  if (errors.length > 0) {
    return res.status(400).json({ ok: false, error: errors[0], errors });
  }

  const submittedAt = new Date().toLocaleString('ru-RU', {
    timeZone: 'Europe/Moscow',
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  try {
    await sendToTelegram(buildMessage(data, { submittedAt }));
    return res.status(200).json({ ok: true, message: 'Заявка отправлена.' });
  } catch (err) {
    if (err.code === 'TG_NOT_CONFIGURED') {
      console.error('[telegram] Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID');
      return res.status(500).json({
        ok: false,
        error: 'Сервер не настроен: не задан токен/чат Telegram. Напишите владельцу сайта.'
      });
    }

    console.error('[telegram] send failed', {
      status: err.status,
      details: err.details && err.details.description
    });
    return res.status(502).json({
      ok: false,
      error: 'Не удалось отправить заявку. Попробуйте еще раз чуть позже.'
    });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Event form server running on http://localhost:${PORT}`);
});
