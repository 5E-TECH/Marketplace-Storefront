import type { Metadata } from "next";
import { CatalogListing } from "@/components/catalog/catalog-listing";
import { activeFilterCount, parseCatalogQuery, type CatalogSearchParams } from "@/lib/catalog-query";
import { categoryService } from "@/services/category.service";
import { productService } from "@/services/product.service";
import type { CatalogResult } from "@/types/commerce";

type Props = { searchParams: Promise<CatalogSearchParams> };
/** Natijasiz qidiruvda 3 ta bo‘lim va 4 ta yangi kelgan tovar (sf-sayt-qidiruv qid-1, «Balki bular kerakdir» [taklif]). */
const FALLBACK_SECTIONS = 3;
const FALLBACK_PRODUCTS = 4;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = parseCatalogQuery(await searchParams).search;
  const title = query ? `«${query}» qidiruvi` : "Tovar qidirish";
  return { title, description: query ? `${query} bo‘yicha Elchi Market’dagi tovarlar va narxlar.` : "Elchi Market’dagi tovarlarni nomi bo‘yicha qidiring.", alternates: { canonical: "/qidiruv" }, ...(query ? { robots: { index: false, follow: true } } : {}) };
}

/** Qidiruv natijalari (sf-sayt-qidiruv): kartalar va saralash S2-katalogdagidek, «Vaqtincha yo‘q» lar oxirida. */
export default async function SearchPage({ searchParams }: Props) {
  const query = parseCatalogQuery(await searchParams);
  const none: CatalogResult = { data: [], total: 0, page: 1, limit: query.limit ?? 24, totalPages: 0, source: "api" };
  const catalog = query.search ? await productService.listShown(query) : none;
  const needFallback = !catalog.error && !catalog.data.length && activeFilterCount(query) === 0;
  const [categories, fresh] = needFallback
    ? await Promise.all([categoryService.list(), productService.list({ page: 1, limit: FALLBACK_PRODUCTS, inStock: true })])
    : [null, null];
  return <CatalogListing kind="search" basePath="/qidiruv" title={query.search ? `«${query.search}» bo‘yicha natijalar` : "Qidiruv"} label={`«${query.search ?? ""}»`}
    query={query} result={catalog} fallback={categories && fresh ? { categories: categories.data.slice(0, FALLBACK_SECTIONS), products: fresh.data } : undefined}/>;
}
