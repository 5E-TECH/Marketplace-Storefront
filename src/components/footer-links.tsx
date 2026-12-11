"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LEGAL_LINKS } from "@/lib/site";

/** Pastki qismdagi hujjat havolalari: ochiq turgan sahifaniki qalin, `aria-current="page"` (sf-sayt-oferta, -maxfiylik, -qaytarish). */
export function FooterLegalLinks() {
  const pathname = usePathname();
  return <>{LEGAL_LINKS.map((link) => <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined}>{link.label}</Link>)}</>;
}
