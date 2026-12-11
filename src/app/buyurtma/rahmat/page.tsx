import type { Metadata } from "next";
import { ThanksView } from "@/components/checkout/thanks-view";
import { privateRobots } from "@/lib/seo";

export const metadata: Metadata = { title: "Arizangiz qabul qilindi", robots: privateRobots };

/** «Rahmat» (sf-sayt-sorov-qabul): ma’lumot shu oynadagi oxirgi arizadan — sahifa brauzerda chiziladi. */
export default function ThanksPage() {
  return <main className="result-page"><ThanksView/></main>;
}
