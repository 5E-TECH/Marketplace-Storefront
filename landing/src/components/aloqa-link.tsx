"use client";

import type { MouseEvent } from "react";

/**
 * {FOOT} dagi «Aloqa»: `<dialog id="aloqa">` ni modal qilib ochadi — fokus oynada, Esc va «Yopish» yopadi.
 * JS siz havola `#aloqa` ga o‘tadi va oyna CSS `:target` bilan ko‘rinadi (globals.css `.aloqa`).
 */
export function AloqaLink({ label, target }: { label: string; target: string }) {
  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    const dialog = document.getElementById(target);
    if (!(dialog instanceof HTMLDialogElement) || typeof dialog.showModal !== "function") return;
    event.preventDefault();
    if (!dialog.open) dialog.showModal();
  };
  return <a href={`#${target}`} onClick={open} aria-haspopup="dialog">{label}</a>;
}
