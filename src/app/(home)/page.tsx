import type { Metadata } from "next";
import { CategoryTiles, HomeCollectionBlock, HomeFacts, NewArrivals, TrustStrip } from "@/components/home/home-sections";
import { HomeBanner } from "@/components/home/home-banner";
import { RecentAndHow } from "@/components/home/recently-viewed";
import { absoluteUrl, baseOpenGraph, defaultOpenGraphImages, jsonLd, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, siteUrl } from "@/lib/seo";
import { bannerService } from "@/services/banner.service";
import { categoryService } from "@/services/category.service";
import { homeService } from "@/services/home.service";
import { productService } from "@/services/product.service";

const NEW_ARRIVALS = 8;

export const metadata: Metadata = {
  title: { absolute: SITE_TITLE },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { ...baseOpenGraph, title: SITE_TITLE, description: SITE_DESCRIPTION, url: "/", images: defaultOpenGraphImages },
};

const organizationLd = [
  { "@context": "https://schema.org", "@type": "Organization", name: SITE_NAME, url: siteUrl(), logo: absoluteUrl("/icon.png"), description: SITE_DESCRIPTION, areaServed: { "@type": "Country", name: "O‘zbekiston" } },
  { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: siteUrl(), inLanguage: "uz", potentialAction: { "@type": "SearchAction", target: `${siteUrl()}/qidiruv?q={search_term_string}`, "query-input": "required name=search_term_string" } },
];

/**
 * Bosh sahifa (S2-bosh): takliflar banneri, rasmli kategoriyalar, ishonch tasmasi, «Yangi kelganlar» (8 ta),
 * yetkazish va to‘lov bloki, to‘plamlar, «Yaqinda ko‘rganlaringiz» va «Qanday ishlaydi».
 * Ro‘yxat sahifalanmaydi — «Hammasini ko‘rish» katalogga olib boradi.
 */
export default async function Home() {
  const [categories, banners, arrivals] = await Promise.all([
    categoryService.list(),
    bannerService.list(),
    productService.list({ sort: "createdAt:desc", page: 1, limit: NEW_ARRIVALS }),
  ]);
  const [slides, collections] = await Promise.all([homeService.slides(banners.data, categories.data), homeService.collections(categories.data)]);
  return <main className="home-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(organizationLd) }}/>
    <div className="wrap home-top">
      <HomeBanner slides={slides}/>
      <CategoryTiles categories={categories.data}/>
    </div>
    <TrustStrip/>
    <div className="wrap home-body">
      <NewArrivals products={arrivals.data} failed={Boolean(arrivals.error)}/>
      <HomeFacts/>
      {collections.map((collection) => <HomeCollectionBlock collection={collection} key={collection.id}/>)}
      <RecentAndHow/>
    </div>
  </main>;
}
