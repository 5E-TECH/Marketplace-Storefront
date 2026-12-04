"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Section = { name: string; slug: string };

const fold = (value: string) => value.toLocaleLowerCase("uz").normalize("NFKD").replace(/[^a-z0-9]+/g, "");

/** Levenshtein masofasi — «elektronka» va «elektronika» kabi xato yozilgan yo‘lni bo‘limga bog‘lash uchun. */
function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const current = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = current;
    }
  }
  return row[b.length];
}

/** Yo‘ldagi so‘z bo‘lim nomi yoki slugiga yaqin bo‘lsa — o‘sha bo‘lim (sf-sayt-404 [taklif]). */
export function suggestSection(pathname: string, sections: Section[]): Section | undefined {
  const words = pathname.split("/").map((part) => fold(decodeURIComponent(part))).filter((word) => word.length >= 4);
  let best: { section: Section; score: number } | undefined;
  for (const word of words) {
    for (const section of sections) {
      // Butun nom/slug va ularning alohida so'zlari: «elektronka» → «Elektronika», «Elektronika va maishiy texnika» ichida ham.
      const parts = `${section.slug} ${section.name}`.split(/[\s/_-]+/).map(fold).filter((part) => part.length >= 4);
      for (const candidate of new Set([fold(section.slug), fold(section.name), ...parts])) {
        if (!candidate) continue;
        const score = distance(word, candidate);
        if (score <= Math.max(1, Math.floor(candidate.length / 4)) && (!best || score < best.score)) best = { section, score };
      }
    }
  }
  return best?.section;
}

/** «Siz ochgan havola» qutisi va yaqin bo‘lim taklifi. Yo‘l faqat brauzerda ma’lum — not-found parametr olmaydi. */
export function NotFoundLink({ host, sections }: { host: string; sections: Section[] }) {
  const pathname = usePathname() || "/";
  const suggestion = suggestSection(pathname, sections);
  return <>
    <div className="not-found-link"><span>Siz ochgan havola</span><p><span>{host}</span><b>{pathname}</b></p></div>
    {suggestion && <div className="not-found-suggest"><span>Balki shu bo‘lim kerakdir:</span><Link href={`/katalog/${encodeURIComponent(suggestion.slug)}`}>{suggestion.name}</Link></div>}
  </>;
}
