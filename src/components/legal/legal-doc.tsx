import Link from "next/link";
import type { ReactNode } from "react";
import { LEGAL_HREF, LEGAL_UI, LEGAL_VERSION, type LegalPage, type LegalSlug } from "@/lib/legal-texts";
import { LEGAL_LINKS } from "@/lib/site";
import { ChevronDownIcon } from "../icons";
import { LegalBlocks } from "./legal-blocks";
import { PrintButton } from "./print-button";
import { TocSpy } from "./toc-spy";

/**
 * Huquqiy sahifa karkasi (sf-sayt-oferta, sf-sayt-maxfiylik, sf-sayt-qaytarish): sayt sarlavhasi va pastki qismi —
 * umumiy layoutdan (karkas-6, sarlavha ostida chiziq), tepada yo‘l satri «Bosh sahifa › …» — pastki qismdagi qisqa nom
 * bilan («Maxfiylik», sf-sayt-maxfiylik). Matn va bloklar SF-07 landing sahifalari bilan bir xil.
 */
export function LegalShell({ slug, children }: { slug: LegalSlug; children: ReactNode }) {
  const crumb = LEGAL_LINKS.find((link) => link.href === LEGAL_HREF[slug])?.label;
  return <div className="legal" data-legal={slug}>
    <nav className="crumbs crumbs--full legal__crumbs" aria-label="Yo‘l satri">
      <Link href="/">{LEGAL_UI.home}</Link><span className="crumbs__sep" aria-hidden="true">›</span><span className="crumbs__current" aria-current="page">{crumb}</span>
    </nav>
    {children}
  </div>;
}

function TocList({ items, numberClass }: { items: Array<{ id: string; n: string; title: string }>; numberClass: string }) {
  return <ol>
    {items.map((item) => <li key={item.id}><a href={`#${item.id}`}><span className={numberClass}>{item.n}.</span><span>{item.title}</span></a></li>)}
  </ol>;
}

/**
 * Oferta va maxfiylik: kompyuterda chapda yopishqoq mundarija (260 px), telefon va planshetda yig‘iladigan
 * «Mundarija · N bo‘lim» (planshetda ochiq, telefonda yopiq). «Chop etish» — faqat ofertada (sf-sayt-maxfiylik da
 * yo‘q), brauzer oynasi; «PDF yuklab olish» chiqmaydi — PDF fayli yo‘q (SF-07 qarori).
 */
export function LegalDoc({ slug, page }: { slug: LegalSlug; page: LegalPage }) {
  const toc = page.sections.flatMap((section) => (section.n ? [{ id: section.id, n: section.n, title: section.title }] : []));
  return <LegalShell slug={slug}>
    <div className="legal__main legal__main--toc">
      <div className="legal__head">
        <h1>{page.title}</h1>
        <p className="legal__intro">{page.intro}</p>
        <dl className="legal__meta"><div><dt>{LEGAL_UI.version}</dt><dd>{LEGAL_VERSION}</dd></div></dl>
        {slug === "oferta" ? <div className="legal__actions"><PrintButton label={LEGAL_UI.print}/></div> : null}
      </div>
      <nav className="toc-side" aria-label={LEGAL_UI.toc}>
        <p className="toc-side__title">{LEGAL_UI.toc}</p>
        <TocList items={toc} numberClass="toc-side__n"/>
      </nav>
      {[true, false].map((open) => <details key={String(open)} className={`toc-fold toc-fold--${open ? "tablet" : "phone"}`} open={open}>
        <summary>{LEGAL_UI.tocSummary(toc.length)}<ChevronDownIcon/></summary>
        <nav aria-label={LEGAL_UI.toc}><TocList items={toc} numberClass="toc-fold__n"/></nav>
      </details>)}
      {page.draftBand ? <p className="legal__draft">{page.draftBand}</p> : null}
      <div className="legal__body">
        {page.sections.map((section) => <section key={section.id} id={section.id} className="legal-section" aria-labelledby={`${section.id}-sarlavha`}>
          <h2 id={`${section.id}-sarlavha`}>{section.n ? `${section.n}. ${section.title}` : section.title}</h2>
          <LegalBlocks blocks={section.blocks}/>
        </section>)}
      </div>
    </div>
    <TocSpy ids={toc.map((item) => item.id)}/>
  </LegalShell>;
}
