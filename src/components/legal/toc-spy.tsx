"use client";

import { useEffect } from "react";

/** Bo‘lim sarlavhasi shu chiziqdan yuqoriga chiqqach, mundarijada o‘sha band tanlangan bo‘ladi. */
const ACTIVE_LINE = 120;

/**
 * Kompyuterdagi yopishqoq mundarija: ko‘rinib turgan bo‘lim tanlangan (kulrang fon, qalin — sf-sayt-oferta 1-band).
 * `aria-current="location"`. JS siz mundarija oddiy havolalar ro‘yxati (SF-07 bilan bir xil).
 */
export function TocSpy({ ids }: { ids: readonly string[] }) {
  useEffect(() => {
    const links = new Map(ids.map((id) => [id, document.querySelector(`.toc-side a[href="#${id}"]`)]));
    const sections = ids.map((id) => document.getElementById(id)).filter((section): section is HTMLElement => section !== null);
    let current = "";
    let frame = 0;
    const update = () => {
      frame = 0;
      let active = ids[0] ?? "";
      for (const section of sections) if (section.getBoundingClientRect().top <= ACTIVE_LINE) active = section.id;
      // Sahifa oxirida qisqa bo‘limlar chiziqqa yetmaydi: bosilgan band (hash) ko‘rinsa — u, aks holda oxirgi bo‘lim.
      if (sections.length && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        const target = sections.find((section) => `#${section.id}` === window.location.hash);
        const top = target?.getBoundingClientRect().top;
        active = target && top !== undefined && top >= 0 && top < window.innerHeight ? target.id : sections[sections.length - 1].id;
      }
      if (active === current) return;
      links.get(current)?.removeAttribute("aria-current");
      links.get(active)?.setAttribute("aria-current", "location");
      current = active;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ids]);
  return null;
}
