// Run on a local copy. Intercept every external request, including Google Apps Script.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:3000/");
const preview = base.pathname.endsWith("/dev/");

async function checkAbout(browser) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === base.origin
      ? route.continue()
      : route.abort(),
  );
  const url = new URL("about.html", base).href;
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  const art = page.locator(".team-visual img");
  await art.evaluate((img) => img.decode());
  assert.match(await art.getAttribute("src"), /team\.webp(?:\?|$)/);

  // A floated image used to push just the statistics to the left on wide screens.
  for (const [width, height] of [
    [1884, 950],
    [1366, 768],
    [801, 720],
    [800, 1024],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    const intro = await page.locator(".about-intro").boundingBox();
    const proof = await page.locator(".proof").boundingBox();
    const team = await page.locator(".split").boundingBox();
    for (const section of [proof, team]) {
      assert.equal(section.x, intro.x, "left edge at " + width);
      assert.equal(section.width, intro.width, "section width at " + width);
    }
    assert(proof.y >= intro.y + intro.height);
    assert(
      await page.locator(".proof strong").evaluateAll((values) =>
        values.every((number) => {
          const label = new Range();
          label.selectNodeContents(number.nextSibling);
          return (
            number.getBoundingClientRect().bottom <=
            label.getBoundingClientRect().top
          );
        }),
      ),
      "numbers must stay above their labels at " + width,
    );
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  }
  await page.locator(".about-intro .jump").click();
  await page.waitForURL(url + "#reviews");
  await page.waitForFunction(() => {
    const title = document
      .querySelector("#reviews-title")
      .getBoundingClientRect();
    return (
      title.top >=
        document.querySelector("header").getBoundingClientRect().bottom &&
      title.top < innerHeight
    );
  });
  await page.locator(".about-intro .button").click();
  await page.waitForURL(new URL("get-a-quote.html", base).href);
  await page.locator("#estimate").waitFor();

  // A failed request and retry should still leave visitors with an illustration.
  await page.route("**/team.webp*", (route) => route.abort());
  await page.goto(url);
  await page
    .locator('.team-visual img[src$="fleet.webp"]')
    .evaluate((img) => img.decode());
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    "Passed About us layout, links and artwork fallback",
    base.pathname,
  );
}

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
  // Exercise both versions while the owner upgrades the Apps Script deployment.
  const legacy = mobile && !preview;
  let reads = 0;
  const requests = [],
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.origin === base.origin) return route.continue();
    if (url.hostname !== "script.google.com") return route.abort();
    assert.match(url.pathname, /^\/macros\/s\/[\w-]+\/exec$/);
    const headers = { "Access-Control-Allow-Origin": base.origin };
    if (req.method() === "GET") {
      reads++;
      return route.fulfill({
        headers,
        json: {
          count: 0,
          sum: 0,
          reviews: [],
          ...(legacy ? {} : { displayNames: true }),
        },
      });
    }
    assert.equal(req.method(), "POST");
    const data = Object.fromEntries(new URLSearchParams(req.postData()));
    const firstTry = !requests.some((r) => r.type === data.type);
    requests.push(data);
    return route.fulfill({
      status: firstTry ? 503 : 200,
      json: { ok: !firstTry, type: data.type, id: data.id },
      headers,
    });
  });
  const open = async (path) => page.goto(new URL(path, base).href);
  const toggle = page.locator(".toggle");
  await open("services.html");
  const nav = page.locator("header nav");
  const header = page.locator("header");
  const checkOpening = async () => {
    await page.locator("header:not(.compact)").waitFor();
    assert.equal(await toggle.isVisible(), mobile);
    assert.equal(await nav.evaluate((n) => n.inert), mobile);
    if (mobile) {
      await toggle.tap();
      await nav.waitFor();
      await page.keyboard.press("Escape");
    } else {
      await page.keyboard.press("Escape");
      assert.equal(await nav.getByRole("link").count(), 5);
    }
  };
  await checkOpening();
  const height = await header.evaluate((h) => h.offsetHeight);
  await page.evaluate(() => scrollTo(0, 150));
  await page.locator("header.compact").waitFor();
  await nav.waitFor({ state: "hidden" });
  assert.equal(await header.evaluate((h) => h.offsetHeight), height);
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  // Use viewport coordinates. Locator.hover can scroll sticky elements
  // back to their original position and re-open the full navigation.
  const target = mobile ? toggle : page.locator("header .brand");
  const box = await target.boundingBox();
  const pointer = [box.x + box.width / 2, box.y + box.height / 2];
  if (mobile) await page.touchscreen.tap(...pointer);
  else await page.mouse.move(...pointer);
  await nav.waitFor();
  assert.equal(await page.evaluate(() => scrollY), 150);
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  await page.keyboard.press("Escape");
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  if (!mobile) {
    await nav.waitFor({ state: "hidden" });
    await toggle.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    assert(
      await nav
        .locator("a")
        .first()
        .evaluate((link) => link === document.activeElement),
    );
    await page.keyboard.press("Escape");
  }
  await page.locator(".jump").click();
  assert(
    await page
      .locator("#choose")
      .evaluate((el) => el.getBoundingClientRect().top >= 70),
  );
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const truck = page.locator(".delivery-truck");
  await truck.evaluate((img) => img.decode());
  const first = await truck.boundingBox();
  await page.waitForTimeout(240);
  const second = await truck.boundingBox();
  assert(Math.abs(second.x - first.x) > 2, "truck should cross the bridge");
  assert.equal(second.y, first.y);
  const bridge = await page.locator(".riverfront").boundingBox();
  assert(
    Math.abs(second.y + second.height - bridge.y - (bridge.height * 82) / 126) <
      1,
    "tyres should sit on bridge deck",
  );
  await page.locator(".top-link").click();
  await page.waitForFunction(() => scrollY === 0);
  assert.equal(new URL(page.url()).hash, "");
  await checkOpening();
  await page.mouse.move(0, 0);
  await open(mobile ? "about.html#reviews" : "#reviews");
  if (mobile) {
    assert.equal(await page.locator("h1").innerText(), "About us");
  } else {
    assert(
      await page
        .locator("#reviews")
        .evaluate(
          (section) =>
            section.getBoundingClientRect().top ===
            section.previousElementSibling.getBoundingClientRect().bottom,
        ),
    );
  }
  assert.equal(
    await page.locator("#reviews-title").innerText(),
    "What customers think",
  );
  assert.doesNotMatch(await page.locator("#reviews").textContent(), /Justdial/);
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
  assert.equal(await page.locator("[data-pause]").count(), 0);
  await page.locator("[data-next]").click();
  assert.match(await active.textContent(), /Amash/);
  await page.locator("[data-write]").click();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("dialog").isVisible(), false);
  await page.locator("[data-write]").click();
  const form = page.locator("#feedback"),
    submit = form.locator("button");
  assert.equal(reads, preview ? 0 : 1);
  assert.equal(await page.locator(".website-score").count(), 0);
  const name = form.locator("input[name=displayName]");
  assert.equal(await name.isVisible(), !legacy);
  assert.equal(await form.locator("textarea:required").count(), 0);
  if (preview) {
    assert(await submit.isDisabled());
    assert.equal(await form.getAttribute("action"), null);
    await form.evaluate((el) => el.requestSubmit());
    assert.equal(requests.length, 0);
  } else {
    await submit.click();
    assert.equal(requests.length, 0);
    await page.getByRole("radio", { name: "4 stars" }).check();
    if (!legacy) {
      await submit.click();
      assert.equal(requests.length, 0);
      await name.fill("Anu");
    }
    await form.locator("textarea").fill("Test sample");
    await submit.click();
    await page.getByRole("button", { name: "Send by email" }).waitFor();
    assert.equal(requests.length, 1);
    assert.equal(await form.locator("textarea").inputValue(), "Test sample");
    await submit.click();
    await page.getByText(/awaiting approval/).waitFor();
    assert.equal(requests.length, 2);
    assert.deepEqual(requests[0], requests[1]);
    assert.match(requests[1].id, /^[a-f0-9]{32}$/);
    assert.deepEqual(requests[1], {
      id: requests[0].id,
      ...(legacy
        ? { consent: "public-v1" }
        : { consent: "public-v2", displayName: "Anu" }),
      rating: "4",
      comment: "Test sample",
    });
    assert(
      !(await page.evaluate(() => JSON.stringify(window.dataLayer))).includes(
        "Test sample",
      ),
    );
    assert.equal(await page.locator(".quotes figure").count(), 4);
    await page.keyboard.press("Escape");
    await page.locator("[data-write]").click();
    assert.equal(await form.locator("textarea").inputValue(), "");
    await page.getByRole("radio", { name: "5 stars" }).check();
    assert.equal(await name.inputValue(), "");
    if (!legacy) await name.fill("Ravi");
    await submit.click();
    await page.getByText(/awaiting approval/).waitFor();
    assert.notEqual(requests[2].id, requests[1].id);
    assert.deepEqual(requests[2], {
      id: requests[2].id,
      ...(legacy
        ? { consent: "public-v1" }
        : { consent: "public-v2", displayName: "Ravi" }),
      rating: "5",
      comment: "",
    });
    assert.equal(requests.length, 3);
    assert.equal(await page.locator(".email-review").isVisible(), false);
  }
  await open("contact.html");
  await page.locator(".contact-visual img").evaluate((img) => img.decode());
  assert.equal(await page.locator(".contact-intro a[href^='tel:']").count(), 1);
  assert.equal(await page.locator(".contact-email").count(), 1);
  if (preview) {
    assert.equal(reads, 0);
    assert.equal(requests.length, 0);
  }
  await open("get-a-quote.html");
  const estimate = page.locator("#estimate");
  const button = estimate.locator("button");
  assert.equal(await page.locator("#estimate-sent").isVisible(), false);
  if (preview) {
    assert(await button.isDisabled());
    assert.equal(await estimate.getAttribute("action"), null);
    assert.equal(reads, 0);
  } else {
    for (const [key, value] of Object.entries({
      departure: "Poranki",
      delivery: "Hyderabad",
      message: "Test inventory",
      name: "Test customer",
      phone: "0000000000",
    }))
      await estimate.locator("[name=" + key + "]").fill(value);
    await button.click();
    await page.getByRole("button", { name: "Try again" }).waitFor();
    assert.equal(
      await estimate.locator('[name="message"]').inputValue(),
      "Test inventory",
    );
    assert.equal(await page.locator("#estimate-sent").isVisible(), false);
    assert.equal(requests.length, 4);
    await button.click();
    await page.getByRole("heading", { name: "Quote request sent" }).waitFor();
    assert.equal(await estimate.isVisible(), false);
    assert.equal(requests.length, 5);
    assert.deepEqual(requests[3], requests[4]);
    assert.equal(requests[4].type, "quote");
    assert.match(requests[4].id, /^[a-f0-9]{32}$/);
    assert.equal(requests[4].phone, "0000000000");
    const analytics = await page.evaluate(() =>
      JSON.stringify(window.dataLayer),
    );
    assert.match(analytics, /quote_request_sent/);
    assert.doesNotMatch(analytics, /Test inventory|0000000000|Test customer/);
    if (process.env.ARTIFACT_DIR) {
      await page.waitForTimeout(580);
      await page.screenshot({
        path:
          process.env.ARTIFACT_DIR +
          "/quote-" +
          (mobile ? "mobile" : "desktop") +
          ".png",
      });
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "Passed menu, services, truck, back to top, reviews, privacy and quotes",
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
    await checkAbout(browser);
    await Promise.all([exercise(browser, true), exercise(browser, false)]);
  } finally {
    await browser.close();
  }
})();
