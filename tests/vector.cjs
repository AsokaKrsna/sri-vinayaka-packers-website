// The SVG build is served from /dev/ on Pages, or from / on the dev branch.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:3000/dev/");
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

    for (const [width, height] of [
      [1366, 800],
      [390, 844],
      [844, 390],
      [320, 568],
      [768, 1024],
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
          await el.click({ trial: true, timeout: 1800 });
        }
        assert(
          await page.evaluate(() => document.body.scrollWidth <= innerWidth),
        );
      }
      assert.deepEqual(errors, []);
      console.log("Vector scroll, rewind and quote passed", width);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
