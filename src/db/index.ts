import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

type Db = NeonHttpDatabase<typeof schema>;
let instance: Db | undefined;

/**
 * Ледаче підключення: модуль можна імпортувати й без DATABASE_URL (напр. під час білду).
 * Neon — через HTTP-драйвер; будь-який інший Postgres (локальна розробка) — через pg.
 * Транзакції в коді застосунку не використовуємо: HTTP-драйвер Neon їх не підтримує.
 */
export function getDb(): Db {
  if (!instance) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    instance = url.includes("neon.tech")
      ? drizzle(neon(url), { schema })
      : (drizzlePg(new Pool({ connectionString: url }), { schema }) as unknown as Db);
  }
  return instance;
}

export { schema };
