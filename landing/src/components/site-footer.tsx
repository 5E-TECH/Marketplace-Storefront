import { ALOQA, FOOT, LEGAL_HREF, type LegalSlug } from "@/lib/legal-texts";
import { supportPhone } from "@/lib/texts";
import { AloqaLink } from "./aloqa-link";
import { Hours, PhoneLink } from "./support-contact";

/** Sahifa turi: S1 va S3 sotuvchi sahifasi taxtalarida pasti har xil; tizim va huquqiy sahifalarda — bitta. */
export type FooterKind = "s1" | "s3" | "sys";

const DIALOG_ID = "aloqa";

/**
 * {FOOT} (sf-karkas.dc.html:50-58, S1/S3-mahsulot, sf-landing-404, sf-oferta …): «Ommaviy oferta», «Maxfiylik»,
 * «Qaytarish tartibi», «Aloqa». Huquqiy shaxs nomi va STIR satri (EQ-10) va «Namuna ma’lumot» satri chiqmaydi.
 * «Aloqa» — karkas-4 oynasi (soat, telefon, «Yopish»); telefon (EQ-05) sozlanmagan bo‘lsa havola ham, oyna ham yo‘q.
 * Huquqiy sahifada o‘sha sahifa havolasi qalin va `aria-current="page"`.
 */
export function SiteFooter({ kind, current }: { kind: FooterKind; current?: LegalSlug }) {
  const phone = supportPhone();
  return (
    <footer className="site-footer" data-kind={kind}>
      <nav className="site-footer__links" aria-label={FOOT.label}>
        {FOOT.links.map((link) => (
          <a key={link.page} href={LEGAL_HREF[link.page]} aria-current={current === link.page ? "page" : undefined}>{link.label}</a>
        ))}
        {phone ? <AloqaLink label={FOOT.contact} target={DIALOG_ID} /> : null}
      </nav>
      {phone ? (
        <dialog id={DIALOG_ID} className="aloqa" aria-labelledby={`${DIALOG_ID}-sarlavha`}>
          <h2 id={`${DIALOG_ID}-sarlavha`}>{ALOQA.title}</h2>
          <Hours className="aloqa__hours" />
          <PhoneLink phone={phone} className="aloqa__phone" />
          <form method="dialog"><button className="aloqa__close" type="submit">{ALOQA.close}</button></form>
        </dialog>
      ) : null}
    </footer>
  );
}
