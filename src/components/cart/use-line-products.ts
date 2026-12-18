"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cartSummary, type CartSummary, type LineProduct } from "@/lib/cart-view";
import { productService } from "@/services/product.service";
import type { CartItem, CartParcel, Product } from "@/types/commerce";

/**
 * Savat qatorlari mahsulotining hozirgi holati: sahifa ochilganda har tovar bir marta so‘raladi — narx o‘zgargani
 * (savat-3) va qoldig‘i (savat-2) aniq bo‘lsin.
 */
export function useLineProducts(productIds: string[]): Record<string, LineProduct> {
  const [products, setProducts] = useState<Record<string, LineProduct>>({});
  const requested = useRef(new Set<string>());
  const key = [...new Set(productIds)].sort().join(",");

  useEffect(() => {
    const missing = key.split(",").filter((id) => id && !requested.current.has(id));
    if (!missing.length) return;
    missing.forEach((id) => requested.current.add(id));
    void Promise.all(missing.map(async (id): Promise<[string, LineProduct]> => {
      try {
        const product = await productService.current(id);
        return [id, product ? { status: "ok", product } : { status: "gone" }];
      } catch {
        return [id, { status: "error" }];
      }
    })).then((entries) => setProducts((current) => ({ ...current, ...Object.fromEntries(entries) })));
  }, [key]);

  return products;
}

/**
 * Savat va rasmiylashtirish hisobi bitta: qator mahsuloti kelguncha sahifa serverda olgan ro‘yxatdagi ma’lumot
 * (≤ 30 soniya eski) — skelet miltillamaydi; tarmoq xatosida ro‘yxatdagisi qoladi, 404 va yangi narx — ustun.
 * `pending` — birinchi ochilishda hech bir qator ma’lumoti yo‘q («Jami» sakramasin). `parcel` — savat javobidagi
 * backend posilka hisobi (yetkazish va og‘irlik), bo‘lsa taxmin o‘rniga shu olinadi.
 */
export function useCartSummary(items: CartItem[], pool: Product[], parcel: CartParcel | null = null): { summary: CartSummary; pending: boolean } {
  const fresh = useLineProducts(items.map((item) => String(item.productId)));
  const seed = useMemo(() => Object.fromEntries(pool.map((product): [string, LineProduct] => [String(product.id), { status: "ok", product }])), [pool]);
  const products = useMemo(() => {
    const merged = { ...seed };
    for (const [id, state] of Object.entries(fresh)) if (state.status !== "error" || !merged[id]) merged[id] = state;
    return merged;
  }, [fresh, seed]);
  const summary = useMemo(() => cartSummary(items, products, parcel), [items, parcel, products]);
  const pending = items.length > 0 && items.every((item) => !(String(item.productId) in products));
  return { summary, pending };
}
