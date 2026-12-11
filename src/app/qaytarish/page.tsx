import type { Metadata } from "next";
import Link from "next/link";
import { PhoneIcon } from "@/components/icons";
import { KvRows, LegalBlocks } from "@/components/legal/legal-blocks";
import { LegalShell } from "@/components/legal/legal-doc";
import { LEGAL_HREF, QAYTARISH } from "@/lib/legal-texts";
import { HOURS, supportPhone } from "@/lib/site";

export const metadata: Metadata = { title: QAYTARISH.title, description: QAYTARISH.intro, alternates: { canonical: LEGAL_HREF.qaytarish } };

/**
 * sf-sayt-qaytarish (qaytarish-1, -2): mundarijasiz; «Olishdan oldin» va «Olgandan keyin» kartalari, to‘rt qadam,
 * shartlar. «Olgandan keyin» — qaytarish formasi hali yo‘q (8-savol), so‘rov qo‘ng‘iroq bilan; telefon (EQ-05)
 * sozlanmagan bo‘lsa karta chiqmaydi (SF-07 bilan bir xil).
 */
export default function QaytarishPage() {
  const phone = supportPhone();
  return <main className="legal-page">
    <LegalShell slug="qaytarish">
      <div className="legal__main">
        <div className="legal__head">
          <h1>{QAYTARISH.title}</h1>
          <p className="legal__intro">{QAYTARISH.intro}</p>
          <dl className="legal__meta legal__meta--grid">
            <div><dt>{QAYTARISH.basis.label}</dt><dd><Link className="u-link legal__meta-link" href={QAYTARISH.basis.href}>{QAYTARISH.basis.text}</Link></dd></div>
          </dl>
          <nav className="legal__anchors" aria-label={QAYTARISH.title}>
            {QAYTARISH.sections.map((section) => <a key={section.id} className="u-link" href={`#${section.id}`}>{section.title}</a>)}
          </nav>
        </div>
        <div className="paths">
          <section className="paths__card" aria-labelledby="olishdan-oldin">
            <h2 id="olishdan-oldin">{QAYTARISH.before.title}</h2>
            <p className="paths__lead">{QAYTARISH.before.lead}</p>
            <KvRows rows={QAYTARISH.before.rows} className="kv--card"/>
          </section>
          {phone ? <section className="paths__card" aria-labelledby="olgandan-keyin">
            <h2 id="olgandan-keyin">{QAYTARISH.after.title}</h2>
            <p className="legal-p">{QAYTARISH.after.call}</p>
            <p className="paths__tel"><a className="legal-tel" href={`tel:${phone.replace(/[^+\d]/g, "")}`}><PhoneIcon/>{phone}</a></p>
            <p className="paths__small">Qo‘ng‘iroqlar <span className="nowrap">{HOURS}</span> <span className="nowrap">(Toshkent vaqti).</span></p>
          </section> : null}
        </div>
        <div className="legal__body">
          {QAYTARISH.sections.map((section) => <section key={section.id} id={section.id} className="legal-section" aria-labelledby={`${section.id}-sarlavha`}>
            <h2 id={`${section.id}-sarlavha`}>{section.title}</h2>
            <LegalBlocks blocks={section.blocks}/>
          </section>)}
        </div>
      </div>
    </LegalShell>
  </main>;
}
