import type { Metadata } from "next";
import { CartView } from "@/components/cart/cart-view";
import { PICK_POOL } from "@/lib/product-picks";
import { privateRobots } from "@/lib/seo";
import { productService } from "@/services/product.service";

export const metadata: Metadata = { title: "Savat", description: "Elchi Market savatingizdagi tovarlar: hammasi bitta posilkada, to‘lov tovarni olganingizda.", robots: privateRobots };

/**
 * Savat (sf-sayt-savat). Savatning o‘zi brauzerda yuklanadi (mehmon kaliti shu qurilmada); server faqat yangi
 * tovarlarni beradi — «Yana bitta qo‘shasizmi?» va bo‘sh savat tavsiyalari. Ro‘yxat yuklanmasa — ular chiqmaydi.
 */
export default async function CartPage() {
  const pool = await productService.list({ page: 1, limit: PICK_POOL });
  return <main className="cart-page"><CartView pool={pool.data}/></main>;
}
