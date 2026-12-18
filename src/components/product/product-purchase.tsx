"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { useAsyncAction } from "@/hooks/use-async-action";
import { checkoutHref, type DeliveryMode } from "@/lib/checkout-link";
import { HEAVY_GRAMS } from "@/lib/delivery";
import { formatPrice, formatWeight } from "@/lib/format";
import { getSafeImageSrc } from "@/lib/product-storage";
import { PAY_ON_RECEIPT } from "@/lib/site";
import { useCart } from "@/providers/cart-provider";
import { NOTIFY_ON_RETURN_ENABLED } from "@/services/notify.service";
import type { Product } from "@/types/commerce";
import { BellIcon, CheckIcon, PlusIcon } from "../icons";
import { AddError, type AddFailure } from "./add-error";
import { LineStepper } from "./line-stepper";
import { NotifyDialog } from "./notify-dialog";
import { ProductShelf, useProductPage } from "./product-page-context";
import { ShareMenu } from "./share-menu";

const som = (value: number) => `${formatPrice(value)} so‘m`;
const deliveryPrice = (value: number) => value === 0 ? "Bepul" : som(value);

type Props = { product: Product; url: string; upsell: Product[]; others: Product[]; otherHref: string };

/**
 * Xarid bloki (S2-mahsulot, sf-sayt-mahsulot holatlari): nom, narx, «Markazgacha / Eshikkacha» tanlovi, «Jami»,
 * «Buyurtma berish» (tovar savatga qo‘shiladi va rasmiylashtirishga o‘tiladi), «Yana qo‘shasizmi?» va pastki panel.
 * Qoldiq 0 da — «Vaqtincha yo‘q», «Qaytganda xabar bering» (o‘chiq bo‘lsa — «Boshqa tovarlarni ko‘rish») va
 * «Boshqa bo‘limlardan» (mah-1).
 */
export function ProductPurchase({ product, url, upsell, others, otherHref }: Props) {
  if (product.inStock !== false) return <>
    <Order product={product} url={url} otherHref={otherHref}/>
    {upsell.length > 0 && <Upsell products={upsell}/>}
  </>;
  return <>
    <div className="buy buy--out">
      <Title product={product}/>
      <OutOfStock product={product} otherHref={otherHref}/>
    </div>
    {others.length > 0 && <section className="pdp-others" aria-labelledby="boshqa-bolimlar">
      <h2 id="boshqa-bolimlar">Boshqa bo‘limlardan</h2>
      <ProductShelf products={others} className="pdp-others__grid"/>
    </section>}
  </>;
}

/** Nom, «Ulashish» va qisqa izoh. Qoldiq 0 da nom xira, ulashish tugmasi yo‘q (mah-1). */
function Title({ product, url }: { product: Product; url?: string }) {
  return <>
    <div className="buy__title">
      <h1>{product.name}</h1>
      {url && <ShareMenu url={url} title={product.name}/>}
    </div>
    {product.subtitle && <p className="buy__subtitle">{product.subtitle}</p>}
  </>;
}

/**
 * Qoldiq 0 (mah-1). «Qaytganda xabar bering» o‘chiq bo‘lsa (`NOTIFY_ON_RETURN_ENABLED`) SMS va’dasi ham, tugma ostidagi
 * izoh ham chiqmaydi: o‘rnida — sahifa tovar qaytganda yana ishlashi (sf-landing-toxtatilgan matni) va shu bo‘limga
 * «Boshqa tovarlarni ko‘rish» (mah-7 dagi havola), tugma joyi bo‘sh qolmasin.
 */
function OutOfStock({ product, otherHref }: { product: Product; otherHref: string }) {
  const [open, setOpen] = useState(false);
  return <>
    <div className="buy__out-price"><span className="chip-status chip-status--etibor">Vaqtincha yo‘q</span><span>{som(product.price)}</span></div>
    <p className="buy__out-title">Hozir buyurtma qabul qilinmaydi</p>
    {NOTIFY_ON_RETURN_ENABLED
      ? <>
        <p className="buy__out-text">Sotuvga qaytganda SMS bilan xabar beramiz — raqamingizni qoldiring.</p>
        <button className="btn btn--block buy__notify" type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}><BellIcon size={18}/>Qaytganda xabar bering</button>
        <p className="buy__out-note">Faqat shu tovar haqida, bitta SMS.</p>
        {open && <NotifyDialog product={product} onClose={() => setOpen(false)}/>}
      </>
      : <>
        <p className="buy__out-text">Sotuvga qaytganda buyurtmani shu sahifadan berasiz — havolani saqlab qo‘ying.</p>
        <Link className="btn btn--block buy__other" href={otherHref}>Boshqa tovarlarni ko‘rish</Link>
      </>}
  </>;
}

/**
 * Narx, yetkazish tanlovi, «Jami» va «Buyurtma berish». Pastki panel blokning qo‘shnisi: kompyuterda o‘ng ustunda
 * yopishqoq (birinchi tugma ekrandan chiqqach ko‘rinadi), planshet va telefonda ekran pastida doim.
 */
function Order({ product, url, otherHref }: { product: Product; url: string; otherHref: string }) {
  const router = useRouter();
  const cart = useCart();
  const { lastAdded } = useProductPage();
  const { pending, run } = useAsyncAction();
  const name = useId();
  const orderButton = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<DeliveryMode>("markaz");
  const [error, setError] = useState<AddFailure | null>(null);
  // Ikkala narx ham bo‘lsa tanlov chiqadi; BE-34 ikkalasini doim beradi, bo‘lmasa — faqat tovar narxi.
  const prices = product.deliveryToCenter !== undefined && product.deliveryToAddress !== undefined ? { markaz: product.deliveryToCenter, eshik: product.deliveryToAddress } : null;
  const delivery = prices ? prices[mode] : 0;
  const total = product.price + delivery;
  const heavy = product.weightGrams && product.weightGrams > HEAVY_GRAMS ? product.weightGrams : null;

  // Shu sahifadan boshqa tovar qo‘shilgan bo‘lsa, panel butun buyurtmani ko‘rsatadi: savat + shu tovar + yetkazish.
  const own = cart.items.find((item) => String(item.productId) === String(product.id));
  const extra = lastAdded === null ? undefined : cart.items.find((item) => String(item.productId) === String(lastAdded) && String(item.productId) !== String(product.id));
  const orderCount = cart.quantity + (own ? 0 : 1);
  const orderSum = cart.subtotal + (own ? 0 : product.price) + delivery;

  const order = (fromBar: boolean) => run(async () => {
    setError(null);
    if (!own) {
      const result = await cart.tryAdd({ product, quantity: 1 });
      if (!result.ok) {
        setError(result.reason);
        if (fromBar) orderButton.current?.scrollIntoView({ block: "center", behavior: "smooth" });
        return;
      }
    }
    router.push(checkoutHref(prices ? mode : undefined));
  });
  // Savat yuklanguncha tovar savatda bor-yo‘qligi noma’lum — qo‘shish miqdorni ikkilantirmasin.
  const busy = pending || !cart.ready;

  return <>
    <div className="buy">
      <Title product={product} url={url}/>
      <p className="buy__price">{som(product.price)}</p>
      {prices && <>
        <div className="buy__delivery" role="radiogroup" aria-label="Yetkazish">
          {([["markaz", "Markazgacha"], ["eshik", "Eshikkacha"]] as const).map(([value, label]) => <label className={`delivery-option${mode === value ? " is-checked" : ""}`} key={value}>
            <input type="radio" name={name} value={value} checked={mode === value} onChange={() => setMode(value)}/>
            <span><span className="delivery-option__label">{label}</span><b>{deliveryPrice(prices[value])}</b></span>
          </label>)}
        </div>
        <p className="buy__note">Markaz — viloyat yoki tuman markazi</p>
      </>}
      {heavy && <p className="buy__weight">Og‘irligi {formatWeight(heavy)} — yetkazish narxi og‘irlikka qarab</p>}
      <p className="buy__total" aria-live="polite">Jami {som(total)}</p>
      {prices && <p className="buy__alt">{mode === "markaz" ? `Eshikkacha bo‘lsa — ${som(product.price + prices.eshik)}` : `Markazgacha bo‘lsa — ${som(product.price + prices.markaz)}`}</p>}
      <p className="buy__pay"><CheckIcon size={18}/>{PAY_ON_RECEIPT}</p>
      {product.isBad && <p className="buy__bad">Dori vositasi emas</p>}
      <button className="btn btn--primary btn--block buy__order" type="button" ref={orderButton} disabled={busy} aria-busy={pending || undefined} onClick={() => void order(false)}>Buyurtma berish</button>
      {error && <div className="buy__error"><AddError reason={error} otherHref={otherHref}/></div>}
    </div>

    <div className={`buy-bar${extra ? " buy-bar--added" : ""}`}>
      {extra && <div className="buy-bar__item">
        <span className="buy-bar__thumb"><Image src={getSafeImageSrc(extra.image)} alt="" width={48} height={48}/></span>
        <span className="buy-bar__name"><span>{extra.name}</span><b>{som(extra.unitPrice)}</b></span>
        <LineStepper line={extra}/>
      </div>}
      <div className="buy-bar__main">
        {extra
          ? <span className="buy-bar__sum"><span>Savatda {orderCount} ta · Jami</span><b>{som(orderSum)}</b></span>
          : <span className="buy-bar__total">Jami {som(total)}</span>}
        <button className="btn btn--primary buy-bar__order" type="button" disabled={busy} aria-busy={pending || undefined} onClick={() => void order(true)}>Buyurtma berish</button>
      </div>
    </div>
  </>;
}

/** «Yana qo‘shasizmi? Hammasi bitta posilkada» — «+ Savatga» bir bosishda qo‘shadi va «− 1 +» ga aylanadi. */
function Upsell({ products }: { products: Product[] }) {
  return <section className="upsell" aria-label="Yana qo‘shasizmi?">
    <div className="upsell__head"><h2>Yana qo‘shasizmi?</h2><span>Hammasi bitta posilkada</span></div>
    <div className="upsell__list">{products.map((product) => <UpsellRow product={product} key={product.id}/>)}</div>
  </section>;
}

function UpsellRow({ product }: { product: Product }) {
  const cart = useCart();
  const { added } = useProductPage();
  const { pending, run } = useAsyncAction();
  const [error, setError] = useState<AddFailure | null>(null);
  const line = cart.items.find((item) => String(item.productId) === String(product.id));
  const add = () => run(async () => {
    setError(null);
    const result = await cart.tryAdd({ product, quantity: 1 });
    if (result.ok) added(product); else setError(result.reason);
  });
  return <div className="upsell__item">
    <div className="upsell__row">
      <span className="upsell__thumb"><Image src={getSafeImageSrc(product.image)} alt={product.name} width={56} height={56}/></span>
      <span className="upsell__name"><span>{product.name}</span><b>{som(product.price)}</b></span>
      {line
        ? <LineStepper line={line} className="upsell__action"/>
        : <button className="btn upsell__action upsell__add" type="button" aria-label={`${product.name}ni savatga qo‘shish`} disabled={pending || !cart.ready} aria-busy={pending || undefined} onClick={() => void add()}>
            <PlusIcon size={16}/><span>Savatga</span>
          </button>}
    </div>
    {error && !line && <div className="upsell__error"><AddError reason={error}/></div>}
  </div>;
}
