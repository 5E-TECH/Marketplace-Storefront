"use client";

import Image from "next/image";
import Link from "next/link";
import { memo, useState } from "react";
import { useAsyncAction } from "@/hooks/use-async-action";
import { deliveryLine } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";
import { getSafeImageSrc } from "@/lib/product-storage";
import { useCartActions } from "@/providers/cart-provider";
import type { Product } from "@/types/commerce";
import { AlertIcon, MinusIcon, PlusIcon, TruckIcon } from "./icons";
import { AddError, type AddFailure } from "./product/add-error";

/** BE-34 bitta qatorda 1 000 donagacha qabul qiladi. */
export const MAX_QUANTITY = 1000;
const PLACEHOLDER = "/placeholder-product.svg";
const SIZES = "(max-width: 767px) 46vw, (max-width: 1023px) 31vw, 300px";

/**
 * S2 mahsulot kartasi (sf-karkas «Mahsulot kartasi · M2»): bosh sahifa, katalog, qidiruv, mahsulot va savat
 * javonlarida bir xil. Rasm (#F4F5F7 fonda), narx, nom, yetkazish qatori, BAD da «Dori vositasi emas» va
 * «+ Savatga» — savatda bo‘lsa yashil stepper. Qoldiq 0: rasm kulrang, «Vaqtincha yo‘q», «Hozir buyurtma qabul qilinmaydi».
 */
/**
 * `compact` — to‘plam va «Yaqinda ko‘rganlaringiz» kartasi (S2-bosh): rasm kichikroq, yetkazish qatori yo‘q.
 * `onAdded` — mahsulot sahifasi javonlari: qo‘shilgach mini-savat ochiladi, xato esa popup emas, tugma ostida (mah-6 … mah-8).
 */
export const ProductCard = memo(function ProductCard({ product, priority = false, compact = false, className, onAdded }: { product: Product; priority?: boolean; compact?: boolean; className?: string; onAdded?: (product: Product) => void }) {
  const cart = useCartActions();
  const { pending, run } = useAsyncAction();
  const [failed, setFailed] = useState(false);
  const [addError, setAddError] = useState<AddFailure | null>(null);
  // Ro‘yxatdagi hamma kartalar oldindan yuklanmaydi: faqat sichqoncha kelgan yoki fokuslangan karta.
  const [prefetch, setPrefetch] = useState(false);
  // `inStock: null` — ombor javob bermadi: tovar sotuvdan chiqarilmaydi (backend qo‘shishda o‘zi tekshiradi).
  const out = product.inStock === false;
  const line = cart.items.find((item) => String(item.productId) === String(product.id));
  const href = `/product/${encodeURIComponent(String(product.id))}`;
  const delivery = deliveryLine(product.deliveryToCenter, product.weightGrams);
  const price = `${formatPrice(product.price)} so‘m`;
  const image = <span className="product-card__image">
    <Image src={failed ? PLACEHOLDER : getSafeImageSrc(product.image)} alt={product.name} fill sizes={SIZES} priority={priority} onError={() => setFailed(true)}/>
  </span>;

  return <article className={`product-card${compact ? " product-card--compact" : ""}${out ? " product-card--out" : ""}${className ? ` ${className}` : ""}`} data-product-id={product.id} onPointerEnter={() => setPrefetch(true)} onFocusCapture={() => setPrefetch(true)}>
    {out
      ? <Link className="product-card__link" href={href} prefetch={prefetch}>
          {image}
          <span className="product-card__name">{product.name}</span>
          <span className="product-card__price-muted">{price}</span>
        </Link>
      : <Link className="product-card__link" href={href} prefetch={prefetch}>
          {image}
          <span className="product-card__price">{price}</span>
          <span className="product-card__name">{product.name}</span>
        </Link>}
    {out ? <>
      <span className="chip-status chip-status--etibor">Vaqtincha yo‘q</span>
      <span className="product-card__note">Hozir buyurtma qabul qilinmaydi</span>
    </> : <>
      {delivery && !compact && <span className="product-card__delivery">{delivery.free && <TruckIcon size={18}/>}{delivery.text}</span>}
      {product.isBad && <span className="product-card__bad"><AlertIcon size={18}/>Dori vositasi emas</span>}
      <div className="product-card__action">
        {line
          ? <div className="stepper stepper--card" role="group" aria-label={`${product.name}: savatda ${line.quantity} ta`} data-testid="product-card-stepper">
              <button type="button" aria-label={line.quantity === 1 ? "Savatdan olib tashlash" : "Kamaytirish"} disabled={pending}
                // Miqdor optimistik va debounce bilan yangilanadi (bir necha bosish — bitta PATCH): faqat o‘chirish kutiladi.
                onClick={() => { if (line.quantity === 1) void run(() => cart.remove(line.id)); else void cart.update(line.id, line.quantity - 1); }}><MinusIcon/></button>
              <b aria-live="polite">{line.quantity}</b>
              <button type="button" aria-label="Ko‘paytirish" disabled={line.quantity >= MAX_QUANTITY} onClick={() => { void cart.update(line.id, line.quantity + 1); }}><PlusIcon/></button>
            </div>
          : <button className="btn btn--secondary btn--block product-card__add" type="button" data-testid="product-card-add" aria-label={`${product.name}ni savatga qo‘shish`}
              // Savat yuklanmaguncha karta tovar savatda borligini bilmaydi — qo‘shish miqdorni ikkilantirmasin.
              disabled={pending || !cart.ready} aria-busy={pending || undefined} onClick={() => void run(async () => {
                if (!onAdded) { await cart.add({ product, quantity: 1 }); return; }
                setAddError(null);
                const result = await cart.tryAdd({ product, quantity: 1 });
                if (result.ok) onAdded(product); else setAddError(result.reason);
              })}>
              <PlusIcon size={16}/><span>Savatga</span>
            </button>}
        {addError && !line && <AddError reason={addError}/>}
      </div>
    </>}
  </article>;
});
