import type { Metadata } from "next";
import { CheckoutView } from "@/components/checkout/checkout-view";
import { DELIVERY_PARAM, parseDeliveryMode } from "@/lib/checkout-link";
import { PICK_POOL } from "@/lib/product-picks";
import { privateRobots } from "@/lib/seo";
import { marketingService } from "@/services/marketing.service";
import { productService } from "@/services/product.service";
import { regionService } from "@/services/site-order.service";

export const metadata: Metadata = { title: "Buyurtma", description: "Ism, raqam va manzilingizni qoldiring — operator buyurtmani tasdiqlaydi, to‘lov tovarni olganingizda.", robots: privateRobots };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * Buyurtma rasmiylashtirish (sf-sayt-rasmiylashtirish). Savat brauzerda (mehmon kaliti shu qurilmada); server viloyat →
 * tuman ro‘yxatini va yangi tovarlarni beradi — qator narxi kelguncha hisob shu ro‘yxatdan. `?yetkazish=eshik` — mahsulot
 * sahifasida «Eshikkacha» tanlangan. SF-14: reklama roziligi belgisi matni (BE-108 `GET /marketing-consent`) ham serverdan.
 */
export default async function CheckoutPage({ searchParams }: Props) {
  const [query, regions, pool, marketing] = await Promise.all([searchParams, regionService.tree(), productService.list({ page: 1, limit: PICK_POOL }), marketingService.consentText()]);
  return <main className="checkout-page"><CheckoutView pool={pool.data} regions={regions} initialMode={parseDeliveryMode(query[DELIVERY_PARAM])} marketing={marketing}/></main>;
}
