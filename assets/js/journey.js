// Native scrolling sets a destination. The media clock plays the intervening
// frames, even when a mouse wheel reports a whole page of movement at once.
(() => {
  const story = document.querySelector(".journey");
  const frame = story.querySelector(".move-frame");
  const quote = story.querySelector(".move-quote");
  const film = story.querySelector("video");
  const motion = matchMedia(
    "(prefers-reduced-motion: no-preference) and (min-height: 320px)",
  );
  const portrait = matchMedia("(max-aspect-ratio: 9/10)");
  if (navigator.connection?.saveData || !film.canPlayType("video/mp4")) return;

  const halfFrame = 1 / 60; // The two cuts run at 30 fps.
  let target = 0;
  let backwards = false;
  const sources = new Map();
  let selected;
  let startedAt = 0;
  let loaded = false;
  let blocked = false;
  let tick = 0;
  let pending = false;

  function pause() {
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

  function follow() {
    tick = 0;
    if (!loaded || film.seeking || document.hidden) return;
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

    // Speed up on a sustained swipe. Ease down to a readable pace as the
    // subject settles. Never restart a running animation for a new scroll.
    const now = performance.now();
    if (film.paused) startedAt = now;
    const ramp = Math.min(1, (now - startedAt) / 200);
    const speed = Math.min(
      1 + 3 * ramp,
      Math.max(0.85, Math.sqrt(3 * remaining), 1.7 * remaining),
    );
    if (Math.abs(film.playbackRate - speed) > 0.1) film.playbackRate = speed;
    if (film.paused) {
      film.play().catch((error) => {
        if (error.name === "AbortError") return;
        pause();
        blocked = true;
        backwards = false;
        scrub();
      });
    }
    tick = requestAnimationFrame(follow);
  }

  // Stream from hosts with byte-range support so a phone can start before
  // the full clip arrives. Simple local servers return the entire file for
  // the same request, which we can seek through as a blob.
  async function source(path) {
    if (path.startsWith("blob:")) return path;
    const response = await fetch(path, { headers: { Range: "bytes=0-0" } });
    if (response.status === 206) return path;
    if (!response.ok) throw Error("Movie unavailable");
    return URL.createObjectURL(await response.blob());
  }

  async function load(path) {
    selected = path;
    if (!sources.has(path))
      sources.set(
        path,
        source(path).catch(() => path),
      );
    const src = await sources.get(path);
    if (selected !== path || film.getAttribute("src") === src) return;
    pause();
    loaded = false;
    backwards = false;
    film.preload = "auto";
    film.muted = true;
    film.src = src;
  }

  function destination(top) {
    const travel = quote.offsetTop - frame.offsetHeight;
    const fraction = Math.min(1, Math.max(0, -top / travel));
    // Give the packing and handover more scroll distance. Gently pick up
    // speed for the drive in between, with no jumps going either way.
    const road = Math.min(1, Math.max(0, (fraction - 0.32) / 0.41));
    const progress = 0.91 * fraction + 0.09 * road * road * (3 - 2 * road);
    return halfFrame + progress * (film.duration / 2 - 2 * halfFrame);
  }

  function update() {
    pending = false;
    if (document.hidden || !motion.matches) return pause();
    const { top, bottom } = story.getBoundingClientRect();
    const path = portrait.matches ? film.dataset.portrait : film.dataset.wide;
    if (path !== selected && top < innerHeight + 480 && bottom > 0) load(path);
    if (!loaded || film.seeking) return;
    if (!story.classList.contains("moving")) {
      // Do not push later content down when a visitor has already passed.
      if (top < -innerHeight * 0.2 || quote === document.activeElement) return;
      story.classList.add("moving");
      schedule();
      return;
    }

    const next = destination(top);
    if (top >= innerHeight || bottom < 0) {
      pause();
      target = next;
      if (Math.abs(position() - target) > halfFrame) {
        backwards = false;
        film.currentTime = target;
      }
      return;
    }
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

  function reset() {
    pause();
    loaded = false;
    backwards = false;
    target = 0;
    story.classList.remove("moving");
  }
  film.addEventListener("loadeddata", () => {
    loaded = true;
    story.classList.toggle("tall", film.videoHeight > film.videoWidth);
    if (story.classList.contains("moving")) {
      // On rotation the new aspect ratio starts at the same scroll progress.
      film.currentTime = destination(story.getBoundingClientRect().top);
    }
    schedule();
  });
  film.addEventListener("error", reset);
  film.addEventListener("seeked", schedule);
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
    else schedule();
  });
  motion.addEventListener("change", () => {
    if (!motion.matches) {
      pause();
      story.classList.remove("moving");
    } else schedule();
  });
  schedule();
})();
