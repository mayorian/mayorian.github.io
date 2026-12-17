function roofColor(hex) {
  let r = parseInt(hex.slice(0, 2), 16),
    g = parseInt(hex.slice(2, 4), 16),
    b = parseInt(hex.slice(4), 16);
  return r > g * 1.27
    ? r > 175
      ? 0xe07748
      : 0xb45d46
    : r > g * 1.1
      ? 0x9b6953
      : b > r * 1.25
        ? 0x6a8490
        : g > r * 1.18
          ? 0x6a8777
          : r > 170
            ? 0xbfc4c5
            : r < 85
              ? 0x505054
              : 0x888280;
}
const stores = { 176: 0, 493: 1, 201: 2, 294: 3, 178: 4, 734: 5 };
function tower(g, p, y, r, h, wall, cap, church = false) {
  let n = church ? 4 : 8,
    theta = church ? 0.137 : 0.1;
  function ring(a, b, x, z, c, k = 0) {
    for (let i = 0; i < n; i++) {
      let point = (j, w, H) => [
          p.x + cos(theta + (j * TAU) / n) * w,
          H,
          p.z + sin(theta + (j * TAU) / n) * w,
        ],
        a1 = point(i, a, x),
        a2 = point(i + 1, a, x);
      g.quad(solid, a1, a2, point(i + 1, b, z), point(i, b, z), c);
      if (k) {
        let s = pt(a1[0], a1[2]),
          t = pt(a2[0], a2[2]),
          f = (q) => offset(q, q.x - p.x, q.z - p.z, 0.014);
        pane(g, f(mixpt(s, t, 0.385)), f(mixpt(s, t, 0.615)), x + (z - x) * 0.43, church ? 2.45 : 1.55, 3);
      }
    }
  }
  ring(r, r, y - 3, y + h, wall, 1);
  ring(r * 1.06, r * 1.06, y + h - 0.6, y + h, 0xeee1c5);
  ring(r * 1.04, r * 1.06, y + 0.18, y + 0.8, 0xb7aa95);
  ring(r * 1.034, r * 1.04, y + h * 0.54, y + h * 0.54 + 0.165, 0xe2ddd1);
  ring(r * 1.13, r * 1.13, y + h - 0.12, y + h + 0.09, 0xf5ebd9);
  if (church) {
    n = 8;
    let at = y + h;
    for (let [a, b, x, z] of [
      [1.14, 0.65, 0, 1.35],
      [0.65, 0.85, 1.35, 2.52],
      [0.85, 0.78, 2.52, 3.8],
      [0.78, 0.4, 3.8, 5],
      [0.4, 0.32, 5, 6.6],
      [0.51, 0.19, 6.6, 7.8],
      [0.19, 0.01, 7.8, 9.3],
    ])
      ring(r * a, r * b, at + x, at + z, cap);
    g.beam([p.x, at + 9, p.z], [p.x, at + 11, p.z], 0.07, 0x825524);
    g.beam([p.x - 0.58, at + 10.38, p.z], [p.x + 0.58, at + 10.38, p.z], 0.059, 0x825524);
  } else {
    let last = 1.14,
      at = 0;
    for (let [rad, v] of [
      [0.98, 0.13],
      [0.93, 0.36],
      [0.9, 0.68],
      [0.74, 0.94],
      [0.49, 1.1],
      [0.19, 1.19],
      [0.09, 1.35],
      [0.1, 1.45],
      [0, 1.55],
    ]) {
      ring(last * r, rad * r, y + h + at * r, y + h + v * r, cap);
      last = rad;
      at = v;
    }
    g.beam(xyz(p, y + h + r * 1.31), xyz(p, y + h + r * 1.69), 0.04, 0xbd9459);
  }
}
function house(g, bl) {
  let { p, num, height: h, use, ang, rh, roof, area } = bl;
  const church = num === '173',
    palace = num === '178',
    chapel = num === '672',
    shop = stores[num] !== undefined;
  const style = bl.style;
  bl.trim = [];
  seed = (Math.imul(Math.round(bl.x * 100), 53661213) ^ Math.imul(Math.round(bl.z * 100), 1607683)) >>> 0;
  if (palace) {
    manorHouse(g, bl);
    return;
  }
  let shed = !num && (area < 90 || use === 'ancillary');
  roof = church || chapel ? 'gabled' : style.shape;
  const flat = roof === 'flat';
  let base = Y(bl),
    floor = Math.min(...p.map(Y)),
    low = Math.min(floor, base) - 3,
    wallcol = shed ? (rnd() < 0.6 ? 0xccc0a9 : 0xb5aba3) : style.walls;
  let rc = style.cap,
    u = pt(cos(ang), sin(ang)),
    v = pt(-u.z, u.x),
    dot = (a, b) => a.x * b.x + a.z * b.z;
  let us = p.map((a) => dot(a, u)),
    vs = p.map((a) => dot(a, v)),
    v0 = Math.min(...vs),
    v1 = Math.max(...vs),
    w = Math.max(0.001, (v1 - v0) / 2),
    vc = v0 + w,
    ul = Math.min(...us),
    ur = Math.max(...us);
  if (church || chapel) {
    wallcol = church ? 0xfff9ea : 0xffe6be;
    h = church ? 15 : 7.7;
    rc = church ? 0x99b5a7 : 0x536e65;
  }
  rh = flat ? 0.17 : Math.max(0.35, Math.min(rh || Math.min(w * 0.74, h * 0.414, 4.7), h - 2.68));
  const eave = base + Math.max(2.2, h - rh),
    stories = clamp(Math.floor((eave - base + 0.35) / 2.92), 1, 3);
  let near = bl.stop ? bl.stop.q : nearest(bl, false).q;
  let front = 0,
    best = 1e8;
  for (let i = 0; i < p.length; i++) {
    let a = p[i],
      b = p[(i + 1) % p.length],
      L = dist(a, b);
    if (L < 2.1) continue;
    let d = dist(foot(near, a, b), near) + 3 / L;
    if (d < best) {
      front = i;
      best = d;
    }
  }
  let idx = Math.floor(rnd() * 6);
  // A shared mitre is essential where sloping bargeboards meet the eave.
  let mitres = p.map((q, i) => {
    const a = p[(i + p.length - 1) % p.length],
      z = p[(i + 1) % p.length];
    const n = (s, t) => {
      let l = dist(s, t) || 1,
        dx = (t.x - s.x) / l,
        dz = (t.z - s.z) / l;
      let sign = inside(offset(mixpt(s, t, 0.5), -dz, dx, 0.02), p) ? -1 : 1;
      return pt(-dz * sign, dx * sign);
    };
    let u = n(a, q),
      v = n(q, z);
    return offset(q, u.x + v.x, u.z + v.z, 0.27 / Math.max(0.63, 1 + dot(u, v)));
  });
  const hip = roof === 'hipped' || roof === 'pyramidal';
  const metallic = style.metal || church || chapel;
  const surfaceMat = flat ? cement : metallic ? sheet : clay;
  const roofTint = new T.Color(rc);
  if (!flat && !metallic) roofTint.multiply(new T.Color(2.42, 3.54, 6.45));
  if (flat) roofTint.multiplyScalar(2.44);
  const hipSpan = Math.max(0.001, Math.min(w, (ur - ul) * 0.5));
  const pitch = (q) =>
    flat
      ? 0
      : roof === 'skillion'
        ? ((dot(q, v) - v0) * 0.5) / w
        : Math.max(
            0,
            Math.min(
              1 - abs(dot(q, v) - vc) / w,
              hip ? Math.min(dot(q, u) - ul, ur - dot(q, u)) / hipSpan : 1,
            ),
          );
  const roofY = (q) => eave + rh * pitch(q);
  function topEdge(a, b) {
    let x = dot(a, v) - vc,
      y = dot(b, v) - vc;
    let pts = [a, b];
    if (!flat && x * y < -0.00001) pts.splice(1, 0, mixpt(a, b, x / (x - y)));
    if (hip) {
      for (const cut of hipCuts) {
        let t = [pts[0]];
        for (let j = 1; j < pts.length; j++) {
          let A = pts[j - 1],
            B = pts[j],
            c = cut(A),
            d = cut(B);
          if (c * d < -0.00001) t.push(mixpt(A, B, c / (c - d)));
          t.push(B);
        }
        pts = t;
      }
    }
    return pts;
  }
  const hipCuts = [
    (q) => dot(q, u) - ul - hipSpan + (abs(dot(q, v) - vc) * hipSpan) / w,
    (q) => ur - dot(q, u) - hipSpan + (abs(dot(q, v) - vc) * hipSpan) / w,
    (q) => dot(q, u) - (ul + ur) * 0.5,
  ];
  const baseHeight = church
    ? 0.9
    : shop
      ? 0.39
      : clamp(0.42 + (base - floor) * 0.36 + rnd() * 0.29, 0.44, 0.86);
  const houseTone = church ? 0xd4cabc : style.base;
  for (let i = 0; i < p.length; i++) {
    let a = p[i],
      b = p[(i + 1) % p.length],
      L = dist(a, b);
    if (L < 0.01) continue;
    let dx = (b.x - a.x) / L,
      dz = (b.z - a.z) / L,
      flip = inside(offset(mixpt(a, b, 0.5), -dz, dx, 0.05), p) ? -1 : 1;
    let f = (s, t = 0) => pt(a.x + dx * s - dz * t * flip, a.z + dz * s + dx * t * flip),
      frontSide = i === front;
    g.face(plaster, a, b, low, eave, wallcol, L / 4, (eave - low) / 4);
    const foundation = style.stone && !shed ? dressed : cement;
    const baseTint = new T.Color(houseTone).multiplyScalar(foundation === cement ? 5.7 : 1.55);
    g.face(
      foundation,
      f(0, 0.022),
      f(L, 0.022),
      low,
      base + baseHeight,
      baseTint,
      L / 2.5,
      (base + baseHeight - low) / 2.5,
    );
    if (!shed) {
      g.face(solid, f(0, 0.033), f(L, 0.033), base + baseHeight - 0.03, base + baseHeight + 0.024, 0x948879);
      g.face(
        solid,
        f(0, 0.032),
        f(L, 0.032),
        eave - (flat ? 0.29 : 0.14),
        eave + 0.025,
        flat ? rc : 0xd9cbb9,
      );
      if (stories > 1 && style.mid && !shop && !church) {
        let split = base + (eave - base) / stories;
        g.face(
          plaster,
          f(0, 0.012),
          f(L, 0.012),
          base + baseHeight,
          split,
          new T.Color(wallcol).lerp(rgb(0xffefd4), 0.47),
          L / 3.2,
          0.96,
        );
        g.face(solid, f(0, 0.037), f(L, 0.037), split - 0.108, split + 0.032, 0xf9efdf);
      }
    }
    let edge = topEdge(a, b);
    for (let j = 1; j < edge.length; j++) {
      let c = edge[j - 1],
        d = edge[j],
        cy = roofY(c),
        dy = roofY(d),
        c1 = j === 1 ? mitres[i] : f(dist(a, c), 0.27),
        d1 = j === edge.length - 1 ? mitres[(i + 1) % p.length] : f(dist(a, d), 0.27);
      if (cy > eave + 0.01 || dy > eave + 0.01)
        g.quad(plaster, xyz(c, eave - 0.02), xyz(d, eave - 0.02), xyz(d, dy), xyz(c, cy), wallcol);
      g.quad(
        solid,
        xyz(c, cy - 0.174),
        xyz(d, dy - 0.174),
        xyz(d1, dy - 0.174),
        xyz(c1, cy - 0.174),
        0x6a5845,
      );
      g.quad(solid, xyz(c, cy + 0.01), xyz(d, dy + 0.01), xyz(d1, dy + 0.02), xyz(c1, cy + 0.02), rc);
      g.quad(
        solid,
        xyz(c1, cy - 0.18),
        xyz(d1, dy - 0.18),
        xyz(d1, dy + 0.025),
        xyz(c1, cy + 0.025),
        0x423e3a,
      );
    }
    if (L < 2.05) continue;
    if (frontSide && +num)
      decalFace(
        g,
        numbers,
        f(0.35 - 0.17 * flip, 0.127),
        f(0.35 + 0.17 * flip, 0.127),
        base + 1.6,
        0.235,
        ((num % 40) * 51 + 1) / 2048,
        1 - (Math.floor(num / 40) * 35 + 34) / 1024,
        0.0239,
        0.032,
      );
    if (frontSide && shop && L > 2.65) {
      let ww = Math.min(L - 0.4, 6);
      sign(g, f((L - ww * flip) / 2, 0.145), f((L + ww * flip) / 2, 0.145), base + 2.88, 1.06, stores[num]);
      g.quad(
        solid,
        xyz(f(0.1, 0.06), base + 2.87),
        xyz(f(L - 0.1, 0.06), base + 2.87),
        xyz(f(L - 0.1, 1.08), base + 2.65),
        xyz(f(0.1, 1.08), base + 2.65),
        num === '176' ? 0x39383a : 0x733231,
      );
    }
    const run = {
      f,
      L,
      frontSide,
      style,
      base,
      baseHeight,
      church,
      chapel,
      num,
      shed,
      shop,
      flat,
      hip,
      rc,
      idx,
      eave,
      stories,
      roofY,
      flip,
    };
    facade(g, bl, run);
  }
  const shape = p.map((a) => new T.Vector2(a.x, a.z)),
    tris = T.ShapeUtils.triangulateShape(shape, []);
  function split(poly, test, sign) {
    let result = [];
    for (let i = 0; i < poly.length; i++) {
      let a = poly[i],
        b = poly[(i + 1) % poly.length],
        A = test(a) * sign,
        B = test(b) * sign;
      if (A >= 0) result.push(a);
      if (A * B < 0) result.push(mixpt(a, b, A / (A - B)));
    }
    return result;
  }
  for (let tri of tris) {
    let polys = [tri.map((i) => p[i])],
      cuts = flat ? [] : [(q) => dot(q, v) - vc];
    if (hip) cuts.push(...hipCuts);
    for (let cut of cuts)
      polys = polys.flatMap((a) => [split(a, cut, 1), split(a, cut, -1)]).filter((a) => a.length > 2);
    for (let ar of polys)
      for (let i = 2; i < ar.length; i++) {
        let pp = [ar[0], ar[i - 1], ar[i]],
          co = pp.map((q) => xyz(q, roofY(q) + 0.025)),
          center = mixpt(mixpt(pp[0], pp[1], 0.5), pp[2], 0.333),
          slopeEnd =
            hip &&
            Math.min(dot(center, u) - ul, ur - dot(center, u)) / hipSpan < 1 - abs(dot(center, v) - vc) / w,
          flipV = slopeEnd ? (dot(center, u) < (ul + ur) / 2 ? 1 : -1) : dot(center, v) < vc ? 1 : -1,
          uv = pp.map((q) => [dot(q, slopeEnd ? v : u) / 3.35, (dot(q, slopeEnd ? u : v) * flipV) / 3.01]);
        g.tri(surfaceMat, ...co, roofTint, uv);
      }
  }
  if (!flat && !shed && !shop && area > 55 && w > 2.3 && !church && !chapel) {
    let t = mixpt(bl, p[0], 0.36);
    if (inside(t, p)) {
      let y = roofY(t);
      g.beam(xyz(t, y - 0.69), xyz(t, y + 1.29), 0.411, 0xffe7d6, brick, 4);
      g.beam(xyz(t, y + 1.32), xyz(t, y + 1.56), 0.169, 0x524c42, solid, 6);
      g.beam(xyz(t, y + 1.2), xyz(t, y + 1.35), 0.47, 0x514b45, solid, 4);
    }
  }
  if (church) tower(g, pt(-155, 25.9), base, 4.6, 17.2, 0xfff8ea, 0x445652, true);
  if (chapel) tower(g, bl, base, 1.3, 7.1, 0xffeac6, 0x4a695e);
  if (!flat && !shed && !hip && w > 2.65) {
    const fromUV = (s, d) => pt(u.x * s + v.x * d, u.z * s + v.z * d);
    const start = fromUV(ul + 0.24, vc),
      end = fromUV(ur - 0.24, vc);
    if (inside(start, p) && inside(end, p))
      g.beam(xyz(start, eave + rh + 0.02), xyz(end, eave + rh + 0.02), 0.113, rc, solid, 6);
  }
}
