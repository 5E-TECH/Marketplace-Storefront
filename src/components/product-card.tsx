"use client";

import { Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { memo, useRef, useState } from "react";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useCartActions } from "@/providers/cart-provider";
import { getSafeImageSrc } from "@/lib/product-storage";
import type { Product } from "@/types/commerce";
import { Price, QuantityStepper } from "./ui";

/** BE-34 bitta qatorda 1 000 donagacha qabul qiladi. */
const MAX_QUANTITY = 1000;

export const ProductCard = memo(function ProductCard({ product }: { product: Product }) {
  const [activeImage, setActiveImage] = useState(0);
  const [failedImage, setFailedImage] = useState("");
  // Ro'yxatdagi barcha kartalar oldindan yuklanmaydi (server yuklamasi): faqat sichqoncha kelgan yoki fokuslangan karta.
  // Bosilganda mahsulot sahifasi tayyor turadi va darhol ochiladi.
  const [prefetch, setPrefetch] = useState(false);
  const imageBounds = useRef<{ left: number; width: number } | null>(null);
  const cart = useCartActions();
  const { pending, run } = useAsyncAction();
  // Savat yuklanmaguncha karta mahsulot savatda borligini bilmaydi — qo'shish miqdorni ikkilantirmasin.
  const busy = pending || !cart.ready;
  // `inStock: null` — ombor javob bermadi: tovar sotuvdan chiqarilmaydi (backend qo'shishda o'zi tekshiradi).
  const soldOut = product.inStock === false;
  const cartItem = cart.items.find((item) => String(item.productId) === String(product.id));
  const productHref = `/product/${encodeURIComponent(String(product.id))}`;
  // Rasm ustida sichqoncha surilganda galereya varaqlanadi: kenglik bo'yicha qaysi bo'lakda turgani hisoblanadi.
  const selectImage = (clientX: number) => {
    const bounds = imageBounds.current;
    if (!bounds || !product.images.length) return;
    const index = Math.min(product.images.length - 1, Math.floor(((clientX - bounds.left) / bounds.width) * product.images.length));
    const nextImage = Math.max(0, index);
    if (nextImage !== activeImage) setActiveImage(nextImage);
  };
  const currentImage = product.images[activeImage] ?? product.image;
  const imageSrc = failedImage === currentImage ? "/placeholder-product.svg" : getSafeImageSrc(currentImage);
  return <article className="product-card" data-product-id={product.id} onPointerEnter={() => setPrefetch(true)} onFocusCapture={() => setPrefetch(true)}>
    <div className="product-image" onPointerEnter={(event) => { const bounds = event.currentTarget.getBoundingClientRect(); imageBounds.current = { left: bounds.left, width: bounds.width }; }} onPointerMove={(event) => selectImage(event.clientX)} onPointerLeave={() => { imageBounds.current = null; setActiveImage(0); }}>
      {soldOut && <span className="badge badge--muted">Vaqtincha yo‘q</span>}
      <Link href={productHref} prefetch={prefetch} className="product-image-link" aria-label={product.name}>
        <Image key={currentImage} src={imageSrc} alt={product.name} fill sizes="(max-width: 640px) 46vw, (max-width: 860px) 31vw, (max-width: 1050px) 24vw, 236px" onError={() => setFailedImage(currentImage)}/>
      </Link>
      {product.images.length > 1 && <span className="hover-dots">{product.images.map((_, index) => <i className={index === activeImage ? "active" : ""} key={index}/>)}</span>}
      <div className="product-cart-control">
        {cartItem
          ? <QuantityStepper className="product-cart-stepper" testId="product-card-stepper" value={cartItem.quantity} decreaseAction="remove" max={MAX_QUANTITY} disabled={pending}
              // Miqdor optimistik va debounce bilan yangilanadi (bir necha bosish — bitta PATCH): tugmani bloklamaymiz,
              // aks holda tez bosishlar yo'qoladi. Faqat o'chirish tarmoq amali sifatida kutiladi.
              onDecrease={() => { if (cartItem.quantity === 1) void run(() => cart.remove(cartItem.id)); else void cart.update(cartItem.id, cartItem.quantity - 1); }}
              onIncrease={() => { void cart.update(cartItem.id, cartItem.quantity + 1); }}/>
          : <button data-testid="product-card-add" type="button" className="product-add" disabled={busy || soldOut} aria-busy={busy || undefined} aria-label={soldOut ? "Vaqtincha yo‘q" : "Savatga qo‘shish"}
              onClick={() => void run(() => cart.add({ product, quantity: 1 }))}><Plus/></button>}
      </div>
    </div>
    <div className="product-info">
      <Price value={product.price}/>
      <Link className="product-title" href={productHref} prefetch={prefetch}><h3>{product.name}</h3></Link>
      <div className="product-meta">
        <span className="eyebrow">{product.category}</span>
        {product.isBad && <span className="product-note">Dori vositasi emas</span>}
      </div>
    </div>
  </article>;
});
