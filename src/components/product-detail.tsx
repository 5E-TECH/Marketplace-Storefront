"use client";

import { ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { formatPrice } from "@/lib/format";
import { getSafeImageSrc } from "@/lib/product-storage";
import type { Product } from "@/types/commerce";
import { useCart } from "@/providers/cart-provider";
import { Button, Price, QuantityStepper } from "./ui";
import { ProductInformation } from "./product-information";

/** BE-34 bitta qatorda 1 000 donagacha qabul qiladi. */
const MAX_QUANTITY = 1000;

/**
 * Mahsulot: galereya, narx va «Savatga». Do‘kon, variant, reyting va sharh yo‘q (SF-04). «Buyurtma berish»
 * (shu tovarga mehmon buyurtmasi) SF-05 da qo‘shiladi — eski checkout olib tashlangan.
 */
export function ProductDetail({ product }: { product: Product }) {
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const cart = useCart();
  // `inStock: null` — ombor javob bermadi: tovar sotuvdan chiqarilmaydi (backend qo'shishda o'zi tekshiradi).
  const soldOut = product.inStock === false;
  const addToCart = () => cart.add({ product, quantity });
  const cartLabel = soldOut ? "Vaqtincha yo‘q" : "Savatga qo‘shish";

  return <>
    <div className="detail-layout" data-product-id={product.id}>
      <section className={`detail-gallery${product.images.length > 1 ? "" : " detail-gallery--single"}`}>
        {product.images.length > 1 && <div className="detail-thumbs">{product.images.map((image, index) => <button type="button" className={activeImage === index ? "active" : ""} onMouseEnter={() => setActiveImage(index)} onClick={() => setActiveImage(index)} key={image} aria-label={`${index + 1}-rasm`} aria-current={activeImage === index || undefined}><Image src={getSafeImageSrc(image)} alt="" fill sizes="72px"/></button>)}</div>}
        <div className="detail-main-image"><Image src={getSafeImageSrc(product.images[activeImage])} alt={product.name} fill priority sizes="(max-width: 800px) 100vw, 48vw"/><div className="mobile-image-count">{activeImage + 1} / {product.images.length}</div></div>
      </section>

      <section className="detail-summary">
        <div className="detail-brand">{product.category}</div>
        <h1>{product.name}</h1>
        {product.subtitle && <p className="detail-lead">{product.subtitle}</p>}
        {product.isBad && <p className="detail-note">Dori vositasi emas</p>}

        <div className="purchase-card">
          <div className="purchase-price"><Price value={product.price}/>{soldOut && <span className="purchase-stock">Vaqtincha yo‘q</span>}</div>
          <div className="purchase-actions">
            <QuantityStepper value={quantity} max={MAX_QUANTITY} onDecrease={() => setQuantity((current) => Math.max(1, current - 1))} onIncrease={() => setQuantity((current) => Math.min(MAX_QUANTITY, current + 1))}/>
            <Button data-testid="product-add-to-cart" disabled={cart.loading || soldOut} onClick={() => void addToCart()}><ShoppingBag/> {cartLabel}</Button>
          </div>
        </div>

        <div className="service-list">
          <div><span><Truck/></span><p><b>Hammasi bitta posilkada</b><small>{product.deliveryToCenter !== undefined ? `Yetkazish markazgacha ${formatPrice(product.deliveryToCenter)} so‘m${product.deliveryToAddress !== undefined ? `, eshikkacha ${formatPrice(product.deliveryToAddress)} so‘m` : ""}` : "Yetkazish narxi posilka og‘irligi va manzilga qarab hisoblanadi"}</small></p></div>
          <div><span><ShieldCheck/></span><p><b>Qo‘lingizga olganda to‘laysiz</b><small>Naqd yoki kuryerning terminali orqali</small></p></div>
        </div>
      </section>
    </div>

    <ProductInformation product={product}/>

    <div className="mobile-buy-bar"><div><Price value={product.price}/><small>Yetkazish alohida hisoblanadi</small></div><Button disabled={cart.loading || soldOut} onClick={() => void addToCart()}><ShoppingBag/> {cartLabel}</Button></div>
  </>;
}
