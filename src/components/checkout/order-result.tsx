import type { ReactNode } from "react";
import { formatPhoneFull } from "@/lib/phone";
import { RESULT_TEXTS } from "@/lib/order-result";
import { CheckIcon, MessageIcon, PhoneIcon } from "../icons";

/** Yashil blok: ✓ doira, sarlavha, matn («Rahmat, …!», «Buyurtmangiz tasdiqlandi»). */
export function ResultCard({ title, children }: { title: string; children: ReactNode }) {
  return <section className="result-card" aria-labelledby="natija">
    <span className="result-card__icon"><CheckIcon size={28} width={2.6}/></span>
    <h1 id="natija">{title}</h1>
    {children}
  </section>;
}

/** Sariq blok: belgi + sarlavha va matn qatorlari (qo‘ng‘iroq, SMS, muddati o‘tgan havola). */
export function NoticeCard({ icon, title, heading = "h2", children }: { icon: "phone" | "sms"; title: ReactNode; heading?: "h1" | "h2"; children: ReactNode }) {
  const Heading = heading;
  return <section className="notice-card">
    <Heading className="notice-card__title">{icon === "sms" ? <MessageIcon size={24}/> : <PhoneIcon size={24}/>}<span>{title}</span></Heading>
    {children}
  </section>;
}

export const CallHours = () => <p>{RESULT_TEXTS.callFrom} <span className="nowrap">{RESULT_TEXTS.callHours}</span> {RESULT_TEXTS.callHoursTail}</p>;

/** «Telefoningizni yoningizda tuting…» (CALL) yoki ish vaqtidan tashqari (sq-1); oxirida qo‘ng‘iroq qilinadigan raqam. */
export function CallCard({ phone, offHours }: { phone: string; offHours: boolean }) {
  return <NoticeCard icon="phone" title={offHours ? RESULT_TEXTS.callTitleOffHours : RESULT_TEXTS.callTitle}>
    <p>{RESULT_TEXTS.callText}</p>
    <CallHours/>
    <p>{RESULT_TEXTS.callPhone}</p>
    <p className="notice-card__phone">{formatPhoneFull(phone)}</p>
  </NoticeCard>;
}

/** «Endi SMS dagi havolani bosing» — havola 30 daqiqa (BE-34 `SMS_CONFIRM_WINDOW_MIN`). */
export function SmsCard({ phone }: { phone: string }) {
  return <NoticeCard icon="sms" title={RESULT_TEXTS.smsTitle}>
    <p>{RESULT_TEXTS.smsSentBefore} <b className="nowrap">{formatPhoneFull(phone)}</b> {RESULT_TEXTS.smsSentAfter}</p>
    <p>{RESULT_TEXTS.smsWindow}</p>
    <p>{RESULT_TEXTS.smsSafe}</p>
  </NoticeCard>;
}

/** «Keyin nima bo‘ladi» — yashil ✓ ro‘yxat. */
export function NextSteps({ steps }: { steps: readonly string[] }) {
  return <section className="next-steps" aria-labelledby="keyin">
    <h2 id="keyin">{RESULT_TEXTS.next}</h2>
    <ul>{steps.map((step) => <li key={step}><CheckIcon size={20} width={2}/><span>{step}</span></li>)}</ul>
  </section>;
}
