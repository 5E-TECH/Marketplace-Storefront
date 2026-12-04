"use client";

import { Minus, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useAsyncAction } from "@/hooks/use-async-action";
import { formatPrice } from "@/lib/format";
import { getSafeImageSrc } from "@/lib/product-storage";
import { useCartActions } from "@/providers/cart-provider";
import type { Product } from "@/types/commerce";

/** BE-34 bitta qatorda 1 000 donagacha qabul qiladi. */
const MAX_QUANTITY = 1000;

/**
 * Javon kartasi (sf-sayt-404, S2): rasm, narx, nom, yetkazish narxi va «Savatga» — savatda bo‘lsa yashil stepper.
 * Faqat qoldig‘i bor mahsulot uchun (javon `inStock === false` ni chiqarmaydi).
 */
export function ShelfProductCard({ product }: { product: Product }) {
  const cart = useCartActions();
  const { pending, run } = useAsyncAction();
  const cartItem = cart.items.find((item) => String(item.productId) === String(product.id));
  const href = `/product/${encodeURIComponent(String(product.id))}`;
  return <article className="shelf-card" data-product-id={product.id}>
    <Link className="shelf-card__link" href={href} prefetch={false}>
      <span className="shelf-card__image"><Image src={getSafeImageSrc(product.image)} alt={product.name} fill sizes="(max-width: 720px) 46vw, (max-width: 960px) 30vw, 300px"/></span>
      <span className="shelf-card__price">{formatPrice(product.price)} so‘m</span>
      <span className="shelf-card__name">{product.name}</span>
    </Link>
    {product.deliveryToCenter !== undefined && <span className="shelf-card__delivery">+ {formatPrice(product.deliveryToCenter)} so‘m yetkazish markazgacha</span>}
    <div className="shelf-card__action">
      {cartItem
        ? <div className="shelf-card__stepper" role="group" aria-label={`${product.name}: savatda ${cartItem.quantity} ta`}>
            <button type="button" aria-label="Kamaytirish" disabled={pending} onClick={() => { if (cartItem.quantity === 1) void run(() => cart.remove(cartItem.id)); else void cart.update(cartItem.id, cartItem.quantity - 1); }}><Minus aria-hidden/></button>
            <b>{cartItem.quantity}</b>
            <button type="button" aria-label="Ko‘paytirish" disabled={cartItem.quantity >= MAX_QUANTITY} onClick={() => { void cart.update(cartItem.id, cartItem.quantity + 1); }}><Plus aria-hidden/></button>
          </div>
        : <button className="shelf-card__add" type="button" aria-label={`${product.name}ni savatga qo‘shish`} disabled={pending || !cart.ready} onClick={() => void run(() => cart.add({ product, quantity: 1 }))}><Plus aria-hidden/><span>Savatga</span></button>}
    </div>
  </article>;
}
