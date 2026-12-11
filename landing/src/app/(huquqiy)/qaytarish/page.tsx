import type { Metadata } from "next";
import { PhoneS3Icon } from "@/components/icons";
import { KvRows, LegalBlocks } from "@/components/legal/legal-blocks";
import { LegalShell } from "@/components/legal/legal-doc";
import { Hours, telHref } from "@/components/support-contact";
import { QAYTARISH } from "@/lib/legal-texts";
import { supportPhone } from "@/lib/texts";

export const metadata: Metadata = { title: QAYTARISH.title };

/**
 * qaytarish-1, qaytarish-2 (sf-qaytarish-tartibi): mundarijasiz; «Olishdan oldin» va «Olgandan keyin» kartalari,
 * to‘rt qadam, shartlar. «Olgandan keyin» — qaytarish formasi hali yo‘q (8-savol), so‘rov qo‘ng‘iroq bilan; telefon
 * (EQ-05) sozlanmagan bo‘lsa karta chiqmaydi.
 */
export default function QaytarishPage() {
  const phone = supportPhone();
  return (
    <LegalShell slug="qaytarish">
      <main className="legal__main">
        <div className="legal__head">
          <h1>{QAYTARISH.title}</h1>
          <p className="legal__intro">{QAYTARISH.intro}</p>
          <dl className="legal__meta legal__meta--grid">
            <div><dt>{QAYTARISH.basis.label}</dt><dd><a className="u-link legal__meta-link" href={QAYTARISH.basis.href}>{QAYTARISH.basis.text}</a></dd></div>
          </dl>
          <nav className="legal__anchors" aria-label={QAYTARISH.title}>
            {QAYTARISH.sections.map((section) => <a key={section.id} className="u-link" href={`#${section.id}`}>{section.title}</a>)}
          </nav>
        </div>
        <div className="paths">
          <section className="paths__card" aria-labelledby="olishdan-oldin">
            <h2 id="olishdan-oldin">{QAYTARISH.before.title}</h2>
            <p className="paths__lead">{QAYTARISH.before.lead}</p>
            <KvRows rows={QAYTARISH.before.rows} className="kv--card" />
          </section>
          {phone ? (
            <section className="paths__card" aria-labelledby="olgandan-keyin">
              <h2 id="olgandan-keyin">{QAYTARISH.after.title}</h2>
              <p className="legal-p">{QAYTARISH.after.call}</p>
              <p className="paths__tel"><a className="legal-tel" href={telHref(phone)}><PhoneS3Icon />{phone}</a></p>
              <Hours className="paths__small" />
            </section>
          ) : null}
        </div>
        <div className="legal__body">
          {QAYTARISH.sections.map((section) => (
            <section key={section.id} id={section.id} className="legal-section" aria-labelledby={`${section.id}-sarlavha`}>
              <h2 id={`${section.id}-sarlavha`}>{section.title}</h2>
              <LegalBlocks blocks={section.blocks} />
            </section>
          ))}
        </div>
      </main>
    </LegalShell>
  );
}
