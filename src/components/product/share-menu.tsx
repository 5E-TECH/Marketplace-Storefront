"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useToast } from "@/providers/toast-provider";
import { LinkIcon, ShareIcon, TelegramIcon } from "../icons";

async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    // Xavfsiz bo‘lmagan (http) sahifada clipboard API yopiq — eski usul.
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const done = document.execCommand("copy");
    area.remove();
    return done;
  }
}

/**
 * «Ulashish» (S2-mahsulot, ega so‘rovi 2026-11-10): «Telegram orqali yuborish» va «Havolani nusxalash» menyusi;
 * nusxalangach «Havola nusxalandi» [taklif — so‘zlar]. Escape, tashqariga bosish va tanlash menyuni yopadi.
 */
export function ShareMenu({ url, title }: { url: string; title: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const { show } = useToast();
  const telegram = `https://t.me/share/url?${new URLSearchParams({ url, text: title })}`;

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus());
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const close = (focus = true) => { setOpen(false); if (focus) button.current?.focus(); };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { event.stopPropagation(); close(); return; }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const items = [...(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const current = items.indexOf(document.activeElement as HTMLElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (current + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    event.preventDefault();
    items[next]?.focus();
  };
  const copy = async () => {
    close();
    const done = await copyText(url);
    show(done ? "Havola nusxalandi" : "Havolani nusxalab bo‘lmadi", done ? "success" : "error");
  };

  return <div className="share" ref={root} onKeyDown={onKeyDown}>
    <button className={`share__button${open ? " is-open" : ""}`} type="button" ref={button} aria-label="Ulashish" title="Ulashish" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined} onClick={() => setOpen((value) => !value)}>
      <ShareIcon/>
    </button>
    {open && <div className="share__menu" role="menu" aria-label="Ulashish" id={menuId}>
      <a role="menuitem" href={telegram} target="_blank" rel="noopener noreferrer" onClick={() => close(false)}><TelegramIcon/>Telegram orqali yuborish</a>
      <button role="menuitem" type="button" onClick={() => void copy()}><LinkIcon/>Havolani nusxalash</button>
    </div>}
  </div>;
}
