/* eslint-disable @next/next/no-img-element -- rasm offer kartasidagi CDN manzilidan; host EQ-05 gacha noma’lum */
import type { LandingPage } from "@/lib/contract";
import { ASK, BAD_NOTICE, formatSum, PRODUCT, STOPPED, supportPhone } from "@/lib/texts";
import type { Variant } from "@/lib/variant";
import { AlertIcon, CheckIcon } from "./icons";
import { OpenedLink } from "./opened-link";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { Hours, PhoneLink, SupportContact } from "./support-contact";
import { SysPage } from "./sys-page";

/**
 * Buyurtma qabul qilinmaydigan sahifa (sf-landing-toxtatilgan, SF-02 TC8, SF-07). S1 va S3 da bir xil: chiziqli
 * sarlavha, {FOOT}. Forma, xarid tugmasi va Lead hodisasi yo‘q, qaytish sanasi yo‘q. Holat BE-11 dan:
 * OUT_OF_STOCK → V1, NOT_ACCEPTED → V2, WITHDRAWN → V3. BAD tovarda V1 da ham «Dori vositasi emas»
 * (holat-matnlari.md:578). V1 dagi «Qaytganda xabar bering» (toxtatilgan-4…9) [taklif — 5-, 60-qaror] — qurilmaydi.
 * Telefon (EQ-05) sozlanmagan bo‘lsa aloqa qatorlari chiqmaydi.
 */
export function StoppedView({ page, variant }: { page: LandingPage; variant: Variant }) {
  if (page.state === "WITHDRAWN") return <Withdrawn page={page} variant={variant} />;
  const { product } = page;
  const outOfStock = page.state === "OUT_OF_STOCK";
  const phone = supportPhone();
  return (
    <div className="sys" data-page="landing" data-variant={variant} data-state={page.state}>
      <SiteHeader line />
      <main className="stopped" data-page="toxtatilgan">
        <div className={`stopped__photo${outOfStock ? " stopped__photo--dim" : ""}`}>{product.images[0] ? <img src={product.images[0]} alt={product.name} /> : null}</div>
        <div className="stopped__head">
          <h1 className="stopped__title">{product.name}</h1>
          {product.subtitle ? <p className="muted">{product.subtitle}</p> : null}
          {outOfStock ? (
            <>
              <div className="stopped__price"><span className="tag">{STOPPED.outOfStockTag}</span><span className="stopped__sum">{formatSum(page.price.salePrice)}</span></div>
              {product.isBad ? <p className="bad">{BAD_NOTICE}</p> : null}
              <p className="stopped__closed">{STOPPED.outOfStock}</p>
            </>
          ) : (
            <>
              <p className="status-box status-box--amber" role="status"><AlertIcon />{STOPPED.notAccepted}</p>
              {phone ? <div className="stopped__ask"><p>{STOPPED.askInline}</p><PhoneLink phone={phone} className="muted" /></div> : null}
            </>
          )}
        </div>
        <section className="stopped__about">
          <h2>{PRODUCT.about}</h2>
          {outOfStock && product.description ? <p className="muted stopped__gap">{product.description}</p> : null}
          {outOfStock && product.boxContents.length ? <p className="stopped__gap"><b>{STOPPED.box}</b> <span className="muted">{product.boxContents.join(", ")}</span></p> : null}
          {!outOfStock && product.highlights.length ? <ul className="checks">{product.highlights.map((item) => <li key={item}><CheckIcon size={18} />{item}</li>)}</ul> : null}
          {product.specs.length ? <dl className="spec-rows">{product.specs.map((spec) => <div key={spec.name}><dt>{spec.name}</dt><dd>{spec.value}</dd></div>)}</dl> : null}
        </section>
        {outOfStock ? (
          phone ? (
            <section className="stopped__card">
              <h2>{STOPPED.askTitle}</h2>
              <Hours className="stopped__card-line" />
              <PhoneLink phone={phone} className="muted" />
              <p className="stopped__keep">{STOPPED.keepLink}</p>
            </section>
          ) : (
            <p className="stopped__card stopped__card--bare">{STOPPED.keepLink}</p>
          )
        ) : null}
      </main>
      <SiteFooter kind="sys" />
    </div>
  );
}

/** toxtatilgan-3: rasm va tavsif yo‘q; neytral holat qutisi, ochilgan havola, {ASK} kartasi. */
function Withdrawn({ page, variant }: { page: LandingPage; variant: Variant }) {
  return (
    <div data-page="landing" data-variant={variant} data-state={page.state}>
      <SysPage page="toxtatilgan" state={page.state} side={<SupportContact lead={ASK} hoursFirst />}>
        <div className="sys-box sys-box--neutral" role="status">
          <AlertIcon className="sys-box__icon" />
          <div className="sys-box__text">
            <h1>{STOPPED.withdrawnTitle}</h1>
            <p>{STOPPED.withdrawnBody}</p>
            <OpenedLink />
          </div>
        </div>
      </SysPage>
    </div>
  );
}
