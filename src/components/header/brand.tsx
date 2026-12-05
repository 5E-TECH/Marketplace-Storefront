import Image from "next/image";
import Link from "next/link";
import logo from "./logo.png";

/** Brend: belgi va «Elchi Market» (sf-karkas: kompyuterda 36, planshetda 32, telefonda 28 — o‘lcham CSS da). */
export function Logo() {
  return <Link className="brand" href="/" aria-label="Elchi Market — bosh sahifa">
    <Image src={logo} alt="" width={36} height={36} priority/><span>Elchi Market</span>
  </Link>;
}

/** Menyu varag‘i sarlavhasidagi brend — havolasiz (sf-karkas, «Menyu» oynasi). */
export function BrandMark() {
  return <span className="brand"><Image src={logo} alt="" width={36} height={36}/><span>Elchi Market</span></span>;
}
