"use client";

import { ShoppingCart, Trash2, Truck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/providers/cart-provider";
import { CartItemRow } from "./cart-item-row";
import { CartSummary } from "./cart-summary";
import { Button, ConfirmDialog, LoadingGrid, Price, StatePanel } from "./ui";

/** Mehmon savati: kirishsiz, do‘kon bo‘yicha bo‘linmaydi — hamma tovar bitta posilkada (SF-04). */
export function CartContent() {
  const { items, quantity, subtotal, loading, error, update, remove, clear, refresh } = useCart();
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  // Savatni tozalash ortga qaytarilmaydi, shuning uchun tasdiq oynasi orqali so'raladi.
  const runClear = async () => {
    setClearing(true);
    try { await clear(); }
    finally { setClearing(false); setConfirmClear(false); }
  };
  if (loading && !items.length) return <LoadingGrid count={4} label="Savat yuklanmoqda"/>;
  if (error && !items.length) return <StatePanel headingLevel={1} kind="error" icon={<ShoppingCart/>} title="Savatni yuklab bo‘lmadi" description={error} action={<Button onClick={() => void refresh()}>Qayta urinish</Button>}/>;
  if (!items.length) return <StatePanel headingLevel={1} icon={<ShoppingCart/>} title="Savatingiz hozircha bo‘sh" description="Tovar yonidagi “+” tugmasini bosing — tanlovingiz shu qurilmada saqlanadi." action={<Link className="button button--primary" href="/katalog">Katalogni ochish</Link>}/>;
  return <section className="cart-page">
    <div className="page-heading"><div><h1>Savat, <em>{quantity} ta tovar</em></h1></div></div>
    <div className="cart-page-layout"><div className="cart-main">
      <div className="cart-toolbar"><b>{items.length} xil tovar</b><button type="button" disabled={loading} onClick={() => setConfirmClear(true)} aria-label="Savatni tozalash"><Trash2/> <span>Savatni tozalash</span></button></div>
      <section className="cart-parcel" data-testid="cart-parcel" aria-label="Posilka">
        <header><div><b>Hammasi bitta posilkada</b><small><Truck aria-hidden/> Yetkazish bir marta, og‘irlikka qarab</small></div><Price value={subtotal}/></header>
        {items.map((item) => <CartItemRow item={item} onUpdate={update} onRemove={remove} key={item.id}/>)}
      </section>
    </div><CartSummary quantity={quantity} subtotal={subtotal}/></div>
    <ConfirmDialog open={confirmClear} pending={clearing} title="Savatni tozalaymizmi?" description={`Savatdagi ${items.length} xil tovar o‘chiriladi. Bu amalni qaytarib bo‘lmaydi.`} confirmLabel="Ha, tozalansin" onConfirm={() => void runClear()} onCancel={() => setConfirmClear(false)}/>
  </section>;
}
