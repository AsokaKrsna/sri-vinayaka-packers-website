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
const scene = createCanvas(width, height);
const camera = scene.getContext("2d");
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

// The two passes share a focal point. A wider camera sees to the sides
// of the room, a taller one sees more of the floor and sky.
function plate(w, h, path) {
  const image = createCanvas(w, h);
  const pixels = new ImageData(w, h);
  const data = pixels.data;
  return (name) => {
    const rgb = readFileSync("/tmp/" + path + "/" + name + ".ppm").subarray(
      -w * h * 3,
    );
    for (let y = 0, p = 0, j = 0; y < h; y++) {
      const overlap = 255 * ease(0, 60, Math.min(y, h - 1 - y));
      for (let x = 0; x < w; x++, p += 3, j += 4) {
        data[j] = rgb[p];
        data[j + 1] = rgb[p + 1];
        data[j + 2] = rgb[p + 2];
        data[j + 3] =
          path === "render"
            ? overlap * ease(0, 52, Math.min(x, w - x - 1))
            : 255;
      }
    }
    image.getContext("2d").putImageData(pixels, 0, 0);
    return image;
  };
}
const side = plate(1344, 736, "cinema"),
  tall = plate(704, 1408, "upright"),
  detail = plate(1600, 900, "render");

// The opening starts alongside the room. Push into the vase, crane up
// while the walls come down, then follow the last boxes to the truck.
function framing(id) {
  const enter = ease(8, 29, id),
    close = pulse(id, 5, 27, 38, 56);
  const pack = pulse(id, 41, 56, 81, 98),
    drive = pulse(id, 178, 201, 252, 277);
  const bridge = pulse(id, 200, 222, 231, 251);
  const check = pulse(id, 89, 103, 123, 137);
  const sign = pulse(id, 359, 372, 391, 405);
  const load = pulse(id, 120, 143, 162, 185);
  const unpack = wide
    ? pulse(id, 328, 346, 356, 372)
    : pulse(id, 302, 336, 352, 367);
  const shake = ease(394, 414, id),
    finish = ease(409, 429, id);
  let scale = layout(1.025, 1.07, 1.18, 0.91);
  let cx = 0.5,
    cy = layout(0.56, 0.58, 0.56);
  function move(amount, zoom, x, y) {
    scale = mix(scale, zoom, amount);
    cx = mix(cx, x, amount);
    cy = mix(cy, y, amount);
  }
  move(
    1 - enter,
    layout(0.431, 0.66, 0.817, 0.446),
    wide ? 0.692 : 0.5,
    layout(0.55, 0.614, 0.609),
  );
  move(close, layout(1.21, 1.54, 2.17, 1.05), 0.5, 0.52);
  move(
    pack,
    layout(0.563, 0.655, 0.818, 0.441),
    0.5,
    layout(0.552, 0.585, 0.591, 0.553),
  );
  // Show the complete room while the walls fold down, then move in to
  // read the labels. By the close-up the foreground fills the film gate.
  move(
    pulse(id, wide ? 57 : 56, wide ? 73 : 65, 81, 98),
    layout(0.726, 1.06, 1.16, 0.684),
    0.5,
    layout(0.603, 0.626, 0.614, 0.615),
  );
  move(
    load,
    layout(0.735, 0.735, 0.903, 0.64),
    wide ? 0.537 : 0.5,
    layout(0.643, 0.466, 0.468, 0.611),
  );
  move(
    check,
    layout(0.805, 0.835, 1.59, 0.594),
    0.5,
    layout(0.535, 0.5, 0.535),
  );
  move(
    sign,
    layout(0.8, 1.043, 1.8, 0.575),
    wide ? 0.681 : 0.5,
    layout(0.534, 0.571, 0.554),
  );
  move(
    drive,
    layout(1.038, 1.028, 1.033, 0.879) +
      layout(0.17, 0.303, 0.46, 0.146) * bridge,
    0.5,
    layout(0.626, 0.59, 0.558, 0.633) -
      layout(0.044, 0.011, 0.06, 0.029) * bridge,
  );
  move(
    pulse(id, 257, 284, 298, 316),
    layout(0.704, 0.721, 0.9, 0.584),
    0.5,
    layout(0.628, 0.605, 0.616, 0.63),
  );
  // Give the floor its full depth while the truck drives off.
  if (wide)
    move(pulse(id, 299, 315, 327, 346), cinema ? 0.626 : 0.758, 0.5, 0.505);
  move(
    unpack,
    layout(0.436, 0.658, 0.818, 0.464),
    wide ? 0.32 : 0.5,
    layout(0.556, 0.394, 0.466),
  );
  move(shake, layout(0.965, 1.08, 1.427, 0.8), 0.5, 0.537);
  move(
    finish,
    layout(0.704, 0.88, 1.36, 0.652),
    layout(0.695, 0.5, 0.5, 0.712),
    layout(0.558, 0.64, 0.618, 0.56),
  );
  return { w: width * scale, x: cx * width, y: cy * height };
}

// Keep the text on the studio wall and the cast shadows on the floor.
// Respect the geometry of furniture, walls, parcels and people even as
// they pass in front of a line of type. The bridge is a full-frame shot.
function photograph(id, name, { w, x, y }) {
  camera.clearRect(0, 0, width, height);
  // Extend the sides of the portrait plate during the pullback so
  // the corners of the floor are visible beyond its original edges.
  if (wide || w < width) {
    const h = (w * 1.5 * 736) / 1344;
    camera.drawImage(side(name), x - w * 0.75, y - h / 2, w * 1.5, h);
  }
  if (!wide) {
    camera.drawImage(tall(name), x - w * 0.5, y - w * 1.16, w, 2 * w);
  }
  camera.drawImage(detail(name), x - w / 2, y - (w * 9) / 32, w, (w * 9) / 16);
  const exterior = pulse(id, 174, 183, 271, 280);
  if (exterior === 1) return;
  const pixels = camera.getImageData(0, 0, width, height);
  const rgba = pixels.data;
  const map = readFileSync("/tmp/studio-mattes/" + name + ".pgm").subarray(
    -1536 * 1536,
  );
  // The inventory and signature each have their own holdout. As the
  // clipboard arrives, clear the room behind it to make space for type.
  const manifest = pulse(id, 91, 102, 123, 134) + pulse(id, 362, 371, 391, 401);
  const end = ease(405, 422, id);
  const people =
    end > 0
      ? readFileSync("/tmp/studio-mattes/people-" + name + ".pgm").subarray(
          -2048 * 2048,
        )
      : null;
  const px = 1024 / w;
  for (let row = 0, k = 0; row < height; row++) {
    const v = (row + 0.5 - y) * px;
    const line = Math.min(1535, Math.max(0, Math.floor(768 + v))) * 1536;
    const personRow = Math.floor(1024 + v * 2) * 2048;
    for (let col = 0; col < width; col++, k += 4) {
      if (!rgba[k + 3]) continue;
      const u = (col + 0.5 - x) * px;
      const tag = map[line + Math.floor(768 + u)];
      let opacity = 1;
      if (tag !== 255 && tag !== 192) {
        // Retain only contact shadows from the cream plane.
        const shade = clamp((250 - rgba[k]) * 0.017);
        opacity = tag === 64 ? shade : 0;
      }
      if (tag !== 192) opacity *= 1 - manifest;
      if (people) {
        const actor =
          Math.abs(u) < 512 && Math.abs(v) < 512
            ? people[personRow + Math.floor(1024 + u * 2)] / 255
            : 0;
        // A single diagonal sweep passes behind the handshake.
        const sweep = clamp(
          (end * 1.08 - 0.035 - (col / width) * 0.78 - (row / height) * 0.22) *
            width +
            0.5,
        );
        opacity = mix(opacity, actor, sweep);
      }
      rgba[k + 3] *= mix(opacity, 1, exterior);
    }
  }
  camera.putImageData(pixels, 0, 0);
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
    const dolly = ease(9, 26, id);
    const x = wide ? layout(0.125, 0, 0, 0.109) - 0.68 * dolly : 0.5;
    const top =
      layout(0.316, 0.198, 0.225, 0.303) - (wide ? 0.025 : 0.59) * dolly;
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
  }
  // The collapsing wall reveals the promise, then the packed boxes
  // swallow it as the camera comes in to inspect the labels.
  if (id >= 40 && id <= 99) {
    const emerge = ease(42, 58, id),
      out = ease(79, 98, id);
    const top =
      layout(0.16, 0.188, 0.248, 0.161) + 0.5 * (1 - emerge) + 0.45 * out;
    const lines = portrait
      ? ["We pack each item", "as if it were", "our own."]
      : ["We pack each item", "as if it were our own."];
    ctx.save();
    ctx.beginPath();
    ctx.rect(
      0,
      0,
      width,
      height * (layout(0.455, 0.422, 0.494, 0.456) - 0.04 * out),
    );
    ctx.clip();
    headline(
      lines,
      0.5,
      top,
      layout(0.498, 0.615, 0.766, 0.409),
      0.12,
      "center",
      portrait ? [ink, ink, blue] : [ink, blue],
    );
    ctx.restore();
  }
  if (id >= 124 && id <= 183) {
    const arrival = ease(124, 143, id),
      exit = ease(161, 183, id);
    const x = wide
      ? layout(0.118, 0, 0, 0.111) - 0.54 * (1 - arrival) - 0.55 * exit
      : 0.5;
    const y =
      layout(0.195, 0.675, 0.657, 0.17) +
      (wide ? 0.032 : 0.41) * (1 - arrival + exit);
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
  }
  if (id >= 265 && id <= 317) {
    const pass = ease(265, 282, id) - ease(298, 314, id);
    const top = layout(0.178, 0.198, 0.269, 0.177) + 0.32 * (1 - pass);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, height * layout(0.441, 0.415, 0.443, 0.438));
    ctx.clip();
    headline(
      ["all the way", "to your door."],
      0.5,
      top,
      layout(0.338, 0.456, 0.67, 0.274),
      0.114,
      "center",
      [ink, blue],
    );
    ctx.restore();
  }
  // As the van leaves the new home the view pans to the opposite side.
  if (id >= 310 && id <= 373) {
    const lift = wide
      ? pulse(id, 329, 345, 357, 373)
      : pulse(id, 310, 333, 350, 369);
    const y = layout(0.368, 0.691, 0.695) + (wide ? 0.056 : 0.382) * (1 - lift);
    const x = wide ? layout(0.555, 0, 0, 0.559) + 0.521 * (1 - lift) : 0.5;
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
  }
}
// Write each check on the same timeline as the pencil marks on the list.
function processWords(id) {
  const exit = ease(122, 133, id);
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
  const sign = pulse(id, 364, 375, 391, 400);
  if (sign) {
    ctx.save();
    ctx.globalAlpha = sign;
    const x = wide ? 0.129 - 0.085 * (1 - sign) : 0.5;
    const y = wide ? 0.34 : layout(0, 0.209, 0.212) - 0.048 * (1 - sign);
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
  const drive = pulse(id, 182, 192, 262, 272);
  if (drive) roadTitle(id, drive);
}

// The near bridge tower crosses the camera at frame 218. Let its leading
// edge take the first line away and its trailing edge reveal the second.
// Both directions use the same cut, so the wipe reverses with the truck.
function roadTitle(id, drive) {
  const bridge = pulse(id, 200, 222, 231, 251);
  const y = layout(0.16, 0.19, 0.227, 0.14) - 0.052 * (1 - drive);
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
  // Keep both phrases intact if scrolling stops during the crossing.
  const tower = id - 218;
  const hold = ease(0, 5, Math.abs(tower));
  const first = wide
    ? ["Across town or across India,"]
    : ["Across town", "or across India,"];
  const next = wide
    ? ["we keep your goods safe"]
    : ["we keep your", "goods safe"];
  ctx.globalAlpha *= hold;
  headline(
    tower < 0 ? first : next,
    0.5 + Math.sign(tower) * (1 - hold) * 0.08,
    y - bridge * 0.012,
    layout(0.494, 0.56, 0.686, 0.426),
    0.102,
    "center",
    ink,
  );
  ctx.restore();
}

function payoff(end) {
  // One travelling field of gold carries the words into the final shot.
  // The people stay in front and there is no secondary entrance or fade.
  const edge = end * 1.08 - 0.035;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo((width * edge) / 0.78, 0);
  ctx.lineTo((width * (edge - 0.22)) / 0.78, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.clip();
  const gold = ctx.createLinearGradient(0, 0, width, height);
  gold.addColorStop(0, "#ffcf5b");
  gold.addColorStop(1, "#ffaa19");
  ctx.fillStyle = gold;
  ctx.fillRect(0, 0, width, height);
  const x = layout(0.12, 0.5, 0.5, 0.109) - 0.046 * (1 - end);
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
function draw(id) {
  const name = String(id).padStart(4, "0");
  photograph(id, name, framing(id));
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  if (id >= 405) payoff(ease(405, 422, id));
  lettering(id);
  ctx.drawImage(scene, 0, 0);
  foreground(id);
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
