const T = THREE,
  $ = (s) => document.getElementById(s),
  pi = Math.PI,
  TAU = 2 * pi,
  sin = Math.sin,
  cos = Math.cos,
  atan = Math.atan2,
  sqrt = Math.sqrt,
  abs = Math.abs,
  clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n)),
  lerp = (a, b, t) => a + (b - a) * t,
  angle = (a) => atan(sin(a), cos(a)),
  vec = (...a) => new T.Vector3(...a),
  d2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2,
  dist = (a, b) => sqrt(d2(a, b)),
  pt = (x, z) => ({ x, z }),
  mixpt = (a, b, t) => pt(lerp(a.x, b.x, t), lerp(a.z, b.z, t)),
  offset = (a, dx, dz, s = 1) => pt(a.x + dx * s, a.z + dz * s);
let seed = 2572;
function rnd() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const icons = {
  day: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  night: 'M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z',
  lamps: 'M12 5Q8 12 12 19Q22 19 22 12Q22 5 12 5ZM7 7 2 9m5 3-5 2m5 3-5 2',
  logo: '<path d="M4 13 14 3l7 1-2 7L9 21l1-8H4Z" fill="currentColor" stroke="none"/><path d="m3 8 4-4M3 19l3-3m9 4 5-5"/>',
  wallet: 'M20 8H5a2 2 0 0 1 0-4h13v4M3 6v12a2 2 0 0 0 2 2h15V8M21 12h-4a2 2 0 0 0 0 4h4z',
  box: 'm3 7 9-5 9 5v10l-9 5-9-5zm0 0 9 5 9-5m-9 5v10M7 5l9 5v4',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
  cam: '<rect x="2" y="6" width="20" height="15" rx="3"/><path d="m7 6 2-3h6l2 3"/><circle cx="12" cy="13" r="4"/>',
  mute: 'M11 4 6 9H2v6h4l5 5zM16 10l5 5m0-5-5 5',
  audio: 'M11 4 6 9H2v6h4l5 5zM15 8q4 4 0 8m3-11q7 7 0 14',
  full: 'M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="3.1"/>',
  close: 'm6 6 12 12M6 18 18 6',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  route:
    '<circle cx="5" cy="17" r="3"/><circle cx="19" cy="7" r="3"/><path d="M8 17h10a2.5 2.5 0 1 0 0-5H6a2.5 2.5 0 0 1 0-5h10"/>',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  left: 'm15 5-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  up: 'm5 15 7-7 7 7',
  down: 'm5 9 7 7 7-7',
  straight: 'M12 21V3m-7 7 7-7 7 7',
  turn: 'M6 21v-9q0-4 4-4h10m-5-5 5 5-5 5',
  back: 'M6 21V9a6 6 0 0 1 12 0v9m-4-4 4 4 4-4',
  brake: '<circle cx="12" cy="12" r="7"/><path d="M10 15V9h3a2 2 0 1 1 0 4h-3M4 5q-5 7 0 14M20 5q5 7 0 14"/>',
  ok: 'm4 12 5 5L20 6',
  find: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  loc: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M2 12h3m14 0h3M12 2v3m0 14v3"/>',
  flag: 'M5 22V4q4-3 8 0t7 0v10q-4 3-7 0t-8 0',
  store: 'M4 10v11h16V10M4 3h16l2 6q0 5-5 2-2 2-5 0-3 2-5 0-5 3-5-2zM9 21v-6h6v6',
  pizza:
    '<g stroke="#7e3b1a" transform="rotate(-16 12 12)"><path d="M4 6Q12 1 20 6l-8 16Z" fill="#ffcf51"/><path d="M4 6Q12 1 20 6" stroke-width="3.4" stroke="#f59b46"/><circle cx="10" cy="8" r="1.7" fill="#e34428" stroke="none"/><circle cx="14" cy="12" r="1.6" fill="#d93a23" stroke="none"/><path d="m13 7 2 1m-5 4 1 1" stroke="#428441"/></g>',
  shop: '<path stroke="#724e2c" fill="#ffbc5f" d="M5 9h14l2 12H3Z"/><path d="M10 10Q6 10 5 3q5-1 6 6M14 9l2-6q1-2 3-1t0 4l-2 3" fill="#8ad648" stroke="#619741"/><path d="M9 13c0 5 6 5 6 0" stroke="#895124"/><circle cx="12" cy="8" r="2" fill="#f35f41" stroke="none"/>',
  pub: '<path d="M15 8h4q4 1 2 6l-4 2" stroke="#ffe0a6" stroke-width="2.5"/><path d="M4 6h13v13q0 2-2 2H6q-2 0-2-2Z" fill="#f4a12d" stroke="#dd741a"/><path d="M7 11v6m4-6v6m3-6v6" stroke="#ffe2a1"/><path d="M4 9Q0 6 4 4q2-4 6-1 4-3 6 1 6 1 2 5Q15 7 13 9q-3-2-5 0-2-2-4 0" fill="#fff5df" stroke="#fff5df"/>',
  meal: '<path d="M3 13a9 9 0 0 0 18 0Z" fill="#e9f1fb" stroke="#adbfda"/><path d="M4 13h16" stroke="#ffb135" stroke-width="3"/><path d="M8 9Q5 6 9 3m4 5q-2-2 1-5m2 10 5-7" stroke="#ffce76"/>',
};
function icon(k, flip = false) {
  let i = icons[k];
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true"' +
    (flip ? ' style="transform:scaleX(-1)"' : '') +
    '>' +
    (i.startsWith('<') ? i : '<path d="' + i + '"/>') +
    '</svg>'
  );
}
document.querySelectorAll('[data-ico]').forEach((e) => (e.innerHTML = icon(e.dataset.ico)));
const progress = async (p, s) => {
  document.querySelector('#loadbar i').style.width = p + '%';
  $('loadtext').textContent = s;
  await new Promise((r) => setTimeout(r, 20));
};
const world = $('world');
let renderer;
try {
  renderer = new T.WebGLRenderer({
    canvas: world,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
} catch {
  throw new Error('Otvor súbor v aktuálnom prehliadači so zapnutým WebGL a hardvérovou akceleráciou.');
}
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(54, 1, 0.052, 5100);
let level = matchMedia('(pointer:coarse)').matches ? 1 : 2;
function resize() {
  let w = innerWidth,
    h = innerHeight;
  camera.aspect = w / h;
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, level === 2 ? 1.6 : 1, Math.sqrt([960000, 1700000, 3200000][level] / (w * h))),
  );
  renderer.setSize(w, h, false);
  camera.updateProjectionMatrix();
}
resize();

const tex = {},
  loader = new T.TextureLoader();
const textures = Promise.all(
  Object.entries(sources).map(async ([name, url]) => {
    let t = await loader.loadAsync(url);
    t.colorSpace = name.endsWith('N') ? T.NoColorSpace : T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    tex[name] = t;
  }),
);
let expanded;
const heightReady = (async () => {
  const bytes = Uint8Array.from(atob(elevation), (c) => c.charCodeAt(0));
  expanded = new Int16Array(
    await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
  );
})();
let start = 0;
function grid(n) {
  const h = expanded.subarray(start, start + n * n);
  start += n * n;
  for (let i = 0; i < n; i++) for (let j = i * n + 1; j < i * n + n; j++) h[j] += h[j - 1];
  return h;
}
let base;
const tiles = new Map(),
  cid = (i, j) => i * 1000 + j;
async function initTerrain() {
  await heightReady;
  base = grid(1281);
  for (let [i, j] of data.terrain.keys) tiles.set(cid(i, j), grid(65));
}
function sea(x, z) {
  let i = Math.floor(x / 128),
    j = Math.floor(z / 128),
    a = tiles.get(cid(i, j)),
    n = a ? 65 : 1281;
  let u = a ? (x - i * 128) * 0.5 : clamp((x + 4096) / 8, 0, 1279.999),
    v = a ? (z - j * 128) * 0.5 : clamp((z + 5120) / 8, 0, 1279.999);
  a = a || base;
  let p = Math.floor(u),
    q = Math.floor(v),
    idx = p + n * q;
  u -= p;
  v -= q;
  return (
    (a[idx] +
      (a[idx + 1] - a[idx]) * u +
      (a[idx + n] - a[idx]) * v +
      (a[idx] - a[idx + 1] - a[idx + n] + a[idx + n + 1]) * u * v) *
    0.025
  );
}
const Y = (p) => sea(p.x, p.z),
  coord = (p, h = 0) => [p.x, Y(p) + h, p.z],
  xyz = (p, y) => [p.x, y, p.z];
function unpack(a) {
  let out = [];
  for (let i = 0; i < a.length; i += 2) out.push(pt(a[i] / 100, a[i + 1] / 100));
  return out;
}
const boundary = unpack(data.boundary);
function inside(p, ar) {
  let r = false;
  for (let i = 0, j = ar.length - 1; i < ar.length; j = i++) {
    let a = ar[i],
      b = ar[j];
    if (a.z > p.z != b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) r = !r;
  }
  return r;
}
function foot(p, a, b) {
  let dx = b.x - a.x,
    dz = b.z - a.z,
    t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1));
  return mixpt(a, b, t);
}
class Index {
  constructor(size) {
    this.s = size;
    this.b = new Map();
  }
  add(o, a, b = a, pad = 0) {
    let s = this.s;
    for (
      let i = Math.floor((Math.min(a.x, b.x) - pad) / s);
      i <= Math.floor((Math.max(a.x, b.x) + pad) / s);
      i++
    )
      for (
        let j = Math.floor((Math.min(a.z, b.z) - pad) / s);
        j <= Math.floor((Math.max(a.z, b.z) + pad) / s);
        j++
      ) {
        let k = cid(i, j);
        if (!this.b.has(k)) this.b.set(k, []);
        this.b.get(k).push(o);
      }
  }
  at(p) {
    return this.b.get(cid(Math.floor(p.x / this.s), Math.floor(p.z / this.s))) || [];
  }
}
