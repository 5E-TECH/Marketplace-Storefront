import type { Metadata } from "next";
import { ConfirmView } from "@/components/checkout/confirm-view";
import { CONFIRM_PARAM, isConfirmToken, parseConfirmState } from "@/lib/order-result";
import { privateRobots } from "@/lib/seo";

// Havoladagi kalit boshqa saytga `Referer` bilan ketmasin.
export const metadata: Metadata = { title: "Buyurtmani tasdiqlash", robots: privateRobots, referrer: "no-referrer" };

type Props = { params: Promise<{ token: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * SMS dagi havola (BE-34 `SITE_ORDER_CONFIRM_URL` = `https://<sayt>/buyurtma/tasdiq`, oxiriga kalit qo‘shiladi).
 * Kalit ko‘rinishi noto‘g‘ri bo‘lsa so‘rovsiz «Havola ishlamadi» (sq-8); `?holat=` — JS siz forma natijasi (sq-9).
 */
export default async function ConfirmPage({ params, searchParams }: Props) {
  const [{ token }, query] = await Promise.all([params, searchParams]);
  const value = decodeURIComponent(token);
  const initial = isConfirmToken(value) ? parseConfirmState(query[CONFIRM_PARAM]) : "invalid";
  return <main className="result-page"><ConfirmView token={value} initial={initial}/></main>;
}
