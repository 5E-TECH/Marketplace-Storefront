/**
 * Mehmon savati kaliti (BE-34 `x-session-id`: 16–128 belgi, harf, raqam, `-` va `_`). Sayt o‘zi yaratadi va shu
 * qurilmada saqlaydi; login va savatni birlashtirish yo‘q (SF-04 — mijoz kabineti 2-bosqichda).
 */
const GUEST_SESSION_KEY = "guest_session_id";
const LEGACY_SESSION_KEY = "elchi_cart_session_id";
const SESSION_ID = /^[a-zA-Z0-9_-]{16,128}$/;

const storage = (): Storage | null => {
  try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; }
};

const createSessionId = (): string => typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
  ? crypto.randomUUID()
  : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;

/** Kalit bo‘lmasa yangisi yaratiladi; eski nomdagi kalit (`elchi_cart_session_id`) ko‘chiriladi — savat yo‘qolmaydi. */
export const getGuestSessionId = (): string => {
  const store = storage();
  if (!store) return "";
  const current = store.getItem(GUEST_SESSION_KEY);
  if (current && SESSION_ID.test(current)) return current;
  const legacy = store.getItem(LEGACY_SESSION_KEY);
  const sessionId = legacy && SESSION_ID.test(legacy) ? legacy : createSessionId();
  store.setItem(GUEST_SESSION_KEY, sessionId);
  store.removeItem(LEGACY_SESSION_KEY);
  return sessionId;
};

/** Brauzer so‘rovlariga qo‘shiladigan sarlavha. Server (SSR) so‘rovida savat yo‘q — sarlavha ham yo‘q. */
export const sessionHeaders = (): HeadersInit => {
  const sessionId = getGuestSessionId();
  return sessionId ? { "X-Session-Id": sessionId } : {};
};
