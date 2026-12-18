import assert from 'node:assert/strict';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTypeScript } from './load-typescript.mjs';

const item = (id, extra = {}) => ({ id: String(id), name: `Tovar ${id}`, price: 1000 * id, image: '/placeholder-product.svg', images: ['/placeholder-product.svg'], category: 'Uy', categoryInfo: { id: '1', name: 'Uy' }, description: '', attributes: [], isBad: false, inStock: true, deliveryToCenter: 30000, deliveryToAddress: 50000, ...extra });
const icon = () => null;
const icons = new Proxy({}, { get: () => icon });

test('SF-05 telefon maydoni: «+998» qotirilgan, 9 raqam 2-3-2-2, ko‘chirilgan «+998 …» ham o‘qiladi', () => {
  const { phoneDigits, formatPhoneLocal, toE164, formatPhoneFull } = loadTypeScript('src/lib/phone.ts');
  assert.equal(phoneDigits('+998 (90) 123-45-67'), '901234567');
  assert.equal(phoneDigits('90 123 45 67 89'), '901234567');
  assert.equal(formatPhoneLocal('90123'), '90 123');
  assert.equal(toE164('90123'), null);
  assert.equal(toE164('901234567'), '+998901234567');
  assert.equal(formatPhoneFull('+998901234567'), '+998 90 123 45 67');
});

test('SF-05 mahsulot: tavsif qatorlari ✓ ro‘yxat, «Qutida» xususiyatdan, og‘irlik va kategoriya jadvalda', () => {
  const { descriptionParts, productSpecs } = loadTypeScript('src/components/product/product-sections.tsx', { 'next/link': { __esModule: true, default: () => null }, '../icons': icons });
  assert.deepEqual(descriptionParts('- Telefonga ulanadi\n• Ixcham g‘ilof\n\n'), { bullets: ['Telefonga ulanadi', 'Ixcham g‘ilof'], text: null });
  assert.deepEqual(descriptionParts('Bitta jumla.'), { bullets: [], text: 'Bitta jumla.' });
  const specs = productSpecs(item(1, { weightGrams: 5600, categoryInfo: { id: '3', name: 'Elektronika' }, attributes: [{ name: 'Aloqa', value: 'Bluetooth' }, { name: 'Qutida', value: 'Quloqchinlar, kabel' }] }));
  assert.equal(specs.box, 'Quloqchinlar, kabel');
  assert.deepEqual(specs.rows, [['Aloqa', 'Bluetooth'], ['Og‘irlik', '5.6 kg'], ['Kategoriya', 'Elektronika']]);
});

test('SF-05 «Yana qo‘shasizmi?» — sotuvdagi va arzonlari oldin; «Boshqa bo‘limlardan» — boshqa bo‘limdan', () => {
  const { pickUpsell, pickOthers, pickShelf } = loadTypeScript('src/lib/product-picks.ts', {
    '@/services/product.service': { inStockFirst: (list) => [...list.filter((p) => p.inStock !== false), ...list.filter((p) => p.inStock === false)] },
  });
  const product = item(170, { categoryInfo: { id: '1', name: 'Elektronika' } });
  const pool = [item(170), item(262), item(5, { inStock: false }), item(159), item(89, { categoryInfo: { id: '2', name: 'Oziq-ovqat' } })];
  assert.deepEqual(pickUpsell(product, pool).map((p) => p.id), ['159', '89']);
  assert.deepEqual(pickOthers(product, pool).map((p) => p.id), ['89']);
  assert.deepEqual(pickShelf(product, [item(5, { inStock: false }), item(170), item(4)]).map((p) => p.id), ['4', '5']);
});

const purchaseMocks = (cart = {}) => ({
  'next/navigation': { useRouter: () => ({ push() {} }) },
  'next/image': { __esModule: true, default: ({ alt }) => React.createElement('img', { alt }) },
  'next/link': { __esModule: true, default: ({ href, children, className }) => React.createElement('a', { href, className }, children) },
  '@/providers/cart-provider': { useCart: () => ({ items: [], quantity: 0, subtotal: 0, ready: true, loading: false, tryAdd: async () => ({ ok: true }), ...cart }) },
  './product-page-context': { useProductPage: () => ({ lastAdded: null, added() {} }), ProductShelf: ({ products }) => React.createElement('div', { className: 'shelf' }, products.map((p) => p.name).join(',')) },
  './share-menu': { ShareMenu: () => React.createElement('button', null, 'Ulashish') },
  './notify-dialog': { NotifyDialog: () => null },
  './line-stepper': { LineStepper: ({ line }) => React.createElement('div', { className: 'stepper' }, line.quantity) },
  '../icons': icons,
});

test('SF-05 xarid bloki: yetkazish tanlovi, «Jami», «Buyurtma berish»; BAD; qoldiq 0 (mah-1)', () => {
  const { ProductPurchase } = loadTypeScript('src/components/product/product-purchase.tsx', purchaseMocks());
  const render = (product, props = {}) => renderToStaticMarkup(React.createElement(ProductPurchase, { product, url: 'https://elchi.test/product/2', upsell: [], others: [], otherHref: '/katalog/elektronika', ...props }));

  let html = render(item(2, { name: 'Aqlli soat', price: 170000, isBad: true }), { upsell: [item(159, { name: 'Fen' })] });
  assert.match(html, /role="radiogroup" aria-label="Yetkazish"/);
  assert.match(html, /Markazgacha<\/span><b>30 000 so‘m/);
  assert.match(html, /Jami 200 000 so‘m/);
  assert.match(html, /Eshikkacha bo‘lsa — 220 000 so‘m/);
  assert.match(html, /To‘lov — tovarni olganingizda/);
  assert.match(html, /Dori vositasi emas/);
  assert.equal(html.match(/Buyurtma berish/g)?.length, 2, 'blokdagi va pastki paneldagi tugma');
  assert.match(html, /Yana qo‘shasizmi\?/);
  assert.match(html, /aria-label="Fenni savatga qo‘shish"/);

  html = render(item(5, { name: 'Termos', price: 129000, inStock: false }), { others: [item(89, { name: 'Asal' })] });
  assert.match(html, /Vaqtincha yo‘q/);
  assert.match(html, /Hozir buyurtma qabul qilinmaydi/);
  assert.match(html, /Boshqa bo‘limlardan/);
  assert.doesNotMatch(html, /Buyurtma berish|radiogroup|Ulashish/);
});

test('QA 12-16: «Qaytganda xabar bering» backendda yo‘q — tugma, SMS va’dasi va izoh chiqmaydi, blok to‘liq', () => {
  const { NOTIFY_ON_RETURN_ENABLED } = loadTypeScript('src/services/notify.service.ts', { '@/lib/api': { apiRequest: async () => {} } });
  assert.equal(NOTIFY_ON_RETURN_ENABLED, false, 'kalit sukut bo‘yicha o‘chiq');
  const { ProductPurchase } = loadTypeScript('src/components/product/product-purchase.tsx', purchaseMocks());
  const html = renderToStaticMarkup(React.createElement(ProductPurchase, { product: item(5, { name: 'Termos', price: 129000, inStock: false }), url: 'u', upsell: [], others: [item(89, { name: 'Asal' })], otherHref: '/katalog/uy' }));
  assert.match(html, /chip-status--etibor">Vaqtincha yo‘q<\/span><span>129 000 so‘m/);
  assert.match(html, /buy__out-title">Hozir buyurtma qabul qilinmaydi<\/p><p class="buy__out-text">Sotuvga qaytganda buyurtmani shu sahifadan berasiz — havolani saqlab qo‘ying\.<\/p>/);
  assert.match(html, /href="\/katalog\/uy" class="btn btn--block buy__other"|class="btn btn--block buy__other" href="\/katalog\/uy"/, 'tugma o‘rnida shu bo‘limga havola');
  assert.doesNotMatch(html, /Qaytganda xabar bering|raqamingizni qoldiring|bitta SMS|aria-haspopup="dialog"/);
  assert.match(html, /Boshqa bo‘limlardan/);
});

test('QA 12-16: kalit yoqilsa «Qaytganda xabar bering» dizayndagidek qaytadi (mah-1)', () => {
  const mocks = { ...purchaseMocks(), '@/services/notify.service': { NOTIFY_ON_RETURN_ENABLED: true } };
  const { ProductPurchase } = loadTypeScript('src/components/product/product-purchase.tsx', mocks);
  const html = renderToStaticMarkup(React.createElement(ProductPurchase, { product: item(5, { name: 'Termos', price: 129000, inStock: false }), url: 'u', upsell: [], others: [], otherHref: '/katalog/uy' }));
  assert.match(html, /Sotuvga qaytganda SMS bilan xabar beramiz — raqamingizni qoldiring\./);
  assert.match(html, /aria-haspopup="dialog"[^>]*>Qaytganda xabar bering<\/button><p class="buy__out-note">Faqat shu tovar haqida, bitta SMS\.<\/p>/);
  assert.doesNotMatch(html, /buy__other/);
});

test('SF-05 pastki panel: shu sahifadan qo‘shilgan tovar «− 1 +» bilan, «Savatda N ta · Jami» butun buyurtma', () => {
  const extra = { id: '901', productId: '159', name: 'Fen', image: '', unitPrice: 159000, quantity: 1, lineTotal: 159000 };
  const mocks = purchaseMocks({ items: [extra], quantity: 1, subtotal: 159000 });
  mocks['./product-page-context'] = { ...mocks['./product-page-context'], useProductPage: () => ({ lastAdded: '159', added() {} }) };
  const { ProductPurchase } = loadTypeScript('src/components/product/product-purchase.tsx', mocks);
  const html = renderToStaticMarkup(React.createElement(ProductPurchase, { product: item(2, { price: 170000 }), url: 'u', upsell: [], others: [], otherHref: '/katalog' }));
  assert.match(html, /buy-bar buy-bar--added/);
  assert.match(html, /Savatda 2 ta · Jami<\/span><b>359 000 so‘m/, '159 000 + 170 000 + 30 000 markazgacha');
});

test('SF-05 «Savatga» xatosi tugma ostida: 404/409 — «sotuvda emas», tarmoq — «qo‘shib bo‘lmadi»', () => {
  const { AddError, ADD_ERRORS } = loadTypeScript('src/components/product/add-error.tsx', { 'next/link': { __esModule: true, default: ({ href, children, className }) => React.createElement('a', { href, className }, children) }, '../icons': icons });
  assert.equal(ADD_ERRORS.unavailable, 'Bu tovar hozir sotuvda emas — savatga qo‘shilmadi.');
  assert.equal(ADD_ERRORS.failed, 'Savatga qo‘shib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.');
  assert.match(renderToStaticMarkup(React.createElement(AddError, { reason: 'unavailable', otherHref: '/katalog/uy' })), /role="alert".*href="\/katalog\/uy"[^>]*>Boshqa tovarlarni ko‘rish/);
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(AddError, { reason: 'failed', otherHref: '/katalog/uy' })), /Boshqa tovarlarni ko‘rish/);
});
