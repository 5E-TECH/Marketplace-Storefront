import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginView } from "@/components/cabinet/login-view";
import { parseReason, safeNext } from "@/lib/customer-auth";
import { hasCustomerSession } from "@/lib/customer-server";
import { privateRobots } from "@/lib/seo";

export const metadata: Metadata = { title: "Buyurtmalarimga kirish", description: "Telefon raqam va SMS kod bilan buyurtmalaringizni ko‘ring.", robots: privateRobots };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * Mijoz kabinetiga kirish (sahifa №22 «sf-mijoz-kirish»; taxta chizilmagan — rasmiylashtirish formasi va SMS havola
 * sahifasi uslubida). Kirgan mijoz to‘g‘ri kabinetga o‘tadi; `?sabab=` bo‘lsa (muddat tugadi, chiqdi) sahifa ochiq qoladi.
 */
export default async function LoginPage({ searchParams }: Props) {
  const query = await searchParams;
  const next = safeNext(query.keyin);
  const reason = parseReason(query.sabab);
  if (!reason && await hasCustomerSession()) redirect(next);
  return <main className="cabinet-page"><LoginView next={next} reason={reason}/></main>;
}
