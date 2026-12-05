import assert from 'node:assert/strict';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTypeScript } from './load-typescript.mjs';

const link = { __esModule: true, default: ({ href, children, className, ...rest }) => React.createElement('a', { href, className, 'aria-current': rest['aria-current'] }, children) };
const mocks = { 'next/link': link };
const render = (entry) => renderToStaticMarkup(React.createElement(loadTypeScript(entry, mocks).default));
const withPhone = (phone, run) => {
  const before = process.env.NEXT_PUBLIC_SUPPORT_PHONE;
  if (phone) process.env.NEXT_PUBLIC_SUPPORT_PHONE = phone; else delete process.env.NEXT_PUBLIC_SUPPORT_PHONE;
  try { return run(); } finally { if (before === undefined) delete process.env.NEXT_PUBLIC_SUPPORT_PHONE; else process.env.NEXT_PUBLIC_SUPPORT_PHONE = before; }
};
const textOf = (html) => html.replace(/<[^>]+>/g, ' ');

test('SF-05 huquqiy matn: versiya buyurtmadagi `consentVersion` bilan bitta, «[…]» joylar va [taklif] chiqmaydi', () => {
  const texts = loadTypeScript('src/lib/legal-texts.ts');
  const { LEGAL_VERSION } = loadTypeScript('src/lib/legal.ts');
  assert.equal(texts.LEGAL_VERSION, LEGAL_VERSION);
  const strings = (value) => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];
  for (const text of strings([texts.OFERTA, texts.MAXFIYLIK, texts.QAYTARISH])) assert.doesNotMatch(text, /\[|EQ-\d|‹|M2|yetkazish-tolov/, text);
  const { LEGAL_LINKS } = loadTypeScript('src/lib/site.ts');
  assert.deepEqual(LEGAL_LINKS.map((item) => item.href), Object.values(texts.LEGAL_HREF));
});

test('SF-05 /oferta (sf-sayt-oferta): yo‘l satri, versiya, mundarija 8 bo‘lim, havolalar sayt ichida, PDF yo‘q', () => {
  const html = withPhone(null, () => render('src/app/oferta/page.tsx'));
  assert.match(html, /aria-label="Yo‘l satri"><a href="\/">Bosh sahifa<\/a>.*aria-current="page">Ommaviy oferta<\/span>/s);
  assert.match(html, /<h1>Ommaviy oferta<\/h1>/);
  assert.match(html, /<dt>Versiya<\/dt><dd>2026-12-03<\/dd>/);
  assert.match(html, /class="legal__actions"/, '«Chop etish» joyi faqat ofertada');
  assert.equal((html.match(/class="toc-side__n"/g) ?? []).length, 8);
  assert.match(html, /<summary>Mundarija · 8 bo‘lim/);
  assert.match(html, /<details class="toc-fold toc-fold--tablet" open=""/);
  assert.match(html, /<details class="toc-fold toc-fold--phone">/);
  assert.match(html, /id="tolov".*5\. To‘lov va chek/s);
  assert.match(html, /href="\/qaytarish"[^>]*>«Qaytarish tartibi»<\/a>/);
  assert.match(html, /href="\/maxfiylik"[^>]*>«Shaxsiy ma’lumotlar siyosati»<\/a>/);
  assert.match(html, /Bo‘limlar va matn — qoralama/);
  assert.doesNotMatch(textOf(html), /PDF|EQ-|\[/);
});

test('SF-05 /maxfiylik (sf-sayt-maxfiylik): «Maxfiylik» yo‘l satrida, manzil maydonlari, cookie bo‘limi, telefon qatori sozlanganda', () => {
  let html = withPhone(null, () => render('src/app/maxfiylik/page.tsx'));
  assert.match(html, /aria-current="page">Maxfiylik<\/span>/);
  assert.match(html, /<h1>Shaxsiy ma’lumotlar siyosati<\/h1>/);
  assert.doesNotMatch(html, /legal__actions/, 'maxfiylikda «Chop etish» yo‘q');
  assert.match(html, /<h2 id="qisqacha-sarlavha">Qisqacha<\/h2>/);
  assert.equal((html.match(/class="toc-side__n"/g) ?? []).length, 8, '«Qisqacha» mundarijada yo‘q');
  assert.match(html, /Ism, telefon va manzil: viloyat, tuman, ko‘cha va uy/);
  assert.match(html, /4\. Reklama piksellari va cookie fayllari/);
  assert.match(html, /Asosiy saytda savat va siz ko‘rgan tovarlar shu qurilmada saqlanadi/);
  assert.doesNotMatch(html, /<dt>Telefon<\/dt>/);
  html = withPhone('+998 71 200 00 00', () => render('src/app/maxfiylik/page.tsx'));
  assert.match(html, /<dt>Telefon<\/dt><dd>\+998 71 200 00 00, qo‘ng‘iroqlar 09:00–21:00<\/dd>/);
});

test('SF-05 /qaytarish (sf-sayt-qaytarish): asos havolasi, kartalar, «Olgandan keyin» faqat telefon bilan, to‘rt qadam', () => {
  let html = withPhone(null, () => render('src/app/qaytarish/page.tsx'));
  assert.match(html, /aria-current="page">Qaytarish tartibi<\/span>/);
  assert.match(html, /<dt>Asos<\/dt><dd><a href="\/oferta#qaytarish" class="u-link legal__meta-link">Ommaviy oferta, 7-bo‘lim<\/a>/);
  assert.match(html, /href="#qadamlar">Qaytarish to‘rt qadamda bo‘ladi<\/a><a class="u-link" href="#shartlar">Qaytarish shartlari/);
  assert.match(html, /Olishdan oldin.*Posilkani olmasangiz, to‘lamaysiz — u omborga qaytadi\./s);
  assert.doesNotMatch(html, /Olgandan keyin/);
  assert.equal((html.match(/class="lsteps__n"/g) ?? []).length, 4);
  html = withPhone('+998 71 200 00 00', () => render('src/app/qaytarish/page.tsx'));
  assert.match(html, /Olgandan keyin.*So‘rov uchun qo‘ng‘iroq qiling:.*href="tel:\+998712000000"/s);
  assert.match(html, /Qo‘ng‘iroqlar <span class="nowrap">09:00–21:00<\/span>/);
});

test('SF-05 huquqiy sahifalarda pastki qismda joriy sahifa qalin, savat paneli chiqmaydi', () => {
  let pathname = '/maxfiylik';
  const navigation = { usePathname: () => pathname };
  const { FooterLegalLinks } = loadTypeScript('src/components/footer-links.tsx', { ...mocks, 'next/navigation': navigation });
  const html = renderToStaticMarkup(React.createElement(FooterLegalLinks));
  assert.match(html, /<a href="\/oferta">Ommaviy oferta<\/a><a href="\/maxfiylik" aria-current="page">Maxfiylik<\/a><a href="\/qaytarish">/);
  const { CartBar } = loadTypeScript('src/components/cart-bar.tsx', { ...mocks, 'next/navigation': navigation, '@/providers/cart-provider': { useCart: () => ({ quantity: 2, subtotal: 318000, ready: true }) } });
  for (const path of ['/oferta', '/maxfiylik', '/qaytarish']) {
    pathname = path;
    assert.equal(renderToStaticMarkup(React.createElement(CartBar)), '', path);
  }
  pathname = '/katalog';
  assert.match(renderToStaticMarkup(React.createElement(CartBar)), /Savatda 2 ta/);
});
