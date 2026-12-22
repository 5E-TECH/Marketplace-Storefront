"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { useScrollLock } from "@/hooks/use-scroll-lock";
import { getSafeImageSrc } from "@/lib/product-storage";
import { HOURS, LEGAL_LINKS, supportPhone } from "@/lib/site";
import { searchService } from "@/services/search.service";
import type { CatalogCategory } from "@/types/commerce";
import { CheckIcon, CloseIcon } from "../icons";
import { BrandMark } from "./brand";

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
const DESKTOP = "(min-width: 1024px)";
const subscribe = (notify: () => void) => {
  const query = window.matchMedia(DESKTOP);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};
const useDesktop = () => useSyncExternalStore(subscribe, () => window.matchMedia(DESKTOP).matches, () => true);

const categoryHref = (category: CatalogCategory) => `/katalog/${encodeURIComponent(category.slug)}`;

type Props = { categories: CatalogCategory[]; open: boolean; onToggle: () => void; onClose: () => void; cartCount: number; currentPath: string };

/**
 * «Katalog» (sf-karkas, M2 · Oynalar). JS bo‘lmasa oddiy `/katalog` havolasi.
 * - kompyuter: ochiladigan panel 760 — ro‘yxat 280 (qator 48) va tanlangan bo‘lim rasmi bilan «Ko‘rish»;
 * - planshet: o‘ngdan 400 px panel, parda #101828 56 %; telefon: to‘liq ekranli varaq. Ikkalasida guruhlar
 *   Katalog / Xaridorlarga / Hujjatlar va Aloqa (telefon EQ-05 bo‘lsa). Esc va «Menyuni yopish» yopadi, fokus ichida.
 *   «Yetkazish va to‘lov» asosiy saytda sahifasi yo‘q; «Buyurtmalarim» (2-bosqich) — «Xaridorlarga» oxirida.
 */
export function CatalogMenu({ categories, open, onToggle, onClose, cartCount, currentPath }: Props) {
  const desktop = useDesktop();
  const trigger = useRef<HTMLAnchorElement>(null);
  const toggle = (event: MouseEvent) => { event.preventDefault(); onToggle(); };
  // Boshqa sahifaga o‘tilganda menyu yopiladi.
  useEffect(() => { onClose(); }, [currentPath, onClose]);

  return <div className="catalog-menu">
    <Link ref={trigger} className="site-header__link catalog-menu__trigger" href="/katalog" role="button" aria-expanded={open} aria-controls="katalog-menyu" onClick={toggle}>Katalog</Link>
    {open && (desktop
      ? <CatalogPanel categories={categories} currentPath={currentPath} onClose={onClose} trigger={trigger}/>
      : <CatalogSheet categories={categories} currentPath={currentPath} onClose={onClose} cartCount={cartCount} trigger={trigger}/>)}
  </div>;
}

/** Bo‘lim rasmi: BE-34 da kategoriya rasmi yo‘q [taklif, BE-34 savol 1] — bo‘limdagi birinchi tovar rasmi olinadi. */
const covers = new Map<string, Promise<string | null>>();
const categoryCover = (category: CatalogCategory): Promise<string | null> => {
  const key = String(category.id);
  let cover = covers.get(key);
  if (!cover) {
    cover = category.iconUrl ? Promise.resolve(category.iconUrl) : searchService.categoryCover(category.id).catch(() => { covers.delete(key); return null; });
    covers.set(key, cover);
  }
  return cover;
};

function CatalogPanel({ categories, currentPath, onClose, trigger }: { categories: CatalogCategory[]; currentPath: string; onClose: () => void; trigger: React.RefObject<HTMLAnchorElement | null> }) {
  const panel = useRef<HTMLDivElement>(null);
  const current = categories.find((category) => currentPath === categoryHref(category));
  const [activeId, setActiveId] = useState(String((current ?? categories[0])?.id ?? ""));
  const active = categories.find((category) => String(category.id) === activeId) ?? categories[0];
  const [cover, setCover] = useState<{ id: string; src: string | null } | null>(null);

  useEffect(() => {
    if (!active) return;
    let live = true;
    void categoryCover(active).then((src) => { if (live) setCover({ id: String(active.id), src }); });
    return () => { live = false; };
  }, [active]);

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !trigger.current?.contains(target)) onClose();
    };
    const onKey = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") { onClose(); trigger.current?.focus(); } };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onPointer); document.removeEventListener("keydown", onKey); };
  }, [onClose, trigger]);

  if (!categories.length) return <div className="catalog-panel catalog-panel--empty" id="katalog-menyu" ref={panel}>
    <p>Bo‘limlar hozir yuklanmadi.</p><Link className="btn btn--secondary" href="/katalog" onClick={onClose}>Katalogni ochish</Link>
  </div>;
  const src = cover && active && cover.id === String(active.id) ? cover.src : null;
  return <div className="catalog-panel" id="katalog-menyu" ref={panel}>
    <nav className="catalog-panel__list" aria-label="Bo‘limlar">
      {categories.map((category) => {
        const on = String(category.id) === activeId;
        return <Link key={category.id} href={categoryHref(category)} className={on ? "is-active" : undefined} aria-current={currentPath === categoryHref(category) ? "page" : undefined}
          onPointerEnter={() => setActiveId(String(category.id))} onFocus={() => setActiveId(String(category.id))} onClick={onClose}>{category.name}</Link>;
      })}
    </nav>
    {active && <div className="catalog-panel__preview">
      <span className="catalog-panel__image">{src && <Image src={getSafeImageSrc(src)} alt="" fill sizes="420px"/>}</span>
      <div className="catalog-panel__foot"><span>{active.name}</span><Link className="btn btn--secondary" href={categoryHref(active)} onClick={onClose}>Ko‘rish</Link></div>
    </div>}
  </div>;
}

function CatalogSheet({ categories, currentPath, onClose, cartCount, trigger }: { categories: CatalogCategory[]; currentPath: string; onClose: () => void; cartCount: number; trigger: React.RefObject<HTMLAnchorElement | null> }) {
  const sheet = useRef<HTMLElement>(null);
  const phone = supportPhone();
  useScrollLock(true);
  useEffect(() => {
    const opener = trigger.current;
    sheet.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => opener?.focus();
  }, [trigger]);

  // Tab bosilganda fokus varaq ichida aylanadi.
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") { event.stopPropagation(); onClose(); return; }
    if (event.key !== "Tab") return;
    const targets = [...(sheet.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
    if (!targets.length) return;
    const first = targets[0];
    const last = targets[targets.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };
  const row = (href: string, label: string, extra?: React.ReactNode) => {
    const on = currentPath === href;
    return <Link key={href} href={href} className={on ? "is-current" : undefined} aria-current={on ? "page" : undefined} onClick={onClose}>
      <span>{label}</span>{on && <CheckIcon width={2.2}/>}{extra}
    </Link>;
  };

  return createPortal(<div className="menu-layer">
    <div className="menu-layer__backdrop" role="presentation" onClick={onClose}/>
    <aside className="menu-sheet" id="katalog-menyu" role="dialog" aria-modal="true" aria-label="Menyu" ref={sheet} onKeyDown={onKeyDown}>
      <div className="menu-sheet__head"><BrandMark/><button type="button" className="icon-button" aria-label="Menyuni yopish" onClick={onClose} data-autofocus><CloseIcon size={24}/></button></div>
      <h3>Katalog</h3>
      <nav aria-label="Katalog">{categories.length ? categories.map((category) => row(categoryHref(category), category.name)) : row("/katalog", "Hamma tovarlar")}</nav>
      <h3>Xaridorlarga</h3>
      <nav aria-label="Xaridorlarga">
        {row("/cart", "Savat", cartCount > 0 ? <b className="count-badge">{cartCount > 99 ? "99+" : cartCount}</b> : null)}
        {row("/qaytarish", "Qaytarish tartibi")}
        {row("/buyurtmalarim", "Buyurtmalarim")}
      </nav>
      <h3>Hujjatlar</h3>
      <nav aria-label="Hujjatlar">{LEGAL_LINKS.filter((link) => link.href !== "/qaytarish").map((link) => row(link.href, link.label))}</nav>
      {phone && <div className="menu-sheet__contact">
        <b>Aloqa</b>
        <span>Qo‘ng‘iroqlar <span className="nowrap">{HOURS}</span> <span className="nowrap">(Toshkent vaqti).</span></span>
        <a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a>
      </div>}
    </aside>
  </div>, document.body);
}
