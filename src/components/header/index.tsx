"use client";

import { ChevronDown, Grid2X2, Menu, ShoppingCart, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { useCart } from "@/providers/cart-provider";
import type { CatalogCategory } from "@/types/commerce";
import { CategoryIcon } from "../category-icon";
import { Container } from "../ui";
import { CatalogOverlay } from "./catalog-overlay";
import { HeaderSearch } from "./header-search";

// S2 sarlavhasi: 5 ta kategoriya chipi (sf-karkas), qolgani «Barchasi» da.
const STRIP_LIMIT = 5;
const badge = (count: number) => count > 99 ? "99+" : String(count);

/** Logotip: brend belgisi (favicon bilan bir xil "e") va so'z belgisi. */
export function Logo({ className = "" }: { className?: string }) {
  return <Link className={`logo ${className}`.trim()} href="/" aria-label="Elchi Market bosh sahifa"><i className="logo-mark" aria-hidden>e</i><span>elchi</span><b>market</b></Link>;
}

export function Header({ categories }: { categories: CatalogCategory[] }) {
  const [catalogOpen, setCatalogOpen] = useState(false);
  const cart = useCart();
  // Backend javob bermasa savat bo'sh emas, noma'lum: xaridor mahsulotlari yo'qolgan deb o'ylamasin.
  const cartUnavailable = Boolean(cart.error) && !cart.items.length && !cart.loading;
  const closeCatalog = useCallback(() => setCatalogOpen(false), []);

  return <header className="header">
    <Container className="nav-wrap">
      <button className="icon-button menu-button" type="button" aria-label={catalogOpen ? "Katalogni yopish" : "Katalogni ochish"} onClick={() => setCatalogOpen((value) => !value)} aria-expanded={catalogOpen} aria-controls="catalog-menu">{catalogOpen ? <X/> : <Menu/>}</button>
      <Logo/>
      <button className={`catalog-button${catalogOpen ? " is-open" : ""}`} type="button" onClick={() => setCatalogOpen((value) => !value)} aria-expanded={catalogOpen} aria-controls="catalog-menu">{catalogOpen ? <X/> : <Grid2X2/>}{catalogOpen ? "Yopish" : "Katalog"}</button>
      <HeaderSearch/>
      <div className="header-actions">
        <Link className="header-nav-action header-cart" href="/cart" aria-label={cartUnavailable ? "Savatni yuklab bo‘lmadi" : cart.quantity ? `Savat: ${cart.quantity} ta tovar` : "Savat"} aria-busy={cart.loading || undefined}><i><ShoppingCart/>{cartUnavailable ? <span className="is-warning" aria-hidden>!</span> : cart.quantity > 0 && <span>{badge(cart.quantity)}</span>}</i><b>Savat</b></Link>
      </div>
    </Container>
    <nav className="category-strip" aria-label="Kategoriyalar"><Container>
      {categories.slice(0, STRIP_LIMIT).map((category) => <Link href={`/katalog/${encodeURIComponent(category.slug)}`} onClick={closeCatalog} key={category.id}><CategoryIcon name={category.name} iconUrl={category.iconUrl}/>{category.name}</Link>)}
      <button type="button" className={catalogOpen ? "active" : ""} onClick={() => setCatalogOpen((value) => !value)} aria-expanded={catalogOpen} aria-controls="catalog-menu">Barchasi <ChevronDown/></button>
    </Container></nav>
    <CatalogOverlay categories={categories} open={catalogOpen} onClose={closeCatalog}/>
  </header>;
}
