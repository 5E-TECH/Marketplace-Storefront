import { env } from "@/config/env";
import { ApiError, apiRequest } from "@/lib/api";
import { validateStorefrontProductDetailsDto, validateStorefrontProductDto } from "@/generated/api-validators";
import type { CatalogResult, Product, ProductQuery } from "@/types/commerce";
import type { StorefrontProductDto, StorefrontProductsResponse } from "@/types/storefront-api";
import { errorMessage } from "@/lib/errors";
import { CATALOG_PAGE_SIZE, MAX_SERVER_PAGES } from "@/lib/catalog-query";

const STOREFRONT_PRODUCTS_PATH = "/storefront/products";
const PLACEHOLDER = "/placeholder-product.svg";
/** «Boshqa bo‘limlardan» shu sondagi yangi tovarlar ichidan tanlanadi. */
const OTHERS_POOL = 24;

/** Backend nisbiy media yo‘lini (`/media/...`) API domeniga bog‘laydi; to‘liq URL o‘zgarmaydi. */
const imageUrl = (value: string): string => {
  const url = value.trim();
  if (!url.startsWith("/") || url.startsWith("//") || !env.apiUrl) return url;
  try { return new URL(url, env.apiUrl).toString(); } catch { return url; }
};
const optional = (value: string | null | undefined): string | undefined => value?.trim() || undefined;

/** [taklif] `weightGrams` hozircha BE-34 javobida yo‘q — backend qo‘shsa o‘zi ko‘rinadi. */
const weightGrams = (dto: StorefrontProductDto): number | undefined => {
  const value = (dto as { weightGrams?: unknown }).weightGrams;
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
};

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
    weightGrams: weightGrams(dto),
  };
};

/** Mahsulot sahifasi: o‘zi va «Shu bo‘limdan» javoni (`related`). */
export type ProductDetails = { product: Product; related: Product[] };

/**
 * Sahifa konverti tekshiriladi, mahsulotlar esa bittalab: sxemaga mos kelmagan bitta yozuv butun katalogni
 * bo‘shatib qo‘ymasin, faqat o‘zi tushib qolsin.
 */
export const isProductPage = (value: unknown): value is Omit<StorefrontProductsResponse, "items"> & { items: unknown[] } =>
  value !== null && typeof value === "object" && Array.isArray((value as { items?: unknown }).items);

/** «Vaqtincha yo‘q» tovarlar ro‘yxat oxirida (sf-sayt-qidiruv qid-5): sahifa ichida, tartib boshqacha buzilmaydi. */
export const inStockFirst = (products: Product[]): Product[] => [...products.filter((item) => item.inStock !== false), ...products.filter((item) => item.inStock === false)];

export function toCatalog(result: Omit<StorefrontProductsResponse, "items"> & { items: unknown[] }, page: number, limit: number): CatalogResult {
  const data = inStockFirst(result.items.filter(validateStorefrontProductDto).map(normalizeProduct));
  const responseLimit = Math.max(1, Number(result.limit) || limit);
  const total = Number.isFinite(Number(result.total)) ? Number(result.total) : data.length;
  return { data, total, page: Math.max(1, Number(result.page) || page), limit: responseLimit, totalPages: Math.max(0, Number(result.totalPages) || Math.ceil(total / responseLimit)), source: "api" };
}

/** BE-34 `GET /storefront/products` so‘rov parametrlari (server va brauzer uchun bitta). */
export const productParams = (query: ProductQuery, page: number, limit: number) => ({
  search: query.search, categoryId: query.categoryId === undefined ? undefined : String(query.categoryId),
  ...(query.collectionId ? { collectionId: query.collectionId } : {}),
  minPrice: query.minPrice, maxPrice: query.maxPrice, inStock: query.inStock || undefined, sort: query.sort, page, limit,
});

const unavailable = (page: number, limit: number, error: unknown, fallback: string): CatalogResult => ({ data: [], total: 0, page, limit, totalPages: 0, source: "unavailable", error: errorMessage(error, fallback) });

export const productService = {
  async list(query: ProductQuery = {}): Promise<CatalogResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    if (!env.apiUrl) return { data: [], total: 0, page, limit, totalPages: 0, source: "unavailable", error: "API_URL sozlanmagan" };
    try {
      return toCatalog(await apiRequest(STOREFRONT_PRODUCTS_PATH, { params: productParams(query, page, limit), next: { revalidate: 30 }, validate: isProductPage }), page, limit);
    } catch (error) {
      return unavailable(page, limit, error, "Mahsulotlarni yuklab bo‘lmadi");
    }
  },
  /**
   * Katalog ro‘yxati «Yana ko‘rsatish» bilan: `?page=N` — 1..N sahifa birga (JS siz havola va yangilangan sahifa
   * ko‘rilgan tovarlarni yo‘qotmaydi). N ≤ MAX_SERVER_PAGES, bitta so‘rov; `page` — nechta sahifa ko‘rsatilgani.
   */
  async listShown(query: ProductQuery): Promise<CatalogResult> {
    const size = query.limit ?? CATALOG_PAGE_SIZE;
    const pages = Math.min(Math.max(1, query.page ?? 1), MAX_SERVER_PAGES);
    const result = await productService.list({ ...query, page: 1, limit: size * pages });
    // Oxirgi sahifadan uzoq `?page=` — bo‘sh sahifa emas, bor tovarlarning hammasi.
    return { ...result, page: Math.max(1, Math.min(pages, Math.ceil(result.data.length / size))), limit: size, totalPages: Math.ceil(result.total / size) };
  },
  /**
   * «Boshqa bo‘limlardan» (S2-katalog): yangi kelganlar ichidan shu bo‘limda bo‘lmaganlari, sotuvdagilari oldin.
   * Alohida «tavsiya» API yo‘q [taklif, BE-34 savol 1]; BE-34 `categoryId` bola bo‘limlarni qamramaydi.
   */
  async others(categoryId: string | number, count = 4): Promise<Product[]> {
    const result = await productService.list({ page: 1, limit: OTHERS_POOL });
    return inStockFirst(result.data.filter((product) => String(product.categoryInfo?.id ?? "") !== String(categoryId))).slice(0, count);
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
  /**
   * Savat qatorining hozirgi holati (brauzerda, proksi orqali): joriy narx, qoldiq va yetkazish. Savat qatorida bular
   * yo‘q — narx savatga qo‘shilgandagi surat [taklif, BE-34: qatorda `available`, `price`, savatda `delivery`].
   * 404 — tovar sotuvdan olingan (`null`); tarmoq xatosi yuqoriga ko‘tariladi.
   */
  async current(id: string | number): Promise<Product | null> {
    try {
      return normalizeProduct(await apiRequest(`${STOREFRONT_PRODUCTS_PATH}/${encodeURIComponent(String(id))}`, { validate: validateStorefrontProductDetailsDto }));
    } catch (error) {
      if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null;
      throw error;
    }
  },
};
