import { formatPrice, formatWeight } from "./format";

/** Og‘ir tovar: 3 kg dan ortig‘ida kartada og‘irlik ko‘rinadi (sf-karkas, NRX-7). */
export const HEAVY_GRAMS = 3000;

/**
 * Kartadagi yetkazish qatori (sf-karkas «Kartadagi yetkazish qatori», TZ 2.4). Mijoz rejim nomini ko‘rmaydi:
 * `0` — «Yetkazish bepul» (yuk mashinasi belgisi bilan, NRX-8), aks holda «+ N so‘m yetkazish markazgacha»;
 * og‘ir tovarda « · 5.6 kg». Narx kelmagan bo‘lsa qator chiqmaydi.
 */
export function deliveryLine(deliveryToCenter: number | undefined, weightGrams?: number): { free: boolean; text: string } | null {
  if (deliveryToCenter === undefined || !Number.isFinite(deliveryToCenter) || deliveryToCenter < 0) return null;
  if (deliveryToCenter === 0) return { free: true, text: "Yetkazish bepul" };
  const weight = weightGrams && weightGrams > HEAVY_GRAMS ? ` · ${formatWeight(weightGrams)}` : "";
  return { free: false, text: `+ ${formatPrice(deliveryToCenter)} so‘m yetkazish markazgacha${weight}` };
}
