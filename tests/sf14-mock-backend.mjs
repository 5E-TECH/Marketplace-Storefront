// SF-14 sinov backendi: BE-108 (rozilik matni, obunadan chiqish havolasi) va [taklif] BE-109 (shaxsiy takroriy taklif,
// saytdan obuna) — qat’iy NestJS kabi: envelope `{ statusCode, message, data }`, class-validator 400 (`message[]`,
// `errorCode: VALIDATION_ERROR`, `details[{ field, error }]`, ortiqcha maydon — «property x should not exist»), biznes
// 404/409 (`errorCode`), yo‘l yo‘q — 404 «Cannot GET /api/v1/…» (lokal backend 22a9115 javoblari bilan bir xil shakl).
// `routes: false` — BE-109 yo‘llari yo‘q (hozirgi haqiqiy server). Unit testlar va `real/sf14-mock-api.mjs` ishlatadi.

export const CONSENT_VERSION = 'marketing-2026-12-22-taklif';
export const CONSENT_TEXT = 'Elchi Marketplace va hamkor sotuvchilardan aksiya, chegirma va yangi mahsulotlar haqida SMS olishga roziman. Istalgan vaqtda SMS dagi havola orqali yoki STOP deb javob yozib obunadan chiqishim mumkin.';
const PHONE = /^\+998\d{9}$/;
const DEVICE = /^[A-Za-z0-9_-]{8,64}$/;
const UNSUB_TOKEN = /^([1-9]\d{0,18})\.([A-Za-z0-9_-]{32})$/;
const mask = (phone) => `****${phone.slice(-4)}`;

/** Bitta sinov taklifi (Toshkent: 27-dekabr 18:00 gacha). */
export function sampleOffer(extra = {}) {
  return {
    phone: '+998901234567',
    status: 'ACTIVE',
    expiresAt: '2026-12-27T13:00:00.000Z',
    product: { id: '4', name: 'Fen', imageUrl: null },
    regularPrice: 189000,
    offerPrice: 159000,
    deliveryFee: 30000,
    whereDeliver: 'CENTER',
    place: { regionName: 'Toshkent shahri', districtName: 'Chilonzor tumani' },
    ...extra,
  };
}

export function createSf14Backend({ routes = true, offers = {}, consents = {}, tokens = {}, prefix = '/api/v1' } = {}) {
  /** `leads` — operator navbati (TC5: manba REPEAT), `consentStore` — telefon → { status, source, textVersion }. */
  const leads = [];
  const calls = [];
  const consentStore = new Map(Object.entries(consents));
  const offerStore = new Map(Object.entries(offers).map(([token, offer]) => [token, { ...offer }]));
  const tokenStore = new Map(Object.entries(tokens));
  let nextLead = 7051;
  let request = 0;

  const ok = (status, data) => ({ status, body: { statusCode: status, message: 'OK', data } });
  const fail = (status, message, errorCode, extra = {}) => ({ status, body: { statusCode: status, message, errorCode, requestId: `sf14-${++request}`, ...extra } });
  const missing = (method, path) => fail(404, `Cannot ${method} ${prefix}${path}`, 'NOT_FOUND');
  const invalid = (details) => fail(400, details.map((item) => item.error), 'VALIDATION_ERROR', { details });

  /** class-validator: `forbidNonWhitelisted` + maydon qoidalari. */
  function validate(body, rules) {
    const details = [];
    const data = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
    for (const key of Object.keys(data)) if (!rules[key]) details.push({ field: key, error: `property ${key} should not exist` });
    for (const [field, check] of Object.entries(rules)) for (const error of check(data[field], field)) details.push({ field, error });
    return details;
  }
  const required = (inner) => (value, field) => value === undefined || value === null || value === '' ? [`${field} should not be empty`, ...inner(value, field)] : inner(value, field);
  const optional = (inner) => (value, field) => value === undefined ? [] : inner(value, field);
  const string = (max) => (value, field) => typeof value !== 'string' ? [`${field} must be shorter than or equal to ${max} characters`, `${field} must be a string`] : value.length > max ? [`${field} must be shorter than or equal to ${max} characters`] : [];
  const matches = (pattern, message) => (value, field) => typeof value === 'string' && pattern.test(value) ? [] : [message ?? `${field} must match ${pattern} regular expression`];
  const isIn = (values) => (value, field) => values.includes(value) ? [] : [`${field} must be one of the following values: ${values.join(', ')}`];

  function offerView(offer) {
    const { phone, ...rest } = offer;
    return { ...rest, phoneMasked: mask(phone), totalAmount: offer.deliveryFee === null ? null : offer.offerPrice + offer.deliveryFee };
  }

  function handle(method, path, body) {
    calls.push({ method, path, body });
    let m;
    if (path === '/marketing-consent' && method === 'GET') return ok(200, { version: CONSENT_VERSION, text: CONSENT_TEXT, provisional: true });
    if ((m = /^\/marketing-consent\/unsubscribe\/([^/]+)$/.exec(path)) && (method === 'GET' || method === 'POST')) {
      const token = decodeURIComponent(m[1]);
      const phone = UNSUB_TOKEN.test(token) ? tokenStore.get(token) : undefined;
      const consent = phone && consentStore.get(phone);
      if (!consent) return fail(404, 'Havola noto‘g‘ri yoki eskirgan', 'NOT_FOUND');
      if (method === 'GET') return ok(200, { phoneMasked: mask(phone), subscribed: consent.status === 'GRANTED' });
      const changed = consent.status === 'GRANTED';
      if (changed) consentStore.set(phone, { ...consent, status: 'REVOKED', revokeSource: 'UNSUBSCRIBE_LINK' });
      return ok(200, { phoneMasked: mask(phone), subscribed: false, alreadyUnsubscribed: !changed });
    }
    if (!routes && (path === '/marketing-consent/subscribe' || path.startsWith('/storefront/repeat-offers/'))) return missing(method, path);
    if (path === '/marketing-consent/subscribe' && method === 'POST') {
      const details = validate(body, {
        phone: required(matches(PHONE, "phone +998XXXXXXXXX formatida bo'lishi kerak")),
        textVersion: required(isIn([CONSENT_VERSION])),
        deviceId: optional(matches(DEVICE)),
      });
      if (details.length) return invalid(details);
      const current = consentStore.get(body.phone);
      const already = current?.status === 'GRANTED';
      if (!already) consentStore.set(body.phone, { status: 'GRANTED', source: 'SITE', textVersion: body.textVersion });
      return ok(200, { phoneMasked: mask(body.phone), subscribed: true, alreadySubscribed: already });
    }
    if ((m = /^\/storefront\/repeat-offers\/([^/]+)$/.exec(path)) && method === 'GET') {
      const offer = offerStore.get(decodeURIComponent(m[1]));
      return offer ? ok(200, offerView(offer)) : fail(404, 'Taklif topilmadi', 'NOT_FOUND');
    }
    if ((m = /^\/storefront\/repeat-offers\/([^/]+)\/order$/.exec(path)) && method === 'POST') {
      const details = validate(body, { consentVersion: required(string(32)), deviceId: optional(matches(DEVICE)) });
      if (details.length) return invalid(details);
      const offer = offerStore.get(decodeURIComponent(m[1]));
      if (!offer) return fail(404, 'Taklif topilmadi', 'NOT_FOUND');
      if (offer.status === 'EXPIRED') return fail(409, 'Taklif muddati o‘tgan', 'OFFER_EXPIRED');
      if (offer.status === 'SOLD_OUT') return fail(409, 'Tovar tugagan', 'OFFER_SOLD_OUT');
      if (offer.status === 'ORDERED') return fail(409, 'Taklif bo‘yicha buyurtma berilgan', 'OFFER_ALREADY_ORDERED');
      const open = leads.find((lead) => lead.phone === offer.phone && lead.productId === offer.product.id && lead.status === 'NEW');
      offer.status = 'ORDERED';
      if (open) return ok(201, { leadId: open.id, confirmMode: 'CALL', source: 'REPEAT', merged: true });
      const lead = { id: String(nextLead++), phone: offer.phone, productId: offer.product.id, quantity: 1, unitPrice: offer.offerPrice, source: 'REPEAT', status: 'NEW', confirmMode: 'CALL', deviceId: body.deviceId ?? null, consentVersion: body.consentVersion };
      leads.push(lead);
      return ok(201, { leadId: lead.id, confirmMode: 'CALL', source: 'REPEAT', merged: false });
    }
    return missing(method, path);
  }

  /** `fetch` o‘rnini bosadi: `<base>/api/v1/...` so‘rovlari shu backendga. */
  async function fetchMock(input, init = {}) {
    const url = new URL(typeof input === 'string' ? input : input.url);
    const path = url.pathname.startsWith(prefix) ? url.pathname.slice(prefix.length) : url.pathname;
    const method = (init.method ?? 'GET').toUpperCase();
    let body;
    if (init.body) {
      try { body = JSON.parse(String(init.body)); } catch { return Response.json(fail(400, 'Unexpected token in JSON', 'BAD_REQUEST').body, { status: 400 }); }
    }
    const result = handle(method, path, body);
    return Response.json(result.body, { status: result.status });
  }

  return { handle, fetch: fetchMock, leads, calls, consents: consentStore, offers: offerStore };
}
