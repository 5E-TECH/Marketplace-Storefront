import { NOT_FOUND_REMOVED } from "@/lib/legal-texts";
import { ASK, NOT_FOUND, supportPhone } from "@/lib/texts";
import { OpenedLink } from "./opened-link";
import { OrderSteps } from "./order-steps";
import { SupportContact } from "./support-contact";
import { SysPage } from "./sys-page";

/**
 * 404-1 · Noma’lum kod (SF-01 TC3) va 404-2 · O‘chirilgan (SF-07): neytral — qizil va to‘ldirilgan tugma yo‘q.
 * 404-2 da sarlavha, izoh va 2-qadam o‘zgaradi (sf-landing-404.holatlar.dc.html); 2-qadam («qo‘ng‘iroq qiling»)
 * telefon (EQ-05) sozlanmagan bo‘lsa chiqmaydi.
 */
export function NotFoundView({ removed = false }: { removed?: boolean }) {
  const steps = removed ? [NOT_FOUND.steps[0], ...(supportPhone() ? [NOT_FOUND_REMOVED.call] : [])] : NOT_FOUND.steps;
  return (
    <SysPage page="404" state={removed ? "removed" : "unknown"}
      side={<><SupportContact lead={ASK} hoursFirst /><OrderSteps title={NOT_FOUND.whenOpened} /></>}>
      <div className="sys-intro">
        <h1 className="sys-title">{removed ? NOT_FOUND_REMOVED.title : NOT_FOUND.title}</h1>
        <p className="sys-lead">{removed ? NOT_FOUND_REMOVED.body : NOT_FOUND.body}</p>
        <OpenedLink title={NOT_FOUND.openedLink} />
      </div>
      <section className="sys-section">
        <h2 className="sys-h2">{NOT_FOUND.whatToDo}</h2>
        <ol className="num-steps">
          {steps.map((step, index) => (
            <li key={step.title}>
              <span className="num-steps__n">{index + 1}</span>
              <span className="num-steps__text"><strong>{step.title}</strong><span className="muted">{step.hint}</span></span>
            </li>
          ))}
        </ol>
      </section>
    </SysPage>
  );
}
