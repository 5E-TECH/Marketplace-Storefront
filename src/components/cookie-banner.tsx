"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const KEY = "elchi-cookie-choice";
/** «Cookie tanlovini o‘zgartirish» (sf-sayt-maxfiylik) bannerni shu hodisa bilan qayta ochadi. */
const REOPEN = "elchi:cookie-choice";
type Choice = "necessary" | "all";
const noop = () => () => {};

/**
 * Cookie banneri [taklif — yurist hal qiladi, TZ 8, EQ-10] (sf-karkas, M2): sahifa tepasida, hech narsani to‘smaydi,
 * ikki tugma teng. Tanlov shu qurilmada saqlanadi. Hozir statistika va reklama cookie fayllari yo‘q — «Roziman»
 * keyin qo‘shiladigan hisoblagichlar uchun belgi bo‘lib turadi.
 */
export function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const section = useRef<HTMLElement>(null);
  const focusNext = useRef(false);
  useEffect(() => {
    try { setVisible(!window.localStorage.getItem(KEY)); } catch { setVisible(false); }
    const reopen = () => { focusNext.current = true; setVisible(true); };
    window.addEventListener(REOPEN, reopen);
    return () => window.removeEventListener(REOPEN, reopen);
  }, []);
  // Qayta ochilganda fokus bannerga o‘tadi (u sahifa tepasida — ko‘rinadigan joyga suriladi).
  useEffect(() => {
    if (!visible || !focusNext.current) return;
    focusNext.current = false;
    section.current?.focus();
  }, [visible]);
  const choose = (choice: Choice) => {
    try { window.localStorage.setItem(KEY, choice); } catch { /* Saqlanmasa ham banner yopiladi. */ }
    setVisible(false);
  };
  if (!visible) return null;
  return <section className="cookie-banner" aria-labelledby="cookie-banner-title" ref={section} tabIndex={-1}>
    <div className="wrap cookie-banner__inner">
      <div className="cookie-banner__text">
        <h2 id="cookie-banner-title">Cookie fayllari</h2>
        <p>Savat va siz ko‘rgan tovarlar shu qurilmada saqlanadi — bu sayt ishlashi uchun kerak. Statistika va reklama cookie fayllari faqat roziligingiz bilan yoqiladi. <Link className="nowrap" href="/maxfiylik">Maxfiylik</Link></p>
      </div>
      <div className="cookie-banner__actions">
        <button className="btn btn--secondary" type="button" onClick={() => choose("necessary")}>Faqat zarurlari</button>
        <button className="btn btn--secondary" type="button" onClick={() => choose("all")}>Roziman</button>
      </div>
    </div>
  </section>;
}

/**
 * «Cookie tanlovini o‘zgartirish» (sf-sayt-maxfiylik 4-bo‘lim): saqlangan tanlov o‘chadi va banner qayta chiqadi.
 * JS siz ishlamaydi — tugma ham chiqmaydi.
 */
export function CookieChoiceButton({ label, className }: { label: string; className?: string }) {
  const ready = useSyncExternalStore(noop, () => true, () => false);
  if (!ready) return null;
  const reopen = () => {
    try { window.localStorage.removeItem(KEY); } catch { /* Banner baribir ochiladi. */ }
    window.dispatchEvent(new Event(REOPEN));
  };
  return <p className={className}><button className="btn" type="button" onClick={reopen}>{label}</button></p>;
}
