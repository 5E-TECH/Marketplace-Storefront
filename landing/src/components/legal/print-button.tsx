"use client";

import { useSyncExternalStore } from "react";
import { PrintIcon } from "../icons";

const noop = () => () => {};

/** «Chop etish» (sf-oferta): brauzerning chop etish oynasi. JS siz ishlamaydi — tugma ham chiqmaydi. */
export function PrintButton({ label }: { label: string }) {
  const ready = useSyncExternalStore(noop, () => true, () => false);
  if (!ready) return null;
  return <button type="button" className="legal-button" onClick={() => window.print()}><PrintIcon />{label}</button>;
}
