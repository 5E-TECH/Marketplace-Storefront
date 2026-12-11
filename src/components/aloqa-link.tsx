"use client";

import type { MouseEvent } from "react";

/**
 * Pastki qismdagi «Aloqa»: `<dialog>` ni modal qilib ochadi — fokus oynada, Esc va «Yopish» yopadi.
 * JS siz havola `#aloqa` ga o‘tadi va oyna CSS `:target` bilan ko‘rinadi (SF-07 bilan bir xil).
 */
export function AloqaLink({ target }: { target: string }) {
  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    const dialog = document.getElementById(target);
    if (!(dialog instanceof HTMLDialogElement) || typeof dialog.showModal !== "function") return;
    event.preventDefault();
    if (!dialog.open) dialog.showModal();
  };
  return <a href={`#${target}`} onClick={open} aria-haspopup="dialog">Aloqa</a>;
}
