import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { loadTypeScript } from './load-typescript.mjs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('kategoriya sahifasi faqat haqiqiy kichik kategoriyalarni ko‘rsatadi', () => {
  const source = read('src/components/storefront-home.tsx');
  assert.match(source, /\{category\.children\.length > 0 && <CategoryGrid categories=\{category\.children\}\/>\}/);
  assert.doesNotMatch(source, /category\.children\.length \? category\.children : categories/);
});

test('/api-test diagnostika sahifasi production’da yopiq', () => {
  assert.match(read('src/app/api-test/page.tsx'), /process\.env\.NODE_ENV === "production" && process\.env\.ENABLE_API_TEST !== "1"\) notFound\(\)/);
});

test('sahifalangan ro‘yxatda 2-sahifa sarlavhasi 1-sahifani takrorlamaydi', () => {
  const { pagedTitle } = loadTypeScript('src/lib/seo.ts', { '@/lib/catalog-query': loadTypeScript('src/lib/catalog-query.ts') });
  assert.equal(pagedTitle('UyBozor', {}), 'UyBozor');
  assert.equal(pagedTitle('UyBozor', { page: '1' }), 'UyBozor');
  assert.equal(pagedTitle('UyBozor', { page: '2' }), 'UyBozor — 2-sahifa');
  for (const file of ['src/app/(home)/page.tsx', 'src/app/katalog/[slug]/page.tsx']) assert.match(read(file), /pagedTitle\(/, file);
});

test('bo‘sh yoki xato holatdagi savat sahifasida ham bitta h1 bor', () => {
  assert.match(read('src/components/ui/state-panel.tsx'), /const Heading = headingLevel === 1 \? "h1" : "h2";/);
  for (const file of ['cart-content']) assert.doesNotMatch(read(`src/components/${file}.tsx`), /return <StatePanel (?!headingLevel=\{1\})/, file);
});
