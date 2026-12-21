"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAsyncAction } from "@/hooks/use-async-action";
import { HEAVY_GRAMS } from "@/lib/delivery";
import { lineProduct, pickCartUpsell, type CartLine as Line } from "@/lib/cart-view";
import { formatPrice, formatWeight } from "@/lib/format";
import { getSafeImageSrc } from "@/lib/product-storage";
import { ONE_PARCEL } from "@/lib/site";
import { useCart, useCartActions } from "@/providers/cart-provider";
import type { Product } from "@/types/commerce";
import { AlertIcon, BoxIcon, ChevronLeftIcon, PlusIcon } from "../icons";
import { ProductCard } from "../product-card";
import { ADD_ERRORS, AddError, type AddFailure } from "../product/add-error";
import { TrustRow } from "../trust";
import { CartLine } from "./cart-line";
import { CartLoadFailed, CartLoading } from "./cart-states";
import { CartTotals } from "./cart-totals";
import { useCartSummary } from "./use-line-products";

/** «Qaytarish» bir necha soniya ko‘rinadi (savat-5); sichqoncha yoki fokus ustida bo‘lsa yopilmaydi. */
const UNDO_MS = 6000;
/** Bo‘sh savatdagi «Bular hozir sotuvda» (savat-1): telefonda 2 ta, kattaroq ekranda 4 ta. */
const EMPTY_PICKS = 4;

type Undo = { line: Line; error?: AddFailure };

/**
 * Savat (sf-sayt-savat + holatlar savat-1 … savat-8). Mehmon savati brauzerda `GET storefront/cart` bilan yuklanadi —
 * butun posilka yetkazishi, og‘irligi va «Jami» shu javobdan (BE-131); qator mahsulotining joriy narxi va qoldig‘i
 * `GET storefront/products/:id` dan.
 * `pool` — serverda olingan yangi tovarlar: «Yana bitta qo‘shasizmi?» va bo‘sh savat tavsiyalari.
 */
export function CartView({ pool }: { pool: Product[] }) {
  const cart = useCart();
  const { inlineErrors } = cart;
  // Savat sahifasida miqdor va o‘chirish xatosi popup emas, qator ostida (savat-8).
  useEffect(() => inlineErrors(), [inlineErrors]);
  const { summary, pending: detailsPending } = useCartSummary(cart.items, pool, cart.parcel);
  const [undo, setUndo] = useState<Undo | null>(null);
  const [upsellUsed, setUpsellUsed] = useState(false);
  // Shu yerda olib tashlangan tovar «Yana bitta qo‘shasizmi?» ga qaytib chiqmaydi.
  const [removed, setRemoved] = useState<string[]>([]);

  // Birinchi ochilishda qatorlar narxi va qoldig‘i kelguncha «Savat yuklanmoqda…» (savat-7).
  const loading = !cart.ready || detailsPending;
  const filled = !loading && cart.items.length > 0;
  const upsell = upsellUsed ? null : pickCartUpsell(cart.items, removed.length ? pool.filter((product) => !removed.includes(String(product.id))) : pool);
  const weight = summary.weightGrams !== null && summary.weightGrams > HEAVY_GRAMS ? summary.weightGrams : null;

  let body;
  if (loading) body = <CartLoading/>;
  else if (cart.loadFailed && !cart.items.length) body = <CartLoadFailed loading={cart.loading} onRetry={() => void cart.refresh()}/>;
  else if (!cart.items.length) body = <CartEmpty pool={pool}/>;
  else body = <div className="wrap cart">
    <div className="cart__lines">
      {summary.priceChanged && <section className="cart-notice" aria-labelledby="narx-yangilandi">
        <h2 id="narx-yangilandi"><AlertIcon/><span>Narx yangilandi</span></h2>
        <p>Siz savatga qo‘shganingizdan keyin narx yangilandi. Buyurtma yangi narx bilan qabul qilinadi — operator ham shu summani aytadi.</p>
      </section>}
      <div className="cart__list">
        {summary.lines.map((line) => <CartLine key={line.item.id} line={line} error={cart.lineError?.id === line.item.id ? cart.lineError.kind : undefined} onRemoved={(line) => {
          setUndo({ line });
          setRemoved((current) => [...current, String(line.item.productId)]);
        }}/>)}
      </div>
      {summary.available.length > 0 && <div className="cart__parcel" data-testid="cart-parcel">
        <p><BoxIcon size={18}/><span>{ONE_PARCEL}</span></p>
        {weight && <p className="cart__weight">Posilka og‘irligi {formatWeight(weight)} — yetkazish narxi og‘irlikka qarab</p>}
      </div>}
      {upsell && <CartUpsell product={upsell} onAdded={() => setUpsellUsed(true)}/>}
    </div>
    <TrustRow className="cart__trust" size={16}/>
    <aside className="cart__aside" aria-label="Hisob">
      <CartTotals summary={summary}/>
      <Link className="btn btn--block cart__other" href="/katalog">Boshqa tovarlarni ko‘rish</Link>
    </aside>
  </div>;

  return <>
    <CartTop count={filled ? cart.quantity : null}/>
    <div className="wrap cart-head">
      <nav className="crumbs" aria-label="Yo‘l satri">
        <Link href="/">Bosh sahifa</Link><span className="crumbs__sep" aria-hidden="true">›</span><span className="crumbs__current" aria-current="page">Savat</span>
      </nav>
      <div className="cart-head__title"><h1>Savat</h1>{filled && <span>{cart.quantity} ta tovar</span>}</div>
    </div>
    {body}
    {undo && <UndoBar undo={undo} onChange={setUndo}/>}
  </>;
}

/**
 * Telefon va planshet sarlavhasi (sf-sayt-savat.mobil/.planshet): «Orqaga», «Savat» va tovar soni; sayt sarlavhasi
 * bu kengliklarda yashiringan. «Orqaga» — saytdan kelgan bo‘lsa oldingi sahifa, aks holda katalog.
 */
function CartTop({ count }: { count: number | null }) {
  const router = useRouter();
  return <div className="cart-top">
    <Link className="cart-top__back" href="/katalog" aria-label="Orqaga" onClick={(event) => {
      if (window.history.length < 2 || !document.referrer.startsWith(window.location.origin)) return;
      event.preventDefault();
      router.back();
    }}><ChevronLeftIcon size={24}/></Link>
    <p className="cart-top__title" role="heading" aria-level={1}>Savat</p>
    {count !== null && <span className="cart-top__count">{count} ta tovar</span>}
  </div>;
}

function CartEmpty({ pool }: { pool: Product[] }) {
  const picks = pool.filter((product) => product.inStock !== false && product.price > 0).slice(0, EMPTY_PICKS);
  return <div className="wrap cart-empty">
    <section className="cart-empty__box" aria-labelledby="savat-bosh">
      <h2 id="savat-bosh">Savatingiz hozircha bo‘sh</h2>
      <p>Tovar sahifasida yoki katalogda «Savatga» tugmasini bosing — hammasi bitta posilkada keladi.</p>
      <Link className="btn cart-empty__catalog" href="/katalog">Katalogni ochish</Link>
    </section>
    {picks.length > 0 && <section className="cart-empty__shelf" aria-labelledby="hozir-sotuvda">
      <h2 id="hozir-sotuvda">Bular hozir sotuvda</h2>
      <div className="product-grid">{picks.map((product) => <ProductCard product={product} key={product.id}/>)}</div>
    </section>}
  </div>;
}

/** «Shu posilkaga yana bitta qo‘shasizmi?» — bitta tovar; qo‘shilgach savat qatoriga aylanadi va blok yo‘qoladi. */
function CartUpsell({ product, onAdded }: { product: Product; onAdded: () => void }) {
  const cart = useCartActions();
  const { pending, run } = useAsyncAction();
  const [error, setError] = useState<AddFailure | null>(null);
  const add = () => run(async () => {
    setError(null);
    const result = await cart.tryAdd({ product, quantity: 1 });
    if (result.ok) onAdded(); else setError(result.reason);
  });
  return <section className="cart-upsell" aria-labelledby="yana-bitta">
    <h2 id="yana-bitta">Shu posilkaga yana bitta qo‘shasizmi?</h2>
    <div className="upsell__row">
      <Link className="upsell__thumb" href={`/product/${encodeURIComponent(String(product.id))}`} prefetch={false} tabIndex={-1} aria-hidden="true"><Image src={getSafeImageSrc(product.image)} alt="" width={48} height={48}/></Link>
      <span className="upsell__name"><span>{product.name}</span><b>{formatPrice(product.price)} so‘m</b></span>
      <button className="btn cart-upsell__add" type="button" aria-label={`${product.name}ni savatga qo‘shish`} disabled={pending || !cart.ready} aria-busy={pending || undefined} onClick={() => void add()}>
        <PlusIcon size={16}/><span>Savatga</span>
      </button>
    </div>
    {error && <div className="upsell__error"><AddError reason={error}/></div>}
  </section>;
}

/** «… savatdan olib tashlandi · Qaytarish» (savat-5): tovar avvalgi soni bilan qaytadi. */
function UndoBar({ undo, onChange }: { undo: Undo; onChange: (next: Undo | null) => void }) {
  const cart = useCartActions();
  const { pending, run } = useAsyncAction();
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (hold || pending) return;
    const timer = setTimeout(() => onChange(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [hold, onChange, pending, undo]);
  const restore = () => run(async () => {
    const result = await cart.tryAdd({ product: lineProduct(undo.line), quantity: undo.line.item.quantity });
    onChange(result.ok ? null : { ...undo, error: result.reason });
  });
  return <div className="cart-undo" role="status" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
    <span>{undo.error ? ADD_ERRORS[undo.error] : `${undo.line.item.name} savatdan olib tashlandi`}</span>
    {!undo.error || undo.error === "failed"
      ? <button className="btn" type="button" disabled={pending} aria-busy={pending || undefined} onClick={() => void restore()}>Qaytarish</button>
      : <button className="btn" type="button" onClick={() => onChange(null)}>Yopish</button>}
  </div>;
}
