import { ApiError } from "./api";
import { unavailableName } from "./checkout-form";
import { formatPrice } from "./format";
import { HOURS } from "./site";
import type { CustomerOrderDto, CustomerOrderStatus } from "@/types/storefront-api";

/**
 * «Buyurtmalarim» va buyurtma tafsiloti (SF-13, sahifalar №23 «sf-buyurtmalarim», №24 «sf-kabinet-buyurtma»; backend
 * BE-107). Holatlar backendda mijozga moslab yig‘ilgan (pul va ombor holatlari ko‘rsatilmaydi). Taxtalar chizilmagan —
 * matnlar «Buyurtmam qayerda» (№19) holatlari va mijoz SMS lari (BE-126) bilan bir xil.
 */
export type StatusTone = "etibor" | "joyida" | "xato" | "neytral";
type StatusView = { label: string; tone: StatusTone; active: boolean; text: string };

export const ORDER_STATUS: Record<CustomerOrderStatus, StatusView> = {
  PENDING: { label: "Tasdiq kutilmoqda", tone: "etibor", active: true, text: `Ariza qabul qilindi. Operator qo‘ng‘iroq qilib, buyurtmani tasdiqlaydi. Qo‘ng‘iroqlar ${HOURS} (Toshkent vaqti).` },
  CONFIRMED: { label: "Tasdiqlandi", tone: "neytral", active: true, text: "Buyurtma tasdiqlandi. Omborda yig‘ilib, Elchi Pochtaga topshiriladi." },
  PREPARING: { label: "Yig‘ilmoqda", tone: "neytral", active: true, text: "Buyurtma omborda yig‘ilmoqda." },
  IN_TRANSIT: { label: "Yo‘lda", tone: "neytral", active: true, text: "Posilka yo‘lda. Uni trek raqami bo‘yicha kuzatishingiz mumkin." },
  DELIVERED: { label: "Yetkazildi", tone: "joyida", active: false, text: "Buyurtma yetkazildi." },
  RETURN_REQUESTED: { label: "Qaytarish so‘raldi", tone: "etibor", active: true, text: "Qaytarish so‘rovingiz qabul qilindi. Ko‘rib chiqib, siz bilan bog‘lanamiz." },
  RETURNED: { label: "Qaytarildi", tone: "xato", active: false, text: "Posilka olinmadi yoki qaytarildi." },
  CANCELLED: { label: "Bekor qilindi", tone: "xato", active: false, text: "Buyurtma bekor qilindi. Siz hech narsa to‘lamaysiz." },
  NO_CONTACT: { label: "Aloqa bo‘lmadi", tone: "xato", active: false, text: "Operator siz bilan bog‘lana olmadi. «Qayta buyurtma» bossangiz, ariza yana operatorga tushadi." },
};

const FALLBACK: StatusView = { label: "Holat noma’lum", tone: "neytral", active: true, text: "Holat yangilanmoqda." };
/** Backend yangi holat qo‘shsa ham sahifa yiqilmaydi. */
export const statusView = (status: string): StatusView => Object.hasOwn(ORDER_STATUS, status) ? ORDER_STATUS[status as CustomerOrderStatus] : FALLBACK;

/** Holatlar chizig‘i (storefront-brief §5.13): bajarilgan, hozirgi, keyingi. */
export const ORDER_STEPS = ["Qabul qilindi", "Tasdiqlandi", "Yig‘ilmoqda", "Yo‘lda", "Yetkazildi"] as const;
export type StepState = "done" | "current" | "next";
export type OrderSteps = { steps: { label: string; state: StepState }[]; end: { label: string; tone: StatusTone } | null };

const STEP_OF: Partial<Record<CustomerOrderStatus, number>> = { PENDING: 0, CONFIRMED: 1, PREPARING: 2, IN_TRANSIT: 3, DELIVERED: 4 };

/**
 * Chiziq faqat hozirgi holatdan quriladi: backend holat tarixini (vaqtlari bilan) bermaydi. Yakuniy holatlar
 * (bekor, qaytarish, aloqa bo‘lmadi) — qaysi bosqichgacha borgani taxmin qilinmaydi: buyurtma raqami bor bo‘lsa
 * «Tasdiqlandi» gacha, qaytarishda — «Yo‘lda» gacha, qolgani faqat «Qabul qilindi».
 */
export function orderSteps(order: Pick<CustomerOrderDto, "status" | "orderNumber">): OrderSteps {
  const current = STEP_OF[order.status];
  if (current !== undefined) {
    return { steps: ORDER_STEPS.map((label, index) => ({ label, state: index < current ? "done" : index === current ? (index === ORDER_STEPS.length - 1 ? "done" : "current") : "next" })), end: null };
  }
  const view = statusView(order.status);
  const reached = order.status === "RETURN_REQUESTED" ? ORDER_STEPS.length - 1 : order.status === "RETURNED" ? 3 : order.orderNumber ? 1 : 0;
  return { steps: ORDER_STEPS.map((label, index) => ({ label, state: index <= reached ? "done" : "next" })), end: { label: view.label, tone: view.tone } };
}

/** «L-1284» yoki — buyurtma hali ochilmagan arizada — «Ariza 7001». */
export const orderTitle = (order: Pick<CustomerOrderDto, "id" | "orderNumber">) => order.orderNumber ? `Buyurtma ${order.orderNumber}` : `Ariza ${order.id}`;

const itemName = (name: string | null) => name?.trim() || "Tovar";
/** Ro‘yxat kartasidagi qisqa qator: «Simsiz quloqchinlar, 2 ta · Fen» yoki «… va yana 2 ta tovar». */
export function itemsLine(items: CustomerOrderDto["items"], shown = 2): string {
  const names = items.slice(0, shown).map((item) => `${itemName(item.name)}${item.quantity > 1 ? `, ${item.quantity} ta` : ""}`);
  const rest = items.length - shown;
  return rest > 0 ? `${names.join(" · ")} va yana ${rest} ta tovar` : names.join(" · ");
}
export const displayName = itemName;

export const som = (value: number) => `${formatPrice(value)} so‘m`;
export const itemsCount = (items: CustomerOrderDto["items"]) => items.reduce((sum, item) => sum + item.quantity, 0);

/** Jami: buyurtma ochilgan bo‘lsa — backend summasi (yetkazish bilan); ariza bosqichida — tovarlar, yetkazish keyin. */
export function totalLine(order: Pick<CustomerOrderDto, "totalAmount" | "itemsAmount">): string {
  return order.totalAmount !== null ? `Jami ${som(order.totalAmount)}` : `Tovarlar ${som(order.itemsAmount)} + yetkazish`;
}

/** Trek havolasi faqat http(s) bo‘lsa (backend matnidagi boshqa sxema sahifaga chiqmaydi). */
export const safeTrackUrl = (url: string | null): string | null => {
  if (!url) return null;
  try { return ["https:", "http:"].includes(new URL(url).protocol) ? url : null; } catch { return null; }
};

/**
 * «Qayta buyurtma» yakunlangan buyurtmalarda: ochiq arizada backend yangisini ochmaydi (`merged`), shuning uchun
 * tugma u yerda chiqmaydi.
 */
export const canRepeat = (order: Pick<CustomerOrderDto, "status" | "items">) => !statusView(order.status).active && order.items.length > 0;

export type RepeatFailure =
  | { kind: "auth" }
  | { kind: "gone" }
  | { kind: "contact" }
  | { kind: "fields"; body: unknown; message: string }
  | { kind: "unavailable"; name: string | null }
  | { kind: "rejected" }
  | { kind: "rate" }
  | { kind: "server" };

/**
 * `POST /customer/orders/{id}/repeat` xatosi (BE-107): 401 — sessiya tugagan, 404 — buyurtma yo‘q, 400
 * `details[].field = "contact"` — avvalgi manzilni ishlatib bo‘lmaydi (manzil so‘raladi), 400 boshqa maydon — manzil
 * formasi xatosi, 409 `ORDER_RECENTLY_REJECTED` — yaqinda bekor qilingan, 409 boshqasi — tovar sotuvda emas.
 */
export function repeatFailure(error: unknown): RepeatFailure {
  if (!(error instanceof ApiError)) return { kind: "server" };
  const body = error.details && typeof error.details === "object" ? error.details as Record<string, unknown> : {};
  const fields = Array.isArray(body.details) ? body.details.map((item) => String((item as { field?: unknown })?.field ?? "")) : [];
  if (error.status === 401) return { kind: "auth" };
  if (error.status === 404) return { kind: "gone" };
  if (error.status === 400) return fields.includes("contact") ? { kind: "contact" } : { kind: "fields", body: error.details, message: error.message };
  if (error.status === 409) return body.errorCode === "ORDER_RECENTLY_REJECTED" ? { kind: "rejected" } : { kind: "unavailable", name: unavailableName(error.message) };
  if (error.status === 429) return { kind: "rate" };
  return { kind: "server" };
}

export const REPEAT_TEXTS = {
  button: "Qayta buyurtma",
  title: "Qayta buyurtma",
  ask: "Shu tovarlarni yana buyurtma qilasizmi? Narx — bugungi saytdagi narx, to‘lov tovarni olganingizda.",
  callNote: "Operator qo‘ng‘iroq qilib, buyurtmani va manzilni siz bilan tekshiradi.",
  order: "Buyurtma berish",
  ordering: "Yuborilmoqda…",
  toCart: "Savatga solish",
  toCartNote: "Savatda sonini o‘zgartirib, boshqa manzil bilan rasmiylashtirishingiz mumkin.",
  addingToCart: "Savatga solinmoqda…",
  cartPartial: (names: string) => `Savatga solinmadi (hozir sotuvda emas): ${names}.`,
  cartFailed: "Savatga solib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.",
  accepted: "Buyurtma qabul qilindi",
  acceptedText: `Operator qo‘ng‘iroq qilib, buyurtmani va manzilni siz bilan tekshiradi. Qo‘ng‘iroqlar ${HOURS} (Toshkent vaqti).`,
  acceptedSms: "SMS dagi havolani bosing — buyurtma darhol tasdiqlanadi. Bosmasangiz, operator qo‘ng‘iroq qiladi.",
  merged: "Bu tovarlar bo‘yicha ochiq buyurtmangiz bor",
  mergedText: "Yangi buyurtma ochilmadi — operator o‘sha buyurtma bo‘yicha siz bilan bog‘lanadi.",
  view: "Buyurtmani ko‘rish",
  contactTitle: "Manzilni kiriting",
  contactText: "Avvalgi buyurtmadagi manzilni ishlatib bo‘lmadi. Ism va manzilni qayta yozing.",
  consent: "Shaxsiy ma’lumotlarimni qayta ishlashga va buyurtma bo‘yicha SMS olishga roziman.",
  rejected: "Bu buyurtma yaqinda bekor qilingan — hozir qayta buyurtma berib bo‘lmaydi. Bir necha kundan keyin qayta urinib ko‘ring.",
  gone: "Buyurtma topilmadi. Sahifani yangilang.",
  rate: "Juda ko‘p urinish. Bir daqiqadan keyin qayta urinib ko‘ring.",
  server: "Buyurtmani yuborib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.",
  unavailable: (name: string | null) => name
    ? `«${name}» hozir sotuvda emas. Qolgan tovarlarni savatga solib, buyurtma berishingiz mumkin.`
    : "Tovarlardan biri hozir sotuvda emas. Qolganlarini savatga solib, buyurtma berishingiz mumkin.",
  cancel: "Bekor qilish",
  close: "Yopish",
} as const;

/** `?sahifa=` — 1 … 1000 (backend `page` chegarasi), boshqasi 1. */
export const parsePage = (value: unknown): number => {
  const page = Number(String(Array.isArray(value) ? value[0] : value ?? "1"));
  return Number.isSafeInteger(page) && page >= 1 && page <= 1000 ? page : 1;
};
export const ORDERS_PAGE_SIZE = 20;
/** `:id` — ariza raqami (bigint), boshqa qiymat backendga yuborilmaydi. */
export const isOrderId = (value: string) => /^[1-9]\d{0,18}$/.test(value);

/** Manzil formasi (400 `contact` dan keyin): sayt buyurtmasi bilan bir xil maydonlar va matnlar (BE-34 qoidasi). */
export type ContactValues = { name: string; region: string; district: string; address: string; mode: "markaz" | "eshik" };
export type ContactField = "name" | "region" | "district" | "address";
export const CONTACT_FIELDS: ContactField[] = ["name", "region", "district", "address"];
export const CONTACT_ERRORS: Record<ContactField, string> = {
  name: "Ismingizni yozing",
  region: "Viloyatni tanlang",
  district: "Tuman yoki shaharni tanlang",
  address: "Ko‘cha va uyni kiriting",
};
export function validateContact(values: ContactValues): Partial<Record<ContactField, string>> {
  const errors: Partial<Record<ContactField, string>> = {};
  if (!values.name.trim()) errors.name = CONTACT_ERRORS.name;
  if (!values.region) errors.region = CONTACT_ERRORS.region;
  if (values.region && !values.district) errors.district = CONTACT_ERRORS.district;
  if (!values.address.trim()) errors.address = CONTACT_ERRORS.address;
  return errors;
}
export const contactPayload = (values: ContactValues) => ({
  name: values.name.trim(), regionSoato: values.region, districtSoato: values.district, addressLine: values.address.trim(),
  whereDeliver: values.mode === "eshik" ? "ADDRESS" as const : "CENTER" as const,
});
/** 400 maydon xatolari (`details[].field` = `contact.name` yoki `name`) → forma maydonlari; tanilmagani — null. */
export function contactFieldErrors(body: unknown): Partial<Record<ContactField, string>> | null {
  const details = body && typeof body === "object" ? (body as { details?: unknown }).details : undefined;
  if (!Array.isArray(details)) return null;
  const map: Record<string, ContactField> = { name: "name", regionSoato: "region", districtSoato: "district", addressLine: "address" };
  const errors: Partial<Record<ContactField, string>> = {};
  for (const item of details) {
    const field = map[String((item as { field?: unknown })?.field ?? "").replace(/^contact\./, "")];
    if (!field) return null;
    errors[field] = CONTACT_ERRORS[field];
  }
  return Object.keys(errors).length ? errors : null;
}
