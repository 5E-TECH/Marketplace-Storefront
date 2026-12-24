import type { ProductQuery, ProductSort } from "@/types/commerce";

export type CatalogSearchParams = Record<string, string | string[] | undefined>;
const allowedSorts = new Set<ProductSort>(["createdAt:asc", "createdAt:desc", "price:asc", "price:desc", "name:asc", "name:desc"]);
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
/** Narx — butun so‘m, manfiy emas; «300 000» kabi bo‘shliqli yozuv ham o‘qiladi. */
export const parsePrice = (value: string | undefined) => {
  const digits = value?.replace(/[\s  ]/g, "");
  if (!digits || !/^\d+$/.test(digits)) return undefined;
  const parsed = Number(digits);
  return Number.isSafeInteger(parsed) ? parsed : undefined;
};
const positive = (value: string | undefined) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
};

/** [taklif] S2-katalog.holatlar 5: bir sahifada 24 ta — 2, 3 va 4 ga bo‘linadi, oxirgi qator uch o‘lchamda ham to‘la. */
export const CATALOG_PAGE_SIZE = 24;
/**
 * «Yana ko‘rsatish» JS siz `?page=N` havolasi: server 1..N sahifani bitta so‘rovda chiqaradi (BE-34 `limit` ≤ 100).
 * Undan keyingisini brauzer o‘zi qo‘shadi.
 */
export const MAX_SERVER_PAGES = 4;

export const DEFAULT_SORT: ProductSort = "createdAt:desc";

/** BE-136 `collectionId` — musbat butun son (bigint); boshqa qiymat backendda 400, shuning uchun e’tiborsiz qoladi. */
const COLLECTION_ID = /^[1-9]\d{0,17}$/;
export const isCollectionId = (value: string | undefined): value is string => Boolean(value && COLLECTION_ID.test(value));

export function parseCatalogQuery(params: CatalogSearchParams, categoryId?: string | number): ProductQuery {
  const rawSort = first(params.sort);
  const sort = allowedSorts.has(rawSort as ProductSort) ? rawSort as ProductSort : DEFAULT_SORT;
  let minPrice = parsePrice(first(params.minPrice));
  let maxPrice = parsePrice(first(params.maxPrice));
  // BE-34 «minPrice maxPrice dan katta» ni 400 bilan rad etadi — qo‘lda yozilgan teskari oraliq almashtiriladi.
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];
  const inStock = ["1", "true"].includes(first(params.inStock) ?? "");
  // `?toplam=` — bosh sahifa to‘plamining «Hammasini ko‘rish» havolasi (SF-11): katalog shu to‘plam bilan cheklanadi.
  const collectionId = first(params.toplam)?.trim();
  return {
    search: first(params.q)?.trim() || first(params.search)?.trim() || undefined,
    categoryId,
    ...(isCollectionId(collectionId) ? { collectionId } : {}),
    minPrice,
    maxPrice,
    ...(inStock ? { inStock: true } : {}),
    sort,
    page: positive(first(params.page)),
    limit: CATALOG_PAGE_SIZE,
  };
}

/** Faol filtrlar soni («Filtrlar 2» belgisi): narx oralig‘i — bitta, «Faqat mavjud» — bitta. */
export const activeFilterCount = (query: ProductQuery) => (query.minPrice !== undefined || query.maxPrice !== undefined ? 1 : 0) + (query.inStock ? 1 : 0);

export function catalogHref(basePath: string, query: ProductQuery, changes: Partial<ProductQuery> = {}) {
  const next = { ...query, ...changes };
  const params = new URLSearchParams();
  // To‘plam — sahifaning o‘zi (sarlavha shundan), filtr emas: saralash, filtr va «Yana ko‘rsatish» uni saqlaydi.
  if (next.collectionId) params.set("toplam", next.collectionId);
  if (next.search) params.set(basePath === "/qidiruv" ? "q" : "search", next.search);
  if (next.minPrice !== undefined) params.set("minPrice", String(next.minPrice));
  if (next.maxPrice !== undefined) params.set("maxPrice", String(next.maxPrice));
  if (next.inStock) params.set("inStock", "1");
  if (next.sort && next.sort !== DEFAULT_SORT) params.set("sort", next.sort);
  if (next.page && next.page > 1) params.set("page", String(next.page));
  const search = params.toString();
  return `${basePath}${search ? `?${search}` : ""}`;
}
