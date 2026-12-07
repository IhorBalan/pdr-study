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
