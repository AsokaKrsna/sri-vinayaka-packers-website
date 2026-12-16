// One SVG unit is a design pixel in the 1040 x 640 illustration.
// Helpers only receive trusted artwork constants, never form or feed values.
const root = document.querySelector(".svg-journey");
if (!root || !window.gsap) return;
const stage = root.querySelector(".stage");
const svg = root.querySelector(".land");
const many = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
const g = (x, y, art, rotate = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${rotate})">${art}</g>`;
const rect = (x, y, w, h, fill, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const circle = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
const ellipse = (cx, cy, rx, ry, fill) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const line = (d, stroke, width = 2) =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="none"/>`;
const label = (x, y, size, copy, fill, weight = 800, anchor = "middle") =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${copy}</text>`;
const paint = (id) => "url(#" + id + ")";
const shade = (x, y, w, h) => ellipse(x, y, w, h, paint("shadow"));
const ink = "#10254d",
  blue = "#1444bb",
  gold = "#ffb42d",
  paper = "#fff9e9",
  white = "#fff";
const star = (x, y, size, color = gold) =>
  g(
    x,
    y,
    `<path transform="scale(${size / 20})" d="M0-20Q2-2 17 0Q2 2 0 20Q-2 2-17 0Q-2-2 0-20" fill="${color}"/>`,
  );
const gradients = {
  plaster: ["#ffe4ae", "#ffeccc", "#ecbf8d"],
  floor: ["#d88e56", "#ffce83", "#ffdfa2"],
  seaGlass: ["#66bdba", "#a0dcca", "#579f9e"],
  walnut: ["#ab532c", "#823d29", "#50243a"],
  timber: ["#ffc072", "#e78244", "#bb5031"],
  china: ["#fffefd", "#e7ecf1", "#9bb5c8"],
  indigo: ["#2652b6", "#133992", "#0b2154"],
  azure: ["#509bff", "#205de4", "#0b37a6"],
  ochre: ["#ffdf76", "#ffb020", "#df641e"],
  coral: ["#ff9a60", "#f25833", "#bc3030"],
  foliage: ["#97cd71", "#299778", "#085453"],
  sky: ["#7acfee", "#ffecb0", "#ffb87c"],
  boxFace: ["#ffdc96", "#ffc371", "#e99449"],
  boxSide: ["#db8443", "#af542b"],
  ribbonBlue: ["#4b92f5", "#1856d0", "#0b359f"],
  steel: ["#faffff", "#accade", "#6f8ca6"],
  livery: ["#346ef1", "#1642b0", "#0b246b"],
  tyre: ["#344166", "#0a183d", "#060f25"],
  water: ["#81cfcb", "#58adc2", "#236190"],
  sunset: ["#ffe18c", "#ff924b"],
  glass: ["#153865", "#33577f", "#7896aa"],
  bronze: ["#fca967", "#d6703e", "#b44c2d"],
  fingertip: ["#9f482c", "#fcaf74", "#ed965f"],
  honey: ["#ffd19b", "#f09a60", "#d57346"],
  jacket: ["#4068a3", "#1a3767", "#0d1c44"],
  cuff: ["#fffdf3", "#c3d6eb"],
};
function defs() {
  return `<defs>
  ${Object.entries(gradients)
    .map(
      ([id, colors]) => `<linearGradient id="${id}" x2=".12" y2="1">
    ${colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join("")}
  </linearGradient>`,
    )
    .join("")}
  <radialGradient id="shadow"><stop stop-color="#58253b" stop-opacity=".45"/><stop offset="1" stop-color="#642817" stop-opacity="0"/></radialGradient>
  <radialGradient id="light"><stop stop-color="#fffacd" stop-opacity=".94"/><stop offset="1" stop-color="#fff1a0" stop-opacity="0"/></radialGradient>
  <pattern id="weave" width="8" height="8" patternUnits="userSpaceOnUse">${line("M0 2H8M2 0V8", "#fff5c77a", 1.5)}${circle(4, 4, 1, "#8b422d")}</pattern>
  <pattern id="pinstripe" width="12" height="12" patternUnits="userSpaceOnUse">${rect(0, 0, 4, 12, "#ffffff3a")}</pattern>
  <pattern id="barcode" width="10" height="16" patternUnits="userSpaceOnUse">${rect(0, 0, 2, 16, ink) + rect(4, 0, 4, 16, ink)}</pattern>
  <pattern id="tread" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">${rect(1, 1, 14, 14, "#fff1d333", 3)}</pattern>
  </defs>`;
}
