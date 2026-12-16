// The second apartment keeps the same floor plan. The walls, windows,
// afternoon light and gallery change when the van reaches its destination.
function windowView(destination) {
  return `<svg x="-176" y="-255" width="352" height="215" viewBox="0 0 352 215">
    ${rect(0, 0, 352, 215, paint("sky"))}
    ${circle(destination ? 85 : 253, 71, 36, "#fffad4")}
    ${path("M0 151Q55 99 88 123T165 114Q235 63 295 111L352 82V215H0Z", "#90c2b1")}
    ${destination ? many(12, (i) => rect(i * 32, 122 + 18 * Math.sin(i * 8), 27, 130, "#6ba3ac")) : path("M0 143Q61 85 146 147T279 143L352 117V215H0Z", "#5fabb0")}
    ${rect(0, 160, 352, 55, "#aedbd0")}
    ${many(9, (i) => g(i * 46, 200, circle(0, 0, 31, i % 2 ? "#31897d" : "#579d76")))}
    <g class="birds">${line("M165 60q7-3 14 4 7-9 15-6m12-10q4-3 8 2 4-6 10-4", "#4b7b91", 3)}</g>
    ${destination ? line("M45 204V54a40 40 0 0 1 80 0V204M226 204V54a40 40 0 0 1 80 0V204", paper, 10) : line("M0 81H352M112 0V215M240 0V215", paper, 8)}
  </svg>`;
}
function wall(destination) {
  const tone = destination ? "#267c79" : "#dc915c";
  return `${rect(-386, -291, 772, 374, destination ? paint("seaGlass") : paint("plaster"), 8)}
    ${path("M-386-291L-492-194V256L-386 64ZM386-291L492-194V256L386 64Z", tone)}
    ${path("M386-291L492-194V256L386 64Z", "#fff2ca52")}
    ${line("M-490-190L-383-290H383L490-190M-381 59H381", paper, 9)}
    ${rect(-190, -265, 380, 240, tone, 3) + rect(-184, -262, 368, 227, paper, 3)}
    ${windowView(destination)}
    ${path("M-170-42H174L378 69H-61Z", "#fffad947")}
    ${rect(-199, -41, 398, 14, white, 4) + rect(-199, -32, 398, 8, "#edd3b1")}
    ${[-212, 146].map((x) => g(x, 0, many(6, (j) => rect(j * 11, -268, 17, 286 - 4 * (j % 2), j % 2 ? "#f6ddbb" : "#fff4db", 7)) + many(6, (j) => rect(4 + j * 11, -266, 2, 256, "#fff9ec")))).join("")}
    ${rect(-231, -271, 462, 7, ink, 4) + circle(-231, -268, 8, gold) + circle(231, -268, 8, gold)}
    ${g(-303, -194, rect(-59, -68, 118, 136, paint("walnut"), 4) + rect(-52, -61, 104, 122, paper) + rect(-43, -52, 86, 104, destination ? "#ffcb5d" : "#c4e6df") + circle(9, -20, 23, destination ? paper : "#ff763c") + path("M-43 15L-22-7L43 39V52H-43Z", "#408878") + path("M-43 47L43-7V52H-43Z", ink))}
    ${g(284, -196, circle(2, 6, 49, "#45251b29") + circle(0, 0, 49, paint("walnut")) + circle(0, 0, 43, paper) + many(12, (i) => g(0, 0, rect(-1, -40, 2, 5, ink), i * 30)) + line("M-18-12L0 0", ink, 5) + '<g class="minute">' + line("M0 0L19-22", ink, 4) + "</g>" + circle(0, 0, 5, "#f16c39"))}
  `;
}
function room() {
  return `<g id="interior">
    ${shade(0, 265, 501, 39)}
    <g id="origin">${wall(false)}</g>
    <g id="destination">${wall(true)}</g>
    ${path("M-492 250H492V268Q492 278 482 278H-482Q-492 278-492 268Z", paint("timber"))}
    ${path("M-492 256L-386 64H386L492 256Z", paint("floor"))}
    ${many(8, (i) => line(`M${-385 - 12 * i} ${65 + 23 * i}h${770 + 24 * i}`, "#b16b3c59", 1.4))}
    ${line(
      many(7, (i) =>
        many(5, (j) => `M${-363 + j * 155 + (i % 2) * 73} ${66 + i * 23}l${j * 4 - 8} 21`),
      ),
      "#b16b3c75",
      1,
    )}
    ${path("M-60 64H380L470 217H106Z", "#fffbce77")}
    ${path("M-305 233L-228 104H242L321 233Z", "#c9583d")}
    ${path("M-286 226L-224 111H238L303 226Z", "#ffebc0")}
    ${many(15, (i) => path(`M${-267 + 37 * i} 213l17-9 16 9-16 8Z`, i % 2 ? "#db7047" : "#e79951"))}
    ${line(
      many(54, (i) => `M${-302 + 11.6 * i} 234l${(i - 26) * 0.18} 7`),
      "#fff0bb",
      4,
    )}
    </g>`;
}
function pillow(x, y, colour, angle, pattern) {
  const shape = "M-32-31Q-10-24 31-31Q26 0 33 29Q0 24-33 30Q-26 0-32-31Z";
  return g(
    x,
    y,
    path("M-35-26H30V34H-35Z", "#0a21594d") +
      path(shape, colour) +
      (pattern ? path(shape, paint("pinstripe")) : star(0, 0, 17, "#fff5c0")) +
      line("M-27-25Q0-19 26-25", "#ffffff78", 2),
    angle,
  );
}
function sofa(chair = false) {
  const w = chair ? 144 : 340;
  const n = chair ? 1 : 3;
  const base = chair ? paint("coral") : paint("indigo"),
    fabric = chair ? paint("ochre") : paint("azure");
  const section = (w - 36) / n;
  return (
    shade(0, 0, w * 0.68, 25) +
    [-1, 1].map((d) => rect(d * (w / 2 - 21) - 7, -34, 14, 34, paint("walnut"), 4)).join("") +
    rect(-w / 2, -146, w, 125, base, 25) +
    rect(-w / 2 - 8, -68, w + 16, 48, base, 12) +
    many(n, (i) =>
      g(
        -w / 2 + 18 + i * section,
        0,
        rect(0, -145, section - 2, 95, fabric, 16) +
          line(`M9-136H${section - 13}`, "#ffffff48", 3) +
          rect(-3, -68, section + 2, 37, fabric, 10) +
          line(`M6-58H${section - 9}`, "#ffffff55", 2),
      ),
    ) +
    [-1, 1]
      .map((d) =>
        g(d * (w / 2 - 6), 0, rect(-18, -96, 36, 74, base, 12) + rect(-17, -96, 34, 18, fabric, 9)),
      )
      .join("") +
    (chair
      ? pillow(-4, -96, paper, -11, true)
      : pillow(-98, -99, paint("ochre"), -16, false) +
        pillow(100, -97, "#ffca73", 14, true) +
        pillow(53, -90, paint("coral"), -6, false))
  );
}
function mediaUnit() {
  return (
    shade(0, 0, 132, 22) +
    rect(-92, -30, 10, 30, ink) +
    rect(82, -30, 10, 30, ink) +
    rect(-110, -77, 220, 64, paint("walnut"), 6) +
    many(3, (i) =>
      g(
        -105 + i * 71,
        -73,
        rect(0, 0, 67, 56, paint("timber"), 5) +
          rect(5, 5, 57, 46, paint("weave"), 4) +
          circle(32, 14, 5, ink),
      ),
    ) +
    rect(-114, -85, 228, 12, "#ffe09e", 3) +
    line("M-72-82L-54-104M74-82L56-104", ink, 7) +
    rect(-101, -210, 202, 116, ink, 6) +
    rect(-95, -204, 190, 103, paint("glass"), 3) +
    path("M-95-204H35L-68-101H-95ZM51-204H70L-33-101H-52Z", "#ffffff19") +
    circle(0, -97, 1.6, gold)
  );
}
function palm() {
  return (
    shade(0, 0, 60, 12) +
    many(11, (i) =>
      g(
        0,
        -65,
        path(
          `M0 0Q-37 -73 0 ${-95 - 32 * (i % 3)}Q36-79 0 0`,
          i % 2 ? paint("foliage") : "#22856b",
        ) + line("M0 0Q-4-86 0-92", "#cce18d80", 2),
        i * 13 - 68,
      ),
    ) +
    path("M-47-79H47L32-4Q0 7-31-4Z", paint("coral")) +
    rect(-50, -83, 100, 15, "#ff9464", 5) +
    line("M-40-57Q0-49 40-57M-37-48Q0-40 37-48", paper, 4)
  );
}
function fridge() {
  return (
    shade(0, 0, 94, 21) +
    rect(-63, -276, 140, 270, "#71879b", 11) +
    rect(-69, -280, 126, 274, paint("china"), 12) +
    rect(-69, -190, 126, 7, ink) +
    rect(-58, -242, 7, 42, ink, 3) +
    rect(-58, -165, 7, 81, ink, 3) +
    g(
      10,
      -225,
      rect(-22, -28, 44, 52, paper, 2) + circle(0, -24, 6, "#e96b42") + star(-2, 1, 13, blue),
      -8,
    ) +
    rect(-26, -145, 51, 35, "#ffe3a4", 3) +
    line("M-21-126H17M-21-119H7", "#c48945", 2) +
    circle(0, -144, 6, "#237898")
  );
}
function lamp() {
  return (
    shade(0, 0, 62, 11) +
    rect(-4, -220, 8, 211, ink) +
    rect(-41, -15, 82, 14, paint("walnut"), 8) +
    circle(0, -200, 90, paint("light")) +
    path("M-48-172L-30-238H30L48-172Z", paint("ochre")) +
    many(7, (i) => line(`M${i * 8 - 24}-236L${i * 12 - 36}-174`, "#fff6bc6b", 3)) +
    ellipse(0, -172, 48, 6, "#fff5b0")
  );
}
function table() {
  return (
    shade(0, 0, 137, 17) +
    line("M-68-55L-81-4M70-55L82-4M-15-60V-24", ink, 11) +
    rect(-111, -65, 222, 26, paint("walnut"), 13) +
    rect(-111, -79, 222, 31, paint("timber"), 16) +
    rect(-100, -77, 200, 16, "#ffd296", 9) +
    rect(1, -76, 72, 10, blue, 3) +
    rect(-2, -87, 72, 11, paper, 3) +
    rect(4, -96, 72, 9, paint("coral"), 3) +
    line("M-38-97Q-7-96-37-79", "#b6422f", 6) +
    rect(-62, -106, 30, 37, paint("coral"), 10) +
    ellipse(-47, -103, 14, 4, "#84371f")
  );
}
