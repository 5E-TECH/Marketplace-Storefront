import type { Metadata } from "next";
import { CatalogListing } from "@/components/catalog/catalog-listing";
import { parseCatalogQuery, type CatalogSearchParams } from "@/lib/catalog-query";
import { productService } from "@/services/product.service";
import { baseOpenGraph, breadcrumbLd, defaultOpenGraphImages, jsonLd, listingSeo, pagedTitle, productListLd } from "@/lib/seo";

type Props = { searchParams: Promise<CatalogSearchParams> };
const DESCRIPTION = "Elchi Market’dagi hamma tovarlar va narxlar. Onlayn buyurtma bering — operator qo‘ng‘iroq qilib tasdiqlaydi, tovarni olganda to‘laysiz.";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const rawQuery = await searchParams;
  return { title: pagedTitle("Katalog — hamma tovarlar", rawQuery), description: DESCRIPTION, ...listingSeo("/katalog", rawQuery), openGraph: { ...baseOpenGraph, title: "Katalog", description: DESCRIPTION, url: "/katalog", images: defaultOpenGraphImages } };
}

/**
 * Hamma tovarlar: «Katalog» havolasining JS siz manzili (menyu ochilmasa) va bo‘limsiz tovarlar ham shu yerda.
 * Ko‘rinishi bo‘lim sahifasidek (S2-katalog), faqat «Boshqa bo‘limlardan» yo‘q.
 */
export default async function CatalogPage({ searchParams }: Props) {
  const query = parseCatalogQuery(await searchParams);
  const catalog = await productService.listShown(query);
  const structuredData = [breadcrumbLd([{ name: "Bosh sahifa", path: "/" }, { name: "Katalog", path: "/katalog" }]), productListLd("Katalog", "/katalog", catalog.data)];
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}/>
    <CatalogListing kind="all" basePath="/katalog" title="Katalog" label="Katalog" crumbs={[{ label: "Bosh sahifa", href: "/" }, { label: "Katalog" }]} query={query} result={catalog}/>
  </>;
}
