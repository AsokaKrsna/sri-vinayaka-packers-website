// Offline title and camera pass. It produces ordinary RGB frames for ffmpeg,
// so the website never has to composite a video texture on a scroll event.
const { readFileSync, writeFileSync, mkdirSync } = require("node:fs");
const { GlobalFonts, createCanvas, ImageData } = require("@napi-rs/canvas");
GlobalFonts.registerFromPath("../assets/fonts/anton.woff2", "Anton");

const portrait = process.argv[2] === "portrait";
const width = portrait ? 768 : 1440;
const height = portrait ? 1440 : 900;
const output = "/tmp/" + (portrait ? "portrait" : "wide");
mkdirSync(output, { recursive: true });
const paper = "#fff9ea";
const film = createCanvas(width, height);
const ctx = film.getContext("2d");
const room = createCanvas(1600, 900);
const goods = createCanvas(1600, 900);
const base = new ImageData(1600, 900);
const front = new ImageData(1600, 900);
const clamp = (x) => Math.max(0, Math.min(x, 1));
const mix = (a, b, u) => a + (b - a) * u;
const ease = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const pulse = (v, a, b, c, d) => ease(a, b, v) - ease(c, d, v);

// The checklist and the signature fill the intervening close-ups on their
// own. Give each change of scale a lead, then bring in the words behind it.
const titles = [
  [-20, 35, "MOVING DAY", ["MOVING", "DAY"]],
  [40, 96, "PACKED WITH CARE", ["PACKED", "WITH CARE"]],
  [128, 185, "LOADED SAFELY", ["LOADED", "SAFELY"]],
  [186, 274, "CITY TO CITY", ["CITY", "TO CITY"]],
  [280, 365, "SETTLE IN", ["SETTLE", "IN"]],
  [398, 460, "WELCOME HOME", ["WELCOME", "HOME"]],
];

// Invert the x component of the typography ease-out (0.23, 1, 0.32, 1).
function rise(u) {
  if (u <= 0 || u >= 1) return clamp(u);
  let a = 0,
    b = 1;
  for (let i = 0; i < 14; ++i) {
    const t = (a + b) / 2;
    const x = 3 * t * (1 - t) * (0.23 * (1 - t) + 0.32 * t) + t ** 3;
    if (x < u) a = t;
    else b = t;
  }
  return 1 - (1 - (a + b) / 2) ** 3;
}

function lettering(id, close, road) {
  const cue = titles.find(([a, b]) => id >= a && id <= b);
  if (!cue) return;
  const [a, b, name, phone] = cue;
  const lines = portrait ? phone : [name];
  const drift = ease(a, b, id);
  const near = Math.max(close, road);
  const cap =
    height * (portrait ? mix(0.132, 0.106, near) : mix(0.239, 0.167, near));
  const center =
    height *
    (portrait ? 0.301 - 0.064 * drift : 0.253 - 0.056 * drift - 0.053 * near);
  ctx.font = "240px Anton";
  ctx.fillStyle = "#154aca";
  ctx.textBaseline = "alphabetic";
  lines.forEach((text, row) => {
    const maxWidth =
      width * (portrait ? Math.min(0.9, text.length * 0.168 + 0.12) : 0.854);
    const size =
      (maxWidth * (0.977 + 0.044 * drift)) / ctx.measureText(text).width;
    const top =
      center - cap * 0.5 + (row - (lines.length - 1) / 2) * cap * 1.096;
    ctx.save();
    let x = (width - size * ctx.measureText(text).width) / 2;
    for (const [n, word] of text.split(" ").entries()) {
      const delay = (row + n) * 2;
      const enter = rise((id - a - delay) / 15);
      const exit = 1 - rise((b - id - delay) / 12);
      ctx.save();
      ctx.globalAlpha = enter * (1 - exit);
      ctx.translate(x, top + cap * (1 + 0.7 * (1 - enter) - 0.28 * exit));
      ctx.scale(size, cap / ctx.measureText("H").actualBoundingBoxAscent);
      ctx.fillText(word, 0, 0);
      ctx.restore();
      x += size * ctx.measureText(word + " ").width;
    }
    ctx.restore();
  });
}

// The matte comes from a second ray cast through the same 3D scene.
// Keep all the cast shadows underneath the type and the subject above it.
function layers(name, fill, road, verify, end, w, h, cy) {
  const rgb = readFileSync("/tmp/render/" + name + ".ppm").subarray(16);
  const mask = readFileSync("/tmp/mattes/" + name + ".pgm").subarray(15);
  const xEdge = new Float32Array(1600);
  const side = ease(0.965, 1.05, w / width);
  for (let x = 0; x < 1600; x++)
    xEdge[x] = mix(ease(0, 142, Math.min(x, 1599 - x)), 1, side);
  const margin = h * 0.5 - Math.max(cy, height - cy);
  const cover = road * ease(-0.03, 0.03, margin / height);
  const bg = base.data,
    fg = front.data;
  for (let y = 0, j = 0, p = 0; y < 900; y++) {
    const yEdge = mix(ease(0, 118, Math.min(y, 899 - y)), 1, cover);
    const crop = mix(ease(0, 75, Math.min(y, 899 - y)), 1, cover);
    const f = ((y / 900 - 0.5) * h + cy) / height;
    const floor =
      (1 - ease(0.72, 0.824, f) * end) * (1 - ease(0.865, 1, f) * (1 - road));
    const my = (y + 0.5) * 0.6 - 0.5;
    const iy = Math.max(0, Math.min(538, Math.floor(my)));
    const dy = clamp(my - iy);
    for (let x = 0; x < 1600; x++, j += 4, p += 3) {
      const mx = (x + 0.5) * 0.6 - 0.5;
      const ix = Math.max(0, Math.min(958, Math.floor(mx)));
      const dx = clamp(mx - ix);
      const k = iy * 960 + ix;
      const alpha = mix(
        mix(mask[k], mask[k + 1], dx),
        mix(mask[k + 960], mask[k + 961], dx),
        dy,
      );
      bg[j] = fg[j] = rgb[p];
      bg[j + 1] = fg[j + 1] = rgb[p + 1];
      bg[j + 2] = fg[j + 2] = rgb[p + 2];
      const contact =
        ease(43, 79, alpha) * (1 - ease(90, 127, alpha)) * (1 - verify);
      bg[j + 3] =
        255 * floor * yEdge * xEdge[x] * Math.max(fill, contact * 0.31);
      fg[j + 3] =
        255 * ease(95, 230, alpha) * crop * Math.min(1, xEdge[x] * 3) * floor;
    }
  }
  room.getContext("2d").putImageData(base, 0, 0);
  goods.getContext("2d").putImageData(front, 0, 0);
}

function draw(id) {
  const name = String(id).padStart(4, "0");
  const t = id / 36;
  const close = pulse(t, 0.13, 0.76, 1.04, 1.54);
  const home = 1 - ease(0.18, 1.65, t) + pulse(t, 8.8, 9.67, 9.85, 10.28);
  const road = pulse(t, 5.03, 5.52, 7.08, 7.59);
  const aerial = pulse(t, 5.55, 6.15, 6.39, 6.95);
  const end = ease(11.04, 11.54, t);
  const verify =
    pulse(t, 2.49, 2.87, 3.43, 3.79) + pulse(t, 9.96, 10.28, 10.88, 11.25);
  const packing = pulse(t, 1.55, 2.03, 2.35, 2.65);
  const load = pulse(t, 3.7, 4, 4.62, 4.98) + pulse(t, 7.65, 7.94, 8.6, 8.98);
  let scale =
    (portrait ? 1.085 : 0.85) *
    (1 + (portrait ? -0.07 : 0.058) * load + 0.032 * Math.sin(t * 3.4));
  scale = mix(scale, portrait ? 1.36 : 0.94, packing);
  scale = mix(scale, portrait ? 1.87 : 0.92, verify);
  scale = mix(scale, portrait ? 1.92 : 1.22, close);
  scale = mix(
    scale,
    portrait ? 1.34 + 0.55 * aerial : 1.09 + 0.22 * aerial,
    road,
  );
  scale = mix(scale, portrait ? 1.48 : 0.861, end);
  const w = scale * width,
    h = (w * 9) / 16;
  const y =
    height *
    (portrait
      ? 0.57 - 0.04 * verify
      : 0.55 + 0.042 * road - 0.08 * aerial - 0.056 * verify);
  const rect = [(width - w) / 2, y - h / 2, w, h];
  const fill = Math.max(close, road, home * 0.77, verify * 0.15);
  layers(name, fill, road, verify, end, w, h, y);

  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  if (road) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#c2defc");
    sky.addColorStop(0.45, "#d1e6fc");
    sky.addColorStop(0.81, paper);
    ctx.globalAlpha = road;
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.globalAlpha = 0.13 * (1 - fill) * (1 - verify) * (1 - end);
  ctx.save();
  ctx.translate(width / 2, y + h * 0.325);
  ctx.scale(w * 0.49, h * 0.114);
  const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  shadow.addColorStop(0, "#432812");
  shadow.addColorStop(1, "rgba(67,40,18,0)");
  ctx.fillStyle = shadow;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.drawImage(room, ...rect);
  lettering(id, close, road);
  ctx.drawImage(goods, ...rect);
  if (process.argv.length > 3) {
    writeFileSync(
      output + "/" + name + ".jpg",
      film.toBuffer("image/jpeg", 94),
    );
  } else {
    writeFileSync(output + "/" + name + ".rgba", film.data());
  }
}

if (process.argv.length > 3) process.argv.slice(3).map(Number).forEach(draw);
else for (let n = 0; n <= 432; n++) draw(n);
