import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { loadTypeScript } from './load-typescript.mjs';

// SF-07: huquqiy va tizim sahifalari — texnik ishlar rejimi, o‘chirilgan sahifa (404-2), rozilik versiyasi, matnlar.
const require = createRequire(import.meta.url);
const { NextRequest } = require('next/server');
const { handle } = loadTypeScript('src/middleware.ts');
const routing = loadTypeScript('src/lib/routing.ts');
const { readMaintenance } = loadTypeScript('src/lib/maintenance.ts');
const backend = loadTypeScript('src/lib/backend.ts');
const { MOCK_REMOVED_CODE } = loadTypeScript('src/lib/mock.ts');
const form = loadTypeScript('src/lib/lead-form.ts');
const legal = loadTypeScript('src/lib/legal-texts.ts');

const request = (path, headers = {}) => new NextRequest(`http://landing.test${path}`, { headers });
const rewriteOf = (response) => {
  const target = response.headers.get('x-middleware-rewrite');
  return target ? new URL(target).pathname : null;
};
const live = { apiUrl: 'http://api.test/api/v1', apiTimeoutMs: 1000, mock: false };
const respond = (status) => async () => new Response(JSON.stringify({ message: 'x' }), { status });

test('texnik ishlar: faqat MAINTENANCE=true; tugash vaqti ixtiyoriy, 32 belgidan uzuni chiqmaydi', () => {
  assert.deepEqual(readMaintenance({}), { on: false, endsAt: null });
  assert.deepEqual(readMaintenance({ MAINTENANCE: 'false', MAINTENANCE_ENDS_AT: '14:00' }), { on: false, endsAt: '14:00' });
  assert.deepEqual(readMaintenance({ MAINTENANCE: '1' }), { on: false, endsAt: null });
  assert.deepEqual(readMaintenance({ MAINTENANCE: 'true', MAINTENANCE_ENDS_AT: ' 14:00 ' }), { on: true, endsAt: '14:00' });
  assert.deepEqual(readMaintenance({ MAINTENANCE: 'true', MAINTENANCE_ENDS_AT: 'x'.repeat(33) }), { on: true, endsAt: null });
});

test('texnik-1: sotuvchi sahifasi yo‘llari texnik ishlar sahifasiga — manzil o‘zgarmaydi, cookie yo‘q, kesh yo‘q', () => {
  const env = { MAINTENANCE: 'true' };
  for (const path of ['/k7Qm2x', '/k7Qm2x/buyurtma', '/k7Qm2x/rahmat']) {
    const response = handle(request(path), () => 0, env);
    assert.equal(rewriteOf(response), routing.MAINTENANCE_PATH, path);
    assert.equal(response.headers.get('cache-control'), 'private, no-store, max-age=0', path);
    assert.equal(response.cookies.get('elchi_variant'), undefined, path);
    assert.equal(response.headers.get(`x-middleware-request-${routing.VARIANT_HEADER}`), null, path);
  }
  // Huquqiy sahifalar va /healthz texnik ishlar paytida ham ochiladi.
  for (const path of ['/oferta', '/maxfiylik', '/qaytarish', '/healthz']) assert.equal(rewriteOf(handle(request(path), () => 0, env)), null, path);
  // O‘chiq bo‘lsa — oddiy variant tanlovi.
  assert.equal(rewriteOf(handle(request('/k7Qm2x'), () => 0, {})), null);
  assert.equal(handle(request('/k7Qm2x'), () => 0, {}).cookies.get('elchi_variant')?.value, 's1');
});

test('huquqiy va texnik ishlar yo‘llari sotuvchi sahifasi kodi emas (backendga so‘rov ketmaydi)', () => {
  for (const path of ['/oferta', '/maxfiylik', '/qaytarish', '/texnik-ishlar', '/healthz']) assert.deepEqual(routing.classifyPath(path), { kind: 'other' }, path);
  for (const href of Object.values(legal.LEGAL_HREF)) assert.ok(routing.RESERVED_PATHS.has(href.slice(1)), href);
  assert.deepEqual([...routing.LEGAL_PATHS].sort(), Object.values(legal.LEGAL_HREF).sort());
});

test('huquqiy sahifalar: CDN yangi deploydan keyin eski matnni bir yil saqlamaydi (qisqa umumiy kesh), cookie yo‘q', () => {
  for (const path of routing.LEGAL_PATHS) {
    const response = handle(request(path), () => 0, {});
    assert.equal(response.headers.get('cache-control'), routing.LEGAL_CACHE_CONTROL, path);
    assert.equal(response.cookies.get('elchi_variant'), undefined, path);
  }
  assert.equal(handle(request('/healthz'), () => 0, {}).headers.get('cache-control'), null);
});

test('404-2: backend 410 — o‘chirilgan sahifa, 404 — yo‘q; mock «mockOchirilgan»', async () => {
  assert.equal(await backend.getLanding('eski', {}, live, respond(410)), backend.LANDING_REMOVED);
  assert.equal(await backend.getLanding('nomalum', {}, live, respond(404)), null);
  await assert.rejects(backend.getLanding('x', {}, live, respond(409)), (error) => error.status === 409);
  const never = async () => { throw new Error('mock rejimida backend chaqirilmaydi'); };
  assert.equal(await backend.getLanding(MOCK_REMOVED_CODE, {}, { ...live, mock: true }, never), backend.LANDING_REMOVED);
});

test('rozilik versiyasi = huquqiy matnlar versiyasi (formada «Ommaviy oferta» shu versiyaga havola)', () => {
  assert.equal(form.CONSENT_VERSION, legal.LEGAL_VERSION);
  assert.match(legal.LEGAL_VERSION, /^\d{4}-\d{2}-\d{2}$/);
});

/** Sahifadagi barcha matn: bloklar, jadvallar, kartalar va havolalar. */
const textOf = (value) => (typeof value === 'string' ? value : Array.isArray(value) ? value.map(textOf).join(' ') : value && typeof value === 'object' ? Object.values(value).map(textOf).join(' ') : '');

test('TC3: maxfiylikda formadagi maydonlar — ism, telefon, viloyat, tuman, ko‘cha va uy', () => {
  const text = textOf(legal.MAXFIYLIK);
  for (const word of ['Ism', 'telefon', 'viloyat', 'tuman', 'ko‘cha va uy']) assert.ok(text.includes(word), word);
});

test('huquqiy va tizim matnlarida joy egasi («[…]», «[taklif]», EQ-) yo‘q', () => {
  for (const [name, page] of Object.entries({ OFERTA: legal.OFERTA, MAXFIYLIK: legal.MAXFIYLIK, QAYTARISH: legal.QAYTARISH, TEXNIK: legal.TEXNIK, NOT_FOUND_REMOVED: legal.NOT_FOUND_REMOVED, FOOT: legal.FOOT })) {
    const text = textOf(page);
    assert.doesNotMatch(text, /\[|\]|EQ-\d/, name);
  }
});

test('oferta: bo‘limlar 1…N, bandlar har bo‘limda 1 dan ketma-ket; mundarija id lari takrorlanmaydi', () => {
  for (const page of [legal.OFERTA, legal.MAXFIYLIK]) {
    const numbered = page.sections.filter((section) => section.n);
    assert.deepEqual(numbered.map((section) => section.n), numbered.map((_, index) => String(index + 1)));
    const ids = page.sections.map((section) => section.id);
    assert.equal(new Set(ids).size, ids.length);
  }
  for (const section of legal.OFERTA.sections) {
    const clauses = section.blocks.filter((block) => block.kind === 'clause').map((block) => block.n);
    assert.deepEqual(clauses, clauses.map((_, index) => `${section.n}.${index + 1}`), section.id);
  }
});
