import type { DeliveryMode } from "@/lib/checkout-link";
import type { CartItem, CartParcel, Product } from "@/types/commerce";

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
   * Bitta posilka yetkazishi. Savat javobida backend hisobi (BE-131 `delivery.options` — buyurtma, operator kartasi va
   * SMS dagi bilan bir xil) bo‘lsa — o‘sha. Yo‘q bo‘lsa (katalog javob bermadi yoki «Vaqtincha yo‘q» qator bor) taxmin:
   * qatorlar mahsulotidan eng kattasi — og‘ir posilkada backenddan kam chiqishi mumkin. Hech biri ma’lum bo‘lmasa `null`.
   */
  delivery: { center: number; address: number } | null;
  /** Posilka og‘irligi: backend `parcel.weightGrams`, yo‘q bo‘lsa — hamma tovarda `weightGrams` bo‘lsa yig‘indisi; bo‘lmasa `null`. */
  weightGrams: number | null;
  /** Backend «Jami» (`grandTotal`) — faqat `delivery` backenddan olinganda; `orderTotals` uni shu tur va shu summada oladi. */
  grandTotal: CartParcel["grandTotal"];
  priceChanged: boolean;
};

const max = (values: number[]) => values.length ? Math.max(...values) : null;
const known = (value: number | undefined): value is number => value !== undefined && Number.isFinite(value) && value >= 0;

/**
 * Savat, rasmiylashtirish va «rahmat» uchun bitta hisob. `parcel` — savat javobidagi backend posilka hisobi. U butun
 * savatdan hisoblanadi: «Vaqtincha yo‘q» qator bo‘lsa unga kirgan bo‘lishi mumkin, shuning uchun o‘sha paytda taxmin
 * olinadi. Bunday qator buyurtmadan oldin olib tashlanadi va yangi javob hisobni yangilaydi. Miqdor o‘zgarganda server
 * javobi kelguncha (≈0.5 s) oldingi hisob turadi.
 */
export function cartSummary(items: CartItem[], products: Record<string, LineProduct>, parcel: CartParcel | null = null): CartSummary {
  const lines = items.map((item): CartLine => {
    const state = products[String(item.productId)];
    const product = state?.status === "ok" ? state.product : undefined;
    const out = state?.status === "gone" || product?.inStock === false;
    const price = product && product.price > 0 ? product.price : item.unitPrice;
    return { item, product, out, price, changed: !out && price !== item.unitPrice };
  });
  const available = lines.filter((line) => !line.out);
  const out = lines.filter((line) => line.out);
  const server = parcel && available.length && !out.length ? parcel : null;
  const center = max(available.map((line) => line.product?.deliveryToCenter).filter(known));
  const address = max(available.map((line) => line.product?.deliveryToAddress).filter(known));
  const weights = available.map((line) => line.product?.weightGrams === undefined ? null : line.product.weightGrams * line.item.quantity);
  return {
    lines,
    available,
    out,
    quantity: available.reduce((sum, line) => sum + line.item.quantity, 0),
    subtotal: available.reduce((sum, line) => sum + line.price * line.item.quantity, 0),
    delivery: server?.delivery ?? (center !== null && address !== null ? { center, address } : null),
    weightGrams: server?.weightGrams ?? (available.length && weights.every((value) => value !== null) ? weights.reduce<number>((sum, value) => sum + (value ?? 0), 0) : null),
    grandTotal: server?.delivery ? server.grandTotal : null,
    priceChanged: available.some((line) => line.changed),
  };
}

const WHERE: Record<DeliveryMode, "CENTER" | "ADDRESS"> = { markaz: "CENTER", eshik: "ADDRESS" };

/**
 * Tanlangan yetkazish bo‘yicha «Jami» (savat, rasmiylashtirish va «rahmat» bir xil sonni oladi): `chosen` — tanlangani,
 * `other` — ikkinchisi (izoh qatori uchun); yetkazish noma’lum bo‘lsa ikkalasi `null`, «Jami» — faqat tovarlar.
 * Backend `grandTotal` shu tur uchun va tovarlar summasi o‘zgarmagan bo‘lsa — aynan u. Narx yangilangan (savat-3) yoki
 * miqdor hali serverga yetmagan bo‘lsa — joriy tovarlar + backend yetkazishi (buyurtma ham joriy narx bilan yoziladi).
 */
export function orderTotals(summary: Pick<CartSummary, "delivery" | "subtotal" | "grandTotal">, mode: DeliveryMode): { chosen: number | null; other: number | null; total: number } {
  const { delivery, subtotal, grandTotal } = summary;
  const chosen = delivery ? (mode === "eshik" ? delivery.address : delivery.center) : null;
  const other = delivery ? (mode === "eshik" ? delivery.center : delivery.address) : null;
  const server = grandTotal && grandTotal.whereDeliver === WHERE[mode] && grandTotal.goods === subtotal ? grandTotal.amount : null;
  return { chosen, other, total: server ?? subtotal + (chosen ?? 0) };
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
