// Offline title and camera pass. It produces ordinary RGB frames for ffmpeg,
// so the website never has to composite a video texture on a scroll event.
const { readFileSync, writeFileSync, mkdirSync } = require("node:fs");
const { GlobalFonts, createCanvas, ImageData } = require("@napi-rs/canvas");
GlobalFonts.registerFromPath("../assets/fonts/anton.woff2", "Anton");

const variant = process.argv[2];
const [width, height] = {
  wide: [1440, 900],
  cinema: [1440, 648],
  square: [960, 960],
  portrait: [704, 1408],
}[variant];
const portrait = variant === "portrait";
const cinema = variant === "cinema";
const wide = variant === "wide" || cinema;
const output = "/tmp/" + variant;
mkdirSync(output, { recursive: true });
const film = createCanvas(width, height);
const ctx = film.getContext("2d");
const gate = cinema ? createCanvas(1344, 736) : createCanvas(704, 1408);
const extra = new ImageData(gate.width, gate.height);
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
  const lines = wide ? [name] : phone;
  const drift = ease(a, b, id);
  const near = Math.max(close, road, ease(398, 413, id) * (wide ? 0.91 : 0.64));
  const cap =
    height *
    (wide
      ? mix(0.187, 0.142, near)
      : portrait
        ? mix(0.122, 0.098, near)
        : mix(0.126, 0.092, near));
  const center =
    height *
      (wide
        ? 0.227 - 0.035 * drift - 0.014 * near
        : portrait
          ? 0.312 - 0.046 * drift
          : 0.266 - 0.034 * drift) -
    height * ease(398, 413, id) * (wide ? 0.015 : 0.008);
  // Lift the light behind the type, leaving the foreground in full colour.
  const light = ctx.createLinearGradient(0, 0, 0, center + cap * 1.7);
  const tint = [255 - 43 * road, 249 - 17 * road, 234 + 19 * road]
    .map(Math.round)
    .join(",");
  light.addColorStop(0, "rgba(" + tint + ",0.95)");
  light.addColorStop(0.5, "rgba(" + tint + ",0.84)");
  light.addColorStop(1, "rgba(" + tint + ",0)");
  ctx.save();
  ctx.globalAlpha = ease(a, a + 9, id) * ease(b, b - 9, id);
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
  ctx.font = "240px Anton";
  ctx.fillStyle = "#154aca";
  ctx.textBaseline = "alphabetic";
  lines.forEach((text, row) => {
    const maxWidth =
      width *
      (wide
        ? 0.735
        : Math.min(portrait ? 0.79 : 0.642, text.length * 0.135 + 0.08));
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

// The two renders share an optical axis and a point of focus. Expose extra
// floor, sky or side scenery from the larger gate. Blend the high-resolution
// centre of the same shot over it, then use the ray-cast matte for the titles.
function layers(name) {
  const path = cinema ? "/tmp/cinema/" : "/tmp/upright/";
  const scenery = readFileSync(path + name + ".ppm").subarray(
    -gate.width * gate.height * 3,
  );
  const pixels = extra.data;
  for (let i = 0, j = 0; i < scenery.length; i += 3, j += 4) {
    pixels[j] = scenery[i];
    pixels[j + 1] = scenery[i + 1];
    pixels[j + 2] = scenery[i + 2];
    pixels[j + 3] = 255;
  }
  gate.getContext("2d").putImageData(extra, 0, 0);
  const rgb = readFileSync("/tmp/render/" + name + ".ppm").subarray(
    -1600 * 900 * 3,
  );
  const mask = readFileSync("/tmp/mattes/" + name + ".pgm").subarray(
    -960 * 540,
  );
  const bg = base.data,
    fg = front.data;
  const sides = new Float32Array(1600);
  for (let x = 0; x < 1600; x++)
    sides[x] = cinema ? ease(0, 68, Math.min(x, 1599 - x)) : 1;
  for (let y = 0, j = 0, p = 0; y < 900; y++) {
    const overlap = 255 * ease(0, 64, Math.min(y, 899 - y));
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
      bg[j + 3] = overlap * sides[x];
      fg[j + 3] = bg[j + 3] * ease(95, 230, alpha);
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
  const zoom = (desktop, tablet, phone) =>
    wide ? desktop : portrait ? phone : tablet;
  let scale = zoom(1.03, 1.1, 1.25) + 0.024 * Math.sin(t * 3.4);
  scale = mix(scale, zoom(1.23, 1.34, 1.71), home);
  scale = mix(scale, zoom(1.11, 1.25, 1.48), packing);
  scale = mix(scale, zoom(1.01, 1.04, 1.12), load);
  scale = mix(scale, zoom(1, 1.41, 2.11), verify);
  scale = mix(scale, zoom(1.27, 1.75, 2.35), close);
  scale = mix(
    scale,
    zoom(1.14, 1.19, 1.32) + zoom(0.22, 0.37, 0.59) * aerial,
    road,
  );
  scale = mix(scale, zoom(1.018, 1.122, 1.41), end);
  if (cinema) {
    scale = mix(scale * 0.9, 0.679, verify);
    scale = mix(scale, 0.733, end);
    scale = mix(scale, 0.84 + 0.15 * aerial, road);
  }
  const w = scale * width;
  const cy =
    height *
    (zoom(cinema ? 0.564 : 0.57, 0.6, 0.58) -
      zoom(cinema ? 0.067 : 0.073, 0.1, 0.08) * verify +
      zoom(0.054, 0.008, -0.015) * end +
      zoom(cinema ? 0.055 : 0.03, 0.01, 0.01) * road -
      zoom(0.09, 0.04, 0.01) * aerial);
  const left = (width - w) / 2;
  const rect = [left, cy - (w * 9) / 32, w, (w * 9) / 16];

  layers(name);
  if (cinema) {
    const h = (w * 1.5 * gate.height) / gate.width;
    ctx.drawImage(gate, left - w / 4, cy - h / 2, 1.5 * w, h);
  } else {
    ctx.drawImage(gate, left, cy - w * 1.16, w, w * 2);
  }
  ctx.drawImage(room, ...rect);
  lettering(id, close, road);
  // Keep the wall art behind the type as the rooms come into view.
  if (id > 35 && titles.some(([a, b]) => id >= a && id <= b)) {
    ctx.globalAlpha = 1 - pulse(t, 8.75, 9.2, 10.4, 10.9);
    ctx.drawImage(goods, ...rect);
    ctx.globalAlpha = 1;
  }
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
else
  for (let n = 0; n <= 432; n++) {
    draw(n);
    if (n % 36 === 0) console.log(variant, n);
  }
