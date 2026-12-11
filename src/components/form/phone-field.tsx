"use client";

import { forwardRef, type ReactNode } from "react";
import { formatPhoneLocal, phoneDigits, PHONE_TEXTS } from "@/lib/phone";
import { describedBy, FieldError, FieldOk } from "./text-field";

type Props = { id: string; digits: string; onChange: (digits: string) => void; onBlur?: () => void; error?: string | null; valid?: boolean; hint?: ReactNode; label?: string; autoFocus?: boolean };

/**
 * Telefon maydoni (sf-tizim, sf-sayt-rasmiylashtirish rasm-7): «+998» chap katakda qotirilgan, 9 raqam 2-3-2-2
 * ko‘rinishida. Xatoda chegara 2px qizil va matn maydon ostida, izoh undan keyin; to‘g‘ri bo‘lsa o‘ngda ✓ (rasm-1).
 */
export const PhoneField = forwardRef<HTMLInputElement, Props>(function PhoneField({ id, digits, onChange, onBlur, error, valid, hint, label = PHONE_TEXTS.label, autoFocus }, ref) {
  const ok = valid && !error;
  return <div className="field">
    <label className="field__label" htmlFor={id}>{label}</label>
    <div className={`phone-input${error ? " is-invalid" : ""}${ok ? " is-valid" : ""}`}>
      <span aria-hidden="true">+998</span>
      <input id={id} ref={ref} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder={PHONE_TEXTS.placeholder} value={formatPhoneLocal(digits)}
        aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, error, hint)} data-autofocus={autoFocus || undefined}
        onChange={(event) => onChange(phoneDigits(event.target.value))} onBlur={onBlur}/>
      {ok && <FieldOk/>}
    </div>
    {error && <FieldError id={id} error={error}/>}
    {hint && <p className="field__hint" id={`${id}-izoh`}>{hint}</p>}
  </div>;
});
