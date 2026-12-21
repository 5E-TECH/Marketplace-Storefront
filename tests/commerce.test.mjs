import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTypeScript } from './load-typescript.mjs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const exists = (file) => fs.existsSync(new URL(`../${file}`, import.meta.url));

/** BE-34 `StorefrontProductDto` — kontraktdagi maydonlar bilan. */
const productDto = (overrides = {}) => ({
  id: '42', name: 'Simsiz quloqchinlar', subtitle: 'Bluetooth 5.3', description: 'Shovqinni pasaytiradi', images: ['/media/p/42.jpg', 'https://api.elchimarket.uz/media/p/42b.jpg'],
  videoUrl: null, category: { id: '1', name: 'Elektronika' }, attributes: [{ name: 'Rang', value: 'Qora' }, { name: ' ', value: 'bo‘sh' }],
  isBad: false, price: 262000, deliveryToCenter: 30000, deliveryToAddress: 40000, inStock: true, ...overrides,
});
// BE-131 savat javobi: bo‘sh savatda `weightGrams: 0`, `delivery` va `grandTotal` null; to‘la savatda sukut — katalog hisoblamagan holat (null).
const cartDto = (items = [], parcel = {}) => ({ items, totalAmount: items.reduce((sum, item) => sum + item.lineTotal, 0), totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0), weightGrams: items.length ? null : 0, delivery: null, grandTotal: null, ...parcel });
const cartLine = (overrides = {}) => ({ id: '901', productId: '42', productName: 'Simsiz quloqchinlar', imageUrl: '/media/p/42.jpg', quantity: 2, unitPrice: 262000, lineTotal: 524000, ...overrides });
const product = { id: '42', name: 'Simsiz quloqchinlar', price: 262000, images: [] };

/** Haqiqiy apiRequest kabi: javob berilgan validator bilan tekshiriladi. */
const recordingApi = (respond) => {
  const calls = [];
  return {
    calls,
    apiRequest: async (path, options = {}) => {
      calls.push([path, options]);
      const payload = await respond(path, options);
      if (options.validate && !options.validate(payload)) throw new Error('Backend javobi OpenAPI kontraktiga mos emas');
      return payload;
    },
  };
};

function withStorage(t, initial = {}) {
  const stored = new Map(Object.entries(initial));
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key) => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, String(value)), removeItem: (key) => stored.delete(key) } });
  t.after(() => { if (original) Object.defineProperty(globalThis, 'localStorage', original); else delete globalThis.localStorage; });
  return stored;
}

test('product image URLs only allow local assets and the configured marketplace media host', () => {
  const { getSafeImageSrc } = loadTypeScript('src/lib/product-storage.ts');
  assert.equal(getSafeImageSrc('/placeholder-product.svg'), '/placeholder-product.svg');
  assert.equal(getSafeImageSrc('https://api.elchimarket.uz/media/products/phone.jpg'), 'https://api.elchimarket.uz/media/products/phone.jpg');
  assert.equal(getSafeImageSrc('https://untrusted.example/track.jpg'), '/placeholder-product.svg');
  assert.equal(getSafeImageSrc('javascript:alert(1)'), '/placeholder-product.svg');
});

test('rasm hostlari next.config’dagi MEDIA_BASE_URL ro‘yxatidan olinadi', (t) => {
  const original = process.env.NEXT_PUBLIC_IMAGE_HOSTS;
  process.env.NEXT_PUBLIC_IMAGE_HOSTS = 'api.elchimarket.uz,cdn.elchimarket.uz,127.0.0.1:4010';
  t.after(() => { if (original === undefined) delete process.env.NEXT_PUBLIC_IMAGE_HOSTS; else process.env.NEXT_PUBLIC_IMAGE_HOSTS = original; });
  const { getSafeImageSrc } = loadTypeScript('src/lib/product-storage.ts');
  assert.equal(getSafeImageSrc('https://cdn.elchimarket.uz/p/1.jpg'), 'https://cdn.elchimarket.uz/p/1.jpg');
  assert.equal(getSafeImageSrc('http://127.0.0.1:4010/media/1.jpg'), 'http://127.0.0.1:4010/media/1.jpg');
  assert.equal(getSafeImageSrc('http://127.0.0.1:9999/media/1.jpg'), '/placeholder-product.svg', 'boshqa port ruxsat etilmaydi');
  assert.equal(getSafeImageSrc('https://untrusted.example/x.jpg'), '/placeholder-product.svg');
});

test('SF-04 TC3: mehmon savati kaliti qurilmada saqlanadi, BE-34 formatida, eski kalit ko‘chiriladi', (t) => {
  const stored = withStorage(t, { elchi_cart_session_id: 'legacy-session-1234567' });
  const { getGuestSessionId, sessionHeaders } = loadTypeScript('src/lib/session.ts');
  assert.equal(getGuestSessionId(), 'legacy-session-1234567', 'eski nomdagi savat yo‘qolmaydi');
  assert.equal(stored.get('guest_session_id'), 'legacy-session-1234567');
  assert.equal(stored.has('elchi_cart_session_id'), false);
  assert.deepEqual(sessionHeaders(), { 'X-Session-Id': 'legacy-session-1234567' }, 'qayta yuklashda ham o‘sha kalit');

  stored.set('guest_session_id', 'bad id!');
  const fresh = getGuestSessionId();
  assert.match(fresh, /^[a-zA-Z0-9_-]{16,128}$/, 'yaroqsiz kalit BE-34 qabul qiladigan yangisiga almashadi');
  assert.equal(getGuestSessionId(), fresh);
});

test('SSR so‘rovida savat kaliti yo‘q — sarlavha ham qo‘shilmaydi', () => {
  const { sessionHeaders } = loadTypeScript('src/lib/session.ts');
  assert.deepEqual(sessionHeaders(), {});
});

test('SF-04 TC3: mehmon savati /storefront/cart ga ketadi, javob kontrakt bo‘yicha tekshiriladi', async () => {
  const api = recordingApi(() => cartDto([cartLine()]));
  const { cartService } = loadTypeScript('src/services/cart.service.ts', { '@/lib/api': api });
  const cart = await cartService.add({ product, quantity: 2 });
  await cartService.get();
  await cartService.update('901', 3);
  await cartService.remove('9 01');
  await cartService.clear();
  assert.deepEqual(api.calls.map(([path, options]) => [path, options.method ?? 'GET', options.body]), [
    ['/storefront/cart/items', 'POST', { productId: '42', quantity: 2 }],
    ['/storefront/cart', 'GET', undefined],
    ['/storefront/cart/items/901', 'PATCH', { quantity: 3 }],
    ['/storefront/cart/items/9%2001', 'DELETE', undefined],
    ['/storefront/cart', 'DELETE', undefined],
  ]);
  assert.ok(api.calls.every(([, options]) => options.validate(cartDto([])) && !options.validate({ items: [{ id: '1', variantId: 'v' }] })), 'har javob StorefrontCartDto bilan tekshiriladi');
  assert.deepEqual(cart, { items: [{ id: '901', productId: '42', name: 'Simsiz quloqchinlar', image: '/media/p/42.jpg', unitPrice: 262000, quantity: 2, lineTotal: 524000 }], totalAmount: 524000, totalQuantity: 2, parcel: null });
});

test('QA 12-16: savat javobidagi posilka hisobi (BE-131 `delivery.options`, `weightGrams`, `grandTotal`) — GET, POST, PATCH, DELETE', async () => {
  const lines = [cartLine({ productId: '2', productName: 'Aqlli soat', quantity: 2, unitPrice: 170000, lineTotal: 340000 })];
  // Backend b0e9ab7 javobi (sukut `whereDeliver=CENTER`): 2×2 kg, «Qisman» — 34 000 / 54 000, «Jami» 374 000.
  const heavy = cartDto(lines, { weightGrams: 4000, delivery: { whereDeliver: 'CENTER', fee: 34000, mode: 'PARTIAL', options: { CENTER: 34000, ADDRESS: 54000 } }, grandTotal: 374000 });
  const parcel = { delivery: { center: 34000, address: 54000 }, weightGrams: 4000, grandTotal: { whereDeliver: 'CENTER', goods: 340000, amount: 374000 } };
  let response = heavy;
  const api = recordingApi(() => response);
  const { cartService } = loadTypeScript('src/services/cart.service.ts', { '@/lib/api': api });
  for (const call of [() => cartService.get(), () => cartService.add({ product, quantity: 1 }), () => cartService.update('901', 2), () => cartService.remove('901'), () => cartService.clear()]) {
    assert.deepEqual((await call()).parcel, parcel, 'GET, POST, PATCH, DELETE');
  }
  assert.ok(api.calls.every(([, options]) => options.validate(heavy) && !('params' in options)), 'kontraktga mos; `whereDeliver` yuborilmaydi (sukut CENTER)');

  // `?whereDeliver=ADDRESS` javobi ham xuddi shu ikki turni beradi; «Jami» endi eshikkacha uchun.
  response = cartDto(lines, { weightGrams: 4000, delivery: { whereDeliver: 'ADDRESS', fee: 54000, mode: 'PARTIAL', options: { CENTER: 34000, ADDRESS: 54000 } }, grandTotal: 394000 });
  assert.deepEqual((await cartService.get()).parcel.grandTotal, { whereDeliver: 'ADDRESS', goods: 340000, amount: 394000 });

  response = cartDto(lines);
  assert.equal((await cartService.get()).parcel, null, 'katalog hisoblamadi: delivery, weightGrams va grandTotal null');
  response = cartDto([]);
  assert.equal((await cartService.get()).parcel, null, 'bo‘sh savat: weightGrams 0');
  response = cartDto(lines, { weightGrams: 4000 });
  assert.deepEqual((await cartService.get()).parcel, { delivery: null, weightGrams: 4000, grandTotal: null });
  // Katalog ikkinchi turni bermasa (`options: null`) — bitta tur bilan aralashtirilmaydi, savat taxmin qiladi.
  response = cartDto(lines, { weightGrams: 4000, delivery: { whereDeliver: 'CENTER', fee: 34000, mode: 'PARTIAL', options: null }, grandTotal: 374000 });
  assert.deepEqual((await cartService.get()).parcel, { delivery: null, weightGrams: 4000, grandTotal: null });
  for (const bad of [{ options: { CENTER: -1, ADDRESS: 54000 } }, { options: { CENTER: 34000 } }]) {
    response = cartDto(lines, { delivery: { whereDeliver: 'CENTER', fee: 34000, mode: 'PARTIAL', ...bad }, grandTotal: 374000 });
    assert.equal((await cartService.get()).parcel, null, JSON.stringify(bad));
  }
});

test('QA 12-16: kontrakt b0e9ab7 — savat javobi BE-131 maydonlarisiz yoki eski taklif shaklida (`delivery.center`) rad etiladi', () => {
  const { validateStorefrontCartDto } = loadTypeScript('src/generated/api-validators.js');
  const lines = [cartLine()];
  assert.equal(validateStorefrontCartDto(cartDto(lines, { weightGrams: 800, delivery: { whereDeliver: 'CENTER', fee: 30000, mode: 'PARTIAL', options: { CENTER: 30000, ADDRESS: 50000 } }, grandTotal: 554000 })), true);
  const { weightGrams, delivery, grandTotal, ...legacy } = cartDto(lines);
  assert.equal(validateStorefrontCartDto(legacy), false, `${weightGrams} ${delivery} ${grandTotal}`);
  assert.equal(validateStorefrontCartDto(cartDto(lines, { delivery: { center: 30000, address: 50000 } })), false);
  assert.equal(validateStorefrontCartDto(cartDto(lines, { delivery: { whereDeliver: 'HOME', fee: 30000, mode: 'PARTIAL', options: null } })), false, 'whereDeliver enum');
});

test('savat qatorida rasm bo‘lmasa zaxira rasm; kontraktga mos bo‘lmagan javob rad etiladi', async () => {
  let response = cartDto([cartLine({ imageUrl: null })]);
  const api = recordingApi(() => response);
  const { cartService } = loadTypeScript('src/services/cart.service.ts', { '@/lib/api': api });
  assert.equal((await cartService.get()).items[0].image, '/placeholder-product.svg');
  response = { items: [{ id: '1', productId: '1', variantId: 'v', shopId: '3', quantity: 1 }] };
  await assert.rejects(cartService.get(), /kontraktiga mos emas/);
});

test('invalid cart quantities never reach the backend (BE-34: 1–1000)', async () => {
  let requests = 0;
  const { cartService } = loadTypeScript('src/services/cart.service.ts', {
    '@/lib/api': { apiRequest: async () => { requests++; } },
  });
  for (const quantity of [0, -1, 1.5, 1001, Infinity, NaN]) {
    await assert.rejects(cartService.add({ product, quantity }));
    await assert.rejects(cartService.update('a', quantity));
  }
  assert.equal(requests, 0);
});

test('savat hisobi joriy (optimistik) miqdordan: bitta posilka, do‘kon bo‘yicha guruh yo‘q', () => {
  const { cartTotals } = loadTypeScript('src/services/cart.service.ts', { '@/lib/api': {} });
  assert.deepEqual(cartTotals([
    { id: '1', productId: '1', name: 'A', image: '', unitPrice: 100, quantity: 3, lineTotal: 100 },
    { id: '2', productId: '2', name: 'B', image: '', unitPrice: 50, quantity: 1, lineTotal: 50 },
  ]), { quantity: 4, subtotal: 350 });
});

test('SF-04 TC3: savat sahifasi — hamma tovar bitta posilkada, do‘kon guruhi va tanlash belgisi yo‘q', () => {
  const items = [
    { id: '1', productId: '42', name: 'Simsiz quloqchinlar', image: '/a.png', unitPrice: 262000, quantity: 1, lineTotal: 262000 },
    { id: '2', productId: '43', name: 'Elektr choynak', image: '/b.png', unitPrice: 323000, quantity: 2, lineTotal: 646000 },
  ];
  const cart = { items, quantity: 3, subtotal: 908000, ready: true, loading: false, loadFailed: false, lineError: null, inlineErrors: () => () => {}, refresh: async () => {}, tryAdd: async () => ({ ok: true }), update: async () => {}, remove: async () => true };
  const { cartSummary } = loadTypeScript('src/lib/cart-view.ts');
  const { CartView } = loadTypeScript('src/components/cart/cart-view.tsx', {
    'next/navigation': { useRouter: () => ({ push() {}, back() {} }) },
    'next/link': { __esModule: true, default: ({ href, children, className }) => React.createElement('a', { href, className }, children) },
    'next/image': { __esModule: true, default: () => null },
    '@/providers/cart-provider': { useCart: () => cart, useCartActions: () => cart },
    // Qatorlar mahsulotini olib bo‘lmadi — savatdagi surat bilan ko‘rinadi.
    './use-line-products': { useCartSummary: (lines) => ({ summary: cartSummary(lines, { 42: { status: 'error' }, 43: { status: 'error' } }), pending: false }) },
    '../product-card': { MAX_QUANTITY: 1000, ProductCard: () => null },
  });
  const html = renderToStaticMarkup(React.createElement(CartView, { pool: [] }));
  assert.equal(html.match(/data-testid="cart-parcel"/g)?.length, 1, 'bitta posilka');
  assert.equal(html.match(/data-testid="cart-item"/g)?.length, 2);
  assert.match(html, /Hammasi bitta posilkada/);
  assert.doesNotMatch(html, /type="checkbox"|cart-seller-group|do‘kon/i);
  assert.doesNotMatch(html, /href="\/checkout"|href="\/login"/, 'eski checkout va kirish havolalari yo‘q');
});

test('BE-34 mahsuloti UI ga: nisbiy rasm API domeniga, bo‘sh xususiyat tushadi, qoldiq noma’lum bo‘lsa null', () => {
  const { normalizeProduct } = loadTypeScript('src/services/product.service.ts', {
    '@/config/env': { env: { apiUrl: 'https://api.elchimarket.uz/api/v1' } },
    '@/lib/api': { ApiError: class ApiError extends Error {}, apiRequest: async () => ({}) },
  });
  const item = normalizeProduct(productDto({ inStock: null, isBad: true }));
  assert.deepEqual(item.images, ['https://api.elchimarket.uz/media/p/42.jpg', 'https://api.elchimarket.uz/media/p/42b.jpg']);
  assert.equal(item.image, item.images[0]);
  assert.deepEqual(item.attributes, [{ name: 'Rang', value: 'Qora' }]);
  assert.deepEqual(item.categoryInfo, { id: '1', name: 'Elektronika' });
  assert.equal(item.inStock, null);
  assert.equal(item.isBad, true);
  assert.equal(normalizeProduct(productDto({ images: [] })).image, '/placeholder-product.svg');
  assert.equal('shop' in item || 'variants' in item || 'rating' in item, false, 'do‘kon, variant va reyting yo‘q');
});

test('katalog filtrlari BE-34 ga uzatiladi; buzuq bitta yozuv butun ro‘yxatni bo‘shatmaydi', async () => {
  const api = recordingApi(() => ({ items: [productDto(), { id: 'buzuq' }], total: 2, page: 2, limit: 20, totalPages: 1 }));
  const { productService } = loadTypeScript('src/services/product.service.ts', {
    '@/config/env': { env: { apiUrl: 'https://api.test/api/v1' } },
    '@/lib/api': { ApiError: class ApiError extends Error {}, apiRequest: api.apiRequest },
  });
  const result = await productService.list({ search: 'quloq', categoryId: 1, minPrice: 1000, maxPrice: 900000, inStock: true, sort: 'price:asc', page: 2, limit: 20 });
  assert.deepEqual(api.calls[0][0], '/storefront/products');
  assert.deepEqual(api.calls[0][1].params, { search: 'quloq', categoryId: '1', minPrice: 1000, maxPrice: 900000, inStock: true, sort: 'price:asc', page: 2, limit: 20 });
  assert.deepEqual(result.data.map((item) => item.id), ['42']);
  assert.equal(result.source, 'api');
});

test('mahsulot sahifasi: o‘zi va «related» javoni bitta so‘rovda; o‘zi javonda takrorlanmaydi', async () => {
  const api = recordingApi(() => ({ ...productDto(), related: [productDto({ id: '43', name: 'Choynak' }), productDto()] }));
  const { productService } = loadTypeScript('src/services/product.service.ts', {
    '@/config/env': { env: { apiUrl: 'https://api.test/api/v1' } },
    '@/lib/api': { ApiError: class ApiError extends Error {}, apiRequest: api.apiRequest },
  });
  const details = await productService.getById('42');
  assert.equal(api.calls.length, 1);
  assert.equal(api.calls[0][0], '/storefront/products/42');
  assert.equal(details.product.name, 'Simsiz quloqchinlar');
  assert.deepEqual(details.related.map((item) => item.id), ['43']);
});

test('product outages are not reported as missing products', async () => {
  class ApiError extends Error { constructor(status) { super('backend failure'); this.status = status; } }
  let status = 503;
  const { productService } = loadTypeScript('src/services/product.service.ts', {
    '@/config/env': { env: { apiUrl: 'https://example.test' } },
    '@/lib/api': { ApiError, apiRequest: async () => { throw new ApiError(status); } },
  });
  await assert.rejects(productService.getById(1), { status: 503 });
  status = 404;
  assert.equal(await productService.getById(1), null);
});

test('API client preserves Headers authorization when sending JSON', async (t) => {
  t.mock.method(globalThis, 'fetch', async (_url, init) => {
    assert.equal(init.headers.get('Authorization'), 'Bearer test');
    assert.equal(init.headers.get('Content-Type'), 'application/json');
    assert.equal(init.body, '{"name":"test"}');
    return Response.json({ ok: true });
  });
  const { apiRequest } = loadTypeScript('src/lib/api.ts', { '@/config/env': { env: { apiUrl: 'https://example.test/api/v1', apiTimeoutMs: 1000 } } });
  assert.deepEqual(await apiRequest('/products', { method: 'POST', body: { name: 'test' }, headers: new Headers({ Authorization: 'Bearer test' }) }), { ok: true });
});

test('catalog query keeps shareable filters and only accepts backend sort values', () => {
  const { catalogHref, parseCatalogQuery, activeFilterCount } = loadTypeScript('src/lib/catalog-query.ts');
  assert.deepEqual(parseCatalogQuery({ search: '  iphone  ', sort: 'price:asc', page: '3', minPrice: '100' }, 'phones'), {
    search: 'iphone', categoryId: 'phones', minPrice: 100, maxPrice: undefined, sort: 'price:asc', page: 3, limit: 24,
  });
  assert.equal(parseCatalogQuery({ sort: 'price:drop table', page: '-4' }).sort, 'createdAt:desc');
  assert.equal(parseCatalogQuery({ sort: 'price:drop table', page: '-4' }).page, 1);
  assert.equal(parseCatalogQuery({ q: '  telefon  ', search: 'ignored' }).search, 'telefon');
  // Teskari oraliq almashtiriladi (BE-34 400 qaytaradi), manfiy va kasr narx olinmaydi, «300 000» o‘qiladi.
  const swapped = parseCatalogQuery({ minPrice: '300 000', maxPrice: '150000', inStock: '1' });
  assert.equal(swapped.minPrice, 150000);
  assert.equal(swapped.maxPrice, 300000);
  assert.equal(swapped.inStock, true);
  assert.equal(activeFilterCount(swapped), 2);
  assert.equal(parseCatalogQuery({ minPrice: '-5', maxPrice: '1.5' }).minPrice, undefined);
  assert.equal(parseCatalogQuery({ inStock: '0' }).inStock, undefined);
  assert.equal(catalogHref('/katalog/telefonlar', { search: 'iphone 16', sort: 'price:asc', page: 3, limit: 24 }, { page: 2 }), '/katalog/telefonlar?search=iphone+16&sort=price%3Aasc&page=2');
  assert.equal(catalogHref('/qidiruv', { search: 'iphone 16', minPrice: 100, inStock: true, sort: 'price:asc', page: 1, limit: 24 }), '/qidiruv?q=iphone+16&minPrice=100&inStock=1&sort=price%3Aasc');
});

const catalogMocks = () => {
  const icon = () => null;
  return {
    'next/link': { __esModule: true, default: ({ href, children, className, ...rest }) => React.createElement('a', { href, className, 'aria-current': rest['aria-current'] }, children) },
    'next/navigation': { useRouter: () => ({ push() {}, refresh() {} }) },
    '@/services/search.service': { searchService: {} },
    '../product-card': { ProductCard: ({ product, className }) => React.createElement('article', { className: ['product-card', className].filter(Boolean).join(' ') }, product.name) },
    '../trust': { TrustRow: ({ className }) => React.createElement('ul', { className }) },
    './filter-panel': { FilterPanel: () => null },
    '../icons': new Proxy({}, { get: () => icon }),
  };
};
const catalogItem = (id, extra = {}) => ({ id: String(id), name: `Tovar ${id}`, price: 1000 * id, image: '', images: [], category: 'Uy', description: '', attributes: [], isBad: false, inStock: true, deliveryToCenter: 30000, deliveryToAddress: 40000, ...extra });
const catalogPage = (data, total = data.length, extra = {}) => ({ data, total, page: 1, limit: 24, totalPages: Math.ceil(total / 24), source: 'api', ...extra });

test('SF-05 katalog: 24 tadan, filtr chiplari, «Yana ko‘rsatish», «Boshqa bo‘limlardan» faqat ro‘yxat oxirida', () => {
  const { CatalogListing, filterChips } = loadTypeScript('src/components/catalog/catalog-listing.tsx', catalogMocks());
  assert.deepEqual(filterChips({ maxPrice: 300000, inStock: true }).map((chip) => chip.label), ['300 000 so‘mgacha', 'Faqat mavjud']);
  assert.deepEqual(filterChips({ minPrice: 150000, maxPrice: 300000 }).map((chip) => chip.label), ['150 000 – 300 000 so‘m']);
  assert.deepEqual(filterChips({ minPrice: 150000 }).map((chip) => chip.label), ['150 000 so‘mdan']);
  const query = { categoryId: '3', sort: 'createdAt:desc', page: 1, limit: 24 };
  const render = (props) => renderToStaticMarkup(React.createElement(CatalogListing, { kind: 'category', basePath: '/katalog/uy', title: 'Uy-ro‘zg‘or', label: 'Uy-ro‘zg‘or', crumbs: [{ label: 'Bosh sahifa', href: '/' }, { label: 'Uy-ro‘zg‘or' }], query, ...props }));

  // 30 tadan 24 tasi: «Yana ko‘rsatish» (JS siz ?page=2), «Boshqa bo‘limlardan» hali chiqmaydi.
  let html = render({ result: catalogPage(Array.from({ length: 24 }, (_, index) => catalogItem(index + 1)), 30), others: [catalogItem(99)] });
  assert.match(html, />30 ta tovar</);
  assert.match(html, /Uy-ro‘zg‘or: 30 tadan 24 tasi ko‘rsatildi/);
  assert.match(html, /href="\/katalog\/uy\?page=2"[^>]*>Yana ko‘rsatish/);
  assert.doesNotMatch(html, /Boshqa bo‘limlardan/);
  assert.match(html, /aria-current="true"[^>]*>Yangi kelganlar/, 'joriy saralash belgilangan');

  // Hammasi ko‘rindi: «Boshqa bo‘limlardan» oxirgi qatorning bo‘sh 3 ustunida, yonidagi karta cho‘ziladi.
  html = render({ result: catalogPage([1, 2, 3, 4, 5].map((id) => catalogItem(id))), others: [catalogItem(97), catalogItem(98), catalogItem(99, { inStock: false })] });
  assert.match(html, /Boshqa bo‘limlardan/);
  assert.match(html, /--rest:3/);
  assert.equal(html.match(/catalog-card--beside/g)?.length, 1);
  assert.match(html, /Uy-ro‘zg‘or: 5 tadan 5 tasi ko‘rsatildi/);
  assert.doesNotMatch(html, /Yana ko‘rsatish/);

  // Filtr bo‘yicha bo‘sh: «Hech narsa topilmadi», «Filtrlarni tozalash», chiplar va «Filtrlar 2».
  html = render({ query: { ...query, maxPrice: 150000, inStock: true }, result: catalogPage([]), others: [catalogItem(99)] });
  assert.match(html, /Hech narsa topilmadi/);
  assert.match(html, /Filtrlarni tozalash/);
  assert.match(html, /Filtrni olib tashlash: 150 000 so‘mgacha/);
  assert.match(html, /Filtrni olib tashlash: Faqat mavjud/);
  assert.match(html, /catalog-filter__badge[^>]*>2</);

  // Server javob bermadi: qizil xabar va «Qayta urinish», tovar soni chiqmaydi.
  html = render({ result: catalogPage([], 0, { source: 'unavailable', error: 'x' }) });
  assert.match(html, /Tovarlarni yuklab bo‘lmadi\. Internetni tekshirib, qayta urinib ko‘ring\./);
  assert.match(html, /Qayta urinish/);
  assert.doesNotMatch(html, /ta tovar</);
});

test('SF-05 qidiruv: natijasiz — boshqa so‘z, 3 ta bo‘lim va «Balki bular kerakdir»; «Vaqtincha yo‘q» oxirida', () => {
  const { CatalogListing } = loadTypeScript('src/components/catalog/catalog-listing.tsx', catalogMocks());
  const query = { search: 'muzlatgich', sort: 'createdAt:desc', page: 1, limit: 24 };
  const categories = [{ id: '1', name: 'Elektronika', slug: 'elektronika', icon: '', children: [] }, { id: '2', name: 'Uy-ro‘zg‘or', slug: 'uy', icon: '', children: [] }];
  const html = renderToStaticMarkup(React.createElement(CatalogListing, { kind: 'search', basePath: '/qidiruv', title: '«muzlatgich» bo‘yicha natijalar', label: '«muzlatgich»', query, result: catalogPage([]), fallback: { categories, products: [catalogItem(1)] } }));
  assert.match(html, /<h1>«muzlatgich» bo‘yicha hech narsa topilmadi<\/h1>/);
  assert.match(html, /Boshqa so‘z bilan qidiring yoki bo‘limni oching\./);
  assert.match(html, /href="\/katalog\/uy"/);
  assert.match(html, /Balki bular kerakdir/);
  assert.doesNotMatch(html, /catalog-controls/, 'natijasiz qidiruvda filtr va saralash yo‘q');

  const { inStockFirst } = loadTypeScript('src/services/product.service.ts', {
    '@/config/env': { env: { apiUrl: 'https://api.test/api/v1' } },
    '@/lib/api': { ApiError: class ApiError extends Error {}, apiRequest: async () => ({}) },
  });
  assert.deepEqual(inStockFirst([catalogItem(1, { inStock: false }), catalogItem(2), catalogItem(3, { inStock: null })]).map((item) => item.id), ['2', '3', '1']);
});

test('qidiruv takliflari katalogning o‘zidan (BE-34 da /storefront/search yo‘q), do‘kon nomisiz', async () => {
  let response = { items: [productDto()], total: 1, page: 1, limit: 6, totalPages: 1 };
  const api = recordingApi(() => response);
  const { searchService } = loadTypeScript('src/services/search.service.ts', { '@/lib/api': api });
  assert.deepEqual(await searchService.suggest(' quloq '), [{ id: '42', name: 'Simsiz quloqchinlar', price: 262000, image: '/media/p/42.jpg' }]);
  assert.deepEqual(api.calls.map(([path, options]) => [path, options.params]), [['/storefront/products', { search: 'quloq', page: 1, limit: 6 }]]);
  assert.deepEqual(await searchService.suggest('a'), [], 'bitta harfda so‘rov yo‘q');
  assert.equal(api.calls.length, 1);
  response = { wrong: [] };
  await assert.rejects(searchService.suggest('quloq'), /kontraktiga mos emas/);
});

test('category service uses backend slugs and finds nested categories by slug and id', async () => {
  const response = [{ id: '1', name: 'Elektronika', slug: 'elektronika', parentId: null, iconUrl: null, sortOrder: 0, isActive: true, children: [
    { id: '7', name: 'Mobil telefonlar', slug: 'mobil-telefonlar', parentId: '1', iconUrl: null, sortOrder: 0, isActive: true, children: [] },
  ] }];
  const { categoryService, findCategoryBySlug, findCategoryById } = loadTypeScript('src/services/category.service.ts', {
    '@/config/env': { env: { apiUrl: 'https://example.test/api/v1' } },
    '@/generated/api-validators': { validateCategoryTreeDto: () => true },
    '@/lib/api': { apiRequest: async () => response },
  });
  const categories = await categoryService.list();
  assert.equal(categories.source, 'api');
  assert.equal(findCategoryBySlug(categories.data, 'mobil-telefonlar').id, '7');
  assert.equal(findCategoryById(categories.data, 7).slug, 'mobil-telefonlar', 'mahsulot kategoriyasi (id) sahifa havolasiga');
  assert.equal(findCategoryById(categories.data, '99'), undefined);
});

test('miqdor tugmalari optimistik yangilanishda bloklanmaydi (tez bosishlar yo‘qolmaydi)', () => {
  // S2 kartasi: yashil stepperdagi «+» va «−» (1 dan ko‘p) optimistik — `run()` ichida emas.
  const card = read('src/components/product-card.tsx');
  const plus = card.match(/aria-label="Ko‘paytirish"[^\n]*onClick=\{([^\n]+)\}>/)?.[1] ?? '';
  assert.ok(plus, 'product-card: «Ko‘paytirish» topilmadi');
  assert.doesNotMatch(plus, /run\(/, 'product-card: oshirish run() ichida — tugma pending bo‘lib, bosishlar yo‘qoladi');
  assert.match(card, /else void cart\.update\(line\.id, line\.quantity - 1\)/);
  for (const file of ['src/components/cart/cart-line.tsx', 'src/components/product/line-stepper.tsx']) {
    const source = read(file);
    const increase = source.match(/bittaga ko‘paytirish`\}[^\n]*onClick=\{([^\n]+)\}>/)?.[1] ?? '';
    assert.ok(increase, `${file}: onIncrease topilmadi`);
    assert.doesNotMatch(increase, /run\(/, `${file}: oshirish run() ichida — tugma pending bo‘lib, bosishlar yo‘qoladi`);
  }
});

test('SF-04 TC1: /dokon/* katalogga doimiy 301 bilan o‘tadi', async () => {
  const { default: config } = loadTypeScript('next.config.ts');
  const redirects = await config.redirects();
  for (const source of ['/dokon', '/dokon/:path*']) {
    const rule = redirects.find((item) => item.source === source);
    assert.ok(rule, source);
    assert.equal(rule.destination, '/katalog');
    assert.equal(rule.statusCode, 301, '308 emas — karta 301 talab qiladi');
    assert.equal(rule.permanent, undefined);
  }
});

test('SF-04: kirish, profil, buyurtma, sevimli, checkout va do‘kon sahifalari yo‘q — Next 404 beradi', () => {
  for (const route of ['dokon', 'login', 'register', 'forgot-password', 'profile', 'orders', 'favorites', 'checkout', 'storefront', 'api/favorites', 'api/guest', 'api/cart/merge', 'api/v1']) {
    assert.equal(exists(`src/app/${route}`), false, `src/app/${route} olib tashlanishi kerak`);
  }
  for (const file of ['src/services/auth.service.ts', 'src/services/order.service.ts', 'src/services/favorites.service.ts', 'src/services/review.service.ts', 'src/providers/favorites-provider.tsx', 'src/lib/access-token.ts']) {
    assert.equal(exists(file), false, file);
  }
  const header = read('src/components/header/index.tsx');
  assert.doesNotMatch(header, /href="\/(login|profile|favorites)|Kirish|Sevimli|Bildirishnoma/);
  const footer = read('src/components/footer.tsx');
  assert.doesNotMatch(footer, /\/login|\/register|\/profile|\/favorites|Buyurtmalarim/);
});

test('generic proxy faqat BE-34 ommaviy yo‘llarini ochadi; eski kirish, buyurtma va sevimli yo‘llari 404', async () => {
  const forwarded = [];
  const { GET, POST, PATCH, DELETE } = loadTypeScript('src/app/api/backend/[...path]/route.ts', {
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
    '@/lib/backend-proxy': { proxyBackend: async (_request, path) => { forwarded.push(path); return new Response(null, { status: 204 }); } },
  });
  const call = (handler, method, ...path) => handler({ method }, { params: Promise.resolve({ path }) });
  for (const [handler, method, path] of [[GET, 'GET', ['categories']], [GET, 'GET', ['storefront', 'products']], [GET, 'GET', ['storefront', 'products', '42']], [GET, 'GET', ['storefront', 'banners']], [GET, 'GET', ['storefront', 'cart']], [DELETE, 'DELETE', ['storefront', 'cart']], [POST, 'POST', ['storefront', 'cart', 'items']], [PATCH, 'PATCH', ['storefront', 'cart', 'items', '901']], [DELETE, 'DELETE', ['storefront', 'cart', 'items', '901']]]) {
    assert.equal((await call(handler, method, ...path)).status, 204, path.join('/'));
  }
  assert.equal(forwarded.length, 9);
  for (const path of [['auth', 'login'], ['auth', 'refresh'], ['cart'], ['cart', 'merge'], ['guest', 'merge'], ['favorites'], ['checkout'], ['orders'], ['storefront', 'search'], ['storefront', 'shops', 'featured'], ['storefront', 'products', '42', 'reviews']]) {
    assert.equal((await call(POST, 'POST', ...path)).status, 404, path.join('/'));
  }
  assert.equal((await call(POST, 'POST', 'storefront', 'cart')).status, 405);
  assert.equal(forwarded.length, 9, 'yopiq yo‘l backendga yetmaydi');
});

test('eski /api/cart yo‘llari saqlanadi va BE-34 mehmon savatiga yo‘naltiriladi', async () => {
  const forwarded = [];
  const mocks = { '@/lib/backend-proxy': { proxyBackend: async (request, path) => { forwarded.push([request.method, path]); return new Response(null, { status: 204 }); } } };
  const root = loadTypeScript('src/app/api/cart/route.ts', mocks);
  const items = loadTypeScript('src/app/api/cart/items/route.ts', mocks);
  const item = loadTypeScript('src/app/api/cart/items/[itemId]/route.ts', mocks);
  const context = { params: Promise.resolve({ itemId: '9 01' }) };
  await root.GET({ method: 'GET' });
  await root.DELETE({ method: 'DELETE' });
  await items.POST({ method: 'POST' });
  await item.PATCH({ method: 'PATCH' }, context);
  await item.DELETE({ method: 'DELETE' }, context);
  assert.deepEqual(forwarded, [['GET', '/storefront/cart'], ['DELETE', '/storefront/cart'], ['POST', '/storefront/cart/items'], ['PATCH', '/storefront/cart/items/9%2001'], ['DELETE', '/storefront/cart/items/9%2001']]);
});

test('404: ochilgan havola yaqin bo‘limga bog‘lanadi (sf-sayt-404 [taklif]), uzoq so‘zda taklif yo‘q', () => {
  const { suggestSection } = loadTypeScript('src/components/not-found-link.tsx', {
    'next/link': { __esModule: true, default: () => null },
    'next/navigation': { usePathname: () => '/' },
  });
  const sections = [{ name: 'Elektronika', slug: 'elektronika' }, { name: 'Uy-ro‘zg‘or', slug: 'uy-rozgor' }];
  assert.equal(suggestSection('/katalog/elektronka', sections)?.slug, 'elektronika');
  assert.equal(suggestSection('/katalog/uy-rozgor-buyumlari', sections), undefined);
  assert.equal(suggestSection('/aksiya-yanvar', sections), undefined);
  assert.equal(suggestSection('/katalog/uyrozgor', sections)?.slug, 'uy-rozgor');
});

test('404 sahifasi sf-sayt-404 matnlari bilan: sarlavha, havola qutisi, katalog va bosh sahifa, javon', () => {
  const page = read('src/app/not-found.tsx');
  for (const text of ['Bu sahifa topilmadi', 'Havola eskirgan yoki tovar sotuvdan olingan bo‘lishi mumkin.', 'Katalogni ochish', 'Bosh sahifaga', 'Qanday ishlaydi', 'Izlaganingiz topilmasa — bular hozir sotuvda', 'Katalogdagi hamma tovarlar']) {
    assert.ok(page.includes(text), text);
  }
  assert.match(page, /\{PAY_ON_RECEIPT\}/);
  assert.ok(read('src/lib/site.ts').includes('"To‘lov — tovarni olganingizda"'));
  assert.match(page, /product\.inStock !== false/, 'qoldig‘i 0 mahsulot javonga chiqmaydi');
  assert.match(page, /index: false/);
  assert.ok(read('src/components/not-found-link.tsx').includes('Siz ochgan havola'));
});
