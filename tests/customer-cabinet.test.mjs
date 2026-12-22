import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTypeScript } from './load-typescript.mjs';

const read = (file) => fs.readFileSync(path.resolve(import.meta.dirname, '..', file), 'utf8');
const b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const jwt = (payload) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}.c2lnbmF0dXJl`;
const NOW = Date.parse('2026-12-23T10:00:00Z');
const TOKEN = jwt({ sub: '+998901234567', aud: 'customer-cabinet', exp: NOW / 1000 + 3600 });

const session = loadTypeScript('src/lib/customer-session.ts');
const auth = loadTypeScript('src/lib/customer-auth.ts');
const cache = new Map();
const orders = loadTypeScript('src/lib/customer-orders.ts', {}, cache);
const { ApiError } = loadTypeScript('src/lib/api.ts', {}, cache);

test('sessiya cookie’si: HttpOnly, SameSite=Lax, https da Secure; muddati token muddatidan 30 s kam, 1 soatdan oshmaydi', () => {
  assert.equal(session.CUSTOMER_COOKIE, 'elchi_mijoz');
  assert.equal(session.readCustomerToken(TOKEN), TOKEN);
  for (const bad of ['', 'abc', 'a.b', 'a.b.c.d', `${TOKEN};x`, 'x'.repeat(5000), null, undefined]) assert.equal(session.readCustomerToken(bad), null, String(bad).slice(0, 20));
  assert.equal(session.tokenPhone(TOKEN), '+998901234567');
  assert.equal(session.tokenPhone(jwt({ sub: '42' })), null, 'telefon bo‘lmagan sub ko‘rsatilmaydi');
  assert.equal(session.tokenPhone('a.!!!.c'), null);

  assert.equal(session.sessionMaxAge(TOKEN, 3600, NOW), 3570);
  assert.equal(session.sessionMaxAge(TOKEN, 600, NOW), 570, 'backend expiresIn kichik — o‘sha');
  assert.equal(session.sessionMaxAge(jwt({ sub: '+998901234567', exp: NOW / 1000 + 120 }), 3600, NOW), 90, 'tokendagi exp kichik — o‘sha');
  assert.equal(session.sessionMaxAge(jwt({ sub: '+998901234567', exp: NOW / 1000 - 5 }), 3600, NOW), 3570, 'soatlar farqi: exp o‘tgan ko‘rinsa expiresIn');
  assert.equal(session.sessionMaxAge(TOKEN, 86400, NOW), 3570, '1 soatdan oshmaydi');
  assert.equal(session.sessionMaxAge(TOKEN, 10, NOW), 0);

  assert.equal(session.customerCookie(TOKEN, 3570, false), `elchi_mijoz=${TOKEN}; Path=/; Max-Age=3570; HttpOnly; SameSite=Lax`);
  assert.equal(session.customerCookie(TOKEN, 3570.9, true), `elchi_mijoz=${TOKEN}; Path=/; Max-Age=3570; HttpOnly; SameSite=Lax; Secure`);
  assert.equal(session.clearCustomerCookie(true), 'elchi_mijoz=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax; Secure');
  assert.equal(session.isSecureRequest('https://elchi.uz/x', null), true);
  assert.equal(session.isSecureRequest('http://127.0.0.1:3001/x', 'https'), true);
  assert.equal(session.isSecureRequest('http://127.0.0.1:3001/x', null), false);

  const header = `elchi_did=abc.def; elchi_mijoz=${TOKEN}; theme=1`;
  assert.equal(session.customerTokenFromCookieHeader(header), TOKEN);
  assert.equal(session.customerTokenFromCookieHeader('elchi_mijoz=buzuq'), null);
  assert.equal(session.customerTokenFromCookieHeader(null), null);
  assert.equal(session.withoutCustomerCookie(header), 'elchi_did=abc.def; theme=1');
  assert.equal(session.withoutCustomerCookie(`elchi_mijoz=${TOKEN}`), null);
});

test('kirish: backend xatolari → holat va matn (kod noto‘g‘ri + qolgan urinish, muddati o‘tgan, blok, chegara, operator)', () => {
  const { loginFailure: fail } = auth;
  assert.deepEqual(fail(400, { errorCode: 'OTP_INVALID', attemptsLeft: 2 }), { kind: 'invalid', attemptsLeft: 2 });
  assert.deepEqual(fail(400, { errorCode: 'OTP_INVALID' }), { kind: 'invalid', attemptsLeft: null });
  assert.deepEqual(fail(410, { errorCode: 'OTP_EXPIRED' }), { kind: 'expired' });
  assert.deepEqual(fail(423, { errorCode: 'OTP_BLOCKED', retryAfterSeconds: 897 }), { kind: 'blocked', retryAfter: 897 });
  assert.deepEqual(fail(423, {}), { kind: 'blocked', retryAfter: 900 }, 'soniya kelmasa — 15 daqiqa');
  assert.deepEqual(fail(429, { errorCode: 'RATE_LIMITED', retryAfterSeconds: 41 }), { kind: 'rate', retryAfter: 41 });
  assert.deepEqual(fail(429, null), { kind: 'rate', retryAfter: null });
  assert.deepEqual(fail(400, { errorCode: 'PHONE_OPERATOR_INVALID' }), { kind: 'operator' });
  assert.deepEqual(fail(400, { details: [{ field: 'code' }] }), { kind: 'code' });
  assert.deepEqual(fail(400, { details: [{ field: 'phone' }] }), { kind: 'phone' });
  assert.deepEqual(fail(0, null), { kind: 'network' });
  assert.deepEqual(fail(500, {}), { kind: 'server' });

  assert.equal(auth.invalidCodeText(2), 'Kod noto‘g‘ri. Yana 2 ta urinish qoldi.');
  assert.equal(auth.invalidCodeText(1), 'Kod noto‘g‘ri. Yana 1 ta urinish qoldi.');
  assert.equal(auth.invalidCodeText(null), 'Kod noto‘g‘ri.');
  assert.match(auth.rateText(41), /0:41 dan keyin yangisini so‘rang/);
  assert.match(auth.LOGIN_TEXTS.blockedText(auth.formatWait(900)), /15:00 dan keyin/);
  assert.equal(auth.formatWait(75), '1:15');
  assert.equal(auth.formatWait(-3), '0:00');
  assert.equal(auth.cleanCode(' 12-34 56 7'), '123456');
  assert.equal(auth.isFullCode('123456'), true);
  assert.equal(auth.isFullCode('12345'), false);
  assert.equal(auth.LOGIN_TEXTS.noSmsSteps('+998901234567').length, 4);
  assert.match(auth.LOGIN_TEXTS.codeSent('+998901234567'), /^\+998 90 123 45 67 raqamiga 6 xonali kod/);
});

test('kirishdan keyin faqat kabinet sahifasiga qaytadi (ochiq yo‘naltirish yo‘q); sabab matni', () => {
  for (const ok of ['/buyurtmalarim', '/buyurtmalarim/17', '/buyurtmalarim?sahifa=3', '/profil']) assert.equal(auth.safeNext(ok), ok);
  for (const bad of ['//evil.uz', 'https://evil.uz', '/buyurtmalarim/abc', '/buyurtmalarim/1/../../x', '/cart', '/kirish', '', null, ['/profil', '/x']]) {
    assert.equal(auth.safeNext(bad), Array.isArray(bad) ? '/profil' : '/buyurtmalarim', String(bad));
  }
  assert.equal(auth.loginHref('/buyurtmalarim'), '/kirish');
  assert.equal(auth.loginHref('/buyurtmalarim/17', 'muddat'), '/kirish?keyin=%2Fbuyurtmalarim%2F17&sabab=muddat');
  assert.equal(auth.parseReason('muddat'), 'muddat');
  assert.equal(auth.parseReason('toString'), null);
  assert.equal(auth.parseReason(undefined), null);
  assert.match(auth.LOGIN_REASONS.muddat, /^Kirish muddati tugadi/);
});

const order = (extra = {}) => ({
  id: '7001', orderNumber: 'L-1284', createdAt: '2026-12-20T09:12:00.000Z', status: 'DELIVERED',
  items: [{ productId: '4', name: 'Fen', quantity: 1, unitPrice: 159000, lineTotal: 159000 }, { productId: '2', name: 'Aqlli soat', quantity: 2, unitPrice: 170000, lineTotal: 340000 }],
  itemsAmount: 499000, deliveryFee: 30000, totalAmount: 529000, parcels: [{ trackingNumber: '900050', trackingUrl: 'https://elchi.uz/t/900050' }], ...extra,
});

test('holatlar: hamma BE-107 holati nomlangan, faol/yakunlangan, «Qayta buyurtma» faqat yakunlanganda', () => {
  const all = ['PENDING', 'CONFIRMED', 'PREPARING', 'IN_TRANSIT', 'DELIVERED', 'RETURN_REQUESTED', 'RETURNED', 'CANCELLED', 'NO_CONTACT'];
  assert.deepEqual(Object.keys(orders.ORDER_STATUS).sort(), [...all].sort());
  const active = all.filter((status) => orders.statusView(status).active);
  assert.deepEqual(active, ['PENDING', 'CONFIRMED', 'PREPARING', 'IN_TRANSIT', 'RETURN_REQUESTED']);
  for (const status of all) {
    const view = orders.statusView(status);
    assert.ok(view.label && view.text, status);
    assert.doesNotMatch(`${view.label} ${view.text}`, /\b(BE|SF|EQ|TZ)-?\d|\[taklif\]/, status);
    assert.equal(orders.canRepeat(order({ status })), !view.active, status);
  }
  assert.equal(orders.statusView('YANGI_HOLAT').label, 'Holat noma’lum', 'yangi holat sahifani yiqitmaydi');
  assert.equal(orders.canRepeat(order({ items: [] })), false);
  assert.match(orders.statusView('PENDING').text, /09:00–21:00/);
});

test('holatlar chizig‘i: bajarilgan, «hozir», keyingi; yakuniy holatlar chip bilan', () => {
  const states = (status, orderNumber = 'L-1') => orders.orderSteps({ status, orderNumber }).steps.map((step) => step.state[0]).join('');
  assert.equal(states('PENDING', null), 'cnnnn');
  assert.equal(states('CONFIRMED'), 'dcnnn');
  assert.equal(states('IN_TRANSIT'), 'dddcn');
  assert.equal(states('DELIVERED'), 'ddddd');
  assert.equal(orders.orderSteps({ status: 'DELIVERED', orderNumber: 'L-1' }).end, null);
  assert.equal(states('CANCELLED', null), 'dnnnn');
  assert.equal(states('CANCELLED'), 'ddnnn');
  assert.equal(states('RETURNED'), 'ddddn');
  assert.equal(states('RETURN_REQUESTED'), 'ddddd');
  assert.deepEqual(orders.orderSteps({ status: 'NO_CONTACT', orderNumber: null }).end, { label: 'Aloqa bo‘lmadi', tone: 'xato' });
  assert.deepEqual([...orders.ORDER_STEPS], ['Qabul qilindi', 'Tasdiqlandi', 'Yig‘ilmoqda', 'Yo‘lda', 'Yetkazildi']);
});

test('karta matnlari: sarlavha, tovarlar qatori, jami (buyurtma narxi nusxasi), trek havolasi, sahifa va id', () => {
  assert.equal(orders.orderTitle(order()), 'Buyurtma L-1284');
  assert.equal(orders.orderTitle(order({ orderNumber: null })), 'Ariza 7001');
  assert.equal(orders.itemsLine(order().items), 'Fen · Aqlli soat, 2 ta');
  assert.equal(orders.itemsLine([...order().items, { productId: '9', name: null, quantity: 1, unitPrice: 1, lineTotal: 1 }]), 'Fen · Aqlli soat, 2 ta va yana 1 ta tovar');
  assert.equal(orders.displayName('  '), 'Tovar');
  assert.equal(orders.totalLine(order()), 'Jami 529 000 so‘m');
  assert.equal(orders.totalLine(order({ totalAmount: null })), 'Tovarlar 499 000 so‘m + yetkazish');
  assert.equal(orders.itemsCount(order().items), 3);
  assert.equal(orders.safeTrackUrl('https://elchi.uz/t/900050'), 'https://elchi.uz/t/900050');
  assert.equal(orders.safeTrackUrl('javascript:alert(1)'), null);
  assert.equal(orders.safeTrackUrl('buzuq'), null);
  assert.equal(orders.parsePage('3'), 3);
  for (const bad of ['0', '-1', '1.5', 'abc', '1001', undefined]) assert.equal(orders.parsePage(bad), 1, String(bad));
  assert.equal(orders.isOrderId('7001'), true);
  for (const bad of ['0', '07', 'abc', '1'.repeat(20), '1/2']) assert.equal(orders.isOrderId(bad), false, bad);
});

test('«Qayta buyurtma» xatolari: 401 kirish, 404, manzil so‘raladi, maydon xatolari, 409 rad etilgan va sotuvda emas, 429', () => {
  const error = (status, body, message = 'x') => new ApiError(status, message, body);
  assert.deepEqual(orders.repeatFailure(error(401, {})), { kind: 'auth' });
  assert.deepEqual(orders.repeatFailure(error(404, {})), { kind: 'gone' });
  assert.deepEqual(orders.repeatFailure(error(400, { details: [{ field: 'contact', error: 'contact majburiy' }] })), { kind: 'contact' });
  const fields = { details: [{ field: 'contact.addressLine', error: 'bo‘sh' }] };
  assert.equal(orders.repeatFailure(error(400, fields)).kind, 'fields');
  assert.deepEqual(orders.repeatFailure(error(409, { errorCode: 'ORDER_RECENTLY_REJECTED' })), { kind: 'rejected' });
  assert.deepEqual(orders.repeatFailure(error(409, { errorCode: 'SITE_PRODUCT_UNAVAILABLE' }, 'Mahsulot saytda sotuvda emas: Elektr choynak')), { kind: 'unavailable', name: 'Elektr choynak' });
  assert.deepEqual(orders.repeatFailure(error(429, {})), { kind: 'rate' });
  assert.deepEqual(orders.repeatFailure(error(500, {})), { kind: 'server' });
  assert.deepEqual(orders.repeatFailure(new Error('x')), { kind: 'server' });
  assert.match(orders.REPEAT_TEXTS.unavailable('Elektr choynak'), /^«Elektr choynak» hozir sotuvda emas/);

  // Yangi manzil: sayt buyurtmasi qoidalari, 400 maydonlari formaga.
  const empty = { name: ' ', region: '', district: '', address: '', mode: 'markaz' };
  assert.deepEqual(Object.keys(orders.validateContact(empty)), ['name', 'region', 'address']);
  assert.deepEqual(orders.validateContact({ ...empty, name: 'Aziz', region: '1703', address: 'Navoiy 12' }), { district: 'Tuman yoki shaharni tanlang' });
  assert.deepEqual(orders.contactPayload({ name: ' Aziz ', region: '1703', district: '1703202', address: ' Navoiy 12 ', mode: 'eshik' }),
    { name: 'Aziz', regionSoato: '1703', districtSoato: '1703202', addressLine: 'Navoiy 12', whereDeliver: 'ADDRESS' });
  assert.equal(orders.contactPayload({ ...empty, mode: 'markaz' }).whereDeliver, 'CENTER');
  assert.deepEqual(orders.contactFieldErrors(fields), { address: 'Ko‘cha va uyni kiriting' });
  assert.deepEqual(orders.contactFieldErrors({ details: [{ field: 'districtSoato' }, { field: 'contact.name' }] }), { district: 'Tuman yoki shaharni tanlang', name: 'Ismingizni yozing' });
  assert.equal(orders.contactFieldErrors({ details: [{ field: 'consentVersion' }] }), null);
  assert.equal(orders.contactFieldErrors({}), null);
});

const nextServer = { NextResponse: { json: (body, init) => Response.json(body, init) } };
const verifyRoute = (respond) => {
  const calls = [];
  const route = loadTypeScript('src/app/api/backend/customer/auth/verify/route.ts', {
    'next/server': nextServer,
    '@/lib/api': { ApiError, apiResponse: async (apiPath, options) => { calls.push({ apiPath, options }); return respond(); } },
  });
  const call = (headers = {}, url = 'http://127.0.0.1:3131/api/backend/customer/auth/verify') =>
    route.POST({ url, headers: new Headers(headers), text: async () => '{"phone":"+998901234567","code":"123456"}' });
  return { calls, call };
};
const XRW = { 'x-requested-with': 'XMLHttpRequest' };

test('TC1 kod tekshirish route’i: token HttpOnly cookie’ga yoziladi, brauzer javobida token yo‘q; CSRF belgisisiz 403', async () => {
  const { calls, call } = verifyRoute(() => Response.json({ statusCode: 200, message: 'OK', data: { accessToken: TOKEN, expiresIn: 3600 } }));
  const denied = await call({});
  assert.equal(denied.status, 403);
  assert.equal(calls.length, 0, 'belgisiz so‘rov backendga yetmaydi');

  const response = await call({ ...XRW, 'x-forwarded-for': '203.0.113.7', 'x-forwarded-proto': 'https', cookie: 'boshqa=1' });
  assert.equal(response.status, 200);
  assert.equal(calls[0].apiPath, '/customer/auth/verify');
  assert.equal(calls[0].options.headers.get('x-forwarded-for'), '203.0.113.7', 'IP chegarasi mijoz IP si bo‘yicha');
  assert.equal(calls[0].options.headers.get('cookie'), null);
  const text = await response.clone().text();
  assert.doesNotMatch(text, new RegExp(TOKEN.split('.')[1]));
  assert.ok((await response.json()).data.expiresIn > 3500);
  const cookie = response.headers.get('set-cookie');
  assert.match(cookie, /^elchi_mijoz=[^;]+; Path=\/; Max-Age=35\d\d; HttpOnly; SameSite=Lax; Secure$/);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
});

test('kod tekshirish route’i: backend xatosi (attemptsLeft, Retry-After) o‘zgarmasdan; buzuq javob — 502, cookie yo‘q', async () => {
  const body = { attemptsLeft: 1, statusCode: 400, message: 'Kod noto‘g‘ri', errorCode: 'OTP_INVALID', requestId: 'r1' };
  let response = await verifyRoute(() => Response.json(body, { status: 400 })).call(XRW);
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), body);
  assert.equal(response.headers.get('set-cookie'), null);
  response = await verifyRoute(() => Response.json({ statusCode: 429, retryAfterSeconds: 40 }, { status: 429, headers: { 'Retry-After': '40' } })).call(XRW);
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('retry-after'), '40');
  response = await verifyRoute(() => Response.json({ data: { accessToken: 'buzuq', expiresIn: 3600 } })).call(XRW);
  assert.equal(response.status, 502);
  assert.equal(response.headers.get('set-cookie'), null);
  response = await verifyRoute(() => { throw new ApiError(504, 'vaqt', undefined, 'timeout'); }).call(XRW);
  assert.equal(response.status, 504);
});

test('«Chiqish» va muddati tugagan sessiya: cookie o‘chadi, kirish sahifasiga sabab bilan (faqat kabinet yo‘liga qaytadi)', async () => {
  const route = loadTypeScript('src/app/api/kabinet/chiqish/route.ts');
  const request = (url, headers = {}) => ({ url, headers: new Headers(headers), nextUrl: new URL(url) });
  let response = route.POST(request('http://127.0.0.1:3131/api/kabinet/chiqish'));
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), '/kirish?sabab=chiqdi');
  assert.equal(response.headers.get('set-cookie'), 'elchi_mijoz=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax');
  response = route.GET(request('http://127.0.0.1:3131/api/kabinet/chiqish?sabab=muddat&keyin=%2Fbuyurtmalarim%2F17', { 'x-forwarded-proto': 'https' }));
  assert.equal(response.headers.get('location'), '/kirish?keyin=%2Fbuyurtmalarim%2F17&sabab=muddat');
  assert.match(response.headers.get('set-cookie'), /Max-Age=0; HttpOnly; SameSite=Lax; Secure$/);
  response = route.GET(request('http://127.0.0.1:3131/api/kabinet/chiqish?sabab=muddat&keyin=https%3A%2F%2Fevil.uz'));
  assert.equal(response.headers.get('location'), '/kirish?sabab=muddat');
});

const DEVICE = 'Qm9vZ2xlLWJlbGdpXzEy';
function proxy(status = 200) {
  const forwarded = [];
  const { proxyBackend, isCustomerPath } = loadTypeScript('src/lib/backend-proxy.ts', {
    'next/server': nextServer,
    '@/lib/api': { ApiError, apiResponse: async (apiPath, options) => { forwarded.push({ apiPath, options }); return Response.json({}, { status }); } },
  });
  const call = (apiPath, { body = '{}', headers = {}, method = 'POST' } = {}) => proxyBackend({ url: 'http://127.0.0.1:3131/api/backend' + apiPath, method, headers: new Headers(headers), text: async () => body, nextUrl: { searchParams: new URLSearchParams() } }, apiPath);
  return { forwarded, call, isCustomerPath };
}

test('TC4 proksi: kabinet yo‘liga token faqat `Authorization: Bearer` da (cookie’dan), brauzer yuborgan sarlavha o‘tmaydi', async () => {
  const { forwarded, call, isCustomerPath } = proxy();
  const cookie = `elchi_mijoz=${TOKEN}; elchi_did=x`;
  await call('/customer/orders/7001/repeat', { body: '{"confirmMode":"CALL"}', headers: { cookie, authorization: 'Bearer begona.token.qiymat' } });
  const sent = forwarded[0].options.headers;
  assert.equal(sent.get('authorization'), `Bearer ${TOKEN}`);
  assert.equal(sent.get('cookie'), null, 'kabinet yo‘liga cookie umuman ketmaydi');

  await call('/storefront/cart/items', { headers: { cookie } });
  assert.equal(forwarded[1].options.headers.get('cookie'), 'elchi_did=x', 'boshqa yo‘llarga mijoz tokeni ketmaydi');
  await call('/customer/auth/otp', { body: '{"phone":"+998901234567"}', headers: { cookie: `elchi_mijoz=${TOKEN}` } });
  assert.equal(forwarded[2].options.headers.get('authorization'), null, 'kod so‘rash tokensiz');
  assert.equal(forwarded[2].options.headers.get('cookie'), null);
  await call('/customer/orders/7001/repeat', { headers: {} });
  assert.equal(forwarded[3].options.headers.get('authorization'), null, 'cookie yo‘q — Bearer yo‘q (backend 401)');

  assert.equal(isCustomerPath('/customer/orders'), true);
  assert.equal(isCustomerPath('/customer/auth/verify'), false);
  assert.equal(isCustomerPath('/storefront/orders'), false);
});

test('TC2 proksi: «Qayta buyurtma»ga qurilma belgisi qo‘shiladi; backend 401 bersa cookie o‘chadi', async () => {
  let { forwarded, call } = proxy(201);
  const body = '{"confirmMode":"CALL","consentVersion":"2026-12-03"}';
  const response = await call('/customer/orders/7001/repeat', { body, headers: { cookie: `elchi_mijoz=${TOKEN}; elchi_did=${DEVICE}` } });
  assert.equal(response.status, 201);
  assert.equal(response.headers.get('set-cookie'), null);
  assert.deepEqual(JSON.parse(forwarded[0].options.body), { confirmMode: 'CALL', consentVersion: '2026-12-03', deviceId: DEVICE });

  ({ forwarded, call } = proxy(401));
  const expired = await call('/customer/orders/7001/repeat', { body, headers: { cookie: `elchi_mijoz=${TOKEN}` } });
  assert.equal(expired.status, 401);
  assert.equal(expired.headers.get('set-cookie'), 'elchi_mijoz=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax');
  const other = await call('/storefront/cart', { method: 'GET', headers: { cookie: `elchi_mijoz=${TOKEN}` } });
  assert.equal(other.headers.get('set-cookie'), null, 'boshqa yo‘ldagi 401 kabinetni yopmaydi');
});

test('proksi ro‘yxati: kabinetdan faqat kod so‘rash, «Qayta buyurtma» va [taklif] rozilik; ro‘yxat va buyurtma brauzerga yopiq', async () => {
  const forwarded = [];
  const route = loadTypeScript('src/app/api/backend/[...path]/route.ts', {
    'next/server': nextServer,
    '@/lib/backend-proxy': { proxyBackend: async (_request, apiPath) => { forwarded.push(apiPath); return new Response(null, { status: 204 }); } },
  });
  const call = (method, ...segments) => route[method]({ method }, { params: Promise.resolve({ path: segments }) });
  assert.equal((await call('POST', 'customer', 'auth', 'otp')).status, 204);
  assert.equal((await call('POST', 'customer', 'orders', '7001', 'repeat')).status, 204);
  assert.equal((await call('PUT', 'customer', 'marketing-consent')).status, 204);
  assert.equal((await call('GET', 'customer', 'orders')).status, 404, 'ro‘yxat faqat serverda');
  assert.equal((await call('GET', 'customer', 'orders', '7001')).status, 404);
  assert.equal((await call('POST', 'customer', 'auth', 'verify')).status, 404, 'kod tekshirish — alohida route');
  assert.equal((await call('GET', 'customer', 'auth', 'otp')).status, 405);
  assert.equal((await call('GET', 'customer', 'marketing-consent')).status, 405);
  assert.deepEqual(forwarded, ['/customer/auth/otp', '/customer/orders/7001/repeat', '/customer/marketing-consent']);
});

const linkMock = { __esModule: true, default: ({ href, children, className, ...rest }) => React.createElement('a', { href, className, 'aria-current': rest['aria-current'], 'aria-label': rest['aria-label'] }, children) };
const icon = () => null;

test('kabinet bo‘laklari: sarlavha va «Chiqish», karta, holatlar chizig‘i, trek (ikki posilka), xato', () => {
  const parts = loadTypeScript('src/components/cabinet/cabinet-parts.tsx', {
    'next/link': linkMock,
    './repeat-order': { RepeatOrder: ({ order: item }) => React.createElement('button', { 'data-repeat': item.id }, 'Qayta buyurtma') },
    '../icons': new Proxy({}, { get: () => icon }),
  });
  const render = (element) => renderToStaticMarkup(element);
  let html = render(React.createElement(parts.CabinetHead, { title: 'Buyurtmalarim', phone: '+998901234567', current: 'orders' }));
  assert.match(html, /<h1>Buyurtmalarim<\/h1>/);
  assert.match(html, /Raqam: <b class="nowrap">\+998 90 123 45 67<\/b>/);
  assert.match(html, /<form [^>]*action="\/api\/kabinet\/chiqish" method="post"><button class="btn btn--ghost" type="submit">Chiqish<\/button>/);
  assert.match(html, /href="\/buyurtmalarim" class="chip" aria-current="page">Buyurtmalarim/);
  assert.match(html, /href="\/profil" class="chip">Profil/);

  html = render(React.createElement(parts.OrderCard, { order: order() }));
  assert.match(html, /href="\/buyurtmalarim\/7001">Buyurtma L-1284/);
  assert.match(html, /chip-status--joyida">Yetkazildi/);
  assert.match(html, /Jami 529 000 so‘m/);
  assert.match(html, /Trek: <b>900050<\/b>/);
  assert.match(html, /data-repeat="7001"/);
  assert.match(html, /order-card__date">20\.12\.2026</);
  // Sana Toshkent bo‘yicha: 22-dekabr 22:43 UTC — Toshkentda 23-dekabr.
  assert.match(render(React.createElement(parts.OrderCard, { order: order({ createdAt: '2026-12-22T22:43:00.000Z' }) })), /order-card__date">23\.12\.2026</);
  html = render(React.createElement(parts.OrderCard, { order: order({ status: 'IN_TRANSIT' }) }));
  assert.doesNotMatch(html, /data-repeat/, 'faol buyurtmada «Qayta buyurtma» yo‘q');

  html = render(React.createElement(parts.OrderSteps, { order: { status: 'IN_TRANSIT', orderNumber: 'L-1' } }));
  assert.match(html, /<li class="order-steps__step is-current" aria-current="step"><span>Yo‘lda<span class="order-steps__now"> · hozir<\/span>/);
  assert.equal(html.match(/is-done/g).length, 3);
  html = render(React.createElement(parts.OrderSteps, { order: { status: 'CANCELLED', orderNumber: null } }));
  assert.match(html, /order-steps__end chip-status chip-status--xato">Bekor qilindi/);

  html = render(React.createElement(parts.Parcels, { parcels: [{ trackingNumber: '900050', trackingUrl: 'https://elchi.uz/t/900050' }, { trackingNumber: '900051', trackingUrl: 'javascript:alert(1)' }] }));
  assert.match(html, /1-posilka · trek <b>900050<\/b>/);
  assert.match(html, /href="https:\/\/elchi.uz\/t\/900050" target="_blank" rel="noopener noreferrer">Elchi Pochtada kuzatish/);
  assert.equal(html.match(/<a /g).length, 1, 'javascript: havola chiqmaydi');
  assert.match(html, /ikki posilkada keladi/);
  assert.match(render(React.createElement(parts.Parcels, { parcels: [{ trackingNumber: null, trackingUrl: null }] })), /trek raqami bilan SMS keladi/);
  assert.match(render(React.createElement(parts.OrdersLoading)), /role="status">Buyurtmalar yuklanmoqda…/);
  html = render(React.createElement(parts.LoadFailed, { href: '/buyurtmalarim', text: 'Buyurtmalarni yuklab bo‘lmadi.' }));
  assert.match(html, /role="alert"/);
  assert.match(html, /href="\/buyurtmalarim">Qayta urinish/);
});

test('kirish sahifasi: telefon maydoni yorlig‘i bilan, «Kod olish», muddati tugagani sababi', () => {
  const { LoginView } = loadTypeScript('src/components/cabinet/login-view.tsx', {
    'next/navigation': { useRouter: () => ({ replace() {}, refresh() {} }) },
    '@/services/customer.service': { customerService: {} },
  });
  const html = renderToStaticMarkup(React.createElement(LoginView, { next: '/buyurtmalarim', reason: 'muddat' }));
  assert.match(html, /<h1>Buyurtmalarimga kirish<\/h1>/);
  assert.match(html, /<label class="field__label" for="kirish-telefon">/);
  assert.match(html, /id="kirish-telefon"[^>]*type="tel"|type="tel"[^>]*id="kirish-telefon"/);
  assert.match(html, />Kod olish</);
  assert.match(html, /role="status">Kirish muddati tugadi/);
});

test('TC5 profil: reklama roziligi — holat noma’lum bo‘lsa kalit yo‘q va obunadan chiqish izohi; bor bo‘lsa kalit', () => {
  const { ConsentSwitch, CONSENT_TEXTS } = loadTypeScript('src/components/cabinet/consent-switch.tsx', {
    'next/navigation': { useRouter: () => ({ replace() {} }) },
    '@/services/customer.service': { customerService: {} },
    '../icons': new Proxy({}, { get: () => icon }),
  });
  let html = renderToStaticMarkup(React.createElement(ConsentSwitch, { initial: null }));
  assert.doesNotMatch(html, /role="switch"/, 'soxta «o‘chirilgan» holat chizilmaydi');
  assert.ok(html.includes(CONSENT_TEXTS.unavailable));
  assert.match(CONSENT_TEXTS.hint, /doim keladi/);
  html = renderToStaticMarkup(React.createElement(ConsentSwitch, { initial: { status: 'GRANTED', grantedAt: '2026-12-22T10:00:00Z', revokedAt: null } }));
  assert.match(html, /<input type="checkbox" role="switch"[^>]* checked=""\/>/);
  assert.match(html, /aria-describedby="reklama-izoh reklama-holat"/);
  assert.match(html, />Yoqilgan</);
  html = renderToStaticMarkup(React.createElement(ConsentSwitch, { initial: { status: 'REVOKED', grantedAt: null, revokedAt: '2026-12-22T10:00:00Z' } }));
  assert.doesNotMatch(html, /checked=""/);
  assert.match(CONSENT_TEXTS.saved(false), /Keyingi reklamalar yuborilmaydi/);
});

test('sarlavha va menyu: «Buyurtmalarim» savat yonida (kabinetda joriy), telefonda menyu ichida; kabinet indekslanmaydi', () => {
  const header = read('src/components/header/index.tsx');
  assert.match(header, /className="site-header__orders" href="\/buyurtmalarim" aria-label="Buyurtmalarim"/);
  assert.ok(header.indexOf('site-header__orders') < header.indexOf('className="site-header__cart"'), 'savatdan oldin');
  const { isCabinetPath, headerLined } = loadTypeScript('src/components/header/index.tsx', {
    'next/link': linkMock, 'next/navigation': { usePathname: () => '/' }, '@/providers/cart-provider': { useCart: () => ({ quantity: 0 }) },
    './catalog-menu': { CatalogMenu: () => null }, './header-search': { HeaderSearch: () => null }, './brand': { Logo: () => null }, './header-override': { useHeaderOverride: () => null },
  });
  for (const pathname of ['/kirish', '/profil', '/buyurtmalarim', '/buyurtmalarim/7001']) {
    assert.equal(isCabinetPath(pathname), true, pathname);
    assert.equal(headerLined(pathname), true, pathname);
  }
  assert.equal(isCabinetPath('/buyurtma'), false);
  assert.match(read('src/components/header/catalog-menu.tsx'), /row\("\/qaytarish", "Qaytarish tartibi"\)\}\n\s+\{row\("\/buyurtmalarim", "Buyurtmalarim"\)\}/);
  const robots = read('src/app/robots.ts');
  for (const route of ['/kirish', '/buyurtmalarim', '/profil']) assert.ok(robots.includes(`"${route}"`), route);
  for (const page of ['src/app/kirish/page.tsx', 'src/app/buyurtmalarim/page.tsx', 'src/app/buyurtmalarim/[id]/page.tsx', 'src/app/buyurtmalarim/[id]/not-found.tsx', 'src/app/profil/page.tsx']) {
    assert.match(read(page), /robots: privateRobots/, page);
  }
});

test('[taklif] yo‘llar ro‘yxatda va hujjatda; foydalanuvchi matnlarida ichki belgilar yo‘q', () => {
  const pending = JSON.parse(read('contract/pending-endpoints.json')).endpoints.map((item) => item.operation);
  for (const operation of ['GET /api/v1/customer/profile', 'GET /api/v1/customer/marketing-consent', 'PUT /api/v1/customer/marketing-consent']) assert.ok(pending.includes(operation), operation);
  const doc = read('docs/api-taklif/sf-13-mijoz-kabineti.md');
  for (const word of ['history', '/customer/profile', '/customer/marketing-consent', 'Ochiq savol']) assert.ok(doc.includes(word), word);
  const texts = [auth.LOGIN_TEXTS, auth.LOGIN_REASONS, orders.REPEAT_TEXTS, orders.CONTACT_ERRORS].flatMap((group) => Object.values(group).map((value) => typeof value === 'function' ? String(value('X')) : String(value)));
  for (const text of texts) assert.doesNotMatch(text, /\b(BE|SF|EQ|TZ|DZ)-\d|\[taklif\]|SAYT-\d/, text);
});
