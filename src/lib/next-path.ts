/** Куди повернутися після дії — лише відомі внутрішні сторінки */
const ALLOWED = ["/", "/settings", "/practice"];

export function safeNext(v: unknown) {
  return typeof v === "string" && ALLOWED.includes(v) ? v : "/settings";
}
