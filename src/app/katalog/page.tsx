import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CatalogListing, type Crumb } from "@/components/catalog/catalog-listing";
import { activeFilterCount, catalogHref, parseCatalogQuery, type CatalogSearchParams } from "@/lib/catalog-query";
import { collectionService } from "@/services/collection.service";
import { productService } from "@/services/product.service";
import { baseOpenGraph, breadcrumbLd, clipDescription, defaultOpenGraphImages, jsonLd, listingSeo, pagedTitle, productListLd } from "@/lib/seo";

type Props = { searchParams: Promise<CatalogSearchParams> };
const DESCRIPTION = "Elchi Market’dagi hamma tovarlar va narxlar. Onlayn buyurtma bering — operator qo‘ng‘iroq qilib tasdiqlaydi, tovarni olganda to‘laysiz.";
/** To‘plam bosh sahifadagi ro‘yxatda yo‘q (masalan, banner havolasi) yoki ro‘yxat yuklanmadi — nomi noma’lum. */
const COLLECTION_FALLBACK_TITLE = "Tanlangan tovarlar";

/** `?toplam=` bo‘lsa — to‘plam nomi (admin «Sayt kontenti»), aks holda `undefined`. */
async function collectionTitle(collectionId: string | undefined) {
  if (!collectionId) return undefined;
  const { collection } = await collectionService.find(collectionId);
  return collection?.title ?? COLLECTION_FALLBACK_TITLE;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const rawQuery = await searchParams;
  const title = await collectionTitle(parseCatalogQuery(rawQuery).collectionId);
  if (title) {
    const description = clipDescription(`${title}: Elchi Market’dagi tanlangan tovarlar va narxlar. Onlayn buyurtma bering — operator qo‘ng‘iroq qilib tasdiqlaydi, tovarni olganda to‘laysiz.`);
    return { title: pagedTitle(title, rawQuery), description, ...listingSeo("/katalog", rawQuery), openGraph: { ...baseOpenGraph, title, description, url: "/katalog", images: defaultOpenGraphImages } };
  }
  return { title: pagedTitle("Katalog — hamma tovarlar", rawQuery), description: DESCRIPTION, ...listingSeo("/katalog", rawQuery), openGraph: { ...baseOpenGraph, title: "Katalog", description: DESCRIPTION, url: "/katalog", images: defaultOpenGraphImages } };
}

/**
 * Hamma tovarlar: «Katalog» havolasining JS siz manzili (menyu ochilmasa) va bo‘limsiz tovarlar ham shu yerda.
 * Ko‘rinishi bo‘lim sahifasidek (S2-katalog), faqat «Boshqa bo‘limlardan» yo‘q.
 *
 * `?toplam=<id>` — bosh sahifa to‘plamining «Hammasini ko‘rish» (BE-136 `collectionId`): xuddi shu katalog, sarlavhasi
 * to‘plam nomi, saralash va filtrlar ishlaydi. Alohida to‘plam sahifasi chizilmagan (sahifalar ro‘yxati №311: «katalog
 * bilan birlashishi mumkin»). To‘plam o‘chirilgan, yashirilgan yoki tovari qolmagan bo‘lsa (backend bo‘sh ro‘yxat
 * beradi) — eski havola bo‘sh sahifaga emas, hamma tovarlarga olib boradi.
 */
export default async function CatalogPage({ searchParams }: Props) {
  const query = parseCatalogQuery(await searchParams);
  const { collectionId } = query;
  const [catalog, found] = await Promise.all([productService.listShown(query), collectionId ? collectionService.find(collectionId) : undefined]);
  if (collectionId && found && !found.failed && !found.collection && !catalog.error && catalog.total === 0 && activeFilterCount(query) === 0) {
    redirect(catalogHref("/katalog", { ...query, collectionId: undefined, page: 1 }));
  }
  const title = collectionId ? found?.collection?.title ?? COLLECTION_FALLBACK_TITLE : "Katalog";
  const path = collectionId ? catalogHref("/katalog", { collectionId }) : "/katalog";
  const crumbs: Crumb[] = collectionId
    ? [{ label: "Bosh sahifa", href: "/" }, { label: "Katalog", href: "/katalog" }, { label: title }]
    : [{ label: "Bosh sahifa", href: "/" }, { label: "Katalog" }];
  const structuredData = [
    breadcrumbLd([{ name: "Bosh sahifa", path: "/" }, ...(collectionId ? [{ name: "Katalog", path: "/katalog" }] : []), { name: title, path }]),
    productListLd(title, path, catalog.data),
  ];
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}/>
    <CatalogListing kind="all" basePath="/katalog" title={title} label={title} crumbs={crumbs} query={query} result={catalog}/>
  </>;
}
