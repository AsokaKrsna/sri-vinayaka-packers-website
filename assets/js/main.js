// Images can fail before this deferred script runs. Handle both an existing
// error and an interruption later, including images with native lazy loading.
function watchImage(image) {
  return new Promise((resolve) => {
    const picture = image.closest("picture");
    let retried = false;
    const done = () => {
      image.removeEventListener("load", done);
      image.removeEventListener("error", recover);
      resolve();
    };
    function recover() {
      if (!retried) {
        retried = true;
        const url = new URL(image.currentSrc || image.src);
        url.searchParams.set("retry", "1");
        const active =
          picture &&
          [...picture.querySelectorAll("source")].find(
            (s) => matchMedia(s.media).matches,
          );
        if (active) active.srcset = url.href;
        else image.src = url.href;
      } else if (image.dataset.fallback) {
        image.src = image.dataset.fallback;
        delete image.dataset.fallback;
      } else if (picture?.querySelector("source[srcset]")) {
        // Fall back to the original opening illustration. The film keeps
        // its own aspect ratio selection via the data-film attributes.
        picture
          .querySelectorAll("source")
          .forEach((s) => s.removeAttribute("srcset"));
      } else done();
    }
    image.addEventListener("load", done);
    image.addEventListener("error", recover);
    if (image.complete) {
      if (image.naturalWidth) done();
      else recover();
    }
  });
}

// The loader carries a copy of the mascot in the HTML. Keep that same
// artwork on the hero through a slow, failed or interrupted full-size load.
async function prepareMascot(box, preview) {
  if (!box.naturalWidth) {
    const full = box.cloneNode(false);
    box.src = preview.src;
    await watchImage(full);
    if (!full.naturalWidth) return;
    await full.decode?.();
    box.src = full.currentSrc;
  }
  await box.decode?.();
}

function preparePage() {
  const root = document.documentElement;
  const preparing = root.classList.contains("preparing");
  const essentials = [];
  const preview = document.querySelector(".loader-mascot");
  for (const image of document.images) {
    if (preview && image.matches(".box")) {
      essentials.push(prepareMascot(image, preview));
      continue;
    }
    const loaded = watchImage(image);
    if (
      preparing &&
      image.matches("header .logo, .loader-mascot, .move-still")
    ) {
      essentials.push(loaded.then(() => image.decode?.()));
    }
  }
  if (!preparing) return Promise.allSettled(essentials);
  root.dataset.loaderReady = "true";
  essentials.push(document.fonts.ready);
  // The in-page art covers an interrupted image or font request. The
  // film must still be ready before we start the scroll experience.
  const artwork = Promise.race([
    Promise.allSettled(essentials),
    new Promise((resolve) => setTimeout(resolve, 4200)),
  ]);
  const opening = [artwork];
  // The driver signals when the selected film can start, or immediately
  // for on-demand playback. The inline deadline also covers script failure.
  const story = document.querySelector(".journey");
  if (story && !story.hasAttribute("data-prepared")) {
    opening.push(
      new Promise((resolve) =>
        story.addEventListener("journeyready", resolve, { once: true }),
      ),
    );
  }
  opening.push(new Promise((resolve) => setTimeout(resolve, 950)));
  Promise.allSettled(opening).then(() => root.classList.remove("preparing"));
}

function setupMenu() {
  const shell = document.querySelector(".nav-shell");
  const toggle = shell.querySelector(".toggle");
  const menu = shell.querySelector("nav");
  const header = shell.closest("header");
  const desktop = matchMedia("(min-width: 851px)");
  const hover = matchMedia("(hover: hover)");
  const top = document.querySelector(".top-link");
  let compact;
  const alwaysOpen = () => desktop.matches && !compact;

  function setMenu(expanded) {
    const open = alwaysOpen() || expanded;
    shell.classList.toggle("open", open);
    menu.inert = !open;
    toggle.setAttribute("aria-expanded", String(open));
  }

  function updateHeader() {
    top.hidden = scrollY < innerHeight * 0.85;
    const scrolled = scrollY > 32;
    if (compact === scrolled) return;
    compact = scrolled;
    header.classList.toggle("compact", compact);
    // Let a keyboard user finish following a link during the transition.
    setMenu(menu.contains(document.activeElement));
  }

  updateHeader();
  shell.classList.add("interactive");
  addEventListener("scroll", updateHeader, { passive: true });
  addEventListener("pageshow", updateHeader);
  desktop.addEventListener("change", () => setMenu(false));
  shell.querySelector(".brand").addEventListener("pointerenter", (event) => {
    if (
      compact &&
      desktop.matches &&
      hover.matches &&
      event.pointerType === "mouse"
    )
      setMenu(true);
  });
  shell.addEventListener("pointerleave", () => {
    if (
      desktop.matches &&
      hover.matches &&
      !shell.contains(document.activeElement)
    )
      setMenu(false);
  });
  toggle.addEventListener("click", () => setMenu(menu.inert));
  document.addEventListener("click", (event) => {
    if (!shell.contains(event.target) || menu.contains(event.target))
      setMenu(false);
  });
  document.addEventListener("focusin", (event) => {
    if (!shell.contains(event.target)) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !alwaysOpen() && !menu.inert) {
      setMenu(false);
      toggle.focus();
    }
  });
  top.addEventListener("click", (event) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
    shell.querySelector(".brand").focus({ preventScroll: true });
    if (location.hash)
      history.replaceState(null, "", location.href.split("#")[0]);
  });
}

function setupScrollEffects() {
  const box = document.querySelector(".box");
  const flight = document.querySelector(".flight");
  const shadow = document.querySelector(".shadow");
  const ribbon = document.querySelector(".ribbon");
  const steps = [...document.querySelectorAll(".story article")];
  const photos = document.querySelectorAll(".stack img");
  let current = -1;
  let pending = false;

  function updatePhotos() {
    const focus = innerHeight * (innerWidth <= 560 ? 0.48 : 0.35);
    const index = Math.max(
      0,
      steps.findLastIndex((step) => step.getBoundingClientRect().top < focus),
    );
    if (index !== current) {
      steps.forEach((step, i) => {
        step.classList.toggle("active", i === index);
        photos[i].classList.toggle("current", i === index);
      });
      current = index;
    }
  }

  // A second run of links fills the right edge as the original moves left.
  // Leave the native scroller available for swiping and keyboard navigation.
  function setupRibbon() {
    const group = ribbon.firstElementChild;
    const repeat = group.cloneNode(true);
    repeat.setAttribute("aria-hidden", "true");
    repeat.querySelectorAll("a").forEach((link) => (link.tabIndex = -1));
    ribbon.append(repeat);
    let previous;
    return () => {
      if (ribbon.querySelector(":focus-visible")) return;
      const { top, height } = ribbon.getBoundingClientRect();
      const progress = Math.max(
        0,
        Math.min(1, (innerHeight - top) / (innerHeight + height)),
      );
      const offset = Math.round(group.offsetWidth * progress);
      if (previous !== offset) ribbon.scrollLeft = offset;
      previous = offset;
    };
  }
  const updateRibbon = ribbon && setupRibbon();

  let previousDistance = -1;
  function updateScene() {
    pending = false;
    if (steps.length) updatePhotos();
    if (updateRibbon) updateRibbon();
    if (!box) return;
    const distance = Math.min(Math.max(scrollY, 0), innerHeight);
    if (previousDistance === distance) return;
    previousDistance = distance;
    const stride = distance / 65;
    const x = -distance * 0.065;
    box.style.transform = `translate(${x}px, ${-Math.abs(Math.sin(stride)) * 13}px) rotate(${Math.sin(stride) * 4}deg)`;
    shadow.style.transform = `translateX(${x}px) scaleX(${1 - Math.abs(Math.sin(stride)) * 0.1})`;
    flight.style.transform = `translate(${distance * 0.15}px, ${-distance * 0.23}px) rotate(-10deg)`;
  }

  function scheduleScene() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(updateScene);
  }

  if (steps.length || box || ribbon) {
    updateScene();
    addEventListener("scroll", scheduleScene, { passive: true });
    addEventListener("resize", scheduleScene);
    document.fonts.ready.then(scheduleScene);
  }
}

function setupChecklist(checklist) {
  const tasks = [...checklist.querySelectorAll("input")];
  const update = () => {
    const done = tasks.filter((item) => item.checked).length;
    checklist.querySelector("output").textContent =
      done === tasks.length
        ? "All set to request a quote."
        : done + " of " + tasks.length + " ready";
  };
  checklist.addEventListener("change", update);
  update();
}

function submissionId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}

async function appsScriptRequest(url, body) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 24000);
  try {
    // A regular form POST avoids a cross-origin preflight. Google redirects
    // ContentService responses, so verify the final JSON before confirming.
    const response = await fetch(url, {
      signal: controller.signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      ...(body ? { method: "POST", body: new URLSearchParams(body) } : {}),
    });
    if (!response.ok) throw new Error("Google service unavailable");
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

function setupEstimate(estimate) {
  const kind = new URLSearchParams(location.search).get("move");
  const select = estimate.elements.move_type;
  const item = [...select.options].find(
    (option) => option.value.toLowerCase() === kind,
  );
  if (item) item.selected = true;
  const date = estimate.elements.date;
  const now = new Date();
  date.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  const hints = {
    Home: "For example, 2 BHK with a fridge and wardrobe. Third floor with a lift at pickup.",
    Office: "Desk count, computers, cabinets, loading bay and lift hours",
    Intercity: "Pickup and delivery PIN codes, large items and delivery window",
    "Bike or a few items": "Bike model or item dimensions and pickup access",
    Other: "List your items and tell us what help you need.",
  };
  function hint() {
    estimate.elements.message.placeholder = hints[select.value];
  }
  select.addEventListener("change", hint);
  hint();
  if (!estimate.hasAttribute("action")) return;
  // Retrying an unchanged request must reuse its original receipt ID.
  let id;
  estimate.addEventListener("input", () => {
    id = undefined;
  });
  const submit = estimate.querySelector("button[type=submit]");
  const label = submit.querySelector("span");
  const status = document.querySelector("#estimate-status");
  const confirmation = document.querySelector("#estimate-sent");
  estimate.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.disabled || estimate.hidden) return;
    const fields = Object.fromEntries(new FormData(estimate));
    if (fields.website) return;
    delete fields.website;
    submit.disabled = true;
    label.textContent = "Sending…";
    status.textContent = "Sending your request…";
    const inputs = estimate.querySelectorAll("input, select, textarea");
    inputs.forEach((input) => (input.disabled = true));
    gtag("event", "quote_request_attempt");
    try {
      id ||= submissionId();
      const receipt = await appsScriptRequest(estimate.action, {
        ...fields,
        type: "quote",
        id,
      });
      if (receipt?.ok !== true || receipt.type !== "quote" || receipt.id !== id)
        throw new Error("Unconfirmed quote");
    } catch {
      inputs.forEach((input) => (input.disabled = false));
      submit.disabled = false;
      label.textContent = "Try again";
      status.textContent =
        "We couldn’t confirm your request. Your details are still here. Try again or call us below.";
      status.scrollIntoView({ block: "center" });
      return;
    }
    estimate.reset();
    estimate.hidden = true;
    estimate.previousElementSibling.hidden = true;
    confirmation.hidden = false;
    confirmation.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    gtag("event", "quote_request_sent");
  });
}

// Keep the reviews bundle and its feed off the critical path. Start early
// enough for the carousel to be ready by the time it comes into view.
function prepareReviews(url) {
  const section = document.querySelector("#reviews");
  if (!section || !url) return;
  function load(retry) {
    const script = document.createElement("script");
    script.src = url + (retry ? "&retry=1" : "");
    if (!retry) script.onerror = () => load(true);
    document.head.append(script);
  }
  if (location.hash === "#reviews" || !("IntersectionObserver" in window))
    return load(false);
  const near = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      load(false);
    },
    { rootMargin: "1400px 0px" },
  );
  near.observe(section);
}

function setupAnalytics(id) {
  window.dataLayer = window.dataLayer || [];
  gtag("js", new Date());
  if (id) {
    gtag("config", id);
    // Queue early clicks locally. Third-party network delays must not
    // keep the browser waiting for the page load event.
    const connect = () => {
      const tag = document.createElement("script");
      tag.fetchPriority = "low";
      tag.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
      document.head.append(tag);
    };
    if (document.readyState === "complete") connect();
    else addEventListener("load", connect, { once: true });
  }
  const actions = [
    ['a[href^="tel:"]', "click_to_call"],
    ['a[href^="mailto:"]', "click_to_email"],
    ['a[href^="https://calendly.com"]', "schedule_call"],
  ];
  for (const [selector, event] of actions) {
    document.querySelectorAll(selector).forEach((link) => {
      link.addEventListener("click", () => gtag("event", event));
    });
  }
}

function gtag() {
  window.dataLayer.push(arguments);
}

preparePage();
setupMenu();
setupScrollEffects();
document.querySelectorAll(".packing-list").forEach(setupChecklist);
document.querySelectorAll("#estimate").forEach(setupEstimate);
prepareReviews(document.currentScript?.dataset.reviews);
setupAnalytics(document.currentScript?.dataset.analytics);
