"use client";

import { useEffect, useState } from "react";
import { readRecent } from "@/lib/recent";
import { searchService } from "@/services/search.service";
import type { Product } from "@/types/commerce";
import { ProductCard } from "../product-card";
import { HowItWorks } from "./home-sections";

const SHOWN = 3;

/**
 * «Yaqinda ko‘rganlaringiz» va «Qanday ishlaydi» (S2-bosh). Birinchi kirishda (shu qurilmada ko‘rilgan tovar yo‘q)
 * ro‘yxat chiqmaydi — bo‘sh sarlavha ham yo‘q, «Qanday ishlaydi» o‘z joyida qoladi.
 */
export function RecentAndHow() {
  const [products, setProducts] = useState<Product[]>([]);
  useEffect(() => {
    const ids = readRecent();
    if (!ids.length) return;
    const controller = new AbortController();
    void (async () => {
      const found: Product[] = [];
      for (const id of ids) {
        if (found.length >= SHOWN || controller.signal.aborted) break;
        try {
          const product = await searchService.product(id, controller.signal);
          if (product) found.push(product);
        } catch { break; }
      }
      if (!controller.signal.aborted) setProducts(found);
    })();
    return () => controller.abort();
  }, []);

  return <div className={`home-bottom${products.length ? "" : " home-bottom--solo"}`}>
    {products.length > 0 && <section className="home-recent" aria-labelledby="home-recent-title">
      <h2 id="home-recent-title">Yaqinda ko‘rganlaringiz</h2>
      <div className="home-recent__items">{products.map((product) => <ProductCard product={product} key={product.id} compact/>)}</div>
    </section>}
    <HowItWorks/>
  </div>;
}
