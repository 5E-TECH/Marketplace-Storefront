#!/usr/bin/env node
/**
 * SF-03 TC3 — e2e: brauzerda (JS bilan) manzilli forma → «Rahmat» → Lead pikseli, S1 va S3 da.
 * Tizimdagi Chrome (`playwright-core`, `channel: 'chrome'`, brauzer yuklanmaydi; CI: `npm i --no-save playwright-core@1.64.1`).
 * Sotuvchi piksel skriptlari (Meta, TikTok) tarmoqqa chiqmaydi — bo‘sh skript beriladi, chaqiriqlar navbatda qoladi.
 * Tekshiriladi: Lead bir marta, eventID = lid ID (Meta va TikTok bir xil); qayta yuklanganda Lead yo‘q (TC3 SF-02).
 * SF-07: huquqiy sahifalar shu domenda (footer — shu oynada, «Tovar sahifasiga qaytish» bilan; rozilik havolasi — yangi
 * oynada), noma’lum havola — 404-1, huquqiy/xato/404 sahifalarida piksel so‘rovi yo‘q, 360 px da yon aylantirish yo‘q.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { startServer } from './serve.mjs';

const CODE = 'mockPiksel';
const server = await startServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: process.env.CI ? ['--no-sandbox'] : [] });

async function leadEvents(page) {
  return page.evaluate(() => ({
    meta: (window.fbq?.queue ?? []).filter((call) => call[0] === 'track' && call[1] === 'Lead').map((call) => call[3]?.eventID),
    tiktok: (Array.isArray(window.ttq) ? window.ttq : []).filter((call) => call[0] === 'track' && call[1] === 'SubmitForm').map((call) => call[3]?.event_id),
  }));
}

async function scenario(variant) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addCookies([{ name: 'elchi_variant', value: variant, url: server.base }]);
  await context.route(/connect\.facebook\.net|analytics\.tiktok\.com/, (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  const page = await context.newPage();
  await page.goto(`${server.base}/${CODE}?sub1=abc&utm_source=fb`);
  assert.equal(await page.locator('.lp').getAttribute('data-variant'), variant);
  assert.deepEqual(await leadEvents(page), { meta: [], tiktok: [] }, 'mahsulot sahifasida Lead yo‘q');
  // SF-08: birinchi kirishda qurilma belgisi — HttpOnly (sahifa skriptlari ko‘rmaydi), 1 yil.
  const device = (await context.cookies()).find((cookie) => cookie.name === 'elchi_did');
  assert.match(device?.value ?? '', /^[A-Za-z0-9_-]{22}$/, 'elchi_did cookie yo‘q');
  assert.equal(device.httpOnly, true);
  assert.equal(device.sameSite, 'Lax');
  assert.ok(device.expires * 1000 - Date.now() > 364 * 24 * 3600 * 1000, 'muddat 1 yil');
  assert.doesNotMatch(await page.evaluate(() => document.cookie), /elchi_did/);

  if (variant === 's3') {
    await page.locator('#s3-order button[type=submit]').click();
    await page.waitForURL(`**/${CODE}/buyurtma**`);
  }
  await page.locator('#viloyat').waitFor(); // gidratsiya: JS bilan viloyat → tuman
  await page.fill('#ism', 'Aziza');
  await page.fill('#telefon', '901234567');
  await page.selectOption('#viloyat', '1726');
  await page.selectOption('#tuman', '1726266');
  await page.fill('#manzil', 'Navoiy ko‘chasi, 12-uy');
  await page.check('#rozilik');
  await page.locator('#lead-form button[type=submit]').click();
  await page.waitForURL(`**/${CODE}/rahmat`);
  await page.getByText('Rahmat, Aziza!').waitFor();
  await page.waitForFunction(() => (window.fbq?.queue ?? []).some((call) => call[1] === 'Lead'));

  const events = await leadEvents(page);
  assert.equal(events.meta.length, 1, 'Meta Lead bir marta');
  assert.match(events.meta[0], /^\d+$/, 'eventID — lid ID');
  assert.deepEqual(events.tiktok, events.meta, 'TikTok event_id — o‘sha lid ID');

  await page.reload();
  await page.getByText('Rahmat, Aziza!').waitFor();
  await page.waitForFunction(() => (window.fbq?.queue ?? []).some((call) => call[1] === 'PageView'));
  assert.deepEqual(await leadEvents(page), { meta: [], tiktok: [] }, 'qayta yuklanganda Lead yuborilmaydi');
  assert.equal((await context.cookies()).find((cookie) => cookie.name === 'elchi_did')?.value, device.value, 'SF-08 TC2: o‘sha belgi');
  await context.close();
  return events.meta[0];
}

// ─── SF-07: huquqiy va tizim sahifalari ──────────────────────────────────────────
const PIXEL_HOSTS = /connect\.facebook\.net|facebook\.com\/tr|analytics\.tiktok\.com/;

/** Brauzer konteksti (360 px telefon) va shu kontekstdagi piksel so‘rovlari. */
async function phoneContext(variant = 's1') {
  const context = await browser.newContext({ viewport: { width: 360, height: 780 } });
  await context.addCookies([{ name: 'elchi_variant', value: variant, url: server.base }]);
  const pixelRequests = [];
  await context.route(PIXEL_HOSTS, (route) => { pixelRequests.push(route.request().url()); return route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }); });
  return { context, pixelRequests };
}

const SF07 = [
  ['TC1: footer havolasi shu oynada, shu domenda; «Tovar sahifasiga qaytish» tovarga qaytaradi; rozilik havolasi yangi oynada', async () => {
    const { context } = await phoneContext('s1');
    try {
      const page = await context.newPage();
      await page.goto(`${server.base}/${CODE}?sub1=abc&utm_source=fb`);
      const footerLink = page.locator('.site-footer a', { hasText: 'Ommaviy oferta' });
      await footerLink.evaluate((element) => element.scrollIntoView({ block: 'center' }));
      await footerLink.click();
      await page.waitForURL(`${server.base}/oferta`);
      await page.locator('h1', { hasText: 'Ommaviy oferta' }).waitFor();
      assert.equal(await page.locator('.site-footer a[aria-current="page"]').textContent(), 'Ommaviy oferta');
      for (const [label, href] of [['Maxfiylik', '/maxfiylik'], ['Qaytarish tartibi', '/qaytarish']]) {
        assert.equal(await page.locator('.site-footer a', { hasText: label }).getAttribute('href'), href);
      }
      // Qaytish havolasi reklama parametrlarini saqlaydi: qaytishdagi klik ham o‘sha manba bilan.
      const back = page.locator('.legal__backrow a');
      assert.equal(await back.getAttribute('href'), `/${CODE}?sub1=abc&utm_source=fb`);
      await back.click();
      await page.waitForURL(`${server.base}/${CODE}?sub1=abc&utm_source=fb`);

      const consent = page.locator('label.consent a');
      await consent.evaluate((element) => element.scrollIntoView({ block: 'center' }));
      const [popup] = await Promise.all([context.waitForEvent('page'), consent.click()]);
      await popup.waitForLoadState();
      assert.equal(popup.url(), `${server.base}/oferta`);
      assert.equal(page.url(), `${server.base}/${CODE}?sub1=abc&utm_source=fb`, 'forma sahifasi o‘z joyida qoladi');
    } finally {
      await context.close();
    }
  }],
  ['TC2: noma’lum havola — 404-1 matni va ochilgan havola (shu domen va yo‘l)', async () => {
    const { context } = await phoneContext('s3');
    try {
      const page = await context.newPage();
      const response = await page.goto(`${server.base}/nomalumKod1`);
      assert.equal(response.status(), 404);
      await page.locator('h1', { hasText: 'Bu havola bo‘yicha sahifa topilmadi' }).waitFor();
      await page.locator('.opened-link', { hasText: '/nomalumKod1' }).waitFor();
    } finally {
      await context.close();
    }
  }],
  ['TC4 va TC5: huquqiy, xato, 404 va to‘xtatilgan sahifalarda piksel so‘rovi yo‘q; 360 px da yon aylantirish yo‘q', async () => {
    for (const variant of ['s1', 's3']) {
      const { context, pixelRequests } = await phoneContext(variant);
      try {
        const page = await context.newPage();
        for (const pathname of ['/oferta', '/maxfiylik', '/qaytarish', '/nomalumKod1', '/mockOchirilgan', '/mockXato', '/mockYoq', '/mockHavola', '/mockOlingan']) {
          await page.goto(`${server.base}${pathname}`, { waitUntil: 'networkidle' });
          const width = await page.evaluate(() => document.documentElement.scrollWidth);
          assert.ok(width <= 360, `${variant} ${pathname}: kenglik ${width} px`);
        }
        assert.deepEqual(pixelRequests, [], `${variant}: piksel so‘rovlari`);
        // Mahsulot sahifasi ham 360 px ga sig‘adi.
        await page.goto(`${server.base}/${CODE}`, { waitUntil: 'networkidle' });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 360, `${variant} /${CODE}`);
      } finally {
        await context.close();
      }
    }
  }],
];

let failed = 0;
try {
  for (const variant of ['s1', 's3']) {
    try {
      const leadId = await scenario(variant);
      console.log(`ok - ${variant}: manzilli forma → «Rahmat» → Lead (eventID ${leadId}), qayta yuklanganda yo‘q`);
    } catch (error) {
      failed += 1;
      console.error(`not ok - ${variant}: ${error.message}`);
    }
  }
  for (const [name, run] of SF07) {
    try {
      await run();
      console.log(`ok - SF-07 ${name}`);
    } catch (error) {
      failed += 1;
      console.error(`not ok - SF-07 ${name}: ${error.message}`);
    }
  }
} finally {
  await browser.close();
  server.stop();
}
if (failed) process.exit(1);
console.log('\ne2e: S1, S3 va SF-07 o‘tdi');
