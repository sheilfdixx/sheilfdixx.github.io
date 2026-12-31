# sheilfdixx.github.io

Сайт-заявка на событие: гости заполняют форму на `sheilfdixx.github.io`, а заявка сразу приходит в Telegram-канал владельца через Bot API.

## Как устроено

- `index.html`, `styles.css`, `app.js` — страница с формой (GitHub Pages)
- `config.js` — адрес скрытого бэкенда
- `api/event-request.js` — серверная функция (Vercel), отправляет заявку в Telegram; токен бота хранится только на сервере
- `server.js` — локальный запуск всего вместе (для тестов)

## Для владельца: что нужно один раз

1. Создать бота у [@BotFather](https://t.me/BotFather) (`/newbot`), добавить бота админом в приватный канал с правом публикации.
2. Задеплоить репозиторий на [Vercel](https://vercel.com) (бесплатно) и задать в Settings → Environment Variables:
   - `TELEGRAM_BOT_TOKEN` — токен бота
   - `TELEGRAM_CHAT_ID` — ID канала (вида `-100...`)
3. В `config.js` указать ссылку на Vercel-проект (если отличается от `https://event-form-backend.vercel.app`).

## Локальный тест

```bash
npm install
# создайте .env из .env.example и заполните TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID
npm start
```

Откройте `http://localhost:3000`.

## API

`POST /api/event-request`

Обязательные поля: `name`, `contact`, `eventType`, `date`.
Опциональные: `guests`, `details`.
