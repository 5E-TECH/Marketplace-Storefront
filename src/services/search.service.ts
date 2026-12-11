import { ApiError, apiRequest } from "@/lib/api";
import { validateStorefrontProductDetailsDto, validateStorefrontProductDto, validateStorefrontProductsPageDto } from "@/generated/api-validators";
import { isProductPage, normalizeProduct, productParams, toCatalog } from "./product.service";
import { CATALOG_PAGE_SIZE } from "@/lib/catalog-query";
import type { CatalogResult, ID, Product, ProductQuery } from "@/types/commerce";

export type SearchSuggestion = { id: ID; name: string; price: number; image?: string };

const SUGGESTION_LIMIT = 6;

/**
 * Sarlavhadagi qidiruv takliflari. BE-34 da alohida qidiruv endpointi yo‘q — katalogning o‘zi `search` bilan
 * (faqat sotuvdagi, narxi tasdiqlangan mahsulotlar).
 */
export const searchService = {
  async suggest(query: string, signal?: AbortSignal): Promise<SearchSuggestion[]> {
    const search = query.trim();
    if (search.length < 2) return [];
    const page = await apiRequest("/storefront/products", { params: { search, page: 1, limit: SUGGESTION_LIMIT }, signal, validate: validateStorefrontProductsPageDto });
    return page.items.filter(validateStorefrontProductDto).map((item) => ({ id: item.id, name: item.name, price: item.price, image: item.images[0] }));
  },
  /** Katalog menyusidagi bo‘lim rasmi: bo‘limdagi birinchi tovar rasmi (kategoriya rasmi API da yo‘q — BE-34 savol 1). */
  async categoryCover(categoryId: ID, signal?: AbortSignal): Promise<string | null> {
    const page = await apiRequest("/storefront/products", { params: { categoryId: String(categoryId), page: 1, limit: 1 }, signal, validate: validateStorefrontProductsPageDto });
    const first = page.items.find(validateStorefrontProductDto);
    return first?.images[0] ?? null;
  },
  /** «Yana ko‘rsatish»: katalogning keyingi sahifasi brauzerdan (S2-katalog.holatlar 9–10). Xato yuqoriga ko‘tariladi. */
  async page(query: ProductQuery, page: number, signal?: AbortSignal): Promise<CatalogResult> {
    const limit = query.limit ?? CATALOG_PAGE_SIZE;
    return toCatalog(await apiRequest("/storefront/products", { params: productParams(query, page, limit), signal, validate: isProductPage }), page, limit);
  },
  /** Filtr oynasidagi «Ko‘rsatish (N ta tovar)»: tanlangan filtrlar bo‘yicha jami son (`limit=1`). */
  async count(query: ProductQuery, signal?: AbortSignal): Promise<number> {
    const result = await apiRequest("/storefront/products", { params: productParams(query, 1, 1), signal, validate: isProductPage });
    return Math.max(0, Number(result.total) || 0);
  },
  /** Brauzerdan bitta mahsulot (yaqinda ko‘rilganlar, savat): yo‘q yoki sotuvdan olingan bo‘lsa `null`. */
  async product(id: ID, signal?: AbortSignal): Promise<Product | null> {
    try { return normalizeProduct(await apiRequest(`/storefront/products/${encodeURIComponent(String(id))}`, { signal, validate: validateStorefrontProductDetailsDto })); }
    catch (error) { if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null; throw error; }
  },
};
