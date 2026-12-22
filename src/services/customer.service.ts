import { validateCustomerOrderDto, validateCustomerOrderRepeatedDto, validateCustomerOrdersPageDto, validateOtpSendResultDto } from "@/generated/api-validators";
import { apiRequest } from "@/lib/api";
import type { CustomerOrderDto, CustomerOrderRepeatedDto, CustomerOrdersPageDto, OtpSendResultDto, RepeatCustomerOrderDto } from "@/types/storefront-api";

/**
 * Mijoz kabineti (SF-13, backend BE-107). Brauzer tokenni ko‘rmaydi:
 * - kirish kodi va «Qayta buyurtma» — brauzerdan `/api/backend/*` proksisi orqali; proksi tokenni HttpOnly cookie’dan
 *   olib `Authorization: Bearer` qo‘yadi; kodni tekshirish javobidagi tokenni `api/backend/customer/auth/verify`
 *   route handleri cookie’ga yozadi va brauzerga bermaydi;
 * - ro‘yxat, buyurtma va profil — server sahifasida (SSR), token cookie’dan aniq `headers` bilan beriladi.
 */
const bearer = (token: string): HeadersInit => ({ Authorization: `Bearer ${token}` });

/** Kod tekshirildi: route handler tokenni olib tashlaydi, faqat muddat qoladi. */
const isSessionStarted = (value: unknown): value is { expiresIn: number } =>
  !!value && typeof value === "object" && typeof (value as { expiresIn?: unknown }).expiresIn === "number";

/** [taklif] BE-108 `AdminMarketingConsentDto` ning telefon va tarixsiz qismi; `status: null` — rozilik yozuvi yo‘q. */
export type MarketingConsent = { status: "GRANTED" | "REVOKED" | null; grantedAt: string | null; revokedAt: string | null };
export type CustomerAddress = { regionName: string; districtName: string; addressLine: string; whereDeliver: "ADDRESS" | "CENTER" };
export type CustomerProfile = { name: string | null; addresses: CustomerAddress[] };

const isConsent = (value: unknown): value is MarketingConsent => {
  const item = value as Partial<MarketingConsent> | null;
  const date = (value: unknown) => value === null || typeof value === "string";
  return !!item && typeof item === "object" && (item.status === null || item.status === "GRANTED" || item.status === "REVOKED") && date(item.grantedAt) && date(item.revokedAt);
};
const isAddress = (value: unknown): value is CustomerAddress => {
  const item = value as Partial<CustomerAddress> | null;
  return !!item && typeof item === "object" && typeof item.regionName === "string" && typeof item.districtName === "string" && typeof item.addressLine === "string" && (item.whereDeliver === "ADDRESS" || item.whereDeliver === "CENTER");
};
const isProfile = (value: unknown): value is CustomerProfile => {
  const item = value as Partial<CustomerProfile> | null;
  return !!item && typeof item === "object" && (item.name === null || typeof item.name === "string") && Array.isArray(item.addresses) && item.addresses.every(isAddress);
};

export const customerService = {
  /** SMS kod (BE-107): javob har raqamga bir xil — raqamning buyurtmasi bor-yo‘qligi bilinmaydi. */
  sendCode(phone: string): Promise<OtpSendResultDto> {
    return apiRequest("/customer/auth/otp", { method: "POST", body: { phone }, validate: validateOtpSendResultDto });
  },
  verifyCode(phone: string, code: string): Promise<{ expiresIn: number }> {
    return apiRequest("/customer/auth/verify", { method: "POST", body: { phone, code }, validate: isSessionStarted });
  },
  /** «Qayta buyurtma»: `contact` berilmasa backend avvalgi manzilni oladi va tasdiqlash doim qo‘ng‘iroq bilan. */
  repeat(id: string, body: RepeatCustomerOrderDto): Promise<CustomerOrderRepeatedDto> {
    return apiRequest(`/customer/orders/${encodeURIComponent(id)}/repeat`, { method: "POST", body, validate: validateCustomerOrderRepeatedDto });
  },
  /** [taklif] Reklama SMS roziligini kabinetdan o‘zgartirish (BE-108 RPC `lead.marketing-consent.set` tayyor, yo‘l yo‘q — 404). */
  setMarketingConsent(granted: boolean): Promise<MarketingConsent> {
    return apiRequest("/customer/marketing-consent", { method: "PUT", body: { granted }, validate: isConsent });
  },

  // ── Server (SSR) ──
  orders(token: string, page: number, limit: number): Promise<CustomerOrdersPageDto> {
    return apiRequest("/customer/orders", { headers: bearer(token), params: { page, limit }, validate: validateCustomerOrdersPageDto });
  },
  order(token: string, id: string): Promise<CustomerOrderDto> {
    return apiRequest(`/customer/orders/${encodeURIComponent(id)}`, { headers: bearer(token), validate: validateCustomerOrderDto });
  },
  /** [taklif] Ism va manzillar — BE-107 javobida yo‘q (raqam boshqa odamga o‘tgan bo‘lishi mumkin). */
  profile(token: string): Promise<CustomerProfile> {
    return apiRequest("/customer/profile", { headers: bearer(token), validate: isProfile });
  },
  /** [taklif] Reklama SMS roziligi holati. */
  marketingConsent(token: string): Promise<MarketingConsent> {
    return apiRequest("/customer/marketing-consent", { headers: bearer(token), validate: isConsent });
  },
};
