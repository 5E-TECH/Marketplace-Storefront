import type { Metadata } from "next";
import { NotFoundView } from "@/components/not-found-view";
import { NOT_FOUND } from "@/lib/texts";

export const metadata: Metadata = { title: NOT_FOUND.title };

/** 404-1 · Noma’lum kod (SF-01 TC3) va bunday yo‘l yo‘q (SF-07 TC2). */
export default function NotFound() {
  return <NotFoundView />;
}
