// Rebuild the self-contained first paint after updating the brand artwork.
// Run with node studio/brand.cjs from the project root.
const { execFileSync } = require("node:child_process");
const { readFileSync, writeFileSync } = require("node:fs");

const mascot = execFileSync("magick", [
  "assets/img/box.webp", "-strip", "-resize", "420x", "-quality", "84", "webp:-",
]);
const logo = readFileSync("assets/img/vinayaka.svg");
let html = readFileSync("index.html", "utf8");
function embed(name, type, bytes) {
  const tag = new RegExp('(<img\\s+class="' + name + '"\\s+src=")[^"]+');
  if (!tag.test(html)) throw Error("Missing " + name);
  html = html.replace(tag, "$1data:image/" + type + ";base64," + bytes.toString("base64"));
}
embed("loader-mascot", "webp", mascot);
embed("logo", "svg+xml", logo);
writeFileSync("index.html", html);
