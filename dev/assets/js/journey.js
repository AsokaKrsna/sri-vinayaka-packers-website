// Native scrolling sets a destination. The media clock plays the intervening
// frames, even when a mouse wheel reports a whole page of movement at once.
(() => {
  const story = document.querySelector(".journey");
  // A late first script request can finish after its retry.
  if (!story || story.dataset.started || document.documentElement.dataset.skipFilm)
    return;
  const frame = story.querySelector(".move-frame");
  const quote = story.querySelector(".move-quote");
  const film = story.querySelector("video");
  // Reserve the entire scroll distance before the network request. Show
  // the opening picture in the pinned scene until a frame has decoded.
  const cuts = [...story.querySelectorAll("source[data-film]")].map(
    ({ media, dataset }) => ({ query: matchMedia(media), path: dataset.film }),
  );
  const halfFrame = 1 / 60; // The two cuts run at 30 fps.
  // Match touch phones in either orientation, including landscape video.
  const phone = matchMedia(
    "(pointer: coarse) and (hover: none) and (max-width: 600px), " +
      "(pointer: coarse) and (hover: none) and (max-height: 600px) and (max-width: 1000px)",
  );
  const glideSeconds = 0.21;
  const minGlideRate = 0.2;
  // Direct links and explicit data saving still load on approach.
  const connection = navigator.connection;
  const warm = !location.hash && !connection?.saveData;
  // Chrome can start with a conservative estimate on a fresh profile.
  // Prefer the original encoding if an actual transfer beat 4 Mbps.
  const fastTransfer = performance.getEntriesByType("resource").some(
    ({ transferSize, duration }) =>
      transferSize > 32000 && duration > 0 && transferSize * 8 > duration * 4000,
  );
  const compact =
    !fastTransfer &&
    (connection?.downlink <= 4 || /[23]g/.test(connection?.effectiveType)) &&
    film.canPlayType('video/mp4; codecs="av01.0.08M.08"');
  let target = 0;
  let backwards = false;
  let rewindAt = 0;
  let selected;
  let requested = false;
  let request;
  let objectUrl;
  let deadline;
  let inactivity;
  let skipped = false;
  let retrying = false;
  let startedAt = 0;
  let lastRateTime = -1;
  let loaded = false;
  let blocked = false;
  let tick = 0;
  let pending = false;

  // One compact sheet covers the whole trip, even if the connection drops
  // halfway. Sharper 12-frame sheets only load on demand. Keep at most the
  // current sheet and its immediate neighbours so swipes don't queue work.
  const canvas = document.createElement("canvas");
  canvas.className = "move-backup";
  canvas.hidden = true;
  canvas.setAttribute("aria-hidden", "true");
  film.after(canvas);
  const sheets = new Map();
  const standby = "standby";
  let pose = -1;
  let previewTimer;
  let previewDue = false;
  let usingFrames = false;
  let monitor;
  let frameRequest;
  let wakeTimer;
  let outage;
  let playing;
  let progress = 0;
  let lastStep = 0;

  function prepared() {
    if (story.hasAttribute("data-prepared")) return;
    clearTimeout(inactivity);
    story.dataset.prepared = "true";
  }

  function loading() {
    if (loaded || !warm || story.hasAttribute("data-prepared") || skipped) return;
    clearTimeout(inactivity);
    // Stop a dead transfer without affecting the hero or contact links.
    inactivity = setTimeout(switchToPictures, 15000);
  }

  function buffered() {
    if (!loaded || story.hasAttribute("data-prepared")) return;
    // Report buffer depth independently of playback or scroll position.
    const end = fastTransfer || connection?.downlink > 6 ? 2 : film.duration / 2;
    const through = film.buffered.length ? film.buffered.end(0) : 0;
    if (
      film.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA &&
      through >= end
    ) prepared();
  }

  function discard(index) {
    const image = sheets.get(index);
    sheets.delete(index);
    if (!image) return;
    clearTimeout(image.timer);
    image.onerror = image.onload = null;
    if (!image.complete) image.removeAttribute("src");
  }

  function hideFrames(all = false) {
    clearTimeout(outage);
    outage = 0;
    pose = -1;
    canvas.hidden = true;
    for (const key of sheets.keys()) if (all || key !== standby) discard(key);
  }

  function drawFrame() {
    if (pose < 0) return;
    const sheet = Math.floor(pose / 12);
    const sharp = sheets.get(sheet);
    const preview = !sharp?.complete || !sharp.naturalWidth;
    const image = preview ? sheets.get(standby) : sharp;
    if (!image?.complete || !image.naturalWidth) {
      // null marks a completed failure, distinct from a pending request.
      if (sharp === null && image === null) {
        if (usingFrames) return unavailable();
        // On reconnect a movie may still be buffering even though both
        // image requests have already failed. Give it time to decode.
        if (!loaded && !outage)
          outage = setTimeout(() => {
            outage = 0;
            if (!loaded && sheets.get(Math.floor(pose / 12)) === null)
              unavailable();
          }, 2500);
      }
      return;
    }
    clearTimeout(outage);
    outage = 0;
    const cell = preview ? Math.round((pose * 35) / 215) : pose % 12;
    const columns = preview ? 6 : 3;
    const w = image.naturalWidth / columns,
      h = image.naturalHeight / (preview ? 6 : 4);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return unavailable();
    ctx.drawImage(
      image,
      (cell % columns) * w,
      Math.floor(cell / columns) * h,
      w,
      h,
      0,
      0,
      w,
      h,
    );
    canvas.dataset.pose = pose;
    canvas.hidden = false;
    story.classList.toggle("handover", pose >= 213);
  }

  function sheetFor(index, retry = false) {
    if (index !== standby && (index < 0 || index >= 18)) return;
    if (sheets.has(index)) return;
    const image = new Image();
    sheets.set(index, image);
    image.decoding = "async";
    if (index === standby) image.fetchPriority = "low";
    image.onload = () => {
      clearTimeout(image.timer);
      if (sheets.get(index) === image) drawFrame();
    };
    function fail() {
      if (sheets.get(index) !== image) return;
      discard(index);
      if (index !== standby && Math.floor(pose / 12) !== index) return;
      if (!retry) return sheetFor(index, true);
      sheets.set(index, null);
      drawFrame();
    }
    image.onerror = fail;
    const starting = warm && !loaded && index === standby;
    image.timer = setTimeout(fail, starting ? 10000 : retry ? 5000 : 3200);
    const suffix = String(index).padStart(2, "0");
    const url = new URL(
      selected.replace(/\.mp4(?=\?|$)/, "-" + suffix + ".webp"),
      document.baseURI,
    );
    if (/move-(wide|cinema)-/.test(url.pathname))
      url.searchParams.set("v", "10");
    if (retry) url.searchParams.set("retry", "1");
    image.src = url.href;
  }

  function showFrames() {
    const next = Math.min(215, Math.round(progress * 216));
    const sheet = Math.floor(next / 12);
    // During initial buffering, one low-priority sheet covers every pose.
    // Reserve the detailed sheets for a stalled or unavailable decoder.
    if (warm && !loaded && !usingFrames && sheets.get(standby) !== null) {
      if (pose === next && sheets.get(standby)) return;
      pose = next;
      sheetFor(standby);
      drawFrame();
      return;
    }
    if (next === pose && sheets.get(sheet)) return;
    const direction = next >= pose ? 1 : -1;
    pose = next;
    for (const key of sheets.keys()) {
      if (key !== standby && Math.abs(key - sheet) > 1) discard(key);
    }
    sheetFor(sheet);
    sheetFor(standby);
    drawFrame();
    if ((direction > 0 && pose % 12 >= 7) || (direction < 0 && pose % 12 <= 4))
      sheetFor(sheet + direction);
  }

  function stopMonitor() {
    clearTimeout(monitor);
    monitor = 0;
    if (frameRequest != null) film.cancelVideoFrameCallback(frameRequest);
    frameRequest = null;
  }

  // A pending play() promise, a silent decoder freeze and a seek that
  // never emits seeked all need a clock independent of the video events.
  function watchProgress() {
    if (monitor || usingFrames) return;
    const before = film.currentTime;
    // The media clock and decode count can advance while the compositor
    // still shows one frozen frame. Watch actual presentation when available.
    const decoded = film.getVideoPlaybackQuality?.().totalVideoFrames;
    let presented = false;
    frameRequest = film.requestVideoFrameCallback?.(() => {
      presented = true;
      frameRequest = null;
    });
    function check(confirmed = false) {
      // During a direction change the clock jumps to the mirrored time
      // before the browser paints. Give a pending frame one short grace
      // period. A completely stopped clock still switches straight away.
      const advanced = Math.abs(film.currentTime - before) >= halfFrame;
      if (
        !confirmed &&
        !presented &&
        (advanced || film.seeking) &&
        film.requestVideoFrameCallback
      ) {
        monitor = setTimeout(() => check(true), 220);
        return;
      }
      stopMonitor();
      if (document.hidden || !loaded || usingFrames) return;
      const { top, bottom } = story.getBoundingClientRect();
      if (top >= innerHeight || bottom <= 0) return;
      if (!film.seeking && Math.abs(position() - target) <= halfFrame) {
        // A seek can finish without seeked after a tab has been restored.
        if (Math.abs(destination(progress) - target) > halfFrame) schedule();
        return;
      }
      const painted = film.requestVideoFrameCallback
        ? presented
        : decoded === undefined ||
          film.getVideoPlaybackQuality().totalVideoFrames !== decoded;
      if (advanced && painted) {
        if (!tick && !film.seeking) schedule();
        return watchProgress();
      }
      pause();
      usingFrames = true;
      showFrames();
      // A stalled play() can leave a fully buffered video with no more
      // canplay events. Give that decoder one chance to rejoin the film.
      // Keep drawing the fallback until a seek actually completes.
      if (!wakeTimer && loaded) {
        wakeTimer = setTimeout(() => {
          if (usingFrames && loaded && !film.seeking) resume();
        }, 1800);
      }
    }
    monitor = setTimeout(check, 450);
  }

  function pause() {
    rewindAt = 0;
    stopMonitor();
    playing = null;
    cancelAnimationFrame(tick);
    tick = 0;
    if (!film.paused) film.pause();
    quote.classList.remove("waiting");
  }

  function position() {
    return backwards ? film.duration - film.currentTime : film.currentTime;
  }

  // A muted video may still be blocked by a device's power-saving policy.
  // Keep scroll navigation usable in that case without exposing controls.
  function scrub() {
    if (!film.seeking && Math.abs(film.currentTime - target) > halfFrame)
      film.currentTime = target;
  }

  // Stamp only after we actually reach the handshake. The scroll target
  // can be seconds ahead of the decoder when someone swipes quickly.
  function handover() {
    story.classList.toggle("handover", position() >= film.duration / 2 - 0.23);
  }

  // Give a slow drag room to continue between touch samples. Starting
  // still needs half a frame so tiny finger movements don't restart play.
  function stopTolerance() {
    return phone.matches && !film.paused ? halfFrame / 3 : halfFrame;
  }

  function follow() {
    tick = 0;
    if (!loaded || usingFrames || document.hidden) return;
    watchProgress();
    if (film.seeking) return;
    handover();
    if (blocked) return scrub();

    const remaining = (backwards ? -1 : 1) * (target - position());
    if (remaining <= stopTolerance()) return pause();

    // Let a fast swipe finish the handshake before the link enters.
    // A slow connection or a paused video should never hide the link.
    const end = film.duration / 2;
    quote.classList.toggle(
      "waiting",
      !backwards &&
        target >= end - 2 * halfFrame &&
        position() < end - 0.18 &&
        film.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA,
    );

    // The CSS controls distance. Limit catch-up separately so a large
    // wheel step or a fast swipe cannot rush through the inventory or handover.
    const now = performance.now();
    if (film.paused) startedAt = now;
    const ramp = Math.min(1, (now - startedAt) / 350);
    // On phones, let the media clock close a fraction of the remaining
    // distance each second. It coasts to the finger's stop without adding
    // any page scroll or a second delay on top of native momentum.
    const speed = Math.min(
      0.45 + 0.85 * ramp,
      phone.matches
        ? Math.max(minGlideRate, remaining / glideSeconds)
        : Math.max(0.3, Math.sqrt(1.3 * remaining), 1.5 * remaining),
    );
    // Let the decoder present a frame between rate changes. Retiming
    // several times inside one frame can cause Chrome to drop that frame.
    if (
      Math.abs(film.playbackRate - speed) > 0.04 &&
      (!phone.matches ||
        film.paused ||
        Math.abs(film.currentTime - lastRateTime) >= 2 * halfFrame)
    ) {
      film.playbackRate = speed;
      lastRateTime = film.currentTime;
    }
    if (film.paused && !playing) {
      const attempt = film.play();
      playing = attempt;
      attempt.catch(() => {
        if (playing !== attempt) return;
        pause();
        blocked = true;
        backwards = false;
        watchProgress();
        scrub();
      });
    }
    tick = requestAnimationFrame(follow);
  }

  // Range requests let the browser stream just the selected film. A host
  // without byte ranges returns the whole movie, which needs a blob URL
  // for reliable reverse seeks. A retry also uses a local, seekable copy.
  async function source(path, retry, signal) {
    if (path.startsWith("blob:") || location.protocol === "file:") return path;
    if (compact && !retry)
      path = path.replace(/\.mp4(?=\?|$)/, "-av1.mp4");
    const response = await fetch(
      path,
      retry
        ? { signal, cache: "reload" }
        : { signal, headers: { Range: "bytes=0-0" } },
    );
    if (!response.ok) throw Error("Movie unavailable");
    if (!retry && response.status === 206) return path;
    let data;
    if (warm && response.body && !story.hasAttribute("data-prepared")) {
      const reader = response.body.getReader();
      const parts = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        loading();
      }
      data = new Blob(parts, { type: "video/mp4" });
    } else data = await response.blob();
    if (signal.aborted) return;
    objectUrl = URL.createObjectURL(data);
    return objectUrl;
  }

  function clearSource(keepFrames = false) {
    clearTimeout(deadline);
    clearTimeout(inactivity);
    clearTimeout(previewTimer);
    previewTimer = null;
    previewDue = false;
    clearTimeout(wakeTimer);
    wakeTimer = 0;
    request?.abort();
    pause();
    // Cancel the old decoder as well as fetch. Late events from the old
    // camera angle must not mark the replacement as ready on rotation.
    if (film.hasAttribute("src")) {
      film.removeAttribute("src");
      film.load();
    }
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = null;
    loaded = false;
    blocked = false;
    usingFrames = false;
    if (!keepFrames) hideFrames(true);
    backwards = false;
    target = 0;
    story.classList.remove("moving");
    if (!keepFrames) story.classList.remove("handover");
  }

  async function load(path, retry = false) {
    if (skipped) return;
    clearSource(retry || (path === selected && sheets.has(standby)));
    selected = path;
    if (!warm) sheetFor(standby);
    retrying = retry;
    story.classList.add("cinematic");
    schedule();
    request = new AbortController();
    const { signal } = request;
    if (warm && !story.hasAttribute("data-prepared")) loading();
    else deadline = setTimeout(recover, retry ? 30000 : 12000);
    try {
      const src = await source(path, retry, signal);
      if (signal.aborted) return;
      film.muted = true;
      film.src = src;
      film.load();
    } catch {
      if (!signal.aborted) recover();
    }
  }

  function recover() {
    if (!story.classList.contains("cinematic")) return;
    if (!retrying) {
      load(selected, true);
      return;
    }
    if (warm && !story.hasAttribute("data-prepared")) return switchToPictures();
    clearSource(true);
    usingFrames = true;
    prepared();
    schedule();
  }

  function unavailable() {
    clearSource();
    story.classList.remove("cinematic");
    prepared();
  }

  function switchToPictures() {
    document.dispatchEvent(new Event("skipfilm"));
  }

  document.addEventListener(
    "skipfilm",
    () => {
      skipped = true;
      unavailable();
    },
    { once: true },
  );

  // All entry paths share the same request, including keyboard navigation.
  function startMovie() {
    if (requested) return;
    requested = true;
    load(selected);
  }

  function selectCut() {
    const { path } = cuts.find((cut) => cut.query.matches);
    if (path !== selected) {
      if (requested) load(path);
      else {
        hideFrames(true);
        selected = path;
        if (!warm && (!location.hash || location.hash === "#top"))
          sheetFor(standby);
      }
    }
    schedule();
  }

  function ready() {
    if (
      loaded ||
      film.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
      !Number.isFinite(film.duration)
    )
      return;
    clearTimeout(deadline);
    clearTimeout(previewTimer);
    if (warm && !sheets.get(standby)?.complete) discard(standby);
    loaded = true;
    clearTimeout(inactivity);
    buffered();
    clearTimeout(outage);
    outage = 0;
    usingFrames = false;
    story.classList.add("moving");
    // A late load, rotation or restored tab can start inside the story.
    // Join an in-progress glide at the pose already visible on the canvas.
    if (!lastStep) progress = fractionAt(story.getBoundingClientRect().top);
    target = destination(progress);
    const playIntoView = warm && canvas.hidden && target < 2 && film.currentTime < target;
    if (!playIntoView && Math.abs(film.currentTime - target) > halfFrame)
      film.currentTime = target;
    schedule();
  }

  function fractionAt(top) {
    const travel = Math.max(1, quote.offsetTop - frame.offsetHeight);
    const fraction = Math.min(1, Math.max(0, -top / travel));
    // Give the packing and handover more scroll distance. Gently pick up
    // speed for the drive in between, with no jumps going either way.
    const road = Math.min(1, Math.max(0, (fraction - 0.32) / 0.41));
    return 0.91 * fraction + 0.09 * road * road * (3 - 2 * road);
  }

  function destination(progress) {
    return halfFrame + progress * (film.duration / 2 - 2 * halfFrame);
  }

  // During buffering or when play() is blocked there is no running clock.
  // Ease these discrete frames by elapsed time, even after scroll events
  // stop. Skip distant jumps (e.g. history restoration) and offscreen work.
  function frameProgress(goal, visible) {
    const gap = goal - progress;
    if (
      visible &&
      phone.matches &&
      (usingFrames || !loaded || blocked) &&
      gap !== 0 &&
      Math.abs(gap) < 0.12
    ) {
      const now = performance.now();
      const elapsed = lastStep ? (now - lastStep) / 1000 : 1 / 60;
      const duration = 216 / 15; // 216 backup poses at 15 fps
      const step = Math.max(
        Math.abs(gap) * (1 - Math.exp(-elapsed / glideSeconds)),
        (minGlideRate * elapsed) / duration,
      );
      if (step < Math.abs(gap)) {
        lastStep = now;
        schedule();
        return progress + Math.sign(gap) * step;
      }
    }
    lastStep = 0;
    return goal;
  }

  // A quick reverse early in a stream would otherwise jump to the far
  // end of the file and wait for another network request. Step through
  // the frames already buffered here until the mirrored track is ready.
  function rewindCached(here) {
    const now = performance.now();
    if (!rewindAt) pause();
    const rate = Math.min(1.3, Math.max(0.36, Math.sqrt(1.3 * (here - target))));
    const step = rewindAt ? ((now - rewindAt) / 1000) * rate : 2 * halfFrame;
    if (step < 2 * halfFrame) return schedule();
    rewindAt = now;
    watchProgress();
    film.currentTime = Math.max(target, here - Math.min(step, 0.1));
  }

  function update() {
    pending = false;
    if (document.hidden) return pause();
    if (!story.classList.contains("cinematic")) return;
    const { top, bottom } = story.getBoundingClientRect();
    const visible = top < innerHeight && bottom > 0;
    if (!requested) {
      if (
        location.hash === "#services" ||
        (scrollY > 0 && top < innerHeight * 3 && bottom > -innerHeight)
      )
        startMovie();
      else return;
    }
    // Always read the latest scroll position, including during a seek.
    progress = frameProgress(fractionAt(top), visible);
    if (usingFrames || !loaded) {
      // Give the stream a head start before requesting a preview.
      if (warm && !loaded && !usingFrames && visible && progress > 0 && !previewDue) {
        previewTimer ??= setTimeout(() => {
          previewDue = true;
          schedule();
        }, 500);
        return;
      }
      if (visible && (usingFrames || progress > 0 || pose !== -1)) showFrames();
      return;
    }
    const next = destination(progress);
    if (!visible) {
      pause();
      target = next;
      if (Math.abs(position() - target) > halfFrame) {
        backwards = false;
        film.currentTime = target;
      }
      return;
    }
    if (film.seeking) {
      watchProgress();
      return;
    }
    if (pose !== -1) hideFrames();
    handover();
    if (next === target && tick) return;
    const here = position();
    if (
      warm &&
      !backwards &&
      !blocked &&
      (next < target || rewindAt) &&
      here - next > halfFrame &&
      film.buffered.length === 1 &&
      film.buffered.start(0) <= next &&
      film.buffered.end(0) >= here &&
      film.buffered.end(0) < film.duration - here
    ) {
      target = next;
      return rewindCached(here);
    }
    rewindAt = 0;
    // A decoder can run a frame past the stop. Avoid reversing for that
    // rounding error if the visitor is still going the same way.
    const passed = backwards ? here <= next : here >= next;
    const continuing = backwards ? next <= target : next >= target;
    target = next;
    if ((passed && continuing) || Math.abs(target - here) <= stopTolerance())
      return pause();

    // The second half contains the same camera path in reverse order. A
    // single seek switches directions at the same pose once buffered.
    const reverse = target < here;
    if (backwards !== reverse && !blocked) {
      pause();
      backwards = reverse;
      watchProgress();
      film.currentTime = film.duration - film.currentTime;
      return;
    }
    if (!tick) follow();
  }

  function schedule() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(update);
    }
  }

  // Mobile browsers may suppress loadeddata. Seeking the opening frame
  // once metadata arrives also wakes up a metadata-only preload.
  film.addEventListener("loadedmetadata", () => {
    if (!loaded && film.readyState === HTMLMediaElement.HAVE_METADATA) {
      const at = destination(fractionAt(story.getBoundingClientRect().top));
      // Play into a nearby scroll target instead of seeking past the first
      // frames while they are still arriving on a slow stream.
      film.currentTime = warm && at < 2 && canvas.hidden ? halfFrame : at;
    }
  });
  film.addEventListener("loadeddata", ready);
  film.addEventListener("progress", buffered);
  film.addEventListener("canplay", buffered);
  film.addEventListener("waiting", schedule);
  film.addEventListener("stalled", schedule);
  film.addEventListener("error", recover);
  function resume() {
    ready();
    // A slow seek may finish after the visitor has scrolled elsewhere.
    // Keep the backup visible until the decoder reaches the latest pose.
    if (usingFrames && loaded && !film.seeking) {
      target = destination(progress);
      if (Math.abs(position() - target) > 1 / 30) {
        film.currentTime = backwards ? film.duration - target : target;
        return;
      }
      usingFrames = false;
    }
    schedule();
  }
  film.addEventListener("seeked", resume);
  film.addEventListener("canplay", resume);
  const introLink = document.querySelector('a[href="#services"]');
  for (const event of ["pointerenter", "focus", "click"])
    introLink?.addEventListener(event, startMovie, { once: true });
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", selectCut);
  addEventListener("pageshow", selectCut);
  addEventListener("online", () => {
    if (requested && (!loaded || usingFrames)) load(selected);
    else if (!sheets.get(standby)) {
      discard(standby);
      sheetFor(standby);
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
    else selectCut();
  });
  story.classList.add("cinematic");
  selectCut();
  if (warm) startMovie();
  else prepared();
  story.dataset.started = "true";
})();
