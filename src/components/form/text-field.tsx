"use client";

import { forwardRef, type ReactNode } from "react";
import { AlertIcon, CheckIcon } from "../icons";

/** Maydon izohlari: xato (`{id}-xato`) va yordamchi matn (`{id}-izoh`) — `aria-describedby` shu tartibda. */
export const describedBy = (id: string, error?: string | null, hint?: ReactNode) =>
  [error ? `${id}-xato` : "", hint ? `${id}-izoh` : ""].filter(Boolean).join(" ") || undefined;

/** Maydon ostidagi xato (sf-sayt-rasmiylashtirish rasm-1, rasm-7): belgi 20, matn qizil, 15/22. */
export const FieldError = ({ id, error }: { id: string; error: string }) =>
  <p className="field__error" id={`${id}-xato`}><AlertIcon/><span>{error}</span></p>;

/** To‘g‘ri to‘ldirilgan maydon o‘ngidagi yashil belgi (rasm-1, rasm-6). */
export const FieldOk = () => <CheckIcon className="field__ok" size={22} width={2.4}/>;

type TextProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string | null;
  valid?: boolean;
  hint?: ReactNode;
  placeholder?: string;
  autoComplete?: string;
  maxLength?: number;
};

/** Matn maydoni (sf-tizim «Maydon»): balandligi 48, chegara 1px, xatoda 2px qizil. */
export const TextField = forwardRef<HTMLInputElement, TextProps>(function TextField({ id, label, value, onChange, onBlur, error, valid, hint, placeholder, autoComplete, maxLength }, ref) {
  const ok = valid && !error;
  return <div className="field">
    <label className="field__label" htmlFor={id}>{label}</label>
    <div className={`input-box${error ? " is-invalid" : ""}${ok ? " is-valid" : ""}`}>
      <input id={id} ref={ref} type="text" value={value} placeholder={placeholder} autoComplete={autoComplete} maxLength={maxLength}
        aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, error, hint)}
        onChange={(event) => onChange(event.target.value)} onBlur={onBlur}/>
      {ok && <FieldOk/>}
    </div>
    {error && <FieldError id={id} error={error}/>}
    {hint && <p className="field__hint" id={`${id}-izoh`}>{hint}</p>}
  </div>;
});

type SelectProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
  disabled?: boolean;
  error?: string | null;
  autoComplete?: string;
};

/** Tanlash maydoni: brauzerning o‘z ro‘yxati; yopiq holatda fon kulrang, matn ikkinchi rangda (tuman — viloyatgacha). */
export function SelectField({ id, label, value, onChange, options, placeholder, disabled, error, autoComplete }: SelectProps) {
  return <div className="field">
    <label className="field__label" htmlFor={id}>{label}</label>
    <div className={`input-box input-box--select${error ? " is-invalid" : ""}${disabled ? " is-disabled" : ""}`}>
      <select id={id} value={value} disabled={disabled} autoComplete={autoComplete}
        aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, error)} onChange={(event) => onChange(event.target.value)}>
        <option value="">{placeholder}</option>
        {options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
      </select>
    </div>
    {error && <FieldError id={id} error={error}/>}
  </div>;
}
