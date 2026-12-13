// Run against a local preview. Observe frames presented by the browser,
// since checking currentTime alone would miss a jump between still poses.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const home = process.argv[2] || "http://127.0.0.1:3000/";

async function check(browser, width, height, cut) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const videos = new Set();
  page.on("request", (request) => {
    const file = new URL(request.url()).pathname.split("/").pop();
    if (file.endsWith(".mp4")) videos.add(file);
  });
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === new URL(home).origin
      ? route.continue()
      : route.abort(),
  );
  await page.goto(home);
  const scene = page.locator(".journey");
  const film = scene.locator("video");
  const still = scene.locator(".move-still");
  await page.locator(".journey.cinematic").waitFor();
  assert(
    (await still.evaluate((img) => img.currentSrc)).endsWith(
      `move-${cut}.webp`,
    ),
  );
  assert.equal(videos.size, 0, "film downloaded before first scroll");
  const cover = (element) => {
    const box = element.getBoundingClientRect();
    return (
      Math.abs(box.x) < 1 &&
      Math.abs(box.width - document.documentElement.clientWidth) < 1 &&
      Math.abs(box.height - innerHeight) < 1 &&
      getComputedStyle(element).objectFit === "cover"
    );
  };
  assert(await still.evaluate(cover), "opening still does not fill screen");
  assert.equal(
    await scene.locator("button, input, video[controls]").count(),
    0,
  );
  await page
    .getByRole("heading", { name: "Moving made easy.", level: 1 })
    .waitFor();
  await page
    .getByRole("link", { name: "See how it works", exact: true })
    .click();
  await page.waitForFunction(
    () =>
      Math.abs(document.querySelector(".journey").getBoundingClientRect().top) <
      1,
  );
  await page.locator(".journey.moving").waitFor();
  assert.deepEqual([...videos], [`move-${cut}.mp4`]);
  assert(await film.evaluate(cover), "film does not fill screen");
  const travel = await scene.evaluate(
    (s) =>
      (s.querySelector(".move-quote").offsetTop -
        s.querySelector(".move-frame").offsetHeight) /
      innerHeight,
  );
  assert(travel > 10 && travel < 12, "unexpected scroll distance before quote");
  await page.mouse.move(width / 2, height / 2);
  await film.evaluate((v) => {
    window.frames = [];
    window.seeks = 0;
    window.peakRate = 0;
    v.addEventListener("ratechange", () => {
      window.peakRate = Math.max(window.peakRate, v.playbackRate);
    });
    v.addEventListener("seeking", () => window.seeks++);
    const sample = (_, frame) => {
      window.frames.push(
        Math.min(frame.mediaTime, v.duration - frame.mediaTime),
      );
      v.requestVideoFrameCallback(sample);
    };
    v.requestVideoFrameCallback(sample);
  });

  for (const pixels of [420, -320]) {
    const before = await page.evaluate(() => {
      window.frames.length = 0;
      window.seeks = 0;
      return scrollY;
    });
    await page.mouse.wheel(0, pixels);
    await page.waitForFunction(
      () => {
        const video = document.querySelector(".journey video");
        return window.frames.length >= 5 && video.paused && !video.seeking;
      },
      null,
      { timeout: 7000 },
    );
    const { frames, seeks, offset } = await page.evaluate(() => ({
      frames: window.frames,
      seeks: window.seeks,
      offset: scrollY,
    }));
    assert(Math.abs(offset - before - pixels) <= 1, "page scroll intercepted");
    assert(
      Math.sign(pixels) * (frames.at(-1) - frames[0]) > 0.3,
      "wrong film direction",
    );
    if (pixels === 420) {
      // The old section was 595svh on phones and 630svh on desktops.
      const oldHeight =
        width / height <= 0.8 ? 5.95 * height : Math.max(2500, 6.3 * height);
      const formerTravel =
        oldHeight -
        height -
        (await scene.evaluate(
          (s) => s.offsetHeight - s.querySelector(".move-quote").offsetTop,
        ));
      assert(
        travel * height >= 2 * formerTravel,
        "less than twice the scroll distance",
      );
      const oldFrames = (pixels / formerTravel) * 431 * 0.91;
      assert(
        frames.at(-1) * 30 <= oldFrames / 2 + 1,
        "opening moves too quickly",
      );
    }
    assert(seeks <= (pixels > 0 ? 0 : 1), "repeated seeking during playback");
    console.log(
      width,
      pixels,
      "px scroll,",
      new Set(frames).size,
      "distinct frames,",
      seeks,
      "seeks",
    );
  }

  await scene.evaluate((s) => s.scrollIntoView({ block: "end" }));
  await page.waitForFunction(
    () => {
      const v = document.querySelector(".journey video");
      return (
        v.paused &&
        !v.seeking &&
        Math.abs(v.duration / 2 - v.currentTime) < 0.12
      );
    },
    null,
    { timeout: 16000 },
  );
  const peak = await page.evaluate(() => window.peakRate);
  assert(peak > 0 && peak <= 1.81, "rapid scroll exceeded playback limit");
  const quote = scene.getByRole("link", { name: "Request a quote" });
  await page.waitForFunction(
    () => {
      const style = getComputedStyle(document.querySelector(".move-quote"));
      return style.opacity === "1" && style.pointerEvents !== "none";
    },
    null,
    { timeout: 1500 },
  );
  assert(
    await quote.evaluate((link) => {
      const box = link.getBoundingClientRect();
      return box.top >= 0 && box.bottom <= innerHeight;
    }),
  );
  assert(await film.evaluate(cover), "handover does not fill screen");
  assert(
    Math.abs((await film.boundingBox()).y) < 1,
    "handover shifted off screen",
  );
  await quote.click();
  await page.locator("form#estimate").waitFor();
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    await check(browser, 1366, 820, "wide");
    await check(browser, 390, 844, "portrait");
    await check(browser, 820, 1024, "square");
    await check(browser, 844, 390, "cinema");
  } finally {
    await browser.close();
  }
})();
