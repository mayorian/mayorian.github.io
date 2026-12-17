const white = 0xffffff,
  colorCache = new Map();
function rgb(col) {
  if (col && col.isColor) return col;
  if (!colorCache.has(col)) colorCache.set(col, new T.Color(col));
  return colorCache.get(col);
}
const lam = (map = null, props = {}) =>
  new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, map, ...props });
const solid = lam(),
  plaster = lam(tex.wall),
  roofing = lam(tex.tile),
  cement = lam(tex.concrete),
  walk = lam(tex.curb),
  asphalt = lam(tex.road, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  stone = lam(tex.rough),
  paint = lam(null, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 }),
  water = lam(null, { color: 0x50898c });
const sky = tex.sky;
sky.mapping = T.EquirectangularReflectionMapping;
scene.background = sky;
scene.backgroundIntensity = 1.09;
scene.fog = new T.FogExp2(0xc3d3dd, 0.00086);
const hemi = new T.HemisphereLight(0xe3f0ff, 0xf5ebd7, 1.94),
  sun = new T.DirectionalLight(0xfff0d7, 2.33);
scene.add(hemi, sun, sun.target);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -48, right: 48, bottom: -48, top: 48, near: 1, far: 240 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.00015;
sun.shadow.normalBias = 0.035;
const land = lam(tex.air, { vertexColors: false });
const rectUV = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
class Batch {
  constructor() {
    this.m = new Map();
  }
  tri(mat, a, b, c, col = white, uv = rectUV) {
    let g = this.m.get(mat);
    if (!g) {
      g = { p: [], c: [], u: [] };
      this.m.set(mat, g);
    }
    g.p.push(...a, ...b, ...c);
    let r = rgb(col);
    for (let n = 0; n < 3; n++) g.c.push(r.r, r.g, r.b);
    if (mat.map) g.u.push(...uv[0], ...uv[1], ...uv[2]);
  }
  quad(m, a, b, c, d, col, uv = rectUV) {
    this.tri(m, a, b, c, col, uv);
    this.tri(m, a, c, d, col, [uv[0], uv[2], uv[3]]);
  }
  face(m, a, b, bot, top, col, u = 1, v = 1) {
    this.quad(m, xyz(a, bot), xyz(b, bot), xyz(b, top), xyz(a, top), col, [
      [0, 0],
      [u, 0],
      [u, v],
      [0, v],
    ]);
  }
  beam(a, b, w, col, m = solid, sides = 5) {
    const u = vec(...b)
        .sub(vec(...a))
        .normalize(),
      v = vec(0, 1, 0);
    if (abs(u.y) > 0.96) v.set(1, 0, 0);
    v.cross(u).normalize().multiplyScalar(w);
    let t = vec().crossVectors(v, u);
    const step = (i) =>
      v
        .clone()
        .multiplyScalar(cos((i * TAU) / sides))
        .addScaledVector(t, sin((i * TAU) / sides));
    let prev = step(0);
    for (let i = 1; i <= sides; i++) {
      let f = step(i),
        add = (q, x) => [q[0] + x.x, q[1] + x.y, q[2] + x.z];
      this.quad(m, add(a, prev), add(b, prev), add(b, f), add(a, f), col);
      prev = f;
    }
  }
  finish(parent, cast = true) {
    for (let [m, a] of this.m) {
      let g = new T.BufferGeometry();
      for (let [name, v, n] of [
        ['position', a.p, 3],
        ['color', a.c, 3],
        ['uv', a.u, 2],
      ])
        if (v.length) g.setAttribute(name, new T.Float32BufferAttribute(v, n));
      g.computeVertexNormals();
      g.computeBoundingSphere();
      let o = new T.Mesh(g, m);
      o.castShadow = cast && ![asphalt, paint, walk, water, stone].includes(m);
      o.receiveShadow = true;
      parent.add(o);
    }
    this.m.clear();
  }
}
function canvasTexture(w, h, draw) {
  let c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const win = lam(
  canvasTexture(1024, 512, (c, w, h) => {
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(i * 256, j * 256);
        let door = j === 1 && i >= 2,
          frame = i === 2 ? '#654632' : i % 2 ? '#dedbd0' : '#efece8';
        c.fillStyle = '#504b43';
        c.fillRect(0, 0, 256, 256);
        c.fillStyle = frame;
        c.fillRect(6, 7, 246, 247);
        let g = c.createLinearGradient(0, 16, 0, 250);
        g.addColorStop(0, '#1a2a3a');
        g.addColorStop(0.4, '#526776');
        g.addColorStop(0.53, '#344437');
        g.addColorStop(1, '#18212a');
        c.fillStyle = g;
        c.fillRect(18, 18, 220, 220);
        if (!door) {
          c.fillStyle = '#101e23aa';
          for (let k = 0; k < 44; k++) {
            let x = rnd() * 240,
              y = 104 + rnd() * 37 + 13 * sin(x * 0.047);
            c.fillRect(x, y, 12, 230 - y);
          }
          if (j === 0 || i === 0)
            for (let k = 0; k < 110; k++) {
              let x = k < 55 ? k + 19 : 237 - (k - 55),
                l = 40 + rnd() * 20;
              c.fillStyle = 'hsla(40,18%,' + (l + 14 * sin(x * 0.42)) + '%,.83)';
              let t = k % 55;
              let a = t < 31 ? 0 : Math.pow((t - 31) / 24, 1.5);
              c.fillRect(x, 18, 1, 220 - 169 * a);
            }
          if (j === 1 && i === 0) {
            let glow = c.createLinearGradient(0, 125, 0, 233);
            glow.addColorStop(0, '#e1d3b39e');
            glow.addColorStop(1, '#afa28f96');
            c.fillStyle = glow;
            for (let k = 18; k < 238; k++) c.fillRect(k, 149 + 8 * sin(k * 0.17), 1, 81);
          }
          if (i === 1)
            for (let k = 0; k < (j === 1 ? 22 : 7); k++) {
              c.fillStyle = '#bcbcb7';
              c.fillRect(18, 18 + k * 9, 220, 7);
            }
          c.fillStyle = frame;
          c.fillRect(i === 3 ? 89 : 123, 11, 11, 232);
          if (i % 2 === 0) c.fillRect(11, 76, 230, 9);
        } else {
          c.fillStyle = frame;
          c.fillRect(14, 122, 230, 124);
          c.strokeStyle = '#48372566';
          c.lineWidth = 5;
          c.strokeRect(29, 133, 197, 92);
          c.fillStyle = '#d5bc8b';
          c.fillRect(23, 126, 37, 5);
        }
        let inner = c.createLinearGradient(0, 18, 0, 57);
        inner.addColorStop(0, '#0e11188d');
        inner.addColorStop(1, '#0e111800');
        c.fillStyle = inner;
        c.fillRect(18, 18, 220, 42);
        c.fillStyle = '#0c191e40';
        c.fillRect(0, 0, 256, 16);
        c.fillRect(0, 16, 10, 240);
        c.restore();
      }
  }),
);
function decalFace(g, m, a, b, y, h, u, v, w, l, tint = white) {
  g.quad(m, xyz(a, y), xyz(b, y), xyz(b, y + h), xyz(a, y + h), tint, [
    [u, v],
    [u + w, v],
    [u + w, v + l],
    [u, v + l],
  ]);
}
function pane(g, a, b, y, h, i) {
  // One stable exposure and colour per room, shared across both triangles.
  let room = sin(a.x * 38.51 + b.z * 31.47 + y * 9.161) * 15503.71;
  room -= Math.floor(room);
  const c = new T.Color().setRGB(0.83 + 0.17 * room, 0.961, 0.973 - 0.13 * room);
  decalFace(g, win, a, b, y, h, (i % 4) * 0.25 + 0.002, i >= 4 ? 0.004 : 0.504, 0.246, 0.492, c);
}
const boards = [
  'CBA   POTRAVINY',
  'MELODY   pizza & café',
  'HOSTINEC U MILI',
  'MILK–AGRO',
  'BIELA DÁMA',
  'LEKÁREŇ',
  'KLUKNAVA',
  'P',
  '30',
  '50',
];
const signs = lam(
  canvasTexture(1024, 1024, (ctx, w, h) => {
    boards.forEach((s, i) => {
      let x = (i % 2) * 512,
        y = Math.floor(i / 2) * 200;
      let color = [
        '#c42324',
        '#2d353a',
        '#713c28',
        '#0c78a9',
        '#372a1f',
        '#28764c',
        '#efede3',
        '#216fbb',
        '#fcfcf6',
        '#fcfcf6',
      ][i];
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 512, 200);
      ctx.strokeStyle = i === 6 ? '#151d22' : i >= 8 ? '#d63021' : '#fffbdd';
      ctx.lineWidth = i >= 8 ? 16 : 4;
      if (i >= 8) {
        ctx.beginPath();
        ctx.ellipse(x + 256, y + 100, 242, 88, 0, 0, TAU);
        ctx.stroke();
      } else ctx.strokeRect(x + 8, y + 8, 496, 184);
      ctx.fillStyle = i === 6 || i >= 8 ? '#242629' : '#fff';
      ctx.font = '800 ' + (i < 7 ? 64 : 140) + 'px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s, x + 256, y + 105, 456);
    });
  }),
);
function sign(g, a, b, y, h, id) {
  decalFace(
    g,
    signs,
    a,
    b,
    y,
    h,
    (id % 2) * 0.5 + 0.002,
    1 - ((Math.floor(id / 2) + 1) * 200) / 1024 + 0.003,
    0.496,
    0.189,
  );
}
const numbers = lam(
  canvasTexture(2048, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#192e43';
    ctx.fillRect(0, 0, w, h);
    ctx.font = 'bold 20px Inter';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#f0eee3';
    ctx.fillStyle = '#f9f6ec';
    ctx.lineWidth = 1.2;
    for (let i = 1; i < 1100; i++) {
      let x = (i % 40) * 51,
        z = Math.floor(i / 40) * 35;
      ctx.strokeRect(x + 3, z + 3, 45, 29);
      ctx.fillText(String(i), x + 25.5, z + 18, 42);
    }
  }),
);
// Do not project the bridge deck into the water. Running lower quartile
// suppresses high samples under crossings. Both banks share one water level.
function riverProfile(ar) {
  let samples = ar.map(Y),
    profile = [];
  for (let i = 0; i < ar.length; i++) {
    let group = samples.slice(Math.max(0, i - 8), i + 9).sort((a, b) => a - b);
    profile.push(group[Math.floor(group.length * 0.28)] + 0.11);
  }
  return profile.map((v, i) => {
    let local = profile.slice(Math.max(0, i - 5), i + 6);
    let level = local.reduce((t, q) => t + q, 0) / local.length;
    let p = ar[i],
      near = clamp((75 - dist(p, pt(868, 607))) / 38);
    return lerp(level, 40.55 + (p.z - 607) * 0.00128, near);
  });
}
const brookIndex = new Index(14);
const decor = new Map();
function groupAt(p) {
  let i = Math.floor(p.x / 96),
    j = Math.floor(p.z / 96),
    k = cid(i, j),
    o = decor.get(k);
  if (!o) {
    o = { x: i * 96 + 48, z: j * 96 + 48, build: [], parts: [], plants: [], mesh: null, key: k };
    decor.set(k, o);
  }
  return o;
}
for (let bl of buildings) groupAt(bl).build.push(bl);
for (let rd of roads) {
  const ar = rd.path;
  let s = 0;
  rd.offsets = [];
  if (rd.kind === 6) rd.waterline = riverProfile(ar);
  for (let i = 0; i < ar.length; i++) {
    let a = ar[Math.max(0, i - 1)],
      p = ar[i],
      b = ar[Math.min(i + 1, ar.length - 1)];
    let u = atan(b.z - p.z, b.x - p.x),
      v = atan(p.z - a.z, p.x - a.x);
    if (!i) v = u;
    if (i === ar.length - 1) u = v;
    let dif = angle(u - v),
      ang = v + dif * 0.5,
      m = 1 / Math.max(0.7, cos(dif * 0.5));
    rd.offsets.push({ x: -sin(ang) * m, z: cos(ang) * m, s });
    if ((rd.kind === 6 || rd.kind === 7) && i < ar.length - 1)
      brookIndex.add(
        { a: p, b, w: Math.max(rd.w * 0.5, 1.08), level: rd.waterline?.[i] },
        p,
        b,
        Math.max(4, rd.w * 0.5 + 2),
      );
    if (i < ar.length - 1) {
      groupAt(p).parts.push([rd, i]);
      s += dist(p, b);
    }
  }
}
for (let i = 0; i < trees.length; i += 2) {
  let p = pt(trees[i], trees[i + 1]);
  groupAt(p).plants.push(p);
}
const treeM = ['tree', 'oak', 'fir', 'bush', 'low'].map((n) =>
  lam(tex[n], { alphaTest: 0.38, alphaToCoverage: true }),
);
function treeAt(g, p, h, type) {
  const rat = [0.69, 0.86, 0.37, 1.2, 1.2][type],
    m = treeM[type],
    a = rnd() * pi,
    y = Y(p) - Math.max(0.14, h * 0.068);
  let c = new T.Color().setRGB(0.81 + rnd() * 0.36, 0.85 + rnd() * 0.32, 0.75 + rnd() * 0.25);
  for (let i = 0; i < 2; i++) {
    let d = a + (i * pi) / 2,
      w = (h * rat) / 2;
    g.face(m, offset(p, cos(d), sin(d), -w), offset(p, cos(d), sin(d), w), y, y + h, c);
  }
}
function treesAt(g, group) {
  for (let p of group.plants) {
    let k = rnd(),
      t = k < 0.23 ? 2 : k < 0.57 ? 0 : k < 0.79 ? 1 : k < 0.9 ? 3 : 4,
      h = t < 3 ? 7 + rnd() * 8 : 2.7 + rnd() * 4;
    if (roadIndex.at(p).length) {
      let e = nearest(p, false);
      if (e.d < e.e.rd.w / 2 + 2) continue;
      if (e.d < 11) h *= 0.72;
    }
    treeAt(g, p, h, t);
  }
}
function terrainMesh(x, z, n, res) {
  let p = [],
    id = [],
    w = n + 1;
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      let a = x + i * res,
        b = z + j * res,
        y = sea(a, b);
      if (res === 2) {
        let u = pt(a, b),
          sink = 0;
        for (let e of roadIndex.at(u)) {
          let d = dist(u, foot(u, e.a, e.b)) - e.rd.w * 0.5;
          if (d > 0.96) continue;
          sink = Math.max(sink, (e.rd.bridge ? 0.42 : 0.155) * clamp((1.05 - d) / 1.32));
        }
        for (let e of brookIndex.at(u)) {
          let d = dist(u, foot(u, e.a, e.b)) - e.w;
          if (d > 0.93) continue;
          let depth = e.level === undefined ? 0.59 : Math.max(0.41, y - e.level + 0.6);
          sink = Math.max(sink, depth * clamp((1.29 - d) / (e.level === undefined ? 1.78 : 2.9)));
        }
        y -= sink;
      }
      p.push(a, y, b);
      if (j < n && i < n) {
        let l = j * w + i;
        id.push(l, l + w, l + 1, l + 1, l + w, l + w + 1);
      }
    }
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(id);
  g.computeVertexNormals();
  let o = new T.Mesh(g, land);
  o.receiveShadow = true;
  return o;
}
const nearLand = [];
function distantGround() {
  let a = [],
    idx = [];
  for (let j = -38; j <= 36; j++)
    for (let i = -31; i <= 45; i++) {
      let k = cid(i, j),
        x = i * 128,
        z = j * 128;
      if (tiles.has(k)) continue;
      for (let q = 0; q < 4; q++)
        for (let p = 0; p < 4; p++) {
          let u = x + p * 32,
            v = z + q * 32,
            l = a.length / 3;
          a.push(
            u,
            sea(u, v),
            v,
            u + 32,
            sea(u + 32, v),
            v,
            u,
            sea(u, v + 32),
            v + 32,
            u + 32,
            sea(u + 32, v + 32),
            v + 32,
          );
          idx.push(l, l + 2, l + 1, l + 1, l + 2, l + 3);
        }
    }
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(a, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  scene.add(new T.Mesh(g, land));
  for (let [i, j] of data.terrain.keys) {
    let x = i * 128,
      z = j * 128;
    let low = terrainMesh(x, z, 16, 8);
    scene.add(low);
    nearLand.push({ x: x + 64, z: z + 64, low, hi: null });
  }
}
function groundLod(pos) {
  for (let t of nearLand) {
    let close = d2(t, pos) < (level === 0 ? 150 : 230) ** 2;
    if (close && !t.hi) {
      t.hi = terrainMesh(t.x - 64, t.z - 64, 64, 2);
      scene.add(t.hi);
    }
    t.low.visible = !close;
    if (t.hi) t.hi.visible = close;
  }
}
