"use client";

import { usePathname } from "next/navigation";

/** «Siz ochgan havola»: domen va raqam kulrang, «/product/» qalin (mah-3). Yo‘l faqat brauzerda ma’lum. */
export function OpenedProductLink({ host }: { host: string }) {
  const pathname = usePathname() || "/product/";
  const [, rest = ""] = pathname.match(/^\/product\/(.*)$/) ?? [];
  return <div className="not-found-link removed__link">
    <span>Siz ochgan havola</span>
    <p><span>{host}</span><b>/product/</b><span>{decodeURIComponent(rest)}</span></p>
  </div>;
}
