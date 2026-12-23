import type { Metadata } from "next";
import { SubscribeSection } from "@/components/marketing/subscribe-block";
import { SUBSCRIBE_ENABLED, SUBSCRIBE_TEXTS, telegramBotUrl } from "@/lib/marketing";
import { marketingService } from "@/services/marketing.service";

export const metadata: Metadata = {
  title: SUBSCRIBE_TEXTS.pageTitle,
  description: "Qayta xaridda narx pastroq: yangi takliflar va qayta xarid narxi SMS orqali — faqat roziligingiz bilan, xohlagan payt to‘xtatasiz.",
};

/**
 * Takliflarga obuna (№312 `sf-obuna`): «rahmat», qadoq varaqasidagi QR va sayt pastidagi havola shu yerga olib keladi.
 * Taxta chizilmagan — «rahmat» kartalari (rahmat-9 … rahmat-11) va huquqiy sahifalar uslubida. Rozilik matni serverdan.
 */
export default async function SubscribePage() {
  const consent = await marketingService.consentText();
  return <main className="result-page">
    <div className="wrap obuna-page">
      <h1>{SUBSCRIBE_TEXTS.pageTitle}</h1>
      <SubscribeSection consent={consent} telegram={telegramBotUrl()} enabled={SUBSCRIBE_ENABLED}/>
    </div>
  </main>;
}
