import { env } from "@/config/env";
import { apiRequest } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { validateStorefrontProductDto } from "@/generated/api-validators";
import type { HomeCollection } from "@/types/commerce";
import { inStockFirst, normalizeProduct } from "./product.service";

const COLLECTIONS_PATH = "/storefront/collections";
/**
 * To‘plamlar bosh sahifaning ikkinchi darajali bloki: API sekin bo‘lsa sahifa shu vaqtdan ortiq kutmaydi —
 * to‘plamlarsiz ochiladi (bannerdagi kabi).
 */
const COLLECTIONS_TIMEOUT_MS = 3_000;
/**
 * Backend javobni 30 soniya keshlaydi (BE-136) — sayt ham shuncha saqlaydi (ISR, katalog ro‘yxati bilan bir xil):
 * admin o‘zgarishi taxminan bir daqiqada bosh sahifaga chiqadi, har ochilishda backend kutilmaydi.
 */
const COLLECTIONS_REVALIDATE_SECONDS = 30;
/** Bosh sahifa blokida 4 ta tovar: kompyuterda sarlavha + 4 ustun (S2-bosh). Backend 12 tagacha beradi. */
export const COLLECTION_BLOCK_SIZE = 4;

type RawCollection = { id: string; title: string; total: number; products: unknown[] };

/**
 * Konvert tekshiriladi, mahsulotlar esa bittalab (katalogdagi kabi): sxemaga mos kelmagan bitta tovar butun
 * to‘plamni yo‘qotmasin, faqat o‘zi tushib qolsin.
 */
const isCollectionList = (value: unknown): value is RawCollection[] => Array.isArray(value) && value.every((item) => {
  if (!item || typeof item !== "object") return false;
  const { id, title, total, products } = item as Record<string, unknown>;
  return (typeof id === "string" || typeof id === "number") && typeof title === "string" && typeof total === "number" && Array.isArray(products);
});

/** «Hammasini ko‘rish» — katalog shu to‘plam filtri bilan (`GET /storefront/products?collectionId=`). */
export const collectionHref = (id: string) => `/katalog?toplam=${encodeURIComponent(id)}`;

/** Admin tartibi saqlanadi; «Vaqtincha yo‘q» tovarlar oxirida (katalogdagi kabi). */
export const normalizeCollection = (raw: RawCollection): HomeCollection => {
  const products = inStockFirst(raw.products.filter(validateStorefrontProductDto).map(normalizeProduct));
  const id = String(raw.id);
  return { id, title: raw.title.trim(), href: collectionHref(id), total: Math.max(products.length, Number(raw.total) || 0), products };
};

export type CollectionResult = { data: HomeCollection[]; source: "api" | "unavailable"; error?: string };

export const collectionService = {
  /**
   * Admin «Sayt kontenti» dagi faol to‘plamlar tartibda (`GET /storefront/collections`, BE-136). Backend sotuvda
   * tovari qolmagan to‘plamni o‘zi chiqarmaydi; bu yerda ham bo‘sh yoki nomsiz to‘plam tashlanadi. Xato yoki timeout —
   * bo‘sh ro‘yxat: blok chiqmaydi, bosh sahifa yiqilmaydi.
   */
  async list(): Promise<CollectionResult> {
    if (!env.apiUrl) return { data: [], source: "unavailable", error: "API_URL sozlanmagan" };
    try {
      const response = await apiRequest(COLLECTIONS_PATH, { next: { revalidate: COLLECTIONS_REVALIDATE_SECONDS }, timeoutMs: COLLECTIONS_TIMEOUT_MS, validate: isCollectionList });
      const data = response.map(normalizeCollection).filter((collection) => collection.title && collection.products.length > 0);
      return { data, source: "api" };
    } catch (error) {
      return { data: [], source: "unavailable", error: errorMessage(error, "To‘plamlar yuklanmadi") };
    }
  },
  /** Katalog sarlavhasi uchun: to‘plam saytda ko‘rinadiganlar ichida bo‘lsa — o‘zi, aks holda `undefined`. */
  async find(id: string): Promise<{ collection?: HomeCollection; failed: boolean }> {
    const result = await collectionService.list();
    return { collection: result.data.find((item) => item.id === id), failed: result.source === "unavailable" };
  },
};
