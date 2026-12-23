import type { Metadata } from "next";
import { UnsubscribeView } from "@/components/marketing/unsubscribe-view";
import { ApiError } from "@/lib/api";
import { clientHeaders } from "@/lib/client-headers";
import { infoState, isUnsubscribeToken, parseUnsubscribeState, unsubscribeFailure, UNSUBSCRIBE_PARAM, UNSUBSCRIBE_TEXTS, type UnsubscribeState } from "@/lib/marketing";
import { privateRobots } from "@/lib/seo";
import { marketingService } from "@/services/marketing.service";

// Havoladagi kalit boshqa saytga `Referer` bilan ketmasin.
export const metadata: Metadata = { title: UNSUBSCRIBE_TEXTS.title, robots: privateRobots, referrer: "no-referrer" };

type Props = { params: Promise<{ token: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * Reklama SMS idagi «obunadan chiqish» havolasi (№26 `sf-obunadan-chiqish`; BE-108). Backend
 * `MARKETING_UNSUBSCRIBE_URL = https://<sayt>/obunadan-chiqish`, oxiriga kalit qo‘shadi. Sahifa avval holatni so‘raydi
 * (`GET`, niqoblangan raqam), mijoz tugmani bossa — `POST`: havolani oldindan ochadigan ilova obunani o‘chirmaydi.
 * `?holat=` — JS siz forma natijasi (`app/api/obuna/chiqish`). Kalit ko‘rinishi noto‘g‘ri bo‘lsa — so‘rovsiz.
 */
export default async function UnsubscribePage({ params, searchParams }: Props) {
  const [{ token }, query] = await Promise.all([params, searchParams]);
  const value = decodeURIComponent(token);
  let state: UnsubscribeState = "invalid";
  let phone: string | null = null;
  if (isUnsubscribeToken(value)) {
    const forced = parseUnsubscribeState(query[UNSUBSCRIBE_PARAM]);
    try {
      const info = await marketingService.unsubscribeInfo(value, await clientHeaders());
      phone = info.phoneMasked;
      state = infoState(info.subscribed);
      // JS siz bosilgandan keyin: chiqildi — «chiqdingiz»; xato — tugma xato izohi bilan.
      if (!info.subscribed && forced === "done") state = "done";
      if (info.subscribed && forced === "failed") state = "failed";
    } catch (error) {
      // Holatni bilib bo‘lmadi (tarmoq, 5xx): tugma baribir ko‘rsatiladi — bosilganda POST natijasi hal qiladi.
      const failure = unsubscribeFailure(error instanceof ApiError ? error.status : undefined);
      state = failure === "invalid" ? "invalid" : forced === "failed" ? "failed" : "ask";
    }
  }
  return <main className="result-page"><UnsubscribeView token={value} initial={state} phone={phone}/></main>;
}
