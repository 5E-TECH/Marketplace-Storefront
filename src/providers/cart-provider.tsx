"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { cartService, cartTotals } from "@/services/cart.service";
import { ApiError } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { useToast } from "./toast-provider";
import type { AddCartInput, Cart, CartItem } from "@/types/commerce";

const UPDATE_DELAY_MS = 450;
type PendingUpdate = { quantity: number; timer?: ReturnType<typeof setTimeout> };
/**
 * Mahsulot sahifasidagi «Savatga» va «Buyurtma berish» xatosi o‘sha tugma ostida chiqadi (sf-sayt-mahsulot mah-7, mah-8):
 * `unavailable` — BE-34 404/409 (tovar sotuvdan olingan), `failed` — tarmoq yoki boshqa xato.
 */
export type AddResult = { ok: true } | { ok: false; reason: "unavailable" | "failed" };
const addFailure = (cause: unknown): "unavailable" | "failed" => cause instanceof ApiError && [404, 409].includes(cause.status) ? "unavailable" : "failed";
/**
 * Savat sahifasida miqdor yoki o‘chirish xatosi popup emas — shu qator ostida (sf-sayt-savat savat-8). Sahifa
 * `inlineErrors()` bilan o‘zini belgilaydi; boshqa joyda (karta, mini-savat) xato avvalgidek popupda.
 */
export type LineError = { id: string; kind: "update" | "remove" };
type CartContextValue = Cart & { loading: boolean; ready: boolean; syncing: boolean; error: string | null; loadFailed: boolean; lineError: LineError | null; inlineErrors: () => () => void; quantity: number; subtotal: number; add: (input: AddCartInput) => Promise<boolean>; tryAdd: (input: AddCartInput) => Promise<AddResult>; update: (id: string, quantity: number) => Promise<void>; remove: (id: string) => Promise<boolean>; clear: () => Promise<void>; refresh: () => Promise<void>; flush: () => Promise<void> };
const CartContext = createContext<CartContextValue | null>(null);
type CartActionsContextValue = { items: CartItem[]; loading: boolean; ready: boolean; add: (input: AddCartInput) => Promise<boolean>; tryAdd: (input: AddCartInput) => Promise<AddResult>; update: (id: string, quantity: number) => Promise<void>; remove: (id: string) => Promise<boolean> };
const CartActionsContext = createContext<CartActionsContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart>({ items: [], totalAmount: 0, totalQuantity: 0, parcel: null });
  const [loading, setLoading] = useState(true);
  // Savat birinchi marta yuklanguncha kartalar mahsulot savatda bor-yo'qligini bilmaydi: shu paytda qo'shish miqdorni ikkilantirardi.
  const [ready, setReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Savatni GET bilan yuklab bo‘lmadi (savat-6): keyingi muvaffaqiyatli javobda tushadi.
  const [loadFailed, setLoadFailed] = useState(false);
  const [lineError, setLineError] = useState<LineError | null>(null);
  const inline = useRef(0);
  const cartRef = useRef(cart);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const pendingActions = useRef(0);
  const pendingUpdates = useRef(new Map<string, PendingUpdate>());
  const confirmedQuantities = useRef(new Map<string, number>());
  const inFlightUpdates = useRef(new Map<string, Promise<void>>());
  const mounted = useRef(true);
  const { show } = useToast();

  const commitCart = useCallback((next: Cart) => {
    cartRef.current = next;
    setCart(next);
  }, []);
  const withOptimisticUpdates = useCallback((serverCart: Cart): Cart => ({
    ...serverCart,
    items: serverCart.items.map((item) => {
      const pending = pendingUpdates.current.get(item.id);
      return pending ? { ...item, quantity: pending.quantity } : item;
    }),
  }), []);
  const acceptServerCart = useCallback((serverCart: Cart) => {
    serverCart.items.forEach((item) => {
      if (!pendingUpdates.current.has(item.id)) confirmedQuantities.current.set(item.id, item.quantity);
    });
    commitCart(withOptimisticUpdates(serverCart));
    setLoadFailed(false);
  }, [commitCart, withOptimisticUpdates]);
  // `notify` faqat xaridor bosgan amallar uchun: fon yangilanishi har sahifada popup chiqarmasin.
  const run = useCallback((action: () => Promise<Cart>, notify = true): Promise<boolean> => {
    pendingActions.current += 1;
    setLoading(true);
    const task = queue.current.then(async () => {
      if (mounted.current) setError(null);
      try {
        const next = await action();
        if (mounted.current) acceptServerCart(next);
        return true;
      } catch (caught) {
        const message = errorMessage(caught, "Savatcha amalini bajarib bo‘lmadi");
        if (mounted.current) setError(message);
        if (notify) show(message, "error");
        return false;
      } finally {
        pendingActions.current -= 1;
        if (mounted.current) setLoading(pendingActions.current > 0);
      }
    });
    queue.current = task;
    return task;
  }, [acceptServerCart, show]);

  const syncItem = useCallback(async (id: string): Promise<void> => {
    const active = inFlightUpdates.current.get(id);
    if (active) return active.then(() => pendingUpdates.current.has(id) ? syncItem(id) : undefined);
    const pending = pendingUpdates.current.get(id);
    if (!pending) return;
    if (pending.timer) clearTimeout(pending.timer);
    const sentQuantity = pending.quantity;
    const request = (async () => {
      if (mounted.current) { setSyncing(true); setError(null); }
      try {
        const serverCart = await cartService.update(id, sentQuantity);
        confirmedQuantities.current.set(id, sentQuantity);
        if (pendingUpdates.current.get(id)?.quantity === sentQuantity) pendingUpdates.current.delete(id);
        if (mounted.current) acceptServerCart(serverCart);
      } catch (caught) {
        pendingUpdates.current.delete(id);
        const confirmed = confirmedQuantities.current.get(id);
        const message = errorMessage(caught, "Mahsulot miqdorini saqlab bo‘lmadi");
        if (mounted.current) {
          if (confirmed !== undefined) commitCart({ ...cartRef.current, items: cartRef.current.items.map((item) => item.id === id ? { ...item, quantity: confirmed } : item) });
          setError(message);
          if (inline.current > 0) setLineError({ id, kind: "update" });
        }
        if (inline.current === 0) show(message, "error");
      } finally {
        inFlightUpdates.current.delete(id);
        if (mounted.current) setSyncing(inFlightUpdates.current.size > 0 || pendingUpdates.current.size > 0);
      }
    })();
    inFlightUpdates.current.set(id, request);
    await request;
    if (pendingUpdates.current.has(id)) await syncItem(id);
  }, [acceptServerCart, commitCart, show]);

  const flush = useCallback(async () => {
    await Promise.all([...pendingUpdates.current.keys()].map(syncItem));
  }, [syncItem]);
  const refresh = useCallback(async () => {
    await flush();
    const ok = await run(() => cartService.get(), false);
    if (!ok && mounted.current) setLoadFailed(true);
  }, [flush, run]);

  useEffect(() => {
    mounted.current = true;
    let active = true;
    const updates = pendingUpdates.current;
    queueMicrotask(() => { if (active) void refresh().finally(() => { if (active) setReady(true); }); });
    return () => {
      active = false;
      mounted.current = false;
      updates.forEach((item) => { if (item.timer) clearTimeout(item.timer); });
    };
  }, [refresh]);

  const add = useCallback(async (input: AddCartInput) => run(() => cartService.add(input)), [run]);
  // Popup chiqmaydi: xato matnini chaqirgan tugma o‘zi ko‘rsatadi.
  const tryAdd = useCallback(async (input: AddCartInput): Promise<AddResult> => {
    let failure: unknown;
    const ok = await run(async () => {
      try { return await cartService.add(input); } catch (caught) { failure = caught; throw caught; }
    }, false);
    return ok ? { ok: true } : { ok: false, reason: addFailure(failure) };
  }, [run]);
  const update = useCallback(async (id: string, quantity: number) => {
    if (!Number.isSafeInteger(quantity) || quantity < 1) return;
    const previous = pendingUpdates.current.get(id);
    if (previous?.timer) clearTimeout(previous.timer);
    setLineError((current) => current?.id === id ? null : current);
    if (!confirmedQuantities.current.has(id)) {
      const current = cartRef.current.items.find((item) => item.id === id);
      if (current) confirmedQuantities.current.set(id, current.quantity);
    }
    const pending: PendingUpdate = { quantity };
    pending.timer = setTimeout(() => void syncItem(id), UPDATE_DELAY_MS);
    pendingUpdates.current.set(id, pending);
    commitCart({ ...cartRef.current, items: cartRef.current.items.map((item) => item.id === id ? { ...item, quantity } : item) });
    setSyncing(true);
    setError(null);
  }, [commitCart, syncItem]);
  const remove = useCallback(async (id: string) => {
    const pending = pendingUpdates.current.get(id);
    if (pending?.timer) clearTimeout(pending.timer);
    pendingUpdates.current.delete(id);
    const active = inFlightUpdates.current.get(id);
    if (active) await active;
    setLineError((current) => current?.id === id ? null : current);
    const quiet = inline.current > 0;
    const ok = await run(() => cartService.remove(id), !quiet);
    if (!ok && quiet && mounted.current) setLineError({ id, kind: "remove" });
    return ok;
  }, [run]);
  const inlineErrors = useCallback(() => {
    inline.current += 1;
    return () => { inline.current -= 1; };
  }, []);
  const clear = useCallback(async () => { await flush(); await run(() => cartService.clear()); }, [flush, run]);

  const actions = useMemo(() => ({ items: cart.items, loading, ready, add, tryAdd, update, remove }), [add, cart.items, loading, ready, remove, tryAdd, update]);
  const value = useMemo(() => ({ ...cart, ...cartTotals(cart.items), loading, ready, syncing, error, loadFailed, lineError, inlineErrors, add, tryAdd, update, remove, clear, refresh, flush }), [add, cart, clear, error, flush, inlineErrors, lineError, loadFailed, loading, ready, refresh, remove, syncing, tryAdd, update]);
  return <CartActionsContext.Provider value={actions}><CartContext.Provider value={value}>{children}</CartContext.Provider></CartActionsContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart CartProvider ichida ishlatilishi kerak");
  return context;
}

export function useCartActions() {
  const context = useContext(CartActionsContext);
  if (!context) throw new Error("useCartActions CartProvider ichida ishlatilishi kerak");
  return context;
}
