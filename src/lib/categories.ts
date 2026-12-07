/**
 * Категорії посвідчення та розділи питань.
 *
 * Розділи 1–39 — спільні для всіх категорій. Розділи 40–63 — додаткові, по 4 на групу
 * категорій (загальні, будова і терміни, юридична відповідальність, безпека) — так вони
 * названі в офіційному збірнику ГСЦ МВС.
 *
 * Білет теоретичного іспиту ГСЦ МВС: 20 питань, 20 хвилин, допускається не більше 2 помилок.
 * 10 — правила дорожнього руху, 4 — основи безпеки руху, 4 — будова та експлуатація ТЗ
 * відповідної категорії, 2 — домедична допомога.
 * Джерело: https://hsc.gov.ua/2025/09/12/vneseno-zmini-do-ekzamenatsijnih-biletiv-dlya-skladannya-teoretichnogo-ispitu-2/
 */

export type CategoryId = "A" | "B" | "C" | "D" | "E" | "T";

export const CATEGORIES: {
  id: CategoryId;
  label: string;
  description: string;
  /** Номери додаткових розділів (sections.number) */
  sections: number[];
}[] = [
  { id: "A", label: "A1, A", description: "Мотоцикли, мопеди", sections: [40, 41, 42, 43] },
  { id: "B", label: "B1, B", description: "Легкові автомобілі", sections: [44, 45, 46, 47] },
  { id: "C", label: "C1, C", description: "Вантажні автомобілі", sections: [48, 49, 50, 51] },
  { id: "D", label: "D1, D", description: "Автобуси", sections: [52, 53, 54, 55] },
  {
    id: "E",
    label: "BE, C1E, CE, D1E, DE",
    description: "Транспортні засоби з причепом",
    sections: [56, 57, 58, 59],
  },
  { id: "T", label: "T", description: "Трамваї та тролейбуси", sections: [60, 61, 62, 63] },
];

export const DEFAULT_CATEGORY: CategoryId = "B";

export function isCategoryId(v: unknown): v is CategoryId {
  return CATEGORIES.some((c) => c.id === v);
}

export function getCategory(id: string) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES.find((c) => c.id === DEFAULT_CATEGORY)!;
}

/** Розділи 1–39 — для всіх категорій */
export const COMMON_SECTION_MAX = 39;

/** Склад іспитового білета: [кількість питань, номери розділів] */
export function examBlueprint(category: CategoryId): { count: number; sections: number[] }[] {
  const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  return [
    // Правила дорожнього руху (зокрема знаки та розмітка)
    { count: 10, sections: range(1, 34) },
    // Основи безпеки руху: безпечне водіння, право, етика, європротокол
    { count: 4, sections: [35, 36, 38, 39] },
    // Будова та експлуатація ТЗ відповідної категорії
    { count: 4, sections: getCategory(category).sections },
    // Домедична допомога
    { count: 2, sections: [37] },
  ];
}

export const EXAM_QUESTIONS = 20;
export const EXAM_MINUTES = 20;
export const EXAM_MAX_MISTAKES = 2;
export const PRACTICE_QUESTIONS = 20;
