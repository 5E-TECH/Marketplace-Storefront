// SF-11: bosh sahifa to‘plamlari admin «Sayt kontenti» dan (BE-136 `GET /storefront/collections`),
// «Hammasini ko‘rish» — katalog `?toplam=<id>` (`GET /storefront/products?collectionId=`).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { loadTypeScript } from './load-typescript.mjs';

const config = { env: { apiUrl: 'https://example.test/api/v1', apiTimeoutMs: 1000 } };
const source = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const spec = JSON.parse(source('contract/openapi.json'));

const productDto = (id, overrides = {}) => ({
  id: String(id), name: `Tovar ${id}`, subtitle: null, description: '', images: [`/media/p/${id}.jpg`], videoUrl: null,
  category: { id: '1', name: 'Uy' }, attributes: [], isBad: false, price: 100000 + Number(id), deliveryToCenter: 30000,
  deliveryToAddress: 50000, inStock: true, ...overrides,
});
const collectionDto = (id, products, overrides = {}) => ({ id: String(id), title: `To‘plam ${id}`, products, total: products.length, ...overrides });
const collectionService = () => loadTypeScript('src/services/collection.service.ts', { '@/config/env': config });

test('kontraktda /storefront/collections, StorefrontCollectionDto va katalog collectionId bor (BE-136)', () => {
  assert.ok(spec.paths['/api/v1/storefront/collections']?.get, 'GET /storefront/collections kontraktda yo‘q');
  assert.deepEqual(spec.components.schemas.StorefrontCollectionDto.required.sort(), ['id', 'products', 'title', 'total']);
  const params = spec.paths['/api/v1/storefront/products'].get.parameters.map((param) => param.name);
  assert.ok(params.includes('collectionId'), '«Hammasini ko‘rish» uchun collectionId filtri kontraktda yo‘q');
});

test('to‘plamlar backenddan admin tartibida, 30 soniya kesh bilan olinadi; «Hammasini ko‘rish» katalogga to‘plam filtri bilan', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://example.test/api/v1/storefront/collections');
    assert.deepEqual(options.next, { revalidate: 30 });
    return Response.json({ statusCode: 200, data: [
      collectionDto(7, [productDto(1, { inStock: false }), productDto(2), { id: 'buzuq' }], { total: 18 }),
      collectionDto(3, [productDto(5)]),
    ] });
  });
  const result = await collectionService().collectionService.list();
  assert.equal(result.source, 'api');
  assert.deepEqual(result.data.map((item) => [item.id, item.title, item.href, item.total]), [
    ['7', 'To‘plam 7', '/katalog?toplam=7', 18],
    ['3', 'To‘plam 3', '/katalog?toplam=3', 1],
  ], 'backend tartibi saqlanadi, son — to‘plamdagi jami');
  // Sxemaga mos kelmagan tovar tushib qoladi, «Vaqtincha yo‘q» oxirida (katalogdagi kabi).
  assert.deepEqual(result.data[0].products.map((item) => [item.id, item.inStock]), [['2', true], ['1', false]]);
  assert.equal(result.data[0].products[0].image, 'https://example.test/media/p/2.jpg');
});

test('TC2: to‘plamlar API xato, timeout yoki noto‘g‘ri javob → bo‘sh ro‘yxat (blok chiqmaydi, sahifa yiqilmaydi)', async (t) => {
  for (const respond of [
    () => new Response('{"message":"xato"}', { status: 500, headers: { 'content-type': 'application/json' } }),
    () => { throw new TypeError('fetch failed'); },
    () => Response.json({ statusCode: 200, data: { items: [] } }),
  ]) {
    t.mock.method(globalThis, 'fetch', async () => respond());
    const result = await collectionService().collectionService.list();
    assert.deepEqual(result.data, []);
    assert.equal(result.source, 'unavailable');
    t.mock.restoreAll();
  }
});

test('bo‘sh yoki nomsiz to‘plam chiqmaydi; bosh sahifa blokida 4 ta tovar', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ statusCode: 200, data: [
    collectionDto(1, []),
    collectionDto(2, [productDto(1)], { title: '   ' }),
    collectionDto(3, [1, 2, 3, 4, 5, 6].map((id) => productDto(id)), { total: 9 }),
  ] }));
  const { homeService } = loadTypeScript('src/services/home.service.ts', { '@/config/env': config });
  const collections = await homeService.collections();
  assert.deepEqual(collections.map((item) => item.id), ['3']);
  assert.equal(collections[0].products.length, 4);
  assert.equal(collections[0].total, 9, '«9 tovar» — blokda 4 ta bo‘lsa ham');
});

test('bosh sahifa to‘plamlarni bo‘limlardan yasamaydi — admin kontentidan, boshqa so‘rovlar bilan parallel', () => {
  const home = source('src/services/home.service.ts');
  assert.match(home, /collectionService\.list\(\)/);
  assert.doesNotMatch(home, /categories\.slice\(0, COLLECTIONS/, 'eski [taklif]: to‘plam = birinchi bo‘limlar');
  const page = source('src/app/(home)/page.tsx');
  assert.match(page, /Promise\.all\(\[\s*categoryService\.list\(\),\s*bannerService\.list\(\),[\s\S]*homeService\.collections\(\),\s*\]\)/);
});

test('katalog ?toplam=: to‘g‘ri ID o‘qiladi, filtr/saralash/sahifa havolalarida saqlanadi, backendga collectionId bo‘lib ketadi', () => {
  const { catalogHref, parseCatalogQuery, activeFilterCount } = loadTypeScript('src/lib/catalog-query.ts');
  const query = parseCatalogQuery({ toplam: ' 12 ', sort: 'price:asc' });
  assert.equal(query.collectionId, '12');
  assert.equal(activeFilterCount(query), 0, 'to‘plam filtr emas — «Filtrlarni tozalash» uni olib tashlamaydi');
  for (const bad of ['0', '-3', 'abc', '1e3', '12;drop', '1234567890123456789']) {
    assert.equal(parseCatalogQuery({ toplam: bad }).collectionId, undefined, `${bad} backendda 400 — yuborilmaydi`);
  }
  assert.equal('collectionId' in parseCatalogQuery({}), false);
  assert.equal(catalogHref('/katalog', query, { inStock: true, page: 2 }), '/katalog?toplam=12&inStock=1&sort=price%3Aasc&page=2');
  assert.equal(catalogHref('/katalog', { ...query, collectionId: undefined }), '/katalog?sort=price%3Aasc');
  const { productParams } = loadTypeScript('src/services/product.service.ts', { '@/config/env': config });
  assert.equal(productParams(query, 1, 24).collectionId, '12');
  assert.equal(productParams({}, 1, 24).collectionId, undefined);
});

test('to‘plam katalogi indekslanmaydi, kanonik manzil — /katalog', () => {
  const { listingSeo } = loadTypeScript('src/lib/seo.ts', { '@/config/env': config });
  const seo = listingSeo('/katalog', { toplam: '12' });
  assert.deepEqual(seo.robots, { index: false, follow: true });
  assert.match(String(seo.alternates.canonical), /\/katalog$/);
});

test('katalog sahifasi: sarlavha — to‘plam nomi; o‘chirilgan to‘plamning eski havolasi hamma tovarlarga olib boradi', () => {
  const page = source('src/app/katalog/page.tsx');
  assert.match(page, /collectionService\.find\(collectionId\)/);
  assert.match(page, /found\?\.collection\?\.title \?\? COLLECTION_FALLBACK_TITLE/);
  assert.match(page, /!found\.failed && !found\.collection && !catalog\.error && catalog\.total === 0 && activeFilterCount\(query\) === 0/);
  assert.match(page, /redirect\(catalogHref\("\/katalog", \{ \.\.\.query, collectionId: undefined, page: 1 \}\)\)/);
});
