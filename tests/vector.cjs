// Test the published site at the document root or a project subdirectory.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:3000/");

// Reproduce a visitor scrolling before a slow script finishes, then use real
// wheel events rather than directly setting the GSAP playhead.
async function checkContinuity(browser) {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 640 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  let release;
  const library = new Promise((resume) => (release = resume));
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/gsap.min.js")) await library;
    return url.origin === base.origin ? route.continue() : route.abort();
  });
  await page.goto(base.href, { waitUntil: "commit" });
  const story = page.locator(".svg-journey");
  await story.waitFor();
  await story.evaluate((node) => node.scrollIntoView());
  const first = story.locator("h2").first();
  const before = await first.boundingBox();
  await page.mouse.wheel(0, 400);
  await page.waitForFunction(
    (y) =>
      document.querySelector(".story-copy h2").getBoundingClientRect().top <
      y - 200,
    before.y,
    { timeout: 2500 },
  );
  release();
  await page.waitForSelector(".svg-journey.drawn");
  assert(
    await page.evaluate(() => {
      const ids = Array.from(
        document.querySelectorAll("[id]"),
        (node) => node.id,
      );
      return new Set(ids).size === ids.length;
    }),
    "Duplicate IDs can animate the wrong SVG element",
  );

  const rewind = () => story.evaluate((node) => node.scrollIntoView());
  await rewind();
  const table = page.locator("#item5");
  await page.waitForFunction(
    () => {
      const matrix = document
        .querySelector("#item5")
        .transform.baseVal.getItem(0).matrix;
      // The table also crosses y = 0 while shrinking into its box.
      return Math.abs(matrix.f) < 0.5 && matrix.a > 0.999;
    },
    null,
    { timeout: 3000 },
  );
  const start = await table.boundingBox();
  await page.mouse.wheel(0, 95);
  await page.waitForFunction(
    (top) =>
      document.querySelector("#item5").getBoundingClientRect().top < top - 12,
    start.y,
    { timeout: 1500 },
  );
  for (const dy of [950, 1200, 1870, -360, 260]) await page.mouse.wheel(0, dy);
  await page.waitForSelector("#shutter:visible", { timeout: 2500 });
  const bridge = page.locator("#bridge");
  const bridgePosition = await bridge.getAttribute("transform");
  await page.mouse.wheel(0, 310);
  await page.waitForFunction(
    (old) =>
      document.querySelector("#bridge").getAttribute("transform") !== old,
    bridgePosition,
    { timeout: 1500 },
  );
  // Simulate a page restored with its scroll offset already changed.
  await story.evaluate((node) => {
    const travel =
      node.offsetHeight - node.querySelector(".stage").offsetHeight;
    scrollBy(0, node.getBoundingClientRect().top + travel * 0.71);
    dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  });
  assert.equal(await page.locator("#door-edge").getAttribute("height"), "0");
  assert(await page.locator("#shutter").isHidden());
  await page.mouse.wheel(0, -1200);
  await page.waitForSelector("#shutter:visible", { timeout: 2500 });
  await rewind();
  await page.waitForSelector("#item5:visible", { timeout: 2500 });
  assert(await page.locator("#shutter").isHidden());
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    "Delayed script, first wheel, swift changes of direction and restore passed",
  );
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const fallback = await browser.newPage();
    await fallback.route("**/*", (route) => {
      const url = new URL(route.request().url());
      return url.origin === base.origin &&
        !url.pathname.endsWith("/gsap.min.js")
        ? route.continue()
        : route.abort();
    });
    await fallback.goto(base.href + "#services");
    assert(await fallback.locator(".svg-journey:not(.live)").count());
    assert((await fallback.locator(".welcome").count()) === 0);
    assert(await fallback.locator(".story-copy h2").first().isVisible());
    await fallback
      .locator(".story-quote")
      .click({ trial: true, timeout: 3000 });
    await fallback.close();
    console.log("Script fallback and anchor entry passed");

    await checkContinuity(browser);

    for (const [width, height] of [
      [1366, 800],
      [390, 844],
      [844, 390],
      [320, 568],
      [768, 1024],
      [540, 720],
    ]) {
      const page = await browser.newPage({ viewport: { width, height } });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("request", (r) => {
        if (/\.mp4|move-.*webp|journey\.js/.test(r.url())) errors.push(r.url());
      });
      await page.route("**/*", (r) =>
        new URL(r.request().url()).origin === base.origin
          ? r.continue()
          : r.abort(),
      );
      await page.goto(base.href);
      const opener = page.locator(".welcome");
      if (width === 1366) {
        assert(await opener.isVisible());
        await opener.waitFor({ state: "detached", timeout: 2600 });
      } else {
        await page.mouse.click(width / 2, height / 2);
        await opener.waitFor({ state: "detached", timeout: 500 });
        assert.equal(page.url(), base.href);
      }
      const stage = page.locator(".svg-journey.drawn");
      await stage.waitFor({ timeout: 4000 });
      assert.equal(await page.locator("video").count(), 0);
      for (const [pct, selector] of [
        [0, "#interior"],
        [17, "#box0"],
        [26, "#seal"],
        [42, "#box1"],
        [54, "#shutter"],
        [80, "#item1"],
        [89, "#signed"],
        [95, "#hold"],
        [100, ".story-quote"],
        [54, "#shutter"],
        [0, "#item0"],
      ]) {
        await stage.evaluate(
          (el, f) =>
            scrollBy(
              0,
              el.getBoundingClientRect().top +
                ((el.offsetHeight - el.querySelector(".stage").offsetHeight) *
                  f) /
                  100,
            ),
          pct,
        );
        await page.waitForTimeout(1250);
        const el = page.locator(selector);
        assert(await el.isVisible(), selector);
        const bounds = await el.boundingBox();
        assert(
          bounds.x >= -1 && bounds.x + bounds.width <= width + 1,
          selector,
        );
        assert(
          bounds.y >= -1 && bounds.y + bounds.height <= height + 1,
          selector,
        );
        if (pct < 42 || pct > 65) {
          assert.equal(
            await page.locator("#door-edge").getAttribute("height"),
            "0",
          );
          assert(await page.locator("#shutter").isHidden());
        }
        const copy = page.locator(".story-copy .reading");
        assert.equal(await copy.count(), 1);
        assert.equal(
          await copy.evaluate((el) => getComputedStyle(el).opacity),
          "1",
        );
        if (pct === 89 || pct === 26) {
          const documentBox = await page.locator("#paperwork").boundingBox();
          const caption = await copy.boundingBox();
          assert(
            caption.y + caption.height < documentBox.y ||
              caption.x + caption.width < documentBox.x,
            "Caption overlaps inventory",
          );
        }
        if (pct === 100) {
          assert(await page.locator("#trust").isVisible());
          const badge = await page.locator("#trust").boundingBox();
          assert(
            badge.y + badge.height < bounds.y ||
              badge.x > bounds.x + bounds.width,
            "Stamp overlaps quote action",
          );
          await el.click({ trial: true, timeout: 1800 });
        }
        assert(
          await page.evaluate(() => document.body.scrollWidth <= innerWidth),
        );
      }
      assert.equal(
        await page.locator(".story-quote").getAttribute("href"),
        "get-a-quote.html",
      );
      assert.equal(
        await page.locator(".site-header a[href^='tel:']").getAttribute("href"),
        "tel:+919966416323",
      );
      assert.deepEqual(errors, []);
      console.log("Vector scroll, rewind and quote passed", width);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
