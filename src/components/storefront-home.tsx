import Link from "next/link";
import { catalogHref } from "@/lib/catalog-query";
import { paginationItems } from "@/lib/pagination";
import type { Banner, CatalogCategory, CatalogResult, ProductQuery } from "@/types/commerce";
import { CategoryGrid, Products } from "./home-sections";
import { BannerCarousel } from "./banner-carousel";
import { ServiceHighlights } from "./service-highlights";
import { ProductGrid } from "./product-grid";
import { Container } from "./ui";
import { CategoryIcon } from "./category-icon";
import { Breadcrumbs, PriceFilterForm } from "./catalog-controls";

function CatalogPagination({ query, catalog, basePath }: { query: ProductQuery; catalog: CatalogResult; basePath: string }) {
  if (catalog.totalPages <= 1) return null;
  const currentPage = Math.min(Math.max(catalog.page, 1), catalog.totalPages);
  const items = paginationItems(catalog.totalPages, currentPage);
  return <nav className="catalog-pagination" aria-label="Katalog sahifalari">
    {currentPage > 1 && <Link className="pagination-arrow" href={catalogHref(basePath, query, { page: currentPage - 1 })} rel="prev" aria-label="Oldingi sahifa">←</Link>}
    <div className="pagination-pages">{items.map((item, index) => item === "ellipsis" ? <i aria-hidden key={`ellipsis-${index}`}>…</i> : <Link key={item} href={catalogHref(basePath, query, { page: item })} aria-current={item === currentPage ? "page" : undefined} aria-label={`${item}-sahifa`}>{item}</Link>)}</div>
    {currentPage < catalog.totalPages && <Link className="pagination-arrow" href={catalogHref(basePath, query, { page: currentPage + 1 })} rel="next" aria-label="Keyingi sahifa">→</Link>}
  </nav>;
}

export function StorefrontHome({ query, catalog, banners = [] }: { query: ProductQuery; catalog: CatalogResult; banners?: Banner[] }) {
  // Keyingi sahifa, saralash yoki qidiruvda foydalanuvchi to'g'ridan-to'g'ri ro'yxatni ko'rsin.
  const landing = (query.page ?? 1) === 1 && !query.search && query.sort === "createdAt:desc";
  return <main className="home-page">
    {/* Sahifa sarlavhasi qidiruv tizimi va ekran o'quvchi uchun; ko'rinadigan qism — bannerlar. */}
    <h1 className="sr-only">Elchi Market — O‘zbekiston bo‘ylab yetkazib beriladigan tovarlar</h1>
    {landing && <Container><BannerCarousel banners={banners}/></Container>}
    {landing && <ServiceHighlights/>}
    <Products products={catalog.data} total={catalog.total} query={query} basePath="/" apiError={catalog.error}/>
    <CatalogPagination query={query} catalog={catalog} basePath="/"/>
  </main>;
}

export function CategoryStorefront({ category, query, catalog }: { category: CatalogCategory; categories?: CatalogCategory[]; query: ProductQuery; catalog: CatalogResult }) {
  const basePath = `/katalog/${encodeURIComponent(category.slug)}`;
  return <main>
    <Container>
      <Breadcrumbs items={[{ label: "Bosh sahifa", href: "/" }, { label: "Katalog", href: "/katalog" }, { label: category.name }]}/>
      <header className="catalog-hero"><CategoryIcon name={category.name} iconUrl={category.iconUrl}/><div><h1>{category.name}</h1><p>{catalog.total} ta mahsulot</p></div></header>
    </Container>
    {/* Faqat haqiqiy kichik kategoriyalar: bolasi yo'q kategoriyada boshqa (va o'zi) kategoriyalarni “kichik” qilib ko'rsatmaymiz. */}
    {category.children.length > 0 && <CategoryGrid categories={category.children}/>}
    <Container><PriceFilterForm action={basePath} query={query} submitLabel="Ko‘rsatish" resetHref={basePath}/></Container>
    <Products products={catalog.data} total={catalog.total} query={query} basePath={basePath} title={`${category.name} mahsulotlari`} apiError={catalog.error}/>
    <CatalogPagination query={query} catalog={catalog} basePath={basePath}/>
  </main>;
}

export function SearchStorefront({ query, catalog, suggestions }: { query: ProductQuery; catalog: CatalogResult; suggestions: CatalogResult["data"] }) {
  return <main>
    <Container>
      <Breadcrumbs items={[{ label: "Bosh sahifa", href: "/" }, { label: "Qidiruv" }]}/>
      <header className="search-page-heading"><h1>{query.search ? `“${query.search}” bo‘yicha natijalar` : "Nimani qidiryapsiz?"}</h1><p>{query.search ? `${catalog.total} ta mahsulot topildi` : "Tepadagi qidiruv maydoniga mahsulot nomini yozing."}</p></header>
    </Container>
    {query.search && <>
      <Container><PriceFilterForm action="/qidiruv" query={query} hidden={{ q: query.search }} submitLabel="Ko‘rsatish" resetHref={catalogHref("/qidiruv", query, { minPrice: undefined, maxPrice: undefined, page: 1 })}/></Container>
      {/* Sahifa sarlavhasi qidiruv so'zini aytadi — bo'lim sarlavhasi uni takrorlamaydi. */}
      <Products products={catalog.data} total={catalog.total} query={query} basePath="/qidiruv" title="Mahsulotlar" apiError={catalog.error}/>
      <CatalogPagination query={query} catalog={catalog} basePath="/qidiruv"/>
      {!catalog.error && !catalog.data.length && suggestions.length > 0 && <Container><section className="content-section search-alternatives"><h2>Balki bular kerakdir</h2><p>So‘zni qisqaroq yoki boshqacha yozib ko‘ring — masalan, “telefon” o‘rniga “smartfon”.</p><ProductGrid products={suggestions}/></section></Container>}
    </>}
  </main>;
}
