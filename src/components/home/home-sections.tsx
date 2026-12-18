import Link from "next/link";
import { HOW_STEPS, ONE_PARCEL, TRUST_HOME, TRUST_SHORT } from "@/lib/site";
import type { CatalogCategory, HomeCollection, Product } from "@/types/commerce";
import { CategoryIcon } from "../category-icon";
import { ChevronRightIcon } from "../icons";
import { ProductCard } from "../product-card";
import { TrustIconView } from "../trust";

const TILES = 5;
/** Planshetda to‘r 3 ustun: oxirgi qatorda 2 ta qolsa ikkinchisi ikki ustun (S2-bosh.planshet, katalogdagidek). */
const TABLET_COLUMNS = 3;

/** Rasmli kategoriyalar (S2-bosh): kategoriya rasmi API da yo‘q [taklif, BE-34 savol 1] — `iconUrl` yoki nom bo‘yicha belgi. */
export function CategoryTiles({ categories }: { categories: CatalogCategory[] }) {
  if (!categories.length) return null;
  return <nav className="home-tiles" aria-label="Kategoriyalar">
    {categories.slice(0, TILES).map((category) => <Link href={`/katalog/${encodeURIComponent(category.slug)}`} key={category.id}>
      <span className="home-tiles__image"><CategoryIcon name={category.name} iconUrl={category.iconUrl}/></span>
      <span className="home-tiles__name">{category.name}</span>
    </Link>)}
  </nav>;
}

/** Ishonch tasmasi (S2-bosh): to‘lov va bitta posilka. */
export function TrustStrip() {
  return <div className="home-strip"><p className="wrap">{TRUST_SHORT[0].text}. {ONE_PARCEL}.</p></div>;
}

/** «Yangi kelganlar» — sahifa sarlavhasi (h1), 8 ta tovar va «Hammasini ko‘rish». */
export function NewArrivals({ products, failed }: { products: Product[]; failed: boolean }) {
  return <section className="home-new" aria-labelledby="home-new-title">
    <h1 id="home-new-title">Yangi kelganlar</h1>
    {products.length > 0
      ? <div className="product-grid">{products.map((product, index) => <ProductCard product={product} key={product.id} priority={index < 4}
          className={index === products.length - 1 && products.length % TABLET_COLUMNS === 2 ? "home-new__wide" : undefined}/>)}</div>
      : <p className="home-new__empty">{failed ? "Tovarlarni hozir yuklab bo‘lmadi. Birozdan keyin sahifani yangilang." : "Hozircha sotuvda tovar yo‘q."}</p>}
    <Link className="btn btn--secondary home-new__all" href="/katalog">Hammasini ko‘rish</Link>
  </section>;
}

/** «Yetkazish va to‘lov» bloki (S2-bosh, bosh-4): to‘lov — yashil belgi, qolgani kulrang. */
export function HomeFacts() {
  return <section className="home-facts" aria-label="Yetkazish va to‘lov">
    {TRUST_HOME.map((fact) => <p key={fact.icon}><TrustIconView icon={fact.icon} size={22}/><span>{fact.text}</span></p>)}
  </section>;
}

/** To‘plam: chapda nom, soni va «Hammasini ko‘rish», o‘ngda 4 tovar (telefonda suriladi). */
export function HomeCollectionBlock({ collection }: { collection: HomeCollection }) {
  const count = `${collection.total} tovar`;
  return <section className="home-set" aria-labelledby={`home-set-${collection.id}`}>
    <div className="home-set__head">
      <span><h2 id={`home-set-${collection.id}`}>{collection.title}</h2><span className="home-set__count">{count}</span></span>
      <Link className="home-set__more" href={collection.href}>Hammasini ko‘rish<ChevronRightIcon size={18}/></Link>
      <Link className="btn btn--secondary home-set__all" href={collection.href}>Hammasini ko‘rish</Link>
    </div>
    <div className="home-set__items">{collection.products.map((product) => <ProductCard product={product} key={product.id} compact/>)}</div>
  </section>;
}

/** «Qanday ishlaydi» — mehmon buyurtmasi tartibi (S2-bosh). */
export function HowItWorks() {
  return <section className="home-how" aria-labelledby="home-how-title">
    <h2 id="home-how-title">Qanday ishlaydi</h2>
    <ol>{HOW_STEPS.map((step, index) => <li key={step}><span>{index + 1}</span><span>{step}</span></li>)}</ol>
  </section>;
}
