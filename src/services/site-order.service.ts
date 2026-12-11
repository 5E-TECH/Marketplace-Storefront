import { env } from "@/config/env";
import { validateLeadRegionGroupDto, validateSiteOrderConfirmedDto, validateSiteOrderCreatedDto } from "@/generated/api-validators";
import { sortRegions, type RegionGroup } from "@/lib/address";
import { apiRequest } from "@/lib/api";
import type { SiteOrderCreatedDto, SiteOrderDto } from "@/types/storefront-api";

const isRegionTree = (value: unknown): value is RegionGroup[] => Array.isArray(value) && value.every(validateLeadRegionGroupDto);

/**
 * Savatdan mehmon buyurtmasi (BE-34): savatdagi hamma tovar bitta lid, savat backendda bo‘shatiladi. `confirmMode`
 * javobda — haqiqiy usul (SMS so‘ralsa ham qora ro‘yxat yoki dublikatda CALL).
 */
export const orderService = {
  create(order: SiteOrderDto): Promise<SiteOrderCreatedDto> {
    return apiRequest("/storefront/orders", { method: "POST", body: order, validate: validateSiteOrderCreatedDto });
  },
  /**
   * SMS dagi havola: 404 — token noto‘g‘ri, 409 `SITE_CONFIRM_EXPIRED` — muddati o‘tgan yoki operator olgan.
   * `headers` — JS siz forma serverdan chaqirganda mijozning `x-forwarded-for` va `user-agent` i (chegara 5/daq mijozga).
   */
  confirm(token: string, headers?: HeadersInit): Promise<{ status: string }> {
    return apiRequest("/storefront/orders/confirm", { method: "POST", body: { token }, headers, validate: validateSiteOrderConfirmedDto });
  },
};

export const regionService = {
  /** Viloyat → tuman ro‘yxati (serverda, 1 soat kesh). Yuklanmasa `null` — forma «Qayta urinish» ko‘rsatadi (rasm-4). */
  async tree(): Promise<RegionGroup[] | null> {
    if (!env.apiUrl) return null;
    try {
      return sortRegions(await apiRequest("/regions/tree", { next: { revalidate: 3600 }, validate: isRegionTree }));
    } catch {
      return null;
    }
  },
};
