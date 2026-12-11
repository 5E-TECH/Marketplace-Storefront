"use client";

import { useAsyncAction } from "@/hooks/use-async-action";
import { useCartActions } from "@/providers/cart-provider";
import type { CartItem } from "@/types/commerce";
import { MinusIcon, PlusIcon } from "../icons";
import { MAX_QUANTITY } from "../product-card";

/**
 * Savat qatorining yashil «− 1 +» tugmasi (S2-mahsulot «Yana qo‘shasizmi?», mini-savat, pastki panel). Miqdor
 * optimistik va debounce bilan saqlanadi; 1 da «−» qatorni savatdan olib tashlaydi.
 */
export function LineStepper({ line, className = "" }: { line: CartItem; className?: string }) {
  const cart = useCartActions();
  const { pending, run } = useAsyncAction();
  return <div className={`stepper stepper--line ${className}`.trim()} role="group" aria-label={`${line.name}: savatda ${line.quantity} ta`}>
    <button type="button" aria-label={line.quantity === 1 ? `${line.name}: savatdan olib tashlash` : `${line.name}: bittaga kamaytirish`} disabled={pending}
      onClick={() => { if (line.quantity === 1) void run(() => cart.remove(line.id)); else void cart.update(line.id, line.quantity - 1); }}><MinusIcon/></button>
    <b aria-live="polite">{line.quantity}</b>
    <button type="button" aria-label={`${line.name}: bittaga ko‘paytirish`} disabled={line.quantity >= MAX_QUANTITY} onClick={() => { void cart.update(line.id, line.quantity + 1); }}><PlusIcon/></button>
  </div>;
}
