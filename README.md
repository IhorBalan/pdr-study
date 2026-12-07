# ПДР Тест

Мобільна платформа для підготовки до іспиту з правил дорожнього руху України.

## Стек

- Next.js (App Router) + TypeScript
- Tailwind CSS
- Деплой: Vercel, база даних: Neon Postgres + Drizzle ORM

## Розробка

```bash
npm install
npm run dev
```

Відкрийте http://localhost:3000.

## База даних

Neon Postgres + Drizzle ORM. Схема: `src/db/schema.ts`, міграції: `drizzle/`.

- `sections` — розділи (`code`: "1", "8.1", … "63"; підрозділи 8.1/8.2 та 16.1/16.2 окремими рядками).
- `questions` — питання; `correct_option` + `answer_status` (`missing` / `unverified` / `verified`).
- `options` — варіанти відповідей.
- `question_images` — зображення (файли в `public/questions/`, у базі лише шлях і розміри).

Під час `npm run build` спочатку запускається `npm run db:setup`: міграції та імпорт `data/questions.json` (і `data/answers.json`, якщо є). Імпорт пропускається, якщо дані не змінилися. Без `DATABASE_URL` крок просто пропускається.

Нова міграція після зміни схеми: `npm run db:generate`.

`GET /api/stats` — кількість розділів, питань і відповідей у базі.

Користувачі та спроби: `users`, `sessions` (вхід за поштою й паролем, пароль — scrypt, у cookie лише випадковий токен), `attempts`, `attempt_answers`.

Локально без Neon можна використати звичайний Postgres: `DATABASE_URL=postgres://… npm run build` (підключення через `pg`).

## Категорії та іспит

Розділи 1–39 спільні для всіх категорій, розділи 40–63 — по 4 для кожної групи категорій (A1/A, B1/B, C1/C, D1/D, причепи BE–DE, T). Іспит як у ГСЦ МВС: 20 питань, 20 хвилин, не більше 2 помилок; 10 питань з ПДР (розділи 1–34), 4 з основ безпеки (35, 36, 38, 39), 4 з розділів категорії, 2 з домедичної допомоги (37). Див. `src/lib/categories.ts`.
