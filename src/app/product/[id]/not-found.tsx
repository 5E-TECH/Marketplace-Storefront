import type { Metadata } from "next";
import Link from "next/link";
import { HeaderOverride } from "@/components/header/header-override";
import { CheckIcon } from "@/components/icons";
import { OpenedProductLink } from "@/components/product/opened-link";
import { ProductCard } from "@/components/product-card";
import { siteUrl } from "@/lib/seo";
import { PAY_ON_RECEIPT } from "@/lib/site";
import { productService } from "@/services/product.service";

export const metadata: Metadata = { title: "Tovar sotuvdan olingan", robots: { index: false, follow: true } };

const SHELF = 3;
const hostOf = (): string => {
  try { return new URL(siteUrl()).host; } catch { return ""; }
};

/**
 * Tovar topilmadi yoki sotuvdan olingan (sf-sayt-mahsulot mah-3): neytral, «404» raqamisiz, oddiy sarlavha qidiruv
 * bilan. BE-34 404 javobida tovarning bo‘limi yo‘q [taklif] — «… bo‘limi» o‘rniga katalog va hozir sotuvdagi tovarlar.
 */
export default async function ProductNotFound() {
  const catalog = await productService.list({ page: 1, limit: SHELF * 4 });
  const shelf = catalog.data.filter((product) => product.inStock !== false).slice(0, SHELF);
  return <main className="removed">
    <HeaderOverride variant="default"/>
    <div className="wrap">
      <h1>Bu tovar sotuvdan olingan</h1>
      <p className="removed__lead">Havola endi ishlamaydi. Katalogdagi boshqa tovarlarni ko‘ring yoki qidiruvdan foydalaning.</p>
      <OpenedProductLink host={hostOf()}/>
      <div className="removed__actions">
        <Link className="btn removed__primary" href="/katalog">Katalogni ochish</Link>
        <Link className="removed__home" href="/">Bosh sahifaga</Link>
      </div>
      {shelf.length > 0 && <section className="removed__shelf" aria-labelledby="hozir-bor">
        <h2 id="hozir-bor">Katalogda hozir bor</h2>
        <p className="removed__pay"><CheckIcon size={18}/>{PAY_ON_RECEIPT}</p>
        <div className="removed__grid">{shelf.map((product) => <ProductCard product={product} key={product.id}/>)}</div>
      </section>}
    </div>
  </main>;
}
