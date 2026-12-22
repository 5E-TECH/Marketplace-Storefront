"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useId, useRef, useState, type ReactNode } from "react";
import { ADDRESS_MAX_LENGTH, NAME_MAX_LENGTH, type RegionGroup } from "@/lib/address";
import { loginHref, safeNext } from "@/lib/customer-auth";
import {
  contactFieldErrors, contactPayload, displayName, REPEAT_TEXTS, repeatFailure, validateContact,
  type ContactField, type ContactValues, type RepeatFailure,
} from "@/lib/customer-orders";
import { LEGAL_VERSION } from "@/lib/legal";
import { useCartActions } from "@/providers/cart-provider";
import { customerService } from "@/services/customer.service";
import type { CustomerOrderDto, CustomerOrderRepeatedDto } from "@/types/storefront-api";
import { FieldError, SelectField, TextField } from "../form/text-field";
import { AlertIcon, CheckIcon, PhoneIcon } from "../icons";
import { Button, Modal } from "../ui";

/** Viloyat → tuman ro‘yxati sahifada bir marta (har kartaga alohida emas) — manzil so‘ralganda kerak. */
const RegionsContext = createContext<RegionGroup[] | null>(null);
export function RepeatScope({ regions, children }: { regions: RegionGroup[] | null; children: ReactNode }) {
  return <RegionsContext.Provider value={regions}>{children}</RegionsContext.Provider>;
}

type State = { kind: "ask" } | { kind: "contact" } | { kind: "done"; result: CustomerOrderRepeatedDto } | { kind: "failed"; failure: RepeatFailure };
const EMPTY: ContactValues = { name: "", region: "", district: "", address: "", mode: "markaz" };

const failureText = (failure: RepeatFailure): string => {
  if (failure.kind === "unavailable") return REPEAT_TEXTS.unavailable(failure.name);
  if (failure.kind === "rejected") return REPEAT_TEXTS.rejected;
  if (failure.kind === "gone") return REPEAT_TEXTS.gone;
  if (failure.kind === "rate") return REPEAT_TEXTS.rate;
  return REPEAT_TEXTS.server;
};

/**
 * «Qayta buyurtma» (№23 oynasi «qayta buyurtma tasdig‘i», №24): ikki yo‘l —
 * 1) «Buyurtma berish» — BE-107 `POST /customer/orders/{id}/repeat`: o‘sha tovarlar va soni, bugungi narx, avvalgi
 *    manzil; operator qo‘ng‘iroq qilib tekshiradi. Ochiq ariza bo‘lsa yangisi ochilmaydi (`merged`). Avvalgi manzilni
 *    ishlatib bo‘lmasa (400 `contact`) — shu oynada manzil so‘raladi;
 * 2) «Savatga solish» — tovarlar mehmon savatiga qo‘shiladi va savat ochiladi (sonini, manzilni o‘zgartirish uchun).
 */
export function RepeatOrder({ order, className = "" }: { order: CustomerOrderDto; className?: string }) {
  const regions = useContext(RegionsContext);
  const router = useRouter();
  const cart = useCartActions();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<State>({ kind: "ask" });
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const [contact, setContact] = useState<ContactValues>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<ContactField, string>>>({});
  const [busy, setBusy] = useState<"order" | "cart" | null>(null);
  const [cartNote, setCartNote] = useState<string | null>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const tree = regions ?? [];
  const districts = tree.find((region) => region.satoCode === contact.region)?.districts ?? [];
  const fieldId = (field: ContactField) => `${id}-${field}`;

  const reset = () => { setState({ kind: "ask" }); setConsentError(false); setErrors({}); setCartNote(null); };
  const close = () => { if (!busy) { setOpen(false); reset(); } };
  const change = (patch: Partial<ContactValues>) => {
    setContact((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      (Object.keys(patch) as (keyof ContactValues)[]).forEach((key) => { if (key !== "mode") delete next[key]; });
      if ("region" in patch) delete next.district;
      return next;
    });
  };

  const submit = async () => {
    if (busy) return;
    if (!consent) { setConsentError(true); consentRef.current?.focus(); return; }
    const asking = state.kind === "contact";
    if (asking) {
      const found = validateContact(contact);
      setErrors(found);
      const first = (["name", "region", "district", "address"] as ContactField[]).find((field) => found[field]);
      if (first) { document.getElementById(fieldId(first))?.focus(); return; }
    }
    setBusy("order");
    try {
      const result = await customerService.repeat(order.id, { confirmMode: "CALL", consentVersion: LEGAL_VERSION, ...(asking ? { contact: contactPayload(contact) } : {}) });
      setState({ kind: "done", result });
      router.refresh();
    } catch (error) {
      const failure = repeatFailure(error);
      if (failure.kind === "auth") {
        // Proksi 401 da cookie’ni o‘chirdi — kirgach shu sahifaga qaytadi.
        router.replace(loginHref(safeNext(`${window.location.pathname}${window.location.search}`), "muddat"));
        return;
      }
      if (failure.kind === "contact") { setState({ kind: "contact" }); return; }
      const fields = failure.kind === "fields" && asking ? contactFieldErrors(failure.body) : null;
      if (fields) { setErrors(fields); return; }
      setState({ kind: "failed", failure });
    } finally {
      setBusy(null);
    }
  };

  const toCart = async () => {
    if (busy) return;
    setBusy("cart");
    setCartNote(null);
    const skipped: string[] = [];
    try {
      for (const item of order.items) {
        const added = await cart.tryAdd({ product: { id: item.productId }, quantity: item.quantity });
        if (!added.ok && added.reason === "failed") { setCartNote(REPEAT_TEXTS.cartFailed); return; }
        if (!added.ok) skipped.push(displayName(item.name));
      }
      if (!skipped.length) { setOpen(false); router.push("/cart"); return; }
      setCartNote(REPEAT_TEXTS.cartPartial(skipped.join(", ")));
    } finally {
      setBusy(null);
    }
  };

  const done = state.kind === "done" ? state.result : null;
  const blocked = state.kind === "failed" && (state.failure.kind === "gone" || state.failure.kind === "rejected");
  const footer = done
    ? <Button variant="secondary" onClick={close}>{REPEAT_TEXTS.close}</Button>
    : <>
      <Button variant="secondary" onClick={() => void toCart()} loading={busy === "cart"} disabled={busy === "order"}>{busy === "cart" ? REPEAT_TEXTS.addingToCart : REPEAT_TEXTS.toCart}</Button>
      {!blocked && <Button onClick={() => void submit()} loading={busy === "order"} disabled={busy === "cart"} data-autofocus>{busy === "order" ? REPEAT_TEXTS.ordering : REPEAT_TEXTS.order}</Button>}
    </>;

  return <>
    <button className={`btn ${className}`.trim()} type="button" onClick={() => setOpen(true)}>{REPEAT_TEXTS.button}</button>
    <Modal open={open} title={REPEAT_TEXTS.title} onClose={close} dismissible={!busy} className="modal--repeat" footer={footer}
      description={done ? undefined : state.kind === "contact" ? REPEAT_TEXTS.contactText : REPEAT_TEXTS.ask}>
      {done ? <RepeatDone result={done} onNavigate={() => setOpen(false)}/> : <>
        <ul className="repeat__items">
          {order.items.map((item, index) => <li key={`${item.productId}-${index}`}><span>{displayName(item.name)}</span><b>{item.quantity} ta</b></li>)}
        </ul>
        {state.kind === "contact"
          ? <fieldset className="repeat__contact">
            <legend>{REPEAT_TEXTS.contactTitle}</legend>
            <TextField id={fieldId("name")} label="Ismingiz" value={contact.name} autoComplete="name" maxLength={NAME_MAX_LENGTH} error={errors.name} onChange={(name) => change({ name })}/>
            <SelectField id={fieldId("region")} label="Viloyat" placeholder="Viloyatni tanlang" autoComplete="address-level1" value={contact.region}
              options={tree.map((region) => ({ value: region.satoCode, label: region.name }))} disabled={!regions} error={errors.region} onChange={(region) => change({ region, district: "" })}/>
            <SelectField id={fieldId("district")} label="Tuman yoki shahar" placeholder={contact.region ? "Tumanni tanlang" : "Avval viloyatni tanlang"} autoComplete="address-level2"
              value={contact.district} options={districts.map((district) => ({ value: district.satoCode, label: district.name }))} disabled={!contact.region} error={errors.district} onChange={(district) => change({ district })}/>
            <TextField id={fieldId("address")} label="Ko‘cha, uy" placeholder="Masalan: Navoiy ko‘chasi, 12-uy" value={contact.address} autoComplete="address-line1" maxLength={ADDRESS_MAX_LENGTH}
              error={errors.address} onChange={(address) => change({ address })}/>
            <div className="repeat__modes" role="radiogroup" aria-label="Yetkazish">
              {(["markaz", "eshik"] as const).map((mode) => <label className={`choice-card choice-card--delivery${contact.mode === mode ? " is-selected" : ""}`} key={mode}>
                <input type="radio" name={`${id}-yetkazish`} checked={contact.mode === mode} onChange={() => change({ mode })}/>
                <span className="choice-card__label">{mode === "eshik" ? "Eshikkacha" : "Markazgacha"}</span>
              </label>)}
            </div>
          </fieldset>
          : <p className="repeat__note"><PhoneIcon size={20}/><span>{REPEAT_TEXTS.callNote}</span></p>}
        <div className="repeat__consent">
          <label className={`check${consentError ? " is-invalid" : ""}`}>
            <input ref={consentRef} id={`${id}-rozilik`} type="checkbox" checked={consent} aria-invalid={consentError || undefined}
              aria-describedby={consentError ? `${id}-rozilik-xato` : undefined} onChange={(event) => { setConsent(event.target.checked); setConsentError(false); }}/>
            <span>{REPEAT_TEXTS.consent} <Link href="/oferta" target="_blank" rel="noopener">Ommaviy oferta</Link></span>
          </label>
          {consentError && <FieldError id={`${id}-rozilik`} error="Davom etish uchun rozilik belgisini qo‘ying"/>}
        </div>
        {state.kind === "failed" && <div className="alert-box repeat__alert" role="alert"><AlertIcon/><span>{failureText(state.failure)}</span></div>}
        {cartNote && <div className="alert-box repeat__alert" role="alert"><AlertIcon/><span>{cartNote} <Link href="/cart">Savatni ochish</Link></span></div>}
        <p className="repeat__cart-note">{REPEAT_TEXTS.toCartNote}</p>
      </>}
    </Modal>
  </>;
}

function RepeatDone({ result, onNavigate }: { result: CustomerOrderRepeatedDto; onNavigate: () => void }) {
  const href = `/buyurtmalarim/${encodeURIComponent(result.id)}`;
  if (result.merged) return <div className="notice-card repeat__result" role="status">
    <p className="notice-card__title"><PhoneIcon size={24}/><span>{REPEAT_TEXTS.merged}</span></p>
    <p>{REPEAT_TEXTS.mergedText}</p>
    <Link className="btn btn--block repeat__view" href={href} onClick={onNavigate}>{REPEAT_TEXTS.view}</Link>
  </div>;
  return <div className="result-card repeat__result" role="status">
    <span className="result-card__icon"><CheckIcon size={28} width={2.6}/></span>
    <p className="repeat__result-title">{REPEAT_TEXTS.accepted}</p>
    <p>{result.confirmMode === "SMS" ? REPEAT_TEXTS.acceptedSms : REPEAT_TEXTS.acceptedText}</p>
    <Link className="btn btn--block repeat__view" href={href} onClick={onNavigate}>{REPEAT_TEXTS.view}</Link>
  </div>;
}
