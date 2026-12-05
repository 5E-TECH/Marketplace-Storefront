"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * Sahifa sarlavha turini yo‘ldan boshqacha so‘rashi uchun: masalan, sotuvdan olingan tovar (`/product/…` dagi
 * not-found) oddiy sarlavhani qidiruv bilan ko‘rsatadi (sf-sayt-mahsulot mah-3).
 */
export type HeaderVariantOverride = "default";
let current: HeaderVariantOverride | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const set = (value: HeaderVariantOverride | null) => { current = value; listeners.forEach((listener) => listener()); };

export const useHeaderOverride = () => useSyncExternalStore(subscribe, () => current, () => null);

export function HeaderOverride({ variant }: { variant: HeaderVariantOverride }) {
  useEffect(() => { set(variant); return () => set(null); }, [variant]);
  return null;
}
