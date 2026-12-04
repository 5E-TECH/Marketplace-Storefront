import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

/**
 * SF-04 TC3 (jonli): mehmon savati kirishsiz ishlaydi — tovar qo‘shiladi, sahifa yangilangach saqlanadi,
 * savat sahifasida hammasi bitta posilkada (do‘kon guruhi va tanlash belgisi yo‘q). So‘rovlar `/api/backend/storefront/cart*`
 * ga `X-Session-Id` bilan ketadi; kirish, sevimli, checkout yo‘llariga birorta so‘rov ketmaydi.
 * `CART_AUDIT_FILE` berilsa — brauzer yuborgan hamma backend so‘rovi (usul, yo‘l, status) shu faylga yoziladi.
 */
const base = process.env.CART_TEST_URL ?? "http://127.0.0.1:3002";
const profile = await mkdtemp(join(tmpdir(), "elchi-cart-browser-"));
const chrome = spawn(process.env.CHROME_PATH ?? "google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
let socket;
let spawnError;
chrome.on("error", (error) => { spawnError = error; });

async function until(check, description) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (spawnError) throw spawnError;
    const value = await check();
    if (value) return value;
    await delay(150);
  }
  throw new Error(`Timed out: ${description}`);
}

try {
  const port = await until(async () => (await readFile(join(profile, "DevToolsActivePort"), "utf8").catch(() => "")).split("\n")[0], "Chrome startup");
  const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((response) => response.json());
  socket = new WebSocket(targets.find((target) => target.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.addEventListener("open", resolve, { once: true }); socket.addEventListener("error", reject, { once: true }); });
  let sequence = 0;
  const pending = new Map();
  const exceptions = [];
  const backend = new Map();
  socket.addEventListener("message", (event) => {
    const data = JSON.parse(event.data);
    if (data.method === "Runtime.exceptionThrown") exceptions.push(data.params.exceptionDetails.text);
    if (data.method === "Network.requestWillBeSent" && data.params.request.url.includes("/api/")) {
      const url = new URL(data.params.request.url);
      const headers = Object.fromEntries(Object.entries(data.params.request.headers).map(([key, value]) => [key.toLowerCase(), value]));
      backend.set(data.params.requestId, { method: data.params.request.method, path: url.pathname, session: headers["x-session-id"] ?? null, status: null });
    }
    if (data.method === "Network.responseReceived" && backend.has(data.params.requestId)) backend.get(data.params.requestId).status = data.params.response.status;
    const request = pending.get(data.id);
    if (!request) return;
    pending.delete(data.id);
    if (data.error) request.reject(new Error(data.error.message)); else request.resolve(data.result);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    const deadline = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 10_000);
    pending.set(id, { resolve: (value) => { clearTimeout(deadline); resolve(value); }, reject: (error) => { clearTimeout(deadline); reject(error); } });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;
  const requests = () => [...backend.values()];
  const cartPatches = () => requests().filter((item) => item.method === "PATCH" && /\/storefront\/cart\/items\//.test(item.path));
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Network.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 1, mobile: true });

  await send("Page.navigate", { url: base });
  await until(() => evaluate("document.readyState === 'complete' && Boolean([...document.querySelectorAll('[data-testid=product-card-add]')].find((button) => !button.disabled))"), "enabled cart button");
  for (const selector of ["a[href='/login']", "a[href='/profile']", "a[href='/favorites']", ".favorite", ".header-notifications"]) {
    assert.equal(await evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`), false, `${selector} olib tashlanishi kerak`);
  }
  const productId = await evaluate("[...document.querySelectorAll('[data-testid=product-card-add]')].find((button) => !button.disabled).closest('[data-product-id]').dataset.productId");
  await evaluate(`document.querySelector('[data-product-id="${productId}"] [data-testid=product-card-add]').click()`);
  await until(() => evaluate(`document.querySelector('[data-product-id="${productId}"] [data-testid=product-card-stepper] b')?.textContent === '1'`), "inline quantity stepper");

  // TC3: sahifa yangilangach tovar savatda turadi (kalit shu qurilmada saqlangan).
  const sessionId = await evaluate("localStorage.getItem('guest_session_id')");
  assert.match(sessionId ?? "", /^[a-zA-Z0-9_-]{16,128}$/, "BE-34 x-session-id formati");
  await send("Page.reload");
  await until(() => evaluate(`document.readyState === 'complete' && document.querySelector('[data-product-id="${productId}"] [data-testid=product-card-stepper] b')?.textContent === '1'`), "cart restored after reload");
  assert.equal(await evaluate("localStorage.getItem('guest_session_id')"), sessionId, "yangilashda kalit o‘zgarmaydi");

  const patchesBefore = cartPatches().length;
  await evaluate(`(async () => {
    for (let count = 2; count <= 4; count += 1) {
      document.querySelector('[data-product-id="${productId}"] [data-testid=product-card-stepper] button:last-child').click();
      await new Promise(requestAnimationFrame);
    }
  })()`);
  await until(() => evaluate(`document.querySelector('[data-product-id="${productId}"] [data-testid=product-card-stepper] b')?.textContent === '4'`), "optimistic quantity increase");
  await until(() => cartPatches().length === patchesBefore + 1, "debounced cart synchronization");
  await delay(1200);
  assert.equal(cartPatches().length, patchesBefore + 1, "Uchta tez bosish bitta PATCH bo‘lishi kerak");

  await send("Page.navigate", { url: `${base}/cart` });
  await until(() => evaluate("document.readyState === 'complete' && Boolean(document.querySelector('[data-testid=cart-item]'))"), "cart page");
  assert.equal(await evaluate("document.querySelectorAll('[data-testid=cart-parcel]').length"), 1, "hammasi bitta posilkada");
  assert.match(await evaluate("document.querySelector('[data-testid=cart-parcel]').textContent"), /Hammasi bitta posilkada/);
  assert.equal(await evaluate(`document.querySelector('[data-testid=cart-item][data-product-id="${productId}"] .quantity b')?.textContent`), "4");
  assert.equal(await evaluate("document.querySelectorAll('input[type=checkbox], .cart-seller-group').length"), 0, "do‘kon guruhi va tanlash belgisi yo‘q");
  assert.equal(await evaluate("Boolean(document.querySelector('a[href=\"/checkout\"]'))"), false, "eski checkout havolasi yo‘q");
  assert.ok(await evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth"), "Mobil savat gorizontal toshmaydi");

  await until(() => evaluate("!document.querySelector('[data-testid=cart-item] .cart-row-actions > button')?.disabled"), "cart actions ready");
  await evaluate("document.querySelector('[data-testid=cart-item] .cart-row-actions > button').click()");
  await until(() => evaluate("!document.querySelector('[data-testid=cart-item]') && /Savatingiz hozircha bo‘sh/.test(document.body.textContent)"), "cart cleanup");

  const calls = requests();
  const cartCalls = calls.filter((item) => item.path.startsWith("/api/backend/storefront/cart"));
  assert.ok(cartCalls.length >= 4, "savat so‘rovlari /api/backend/storefront/cart* ga ketadi");
  assert.ok(cartCalls.every((item) => item.session === sessionId), "har savat so‘rovida X-Session-Id");
  assert.deepEqual(calls.filter((item) => /\/(auth|favorites|checkout|orders|guest|notifications|storefront\/shops|storefront\/search)\b|\/api\/backend\/cart/.test(item.path)), [], "olib tashlangan yo‘llarga so‘rov yo‘q");
  assert.deepEqual(calls.filter((item) => item.status !== null && item.status >= 400), [], "backend xato bermadi");
  assert.deepEqual(exceptions, []);
  if (process.env.CART_AUDIT_FILE) await writeFile(process.env.CART_AUDIT_FILE, `${JSON.stringify(calls.map(({ method, path, status, session }) => ({ method, path, status, session: session ? "x-session-id" : null })), null, 2)}\n`);
  console.log(`PASS SF-04 TC3: mehmon savati (productId ${productId}) qo‘shildi, yangilashdan keyin saqlandi, bitta posilka, 3 bosish -> 1 PATCH, o‘chirildi; ${calls.length} backend so‘rovi, ${cartCalls.length} tasi savatga, hammasi X-Session-Id bilan.`);
} finally {
  socket?.close();
  chrome.kill();
  await delay(300);
  await rm(profile, { recursive: true, force: true });
}
