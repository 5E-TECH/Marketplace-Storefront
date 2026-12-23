"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useState } from "react";
import { useCart } from "@/providers/cart-provider";
import type { CatalogCategory } from "@/types/commerce";
import { BoxIcon, CartIcon, ChevronLeftIcon, SearchIcon } from "../icons";
import { CatalogMenu } from "./catalog-menu";
import { useHeaderOverride } from "./header-override";
import { HeaderSearch } from "./header-search";
import { Logo } from "./brand";

/** Sarlavhadagi kategoriya chiplari (sf-karkas: 5 ta). */
const CHIPS = 5;

/**
 * Sarlavha turi sahifa bo‘yicha (sf-karkas, M2):
 * - `default` — «Katalog», qidiruv, «Savat»; bosh sahifadan boshqa joyda pastida kategoriya chiplari;
 * - `catalog` — katalog va bo‘lim: «Katalog» havolasi yo‘q, telefonda qidiruv belgi bilan (S2-katalog);
 * - `search` — qidiruv natijalari: «Katalog», qidiruv maydoni doim ochiq, chiplar faqat kompyuterda (sf-sayt-qidiruv);
 * - `product` — mahsulot: qidiruvsiz, savat belgi bilan;
 * - `checkout` — rasmiylashtirish: faqat brend va «Savatga qaytish» (sf-sayt-rasmiylashtirish).
 */
type Variant = "default" | "catalog" | "search" | "product" | "checkout";
/** sf-sayt-* taxtalarida sarlavha ostida chiziq bor (savat, qidiruv, huquqiy sahifalar, mijoz kabineti); S2-* da yo‘q. */
const LINED = new Set(["/cart", "/qidiruv", "/oferta", "/maxfiylik", "/qaytarish", "/kirish", "/profil", "/obuna"]);
/** SF-14: SMS havolasi sahifalari (obunadan chiqish, shaxsiy taklif) — SMS tasdiq havolasi kabi: chiziq bor, chiplar yo‘q. */
export const isSmsLinkPath = (pathname: string) => pathname.startsWith("/obunadan-chiqish/") || pathname.startsWith("/taklif/");
export const headerLined = (pathname: string) => LINED.has(pathname) || pathname.startsWith("/buyurtma") || isSmsLinkPath(pathname);
/** Mijoz kabineti sahifalari: «Buyurtmalarim» joriy sahifa sifatida belgilanadi. */
export const isCabinetPath = (pathname: string) => pathname === "/kirish" || pathname === "/profil" || pathname === "/buyurtmalarim" || pathname.startsWith("/buyurtmalarim/");

export const headerVariant = (pathname: string): Variant => {
  if (pathname === "/buyurtma") return "checkout";
  if (pathname.startsWith("/product/")) return "product";
  if (pathname === "/qidiruv") return "search";
  if (pathname === "/katalog" || pathname.startsWith("/katalog/")) return "catalog";
  return "default";
};

export function Header({ categories }: { categories: CatalogCategory[] }) {
  const pathname = usePathname() || "/";
  const forced = useHeaderOverride();
  const variant = forced ?? headerVariant(pathname);
  const cart = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  // Telefonda katalog sarlavhasidagi qidiruv belgisi maydonni ochadi (sf-karkas.mobil «Qidiruv belgi bilan»).
  const [searchOpen, setSearchOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const lined = headerLined(pathname) ? " site-header--line" : "";
  // Savat va rasmiylashtirish telefon va planshetda o‘z sarlavhasi bilan («Orqaga», sahifa nomi — sf-sayt-*.mobil/.planshet).
  const own = !forced && (pathname === "/cart" || pathname === "/buyurtma") ? " site-header--own-top" : "";
  if (variant === "checkout") return <header className={`site-header site-header--checkout${lined}${own}`}>
    <div className="wrap site-header__bar"><Logo/><Link className="site-header__back" href="/cart"><ChevronLeftIcon/><span>Savatga qaytish</span></Link></div>
  </header>;

  // Savat bo‘sh bo‘lsa son ko‘rinmaydi, bitta tovar qo‘shilsa darhol chiqadi (sf-karkas, SAYT-1).
  const count = cart.quantity;
  // mah-3 (sotuvdan olingan tovar): qidiruv bor, kategoriya chiplari yo‘q; SMS tasdiq havolasi sahifasida ham yo‘q (sq-5 … sq-9).
  // `/kirish` sahifasida ham chiplar yo‘q — mijoz kod kiritishdan chalg‘imasin.
  const chips = !forced && ((variant === "default" && pathname !== "/" && pathname !== "/kirish" && !pathname.startsWith("/buyurtma/tasdiq/") && !isSmsLinkPath(pathname)) || variant === "search");
  const cabinet = !forced && isCabinetPath(pathname);
  return <header className={`site-header site-header--${variant}${lined}${own}${searchOpen ? " is-search-open" : ""}`}>
    <div className="wrap site-header__bar">
      <Logo/>
      {variant !== "catalog" && <CatalogMenu categories={categories} open={menuOpen} onToggle={() => setMenuOpen((value) => !value)} onClose={closeMenu} cartCount={count} currentPath={pathname}/>}
      {variant !== "product" && <HeaderSearch categories={categories}/>}
      {variant === "catalog" && <button className="site-header__search-toggle" type="button" aria-label="Qidiruv" aria-expanded={searchOpen} onClick={() => setSearchOpen((value) => !value)}><SearchIcon size={22}/></button>}
      {/* «Buyurtmalarim» savat yonida (sf-karkas, 2-bosqich): kompyuterda matn, planshetda belgi, telefonda menyu ichida. */}
      <Link className="site-header__orders" href="/buyurtmalarim" aria-label="Buyurtmalarim" aria-current={cabinet ? "page" : undefined}>
        <BoxIcon/><span>Buyurtmalarim</span>
      </Link>
      <Link className="site-header__cart" href="/cart" aria-label={count ? `Savat: ${count} ta tovar` : "Savat"}>
        {variant === "product" && <CartIcon/>}<span>Savat</span>{count > 0 && <b className="count-badge">{count > 99 ? "99+" : count}</b>}
      </Link>
    </div>
    {chips && categories.length > 0 && <nav className="wrap site-header__chips" aria-label="Kategoriyalar">
      {categories.slice(0, CHIPS).map((category) => <Link className="chip" href={`/katalog/${encodeURIComponent(category.slug)}`} key={category.id}>{category.name}</Link>)}
    </nav>}
  </header>;
}
