"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useOptimistic, useRef, useState, useTransition, type CSSProperties, type MouseEvent } from "react";
import { activeFilterCount, catalogHref, DEFAULT_SORT } from "@/lib/catalog-query";
import { formatPrice } from "@/lib/format";
import { searchService } from "@/services/search.service";
import type { CatalogCategory, CatalogResult, Product, ProductQuery, ProductSort } from "@/types/commerce";
import { AlertIcon, CloseIcon, FilterIcon, RetryIcon, SpinnerIcon } from "../icons";
import { CatalogLoading, SkeletonCards } from "./catalog-loading";
import { ProductCard } from "../product-card";
import { TrustRow } from "../trust";
import { FilterPanel, type FilterChanges } from "./filter-panel";

const SORTS: { value: ProductSort; label: string }[] = [
  { value: "createdAt:desc", label: "Yangi kelganlar" },
  { value: "price:asc", label: "Avval arzon" },
  { value: "price:desc", label: "Avval qimmat" },
];
/** Kompyuterda to‘r 4 ustun: «Boshqa bo‘limlardan» oxirgi qatorning bo‘sh ustunlariga kiradi (S2-katalog). */
const DESKTOP_COLUMNS = 4;
const TABLET_COLUMNS = 3;
const LOAD_ERROR = "Tovarlarni yuklab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.";
const CLEAR_FILTERS: FilterChanges = { minPrice: undefined, maxPrice: undefined, inStock: undefined };

export type Crumb = { label: string; href?: string };
export type CatalogListingProps = {
  /** `all` — /katalog, `category` — /katalog/[slug], `search` — /qidiruv. */
  kind: "all" | "category" | "search";
  basePath: string;
  title: string;
  /** «X: 24 tadan 5 tasi ko‘rsatildi» dagi X — bo‘lim nomi yoki «so‘z». */
  label: string;
  crumbs?: Crumb[];
  query: ProductQuery;
  /** Server ko‘rsatgan 1..N sahifa (`productService.listShown`). */
  result: CatalogResult;
  /** Bo‘lim sahifasi: boshqa bo‘limlardagi tovarlar (ro‘yxat oxirida). */
  others?: Product[];
  /** Qidiruv natijasiz: 3 ta bo‘lim va yangi kelgan tovarlar (sf-sayt-qidiruv qid-1). */
  fallback?: { categories: CatalogCategory[]; products: Product[] };
};

type Chip = { key: string; label: string; remove: FilterChanges };
/** Faol filtr chiplari (S2-katalog.holatlar 2): «A – B so‘m», «B so‘mgacha», «A so‘mdan», «Faqat mavjud». */
export function filterChips(query: ProductQuery): Chip[] {
  const chips: Chip[] = [];
  const { minPrice: min, maxPrice: max } = query;
  if (min !== undefined && max !== undefined) chips.push({ key: "price", label: `${formatPrice(min)} – ${formatPrice(max)} so‘m`, remove: { minPrice: undefined, maxPrice: undefined } });
  else if (max !== undefined) chips.push({ key: "price", label: `${formatPrice(max)} so‘mgacha`, remove: { maxPrice: undefined } });
  else if (min !== undefined) chips.push({ key: "price", label: `${formatPrice(min)} so‘mdan`, remove: { minPrice: undefined } });
  if (query.inStock) chips.push({ key: "stock", label: "Faqat mavjud", remove: { inStock: undefined } });
  return chips;
}

type Loaded = { source: CatalogResult; items: Product[]; page: number; total: number; status: "idle" | "loading" | "error" };
const fresh = (result: CatalogResult): Loaded => ({ source: result, items: [], page: result.page, total: result.total, status: "idle" });
const unique = (products: Product[]) => {
  const seen = new Set<string>();
  return products.filter((product) => { const id = String(product.id); if (seen.has(id)) return false; seen.add(id); return true; });
};
/** Oddiy bosish — sahifa ichida; yangi oynada ochish (Ctrl, o‘rta tugma) brauzerning o‘ziga qoladi. */
const plainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * Katalog, bo‘lim va qidiruv ro‘yxati (S2-katalog, sf-sayt-qidiruv va ularning holatlari). Saralash, chip va filtr
 * manzilni o‘zgartiradi (havola ulashsa bo‘ladi) — server yangi ro‘yxatni beradi, shu payt to‘r o‘rnida skelet,
 * sarlavha va chiplar joyida. «Yana ko‘rsatish» keyingi 24 tani brauzerda qo‘shadi; JS siz — `?page=N` havolasi.
 */
export function CatalogListing(props: CatalogListingProps) {
  const { kind, basePath, query, result } = props;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Yangi ro‘yxat kelguncha chip va saralash bosilgan holatda turadi.
  const [shown, setShown] = useOptimistic(query);
  const [filterOpen, setFilterOpen] = useState(false);
  const [loaded, setLoaded] = useState(() => fresh(result));
  const aborter = useRef<AbortController | null>(null);
  useEffect(() => () => aborter.current?.abort(), []);

  // Server yangi ro‘yxat berdi (filtr, saralash, «Qayta urinish») — brauzerda qo‘shilganlar tashlanadi.
  let current = loaded;
  if (loaded.source !== result) { current = fresh(result); setLoaded(current); }

  const go = (changes: Partial<ProductQuery>) => {
    const next = { ...query, ...changes, page: 1 };
    startTransition(() => { setShown(next); router.push(catalogHref(basePath, next), { scroll: false }); });
  };
  const linkTo = (changes: Partial<ProductQuery>) => ({
    href: catalogHref(basePath, { ...query, ...changes, page: 1 }),
    onClick: (event: MouseEvent<HTMLAnchorElement>) => { if (!plainClick(event)) return; event.preventDefault(); go(changes); },
  });
  const retry = () => startTransition(() => router.refresh());

  const items = unique([...result.data, ...current.items]);
  const total = Math.max(current.total, items.length);
  const hasMore = !result.error && items.length < total;
  const loadMore = async () => {
    aborter.current?.abort();
    const controller = new AbortController();
    aborter.current = controller;
    setLoaded((value) => ({ ...value, status: "loading" }));
    try {
      const next = await searchService.page(query, current.page + 1, controller.signal);
      // Katalog shu orada qisqargan bo‘lsa (bo‘sh sahifa) — tugma yo‘qoladi.
      setLoaded((value) => value.source !== result ? value : { ...value, items: [...value.items, ...next.data], page: next.page, total: next.data.length ? next.total : 0, status: "idle" });
    } catch {
      if (!controller.signal.aborted) setLoaded((value) => value.source !== result ? value : { ...value, status: "error" });
    }
  };

  const filters = activeFilterCount(shown);
  const empty = !result.error && items.length === 0;
  // Qidiruv natijasiz va filtrsiz — qid-1: boshqa so‘z, bo‘limlar va «Balki bular kerakdir».
  const searchEmpty = kind === "search" && !pending && empty && activeFilterCount(query) === 0;
  const showControls = !searchEmpty && !(kind === "search" && result.error && !filters && shown.sort === DEFAULT_SORT);
  const showCount = !pending && !result.error && !searchEmpty;
  const others = kind === "category" ? props.others ?? [] : [];
  const othersShown = !pending && !result.error && !hasMore && others.length > 0;
  const caption = `${props.label}: ${total} tadan ${items.length} tasi ko‘rsatildi`;
  const heading = searchEmpty ? (query.search ? `«${query.search}» bo‘yicha hech narsa topilmadi` : "Nima qidiryapsiz?") : props.title;

  // Kompyuterda «Boshqa bo‘limlardan» oxirgi qatorning qolgan ustunlarini egallaydi; qator to‘la bo‘lsa — yangi qator.
  const tail = items.length % DESKTOP_COLUMNS;
  const rest = tail ? DESKTOP_COLUMNS - tail : DESKTOP_COLUMNS;
  const cardClass = (index: number) => {
    const classes: string[] = [];
    if (othersShown && tail && index >= items.length - tail) classes.push("catalog-card--beside");
    // Planshetda bo‘limning oxirgi qatori to‘la bo‘lsin: 2 ta qolsa ikkinchisi ikki ustun (S2-katalog.planshet).
    if (kind === "category" && !hasMore && index === items.length - 1 && items.length % TABLET_COLUMNS === 2) classes.push("catalog-card--wide");
    return classes.join(" ") || undefined;
  };

  let body: React.ReactNode;
  if (pending) body = <CatalogLoading label={kind === "search" ? "Qidirilmoqda…" : "Tovarlar yuklanmoqda…"}/>;
  else if (result.error) body = <div className="catalog-error">
    <ErrorBox text={kind === "search" ? "Natijalarni yuklab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring." : LOAD_ERROR}/>
    <button type="button" className="btn btn--secondary btn--block" onClick={retry}><RetryIcon/>Qayta urinish</button>
  </div>;
  else if (searchEmpty) body = <SearchEmpty fallback={props.fallback} hasQuery={Boolean(query.search)}/>;
  else if (empty) body = <>
    <section className="catalog-empty" aria-label="Natija">
      <div>
        <h2>Hech narsa topilmadi</h2>
        <p>{filters
          ? `Tanlangan filtrlar bo‘yicha${kind === "category" ? " bu bo‘limda" : ""} tovar yo‘q. Narxni o‘zgartiring yoki filtrlarni tozalang.`
          : kind === "category" ? "Bu bo‘limda hozircha tovar yo‘q. Boshqa bo‘limlarni ko‘ring." : "Hozircha sotuvda tovar yo‘q."}</p>
      </div>
      {filters > 0 && <button type="button" className="btn btn--secondary catalog-empty__clear" onClick={() => go(CLEAR_FILTERS)}>Filtrlarni tozalash</button>}
    </section>
    {others.length
      ? <div className="product-grid catalog-grid"><Others products={others} rest={DESKTOP_COLUMNS}/></div>
      : <div className="catalog-foot"><TrustRow className="catalog-trust catalog-trust--bottom"/></div>}
  </>;
  else body = <>
    <div className="product-grid catalog-grid">
      {items.map((product, index) => <ProductCard key={product.id} product={product} priority={index < DESKTOP_COLUMNS} className={cardClass(index)}/>)}
      {current.status === "loading" && <SkeletonCards count={Math.min(DESKTOP_COLUMNS, total - items.length)}/>}
      {othersShown && <Others caption={caption} products={others} rest={rest}/>}
    </div>
    {!othersShown && <div className={`catalog-foot${hasMore ? " catalog-foot--more" : ""}`}>
      {current.status === "error"
        ? <div className="catalog-foot__error">
            <ErrorBox text={LOAD_ERROR}/>
            <button type="button" className="btn btn--secondary btn--block" onClick={() => void loadMore()}><RetryIcon/>Qayta urinish</button>
          </div>
        : <>
            <p className="catalog-caption" aria-live="polite">{caption}</p>
            {hasMore && <a className="btn btn--secondary btn--block catalog-more" href={catalogHref(basePath, query, { page: current.page + 1 })} aria-disabled={current.status === "loading" || undefined}
              onClick={(event) => { if (!plainClick(event)) return; event.preventDefault(); if (current.status !== "loading") void loadMore(); }}>
              {current.status === "loading" ? <><SpinnerIcon className="spinner"/>Yuklanmoqda…</> : "Yana ko‘rsatish"}
            </a>}
          </>}
      <TrustRow className="catalog-trust catalog-trust--bottom"/>
    </div>}
  </>;

  return <main className={`catalog catalog--${kind}${searchEmpty ? " catalog--nothing" : ""}`}>
    <div className="wrap">
      <div className="catalog-top">
        {props.crumbs && <nav className="crumbs" aria-label="Yo‘l satri">
          {props.crumbs.map((crumb, index) => <Fragment key={crumb.label}>
            {index > 0 && <span className="crumbs__sep" aria-hidden="true">›</span>}
            {crumb.href ? <Link href={crumb.href}>{crumb.label}</Link> : <span className="crumbs__current" aria-current="page">{crumb.label}</span>}
          </Fragment>)}
        </nav>}
        <div className="catalog-head">
          <div className="catalog-head__title">
            <h1>{heading}</h1>
            {showCount && <span className="catalog-head__count">{total} ta tovar</span>}
          </div>
          {showControls && <div className="catalog-controls" role="group" aria-label="Filtr va saralash">
            <button type="button" className="chip catalog-filter" aria-haspopup="dialog" aria-expanded={filterOpen} onClick={() => setFilterOpen(true)}>
              <FilterIcon size={16}/><span>Filtrlar</span>{filters > 0 && <b className="catalog-filter__badge" aria-label={`${filters} ta filtr tanlangan`}>{filters}</b>}
            </button>
            {filterChips(shown).map((chip) => <button type="button" className="chip chip--active" key={chip.key} aria-label={`Filtrni olib tashlash: ${chip.label}`} onClick={() => go(chip.remove)}>
              <span>{chip.label}</span><CloseIcon size={16}/>
            </button>)}
            {SORTS.map((sort) => <Link key={sort.value} className="chip catalog-sort" aria-current={shown.sort === sort.value ? "true" : undefined} scroll={false} {...linkTo({ sort: sort.value })}>{sort.label}</Link>)}
          </div>}
        </div>
      </div>
      {showControls && <TrustRow className="catalog-trust catalog-trust--top"/>}
      {body}
    </div>
    {filterOpen && <FilterPanel query={shown} onClose={() => setFilterOpen(false)} onApply={(changes) => { setFilterOpen(false); go(changes); }}/>}
  </main>;
}

function ErrorBox({ text }: { text: string }) {
  return <div className="alert-box" role="alert"><AlertIcon/><span>{text}</span></div>;
}

/**
 * «Boshqa bo‘limlardan» (S2-katalog): bo‘limning hamma tovari ko‘ringandan keyin. Kompyuterda oxirgi qatorning
 * bo‘sh ustunlarida (`rest`), planshetda 3 ta, telefonda 2 ta va «Vaqtincha yo‘q» — qator ko‘rinishida.
 */
function Others({ caption, products, rest }: { caption?: string; products: Product[]; rest: number }) {
  return <section className="catalog-others" style={{ "--rest": rest } as CSSProperties} aria-labelledby="boshqa-bolimlar">
    {caption && <p className="catalog-caption">{caption}</p>}
    <TrustRow className="catalog-trust catalog-trust--bottom"/>
    <h2 id="boshqa-bolimlar">Boshqa bo‘limlardan</h2>
    <div className="catalog-others__grid">
      {products.map((product, index) => <ProductCard key={product.id} product={product} className={index >= rest ? "catalog-card--beyond" : undefined}/>)}
    </div>
  </section>;
}

function SearchEmpty({ fallback, hasQuery }: { fallback?: CatalogListingProps["fallback"]; hasQuery: boolean }) {
  return <div className="search-empty">
    <p className="search-empty__lead">{hasQuery ? "Boshqa so‘z bilan qidiring yoki bo‘limni oching." : "Tovar nomini tepadagi maydonga yozing yoki bo‘limni oching."}</p>
    {fallback && fallback.categories.length > 0 && <nav className="search-empty__chips" aria-label="Bo‘limlar">
      {fallback.categories.map((category) => <Link className="chip" key={category.id} href={`/katalog/${encodeURIComponent(category.slug)}`}>{category.name}</Link>)}
    </nav>}
    {fallback && fallback.products.length > 0 && <section className="search-empty__shelf" aria-labelledby="balki-kerak">
      <h2 id="balki-kerak">Balki bular kerakdir</h2>
      <div className="product-grid">{fallback.products.map((product) => <ProductCard key={product.id} product={product}/>)}</div>
    </section>}
  </div>;
}

