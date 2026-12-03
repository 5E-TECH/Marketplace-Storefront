import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClockIcon } from "@/components/icons";
import { SupportContact } from "@/components/support-contact";
import { SysPage } from "@/components/sys-page";
import { TEXNIK } from "@/lib/legal-texts";
import { readMaintenance } from "@/lib/maintenance";
import { PAGE_ERROR } from "@/lib/texts";

/**
 * texnik-1 (sf-texnik-ishlar): texnik ishlar paytida sotuvchi sahifasi yo‘llari middleware’da shu sahifaga
 * yo‘naltiriladi, manzil o‘zgarmaydi — «Sahifani yangilash» o‘sha havolani qayta ochadi. Texnik ishlar yo‘q
 * paytda bu yo‘l 404. Har so‘rovda o‘qiladi (statik emas): rejim konteyner muhitidan (`lib/maintenance.ts`).
 * Piksel yo‘q, forma yo‘q.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: TEXNIK.title };

export default function MaintenancePage() {
  const maintenance = readMaintenance();
  if (!maintenance.on) notFound();
  return (
    <SysPage page="texnik"
      side={
        <>
          <section className="sys-card sys-card--plain-mobile">
            <p className="sys-card__title sys-card__title--sm">{TEXNIK.keepTitle}</p>
            <p className="sys-card__line sys-card__line--tight">{TEXNIK.keepBody}</p>
          </section>
          <SupportContact lead={PAGE_ERROR.question} hoursFirst={false} />
        </>
      }>
      <div className="sys-box sys-box--amber" role="status">
        <ClockIcon className="sys-box__icon" />
        <div className="sys-box__text">
          <h1>{TEXNIK.title}</h1>
          <p>{TEXNIK.body}</p>
          {maintenance.endsAt ? <p className="sys-box__ends">{TEXNIK.endsAt} <span>{maintenance.endsAt}</span></p> : null}
        </div>
      </div>
      <div className="sys-actions"><a className="sys-button" href="">{TEXNIK.refresh}</a></div>
    </SysPage>
  );
}
