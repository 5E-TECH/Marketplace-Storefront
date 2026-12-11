import type { ReactNode } from "react";
import { LEGAL_UI, LEGAL_VERSION, type LegalPage, type LegalSlug } from "@/lib/legal-texts";
import { BackToProduct } from "../back-to-product";
import { ChevronDownIcon } from "../icons";
import { SiteFooter } from "../site-footer";
import { SiteHeader } from "../site-header";
import { LegalBlocks } from "./legal-blocks";
import { PrintButton } from "./print-button";
import { TocSpy } from "./toc-spy";

/**
 * Huquqiy sahifa karkasi (sf-oferta, sf-maxfiylik, sf-qaytarish-tartibi): chiziqli sarlavha, «Tovar sahifasiga
 * qaytish» (faqat shu domendagi tovardan kelinganda), sarlavha, kirish, «Versiya», pastda yana qaytish havolasi va
 * {FOOT} (shu sahifa havolasi qalin). Variant yo‘q, piksel yo‘q.
 */
export function LegalShell({ slug, children }: { slug: LegalSlug; children: ReactNode }) {
  return (
    <div className="legal" data-page="huquqiy" data-legal={slug}>
      <SiteHeader line />
      <div className="legal__backrow"><BackToProduct label={LEGAL_UI.back} /></div>
      {children}
      <div className="legal__bottom"><BackToProduct label={LEGAL_UI.back} /></div>
      <SiteFooter kind="sys" current={slug} />
    </div>
  );
}

function TocList({ items, numberClass }: { items: Array<{ id: string; n: string; title: string }>; numberClass: string }) {
  return (
    <ol>
      {items.map((item) => (
        <li key={item.id}><a href={`#${item.id}`}><span className={numberClass}>{item.n}.</span><span>{item.title}</span></a></li>
      ))}
    </ol>
  );
}

/**
 * Oferta va maxfiylik: kompyuterda chapda yopishqoq mundarija (260 px), telefon va planshetda yig‘iladigan
 * «Mundarija · N bo‘lim» (planshetda ochiq, telefonda yopiq). «Chop etish» — faqat ofertada (sf-maxfiylik da yo‘q),
 * brauzer oynasi; PDF fayli yo‘q.
 */
export function LegalDoc({ slug, page }: { slug: LegalSlug; page: LegalPage }) {
  const toc = page.sections.flatMap((section) => (section.n ? [{ id: section.id, n: section.n, title: section.title }] : []));
  return (
    <LegalShell slug={slug}>
      <main className="legal__main legal__main--toc">
        <div className="legal__head">
          <h1>{page.title}</h1>
          <p className="legal__intro">{page.intro}</p>
          <dl className="legal__meta"><div><dt>{LEGAL_UI.version}</dt><dd>{LEGAL_VERSION}</dd></div></dl>
          {slug === "oferta" ? <div className="legal__actions"><PrintButton label={LEGAL_UI.print} /></div> : null}
        </div>
        <nav className="toc-side" aria-label={LEGAL_UI.toc}>
          <p className="toc-side__title">{LEGAL_UI.toc}</p>
          <TocList items={toc} numberClass="toc-side__n" />
        </nav>
        {[true, false].map((open) => (
          <details key={String(open)} className={`toc-fold toc-fold--${open ? "tablet" : "phone"}`} open={open}>
            <summary>{LEGAL_UI.tocSummary(toc.length)}<ChevronDownIcon /></summary>
            <nav aria-label={LEGAL_UI.toc}><TocList items={toc} numberClass="toc-fold__n" /></nav>
          </details>
        ))}
        {page.draftBand ? <p className="legal__draft">{page.draftBand}</p> : null}
        <div className="legal__body">
          {page.sections.map((section) => (
            <section key={section.id} id={section.id} className="legal-section" aria-labelledby={`${section.id}-sarlavha`}>
              <h2 id={`${section.id}-sarlavha`}>{section.n ? `${section.n}. ${section.title}` : section.title}</h2>
              <LegalBlocks blocks={section.blocks} />
            </section>
          ))}
        </div>
      </main>
      <TocSpy ids={toc.map((item) => item.id)} />
    </LegalShell>
  );
}
