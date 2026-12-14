// Native scrolling sets a destination. The media clock plays the intervening
// frames, even when a mouse wheel reports a whole page of movement at once.
(() => {
  const story = document.querySelector(".journey");
  const frame = story.querySelector(".move-frame");
  const quote = story.querySelector(".move-quote");
  const film = story.querySelector("video");
  // Reserve the entire scroll distance before the network request. Show
  // the opening picture in the pinned scene until a frame has decoded.
  const cuts = [...story.querySelectorAll("source[data-film]")].map(
    ({ media, dataset }) => ({ query: matchMedia(media), path: dataset.film }),
  );
  const halfFrame = 1 / 60; // The two cuts run at 30 fps.
  let target = 0;
  let backwards = false;
  let selected;
  let request;
  let objectUrl;
  let deadline;
  let retrying = false;
  let startedAt = 0;
  let loaded = false;
  let blocked = false;
  let tick = 0;
  let pending = false;

  // Only request the backup on a stalled or unavailable video. Each small
  // sheet has 12 poses at 15 fps. A jump needs just the sheet at its target.
  const canvas = document.createElement("canvas");
  canvas.className = "move-backup";
  canvas.hidden = true;
  canvas.setAttribute("aria-hidden", "true");
  film.after(canvas);
  const sheets = new Map();
  let pose = -1;
  let usingFrames = false;
  let monitor;
  let playing;
  let progress = 0;

  function hideFrames() {
    pose = -1;
    canvas.hidden = true;
    sheets.clear();
  }

  function drawFrame() {
    const sheet = Math.floor(pose / 12);
    const image = sheets.get(sheet);
    if (!image?.naturalWidth) return;
    const w = image.naturalWidth / 3,
      h = image.naturalHeight / 4;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.drawImage(
      image,
      (pose % 3) * w,
      (Math.floor(pose / 3) % 4) * h,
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
    if (index < 0 || index >= 18 || sheets.has(index)) return;
    const image = new Image();
    sheets.set(index, image);
    image.decoding = "async";
    image.onload = () => {
      if (sheets.get(index) === image && Math.floor(pose / 12) === index)
        drawFrame();
    };
    image.onerror = () => {
      if (sheets.get(index) !== image) return;
      sheets.delete(index);
      if (Math.floor(pose / 12) !== index) return;
      // Both media paths failed. Keep the quote and a short static section.
      if (!retry) sheetFor(index, true);
      else if (usingFrames) unavailable();
    };
    const suffix = String(index).padStart(2, "0");
    const url = new URL(
      selected.replace(/\.mp4(?=\?|$)/, "-" + suffix + ".webp"),
      document.baseURI,
    );
    if (retry) url.searchParams.set("retry", "1");
    image.src = url.href;
  }

  function showFrames() {
    const next = Math.min(215, Math.round(progress * 216));
    if (next === pose && sheets.has(Math.floor(pose / 12))) return;
    const direction = next >= pose ? 1 : -1;
    pose = next;
    const sheet = Math.floor(pose / 12);
    for (const key of sheets.keys()) {
      if (Math.abs(key - sheet) > 1) sheets.delete(key);
    }
    sheetFor(sheet);
    drawFrame();
    if ((direction > 0 && pose % 12 >= 7) || (direction < 0 && pose % 12 <= 4))
      sheetFor(sheet + direction);
  }

  function stopMonitor() {
    clearTimeout(monitor);
    monitor = 0;
  }

  // A pending play() promise, a silent decoder freeze and a seek that
  // never emits seeked all need a clock independent of the video events.
  function watchProgress() {
    if (monitor || usingFrames) return;
    const before = film.currentTime;
    const decoded = film.getVideoPlaybackQuality?.().totalVideoFrames;
    monitor = setTimeout(() => {
      monitor = 0;
      if (document.hidden || !loaded || usingFrames) return;
      const { top, bottom } = story.getBoundingClientRect();
      if (top >= innerHeight || bottom <= 0) return;
      if (!film.seeking && Math.abs(position() - target) <= halfFrame) return;
      const advanced = Math.abs(film.currentTime - before) >= halfFrame;
      const painted =
        decoded === undefined ||
        film.getVideoPlaybackQuality().totalVideoFrames !== decoded;
      if (advanced && painted) return watchProgress();
      pause();
      usingFrames = true;
      showFrames();
    }, 450);
  }

  function pause() {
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

  function follow() {
    tick = 0;
    if (!loaded || usingFrames || document.hidden) return;
    watchProgress();
    if (film.seeking) return;
    handover();
    if (blocked) return scrub();

    const remaining = (backwards ? -1 : 1) * (target - position());
    if (remaining <= halfFrame) return pause();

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
    // Ease through the last two frames so a delayed paint is less likely
    // to carry the video past the requested pose on a busy phone.
    const speed = Math.min(
      0.45 + 0.85 * ramp,
      Math.max(0.3, Math.sqrt(1.3 * remaining), 1.5 * remaining),
    );
    if (Math.abs(film.playbackRate - speed) > 0.04) film.playbackRate = speed;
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
    const response = await fetch(
      path,
      retry
        ? { signal, cache: "reload" }
        : { signal, headers: { Range: "bytes=0-0" } },
    );
    if (!response.ok) throw Error("Movie unavailable");
    if (!retry && response.status === 206) return path;
    const data = await response.blob();
    if (signal.aborted) return;
    objectUrl = URL.createObjectURL(data);
    return objectUrl;
  }

  function clearSource() {
    clearTimeout(deadline);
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
    hideFrames();
    backwards = false;
    target = 0;
    story.classList.remove("moving", "handover");
  }

  async function load(path, retry = false) {
    clearSource();
    selected = path;
    retrying = retry;
    story.classList.add("cinematic");
    schedule();
    request = new AbortController();
    const { signal } = request;
    deadline = setTimeout(recover, retry ? 30000 : 12000);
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
    clearSource();
    usingFrames = true;
    film.dispatchEvent(new Event("unavailable"));
    schedule();
  }

  function unavailable() {
    clearSource();
    story.classList.remove("cinematic");
    film.dispatchEvent(new Event("unavailable"));
  }

  function selectCut() {
    const { path } = cuts.find((cut) => cut.query.matches);
    if (path !== selected) load(path);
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
    loaded = true;
    usingFrames = false;
    story.classList.add("moving");
    // A late load, rotation or restored tab can start inside the story.
    // Pick up the visitor's actual position without changing their scroll.
    progress = fractionAt(story.getBoundingClientRect().top);
    target = destination(progress);
    if (Math.abs(film.currentTime - target) > halfFrame)
      film.currentTime = target;
    schedule();
  }

  function fractionAt(top) {
    const travel = quote.offsetTop - frame.offsetHeight;
    const fraction = Math.min(1, Math.max(0, -top / travel));
    // Give the packing and handover more scroll distance. Gently pick up
    // speed for the drive in between, with no jumps going either way.
    const road = Math.min(1, Math.max(0, (fraction - 0.32) / 0.41));
    return 0.91 * fraction + 0.09 * road * road * (3 - 2 * road);
  }

  function destination(progress) {
    return halfFrame + progress * (film.duration / 2 - 2 * halfFrame);
  }

  function update() {
    pending = false;
    if (document.hidden) return pause();
    if (!story.classList.contains("cinematic")) return;
    const { top, bottom } = story.getBoundingClientRect();
    const visible = top < innerHeight && bottom > 0;
    // Always read the latest scroll position, including during a seek.
    progress = fractionAt(top);
    if (usingFrames || !loaded) {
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
    // A decoder can run a frame past the stop. Avoid reversing for that
    // rounding error if the visitor is still going the same way.
    const here = position();
    const passed = backwards ? here <= next : here >= next;
    const continuing = backwards ? next <= target : next >= target;
    target = next;
    if ((passed && continuing) || Math.abs(target - here) <= halfFrame)
      return pause();

    // The second half contains the same camera path in reverse order. A
    // single seek switches directions at the same pose. All travel between
    // poses uses forward decoding, including the journey back to the room.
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
      film.currentTime = destination(
        fractionAt(story.getBoundingClientRect().top),
      );
    }
  });
  film.addEventListener("loadeddata", ready);
  film.addEventListener("canplay", () => {
    ready();
    if (loaded) clearTimeout(deadline);
    schedule();
  });
  film.addEventListener("waiting", schedule);
  film.addEventListener("stalled", schedule);
  film.addEventListener("error", recover);
  film.addEventListener("seeked", () => {
    ready();
    // A slow seek may finish after the visitor has scrolled elsewhere.
    // Keep the backup visible until the decoder reaches the latest pose.
    if (usingFrames && loaded && !film.seeking) {
      target = destination(progress);
      if (Math.abs(position() - target) > 1 / 30) {
        backwards = false;
        film.currentTime = target;
        return;
      }
      usingFrames = false;
    }
    schedule();
  });
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", selectCut);
  addEventListener("pageshow", selectCut);
  addEventListener("online", () => {
    if (!loaded || usingFrames) load(selected);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
    else selectCut();
  });
  selectCut();
})();
