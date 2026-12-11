import { apiRequest } from "@/lib/api";
import { validateStorefrontProductDto, validateStorefrontProductsPageDto } from "@/generated/api-validators";
import type { ID } from "@/types/commerce";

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
};
