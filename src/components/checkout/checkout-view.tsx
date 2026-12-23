"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { addressText, ADDRESS_MAX_LENGTH, NAME_MAX_LENGTH, type RegionGroup } from "@/lib/address";
import { ApiError } from "@/lib/api";
import { orderTotals, type CartSummary } from "@/lib/cart-view";
import type { DeliveryMode } from "@/lib/checkout-link";
import { CHECKOUT_TEXTS, clipAddress, clipName, FIELD_ORDER, serverFieldErrors, unavailableName, validateCheckout, type CheckoutErrors, type CheckoutField, type CheckoutValues } from "@/lib/checkout-form";
import { saveLastOrder } from "@/lib/last-order";
import { LEGAL_VERSION } from "@/lib/legal";
import { isStaleConsentVersion, marketingFields, MARKETING_FORM_TEXTS, type MarketingConsentText } from "@/lib/marketing";
import { toE164 } from "@/lib/phone";
import { getSafeImageSrc } from "@/lib/product-storage";
import { ONE_PARCEL, PAY_ON_RECEIPT } from "@/lib/site";
import { useCart } from "@/providers/cart-provider";
import { orderService } from "@/services/site-order.service";
import type { Product } from "@/types/commerce";
import { deliveryPrice, som } from "../cart/cart-totals";
import { CartLoadFailed, CartLoading } from "../cart/cart-states";
import { useCartSummary } from "../cart/use-line-products";
import { PhoneField } from "../form/phone-field";
import { ConsentCheck } from "../marketing/consent-check";
import { FieldError, SelectField, TextField } from "../form/text-field";
import { AlertIcon, BoxIcon, CheckIcon, ChevronLeftIcon, MessageIcon, PhoneIcon, RetryIcon } from "../icons";

type ConfirmMode = "CALL" | "SMS";
type Failure = { kind: "server" } | { kind: "unavailable"; name: string | null };

/** Maydon `id` lari — xato bo‘lsa fokus shu yerga o‘tadi (FIELD_ORDER tartibida). */
export const FIELD_IDS: Record<CheckoutField, string> = { name: "ism", phone: "telefon", region: "viloyat", district: "tuman", address: "manzil", consent: "rozilik" };
/** SF-14: reklama roziligi belgisi (ixtiyoriy, oldindan belgilanmagan, oferta roziligidan alohida). */
export const MARKETING_ID = "reklama-rozilik";
const EMPTY: CheckoutValues = { name: "", phone: "", region: "", district: "", address: "", consent: false };
/** Telefon va planshetdagi savat qatoridagi rasmlar soni (sf-sayt-rasmiylashtirish.mobil). */
const STRIP_THUMBS = 3;

const focusField = (field: CheckoutField | undefined) => { if (field) document.getElementById(FIELD_IDS[field])?.focus(); };

/**
 * Savatdan buyurtma (sf-sayt-rasmiylashtirish + holatlar rasm-1 … rasm-12): ism, raqam, manzil (DZ-12), yetkazish,
 * tasdiqlash usuli va rozilik → BE-34 `POST /storefront/orders` → «rahmat» (sf-sayt-sorov-qabul). Savat va narxlar —
 * savat sahifasidagi hisob bilan bir xil (`useCartSummary`). Kompyuterda o‘ngda «Buyurtmangiz», telefon va planshetda
 * tepada savat qatori, hisob forma ostida.
 *
 * SF-14 (SAYT-4, BE-108): oferta roziligi ostida ixtiyoriy reklama roziligi — matn va versiya `marketing` dan
 * (`GET /marketing-consent`); yuklanmasa belgi chiqmaydi. Belgilansa `marketingConsent: true` + versiya yuboriladi,
 * aks holda maydonlar umuman yuborilmaydi. Versiya eskirgan bo‘lsa (400) — belgi olinadi, yangi matn so‘raladi.
 */
export function CheckoutView({ pool, regions, initialMode, marketing = null }: { pool: Product[]; regions: RegionGroup[] | null; initialMode: DeliveryMode; marketing?: MarketingConsentText | null }) {
  const router = useRouter();
  const cart = useCart();
  const live = useCartSummary(cart.items, pool, cart.parcel);
  const [values, setValues] = useState<CheckoutValues>(EMPTY);
  const [mode, setMode] = useState<DeliveryMode>(initialMode);
  const [confirm, setConfirm] = useState<ConfirmMode>("CALL");
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [touched, setTouched] = useState<Partial<Record<CheckoutField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [sending, setSending] = useState(false);
  // Ariza qabul qilingach savat backendda bo‘shaydi — «rahmat» ochilguncha forma o‘sha holatda turadi (bo‘sh savat chiqmaydi).
  const [placed, setPlaced] = useState<CartSummary | null>(null);
  const [website, setWebsite] = useState("");
  const [marketingChecked, setMarketingChecked] = useState(false);
  const [marketingStale, setMarketingStale] = useState(false);
  const [retrying, startRetry] = useTransition();
  const busy = useRef(false);

  const summary = placed ?? live.summary;
  const local = validateCheckout(values);
  const shownValid = (field: CheckoutField) => (touched[field] || submitted) && !local[field];
  const tree = regions ?? [];
  const districts = tree.find((region) => region.satoCode === values.region)?.districts ?? [];
  const { delivery, subtotal, quantity } = summary;
  // «rahmat» sahifasi ham shu sonlarni oladi (`saveLastOrder`).
  const { chosen, other, total } = orderTotals(summary, mode);
  const otherTotal = orderTotals(summary, mode === "eshik" ? "markaz" : "eshik").total;
  // rasm-10: savatda sotuvdan chiqqan tovar bor (savat sahifasida «Vaqtincha yo‘q») yoki backend 409 qaytardi.
  const blocked = failure?.kind === "unavailable"
    ? CHECKOUT_TEXTS.unavailable(failure.name)
    : summary.out.length ? CHECKOUT_TEXTS.unavailable(summary.out.length === 1 ? summary.out[0].item.name : null) : null;

  const change = (patch: Partial<CheckoutValues>) => {
    const next = { ...values, ...patch };
    setValues(next);
    const fields = Object.keys(patch) as CheckoutField[];
    if ("region" in patch) fields.push("district");
    const found = validateCheckout(next);
    // Xato ko‘rsatilgan maydon (yoki «Buyurtma berish» bosilgandan keyin) yozilayotganda tekshiriladi.
    setErrors((current) => {
      const updated = { ...current };
      for (const field of fields) {
        if (!submitted && !current[field]) continue;
        if (found[field]) updated[field] = found[field]; else delete updated[field];
      }
      return updated;
    });
  };

  const blur = (field: CheckoutField) => {
    setTouched((current) => ({ ...current, [field]: true }));
    const value = values[field];
    // Bo‘sh maydon tark etilsa xato chiqmaydi — faqat noto‘g‘ri yozilgani (masalan, 5 raqamli telefon).
    if (typeof value === "string" && value.trim() && local[field]) setErrors((current) => ({ ...current, [field]: local[field] }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy.current || placed || blocked) return;
    setSubmitted(true);
    setFailure(null);
    setErrors(local);
    const first = FIELD_ORDER.find((field) => local[field]);
    if (first) return focusField(first);
    const phone = toE164(values.phone);
    if (!phone) return;
    busy.current = true;
    setSending(true);
    try {
      await cart.flush();
      const created = await orderService.create({
        name: values.name.trim(), phone, regionSoato: values.region, districtSoato: values.district, addressLine: values.address.trim(),
        whereDeliver: mode === "eshik" ? "ADDRESS" : "CENTER", confirmMode: confirm, consentVersion: LEGAL_VERSION,
        ...marketingFields(marketingChecked, marketing), ...(website ? { website } : {}),
      });
      saveLastOrder({
        leadId: created.leadId, confirmMode: created.confirmMode, requested: confirm, name: values.name.trim(), phone, marketing: marketingChecked && !!marketing,
        items: summary.available.map((line) => ({ name: line.item.name, quantity: line.item.quantity, total: line.price * line.item.quantity })),
        mode, delivery: chosen, total, address: addressText(tree, values.region, values.district, values.address),
      });
      setPlaced(summary);
      router.replace("/buyurtma/rahmat");
      void cart.refresh();
    } catch (error) {
      const body = error instanceof ApiError && error.details && typeof error.details === "object" ? error.details as { errorCode?: unknown } : null;
      if (body?.errorCode === "SITE_CART_EMPTY") {
        // Boshqa oynada buyurtma berilgan yoki savat tozalangan (rasm-11).
        await cart.refresh();
      } else if (error instanceof ApiError && (error.status === 409 || body?.errorCode === "SITE_PRODUCT_UNAVAILABLE")) {
        setFailure({ kind: "unavailable", name: unavailableName(error.message) });
      } else if (error instanceof ApiError && error.status === 400 && isStaleConsentVersion(error.details)) {
        // Rozilik matni backendda yangilangan: eski matnga rozilik yozilmasin — belgi olinadi, yangi matn yuklanadi.
        setMarketingChecked(false);
        setMarketingStale(true);
        router.refresh();
        document.getElementById(MARKETING_ID)?.focus();
      } else {
        const fields = error instanceof ApiError && error.status === 400 ? serverFieldErrors(error.details, error.message) : null;
        if (fields) {
          setErrors(fields);
          focusField(FIELD_ORDER.find((field) => fields[field]));
        } else setFailure({ kind: "server" });
      }
    } finally {
      busy.current = false;
      setSending(false);
    }
  };

  const top = <div className="cart-top checkout-top">
    <Link className="cart-top__back" href="/cart" aria-label="Orqaga"><ChevronLeftIcon size={24}/></Link>
    <p className="cart-top__title" role="heading" aria-level={1}>{CHECKOUT_TEXTS.title}</p>
  </div>;
  const head = <div className="wrap checkout-head"><h1>{CHECKOUT_TEXTS.title}</h1></div>;

  if (!placed && (!cart.ready || live.pending)) return <>{top}{head}<CartLoading/></>;
  if (!placed && cart.loadFailed && !cart.items.length) return <>{top}{head}<CartLoadFailed loading={cart.loading} onRetry={() => void cart.refresh()}/></>;
  if (!placed && !cart.items.length) return <>{top}{head}
    <section className="wrap checkout-empty" aria-labelledby="savat-bosh">
      <h2 id="savat-bosh">{CHECKOUT_TEXTS.emptyTitle}</h2>
      <p>{CHECKOUT_TEXTS.emptyText}</p>
      <Link className="btn checkout-empty__catalog" href="/katalog">Katalogni ochish</Link>
    </section>
  </>;

  const lines = summary.available;
  const sendingNow = sending || Boolean(placed);

  return <>
    {top}
    <div className="checkout-strip">
      <span className="checkout-strip__thumbs">
        {lines.slice(0, STRIP_THUMBS).map((line) => <Image src={getSafeImageSrc(line.item.image)} alt={line.item.name} width={48} height={48} key={line.item.id}/>)}
      </span>
      <span className="checkout-strip__text">
        <span className="checkout-strip__names">{lines.map((line) => line.item.name).join(", ")}</span>
        <span className="checkout-strip__sum">{quantity} ta tovar<span className="checkout-strip__dot"> · </span><b>{som(subtotal)}</b></span>
      </span>
      <Link className="checkout-strip__edit" href="/cart">O‘zgartirish</Link>
    </div>
    {head}
    <form className="wrap checkout" noValidate onSubmit={(event) => void submit(event)}>
      <div className="checkout__fields">
        <h2 className="checkout__title">{CHECKOUT_TEXTS.formTitle}</h2>
        <div className="checkout__grid">
          <TextField id={FIELD_IDS.name} label={CHECKOUT_TEXTS.name} value={values.name} autoComplete="name" maxLength={NAME_MAX_LENGTH}
            error={errors.name} valid={shownValid("name")} onChange={(value) => change({ name: clipName(value) })} onBlur={() => blur("name")}/>
          <PhoneField id={FIELD_IDS.phone} digits={values.phone} hint={CHECKOUT_TEXTS.phoneHint}
            error={errors.phone} valid={shownValid("phone")} onChange={(phone) => change({ phone })} onBlur={() => blur("phone")}/>
        </div>
        <div className="checkout__grid checkout__address">
          <SelectField id={FIELD_IDS.region} label={CHECKOUT_TEXTS.region} placeholder={CHECKOUT_TEXTS.regionPlaceholder} autoComplete="address-level1"
            value={values.region} options={tree.map((region) => ({ value: region.satoCode, label: region.name }))} disabled={!regions}
            error={errors.region} onChange={(region) => change({ region, district: "" })}/>
          <SelectField id={FIELD_IDS.district} label={CHECKOUT_TEXTS.district} autoComplete="address-level2"
            placeholder={values.region ? CHECKOUT_TEXTS.districtPlaceholder : CHECKOUT_TEXTS.districtClosed}
            value={values.district} options={districts.map((district) => ({ value: district.satoCode, label: district.name }))} disabled={!values.region}
            error={errors.district} onChange={(district) => change({ district })}/>
          <div className="checkout__wide">
            <TextField id={FIELD_IDS.address} label={CHECKOUT_TEXTS.address} placeholder={CHECKOUT_TEXTS.addressPlaceholder} value={values.address}
              autoComplete="address-line1" maxLength={ADDRESS_MAX_LENGTH} error={errors.address} valid={shownValid("address")}
              onChange={(value) => change({ address: clipAddress(value) })} onBlur={() => blur("address")}/>
          </div>
          {!regions && <div className="checkout__wide checkout__list-failed">
            <div className="alert-box" role="alert"><AlertIcon/><span>{CHECKOUT_TEXTS.listFailed}</span></div>
            <button className="btn btn--block" type="button" disabled={retrying} aria-busy={retrying || undefined} onClick={() => startRetry(() => router.refresh())}>
              <RetryIcon size={18}/>{CHECKOUT_TEXTS.retry}
            </button>
          </div>}
        </div>

        <h2 className="checkout__section">{CHECKOUT_TEXTS.delivery}</h2>
        <div className="checkout__delivery" role="radiogroup" aria-label={CHECKOUT_TEXTS.delivery}>
          {(["markaz", "eshik"] as const).map((option) => <label className={`choice-card choice-card--delivery${mode === option ? " is-selected" : ""}`} key={option}>
            <input type="radio" name="yetkazish" value={option} checked={mode === option} onChange={() => setMode(option)}/>
            <span className="choice-card__body">
              <span className="choice-card__label">{option === "eshik" ? "Eshikkacha" : "Markazgacha"}</span>
              <b>{delivery ? deliveryPrice(option === "eshik" ? delivery.address : delivery.center) : "og‘irlikka qarab"}</b>
            </span>
          </label>)}
        </div>
        <p className="checkout__note-small">{CHECKOUT_TEXTS.deliveryNote}</p>

        <h2 className="checkout__section">{CHECKOUT_TEXTS.confirm}</h2>
        <div className="checkout__confirm" role="radiogroup" aria-label={CHECKOUT_TEXTS.confirm}>
          {(["CALL", "SMS"] as const).map((option) => <label className={`choice-card choice-card--confirm${confirm === option ? " is-selected" : ""}`} key={option}>
            <input type="radio" name="tasdiq" value={option} checked={confirm === option} onChange={() => setConfirm(option)}/>
            <span className="choice-card__body">
              <span className="choice-card__title">{option === "SMS" ? <MessageIcon/> : <PhoneIcon/>}<span>{option === "SMS" ? CHECKOUT_TEXTS.sms : CHECKOUT_TEXTS.call}</span></span>
              <span className="choice-card__text">{option === "SMS" ? CHECKOUT_TEXTS.smsText : CHECKOUT_TEXTS.callText}</span>
            </span>
          </label>)}
        </div>

        {/* Bot tuzog‘i (BE-34 `website`): odamga ko‘rinmaydi, to‘ldirilsa backend arizani jim tashlaydi. */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="website">{CHECKOUT_TEXTS.honeypot}</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)}/>
        </div>
      </div>

      <aside className="checkout__aside" aria-label="Buyurtmangiz">
        <div className="checkout__summary-head">
          <h2>Buyurtmangiz</h2>
          <Link href="/cart">Savatni o‘zgartirish</Link>
        </div>
        <ul className="checkout__items">
          {lines.map((line) => <li key={line.item.id}>
            <span className="checkout__thumb"><Image src={getSafeImageSrc(line.item.image)} alt="" width={56} height={56}/></span>
            <span className="checkout__item-name">{line.item.name}<span>{line.item.quantity} ta</span></span>
            <b>{som(line.price * line.item.quantity)}</b>
          </li>)}
        </ul>
        <p className="checkout__parcel"><BoxIcon size={18}/><span>{ONE_PARCEL}</span></p>

        <div className="checkout__consent">
          <label className={`check${errors.consent ? " is-invalid" : ""}`}>
            <input id={FIELD_IDS.consent} type="checkbox" checked={values.consent} aria-invalid={errors.consent ? true : undefined}
              aria-describedby={errors.consent ? `${FIELD_IDS.consent}-xato` : undefined} onChange={(event) => change({ consent: event.target.checked })}/>
            <span>{CHECKOUT_TEXTS.consent} <Link href="/oferta" target="_blank" rel="noopener">Ommaviy oferta</Link></span>
          </label>
          {errors.consent && <FieldError id={FIELD_IDS.consent} error={errors.consent}/>}
          {marketing && <ConsentCheck id={MARKETING_ID} consent={marketing} checked={marketingChecked} error={marketingStale ? MARKETING_FORM_TEXTS.stale : null}
            onChange={(checked) => { setMarketingChecked(checked); setMarketingStale(false); }}>
            <span className="marketing-check__hint">{MARKETING_FORM_TEXTS.optional}</span>
          </ConsentCheck>}
        </div>

        <div className="checkout__totals">
          <p className="cart-totals__row"><span>Tovarlar, {quantity} ta</span><b>{som(subtotal)}</b></p>
          <p className="cart-totals__row">
            <span>Yetkazish, {mode === "eshik" ? "eshikkacha" : "markazgacha"}</span>
            <b>{chosen === null ? "og‘irlikka qarab" : deliveryPrice(chosen)}</b>
          </p>
          <p className="cart-totals__total" aria-live="polite">Jami {som(total)}</p>
          {other !== null && <p className="cart-totals__alt">{mode === "eshik" ? "Markazgacha" : "Eshikkacha"} bo‘lsa — {som(otherTotal)}</p>}
          <p className="cart-totals__pay"><CheckIcon size={20} width={2.2}/>{PAY_ON_RECEIPT}</p>
          {failure?.kind === "server" && <div className="alert-box checkout__alert" role="alert"><AlertIcon/><span>{CHECKOUT_TEXTS.serverError}</span></div>}
          {blocked
            ? <>
              <div className="alert-box checkout__alert" role="alert"><AlertIcon/><span>{blocked}</span></div>
              <Link className="btn btn--block checkout__back" href="/cart">{CHECKOUT_TEXTS.backToCart}</Link>
            </>
            : <button className="btn btn--primary btn--block checkout__order" type="submit" disabled={sendingNow} aria-busy={sendingNow || undefined}>
              {sendingNow ? CHECKOUT_TEXTS.sending : CHECKOUT_TEXTS.order}
            </button>}
        </div>
        <p className="checkout__note">{CHECKOUT_TEXTS.note}</p>
      </aside>
    </form>
  </>;
}
