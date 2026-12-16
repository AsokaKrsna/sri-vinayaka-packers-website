// Cut paper, rubber stamp, signature. The two stops use the same document.
function desk() {
  const tape =
    circle(0, 6, 74, "#b36027") +
    circle(0, 0, 74, paint("ochre")) +
    circle(0, 0, 57, paper) +
    circle(0, 0, 50, paint("walnut")) +
    circle(0, 6, 46, "#ffe6b2") +
    line("M-66 0A66 66 0 0 1-12-65", "#ffeeb6", 4);
  const ticket =
    rect(-76, -92, 152, 184, "#ecc78f", 4) +
    rect(-76, -97, 152, 184, white, 4) +
    label(0, -36, 34, "SVPM", blue) +
    rect(-57, -16, 112, 5, ink) +
    rect(-57, 0, 95, 4, "#a9b4c1") +
    rect(-57, 12, 77, 4, "#a9b4c1") +
    rect(-57, 32, 110, 34, paint("barcode"));
  const keys =
    circle(0, 0, 42, paint("steel")) +
    circle(0, 0, 35, "#ffedc3") +
    g(
      -18,
      30,
      rect(-9, 0, 18, 99, "#d88728") +
        rect(0, 67, 26, 11, "#d88728") +
        rect(0, 88, 26, 11, "#d88728") +
        circle(0, 0, 20, gold) +
        circle(0, 0, 8, paper),
      41,
    ) +
    g(
      25,
      28,
      rect(-9, 0, 18, 115, paint("steel")) +
        rect(-25, 85, 19, 10, "#8da6bd") +
        rect(-25, 101, 19, 12, "#8da6bd") +
        circle(0, 0, 25, blue) +
        circle(0, 0, 9, paper),
      -23,
    );
  return `<g id="stationery">
    ${g(342, -123, shade(0, 55, 115, 38) + rect(0, -73, 129, 38, gold, 2) + tape, 13)}
    ${g(-329, 88, shade(0, 98, 110, 20) + ticket, -15)}
    ${g(-335, -142, keys, 9)}
  </g>`;
}
function inventory() {
  const row = (i) =>
    g(
      -171,
      -108 + i * 55,
      line("M0 48H341", "#d7d7ca", 1.5) +
        rect(1, 6, 31, 31, "#e1ecde", 6) +
        `<path class="tick" d="M7 19l10 10 20-26" fill="none" stroke="#00764e" stroke-width="5" pathLength="1" stroke-dasharray="1"/>` +
        label(
          51,
          31,
          24,
          ["TV, sofa & plant", "Refrigerator", "Lamp & table", "Armchair"][i],
          ink,
          650,
          "start",
        ) +
        label(340, 30, 19, ["01–03", "04", "05–06", "07"][i], "#58667d", 650, "end"),
    );
  return `${desk()}<g id="documents"><g id="paperwork">
    ${shade(0, 259, 287, 49)}
    ${rect(-226, -264, 452, 553, paint("walnut"), 24) + rect(-226, -271, 452, 549, paint("timber"), 24)}
    ${g(0, 0, rect(-201, -247, 402, 489, "#f0cc9b", 5), -4)}
    ${rect(-203, -249, 406, 503, "#c4824c", 7) + rect(-203, -256, 406, 504, "#fffef7", 5)}
    ${rect(-86, -279, 172, 53, ink, 9) + rect(-77, -276, 154, 35, paint("steel"), 6) + rect(-41, -277, 82, 7, "#65859f", 2)}
    ${label(-170, -166, 39, "Packing list", blue, 800, "start") + label(165, -183, 16, "SVPM", ink, 800, "end")}
    ${rect(100, -172, 65, 15, paint("barcode")) + rect(-171, -139, 342, 3, ink)}
    ${many(4, row)}
    ${line("M-171 207H166", "#98a3aa", 2) + label(-171, 231, 14, "CUSTOMER SIGNATURE", "#6e756e", 700, "start")}
    <path id="signed" pathLength="1" stroke-dasharray="1" d="M-125 181Q-40 98-78 131T-98 196T-45 138L-66 188Q-9 137-35 179T0 154Q-16 208 44 121Q2 202 59 165T92 174L129 156M-114 213L116 185" stroke="#174693" stroke-width="4" fill="none"/>
    <g id="seal">${g(78, 95, stamp("CHECKED", "SVPM"), -13)}</g>
    <g id="pen">${g(
      0,
      0,
      path("M0 1L-13-54H13Z", paint("steel")) +
        rect(-14, -228, 28, 179, paint("indigo"), 6) +
        rect(-14, -186, 28, 8, gold) +
        rect(-14, -72, 28, 7, gold) +
        rect(-5, -224, 5, 111, "#7cbafa", 3) +
        rect(10, -216, 8, 77, gold, 3) +
        circle(0, 0, 3, ink),
      34,
    )}</g>
  </g></g>`;
}
function stamp(word, brand) {
  const green = "#006449";
  return (
    circle(0, 0, 98, paper) +
    circle(0, 0, 94, green) +
    circle(0, 0, 87, paper) +
    `<circle r="80" stroke="${green}" stroke-width="3" stroke-dasharray="3 5" fill="none"/>` +
    rect(-111, -27, 222, 54, green, 6) +
    label(0, 14, 40, word, paper) +
    label(0, -41, 18, brand, green) +
    line("M-18 49l14 14 24-27", green, 9)
  );
}
// In profile the hand reaching from the right shows its back. The other
// thumb rests on it and the four finger pads curl round the lower edge.
function clasp() {
  const sleeveLeft =
    path("M-1600-288H-611Q-504-288-382-241L-180-160L-295 106L-635 58H-1600Z", paint("azure")) +
    path("M-1600-18H-711L-270 44L-295 106L-635 58H-1600Z", "#113da5") +
    path("M-1600-257H-603L-380-216L-197-122L-215-79L-450-192L-673-216H-1600Z", "#78b9ff60") +
    line("M-313 95L-202-158", "#8dc7ff", 4) +
    line("M-335 84L-226-162", "#1141b7", 5) +
    g(
      -369,
      25,
      circle(0, 3, 18, "#0b337e") +
        circle(0, 0, 16, paint("ochre")) +
        circle(-4, -1, 2.5, ink) +
        circle(4, 0, 2.5, ink),
    );
  const sleeveRight =
    path("M1600-293H693Q545-293 405-239L197-170L291 94L691 33H1600Z", paint("jacket")) +
    path("M1600-14H680L269 33L291 94L691 33H1600Z", "#091e43") +
    path("M1600-282H691Q536-282 400-218L207-143L217-113L500-214L691-253H1600Z", "#709ad64d") +
    line("M311 78L217-170", "#6c8dbc", 4) +
    many(3, (i) =>
      g(
        342 + 40 * i,
        32 - i * 8,
        circle(0, 3, 14, "#061125") +
          circle(0, 0, 13, "#36619a") +
          circle(-3, -1, 2, paper) +
          circle(3, -1, 2, paper),
      ),
    );
  const tips = [
    [-134, 60, -40],
    [-98, 98, -38],
    [-56, 124, -36],
    [-14, 144, -30],
  ];
  const pads = tips
    .map(([x, y, r], i) =>
      g(
        x,
        y,
        `
    <g transform="scale(${1 - i * 0.043})"><g class="curled">
      ${path("M-23-8Q-24-32 0-33Q24-32 24-9L24 14C24 45-23 45-23 11Z", "#a54d33")}
      ${path("M-23-10C-23-42 20-42 21-12V10C20 41-23 41-23 8Z", paint("honey"))}
      ${rect(-16, -26, 28, 22, "#ffc69b", 9) + line("M-11 4Q0 7 11 4", "#de8957", 2)}
    </g></g>`,
        r,
      ),
    )
    .join("");
  return `<g id="salute"><g id="thanks">
    <g id="promise">
      ${circle(0, 0, 270, "#ffd266") + circle(0, 0, 241, "#ffe090") + circle(0, 0, 208, "#ffeeb3")}
      ${many(32, (i) => g(0, 0, rect(-2, -320, 4, i % 2 ? 20 : 36, "#fff8c99e", 2), i * 11.25))}
    </g>
    <g id="grip">
      <g id="leftArm">
        <g id="reaching">
          ${path("M-129-84Q-73-120-24-102L114-18C138-2 122 27 100 23L122 38C142 55 123 82 100 69L78 57C103 76 85 100 66 94L50 87Q60 114 32 115L-73 74Z", paint("honey"))}
          ${line("M100 23L40-10M78 57L16 23M50 87L-11 54", "#cc7040", 4)}
        </g>
        ${path("M-457-222L-182-112C-119-96-83-149-20-119L24-88L12 102Q-11 142-57 106Q-117 59-203 48L-472 13Z", paint("honey"))}
        ${path("M-275-7Q-158-10-85 44L-46 110Q-151 50-220 53Z", "#c26a42")}
        ${path("M-242-172L-156-132Q-142-126-147-110L-218 68Q-224 80-237 76L-315 47Z", paint("cuff"))}
        ${line("M-200-3L-231 61", "#aac7d5", 4)}
        ${sleeveLeft}
      </g>
      <g id="rightArm">
        <g id="far-thumb">${path("M99-90Q46-161-34-159C-55-152-52-126-26-120L34-67Z", paint("bronze"))}</g>
        ${path("M490-232L170-114Q145-103 111-114Q63-135 23-110L-129-9Q-173 16-150 51Q-141 66-118 63Q-140 100-96 111L-75 105Q-83 146-35 145L-13 132Q-10 166 26 157C72 142 117 103 160 69Q185 55 240 44L490-18Z", paint("bronze"))}
        ${path("M141-103Q99-106 78-109Q47-115 12-91L-105-11Q-38-46 31-72Q72-96 141-103Z", "#ffb078")}
        ${path("M216 47Q161 56 131 81Q79 131 33 147L5 152Q29 159 84 127L171 69Z", "#923f2d")}
        ${line("M-118 63Q-91 49-62 25M-75 105Q-42 89-23 72M-13 132Q10 122 24 109", "#9c422d", 5)}
        ${path("M234-178L157-141Q146-135 151-121L220 66Q225 79 240 72L319 36Z", paint("cuff"))}
        ${line("M207-9L234 57", "#9ab7cd", 4) + sleeveRight}
      </g>
      <g id="hold"><g id="thumb">
        ${path("M-113-59Q-48-130-16-108L77-45C96-21 71 9 38 1Q-15-49-57-8Q-115 15-113-59", "#a85335")}
        ${path("M-155-105C-97-89-79-134-30-124Q-9-121 13-102L79-57C105-35 70-4 43-11C12-19-12-54-40-39Q-69-30-84-10Q-101-2-124-19L-154-47Z", paint("honey"))}
        ${path("M-111-98Q-51-141-8-107L58-59Q-27-114-111-98Z", "#ffdab1")}
        ${path("M50-56Q57-63 76-49Q86-42 74-33Q62-27 45-42Z", "#ffbf92")}
        ${line("M-8-46Q-43-58-76-18", "#c4633d", 4)}
        </g>
        ${pads}
      </g>
    </g>
    <g id="sparkles">${star(-253, -235, 34, paper) + star(283, -236, 24, paper) + star(382, 167, 24, paper) + star(-325, 170, 29, paper) + star(179, -212, 15, paper)}</g>
    <g id="badge"><g id="trust">${g(334, 113, stamp("TRUSTED", "SVPM"), -14)}</g></g>
  </g></g>`;
}
