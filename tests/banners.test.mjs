import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { loadTypeScript } from './load-typescript.mjs';

const schemas = JSON.parse(fs.readFileSync(new URL('../contract/openapi.json', import.meta.url))).components.schemas;
const config = { env: { apiUrl: 'https://example.test/api/v1', apiTimeoutMs: 1000 } };
const seo = { siteUrl: () => 'https://elchimarket.uz' };
const media = 'https://api.elchimarket.uz/media/marketplace-media/banners';

const banner = (overrides = {}) => ({ id: '3', title: '50% chegirma', imageUrl: `${media}/b.jpg`, linkUrl: null, sortOrder: 10, ...overrides });
const service = (mocks = {}) => loadTypeScript('src/services/banner.service.ts', { '@/config/env': config, '@/lib/seo': seo, ...mocks });
const source = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('kontraktda /storefront/banners va StorefrontBannerDto bor', () => {
  const spec = JSON.parse(source('contract/openapi.json'));
  assert.ok(spec.paths['/api/v1/storefront/banners']?.get, 'GET /storefront/banners kontraktda yo‘q');
  assert.deepEqual(
    Object.keys(schemas.StorefrontBannerDto.properties).sort(),
    ['id', 'imageUrl', 'linkUrl', 'sortOrder', 'title'],
  );
});

test('bosh sahifa bannerlarni backenddan oladi va sortOrder bo‘yicha tartiblaydi', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(url, 'https://example.test/api/v1/storefront/banners');
    return Response.json({ statusCode: 200, data: [banner({ id: '2', sortOrder: 30 }), banner({ id: '1', sortOrder: 5 })] });
  });
  const result = await service().bannerService.list();
  assert.equal(result.source, 'api');
  assert.deepEqual(result.data.map((item) => item.id), ['1', '2']);
});

test('bannerlar keshsiz olinadi — muddati tugagan banner eskirgan keshdan chiqmaydi', async (t) => {
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    assert.equal(options.cache, 'no-store');
    assert.equal(options.next, undefined);
    return Response.json({ statusCode: 200, data: [] });
  });
  assert.equal((await service().bannerService.list()).source, 'api');
});

test('banner so‘rovi qisqa timeout bilan — sekin API bosh sahifani ushlab turmaydi', async () => {
  let options;
  const api = { apiRequest: async (_path, value) => { options = value; return []; } };
  await service({ '@/lib/api': api }).bannerService.list();
  assert.equal(options.timeoutMs, 3000);
  assert.equal(options.cache, 'no-store');
});

test('backend yiqilsa bosh sahifa yiqilmaydi — bo‘sh ro‘yxat qaytadi', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('connect ECONNREFUSED'); });
  const result = await service().bannerService.list();
  assert.deepEqual(result.data, []);
  assert.equal(result.source, 'unavailable');
});

test('kontraktga mos kelmagan javob qabul qilinmaydi', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ statusCode: 200, data: [{ id: '3' }] }));
  assert.deepEqual((await service().bannerService.list()).data, []);
});

test('havola: faqat xavfsiz va sahifa ochadigan manzil bosiladi', () => {
  const { safeBannerHref, normalizeBanner } = service();
  const cases = {
    '/katalog/telefon': '/katalog/telefon',
    '/': '/',
    'https://instagram.com/elchimarket': 'https://instagram.com/elchimarket',
    // o'z saytimiz — ichki yo'lga aylanadi, yangi tabda ochilmaydi
    'https://elchimarket.uz/aksiya?x=1#top': '/aksiya?x=1#top',
    'https://www.elchimarket.uz/katalog': '/katalog',
    'https://elchimarket.uz': '/',
  };
  for (const [input, expected] of Object.entries(cases)) assert.equal(safeBannerHref(input), expected, input);
  for (const input of [
    'javascript:alert(1)', '//evil.example.com', '/\\evil.example.com', '/a\\b', '/katalog telefon',
    '/storefront/products?categoryId=7', '/api/backend/orders', 'https://elchimarket.uz/storefront/products',
    'katalog/telefon', 'data:text/html,x', '   ', null, undefined,
  ]) assert.equal(safeBannerHref(input), undefined, String(input));
  assert.equal(normalizeBanner(banner({ linkUrl: 'javascript:alert(1)' })).linkUrl, undefined);
});

test('ishonchsiz domendagi rasm o‘rniga zaxira rasm qo‘yiladi', () => {
  const { normalizeBanner } = service();
  assert.equal(normalizeBanner(banner()).imageUrl, `${media}/b.jpg`);
  assert.notEqual(normalizeBanner(banner({ imageUrl: 'https://evil.example.com/x.jpg' })).imageUrl, 'https://evil.example.com/x.jpg');
});

test('bo‘sh ro‘yxatda banner bloki umuman chizilmaydi', () => {
  const component = source('src/components/home/home-banner.tsx');
  assert.match(component, /if \(!count\) return null;/);
});

test('ko‘rinmayotgan slayd Tab bilan tanlanmaydi va ekran o‘quvchiga o‘qilmaydi', () => {
  const component = source('src/components/home/home-banner.tsx');
  assert.match(component, /"aria-hidden": !active \|\| undefined, tabIndex: active \? undefined : -1/);
  assert.match(component, /aria-roledescription="karusel"/);
});

test('karusel o‘zi almashadi (6 s), qo‘lda ham o‘tkaziladi va bitta bannerda boshqaruv chiqmaydi', () => {
  const component = source('src/components/home/home-banner.tsx');
  assert.match(component, /const AUTOPLAY_MS = 6000;/);
  assert.match(component, /window\.setInterval\(/);
  assert.match(component, /prefers-reduced-motion: reduce/);
  assert.match(component, /aria-label="Oldingi taklif"/);
  assert.match(component, /aria-label="Keyingi taklif"/);
  assert.match(component, /const controls = count > 1;/);
});

test('banner slaydi: mahsulot havolasi — bo‘lim nomi va narx, bo‘lim havolasi — «Bo‘lim», soni va mini rasmlar', async () => {
  const product = { id: '2', name: 'Aqlli soat', price: 170000, image: '/a.png', categoryInfo: { id: '1', name: 'Elektronika' } };
  const { homeService } = loadTypeScript('src/services/home.service.ts', {
    './product.service': { productService: {
      getById: async (id) => (id === '2' ? { product, related: [] } : null),
      list: async () => ({ data: [product], total: 7, page: 1, limit: 4, totalPages: 2, source: 'api' }),
    } },
    './category.service': { findCategoryBySlug: (list, slug) => list.find((item) => item.slug === slug) },
  });
  const categories = [{ id: '1', name: 'Elektronika', slug: 'elektronika', icon: '', children: [] }];
  const [toProduct, toSection, missing, external] = await homeService.slides([
    banner({ id: 'a', linkUrl: '/product/2' }),
    banner({ id: 'b', linkUrl: '/katalog/elektronika', imageUrl: '/placeholder-product.svg' }),
    banner({ id: 'c', linkUrl: '/product/404' }),
    banner({ id: 'd', linkUrl: 'https://instagram.com/elchimarket' }),
  ], categories);
  assert.equal(toProduct.kicker, 'Elektronika');
  assert.equal(toProduct.value, '170 000 so‘m');
  assert.equal(toSection.kicker, 'Bo‘lim');
  assert.equal(toSection.value, '7 tovar');
  assert.deepEqual(toSection.images, [{ src: '/a.png', alt: 'Aqlli soat' }]);
  assert.equal(missing.kicker, undefined, 'mahsulot topilmasa banner o‘zicha');
  assert.equal(external.external, true);
});

test('bosh sahifa bannerlarni HomeBanner ga slayd qilib uzatadi', () => {
  const page = source('src/app/(home)/page.tsx');
  assert.match(page, /bannerService\.list\(\)/);
  assert.match(page, /homeService\.slides\(banners\.data, categories\.data\)/);
  assert.match(page, /<HomeBanner slides=\{slides\}\/>/);
});

test('storefront xavfsizlik sarlavhalarini o‘zi qo‘yadi (Cloudflare Caddy’siz ulanadi)', async () => {
  const { default: config, securityHeaders } = loadTypeScript('next.config.ts');
  const [rule] = await config.headers();
  assert.equal(rule.source, '/:path*');
  const headers = Object.fromEntries(securityHeaders(true).map(({ key, value }) => [key, value]));
  assert.equal(headers['X-Frame-Options'], 'DENY');
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(headers['Content-Security-Policy'], "frame-ancestors 'none'");
  assert.equal(headers['Strict-Transport-Security'], 'max-age=31536000');
  // Lokal http'da HSTS yuborilmaydi.
  assert.ok(!securityHeaders(false).some(({ key }) => key === 'Strict-Transport-Security'));
});
