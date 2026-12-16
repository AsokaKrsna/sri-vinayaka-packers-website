// Old links may contain a campaign query and an anchor. Test them with real
// browser navigation on a local copy, including the GitHub Pages subpath.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { chromium } = require("playwright");
const base = new URL(process.argv[2] || "http://127.0.0.1:3000/");
const files = [
  ...readFileSync("sitemap.xml", "utf8").matchAll(/<loc>(.*?)<\/loc>/g),
].map(([, link]) => new URL(link).pathname.slice(1));

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    for (const javaScriptEnabled of [true, false]) {
      const page = await browser.newPage({ javaScriptEnabled });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("response", (res) => {
        if (res.status() >= 400) errors.push(res.url());
      });
      await page.route("**/*", (route) =>
        new URL(route.request().url()).origin === base.origin
          ? route.continue()
          : route.abort(),
      );
      for (const file of files) {
        const suffix = javaScriptEnabled ? "?from=preview#main" : "";
        await page.goto(new URL("dev/" + file + suffix, base).href, {
          waitUntil: "commit",
        });
        const dest = new URL(file + suffix, base).href;
        await page.waitForURL(dest, { timeout: 5000 });
        const responseURL = await page
          .locator('link[rel="canonical"]')
          .getAttribute("href");
        assert.equal(responseURL, "https://srivinayakapackers.in/" + file);
        assert.equal(await page.locator("h1").count(), 1);
        if (["", "about.html", "get-a-quote.html"].includes(file)) {
          assert.match(
            await page.locator("form").getAttribute("action"),
            /^https:\/\/script\.google\.com\//,
          );
          assert(await page.locator("form button[type=submit]").isEnabled());
        }
      }
      assert.deepEqual(errors, []);
      console.log(
        "Redirects and production forms passed for",
        files.length,
        "pages. JavaScript enabled",
        javaScriptEnabled,
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
