// Deterministic network interruptions for the homepage. No external requests.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const home = process.argv[2] || "http://127.0.0.1:3000/";
const origin = new URL(home).origin;

async function run(browser, test, handle, options = {}) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    ...options,
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (await handle(route, url)) return;
    await route.continue();
  });
  try {
    await test(page);
    assert.deepEqual(errors, []);
    console.log("Passed", test.name);
  } finally {
    await page.close();
  }
}

const waitForMotion = (page) =>
  page.locator(".journey.moving").waitFor({ timeout: 6000 });
const waitForPage = (page) =>
  page.locator(".site-loader").waitFor({ state: "hidden", timeout: 5300 });

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    let release;
    const delayed = new Promise((resolve) => {
      release = resolve;
    });
    await run(
      browser,
      async function scrollBeforeVideoLoads(page) {
        await page.addInitScript(() => {
          Object.defineProperty(navigator, "connection", {
            value: { saveData: true },
          });
          HTMLMediaElement.prototype.play = () =>
            Promise.reject(
              new DOMException("Playback disabled", "NotAllowedError"),
            );
        });
        await page.goto(home, { waitUntil: "domcontentloaded" });
        await page.locator(".site-loader").waitFor();
        const scene = page.locator(".journey");
        const height = await scene.evaluate((s) => s.offsetHeight);
        assert(height > 8440);
        assert(
          await scene.locator(".move-still").evaluate((img) => {
            const rect = img.getBoundingClientRect();
            return rect.width === innerWidth && rect.height === innerHeight;
          }),
        );
        await page.evaluate(() => {
          document.querySelector(".journey").scrollIntoView();
          scrollBy(0, 680);
        });
        await waitForPage(page);
        assert(
          await scene.evaluate((s) => s.getBoundingClientRect().top < -600),
        );
        await page
          .locator(".move-backup")
          .waitFor({ state: "visible", timeout: 2400 });
        release();
        await waitForMotion(page);
        await page
          .locator(".move-backup")
          .waitFor({ state: "hidden", timeout: 2400 });
        await page.waitForFunction(
          () => document.querySelector("video").currentTime > 0.9,
        );
        assert.equal(await scene.evaluate((s) => s.offsetHeight), height);
        await page.evaluate(() => scrollBy(0, 520));
        await page.waitForFunction(
          () => document.querySelector("video").currentTime > 1.6,
        );
        await page.evaluate(() => scrollBy(0, -850));
        await page.waitForFunction(
          () => document.querySelector("video").currentTime < 0.8,
        );
      },
      async (route, url) => {
        if (url.pathname.endsWith(".mp4")) await delayed;
      },
      { reducedMotion: "reduce" },
    );

    let attempts = 0;
    await run(
      browser,
      async function recoverFailedAssets(page) {
        await page.goto(home);
        await waitForMotion(page);
        await waitForPage(page);
        assert.equal(attempts, 2);
        const paths = await page
          .locator(".logo, .box, .loader-mascot, .move-still")
          .evaluateAll((images) =>
            images.map((img) => {
              if (!img.naturalWidth) throw Error(img.src);
              return new URL(img.currentSrc).pathname.split("/").pop();
            }),
          );
        assert(paths.includes("box.png") && paths.includes("opening.webp"));
        assert.equal(paths.filter((path) => path === "vinayaka.png").length, 2);
      },
      async (route, url) => {
        if (
          /(vinayaka\.svg|box\.webp|move-\w+\.webp)$/.test(url.pathname) ||
          (url.pathname.endsWith(".mp4") && ++attempts === 1)
        ) {
          await route.abort();
          return true;
        }
      },
      { viewport: { width: 635, height: 295 } },
    );

    // Reproduce Chrome leaving play() pending with no rejection or waiting
    // event. Then simulate a seek that never completes on the way back.
    for (const stuck of ["play", "seek"]) {
      await run(
        browser,
        async function silentStall(page) {
          await page.goto(home);
          await waitForMotion(page);
          await page.evaluate((stuck) => {
            const section = document.querySelector(".journey");
            const video = section.querySelector("video");
            if (stuck === "play") video.play = () => new Promise(() => {});
            section.scrollIntoView({ behavior: "instant" });
            scrollBy(0, 850);
          }, stuck);
          const backup = page.locator(".move-backup");
          if (stuck === "seek") {
            await page.waitForFunction(() => {
              const v = document.querySelector("video");
              return v.paused && v.currentTime > 1;
            });
            await page.evaluate(() => {
              Object.defineProperty(
                document.querySelector("video"),
                "seeking",
                { get: () => true },
              );
              scrollBy(0, -350);
            });
          }
          await backup.waitFor({ state: "visible", timeout: 2200 });
          const first = Number(await backup.getAttribute("data-pose"));
          assert(first > 5);
          await page.evaluate(() => scrollBy(0, -300));
          await page.waitForFunction(
            (first) =>
              Number(document.querySelector(".move-backup").dataset.pose) <
              first,
            first,
          );
          await page.evaluate(() => scrollBy(0, 1800));
          await page.waitForFunction(
            (first) =>
              Number(document.querySelector(".move-backup").dataset.pose) >
              first,
            first,
          );
          await page
            .locator(".journey")
            .evaluate((s) =>
              s.scrollIntoView({ block: "end", behavior: "instant" }),
            );
          await page.locator('.move-backup[data-pose="215"]').waitFor();
          await page.locator(".trust-mark").waitFor({ state: "visible" });
          assert(
            await page
              .locator(".move-quote")
              .evaluate((q) => getComputedStyle(q).pointerEvents !== "none"),
          );
          await page
            .locator(".journey")
            .evaluate((s) => s.scrollIntoView({ behavior: "instant" }));
          await page.locator('.move-backup[data-pose="0"]').waitFor();
          assert(!(await page.locator(".trust-mark").isVisible()));
        },
        async () => false,
        {
          viewport:
            stuck === "play"
              ? { width: 1366, height: 820 }
              : { width: 390, height: 844 },
        },
      );
    }

    await run(
      browser,
      async function videoUnavailable(page) {
        await page.goto(home);
        await waitForPage(page);
        await page
          .locator(".journey")
          .evaluate((s) => s.scrollIntoView({ behavior: "instant" }));
        await page.locator('.move-backup[data-pose="0"]').waitFor();
        await page.evaluate(() => scrollBy(0, 1100));
        await page.waitForFunction(
          () =>
            Number(document.querySelector(".move-backup").dataset.pose) > 10,
        );
        await page.evaluate(() => scrollBy(0, -1100));
        await page.locator('.move-backup[data-pose="0"]').waitFor();
      },
      async (route, url) => {
        if (url.pathname.endsWith(".mp4")) {
          await route.abort();
          return true;
        }
      },
    );

    let failed = 0;
    await run(
      browser,
      async function mediaOutage(page) {
        await page.goto(home);
        await waitForPage(page);
        assert.equal(failed, 2);
        await page
          .locator(".journey")
          .evaluate((s) => s.scrollIntoView({ behavior: "instant" }));
        await page
          .locator(".journey:not(.cinematic)")
          .waitFor({ timeout: 3000 });
        assert(await page.locator(".move-quote").isVisible());
        assert(
          await page
            .locator(".move-still")
            .evaluate((img) => img.naturalWidth > 0),
        );
        await page.evaluate(() => window.dispatchEvent(new Event("online")));
        await waitForMotion(page);
      },
      async (route, url) => {
        if (/move-\w+-\d+\.webp$/.test(url.pathname)) {
          await route.abort();
          return true;
        }
        if (url.pathname.endsWith(".mp4") && failed < 2) {
          failed++;
          await route.abort();
          return true;
        }
      },
    );

    await run(
      browser,
      async function scriptOutage(page) {
        await page.goto(home);
        await waitForPage(page);
        assert(await page.locator(".move-quote").isVisible());
        assert(await page.locator(".move-still").isVisible());
      },
      async (route, url) => {
        if (url.pathname.endsWith(".js")) {
          await route.abort();
          return true;
        }
      },
    );
  } finally {
    await browser.close();
  }
})();
