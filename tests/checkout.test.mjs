import assert from 'node:assert/strict';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTypeScript } from './load-typescript.mjs';

const form = loadTypeScript('src/lib/checkout-form.ts');
const filled = { name: 'Aziza', phone: '901234567', region: '1703', district: '1703202', address: 'Turkiston ko‘chasi, 27-uy', consent: true };

test('SF-05 rasmiylashtirish tekshiruvi: hamma maydon majburiy, tuman — viloyat tanlangach (rasm-1, rasm-2, rasm-12)', () => {
  assert.deepEqual(form.validateCheckout(filled), {});
  const empty = form.validateCheckout({ name: ' ', phone: '90123', region: '', district: '', address: '', consent: false });
  assert.deepEqual(Object.keys(empty), ['name', 'phone', 'region', 'address', 'consent'], 'yopiq tuman maydonida xato yo‘q');
  assert.equal(empty.phone, form.CHECKOUT_ERRORS.phone);
  assert.match(empty.phone, /^Raqamni to.liq kiriting: 9 ta raqam/);
  assert.match(empty.consent, /^Davom etish uchun rozilik belgisini qo.ying$/);
  assert.deepEqual(form.validateCheckout({ ...filled, district: '' }), { district: form.CHECKOUT_ERRORS.district });
  assert.equal(form.clipName('a'.repeat(140)).length, 100);
  assert.equal(form.clipAddress('b'.repeat(300)).length, 255);
});

test('SF-05 backend xatolari forma maydonlariga: 400 details, operator kodi (rasm-7), 409 tovar nomi (rasm-10)', () => {
  const body = { statusCode: 400, errorCode: 'VALIDATION_ERROR', details: [{ field: 'addressLine', error: 'too long' }, { field: 'districtSoato', error: 'bad' }] };
  assert.deepEqual(form.serverFieldErrors(body), { address: 'Ko‘cha va uyni kiriting', district: 'Tuman yoki shaharni tanlang' });
  assert.deepEqual(form.serverFieldErrors({ details: [{ field: 'phone', error: 'phone operator code is not allowed' }] }), { phone: 'Bu raqam O‘zbekiston mobil operatoriga tegishli emas' });
  assert.deepEqual(form.serverFieldErrors({ statusCode: 400 }, 'phone must be a valid Uzbekistan mobile operator number'), { phone: 'Bu raqam O‘zbekiston mobil operatoriga tegishli emas' });
  assert.equal(form.serverFieldErrors({ details: [{ field: 'consentVersion', error: 'x' }] }), null, 'taniqsiz maydon — umumiy xato');
  assert.equal(form.serverFieldErrors({ statusCode: 400 }, 'Savat bo‘sh'), null);
  assert.equal(form.unavailableName('Mahsulot saytda sotuvda emas: Elektr choynak'), 'Elektr choynak');
  assert.equal(form.unavailableName('Mahsulot saytda sotuvda emas: 42'), null);
  assert.match(form.CHECKOUT_TEXTS.unavailable('Elektr choynak'), /^«Elektr choynak» hozir sotuvda emas\./);
});

const { cartSummary } = loadTypeScript('src/lib/cart-view.ts');
const product = (id, extra = {}) => ({ id: String(id), name: `Tovar ${id}`, price: 1000 * id, image: '/placeholder-product.svg', images: [], category: 'Uy', description: '', attributes: [], isBad: false, inStock: true, deliveryToCenter: 30000, deliveryToAddress: 50000, ...extra });
const line = (id, productId, unitPrice, quantity = 1, name = `Tovar ${productId}`) => ({ id: String(id), productId: String(productId), name, image: '/a.png', unitPrice, quantity, lineTotal: unitPrice * quantity });
const ok = (item) => ({ status: 'ok', product: item });
const regions = [{ satoCode: '1703', name: 'Andijon viloyati', districts: [{ satoCode: '1703202', name: 'Asaka tumani' }] }];
const baseCart = { items: [], quantity: 0, subtotal: 0, ready: true, loading: false, loadFailed: false, lineError: null, inlineErrors: () => () => {}, refresh: async () => {}, flush: async () => {}, tryAdd: async () => ({ ok: true }), update: async () => {}, remove: async () => true };

const render = ({ cart = {}, products = {}, regionTree = regions, mode = 'markaz' } = {}) => {
  const value = { ...baseCart, ...cart };
  const { CheckoutView } = loadTypeScript('src/components/checkout/checkout-view.tsx', {
    'next/navigation': { useRouter: () => ({ push() {}, replace() {}, refresh() {}, back() {} }) },
    'next/image': { __esModule: true, default: ({ alt }) => React.createElement('img', { alt }) },
    'next/link': { __esModule: true, default: ({ href, children, className, target }) => React.createElement('a', { href, className, target }, children) },
    '@/providers/cart-provider': { useCart: () => value, useCartActions: () => value },
    '../cart/use-line-products': { useCartSummary: (items, pool, parcel) => ({ summary: cartSummary(items, products, parcel), pending: false }) },
    '@/services/site-order.service': { orderService: { create: async () => ({ leadId: '1', confirmMode: 'CALL' }) } },
  });
  return renderToStaticMarkup(React.createElement(CheckoutView, { pool: [], regions: regionTree, initialMode: mode }));
};

const items = [line(1, 4, 159000, 1, 'Fen'), line(2, 2, 170000, 1, 'Aqlli soat')];
const products = { 4: ok(product(4, { name: 'Fen', price: 159000 })), 2: ok(product(2, { name: 'Aqlli soat', price: 170000 })) };

test('SF-05 rasmiylashtirish sahifasi: forma, yetkazish, tasdiqlash usuli, rozilik va hisob (sf-sayt-rasmiylashtirish)', () => {
  const html = render({ cart: { items, quantity: 2 }, products });
  for (const id of ['ism', 'telefon', 'viloyat', 'tuman', 'manzil', 'rozilik']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(html, /<h1>Buyurtma<\/h1>/);
  assert.match(html, /role="heading" aria-level="1">Buyurtma</);
  assert.match(html, /Ism, raqam va manzilingizni qoldiring/);
  assert.match(html, /<option value="1703">Andijon viloyati<\/option>/);
  assert.match(html, /id="tuman"[^>]*disabled=""|disabled=""[^>]*id="tuman"/, 'tuman viloyatgacha yopiq');
  assert.match(html, /Avval viloyatni tanlang/);
  assert.match(html, /Markazgacha<\/span><b>30 000 so‘m<\/b>/);
  assert.match(html, /Eshikkacha<\/span><b>50 000 so‘m<\/b>/);
  assert.match(html, /checked="" value="CALL"/, '«Qo‘ng‘iroq qiling» — standart');
  assert.match(html, /Qo‘ng‘iroqsiz, SMS orqali tasdiqlayman/);
  assert.match(html, /href="\/oferta" target="_blank">Ommaviy oferta/);
  assert.match(html, /2 ta tovar<span class="checkout-strip__dot"> · <\/span><b>329 000 so‘m/);
  assert.match(html, /Fen, Aqlli soat/);
  assert.match(html, /Tovarlar, 2 ta<\/span><b>329 000 so‘m/);
  assert.match(html, /Yetkazish, markazgacha<\/span><b>30 000 so‘m/);
  assert.match(html, /Jami 359 000 so‘m/);
  assert.match(html, /Eshikkacha bo‘lsa — 379 000 so‘m/);
  assert.match(html, /type="submit"[^>]*>Buyurtma berish</);
  assert.match(html, /Ariza — bu hali to‘lov emas\. Operator karta raqami yoki SMS kodni so‘ramaydi\./);
  assert.match(html, /name="website"[^>]*tabindex="-1"|tabindex="-1"[^>]*name="website"/, 'bot tuzog‘i klaviaturadan chetda');
  assert.doesNotMatch(html, /\[taklif\]|role="alert"/);
});

test('SF-05 «Eshikkacha» mahsulot sahifasidan: Jami eshikkacha, muqobili markazgacha (rasm-6)', () => {
  const html = render({ cart: { items, quantity: 2 }, products, mode: 'eshik' });
  assert.match(html, /checked="" value="eshik"/);
  assert.match(html, /Yetkazish, eshikkacha<\/span><b>50 000 so‘m/);
  assert.match(html, /Jami 379 000 so‘m/);
  assert.match(html, /Markazgacha bo‘lsa — 359 000 so‘m/);
});

test('QA 12-16: og‘ir posilka — rasmiylashtirish savat javobidagi backend hisobini oladi (BE-131, 2×2 kg → 34 000 / 54 000)', () => {
  const heavy = [line(1, 2, 170000, 2, 'Aqlli soat')];
  const parcel = { delivery: { center: 34000, address: 54000 }, weightGrams: 4000, grandTotal: { whereDeliver: 'CENTER', goods: 340000, amount: 374000 } };
  let html = render({ cart: { items: heavy, quantity: 2, parcel }, products });
  assert.match(html, /Markazgacha<\/span><b>34 000 so‘m<\/b>/);
  assert.match(html, /Eshikkacha<\/span><b>54 000 so‘m<\/b>/);
  assert.match(html, /Tovarlar, 2 ta<\/span><b>340 000 so‘m/);
  assert.match(html, /Yetkazish, markazgacha<\/span><b>34 000 so‘m/);
  assert.match(html, /Jami 374 000 so‘m/);
  assert.match(html, /Eshikkacha bo‘lsa — 394 000 so‘m/);
  html = render({ cart: { items: heavy, quantity: 2, parcel }, products, mode: 'eshik' });
  assert.match(html, /Jami 394 000 so‘m/);
  assert.match(html, /Markazgacha bo‘lsa — 374 000 so‘m/);

  // Backend hisobi bo‘lmasa (katalog javob bermadi) — avvalgidek qatordagi narx.
  html = render({ cart: { items: heavy, quantity: 2, parcel: null }, products });
  assert.match(html, /Jami 370 000 so‘m/);
});

test('SF-05 rasmiylashtirish holatlari: sotuvdan chiqqan tovar (rasm-10), bo‘sh savat (rasm-11), ro‘yxat yuklanmadi (rasm-4)', () => {
  let html = render({ cart: { items: [...items, line(3, 5, 129000, 1, 'Termos')], quantity: 3 }, products: { ...products, 5: ok(product(5, { name: 'Termos', inStock: false })) } });
  assert.match(html, /role="alert"[^>]*>.*«Termos» hozir sotuvda emas\. Uni savatdan olib tashlang — qolganiga buyurtma berasiz\./s);
  assert.match(html, /href="\/cart"[^>]*>Savatga qaytish/);
  assert.doesNotMatch(html, /type="submit"/, 'ariza yuborilmaydi');
  assert.match(html, /Tovarlar, 2 ta/, '«Vaqtincha yo‘q» hisobga kirmaydi');

  html = render();
  assert.match(html, /Savat bo‘sh.*Buyurtma uchun avval tovar qo‘shing\..*href="\/katalog"[^>]*>Katalogni ochish/s);
  assert.doesNotMatch(html, /id="ism"/);

  html = render({ cart: { ready: false } });
  assert.match(html, /Savat yuklanmoqda…/);

  html = render({ cart: { items, quantity: 2 }, products, regionTree: null });
  assert.match(html, /Ro‘yxatni yuklab bo‘lmadi\. Internetni tekshirib, qayta urinib ko‘ring\./);
  assert.match(html, /Qayta urinish/);
  assert.match(html, /id="viloyat"[^>]*disabled=""|disabled=""[^>]*id="viloyat"/);
});

test('SF-05 «Buyurtma berish» → /buyurtma; proksi faqat mehmon buyurtmasi va tasdiqlash yo‘llarini ochadi', async () => {
  const forwarded = [];
  const { POST, GET } = loadTypeScript('src/app/api/backend/[...path]/route.ts', {
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
    '@/lib/backend-proxy': { proxyBackend: async (_request, path) => { forwarded.push(path); return new Response(null, { status: 204 }); } },
  });
  const call = (handler, method, ...path) => handler({ method }, { params: Promise.resolve({ path }) });
  assert.equal((await call(POST, 'POST', 'storefront', 'orders')).status, 204);
  assert.equal((await call(POST, 'POST', 'storefront', 'orders', 'confirm')).status, 204);
  assert.equal((await call(GET, 'GET', 'storefront', 'orders')).status, 405);
  assert.equal((await call(POST, 'POST', 'orders')).status, 404);
  assert.deepEqual(forwarded, ['/storefront/orders', '/storefront/orders/confirm']);
});
