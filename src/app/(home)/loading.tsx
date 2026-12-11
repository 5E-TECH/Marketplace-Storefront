// Faqat bosh sahifa uchun: root darajasida bo'lsa notFound() sahifalari 404 o'rniga 200 qaytarardi.
import { LoadingGrid } from "@/components/ui";

export default function Loading() {
  return <main className="home-page"><div className="wrap home-body"><span className="skeleton home-loading__banner"/><LoadingGrid count={8} label="Sahifa yuklanmoqda"/></div></main>;
}
