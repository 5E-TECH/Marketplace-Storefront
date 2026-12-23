import { apiRequest } from "@/lib/api";
import { isRepeatOffer, isRepeatOfferOrdered, type RepeatOfferDto, type RepeatOfferOrderDto, type RepeatOfferOrderedDto } from "@/lib/repeat-offer";

/**
 * [taklif] Shaxsiy takroriy xarid taklifi (SAYT-5, backend BE-109 — hali yo‘q): ochiq yo‘llar, kalit SMS havolasida.
 * Shakl: docs/api-taklif/sf-14-takroriy-taklif-obuna.md. Buyurtma brauzerdan proksi orqali (qurilma belgisi proksida).
 */
export const repeatOfferService = {
  /** Serverda (SSR): `headers` — mijozning `x-forwarded-for`/`user-agent` i. Kesh yo‘q (holat va narx shaxsiy). */
  get(token: string, headers?: HeadersInit): Promise<RepeatOfferDto> {
    return apiRequest(`/storefront/repeat-offers/${encodeURIComponent(token)}`, { headers, validate: isRepeatOffer });
  },
  /** Bir bosishda buyurtma: avvalgi manzilga, 1 ta, tasdiqlash qo‘ng‘iroq bilan; lid manbai «takroriy» (`REPEAT`). */
  order(token: string, body: RepeatOfferOrderDto): Promise<RepeatOfferOrderedDto> {
    return apiRequest(`/storefront/repeat-offers/${encodeURIComponent(token)}/order`, { method: "POST", body, validate: isRepeatOfferOrdered });
  },
};
