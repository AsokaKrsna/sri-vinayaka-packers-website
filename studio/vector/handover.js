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

// The blue sleeve comes from the left. We see the back of this right
// hand, the other palm behind it and the other thumb above the knuckles.
function sleeves() {
  const button = (x, y) =>
    g(
      x,
      y,
      circle(1, 4, 13, "#062065") +
        circle(0, 0, 13, paint("ochre")) +
        circle(-4, -2, 2, ink) +
        circle(4, 1, 2, ink),
    );
  return {
    blue:
      path("M-326-201L-161-144Q-149-140-154-127L-206 23Q-211 35-225 31L-366-18Z", paint("cuff")) +
      line("M-218 12L-198-44", "#a1b9d6", 4) +
      path(
        "M-1600-538L-694-363Q-634-351-543-313L-242-187L-331 60L-736-79L-1600-275Z",
        paint("azure"),
      ) +
      path("M-1600-325L-702-128L-311 6L-331 60L-736-79L-1600-275Z", "#0c389f") +
      path(
        "M-1600-534L-694-363Q-633-351-543-313L-242-187L-254-154L-622-285L-957-379Z",
        "#89c8ff6e",
      ) +
      path("M-627-108L-447-66L-504-85L-573-122Z", "#2561ce") +
      line("M-348 42L-265-184", "#9ecbff", 4) +
      line("M-365 34L-286-182", "#1244af", 5) +
      button(-479, -30) +
      button(-441, -17) +
      button(-403, -4),
    navy:
      path("M335-205L218-158Q208-154 213-142L264 13Q268 24 284 19L398-21Z", paint("cuff")) +
      line("M275-1L257-57", "#a7bcd6", 4) +
      path("M1600-557L768-405Q625-380 521-318L278-190L366 54L722-62L1600-248Z", paint("jacket")) +
      path("M1600-315L758-132L349 6L366 54L722-62L1600-248Z", "#071c42") +
      path("M1600-545L768-405Q625-380 521-318L278-190L290-157L609-309L879-380Z", "#709ad65e") +
      path("M433-232Q518-309 612-343L524-306Z", "#b0d0ff24") +
      line("M383 38L301-191", "#7093b9", 4) +
      line("M401 29L322-192", "#16305d", 4),
  };
}

// Corresponding points on the outline and three creases let the fingers
// curl at the knuckles while the wrist stays fixed inside the cuff.
const knuckles = {
  open: [
    "M-261 -165 L-155 -141 C-70 -134 -36 -159 12 -148 Q80 -136 115 -100 L235 -48 C271 -31 263 11 229 9 L209 6 C236 30 209 66 182 56 L164 50 Q174 80 134 86 L112 81 Q109 113 74 111 C8 99 -39 81 -121 56 L-222 15 Z",
    "M209 6 Q156 -11 111 -39 M164 50 Q111 28 82 14 M112 81 Q81 71 49 58",
  ],
  closed: [
    "M-261 -165 L-155 -141 C-80 -137 -41 -184 -4 -179 Q62 -165 98 -114 L183 41 C216 86 176 118 149 99 L144 95 C151 120 132 140 111 136 L105 134 Q86 174 59 158 L50 153 Q40 184 8 177 C-46 166 -114 95 -151 73 L-222 15 Z",
    "M144 95 Q108 65 90 33 M105 134 Q74 118 50 75 M50 153 Q22 134 7 113",
  ],
};
function clasp() {
  const suit = sleeves();
  // Emerging fingertips sit just behind the silhouette of the near hand.
  const pads = [
    [-139, 79, 39],
    [-100, 115, 35],
    [-62, 147, 30],
    [-24, 165, 25],
  ]
    .map(([x, y, r], i) =>
      g(
        x,
        y,
        `
        <g transform="scale(${1 - i * 0.065})"><g class="curled">
          ${path("M-28-8V-60H28V-5C28 34-28 33-28-8Z", paint("fingertip"))}
          ${path("M-27-12Q-17 24 15 15Q-20 38-27-12", "#dc7748")}
          ${rect(-17, -6, 29, 20, "#ffcca4", 8)}
          ${line("M-15-16L12-15", "#d77d50", 2)}
        </g></g>`,
        r,
      ),
    )
    .join("");
  return `<g id="salute"><g id="thanks">
    <g id="promise">
      ${circle(0, 0, 267, "#ffd266") + circle(0, 0, 236, "#ffe090") + circle(0, 0, 204, "#ffeeb3")}
      ${many(32, (i) => g(0, 0, rect(-2, -294, 4, i % 2 ? 14 : 29, "#fff8c99e", 2), i * 11.25))}
    </g>
    <g id="grip">
      <g id="far-thumb">
        ${path("M-79-94Q-4-179 104-183C135-184 136-154 107-135L-3-62Z", paint("bronze"))}
      </g>
      <g id="rightArm">
        <g id="reaching">
          ${path("M105-121L-138-36C-175-22-163 14-138 10L-163 23C-201 38-181 82-147 71L-119 61C-142 83-120 113-89 104L-62 94C-79 115-53 139-26 128L136 66Z", paint("honey"))}
          ${line("M-138 10L-43-26M-119 61L-21 18M-62 94L5 63", "#cd7045", 4)}
        </g>
        ${path("M357-212L187-146Q119-179 71-144L-15-38L-90 73Q-10 157 94 92Q171 42 202 48L330-22Z", paint("honey"))}
        ${path("M-12-48Q67 25 219-14Q132 37 60 23Q41-20-12-48Z", "#bd593445")}
        ${path("M173 11Q199-17 252-20L274 6L200 45L101 94Z", "#f7ab70")}
        ${line("M165 16Q206-10 247-8", "#d98654", 3)}
        ${suit.navy}
      </g>
      <g id="pads">${pads}</g>
      <g id="leftArm">
        <path id="knuckle-shape" d="${knuckles.open[0]}" fill="${paint("bronze")}"/>
        <path id="bends" d="${knuckles.open[1]}" stroke="#99412c" stroke-width="4" fill="none"/>
        <g id="knuckle-shading">
          ${path("M-210 23Q-140 48-77 104Q-28 151 32 172Q9 190-60 142L-154 71Z", "#772c2140")}
          ${path("M-149-40Q-76-69-12-5Q-73-39-149-40M21-31Q107-45 162 58Q78-21 21-31", "#ffcf9336")}
          ${path("M77 6Q91 3 98 16L133 71Q112 47 87 34Q85 19 77 6M37 57Q54 50 67 78L84 108Q60 80 40 76Z", "#ffc68541")}
          ${path("M140 98Q117 84 88 39Q100 67 140 111Z M104 138Q80 127 54 89Q67 120 98 146Z M46 157Q27 143 9 120Q21 147 42 163Z", "#80331e47")}
        </g>
        ${path("M-164-137Q-121-118-45-155Q-46-130-115-115Q-147-113-164-137", "#ffce9275")}
        ${suit.blue}
      </g>
      <g id="hold"><g id="thumb">
        ${path("M163-60Q102-123 53-132L-102-108C-150-99-124-44-62-44Q-4-44 38-66Q91-46 128-9Q159 14 183-26Z", "#88332357")}
        ${path("M208-145C148-126 72-175 24-153Q-8-136-39-120Q-72-106-112-109C-142-111-137-78-110-66Q-78-50-23-63L37-77Q72-75 106-47L141-12Q165 1 199-25L239-56Z", paint("honey"))}
        ${path("M183-145C116-132 65-173 24-149Q-57-99-99-102Q-55-95 22-126C76-150 137-121 183-145Z", "#ffdfb4")}
        ${path("M-118-103Q-94-106-79-101L-81-82Q-112-79-118-103Z", "#ffceaa")}
        ${line("M-56-104Q-58-87-51-80M46-80Q81-78 115-41", "#da7e49", 3)}
      </g></g>
    </g>
    <g id="sparkles">${star(-265, -251, 28, paper) + star(278, -253, 23, paper) + star(479, 132, 17, paper) + star(-323, 165, 26, paper)}</g>
    <g id="badge"><g id="trust">${g(345, 152, stamp("TRUSTED", "SVPM"), -14)}</g></g>
  </g></g>`;
}
