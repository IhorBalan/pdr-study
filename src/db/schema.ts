import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/**
 * Розділ тестових питань. Розділи 8 і 16 мають підрозділи (8.1, 8.2, 16.1, 16.2),
 * які в таблиці відповідей нумеруються окремо, тому кожен підрозділ — окремий рядок.
 */
export const sections = pgTable("sections", {
  id: serial("id").primaryKey(),
  /** "1", "8.1", "63" — як у PDF і таблиці відповідей */
  code: text("code").notNull().unique(),
  number: integer("number").notNull(),
  subNumber: integer("sub_number"),
  title: text("title").notNull(),
  /** Порядок відображення */
  position: integer("position").notNull(),
  /** Розділи 1–39 загальні, 40–63 — додаткові для окремих категорій */
  isCategorySpecific: boolean("is_category_specific").notNull().default(false),
});

export const answerStatus = pgEnum("answer_status", [
  /** Відповіді ще немає */
  "missing",
  /** Розпізнано автоматично, ще не перевірено людиною */
  "unverified",
  /** Перевірено вручну */
  "verified",
]);

export const questions = pgTable(
  "questions",
  {
    id: serial("id").primaryKey(),
    sectionId: integer("section_id")
      .notNull()
      .references(() => sections.id, { onDelete: "cascade" }),
    /** Номер питання в межах розділу */
    number: integer("number").notNull(),
    text: text("text").notNull(),
    /** Номер правильного варіанта (1-based), null якщо відповіді немає */
    correctOption: integer("correct_option"),
    answerStatus: answerStatus("answer_status").notNull().default("missing"),
    /** Сторінка у PDF з питаннями — для звірки */
    sourcePage: integer("source_page"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("questions_section_number_idx").on(t.sectionId, t.number),
  ],
);

export const options = pgTable(
  "options",
  {
    id: serial("id").primaryKey(),
    questionId: integer("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    text: text("text").notNull(),
  },
  (t) => [uniqueIndex("options_question_number_idx").on(t.questionId, t.number)],
);

export const questionImages = pgTable(
  "question_images",
  {
    id: serial("id").primaryKey(),
    questionId: integer("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    /** Шлях від кореня сайту, напр. /questions/ab12cd34ef56.jpg (файли в public/) */
    path: text("path").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    /**
     * Скільки варіантів відповіді стоїть у PDF перед зображенням.
     * 0 — зображення до варіантів (звичайний випадок).
     */
    afterOptions: integer("after_options").notNull().default(0),
  },
  (t) => [index("question_images_question_idx").on(t.questionId)],
);

/** Службова таблиця: хеш останнього імпорту, щоб не перезаливати дані на кожному білді */
export const importMeta = pgTable("import_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
