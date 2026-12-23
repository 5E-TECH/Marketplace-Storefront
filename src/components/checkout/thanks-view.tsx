"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { parseLastOrder, readLastOrderRaw, type LastOrder } from "@/lib/last-order";
import { SUBSCRIBE_ENABLED, telegramBotUrl, type MarketingConsentText } from "@/lib/marketing";
import { isOffHours, NEXT_STEPS, RESULT_TEXTS } from "@/lib/order-result";
import { PAY_ON_RECEIPT } from "@/lib/site";
import { deliveryPrice, som } from "../cart/cart-totals";
import { CheckIcon, PhoneIcon } from "../icons";
import { ObunaCard } from "../marketing/subscribe-block";
import { CallCard, NextSteps, ResultCard, SmsCard } from "./order-result";

const noop = () => () => {};

/**
 * «Rahmat» (sf-sayt-sorov-qabul): ikki usul — «Qo‘ng‘iroq qiling» va «SMS orqali» (ega qarori 2026-11-10); SMS so‘ralib
 * backend CALL qaytarsa — sq-3 izohi; qo‘ng‘iroq ish vaqtidan tashqarida — sq-1. Ma’lumot shu oynadagi oxirgi arizadan
 * (`lib/last-order.ts`); yo‘q bo‘lsa (boshqa oyna yoki to‘g‘ridan-to‘g‘ri ochilgan) — bosh sahifa.
 * SF-14: tasdiq kartasi ostida obuna kartasi (sf-obuna, rahmat-9 / rahmat-10) — `consent` rozilik matni (serverdan).
 */
export function ThanksView({ consent = null }: { consent?: MarketingConsentText | null }) {
  const router = useRouter();
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const raw = useSyncExternalStore(noop, readLastOrderRaw, () => null);
  const order = useMemo(() => parseLastOrder(raw), [raw]);
  const offHours = useMemo(() => mounted && isOffHours(), [mounted]);

  useEffect(() => { if (mounted && !order) router.replace("/"); }, [mounted, order, router]);

  if (!order) return <div className="wrap thanks thanks--empty" aria-busy="true"/>;
  return <OrderThanks order={order} offHours={offHours} consent={consent}/>;
}

export function OrderThanks({ order, offHours, consent = null }: { order: LastOrder; offHours: boolean; consent?: MarketingConsentText | null }) {
  const sms = order.confirmMode === "SMS";
  const downgraded = order.requested === "SMS" && !sms;
  return <div className="wrap thanks">
    <div className="thanks__main">
      <ResultCard title={RESULT_TEXTS.thanks(order.name)}><p>{RESULT_TEXTS.accepted}</p></ResultCard>
      {downgraded && <p className="thanks__note"><PhoneIcon/><span>{RESULT_TEXTS.smsDowngraded}</span></p>}
      {sms ? <SmsCard phone={order.phone}/> : <CallCard phone={order.phone} offHours={offHours}/>}
      <ObunaCard granted={order.marketing === true} phone={order.phone} consent={consent} telegram={telegramBotUrl()} enabled={SUBSCRIBE_ENABLED}/>
    </div>
    <div className="thanks__side">
      <div className="thanks__summary">
        {order.items.map((item, index) => <p className="thanks__row" key={`${item.name}-${index}`}>
          <span>{item.name}{item.quantity > 1 ? `, ${item.quantity} ta` : ""}</span><b>{som(item.total)}</b>
        </p>)}
        <p className="thanks__row">
          <span>Yetkazish, {order.mode === "eshik" ? "eshikkacha" : "markazgacha"}</span>
          <b>{order.delivery === null ? "og‘irlikka qarab" : deliveryPrice(order.delivery)}</b>
        </p>
        <p className="thanks__total">Jami {som(order.total)}</p>
        <p className="thanks__total-note">{sms ? RESULT_TEXTS.totalSms : RESULT_TEXTS.totalCall}</p>
        <p className="thanks__pay"><CheckIcon size={20} width={2.2}/>{PAY_ON_RECEIPT}</p>
        {order.address && <>
          <p className="thanks__address-label">{RESULT_TEXTS.address}</p>
          <p>{order.address}</p>
        </>}
      </div>
      <NextSteps steps={NEXT_STEPS[sms ? "SMS" : "CALL"]}/>
      <Link className="btn btn--block result-other" href="/katalog">{RESULT_TEXTS.other}</Link>
    </div>
  </div>;
}
