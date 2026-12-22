import type { Metadata } from "next";
import Link from "next/link";
import { StatePanel } from "@/components/ui";
import { privateRobots } from "@/lib/seo";

export const metadata: Metadata = { title: "Buyurtma topilmadi", robots: privateRobots };

/**
 * Buyurtma yo‘q yoki boshqa telefonniki (BE-107 ikkalasiga bir xil 404 beradi — begona buyurtma borligi ham
 * bilinmaydi). HTTP 404, kabinet ichida qoladi.
 */
export default function OrderNotFound() {
  return <main className="cabinet-page">
    <div className="wrap cabinet">
      <StatePanel headingLevel={1} title="Buyurtma topilmadi"
        description="Bu raqamda bunday buyurtma yo‘q. Buyurtmani boshqa raqam bilan bergan bo‘lsangiz, chiqib, o‘sha raqam bilan kiring."
        action={<Link className="btn btn--primary" href="/buyurtmalarim">Buyurtmalarimga qaytish</Link>}/>
    </div>
  </main>;
}
