import { inStockFirst } from "@/services/product.service";
import type { Product } from "@/types/commerce";

/** Mahsulot sahifasidagi tanlovlar: tavsiya API yo‘q [taklif, BE-34 savol 1] — yangi tovarlar ichidan. */
export const PICK_POOL = 24;
const UPSELL = 2;
const OTHERS = 2;
const SHELF = 8;
const same = (a: Product, b: Product) => String(a.id) === String(b.id);

/** «Yana qo‘shasizmi?»: sotuvdagi, shu tovardan arzonlari oldin (qo‘shimcha xarid), keyin qolgani. */
export function pickUpsell(product: Product, pool: Product[]): Product[] {
  const candidates = pool.filter((item) => !same(item, product) && item.inStock !== false && item.price > 0);
  return [...candidates.filter((item) => item.price < product.price), ...candidates.filter((item) => item.price >= product.price)].slice(0, UPSELL);
}

/** «Boshqa bo‘limlardan» (qoldiq 0, mah-1): shu bo‘limdan bo‘lmagan, sotuvdagilari oldin. */
export function pickOthers(product: Product, pool: Product[]): Product[] {
  const own = product.categoryInfo ? String(product.categoryInfo.id) : null;
  return inStockFirst(pool.filter((item) => !same(item, product) && (own === null || String(item.categoryInfo?.id ?? "") !== own))).slice(0, OTHERS);
}

/** «Shu bo‘limdan»: BE-34 `related` (shu bo‘limdan), sotuvdagilari oldin. */
export const pickShelf = (product: Product, related: Product[]): Product[] => inStockFirst(related.filter((item) => !same(item, product))).slice(0, SHELF);
