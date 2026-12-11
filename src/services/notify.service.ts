import { apiRequest } from "@/lib/api";
import type { ID } from "@/types/commerce";

/**
 * «Qaytganda xabar bering» (sf-sayt-mahsulot mah-1, mah-2) [taklif — 60-qaror]. BE-34 da hali yo‘q:
 * `POST /storefront/products/{id}/notify` `{ phone: "+998XXXXXXXXX", consent: true }` → 204 (yoki 201).
 * Bitta raqam bitta tovarga bir marta yoziladi; tovar sotuvga qaytganda bitta SMS (docs/api-taklif/sf-05-sayt.md).
 */
export const notifyService = {
  async subscribe(productId: ID, phone: string): Promise<void> {
    await apiRequest(`/storefront/products/${encodeURIComponent(String(productId))}/notify`, { method: "POST", body: { phone, consent: true } });
  },
};
