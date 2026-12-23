import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTypeScript } from './load-typescript.mjs';
import { CONSENT_TEXT, CONSENT_VERSION, createSf14Backend, sampleOffer } from './sf14-mock-backend.mjs';

// SF-14: takroriy taklif (№27), obuna (№312) va obunadan chiqish (№26); formadagi reklama roziligi (BE-108).
const read = (file) => fs.readFileSync(path.resolve(import.meta.dirname, '..', file), 'utf8');
// Umumiy lib modullari bitta nusxada (`ApiError` sinfi bir xil — `instanceof` ishlaydi); komponentlar o‘z mock’lari bilan
// shu keshning nusxasida yuklanadi.
// `@/config/env` manzilni yuklashda o‘qiydi: sinov backendi manzili oldindan (fetch `withBackend` da almashtiriladi).
process.env.API_BASE_URL = 'http://backend.test/api/v1';
const shared = new Map();
const marketing = loadTypeScript('src/lib/marketing.ts', {}, shared);
const offers = loadTypeScript('src/lib/repeat-offer.ts', {}, shared);
const { ApiError } = loadTypeScript('src/lib/api.ts', {}, shared);
const load = (file, mocks = {}) => loadTypeScript(file, mocks, new Map(shared));
const CONSENT = { version: CONSENT_VERSION, text: CONSENT_TEXT, provisional: true };
const UNSUB = `42.${'A'.repeat(32)}`;
const OFFER_TOKEN = 'Qm9vZ2xlLXRha2xpZi0xMjM0NTY3OA';
const linkMock = { __esModule: true, default: ({ href, children, className, target }) => React.createElement('a', { href, className, target }, children) };
const imageMock = { __esModule: true, default: ({ alt, src }) => React.createElement('img', { alt, src }) };
const icons = new Proxy({}, { get: () => () => null });
const render = (element) => renderToStaticMarkup(element);
const MARKERS = /\b(BE|SF|EQ|TZ|DZ|FE)-\d|\[taklif\]|SAYT-\d|server hali/;
const allTexts = (group) => Object.values(group).flatMap((value) => typeof value === 'function' ? [String(value('X', 'Y'))] : value && typeof value === 'object' ? allTexts(value) : [String(value)]);

/** Server rejimidagi `apiRequest` → sinov backendi (`fetch` almashtiriladi). Har chaqiruvda yangi modul keshi (lib — umumiy). */
async function withBackend(backend, run) {
  const saved = globalThis.fetch;
  globalThis.fetch = backend.fetch;
  try {
    const cache = new Map(shared);
    return await run((file, mocks = {}) => loadTypeScript(file, mocks, cache));
  } finally {
    globalThis.fetch = saved;
  }
}

// ── Formadagi reklama roziligi (SAYT-4) ──────────────────────────────────────────────────────────────

test('forma: reklama roziligi ixtiyoriy — belgilanmasa maydon yuborilmaydi, belgilansa serverdagi versiya bilan', () => {
  assert.deepEqual(marketing.marketingFields(false, CONSENT), {});
  assert.deepEqual(marketing.marketingFields(true, null), {}, 'matn yuklanmagan — rozilik so‘ralmaydi');
  assert.deepEqual(marketing.marketingFields(true, CONSENT), { marketingConsent: true, marketingConsentVersion: CONSENT_VERSION });
  const form = load('src/lib/checkout-form.ts');
  const filled = { name: 'Aziza', phone: '901234567', region: '1703', district: '1703202', address: 'Navoiy 12', consent: true };
  assert.deepEqual(form.validateCheckout(filled), {}, 'reklama belgisi majburiy maydonlar ro‘yxatida yo‘q');
  // Eskirgan versiya (lokal backend 400 javobi shakli).
  const stale = { statusCode: 400, errorCode: 'VALIDATION_ERROR', details: [{ field: 'marketingConsentVersion', error: `marketingConsentVersion must be one of the following values: ${CONSENT_VERSION}` }] };
  assert.equal(marketing.isStaleConsentVersion(stale), true);
  assert.equal(marketing.isStaleConsentVersion({ details: [{ field: 'name', error: 'x' }] }), false);
  assert.equal(marketing.isStaleConsentVersion(null), false);
  assert.equal(form.serverFieldErrors(stale), null, 'maydon xatosi emas — alohida yo‘l');
});

const cartValue = { items: [{ id: '1', productId: '4', name: 'Fen', image: '/a.png', unitPrice: 159000, quantity: 1, lineTotal: 159000 }], quantity: 1, subtotal: 159000, ready: true, loading: false, loadFailed: false, parcel: null, refresh: async () => {}, flush: async () => {} };
function checkout(marketingText) {
  const { cartSummary } = load('src/lib/cart-view.ts');
  const product = { id: '4', name: 'Fen', price: 159000, image: '/a.png', images: [], category: 'Uy', description: '', attributes: [], isBad: false, inStock: true, deliveryToCenter: 30000, deliveryToAddress: 50000 };
  const { CheckoutView, MARKETING_ID } = load('src/components/checkout/checkout-view.tsx', {
    'next/navigation': { useRouter: () => ({ push() {}, replace() {}, refresh() {} }) },
    'next/image': imageMock, 'next/link': linkMock,
    '@/providers/cart-provider': { useCart: () => cartValue, useCartActions: () => cartValue },
    '../cart/use-line-products': { useCartSummary: (items, pool, parcel) => ({ summary: cartSummary(items, { 4: { status: 'ok', product } }, parcel), pending: false }) },
    '@/services/site-order.service': { orderService: {} },
  });
  return { html: render(React.createElement(CheckoutView, { pool: [], regions: [], initialMode: 'markaz', marketing: marketingText })), MARKETING_ID };
}

test('forma: reklama belgisi oferta roziligidan alohida, oldindan belgilanmagan, matni serverdan; matn yo‘q — belgi yo‘q', () => {
  const { html, MARKETING_ID } = checkout(CONSENT);
  assert.equal(MARKETING_ID, 'reklama-rozilik');
  const box = html.match(new RegExp(`<input id="${MARKETING_ID}"[^>]*>`))?.[0];
  assert.ok(box, 'belgi bor');
  assert.match(box, /type="checkbox"/);
  assert.doesNotMatch(box, /checked=""/, 'oldindan belgilanmagan');
  assert.ok(html.includes(CONSENT_TEXT), 'matn — GET /marketing-consent dan');
  assert.match(html, /Ixtiyoriy — buyurtmaga ta’sir qilmaydi\./);
  assert.ok(html.indexOf('id="rozilik"') < html.indexOf(`id="${MARKETING_ID}"`), 'oferta roziligidan keyin, alohida');
  assert.doesNotMatch(checkout(null).html, new RegExp(MARKETING_ID), 'matn yuklanmasa belgi chiqmaydi');
  // Sahifa matnni serverdan oladi va formaga beradi; yuborishda faqat belgilanganda qo‘shiladi.
  assert.match(read('src/app/buyurtma/page.tsx'), /marketingService\.consentText\(\)/);
  const view = read('src/components/checkout/checkout-view.tsx');
  assert.match(view, /\.\.\.marketingFields\(marketingChecked, marketing\)/);
  assert.match(view, /marketing: marketingChecked && !!marketing/);
});

test('oxirgi ariza: reklama roziligi belgisi saqlanadi (eski yozuvda — yo‘q)', () => {
  const lastOrder = load('src/lib/last-order.ts');
  const base = { leadId: '1', confirmMode: 'CALL', requested: 'CALL', name: 'Aziza', phone: '+998901234567', items: [], mode: 'markaz', delivery: 30000, total: 189000, address: 'x' };
  assert.equal(lastOrder.parseLastOrder(JSON.stringify({ ...base, marketing: true })).marketing, true);
  assert.equal('marketing' in lastOrder.parseLastOrder(JSON.stringify(base)), false);
  assert.equal('marketing' in lastOrder.parseLastOrder(JSON.stringify({ ...base, marketing: 'ha' })), false, 'faqat true');
});

// ── Obuna bloki («rahmat», №312) ─────────────────────────────────────────────────────────────────────

const modalMock = { Modal: ({ title, children }) => React.createElement('div', { role: 'dialog', 'aria-label': title }, children) };
const subscribeModule = (mocks = {}) => load('src/components/marketing/subscribe-block.tsx', {
  'next/link': linkMock, '../icons': icons, '../ui/modal': modalMock, '@/services/marketing.service': { marketingService: {} }, ...mocks,
});

test('«rahmat» obuna kartasi: formada rozilik bor — rahmat-9; yo‘q — rahmat-10 (saytdan obuna o‘chiq: formadagi belgi yo‘li)', () => {
  const { ObunaCard } = subscribeModule();
  let html = render(React.createElement(ObunaCard, { granted: true, phone: '+998901234567', consent: CONSENT, telegram: null, enabled: false }));
  assert.match(html, /<h2 id="obuna-sarlavha">Takliflar haqida xabar olasiz<\/h2>/);
  assert.match(html, /Formada rozilik berdingiz: yangi takliflar va qayta xarid narxi SMS orqali keladi\. Reklama xabarlari faqat 09:00–18:00 da yuboriladi\./);
  assert.match(html, /Har reklama SMS ida to‘xtatish havolasi bo‘ladi/);
  assert.doesNotMatch(html, /<button/, 'ishlamaydigan «Xabarlarni to‘xtatish» tugmasi yo‘q');

  html = render(React.createElement(ObunaCard, { granted: false, phone: '+998901234567', consent: CONSENT, telegram: null, enabled: false }));
  assert.match(html, /Ikkinchi xarid — qayta xarid narxida/);
  assert.match(html, /formadagi «takliflar haqida SMS» belgisini qo‘ying/);
  assert.match(html, /href="\/obuna">Batafsil/);
  assert.doesNotMatch(html, /<button/, 'saytdan obuna yo‘li o‘chiq — tugma yo‘q');

  html = render(React.createElement(ObunaCard, { granted: false, phone: '+998901234567', consent: CONSENT, telegram: 'https://t.me/elchi_market_bot', enabled: true }));
  assert.match(html, /Yangi takliflarni qayerda olishni tanlang\./);
  assert.match(html, /href="https:\/\/t\.me\/elchi_market_bot"[^>]*>Telegram’da xabar olish/);
  assert.match(html, /<button[^>]*>SMS orqali<\/button>/);
  assert.equal(marketing.SUBSCRIBE_ENABLED, false, 'backend yo‘li qo‘shilguncha o‘chiq');
});

test('«rahmat» sahifasi obuna kartasini ko‘rsatadi; rozilik matni serverdan', () => {
  const { OrderThanks } = load('src/components/checkout/thanks-view.tsx', {
    'next/link': linkMock, 'next/navigation': { useRouter: () => ({ replace() {} }) }, '../icons': icons,
    '../marketing/subscribe-block': { ObunaCard: (props) => React.createElement('section', { 'data-obuna': props.granted ? 'bor' : 'yoq', 'data-telefon': props.phone }) },
  });
  const order = { leadId: '1', confirmMode: 'CALL', requested: 'CALL', name: 'Aziza', phone: '+998901234567', items: [{ name: 'Fen', quantity: 1, total: 159000 }], mode: 'markaz', delivery: 30000, total: 189000, address: 'Toshkent', marketing: true };
  assert.match(render(React.createElement(OrderThanks, { order, offHours: false, consent: CONSENT })), /data-obuna="bor" data-telefon="\+998901234567"/);
  assert.match(render(React.createElement(OrderThanks, { order: { ...order, marketing: false }, offHours: false })), /data-obuna="yoq"/);
  assert.match(read('src/app/buyurtma/rahmat/page.tsx'), /consent=\{await marketingService\.consentText\(\)\}/);
});

test('/obuna sahifasi (№312): yo‘riqnoma, to‘xtatish, rozilik matni tugmasi; yo‘l yoqilsa — telefon va belgi (oldindan qo‘yilmagan)', () => {
  const { SubscribeSection } = subscribeModule({ '../form/phone-field': { PhoneField: ({ id }) => React.createElement('input', { id }) } });
  let html = render(React.createElement(SubscribeSection, { consent: CONSENT, telegram: null, enabled: false }));
  assert.match(html, /Qanday obuna bo‘lasiz/);
  assert.match(html, /Qanday to‘xtatasiz/);
  assert.match(html, />Rozilik matni<\/button>/);
  assert.doesNotMatch(html, /obuna-telefon/);
  html = render(React.createElement(SubscribeSection, { consent: null, telegram: null, enabled: true }));
  assert.match(html, /Rozilik matnini yuklab bo‘lmadi/);
  assert.doesNotMatch(html, /obuna-telefon/, 'matnsiz forma yo‘q');
  html = render(React.createElement(SubscribeSection, { consent: CONSENT, telegram: 'https://t.me/elchi_market_bot', enabled: true }));
  assert.match(html, /id="obuna-telefon"/);
  const box = html.match(/<input id="obuna-rozilik"[^>]*>/)[0];
  assert.doesNotMatch(box, /checked=""/);
  assert.ok(html.includes(CONSENT_TEXT));
  assert.match(html, /Telegram’da ochish/);
  assert.match(read('src/components/footer.tsx'), /<Link href="\/obuna">Takliflarga obuna<\/Link>/);
});

test('Telegram bot manzili faqat https://t.me/… bo‘lsa; obuna xatolari (yo‘l yo‘q, raqam, versiya, chegara)', () => {
  assert.equal(marketing.telegramBotUrl(undefined), null);
  assert.equal(marketing.telegramBotUrl(' https://t.me/elchi_market_bot '), 'https://t.me/elchi_market_bot');
  assert.equal(marketing.telegramBotUrl('https://t.me/elchi_market_bot?start=rahmat'), 'https://t.me/elchi_market_bot?start=rahmat');
  for (const bad of ['http://t.me/elchi_market_bot', 'https://evil.uz/x', 'javascript:alert(1)', 'https://t.me/a']) assert.equal(marketing.telegramBotUrl(bad), null, bad);
  const error = (status, message, details) => new ApiError(status, message, details);
  assert.equal(marketing.subscribeFailure(error(404, 'Cannot POST /api/v1/marketing-consent/subscribe')), 'missing');
  assert.equal(marketing.subscribeFailure(error(400, 'phone x', { details: [{ field: 'phone', error: 'x' }] })), 'phone');
  assert.equal(marketing.subscribeFailure(error(400, 'textVersion must be one of', { details: [{ field: 'textVersion', error: 'x' }] })), 'version');
  assert.equal(marketing.subscribeFailure(error(429, 'x')), 'rate');
  assert.equal(marketing.subscribeFailure(error(500, 'x')), 'server');
  assert.equal(marketing.isRouteMissing(error(404, 'Taklif topilmadi')), false, 'biznes 404 — yo‘l bor');
});

test('[mock] saytdan obuna: qat’iy backend — 400 class-validator, yozildi, allaqachon obuna; yo‘l yo‘q — 404 «Cannot POST»', async () => {
  const backend = createSf14Backend();
  await withBackend(backend, async (load) => {
    const { marketingService } = load('src/services/marketing.service.ts');
    const done = await marketingService.subscribe('+998901234567', CONSENT_VERSION);
    assert.deepEqual(done, { phoneMasked: '****4567', subscribed: true, alreadySubscribed: false });
    assert.equal(backend.consents.get('+998901234567').status, 'GRANTED');
    assert.equal((await marketingService.subscribe('+998901234567', CONSENT_VERSION)).alreadySubscribed, true);
    await assert.rejects(marketingService.subscribe('901234567', 'v0'), (error) => error.status === 400 && error.details.errorCode === 'VALIDATION_ERROR'
      && error.details.details.map((item) => item.field).join() === 'phone,textVersion');
  });
  await withBackend(createSf14Backend({ routes: false }), async (load) => {
    const { marketingService } = load('src/services/marketing.service.ts');
    await assert.rejects(marketingService.subscribe('+998901234567', CONSENT_VERSION), (error) => marketing.subscribeFailure(error) === 'missing');
  });
});

// ── Obunadan chiqish (№26, TC2, TC4) ─────────────────────────────────────────────────────────────────

test('obunadan chiqish havolasi: kalit ko‘rinishi, holatlar (so‘rash, chiqildi, avval chiqqan, havola ishlamadi, xato)', () => {
  assert.equal(marketing.isUnsubscribeToken(UNSUB), true);
  for (const bad of ['', '42', '0.' + 'A'.repeat(32), '42.' + 'A'.repeat(31), '42.' + 'A'.repeat(32) + 'x', '42.' + '+'.repeat(32), '../x']) assert.equal(marketing.isUnsubscribeToken(bad), false, bad);
  assert.equal(marketing.infoState(true), 'ask');
  assert.equal(marketing.infoState(false), 'already');
  assert.equal(marketing.resultState(false), 'done');
  assert.equal(marketing.resultState(true), 'already');
  assert.equal(marketing.unsubscribeFailure(404), 'invalid');
  assert.equal(marketing.unsubscribeFailure(400), 'invalid');
  for (const status of [0, 429, 500, 502, undefined]) assert.equal(marketing.unsubscribeFailure(status), 'failed', String(status));
  assert.equal(marketing.parseUnsubscribeState('chiqildi'), 'done');
  assert.equal(marketing.parseUnsubscribeState(['avval']), 'already');
  assert.equal(marketing.parseUnsubscribeState('toString'), null);
  assert.equal(marketing.UNSUBSCRIBE_TEXTS.askText('****4567'), '****4567 raqamiga aksiya, chegirma va yangi takliflar haqida SMS kelmaydi.');
  assert.equal(marketing.UNSUBSCRIBE_TEXTS.askText(null), 'Bu raqamga aksiya, chegirma va yangi takliflar haqida SMS kelmaydi.');
});

const unsubscribeView = () => load('src/components/marketing/unsubscribe-view.tsx', {
  'next/link': linkMock, '../icons': icons, '@/services/marketing.service': { marketingService: {} },
  '../checkout/order-result': { ResultCard: ({ title, children }) => React.createElement('section', { className: 'result-card' }, React.createElement('h1', null, title), children) },
});

test('TC2 obunadan chiqish sahifasi: so‘rash (tugma, JS siz forma) → «Siz obunadan chiqdingiz», buyurtma SMS lari va qayta obuna yo‘li', () => {
  const { UnsubscribeView, UNSUBSCRIBE_FORM_ACTION } = unsubscribeView();
  const view = (initial, phone = '****4567') => render(React.createElement(UnsubscribeView, { token: UNSUB, initial, phone }));
  let html = view('ask');
  assert.match(html, /<h1>Reklama SMS laridan chiqasizmi\?<\/h1>/);
  assert.match(html, /\*\*\*\*4567 raqamiga aksiya/);
  const form = html.match(/<form [^>]*>/)[0];
  assert.match(form, new RegExp(`action="${UNSUBSCRIBE_FORM_ACTION}"`));
  assert.match(form, /method="post"/);
  assert.ok(html.includes(`name="token" value="${UNSUB}"`));
  assert.match(html, />Obunadan chiqish<\/button>/);
  assert.match(html, /Buyurtmangiz bo‘yicha SMS lar \(tasdiq, trek raqami\) avvalgidek keladi\./);
  html = view('done');
  assert.match(html, /<h1>Siz obunadan chiqdingiz<\/h1>/);
  assert.match(html, /\*\*\*\*4567 raqamiga reklama SMS lari endi yuborilmaydi\./);
  assert.match(html, /Fikringiz o‘zgarsa/);
  assert.match(html, /formadagi «takliflar haqida SMS» belgisini qo‘ying/);
  html = view('already');
  assert.match(html, /<h1>Siz allaqachon obunadan chiqqansiz<\/h1>/);
  html = view('invalid', null);
  assert.match(html, /<h1>Havola ishlamadi<\/h1>/);
  assert.match(html, /Havola noto‘g‘ri yoki eskirgan/);
  assert.doesNotMatch(html, /<form/);
  html = view('failed');
  assert.match(html, /role="alert"/);
  assert.match(html, /Obunadan chiqib bo‘lmadi/);
  assert.match(html, />Obunadan chiqish<\/button>/, 'qayta urinish');
});

async function unsubscribePage(token, query, service) {
  const calls = [];
  const { default: Page } = load('src/app/obunadan-chiqish/[token]/page.tsx', {
    '@/lib/client-headers': { clientHeaders: async () => new Headers({ 'x-forwarded-for': '203.0.113.5' }) },
    '@/services/marketing.service': { marketingService: { unsubscribeInfo: async (value, headers) => { calls.push({ value, ip: headers.get('x-forwarded-for') }); return service(); } } },
    '@/components/marketing/unsubscribe-view': { UnsubscribeView: (props) => React.createElement('div', { 'data-holat': props.initial, 'data-raqam': props.phone ?? '-' }) },
  });
  const html = render(await Page({ params: Promise.resolve({ token }), searchParams: Promise.resolve(query) }));
  return { html, calls };
}

test('TC2 sahifa serverda holatni so‘raydi (mijoz IP si bilan): bor — so‘rash, yo‘q — avval chiqqan; 404 — ishlamadi; tarmoq — tugma', async () => {
  let page = await unsubscribePage(UNSUB, {}, async () => ({ phoneMasked: '****4567', subscribed: true }));
  assert.match(page.html, /data-holat="ask" data-raqam="\*\*\*\*4567"/);
  assert.deepEqual(page.calls, [{ value: UNSUB, ip: '203.0.113.5' }]);
  page = await unsubscribePage(UNSUB, {}, async () => ({ phoneMasked: '****4567', subscribed: false }));
  assert.match(page.html, /data-holat="already"/);
  page = await unsubscribePage(UNSUB, { holat: 'chiqildi' }, async () => ({ phoneMasked: '****4567', subscribed: false }));
  assert.match(page.html, /data-holat="done"/, 'JS siz bosildi');
  page = await unsubscribePage(UNSUB, { holat: 'chiqildi' }, async () => ({ phoneMasked: '****4567', subscribed: true }));
  assert.match(page.html, /data-holat="ask"/, '?holat= bilan aldab bo‘lmaydi — server holati');
  page = await unsubscribePage(UNSUB, {}, async () => { throw new ApiError(404, 'Havola noto‘g‘ri yoki eskirgan'); });
  assert.match(page.html, /data-holat="invalid"/);
  page = await unsubscribePage(UNSUB, {}, async () => { throw new ApiError(0, 'tarmoq', undefined, 'network'); });
  assert.match(page.html, /data-holat="ask" data-raqam="-"/);
  page = await unsubscribePage('buzuq-kalit', {}, async () => { throw new Error('chaqirilmasligi kerak'); });
  assert.match(page.html, /data-holat="invalid"/);
  assert.equal(page.calls.length, 0, 'noto‘g‘ri kalit — so‘rovsiz');
});

test('TC2 JS siz chiqish: forma → BE-108 POST → 303 havola sahifasiga `?holat=` (mijoz IP si o‘tadi)', async () => {
  const sent = [];
  const route = (respond) => load('src/app/api/obuna/chiqish/route.ts', {
    '@/lib/client-headers': { clientHeaders: async (headers) => new Headers({ 'x-forwarded-for': headers.get('x-forwarded-for') }) },
    '@/services/marketing.service': { marketingService: { unsubscribe: async (token, headers) => { sent.push({ token, ip: headers.get('x-forwarded-for') }); return respond(); } } },
  });
  const post = (handler, token = UNSUB) => handler.POST(new Request('http://127.0.0.1:3141/api/obuna/chiqish', { method: 'POST', headers: { 'x-forwarded-for': '203.0.113.9' }, body: new URLSearchParams({ token }) }));
  let response = await post(route(async () => ({ phoneMasked: '****4567', subscribed: false, alreadyUnsubscribed: false })));
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), `/obunadan-chiqish/${UNSUB}?holat=chiqildi`);
  assert.deepEqual(sent[0], { token: UNSUB, ip: '203.0.113.9' });
  response = await post(route(async () => ({ phoneMasked: '****4567', subscribed: false, alreadyUnsubscribed: true })));
  assert.equal(response.headers.get('location'), `/obunadan-chiqish/${UNSUB}?holat=avval`);
  response = await post(route(async () => { throw new ApiError(404, 'x'); }));
  assert.equal(response.headers.get('location'), `/obunadan-chiqish/${UNSUB}?holat=notogri`);
  response = await post(route(async () => { throw new ApiError(429, 'x'); }));
  assert.equal(response.headers.get('location'), `/obunadan-chiqish/${UNSUB}?holat=xato`);
  response = await post(route(async () => { throw new Error('chaqirilmasin'); }), 'buzuq');
  assert.equal(response.headers.get('location'), '/');
});

test('[mock] TC4 obunadan chiqqan raqam: holat REVOKED, takror bosish xavfsiz; formada qayta belgilash — qayta obuna', async () => {
  const backend = createSf14Backend({ consents: { '+998901234567': { status: 'GRANTED', source: 'SITE', textVersion: CONSENT_VERSION } }, tokens: { [UNSUB]: '+998901234567' } });
  await withBackend(backend, async (load) => {
    const { marketingService } = load('src/services/marketing.service.ts');
    assert.deepEqual(await marketingService.unsubscribeInfo(UNSUB), { phoneMasked: '****4567', subscribed: true });
    assert.deepEqual(await marketingService.unsubscribe(UNSUB), { phoneMasked: '****4567', subscribed: false, alreadyUnsubscribed: false });
    assert.equal(backend.consents.get('+998901234567').status, 'REVOKED');
    assert.equal((await marketingService.unsubscribe(UNSUB)).alreadyUnsubscribed, true);
    await assert.rejects(marketingService.unsubscribeInfo(`43.${'B'.repeat(32)}`), (error) => error.status === 404 && marketing.unsubscribeFailure(error.status) === 'invalid');
  });
});

// ── Shaxsiy takroriy taklif (№27, TC1, TC3, TC5) ─────────────────────────────────────────────────────

const offerDto = (extra = {}) => ({ ...sampleOffer(), phoneMasked: '****4567', totalAmount: 189000, ...extra });

test('taklif javobi qat’iy tekshiriladi; yuklash xatolari: yo‘l yo‘q (404 «Cannot GET») — narxsiz izoh, biznes 404, tarmoq', () => {
  const { phone, ...dto } = offerDto();
  assert.ok(phone);
  assert.equal(offers.isRepeatOffer(dto), true);
  for (const broken of [{ ...dto, status: 'NEW' }, { ...dto, offerPrice: '159000' }, { ...dto, offerPrice: 1.5 }, { ...dto, regularPrice: -1 }, { ...dto, product: { id: '4' } }, { ...dto, expiresAt: 'ertaga' }, { ...dto, whereDeliver: 'HOME' }, { ...dto, place: { regionName: 1 } }, null]) {
    assert.equal(offers.isRepeatOffer(broken), false, JSON.stringify(broken)?.slice(0, 60));
  }
  assert.equal(offers.isRepeatOffer({ ...dto, deliveryFee: null, totalAmount: null, place: null }), true);
  assert.deepEqual(offers.offerLoadFailure(new ApiError(404, `Cannot GET /api/v1/storefront/repeat-offers/${OFFER_TOKEN}`)), { kind: 'unavailable' });
  assert.deepEqual(offers.offerLoadFailure(new ApiError(404, 'Taklif topilmadi')), { kind: 'invalid' });
  assert.deepEqual(offers.offerLoadFailure(new ApiError(500, 'x')), { kind: 'error' });
  assert.deepEqual(offers.offerLoadFailure(new ApiError(200, 'x', undefined, 'invalid_response')), { kind: 'error' });
  assert.equal(offers.isOfferToken(OFFER_TOKEN), true);
  for (const bad of ['', 'qisqa', 'a/b'.repeat(8), 'x'.repeat(129)]) assert.equal(offers.isOfferToken(bad), false, bad);
  assert.equal(offers.offerSaving({ regularPrice: 189000, offerPrice: 159000 }), 30000);
  assert.equal(offers.offerSaving({ regularPrice: 159000, offerPrice: 159000 }), null);
});

const offerView = (service = {}) => load('src/components/marketing/offer-view.tsx', {
  'next/link': linkMock, 'next/image': imageMock, '../icons': icons,
  '@/services/repeat-offer.service': { repeatOfferService: service },
});

test('TC1 taklif sahifasi: narx, jami va yetkazish — serverdagi sonlar (o‘zgarmasdan); muddat Toshkent vaqtida; oferta roziligi belgilanmagan', () => {
  const { OfferView } = offerView();
  const html = render(React.createElement(OfferView, { token: OFFER_TOKEN, load: { kind: 'offer', offer: offerDto() } }));
  assert.match(html, /<h1>Fen<\/h1>/);
  assert.match(html, /<p class="offer__regular"><span>Saytdagi narx<\/span><del>189 000 so‘m<\/del><\/p>/);
  assert.match(html, /<p class="offer__price" id="taklif-narx"><span>Siz uchun narx<\/span><b>159 000 so‘m<\/b><\/p>/);
  assert.match(html, /30 000 so‘m arzon/);
  assert.match(html, /Taklif 27\.12\.2026, 18:00 gacha \(Toshkent vaqti\)/);
  assert.match(html, /<span>Yetkazish, markazgacha<\/span><b>30 000 so‘m<\/b>/);
  assert.match(html, /cart-totals__total">Jami 189 000 so‘m</, 'jami — `totalAmount`');
  assert.match(html, /Toshkent shahri, Chilonzor tumani — avvalgi buyurtmadagi manzil/);
  assert.match(html, /Taklif \*\*\*\*4567 raqami uchun\./);
  const box = html.match(/<input id="taklif-rozilik"[^>]*>/)[0];
  assert.doesNotMatch(box, /checked=""/);
  assert.match(html, />Buyurtma berish<\/button>/);
  // Jami server bergan son: sayt qo‘shmaydi (server 190 000 desa — 190 000).
  assert.match(render(React.createElement(OfferView, { token: OFFER_TOKEN, load: { kind: 'offer', offer: offerDto({ totalAmount: 190000 }) } })), /Jami 190 000 so‘m/);
  const unknown = render(React.createElement(OfferView, { token: OFFER_TOKEN, load: { kind: 'offer', offer: offerDto({ deliveryFee: null, totalAmount: null, place: null }) } }));
  assert.match(unknown, /og‘irlikka qarab/);
  assert.match(unknown, /Tovar 159 000 so‘m \+ yetkazish/);
  assert.match(unknown, /Avvalgi buyurtmadagi manzil/);
});

test('taklif holatlari: muddati o‘tgan, tovar tugagan, buyurtma berilgan — narx va tugma yo‘q; noto‘g‘ri havola; server yo‘lni bermaydi; xato', () => {
  const { OfferView } = offerView();
  const view = (load) => render(React.createElement(OfferView, { token: OFFER_TOKEN, load }));
  const closed = { EXPIRED: [/Taklif muddati o‘tgan/, /href="\/product\/4"/], SOLD_OUT: [/Tovar tugagan/, /href="\/katalog"/], ORDERED: [/Bu taklif bo‘yicha buyurtma berilgan/, /href="\/buyurtmalarim"/] };
  for (const [status, [title, link]] of Object.entries(closed)) {
    const html = view({ kind: 'offer', offer: offerDto({ status }) });
    assert.match(html, title, status);
    assert.match(html, link, status);
    assert.doesNotMatch(html, /159 000/, `${status}: taklif narxi chiqmaydi`);
    assert.doesNotMatch(html, /Buyurtma berish/, status);
  }
  let html = view({ kind: 'unavailable' });
  assert.match(html, /<h1>Shaxsiy takliflar hozircha ishlamaydi<\/h1>/);
  assert.match(html, /narx ko‘rsatilmaydi/);
  assert.doesNotMatch(html, /so‘m/, 'soxta narx yo‘q');
  assert.match(html, /href="\/katalog"/);
  html = view({ kind: 'invalid' });
  assert.match(html, /<h1>Taklif topilmadi<\/h1>/);
  html = view({ kind: 'error' });
  assert.match(html, /role="alert"/);
  assert.match(html, new RegExp(`href="/taklif/${OFFER_TOKEN}" class="[^"]*">Qayta urinish`));
});

test('taklif buyurtmasi xatolari: 409 holatni almashtiradi, yo‘l yo‘q, biznes 404, 429, qolgani', () => {
  const error = (status, message, details) => new ApiError(status, message, details);
  assert.deepEqual(offers.offerOrderFailure(error(409, 'x', { errorCode: 'OFFER_EXPIRED' })), { kind: 'status', status: 'EXPIRED' });
  assert.deepEqual(offers.offerOrderFailure(error(409, 'x', { errorCode: 'OFFER_SOLD_OUT' })), { kind: 'status', status: 'SOLD_OUT' });
  assert.deepEqual(offers.offerOrderFailure(error(409, 'x', { errorCode: 'OFFER_ALREADY_ORDERED' })), { kind: 'status', status: 'ORDERED' });
  assert.deepEqual(offers.offerOrderFailure(error(409, 'x', { errorCode: 'BOSHQA' })), { kind: 'server' });
  assert.deepEqual(offers.offerOrderFailure(error(404, `Cannot POST /api/v1/storefront/repeat-offers/${OFFER_TOKEN}/order`)), { kind: 'unavailable' });
  assert.deepEqual(offers.offerOrderFailure(error(404, 'Taklif topilmadi')), { kind: 'invalid' });
  assert.deepEqual(offers.offerOrderFailure(error(429, 'x')), { kind: 'rate' });
  assert.deepEqual(offers.offerOrderFailure(new Error('x')), { kind: 'server' });
});

const pre = (html) => JSON.parse(html.match(/<pre>(.*)<\/pre>/)[1].replace(/&quot;/g, '"'));

test('[mock] TC1 havola → server javobi → sahifa: narx backenddagi bilan bir xil; yo‘l yo‘q bo‘lsa — narxsiz holat', async () => {
  const backend = createSf14Backend({ offers: { [OFFER_TOKEN]: sampleOffer() } });
  await withBackend(backend, async (load) => {
    const { default: Page } = load('src/app/taklif/[token]/page.tsx', {
      '@/lib/client-headers': { clientHeaders: async () => new Headers() },
      '@/components/marketing/offer-view': { OfferView: ({ load: state }) => React.createElement('pre', null, JSON.stringify(state)) },
    });
    const state = pre(render(await Page({ params: Promise.resolve({ token: OFFER_TOKEN }) })));
    assert.equal(state.kind, 'offer');
    const server = backend.handle('GET', `/storefront/repeat-offers/${OFFER_TOKEN}`).body.data;
    assert.equal(state.offer.offerPrice, server.offerPrice);
    assert.equal(state.offer.totalAmount, server.totalAmount);
    assert.equal(state.offer.regularPrice, server.regularPrice);
    assert.equal(state.offer.phoneMasked, '****4567');
    const missing = pre(render(await Page({ params: Promise.resolve({ token: 'yoq-taklif-kaliti-123' }) })));
    assert.deepEqual(missing, { kind: 'invalid' });
  });
  await withBackend(createSf14Backend({ routes: false }), async (load) => {
    const { default: Page } = load('src/app/taklif/[token]/page.tsx', {
      '@/lib/client-headers': { clientHeaders: async () => new Headers() },
      '@/components/marketing/offer-view': { OfferView: ({ load: state }) => React.createElement('pre', null, state.kind) },
    });
    assert.match(render(await Page({ params: Promise.resolve({ token: OFFER_TOKEN }) })), /<main class="result-page offer-page"><pre>unavailable<\/pre><\/main>/);
  });
});

test('[mock] TC5 taklif sahifasidan buyurtma → lid navbatda, manba REPEAT («takroriy»), qurilma belgisi proksida; 409 va 400', async () => {
  const backend = createSf14Backend({ offers: { [OFFER_TOKEN]: sampleOffer(), expired: sampleOffer({ status: 'EXPIRED' }) } });
  await withBackend(backend, async (load) => {
    const nextServer = { NextResponse: { json: (body, init) => Response.json(body, init) } };
    const { proxyBackend } = load('src/lib/backend-proxy.ts', { 'next/server': nextServer });
    const DEVICE = 'Qm9vZ2xlLWJlbGdpXzEy';
    const call = (apiPath, body) => proxyBackend({ url: `http://127.0.0.1:3141/api/backend${apiPath}`, method: 'POST', headers: new Headers({ cookie: `elchi_did=${DEVICE}`, 'x-requested-with': 'XMLHttpRequest' }), text: async () => body, nextUrl: { searchParams: new URLSearchParams() } }, apiPath);
    let response = await call(`/storefront/repeat-offers/${OFFER_TOKEN}/order`, JSON.stringify({ consentVersion: '2026-12-03' }));
    assert.equal(response.status, 201);
    const created = (await response.json()).data;
    assert.deepEqual(created, { leadId: '7051', confirmMode: 'CALL', source: 'REPEAT', merged: false });
    assert.equal(backend.leads.length, 1);
    assert.deepEqual(backend.leads[0], { id: '7051', phone: '+998901234567', productId: '4', quantity: 1, unitPrice: 159000, source: 'REPEAT', status: 'NEW', confirmMode: 'CALL', deviceId: DEVICE, consentVersion: '2026-12-03' });
    assert.equal(offers.isRepeatOfferOrdered(created), true);
    response = await call(`/storefront/repeat-offers/${OFFER_TOKEN}/order`, JSON.stringify({ consentVersion: '2026-12-03' }));
    assert.equal(response.status, 409, 'bitta taklif — bitta buyurtma');
    assert.deepEqual(offers.offerOrderFailure(new ApiError(409, 'x', await response.json())), { kind: 'status', status: 'ORDERED' });
    response = await call('/storefront/repeat-offers/expired/order', JSON.stringify({ consentVersion: '2026-12-03' }));
    assert.equal((await response.json()).errorCode, 'OFFER_EXPIRED');
    response = await call(`/storefront/repeat-offers/${OFFER_TOKEN}/order`, JSON.stringify({ quantity: 2 }));
    const invalid = await response.json();
    assert.equal(response.status, 400);
    assert.deepEqual([...new Set(invalid.details.map((item) => item.field))], ['quantity', 'consentVersion'], 'ortiqcha maydon va majburiy versiya');
    assert.ok(invalid.details.some((item) => item.error === 'property quantity should not exist'));
    assert.ok(invalid.details.some((item) => item.error === 'consentVersion should not be empty'));
    // Sahifa xizmati ham shu yo‘lni chaqiradi.
    const service = load('src/services/repeat-offer.service.ts');
    await assert.rejects(service.repeatOfferService.order(OFFER_TOKEN, { consentVersion: '2026-12-03' }), (error) => error.status === 409);
  });
  assert.match(read('src/components/marketing/offer-view.tsx'), /repeatOfferService\.order\(token, \{ consentVersion: LEGAL_VERSION \}\)/);
});

// ── Umumiy: proksi, sarlavha, indeks, matnlar, kontrakt ──────────────────────────────────────────────

test('proksi ro‘yxati: obunadan chiqish POST, [taklif] obuna va taklif buyurtmasi; holat va taklif — faqat serverda', async () => {
  const forwarded = [];
  const nextServer = { NextResponse: { json: (body, init) => Response.json(body, init) } };
  const route = load('src/app/api/backend/[...path]/route.ts', {
    'next/server': nextServer,
    '@/lib/backend-proxy': { proxyBackend: async (_request, apiPath) => { forwarded.push(apiPath); return new Response(null, { status: 204 }); } },
  });
  const call = (method, ...segments) => route[method]({ method }, { params: Promise.resolve({ path: segments }) });
  assert.equal((await call('POST', 'marketing-consent', 'unsubscribe', UNSUB)).status, 204);
  assert.equal((await call('GET', 'marketing-consent', 'unsubscribe', UNSUB)).status, 405, 'holat — SSR');
  assert.equal((await call('POST', 'marketing-consent', 'subscribe')).status, 204);
  assert.equal((await call('POST', 'storefront', 'repeat-offers', OFFER_TOKEN, 'order')).status, 204);
  assert.equal((await call('GET', 'storefront', 'repeat-offers', OFFER_TOKEN)).status, 404, 'taklif — SSR');
  assert.equal((await call('GET', 'marketing-consent')).status, 404, 'matn — SSR');
  assert.deepEqual(forwarded, [`/marketing-consent/unsubscribe/${UNSUB}`, '/marketing-consent/subscribe', `/storefront/repeat-offers/${OFFER_TOKEN}/order`]);
});

test('sarlavha, savat paneli, indeks: havola sahifalari chiziqli va chipsiz, savat paneli yo‘q, robots/noindex/no-referrer', () => {
  const { isSmsLinkPath, headerLined } = load('src/components/header/index.tsx', {
    'next/link': linkMock, 'next/navigation': { usePathname: () => '/' }, '@/providers/cart-provider': { useCart: () => ({ quantity: 0 }) },
    './catalog-menu': { CatalogMenu: () => null }, './header-search': { HeaderSearch: () => null }, './brand': { Logo: () => null }, './header-override': { useHeaderOverride: () => null },
  });
  for (const pathname of [`/obunadan-chiqish/${UNSUB}`, `/taklif/${OFFER_TOKEN}`]) {
    assert.equal(isSmsLinkPath(pathname), true, pathname);
    assert.equal(headerLined(pathname), true, pathname);
  }
  assert.equal(headerLined('/obuna'), true);
  assert.equal(isSmsLinkPath('/obuna'), false);
  assert.match(read('src/components/header/index.tsx'), /!pathname\.startsWith\("\/buyurtma\/tasdiq\/"\) && !isSmsLinkPath\(pathname\)/);
  assert.match(read('src/components/cart-bar.tsx'), /pathname\.startsWith\("\/taklif\/"\) \|\| pathname\.startsWith\("\/obunadan-chiqish\/"\)/);
  const robots = read('src/app/robots.ts');
  for (const route of ['/obunadan-chiqish/', '/taklif/']) assert.ok(robots.includes(`"${route}"`), route);
  for (const page of ['src/app/obunadan-chiqish/[token]/page.tsx', 'src/app/taklif/[token]/page.tsx']) assert.match(read(page), /robots: privateRobots, referrer: "no-referrer"/, page);
  assert.doesNotMatch(read('src/app/obuna/page.tsx'), /privateRobots/, '/obuna — ochiq sahifa');
});

test('foydalanuvchi matnlarida ichki belgilar yo‘q; taklif yo‘llari ro‘yxatda va hujjatda', () => {
  for (const text of [...allTexts(marketing.UNSUBSCRIBE_TEXTS), ...allTexts(marketing.SUBSCRIBE_TEXTS), ...allTexts(marketing.MARKETING_FORM_TEXTS), ...allTexts(offers.OFFER_TEXTS)]) {
    assert.doesNotMatch(text, MARKERS, text);
  }
  const pending = JSON.parse(read('contract/pending-endpoints.json')).endpoints.map((item) => item.operation);
  for (const operation of ['GET /api/v1/storefront/repeat-offers/{}', 'POST /api/v1/storefront/repeat-offers/{}/order', 'POST /api/v1/marketing-consent/subscribe']) assert.ok(pending.includes(operation), operation);
  const doc = read('docs/api-taklif/sf-14-takroriy-taklif-obuna.md');
  for (const word of ['RepeatOfferDto', 'LeadSource.REPEAT', 'OFFER_EXPIRED', '/marketing-consent/subscribe', 'MARKETING_UNSUBSCRIBE_URL=https://<sayt>/obunadan-chiqish', 'Ochiq savol']) assert.ok(doc.includes(word), word);
});

test('TC3 360 px (CSS): SF-14 bo‘limida media so‘rovidan tashqari keng o‘lcham yo‘q; ikki ustun faqat 768/1024 px dan', () => {
  const css = read('src/app/globals.css');
  const section = css.slice(css.indexOf('/* ── SF-14:'), css.indexOf('/* Chop etish: faqat hujjat matni. */'));
  assert.ok(section.length > 1000, 'bo‘lim topildi');
  const base = section.slice(0, section.indexOf('@media'));
  for (const [rule] of base.matchAll(/[^{}]+\{[^}]*\}/g)) {
    for (const [, value] of rule.matchAll(/(?:^|[;{\s])(?:min-width|width|flex-basis|grid-template-columns)\s*:\s*([^;}]+)/g)) {
      for (const [, px] of value.matchAll(/(\d+)px/g)) assert.ok(Number(px) <= 328, `${rule.trim().split('{')[0].trim()}: ${value.trim()}`);
    }
  }
  assert.match(base, /\.offer \{ display: flex; flex-direction: column;/, 'telefonda bitta ustun');
  assert.match(base, /\.offer__price b \{[^}]*white-space: nowrap/, 'narx bo‘linmaydi');
  assert.match(base, /\.offer__main h1 \{[^}]*overflow-wrap: anywhere/, 'uzun nom sig‘adi');
  assert.match(section, /@media \(min-width: 768px\) \{[^@]*\.offer \{ display: grid; grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\)/);
  assert.match(section, /@media \(min-width: 1024px\) \{[^@]*\.offer \{ grid-template-columns: minmax\(0, 1fr\) 440px/);
});
