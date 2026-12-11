import type { Metadata } from "next";
import Link from "next/link";
import { NotFoundLink } from "@/components/not-found-link";
import { CheckIcon, ChevronRightIcon } from "@/components/icons";
import { ProductCard } from "@/components/product-card";
import { Container } from "@/components/ui";
import { siteUrl } from "@/lib/seo";
import { PAY_ON_RECEIPT } from "@/lib/site";
import { categoryService } from "@/services/category.service";
import { productService } from "@/services/product.service";
import type { CatalogCategory } from "@/types/commerce";

export const metadata: Metadata = { title: "Sahifa topilmadi", robots: { index: false, follow: true } };

/** sf-sayt-404 «Qanday ishlaydi» kartasi — mehmon buyurtmasi tartibi. */
const HOW_STEPS = ["Ism, raqam va manzilni qoldirasiz", "Qo‘ng‘iroq yoki SMS orqali tasdiqlaysiz", "SMS keladi", "Tovarni olganda to‘laysiz"];
const SHELF_SIZE = 4;

const flatten = (categories: CatalogCategory[]): { name: string; slug: string }[] =>
  categories.flatMap((category) => [{ name: category.name, slug: category.slug }, ...flatten(category.children)]);

const hostOf = (): string => {
  try { return new URL(siteUrl()).host; } catch { return ""; }
};

/**
 * Sahifa topilmadi (sf-sayt-404, M2): rangsiz, «404» raqamisiz. Olib tashlangan login, profil, buyurtma,
 * sevimli va checkout yo‘llari ham shu sahifaga tushadi (SF-04). Javonda qoldig‘i bor mahsulotlar.
 */
export default async function NotFound() {
  const [categories, catalog] = await Promise.all([categoryService.list(), productService.list({ page: 1, limit: SHELF_SIZE * 2 })]);
  // Qoldiq 0 mahsulot javonga chiqmaydi; `null` (ombor javob bermadi) — chiqadi.
  const shelf = catalog.data.filter((product) => product.inStock !== false).slice(0, SHELF_SIZE);
  return <main className="not-found-page"><Container>
    <div className="not-found-grid">
      <div className="not-found-message">
        <h1>Bu sahifa topilmadi</h1>
        <p>Havola eskirgan yoki tovar sotuvdan olingan bo‘lishi mumkin. Qidiruvdan foydalaning yoki katalogga qayting.</p>
        <NotFoundLink host={hostOf()} sections={flatten(categories.data)}/>
        <div className="not-found-actions"><Link className="not-found-primary" href="/katalog">Katalogni ochish</Link><Link className="not-found-home" href="/">Bosh sahifaga</Link></div>
      </div>
      <aside className="not-found-how"><h2>Qanday ishlaydi</h2><ol>{HOW_STEPS.map((step, index) => <li key={step}><span aria-hidden>{index + 1}</span>{step}</li>)}</ol></aside>
    </div>
    {shelf.length > 0 && <section className="not-found-shelf" aria-labelledby="not-found-shelf-title">
      <div className="not-found-shelf__head">
        <div><h2 id="not-found-shelf-title">Izlaganingiz topilmasa — bular hozir sotuvda</h2><p><CheckIcon/> {PAY_ON_RECEIPT}</p></div>
        <Link href="/katalog">Katalogdagi hamma tovarlar <ChevronRightIcon size={18}/></Link>
      </div>
      <div className="product-grid">{shelf.map((product) => <ProductCard product={product} key={product.id}/>)}</div>
    </section>}
  </Container></main>;
}
