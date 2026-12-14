// Offline art direction. All movements are sampled on the same timeline
// as the camera so that changing scroll direction retraces the shot.
const { readFileSync, writeFileSync, mkdirSync } = require("node:fs");
const { GlobalFonts, createCanvas, ImageData } = require("@napi-rs/canvas");
GlobalFonts.registerFromPath(
  "../assets/fonts/bricolage-grotesque.woff2",
  "Bricolage",
);
GlobalFonts.registerFromPath("../assets/fonts/dm-sans.woff2", "DM");

const variant = process.argv[2];
const [width, height] = {
  wide: [2112, 1320],
  cinema: [2240, 1008],
  square: [1440, 1440],
  portrait: [1080, 2160],
}[variant];
const portrait = variant === "portrait";
const cinema = variant === "cinema";
const wide = variant === "wide" || cinema;
const output = "/tmp/" + variant;
mkdirSync(output, { recursive: true });
const film = createCanvas(width, height);
const ctx = film.getContext("2d");
const clamp = (x) => Math.max(0, Math.min(x, 1));
const mix = (a, b, u) => a + (b - a) * u;
const ease = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const pulse = (v, a, b, c, d) => ease(a, b, v) - ease(c, d, v);
const layout = (landscape, tablet, phone, panorama = landscape) =>
  cinema ? panorama : wide ? landscape : portrait ? phone : tablet;
const ink = "#111727",
  blue = "#154aca",
  paper = "#fff9ea";

// Every cut uses the same 3D projection. Anchor the optical centre in
// the layout and scale uniformly, with enough sky and road for phones.
const plates = new Map();
function expose(file, scale, cx, cy, opacity) {
  if (opacity <= 0) return;
  const data = readFileSync("/tmp/story/" + file + ".rgba");
  const start = data.indexOf(10) + 1;
  const [w, h, density, horizon] = data
    .toString("ascii", 0, start)
    .split(" ")
    .map(Number);
  const key = w + "x" + h;
  if (!plates.has(key)) plates.set(key, createCanvas(w, h));
  const image = plates.get(key);
  const rgba = new Uint8ClampedArray(
    data.buffer,
    data.byteOffset + start,
    w * h * 4,
  );
  image.getContext("2d").putImageData(new ImageData(rgba, w, h), 0, 0);
  const k = (width * scale) / density;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    image,
    cx * width - w * 0.5 * k,
    cy * height - horizon * h * k,
    w * k,
    h * k,
  );
  ctx.restore();
}

function composite(id, name) {
  // The two inventory shots cover the change of sets. Keep the room in
  // focus as the parcels lift, then hold the truck while the city passes.
  const scene = 1 - pulse(id, 88, 99, 125, 136) - pulse(id, 358, 368, 394, 404);
  if (id < 121) {
    const pack = ease(10, 65, id);
    expose(
      name,
      mix(
        layout(0.445, 0.66, 0.82, 0.431),
        layout(0.626, 0.691, 0.886, 0.503),
        pack,
      ),
      mix(layout(0.692, 0.5, 0.5), 0.5, pack),
      mix(layout(0.55, 0.656, 0.609), layout(0.633, 0.61, 0.595, 0.639), pack),
      scene,
    );
  } else if (id < 390) {
    const road = pulse(id, 151, 189, 256, 296),
      arrive = ease(240, 285, id),
      unpack = ease(301, 347, id);
    const size = mix(
      layout(0.765, 0.766, 0.922, 0.722),
      layout(0.874, 0.89, 1.08, 0.75),
      road,
    );
    const y = mix(
      layout(0.65, 0.46, 0.468, 0.65),
      layout(0.63, 0.61, 0.61, 0.63),
      arrive,
    );
    expose(
      name,
      mix(size, layout(0.454, 0.645, 0.826, 0.45), unpack),
      mix(0.5, layout(0.31, 0.5, 0.5), unpack),
      mix(
        mix(y, layout(0.585, 0.596, 0.56, 0.574), road),
        layout(0.54, 0.415, 0.46, 0.54),
        unpack,
      ),
      scene,
    );
  } else {
    expose(
      name,
      layout(0.815, 1.04, 1.43, 0.74),
      layout(0.693, 0.5, 0.5, 0.694),
      layout(0.593, 0.66, 0.63, 0.564),
      scene,
    );
  }
  const check = pulse(id, 91, 102, 122, 133);
  const sign = pulse(id, 361, 372, 390, 400);
  if (check)
    expose(
      "list-" + name,
      layout(0.805, 0.835, 1.59, 0.594),
      0.5,
      layout(0.535, 0.5, 0.535) + 0.025 * (1 - check),
      check,
    );
  if (sign)
    expose(
      "list-" + name,
      layout(0.8, 1.043, 1.57, 0.575),
      layout(0.681, 0.5, 0.5),
      layout(0.534, 0.571, 0.554) + 0.025 * (1 - sign),
      sign,
    );
}

// Set a whole line in the same face as the homepage. An entire phrase
// shares one point size. No horizontal stretching or word-by-word fades.
function headline(
  lines,
  anchor,
  top,
  measure,
  size,
  align = "center",
  color = blue,
) {
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.font = "800 160px Bricolage";
  ctx.letterSpacing = "-6px";
  const longest = Math.max(...lines.map((line) => ctx.measureText(line).width));
  const em = Math.min(size * width, (measure * width * 160) / longest);
  ctx.save();
  ctx.translate(anchor * width, top * height);
  ctx.scale(em / 160, em / 160);
  lines.forEach((line, i) => {
    ctx.fillStyle = Array.isArray(color) ? color[i] : color;
    ctx.fillText(line, 0, 118 + 156 * i);
  });
  ctx.restore();
  return em;
}
// The same two pen strokes as the underline on “Moving made easy”.
function underline(x, y, length, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(length / 250, length / 250);
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(6, 18);
  ctx.quadraticCurveTo(112, -2, 244, 12);
  ctx.moveTo(75, 24);
  ctx.quadraticCurveTo(141, 15, 226, 23);
  ctx.stroke();
  ctx.restore();
}
function lettering(id) {
  const align = wide ? "left" : "center";
  if (id < 26) {
    const fade = ease(11, 26, id);
    ctx.save();
    ctx.globalAlpha = 1 - fade;
    const x = layout(0.125, 0.5, 0.5, 0.109);
    const top = layout(0.316, 0.198, 0.225, 0.303) - 0.013 * fade;
    const em = headline(
      ["Your goods are in", "good hands."],
      x,
      top,
      layout(0.352, 0.631, 0.792, 0.352),
      0.14,
      align,
      [ink, blue],
    );
    const baseline = top * height + em * 1.72;
    underline(
      x * width + em * (wide ? 2.405 : -0.027),
      baseline + em * 0.028,
      em * 2.85,
      "#ffb22b",
    );
    ctx.textAlign = align;
    const small = layout(0.021, 0.029, 0.045) * width;
    ctx.font = "600 " + small + "px DM";
    ctx.letterSpacing = "-0.35px";
    ctx.fillStyle = ink;
    const y = baseline + em * 0.32 + 1.26 * small;
    ctx.fillText("18+ years of experience.", x * width, y);
    ctx.fillText("3,000+ customers served.", x * width, y + small * 1.32);
    ctx.restore();
  }
  if (id >= 27 && id <= 96) {
    const show = pulse(id, 27, 42, 80, 92);
    const top = layout(0.16, 0.188, 0.248, 0.147) + 0.015 * (1 - show);
    const lines = portrait
      ? ["We pack each item", "as if it were", "our own."]
      : ["We pack each item", "as if it were our own."];
    ctx.save();
    ctx.globalAlpha = show;
    headline(
      lines,
      0.5,
      top,
      layout(0.498, 0.615, 0.766, 0.374),
      0.12,
      "center",
      portrait ? [ink, ink, blue] : [ink, blue],
    );
    ctx.restore();
  }
  if (id >= 128 && id <= 181) {
    const show = pulse(id, 128, 142, 167, 181);
    ctx.save();
    ctx.globalAlpha = show;
    const x = layout(0.118, 0.5, 0.5, 0.111);
    const y = layout(0.181, 0.675, 0.657, 0.17) + 0.015 * (1 - show);
    const lines = wide
      ? ["Then we do", "the heavy", "lifting."]
      : ["Then we do", "the heavy lifting."];
    headline(
      lines,
      x,
      y,
      layout(0.31, 0.645, 0.801, 0.261),
      0.113,
      align,
      wide ? [ink, blue, blue] : [ink, blue],
    );
    ctx.restore();
  }
  if (id >= 265 && id <= 317) {
    const show = pulse(id, 265, 279, 300, 317);
    const top = layout(0.168, 0.198, 0.269, 0.151) + 0.015 * (1 - show);
    ctx.save();
    ctx.globalAlpha = show;
    headline(
      ["all the way", "to your door."],
      0.5,
      top,
      layout(0.338, 0.456, 0.67, 0.249),
      0.114,
      "center",
      [ink, blue],
    );
    ctx.restore();
  }
  // As the van leaves the new home the view pans to the opposite side.
  if (id >= 310 && id <= 373) {
    const lift = pulse(id, wide ? 326 : 319, 338, 352, 364);
    ctx.save();
    ctx.globalAlpha = lift;
    const y = layout(0.368, 0.691, 0.695) + 0.015 * (1 - lift);
    const x = layout(0.555, 0.5, 0.5, 0.559);
    const lines = wide
      ? ["We unpack", "and set up", "each room."]
      : ["We unpack and", "set up each room."];
    headline(
      lines,
      x,
      y,
      layout(0.277, 0.607, 0.766, 0.252),
      0.114,
      align,
      wide ? [ink, ink, blue] : [ink, blue],
    );
    ctx.restore();
  }
}
// Write each check on the same timeline as the pencil marks on the list.
function processWords(id) {
  const exit = ease(120, 129, id);
  ["Listed", "Checked", "Verified", "Sealed"].forEach((word, index) => {
    const start = 96 + index * 3;
    const reveal = ease(start, start + 7, id) * (1 - exit);
    if (reveal <= 0) return;
    const column = wide ? Math.floor(index / 2) : index % 2;
    const row = wide ? index % 2 : Math.floor(index / 2);
    const size = layout(0.037, 0.046, 0.066, 0.039);
    const x =
      (column
        ? layout(0.705, 0.543, 0.538, 0.678)
        : layout(0.121, 0.192, 0.129, 0.129)) * width;
    const y =
      (wide
        ? 0.429 + row * 0.132
        : (portrait ? 0.231 : 0.21) + row * (portrait ? 0.568 : 0.55)) * height;
    const em = size * width;
    ctx.save();
    ctx.globalAlpha = reveal;
    ctx.translate(x, y + (1 - reveal) * em * 0.4);
    ctx.strokeStyle = "#008349";
    ctx.lineWidth = 0.114 * em;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0.39 * em);
    const inked = ease(start + 2, start + 9, id);
    ctx.lineTo(
      0.19 * em * clamp(inked * 3),
      (0.39 + 0.19 * clamp(inked * 3)) * em,
    );
    if (inked > 1 / 3) {
      const t = (inked - 1 / 3) * 1.5;
      ctx.lineTo((0.19 + 0.45 * t) * em, (0.58 - 0.515 * t) * em);
    }
    ctx.stroke();
    headline([word], size * 0.92, 0, size * 4.15, size, "left", ink);
    ctx.restore();
  });
}
function foreground(id) {
  if (id >= 96 && id < 133) processWords(id);
  const sign = pulse(id, 365, 375, 388, 396);
  if (sign) {
    ctx.save();
    ctx.globalAlpha = sign;
    const x = wide ? 0.129 : 0.5;
    const y = wide ? 0.34 : layout(0, 0.209, 0.212) - 0.015 * (1 - sign);
    headline(
      wide
        ? ["We check", "the list", "together."]
        : portrait
          ? ["We check the list", "together."]
          : ["We check the list together."],
      x,
      y,
      layout(0.296, 0.643, 0.76, 0.253),
      0.115,
      wide ? "left" : "center",
      wide ? [ink, ink, blue] : portrait ? [ink, blue] : blue,
    );
    ctx.restore();
  }
  const drive = pulse(id, 178, 191, 258, 270);
  if (drive) roadTitle(id, drive);
}

function roadTitle(id, drive) {
  const y = layout(0.16, 0.19, 0.227, 0.14);
  ctx.save();
  ctx.globalAlpha = drive;
  // Extend the morning haze into the skyline behind passing street lamps.
  const sky = ctx.createLinearGradient(
    0,
    0,
    0,
    height * layout(0.31, 0.38, 0.365, 0.29),
  );
  sky.addColorStop(0, "rgba(255,252,242,0.64)");
  sky.addColorStop(0.55, "rgba(255,252,242,0.5)");
  sky.addColorStop(1, "rgba(255,252,242,0)");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  const change = id - 222;
  const hold = ease(0, 7, Math.abs(change));
  const first = wide
    ? ["Across town or across India,"]
    : ["Across town", "or across India,"];
  const next = wide
    ? ["we keep your goods safe"]
    : ["we keep your", "goods safe"];
  ctx.globalAlpha *= hold;
  headline(
    change < 0 ? first : next,
    0.5,
    y + Math.sign(change) * (1 - hold) * 0.012,
    layout(0.494, 0.56, 0.686, 0.426),
    0.102,
    "center",
    ink,
  );
  ctx.restore();
}

function payoff(id) {
  // Warm the background in place, leaving the handshake unobstructed.
  ctx.save();
  ctx.globalAlpha = ease(397, 422, id);
  const gold = ctx.createLinearGradient(0, 0, width, height);
  gold.addColorStop(0, "#ffcf5b");
  gold.addColorStop(1, "#ffaa19");
  ctx.fillStyle = gold;
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = ease(403, 418, id);
  const x = layout(0.12, 0.5, 0.5, 0.109);
  const y = layout(0.262, 0.179, 0.226, 0.254);
  const em = headline(
    ["More time", "for you."],
    x,
    y,
    layout(0.329, 0.472, 0.63, 0.316),
    0.157,
    wide ? "left" : "center",
    ink,
  );
  const baseline = height * y + em * 1.72;
  const size = layout(0.0245, 0.036, 0.057) * width;
  ctx.font = "600 " + size + "px DM";
  ctx.letterSpacing = "-0.7px";
  ctx.fillStyle = ink;
  ctx.fillText("Less to worry about.", x * width, baseline + em * 0.18 + size);
  ctx.restore();
}
// Leave clear space for the quote link below the joined hands on
// narrower screens. A shallow arc follows the colour of the backdrop.
function landing(id) {
  if (wide || id < 394) return;
  const end = ease(397, 422, id);
  const y = portrait ? 0.757 : 0.811;
  ctx.save();
  const fill = ctx.createLinearGradient(0, 0, width, height);
  fill.addColorStop(0, "#ffdf87");
  fill.addColorStop(1, "#ffcb54");
  ctx.beginPath();
  ctx.moveTo(0, height * (y - 0.055));
  ctx.quadraticCurveTo(
    0.5 * width,
    height * (y + 0.055),
    width,
    height * (y - 0.055),
  );
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.globalAlpha = end;
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}
function draw(id) {
  const name = String(id).padStart(4, "0");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  if (id >= 397) payoff(id);
  lettering(id);
  composite(id, name);
  foreground(id);
  landing(id);
  if (process.argv.length > 3)
    writeFileSync(
      output + "/" + name + ".jpg",
      film.toBuffer("image/jpeg", 94),
    );
  else writeFileSync(output + "/" + name + ".rgba", film.data());
}
if (process.argv.length > 3) process.argv.slice(3).map(Number).forEach(draw);
else
  for (let i = 0; i <= 432; i++) {
    draw(i);
    if (i % 36 === 0) console.log(variant, i);
  }
