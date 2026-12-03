import { ARIZA, STEPS } from "@/lib/texts";

/** «To‘g‘ri havola ochilganda», {ARIZA}, {STEPS} — 404-1 va 404-2 ning o‘ng ustunidagi kulrang karta. */
export function OrderSteps({ title }: { title: string }) {
  return (
    <section className="sys-card sys-card--grey">
      <h2 className="sys-card__title">{title}</h2>
      <p className="sys-card__line">{ARIZA}</p>
      <ol className="badge-steps">{STEPS.map((step, index) => <li key={step}><span className="badge-steps__n">{index + 1}</span><span>{step}</span></li>)}</ol>
    </section>
  );
}
