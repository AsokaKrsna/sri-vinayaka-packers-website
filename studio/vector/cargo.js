// Locations refer to the centre of an object's feet. Keeping the room,
// package and cargo coordinates together makes loading reversible.
const cargo = [
  { id: 0, draw: mediaUnit, floor: [-324, 130], size: [182, 101], bay: [-278, 54], order: 1 },
  { id: 1, draw: () => sofa(), floor: [0, 114], size: [198, 105], bay: [-74, 54], order: 2 },
  { id: 2, draw: palm, floor: [235, 77], size: [91, 92], bay: [-96, -61], order: 5 },
  { id: 3, draw: fridge, floor: [373, 107], size: [110, 208], bay: [99, 54], order: 0 },
  { id: 4, draw: lamp, floor: [-203, 72], size: [86, 98], bay: [-333, -61], order: 3 },
  { id: 5, draw: table, floor: [-39, 194], size: [128, 80], bay: [-211, -61], order: 4 },
  { id: 6, draw: () => sofa(true), floor: [236, 191], size: [75, 97], bay: [-2, -61], order: 6 },
];
function carton({ id, size: [w, h] }) {
  const x = -w / 2;
  const fragile = id === 0 || id === 3;
  const wrapped = id === 1 || id === 6;
  return (
    shade(0, 2, w * 0.7, 13) +
    path(`M${-x} 0V${-h}l12-11V-11Z`, wrapped ? ink : paint("boxSide")) +
    rect(x, -h, w, h, wrapped ? paint("ribbonBlue") : paint("boxFace"), 2) +
    (wrapped ? rect(x, -h, w, h, paint("tread")) : "") +
    line(`M${x + 4}-4h${w - 8}`, "#4f231d27", 3) +
    `<g class="lid">${path(`M${x} ${-h}l12-11h${w}l-12 11Z`, wrapped ? "#81baff" : "#ffe6a9")}</g>
    <g class="tape">${path(`M-9 ${-h + 24}v-24l12-11h18l-12 11v24l-5-3-5 3-4-3Z`, wrapped ? gold : blue)}
    ${wrapped ? rect(-x - 23, -h, 10, h, gold) + rect(x, -h * 0.57, w, 8, gold) : ""}</g>` +
    rect(x + 10, -48, 50, 38, paper, 2) +
    label(x + 24, -28, 18, "0" + (id + 1), ink) +
    label(x + 45, -30, 7, "SVPM", blue) +
    rect(x + 16, -23, 38, 9, paint("barcode")) +
    (fragile ? g(-x - 24, -22, line("M-10 9H9M0 7V-4M-9-21H9V-12Q0 4-9-12Z", "#78351f", 3)) : "")
  );
}
function parcels() {
  return [4, 2, 3, 0, 1, 6, 5]
    .map((i) => {
      const item = cargo[i],
        [x, y] = item.floor,
        [w, h] = item.size;
      return `<g id="load${i}">${g(
        x,
        y,
        `
      <g id="opening${i}">${rect(-w / 2 + 9, -h - 10, w, h, "#98522f")}
        ${path(`M${-w / 2 + 9} ${-h - 10}l-32-26h${w}l32 26Z`, "#e78f47")}
      </g>
      <g id="item${i}">${item.draw()}</g>
      <g id="box${i}">${carton(item)}</g>
    `,
      )}</g>`;
    })
    .join("");
}
