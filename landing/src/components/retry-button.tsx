"use client";

import { useState, type MouseEvent } from "react";
import { XATO_RETRYING } from "@/lib/legal-texts";
import { SpinnerIcon } from "./icons";

/**
 * xato-1 «Qayta urinish» / xato-2 «Tekshirilmoqda…» (sf-xato.holatlar.dc.html). JS siz — oddiy havola, o‘sha
 * manzilni qayta ochadi. JS bilan: tugma o‘chadi (`aria-disabled`, `aria-busy`), o‘sha manzil qayta so‘raladi;
 * sahifa ochilsa — qayta yuklanadi, ochilmasa — tugma oldingi holatiga qaytadi va xato sahifasi turaveradi.
 * Element almashmaydi — fokus tugmada qoladi.
 */
export function RetryButton({ label }: { label: string }) {
  const [busy, setBusy] = useState(false);
  const retry = async (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch(window.location.href, { cache: "no-store", headers: { accept: "text/html" } });
      if (response.ok) {
        window.location.reload();
        return;
      }
    } catch {
      // Tarmoq yo‘q — xato sahifasi qoladi.
    }
    setBusy(false);
  };
  return (
    <a className="sys-button" href="" onClick={retry} role="button" aria-disabled={busy || undefined} aria-busy={busy || undefined}>
      {busy ? <><SpinnerIcon className="spin" />{XATO_RETRYING}</> : label}
    </a>
  );
}
