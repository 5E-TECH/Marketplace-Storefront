"use client";

import Image from "next/image";
import Link from "next/link";
import { useAsyncAction } from "@/hooks/use-async-action";
import type { CartLine as Line } from "@/lib/cart-view";
import { formatPrice } from "@/lib/format";
import { getSafeImageSrc } from "@/lib/product-storage";
import { useCartActions, type LineError } from "@/providers/cart-provider";
import { AlertIcon, MinusIcon, PlusIcon, TrashIcon } from "../icons";
import { MAX_QUANTITY } from "../product-card";

const som = (value: number) => `${formatPrice(value)} so‘m`;

/** savat-8: xato shu qator ostida, soni va «Jami» avvalgicha; shu tugmani yana bosish — qayta urinish. */
export const LINE_ERRORS: Record<LineError["kind"], string> = {
  update: "Sonini o‘zgartirib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.",
  remove: "Tovarni savatdan olib tashlab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.",
};

type Props = { line: Line; error?: LineError["kind"]; onRemoved: (line: Line) => void };

/**
 * Savat qatori (sf-sayt-savat): rasm, nom, narx, «O‘chirish» va «− 1 +». Qoldiq 0 yoki sotuvdan olingan tovar — xira,
 * «Vaqtincha yo‘q · Buyurtmaga kirmaydi» va «Olib tashlash» (savat-2). Narx — buyurtma narxi (joriy tasdiqlangan).
 */
export function CartLine({ line, error, onRemoved }: Props) {
  const cart = useCartActions();
  const { pending, run } = useAsyncAction();
  const { item } = line;
  const href = `/product/${encodeURIComponent(String(item.productId))}`;
  const remove = () => run(async () => { if (await cart.remove(item.id)) onRemoved(line); });

  return <div className={`cart-line${line.out ? " cart-line--out" : ""}`} data-testid="cart-item" data-product-id={item.productId}>
    <div className="cart-line__row">
      <Link className="cart-line__thumb" href={href} prefetch={false}><Image src={getSafeImageSrc(item.image)} alt={item.name} width={96} height={96}/></Link>
      <div className="cart-line__info">
        <span className="cart-line__name"><Link href={href} prefetch={false}>{item.name}</Link></span>
        {line.out ? <>
          <span className="cart-line__price-muted">{som(line.price)}</span>
          <span className="chip-status chip-status--etibor">Vaqtincha yo‘q</span>
          <span className="cart-line__note">Buyurtmaga kirmaydi</span>
        </> : <>
          <span className="cart-line__price">{som(line.price)}</span>
          <button className="cart-line__remove" type="button" aria-label={`${item.name}ni savatdan olib tashlash`} disabled={pending} onClick={() => void remove()}><TrashIcon size={16}/><span>O‘chirish</span></button>
        </>}
      </div>
      {line.out
        ? <button className="btn cart-line__drop" type="button" disabled={pending} aria-busy={pending || undefined} onClick={() => void run(() => cart.remove(item.id))}>Olib tashlash</button>
        : <div className="stepper stepper--plain" role="group" aria-label={`${item.name}: savatda ${item.quantity} ta`}>
            <button type="button" aria-label={item.quantity === 1 ? `${item.name}: savatdan olib tashlash` : `${item.name}: bittaga kamaytirish`} disabled={pending}
              // Miqdor optimistik va debounce bilan saqlanadi (bir necha bosish — bitta PATCH); faqat o‘chirish kutiladi.
              onClick={() => { if (item.quantity === 1) void remove(); else void cart.update(item.id, item.quantity - 1); }}><MinusIcon/></button>
            <b aria-live="polite">{item.quantity}</b>
            <button type="button" aria-label={`${item.name}: bittaga ko‘paytirish`} disabled={item.quantity >= MAX_QUANTITY} onClick={() => { void cart.update(item.id, item.quantity + 1); }}><PlusIcon/></button>
          </div>}
    </div>
    {error && <div className="cart-line__error"><div className="alert-box" role="alert"><AlertIcon/><span>{LINE_ERRORS[error]}</span></div></div>}
  </div>;
}
