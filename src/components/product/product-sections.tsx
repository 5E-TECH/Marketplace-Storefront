import Link from "next/link";
import type { ReactNode } from "react";
import { formatPrice, formatWeight } from "@/lib/format";
import { HOURS, supportPhone } from "@/lib/site";
import type { Product } from "@/types/commerce";
import { CheckIcon, ChevronDownIcon } from "../icons";

const som = (value: number) => value === 0 ? "bepul" : `${formatPrice(value)} so‘m`;
const fold = (value: string) => value.trim().toLocaleLowerCase("uz").replace(/[‘’ʻʼ`']/g, "'");
/** «Qutida» alohida maydon emas [taklif]: shu nomli xususiyat (masalan «Qutida», «Komplekt») bo‘limga chiqadi. */
const BOX_NAMES = new Set(["qutida", "qutida nima bor", "komplekt", "komplektatsiya", "to'plam"]);
const WEIGHT_NAMES = new Set(["og'irlik", "og'irligi", "vazn", "vazni"]);
const LIST_MARK = /^\s*(?:[-•*✓–—]\s*)/;

/**
 * Tavsif: bir necha qator bo‘lsa — har biri ✓ bilan (S2-mahsulot afzalliklari), bitta qator — oddiy matn.
 * BE-34 da alohida «afzalliklar» maydoni yo‘q [taklif] — admin tavsifni qatorlab yozadi.
 */
export function descriptionParts(description: string): { bullets: string[]; text: string | null } {
  const lines = description.split(/\r?\n/).map((line) => line.replace(LIST_MARK, "").trim()).filter(Boolean);
  if (lines.length >= 2) return { bullets: lines, text: null };
  return { bullets: [], text: lines[0] ?? null };
}

export function productSpecs(product: Product): { box: string | null; rows: [string, string][] } {
  let box: string | null = null;
  const rows: [string, string][] = [];
  for (const { name, value } of product.attributes) {
    if (BOX_NAMES.has(fold(name))) { box ??= value.trim(); continue; }
    rows.push([name.trim(), value.trim()]);
  }
  if (product.weightGrams && !rows.some(([name]) => WEIGHT_NAMES.has(fold(name)))) rows.push(["Og‘irlik", formatWeight(product.weightGrams)]);
  if (product.categoryInfo) rows.push(["Kategoriya", product.categoryInfo.name]);
  return { box, rows };
}

/** Afzalliklar, «Qutida» va «Xususiyatlar» (S2-mahsulot chap ustun; planshetda ikki ustun). */
export function ProductAbout({ product }: { product: Product }) {
  const { bullets, text } = descriptionParts(product.description);
  const { box, rows } = productSpecs(product);
  if (!bullets.length && !text && !box && !rows.length) return null;
  return <div className="pdp-about">
    {(bullets.length > 0 || text || box) && <div className="pdp-about__main">
      {bullets.length > 0 && <ul className="pdp-benefits">{bullets.map((item) => <li key={item}><CheckIcon size={18}/><span>{item}</span></li>)}</ul>}
      {text && <p className="pdp-description">{text}</p>}
      {box && <section className="pdp-block"><h2>Qutida</h2><p>{box}</p></section>}
    </div>}
    {rows.length > 0 && <section className="pdp-block pdp-specs">
      <h2>Xususiyatlar</h2>
      <dl className="pdp-table">{rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    </section>}
  </div>;
}

/**
 * «Yetkazish va to‘lov» (S2-mahsulot). «Muddat» va qaytarish muddati — egadan javob yo‘q (EQ-10), «[…]» joylar
 * chiqmaydi (SF-07 qarori): qaytarish qatori «Qaytarish tartibi» sahifasiga olib boradi.
 */
export function DeliveryInfo({ product }: { product: Product }) {
  const rows: { key: string; value: ReactNode; strong?: boolean }[] = [
    { key: "Yetkazadi", value: "Elchi Pochta" },
    ...(product.deliveryToCenter !== undefined ? [{ key: "Viloyat, tuman markazigacha", value: som(product.deliveryToCenter), strong: true }] : []),
    ...(product.deliveryToAddress !== undefined ? [{ key: "Eshikkacha", value: som(product.deliveryToAddress), strong: true }] : []),
    { key: "To‘lov", value: "tovarni olganingizda" },
    { key: "Qaytarish", value: <Link href="/qaytarish">Qaytarish tartibi</Link> },
  ];
  return <section className="pdp-block pdp-delivery" aria-labelledby="yetkazish-tolov">
    <h2 id="yetkazish-tolov">Yetkazish va to‘lov</h2>
    <div className="pdp-delivery__grid">
      <dl className="pdp-table">{rows.map((row) => <div key={row.key} className={row.strong ? "is-strong" : undefined}><dt>{row.key}</dt><dd>{row.value}</dd></div>)}</dl>
      <div className="pdp-delivery__text">
        <p>Buyurtmani qo‘ng‘iroq yoki SMS orqali tasdiqlaysiz. Qo‘ng‘iroqlar <span className="nowrap">{HOURS}</span> (Toshkent vaqti), +998 bilan boshlanadigan raqamdan.</p>
        <p className="pdp-delivery__safe"><CheckIcon size={18}/><span>Operator karta raqami yoki SMS kodni so‘ramaydi</span></p>
        <p>Tasdiqlangach SMS keladi. Posilka yo‘lga chiqqanda trek raqami bilan.</p>
        <p>Savatdagi hamma tovar bitta posilkada: yetkazish bir marta, og‘irlikka qarab.</p>
        <p className="pdp-delivery__last">Ariza — bu hali to‘lov emas.</p>
      </div>
    </div>
  </section>;
}

type Faq = { q: string; a: ReactNode; open?: boolean };

/**
 * «Savollar va javoblar» (S2-mahsulot; S3 savollari): JS siz ochiladi. «Qachon keladi?» — muddat egadan kelmagan,
 * chiqmaydi; «Savolim bo‘lsa…» — aloqa telefoni (EQ-05) bo‘lsa.
 */
export function ProductFaq({ product }: { product: Product }) {
  const phone = supportPhone();
  const prices = product.deliveryToCenter !== undefined && product.deliveryToAddress !== undefined
    ? `Markazgacha ${som(product.deliveryToCenter)}, eshikkacha ${som(product.deliveryToAddress)}. ` : "";
  const items: Faq[] = [
    { q: "Qachon to‘layman?", a: "Tovarni olganingizda to‘laysiz. Ariza — bu hali to‘lov emas.", open: true },
    { q: "Buyurtma qanday tasdiqlanadi?", a: `Buyurtma berishda o‘zingiz tanlaysiz. «Qo‘ng‘iroq qiling» — operatorimiz qo‘ng‘iroq qilib, buyurtmani tasdiqlaydi; qo‘ng‘iroqlar ${HOURS} (Toshkent vaqti), +998 bilan boshlanadigan raqamdan. «Qo‘ng‘iroqsiz, SMS orqali tasdiqlayman» — SMS dagi havolani bosasiz, buyurtma darhol tasdiqlanadi; bosmasangiz, operator qo‘ng‘iroq qiladi.` },
    { q: "Yetkazish qancha turadi?", a: `${prices}Savatdagi hamma tovar bitta posilkada: yetkazish bir marta, og‘irlikka qarab.`, open: true },
    { q: "Operator karta raqamini so‘raydimi?", a: "Yo‘q. Operator karta raqami yoki SMS kodni so‘ramaydi." },
    { q: "Manzilni qayerda aytaman?", a: "Buyurtma formasida yozasiz: viloyat, tuman, ko‘cha va uy. Operator qo‘ng‘iroqda tekshiradi." },
    { q: "Yoqmasa yoki buzuq bo‘lsa-chi?", a: <>Qaytarish shartlari — <Link href="/qaytarish">Qaytarish tartibi</Link> sahifasida.</> },
    ...(phone ? [{ q: "Savolim bo‘lsa, kimga murojaat qilaman?", a: <>Qo‘ng‘iroq qiling: <a className="nowrap" href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a>, {HOURS} (Toshkent vaqti).</> }] : []),
  ];
  return <section className="pdp-faq" aria-labelledby="savollar">
    <h2 id="savollar">Savollar va javoblar</h2>
    <div className="pdp-faq__list">{items.map((item) => <details key={item.q} open={item.open}>
      <summary><span>{item.q}</span><ChevronDownIcon/></summary>
      <p>{item.a}</p>
    </details>)}</div>
  </section>;
}
