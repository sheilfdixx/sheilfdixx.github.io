# sheilfdixx.github.io

Простой сайт-заявка на событие: посетитель заполняет форму, а заявка прилетает вам в Telegram через Bot API.

## Что внутри

- `public/` — фронтенд (статическая страница с формой)
- `server.js` — небольшой Express-бэкенд (`/api/event-request`), который отправляет заявку в Telegram
- `.env.example` — пример конфигурации

## Быстрый запуск локально

1. Установите зависимости:

   ```bash
   npm install
   ```

2. Создайте `.env` на основе примера:

   ```bash
   copy .env.example .env
   ```

   Заполните значения:

   - `TELEGRAM_BOT_TOKEN` — токен бота от [@BotFather](https://t.me/BotFather)
   - `TELEGRAM_CHAT_ID` — ID чата, куда слать заявки (личный чат/группа/канал)

3. Запустите сервер:

   ```bash
   npm start
   ```

4. Откройте `http://localhost:3000`.

## Как получить Telegram-настройки

- **BOT_TOKEN**: напишите `@BotFather` в Telegram → `/newbot` → скопируйте токен.
- **CHAT_ID**: напишите что-нибудь своему боту, затем откройте `https://api.telegram.org/bot<ТОКЕН>/getUpdates` и возьмите `chat.id`. Для группы/канала бот должен быть добавлен туда (для канала — с правом постинга).

## Деплой

Это Node.js-приложение (фронтенд + API в одном). Его можно задеплоить на любой платформе с Node.js (Render, Railway, VPS, и т.д.).

- Команда запуска: `npm start`
- Переменные окружения: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `PORT` (опционально)

### Если фронтенд отдельно (например, GitHub Pages)

Сам по себе GitHub Pages не запускает Node.js-бэкенд. В этом случае:

1. Задеплойте `server.js` отдельно (Render/Railway/VPS).
2. В `public/index.html` перед подключением `app.js` задайте адрес бэкенда:

   ```html
   <script>window.EVENT_FORM_API_BASE = 'https://your-backend.example.com';</script>
   <script src="/app.js"></script>
   ```

## API

`POST /api/event-request`

```json
{
  "name": "Имя",
  "contact": "@username",
  "eventType": "День рождения",
  "date": "15 мая, 18:00",
  "guests": "10",
  "details": "Комментарий"
}
```

Обязательные поля: `name`, `contact`, `eventType`, `date`.
