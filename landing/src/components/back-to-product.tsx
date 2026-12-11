"use client";

import { useSyncExternalStore } from "react";
import { classifyPath } from "@/lib/routing";
import { ChevronLeftIcon } from "./icons";

const noop = () => () => {};

/**
 * Sahifa shu domendagi sotuvchi sahifasidan ochilgan bo‘lsa — o‘sha sahifa manzili (forma qadamlaridan — tovar
 * sahifasi). Tovar sahifasidan kelinganda havola parametrlari (sub1–sub5, utm) saqlanadi: qaytishdagi klik ham
 * o‘sha reklama manbasi bilan yoziladi.
 */
function productPath(): string {
  try {
    const referrer = new URL(document.referrer);
    if (referrer.origin !== window.location.origin) return "";
    const route = classifyPath(referrer.pathname);
    if (route.kind !== "landing") return "";
    return `/${encodeURIComponent(route.code)}${route.sub ? "" : referrer.search}`;
  } catch {
    return "";
  }
}

/**
 * «Tovar sahifasiga qaytish» (huquqiy sahifalar sarlavhasi ostida va oxirida). Huquqiy sahifa umumiy — qaysi
 * tovardan kelingani faqat brauzerda ma’lum (Referer, o‘sha domen). Bilinmasa havola chiqmaydi: bo‘sh joy qolmaydi.
 */
export function BackToProduct({ label }: { label: string }) {
  const href = useSyncExternalStore(noop, productPath, () => "");
  if (!href) return null;
  return <a className="legal-back" href={href}><ChevronLeftIcon />{label}</a>;
}
