import assert from 'node:assert/strict';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTypeScript } from './load-typescript.mjs';

const product = (id, extra = {}) => ({ id: String(id), name: `Tovar ${id}`, price: 1000 * id, image: '/placeholder-product.svg', images: ['/placeholder-product.svg'], category: 'Uy', description: '', attributes: [], isBad: false, inStock: true, deliveryToCenter: 30000, deliveryToAddress: 50000, ...extra });
const line = (id, productId, unitPrice, quantity = 1, name = `Tovar ${productId}`) => ({ id: String(id), productId: String(productId), name, image: '/a.png', unitPrice, quantity, lineTotal: unitPrice * quantity });
const ok = (item) => ({ status: 'ok', product: item });

test('SF-05 savat hisobi: «Vaqtincha yo‘q» buyurtmaga kirmaydi, narx — joriy, yetkazish — qatorlardagi eng kattasi', () => {
  const { cartSummary } = loadTypeScript('src/lib/cart-view.ts');
  const items = [line(1, 4, 159000), line(2, 5, 129000), line(3, 7, 89000, 2), line(4, 9, 50000)];
  const summary = cartSummary(items, {
    4: ok(product(4, { price: 149000, deliveryToCenter: 30000, deliveryToAddress: 50000 })),
    5: ok(product(5, { inStock: false, deliveryToCenter: 90000, deliveryToAddress: 120000 })),
    7: { status: 'gone' },
    9: ok(product(9, { price: 50000, deliveryToCenter: 40000, deliveryToAddress: 45000 })),
  });
  assert.deepEqual(summary.out.map((item) => item.item.productId), ['5', '7'], 'qoldiq 0 va sotuvdan olingan (404)');
  assert.equal(summary.quantity, 2);
  assert.equal(summary.subtotal, 199000, '149 000 (yangi narx) + 50 000');
  assert.deepEqual(summary.delivery, { center: 40000, address: 50000 }, 'yo‘q tovar yetkazishi hisobga olinmaydi');
  assert.equal(summary.priceChanged, true);
  assert.equal(summary.weightGrams, null, 'og‘irlik BE-34 da yo‘q [taklif]');

  const unknown = cartSummary([line(1, 4, 159000)], { 4: { status: 'error' } });
  assert.equal(unknown.subtotal, 159000, 'tarmoq xatosida savatdagi narx');
  assert.equal(unknown.priceChanged, false);
  assert.equal(unknown.delivery, null);

  const heavy = cartSummary([line(1, 1, 262000), line(2, 2, 414000)], { 1: ok(product(1, { price: 262000, weightGrams: 400 })), 2: ok(product(2, { price: 414000, weightGrams: 5500 })) });
  assert.equal(heavy.weightGrams, 5900);
});

test('SF-05 «Shu posilkaga yana bitta»: savatda yo‘q, sotuvdagi, eng arzoni', () => {
  const { pickCartUpsell } = loadTypeScript('src/lib/cart-view.ts');
  const pool = [product(262), product(170), product(129, { inStock: false }), product(159)];
  assert.equal(pickCartUpsell([line(1, 159, 159000)], pool).id, '170');
  assert.equal(pickCartUpsell([line(1, 159, 159000), line(2, 170, 1), line(3, 262, 1)], pool), null);
});

const { cartSummary } = loadTypeScript('src/lib/cart-view.ts');
const viewMocks = (cart, products) => ({
  'next/navigation': { useRouter: () => ({ push() {}, back() {} }) },
  'next/image': { __esModule: true, default: ({ alt }) => React.createElement('img', { alt }) },
  'next/link': { __esModule: true, default: ({ href, children, className }) => React.createElement('a', { href, className }, children) },
  '@/providers/cart-provider': { useCart: () => cart, useCartActions: () => cart },
  './use-line-products': { useCartSummary: (items) => ({ summary: cartSummary(items, products), pending: items.length > 0 && items.every((item) => !(String(item.productId) in products)) }) },
  '../product-card': { MAX_QUANTITY: 1000, ProductCard: ({ product: item }) => React.createElement('article', { className: 'product-card' }, item.name) },
});
const baseCart = { items: [], quantity: 0, subtotal: 0, ready: true, loading: false, loadFailed: false, lineError: null, inlineErrors: () => () => {}, refresh: async () => {}, tryAdd: async () => ({ ok: true }), update: async () => {}, remove: async () => true };
const renderView = (cart, products = {}, pool = []) => {
  const { CartView } = loadTypeScript('src/components/cart/cart-view.tsx', viewMocks({ ...baseCart, ...cart }, products));
  return renderToStaticMarkup(React.createElement(CartView, { pool }));
};

test('SF-05 savat sahifasi: qatorlar, «Narx yangilandi», «Vaqtincha yo‘q», hisob va «Buyurtma berish» → /buyurtma', () => {
  const items = [line(1, 4, 159000, 1, 'Fen'), line(2, 5, 129000, 1, 'Termos')];
  const html = renderView({ items, quantity: 2 }, { 4: ok(product(4, { name: 'Fen', price: 149000 })), 5: ok(product(5, { name: 'Termos', inStock: false })) }, [product(170, { name: 'Aqlli soat' })]);
  assert.equal(html.match(/data-testid="cart-item"/g)?.length, 2);
  assert.equal(html.match(/data-testid="cart-parcel"/g)?.length, 1, 'hammasi bitta posilkada');
  assert.match(html, /Narx yangilandi/);
  assert.match(html, /Vaqtincha yo‘q.*Buyurtmaga kirmaydi.*Olib tashlash/s);
  assert.match(html, /<h1>Savat<\/h1><span>2 ta tovar<\/span>/);
  assert.match(html, /Tovarlar, 1 ta<\/span><b>149 000 so‘m/);
  assert.match(html, /Yetkazish, markazgacha<\/span><b>30 000 so‘m/);
  assert.match(html, /Jami 179 000 so‘m/);
  assert.match(html, /Eshikkacha bo‘lsa — 199 000 so‘m/);
  assert.match(html, /href="\/buyurtma"[^>]*>Buyurtma berish/);
  assert.match(html, /Keyingi qadam: ism, raqam va manzil\./);
  assert.match(html, /Shu posilkaga yana bitta qo‘shasizmi\?.*Aqlli soat/s);
  assert.match(html, /aria-label="Fen: savatdan olib tashlash"/, '1 da «−» qatorni olib tashlaydi');
  assert.doesNotMatch(html, /\[taklif\]|type="checkbox"|href="\/checkout"|href="\/login"/);
});

test('SF-05 savat holatlari: bo‘sh (savat-1), yuklanmadi (savat-6), yuklanmoqda (savat-7), og‘ir posilka (savat-4)', () => {
  let html = renderView({}, {}, [product(1, { name: 'Quloqchin' }), product(2, { name: 'Termos', inStock: false })]);
  assert.match(html, /Savatingiz hozircha bo‘sh/);
  assert.match(html, /href="\/katalog"[^>]*>Katalogni ochish/);
  assert.match(html, /Bular hozir sotuvda.*Quloqchin/s);
  assert.doesNotMatch(html, /Termos/, 'qoldiq 0 tavsiya qilinmaydi');

  html = renderView({ loadFailed: true });
  assert.match(html, /role="alert".*Savatni yuklab bo‘lmadi\. Internetni tekshirib, qayta urinib ko‘ring\./s);
  assert.match(html, /Qayta urinish/);

  html = renderView({ ready: false });
  assert.match(html, /role="status".*Savat yuklanmoqda…/s);
  assert.doesNotMatch(html, /Jami|Savatingiz hozircha bo‘sh/);

  html = renderView({ items: [line(1, 1, 262000), line(2, 2, 414000)], quantity: 2 }, { 1: ok(product(1, { price: 262000, weightGrams: 400 })), 2: ok(product(2, { price: 414000, weightGrams: 5500 })) });
  assert.match(html, /Posilka og‘irligi 5\.9 kg — yetkazish narxi og‘irlikka qarab/);
});

test('SF-05 savat qatori xatosi shu qator ostida (savat-8)', () => {
  const { CartLine, LINE_ERRORS } = loadTypeScript('src/components/cart/cart-line.tsx', viewMocks(baseCart, {}));
  const html = renderToStaticMarkup(React.createElement(CartLine, { line: { item: line(1, 4, 159000), out: false, price: 159000, changed: false }, error: 'update', onRemoved() {} }));
  assert.match(html, /role="alert"/);
  assert.ok(html.includes(LINE_ERRORS.update));
  assert.equal(LINE_ERRORS.remove, 'Tovarni savatdan olib tashlab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.');
});
