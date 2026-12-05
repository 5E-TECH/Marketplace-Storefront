import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ChevronRightIcon } from "@/components/icons";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductPageProvider, ProductShelf } from "@/components/product/product-page-context";
import { ProductPurchase } from "@/components/product/product-purchase";
import { DeliveryInfo, ProductAbout, ProductFaq } from "@/components/product/product-sections";
import { formatPrice } from "@/lib/format";
import { PICK_POOL, pickOthers, pickShelf, pickUpsell } from "@/lib/product-picks";
import { categoryService, findCategoryById } from "@/services/category.service";
import { productService } from "@/services/product.service";
import { absoluteUrl, baseOpenGraph, clipDescription, jsonLd, SITE_NAME } from "@/lib/seo";

type Props = { params: Promise<{ id: string }> };

// Backend faqat raqamli ID qabul qiladi; boshqasiga 400 qaytarib xato sahifasini chiqarmasin.
const validId = (id: string) => /^\d+$/.test(id);
// Metadata va sahifa bitta so'rov ichida bir marta oladi.
const getProduct = cache(async (id: string) => validId(id) ? productService.getById(id) : null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = (await params).id;
  const details = await getProduct(id);
  // Sahifa tanasida chaqirilgan notFound() oqim boshlangach ishlaydi va status 200 qoladi.
  if (!details) notFound();
  const { product } = details;
  const price = product.price > 0 ? formatPrice(product.price) : "";
  const about = product.description.replace(/\s*\n\s*/g, ". ").replace(/[.\s]+$/, "");
  const socialDescription = clipDescription(`${product.name}${price ? ` — ${price} so‘m` : ""}. ${about ? `${about}. ` : ""}${SITE_NAME}’da onlayn buyurtma bering: O‘zbekiston bo‘ylab yetkazib beramiz, qabul qilganda to‘laysiz.`);
  const canonical = `/product/${encodeURIComponent(String(product.id))}`;
  const usesDefaultImage = product.image === "/placeholder-product.svg";
  const socialImage = usesDefaultImage ? "/og-default.png" : product.image;
  const openGraphImage = usesDefaultImage
    ? { url: socialImage, width: 1200, height: 630, alt: product.name }
    : { url: socialImage, alt: product.name };
  // Qidiruvda ko'p so'raladigan "narxi" so'zi va narx sarlavhada: natijalar orasida ajralib turadi.
  const title = price ? `${product.name} — narxi ${price} so‘m` : product.name;
  return { title, description: socialDescription, alternates: { canonical }, openGraph: { ...baseOpenGraph, title: product.name, description: socialDescription, url: canonical, images: [openGraphImage] }, twitter: { card: "summary_large_image", title: product.name, description: socialDescription, images: [socialImage] } };
}

/**
 * Mahsulot sahifasi (S2-mahsulot, sf-sayt-mahsulot holatlari): rasm va video, xarid bloki, afzalliklar va xususiyatlar,
 * «Yetkazish va to‘lov», «Savollar va javoblar», «Shu bo‘limdan». Sotuvchi kartasi, yo‘l satri va reyting yo‘q.
 */
export default async function ProductPage({ params }: Props) {
  const id = (await params).id;
  const details = await getProduct(id);
  if (!details) notFound();
  const { product, related } = details;
  // Kategoriyalar layout bilan bir so'rovda keshlangan — qo'shimcha chaqiruv yo'q.
  const [categories, pool] = await Promise.all([categoryService.list(), productService.list({ page: 1, limit: PICK_POOL })]);
  const category = product.categoryInfo ? findCategoryById(categories.data, product.categoryInfo.id) : undefined;
  const categoryHref = category ? `/katalog/${encodeURIComponent(category.slug)}` : "/katalog";
  const categoryName = product.categoryInfo?.name ?? product.category;
  const productUrl = absoluteUrl(`/product/${encodeURIComponent(String(product.id))}`);
  const out = product.inStock === false;
  const shelf = pickShelf(product, related);
  const hasPhoto = product.image !== "/placeholder-product.svg";
  const structuredData = [{
    "@context": "https://schema.org", "@type": "Product", name: product.name, url: productUrl,
    ...(product.description ? { description: product.description } : {}),
    ...(hasPhoto ? { image: (product.images.length ? product.images : [product.image]).map(absoluteUrl) } : {}),
    sku: String(product.id),
    category: categoryName,
    ...(product.price > 0 ? { offers: { "@type": "Offer", url: productUrl, priceCurrency: "UZS", price: product.price, availability: `https://schema.org/${out ? "OutOfStock" : "InStock"}`, itemCondition: "https://schema.org/NewCondition" } } : {}),
  }, {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Bosh sahifa", item: absoluteUrl("/") },
      ...(category ? [{ "@type": "ListItem", position: 2, name: categoryName, item: absoluteUrl(categoryHref) }] : []),
      { "@type": "ListItem", position: category ? 3 : 2, name: product.name, item: productUrl },
    ],
  }];

  return <main className={`pdp-page${out ? " pdp-page--out" : ""}`} data-product-id={product.id}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}/>
    <ProductPageProvider productId={product.id}>
      <div className="wrap pdp">
        <div className="pdp__media"><ProductGallery name={product.name} images={product.images} videoUrl={product.videoUrl} muted={out}/></div>
        <div className="pdp__side">
          <ProductPurchase product={product} url={productUrl} upsell={out ? [] : pickUpsell(product, pool.data)} others={out ? pickOthers(product, pool.data) : []} otherHref={categoryHref}/>
          <DeliveryInfo product={product}/>
        </div>
        <ProductAbout product={product}/>
      </div>
      <div className="wrap pdp-more">
        <ProductFaq product={product}/>
        {shelf.length > 0 && <section className="pdp-shelf" aria-labelledby="shu-bolim">
          <div className="pdp-shelf__head">
            <h2 id="shu-bolim">Shu bo‘limdan</h2>
            <Link href={categoryHref} aria-label={`Hammasini ko‘rish: ${categoryName}`}>Hammasini ko‘rish<ChevronRightIcon size={18}/></Link>
          </div>
          <ProductShelf products={shelf} className="pdp-shelf__list"/>
        </section>}
      </div>
    </ProductPageProvider>
  </main>;
}
