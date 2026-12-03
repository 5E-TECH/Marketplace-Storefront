import Image from "next/image";
import Link from "next/link";
import { BackIcon } from "./icons";
import { HEAD } from "@/lib/texts";
import logo from "./logo.png";

/**
 * karkas-1: logo va «Elchi Market». Menyu, savat, qidiruv va kirish yo‘q. S3-buyurtma da chapda «Ortga».
 * `line` — tizim va huquqiy sahifalar (SF-07): pastida butun kenglikdagi chiziq, logo 28 / 32 / 36
 * (sf-landing-404, sf-xato, sf-texnik-ishlar, sf-oferta taxtalari).
 */
export function SiteHeader({ back, line }: { back?: { href: string; label: string }; line?: boolean } = {}) {
  const inner = (
    <>
      {back ? <Link className="site-header__back" href={back.href} aria-label={back.label}><BackIcon /></Link> : null}
      <Image src={logo} alt="" width={28} height={28} priority />
      <span className="site-header__name">{HEAD}</span>
    </>
  );
  if (line) return <header className="topbar"><div className="site-header site-header--line">{inner}</div></header>;
  return <header className="site-header">{inner}</header>;
}
