import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { loadTypeScript } from './load-typescript.mjs';

const schemas = JSON.parse(fs.readFileSync(new URL('../contract/openapi.json', import.meta.url))).components.schemas;
function fixture(schema) {
  if (schema.$ref) return fixture(schemas[schema.$ref.split('/').at(-1)]);
  if (schema.nullable) return null;
  if (Object.hasOwn(schema, 'example')) return schema.example;
  if (schema.allOf) return Object.assign({}, ...schema.allOf.map(fixture));
  if (schema.enum) return schema.enum[0];
  if (schema.type === 'array') return [];
  if (schema.type === 'object') return Object.fromEntries(Object.entries(schema.properties ?? {}).map(([name, value]) => [name, fixture(value)]));
  return schema.type === 'number' ? 1 : schema.type === 'boolean' ? false : 'test';
}
const product = fixture(schemas.StorefrontProductDto);
const page = { items: [product], total: 1, page: 1, limit: 5, totalPages: 1 };
const config = { env: { apiUrl: 'https://example.test/api/v1', apiTimeoutMs: 1000 } };
const client = () => loadTypeScript('src/lib/api.ts', { '@/config/env': config });
const { validateStorefrontProductsPageDto } = loadTypeScript('src/generated/api-validators.js');

test('SSR uses env base, encodes query, unwraps the envelope and validates generated types', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://example.test/api/v1/storefront/products?search=a%26b&page=1');
    assert.equal(options.cache, 'no-store');
    return Response.json({ statusCode: 200, data: page });
  });
  const { apiRequest } = client();
  assert.deepEqual(await apiRequest('/storefront/products', { params: { search: 'a&b', page: 1 }, validate: validateStorefrontProductsPageDto }), page);
});

test('browser uses same-origin proxy and session headers without exposing backend URL', async (t) => {
  const previousWindow = globalThis.window;
  globalThis.window = {};
  t.after(() => { if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow; });
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/backend/storefront/products?limit=5');
    assert.equal(options.headers.get('X-Session-Id'), 'guest-test');
    assert.equal(options.headers.get('Authorization'), 'Bearer override');
    return Response.json(page);
  });
  const { apiRequest } = loadTypeScript('src/lib/api.ts', {
    '@/config/env': config,
    '@/lib/session': { sessionHeaders: () => ({ 'X-Session-Id': 'guest-test' }) },
  });
  assert.deepEqual(await apiRequest('/storefront/products', { params: { limit: 5 }, headers: new Headers({ Authorization: 'Bearer override' }), validate: validateStorefrontProductsPageDto }), page);
});

test('proxy backend cookie’sini storefront domeniga moslaydi (Domain yo‘q, yo‘l proxy’ga, SameSite=Lax)', async () => {
  const { rewriteSetCookie, proxyBackend } = loadTypeScript('src/lib/backend-proxy.ts', {
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
    '@/config/env': { env: { apiUrl: 'https://api.test/api/v1' } },
    '@/lib/api': {
      ApiError: class ApiError extends Error {},
      apiResponse: async () => {
        const headers = new Headers({ 'content-type': 'application/json' });
        headers.append('Set-Cookie', 'access_token=abc; Domain=api.test; Path=/api/v1; HttpOnly; Secure; SameSite=None');
        headers.append('Set-Cookie', 'refresh_token=def; Path=/api/v1/auth; HttpOnly; Secure; SameSite=Strict');
        return new Response('{}', { status: 200, headers });
      },
    },
  });
  assert.equal(rewriteSetCookie('a=1; Path=/', '/api/v1'), 'a=1; Path=/; SameSite=Lax');
  assert.equal(rewriteSetCookie('a=1; Path=/api/v10', '/api/v1'), 'a=1; Path=/api/v10; SameSite=Lax');
  const request = { method: 'POST', headers: new Headers(), text: async () => '{}', nextUrl: { searchParams: new URLSearchParams() } };
  const response = await proxyBackend(request, '/auth/login');
  assert.deepEqual(response.headers.getSetCookie(), [
    'access_token=abc; Path=/api/backend; HttpOnly; Secure; SameSite=Lax',
    'refresh_token=def; Path=/api/backend/auth; HttpOnly; Secure; SameSite=Lax',
  ]);
});

test('savat proksisi mehmon kalitini (x-session-id) va idempotency sarlavhasini backendga uzatadi', async () => {
  let forwarded;
  const { proxyBackend } = loadTypeScript('src/lib/backend-proxy.ts', {
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
    '@/lib/api': {
      ApiError: class ApiError extends Error {},
      apiResponse: async (path, options) => { forwarded = { path, options }; return Response.json({ items: [], totalAmount: 0, totalQuantity: 0 }, { status: 201 }); },
    },
  });
  const request = {
    method: 'POST',
    headers: new Headers({ 'X-Session-Id': 'guest-1', 'Idempotency-Key': 'request-1', 'Content-Type': 'application/json' }),
    text: async () => '{"productId":"42","quantity":1}',
    nextUrl: { searchParams: new URLSearchParams() },
  };
  const response = await proxyBackend(request, '/storefront/cart/items');
  assert.equal(response.status, 201);
  assert.equal(forwarded.options.headers.get('x-session-id'), 'guest-1');
  assert.equal(forwarded.options.headers.get('idempotency-key'), 'request-1');
});

test('offline, 404, 500 and proxy timeout produce explicit API error kinds', async (t) => {
  const { apiRequest } = client();
  const mockedFetch = t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('offline'); });
  await assert.rejects(apiRequest('/storefront/products'), { kind: 'network', status: 0 });
  mockedFetch.mock.mockImplementation(async () => new Response('not found', { status: 404 }));
  await assert.rejects(apiRequest('/storefront/products'), { kind: 'not_found', status: 404 });
  mockedFetch.mock.mockImplementation(async () => Response.json({ message: ['a', 'b'] }, { status: 500 }));
  await assert.rejects(apiRequest('/storefront/products'), { kind: 'http', status: 500, message: 'a, b' });
  mockedFetch.mock.mockImplementation(async () => Response.json({ message: 'timeout' }, { status: 504 }));
  await assert.rejects(apiRequest('/storefront/products'), { kind: 'timeout', status: 504 });
});

test('deadline includes response body and differs from user cancellation', async (t) => {
  const { apiRequest } = client();
  t.mock.method(globalThis, 'fetch', async (_url, { signal }) => ({
    status: 200,
    arrayBuffer: () => new Promise((resolve, reject) => {
      if (signal.aborted) reject(signal.reason);
      else signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    }),
  }));
  await assert.rejects(apiRequest('/storefront/products', { timeoutMs: 10 }), { kind: 'timeout' });
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(apiRequest('/storefront/products', { signal: controller.signal }), { kind: 'aborted' });
});

test('bad JSON, HTML success and incompatible product fields cannot silently succeed', async (t) => {
  const { apiRequest } = client();
  const mockedFetch = t.mock.method(globalThis, 'fetch', async () => new Response('{', { headers: { 'Content-Type': 'application/json' } }));
  await assert.rejects(apiRequest('/storefront/products'), { kind: 'invalid_response' });
  mockedFetch.mock.mockImplementation(async () => new Response('<html/>'));
  await assert.rejects(apiRequest('/storefront/products'), { kind: 'invalid_response' });
  mockedFetch.mock.mockImplementation(async () => Response.json({ ...page, items: [{ ...product, price: 'wrong' }] }));
  await assert.rejects(apiRequest('/storefront/products', { validate: validateStorefrontProductsPageDto }), { kind: 'invalid_response' });
  mockedFetch.mock.mockImplementation(async () => Response.json({ ...page, items: [{ id: 'only-id' }] }));
  await assert.rejects(apiRequest('/storefront/products', { validate: validateStorefrontProductsPageDto }), { kind: 'invalid_response' });
});

test('204 is accepted for mutations but rejected when a catalog is required', async (t) => {
  const { apiRequest } = client();
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  assert.equal(await apiRequest('/storefront/cart/items/1', { method: 'DELETE' }), undefined);
  await assert.rejects(apiRequest('/storefront/products', { validate: validateStorefrontProductsPageDto }), { kind: 'invalid_response' });
});

test('invalid configuration and upstream path escapes never send a request', async (t) => {
  const mockedFetch = t.mock.method(globalThis, 'fetch', async () => { throw new Error('must not fetch'); });
  const { apiRequest } = client();
  for (const path of ['https://evil.test', '//evil.test', '/%2e%2e/private', '/invalid%']) {
    await assert.rejects(apiRequest(path), { kind: 'configuration' });
  }
  const invalidClient = loadTypeScript('src/lib/api.ts', { '@/config/env': { env: { apiUrl: '', apiTimeoutMs: 1000 } } });
  await assert.rejects(invalidClient.apiRequest('/storefront/products'), { kind: 'configuration' });
  assert.equal(mockedFetch.mock.callCount(), 0);
});

function withWindow(t, value = {}) {
  const previousWindow = globalThis.window;
  globalThis.window = { dispatchEvent: () => true, ...value };
  t.after(() => { if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow; });
  return globalThis.window;
}

test('CSRF: brauzer so‘rovlari X-Requested-With bilan ketadi, SSR uni o‘zi yasamaydi', async (t) => {
  const seen = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => { seen.push(options.headers.get('X-Requested-With')); return Response.json({}); });
  await client().apiRequest('/storefront/cart/items', { method: 'POST', body: {} });
  withWindow(t);
  const browser = loadTypeScript('src/lib/api.ts', { '@/config/env': config, '@/lib/session': { sessionHeaders: () => ({}) } });
  await browser.apiRequest('/storefront/cart/items', { method: 'POST', body: {} });
  assert.deepEqual(seen, [null, 'XMLHttpRequest']);
});

test('proxy CSRF, X-Forwarded-For (o‘zgartirmasdan) va X-Forwarded-Proto ni uzatadi, o‘zi qo‘shmaydi', async () => {
  const forwarded = [];
  const { proxyBackend } = loadTypeScript('src/lib/backend-proxy.ts', {
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
    '@/lib/api': { ApiError: class ApiError extends Error {}, apiResponse: async (_path, options) => { forwarded.push(options.headers); return Response.json({}); } },
  });
  const request = (headers) => ({ method: 'POST', headers: new Headers(headers), text: async () => '{}', nextUrl: { searchParams: new URLSearchParams() } });
  await proxyBackend(request({ 'X-Requested-With': 'XMLHttpRequest', 'X-Forwarded-For': '203.0.113.9, 62.164.155.87', 'X-Forwarded-Proto': 'https' }), '/storefront/cart/items');
  assert.equal(forwarded[0].get('x-requested-with'), 'XMLHttpRequest');
  assert.equal(forwarded[0].get('x-forwarded-for'), '203.0.113.9, 62.164.155.87', 'mijoz yozgan qiymat ham, haqiqiy IP ham o‘z joyida');
  assert.equal(forwarded[0].get('x-forwarded-proto'), 'https');
  await proxyBackend(request({}), '/storefront/cart/items');
  assert.equal(forwarded[1].get('x-requested-with'), null, 'boshqa saytdan kelgan forma uchun sarlavha yasalmaydi');
  assert.equal(forwarded[1].get('x-forwarded-for'), null);
});
