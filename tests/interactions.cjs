// Run on a local copy. Intercept every external request, including Pageclip.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:3000/");
const preview = base.pathname.endsWith("/dev/");

async function exercise(browser, mobile) {
  const page = await browser.newPage(
    mobile
      ? {
          hasTouch: true,
          isMobile: true,
          viewport: { width: 390, height: 844 },
        }
      : { viewport: { width: 1366, height: 820 } },
  );
  const requests = [],
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.origin === base.origin) return route.continue();
    if (url.hostname !== "send.pageclip.co") return route.abort();
    assert.equal(req.method(), "POST");
    requests.push(Object.fromEntries(new URLSearchParams(req.postData())));
    return route.fulfill({
      status: requests.length === 1 ? 503 : 200,
      json: { success: requests.length > 1 },
      headers: { "Access-Control-Allow-Origin": base.origin },
    });
  });
  const open = async (path) => page.goto(new URL(path, base).href);
  const toggle = page.locator(".toggle");
  await open("services.html");
  if (mobile) await toggle.tap();
  else await page.locator("header .brand").hover();
  await page.locator("nav a").first().waitFor();
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  await page.keyboard.press("Escape");
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  await page.locator(".jump").click();
  assert(
    await page
      .locator("#choose")
      .evaluate((el) => el.getBoundingClientRect().top >= 70),
  );
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.locator(".top-link").click();
  await page.waitForFunction(() => scrollY === 0);
  assert.equal(new URL(page.url()).hash, "");
  await page.mouse.move(0, 0);
  await open(mobile ? "about.html#reviews" : "#reviews");
  const active = page.locator(".quotes .current");
  assert.match(await active.textContent(), /Rajaramesh/);
  const y = await page
    .locator(".review-controls")
    .evaluate((el) => el.getBoundingClientRect().top);
  await page.waitForFunction(
    () =>
      document.querySelector(".quotes .current")?.textContent.includes("Amash"),
    null,
    { timeout: 13000 },
  );
  assert(
    Math.abs(
      (await page
        .locator(".review-controls")
        .evaluate((el) => el.getBoundingClientRect().top)) - y,
    ) < 2,
  );
  await page.locator("[data-prev]").click();
  assert.match(await active.textContent(), /Rajaramesh/);
  assert.equal(
    await page.locator("[data-pause]").getAttribute("aria-label"),
    "Play automatic reviews",
  );
  await page.locator("[data-next]").click();
  assert.match(await active.textContent(), /Amash/);
  await page.locator("[data-write]").click();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("dialog").isVisible(), false);
  await page.locator("[data-write]").click();
  const form = page.locator("#feedback"),
    submit = form.locator("button");
  if (preview) {
    assert(await submit.isDisabled());
    assert.equal(await form.getAttribute("action"), null);
    await form.evaluate((el) => el.requestSubmit());
    assert.equal(requests.length, 0);
  } else {
    await submit.click();
    assert.equal(requests.length, 0);
    await page.getByRole("radio", { name: "4 stars" }).check();
    await form.locator("select").selectOption({ label: "Office relocation" });
    await form.locator("textarea").fill("Test sample");
    await submit.click();
    await page.getByText(/couldn’t confirm delivery/).waitFor();
    assert.equal(await form.locator("textarea").inputValue(), "Test sample");
    await submit.click();
    await page.getByText(/review was sent privately/).waitFor();
    assert.equal(requests.length, 2);
    assert.deepEqual(requests[1], {
      request_type: "Private customer review",
      rating: "4",
      service: "Office relocation",
      name: "",
      message: "Test sample",
    });
    assert(
      !(await page.evaluate(() => JSON.stringify(window.dataLayer))).includes(
        "Test sample",
      ),
    );
    assert.equal(await page.locator(".quotes figure").count(), 4);
  }
  assert.deepEqual(errors, []);
  console.log(
    "Passed menu, services, back to top, reviews and privacy",
    mobile ? "mobile" : "desktop",
    preview ? "preview" : "main",
  );
  await page.close();
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    await Promise.all([exercise(browser, true), exercise(browser, false)]);
  } finally {
    await browser.close();
  }
})();
