import Link from "next/link";
import { Banknote, PhoneCall, Truck } from "lucide-react";
import type { CatalogCategory } from "@/types/commerce";
import { Container } from "./ui";

const FOOTER_CATEGORIES = 6;

/** Footer: asosiy bo'limlar va mashhur kategoriyalar — har sahifadan kategoriyalarga ichki havola. Akkaunt bo'limi yo'q — kirish olib tashlangan (SF-04). */
export function Footer({ categories = [] }: { categories?: CatalogCategory[] }) {
  const year = new Date().getUTCFullYear();
  return <footer className="site-footer">
    <Container className="footer-grid">
      <div className="footer-brand">
        <Link className="logo logo--footer" href="/" aria-label="Elchi Market bosh sahifa"><i className="logo-mark" aria-hidden>e</i><span>elchi</span><b>market</b></Link>
        <p>O‘zbekiston bo‘ylab yetkazib beriladigan tovarlar. Operator qo‘ng‘iroq qilib tasdiqlaydi, posilkani Elchi Pochta olib boradi.</p>
        <ul className="footer-perks">
          <li><Truck aria-hidden/> O‘zbekiston bo‘ylab yetkazish</li>
          <li><Banknote aria-hidden/> Qabul qilganda to‘lash</li>
          <li><PhoneCall aria-hidden/> Operator buyurtmani tasdiqlaydi</li>
        </ul>
      </div>
      <nav aria-label="Xaridorlar uchun"><b>Xaridorlar uchun</b><Link href="/cart">Savat</Link><Link href="/katalog">Katalog</Link><Link href="/qidiruv">Mahsulot qidirish</Link></nav>
      <nav aria-label="Katalog"><b>Katalog</b>{categories.slice(0, FOOTER_CATEGORIES).map((category) => <Link href={`/katalog/${encodeURIComponent(category.slug)}`} key={category.id}>{category.name}</Link>)}<Link href="/katalog">Barcha kategoriyalar</Link></nav>
    </Container>
    <Container><div className="copyright"><span>© {year} Elchi Market. Barcha huquqlar himoyalangan.</span><span>Tovarni olganingizda to‘laysiz</span></div></Container>
  </footer>;
}
