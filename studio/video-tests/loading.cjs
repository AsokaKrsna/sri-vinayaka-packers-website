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
  page.locator(".hero .button").waitFor({ timeout: 5300 });

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const laptop = { viewport: { width: 1440, height: 900 } };
    let releaseMascot;
    const mascot = new Promise((resolve) => {
      releaseMascot = resolve;
    });
    await run(
      browser,
      async function coldOpening(page) {
        try {
          await page.goto(home, { waitUntil: "domcontentloaded" });
          await waitForMotion(page);
          // The old timer exposed a blank hero at 1.4 seconds.
          await page.waitForTimeout(1550);
          assert(await page.locator(".hero .button").isVisible());
          for (const selector of [".box", "header .logo"]) {
            assert(
              await page.locator(selector).evaluate(
                (img) => img.currentSrc.startsWith("data:image/") && img.naturalWidth > 0,
              ),
            );
          }
        } finally {
          releaseMascot();
        }
        await waitForPage(page);
        await page.waitForFunction(() => document.querySelector(".box").naturalWidth === 1047);
      },
      async (_, url) => {
        if (url.pathname.endsWith("box.webp")) await mascot;
      },
      laptop,
    );

    let releaseMovie;
    const movie = new Promise((resolve) => {
      releaseMovie = resolve;
    });
    await run(
      browser,
      async function patientOpening(page) {
        try {
          await page.goto(home, { waitUntil: "domcontentloaded" });
          await page.locator(".hero .button").click({ trial: true, timeout: 1500 });
          await page.locator(".call").click({ trial: true, timeout: 1500 });
          await page.evaluate(() => scrollBy(0, 90));
          assert(await page.evaluate(() => scrollY > 0));
          assert(
            await page.locator(".box").evaluate((img) => img.naturalWidth >= 400),
          );
        } finally {
          releaseMovie();
        }
        await waitForMotion(page);
        await waitForPage(page);
        assert(await page.locator(".move-backup").isHidden());
        await page.locator(".journey").evaluate((s) => {
          s.scrollIntoView();
          scrollBy(0, 420);
        });
        await page.waitForFunction(() => {
          const v = document.querySelector("video");
          return v.paused && v.currentTime > 0.45 && v.currentTime < 0.75;
        }, null, { timeout: 3400 });

        // Simulate the first seconds of a byte-range stream. A reverse
        // should present multiple local frames without seeking to the tail.
        await page.evaluate(() => {
          const v = document.querySelector("video");
          Object.defineProperty(v, "buffered", {
            value: { length: 1, start: () => 0, end: () => 3 },
          });
          window.rewindTimes = [];
          v.addEventListener("seeked", () => rewindTimes.push(v.currentTime));
          scrollBy(0, -300);
        });
        await page.waitForFunction(
          () => rewindTimes.length >= 3 && rewindTimes.at(-1) < 0.21,
          null,
          { timeout: 2600 },
        );
        assert(await page.evaluate(() => rewindTimes.every((t) => t < 1)));
      },
      async (route, url) => {
        if (url.pathname.endsWith(".mp4")) await movie;
        if (/box\.(png|webp)$/.test(url.pathname)) {
          await route.abort();
          return true;
        }
      },
      laptop,
    );

    await run(
      browser,
      async function recoverQuality(page) {
        await page.goto(home + "#services");
        await waitForMotion(page);
        await page.evaluate(() => {
          const video = document.querySelector("video");
          video.play = () => new Promise(() => {});
          scrollBy(0, 600);
        });
        const backup = page.locator(".move-backup");
        await backup.waitFor({ state: "visible", timeout: 2400 });
        await page.waitForFunction(
          () => document.querySelector(".move-backup").width >= 1440,
          null,
          { timeout: 1700 },
        );
        await page.evaluate(() => {
          delete document.querySelector("video").play;
        });
        await backup.waitFor({ state: "hidden", timeout: 4000 });
        await page.evaluate(() => scrollBy(0, 350));
        await page.waitForFunction(
          () => document.querySelector("video").currentTime > 1.1,
          null,
          { timeout: 2100 },
        );
        assert(await backup.isHidden());
      },
      async () => false,
      laptop,
    );

    // A slow optional script used to block the motion driver. Drop its
    // first request too and ensure the retry can run independently.
    let scripts = 0;
    let finishReviews;
    const held = new Promise((resolve) => {
      finishReviews = resolve;
    });
    await run(
      browser,
      async function independentStartup(page) {
        try {
          await page.goto(home + "#reviews", { waitUntil: "commit" });
          await page
            .locator(".journey[data-started]")
            .waitFor({ timeout: 4000 });
          assert.equal(scripts, 2);
          await page.locator(".journey").evaluate((s) => s.scrollIntoView());
          await waitForMotion(page);
          await page.evaluate(() => scrollBy(0, 700));
          await page.waitForFunction(
            () => document.querySelector("video").currentTime > 0.5,
          );
          assert.equal(await page.locator("canvas.move-backup").count(), 1);
        } finally {
          finishReviews();
        }
      },
      async (route, url) => {
        if (url.pathname.endsWith("reviews.js")) await held;
        if (url.pathname.endsWith("journey.js") && ++scripts === 1) {
          await route.abort();
          return true;
        }
      },
    );

    for (const asset of ["journey.js", ".mp4"]) {
      let resume;
      const held = new Promise((resolve) => { resume = resolve; });
      await run(
        browser,
        async function earlyEntry(page) {
          await page.goto(home, { waitUntil: "domcontentloaded" });
          const scene = page.locator(".journey.cinematic");
          const height = await scene.evaluate((el) => {
            el.scrollIntoView({ behavior: "instant" });
            scrollBy(0, 680);
            return el.offsetHeight;
          });
          if (asset === ".mp4")
            await page.locator(".move-backup").waitFor({ timeout: 3000 });
          else await page.waitForTimeout(300);
          assert.equal(await page.locator(".journey.in-pictures").count(), 0);
          resume();
          await waitForMotion(page);
          await page.waitForFunction(() => {
            const v = document.querySelector("video");
            return v.currentTime > 0.8 && v.currentTime < 1.2 && !v.seeking;
          }, null, { timeout: 4500 });
          assert.equal(await scene.evaluate((el) => el.offsetHeight), height);
          await page.evaluate(() => scrollBy(0, 500));
          await page.waitForFunction(() => document.querySelector("video").currentTime > 1.5,
            null, { timeout: 4000 });
          assert(await page.locator(".move-backup").isHidden());
        },
        async (_, url) => {
          if (url.pathname.endsWith(asset)) await held;
        },
      );
    }

    let finish;
    const wait = new Promise((resolve) => { finish = resolve; });
    await run(
      browser,
      async function skipSlowVideo(page) {
        try {
          await page.goto(home, { waitUntil: "domcontentloaded" });
          await page.getByRole("button", {
            name: "Proceed with limited motion",
          }).click({ timeout: 5500 });
          await waitForPage(page);
          assert(await page.locator(".journey.in-pictures:not(.cinematic)").count());
          const scenes = page.locator(".picture-scene");
          assert.equal(await scenes.count(), 8);
          for (const scene of await scenes.all()) {
            await scene.scrollIntoViewIfNeeded();
            await scene.locator("img").evaluate((img) => img.decode());
            assert(await scene.locator("figcaption").isVisible());
          }
          assert(await page.locator(".picture-ending .move-quote").isVisible());
          assert(await page.locator("video").evaluate((v) => !v.hasAttribute("src")));
          assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
          await page.locator(".move-quote").click();
          await page.locator("#estimate").waitFor();
        } finally {
          finish();
        }
      },
      async (_, url) => {
        if (url.pathname.endsWith(".mp4")) await wait;
      },
    );

    const initial = [];
    await run(
      browser,
      async function lazyDownloads(page) {
        await page.addInitScript(() => {
          Object.defineProperty(navigator, "connection", {
            value: { saveData: true },
          });
        });
        await page.goto(home);
        await waitForPage(page);
        assert(
          !initial.some((p) =>
            /(?:\.mp4|reviews\.js|transport\.jpg|delivery\.svg)$/.test(p),
          ),
          initial.join(", "),
        );
        assert.equal(
          initial.filter((p) => p.endsWith("-standby.webp")).length,
          1,
        );
        await page.locator(".journey").evaluate((s) => s.scrollIntoView());
        await waitForMotion(page);
        assert(initial.some((p) => p.endsWith("portrait.mp4")));
        await page.locator("#reviews").evaluate((s) => s.scrollIntoView());
        await page.locator("#reviews .quotes.rotating").waitFor();
        assert(initial.some((p) => p.endsWith("reviews.js")));
      },
      async (_, url) => {
        initial.push(url.pathname);
      },
    );

    // Both the video and detailed sheets can hang indefinitely without
    // producing an error. Compare the actual drawn pixels, not only a timer.
    let resumeNetwork;
    const offline = new Promise((resolve) => {
      resumeNetwork = resolve;
    });
    await run(
      browser,
      async function delayedSheets(page) {
        try {
          await page.goto(home + "#services");
          await waitForPage(page);
          const samples = [];
          for (const offset of [800, 4600, 800]) {
            await page
              .locator(".journey")
              .evaluate(
                (s, y) => scrollBy(0, s.getBoundingClientRect().top + y),
                offset,
              );
            await page.waitForFunction(
              (middle) => {
                const backup = document.querySelector(".move-backup");
                return (
                  backup &&
                  !backup.hidden &&
                  +backup.dataset.pose > 90 === middle
                );
              },
              offset === 4600,
              { timeout: 2100 },
            );
            samples.push(
              await page
                .locator(".move-backup")
                .evaluate((canvas) => canvas.toDataURL()),
            );
          }
          assert(samples[0] !== samples[1] && samples[0] === samples[2]);
        } finally {
          resumeNetwork();
        }
        await waitForMotion(page);
        await page
          .locator(".move-backup")
          .waitFor({ state: "hidden", timeout: 2400 });
        assert(
          await page
            .locator("video")
            .evaluate((v) => v.currentTime > 1 && v.currentTime < 1.5),
        );
      },
      async (_, url) => {
        if (/(\.mp4|-\d\d\.webp)$/.test(url.pathname)) await offline;
      },
    );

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
        await page.locator(".journey[data-started]").waitFor();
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
        await page.goto(home + "#services");
        await waitForMotion(page);
        await waitForPage(page);
        assert.equal(attempts, 2);
        await page.locator("footer .logo").scrollIntoViewIfNeeded();
        await page.waitForFunction(
          () => document.querySelector("footer .logo").naturalWidth > 0,
        );
        const paths = await page
          .locator(".logo, .box, .move-still")
          .evaluateAll((images) =>
            images.map((img) => {
              if (!img.naturalWidth) throw Error(img.src);
              return new URL(img.currentSrc).pathname.split("/").pop();
            }),
          );
        assert(paths.includes("opening.webp"));
        await page.waitForFunction(() => document.querySelector(".box").src.endsWith("box.png"));
        assert(paths.includes("vinayaka.png"));
        assert(
          await page.locator("header .logo").evaluate((img) =>
            img.src.startsWith("data:image/svg+xml") && img.naturalWidth > 0,
          ),
        );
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
    for (const stuck of ["play", "seek", "presentation"]) {
      await run(
        browser,
        async function silentStall(page) {
          await page.goto(home + "#services");
          await waitForMotion(page);
          await page.evaluate((stuck) => {
            const section = document.querySelector(".journey");
            const video = section.querySelector("video");
            if (stuck === "presentation")
              video.requestVideoFrameCallback = () => 0;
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
        await page.goto(home + "#services");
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
        await page.goto(home + "#services");
        await page.locator(".journey[data-started]").waitFor();

        await page
          .locator(".journey")
          .evaluate((s) => s.scrollIntoView({ behavior: "instant" }));
        await page
          .locator(".journey:not(.cinematic)")
          .waitFor({ timeout: 3000 });
        assert.equal(failed, 2);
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
        if (/move-\w+-(?:\d+|standby)\.webp$/.test(url.pathname)) {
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
        assert(await page.locator(".picture-ending .move-quote").isVisible());
        assert.equal(await page.locator(".picture-scene img").count(), 8);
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
