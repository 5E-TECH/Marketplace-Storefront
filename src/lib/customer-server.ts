import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ApiError } from "./api";
import { loginHref } from "./customer-auth";
import { CUSTOMER_COOKIE, readCustomerToken, tokenPhone } from "./customer-session";

/**
 * Kabinet server sahifalari uchun (faqat serverda: `next/headers`). Cookie yo‘q — kirish sahifasiga, kirgach shu
 * sahifaga qaytadi. Backend 401 bersa — `/api/kabinet/chiqish` cookie’ni o‘chiradi va «Kirish muddati tugadi».
 */
export async function customerSession(self: string): Promise<{ token: string; phone: string | null }> {
  const token = readCustomerToken((await cookies()).get(CUSTOMER_COOKIE)?.value);
  if (!token) redirect(loginHref(self));
  return { token, phone: tokenPhone(token) };
}

/** Kirgan mijoz bormi (kirish sahifasi uchun — kirgan bo‘lsa kabinetga o‘tkaziladi). */
export async function hasCustomerSession(): Promise<boolean> {
  return readCustomerToken((await cookies()).get(CUSTOMER_COOKIE)?.value) !== null;
}

export const sessionExpired = (self: string): never => redirect(`/api/kabinet/chiqish?sabab=muddat&keyin=${encodeURIComponent(self)}`);

export type Loaded<T> = { kind: "ok"; data: T } | { kind: "expired" } | { kind: "missing" } | { kind: "error" };

/** So‘rov natijasi: 401 — sessiya tugagan, 404 — yo‘q (boshqa telefonniki ham), qolgani — «Qayta urinish». */
export async function load<T>(request: () => Promise<T>): Promise<Loaded<T>> {
  try {
    return { kind: "ok", data: await request() };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return { kind: "expired" };
    if (error instanceof ApiError && error.status === 404) return { kind: "missing" };
    return { kind: "error" };
  }
}
