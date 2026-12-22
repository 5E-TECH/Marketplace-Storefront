import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CabinetHead, LoadFailed, OrderSteps, Parcels, StatusChip } from "@/components/cabinet/cabinet-parts";
import { RepeatOrder, RepeatScope } from "@/components/cabinet/repeat-order";
import { CheckIcon } from "@/components/icons";
import { canRepeat, displayName, isOrderId, itemsCount, orderTitle, som, statusView } from "@/lib/customer-orders";
import { customerSession, load, sessionExpired } from "@/lib/customer-server";
import { formatDateTime } from "@/lib/format";
import { privateRobots } from "@/lib/seo";
import { PAY_ON_RECEIPT } from "@/lib/site";
import { customerService } from "@/services/customer.service";
import { regionService } from "@/services/site-order.service";

export const metadata: Metadata = { title: "Buyurtma", robots: privateRobots };

type Props = { params: Promise<{ id: string }> };

/**
 * Buyurtma tafsiloti (sahifa №24 «sf-kabinet-buyurtma»): holatlar chizig‘i, tovarlar (buyurtma paytidagi narx),
 * summa, trek va «Qayta buyurtma». BE-107 `GET /customer/orders/{id}`: boshqa telefonniki va yo‘q raqam — bir xil 404
 * → «Buyurtma topilmadi» (not-found.tsx, HTTP 404). Holat tarixi vaqtlari backendda yo‘q — chiziq hozirgi holatdan.
 */
export default async function OrderPage({ params }: Props) {
  const { id } = await params;
  if (!isOrderId(id)) notFound();
  const self = `/buyurtmalarim/${id}`;
  const session = await customerSession(self);
  const [result, regions] = await Promise.all([load(() => customerService.order(session.token, id)), regionService.tree()]);
  if (result.kind === "expired") sessionExpired(self);
  if (result.kind === "missing") notFound();

  const crumbs = <nav className="crumbs crumbs--full cabinet-crumbs" aria-label="Yo‘l satri">
    <Link href="/buyurtmalarim">Buyurtmalarim</Link><span className="crumbs__sep" aria-hidden="true">›</span>
    <span className="crumbs__current" aria-current="page">{result.kind === "ok" ? orderTitle(result.data) : `Ariza ${id}`}</span>
  </nav>;
  if (result.kind !== "ok") return <main className="cabinet-page">
    <div className="wrap cabinet">
      <CabinetHead title="Buyurtma" phone={session.phone} current="orders" crumbs={crumbs}/>
      <LoadFailed href={self} text="Buyurtmani yuklab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring."/>
    </div>
  </main>;

  const order = result.data;
  const view = statusView(order.status);
  const quantity = itemsCount(order.items);
  return <main className="cabinet-page">
    <div className="wrap cabinet">
      <CabinetHead title={orderTitle(order)} phone={session.phone} current="orders" crumbs={crumbs}/>
      <RepeatScope regions={regions}>
        <div className="order-detail">
          <div className="order-detail__main">
            <section className="order-detail__box" aria-labelledby="holat">
              <div className="order-detail__status">
                <h2 id="holat">Holat</h2>
                <StatusChip status={order.status}/>
              </div>
              <p className="order-detail__muted">Berilgan: {formatDateTime(order.createdAt)}</p>
              <OrderSteps order={order}/>
              <p className="order-detail__text">{view.text}</p>
              <p className="order-detail__muted">Holat o‘zgarganda SMS yuboramiz.</p>
            </section>
            <section className="order-detail__box" aria-labelledby="tovarlar">
              <h2 id="tovarlar">Tovarlar</h2>
              <p className="order-detail__muted">Narx — buyurtma paytidagi narx.</p>
              <ul className="order-items">
                {order.items.map((item, index) => <li key={`${item.productId}-${index}`}>
                  <span className="order-items__name">{displayName(item.name)}<span>{item.quantity} ta × {som(item.unitPrice)}</span></span>
                  <b>{som(item.lineTotal)}</b>
                </li>)}
              </ul>
            </section>
          </div>
          <aside className="order-detail__side" aria-label="Summa va trek">
            <section className="order-detail__box" aria-labelledby="summa">
              <h2 id="summa">Summa</h2>
              <p className="cart-totals__row"><span>Tovarlar, {quantity} ta</span><b>{som(order.itemsAmount)}</b></p>
              <p className="cart-totals__row"><span>Yetkazish</span><b>{order.deliveryFee === null ? "tasdiqlangach aytiladi" : order.deliveryFee === 0 ? "bepul" : som(order.deliveryFee)}</b></p>
              <p className="cart-totals__total">{order.totalAmount === null ? `Tovarlar ${som(order.itemsAmount)}` : `Jami ${som(order.totalAmount)}`}</p>
              {order.totalAmount === null && <p className="order-detail__muted">Jami summani operator tasdiqlashda aytadi.</p>}
              <p className="cart-totals__pay"><CheckIcon size={20} width={2.2}/>{PAY_ON_RECEIPT}</p>
            </section>
            <section className="order-detail__box" aria-labelledby="trek">
              <h2 id="trek">Trek</h2>
              <Parcels parcels={order.parcels}/>
            </section>
            <div className="order-detail__actions">
              {canRepeat(order) && <RepeatOrder order={order} className="btn--primary btn--block"/>}
              {order.status === "DELIVERED" && <Link className="btn btn--block" href="/qaytarish">Qaytarish tartibi</Link>}
              <Link className="btn btn--block" href="/buyurtmalarim">Buyurtmalarimga qaytish</Link>
            </div>
          </aside>
        </div>
      </RepeatScope>
    </div>
  </main>;
}
