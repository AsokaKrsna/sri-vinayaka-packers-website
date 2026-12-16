// Cold Chrome visits. Point at a local server with byte ranges to match Pages.
// A basic Python server returns the entire mirrored file and takes longer.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const home = new URL(process.argv[2] || "http://127.0.0.1:3000/");

async function check(browser, mbps) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === home.origin
      ? route.continue()
      : route.abort(),
  );
  const session = await page.context().newCDPSession(page);
  await session.send("Network.enable");
  await session.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 75,
    downloadThroughput: mbps * 125000,
    uploadThroughput: 1250000,
    connectionType: "wifi",
  });
  const files = new Set();
  page.on("request", (request) => {
    const name = new URL(request.url()).pathname.split("/").pop();
    if (name.endsWith(".mp4")) files.add(name);
  });
  const start = Date.now();
  await page.goto(home.href, { waitUntil: "commit" });
  await page.locator(".hero .button").click({ trial: true, timeout: 7000 });
  await page.locator(".call").click({ trial: true, timeout: 1500 });
  const seconds = (Date.now() - start) / 1000;
  assert(seconds < 8);
  console.log(mbps, "Mbps, contact links available in", seconds, "seconds");
  await page.locator(".journey[data-prepared]").waitFor({ timeout: 90000 });
  assert.deepEqual([...files], ["move-wide-av1.mp4"]);
  const ready = await page.locator("video").evaluate((v) => {
    const backup = document.querySelector(".move-backup");
    window.sawBackup = !backup.hidden;
    new MutationObserver(() => {
      if (!backup.hidden) window.sawBackup = true;
    }).observe(backup, { attributeFilter: ["hidden"] });
    window.paints = 0;
    v.requestVideoFrameCallback(function paint() {
      window.paints++;
      v.requestVideoFrameCallback(paint);
    });
    return v.videoWidth === 1920 && v.buffered.end(0) >= v.duration / 2;
  });
  assert(ready, "opened before the full forward journey was buffered");
  await page.locator(".journey").evaluate((s) => s.scrollIntoView({ block: "end" }));
  await page.waitForFunction(
    () => {
      const video = document.querySelector("video");
      return video.paused && video.currentTime > 14.3;
    },
    null,
    { timeout: 21000 },
  );
  const frames = await page.evaluate(() => window.paints);
  assert(frames > 200, "too few distinct video paints");
  assert(!(await page.evaluate(() => window.sawBackup)), "switched to backup");
  await page.locator(".move-quote").click();
  await page.locator("#estimate").waitFor();
  console.log(mbps, "Mbps, contact links in", seconds, "s,", frames, "video paints");
  await page.close();
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    for (const speed of [1, 2]) await check(browser, speed);
  } finally {
    await browser.close();
  }
})();
