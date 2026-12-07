/**
 * Посилання на текст ПДР для питання.
 *
 * Розділи збірника 1–34 збігаються з розділами самих Правил дорожнього руху
 * (8.1/8.2 → розділ 8, 16.1/16.2 → розділ 16, 33 — дорожні знаки, 34 — розмітка).
 * Для розділів 35+ (безпека, право, домедична допомога, категорії) відповідного
 * розділу ПДР немає, тож посилання не показуємо.
 */
const PDR_CHAPTERS = 34;

export function ruleLink(sectionCode: string): { label: string; href: string } | null {
  const chapter = Number.parseInt(sectionCode, 10);
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > PDR_CHAPTERS) return null;
  return { label: `Розділ ${chapter} ПДР`, href: `https://kodeksy.com.ua/pdr/${chapter}.htm` };
}
