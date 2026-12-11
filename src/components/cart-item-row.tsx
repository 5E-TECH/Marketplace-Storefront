"use client";

import { Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useAsyncAction } from "@/hooks/use-async-action";
import { formatPrice } from "@/lib/format";
import { getSafeImageSrc } from "@/lib/product-storage";
import type { CartItem } from "@/types/commerce";
import { Price, QuantityStepper } from "./ui";

/** BE-34 bitta qatorda 1 000 donagacha qabul qiladi. */
const MAX_QUANTITY = 1000;

type Props = { item: CartItem; onUpdate: (id: string, quantity: number) => Promise<void>; onRemove: (id: string) => Promise<void> };

export function CartItemRow({ item, onUpdate, onRemove }: Props) {
  const { pending, run } = useAsyncAction();
  const href = `/product/${encodeURIComponent(String(item.productId))}`;
  return <article className="cart-page-item" data-testid="cart-item" data-product-id={item.productId}>
    <Link className="cart-item-image" href={href} prefetch={false}><Image src={getSafeImageSrc(item.image)} alt={item.name} fill sizes="(max-width: 720px) 92px, 130px"/></Link>
    <div className="cart-item-details">
      <Link href={href} prefetch={false}><h2>{item.name}</h2></Link>
      <small>{formatPrice(item.unitPrice)} so‘m / dona</small>
      <div className="cart-row-actions">
        <QuantityStepper value={item.quantity} decreaseAction="remove" max={MAX_QUANTITY} disabled={pending}
          // Miqdor optimistik va debounce bilan yangilanadi — tez bosishlar yo'qolmasligi uchun tugma bloklanmaydi.
          onDecrease={() => { if (item.quantity === 1) void run(() => onRemove(item.id)); else void onUpdate(item.id, item.quantity - 1); }}
          onIncrease={() => { void onUpdate(item.id, item.quantity + 1); }}/>
        <button type="button" disabled={pending} onClick={() => void run(() => onRemove(item.id))} aria-label={`${item.name} — o‘chirish`}><Trash2/> <span>O‘chirish</span></button>
      </div>
    </div>
    <div className="cart-page-price"><Price value={item.unitPrice * item.quantity}/></div>
  </article>;
}
