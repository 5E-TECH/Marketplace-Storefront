import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { loadTypeScript } from './load-typescript.mjs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('bo‘lim sahifasi «Boshqa bo‘limlardan» ni shu bo‘limsiz tovarlardan oladi', () => {
  assert.match(read('src/app/katalog/[slug]/page.tsx'), /productService\.others\(category\.id\)/);
  assert.match(read('src/services/product.service.ts'), /String\(product\.categoryInfo\?\.id \?\? ""\) !== String\(categoryId\)/);
});

test('/api-test diagnostika sahifasi production’da yopiq', () => {
  assert.match(read('src/app/api-test/page.tsx'), /process\.env\.NODE_ENV === "production" && process\.env\.ENABLE_API_TEST !== "1"\) notFound\(\)/);
});

test('sahifalangan ro‘yxatda 2-sahifa sarlavhasi 1-sahifani takrorlamaydi', () => {
  const { pagedTitle } = loadTypeScript('src/lib/seo.ts', { '@/lib/catalog-query': loadTypeScript('src/lib/catalog-query.ts') });
  assert.equal(pagedTitle('UyBozor', {}), 'UyBozor');
  assert.equal(pagedTitle('UyBozor', { page: '1' }), 'UyBozor');
  assert.equal(pagedTitle('UyBozor', { page: '2' }), 'UyBozor — 2-sahifa');
  for (const file of ['src/app/katalog/page.tsx', 'src/app/katalog/[slug]/page.tsx']) assert.match(read(file), /pagedTitle\(/, file);
});

test('bo‘sh yoki xato holatdagi savat sahifasida ham bitta h1 bor', () => {
  assert.match(read('src/components/ui/state-panel.tsx'), /const Heading = headingLevel === 1 \? "h1" : "h2";/);
  // Savat: kompyuterda yo‘l satri ostidagi h1, telefon va planshetda o‘z sarlavhasi (bittasi ko‘rinadi) — har holatda.
  const cart = read('src/components/cart/cart-view.tsx');
  assert.match(cart, /<h1>Savat<\/h1>/);
  assert.match(cart, /role="heading" aria-level=\{1\}>Savat</);
});
