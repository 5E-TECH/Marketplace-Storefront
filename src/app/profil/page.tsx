import type { Metadata } from "next";
import Link from "next/link";
import { CabinetHead, LoadFailed } from "@/components/cabinet/cabinet-parts";
import { ConsentSwitch } from "@/components/cabinet/consent-switch";
import { customerSession, load, sessionExpired } from "@/lib/customer-server";
import { formatPhoneFull } from "@/lib/phone";
import { privateRobots } from "@/lib/seo";
import { customerService } from "@/services/customer.service";

export const metadata: Metadata = { title: "Profil", robots: privateRobots };

const SELF = "/profil";

/**
 * Profil va obunalar (sahifa №25 «sf-profil-obunalar»): telefon, ism, manzillar, reklama SMS roziligi. BE-107 da faqat
 * telefon bor (token ichida); ism/manzillar va rozilik — [taklif] yo‘llar. Ular 404 bersa — soxta ma’lumot o‘rniga
 * ochiq izoh. Taxta chizilmagan — kabinetning boshqa sahifalari uslubida.
 */
export default async function ProfilePage() {
  const session = await customerSession(SELF);
  const [profile, consent] = await Promise.all([
    load(() => customerService.profile(session.token)),
    load(() => customerService.marketingConsent(session.token)),
  ]);
  if (profile.kind === "expired" || consent.kind === "expired") sessionExpired(SELF);

  return <main className="cabinet-page">
    <div className="wrap cabinet">
      <CabinetHead title="Profil" phone={session.phone} current="profile"/>
      <div className="profile">
        <section className="order-detail__box" aria-labelledby="malumotlar">
          <h2 id="malumotlar">Ma’lumotlar</h2>
          <dl className="profile__list">
            <div><dt>Telefon</dt><dd className="nowrap">{session.phone ? formatPhoneFull(session.phone) : "—"}</dd></div>
            {profile.kind === "ok" && <div><dt>Ism</dt><dd>{profile.data.name ?? "—"}</dd></div>}
          </dl>
          {profile.kind === "ok" && (profile.data.addresses.length
            ? <ul className="profile__addresses" aria-label="Manzillar">
              {profile.data.addresses.map((address, index) => <li key={index}>
                <b>{address.whereDeliver === "CENTER" ? "Pochta markaziga" : "Eshikkacha"}</b>
                <span>{address.regionName}, {address.districtName}{address.addressLine ? `, ${address.addressLine}` : ""}</span>
              </li>)}
            </ul>
            : <p className="order-detail__muted">Saqlangan manzil yo‘q.</p>)}
          {profile.kind === "missing" && <p className="order-detail__muted">
            Ism va manzil har buyurtmada alohida yoziladi va bu yerda ko‘rsatilmaydi. Ularni buyurtma berishda kiritasiz;
            qayta buyurtmada avvalgi manzil olinadi yoki yangisini yozasiz.
          </p>}
          {profile.kind === "error" && <LoadFailed href={SELF} text="Ma’lumotlarni yuklab bo‘lmadi. Qayta urinib ko‘ring."/>}
        </section>
        <section className="order-detail__box" aria-labelledby="obunalar">
          <h2 id="obunalar">Obunalar</h2>
          {consent.kind === "error"
            ? <LoadFailed href={SELF} text="Obuna holatini yuklab bo‘lmadi. Qayta urinib ko‘ring."/>
            : <ConsentSwitch initial={consent.kind === "ok" ? consent.data : null}/>}
          <p className="order-detail__muted">Batafsil: <Link href="/maxfiylik">Maxfiylik siyosati</Link>.</p>
        </section>
      </div>
    </div>
  </main>;
}
