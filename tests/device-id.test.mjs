import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { loadTypeScript } from './load-typescript.mjs';

// SF-08 (LID-5): qurilma belgisi — birinchi kirishda HttpOnly cookie, mehmon buyurtmasida `deviceId`.
const require = createRequire(import.meta.url);
const { NextRequest } = require('next/server');
const device = loadTypeScript('src/lib/device-id.ts');
const { handle, config, DEVICE_ISSUE_CACHE_CONTROL } = loadTypeScript('src/middleware.ts');

const VALID = 'Qm9vZ2xlLWJlbGdpXzEy';
const bytes = (value) => () => new Uint8Array(device.DEVICE_ID_BYTES).fill(value);
const never = () => { throw new Error('belgi qayta yaratilmasligi kerak'); };
const request = (path, headers = {}) => new NextRequest(`http://sayt.test${path}`, { headers });
const deviceCookie = (response) => response.cookies.get(device.DEVICE_COOKIE);

test('belgi: base64url 22 belgi, backend `LEAD_DEVICE_ID_PATTERN` ga mos; har brauzerga boshqa', () => {
  assert.equal(device.createDeviceId(bytes(0xfb)), '-_v7-_v7-_v7-_v7-_v7-w');
  const ids = new Set(Array.from({ length: 1000 }, () => device.createDeviceId()));
  assert.equal(ids.size, 1000);
  for (const id of ids) assert.match(id, /^[A-Za-z0-9_-]{22}$/);
  for (const value of [VALID, 'abcd1234', 'a'.repeat(64)]) assert.equal(device.readDeviceId(value), value);
  for (const value of ['abc1234', 'a'.repeat(65), 'abc.defgh', 'abc defgh', '', null, undefined]) assert.equal(device.readDeviceId(value), null, String(value));
});

test('TC1: yangi brauzer — 1 yillik HttpOnly, SameSite=Lax cookie; shu javob umumiy keshga tushmaydi', () => {
  const response = handle(request('/'), bytes(7));
  const cookie = deviceCookie(response);
  assert.equal(cookie?.value, device.createDeviceId(bytes(7)));
  assert.equal(cookie.name, 'elchi_did');
  assert.equal(cookie.httpOnly, true);
  assert.equal(cookie.sameSite, 'lax');
  assert.equal(cookie.path, '/');
  assert.equal(cookie.maxAge, 31_536_000);
  assert.equal(cookie.secure, false);
  assert.equal(response.headers.get('cache-control'), DEVICE_ISSUE_CACHE_CONTROL);
  assert.match(DEVICE_ISSUE_CACHE_CONTROL, /^private\b/);
  assert.equal(deviceCookie(handle(request('/katalog', { 'x-forwarded-proto': 'https' }), bytes(7)))?.secure, true);
  assert.equal(deviceCookie(handle(new NextRequest('https://sayt.test/cart'), bytes(7)))?.secure, true);
});

test('TC2: qayta kirish — o‘sha belgi, Set-Cookie va Cache-Control o‘zgarishi yo‘q; buzuq belgi — yangisi', () => {
  const again = handle(request('/buyurtma', { cookie: `guest=1; elchi_did=${VALID}` }), never);
  assert.equal(again.headers.getSetCookie().length, 0);
  assert.equal(again.headers.get('cache-control'), null);
  for (const broken of ['qisqa', 'a'.repeat(65), 'abc.defgh']) {
    assert.equal(deviceCookie(handle(request('/', { cookie: `elchi_did=${broken}` }), bytes(9)))?.value, device.createDeviceId(bytes(9)), broken);
  }
});

test('middleware faqat sahifalarda: statik fayl, rasm, API, healthz, robots, sitemap, manifest — o‘tkazib yuboriladi', () => {
  // Next matcher’ni path-to-regexp bilan butun yo‘lga moslaydi; shu ifoda bilan bir xil natija.
  const matcher = new RegExp(`^${config.matcher[0]}$`);
  for (const path of ['/', '/katalog', '/katalog/elektronika', '/product/12', '/qidiruv', '/cart', '/buyurtma', '/buyurtma/rahmat', '/buyurtma/tasdiq/abc_DEF-123', '/maxfiylik']) {
    assert.ok(matcher.test(path), path);
  }
  for (const path of ['/_next/static/chunks/main.js', '/_next/image', '/api/backend/storefront/orders', '/api/cart', '/healthz', '/favicon.ico', '/icon.png', '/robots.txt', '/sitemap.xml', '/manifest.webmanifest', '/fonts/onest-latin.woff2', '/category-icons/tv.webp', '/og-default.png']) {
    assert.equal(matcher.test(path), false, path);
  }
});

test('belgi `Cookie` sarlavhasidan: faqat aynan `elchi_did`, formatga mos bo‘lsa', () => {
  assert.equal(device.deviceIdFromCookieHeader(`a=1; elchi_did=${VALID}; b=2`), VALID);
  assert.equal(device.deviceIdFromCookieHeader(`elchi_did=${VALID}`), VALID);
  assert.equal(device.deviceIdFromCookieHeader(`xelchi_did=${VALID}`), null);
  assert.equal(device.deviceIdFromCookieHeader('elchi_did=abc.defgh'), null);
  assert.equal(device.deviceIdFromCookieHeader('elchi_did='), null);
  assert.equal(device.deviceIdFromCookieHeader(''), null);
  assert.equal(device.deviceIdFromCookieHeader(null), null);
});

test('buyurtma tanasi: cookie’dagi belgi qo‘shiladi; brauzer yuborgani olib tashlanadi; JSON obyekt bo‘lmasa o‘zgarmaydi', () => {
  const order = { name: 'Aziza', phone: '+998901234567', confirmMode: 'CALL' };
  assert.deepEqual(JSON.parse(device.withDeviceId(JSON.stringify(order), VALID)), { ...order, deviceId: VALID });
  assert.deepEqual(JSON.parse(device.withDeviceId(JSON.stringify({ ...order, deviceId: 'soxta.belgi' }), VALID)), { ...order, deviceId: VALID });
  assert.deepEqual(JSON.parse(device.withDeviceId(JSON.stringify({ ...order, deviceId: 'soxta.belgi' }), null)), order);
  assert.deepEqual(JSON.parse(device.withDeviceId(JSON.stringify(order), 'abc.defgh')), order);
  for (const raw of ['buzuq', '[1,2]', 'null', '"matn"']) assert.equal(device.withDeviceId(raw, VALID), raw);
});

function proxy() {
  const forwarded = [];
  const { proxyBackend } = loadTypeScript('src/lib/backend-proxy.ts', {
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
    '@/lib/api': { ApiError: class ApiError extends Error {}, apiResponse: async (path, options) => { forwarded.push({ path, options }); return Response.json({}, { status: 201 }); } },
  });
  const call = (path, body, headers = {}, method = 'POST') => proxyBackend({ method, headers: new Headers(headers), text: async () => body, nextUrl: { searchParams: new URLSearchParams() } }, path);
  return { forwarded, call };
}

test('TC1: mehmon buyurtmasi proksisi `deviceId` ni HttpOnly cookie’dan qo‘shadi (brauzer skripti belgini ko‘rmaydi)', async () => {
  const { forwarded, call } = proxy();
  const order = { name: 'Aziza', phone: '+998901234567' };
  await call('/storefront/orders', JSON.stringify(order), { cookie: `elchi_did=${VALID}`, 'content-type': 'application/json' });
  assert.equal(forwarded[0].path, '/storefront/orders');
  assert.deepEqual(JSON.parse(forwarded[0].options.body), { ...order, deviceId: VALID });
  // Cookie yo‘q yoki buzuq — belgisiz (buyurtma 400 olmaydi); brauzer yuborgan belgi o‘tmaydi.
  await call('/storefront/orders', JSON.stringify({ ...order, deviceId: 'soxta.belgi' }));
  assert.deepEqual(JSON.parse(forwarded[1].options.body), order);
  await call('/storefront/orders', JSON.stringify(order), { cookie: 'elchi_did=abc.defgh' });
  assert.deepEqual(JSON.parse(forwarded[2].options.body), order);
});

test('boshqa yo‘llar tanasi o‘zgarmaydi: savat, SMS tasdig‘i', async () => {
  const { forwarded, call } = proxy();
  const headers = { cookie: `elchi_did=${VALID}` };
  await call('/storefront/cart/items', '{"productId":"42","quantity":1}', headers);
  await call('/storefront/orders/confirm', '{"token":"abc"}', headers);
  assert.equal(forwarded[0].options.body, '{"productId":"42","quantity":1}');
  assert.equal(forwarded[1].options.body, '{"token":"abc"}');
});
