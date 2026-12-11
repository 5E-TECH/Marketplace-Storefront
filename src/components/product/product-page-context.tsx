"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { rememberRecent } from "@/lib/recent";
import type { ID, Product } from "@/types/commerce";
import { ProductCard } from "../product-card";
import { AddedSheet } from "./added-sheet";

type ProductPageValue = {
  /** Shu sahifadan oxirgi qo‘shilgan boshqa tovar — pastki panel uni «− 1 +» bilan ko‘rsatadi (S2-mahsulot holati). */
  lastAdded: ID | null;
  added: (product: Product) => void;
};
const ProductPageContext = createContext<ProductPageValue>({ lastAdded: null, added: () => undefined });
export const useProductPage = () => useContext(ProductPageContext);

/**
 * Mahsulot sahifasi holati: «Yana qo‘shasizmi?» va javonlardan qo‘shilgach mini-savat (mah-6) va pastki panel.
 * Sahifa ochilganda tovar «Yaqinda ko‘rganlaringiz» ga yoziladi (faqat shu qurilmada, S2-bosh).
 */
export function ProductPageProvider({ productId, children }: { productId: ID; children: ReactNode }) {
  const [lastAdded, setLastAdded] = useState<ID | null>(null);
  const [sheet, setSheet] = useState<ID | null>(null);
  useEffect(() => { rememberRecent(productId); }, [productId]);
  const added = useCallback((product: Product) => { setLastAdded(product.id); setSheet(product.id); }, []);
  const closeSheet = useCallback(() => setSheet(null), []);
  const value = useMemo(() => ({ lastAdded, added }), [added, lastAdded]);
  return <ProductPageContext.Provider value={value}>
    {children}
    {sheet !== null && <AddedSheet key={String(sheet)} productId={sheet} onClose={closeSheet}/>}
  </ProductPageContext.Provider>;
}

/** Mahsulot sahifasidagi tovar javoni: «Shu bo‘limdan», «Boshqa bo‘limlardan». Qo‘shilsa — mini-savat. */
export function ProductShelf({ products, className }: { products: Product[]; className: string }) {
  const { added } = useProductPage();
  return <div className={className}>{products.map((product) => <ProductCard product={product} key={product.id} className="pdp-card" onAdded={added}/>)}</div>;
}
