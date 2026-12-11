"use client";

import { useEffect, useId, useMemo, useState, type FormEvent } from "react";
import { parsePrice } from "@/lib/catalog-query";
import { formatPrice } from "@/lib/format";
import { searchService } from "@/services/search.service";
import type { ProductQuery } from "@/types/commerce";
import { Modal } from "../ui";

const PREVIEW_DELAY_MS = 300;
type Draft = { min: string; max: string; inStock: boolean };
export type FilterChanges = Pick<ProductQuery, "minPrice" | "maxPrice" | "inStock">;

const toDraft = (query: ProductQuery): Draft => ({
  min: query.minPrice === undefined ? "" : formatPrice(query.minPrice),
  max: query.maxPrice === undefined ? "" : formatPrice(query.maxPrice),
  inStock: Boolean(query.inStock),
});
/** Teskari oraliq almashtiriladi — BE-34 uni 400 bilan rad etadi. */
const fromDraft = (draft: Draft): FilterChanges => {
  let minPrice = parsePrice(draft.min);
  let maxPrice = parsePrice(draft.max);
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];
  return { minPrice, maxPrice, inStock: draft.inStock || undefined };
};
/** Yozilayotgan narx uchtadan bo‘linadi: «300000» → «300 000» (S2-katalog.holatlar 1). */
const groupDigits = (value: string) => {
  const digits = value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 12);
  return digits ? formatPrice(Number(digits)) : "";
};

/**
 * «Filtrlar» oynasi (S2-katalog.holatlar 1, 4, 6): telefonda pastdan varaq, planshetda o‘ngdan 360, kompyuterda 400.
 * Narx oralig‘i va «Faqat mavjud». «Ko‘rsatish (N ta tovar)» — tanlangan filtr bo‘yicha jami son, `limit=1` so‘rovi.
 * «Yetkazish» guruhi chiqmaydi: hamma tovar markazgacha ham, eshikkacha ham boradi — ro‘yxatni qisqartirmaydi,
 * API da filtr ham yo‘q (ega qarori kerak, holatlar 1 izohi).
 */
export function FilterPanel({ query, onClose, onApply }: { query: ProductQuery; onClose: () => void; onApply: (changes: FilterChanges) => void }) {
  const formId = useId();
  const [draft, setDraft] = useState(() => toDraft(query));
  const changes = useMemo(() => fromDraft(draft), [draft]);
  const [preview, setPreview] = useState<{ key: string; count: number } | null>(null);
  const previewQuery = useMemo(() => ({ ...query, ...changes, page: 1 }), [query, changes]);
  const previewKey = JSON.stringify([changes.minPrice, changes.maxPrice, changes.inStock]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchService.count(previewQuery, controller.signal).then((count) => setPreview({ key: previewKey, count }), () => undefined);
    }, PREVIEW_DELAY_MS);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [previewKey, previewQuery]);

  const count = preview?.key === previewKey ? preview.count : null;
  const submit = (event: FormEvent) => { event.preventDefault(); onApply(changes); };
  const price = (key: "min" | "max", label: string) => <label>
    <span>{label}</span>
    <input type="text" inputMode="numeric" autoComplete="off" name={key === "min" ? "minPrice" : "maxPrice"} value={draft[key]} maxLength={15}
      onChange={(event) => { const value = groupDigits(event.target.value); setDraft((current) => ({ ...current, [key]: value })); }}/>
  </label>;

  return <Modal open title="Filtrlar" onClose={onClose} className="modal--filter" layerClassName="modal-layer--filter" footer={<>
    <button type="button" className="filter-panel__clear" onClick={() => setDraft({ min: "", max: "", inStock: false })}>Tozalash</button>
    <button type="submit" form={formId} className="btn btn--secondary filter-panel__apply" aria-live="polite">
      {count === null ? "Ko‘rsatish" : `Ko‘rsatish (${count} ta tovar)`}
    </button>
  </>}>
    <form id={formId} className="filter-panel" onSubmit={submit}>
      <div className="filter-panel__group" role="group" aria-labelledby={`${formId}-narx`}>
        <div className="filter-panel__title" id={`${formId}-narx`}>Narx, so‘m</div>
        <div className="filter-panel__price">{price("min", "dan")}{price("max", "gacha")}</div>
      </div>
      <label className="filter-panel__switch">
        <span className="filter-panel__switch-text"><b>Faqat mavjud</b><span>«Vaqtincha yo‘q» tovarlar ko‘rinmaydi</span></span>
        <input type="checkbox" role="switch" checked={draft.inStock} onChange={(event) => { const { checked } = event.target; setDraft((current) => ({ ...current, inStock: checked })); }}/>
        <span className="switch" aria-hidden="true"><i/></span>
      </label>
    </form>
  </Modal>;
}
