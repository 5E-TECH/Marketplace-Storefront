import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CabinetHead, LoadFailed, OrderCard, OrdersLoading } from "@/components/cabinet/cabinet-parts";
import { RepeatScope } from "@/components/cabinet/repeat-order";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { StatePanel } from "@/components/ui";
import { ORDERS_PAGE_SIZE, parsePage, statusView } from "@/lib/customer-orders";
import { customerSession, load, sessionExpired } from "@/lib/customer-server";
import { privateRobots } from "@/lib/seo";
import { customerService } from "@/services/customer.service";
import { regionService } from "@/services/site-order.service";

export const metadata: Metadata = { title: "Buyurtmalarim", robots: privateRobots };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const pageHref = (page: number) => page > 1 ? `/buyurtmalarim?sahifa=${page}` : "/buyurtmalarim";

/**
 * «Buyurtmalarim» (sahifa №23 «sf-buyurtmalarim»; holatlar: bo‘sh, faol va yakunlangan, yuklanish, xato; oyna — qayta
 * buyurtma tasdig‘i). BE-107 `GET /customer/orders`: faqat kirgan telefondagi arizalar va buyurtmalar (yangisi tepada),
 * tasdiqlanmagan arizalar ham. Taxta chizilmagan — «rahmat» va savat sahifalari uslubida.
 */
export default async function OrdersPage({ searchParams }: Props) {
  const page = parsePage((await searchParams).sahifa);
  const self = pageHref(page);
  // Cookie tekshiruvi Suspense dan oldin: kirmagan mijoz haqiqiy 307 bilan kirishga o‘tadi.
  const session = await customerSession(self);
  return <main className="cabinet-page">
    <div className="wrap cabinet">
      <CabinetHead title="Buyurtmalarim" phone={session.phone} current="orders"/>
      <Suspense key={page} fallback={<OrdersLoading/>}>
        <OrdersBody token={session.token} page={page} self={self}/>
      </Suspense>
    </div>
  </main>;
}

/** Ro‘yxat (yuklanish holati — Suspense, sarlavha darhol chiqadi). */
async function OrdersBody({ token, page, self }: { token: string; page: number; self: string }) {
  const [result, regions] = await Promise.all([load(() => customerService.orders(token, page, ORDERS_PAGE_SIZE)), regionService.tree()]);
  if (result.kind === "expired") sessionExpired(self);
  if (result.kind !== "ok") return <LoadFailed href={self} text="Buyurtmalarni yuklab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring."/>;
  if (!result.data.items.length && page === 1) return <StatePanel compact title="Bu raqamda buyurtma yo‘q"
    description="Buyurtma bergan bo‘lsangiz, boshqa raqam bilan bergan bo‘lishingiz mumkin — chiqib, o‘sha raqam bilan kiring."
    action={<Link className="btn btn--primary" href="/katalog">Katalogni ochish</Link>}/>;
  const { items, totalPages } = result.data;
  const active = items.filter((order) => statusView(order.status).active);
  const done = items.filter((order) => !statusView(order.status).active);
  return <RepeatScope regions={regions}>
    {active.length > 0 && <section className="cabinet-section" aria-labelledby="faol">
      <h2 id="faol">Faol</h2>
      <ul className="order-list">{active.map((order) => <OrderCard order={order} key={order.id}/>)}</ul>
    </section>}
    {done.length > 0 && <section className="cabinet-section" aria-labelledby="yakunlangan">
      <h2 id="yakunlangan">Yakunlangan</h2>
      <ul className="order-list">{done.map((order) => <OrderCard order={order} key={order.id}/>)}</ul>
    </section>}
    {!items.length && <p className="cabinet-section order-detail__muted">Bu sahifada buyurtma yo‘q.</p>}
    {totalPages > 1 && <nav className="cabinet-pages" aria-label="Sahifalar">
      {page > 1 ? <Link className="btn" href={pageHref(page - 1)}><ChevronLeftIcon size={18}/>Oldingi</Link> : <span/>}
      <span className="cabinet-pages__info">{page} / {totalPages}</span>
      {page < totalPages ? <Link className="btn" href={pageHref(page + 1)}>Keyingi<ChevronRightIcon size={18}/></Link> : <span/>}
    </nav>}
  </RepeatScope>;
}
