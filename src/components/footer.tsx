import Link from "next/link";
import { HOURS, supportPhone } from "@/lib/site";
import { AloqaLink } from "./aloqa-link";
import { FooterLegalLinks } from "./footer-links";

const DIALOG_ID = "aloqa";

/**
 * S2 pastki qismi, hozirgi holati (sf-karkas, M2): «Ommaviy oferta», «Maxfiylik», «Qaytarish tartibi», «Takliflarga obuna»
 * (SF-14), «Aloqa».
 * Huquqiy shaxs nomi va STIR (EQ-10) chiqmaydi — bo‘sh joy qoldirilmaydi (SF-07 qarori). «Aloqa» oynasi (soat,
 * telefon, «Yopish») faqat telefon (EQ-05) sozlanganda; bo‘lmasa havola ham yo‘q.
 */
export function Footer() {
  const phone = supportPhone();
  return <footer className="site-footer">
    <div className="wrap">
      <nav className="site-footer__links" aria-label="Hujjatlar">
        <FooterLegalLinks/>
        {/* SF-14: takliflarga obuna (sf-obuna №312) — sayt bo‘ylab kirish joyi. */}
        <Link href="/obuna">Takliflarga obuna</Link>
        {phone && <AloqaLink target={DIALOG_ID}/>}
      </nav>
    </div>
    {phone && <dialog id={DIALOG_ID} className="aloqa" aria-labelledby={`${DIALOG_ID}-sarlavha`}>
      <h2 id={`${DIALOG_ID}-sarlavha`}>Aloqa</h2>
      <p className="aloqa__hours">Qo‘ng‘iroqlar <span className="nowrap">{HOURS}</span> <span className="nowrap">(Toshkent vaqti).</span></p>
      <p className="aloqa__phone"><a href={`tel:${phone.replace(/[^+\d]/g, "")}`}>{phone}</a></p>
      <form method="dialog"><button className="btn btn--secondary btn--block aloqa__close" type="submit">Yopish</button></form>
    </dialog>}
  </footer>;
}
