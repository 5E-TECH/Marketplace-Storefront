"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError } from "@/lib/api";
import { loginHref } from "@/lib/customer-auth";
import { customerService, type MarketingConsent } from "@/services/customer.service";
import { AlertIcon } from "../icons";

export const CONSENT_TEXTS = {
  title: "Reklama SMS",
  hint: "Aksiya va chegirmalar haqida. Buyurtma holati, kod va trek SMS lari bunga bog‘liq emas — ular doim keladi.",
  on: "Yoqilgan",
  off: "O‘chirilgan",
  unavailable: "Reklama roziligini hozircha bu yerda o‘zgartirib bo‘lmaydi. Reklama SMS ini olishni istamasangiz, SMS dagi «obunadan chiqish» havolasini bosing — keyingi reklamalar yuborilmaydi.",
  saved: (granted: boolean) => granted ? "Reklama SMS yoqildi." : "Reklama SMS o‘chirildi. Keyingi reklamalar yuborilmaydi.",
  failed: "Saqlab bo‘lmadi. Qayta urinib ko‘ring.",
} as const;

/**
 * Reklama SMS roziligi (SAYT-4). Holat va o‘zgartirish yo‘li backendda hali yo‘q ([taklif]
 * `GET/PUT /customer/marketing-consent`): `initial` null — kalit o‘rniga obunadan chiqish havolasi haqida izoh.
 */
export function ConsentSwitch({ initial }: { initial: MarketingConsent | null }) {
  const router = useRouter();
  const [granted, setGranted] = useState(initial?.status === "GRANTED");
  const [state, setState] = useState<{ kind: "idle" | "busy" | "saved" | "failed" | "unavailable" }>({ kind: initial ? "idle" : "unavailable" });

  const change = async (next: boolean) => {
    setState({ kind: "busy" });
    try {
      const saved = await customerService.setMarketingConsent(next);
      setGranted(saved.status === "GRANTED");
      setState({ kind: "saved" });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.replace(loginHref("/profil", "muddat"));
        return;
      }
      setState({ kind: error instanceof ApiError && error.status === 404 ? "unavailable" : "failed" });
    }
  };

  // Holat noma’lum bo‘lsa kalit chizilmaydi — «o‘chirilgan» deb aldamaslik uchun.
  if (state.kind === "unavailable") return <div className="consent">
    <div className="consent__switch">
      <span className="consent__text"><b>{CONSENT_TEXTS.title}</b><span>{CONSENT_TEXTS.hint}</span></span>
    </div>
    <p className="consent__state consent__state--note" role="status">{CONSENT_TEXTS.unavailable}</p>
  </div>;

  return <div className="consent">
    <label className="consent__switch">
      <span className="consent__text"><b>{CONSENT_TEXTS.title}</b><span id="reklama-izoh">{CONSENT_TEXTS.hint}</span></span>
      <input type="checkbox" role="switch" checked={granted} disabled={state.kind === "busy"} aria-describedby="reklama-izoh reklama-holat"
        onChange={(event) => { void change(event.target.checked); }}/>
      <span className="switch" aria-hidden="true"><i/></span>
    </label>
    <p className="consent__state" id="reklama-holat" aria-live="polite">
      {state.kind === "saved" ? CONSENT_TEXTS.saved(granted)
        : state.kind === "failed" ? <span className="consent__error"><AlertIcon size={18}/>{CONSENT_TEXTS.failed}</span>
          : granted ? CONSENT_TEXTS.on : CONSENT_TEXTS.off}
    </p>
  </div>;
}
