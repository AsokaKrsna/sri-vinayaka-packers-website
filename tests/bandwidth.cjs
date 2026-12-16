// Cold, throttled Chromium visits. All third-party requests are intercepted.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = new URL(process.argv[2] || "http://127.0.0.1:3000/");

async function visit(browser, mbps, width, height) {
  const mobile = width < 600;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: mobile ? 2 : 1,
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const requests = [];
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== base.origin) return route.abort();
    requests.push(url.pathname);
    return route.continue();
  });
  const session = await page.context().newCDPSession(page);
  await session.send("Network.enable");
  await session.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 75,
    downloadThroughput: mbps * 125000,
    uploadThroughput: 1250000,
    connectionType: "wifi",
  });
  const started = Date.now();
  await page.goto(base.href, { waitUntil: "domcontentloaded" });
  const story = page.locator(".svg-journey.drawn");
  await story.waitFor({ timeout: 8000 });
  const ready = Date.now() - started;
  await page.locator(".welcome").waitFor({ state: "detached", timeout: 3000 });
  assert(
    await page.evaluate(() =>
      ["header .logo", ".hero .box"].every(
        (sel) => document.querySelector(sel).naturalWidth > 0,
      ),
    ),
  );
  const art = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .filter((r) => /\/(story\.(css|js)|gsap\.min\.js)\?/.test(r.name))
      .map((r) => r.encodedBodySize),
  );
  assert.equal(art.length, 3);
  const bytes = art.reduce((a, b) => a + b, 0);
  assert(
    bytes > 0 && bytes < 150000,
    "SVG, GSAP and story CSS exceeded 150 kB",
  );
  const isPhoto = (path) =>
    /\/(transport|packing|home|office|intercity)\.webp$/.test(path);
  assert(!requests.some(isPhoto), "Secondary images competed with the opening");
  await story.evaluate((el) => el.scrollIntoView());
  if (mobile) {
    const move = (type, y) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: 155, y }],
      });
    await move("touchStart", 640);
    for (const y of [588, 522, 477, 436, 398]) await move("touchMove", y);
    await page.waitForTimeout(120);
    await move("touchEnd");
    await page.waitForFunction(
      () => document.querySelector("#box5").style.opacity > 0.01,
      null,
      { timeout: 2500 },
    );
  }
  await story.evaluate((el) =>
    scrollBy(
      0,
      el.getBoundingClientRect().top + (el.offsetHeight - innerHeight) * 0.52,
    ),
  );
  await page.locator("#shutter:visible").waitFor({ timeout: 3000 });
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll(".choices img,.prints img")].every(
        (img) => img.complete && img.naturalWidth,
      ),
    null,
    { timeout: 8000 },
  );
  assert.equal(requests.filter(isPhoto).length, 5);
  assert(
    !requests.some((path) =>
      /\.mp4$|\/move-|\/pictures\/|journey\.js/.test(path),
    ),
  );
  assert.deepEqual(errors, []);
  console.log(
    mbps,
    "Mbps",
    width,
    "px. SVG ready in",
    ready,
    "ms.",
    bytes,
    "animation bytes. All five images ready by the road scene.",
  );
  await page.close();
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    await visit(browser, 1, 390, 844);
    await visit(browser, 2, 1366, 768);
  } finally {
    await browser.close();
  }
})();
