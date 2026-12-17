// OSM crossing nodes and local points read from the municipal road network.
// Coordinates use the same local metre system as world/data.js.
const crossings = [
  [-449, -149.9],
  [14.7, -189.3],
  [-120.1, 17],
  [-126.6, 0.3],
  [-116.4, -10],
  [-110.5, 48.3],
  [-97.1, 90.9],
];
const stops = [
  [117.6, -599.3],
  [4, -1077.3],
  [27.6, -1432.4],
  [182.3, -1877.3],
  [1038.5, 659.5],
  [111, -594.4],
  [15.3, -1431.8],
  [-12.3, -1067.9],
  [202.5, -1891.5],
  [834.9, 1065],
  [840.1, 1050.1],
];
const roadSigns = new Map();
function makePlate(type) {
  if (roadSigns.has(type)) return roadSigns.get(type);
  let tex = canvasTexture(512, 512, (c) => {
    c.lineWidth = 15;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    function poly(points, face, stroke, l = 12) {
      c.beginPath();
      for (let [x, y] of points) c.lineTo(x, y);
      if (face) {
        c.closePath();
        c.fillStyle = face;
        c.fill();
      }
      if (stroke) {
        c.lineWidth = l;
        c.strokeStyle = stroke;
        c.stroke();
      }
    }
    function rect(x, y, w, h, fill) {
      c.fillStyle = fill;
      c.fillRect(x, y, w, h);
    }
    function write(txt, size, color, x = 256, y = 260) {
      c.font = '700 ' + size + 'px Inter, Arial';
      c.fillStyle = color;
      c.fillText(txt, x, y, 460);
    }
    const dark = '#151b20',
      red = '#cc1716',
      blue = '#0143a2',
      w = '#fdfcf4';
    if (type === 'priority') {
      poly(
        [
          [256, 9],
          [503, 256],
          [256, 503],
          [9, 256],
        ],
        w,
        dark,
        7,
      );
      poly(
        [
          [256, 66],
          [446, 256],
          [256, 446],
          [66, 256],
        ],
        '#ffca08',
        dark,
        6,
      );
    } else if (type === 'bend' || type === 'junction') {
      rect(5, 5, 502, 502, w);
      c.strokeStyle = dark;
      c.lineWidth = 7;
      c.strokeRect(7, 7, 498, 498);
      poly(
        [
          [32, 252],
          [477, 252],
        ],
        null,
        dark,
        30,
      );
      if (type === 'bend') {
        poly(
          [
            [250, 250],
            [425, 47],
          ],
          null,
          dark,
          30,
        );
        c.strokeStyle = dark;
        c.lineWidth = 82;
        c.beginPath();
        c.moveTo(254, 470);
        c.quadraticCurveTo(260, 240, 40, 170);
        c.stroke();
      } else
        poly(
          [
            [256, 41],
            [256, 475],
          ],
          null,
          dark,
          78,
        );
    } else if (type === 'yield') {
      poly(
        [
          [25, 65],
          [487, 65],
          [256, 459],
        ],
        w,
        red,
        44,
      );
    } else if (type === 'cross' || type === 'warning') {
      rect(1, 1, 510, 510, type === 'cross' ? w : '#d4f326');
      if (type === 'cross') rect(11, 11, 490, 490, blue);
      poly(
        [
          [256, 36],
          [42, 438],
          [470, 438],
        ],
        w,
        type === 'cross' ? w : red,
        type === 'cross' ? 8 : 28,
      );
      for (let i = 0; i < 5; i++)
        poly(
          [
            [122 + 62 * i, 381],
            [148 + 62 * i, 381],
            [128 + 62 * i, 413],
            [91 + 62 * i, 413],
          ],
          dark,
        );
      c.fillStyle = dark;
      c.beginPath();
      c.arc(277, 196, 22, 0, TAU);
      c.fill();
      poly(
        [
          [275, 239],
          [238, 306],
          [183, 361],
        ],
        null,
        dark,
        34,
      );
      poly(
        [
          [245, 295],
          [290, 317],
          [321, 364],
        ],
        null,
        dark,
        24,
      );
      poly(
        [
          [188, 283],
          [238, 246],
          [279, 235],
          [306, 278],
          [331, 290],
        ],
        null,
        dark,
        19,
      );
    } else if (type === 'deadend') {
      rect(0, 0, 512, 512, w);
      rect(14, 14, 484, 484, blue);
      rect(206, 118, 100, 332, w);
      rect(93, 56, 326, 138, w);
      rect(104, 67, 304, 116, red);
    } else if (type === 'bus') {
      rect(4, 4, 504, 504, w);
      rect(14, 14, 484, 484, blue);
      rect(65, 49, 382, 389, w);
      rect(113, 112, 286, 221, dark);
      rect(137, 147, 238, 93, w);
      for (let x of [140, 313]) {
        rect(x, 324, 52, 48, dark);
        rect(x + 5, 275, 37, 29, w);
      }
    } else if (type === 'castle') {
      rect(0, 0, 512, 512, w);
      rect(6, 19, 500, 473, '#6f3c24');
      write('Kaštieľ Kluknava  →', 121, w);
    } else if (type === 'town') {
      rect(0, 0, 512, 512, dark);
      rect(5, 11, 502, 490, w);
      rect(17, 35, 478, 442, dark);
      rect(20, 43, 472, 426, w);
      write('Kluknava', 148, dark);
    }
  });
  let m = lam(tex, { alphaTest: 0.47 });
  m.emissiveMap = tex;
  m.emissive.setHex(0x302d28);
  roadSigns.set(type, m);
  return m;
}
const signSites = [];
function postAt(x, z, sign, order = 1, mark = false) {
  let point = pt(x, z),
    loc = nearest(point, false),
    { q, e } = loc;
  if (!inside(q, boundary) || loc.d > 8) return;
  let tx = ((e.b.x - e.a.x) / e.d) * order,
    tz = ((e.b.z - e.a.z) / e.d) * order;
  let p = offset(q, -tz, tx, e.rd.w * 0.5 + (e.rd.ref === 3420 ? 0.94 : 0.54));
  if (onBuilding(p, 0.15)) p = offset(q, -tz, tx, e.rd.w * 0.5 + 0.24);
  signSites.push({ p, q, e, sign, tx, tz, mark, group: groupAt(q) });
}
for (let [x, z] of crossings) {
  postAt(x, z, 'cross', 1, true);
  if (x !== -126.6) postAt(x, z, 'cross', -1);
}
postAt(-366, -237, 'deadend', -1);
postAt(-137, -50, 'deadend', -1);
postAt(-211, -26, 'warning', -1);
postAt(-179, -10, 'priority/bend', -1);
postAt(-167, -7, 'castle', -1);
postAt(-136, -1, 'priority/junction/cross', -1);
postAt(-122, 8, 'yield', -1);
postAt(-496, -177, 'town', -1);
postAt(625.4, 1057.6, 'town');
postAt(-21.3, 1126.7, 'town', -1);
for (let [x, z] of stops) {
  let { e, q } = nearest(pt(x, z), false);
  postAt(x, z, 'bus', (e.b.x - e.a.x) * (z - q.z) - (e.b.z - e.a.z) * (x - q.x) > 0 ? 1 : -1);
}
function villageObjects(g, group) {
  for (let { p, q, e, sign, tx, tz, mark, group: home } of signSites) {
    if (home !== group) continue;
    if (mark) {
      const f = (t, d) => coord(offset(offset(q, tx, tz, t), -tz, tx, d), 0.177);
      let count = Math.floor((e.rd.w - 0.1) / 0.83);
      for (let j = 0; j < count; j++) {
        let d = (j - (count - 1) * 0.5) * 0.83;
        g.quad(
          paint,
          f(-1.39, d - 0.215),
          f(-1.39, d + 0.215),
          f(1.39, d + 0.215),
          f(1.39, d - 0.215),
          0xebe9dc,
        );
      }
    }
    let y = Y(p),
      ar = sign.split('/'),
      at = y + 1.82;
    for (let id of ar.reverse()) {
      let w =
          id === 'town'
            ? 2.15
            : id === 'castle'
              ? 2.48
              : id === 'warning'
                ? 1.04
                : id === 'bus'
                  ? 0.53
                  : 0.73,
        h = id === 'town' ? 0.86 : id === 'castle' ? 0.5 : w;
      let a = offset(p, -tz, tx, -w / 2),
        b = offset(p, -tz, tx, w / 2);
      decalFace(g, makePlate(id), a, b, at, h, 0, 0, 1, 1);
      at += h + 0.036;
    }
    let base = offset(p, tx, tz, 0.05);
    g.beam(xyz(base, y - 0.54), xyz(base, at - 0.14), 0.044, 0x89969e, solid, 7);
  }
  // Clear side panels and a shallow roof for the shelter beside the church.
  let p = pt(-141, -8);
  if (groupAt(p) === group) {
    let y = Y(p),
      c = 0x456875;
    for (let x of [-143, -139])
      for (let z of [-8.9, -7.3]) g.beam([x, y - 0.4, z], [x, y + 2.55, z], 0.05, c);
    g.quad(
      solid,
      [-143.25, y + 2.41, -9.2],
      [-138.75, y + 2.41, -9.2],
      [-138.75, y + 2.62, -7.1],
      [-143.25, y + 2.62, -7.1],
      c,
    );
    for (let x of [-142.32, -139.68])
      g.beam([x, y - 0.35, -8.25], [x, y + 0.53, -8.25], 0.087, 0x42545a, solid, 4);
    g.beam([-142.6, y + 0.53, -8.25], [-139.4, y + 0.53, -8.25], 0.21, 0x74513c, solid, 4);
  }
}
