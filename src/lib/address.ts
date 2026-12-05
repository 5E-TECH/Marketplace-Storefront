import type { LeadRegionGroupDto } from "@/types/storefront-api";

/**
 * Manzil (DZ-12, ega qarori 2026-11-16): viloyat, tuman yoki shahar, ko‘cha/uy — hammasi majburiy, «Markazgacha»
 * tanlanganda ham. Kalit — SOATO (EQ-06). Ro‘yxat backenddan (`GET /regions/tree`). Landing (SF-06) bilan bir xil.
 */
export type RegionGroup = LeadRegionGroupDto;

/** Viloyatlar tartibi — holat-matnlari.md:387. Ro‘yxatda yo‘q nom oxirida, backend tartibida. */
export const REGION_ORDER = [
  "Toshkent shahri", "Toshkent viloyati", "Andijon viloyati", "Buxoro viloyati", "Farg‘ona viloyati", "Jizzax viloyati",
  "Xorazm viloyati", "Namangan viloyati", "Navoiy viloyati", "Qashqadaryo viloyati", "Qoraqalpog‘iston Respublikasi",
  "Samarqand viloyati", "Sirdaryo viloyati", "Surxondaryo viloyati",
];

export function sortRegions(tree: RegionGroup[]): RegionGroup[] {
  const rank = (name: string) => { const index = REGION_ORDER.indexOf(name); return index === -1 ? REGION_ORDER.length : index; };
  return tree
    .filter((region) => region.districts.length > 0)
    .map((region, index) => ({ region, index }))
    .sort((a, b) => rank(a.region.name) - rank(b.region.name) || a.index - b.index)
    .map(({ region }) => region);
}

/** «Farg‘ona viloyati, Qo‘qon shahri, Turkiston ko‘chasi, 27-uy» — «rahmat» sahifasidagi manzil qatori. */
export function addressText(tree: RegionGroup[], regionSoato: string, districtSoato: string, line: string): string {
  const region = tree.find((item) => item.satoCode === regionSoato);
  const district = region?.districts.find((item) => item.satoCode === districtSoato);
  return [region?.name, district?.name, line.trim()].filter(Boolean).join(", ");
}

/** Backend `SiteOrderDto.addressLine` — `@MaxLength(255)`, `name` — 100. */
export const ADDRESS_MAX_LENGTH = 255;
export const NAME_MAX_LENGTH = 100;
