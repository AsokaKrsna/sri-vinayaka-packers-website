const menu = document.querySelector("#menu");
const toggle = document.querySelector(".toggle");

function setMenu(open) {
  menu.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
  if (open) menu.querySelector("a").focus();
}

toggle.addEventListener("click", () =>
  setMenu(!menu.classList.contains("open")),
);
document.addEventListener("click", (event) => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.classList.contains("open")) {
    setMenu(false);
    toggle.focus();
  }
});

const motion = matchMedia("(prefers-reduced-motion: no-preference)");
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
  let previous;
  function reset() {
    if (motion.matches) ribbon.append(repeat);
    else repeat.remove();
    previous = undefined;
    ribbon.scrollLeft = 0;
  }
  reset();
  motion.addEventListener("change", reset);
  return () => {
    if (!motion.matches || ribbon.querySelector(":focus-visible")) return;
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
  const distance = motion.matches
    ? Math.min(Math.max(scrollY, 0), innerHeight)
    : 0;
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
  motion.addEventListener("change", scheduleScene);
  document.fonts.ready.then(scheduleScene);
}

window.dataLayer = window.dataLayer || [];
function gtag() {
  window.dataLayer.push(arguments);
}
gtag("js", new Date());
gtag("config", "G-7HK8FTK888");
document.querySelectorAll('a[href^="tel:"]').forEach((link) => {
  link.addEventListener("click", () => gtag("event", "click_to_call"));
});

const checklist = document.querySelector(".packing-list");
if (checklist) {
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

const estimate = document.querySelector("#estimate");
if (estimate) {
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
  estimate.addEventListener("submit", () =>
    gtag("event", "quote_request_attempt"),
  );
}
document
  .querySelectorAll('a[href^="mailto:"], a[href^="https://calendly.com"]')
  .forEach((link) => {
    link.addEventListener("click", () =>
      gtag(
        "event",
        link.protocol === "mailto:" ? "click_to_email" : "schedule_call",
      ),
    );
  });
