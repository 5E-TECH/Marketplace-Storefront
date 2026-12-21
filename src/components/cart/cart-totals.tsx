"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { useAsyncAction } from "@/hooks/use-async-action";
import { checkoutHref } from "@/lib/checkout-link";
import { orderTotals, type CartSummary } from "@/lib/cart-view";
import { formatPrice } from "@/lib/format";
import { PAY_ON_RECEIPT } from "@/lib/site";
import { useCartActions } from "@/providers/cart-provider";
import { CheckIcon } from "../icons";

export const som = (value: number) => `${formatPrice(value)} so‘m`;
export const deliveryPrice = (value: number) => value === 0 ? "bepul" : som(value);

/**
 * Hisob (sf-sayt-savat): tovarlar, markazgacha yetkazish, «Jami», eshikkacha narxi, to‘lov va «Buyurtma berish».
 * Kompyuterda o‘ng ustunda «Hisob» sarlavhali yopishqoq blok, planshet va telefonda ro‘yxat ostida.
 * «Vaqtincha yo‘q» tovarlar «Buyurtma berish» bosilganda savatdan olinadi, qolgani rasmiylashtirishga o‘tadi (savat-2).
 */
export function CartTotals({ summary }: { summary: CartSummary }) {
  const router = useRouter();
  const cart = useCartActions();
  const { pending, run } = useAsyncAction();
  const { delivery, subtotal, quantity } = summary;
  // «Jami» — markazgacha; «Eshikkacha bo‘lsa» — o‘sha hisobning eshikkacha turi (rasmiylashtirish va «rahmat» bilan bitta).
  const center = orderTotals(summary, "markaz");
  const door = orderTotals(summary, "eshik");
  const empty = summary.available.length === 0;
  const href = checkoutHref();

  const order = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!summary.out.length && !pending) return;
    event.preventDefault();
    if (pending) return;
    void run(async () => {
      for (const line of summary.out) if (!await cart.remove(line.item.id)) return;
      router.push(href);
    });
  };

  return <div className="cart-totals">
    <h2 className="cart-totals__title">Hisob</h2>
    <div className="cart-totals__body">
      <p className="cart-totals__row"><span>Tovarlar, {quantity} ta</span><b>{som(subtotal)}</b></p>
      <p className="cart-totals__row">
        <span>{delivery ? "Yetkazish, markazgacha" : "Yetkazish"}</span>
        <b>{delivery ? deliveryPrice(delivery.center) : "og‘irlikka qarab"}</b>
      </p>
      <p className="cart-totals__total" aria-live="polite">Jami {som(center.total)}</p>
      {delivery && !empty && <p className="cart-totals__alt">Eshikkacha bo‘lsa — {som(door.total)}</p>}
      <p className="cart-totals__pay"><CheckIcon size={20} width={2.2}/>{PAY_ON_RECEIPT}</p>
      {empty
        ? <button className="btn btn--primary btn--block cart-totals__order" type="button" disabled>Buyurtma berish</button>
        : <Link className="btn btn--primary btn--block cart-totals__order" href={href} aria-busy={pending || undefined} onClick={order}>Buyurtma berish</Link>}
      <p className="cart-totals__next">{empty ? "Savatdagi tovarlar hozir sotuvda emas — katalogdan boshqasini tanlang." : "Keyingi qadam: ism, raqam va manzil."}</p>
    </div>
  </div>;
}
