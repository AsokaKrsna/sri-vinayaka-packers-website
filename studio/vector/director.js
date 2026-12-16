// Everything is driven by one paused timeline, measured in percentage of
// the native scroll distance. No pinning plugin or wheel/touch interception.
svg.innerHTML =
  defs() + riverside() + room() + truck() + parcels() + shutter() + inventory() + clasp();
const captions = root.querySelectorAll(".story-copy>div");
const frame = root.querySelector(".frame");
const pen = svg.querySelector("#pen");
const autograph = svg.querySelector("#signed");
const inkProgress = { fraction: 0 };
const tall = matchMedia("(max-aspect-ratio: 11/10)");
const center = { transformOrigin: "50% 50%" },
  foot = { transformOrigin: "50% 100%" };
const init = gsap.set;
const t = gsap.timeline({ paused: true, defaults: { ease: "power2.inOut" } });
function tween(target, start, duration, props, ease = "power2.inOut") {
  t.to(target, { duration, ease, ...props }, start);
}
const appear = (target, at, len = 2) => tween(target, at, len, { autoAlpha: 1 });
const fade = (target, at, len = 2) => tween(target, at, len, { autoAlpha: 0 });

// Captions follow the playhead, but complete their own short transition
// even if scrolling stops exactly on a scene boundary.
const cues = [0, 7, 19, 30.1, 45, 61.5, 72, 82, 91.6];
let activeCaption = -1;
function showCaption(time) {
  const next = cues.findLastIndex((start) => time >= start);
  if (next === activeCaption) return;
  captions[activeCaption]?.classList.remove("reading");
  captions[next].classList.add("reading");
  activeCaption = next;
}

function lightAndFrame() {
  init(".dawn,.twilight,.golden", { autoAlpha: 0 });
  appear(".dawn", 28, 7);
  appear(".twilight", 48, 12);
  fade(".dawn,.twilight", 68, 6);
  appear(".golden", 89, 5);

  // Only the illustration changes composition on wide screens. On phones,
  // text stays above it, keeping the same sight line throughout the trip.
  function place() {
    const onRoad = framing.wide;
    const x = tall.matches ? 0 : (1 - onRoad) * 18.5;
    const y = tall.matches ? 12 : 3 + onRoad * 10;
    frame.style.transform = `translate(${x}%,${y}%)`;
  }
  const framing = { wide: 0 };
  place();
  tall.addEventListener("change", place);
  for (const [time, wide] of [
    [29.9, 1],
    [68.5, 0],
    [90, 1],
  ])
    tween(framing, time, 4.5, { wide, onUpdate: place });
}

function moveCargo({ id, floor: [x, y], bay: [cx, cy], order }) {
  const pack = 5 + [2, 4, 0, 3, 1, 6, 5][id] * 1.2;
  const unpack = 71.3 + (6 - id) * 0.95;
  const load = 34 + order * 0.83;
  const unload = 63 + (6 - order) * 0.8;
  const item = "#item" + id,
    box = "#box" + id,
    unit = "#load" + id,
    opening = "#opening" + id;
  init(item, foot);
  init(box, { ...foot, scaleY: 0.01, autoAlpha: 0 });
  init(opening, { ...foot, scaleY: 0.01, autoAlpha: 0 });
  init(box + " .lid", { ...foot, scaleY: 0 });
  init(box + " .tape", { transformOrigin: "50% 0%", scaleY: 0 });
  // Open the back flap first, then fold the front over the lowered item.
  tween(item, pack, 1.8, { y: -68, scale: 0.86, rotation: id % 2 ? 3 : -3 });
  tween(opening, pack + 0.35, 1.75, { scaleY: 1, autoAlpha: 1 });
  tween(item, pack + 1.8, 2, { y: -4, rotation: 0, scale: 0.3, autoAlpha: 0 });
  tween(box, pack + 1.45, 2.15, { scaleY: 1, autoAlpha: 1 });
  tween(box + " .lid", pack + 3.42, 0.7, { scaleY: 1 });
  fade(opening, pack + 3.2, 0.7);
  tween(box + " .tape", pack + 3.93, 1.15, { scaleY: 1 }, "power2.out");

  // A shallow loading arc, a moment of contact, then a small settle.
  const dock = [-339, -173, 159, 336, -46, 53, 241][id];
  init(unit, { svgOrigin: x + " " + y });
  tween(unit, 29, 4.1, { x: dock - x, y: 259 - y, scale: 0.77 });
  tween(unit, load, 2.7, { x: cx - x, scale: 1 });
  tween(unit, load, 1.8, { y: cy - y - 42 }, "power2.out");
  tween(unit, load + 1.8, 1.05, { y: cy - y }, "power2.in");
  fade(unit, 44.2, 0.2);
  appear(unit, 62, 0.4);
  tween(unit, unload, 3.1, { x: dock - x, scale: 0.77 });
  tween(unit, unload, 1.25, { y: cy - y - 46 }, "power1.out");
  tween(unit, unload + 1.25, 1.85, { y: 259 - y }, "power2.in");
  tween(unit, 71, 3, { x: 0, y: 0, scale: 1 });

  tween(box + " .tape", unpack, 0.7, { scaleY: 0 });
  tween(box + " .lid", unpack + 0.3, 0.55, { scaleY: 0 });
  tween(box, unpack + 0.6, 1.85, { scaleY: 0.01, autoAlpha: 0 });
  tween(item, unpack + 0.7, 1.9, { scale: 0.9, y: -58, autoAlpha: 1 });
  tween(item, unpack + 2.6, 1.5, { scale: 1, y: 0 }, "back.out(1.35)");
}
function rooms() {
  init("#destination", { autoAlpha: 0 });
  const contents = "#interior," + cargo.map(({ id }) => "#load" + id).join(",");
  tween(contents, 18, 2.4, { opacity: 0 });
  tween(contents, 27, 2.5, { opacity: 1 });
  tween("#interior", 30.4, 3.5, { x: -380, opacity: 0 });

  fade("#origin", 47);
  appear("#destination", 47);
  tween("#interior", 60, 0.1, { x: 350 });
  tween("#interior", 69, 5, { x: 0, opacity: 1 });
  tween(contents, 81, 2.5, { opacity: 0 });
  tween(contents, 89, 3, { opacity: 0 });
  tween("#origin .birds", 0, 18, { x: 83, y: -16 }, "none");
  tween("#destination .birds", 71, 12, { x: 81, y: -12 }, "none");
  tween(".minute", 1, 17, { rotation: 95, svgOrigin: "0 0" }, "none");
  tween(".minute", 72, 10, { rotation: 132, svgOrigin: "0 0" }, "none");
  cargo.forEach(moveCargo);
}
function road() {
  init("#route", { autoAlpha: 0 });
  init("#door-edge", { attr: { y: -451 } });
  init("#van", { x: 1370, autoAlpha: 0 });
  init(".tyre", center);
  appear("#route", 30, 6);
  fade("#route", 67, 6);
  // The truck leaves the loading yard and crosses the river, then stops
  // beside the second home before the shutter rolls up again.
  tween("#yard", 44, 3.5, { x: -540, autoAlpha: 0 });
  tween("#yard", 55, 0.1, { x: 540 });
  tween("#yard", 59, 3.5, { x: 0, autoAlpha: 1 });
  appear("#van", 30, 2);
  tween("#van", 30, 5, { x: 0 });
  tween("#door-edge", 42, 2.4, { attr: { y: -200 } });
  tween("#door-edge", 62, 2.4, { attr: { y: -451 } });
  tween("#van", 69, 5, { x: 1610 });
  fade("#van", 72, 2);
  tween(".tyre", 30, 5, { rotation: -1450 });
  tween(".tyre", 43, 20, { rotation: 880 }, "power1.inOut");
  tween(".tyre", 69, 5, { rotation: 2560 });
  init("#sun", { x: 365, y: -171 });
  tween("#sun", 43, 20, { x: 265, y: -70 });
  tween("#sun-glitter", 43, 20, { x: -100 });
  tween("#boat", 44, 17, { x: -625 }, "power1.inOut");
  tween("#cab", 44, 1.1, { y: -3, repeat: 15, yoyo: true }, "sine.inOut");
  for (const [id, distance] of Object.entries({
    clouds: 215,
    ridge: 420,
    skyline: 860,
    river: 1250,
    bridge: 2196,
  })) {
    init("#" + id, { x: distance * 0.5 });
    tween("#" + id, 43, 20, { x: -distance * 0.5 }, "power1.inOut");
  }
}
function paperwork() {
  const length = autograph.getTotalLength();
  init("#stationery", { autoAlpha: 0, scale: 0.8, ...center });
  init("#paperwork", { ...center, autoAlpha: 0, y: 190, rotation: -12, scale: 0.7 });
  init("#seal", { ...center, scale: 2, autoAlpha: 0 });
  init(".tick,#signed", { strokeDashoffset: 1 });
  init(pen, { autoAlpha: 0 });
  for (const at of [18, 81]) {
    appear("#stationery", at + 0.4);
    tween("#stationery", at, 3, { scale: 1 });
    fade("#stationery", at + 9, 1.5);
    tween("#stationery", at + 9, 2, { scale: 0.8 });
    appear("#paperwork", at);
    tween("#paperwork", at, 3, { y: 0, rotation: 4, scale: 1 });
    tween("#paperwork", at + 9, 2.5, { y: -195, rotation: -7, scale: 0.8 });
    fade("#paperwork", at + 9, 2);
  }
  tween(".tick", 21, 0.85, { strokeDashoffset: 0, stagger: 0.88 });
  appear("#seal", 25, 0.45);
  tween("#seal", 25, 0.85, { scale: 1 }, "back.out(2)");
  fade("#seal", 29, 0.1);
  tween("#paperwork", 30, 0.1, { y: 195, rotation: -8 });
  function sign() {
    const tip = autograph.getPointAtLength(length * inkProgress.fraction);
    pen.setAttribute("transform", `translate(${tip.x} ${tip.y})`);
  }
  sign();
  appear(pen, 84, 0.7);
  tween(inkProgress, 84.7, 4.2, { fraction: 1, onUpdate: sign }, "power1.inOut");
  tween(autograph, 84.7, 4.2, { strokeDashoffset: 0 }, "power1.inOut");
  fade(pen, 89, 0.65);
}
function thankYou() {
  init("#thanks", { svgOrigin: "0 0", scale: 0.76, autoAlpha: 0, y: -28 });
  init("#grip", { svgOrigin: "0 0" });
  init("#leftArm,#hold", { x: -256, y: -35, rotation: 4, svgOrigin: "0 0" });
  init("#thumb", { rotation: -22, svgOrigin: "-145 -92" });
  init(".curled", { scaleY: 0, scaleX: 0.65, transformOrigin: "50% 85%", autoAlpha: 0 });
  init("#rightArm", { x: 290, y: -45, rotation: -5, svgOrigin: "0 0" });
  init("#sparkles,#trust", { autoAlpha: 0 });
  init("#trust", { ...center, scale: 1.85 });
  appear("#thanks", 90.8, 2);
  tween("#thanks", 91, 3.4, { scale: 0.94 });
  tween("#leftArm,#rightArm,#hold", 91, 3, { x: 0, y: 0, rotation: 0 });
  tween("#reaching", 92.25, 1.25, { scaleX: 0.42, transformOrigin: "0% 50%" });
  fade("#reaching", 92.9, 0.6);
  tween("#far-thumb", 92.4, 1.45, { rotation: -25, y: 10, svgOrigin: "92 -92" });
  tween("#thumb", 92.55, 1.6, { rotation: 0 });
  tween(".curled", 93, 0.75, { autoAlpha: 1, scaleX: 1, scaleY: 1, stagger: 0.085 }, "power2.out");
  tween("#grip", 94, 1.1, { rotation: 2, y: 21 });
  tween("#grip", 95.1, 1.2, { rotation: -2, y: -13 });
  tween("#grip", 96.3, 1.3, { rotation: 0, y: 0 });
  appear("#sparkles", 94);
  appear("#trust", 96, 0.5);
  tween("#trust", 96, 1, { scale: 1 }, "back.out(1.35)");
  init(".story-quote", { autoAlpha: 0, y: 18 });
  tween(".story-quote", 96, 1.75, { autoAlpha: 1, y: 0 });
  t.to({}, { duration: 2 }, 98);
}

// Scroll handlers only sample the scroll offset. Re-measure when layout
// changes and stop rendering as soon as the timeline reaches its target.
let target = 0,
  current = 0,
  raf = 0,
  last = 0,
  topY = 0,
  travel = 1;
function draw(now) {
  // The first RAF timestamp is the start of the refresh, which may be
  // earlier than the scroll event in that same refresh. Never step back.
  const elapsed = Math.max(0, Math.min(64, now - last));
  last = now;
  current += (target - current) * (1 - Math.exp(-elapsed / 110));
  if (Math.abs(target - current) < 0.01) current = target;
  t.time(current);
  showCaption(current);
  raf = current === target ? 0 : requestAnimationFrame(draw);
}
function update() {
  const distance = scrollY - topY;
  target = Math.max(0, Math.min(100, (100 * distance) / travel));
  // An anchor jump to a different section needs no offscreen catch-up.
  if (target !== current && (distance < -innerHeight || distance > travel + innerHeight)) {
    cancelAnimationFrame(raf);
    raf = 0;
    current = target;
    t.time(current);
    showCaption(current);
    return;
  }
  if (!raf && target !== current) {
    last = performance.now();
    raf = requestAnimationFrame(draw);
  }
}
function measure() {
  const bounds = root.getBoundingClientRect();
  topY = bounds.top + scrollY;
  travel = Math.max(1, bounds.height - stage.offsetHeight);
  update();
}
// Let the browser paint the title card and respond to input between
// separate groups of SVG measurements. Nothing waits for a network event.
const giveBrowserTime = () =>
  window.scheduler?.yield?.() ?? new Promise((done) => setTimeout(done, 0));
async function start() {
  root.classList.add("building");
  await giveBrowserTime();
  lightAndFrame();
  showCaption(0);
  rooms();
  await giveBrowserTime();
  road();
  await giveBrowserTime();
  paperwork();
  thankYou();
  root.classList.replace("building", "drawn");
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    observer.observe(document.querySelector(".hero"));
  }
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", measure);
  addEventListener("pageshow", measure);
  document.fonts.ready.then(measure);
  measure();
}
start().catch((error) => {
  root.classList.remove("building", "live", "drawn");
  root.querySelector(".story-quote").removeAttribute("style");
  console.error("Unable to start the illustrated journey", error);
});
