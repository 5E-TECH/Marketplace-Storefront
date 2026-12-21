import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { loadTypeScript } from './load-typescript.mjs';

// SF-08 (LID-5): qurilma belgisi — birinchi kirishda HttpOnly cookie, lid so‘rovida `deviceId` (JS siz ham).
const require = createRequire(import.meta.url);
const { NextRequest } = require('next/server');
const device = loadTypeScript('src/lib/device.ts');
const { handle } = loadTypeScript('src/middleware.ts');
const form = loadTypeScript('src/lib/lead-form.ts');
const mock = loadTypeScript('src/lib/mock.ts');

const request = (path, headers = {}) => new NextRequest(`http://landing.test${path}`, { headers });
const deviceCookie = (response) => response.cookies.get(device.DEVICE_COOKIE);
const bytes = (value) => () => new Uint8Array(device.DEVICE_ID_BYTES).fill(value);
const never = () => { throw new Error('belgi qayta yaratilmasligi kerak'); };
const VALID = 'Qm9vZ2xlLWJlbGdpXzEy';

test('belgi: 16 tasodifiy bayt → base64url 22 belgi, backend formatiga mos (+, /, = yo‘q); har safar boshqa', () => {
  // 0xFB baytlari base64 da «+» va «/» beradi — URL ga xavfsiz belgilarga almashadi.
  const id = device.createDeviceId(bytes(0xfb));
  assert.equal(id, '-_v7-_v7-_v7-_v7-_v7-w');
  assert.match(id, device.DEVICE_ID_PATTERN);
  const ids = new Set(Array.from({ length: 1000 }, () => device.createDeviceId()));
  assert.equal(ids.size, 1000);
  for (const value of ids) assert.match(value, /^[A-Za-z0-9_-]{22}$/);
  assert.equal(device.DEVICE_COOKIE, 'elchi_did');
  assert.equal(device.DEVICE_COOKIE_MAX_AGE, 31_536_000);
});

test('belgi tekshiruvi: backend `LEAD_DEVICE_ID_PATTERN` (8–64, harf, raqam, - va _); boshqasi — null', () => {
  for (const value of [VALID, 'abcd1234', 'a'.repeat(64), 'A-b_C-d_']) assert.equal(device.readDeviceId(value), value, value);
  for (const value of ['abc1234', 'a'.repeat(65), 'abc.defgh', 'abc defgh', ' abcdefgh', 'abcdefgh\n', 'qurilma=1', 'ёёёёёёёё', '', null, undefined]) {
    assert.equal(device.readDeviceId(value), null, String(value));
  }
});

test('TC1: yangi brauzer — sotuvchi sahifasida 1 yillik HttpOnly, SameSite=Lax cookie yoziladi', () => {
  for (const path of ['/k7Qm2x', '/k7Qm2x/buyurtma', '/k7Qm2x/rahmat']) {
    const response = handle(request(path), () => 0, {}, bytes(7));
    const cookie = deviceCookie(response);
    assert.equal(cookie?.value, device.createDeviceId(bytes(7)), path);
    assert.equal(cookie.httpOnly, true, path);
    assert.equal(cookie.sameSite, 'lax', path);
    assert.equal(cookie.path, '/', path);
    assert.equal(cookie.maxAge, 31_536_000, path);
    assert.equal(cookie.secure, false, path);
    // Variant cookie’si avvalgidek: ikkala cookie bitta javobda.
    assert.equal(response.cookies.get('elchi_variant')?.value, 's1', path);
    assert.equal(response.headers.get('cache-control'), 'private, no-store, max-age=0', path);
  }
  assert.equal(deviceCookie(handle(request('/k7Qm2x', { 'x-forwarded-proto': 'https' }), () => 0, {}, bytes(7)))?.secure, true);
});

test('TC2: qayta kirish — o‘sha belgi, Set-Cookie yo‘q; buzuq belgi — yangisi yoziladi', () => {
  const again = handle(request('/k7Qm2x', { cookie: `elchi_variant=s3; elchi_did=${VALID}` }), never, {}, never);
  assert.equal(deviceCookie(again), undefined);
  assert.equal(again.headers.getSetCookie().length, 0);
  for (const broken of ['qisqa', 'a'.repeat(65), 'abc.defgh']) {
    const response = handle(request('/k7Qm2x', { cookie: `elchi_variant=s3; elchi_did=${broken}` }), never, {}, bytes(9));
    assert.equal(deviceCookie(response)?.value, device.createDeviceId(bytes(9)), broken);
    assert.equal(response.cookies.get('elchi_variant'), undefined, broken);
  }
});

test('belgi faqat sotuvchi sahifasida: huquqiy (CDN keshi), texnik, ichki yo‘l va healthz da cookie yo‘q', () => {
  for (const path of ['/oferta', '/maxfiylik', '/qaytarish', '/healthz', '/texnik-ishlar', '/v/s1/k7Qm2x', '/a/b']) {
    assert.equal(handle(request(path), () => 0, {}, never).headers.getSetCookie().length, 0, path);
  }
  for (const path of ['/k7Qm2x', '/k7Qm2x/buyurtma']) {
    assert.equal(handle(request(path), () => 0, { MAINTENANCE: 'true' }, never).headers.getSetCookie().length, 0, `texnik ishlar ${path}`);
  }
});

const fd = (entries) => { const data = new FormData(); for (const [key, value] of entries) data.append(key, value); return data; };
const base = [['code', 'k7Qm2x'], ['variant', 's1'], ['ism', 'Aziza'], ['telefon', '90 123 45 67'], ['rozilik', '1'], ['districtSoato', '1730405'], ['addressLine', 'Turkiston ko‘chasi, 27-uy']];

test('lid so‘rovi: to‘g‘ri belgi — `deviceId`; yo‘q, bo‘sh yoki buzuq — maydon yuborilmaydi (backend 400 bermasin)', () => {
  const parsed = { ...form.readForm(fd(base), null), code: 'k7Qm2x' };
  const plain = form.buildLead(parsed, '1730');
  assert.equal('deviceId' in plain, false);
  assert.deepEqual(form.buildLead(parsed, '1730', VALID), { ...plain, deviceId: VALID });
  for (const broken of [undefined, null, '', 'qisqa', 'a'.repeat(65), 'abc defgh']) {
    assert.equal('deviceId' in form.buildLead(parsed, '1730', broken), false, String(broken));
  }
  // Forma maydoni sifatida yuborilgan `deviceId` e’tiborga olinmaydi — belgi faqat cookie’dan.
  const forged = { ...form.readForm(fd([...base, ['deviceId', 'soxta-belgi-123']]), null), code: 'k7Qm2x' };
  assert.equal('deviceId' in form.buildLead(forged, '1730'), false);
});

test('mock backend kabi: buzuq `deviceId` — 400 maydon nomi bilan, forma uni server xatosi deb ko‘rsatardi', () => {
  const lead = { ...form.buildLead({ ...form.readForm(fd(base), null), code: 'k7Qm2x' }, '1730'), deviceId: 'abc.defgh' };
  const result = mock.mockCreateLead(lead);
  assert.deepEqual(result.kind, 'invalid');
  assert.deepEqual(result.fields, ['deviceId']);
  assert.equal(form.errorsFromBackend(result.fields, result.messages), null);
  assert.equal(mock.mockCreateLead({ ...lead, deviceId: '   ' }).kind, 'created', 'bo‘sh — yuborilmagan');
  assert.equal(mock.mockCreateLead({ ...lead, deviceId: VALID }).kind, 'created');
});

/** Server Action: `cookies()` va `headers()` — Next so‘rov ombori o‘rnida; backend — yozib oluvchi. */
function loadAction(jar) {
  const sent = [];
  const set = [];
  class Redirect extends Error { constructor(url) { super(url); this.url = url; } }
  const store = { get: (name) => (Object.hasOwn(jar, name) ? { name, value: jar[name] } : undefined), set: (...args) => set.push(args) };
  const backend = loadTypeScript('src/lib/backend.ts');
  const { submitLead } = loadTypeScript('src/app/actions.ts', {
    'next/headers': {
      cookies: async () => store,
      headers: async () => new Headers({ referer: 'https://sotuv.example/k7Qm2x?sub1=abc', 'user-agent': 'Sinov', 'x-forwarded-for': '203.0.113.7' }),
    },
    'next/navigation': { redirect: (url) => { throw new Redirect(url); } },
    '@/lib/backend': {
      BackendError: backend.BackendError,
      getRegionTree: async () => mock.MOCK_REGIONS,
      createLead: async (body, client) => { sent.push({ body, client }); return { kind: 'created', leadId: '7001', duplicate: false }; },
    },
  });
  const submit = async (entries) => {
    try { await submitLead(form.initialFormState(), fd(entries)); } catch (error) { if (!(error instanceof Redirect)) throw error; return error.url; }
    return null;
  };
  return { sent, set, submit };
}

test('TC1 va JS siz: Server Action belgini cookie’dan oladi va lid so‘roviga qo‘shadi (oddiy POST — `js` maydonisiz)', async () => {
  const { sent, set, submit } = loadAction({ elchi_variant: 's1', elchi_did: VALID });
  assert.equal(await submit(base), '/k7Qm2x/rahmat');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].body.deviceId, VALID);
  assert.equal(sent[0].body.code, 'k7Qm2x');
  assert.deepEqual(sent[0].client, { forwardedFor: '203.0.113.7', userAgent: 'Sinov' });
  // «Rahmat» cookie’si avvalgidek yoziladi.
  assert.equal(set[0][0], 'elchi_ariza');

  // JS bilan yuborish ham xuddi shu Server Action — belgi bir xil.
  const withJs = loadAction({ elchi_did: VALID });
  await withJs.submit([...base, ['js', '1']]);
  assert.equal(withJs.sent[0].body.deviceId, VALID);
});

test('Server Action: cookie yo‘q yoki buzuq — lid belgisiz yoziladi (forma ishlayveradi)', async () => {
  for (const jar of [{}, { elchi_did: 'qisqa' }, { elchi_did: 'abc.defgh' }]) {
    const { sent, submit } = loadAction(jar);
    assert.equal(await submit(base), '/k7Qm2x/rahmat', JSON.stringify(jar));
    assert.equal('deviceId' in sent[0].body, false, JSON.stringify(jar));
  }
});
