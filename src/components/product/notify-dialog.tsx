"use client";

import Image from "next/image";
import { useId, useRef, useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import { formatPhoneFull, PHONE_TEXTS, toE164 } from "@/lib/phone";
import { getSafeImageSrc } from "@/lib/product-storage";
import { notifyService } from "@/services/notify.service";
import type { Product } from "@/types/commerce";
import { PhoneField } from "../form/phone-field";
import { AlertIcon, CheckIcon } from "../icons";
import { Modal } from "../ui";

const SEND_ERROR = "Yozib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.";

/**
 * «Qaytganda xabar beramiz» oynasi (sf-sayt-mahsulot mah-2) [taklif — 60-qaror]: telefonda pastdan varaq, kompyuterda
 * o‘rtada. Raqam va rozilik — majburiy; yozilgach «Yozib qo‘ydik». API: `notifyService.subscribe` (BE-34 da hali yo‘q).
 */
export function NotifyDialog({ product, onClose }: { product: Product; onClose: () => void }) {
  const id = useId();
  const phoneRef = useRef<HTMLInputElement>(null);
  const [digits, setDigits] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<{ phone?: string; consent?: string; send?: string }>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const phone = toE164(digits);
    const next = { phone: phone ? undefined : PHONE_TEXTS.incomplete, consent: consent ? undefined : PHONE_TEXTS.consent };
    setErrors(next);
    if (!phone) { phoneRef.current?.focus(); return; }
    if (!consent) return;
    setSending(true);
    try {
      await notifyService.subscribe(product.id, phone);
      setDone(phone);
    } catch (error) {
      // 400 — backend operator kodini rad etdi (landing forma-5 bilan bir xil).
      setErrors(error instanceof ApiError && error.status === 400 ? { phone: PHONE_TEXTS.operator } : { send: SEND_ERROR });
    } finally { setSending(false); }
  };

  if (done) return <Modal open title="Yozib qo‘ydik" onClose={onClose} className="modal--sheet notify" layerClassName="modal-layer--sheet">
    <div className="notify__done" role="status"><CheckIcon/><span>{product.name} sotuvga qaytganda <span className="nowrap">{formatPhoneFull(done)}</span> raqamiga bitta SMS yuboramiz.</span></div>
    <p className="notify__note">Boshqa xabar yubormaymiz.</p>
    <button className="btn btn--block notify__close" type="button" onClick={onClose} data-autofocus>Yopish</button>
  </Modal>;

  return <Modal open title="Qaytganda xabar beramiz" description="Tovar sotuvga qaytsa, bitta SMS yuboramiz." onClose={onClose} dismissible={!sending} className="modal--sheet notify" layerClassName="modal-layer--sheet">
    <form className="notify__form" onSubmit={(event) => void submit(event)} noValidate>
      <div className="notify__product">
        <Image src={getSafeImageSrc(product.image)} alt="" width={48} height={48}/>
        <span><span>{product.name}</span><span className="chip-status chip-status--etibor">Vaqtincha yo‘q</span></span>
      </div>
      <PhoneField id={`${id}-tel`} ref={phoneRef} digits={digits} onChange={(value) => { setDigits(value); if (errors.phone) setErrors((current) => ({ ...current, phone: undefined })); }}
        error={errors.phone} hint="Tovar qaytganda shu raqamga SMS keladi." autoFocus/>
      <div>
        <label className="check">
          <input type="checkbox" checked={consent} aria-invalid={errors.consent ? true : undefined} aria-describedby={errors.consent ? `${id}-rozilik` : undefined}
            onChange={(event) => { setConsent(event.target.checked); if (event.target.checked) setErrors((current) => ({ ...current, consent: undefined })); }}/>
          <span>Tovar sotuvga qaytgani haqida SMS olishga roziman.</span>
        </label>
        {errors.consent && <p className="field__error" id={`${id}-rozilik`}><AlertIcon size={18}/><span>{errors.consent}</span></p>}
      </div>
      {errors.send && <div className="alert-box" role="alert"><AlertIcon/><span>{errors.send}</span></div>}
      <button className="btn btn--block" type="submit" disabled={sending} aria-busy={sending || undefined}>{sending ? "Yuborilmoqda…" : "Menga xabar bering"}</button>
      <p className="notify__note notify__note--small">Raqamingiz faqat shu xabar uchun ishlatiladi.</p>
    </form>
  </Modal>;
}
