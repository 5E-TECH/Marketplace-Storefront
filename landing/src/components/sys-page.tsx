import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/**
 * Tizim sahifalari karkasi (sf-landing-404, sf-xato, sf-texnik-ishlar): chiziqli sarlavha, asosiy ustun va
 * o‘ng ustun kartalari, {FOOT}. Kompyuterda `minmax(0,1fr) 400px`, planshetda kartalar ikki ustunda,
 * telefonda bir ustunda. Variant yo‘q: S1 va S3 da bir xil. Piksel yo‘q.
 */
export function SysPage({ page, state, side, children }: { page: string; state?: string; side?: ReactNode; children: ReactNode }) {
  return (
    <div className="sys" data-page={page} data-state={state}>
      <SiteHeader line />
      <main className="sys-main">
        <div className="sys-main__body">{children}</div>
        {side ? <div className="sys-main__side">{side}</div> : null}
      </main>
      <SiteFooter kind="sys" />
    </div>
  );
}
