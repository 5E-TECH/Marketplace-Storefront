"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { formatPrice } from "@/lib/format";
import { getSafeImageSrc } from "@/lib/product-storage";
import { searchService, type SearchSuggestion } from "@/services/search.service";
import type { CatalogCategory } from "@/types/commerce";
import { CloseIcon, SearchIcon } from "../icons";

const SUGGEST_DELAY_MS = 250;
const MIN_QUERY = 2;
const PRODUCTS = 5;
const SECTIONS = 3;

/**
 * Qidiruv so‘zi serverda ham maydonga qo‘yiladi: qidiruv sahifasi ochilganda maydon bo‘sh turib qolmaydi.
 * Statik sahifalarda `useSearchParams` Suspense talab qiladi — u yerda bo‘sh maydon zaxira sifatida chiqadi.
 */
export function HeaderSearch({ categories }: { categories: CatalogCategory[] }) {
  return <Suspense fallback={<SearchField initialQuery="" categories={categories}/>}><SearchFieldFromUrl categories={categories}/></Suspense>;
}

function SearchFieldFromUrl({ categories }: { categories: CatalogCategory[] }) {
  const q = useSearchParams().get("q") ?? "";
  // key: manzildagi so‘z o‘zgarsa (orqaga/oldinga, yangi qidiruv) maydon shu qiymatdan qayta boshlanadi.
  return <SearchField initialQuery={q} categories={categories} key={q}/>;
}

const fold = (value: string) => value.toLocaleLowerCase("uz").replace(/[ʻʼ‘’`']/g, "'");

/** Topilgan bo‘lak qalin (sf-karkas: «Elektr **choy**nak»). */
function Highlight({ text, query }: { text: string; query: string }) {
  const index = fold(text).indexOf(fold(query));
  if (index < 0 || !query) return <>{text}</>;
  return <>{text.slice(0, index)}<b>{text.slice(index, index + query.length)}</b>{text.slice(index + query.length)}</>;
}

type Option = { key: string; href: string };

/**
 * Sarlavhadagi qidiruv takliflari (sf-karkas, M2): 2 ta harfdan keyin «Tovarlar» (rasm 48, narx), «Bo‘limlar» va
 * ««so‘z» bo‘yicha hamma natijalar». Strelka tanlaydi, Enter ochadi, Esc yopadi. Baho va reklama yo‘q.
 */
function SearchField({ initialQuery, categories }: { initialQuery: string; categories: CatalogCategory[] }) {
  const router = useRouter();
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [focused, setFocused] = useState(false);
  const [products, setProducts] = useState<SearchSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const text = query.trim();

  useEffect(() => {
    if (!focused || text.length < MIN_QUERY) { setProducts([]); setLoading(false); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try { setProducts((await searchService.suggest(text, controller.signal)).slice(0, PRODUCTS)); setActive(-1); }
      catch { if (!controller.signal.aborted) setProducts([]); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    }, SUGGEST_DELAY_MS);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [text, focused]);

  const sections = useMemo(() => {
    if (text.length < MIN_QUERY) return [];
    const needle = fold(text);
    const flat: CatalogCategory[] = [];
    const walk = (items: CatalogCategory[]) => items.forEach((item) => { flat.push(item); walk(item.children); });
    walk(categories);
    return flat.filter((category) => fold(category.name).includes(needle)).slice(0, SECTIONS);
  }, [categories, text]);

  const allHref = `/qidiruv?q=${encodeURIComponent(text)}`;
  const options: Option[] = [
    ...products.map((item) => ({ key: `p-${item.id}`, href: `/product/${encodeURIComponent(String(item.id))}` })),
    ...sections.map((item) => ({ key: `c-${item.id}`, href: `/katalog/${encodeURIComponent(item.slug)}` })),
    { key: "all", href: allHref },
  ];
  const open = focused && text.length >= MIN_QUERY;
  const optionId = (key: string) => `${listId}-${key}`;
  const close = () => { setFocused(false); setActive(-1); };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const picked = open ? options[active] : undefined;
    close();
    if (picked) { router.push(picked.href); return; }
    router.push(text ? allHref : "/qidiruv");
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") { close(); return; }
    if (!open || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    // -1 «hech biri tanlanmagan»: Enter oddiy qidiruvni yuboradi.
    const slots = options.length + 1;
    setActive((current) => ((current + 1 + step + slots) % slots) - 1);
  };
  const optionProps = (option: Option, index: number) => ({
    id: optionId(option.key), role: "option", "aria-selected": index === active, className: index === active ? "is-active" : undefined,
    onMouseEnter: () => setActive(index), onClick: close,
  });

  return <form className="header-search" role="search" action="/qidiruv" onSubmit={submit}>
    {/* Maydon ichida «tozalash» tugmasi bor — `label` ichida tugma bo‘lmaydi, shuning uchun bosilganda fokus qo‘lda. */}
    <div className={`search-field${query ? " search-field--filled" : ""}`} onMouseDown={(event) => { if (event.target === event.currentTarget) { event.preventDefault(); input.current?.focus(); } }}>
      <SearchIcon/>
      <input ref={input} id="header-search" type="search" name="q" role="combobox" value={query} onChange={(event) => setQuery(event.target.value)}
        onFocus={() => setFocused(true)} onBlur={() => window.setTimeout(() => setFocused(false), 150)}
        aria-label="Nima qidiryapsiz?" aria-autocomplete="list" aria-controls={listId} aria-expanded={open}
        aria-activedescendant={open && options[active] ? optionId(options[active].key) : undefined}
        onKeyDown={onKeyDown} autoComplete="off" enterKeyHint="search" placeholder="Nima qidiryapsiz?" maxLength={100}/>
      {query && <button type="button" className="search-field__clear" aria-label="Qidiruvni tozalash"
        // Bosilganda maydon fokusni yo‘qotmasin: takliflar yopilib-ochilib sakramaydi.
        onMouseDown={(event) => event.preventDefault()} onClick={() => { setQuery(""); setActive(-1); input.current?.focus(); }}><CloseIcon/></button>}
    </div>
    {open && <div className="search-suggest" id={listId} role="listbox" aria-label="Qidiruv takliflari">
      {loading && !products.length && <p className="search-suggest__status" role="status">Qidirilmoqda…</p>}
      {products.length > 0 && <>
        <span className="search-suggest__group" role="presentation">Tovarlar</span>
        {products.map((item, index) => <Link href={options[index].href} key={item.id} {...optionProps(options[index], index)} data-kind="product">
          <span className="search-suggest__thumb">{item.image && <Image src={getSafeImageSrc(item.image)} alt="" width={48} height={48}/>}</span>
          <span className="search-suggest__name"><Highlight text={item.name} query={text}/></span>
          <span className="search-suggest__price">{formatPrice(item.price)} so‘m</span>
        </Link>)}
      </>}
      {sections.length > 0 && <>
        <span className="search-suggest__group" role="presentation">Bo‘limlar</span>
        {sections.map((item, offset) => {
          const index = products.length + offset;
          return <Link href={options[index].href} key={item.id} {...optionProps(options[index], index)} data-kind="section">
            <span>{item.name}</span><span className="search-suggest__tag">bo‘lim</span>
          </Link>;
        })}
      </>}
      <Link href={allHref} {...optionProps(options[options.length - 1], options.length - 1)} data-kind="all">«{text}» bo‘yicha hamma natijalar</Link>
    </div>}
  </form>;
}
