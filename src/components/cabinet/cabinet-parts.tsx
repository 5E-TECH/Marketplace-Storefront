import Link from "next/link";
import type { ReactNode } from "react";
import { formatLocalDate } from "@/lib/format";
import { formatPhoneFull } from "@/lib/phone";
import { canRepeat, itemsLine, orderSteps, orderTitle, safeTrackUrl, statusView, totalLine } from "@/lib/customer-orders";
import type { CustomerOrderDto } from "@/types/storefront-api";
import { AlertIcon, ChevronRightIcon, RetryIcon, SpinnerIcon } from "../icons";
import { RepeatOrder } from "./repeat-order";

/**
 * Mijoz kabineti bo‘laklari (SF-13). Taxtalar (DZ-15) chizilmagan — S2 sayt uslubi: «rahmat» sahifasi kartalari,
 * savat qatorlari, holat chiplari, huquqiy sahifa yo‘l satri.
 */

/** Sarlavha: nom, kirgan raqam, «Buyurtmalarim | Profil» va «Chiqish» (oddiy forma — JS siz ham ishlaydi). */
export function CabinetHead({ title, phone, current, crumbs }: { title: string; phone: string | null; current: "orders" | "profile"; crumbs?: ReactNode }) {
  return <div className="cabinet-head">
    {crumbs}
    <div className="cabinet-head__row">
      <div className="cabinet-head__title">
        <h1>{title}</h1>
        {phone && <p className="cabinet-head__phone">Raqam: <b className="nowrap">{formatPhoneFull(phone)}</b></p>}
      </div>
      <form action="/api/kabinet/chiqish" method="post" className="cabinet-head__logout">
        <button className="btn btn--ghost" type="submit">Chiqish</button>
      </form>
    </div>
    <nav className="cabinet-nav" aria-label="Kabinet">
      <Link className="chip" href="/buyurtmalarim" aria-current={current === "orders" ? "page" : undefined}>Buyurtmalarim</Link>
      <Link className="chip" href="/profil" aria-current={current === "profile" ? "page" : undefined}>Profil</Link>
    </nav>
  </div>;
}

export function StatusChip({ status }: { status: string }) {
  const view = statusView(status);
  return <span className={`chip-status chip-status--${view.tone}`}>{view.label}</span>;
}

/** «Buyurtmalarim» kartasi: raqam, sana, holat, tovarlar, jami, trek; butun karta tafsilotga havola. */
export function OrderCard({ order }: { order: CustomerOrderDto }) {
  const href = `/buyurtmalarim/${encodeURIComponent(order.id)}`;
  const track = order.parcels.find((parcel) => parcel.trackingNumber);
  return <li className="order-card">
    <div className="order-card__top">
      <h3 className="order-card__title"><Link href={href}>{orderTitle(order)}</Link></h3>
      <StatusChip status={order.status}/>
    </div>
    <p className="order-card__date">{formatLocalDate(order.createdAt)}</p>
    <p className="order-card__items">{itemsLine(order.items)}</p>
    <p className="order-card__sum">{totalLine(order)}</p>
    {track && <p className="order-card__track">Trek: <b>{track.trackingNumber}</b></p>}
    <div className="order-card__actions">
      <Link className="order-card__more" href={href} aria-hidden="true" tabIndex={-1}>Batafsil<ChevronRightIcon size={18}/></Link>
      {canRepeat(order) && <RepeatOrder order={order} className="order-card__repeat"/>}
    </div>
  </li>;
}

/** Holatlar chizig‘i (storefront-brief §5.13): bajarilgan — 4 px, hozirgi — 6 px va «· hozir», keyingi — kulrang. */
export function OrderSteps({ order }: { order: Pick<CustomerOrderDto, "status" | "orderNumber"> }) {
  const { steps, end } = orderSteps(order);
  return <div className="order-steps">
    <ol className="order-steps__list">
      {steps.map((step) => <li key={step.label} className={`order-steps__step is-${step.state}`} aria-current={step.state === "current" ? "step" : undefined}>
        <span>{step.label}{step.state === "current" && <span className="order-steps__now"> · hozir</span>}</span>
      </li>)}
    </ol>
    {end && <p className={`order-steps__end chip-status chip-status--${end.tone}`}>{end.label}</p>}
  </div>;
}

/** Trek: posilkalar (og‘ir buyurtma — ikkita, BE-95); havola faqat http(s). */
export function Parcels({ parcels }: { parcels: CustomerOrderDto["parcels"] }) {
  const tracked = parcels.filter((parcel) => parcel.trackingNumber);
  if (!tracked.length) return <p className="order-detail__muted">Posilka yo‘lga chiqqanda trek raqami bilan SMS keladi.</p>;
  return <ul className="order-parcels">
    {tracked.map((parcel, index) => {
      const url = safeTrackUrl(parcel.trackingUrl);
      return <li key={`${parcel.trackingNumber}-${index}`}>
        <span>{tracked.length > 1 ? `${index + 1}-posilka` : "Posilka"} · trek <b>{parcel.trackingNumber}</b></span>
        {url && <a href={url} target="_blank" rel="noopener noreferrer">Elchi Pochtada kuzatish</a>}
      </li>;
    })}
    {tracked.length > 1 && <li className="order-parcels__note">Buyurtma og‘ir — ikki posilkada keladi.</li>}
  </ul>;
}

/** Yuklab bo‘lmadi: xato va «Qayta urinish» (shu sahifani qayta ochadi — JS siz ham). */
export function LoadFailed({ href, text }: { href: string; text: string }) {
  return <div className="cabinet-state">
    <div className="alert-box" role="alert"><AlertIcon/><span>{text}</span></div>
    <a className="btn btn--block cabinet-state__retry" href={href}><RetryIcon size={18}/>Qayta urinish</a>
  </div>;
}

/** «Buyurtmalarim» yuklanmoqda (№23 holati): savat yuklanishi uslubida — holat qatori va ikki karta o‘rni. */
export function OrdersLoading() {
  return <div className="cabinet-loading">
    <p className="cart-loading__status" role="status"><SpinnerIcon className="spinner"/>Buyurtmalar yuklanmoqda…</p>
    <div aria-hidden="true">
      {[0, 1].map((row) => <div className="cabinet-loading__card" key={row}><i/><i/><i/></div>)}
    </div>
  </div>;
}
