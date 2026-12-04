import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BackButton } from "@/components/back-button";
import { ProductDetail } from "@/components/product-detail";
import { ProductCard } from "@/components/product-card";
import { Container, SectionHeader } from "@/components/ui";
import { formatPrice } from "@/lib/format";
import { categoryService, findCategoryById } from "@/services/category.service";
import { productService } from "@/services/product.service";
import { absoluteUrl, baseOpenGraph, clipDescription, jsonLd, SITE_NAME } from "@/lib/seo";
import type { Product } from "@/types/commerce";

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
  const socialDescription = clipDescription(`${product.name}${price ? ` — ${price} so‘m` : ""}. ${product.description ? `${product.description.replace(/[.\s]+$/, "")}. ` : ""}${SITE_NAME}’da onlayn buyurtma bering: O‘zbekiston bo‘ylab yetkazib beramiz, qabul qilganda to‘laysiz.`);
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

/** O'xshash mahsulotlar — BE-34 `related` (shu kategoriyadan); do'kon bo'yicha ro'yxat yo'q (SF-04). */
function SimilarProducts({ product, related, categoryHref }: { product: Product; related: Product[]; categoryHref: string }) {
  const similar = related.filter((item) => String(item.id) !== String(product.id)).slice(0, 5);
  if (!similar.length) return null;
  return <section className="content-section detail-related"><SectionHeader title="Sizga yoqishi mumkin" href={categoryHref} linkLabel={categoryHref === "/katalog" ? "Barcha mahsulotlar" : "Shu kategoriyadan"}/><div className="products-grid products-grid--related">{similar.map((item) => <ProductCard product={item} key={item.id}/>)}</div></section>;
}

export default async function ProductPage({ params }: Props) {
  const id = (await params).id;
  const details = await getProduct(id);
  if (!details) notFound();
  const { product, related } = details;
  // Kategoriyalar layout bilan bir so'rovda keshlangan — qo'shimcha chaqiruv yo'q.
  const categories = await categoryService.list();
  const category = product.categoryInfo ? findCategoryById(categories.data, product.categoryInfo.id) : undefined;
  const categoryHref = category ? `/katalog/${encodeURIComponent(category.slug)}` : "/katalog";
  const categoryName = product.categoryInfo?.name ?? product.category;
  const productUrl = absoluteUrl(`/product/${encodeURIComponent(String(product.id))}`);
  const hasPhoto = product.image !== "/placeholder-product.svg";
  const structuredData = [{
    "@context": "https://schema.org", "@type": "Product", name: product.name, url: productUrl,
    ...(product.description ? { description: product.description } : {}),
    ...(hasPhoto ? { image: (product.images.length ? product.images : [product.image]).map(absoluteUrl) } : {}),
    sku: String(product.id),
    category: categoryName,
    ...(product.price > 0 ? { offers: { "@type": "Offer", url: productUrl, priceCurrency: "UZS", price: product.price, availability: `https://schema.org/${product.inStock === false ? "OutOfStock" : "InStock"}`, itemCondition: "https://schema.org/NewCondition" } } : {}),
  }, {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Bosh sahifa", item: absoluteUrl("/") },
      ...(category ? [{ "@type": "ListItem", position: 2, name: categoryName, item: absoluteUrl(categoryHref) }] : []),
      { "@type": "ListItem", position: category ? 3 : 2, name: product.name, item: productUrl },
    ],
  }];
  return <main><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}/><Container><div className="detail-navigation"><BackButton/><nav className="breadcrumbs" aria-label="Sahifa yo‘li"><Link href="/">Bosh sahifa</Link><span>/</span><Link href={categoryHref}>{categoryName || "Katalog"}</Link><span>/</span><b>{product.name}</b></nav></div><ProductDetail product={product}/><SimilarProducts product={product} related={related} categoryHref={categoryHref}/></Container></main>;
}
