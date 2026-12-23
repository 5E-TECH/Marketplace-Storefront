#!/usr/bin/env node
/**
 * Build qilingan ilovani ishga tushirib, HTTP orqali tekshiradi (mock backend bilan).
 * `SMOKE_URL` berilsa, o‘sha manzildagi tayyor serverni tekshiradi (CI da Docker konteyneri — TC1).
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import path from 'node:path';
import { spawnServer } from './serve.mjs';

const root = path.resolve(import.meta.dirname, '..');
const CODE = 'k7Qm2x';

const freePort = () => new Promise((resolve, reject) => {
  const server = createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

async function waitFor(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try { if ((await fetch(url)).ok) return; } catch { /* hali ko‘tarilmagan */ }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`${url} ${timeoutMs} ms ichida javob bermadi`);
}

let child;
let base = process.env.SMOKE_URL?.replace(/\/+$/, '');
if (!base) {
  const port = await freePort();
  base = `http://localhost:${port}`;
  child = spawn(process.execPath, [path.join(root, 'node_modules/next/dist/bin/next'), 'start', '-p', String(port)], {
    cwd: root, env: { ...process.env, MOCK_API: 'true', NEXT_PUBLIC_SUPPORT_PHONE: '' }, stdio: ['ignore', 'ignore', 'inherit'],
  });
}

const text = async (response) => (await response.text()).replaceAll('<!-- -->', '');
/**
 * Sotuvchi piksellari (SF-03): huquqiy, xato, 404 va texnik ishlar sahifalarida bo‘lmasligi kerak (SF-07 TC4).
 * Skriptlar brauzerda qo‘shiladi; server HTML ida piksel komponenti `mockPiksel` ID lari bilan ko‘rinadi.
 */
const PIXELS = /connect\.facebook\.net|analytics\.tiktok\.com|fbq\(|ttq\.|123456789012345|CABCDEFGH12345/;
const get = (pathname, cookie) => fetch(`${base}${pathname}`, { redirect: 'manual', headers: cookie ? { cookie } : {} });
const variantCookie = (response) => {
  for (const cookie of response.headers.getSetCookie()) {
    const match = /^elchi_variant=(s1|s3);(.*)$/i.exec(cookie);
    if (match) return match;
  }
  return null;
};
const shownVariant = (html) => /data-page="landing" data-variant="(s1|s3)"/.exec(html)?.[1];

const checks = [];
const check = (name, fn) => checks.push({ name, fn });

/** SF-09: `/healthz` versiyasi — image qurilgan commit (`SMOKE_VERSION` berilsa, aynan shu); `next start` da — `dev`. */
const expectedVersion = process.env.SMOKE_VERSION || (process.env.SMOKE_URL ? undefined : 'dev');

check('/healthz → 200, backendsiz; versiya bilan, keshlanmaydi (SF-09)', async () => {
  const response = await get('/healthz');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const { version, ...rest } = await response.json();
  assert.deepEqual(rest, { status: 'ok', service: 'landing' });
  assert.ok(typeof version === 'string' && version.length > 0, 'version yo‘q');
  if (expectedVersion) assert.equal(version, expectedVersion);
});

check('TC4: cookie yo‘q → variant tanlandi, 30 kunlik HttpOnly cookie, sahifa o‘sha variantda, noindex', async () => {
  const response = await get(`/${CODE}`);
  assert.equal(response.status, 200);
  const cookie = variantCookie(response);
  assert.ok(cookie, 'elchi_variant cookie yozilmadi');
  assert.match(cookie[2], /Max-Age=2592000/);
  assert.match(cookie[2], /HttpOnly/i);
  assert.match(cookie[2], /SameSite=lax/i);
  const html = await response.text();
  assert.equal(shownVariant(html), cookie[1]);
  assert.match(html, /Simsiz quloqchinlar/);
  assert.match(html, /262 000 so‘m/);
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.match(html, /<meta name="robots" content="noindex, nofollow"/);
  assert.doesNotMatch(response.headers.get('cache-control') ?? '', /public/);
});

check('TC4: qayta ochilganda o‘sha variant, cookie qayta yozilmaydi', async () => {
  for (const variant of ['s1', 's3']) {
    const response = await get(`/${CODE}`, `elchi_variant=${variant}`);
    assert.equal(response.status, 200);
    assert.equal(variantCookie(response), null);
    assert.equal(shownVariant(await response.text()), variant);
  }
});

check('bo‘linish: 64 yangi tashrifda ikkala variant ham chiqadi', async () => {
  const seen = new Set();
  for (let i = 0; i < 64 && seen.size < 2; i += 1) seen.add(variantCookie(await get(`/${CODE}`))?.[1]);
  assert.deepEqual([...seen].sort(), ['s1', 's3']);
});

check('TC2: sahifada savat va sevimlilar so‘rovlari yo‘q', async () => {
  const html = await (await get(`/${CODE}`, 'elchi_variant=s1')).text();
  assert.doesNotMatch(html, /\/api\/(?:cart|favorites|backend)|\/cart\b|\/favorites\b/);
});

check('TC3: noma’lum kod → 404, 404-1 matni va ochilgan havola', async () => {
  const response = await get('/nomalumKod');
  assert.equal(response.status, 404);
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
  const html = await response.text();
  assert.match(html, /Bu havola bo‘yicha sahifa topilmadi/);
  // «Siz ochgan havola» brauzerda chiziladi (sahifa statik, SF-03) — server HTML ida yo‘q.
  assert.match(html, /To‘g‘ri havola ochilganda/);
  assert.doesNotMatch(html, /EQ-05|\[telefon/, 'telefon sozlanmagan — blok chiqmasligi kerak');
});

check('ichki /v/s3/<kod> tashqaridan → 404', async () => {
  assert.equal((await get(`/v/s3/${CODE}`, 'elchi_variant=s1')).status, 404);
});

check('backend xatosi → xato-1 serverda chiziladi (JS siz ham ko‘rinadi), statik keshga yozilmaydi (SF-03)', async () => {
  const response = await get('/mockXato', 'elchi_variant=s1');
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('x-nextjs-cache'), null);
  const html = await response.text();
  assert.match(html, /Sahifani ochib bo‘lmadi/);
  // «Qayta urinish» joriy manzilni (havola parametrlari bilan) qayta ochadi; JS bilan — xato-2 «Tekshirilmoqda…».
  assert.match(html, /<a class="sys-button" href="" role="button">Qayta urinish<\/a>/);
  // SF-07 TC4: xato sahifasida piksel yo‘q.
  assert.doesNotMatch(html, PIXELS);
});

check('POST /api/clicks → 201 clickId', async () => {
  const response = await fetch(`${base}/api/clicks`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: CODE, variant: 's3', sub1: 'abc' }) });
  assert.equal(response.status, 201);
  assert.match((await response.json()).clickId, /^mock-s3-/);
});

check('brauzer klik: Origin va Sec-Fetch-Site same-origin bilan → 201', async () => {
  const headers = { 'content-type': 'application/json', origin: base, 'sec-fetch-site': 'same-origin' };
  const response = await fetch(`${base}/api/clicks`, { method: 'POST', headers, body: JSON.stringify({ code: CODE, variant: 's1' }) });
  assert.equal(response.status, 201);
});

check('boshqa saytdan klik (text/plain, sendBeacon kabi) → 403', async () => {
  const response = await fetch(`${base}/api/clicks`, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ code: CODE, variant: 's3' }) });
  assert.equal(response.status, 403);
});

// ─── SF-02 ─────────────────────────────────────────────────────────────────────
const page = async (pathname, variant) => text(await get(pathname, `elchi_variant=${variant}`));
const arizaCookie = (response) => response.headers.getSetCookie().find((value) => value.startsWith('elchi_ariza='))?.split(';')[0];

/** JS siz yuborish: sahifadagi forma (server action yashirin maydonlari bilan) oddiy POST bo‘ladi. */
/** Manzil (SF-06): mock ro‘yxatidagi tuman va ko‘cha/uy. */
const ADDRESS = { districtSoato: '1726266', addressLine: 'Navoiy ko‘chasi, 12-uy' };

async function submitWithoutJs(pathname, variant, fields, extraCookie = '') {
  const html = await (await get(pathname, `elchi_variant=${variant}`)).text();
  const form = /<form id="lead-form"[\s\S]*?<\/form>/.exec(html)?.[0];
  assert.ok(form, 'sahifada lead-form yo‘q');
  const data = new FormData();
  for (const [, name, value = ''] of form.matchAll(/<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?\/>/g)) {
    data.append(name.replaceAll('&amp;', '&'), value.replaceAll('&quot;', '"').replaceAll('&amp;', '&'));
  }
  for (const [name, value] of Object.entries(fields)) data.append(name, value);
  const cookie = [`elchi_variant=${variant}`, extraCookie].filter(Boolean).join('; ');
  return fetch(`${base}${pathname.split('?')[0]}`, { method: 'POST', redirect: 'manual', body: data, headers: { cookie, origin: base, referer: `${base}${pathname}` } });
}

check('S1: forma sahifaning o‘zida, yetkazish tanlovi, jami ikkala holati; S3: forma keyingi qadamda', async () => {
  const s1 = await page(`/${CODE}`, 's1');
  assert.match(s1, /<form id="lead-form"/);
  assert.match(s1, /name="whereDeliver" value="ADDRESS" form="lead-form"|name="whereDeliver" form="lead-form" value="ADDRESS"|form="lead-form"[^>]*value="ADDRESS"/);
  assert.match(s1, /Jami 292 000 so‘m/);
  assert.match(s1, /Eshikkacha bo‘lsa — 312 000 so‘m/);
  const s3 = await page(`/${CODE}`, 's3');
  assert.doesNotMatch(s3, /id="lead-form"/);
  assert.match(s3, /<form id="s3-order" class="buybox" action="\/k7Qm2x\/buyurtma" method="get">/);
  assert.match(s3, /Hozir hech narsa to‘lamaysiz/);
  const order = await page(`/${CODE}/buyurtma?whereDeliver=ADDRESS`, 's3');
  assert.match(order, /Ism, raqam va manzilingizni qoldiring/);
  assert.match(order, /<input type="hidden" name="variant" value="s3"\/>/);
  assert.match(order, /name="whereDeliver" checked="" value="ADDRESS"/);
  assert.equal((await get(`/${CODE}/buyurtma`, 'elchi_variant=s1')).status, 307);
});

check('TC5: JS siz forma yuborildi → 303 «Rahmat», ism va raqam cookie’da (URL da emas), Pixels ga lid ID uzatiladi', async () => {
  const response = await submitWithoutJs(`/${CODE}?sub1=abc&utm_source=fb`, 's1', { ism: 'Aziza', telefon: '90 123 45 67', rozilik: '1', whereDeliver: 'ADDRESS', ...ADDRESS });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), `/${CODE}/rahmat`);
  const ariza = arizaCookie(response);
  assert.ok(ariza, 'elchi_ariza cookie yo‘q');
  const thanks = await text(await get(`/${CODE}/rahmat`, `elchi_variant=s1; ${ariza}`));
  assert.match(thanks, /Rahmat, Aziza!/);
  assert.match(thanks, /\+998 90 123 45 67/);
  assert.match(thanks, /Yetkazish eshikkacha/);
  assert.match(thanks, /Jami 312 000 so‘m/);
  assert.match(thanks, /\\"leadId\\":\\"\d+\\"/);
});

check('TC1: noto‘g‘ri telefon → yuborilmaydi, yozilganlar saqlanadi (forma-10)', async () => {
  const response = await submitWithoutJs(`/${CODE}`, 's1', { ism: 'Aziza', telefon: '90 123', rozilik: '1', whereDeliver: 'ADDRESS', ...ADDRESS });
  assert.equal(response.status, 200);
  assert.equal(arizaCookie(response), undefined);
  const html = await text(response);
  assert.match(html, /Arizani yuborib bo‘lmadi — 1 ta maydonni to‘g‘rilang:/);
  assert.match(html, /Raqamni to‘liq kiriting: 9 ta raqam, masalan 90\u00a0123\u00a045\u00a067/);
  assert.match(html, /value="Aziza"/);
  // Tanlangan «Eshikkacha» xatodan keyin ham tanlangan (P-1): qayta yuborishda lid eshikkacha bo‘ladi.
  assert.match(html, /<input type="radio"[^>]*name="whereDeliver"[^>]*checked=""[^>]*value="ADDRESS"/);
  assert.match(html, /Jami 312 000 so‘m/);
});

check('TC2: server xatosi → «Rahmat» yo‘q, piksel yo‘q (forma-11)', async () => {
  const response = await submitWithoutJs(`/${CODE}`, 's1', { ism: 'Xato Sinov', telefon: '901234567', rozilik: '1', ...ADDRESS });
  assert.equal(response.status, 200);
  assert.equal(arizaCookie(response), undefined);
  const html = await text(response);
  assert.match(html, /Arizangiz hali yuborilmadi/);
  assert.match(html, /Qayta yuborish/);
  assert.doesNotMatch(html, /leadId/);
});

check('dublikat (rahmat-4) va «Rahmat» cookie’siz: piksel yo‘q, sahifaga qaytadi', async () => {
  const response = await submitWithoutJs(`/${CODE}/buyurtma`, 's3', { ism: 'Aziza', telefon: '90 111 11 11', rozilik: '1', ...ADDRESS });
  assert.equal(response.headers.get('location'), `/${CODE}/rahmat`);
  assert.equal(response.status, 303);
  const thanks = await text(await get(`/${CODE}/rahmat`, `elchi_variant=s3; ${arizaCookie(response)}`));
  assert.match(thanks, /Bu tovarga arizangiz bizda bor/);
  assert.doesNotMatch(thanks, /leadId/);
  assert.equal((await get(`/${CODE}/rahmat`, 'elchi_variant=s1')).status, 307);
});

check('yashirin maydon to‘ldirilgan (forma-13): bot oddiy «Rahmat» ko‘radi, Pixels ga lid ID uzatilmaydi', async () => {
  const response = await submitWithoutJs(`/${CODE}`, 's1', { ism: 'Bot', telefon: '901234567', rozilik: '1', website: 'https://spam.example', ...ADDRESS });
  assert.equal(response.status, 303);
  const thanks = await text(await get(`/${CODE}/rahmat`, `elchi_variant=s1; ${arizaCookie(response)}`));
  assert.match(thanks, /Rahmat, Bot!/);
  assert.doesNotMatch(thanks, /leadId/);
});

check('S3 JS siz: buyurtma qadami mahsulot sahifasi havolasidagi sub va utm ni yashirin maydonda olib o‘tadi (TC4)', async () => {
  const response = await fetch(`${base}/${CODE}/buyurtma?whereDeliver=ADDRESS`, { headers: { cookie: 'elchi_variant=s3', referer: `${base}/${CODE}?sub1=abc&utm_source=fb` } });
  const html = await text(response);
  assert.match(html, /<input type="hidden" name="sub1" value="abc"\/>/);
  assert.match(html, /<input type="hidden" name="utmSource" value="fb"\/>/);
});

// ─── SF-06: manzil ─────────────────────────────────────────────────────────────
check('SF-06 TC6: S1 va S3 da manzil maydonlari bir xil — JS siz bitta guruhlangan «Tuman yoki shahar» va «Ko‘cha, uy»', async () => {
  for (const [path, variant] of [[`/${CODE}`, 's1'], [`/${CODE}/buyurtma`, 's3']]) {
    const html = await page(path, variant);
    assert.match(html, /<select class="input" id="tuman" name="districtSoato"><option value="" selected="">Tuman yoki shaharni tanlang<\/option><optgroup label="Toshkent shahri">/);
    assert.doesNotMatch(html, /name="regionSoato"/);
    assert.match(html, /<input class="input" id="manzil"[^>]*placeholder="Masalan: Navoiy ko‘chasi, 12-uy"[^>]*name="addressLine"/);
  }
});

check('SF-06 TC0/TC1/TC4: «Markazgacha», tumansiz va ko‘cha/uysiz → yuborilmaydi, qolgan maydonlar to‘ldirilgan', async () => {
  const response = await submitWithoutJs(`/${CODE}`, 's1', { ism: 'Aziza', telefon: '901234567', rozilik: '1', whereDeliver: 'CENTER' });
  assert.equal(response.status, 200);
  assert.equal(arizaCookie(response), undefined);
  const html = await text(response);
  assert.match(html, /Arizani yuborib bo‘lmadi — 2 ta maydonni to‘g‘rilang:/);
  assert.match(html, /Tuman yoki shaharni tanlang/);
  assert.match(html, /Ko‘cha va uyni kiriting/);
  assert.match(html, /value="Aziza"/);
  assert.match(html, /value="90 123 45 67"/);
});

check('SF-06 TC2: boshqa viloyat tumani (so‘rov qo‘lda o‘zgartirilgan) → server xatosi, kiritilgan maydonlar saqlangan', async () => {
  const response = await submitWithoutJs(`/${CODE}`, 's1', { ism: 'Aziza', telefon: '901234567', rozilik: '1', regionSoato: '1730', ...ADDRESS });
  assert.equal(response.status, 200);
  assert.equal(arizaCookie(response), undefined);
  const html = await text(response);
  assert.match(html, /Arizangiz hali yuborilmadi/);
  assert.match(html, /value="Navoiy ko‘chasi, 12-uy"/);
  assert.match(html, /<option value="1726266" selected="">Yunusobod tumani<\/option>/);
});

check('SF-06 TC0/TC3: «Eshikkacha», to‘g‘ri manzil → «Rahmat», eshikkacha', async () => {
  const response = await submitWithoutJs(`/${CODE}/buyurtma?whereDeliver=ADDRESS`, 's3', { ism: 'Aziza', telefon: '901234567', rozilik: '1', whereDeliver: 'ADDRESS', ...ADDRESS });
  assert.equal(response.status, 303);
  const thanks = await text(await get(`/${CODE}/rahmat`, `elchi_variant=s3; ${arizaCookie(response)}`));
  assert.match(thanks, /Elchi Pochta eshikkacha yetkazadi\./);
});

check('SF-06 TC5: tumanlar ro‘yxati yuklanmadi → xato holati, forma yuborilmaydi', async () => {
  // S3 buyurtma qadami (dinamik): forma-20, tugma o‘chiq.
  const html = await page('/mockRoyxat/buyurtma', 's3');
  assert.match(html, /Ro‘yxatni yuklab bo‘lmadi\. Internetni tekshirib, qayta urinib ko‘ring\./);
  assert.doesNotMatch(html, /name="districtSoato"/);
  assert.match(html, /<button class="buy" type="submit" disabled="">/);
  const response = await submitWithoutJs('/mockRoyxat/buyurtma', 's3', { ism: 'Aziza', telefon: '901234567', rozilik: '1', ...ADDRESS });
  assert.equal(response.status, 200);
  assert.equal(arizaCookie(response), undefined);
  // S1 (statik sahifa): ro‘yxatsiz sahifa keshga yozilmaydi — xato-1, forma yo‘q (SF-03).
  const s1 = await get('/mockRoyxat', 'elchi_variant=s1');
  assert.equal(s1.status, 500);
  assert.doesNotMatch(await s1.text(), /lead-form/);
});

// ─── SF-03: statik sahifa va kesh ──────────────────────────────────────────────
check('SF-03 TC2: har variant statik keshdan; query string keshni buzmaydi; S1 keshi S3 ga berilmaydi; CDN keshlamaydi', async () => {
  const cacheOf = (response) => response.headers.get('x-nextjs-cache');
  for (const variant of ['s1', 's3']) {
    await get(`/${CODE}`, `elchi_variant=${variant}`); // birinchi tashrif sahifani keshga yozadi
    const again = await get(`/${CODE}`, `elchi_variant=${variant}`);
    assert.match(cacheOf(again) ?? '', /^(HIT|STALE)$/, `${variant}: statik kesh`);
    assert.equal(again.headers.get('cache-control'), 'private, no-store, max-age=0', `${variant}: umumiy kesh yo‘q`);
    const withQuery = await get(`/${CODE}?sub1=abc&utm_source=fb&fbclid=xyz`, `elchi_variant=${variant}`);
    assert.match(cacheOf(withQuery) ?? '', /^(HIT|STALE)$/, `${variant}: query string bilan ham o‘sha kesh`);
    assert.equal(shownVariant(await withQuery.text()), variant);
  }
  // Soxta variant sarlavhasi: cookie dagi variant ko‘rsatiladi.
  const forged = await fetch(`${base}/${CODE}`, { headers: { cookie: 'elchi_variant=s1', 'x-elchi-variant': 's3' } });
  assert.equal(shownVariant(await forged.text()), 's1');
  const health = await fetch(`${base}/healthz`, { headers: { 'x-elchi-variant': 's1' } });
  assert.equal((await health.json()).status, 'ok');
});

// ─── SF-08: qurilma belgisi ─────────────────────────────────────────────────────
const deviceCookie = (response) => response.headers.getSetCookie().find((value) => value.startsWith('elchi_did='));

check('SF-08 TC1/TC2: yangi brauzer → elchi_did (1 yil, HttpOnly, SameSite=Lax); qayta kirish → o‘sha belgi, Set-Cookie yo‘q, statik kesh', async () => {
  const first = await get(`/${CODE}`);
  const cookie = deviceCookie(first);
  assert.ok(cookie, 'elchi_did cookie yozilmadi');
  assert.match(cookie, /^elchi_did=[A-Za-z0-9_-]{22}; /);
  assert.match(cookie, /Max-Age=31536000/);
  assert.match(cookie, /Path=\//);
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=lax/i);
  assert.equal(first.headers.get('cache-control'), 'private, no-store, max-age=0');
  const device = cookie.split(';')[0];
  const again = await get(`/${CODE}`, `elchi_variant=s1; ${device}`);
  assert.equal(again.status, 200);
  assert.deepEqual(again.headers.getSetCookie(), []);
  assert.match(again.headers.get('x-nextjs-cache') ?? '', /^(HIT|STALE)$/, 'sahifa statik keshdan');
  // Ikki yangi brauzer — ikki xil belgi.
  assert.notEqual(deviceCookie(await get(`/${CODE}`)).split(';')[0], device);
});

check('SF-08 JS siz: belgi bilan ham, buzuq belgi bilan ham forma yuboriladi → 303 «Rahmat» (buzuq qiymat backendga ketmaydi)', async () => {
  for (const cookie of ['elchi_did=Qm9vZ2xlLWJlbGdpXzEy', 'elchi_did=buzuq.belgi']) {
    const response = await submitWithoutJs(`/${CODE}`, 's1', { ism: 'Aziza', telefon: '90 123 45 67', rozilik: '1', ...ADDRESS }, cookie);
    assert.equal(response.status, 303, cookie);
    assert.equal(response.headers.get('location'), `/${CODE}/rahmat`, cookie);
  }
});

// ─── SF-07: huquqiy va tizim sahifalari ──────────────────────────────────────────
const LEGAL = [['/oferta', 'Ommaviy oferta'], ['/maxfiylik', 'Shaxsiy ma’lumotlar siyosati'], ['/qaytarish', 'Qaytarish tartibi']];

check('SF-07 TC1: /oferta, /maxfiylik, /qaytarish — shu domenda 200, sotuvchi sahifasi kodi emas: cookie va variant yo‘q', async () => {
  for (const [pathname, title] of LEGAL) {
    const response = await get(pathname, 'elchi_variant=s1');
    assert.equal(response.status, 200, pathname);
    assert.equal(response.headers.get('set-cookie'), null, pathname);
    assert.equal((await get(pathname)).headers.get('set-cookie'), null, `${pathname}: cookie siz ham`);
    // Next sukuti (s-maxage bir yil) emas: CDN eski oferta matnini deploydan keyin uzoq saqlamaydi.
    assert.equal(response.headers.get('cache-control'), 'public, max-age=0, s-maxage=300', pathname);
    const html = await text(response);
    assert.match(html, new RegExp(`<h1>${title}</h1>`), pathname);
    assert.doesNotMatch(html, /data-variant="/, pathname);
    // Joy egasi («[…]», EQ-) mijozga chiqmaydi; piksel yo‘q (TC4); footer’da shu sahifa tanlangan.
    assert.doesNotMatch(html, /EQ-\d|\[telefon|\[taklif\]|\[huquqiy/, pathname);
    assert.doesNotMatch(html, PIXELS, pathname);
    assert.match(html, new RegExp(`<a href="${pathname}" aria-current="page">`), pathname);
  }
  const oferta = await text(await get('/oferta'));
  assert.match(oferta, /Versiya<\/dt><dd>\d{4}-\d{2}-\d{2}<\/dd>/);
  assert.match(oferta, /href="\/qaytarish"/);
  assert.match(oferta, /href="\/maxfiylik"/);
});

check('SF-07 TC3: maxfiylikda formadagi maydonlar — ism, telefon, viloyat, tuman, ko‘cha va uy', async () => {
  assert.match(await text(await get('/maxfiylik')), /Ism, telefon va manzil: viloyat, tuman, ko‘cha va uy/);
});

check('SF-07: sotuvchi sahifasi, buyurtma, «Rahmat» oldi va to‘xtatilgan sahifalarda footer — huquqiy havolalar; rozilik havolasi yangi oynada', async () => {
  for (const [pathname, variant] of [[`/${CODE}`, 's1'], [`/${CODE}`, 's3'], [`/${CODE}/buyurtma`, 's3'], ['/mockYoq', 's1'], ['/mockHavola', 's3'], ['/mockOlingan', 's1']]) {
    const html = await page(pathname, variant);
    const footer = /<footer class="site-footer[\s\S]*?<\/footer>/.exec(html)?.[0] ?? '';
    for (const [href] of LEGAL) assert.match(footer, new RegExp(`<a href="${href}">`), `${pathname} ${variant} ${href}`);
    // Telefon (EQ-05) sozlanmagan: «Aloqa» va uning oynasi chiqmaydi.
    assert.doesNotMatch(html, /id="aloqa"/, `${pathname} ${variant}`);
    assert.doesNotMatch(footer, />Aloqa</, `${pathname} ${variant}`);
  }
  for (const variant of ['s1', 's3']) {
    const form = variant === 's1' ? await page(`/${CODE}`, 's1') : await page(`/${CODE}/buyurtma`, 's3');
    assert.match(form, /<a href="\/oferta" target="_blank" rel="noopener">Ommaviy oferta<\/a>/, variant);
  }
});

check('SF-07 404-2: o‘chirilgan sahifa (backend 410) — «Bu sahifa endi ishlamaydi», telefon yo‘q — 2-qadam yo‘q, forma yo‘q', async () => {
  for (const variant of ['s1', 's3']) {
    const response = await get('/mockOchirilgan', `elchi_variant=${variant}`);
    assert.equal(response.status, 200);
    const html = await text(response);
    assert.match(html, /<h1 class="sys-title">Bu sahifa endi ishlamaydi<\/h1>/);
    assert.match(html, /Reklamadagi havolani qayta bosib oching/);
    assert.doesNotMatch(html, /Yangi havola topilmasa|lead-form|s3-order/);
    assert.doesNotMatch(html, PIXELS);
  }
});

check('SF-07 texnik-1: texnik ishlar o‘chiq — /texnik-ishlar 404', async () => {
  assert.equal((await get('/texnik-ishlar')).status, 404);
});

if (!process.env.SMOKE_URL) {
  check('SF-07 texnik-1: MAINTENANCE=true (ish paytida, qayta build siz) — sotuvchi sahifasi o‘rnida texnik ishlar, huquqiy sahifalar ochiladi', async () => {
    const maintenance = await spawnServer({ MAINTENANCE: 'true', MAINTENANCE_ENDS_AT: '14:00' });
    try {
      // mockPiksel — sotuvchi piksellari bor sahifa: texnik ishlar paytida piksel yuklanmaydi (SF-07 mezoni).
      for (const pathname of [`/${CODE}`, `/${CODE}/buyurtma`, '/mockPiksel', '/nomalumKod', '/texnik-ishlar']) {
        const response = await fetch(`${maintenance.base}${pathname}`, { redirect: 'manual' });
        assert.equal(response.status, 200, pathname);
        assert.equal(response.headers.get('set-cookie'), null, pathname);
        assert.match(response.headers.get('cache-control') ?? '', /no-store/, pathname);
        const html = await text(response);
        assert.match(html, /Taxminiy tugash vaqti:/, pathname);
        assert.match(html, /14:00/, pathname);
        assert.doesNotMatch(html, /lead-form|s3-order|data-variant="/, pathname);
        assert.doesNotMatch(html, PIXELS, pathname);
      }
      // Tekshiruvning o‘zi ishlaydi: texnik ishlar o‘chiq serverda mockPiksel da piksel bor.
      assert.match(await page('/mockPiksel', 's1'), PIXELS);
      const legal = await fetch(`${maintenance.base}/oferta`);
      assert.equal(legal.status, 200);
      assert.match(await text(legal), /<h1>Ommaviy oferta<\/h1>/);
    } finally {
      maintenance.stop();
    }
  });
}

check('TC7: BAD tovar — «Dori vositasi emas» S1 va S3 da; TC8: ochiq bo‘lmagan sahifada forma va xarid tugmasi yo‘q', async () => {
  for (const variant of ['s1', 's3']) assert.match(await page('/mockBad', variant), /Dori vositasi emas/);
  assert.match(await page('/mockBepul', 's1'), /Yetkazish bepul/);
  for (const [code, words] of [['mockYoq', /Vaqtincha yo‘q/], ['mockHavola', /Bu havola orqali hozir buyurtma qabul qilinmaydi/], ['mockOlingan', /Bu tovar sotuvdan olingan/]]) {
    for (const variant of ['s1', 's3']) {
      const html = await page(`/${code}`, variant);
      assert.match(html, words);
      assert.doesNotMatch(html, /lead-form|s3-order|Buyurtma berish|metaPixelId/);
    }
  }
});

let failed = 0;
try {
  await waitFor(`${base}/healthz`, 30_000);
  for (const { name, fn } of checks) {
    try { await fn(); console.log(`ok - ${name}`); } catch (error) { failed += 1; console.error(`not ok - ${name}\n  ${error.message}`); }
  }
} finally {
  child?.kill('SIGTERM');
}
console.log(`\n${checks.length - failed}/${checks.length} o‘tdi`);
process.exit(failed ? 1 : 0);
