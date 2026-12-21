import { TRACKING_FIELDS, type CreateLead, type TrackingField, type WhereDeliver } from "./contract";
import { parseWhere } from "./pricing";
import { ADDRESS_MAX_LENGTH } from "./address";
import { phoneDigits, toE164 } from "./phone";
import { LEGAL_VERSION } from "./legal-texts";
import { FORM } from "./texts";
import { readDeviceId } from "./device";
import { CLICK_FIELD_MAX_LENGTH, trackingFromQuery } from "./tracking";
import { isVariant, type Variant } from "./variant";

/**
 * Buyurtma formasi (SF-02, SF-06): ism, telefon, manzil (viloyat, tuman, ko‘cha/uy), rozilik, yashirin maydon,
 * variant, kuzatuv parametrlari. Server tekshiruvi JS siz yuborishda ham bir xil ishlaydi.
 */

/**
 * Mijoz rozi bo‘lgan oferta va maxfiylik matni versiyasi (`CreateLeadDto.consentVersion`, BE-12 lidda saqlaydi).
 * SF-07: `/oferta` va `/maxfiylik` sahifalarida «Versiya» qatorida ko‘rinadigan kalit bilan bir xil. Yurist
 * tasdiqlagan versiya EQ-10 dan keyin — matn o‘zgarsa kalit ham o‘zgaradi (`legal-texts.ts`).
 */
export const CONSENT_VERSION = LEGAL_VERSION;

/** Forma maydonlari nomi (`name`). Yashirin maydon backend nomi bilan — `website` (BE-12). */
export const FIELDS = {
  code: "code",
  variant: "variant",
  name: "ism",
  phone: "telefon",
  consent: "rozilik",
  where: "whereDeliver",
  honeypot: "website",
  js: "js",
  clickId: "clickId",
  region: "regionSoato",
  district: "districtSoato",
  address: "addressLine",
} as const;

/** Xato tartibi forma tartibida (forma-10 ro‘yxati ham shu tartibda). */
export const FIELD_ORDER = ["name", "phone", "region", "district", "address", "consent"] as const;
export type FieldKey = (typeof FIELD_ORDER)[number];

export interface FormValues {
  name: string;
  phone: string;
  consent: boolean;
  whereDeliver: WhereDeliver;
  regionSoato: string;
  districtSoato: string;
  addressLine: string;
}

/**
 * `invalid` — maydon xatolari (forma-3…6, JS siz forma-10); `error` — server xatosi (forma-8, JS siz forma-11).
 * Ikkala holatda yozilganlar qaytariladi: mijoz qayta yozmaydi.
 */
export interface FormState {
  status: "idle" | "invalid" | "error";
  errors: Partial<Record<FieldKey, string>>;
  values: FormValues;
  js: boolean;
  /** JS siz qayta yuborishda ham sub1–sub5, utm, fbclid yo‘qolmasin: forma ularni yashirin maydonda qaytaradi. */
  tracking: Partial<Record<TrackingField, string>>;
}

export const initialFormState = (whereDeliver: WhereDeliver = "CENTER"): FormState => ({
  status: "idle",
  errors: {},
  values: { name: "", phone: "", consent: false, whereDeliver, regionSoato: "", districtSoato: "", addressLine: "" },
  js: false,
  tracking: {},
});

const text = (form: FormData, name: string): string => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

const CODE = /^[A-Za-z0-9_-]{1,32}$/;
const CLICK_ID = /^[1-9]\d{0,18}$/;
/** Backend `CreateLeadDto.name` — `@MaxLength(100)`. */
export const NAME_MAX_LENGTH = 100;

export interface ParsedForm {
  code: string | null;
  variant: Variant | null;
  values: FormValues;
  honeypot: string;
  js: boolean;
  clickId: string | null;
  tracking: Partial<Record<TrackingField, string>>;
}

/**
 * Kuzatuv parametrlari: JS bilan forma ularni yashirin maydonlarda yuboradi (havoladan); JS siz —
 * forma sahifasining manzilidan (`Referer`, shu domen: to‘liq manzil keladi). Uzun qiymat tashlanadi.
 */
export function readForm(form: FormData, referer: string | null): ParsedForm {
  const code = text(form, FIELDS.code).trim();
  const variant = text(form, FIELDS.variant);
  const clickId = text(form, FIELDS.clickId).trim();
  let tracking: Partial<Record<TrackingField, string>> = {};
  for (const field of TRACKING_FIELDS) {
    const value = text(form, field).trim();
    if (value) tracking[field] = value;
  }
  if (Object.keys(tracking).length === 0 && referer) {
    try { tracking = trackingFromQuery(new URL(referer).search); } catch { /* buzuq Referer */ }
  }
  for (const field of TRACKING_FIELDS) {
    if ((tracking[field]?.length ?? 0) > CLICK_FIELD_MAX_LENGTH[field]) delete tracking[field];
  }
  return {
    code: CODE.test(code) ? code : null,
    variant: isVariant(variant) ? variant : null,
    values: {
      name: text(form, FIELDS.name).trim(),
      phone: phoneDigits(text(form, FIELDS.phone)),
      consent: form.get(FIELDS.consent) !== null,
      whereDeliver: parseWhere(text(form, FIELDS.where)),
      regionSoato: text(form, FIELDS.region).trim(),
      districtSoato: text(form, FIELDS.district).trim(),
      addressLine: text(form, FIELDS.address).trim(),
    },
    honeypot: text(form, FIELDS.honeypot),
    js: text(form, FIELDS.js) === "1",
    clickId: CLICK_ID.test(clickId) ? clickId : null,
    tracking,
  };
}

/**
 * forma-3, forma-4, forma-6. Rozilik ikkala variantda majburiy [taklif]: taxtada S1 da majburiy, S3 da yo‘q,
 * lekin Tenglik qoidasi farqni faqat sotish usulida qoldiradi (sinov-s1-s3.md), backend esa
 * `consentVersion` ni majburiy so‘raydi. A-7 (EQ-10) javobidan keyin qayta ko‘riladi.
 */
export function validate(values: FormValues, js = false): Partial<Record<FieldKey, string>> {
  const errors: Partial<Record<FieldKey, string>> = {};
  if (!values.name || values.name.length > NAME_MAX_LENGTH) errors.name = FORM.nameError;
  if (!toE164(values.phone)) errors.phone = FORM.phoneError;
  // forma-17: JS bilan viloyat tanlanmaguncha tuman yopiq — xato viloyatda; JS siz viloyat maydoni yo‘q (forma-22).
  if (!values.districtSoato) {
    if (js && !values.regionSoato) errors.region = FORM.regionError;
    else errors.district = FORM.districtError;
  }
  if (!values.addressLine || values.addressLine.length > ADDRESS_MAX_LENGTH) errors.address = FORM.addressError; // forma-21
  if (!values.consent) errors.consent = FORM.consentError;
  return errors;
}

/**
 * `regionSoato` — server ro‘yxatdan topgan viloyat (tuman bo‘yicha), mijoz yuborgani emas.
 * `deviceId` — qurilma belgisi cookie’si (SF-08, middleware yozadi); yo‘q yoki formatga mos emas — yuborilmaydi,
 * backend 400 bermasin (lid belgisiz ham yoziladi, faqat qurilma qoidasi qo‘llanmaydi).
 */
export function buildLead(parsed: ParsedForm & { code: string }, regionSoato: string, deviceId?: string | null): CreateLead {
  const lead: CreateLead = {
    code: parsed.code,
    name: parsed.values.name,
    phone: toE164(parsed.values.phone) ?? "",
    regionSoato,
    districtSoato: parsed.values.districtSoato,
    addressLine: parsed.values.addressLine,
    whereDeliver: parsed.values.whereDeliver,
    consentVersion: CONSENT_VERSION,
    ...parsed.tracking,
  };
  if (parsed.variant) lead.variant = parsed.variant;
  if (parsed.clickId) lead.clickId = parsed.clickId;
  if (parsed.honeypot) lead.website = parsed.honeypot;
  const device = readDeviceId(deviceId);
  if (device) lead.deviceId = device;
  return lead;
}

/**
 * Backend 400 → maydon xatosi. Telefon: operator kodi xabari bo‘lsa forma-5, aks holda forma-4.
 * Viloyat/tuman mosligi (so‘rov qo‘lda o‘zgartirilgan — SF-06 TC2), `consentVersion`, kod bo‘yicha xato —
 * null: server xatosi (forma-8/forma-11), yozilganlar saqlanadi.
 */
export function errorsFromBackend(fields: string[], messages: string[]): Partial<Record<FieldKey, string>> | null {
  const errors: Partial<Record<FieldKey, string>> = {};
  for (const field of fields) {
    if (field === "phone") {
      errors.phone = messages.some((message) => /operator/i.test(message)) ? FORM.operatorError : FORM.phoneError;
    } else if (field === "name") {
      errors.name = FORM.nameError;
    } else if (field === "addressLine") {
      errors.address = FORM.addressError;
    } else {
      return null;
    }
  }
  return Object.keys(errors).length ? errors : null;
}
