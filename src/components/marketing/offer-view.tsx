"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { formatDateTime } from "@/lib/format";
import { LEGAL_VERSION } from "@/lib/legal";
import { NEXT_STEPS } from "@/lib/order-result";
import { getSafeImageSrc } from "@/lib/product-storage";
import {
  offerOrderFailure, offerSaving, OFFER_TEXTS as T,
  type OfferLoad, type OfferOrderFailure, type RepeatOfferDto, type RepeatOfferOrderedDto, type RepeatOfferStatus,
} from "@/lib/repeat-offer";
import { PAY_ON_RECEIPT } from "@/lib/site";
import { repeatOfferService } from "@/services/repeat-offer.service";
import { deliveryPrice, som } from "../cart/cart-totals";
import { CallHours, NextSteps, ResultCard } from "../checkout/order-result";
import { FieldError } from "../form/text-field";
import { AlertIcon, CheckIcon, PhoneIcon } from "../icons";

const CONSENT_ID = "taklif-rozilik";

/**
 * Shaxsiy taklif (№27): holatlar — taklif (pastroq narx, muddat), bir bosishda buyurtma, muddati o‘tgan, tovar
 * tugagan, buyurtma berilgan; havola noto‘g‘ri; server yo‘lni hali bermaydi (narx ko‘rsatilmaydi); yuklash xatosi.
 */
export function OfferView({ token, load }: { token: string; load: OfferLoad }) {
  const [status, setStatus] = useState<RepeatOfferStatus | null>(load.kind === "offer" ? load.offer.status : null);
  const [gone, setGone] = useState<"invalid" | "unavailable" | null>(null);
  const [done, setDone] = useState<RepeatOfferOrderedDto | null>(null);

  if (done) return <OfferDone result={done}/>;
  const kind = gone ?? load.kind;
  if (kind === "invalid") return <Plain title={T.invalid} text={T.invalidText} href="/" link="Bosh sahifaga"/>;
  if (kind === "unavailable") return <Plain title={T.unavailable} text={T.unavailableText} href="/katalog" link={T.catalog}/>;
  if (load.kind !== "offer") return <Plain title={T.error} text={T.errorText} href={`/taklif/${encodeURIComponent(token)}`} link={T.retry} alert/>;

  const offer = load.offer;
  return <div className="wrap offer">
    <div className="offer__main">
      <p className="offer__eyebrow">{T.title}</p>
      <h1>{offer.product.name}</h1>
      <div className="offer__image">
        <Image src={getSafeImageSrc(offer.product.imageUrl ?? "")} alt={offer.product.name} width={480} height={480} sizes="(min-width: 1024px) 480px, (min-width: 768px) 320px, 100vw" priority/>
      </div>
    </div>
    <div className="offer__side">
      {status === "ACTIVE"
        ? <OfferBuy token={token} offer={offer} onStatus={setStatus} onGone={setGone} onDone={setDone}/>
        : <OfferClosed offer={offer} status={status ?? offer.status}/>}
    </div>
  </div>;
}

/** Narxlar, muddat, yetkazish, avvalgi manzil, oferta roziligi va «Buyurtma berish». Hamma son — serverdan. */
function OfferBuy({ token, offer, onStatus, onGone, onDone }: {
  token: string; offer: RepeatOfferDto; onStatus: (status: RepeatOfferStatus) => void;
  onGone: (kind: "invalid" | "unavailable") => void; onDone: (result: RepeatOfferOrderedDto) => void;
}) {
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const [failure, setFailure] = useState<OfferOrderFailure | null>(null);
  const [sending, setSending] = useState(false);
  const busy = useRef(false);
  const consentRef = useRef<HTMLInputElement>(null);
  const saving = offerSaving(offer);
  const center = offer.whereDeliver === "CENTER";

  const submit = async () => {
    if (busy.current) return;
    if (!consent) { setConsentError(true); consentRef.current?.focus(); return; }
    busy.current = true;
    setSending(true);
    setFailure(null);
    try {
      onDone(await repeatOfferService.order(token, { consentVersion: LEGAL_VERSION }));
    } catch (error) {
      const found = offerOrderFailure(error);
      if (found.kind === "status") onStatus(found.status);
      else if (found.kind === "invalid" || found.kind === "unavailable") onGone(found.kind);
      else setFailure(found);
    } finally {
      busy.current = false;
      setSending(false);
    }
  };

  return <section className="offer__buy" aria-labelledby="taklif-narx">
    <p className="offer__lead">{T.lead}</p>
    <div className="offer__prices">
      <p className="offer__regular"><span>{T.regular}</span><del>{som(offer.regularPrice)}</del></p>
      <p className="offer__price" id="taklif-narx"><span>{T.price}</span><b>{som(offer.offerPrice)}</b></p>
      {saving !== null && <p className="chip-status chip-status--joyida offer__saving">{T.saving(som(saving))}</p>}
    </div>
    <p className="offer__until">{T.until(formatDateTime(offer.expiresAt))}</p>

    <div className="offer__totals">
      <p className="cart-totals__row"><span>{offer.product.name}, 1 ta</span><b>{som(offer.offerPrice)}</b></p>
      <p className="cart-totals__row"><span>{T.delivery(center)}</span><b>{offer.deliveryFee === null ? T.deliveryUnknown : deliveryPrice(offer.deliveryFee)}</b></p>
      <p className="cart-totals__total">{offer.totalAmount === null ? T.totalUnknown(som(offer.offerPrice)) : T.total(som(offer.totalAmount))}</p>
      <p className="cart-totals__pay"><CheckIcon size={20} width={2.2}/>{PAY_ON_RECEIPT}</p>
    </div>

    <div className="offer__place">
      <p className="offer__place-label">{T.place}</p>
      <p>{offer.place ? T.placeText(offer.place.regionName, offer.place.districtName) : T.placeNone}</p>
      <p className="offer__muted">{T.placeNote}</p>
    </div>

    <div className="offer__consent">
      <label className={`check${consentError ? " is-invalid" : ""}`}>
        <input ref={consentRef} id={CONSENT_ID} type="checkbox" checked={consent} aria-invalid={consentError || undefined}
          aria-describedby={consentError ? `${CONSENT_ID}-xato` : undefined}
          onChange={(event) => { setConsent(event.target.checked); if (event.target.checked) setConsentError(false); }}/>
        <span>{T.consent} <Link href="/oferta" target="_blank" rel="noopener">Ommaviy oferta</Link></span>
      </label>
      {consentError && <FieldError id={CONSENT_ID} error={T.consentError}/>}
    </div>
    {failure && <div className="alert-box offer__alert" role="alert"><AlertIcon/><span>{failure.kind === "rate" ? T.rate : T.server}</span></div>}
    <button className="btn btn--primary btn--block btn--lg offer__order" type="button" disabled={sending} aria-busy={sending || undefined} onClick={() => void submit()}>
      {sending ? T.sending : T.order}
    </button>
    <p className="offer__muted">{T.orderNote}</p>
    {offer.phoneMasked && <p className="offer__muted">{T.phone(offer.phoneMasked)}</p>}
  </section>;
}

/** Muddati o‘tgan, tovar tugagan yoki buyurtma berilgan: narx chiqmaydi, keyingi qadam havolasi. */
function OfferClosed({ offer, status }: { offer: RepeatOfferDto; status: RepeatOfferStatus }) {
  const view = status === "SOLD_OUT" ? { title: T.soldOut, text: T.soldOutText, href: "/katalog", link: T.catalog }
    : status === "ORDERED" ? { title: T.ordered, text: T.orderedText, href: "/buyurtmalarim", link: T.orders }
      : { title: T.expired, text: T.expiredText, href: `/product/${encodeURIComponent(offer.product.id)}`, link: T.product };
  return <section className="notice-card offer__closed" aria-labelledby="taklif-holat">
    <h2 className="notice-card__title" id="taklif-holat"><AlertIcon size={24}/><span>{view.title}</span></h2>
    <p>{view.text}</p>
    <Link className="btn btn--block offer__closed-link" href={view.href}>{view.link}</Link>
  </section>;
}

/** Buyurtma qabul qilindi: operator qo‘ng‘iroq qilib tasdiqlaydi (avvalgi manzil tekshiriladi). */
function OfferDone({ result }: { result: RepeatOfferOrderedDto }) {
  return <div className="wrap confirm offer-done">
    <ResultCard title={T.done}><p>{T.doneText}</p></ResultCard>
    {result.merged && <p className="thanks__note"><PhoneIcon/><span>{T.merged}</span></p>}
    <div className="notice-card"><CallHours/></div>
    <NextSteps steps={NEXT_STEPS.CALL}/>
    <Link className="btn btn--block result-other" href="/katalog">Boshqa tovarlarni ko‘rish</Link>
  </div>;
}

function Plain({ title, text, href, link, alert }: { title: string; text: string; href: string; link: string; alert?: boolean }) {
  return <div className="wrap confirm">
    <section className="confirm-plain offer-plain" role={alert ? "alert" : undefined}>
      <h1>{title}</h1>
      <p>{text}</p>
      <Link className="btn btn--block confirm-plain__home" href={href}>{link}</Link>
    </section>
  </div>;
}
