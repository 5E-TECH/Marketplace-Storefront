"use client";

import { CreditCard, PackageCheck, Truck } from "lucide-react";
import { useMemo, useState } from "react";
import type { Product } from "@/types/commerce";

type Tab = "description" | "specifications" | "delivery";

/** Tavsif, xususiyatlar (BE-34 `attributes`) va yetkazish. Sotuvchi kartasi yo‘q — do‘kon tushunchasi olib tashlangan (SF-04). */
export function ProductInformation({ product }: { product: Product }) {
  const [tab, setTab] = useState<Tab>("description");
  const specifications = useMemo(() => {
    const rows: [string, string][] = [];
    if (product.categoryInfo?.name || product.category) rows.push(["Kategoriya", product.categoryInfo?.name ?? product.category]);
    const seen = new Set(rows.map(([name]) => name.toLocaleLowerCase("uz")));
    for (const attribute of product.attributes) {
      const name = attribute.name.trim();
      if (seen.has(name.toLocaleLowerCase("uz"))) continue;
      rows.push([name, attribute.value.trim()]);
      seen.add(name.toLocaleLowerCase("uz"));
    }
    return rows;
  }, [product]);

  return <section className="product-information">
    <div className="product-tabs" role="tablist" aria-label="Mahsulot ma’lumotlari">
      <button role="tab" aria-selected={tab === "description"} className={tab === "description" ? "active" : ""} onClick={() => setTab("description")}>Mahsulot tavsifi</button>
      <button role="tab" aria-selected={tab === "specifications"} className={tab === "specifications" ? "active" : ""} onClick={() => setTab("specifications")}>Xususiyatlar</button>
      <button role="tab" aria-selected={tab === "delivery"} className={tab === "delivery" ? "active" : ""} onClick={() => setTab("delivery")}>Yetkazish va to‘lov</button>
    </div>
    <div className="product-info-layout">
      <div className="product-info-body">
        {/* Uchala bo'lim ham HTML'da bor — qidiruv tizimi ko'radi, foydalanuvchi faqat tanlanganini. */}
        <div className="description-content" role="tabpanel" hidden={tab !== "description"}><h2>{product.name} haqida</h2><p>{product.description || "Bu tovar uchun tavsif hali kiritilmagan."}</p></div>
        <div className="specification-table" role="tabpanel" hidden={tab !== "specifications"}><h2>Mahsulot xususiyatlari</h2>{specifications.length ? specifications.map(([name, value]) => <p key={name}><span>{name}</span><b>{value}</b></p>) : <p className="product-info-empty">Qo‘shimcha xususiyatlar kiritilmagan.</p>}</div>
        <div className="delivery-details" role="tabpanel" hidden={tab !== "delivery"}><h2>Yetkazib berish va to‘lov</h2><div><span><Truck/></span><p><b>Hammasi bitta posilkada</b><small>Savatdagi hamma tovar bir marta yetkaziladi — narx posilka og‘irligi va manzilga qarab.</small></p></div><div><span><CreditCard/></span><p><b>To‘lov qabul qilganda</b><small>Tovarni ko‘rib, keyin naqd yoki kuryerning terminali orqali to‘laysiz.</small></p></div><div><span><PackageCheck/></span><p><b>Operator tasdiqlaydi</b><small>Buyurtmadan keyin manzil va summani telefonda aniqlashtiramiz.</small></p></div></div>
      </div>
    </div>
  </section>;
}
