/**
 * SF-07 texnik-1: texnik ishlar rejimi. Backendda texnik ishlar holati yoki superadmin sozlamasi hali yo‘q
 * (AdminSettingsDto da faqat komissiya, minimal summa va telefon) — shuning uchun konteyner muhit o‘zgaruvchisi
 * [taklif]: `MAINTENANCE=true` va ixtiyoriy `MAINTENANCE_ENDS_AT` («Taxminiy tugash vaqti», masalan `14:00`).
 * Ish paytida o‘qiladi (build vaqtida emas): o‘zgartirish uchun konteyner qayta ishga tushiriladi, qayta build kerak emas.
 */
export interface Maintenance { on: boolean; endsAt: string | null }

/** Ko‘rsatiladigan qiymat qisqa matn bo‘lishi kerak: 32 belgidan uzun qiymat chiqmaydi. */
const ENDS_AT_MAX = 32;

export function readMaintenance(source: Record<string, string | undefined> = process.env): Maintenance {
  const endsAt = source.MAINTENANCE_ENDS_AT?.trim() ?? "";
  return {
    on: source.MAINTENANCE === "true",
    endsAt: endsAt && endsAt.length <= ENDS_AT_MAX ? endsAt : null,
  };
}
