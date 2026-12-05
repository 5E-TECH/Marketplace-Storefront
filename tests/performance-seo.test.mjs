import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { loadTypeScript } from './load-typescript.mjs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('Googlebot, Yandex va Telegram metadata’ni <head> ichida oladi; rasmlar WebP va uzoq keshda', () => {
  const { default: config } = loadTypeScript('next.config.ts');
  for (const userAgent of ['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)', 'TelegramBot (like TwitterBot)', 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)']) {
    assert.ok(config.htmlLimitedBots.test(userAgent), userAgent);
  }
  assert.equal(config.htmlLimitedBots.test('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36'), false, 'oddiy brauzer metadata’ni oqim bilan oladi');
  assert.deepEqual(config.images.formats, ['image/webp']);
  assert.ok(config.images.minimumCacheTTL >= 24 * 60 * 60);
});

test('kategoriya ro‘yxati JSON-LD’da sahifa tartibi bilan, sahifa yo‘li BreadcrumbList bilan', () => {
  const seo = loadTypeScript('src/lib/seo.ts', { '@/lib/catalog-query': loadTypeScript('src/lib/catalog-query.ts') });
  const list = seo.productListLd('Choy', '/katalog/choy', [{ id: 5, name: 'Qora choy' }, { id: 'a b', name: 'Ko‘k choy' }], 20);
  assert.equal(list['@type'], 'CollectionPage');
  assert.deepEqual(list.mainEntity.itemListElement.map((item) => [item.position, item.url]), [[21, seo.absoluteUrl('/product/5')], [22, seo.absoluteUrl('/product/a%20b')]]);
  const crumbs = seo.breadcrumbLd([{ name: 'Bosh sahifa', path: '/' }, { name: 'Choy', path: '/katalog/choy' }]);
  assert.deepEqual(crumbs.itemListElement.map((item) => [item.position, item.item]), [[1, seo.absoluteUrl('/')], [2, seo.absoluteUrl('/katalog/choy')]]);
  assert.match(read('src/app/katalog/[slug]/page.tsx'), /productListLd\(/);
});

test('mahsulot sahifasi: sarlavhada narx; «Shu bo‘limdan» shu javobdagi «related», upsell uchun bitta keshlangan ro‘yxat (SF-05)', () => {
  const page = read('src/app/product/[id]/page.tsx');
  assert.match(page, /`\$\{product\.name\} — narxi \$\{price\} so‘m`/);
  assert.match(page, /const shelf = pickShelf\(product, related\)/);
  assert.equal(page.match(/productService\.list\(/g)?.length, 1, '«Yana qo‘shasizmi?» va «Boshqa bo‘limlardan» bitta ro‘yxatdan');
  assert.doesNotMatch(page, /listByShop|reviewService|aggregateRating|seller/, 'do‘kon, sharh va reyting yo‘q');
  assert.match(page, /availability: `https:\/\/schema\.org\/\$\{out \? "OutOfStock" : "InStock"\}`/);
  assert.match(page, /const out = product\.inStock === false;/);
});
