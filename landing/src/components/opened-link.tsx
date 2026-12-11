"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};
const opened = () => `${window.location.host}${window.location.pathname}`;

/**
 * «Siz ochgan havola» (404-1, 404-2, toxtatilgan-3): brauzer ochgan manzil — domen kulrang, yo‘l qalin
 * (sf-landing-404.dc.html). Sahifa statik (SF-03) — server so‘rov sarlavhasini o‘qimaydi, manzilni brauzer
 * ko‘rsatadi. JS siz blok chiqmaydi (bo‘sh joy qolmaydi). `title` bo‘lsa — kulrang quti, bo‘lmasa — oddiy qator.
 */
export function OpenedLink({ title }: { title?: string }) {
  const value = useSyncExternalStore(noop, opened, () => "");
  if (!value) return null;
  const slash = value.indexOf("/");
  const link = (
    <span className="opened-link__value">
      <span className="muted">{slash < 0 ? value : value.slice(0, slash)}</span>
      {slash < 0 ? null : <b>{value.slice(slash)}</b>}
    </span>
  );
  if (!title) return <p className="opened-link opened-link--plain">{link}</p>;
  return (
    <div className="opened-link">
      <span className="opened-link__label">{title}</span>
      {link}
    </div>
  );
}
