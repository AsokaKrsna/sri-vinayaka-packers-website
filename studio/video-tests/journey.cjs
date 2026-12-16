// Run against a local preview. Observe frames presented by the browser,
// since checking currentTime alone would miss a jump between still poses.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const home = process.argv[2] || "http://127.0.0.1:3000/";

async function checkRibbon(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return url.origin === new URL(home).origin
      ? route.continue()
      : route.abort();
  });
  await page.goto(home);
  await page.evaluate(() => document.fonts.ready);
  const ribbon = page.locator(".ribbon");
  const position = (fraction) =>
    ribbon.evaluate(async (bar, fraction) => {
      const rect = bar.getBoundingClientRect();
      scrollBy(0, rect.top + rect.height / 2 - innerHeight * fraction);
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      const last = bar.lastElementChild.getBoundingClientRect();
      return {
        x: bar.firstElementChild.getBoundingClientRect().x,
        overflow: document.documentElement.scrollWidth - innerWidth,
        end: last.right - innerWidth,
        groups: bar.children.length,
        names: [...bar.firstElementChild.children].map((el) => el.textContent),
      };
    }, fraction);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".journey[data-started]").waitFor();
  await page.locator(".journey[data-prepared]").waitFor();
  const a = await position(0.65);
  const b = await position(0.35);
  const c = await position(0.65);
  assert.deepEqual(a.names, [
    "Packing",
    "Loading",
    "Transport",
    "Unloading",
    "Unpacking",
  ]);
  assert(
    a.x > b.x + 80 && Math.abs(c.x - a.x) < 3,
    "ribbon must travel left and retrace the scroll",
  );
  for (const state of [a, b, c]) {
    assert(state.overflow === 0 && state.end >= 0, "ribbon edge or overflow");
    assert.equal(state.groups, 2);
  }
  assert.equal(await ribbon.getByRole("link").count(), 5);
  await ribbon.locator("a").first().focus();
  for (let i = 1; i < 5; i++) await page.keyboard.press("Tab");
  assert.equal(
    await page.evaluate(() => document.activeElement.textContent),
    "Unpacking",
  );
  await page.keyboard.press("Tab");
  assert(
    await page
      .locator(".move-quote")
      .evaluate((el) => el === document.activeElement),
  );
  await page.close();
}

async function checkMast(page) {
  const mast = page.locator(".site-header");
  const phone = mast.getByRole("link", { name: "Call now" });
  assert.equal(await phone.getAttribute("href"), "tel:+919966416323");
  assert.match(await mast.locator(".brand").innerText(), /Sri Vinayaka/);
  assert(
    await mast.evaluate((el) => {
      const [brand, call] = [...el.children].map((a) =>
        a.getBoundingClientRect(),
      );
      const point = document.elementFromPoint(
        call.x + call.width / 2,
        call.y + call.height / 2,
      );
      return (
        brand.x >= 0 &&
        brand.top >= 0 &&
        brand.right < call.left &&
        call.right <= innerWidth &&
        call.bottom < innerHeight / 5 &&
        point?.closest("a") === el.lastElementChild
      );
    }),
    "brand or call link obscured",
  );
}

// The video element can fill the viewport even when the front of the
// room has been cropped away. Sample the actual opening, packing and
// unpacked frames after applying the same cover crop as the browser.
async function roomFits(video) {
  const film = document.createElement("video");
  film.muted = true;
  film.src = video.currentSrc;
  const canvas = document.createElement("canvas");
  canvas.width = video.clientWidth;
  canvas.height = video.clientHeight;
  const { width, height } = canvas;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const scale = Math.max(width / video.videoWidth, height / video.videoHeight);
  const w = video.videoWidth * scale,
    h = video.videoHeight * scale;
  const [x, y] = getComputedStyle(video)
    .objectPosition.split(" ")
    .map((value) => parseFloat(value) / 100);
  for (const frame of [0, 56, 350]) {
    await new Promise((resolve, reject) => {
      film.onerror = reject;
      film.onseeked = resolve;
      film.currentTime = (frame + 0.5) / 30;
    });
    ctx.drawImage(film, (width - w) * x, (height - h) * y, w, h);
    // On these three wide shots there should be paper on every edge.
    const edges = [
      [0, 0, width, 1],
      [0, height - 1, width, 1],
      [0, 0, 1, height],
      [width - 1, 0, 1, height],
    ];
    for (const edge of edges) {
      const pixels = ctx.getImageData(...edge).data;
      for (let i = 0; i < pixels.length; i += 4)
        if (pixels[i] < 220 || pixels[i + 1] < 210 || pixels[i + 2] < 197)
          return frame;
    }
  }
  return null;
}

async function check(browser, width, height, cut) {
  const page = await browser.newPage({ viewport: { width, height } });
  // Exercise the original H.264 masters here. The throttled runs in
  // bandwidth.cjs cover the smaller AV1 streams.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", {
      value: { downlink: 10, effectiveType: "4g" },
    });
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const videos = new Set();
  const backups = new Set();
  page.on("request", (request) => {
    const file = new URL(request.url()).pathname.split("/").pop();
    if (file.endsWith(".mp4")) videos.add(file);
    if (/move-\w+-\d+\.webp$/.test(file)) backups.add(file);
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
    (await still.evaluate((img) => new URL(img.currentSrc).pathname)).endsWith(
      `move-${cut}.webp`,
    ),
  );
  await page.locator(".journey[data-prepared]").waitFor({ timeout: 6000 });
  assert.deepEqual([...videos], [`move-${cut}.mp4`]);
  assert(
    await film.evaluate(
      (v) => v.readyState >= 3 && v.buffered.end(0) >= 2,
    ),
    "premature playback readiness",
  );
  await page.locator('a[href="#services"]').hover();
  await page.locator(".journey.moving").waitFor();
  assert.deepEqual(
    [...videos],
    [`move-${cut}.mp4`],
    "only the matching film should load before scrolling",
  );
  const cover = (element) => {
    const box = element.getBoundingClientRect();
    return (
      Math.abs(box.x) < 1 &&
      Math.abs(box.width - document.documentElement.clientWidth) < 1 &&
      Math.abs(box.height - innerHeight) < 1 &&
      getComputedStyle(element).objectFit === "cover"
    );
  };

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
  const dimensions = {
    wide: [1920, 1200],
    cinema: [1920, 864],
    square: [1280, 1280],
    portrait: [960, 1920],
  };
  assert.deepEqual(
    await film.evaluate((v) => [v.videoWidth, v.videoHeight]),
    dimensions[cut],
  );
  assert(await film.evaluate(cover), "film does not fill screen");
  assert.equal(
    await film.evaluate(roomFits),
    null,
    "room extends beyond " + cut + " frame",
  );
  await checkMast(page);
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
    const {before, startTime} = await page.evaluate(() => {
      window.frames.length = 0;
      window.seeks = 0;
      const video = document.querySelector(".journey video");
      return {before: scrollY, startTime: Math.min(video.currentTime, video.duration - video.currentTime)};
    });
    // Early reverse uses local frame seeks until the mirrored track arrives.
    const localReverse = pixels < 0 && await film.evaluate(
      (v) => v.buffered.end(0) < v.duration - v.currentTime,
    );
    await page.mouse.wheel(0, pixels);
    await page.waitForFunction(
      () => {
        const video = document.querySelector(".journey video");
        const scene = document.querySelector(".journey");
        const distance = scene.querySelector(".move-quote").offsetTop -
          scene.querySelector(".move-frame").offsetHeight;
        const expected = 1/60 - scene.getBoundingClientRect().top / distance *
          0.91 * (video.duration / 2 - 1/30);
        return window.frames.length >= 5 && video.paused && !video.seeking &&
          Math.abs(Math.min(video.currentTime, video.duration - video.currentTime) - expected) < 0.035 &&
          Math.abs(window.frames.at(-1) - expected) < 0.045;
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
      Math.sign(pixels) * (frames.at(-1) - startTime) > 0.3,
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
    assert(seeks <= (localReverse ? frames.length + 2 : pixels > 0 ? 0 : 1), "repeated seeking during playback");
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
  assert.equal(backups.size, 0, "healthy video requested backup frames");
  const peak = await page.evaluate(() => window.peakRate);
  assert(peak > 0 && peak <= 1.31, "rapid scroll exceeded playback limit");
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
  await checkMast(page);
  const seal = scene.locator(".trust-mark");
  await seal.waitFor({ state: "visible" });
  await seal.evaluate((el) =>
    Promise.all(el.getAnimations().map((a) => a.finished)),
  );
  const ink = await seal.boundingBox(),
    action = await quote.boundingBox();
  assert(
    ink.x > 0 &&
      ink.y > 0 &&
      ink.x + ink.width < width &&
      ink.y + ink.height < height,
  );
  assert(
    ink.x + ink.width * 0.085 > action.x + action.width ||
      ink.y + ink.height < action.y,
    "stamp covers quote",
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
    await checkRibbon(browser, 390, 844);
    await checkRibbon(browser, 1366, 820);
    await check(browser, 1366, 820, "wide");
    await check(browser, 390, 844, "portrait");
    await check(browser, 820, 1024, "square");
    await check(browser, 844, 390, "cinema");
  } finally {
    await browser.close();
  }
})();
