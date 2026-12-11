import { PAGE_ERROR } from "@/lib/texts";
import { AlertIcon } from "./icons";
import { RetryButton } from "./retry-button";
import { SupportContact } from "./support-contact";
import { SysPage } from "./sys-page";

/**
 * xato-1 · Sotuvchi sahifasi ochilmadi (sf-xato): qizil `role=alert` quti, «Qayta urinish» (xato-2 —
 * «Tekshirilmoqda…»), o‘ng ustunda «Buyurtma bermoqchi edingizmi?» va «Savol bo‘lsa:» kartalari.
 * Piksel yo‘q, katalog havolasi yo‘q.
 */
export function PageErrorView() {
  return (
    <SysPage page="xato"
      side={
        <>
          <section className="sys-card sys-card--plain-mobile">
            <h2 className="sys-card__title">{PAGE_ERROR.orderTitle}</h2>
            <p className="sys-card__line">{PAGE_ERROR.orderBody}</p>
          </section>
          <SupportContact lead={PAGE_ERROR.question} hoursFirst={false} />
        </>
      }>
      <div className="sys-box sys-box--error" role="alert">
        <AlertIcon className="sys-box__icon" />
        <div className="sys-box__text">
          <h1>{PAGE_ERROR.title}</h1>
          <p>{PAGE_ERROR.body}</p>
        </div>
      </div>
      <div className="sys-actions"><RetryButton label={PAGE_ERROR.retry} /></div>
    </SysPage>
  );
}
