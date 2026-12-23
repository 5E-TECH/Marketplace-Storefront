"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { formatPrice } from "@/lib/format";
import { LEGAL_LINKS } from "@/lib/site";
import { useCart } from "@/providers/cart-provider";
import { ChevronRightIcon } from "./icons";

/**
 * Savat paneli o‘z sahifasi bor joylarda chiqmaydi: savat, rasmiylashtirish va mahsulot (o‘z xarid paneli bor); huquqiy
 * sahifalarda ham yo‘q (sf-sayt-oferta, -maxfiylik, -qaytarish — savatda tovar bo‘lsa ham).
 */
const HIDDEN = (pathname: string) => pathname === "/cart" || pathname.startsWith("/buyurtma") || pathname.startsWith("/product/") || LEGAL_LINKS.some((link) => link.href === pathname)
  // SF-14: SMS havolasi sahifalari — o‘z tugmasi bor (taklif) yoki xaridga aloqasi yo‘q (obunadan chiqish).
  || pathname.startsWith("/taklif/") || pathname.startsWith("/obunadan-chiqish/");

/**
 * Pastki savat paneli (S2-bosh, S2-katalog): «Savatda N ta · + yetkazish», jami tovar summasi va «Buyurtma ›».
 * Kompyuterda o‘ngda summa va 282 × 52 tugma; planshet va telefonda butun panel bitta to‘q sariq tugma.
 * Savat bo‘sh bo‘lsa chiqmaydi.
 */
export function CartBar() {
  const pathname = usePathname() || "/";
  const { quantity, subtotal, ready } = useCart();
  if (!ready || quantity < 1 || HIDDEN(pathname)) return null;
  return <div className="cart-bar">
    <div className="wrap cart-bar__inner">
      <Link className="cart-bar__link" href="/cart" data-testid="cart-bar">
        <span className="cart-bar__sum">
          <span className="cart-bar__count">Savatda {quantity} ta · + yetkazish</span>
          <b>{formatPrice(subtotal)} so‘m</b>
        </span>
        <span className="cart-bar__cta"><span>Buyurtma</span><ChevronRightIcon size={18}/></span>
      </Link>
    </div>
  </div>;
}
