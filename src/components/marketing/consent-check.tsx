import type { ReactNode } from "react";
import type { MarketingConsentText } from "@/lib/marketing";
import { FieldError } from "../form/text-field";

/** Reklama roziligi belgisi: matn backenddan (versiyasi bilan yoziladi), oldindan belgilanmagan. */
export function ConsentCheck({ id, consent, checked, error, onChange, children }: {
  id: string; consent: MarketingConsentText; checked: boolean; error?: string | null; onChange: (checked: boolean) => void; children?: ReactNode;
}) {
  return <div className="marketing-check">
    <label className={`check marketing-check__label${error ? " is-invalid" : ""}`}>
      <input id={id} type="checkbox" checked={checked} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-xato` : undefined}
        onChange={(event) => onChange(event.target.checked)}/>
      <span>{consent.text}{children}</span>
    </label>
    {error && <FieldError id={id} error={error}/>}
  </div>;
}
