import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogListing } from "@/components/catalog/catalog-listing";
import { parseCatalogQuery, type CatalogSearchParams } from "@/lib/catalog-query";
import { categoryService, findCategoryBySlug } from "@/services/category.service";
import { productService } from "@/services/product.service";
import { baseOpenGraph, breadcrumbLd, clipDescription, defaultOpenGraphImages, jsonLd, listingSeo, pagedTitle, productListLd } from "@/lib/seo";
import type { CategoryResult } from "@/types/commerce";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<CatalogSearchParams> };

// Backend javob bermasa 404 emas, xato sahifasi chiqsin — aks holda qidiruv tizimi kategoriyani indeksdan chiqaradi.
function requireCategory(categories: CategoryResult, slug: string) {
  if (categories.error) throw new Error(categories.error);
  const category = findCategoryBySlug(categories.data, slug);
  if (!category) notFound();
  return category;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ slug }, rawQuery, categories] = await Promise.all([params, searchParams, categoryService.list()]);
  const category = requireCategory(categories, slug);
  const basePath = `/katalog/${encodeURIComponent(category.slug)}`;
  const description = clipDescription(`${category.name}: Elchi Market’dagi tovarlar va narxlar. Onlayn buyurtma bering — operator qo‘ng‘iroq qilib tasdiqlaydi, Elchi Pochta yetkazadi, tovarni olganda to‘laysiz.`);
  return { title: pagedTitle(`${category.name} — narxlar va onlayn xarid`, rawQuery), description, ...listingSeo(basePath, rawQuery), openGraph: { ...baseOpenGraph, title: category.name, description, url: basePath, images: defaultOpenGraphImages } };
}

/** Bo‘lim (S2-katalog): yo‘l satri, saralash va filtr, ishonch qatori, 24 tadan, oxirida «Boshqa bo‘limlardan». */
export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ slug }, rawQuery, categories] = await Promise.all([params, searchParams, categoryService.list()]);
  const category = requireCategory(categories, slug);
  const query = parseCatalogQuery(rawQuery, category.id);
  const [catalog, others] = await Promise.all([productService.listShown(query), productService.others(category.id)]);
  const basePath = `/katalog/${encodeURIComponent(category.slug)}`;
  const structuredData = [
    breadcrumbLd([{ name: "Bosh sahifa", path: "/" }, { name: category.name, path: basePath }]),
    productListLd(category.name, basePath, catalog.data),
  ];
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}/>
    <CatalogListing kind="category" basePath={basePath} title={category.name} label={category.name} crumbs={[{ label: "Bosh sahifa", href: "/" }, { label: category.name }]}
      query={query} result={catalog} others={others}/>
  </>;
}
