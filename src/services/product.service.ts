import { env } from "@/config/env";
import { ApiError, apiRequest } from "@/lib/api";
import { validateStorefrontProductDetailsDto, validateStorefrontProductDto } from "@/generated/api-validators";
import type { CatalogResult, Product, ProductQuery } from "@/types/commerce";
import type { StorefrontProductDto, StorefrontProductsResponse } from "@/types/storefront-api";
import { errorMessage } from "@/lib/errors";

const STOREFRONT_PRODUCTS_PATH = "/storefront/products";
const PLACEHOLDER = "/placeholder-product.svg";

/** Backend nisbiy media yo‘lini (`/media/...`) API domeniga bog‘laydi; to‘liq URL o‘zgarmaydi. */
const imageUrl = (value: string): string => {
  const url = value.trim();
  if (!url.startsWith("/") || url.startsWith("//") || !env.apiUrl) return url;
  try { return new URL(url, env.apiUrl).toString(); } catch { return url; }
};
const optional = (value: string | null | undefined): string | undefined => value?.trim() || undefined;

/** BE-34 mahsuloti -> UI. Do‘kon, variant va reyting yo‘q (SF-04): narx — tasdiqlangan narx. */
export const normalizeProduct = (dto: StorefrontProductDto): Product => {
  const images = [...new Set(dto.images.map(imageUrl).filter(Boolean))];
  return {
    id: dto.id,
    name: dto.name,
    subtitle: optional(dto.subtitle),
    category: dto.category?.name ?? "Mahsulot",
    categoryInfo: dto.category ? { id: dto.category.id, name: dto.category.name } : undefined,
    price: dto.price,
    image: images[0] ?? PLACEHOLDER,
    images: images.length ? images : [PLACEHOLDER],
    videoUrl: optional(dto.videoUrl),
    description: dto.description?.trim() ?? "",
    attributes: dto.attributes.filter((attribute) => attribute.name.trim() && attribute.value.trim()),
    isBad: dto.isBad,
    inStock: dto.inStock ?? null,
    deliveryToCenter: dto.deliveryToCenter,
    deliveryToAddress: dto.deliveryToAddress,
  };
};

/** Mahsulot sahifasi: o‘zi va «Shu bo‘limdan» javoni (`related`). */
export type ProductDetails = { product: Product; related: Product[] };

/**
 * Sahifa konverti tekshiriladi, mahsulotlar esa bittalab: sxemaga mos kelmagan bitta yozuv butun katalogni
 * bo‘shatib qo‘ymasin, faqat o‘zi tushib qolsin.
 */
const isProductPage = (value: unknown): value is Omit<StorefrontProductsResponse, "items"> & { items: unknown[] } =>
  value !== null && typeof value === "object" && Array.isArray((value as { items?: unknown }).items);

function toCatalog(result: Omit<StorefrontProductsResponse, "items"> & { items: unknown[] }, page: number, limit: number): CatalogResult {
  const data = result.items.filter(validateStorefrontProductDto).map(normalizeProduct);
  const responseLimit = Math.max(1, Number(result.limit) || limit);
  const total = Number.isFinite(Number(result.total)) ? Number(result.total) : data.length;
  return { data, total, page: Math.max(1, Number(result.page) || page), limit: responseLimit, totalPages: Math.max(0, Number(result.totalPages) || Math.ceil(total / responseLimit)), source: "api" };
}

const unavailable = (page: number, limit: number, error: unknown, fallback: string): CatalogResult => ({ data: [], total: 0, page, limit, totalPages: 0, source: "unavailable", error: errorMessage(error, fallback) });

export const productService = {
  async list(query: ProductQuery = {}): Promise<CatalogResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    if (!env.apiUrl) return { data: [], total: 0, page, limit, totalPages: 0, source: "unavailable", error: "API_URL sozlanmagan" };
    try {
      const params = { search: query.search, categoryId: query.categoryId === undefined ? undefined : String(query.categoryId), minPrice: query.minPrice, maxPrice: query.maxPrice, inStock: query.inStock, sort: query.sort, page, limit };
      return toCatalog(await apiRequest(STOREFRONT_PRODUCTS_PATH, { params, next: { revalidate: 30 }, validate: isProductPage }), page, limit);
    } catch (error) {
      return unavailable(page, limit, error, "Mahsulotlarni yuklab bo‘lmadi");
    }
  },
  /** Yo‘q yoki sotuvda emas — `null` (404 sahifa); tarmoq xatosi yuqoriga ko‘tariladi (xato sahifasi). */
  async getById(id: string | number): Promise<ProductDetails | null> {
    if (!env.apiUrl) return null;
    try {
      const response = await apiRequest(`${STOREFRONT_PRODUCTS_PATH}/${encodeURIComponent(String(id))}`, { next: { revalidate: 30 }, validate: validateStorefrontProductDetailsDto });
      const related = response.related.filter(validateStorefrontProductDto).map(normalizeProduct).filter((item) => String(item.id) !== String(response.id));
      return { product: normalizeProduct(response), related };
    } catch (error) {
      if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null;
      throw error;
    }
  },
};
