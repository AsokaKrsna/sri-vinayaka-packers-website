// Run against the local site. End each touch with a short hold to eliminate
// the browser's own fling and isolate the film's motion after the last scroll.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const home = process.argv[2] || "http://127.0.0.1:3000/";

async function check(browser, mode) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(home).origin) return route.abort();
    if (mode === "frames" && url.pathname.endsWith(".mp4"))
      return route.abort();
    return route.continue();
  });
  if (mode === "blocked")
    await page.addInitScript(() => {
      HTMLMediaElement.prototype.play = () => Promise.reject(Error("Blocked"));
    });

  await page.goto(home + "#services");
  const ready =
    mode === "frames" ? '.move-backup[data-pose="0"]' : ".journey.moving";
  await page.locator(ready).waitFor({ timeout: 6000 });
  await page.evaluate(() => {
    const story = document.querySelector(".journey");
    const video = story.querySelector("video");
    const canvas = story.querySelector(".move-backup");
    const travel =
      story.querySelector(".move-quote").offsetTop -
      story.querySelector(".move-frame").offsetHeight;
    // Both swipes stay in the opening, before the speed change on the road.
    window.sample = () => {
      const fraction = (-story.getBoundingClientRect().top / travel) * 0.91;
      const backup = !canvas.hidden;
      return {
        y: scrollY,
        backup,
        pose: backup
          ? Number(canvas.dataset.pose)
          : Math.min(video.currentTime, video.duration - video.currentTime) *
            30,
        goal: backup ? Math.round(fraction * 216) : 0.5 + fraction * 431,
        stopped: video.paused && !video.seeking,
        rate: video.playbackRate,
      };
    };
    addEventListener("scroll", () => (window.lastScroll = sample()), {
      passive: true,
    });
    video.addEventListener("pause", () => window.pauses++);
  });

  const session = await page.context().newCDPSession(page);
  const touch = (type, y) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: y ? [{ x: 185, y }] : [],
    });
  for (const [pixels, steps] of [
    [320, 24],
    [-235, 16],
  ]) {
    await page.evaluate(() => {
      window.lastScroll = null;
      window.pauses = 0;
    });
    const start = pixels > 0 ? 655 : 185;
    await touch("touchStart", start);
    for (let i = 1; i <= steps; i++) {
      await touch("touchMove", Math.round(start - (pixels * i) / steps));
      await page.waitForTimeout(8);
    }
    await page.waitForTimeout(100);
    await touch("touchEnd");
    const releaseY = await page.evaluate(() => scrollY);
    await page.waitForTimeout(1100);
    const [last, end, pauses] = await page.evaluate(() => [
      lastScroll,
      sample(),
      window.pauses,
    ]);
    assert(last, "touch did not scroll");
    assert.equal(end.y, releaseY, "film moved the page");
    assert.equal(end.backup, mode === "frames");
    assert((end.pose - last.pose) * Math.sign(pixels) >= 1, "abrupt stop");
    assert(
      end.stopped && Math.abs(end.pose - end.goal) < 1,
      "missed the requested frame",
    );
    if (mode === "video") {
      assert(end.rate < last.rate, "playback did not ease out");
      assert(pauses <= 2, "repeated play/pause during a single drag");
    }
    console.log(mode, pixels, "px, settled at frame", Math.round(end.pose));
  }
  await page.close();
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    for (const mode of ["video", "frames", "blocked"])
      await check(browser, mode);
  } finally {
    await browser.close();
  }
})();
