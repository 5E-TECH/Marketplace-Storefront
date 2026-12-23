"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { subscribeFailure, SUBSCRIBE_TEXTS as T, type MarketingConsentText, type SubscribeFailure, type SubscribeResult } from "@/lib/marketing";
import { formatPhoneFull, PHONE_TEXTS, toE164 } from "@/lib/phone";
import { marketingService } from "@/services/marketing.service";
import { PhoneField } from "../form/phone-field";
import { AlertIcon, CheckIcon, MessageIcon, TelegramIcon } from "../icons";
import { Modal } from "../ui/modal";
import { ConsentCheck } from "./consent-check";

type Common = {
  /** `GET /marketing-consent` — yuklanmagan bo‘lsa `null`: SMS belgisi chiqmaydi (matnsiz rozilik so‘ralmaydi). */
  consent: MarketingConsentText | null;
  /** Mijoz Telegram boti (`telegramBotUrl()`); yo‘q — Telegram yo‘li chiqmaydi. */
  telegram: string | null;
  /** Saytdan obuna yo‘li yoqilganmi (`SUBSCRIBE_ENABLED`). */
  enabled: boolean;
};

/**
 * «Rahmat» sahifasidagi obuna kartasi (sf-obuna №312; holat-matnlari rahmat-9, rahmat-10):
 * - `granted` — formada reklama roziligi berilgan: «Takliflar haqida xabar olasiz» va to‘xtatish yo‘li (har SMS dagi havola);
 * - aks holda — «Ikkinchi xarid — qayta xarid narxida»: Telegram (bot bo‘lsa), «SMS orqali» oynasi (yo‘l yoqilgan bo‘lsa),
 *   bo‘lmasa — keyingi buyurtmada formadagi belgi. «Batafsil» — `/obuna`.
 */
export function ObunaCard({ granted, phone, consent, telegram, enabled }: Common & { granted: boolean; phone: string }) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<SubscribeResult | null>(null);
  if (granted || saved?.subscribed) return <section className="obuna-card" aria-labelledby="obuna-sarlavha">
    <h2 id="obuna-sarlavha">{saved ? (saved.alreadySubscribed ? T.already : T.done) : T.grantedTitle}</h2>
    <p>{saved ? (saved.alreadySubscribed ? T.alreadyText(formatPhoneFull(phone)) : T.doneText(formatPhoneFull(phone))) : T.grantedText}</p>
    <p className="obuna-card__small">{T.grantedStop}</p>
  </section>;
  const sms = enabled && consent;
  return <section className="obuna-card" aria-labelledby="obuna-sarlavha">
    <h2 id="obuna-sarlavha">{T.offerTitle}</h2>
    <p>{T.offerText} {sms || telegram ? T.offerChoose : T.offerHow}</p>
    {telegram && <a className="btn btn--block obuna-card__btn" href={telegram} target="_blank" rel="noopener noreferrer"><TelegramIcon/>{T.telegram}</a>}
    {sms && <button className="btn btn--block obuna-card__btn" type="button" onClick={() => setOpen(true)}><MessageIcon/>{T.sms}</button>}
    <p className="obuna-card__small">{T.offerSmall} <Link href="/obuna">{T.more}</Link></p>
    {sms && open && <SubscribeDialog phone={phone} consent={consent} telegram={telegram} onClose={() => setOpen(false)} onSaved={(result) => { setSaved(result); setOpen(false); }}/>}
  </section>;
}

/** rahmat-11 «Takliflarni qayerda olasiz?»: Telegram (bo‘lsa) va SMS belgisi — oldindan qo‘yilmagan. */
function SubscribeDialog({ phone, consent, telegram, onClose, onSaved }: { phone: string; consent: MarketingConsentText; telegram: string | null; onClose: () => void; onSaved: (result: SubscribeResult) => void }) {
  const id = useId();
  const [checked, setChecked] = useState(false);
  const [needCheck, setNeedCheck] = useState(false);
  const [failure, setFailure] = useState<SubscribeFailure | null>(null);
  const [sending, setSending] = useState(false);
  const busy = useRef(false);

  const save = async () => {
    if (busy.current) return;
    if (!checked) { setNeedCheck(true); return; }
    busy.current = true;
    setSending(true);
    setFailure(null);
    try {
      onSaved(await marketingService.subscribe(phone, consent.version));
    } catch (error) {
      setFailure(subscribeFailure(error));
    } finally {
      busy.current = false;
      setSending(false);
    }
  };

  return <Modal open title={T.dialogTitle} description={T.offerText} onClose={onClose} dismissible={!sending} className="modal--sheet obuna-dialog" layerClassName="modal-layer--sheet">
    {telegram && <div className="obuna-dialog__box">
      <p className="obuna-dialog__name">Telegram</p>
      <p>{T.telegramHint}</p>
      <a className="btn btn--block" href={telegram} target="_blank" rel="noopener noreferrer"><TelegramIcon/>{T.telegramOpen}</a>
    </div>}
    <div className="obuna-dialog__box">
      <p className="obuna-dialog__name">SMS</p>
      <p className="obuna-dialog__phone">{formatPhoneFull(phone)}</p>
      <ConsentCheck id={`${id}-sms`} consent={consent} checked={checked} error={needCheck ? T.needCheck : null}
        onChange={(value) => { setChecked(value); if (value) setNeedCheck(false); }}/>
    </div>
    <p className="obuna-card__small">{T.window}</p>
    {failure && <div className="alert-box" role="alert"><AlertIcon/><span>{T.failed[failure]}</span></div>}
    <div className="obuna-dialog__actions">
      <button className="btn" type="button" onClick={onClose} disabled={sending}>{T.later}</button>
      <button className="btn btn--primary" type="button" onClick={() => void save()} disabled={sending} aria-busy={sending || undefined}>{sending ? T.saving : T.save}</button>
    </div>
  </Modal>;
}

/** «Rozilik matni» oynasi (№312 oynasi): to‘liq matn — formadagi belgi yonidagi bilan bir xil. */
export function ConsentTextDialog({ consent, onClose }: { consent: MarketingConsentText; onClose: () => void }) {
  return <Modal open title={T.consentTitle} onClose={onClose} className="modal--sheet obuna-dialog" layerClassName="modal-layer--sheet">
    <p className="obuna-dialog__text">{consent.text}</p>
    <p className="obuna-card__small">{T.window}</p>
    <button className="btn btn--block" type="button" onClick={onClose} data-autofocus>{T.close}</button>
  </Modal>;
}

/**
 * `/obuna` sahifasi bloki (№312): qayta xarid narxi, obuna yo‘llari, to‘xtatish, rozilik matni. Saytdan obuna yo‘li
 * yoqilgan bo‘lsa — telefon va belgi bilan forma (yozildi, allaqachon obuna, xato); o‘chiq bo‘lsa — yo‘riqnoma.
 */
export function SubscribeSection({ consent, telegram, enabled }: Common) {
  const [digits, setDigits] = useState("");
  const [checked, setChecked] = useState(false);
  const [errors, setErrors] = useState<{ phone?: string; check?: string }>({});
  const [failure, setFailure] = useState<SubscribeFailure | null>(null);
  const [result, setResult] = useState<SubscribeResult | null>(null);
  const [sending, setSending] = useState(false);
  const [textOpen, setTextOpen] = useState(false);
  const busy = useRef(false);
  const form = enabled && consent;

  const submit = async () => {
    if (busy.current || !consent) return;
    const phone = toE164(digits);
    const found = { ...(phone ? {} : { phone: PHONE_TEXTS.incomplete }), ...(checked ? {} : { check: T.needCheck }) };
    setErrors(found);
    if (!phone || !checked) { document.getElementById(phone ? "obuna-rozilik" : "obuna-telefon")?.focus(); return; }
    busy.current = true;
    setSending(true);
    setFailure(null);
    try {
      setResult(await marketingService.subscribe(phone, consent.version));
    } catch (error) {
      const kind = subscribeFailure(error);
      if (kind === "phone") setErrors({ phone: T.failed.phone });
      else setFailure(kind);
    } finally {
      busy.current = false;
      setSending(false);
    }
  };

  return <div className="obuna">
    <section className="obuna-card obuna-card--page" aria-labelledby="obuna-narx">
      <h2 id="obuna-narx">{T.offerTitle}</h2>
      <p>{T.offerText}</p>
      <p className="obuna-card__small">{T.offerSmall}</p>
    </section>

    {result ? <section className="result-card obuna__done" role="status">
      <span className="result-card__icon"><CheckIcon size={28} width={2.6}/></span>
      <h2>{result.alreadySubscribed ? T.already : T.done}</h2>
      <p>{result.alreadySubscribed ? T.alreadyText(result.phoneMasked) : T.doneText(result.phoneMasked)}</p>
    </section> : form ? <form className="obuna__form" noValidate onSubmit={(event) => { event.preventDefault(); void submit(); }} aria-labelledby="obuna-sms">
      <h2 id="obuna-sms">SMS</h2>
      <PhoneField id="obuna-telefon" digits={digits} error={errors.phone} label={T.phoneLabel} onChange={(value) => { setDigits(value); setErrors((current) => ({ ...current, phone: undefined })); }}/>
      <ConsentCheck id="obuna-rozilik" consent={consent} checked={checked} error={errors.check}
        onChange={(value) => { setChecked(value); if (value) setErrors((current) => ({ ...current, check: undefined })); }}/>
      <p className="obuna-card__small">{T.window}</p>
      {failure && <div className="alert-box" role="alert"><AlertIcon/><span>{T.failed[failure]}</span></div>}
      <button className="btn btn--primary btn--block btn--lg" type="submit" disabled={sending} aria-busy={sending || undefined}>{sending ? T.saving : T.subscribe}</button>
    </form> : <section className="obuna__how" aria-labelledby="obuna-qanday">
      <h2 id="obuna-qanday">{T.how}</h2>
      <p>{T.howSms}</p>
      {telegram && <p>{T.howTelegram}</p>}
      <Link className="btn btn--block obuna__catalog" href="/katalog">Katalogni ochish</Link>
    </section>}

    {telegram && !result && <section className="obuna-card" aria-labelledby="obuna-telegram">
      <h2 id="obuna-telegram">Telegram</h2>
      <p>{T.telegramHint}</p>
      <a className="btn btn--block obuna-card__btn" href={telegram} target="_blank" rel="noopener noreferrer"><TelegramIcon/>{T.telegramOpen}</a>
    </section>}

    <section className="obuna__how" aria-labelledby="obuna-toxtatish">
      <h2 id="obuna-toxtatish">{T.stop}</h2>
      <p>{T.stopText}</p>
      <p className="obuna-card__small">{T.window}</p>
      {consent
        ? <button className="btn btn--ghost obuna__text-link" type="button" onClick={() => setTextOpen(true)}>{T.consentOpen}</button>
        : <p className="obuna-card__small">{T.noText}</p>}
    </section>
    {consent && textOpen && <ConsentTextDialog consent={consent} onClose={() => setTextOpen(false)}/>}
  </div>;
}
