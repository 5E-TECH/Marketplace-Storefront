"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatPrice } from "@/lib/format";
import { getSafeImageSrc } from "@/lib/product-storage";
import { ONE_PARCEL } from "@/lib/site";
import { useCart } from "@/providers/cart-provider";
import type { ID } from "@/types/commerce";
import { BoxIcon, CheckIcon, CloseIcon } from "../icons";
import { LineStepper } from "./line-stepper";

/** «Bir necha soniyada o‘zi yopiladi» (mah-6); sichqoncha yoki fokus ichida bo‘lsa kutadi. */
const AUTO_CLOSE_MS = 5000;

/**
 * «Savatga qo‘shildi» mini-savat (sf-sayt-mahsulot mah-6) [taklif]: telefonda pastdan varaq, planshet va kompyuterda
 * «Savat» ostida oyna. Qo‘shilgan tovar «− 1 +» bilan, «Savatda N ta · + yetkazish» va tovarlar summasi.
 * Fokusni o‘g‘irlamaydi — sahifadagi tugma «− 1 +» bo‘lib qoladi.
 */
export function AddedSheet({ productId, onClose }: { productId: ID; onClose: () => void }) {
  const cart = useCart();
  const [mounted, setMounted] = useState(false);
  const [hold, setHold] = useState(false);
  const line = cart.items.find((item) => String(item.productId) === String(productId));
  const closeRef = useRef(onClose);

  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (hold) return;
    const timer = window.setTimeout(() => closeRef.current(), AUTO_CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [hold]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") closeRef.current(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  // Stepperda «−» bilan savatdan olib tashlansa oyna yopiladi.
  useEffect(() => { if (cart.ready && !cart.loading && !line) closeRef.current(); }, [cart.loading, cart.ready, line]);

  if (!mounted || !line) return null;
  return createPortal(<div className="added-layer">
    <div className="added-layer__backdrop" role="presentation" onClick={onClose}/>
    <div className="added" role="dialog" aria-label="Savatga qo‘shildi" onPointerEnter={() => setHold(true)} onFocusCapture={() => setHold(true)}>
      <div className="added__head">
        <p className="added__title" role="status"><CheckIcon/>Savatga qo‘shildi</p>
        <button className="icon-button" type="button" aria-label="Yopish" onClick={onClose}><CloseIcon size={24}/></button>
      </div>
      <div className="added__item">
        <span className="added__thumb"><Image src={getSafeImageSrc(line.image)} alt="" width={48} height={48}/></span>
        <span className="added__name"><span>{line.name}</span><b>{formatPrice(line.unitPrice)} so‘m</b></span>
        <LineStepper line={line}/>
      </div>
      <p className="added__parcel"><BoxIcon size={18}/><span>{ONE_PARCEL}</span></p>
      <p className="added__sum"><span>Savatda {cart.quantity} ta · + yetkazish</span><b>{formatPrice(cart.subtotal)} so‘m</b></p>
      <div className="added__actions">
        <button className="btn added__continue" type="button" onClick={onClose}>Xaridni davom ettirish</button>
        <Link className="btn added__cart" href="/cart">Savatga o‘tish</Link>
      </div>
    </div>
  </div>, document.body);
}
