import type { AddCartInput, Cart, CartItem } from "@/types/commerce";
import { apiRequest } from "@/lib/api";
import { validateStorefrontCartDto } from "@/generated/api-validators";
import type { StorefrontCartDto } from "@/types/storefront-api";

/**
 * Mehmon savati (BE-34): `x-session-id` bo‘yicha, login yo‘q. Qatorda nom, rasm va narx savatga qo‘shilgandagi surat —
 * mahsulotni alohida so‘rash shart emas. Do‘kon va variant yo‘q: hamma tovar bitta posilkada (SF-04).
 */
const CART_PATH = "/storefront/cart";
const MAX_QUANTITY = 1000;

const toCart = (dto: StorefrontCartDto): Cart => {
  const items = dto.items.map((line): CartItem => ({
    id: line.id,
    productId: line.productId,
    name: line.productName,
    image: line.imageUrl?.trim() || "/placeholder-product.svg",
    unitPrice: line.unitPrice,
    quantity: line.quantity,
    lineTotal: line.lineTotal,
  }));
  return { items, totalAmount: dto.totalAmount, totalQuantity: dto.totalQuantity };
};

const quantityError = (quantity: number): Error | null => Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY
  ? null
  : new Error(`Miqdor 1 dan ${MAX_QUANTITY} gacha butun son bo‘lishi kerak`);

// Har chaqiruv yo‘li va usuli ochiq yozilgan — `contract:check` ularni OpenAPI bilan solishtiradi.
const validate = validateStorefrontCartDto;

export const cartService = {
  async get(): Promise<Cart> { return toCart(await apiRequest(CART_PATH, { validate })); },
  async add({ product, quantity }: AddCartInput): Promise<Cart> {
    const error = quantityError(quantity);
    if (error) throw error;
    return toCart(await apiRequest(`${CART_PATH}/items`, { method: "POST", body: { productId: String(product.id), quantity }, validate }));
  },
  async update(itemId: string, quantity: number): Promise<Cart> {
    const error = quantityError(quantity);
    if (error) throw error;
    return toCart(await apiRequest(`${CART_PATH}/items/${encodeURIComponent(itemId)}`, { method: "PATCH", body: { quantity }, validate }));
  },
  async remove(itemId: string): Promise<Cart> {
    return toCart(await apiRequest(`${CART_PATH}/items/${encodeURIComponent(itemId)}`, { method: "DELETE", validate }));
  },
  async clear(): Promise<Cart> { return toCart(await apiRequest(CART_PATH, { method: "DELETE", validate })); },
};

/** Optimistik miqdor bilan hisob: summa server qatoridan emas, joriy miqdordan (debounce paytida ham to‘g‘ri). */
export const cartTotals = (items: CartItem[]) => ({
  quantity: items.reduce((sum, item) => sum + item.quantity, 0),
  subtotal: items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
});
