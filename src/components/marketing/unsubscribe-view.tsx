"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ApiError } from "@/lib/api";
import { resultState, unsubscribeFailure, UNSUBSCRIBE_TEXTS as T, type UnsubscribeState } from "@/lib/marketing";
import { marketingService } from "@/services/marketing.service";
import { ResultCard } from "../checkout/order-result";
import { AlertIcon, MessageIcon } from "../icons";

/** JS siz «Obunadan chiqish» (oddiy forma) — `app/api/obuna/chiqish/route.ts` natijani `?holat=` bilan qaytaradi. */
export const UNSUBSCRIBE_FORM_ACTION = "/api/obuna/chiqish";

/**
 * Obunadan chiqish sahifasi (№26): so‘rash → chiqildi; avval chiqqan; havola ishlamadi; xato bo‘lsa qayta urinish.
 * «Qayta obuna» — alohida yo‘l yo‘q: BE-108 qoidasi bo‘yicha formadagi belgi rozilikni qayta yoqadi (matnda shu).
 */
export function UnsubscribeView({ token, initial, phone }: { token: string; initial: UnsubscribeState; phone: string | null }) {
  const [state, setState] = useState<UnsubscribeState>(initial);
  const [masked, setMasked] = useState(phone);
  const [sending, setSending] = useState(false);
  const busy = useRef(false);

  const submit = async () => {
    if (busy.current) return;
    busy.current = true;
    setSending(true);
    try {
      const result = await marketingService.unsubscribe(token);
      setMasked(result.phoneMasked);
      setState(resultState(result.alreadyUnsubscribed));
    } catch (error) {
      setState(unsubscribeFailure(error instanceof ApiError ? error.status : undefined));
    } finally {
      busy.current = false;
      setSending(false);
    }
  };

  let body;
  if (state === "done") body = <>
    <ResultCard title={T.done}><p>{T.doneText(masked)}</p></ResultCard>
    <Aftercare/>
    <Link className="btn btn--block result-other" href="/katalog">{T.catalog}</Link>
  </>;
  else if (state === "already") body = <>
    <section className="confirm-plain">
      <h1>{T.already}</h1>
      <p>{T.alreadyText(masked)}</p>
    </section>
    <Aftercare/>
    <Link className="btn btn--block result-other" href="/">{T.home}</Link>
  </>;
  else if (state === "invalid") body = <section className="confirm-plain">
    <h1>{T.invalid}</h1>
    <p>{T.invalidText}</p>
    <p>{T.orderSms}</p>
    <Link className="btn btn--block confirm-plain__home" href="/">{T.home}</Link>
  </section>;
  else body = <section className="confirm-plain unsubscribe">
    <h1>{T.ask}</h1>
    <p>{T.askText(masked)}</p>
    <p>{T.orderSms}</p>
    {state === "failed" && <div className="alert-box confirm-plain__alert" role="alert"><AlertIcon/><span>{T.askFailed}</span></div>}
    <form className="confirm-plain__form" method="post" action={UNSUBSCRIBE_FORM_ACTION} onSubmit={(event) => { event.preventDefault(); void submit(); }}>
      <input type="hidden" name="token" value={token}/>
      <button className="btn btn--block confirm-plain__submit" type="submit" disabled={sending} aria-busy={sending || undefined}>{sending ? T.sending : T.askButton}</button>
    </form>
  </section>;

  return <div className="wrap confirm">{body}</div>;
}

/** Chiqqandan keyin: buyurtma SMS lari kelaveradi va qayta obuna yo‘li (formadagi belgi). */
function Aftercare() {
  return <section className="unsubscribe-after" aria-labelledby="qayta-obuna">
    <p className="unsubscribe-after__note"><MessageIcon/><span>{T.orderSms}</span></p>
    <h2 id="qayta-obuna">{T.resubscribeTitle}</h2>
    <p>{T.resubscribe}</p>
  </section>;
}
