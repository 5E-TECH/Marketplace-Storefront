import type { CartItem, Product } from "@/types/commerce";

/**
 * Savat qatori mahsulotining hozirgi holati (`GET /storefront/products/:id`): `ok` — sotuvda (qoldiq 0 bo‘lishi mumkin),
 * `gone` — 404, sotuvdan olingan; `error` — tarmoq xatosi, qator savatdagi surat bilan ko‘rinadi.
 */
export type LineProduct = { status: "ok"; product: Product } | { status: "gone" } | { status: "error" };

export type CartLine = {
  item: CartItem;
  product?: Product;
  /** Sotuvdan olingan yoki qoldiq 0 — «Vaqtincha yo‘q», buyurtmaga kirmaydi (savat-2). */
  out: boolean;
  /** Buyurtma narxi: BE-34 buyurtmani joriy tasdiqlangan narx bilan yozadi, savat qatorida esa qo‘shilgandagi surat. */
  price: number;
  /** Narx savatga qo‘shilgandan keyin o‘zgargan (savat-3). */
  changed: boolean;
};

export type CartSummary = {
  lines: CartLine[];
  /** Buyurtmaga kiradigan qatorlar. */
  available: CartLine[];
  out: CartLine[];
  quantity: number;
  subtotal: number;
  /**
   * Bitta posilka yetkazishi [taklif, BE-34 savol 2]: backend `combinedDelivery` — eng katta «bepul emas» tovarning
   * ko‘rinadigan narxi; ommaviy API da yo‘q, shuning uchun qatorlar mahsulotidan eng kattasi. Hech biri ma’lum bo‘lmasa `null`.
   */
  delivery: { center: number; address: number } | null;
  /** Posilka og‘irligi — hamma tovarda `weightGrams` bo‘lsa [taklif]; bo‘lmasa `null`. */
  weightGrams: number | null;
  priceChanged: boolean;
};

const max = (values: number[]) => values.length ? Math.max(...values) : null;
const known = (value: number | undefined): value is number => value !== undefined && Number.isFinite(value) && value >= 0;

export function cartSummary(items: CartItem[], products: Record<string, LineProduct>): CartSummary {
  const lines = items.map((item): CartLine => {
    const state = products[String(item.productId)];
    const product = state?.status === "ok" ? state.product : undefined;
    const out = state?.status === "gone" || product?.inStock === false;
    const price = product && product.price > 0 ? product.price : item.unitPrice;
    return { item, product, out, price, changed: !out && price !== item.unitPrice };
  });
  const available = lines.filter((line) => !line.out);
  const center = max(available.map((line) => line.product?.deliveryToCenter).filter(known));
  const address = max(available.map((line) => line.product?.deliveryToAddress).filter(known));
  const weights = available.map((line) => line.product?.weightGrams === undefined ? null : line.product.weightGrams * line.item.quantity);
  return {
    lines,
    available,
    out: lines.filter((line) => line.out),
    quantity: available.reduce((sum, line) => sum + line.item.quantity, 0),
    subtotal: available.reduce((sum, line) => sum + line.price * line.item.quantity, 0),
    delivery: center !== null && address !== null ? { center, address } : null,
    weightGrams: available.length && weights.every((value) => value !== null) ? weights.reduce<number>((sum, value) => sum + (value ?? 0), 0) : null,
    priceChanged: available.some((line) => line.changed),
  };
}

/**
 * «Shu posilkaga yana bitta qo‘shasizmi?» — savatda yo‘q, sotuvdagi bitta tovar, arzonlari oldin. Tavsiya API si yo‘q
 * [taklif, BE-34 savol 1]: yangi kelganlar ichidan.
 */
export function pickCartUpsell(items: CartItem[], pool: Product[]): Product | null {
  const inCart = new Set(items.map((item) => String(item.productId)));
  const candidates = pool.filter((product) => product.inStock !== false && product.price > 0 && !inCart.has(String(product.id)));
  return [...candidates].sort((a, b) => a.price - b.price)[0] ?? null;
}

/** «Qaytarish» (savat-5) uchun mahsulot: hozirgi ma’lumot bo‘lmasa — savat qatoridagi surat (savatga faqat `id` ketadi). */
export function lineProduct(line: CartLine): Product {
  if (line.product) return line.product;
  const { item } = line;
  return { id: item.productId, name: item.name, price: item.unitPrice, image: item.image, images: [item.image], category: "", description: "", attributes: [], isBad: false, inStock: null };
}
