"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getSafeImageSrc } from "@/lib/product-storage";
import type { HomeSlide } from "@/types/commerce";
import { ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon } from "../icons";

/** [taklif] S2-bosh: banner o‘zi almashadi, oraliq 6 soniya. */
const AUTOPLAY_MS = 6000;

/**
 * «Takliflar» (S2-bosh): 1–N slayd, nuqtalar va «1 / 3», to‘xtatish, oldingi va keyingi (telefonda — faqat to‘xtatish,
 * surish barmoq bilan). Bosilganda, barmoq yoki sichqoncha ustida turganda va «kamroq harakat» sozlamasida to‘xtaydi.
 * Banner bo‘lmasa blok chiqmaydi — sahifa kategoriyalardan boshlanadi.
 */
export function HomeBanner({ slides }: { slides: HomeSlide[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  // Foydalanuvchi «to‘xtatish» ni bosgan — ustidan sichqoncha ketsa ham davom etmaydi.
  const [stopped, setStopped] = useState(false);
  const [hover, setHover] = useState(false);
  const [reduced, setReduced] = useState(false);
  const count = slides.length;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  const go = useCallback((index: number) => {
    const node = track.current;
    if (!node || !count) return;
    const next = (index + count) % count;
    node.scrollTo({ left: next * node.clientWidth + next * parseFloat(getComputedStyle(node).columnGap || "0"), behavior: reduced ? "auto" : "smooth" });
    setActive(next);
  }, [count, reduced]);

  // Barmoq bilan surilganda faol slayd scroll joyidan aniqlanadi.
  const onScroll = () => {
    const node = track.current;
    if (!node) return;
    const width = node.clientWidth + parseFloat(getComputedStyle(node).columnGap || "0");
    setActive(Math.min(count - 1, Math.max(0, Math.round(node.scrollLeft / width))));
  };

  const playing = count > 1 && !stopped && !hover && !reduced;
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => { if (!document.hidden) go(active + 1); }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [active, go, playing]);

  if (!count) return null;
  const pauseLabel = stopped || reduced ? "Almashishni davom ettirish" : "Almashishni to‘xtatish";
  const toggle = () => { if (reduced) return; setStopped((value) => !value); };
  const controls = count > 1;

  return <section className="home-banner" aria-label="Takliflar" aria-roledescription="karusel"
    onPointerEnter={(event) => { if (event.pointerType === "mouse") setHover(true); }} onPointerLeave={() => setHover(false)}
    onFocusCapture={() => setHover(true)} onBlurCapture={() => setHover(false)} onTouchStart={() => setStopped(true)}>
    <div className="home-banner__frame">
      <div className="home-banner__track" ref={track} onScroll={onScroll}>
        {slides.map((slide, index) => <Slide slide={slide} key={slide.id} index={index} count={count} active={index === active} priority={index === 0}/>)}
      </div>
      {controls && <>
        <span className="home-banner__status"><Dots count={count} active={active}/><span>{active + 1} / {count}</span></span>
        <button className="home-banner__btn home-banner__pause" type="button" aria-label={pauseLabel} onClick={toggle} disabled={reduced}>{stopped || reduced ? <PlayIcon size={18} width={2.2}/> : <PauseIcon size={18} width={2.2}/>}</button>
      </>}
    </div>
    {controls && <div className="home-banner__controls">
      <span className="home-banner__status-row"><Dots count={count} active={active}/><span aria-live="polite">{active + 1} / {count}</span></span>
      <span className="home-banner__buttons">
        <button className="home-banner__btn" type="button" aria-label={pauseLabel} onClick={toggle} disabled={reduced}>{stopped || reduced ? <PlayIcon size={18} width={2.2}/> : <PauseIcon size={18} width={2.2}/>}</button>
        <button className="home-banner__btn" type="button" aria-label="Oldingi taklif" onClick={() => go(active - 1)}><ChevronLeftIcon size={18} width={2.2}/></button>
        <button className="home-banner__btn" type="button" aria-label="Keyingi taklif" onClick={() => go(active + 1)}><ChevronRightIcon size={18} width={2.2}/></button>
      </span>
    </div>}
  </section>;
}

function Dots({ count, active }: { count: number; active: number }) {
  return <span className="home-banner__dots" aria-hidden="true">{Array.from({ length: count }, (_, index) => <i className={index === active ? "is-active" : undefined} key={index}/>)}</span>;
}

function Slide({ slide, index, count, active, priority }: { slide: HomeSlide; index: number; count: number; active: boolean; priority: boolean }) {
  const body = <>
    <span className="home-slide__text">
      {slide.kicker && <span className="home-slide__kicker">{slide.kicker}</span>}
      <span className="home-slide__title">{slide.title}</span>
      {slide.value && <span className="home-slide__value">{slide.value}</span>}
      {slide.href && <span className="home-slide__cta">Ko‘rish</span>}
    </span>
    <span className="home-slide__media">
      {slide.image
        ? <Image src={getSafeImageSrc(slide.image)} alt={slide.title} fill sizes="(max-width: 767px) 128px, (max-width: 1023px) 280px, 520px" priority={priority}/>
        : slide.images.length > 0 && <span className="home-slide__minis">{slide.images.slice(0, 4).map((item) => <span key={item.src}><Image src={getSafeImageSrc(item.src)} alt={item.alt} width={116} height={116}/></span>)}</span>}
    </span>
  </>;
  // Ko‘rinmayotgan slayd Tab bilan tanlanmaydi va ekran o‘quvchiga o‘qilmaydi (holat «1 / 3» yonida aytiladi).
  const props = { className: "home-slide", "data-index": `${index + 1}/${count}`, "aria-hidden": !active || undefined, tabIndex: active ? undefined : -1 } as const;
  if (!slide.href) return <div {...props}>{body}</div>;
  if (slide.external) return <a {...props} href={slide.href} target="_blank" rel="noopener noreferrer">{body}</a>;
  return <Link {...props} href={slide.href}>{body}</Link>;
}
