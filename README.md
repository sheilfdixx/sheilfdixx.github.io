# sheilfdixx.github.io

Заявка на сбор по Доте: игроки заполняют три поля на `sheilfdixx.github.io`, и заявка сразу приходит в приватный Telegram-канал владельца через скрытый бэкенд.

## Поля формы

- Имя
- Ник в Discord
- Цифры в Доте (MMR или ID профиля)

## Как устроено

- `index.html`, `styles.css`, `app.js` — страница с формой (GitHub Pages)
- `config.js` — адрес скрытого бэкенда
- `api/event-request.js` — серверная функция (Vercel), отправляет заявку в Telegram; токен бота хранится только на сервере
- `server.js` — локальный запуск всего вместе (для тестов)

## Для владельца

Секреты заданы в Vercel → Settings → Environment Variables проекта `event-form-backend`:
- `TELEGRAM_BOT_TOKEN` — токен бота `@dotabattlecupbot`
- `TELEGRAM_CHAT_ID` — ID приватного канала (`-1005704196142`)

## Локальный тест

```bash
npm install
# создайте .env из .env.example и заполните TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID
npm start
```

Откройте `http://localhost:3000`.

## API

`POST /api/event-request`

Обязательные поля: `name`, `discord`, `dotaNumbers`.
