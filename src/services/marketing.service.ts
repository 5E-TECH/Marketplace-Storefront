import { env } from "@/config/env";
import { validateMarketingConsentTextDto, validateMarketingUnsubscribeInfoDto, validateMarketingUnsubscribeResultDto } from "@/generated/api-validators";
import { apiRequest } from "@/lib/api";
import type { MarketingConsentText, SubscribeResult } from "@/lib/marketing";
import type { MarketingUnsubscribeInfoDto, MarketingUnsubscribeResultDto } from "@/types/storefront-api";

const isSubscribeResult = (value: unknown): value is SubscribeResult => {
  const item = value as Partial<SubscribeResult> | null;
  return !!item && typeof item === "object" && typeof item.phoneMasked === "string" && typeof item.subscribed === "boolean" && typeof item.alreadySubscribed === "boolean";
};

/**
 * Reklama roziligi (SF-14, backend BE-108): formadagi matn, SMS dagi obunadan chiqish havolasi va [taklif] saytdan obuna.
 * Havola yo‘llari ochiq (login yo‘q); `headers` — server chaqirganda mijozning `x-forwarded-for`/`user-agent` i
 * (backend chegarasi — 20/10 so‘rov daqiqasiga — mijoz IP si bo‘yicha, sayt serveriniki emas).
 */
export const marketingService = {
  /** Formadagi belgi matni (serverda, 5 daqiqa kesh). Yuklanmasa `null` — belgi chiqmaydi (matnsiz rozilik so‘ralmaydi). */
  async consentText(): Promise<MarketingConsentText | null> {
    if (!env.apiUrl) return null;
    try {
      return await apiRequest("/marketing-consent", { next: { revalidate: 300 }, validate: validateMarketingConsentTextDto });
    } catch {
      return null;
    }
  },
  /** Havola sahifasi: niqoblangan raqam va hozirgi holat. 404 — havola noto‘g‘ri yoki eskirgan. */
  unsubscribeInfo(token: string, headers?: HeadersInit): Promise<MarketingUnsubscribeInfoDto> {
    return apiRequest(`/marketing-consent/unsubscribe/${encodeURIComponent(token)}`, { headers, validate: validateMarketingUnsubscribeInfoDto });
  },
  /** Mijoz «Obunadan chiqish» ni bosdi. Takror bosish xavfsiz (`alreadyUnsubscribed: true`). */
  unsubscribe(token: string, headers?: HeadersInit): Promise<MarketingUnsubscribeResultDto> {
    return apiRequest(`/marketing-consent/unsubscribe/${encodeURIComponent(token)}`, { method: "POST", headers, validate: validateMarketingUnsubscribeResultDto });
  },
  /** [taklif] Saytdan obuna (telefon + rozilik matni versiyasi). Backendda yo‘q — `SUBSCRIBE_ENABLED` o‘chiq. */
  subscribe(phone: string, textVersion: string): Promise<SubscribeResult> {
    return apiRequest("/marketing-consent/subscribe", { method: "POST", body: { phone, textVersion }, validate: isSubscribeResult });
  },
};
