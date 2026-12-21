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
  assert.equal(summary.weightGrams, null, 'backend hisobi yo‘q, mahsulotda og‘irlik yo‘q');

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

// QA 12-16 misoli: sukut tarif, «Qisman» rejim, 2 kg li tovar (bitta donada 30 000 / 50 000). Backend 2 dona = 4 kg
// posilkani 34 000 / 54 000 deb hisoblaydi (3 kg dan ortiq har boshlangan kg +4 000) — operator kartasi va SMS da shu.
// BE-131 savat javobi (`delivery.options`, `weightGrams`, `grandTotal`, sukut `whereDeliver=CENTER`) shu ko‘rinishga keladi.
const heavyItems = [line(1, 2, 170000, 2, 'Aqlli soat')];
const heavyProducts = { 2: ok(product(2, { name: 'Aqlli soat', price: 170000 })) };
const heavyParcel = { delivery: { center: 34000, address: 54000 }, weightGrams: 4000, grandTotal: { whereDeliver: 'CENTER', goods: 340000, amount: 374000 } };

test('QA 12-16: og‘ir posilka — yetkazish, og‘irlik va «Jami» savat javobidagi backend hisobidan (2×2 kg → 34 000 / 54 000)', () => {
  const { cartSummary, orderTotals } = loadTypeScript('src/lib/cart-view.ts');
  const summary = cartSummary(heavyItems, heavyProducts, heavyParcel);
  assert.deepEqual(summary.delivery, { center: 34000, address: 54000 });
  assert.equal(summary.weightGrams, 4000);
  assert.equal(summary.subtotal, 340000);
  assert.deepEqual(summary.grandTotal, heavyParcel.grandTotal);
  assert.deepEqual(orderTotals(summary, 'markaz'), { chosen: 34000, other: 54000, total: 374000 });
  assert.deepEqual(orderTotals(summary, 'eshik'), { chosen: 54000, other: 34000, total: 394000 });

  // Backend «Jami» (`grandTotal`) aynan olinadi — markazgacha va tovarlar summasi bir xil bo‘lsa.
  const exact = cartSummary(heavyItems, heavyProducts, { ...heavyParcel, grandTotal: { ...heavyParcel.grandTotal, amount: 374001 } });
  assert.equal(orderTotals(exact, 'markaz').total, 374001);
  assert.equal(orderTotals(exact, 'eshik').total, 394000, '`grandTotal` markazgacha uchun — eshikkacha `options.ADDRESS` bilan');

  // Faqat og‘irlik kelsa — yetkazish taxmin, og‘irlik backenddan; faqat yetkazish kelsa — aksincha.
  const weightOnly = cartSummary(heavyItems, heavyProducts, { delivery: null, weightGrams: 4000, grandTotal: null });
  assert.deepEqual(weightOnly.delivery, { center: 30000, address: 50000 });
  assert.equal(weightOnly.grandTotal, null);
  assert.equal(cartSummary(heavyItems, heavyProducts, { ...heavyParcel, weightGrams: null }).weightGrams, null);
});

test('QA 12-16: narx yangilansa (savat-3) yoki miqdor hali serverga yetmasa — joriy tovarlar + backend yetkazishi, eski `grandTotal` emas', () => {
  const { cartSummary, orderTotals } = loadTypeScript('src/lib/cart-view.ts');
  // Savatga 170 000 da qo‘shilgan, hozir 180 000: buyurtma joriy narx bilan yoziladi (operator ham shuni aytadi).
  const changed = cartSummary(heavyItems, { 2: ok(product(2, { name: 'Aqlli soat', price: 180000 })) }, heavyParcel);
  assert.equal(changed.priceChanged, true);
  assert.deepEqual(orderTotals(changed, 'markaz'), { chosen: 34000, other: 54000, total: 394000 });
  // «+» bosildi, PATCH javobi hali kelmagan: 3 dona, yetkazish — oldingi javobdan.
  const pending = cartSummary([line(1, 2, 170000, 3, 'Aqlli soat')], heavyProducts, heavyParcel);
  assert.equal(orderTotals(pending, 'markaz').total, 510000 + 34000);
});

test('QA 12-16: backend posilka hisobi bo‘lmasa (katalog javob bermadi) — taxmin; «Vaqtincha yo‘q» qator bo‘lsa ham taxmin', () => {
  const { cartSummary, orderTotals } = loadTypeScript('src/lib/cart-view.ts');
  const absent = cartSummary(heavyItems, heavyProducts);
  assert.deepEqual(absent.delivery, { center: 30000, address: 50000 }, 'qatorlardagi eng kattasi');
  assert.equal(absent.weightGrams, null, 'og‘irlik o‘ylab topilmaydi');
  assert.deepEqual(orderTotals(absent, 'markaz'), { chosen: 30000, other: 50000, total: 370000 });
  assert.deepEqual(cartSummary(heavyItems, heavyProducts, null).delivery, absent.delivery);

  // Backend hisobi butun savatdan — sotuvdan chiqqan qator ham kirgan bo‘lishi mumkin.
  const mixed = cartSummary([...heavyItems, line(2, 5, 129000)], { ...heavyProducts, 5: ok(product(5, { inStock: false, deliveryToCenter: 90000, deliveryToAddress: 120000 })) }, { delivery: { center: 46000, address: 66000 }, weightGrams: 6000, grandTotal: { whereDeliver: 'CENTER', goods: 469000, amount: 515000 } });
  assert.deepEqual(mixed.delivery, { center: 30000, address: 50000 });
  assert.equal(mixed.weightGrams, null);
  assert.equal(mixed.grandTotal, null, 'taxmin paytida backend «Jami» si ham olinmaydi');
  assert.equal(orderTotals(mixed, 'markaz').total, 370000);
  assert.deepEqual(orderTotals({ delivery: null, subtotal: 159000, grandTotal: null }, 'eshik'), { chosen: null, other: null, total: 159000 });
});

const { cartSummary } = loadTypeScript('src/lib/cart-view.ts');
const viewMocks = (cart, products) => ({
  'next/navigation': { useRouter: () => ({ push() {}, back() {} }) },
  'next/image': { __esModule: true, default: ({ alt }) => React.createElement('img', { alt }) },
  'next/link': { __esModule: true, default: ({ href, children, className }) => React.createElement('a', { href, className }, children) },
  '@/providers/cart-provider': { useCart: () => cart, useCartActions: () => cart },
  './use-line-products': { useCartSummary: (items, pool, parcel) => ({ summary: cartSummary(items, products, parcel), pending: items.length > 0 && items.every((item) => !(String(item.productId) in products)) }) },
  '../product-card': { MAX_QUANTITY: 1000, ProductCard: ({ product: item }) => React.createElement('article', { className: 'product-card' }, item.name) },
});
const baseCart = { items: [], quantity: 0, subtotal: 0, parcel: null, ready: true, loading: false, loadFailed: false, lineError: null, inlineErrors: () => () => {}, refresh: async () => {}, tryAdd: async () => ({ ok: true }), update: async () => {}, remove: async () => true };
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

test('QA 12-16: savat sahifasi — backend posilka hisobi bilan 34 000 va «3 kg dan og‘ir posilka» qatori (savat-4), u bo‘lmasa — 30 000', () => {
  let html = renderView({ items: heavyItems, quantity: 2, parcel: heavyParcel }, heavyProducts);
  assert.match(html, /Tovarlar, 2 ta<\/span><b>340 000 so‘m/);
  assert.match(html, /Yetkazish, markazgacha<\/span><b>34 000 so‘m/);
  assert.match(html, /Jami 374 000 so‘m/);
  assert.match(html, /Eshikkacha bo‘lsa — 394 000 so‘m/);
  assert.match(html, /data-testid="cart-parcel".*Posilka og‘irligi 4 kg — yetkazish narxi og‘irlikka qarab/s);

  html = renderView({ items: heavyItems, quantity: 2, parcel: null }, heavyProducts);
  assert.match(html, /Yetkazish, markazgacha<\/span><b>30 000 so‘m/);
  assert.match(html, /Jami 370 000 so‘m/);
  assert.match(html, /Eshikkacha bo‘lsa — 390 000 so‘m/);
  assert.doesNotMatch(html, /Posilka og‘irligi/, 'og‘irlik ma’lum emas — qator chiqmaydi');

  html = renderView({ items: [line(1, 4, 159000)], quantity: 1, parcel: { delivery: { center: 30000, address: 50000 }, weightGrams: 400, grandTotal: { whereDeliver: 'CENTER', goods: 159000, amount: 189000 } } }, { 4: ok(product(4, { price: 159000 })) });
  assert.doesNotMatch(html, /Posilka og‘irligi/, '3 kg gacha — qator yo‘q');
});

test('SF-05 savat qatori xatosi shu qator ostida (savat-8)', () => {
  const { CartLine, LINE_ERRORS } = loadTypeScript('src/components/cart/cart-line.tsx', viewMocks(baseCart, {}));
  const html = renderToStaticMarkup(React.createElement(CartLine, { line: { item: line(1, 4, 159000), out: false, price: 159000, changed: false }, error: 'update', onRemoved() {} }));
  assert.match(html, /role="alert"/);
  assert.ok(html.includes(LINE_ERRORS.update));
  assert.equal(LINE_ERRORS.remove, 'Tovarni savatdan olib tashlab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.');
});
