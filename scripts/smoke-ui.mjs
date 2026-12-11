import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const base = process.env.UI_TEST_URL ?? "http://127.0.0.1:3001";
const homeResponse = await fetch(base);
const homeHtml = await homeResponse.text();
assert.equal(homeResponse.status, 200);
// SF-05 S2: bosh sahifa SSR da tovar kartalari, bo‘lim va mahsulot havolalari bilan keladi.
assert.match(homeHtml, /class="product-card[ "]/, "Product cards must be present in the SSR HTML");
assert.match(homeHtml, /href="\/katalog\//, "SSR categories must use shareable slug URLs");
const productPath = homeHtml.match(/href="(\/product\/[^"?#]+)"/)?.[1];
const categoryPath = homeHtml.match(/href="(\/katalog\/[^"?#]+)"/)?.[1];
assert.ok(productPath && categoryPath, "Backend catalog must provide product and category links");
// SF-04: /login, /profile kabi olib tashlangan yo'llar 404 sahifasini (sf-sayt-404) sayt layouti ichida ochadi.
const routes = ["/", "/katalog", `${categoryPath}?sort=price%3Aasc`, "/qidiruv?q=__missing_product__", "/cart", productPath, "/buyurtma", "/oferta", "/maxfiylik", "/qaytarish", "/login", "/profile/orders", "/katalog-yoq/elektronka"];
// Savat va rasmiylashtirish telefonda o‘z sarlavhasi bilan (sayt sarlavhasi yashirin, sf-sayt-*.mobil).
const ownTop = new Set(["/cart", "/buyurtma"]);

const emptyResponse = await fetch(`${base}/qidiruv?q=__missing_product__`);
const emptyHtml = await emptyResponse.text();
assert.equal(emptyResponse.status, 200);
assert.match(emptyHtml, /«__missing_product__» bo‘yicha hech narsa topilmadi/, "Empty search needs an understandable SSR message");
const profile = await mkdtemp(join(tmpdir(), "elchi-ui-browser-"));
const chrome = spawn(process.env.CHROME_PATH ?? "google-chrome", [
  "--headless=new",
  "--no-sandbox",
  "--disable-gpu",
  "--disable-dev-shm-usage",
  "--remote-debugging-port=0",
  `--user-data-dir=${profile}`,
  "about:blank",
], { stdio: "ignore" });

let socket;
let spawnError;
chrome.on("error", (error) => { spawnError = error; });

async function until(check, description) {
  const deadline = Date.now() + 25_000;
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
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  let sequence = 0;
  const pending = new Map();
  socket.addEventListener("message", (event) => {
    const data = JSON.parse(event.data);
    const request = pending.get(data.id);
    if (!request) return;
    pending.delete(data.id);
    if (data.error) request.reject(new Error(data.error.message));
    else request.resolve(data.result);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    const deadline = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`CDP timeout: ${method}`));
    }, 10_000);
    pending.set(id, {
      resolve: (value) => { clearTimeout(deadline); resolve(value); },
      reject: (error) => { clearTimeout(deadline); reject(error); },
    });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result.value;

  await send("Runtime.enable");
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 1, mobile: true });

  for (const route of routes) {
    await send("Page.navigate", { url: `${base}${route}` });
    await until(() => evaluate("document.readyState === 'complete' && Boolean(document.querySelector('header.site-header')) && Boolean(document.querySelector('footer.site-footer'))"), `${route} layout`);
    const result = await evaluate(`(() => {
      const root = document.documentElement;
      const visible = (element) => Boolean(element) && getComputedStyle(element).display !== "none";
      return {
        width: root.clientWidth,
        scrollWidth: root.scrollWidth,
        headerVisible: visible(document.querySelector("header.site-header")),
        ownTopVisible: visible(document.querySelector(".cart-top")),
        footerVisible: visible(document.querySelector("footer.site-footer")),
      };
    })()`);
    assert.equal(result.width, 375, `${route}: viewport must be 375px`);
    assert.ok(result.scrollWidth <= result.width, `${route}: horizontal overflow (${result.scrollWidth}px > ${result.width}px)`);
    assert.ok(result.footerVisible, `${route}: footer must be visible`);
    if (ownTop.has(route)) assert.ok(!result.headerVisible && result.ownTopVisible, `${route}: page has its own top bar on phones`);
    else assert.ok(result.headerVisible, `${route}: site header must be visible`);
  }

  await send("Page.navigate", { url: `${base}${categoryPath}?sort=price%3Aasc` });
  await until(() => evaluate("document.readyState === 'complete' && Boolean(document.querySelector('.product-card'))"), "category catalog");
  const filterState = await evaluate(`({
    path: location.pathname,
    sort: new URLSearchParams(location.search).get("sort"),
    activeSort: document.querySelector(".catalog-sort[aria-current=true]")?.textContent.trim(),
    products: document.querySelectorAll(".catalog .product-card:not(.catalog-others .product-card)").length,
    // Bitta sahifada sotuvdagilar oldin, «Vaqtincha yo‘q» oxirida; «Boshqa bo‘limlardan» — alohida blok.
    prices: [...document.querySelectorAll(".catalog .product-card:not(.product-card--out):not(.catalog-others .product-card) .product-card__price")].map((element) => Number(element.textContent.replace(/\\D/g, ""))),
    outAfter: [...document.querySelectorAll(".catalog .product-card:not(.catalog-others .product-card)")].map((element) => element.classList.contains("product-card--out")).join(","),
  })`);
  assert.deepEqual({ path: filterState.path, sort: filterState.sort, activeSort: filterState.activeSort }, { path: categoryPath, sort: "price:asc", activeSort: "Avval arzon" });
  assert.ok(filterState.products > 0, "Backend category must contain products");
  assert.deepEqual(filterState.prices, [...filterState.prices].sort((left, right) => left - right), "Price sorting must change the rendered product order");
  assert.doesNotMatch(filterState.outAfter, /true,false/, "«Vaqtincha yo‘q» tovarlar sotuvdagilardan keyin");

  await send("Page.navigate", { url: `${base}/` });
  await until(() => evaluate("document.readyState === 'complete' && Boolean(document.querySelector('.product-card__name'))"), "backend product name");
  const searchTerm = await evaluate("document.querySelector('.product-card__name').textContent.trim().split(/\\s+/)[0]");
  await send("Page.navigate", { url: `${base}/qidiruv?q=${encodeURIComponent(searchTerm)}&sort=price%3Aasc` });
  await until(() => evaluate("document.readyState === 'complete' && Boolean(document.querySelector('.catalog .product-card'))"), "search results");
  const searchState = await evaluate(`({
    q: new URLSearchParams(location.search).get("q"),
    input: document.querySelector("#header-search")?.value,
    activeSort: document.querySelector(".catalog-sort[aria-current=true]")?.textContent.trim(),
    names: [...document.querySelectorAll(".catalog .product-card__name")].map(element => element.textContent.trim()),
  })`);
  assert.equal(searchState.q, searchTerm);
  assert.equal(searchState.input, searchTerm);
  assert.equal(searchState.activeSort, "Avval arzon");
  assert.ok(searchState.names.some(name => name.toLocaleLowerCase("uz").includes(searchTerm.toLocaleLowerCase("uz"))), "Search must return the selected backend product");

  await send("Page.navigate", { url: `${base}/qidiruv?q=__missing_product__` });
  await until(() => evaluate("document.readyState === 'complete' && Boolean(document.querySelector('.search-empty'))"), "empty search results");
  const alternatives = await evaluate("document.querySelectorAll('.search-empty__shelf .product-card').length");
  assert.ok(alternatives > 0 && alternatives <= 4, "«Balki bular kerakdir» — 1…4 tovar");

  await send("Page.navigate", { url: `${base}/` });
  await until(() => evaluate("document.readyState === 'complete' && Boolean(document.querySelector('#header-search'))"), "search input");
  await evaluate("document.querySelector('#header-search').focus()");
  await send("Input.insertText", { text: searchTerm });
  await until(() => evaluate("Boolean(document.querySelector('.search-suggest [role=option]'))"), "search suggestions");
  assert.match(await evaluate("document.querySelector('.search-suggest [role=option]')?.textContent"), new RegExp(searchTerm, "i"));

  await send("Page.navigate", { url: `${base}${productPath}` });
  await until(() => evaluate("document.readyState === 'complete' && Boolean(document.querySelector('.buy__order, .buy__notify'))"), "product page");
  const productState = await evaluate(`({
    reviews: Boolean(document.querySelector("#reviews, .reviews-section")),
    seller: Boolean(document.querySelector(".seller-card, a[href^='/dokon/']")),
    favorite: Boolean(document.querySelector(".favorite, .detail-heart")),
    action: document.querySelector(".buy__order, .buy__notify")?.textContent.trim(),
  })`);
  assert.deepEqual({ reviews: productState.reviews, seller: productState.seller, favorite: productState.favorite }, { reviews: false, seller: false, favorite: false }, "SF-04: sharh, do‘kon va sevimli yo‘q");
  assert.match(productState.action, /Buyurtma berish|Qaytganda xabar bering/);
  const notFound = await fetch(`${base}/login`);
  assert.equal(notFound.status, 404, "SF-04: /login — 404");
  assert.match(await notFound.text(), /Bu sahifa topilmadi/);
  console.log(`PASS: backend catalog, sort, search and suggestions, product page without shop/reviews, 404 for removed routes and ${routes.length} routes at 375px without horizontal overflow.`);
} finally {
  socket?.close();
  chrome.kill();
  await delay(300);
  await rm(profile, { recursive: true, force: true });
}
