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
  const verify = pulse(id, 89, 103, 123, 137) + pulse(id, 359, 370, 392, 405);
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
    layout(0.62, 1.04, 1.42, 0.57),
    wide ? 0.789 : 0.5,
    layout(0.55, 0.709, 0.675),
  );
  move(close, layout(1.21, 1.54, 2.17, 1.05), 0.5, 0.52);
  move(
    pack,
    layout(1, 1.038, 1.54, 0.85),
    0.5,
    layout(0.684, 0.66, 0.618, 0.697),
  );
  move(
    load,
    layout(0.915, 1.03, 1.095, 0.863),
    wide ? 0.562 : 0.5,
    layout(0.654, 0.488, 0.492, 0.695),
  );
  move(verify, layout(1, 1.38, 2.08, 0.736), 0.5, 0.501);
  move(
    drive,
    layout(1.15, 1.14, 1.25, 0.916) + layout(0.18, 0.34, 0.54, 0.148) * bridge,
    0.5,
    0.56 - 0.067 * bridge,
  );
  move(
    pulse(id, 257, 284, 298, 316),
    layout(0.944, 1.015, 1.28, 0.767),
    0.5,
    layout(0.671, 0.65, 0.616, 0.711),
  );
  move(
    unpack,
    layout(0.662, 0.952, 1.375, 0.607),
    wide ? 0.234 : 0.5,
    layout(0.556, 0.382, 0.445),
  );
  move(shake, layout(1.083, 1.26, 1.64, 0.82), 0.5, 0.537);
  move(
    finish,
    layout(0.765, 0.94, 1.604, 0.725),
    layout(0.683, 0.5, 0.5, 0.741),
    layout(0.561, 0.646, 0.622, 0.568),
  );
  return { w: width * scale, x: cx * width, y: cy * height };
}

// Keep the text on the studio wall and the cast shadows on the floor.
// Respect the geometry of furniture, walls, parcels and people even as
// they pass in front of a line of type. The bridge is a full-frame shot.
function photograph(id, name, { w, x, y }) {
  camera.clearRect(0, 0, width, height);
  if (wide) {
    const h = (w * 1.5 * 736) / 1344;
    camera.drawImage(side(name), x - w * 0.75, y - h / 2, w * 1.5, h);
  } else {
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
      if (tag !== 255) {
        // Retain only contact shadows from the cream plane.
        const shade = clamp((250 - rgba[k]) * 0.017);
        opacity = tag === 64 ? shade : 0;
      }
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
    const x = wide ? layout(0.125, 0, 0, 0.093) - 0.68 * dolly : 0.5;
    const top =
      layout(0.316, 0.198, 0.225, 0.303) - (wide ? 0.025 : 0.59) * dolly;
    const em = headline(
      ["Your goods are in", "good hands."],
      x,
      top,
      layout(0.366, 0.631, 0.792, 0.389),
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
      layout(0.226, 0.204, 0.248, 0.203) + 0.5 * (1 - emerge) + 0.45 * out;
    const lines = portrait
      ? ["We wrap", "fragile items", "one by one."]
      : ["We wrap fragile items", "one by one."];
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
      layout(0.587, 0.615, 0.766, 0.485),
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
      layout(0.252, 0.69, 0.672, 0.218) +
      (wide ? 0.032 : 0.41) * (1 - arrival + exit);
    const lines = wide
      ? ["We check", "every item", "before loading."]
      : ["We check every", "item before loading."];
    headline(
      lines,
      x,
      y,
      layout(0.337, 0.64, 0.795, 0.314),
      0.113,
      align,
      wide ? [ink, blue, ink] : ink,
    );
  }
  if (id >= 265 && id <= 317) {
    const pass = ease(265, 282, id) - ease(298, 314, id);
    const top = layout(0.203, 0.198, 0.269, 0.193) + 0.32 * (1 - pass);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, height * layout(0.441, 0.415, 0.443, 0.438));
    ctx.clip();
    headline(
      ["We deliver locally", "and across India."],
      0.5,
      top,
      layout(0.481, 0.616, 0.777, 0.414),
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
    const x = wide ? layout(0.551, 0, 0, 0.548) + 0.521 * (1 - lift) : 0.5;
    const lines = wide
      ? ["We unpack so", "you can settle", "in sooner."]
      : ["We unpack so you", "can settle in sooner."];
    headline(
      lines,
      x,
      y,
      layout(0.331, 0.607, 0.766, 0.348),
      0.114,
      align,
      wide ? [ink, ink, blue] : [ink, blue],
    );
  }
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
