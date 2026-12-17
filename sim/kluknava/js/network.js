const roadIndex = new Index(22),
  buildingIndex = new Index(24),
  nodes = [],
  pointIds = new Map(),
  roads = [],
  edges = [];
function node(p) {
  const id = p.x.toFixed(2) + ':' + p.z.toFixed(2);
  let n = pointIds.get(id);
  if (!n) {
    n = { ...p, i: nodes.length, links: [] };
    nodes.push(n);
    pointIds.set(id, n);
  }
  return n;
}
// Shape-preserving Hermite splines. Junction coordinates are never moved.
// Neighbouring road sections share a tangent where their endpoints meet.
const nodeKey = (p) => p.x.toFixed(2) + '/' + p.z.toFixed(2),
  adjacent = new Map();
for (const [kind, w, br, ref, raw] of data.lines) {
  if (kind > 3) continue;
  const l = unpack(raw);
  l.forEach((v, i) => {
    let k = nodeKey(v);
    if (!adjacent.has(k)) adjacent.set(k, []);
    for (let n of [l[i - 1], l[i + 1]]) if (n && dist(n, v) > 0.05) adjacent.get(k).push({ p: n, kind, ref });
  });
}
function makeCurve(line, kind, ref, bridge) {
  let n = line.length,
    out = [line[0]],
    length = 0;
  function tangent(i, dir) {
    let a = line[i],
      b = line[i + dir],
      l = dist(a, b);
    if (!l) return pt(0, 0);
    let u = pt((b.x - a.x) / l, (b.z - a.z) / l),
      c = line[i - dir];
    if (!c && kind < 4) {
      let best = 0.38;
      for (let h of adjacent.get(nodeKey(a)) || []) {
        let pc = h.p,
          score =
            -((pc.x - a.x) * u.x + (pc.z - a.z) * u.z) / dist(pc, a) + (ref && ref === h.ref ? 0.18 : 0);
        if (score > best && abs(h.kind - kind) <= 1) {
          c = pc;
          best = score;
        }
      }
    }
    if (!c || bridge) return offset(pt(0, 0), u.x, u.z, l);
    let m = dist(c, a) || 1,
      v = pt((a.x - c.x) / m, (a.z - c.z) / m),
      dot = u.x * v.x + u.z * v.z;
    if (dot < -0.35) return pt(0, 0);
    let size = l * clamp(0.5 + 0.5 * dot, 0.42, 1),
      t = clamp(sqrt(m / l) * 0.5, 0.07, 0.5);
    let w = mixpt(u, v, t);
    return offset(pt(0, 0), w.x, w.z, size / Math.max(0.5, Math.hypot(w.x, w.z)));
  }
  for (let i = 1; i < n; i++) {
    const a = line[i - 1],
      b = line[i],
      d = dist(a, b);
    if (d < 0.02) continue;
    const u = tangent(i - 1, 1),
      v = tangent(i, -1);
    const step = kind < 4 ? (kind === 3 ? 2.45 : 1.75) : kind === 6 || kind === 7 ? 2.7 : 7;
    const samples = Math.max(1, Math.ceil(d / step));
    for (let j = 1; j <= samples; j++) {
      let t = j / samples,
        s = 1 - t,
        p = b;
      if (j < samples) {
        let h = mixpt(a, b, t * t * (1 + 2 * s));
        p = pt(h.x + u.x * t * s * s + v.x * t * t * s, h.z + u.z * t * s * s + v.z * t * t * s);
        let f = foot(p, a, b),
          limit = kind < 2 ? 1.32 : kind < 4 ? 0.61 : 2,
          delta = dist(f, p);
        if (delta > limit) p = mixpt(f, p, limit / delta);
        if (kind < 4 && !inside(p, boundary)) p = mixpt(a, b, t);
      }
      length += dist(out[out.length - 1], p);
      out.push(p);
    }
  }
  return { path: out, length };
}
for (const [kind, w, bridge, ref, p] of data.lines) {
  const original = unpack(p),
    { path, length } = makeCurve(original, kind, ref, bridge);
  // The nominal 4.95 m carriageway intersects the mapped outbuilding south
  // of no. 522. Ease the centreline locally, retaining both junctions.
  if (kind === 2)
    for (let q of path) {
      if (q.x > -10 && q.x < 12 && q.z > 196 && q.z < 240) {
        q.x -= 2.51 * (0.5 + 0.5 * cos(((q.z - 218) * pi) / 22));
      }
    }
  let rd = { kind, w, bridge, ref, path, length, line: path };
  roads.push(rd);
  if (kind <= 3) {
    rd.path = path.map(node);
    for (let i = 1; i < rd.path.length; i++) {
      let a = rd.path[i - 1],
        b = rd.path[i],
        d = dist(a, b);
      if (a === b) continue;
      let e = { a, b, d, rd };
      a.links.push(e);
      b.links.push(e);
      edges.push(e);
      roadIndex.add(e, a, b, 15);
    }
  }
}
const spawn = pt(-284.21, -70.58),
  other = (e, n) => (n === e.a ? e.b : e.a);
let root = nodes.reduce((a, b) => (d2(a, spawn) < d2(b, spawn) ? a : b)),
  todo = [root];
root.inNet = true;
for (let n of todo)
  for (let e of n.links) {
    let to = other(e, n);
    if (!to.inNet) {
      to.inNet = true;
      todo.push(to);
    }
  }
function nearest(p, network = true) {
  let list = roadIndex.at(p),
    mn = Infinity,
    best,
    q;
  function check(e) {
    if (network && !e.a.inNet) return;
    let f = foot(p, e.a, e.b),
      d = d2(p, f);
    if (d < mn) {
      mn = d;
      best = e;
      q = f;
    }
  }
  for (let e of list) check(e);
  if (!best || mn > 180) for (let e of edges) check(e);
  return { e: best, q, d: sqrt(mn), n: d2(q, best.a) < d2(q, best.b) ? best.a : best.b };
}
function directions(dest) {
  const D = new Float64Array(nodes.length).fill(Infinity),
    cost = new Float64Array(nodes.length).fill(Infinity),
    next = new Int32Array(nodes.length).fill(-1),
    Q = [[0, dest]];
  D[dest.i] = cost[dest.i] = 0;
  while (Q.length) {
    let [d, u] = Q.pop();
    if (d > cost[u.i]) continue;
    for (let e of u.links) {
      // Prefer the main road over near-equal shortcuts with very tight turns.
      // Keep reported distance and courier earnings in actual route metres.
      let v = other(e, u),
        onward = nodes[next[u.i]];
      let r = d + e.d * [1, 1, 1.058, 1.22][e.rd.kind];
      if (onward && u.links.length > 2) {
        const dot =
          ((u.x - v.x) * (onward.x - u.x) + (u.z - v.z) * (onward.z - u.z)) / (e.d * dist(u, onward));
        if (dot < -0.42) r += 75;
        else if (dot < 0.42) r += 6;
      }
      if (r >= cost[v.i]) continue;
      cost[v.i] = r;
      D[v.i] = D[u.i] + e.d;
      next[v.i] = u.i;
      let a = 0,
        b = Q.length;
      while (a < b) {
        let m = (a + b) >> 1;
        if (Q[m][0] > r) a = m + 1;
        else b = m;
      }
      Q.splice(a, 0, [r, v]);
    }
  }
  return { D, next };
}
const byNumber = new Map(),
  buildings = [],
  customers = [];
for (let h of houses) {
  let [num, height, src, roof, rh, color, ang, use, name, shape, area, id] = h,
    p = unpack(shape),
    x = p.map((a) => a.x),
    z = p.map((a) => a.z);
  let bl = {
    num,
    height,
    src,
    roof,
    rh,
    color,
    ang,
    use,
    name,
    p,
    area,
    id,
    x: (Math.min(...x) + Math.max(...x)) / 2,
    z: (Math.min(...z) + Math.max(...z)) / 2,
  };
  buildings.push(bl);
  buildingIndex.add(bl, pt(Math.min(...x), Math.min(...z)), pt(Math.max(...x), Math.max(...z)), 4);
  if (num) {
    byNumber.set(num, bl);
    bl.stop = nearest(bl);
    if (
      bl.stop.d < 30 &&
      bl.stop.d > 3 &&
      area > 42 &&
      ['individualResidence', 'residential', 'yes', 'house'].includes(use) &&
      !['201', '493', '176', '178', '294', '3'].includes(num)
    )
      customers.push(bl);
  }
}
for (let [num, x, z] of data.addresses)
  if (!byNumber.has(num)) byNumber.set(num, { x, z, num, stop: nearest(pt(x, z)), point: true });
function onBuilding(p, pad = 0.5) {
  for (let bl of buildingIndex.at(p)) {
    if (inside(p, bl.p)) return bl;
    if (pad)
      for (let i = 0; i < bl.p.length; i++)
        if (d2(p, foot(p, bl.p[i], bl.p[(i + 1) % bl.p.length])) < pad * pad) return bl;
  }
}
