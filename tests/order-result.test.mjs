import assert from 'node:assert/strict';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTypeScript } from './load-typescript.mjs';

const result = loadTypeScript('src/lib/order-result.ts');
const TOKEN = 'A'.repeat(40) + '_-9';

test('SF-05 «rahmat»: ish vaqti Toshkent bo‘yicha 09:00–21:00 (sq-1), havola kaliti va holatlar', () => {
  assert.equal(result.isOffHours(new Date('2026-12-05T03:59:00Z')), true, '08:59');
  assert.equal(result.isOffHours(new Date('2026-12-05T04:00:00Z')), false, '09:00');
  assert.equal(result.isOffHours(new Date('2026-12-05T15:59:00Z')), false, '20:59');
  assert.equal(result.isOffHours(new Date('2026-12-05T16:00:00Z')), true, '21:00');
  assert.equal(result.isConfirmToken(TOKEN), true);
  assert.equal(result.isConfirmToken('abc'), false);
  assert.equal(result.isConfirmToken(`${TOKEN}x`), false);
  assert.equal(result.failureState(409), 'expired');
  assert.equal(result.failureState(404), 'invalid');
  assert.equal(result.failureState(429), 'failed');
  assert.equal(result.failureState(undefined), 'failed');
  assert.equal(result.parseConfirmState('tasdiqlandi'), 'confirmed');
  assert.equal(result.parseConfirmState(['muddat']), 'expired');
  assert.equal(result.parseConfirmState('boshqa'), null);
});

const order = { leadId: '81', confirmMode: 'CALL', requested: 'CALL', name: 'Aziza', phone: '+998931112233', items: [{ name: 'Fen', quantity: 1, total: 159000 }, { name: 'Aqlli soat', quantity: 2, total: 340000 }], mode: 'markaz', delivery: 30000, total: 529000, address: 'Andijon viloyati, Asaka tumani, Turkiston ko‘chasi, 27-uy' };

test('SF-05 oxirgi ariza: saqlash va o‘qish, eski yozuvda `requested` yo‘q bo‘lsa — haqiqiy usul', () => {
  const { parseLastOrder } = loadTypeScript('src/lib/last-order.ts');
  assert.deepEqual(parseLastOrder(JSON.stringify(order)), order);
  const old = { ...order };
  delete old.requested;
  assert.equal(parseLastOrder(JSON.stringify({ ...old, confirmMode: 'SMS' })).requested, 'SMS');
  assert.equal(parseLastOrder('{'), null);
  assert.equal(parseLastOrder(JSON.stringify({ ...order, leadId: 81 })), null);
  assert.equal(parseLastOrder(null), null);
});

const views = loadTypeScript('src/components/checkout/thanks-view.tsx', {
  'next/navigation': { useRouter: () => ({ replace() {} }) },
  'next/link': { __esModule: true, default: ({ href, children, className }) => React.createElement('a', { href, className }, children) },
  '@/providers/cart-provider': { useCartActions: () => ({}) },
});
const thanks = (value, offHours = false) => renderToStaticMarkup(React.createElement(views.OrderThanks, { order: value, offHours }));

test('SF-05 «rahmat» qo‘ng‘iroq bilan (sf-sayt-sorov-qabul #qongiroq) va ish vaqtidan tashqari (sq-1)', () => {
  let html = thanks(order);
  assert.match(html, /<h1 id="natija">Rahmat, Aziza!<\/h1><p>Arizangiz qabul qilindi\.<\/p>/);
  assert.match(html, /Telefoningizni yoningizda tuting va qo‘ng‘iroqqa javob bering/);
  assert.match(html, /Shu raqamga qo‘ng‘iroq qilamiz:<\/p><p class="notice-card__phone">\+998 93 111 22 33<\/p>/);
  assert.match(html, /<span>Fen<\/span><b>159 000 so‘m<\/b>.*<span>Aqlli soat, 2 ta<\/span><b>340 000 so‘m<\/b>/s);
  assert.match(html, /Yetkazish, markazgacha<\/span><b>30 000 so‘m/);
  assert.match(html, /Jami 529 000 so‘m/);
  assert.match(html, /Jami savatda ko‘rganingizdek\. Operator ham shu summani aytadi\./);
  assert.match(html, /Manzil<\/p><p>Andijon viloyati, Asaka tumani, Turkiston ko‘chasi, 27-uy<\/p>/);
  assert.match(html, /Keyin nima bo‘ladi.*Tasdiqlangach SMS keladi\./s);
  assert.match(html, /href="\/katalog"[^>]*>Boshqa tovarlarni ko‘rish/);
  assert.doesNotMatch(html, /SMS yuborilmadi|\[taklif\]/);
  html = thanks(order, true);
  assert.match(html, /Hozir ish vaqtidan tashqari — operatorimiz 09:00 dan keyin qo‘ng‘iroq qiladi\./);
});

test('SF-05 «rahmat» SMS bilan (#sms) va SMS so‘ralib qo‘ng‘iroq bo‘lgani (sq-3)', () => {
  let html = thanks({ ...order, confirmMode: 'SMS', requested: 'SMS', mode: 'eshik', delivery: 50000 });
  assert.match(html, /Endi SMS dagi havolani bosing/);
  assert.match(html, /Buyurtmani tasdiqlash uchun <b class="nowrap">\+998 93 111 22 33<\/b> raqamiga SMS yubordik\./);
  assert.match(html, /Havola 30 daqiqa ishlaydi\./);
  assert.match(html, /SMS da ham shu summa yoziladi\./);
  assert.match(html, /Yetkazish, eshikkacha<\/span><b>50 000 so‘m/);
  assert.match(html, /Havolani bosganingizda buyurtma tasdiqlanadi\./);
  html = thanks({ ...order, requested: 'SMS' });
  assert.match(html, /Bu safar buyurtmani operator qo‘ng‘iroq qilib tasdiqlaydi — SMS yuborilmadi\./);
  assert.match(html, /Telefoningizni yoningizda tuting/);
});

test('QA 12-16: «rahmat» — rasmiylashtirish saqlagan summa savatdagi backend posilka hisobi bilan bir xil (2×2 kg → 374 000)', () => {
  const { cartSummary, orderTotals } = loadTypeScript('src/lib/cart-view.ts');
  const item = { id: '1', productId: '2', name: 'Aqlli soat', image: '/a.png', unitPrice: 170000, quantity: 2, lineTotal: 340000 };
  const product = { id: '2', name: 'Aqlli soat', price: 170000, image: '', images: [], category: 'Uy', description: '', attributes: [], isBad: false, inStock: true, deliveryToCenter: 30000, deliveryToAddress: 50000 };
  const summary = cartSummary([item], { 2: { status: 'ok', product } }, { delivery: { center: 34000, address: 54000 }, weightGrams: 4000, grandTotal: { whereDeliver: 'CENTER', goods: 340000, amount: 374000 } });
  for (const [mode, delivery, total, text] of [['markaz', 34000, 374000, /Yetkazish, markazgacha<\/span><b>34 000 so‘m.*Jami 374 000 so‘m/s], ['eshik', 54000, 394000, /Yetkazish, eshikkacha<\/span><b>54 000 so‘m.*Jami 394 000 so‘m/s]]) {
    const { chosen, total: sum } = orderTotals(summary, mode);
    assert.equal(chosen, delivery);
    assert.equal(sum, total);
    assert.match(thanks({ ...order, items: [{ name: 'Aqlli soat', quantity: 2, total: 340000 }], mode, delivery: chosen, total: sum }), text);
  }
});

const confirmMocks = (confirm = async () => ({ status: 'CONFIRMED' })) => ({
  'next/link': { __esModule: true, default: ({ href, children, className }) => React.createElement('a', { href, className }, children) },
  '@/services/site-order.service': { orderService: { confirm } },
});

test('SF-05 SMS havola sahifasi: tasdiqlanmoqda + JS siz tugma (sq-5, sq-9), tasdiqlandi (sq-6), muddat (sq-7), noto‘g‘ri (sq-8)', () => {
  const { ConfirmView } = loadTypeScript('src/components/checkout/confirm-view.tsx', confirmMocks());
  const view = (initial) => renderToStaticMarkup(React.createElement(ConfirmView, { token: TOKEN, initial }));
  let html = view(null);
  assert.match(html, /role="status".*Buyurtma tasdiqlanmoqda…/s);
  assert.match(html, /<noscript>.*Buyurtmani tasdiqlaysizmi\?.*action="\/api\/buyurtma\/tasdiq" method="post"><input type="hidden" name="token" value="A{40}_-9"\/>.*Buyurtmani tasdiqlash/s);
  html = view('confirmed');
  assert.match(html, /Buyurtmangiz tasdiqlandi.*Operator qo‘ng‘irog‘ini kutish shart emas\./s);
  assert.doesNotMatch(html, /Tasdiqlangach SMS keladi/, 'tasdiqlangan — bu qadam yo‘q');
  assert.match(html, /Posilka yo‘lga chiqqanda trek raqami bilan SMS keladi\./);
  html = view('expired');
  assert.match(html, /<h1 class="notice-card__title">.*Havola muddati o‘tgan.*Buyurtmangiz bekor bo‘lmadi: operatorimiz qo‘ng‘iroq qilib, uni tasdiqlaydi\./s);
  html = view('invalid');
  assert.match(html, /<h1>Havola ishlamadi<\/h1>.*href="\/"[^>]*>Bosh sahifaga/s);
  html = view('failed');
  assert.match(html, /role="alert".*Tasdiqlab bo‘lmadi\./s);
  assert.match(html, /type="submit">Buyurtmani tasdiqlash/);
});

test('SF-05 JS siz tasdiqlash: forma → BE-34 confirm → 303 havola sahifasiga `?holat=`', async () => {
  class ApiError extends Error { constructor(status) { super('x'); this.status = status; } }
  const outcomes = [];
  const { POST } = loadTypeScript('src/app/api/buyurtma/tasdiq/route.ts', {
    '@/lib/api': { ApiError },
    '@/services/site-order.service': { orderService: { confirm: async (token) => { outcomes.push(token); const next = outcomes.length; if (next === 2) throw new ApiError(409); if (next === 3) throw new ApiError(404); if (next === 4) throw new Error('network'); return { status: 'CONFIRMED' }; } } },
  });
  const post = (token) => {
    const body = new FormData();
    body.set('token', token);
    return POST(new Request('http://sayt/api/buyurtma/tasdiq', { method: 'POST', body }));
  };
  for (const state of ['tasdiqlandi', 'muddat', 'notogri', 'xato']) {
    const response = await post(TOKEN);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('location'), `/buyurtma/tasdiq/${TOKEN}?holat=${state}`);
  }
  const bad = await post('../../admin');
  assert.equal(bad.headers.get('location'), '/', 'noto‘g‘ri kalit backendga yetmaydi');
  assert.equal(outcomes.length, 4);
});
