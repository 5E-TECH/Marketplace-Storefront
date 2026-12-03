import { HOURS, supportPhone } from "@/lib/texts";
import { PhoneS3Icon } from "./icons";

/** `tel:` manzili: faqat `+` va raqamlar. */
export const telHref = (phone: string) => `tel:${phone.replace(/[^+\d]/g, "")}`;

/** {HOURS}: soat va «(Toshkent vaqti).» qatorda bo‘linmaydi (taxtalardagi `white-space:nowrap`). */
export function Hours({ className }: { className?: string }) {
  const [lead, time, zone] = /^(.*?)\s(\d\d:\d\d–\d\d:\d\d)\s(.*)$/.exec(HOURS)?.slice(1) ?? [HOURS, "", ""];
  return <p className={className}>{lead} <span className="nowrap">{time}</span> <span className="nowrap">{zone}</span></p>;
}

export function PhoneLink({ phone, className }: { phone: string; className?: string }) {
  return <p className={className}><a className="phone-link" href={telHref(phone)}>{phone}</a></p>;
}

/**
 * Aloqa kartasi (sf-landing-404, sf-xato, sf-texnik-ishlar, toxtatilgan-3): telefon belgisi va sarlavha, keyin
 * {ASK} da {HOURS} va telefon, «Savol bo‘lsa:» da telefon va {HOURS}. Telefon (EQ-05) sozlanmagan bo‘lsa
 * karta umuman chiqmaydi — bo‘sh joy qolmaydi (holat-matnlari.md, 3-savol).
 */
export function SupportContact({ lead, hoursFirst }: { lead: string; hoursFirst: boolean }) {
  const phone = supportPhone();
  if (!phone) return null;
  return (
    <section className="sys-card" data-block="support">
      <p className="sys-card__head"><PhoneS3Icon />{lead}</p>
      {hoursFirst ? (
        <><Hours className="sys-card__line" /><PhoneLink phone={phone} className="sys-card__phone" /></>
      ) : (
        <><PhoneLink phone={phone} className="sys-card__line muted" /><Hours className="sys-card__hours" /></>
      )}
    </section>
  );
}
