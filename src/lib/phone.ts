/**
 * Telefon maydoni (sf-tizim): «+998» qotirilgan, keyin 9 raqam, ko‘rinishi 2-3-2-2. Landing (`landing/src/lib/phone.ts`)
 * bilan bir xil qoidalar. Operator kodi frontendda tekshirilmaydi — backend 400 qaytaradi (forma-5 matni).
 */
export const PHONE_DIGITS = 9;

/** Yozilgan qiymatdan 9 raqam: bo‘shliq, qavs, tire olinadi; «+998» yoki «998» bilan qo‘yilsa ham. */
export function phoneDigits(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.length > PHONE_DIGITS && digits.startsWith("998")) digits = digits.slice(3);
  return digits.slice(0, PHONE_DIGITS);
}

/** «901234567» → «90 123 45 67»; to‘liq bo‘lmasa ham shu guruhlar bilan («90 12»). */
export function formatPhoneLocal(digits: string): string {
  const groups = [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)];
  return groups.filter(Boolean).join(" ");
}

export const toE164 = (digits: string): string | null => (/^\d{9}$/.test(digits) ? `+998${digits}` : null);

/** «+998901234567» → «+998 90 123 45 67». */
export const formatPhoneFull = (e164: string): string => `+998 ${formatPhoneLocal(e164.replace(/^\+998/, ""))}`;

/** sf-sayt-rasmiylashtirish rasm-7 va forma matnlari (landing `texts.ts` bilan bir xil). */
export const PHONE_TEXTS = {
  label: "Telefon raqamingiz",
  placeholder: "90 123 45 67",
  incomplete: "Raqamni to‘liq kiriting: 9 ta raqam, masalan 90 123 45 67",
  operator: "Bu raqam O‘zbekiston mobil operatoriga tegishli emas",
  consent: "Davom etish uchun rozilik belgisini qo‘ying",
} as const;
