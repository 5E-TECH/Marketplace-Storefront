"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api";
import { failureState, NEXT_STEPS, RESULT_TEXTS, type ConfirmState } from "@/lib/order-result";
import { orderService } from "@/services/site-order.service";
import { AlertIcon, SpinnerIcon } from "../icons";
import { CallHours, NextSteps, NoticeCard, ResultCard } from "./order-result";

/** JS siz tasdiqlash (sq-9): oddiy forma serverga — `app/api/buyurtma/tasdiq/route.ts` natijani `?holat=` bilan qaytaradi. */
export const CONFIRM_FORM_ACTION = "/api/buyurtma/tasdiq";

/**
 * SMS dagi havola (sf-sayt-sorov-qabul sq-5 … sq-9): havola o‘zi tasdiqlamaydi — sahifa ochilgach brauzer
 * `POST /storefront/orders/confirm` yuboradi (SMS ilovalari havolani oldindan ochsa ham buyurtma o‘z-o‘zidan
 * tasdiqlanmaydi); JS siz — «Buyurtmani tasdiqlash» tugmasi. Takror ochilsa — «tasdiqlandi».
 */
export function ConfirmView({ token, initial }: { token: string; initial: ConfirmState | null }) {
  const [state, setState] = useState<ConfirmState>(initial ?? "pending");
  const started = useRef(false);

  const confirm = useCallback(async () => {
    setState("pending");
    try {
      await orderService.confirm(token);
      setState("confirmed");
    } catch (error) {
      setState(failureState(error instanceof ApiError ? error.status : undefined));
    }
  }, [token]);

  useEffect(() => {
    if (initial || started.current) return;
    started.current = true;
    // Holat so‘rov javobidan keyin o‘rnatiladi — effekt ichida sinxron setState yo‘q.
    void Promise.resolve().then(confirm);
  }, [confirm, initial]);

  let body;
  if (state === "pending") body = <>
    <div className="confirm-status" role="status"><SpinnerIcon size={24} className="spinner"/><span>{RESULT_TEXTS.confirming}</span></div>
    {/* JS o‘chiq bo‘lsa «tasdiqlanmoqda» to‘xtab qoladi — o‘rniga tugma (sq-9). */}
    <noscript><style>{".confirm-status{display:none}"}</style><ConfirmAsk token={token}/></noscript>
  </>;
  else if (state === "confirmed") body = <>
    <ResultCard title={RESULT_TEXTS.confirmed}><p>{RESULT_TEXTS.confirmedText}</p></ResultCard>
    <NextSteps steps={NEXT_STEPS.confirmed}/>
    <Link className="btn btn--block result-other" href="/katalog">{RESULT_TEXTS.other}</Link>
  </>;
  else if (state === "expired") body = <NoticeCard icon="phone" heading="h1" title={RESULT_TEXTS.expired}>
    <p>{RESULT_TEXTS.expiredText}</p>
    <CallHours/>
  </NoticeCard>;
  else if (state === "invalid") body = <section className="confirm-plain">
    <h1>{RESULT_TEXTS.invalid}</h1>
    <p>{RESULT_TEXTS.invalidText}</p>
    <Link className="btn btn--block confirm-plain__home" href="/">{RESULT_TEXTS.home}</Link>
  </section>;
  else body = <ConfirmAsk token={token} failed onConfirm={() => void confirm()}/>;

  return <div className="wrap confirm">{body}</div>;
}

/** «Buyurtmani tasdiqlaysizmi?» (sq-9): JS siz — forma, JS bilan (tarmoq xatosidan keyin) — qayta urinish. */
function ConfirmAsk({ token, failed, onConfirm }: { token: string; failed?: boolean; onConfirm?: () => void }) {
  return <section className="confirm-plain">
    <h1>{RESULT_TEXTS.ask}</h1>
    <p>{RESULT_TEXTS.askText}</p>
    {failed && <div className="alert-box confirm-plain__alert" role="alert"><AlertIcon/><span>{RESULT_TEXTS.askFailed}</span></div>}
    <form className="confirm-plain__form" method="post" action={CONFIRM_FORM_ACTION} onSubmit={onConfirm ? (event) => { event.preventDefault(); onConfirm(); } : undefined}>
      <input type="hidden" name="token" value={token}/>
      <button className="btn btn--primary btn--block confirm-plain__submit" type="submit">{RESULT_TEXTS.askButton}</button>
    </form>
    <p className="confirm-plain__note">{RESULT_TEXTS.smsSafe}</p>
  </section>;
}
