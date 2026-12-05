/**
 * «Yaqinda ko‘rganlaringiz» (S2-bosh): faqat shu qurilmada — mahsulot sahifasi ochilganda id saqlanadi,
 * serverga hech narsa yuborilmaydi. Cookie bannerida aytilgan «siz ko‘rgan tovarlar» shu.
 */
const KEY = "elchi-recent";
const LIMIT = 12;

export function readRecent(): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.length > 0 && item.length <= 64).slice(0, LIMIT) : [];
  } catch { return []; }
}

export function rememberRecent(id: string | number): void {
  const key = String(id);
  try { window.localStorage.setItem(KEY, JSON.stringify([key, ...readRecent().filter((item) => item !== key)].slice(0, LIMIT))); }
  catch { /* Xotira yopiq (maxfiy rejim) — ro‘yxatsiz ishlaydi. */ }
}
