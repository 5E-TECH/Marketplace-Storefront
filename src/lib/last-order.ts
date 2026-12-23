import type { DeliveryMode } from "./checkout-link";

/**
 * Yuborilgan ariza (sf-sayt-sorov-qabul): «Rahmat, {ism}!», raqam, tovarlar, yetkazish, «Jami» va manzil. BE-34 javobi
 * faqat `{ leadId, confirmMode }` — qolgani forma va savatdan, shu oynaning `sessionStorage` ida (yangilansa ham turadi,
 * boshqa oynaga o‘tmaydi). Yo‘q bo‘lsa (boshqa oyna, tozalangan) «rahmat» sahifasi bosh sahifaga qaytaradi.
 */
export type LastOrder = {
  leadId: string;
  /** Backend tanlagan haqiqiy usul: SMS so‘ralsa ham dublikat, qora ro‘yxat va boshqalarda CALL (sq-3). */
  confirmMode: "CALL" | "SMS";
  /** Formada tanlangani. */
  requested: "CALL" | "SMS";
  name: string;
  /** +998XXXXXXXXX */
  phone: string;
  items: { name: string; quantity: number; total: number }[];
  mode: DeliveryMode;
  /** Tanlangan yetkazish narxi; noma’lum bo‘lsa `null` («og‘irlikka qarab»). */
  delivery: number | null;
  total: number;
  address: string;
  /** SF-14: formada reklama roziligi belgilangan (BE-108 — rozilik lid bilan birga yozildi). «Rahmat» dagi obuna kartasi. */
  marketing?: boolean;
};

export const LAST_ORDER_KEY = "elchi-last-order";

const isLastOrder = (value: unknown): value is LastOrder => {
  if (!value || typeof value !== "object") return false;
  const order = value as Partial<LastOrder>;
  return typeof order.leadId === "string" && (order.confirmMode === "CALL" || order.confirmMode === "SMS") && typeof order.name === "string"
    && typeof order.phone === "string" && Array.isArray(order.items) && typeof order.total === "number" && typeof order.address === "string";
};

/** sessionStorage yopiq bo‘lsa (xususiy rejim) — shu sahifa xotirasida: «rahmat» ga o‘tish brauzer ichida. */
let memory: string | null = null;

export function saveLastOrder(order: LastOrder): void {
  memory = JSON.stringify(order);
  try { window.sessionStorage.setItem(LAST_ORDER_KEY, memory); } catch { /* xotiradagisi qoladi */ }
}

/** Saqlangan matn (o‘zgarmagan bo‘lsa bir xil satr — `useSyncExternalStore` uchun barqaror). */
export function readLastOrderRaw(): string | null {
  try { return window.sessionStorage.getItem(LAST_ORDER_KEY) ?? memory; } catch { return memory; }
}

export function parseLastOrder(raw: string | null): LastOrder | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!isLastOrder(value)) return null;
    const { marketing, ...order } = value;
    return { ...order, requested: value.requested === "SMS" ? "SMS" : value.confirmMode, ...(marketing === true ? { marketing } : {}) };
  } catch {
    return null;
  }
}
