function coconut(x, y, s) {
  const frond = path("M0 0Q72-58 121 18L98 4L92-7L94 1L73-3L62-15L61-4Q19-9 0 0", "#10575a");
  return g(
    x,
    y,
    `<g transform="scale(${s})">${path("M-14 0Q38-116 6-205Q59-113 9 0", "#1c5551")}
   ${g(6, -202, many(5, (i) => g(0, 0, frond, i * 45 - 40)) + g(0, 0, frond, 196) + g(0, 0, frond, 220))}</g>`,
  );
}
// Reuse a single building, temple and span. Lane markings and ripples
// are single paths, so scrolling only changes a handful of transforms.
function cityDetails() {
  const building =
    rect(0, 0, 103, 160, "#687498") +
    rect(0, 0, 22, 160, "#505e85") +
    rect(15, -11, 46, 11, "#687498") +
    many(4, (j) => rect(38, 15 + j * 20, 44, 7, j % 2 ? "#ffcb85" : "#aab2bc"));
  const temple =
    many(
      4,
      (j) =>
        rect(-64 + j * 11, 50 - j * 22, 128 - j * 22, 25, "#365375", 3) +
        rect(-72 + j * 11, 69 - j * 22, 144 - j * 22, 6, "#42657b"),
    ) +
    rect(-10, -36, 20, 21, "#365375", 9) +
    circle(0, -41, 5, "#365375");
  const span =
    path("M0 183H292V360H259V290Q252 219 146 219T33 290V360H0Z", "#263a63") +
    line("M30 287Q49 210 146 210Q250 210 260 287", "#475678", 9) +
    rect(-37, 278, 75, 104, "#425270", 6) +
    rect(-24, 284, 12, 86, "#6e7991", 3) +
    line("M0 160V118H292M62 118V160M125 118V160M185 118V160M247 118V160", "#344667", 7) +
    rect(-9, 99, 18, 70, "#254368") +
    rect(-14, 99, 28, 10, gold, 2);
  return `<defs>
    <g id="city-building">${building}</g>
    <g id="temple">${temple}</g>
    <g id="span">${span}</g>
  </defs>`;
}
function use(id, x, y) {
  return `<use href="#${id}" x="${x}" y="${y}"/>`;
}
function riverside() {
  return `${cityDetails()}<g id="route">
    <g id="sun">
      ${circle(0, 0, 234, paint("light")) + circle(0, 0, 118, "#fff2a88c") + circle(0, 0, 100, "#fff9d8")}
      ${line("M-170-59q17-6 26 9 9-14 24-12M-102-99q14-4 21 8 6-12 20-11M-162-88q9-5 15 4 7-12 16-9", "#75455e", 4)}
    </g>
    <g id="clouds">${many(9, (i) =>
      g(
        -1660 + 420 * i,
        -152 - 66 * Math.sin(i * 5),
        path("M-113 0Q-90-20-67-16Q-48-57-18-40C6-105 71-69 73-27Q113-34 140 0Z", "#fffbedaa") +
          rect(-180, 12, 106, 5, "#fffbedaa", 3),
      ),
    )}</g>
    <g id="ridge">${many(10, (i) =>
      g(
        -2200 + 455 * i,
        0,
        path(
          "M-60 130V28Q45 2 113-77Q150-98 189-138Q222-177 293-93T501-21V130Z",
          i % 2 ? "#bb9fa0" : "#d4aaa1",
        ) + path("M0 121V70Q94 37 183-45L242-78L301-47Q395-99 500 25V121Z", "#928aa1"),
      ),
    )}</g>
    <g id="skyline">${many(44, (i) => use("city-building", -2510 + i * 119, 78 - 73 * Math.sin(i * 3.8) ** 2))}
      ${many(12, (i) => g(-2450 + i * 435, 0, path("M-40 135V98Q98 110 187 10Q216-24 288 28T490 70V135Z", "#397c84")))}
      ${many(9, (i) => use("temple", -2100 + i * 512, 22))}
    </g>
    ${rect(-4000, 116, 8000, 2000, paint("water"))}
    <g id="sun-glitter">${many(23, (i) => rect(312 + Math.sin(i * 33) * 70, 221 + 19 * i, 143 - i * 5, 7 - i * 0.22, "#ffdd8b83", 4))}</g>
    <g id="river">${line(
      many(76, (i) => `M${-2660 + i * 76} ${237 + ((i * 79) % 440)}h${40 + (i % 5) * 15}`),
      "#b5f1de8f",
      3,
    )}</g>
    <g id="bridge">${many(23, (i) => use("span", -3200 + i * 292, 0))}
      ${rect(-4000, 146, 8000, 48, "#485471") + rect(-4000, 191, 8000, 13, ink) + rect(-4000, 188, 8000, 5, "#f8b94d")}
      <path d="M-3600 176h7500" stroke="#fff9ea" stroke-width="4" stroke-dasharray="76 68"/>
      ${many(7, (i) => g(-2760 + i * 876, 0, line("M0 146V-123Q0-160 50-160H95", "#293d60", 8) + rect(62, -168, 52, 18, ink, 9) + rect(65, -158, 48, 8, "#fff3ae", 5) + circle(89, -149, 69, paint("light"))))}
    </g>
    <g id="boat">
      ${g(
        380,
        475,
        ellipse(0, 12, 141, 13, "#194a7057") +
          path("M-105-21Q4 2 99-19L80 7H-75Z", ink) +
          path("M-74-9H79L75 1H-71Z", gold) +
          rect(-52, -54, 88, 42, "#ee7244", 3) +
          rect(-60, -59, 110, 9, paper, 4) +
          many(3, (i) => rect(-46 + i * 28, -46, 21, 17, ink, 2)) +
          rect(-9, -101, 4, 48, ink) +
          path("M-6-100L44-90L-6-79Z", "#fc6743") +
          line("M-158 19H56M-9 32H140M95 3H183", "#cce9d4", 4),
      )}
    </g>
    <g id="yard">
      ${rect(-3500, 109, 7000, 1900, "#efc291")}
      ${rect(-3500, 117, 7000, 48, "#a87463")}
      ${rect(-3500, 123, 7000, 58, "#637389")}
      ${rect(-3500, 179, 7000, 8, "#fff7d7")}
      <path d="M-3000 185h6200" stroke="#10254d" stroke-width="8" stroke-dasharray="70 75"/>
      ${many(16, (i) => line(`M${(i - 8) * 179} 188l${(i - 8) * 373} 1150`, "#d39a76", 3))}
      ${many(8, (i) => line(`M-3500 ${264 + i * 124}h7000`, "#d39a76", 3))}
      ${[-915, -749, -592, 570, 751, 975].map((x, i) => coconut(x, 134, i % 2 ? 0.87 : 1.15)).join("")}
    </g>
  </g>`;
}
function wheel(x) {
  return g(
    x,
    115,
    `<g class="tyre">
    ${circle(0, 0, 54, ink) + circle(0, 0, 49, paint("tyre")) + circle(0, 0, 37, ink) + circle(0, 0, 32, paint("steel")) + circle(0, 0, 25, ink) + circle(0, 0, 17, paint("ochre")) + circle(0, 0, 10, ink)}
    ${many(8, (j) => g(0, 0, circle(0, 25, 3.5, white) + rect(-4, 44, 8, 4, "#45506a", 1), j * 45))}
  </g>`,
  );
}
function truck() {
  return `<g id="van">
    ${shade(10, 168, 469, 21)}
    ${rect(-411, -199, 594, 275, ink, 12) + rect(-393, -182, 559, 239, "#67362c")}
    ${many(14, (i) => rect(i * 40 - 391, -180, 22, 232, "#451d224d"))}
    ${rect(-406, 59, 816, 45, ink, 8) + rect(-407, 59, 586, 10, gold)}
    ${rect(-116, 88, 173, 49, paint("steel"), 9) + rect(-99, 88, 10, 49, ink) + rect(31, 88, 10, 49, ink)}
    ${rect(74, 87, 132, 50, ink, 4) + rect(85, 97, 110, 32, "#3d5476", 4) + rect(127, 96, 25, 14, paint("steel"), 2)}
    <g id="cab">${path("M186 82V-139Q186-157 206-157H309Q333-157 348-122L400-30Q428-22 428 17V96H376Q314-1 249 95H186Z", paint("ochre"))}
    ${rect(177, -168, 174, 22, paint("coral"), 9) + rect(191, -147, 149, 8, ink)}
    ${many(8, (i) => circle(200 + i * 18, -157, 5, "#fff2a7"))}
    ${path("M201-128H307Q318-128 323-112L365-38H201Z", ink)}
    ${path("M211-118H304Q312-118 316-108L349-47H211Z", paint("glass"))}
    ${rect(216, -115, 10, 68, "#88a9c4")}
    ${path("M233-47Q236-81 262-79Q288-77 297-57L325-68L329-58L297-47Z", blue)}
    ${path("M246-75V-89H274V-72Z", "#9c452e") + rect(245, -107, 36, 33, "#e28d51", 12)}
    ${path("M241-82V-106Q253-121 275-109L277-99H265L260-82Z", ink) + rect(241, -110, 49, 8, gold, 4) + circle(275, -92, 2, ink)}
    ${line("M328-48L310-75", ink, 4) + line("M304-72L318-80", ink, 4)}
    ${path("M199-34H378L391-9H199Z", "#f57624") + line("M204-26H376", paper, 5)}
    ${line("M205-4V55H244L281 31H389", "#bb591a", 3) + rect(219, 5, 29, 7, ink, 3)}
    ${line("M357-63H389V-98", ink, 5) + rect(377, -101, 22, 46, ink, 8)}
    ${rect(396, 33, 34, 25, paper, 6) + rect(385, 73, 61, 31, ink, 5) + rect(387, 77, 56, 8, paint("steel"), 3)}
    </g>
    ${rect(-424, 79, 39, 32, "#d94736", 6) + rect(-417, 84, 25, 9, gold, 2)}
    ${wheel(-305) + wheel(-185) + wheel(309)}
  </g>`;
}
function shutter() {
  // The reveal starts with no painted area. A translated full-size clip
  // used to leave two pixels of the door visible even outside the truck.
  return `<clipPath id="door"><rect id="door-edge" x="-415" y="-200" width="600" height="0"/></clipPath>
  <g id="shutter" clip-path="url(#door)">
    ${rect(-406, -193, 584, 248, paint("livery"), 7)}
    ${line(
      many(33, (i) => `M${-399 + i * 17.5}-191v235`),
      "#112b7838",
      3,
    )}
    ${rect(-405, -191, 581, 7, "#87c1f7")}
    ${path("M-406 15L-360-22L-323 52H-406Z", gold) + path("M-333 52L-382-25L-365-38L-308 52Z", paper)}
    ${line("M-274 9H60", "#f8c959", 3)}
    ${star(-113, -146, 23, gold) + line("M-226-146H-149M-77-146H0", gold, 3)}
    ${label(-115, -72, 66, "Sri Vinayaka", white)}
    <g letter-spacing="3">${label(-112, -29, 23, "PACKERS &amp; MOVERS", "#ffdc7e")}</g>
    ${rect(-409, 45, 590, 12, paint("steel"), 3)}
    ${many(6, (i) => rect(i * 102 - 389, 49, 33, 5, white, 2))}
  </g>`;
}
