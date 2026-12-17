function surface(rd, p) {
  if (!rd?.bridge) return Y(p);
  let a = rd.path[0],
    b = rd.path[rd.path.length - 1],
    len = d2(a, b) || 1,
    t = clamp(((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / len);
  return lerp(Y(a), Y(b), t) + 4 * t * (1 - t) * 0.18;
}

function street(g, rd, i) {
  const { path, kind: k, w, offsets: os, bridge: br, ref } = rd,
    a = path[i],
    b = path[i + 1],
    A = os[i],
    B = os[i + 1],
    half = w * 0.5,
    main = k < 2;
  const pa = (s, t = 0) => mixpt(offset(a, A.x, A.z, s), offset(b, B.x, B.z, s), t),
    L = B.s - A.s,
    roadP = (s, t = 0, h = 0) => {
      let p = pa(s, t),
        y = Y(p);
      if (br && k < 4) y = surface(rd, p);
      else if (k < 4 && abs(s) <= half + 0.14) y = lerp(Y(pa(0, t)), y, 0.19);
      else if (k === 6 || k === 7) {
        y = Math.min(y, Y(pa(0, t)));
        if (k === 6) y = lerp(rd.waterline[i], rd.waterline[i + 1], t);
      }
      return [p.x, y + h, p.z];
    };
  function ribbon(m, x1, x2, h, color, from = 0, to = 1, scale = 3) {
    let l = roadP(x1, from, h),
      r = roadP(x2, from, h),
      u = roadP(x2, to, h),
      v = roadP(x1, to, h);
    let uvs = [l, r, u, v].map((q) => [q[0] / scale, q[2] / scale]);
    if (m === water || m === asphalt) {
      let div = m === asphalt ? half : 1,
        lo = A.s + from * L,
        hi = A.s + to * L;
      uvs = [
        [x1 / div, lo],
        [x2 / div, lo],
        [x2 / div, hi],
        [x1 / div, hi],
      ];
    }
    g.quad(m, l, r, u, v, color, uvs);
  }
  if (k === 6 || k === 7) {
    let narrow = k === 7;
    const channel = narrow && (abs(path[0].x + 126) < 1.5 || abs(path[path.length - 1].x + 126) < 1.5);
    const lined = channel && a.z > -1107 && a.z < 119;
    const sideRail = channel && a.z > -1730 && a.z < 119;
    const widthAt = (s, t) =>
      narrow ? 1.1 + 0.093 * sin(s * 0.78 + t) + 0.079 * sin(0.43 * s + t * 5) : half;
    const edge = (side, t, pad = 0, up = 0) => {
      let d = t ? B.s : A.s,
        x = side * (widthAt(d, side) + pad);
      let v = roadP(x, t, narrow ? -0.094 : 0.033);
      if (narrow) v[1] = Y(t ? b : a) - (lined ? 0.235 : 0.119);
      v[1] += up;
      return v;
    };
    let l = edge(-1, 0),
      r = edge(1, 0),
      u = edge(1, 1),
      v = edge(-1, 1);
    let w = narrow ? 1 : half;
    g.quad(water, l, r, u, v, 0xbcdbdf, [
      [-w, A.s],
      [w, A.s],
      [w, B.s],
      [-w, B.s],
    ]);
    if (narrow) {
      for (let side of [-1, 1]) {
        let start = edge(side, 0),
          end = edge(side, 1),
          out = coord(pa(side * 1.72, 0), 0.046),
          other = coord(pa(side * 1.72, 1), 0.046);
        const uvs = [
          [0, A.s / 1.94],
          [0, B.s / 1.94],
          [0.465, B.s / 1.94],
          [0.465, A.s / 1.94],
        ];
        g.quad(rockBed, start, end, other, out, 0xcac9b8, uvs);
        let one = pa(side * 1.48, 0),
          two = pa(side * 1.48, 1);
        const mid = mixpt(one, two, 0.5);
        let unobstructed = clearRoad(one, 0.18) && clearRoad(two, 0.18) && clearRoad(mid, 0.18);
        let rail = sideRail && unobstructed && !clearRoad(mid, lined ? 8.45 : 5.08) && !isAccess(mid, 0.4);
        if (lined && unobstructed) {
          let aa = coord(one, 0.209),
            bb = coord(two, 0.209);
          g.quad(granite, start, end, bb, aa, 0xe3e6ee, [
            [A.s / 1.67, 0],
            [B.s / 1.67, 0],
            [B.s / 1.67, 0.43],
            [A.s / 1.67, 0.43],
          ]);
          g.beam(aa, bb, 0.105, 0x928e81, solid, 4);
        }
        if (rail) {
          let h = lined ? 0.197 : 0.044;
          let blue = a.z < -1010 ? 0x548fb8 : 0x32649b;
          g.beam(coord(one, h - 0.22), coord(one, h + 1.031), 0.041, blue, solid, 6);
          g.beam(coord(two, h - 0.22), coord(two, h + 1.031), 0.041, blue, solid, 6);
          for (let dy of [0.53, 1.027]) g.beam(coord(one, h + dy), coord(two, h + dy), 0.04, blue, solid, 6);
        } else if (
          channel &&
          unobstructed &&
          clearRoad(mid, 1.74) &&
          rnd() < 0.315 &&
          !onBuilding(mid, 1.23)
        ) {
          let p = pa(side * 2.15, 0.5);
          if (!isAccess(p, 1.26)) treeAt(g, p, 0.7 + rnd() * 1.64, 3);
        }
        if (!roadIndex.at(a).length || rnd() > 0.64) continue;
        let count = 1 + Math.floor(rnd() * 5);
        for (let k = 0; k < count; k++) {
          let t = rnd(),
            c = pa(side * (0.99 + 0.38 * rnd()), t),
            y = Y(pa(0, t)) - (lined ? 0.26 : 0.14),
            h = 0.065 + rnd() * 0.182;
          let ring = [],
            color = rnd() < 0.42 ? 0x99978a : 0x797065;
          for (let q = 0; q < 7; q++) {
            let f = (q * TAU) / 7,
              sz = h * (0.84 + 0.5 * rnd());
            ring.push([c.x + cos(f) * sz * 1.35, y - h * 0.28 + rnd() * h * 0.45, c.z + sin(f) * sz]);
          }
          let peak = [c.x + h * 0.35, y + h, c.z];
          for (let q = 0; q < 7; q++) g.tri(solid, ring[q], peak, ring[(q + 1) % 7], color);
        }
      }
    }
    return;
  }
  if (k === 8) {
    ribbon(stone, -1.8, 1.8, 0.12, 0x867a6b);
    for (let t of [-1, 1]) ribbon(solid, t * 0.72 - 0.07, t * 0.72 + 0.07, 0.2, 0xaaa79c);
    return;
  }
  if (k >= 4) {
    ribbon(k === 4 ? stone : walk, -half, half, 0.046, k === 4 ? 0xf9d7a3 : 0xf9f6ec);
    return;
  }
  const busy = (p) => p.links?.length > 2;
  const junction =
    busy(a) ||
    busy(b) ||
    (!i && a.links?.length === 2 && k >= 2) ||
    (i === path.length - 2 && b.links?.length === 2 && k >= 2);
  if (k === 0 || (k === 1 && ref === 3280)) {
    const step = k === 0 ? 19 : 31;
    if (!junction && !br && Math.floor(A.s / step) !== Math.floor(B.s / step)) {
      for (let j of [-1, 1]) {
        let p = pa(j * (half + 1.93)),
          q = pa(j * (half + 2.96));
        if (
          clearRoad(q, 1.84) &&
          !isAccess(q, 1.18) &&
          !onBuilding(q, 2) &&
          !inBrook(q, 1.06) &&
          ((k === 0 && rnd() < 0.87) || rnd() < 0.33)
        ) {
          treeAt(g, q, 1.22 + rnd() * 1.97, 3);
          if (clearRoad(p, 1.46)) treeAt(g, p, 0.66 + rnd() * 0.68, 4);
        }
      }
    }
  }
  let asphaltTone = main ? 0xcccfd4 : k === 2 ? 0xd4d3d1 : 0xd9d3ca;
  for (let side of [-1, 1]) {
    const path = (t, off) => roadP(side * (half + off), t, 0.064);
    const width = (s) => 0.342 + 0.092 * sin(s * 0.83) + 0.077 * sin(s * 1.46);
    const q = [path(0, -0.17), path(0, width(A.s)), path(1, width(B.s)), path(1, -0.17)];
    g.quad(
      gravel,
      ...q,
      0xabbccc,
      q.map((a) => [a[0] / 0.834, a[2] / 0.834]),
    );
  }
  ribbon(asphalt, -half, half, 0.115, asphaltTone, 0, 1, 5.1);
  if (
    L > 0.72 &&
    !junction &&
    !br &&
    k > 0 &&
    k < 3 &&
    a.z > -1900 &&
    a.z < 244 &&
    Math.floor(A.s / 64) !== Math.floor(B.s / 64)
  ) {
    const pos = (x, dist) => roadP(half * 0.29 + x, 0.5 + dist / L, 0.129);
    for (let i = 0; i < 14; i++) {
      const point = (n, r) => pos(cos((n * TAU) / 14) * r, sin((n * TAU) / 14) * r);
      g.tri(solid, pos(0, 0), point(i, 0.298), point(i + 1, 0.298), 0x525152);
      g.quad(solid, point(i, 0.297), point(i + 1, 0.297), point(i + 1, 0.344), point(i, 0.344), 0x37383a);
    }
    for (let i = -3; i <= 3; i++) {
      let z = i * 0.069,
        w = Math.sqrt(0.26 ** 2 - z ** 2);
      let top = (x, z) => {
        let p = pos(x, z);
        p[1] += 0.004;
        return p;
      };
      g.quad(solid, top(-w, z), top(w, z), top(w, z + 0.022), top(-w, z + 0.022), 0x424141);
    }
  }
  if (br === 2) {
    ribbon(boardsWood, -half, half, 0.189, 0xfff6e2, 0, 1, 2.1);
    for (let j = 0; j < L; j += 0.28)
      ribbon(solid, -half, half, 0.196, 0x4e3a2b, j / L, Math.min(1, (j + 0.016) / L));
    g.beam(roadP(-half - 0.14, 0, 3.45), roadP(half + 0.14, 0, 3.45), 0.142, 0xe6ccbc, boardsWood, 4);
    for (let t of [-1, 1]) {
      let x = t * (half + 0.13);
      const beam = (a, b, w, col = 0xffe6c6) => g.beam(a, b, w, col, boardsWood, 4);
      beam(roadP(x, 0, -0.17), roadP(x, 0, 3.55), 0.171);
      beam(roadP(x, 0, 0.4), roadP(x, 1, 3.4), 0.139, 0xe3c4a0);
      beam(roadP(x, 1, 0.4), roadP(x, 0, 3.4), 0.139, 0xe3c4a0);
      for (let h of [0.185, 0.49, 1.18, 3.45])
        beam(roadP(x, 0, h), roadP(x, 1, h), h === 0.185 ? 0.254 : 0.162);
      beam(roadP(x * 1.286, 0, 3.435), roadP(0, 0, 4.82), 0.127);
      beam(roadP(x, 0, 2.52), roadP(x * 0.58, 0, 3.494), 0.098);
      if (t > 0) beam(roadP(0, 0, 4.83), roadP(0, 1, 4.83), 0.086);
      for (let h of [0.5, 1.18, 3.32]) {
        g.beam(
          roadP(x - t * 0.179, 0, h - 0.053),
          roadP(x - t * 0.179, 0, h + 0.053),
          0.051,
          0x353639,
          solid,
          6,
        );
      }
      if (!i || i === path.length - 2) {
        let t0 = i ? 1 : 0;
        beam(roadP(x, t0, -0.19), roadP(x, t0, 3.55), 0.211);
        beam(roadP(x * 1.28, t0, 3.44), roadP(0, t0, 4.86), 0.165);
        if (t > 0)
          g.face(granite, pa(x, t0), pa(-x, t0), 39.6, surface(rd, pa(0, t0)) + 0.097, 0xd4c9b9, 1.8, 2.35);
      }
      g.quad(
        shingle,
        roadP(x * 1.24, 0, 3.45),
        roadP(x * 1.24, 1, 3.45),
        roadP(0, 1, 4.87),
        roadP(0, 0, 4.87),
        0xe2d6c6,
        [
          [0, A.s / 2.1],
          [0, B.s / 2.1],
          [1, B.s / 2.1],
          [1, A.s / 2.1],
        ],
      );
    }
    return;
  }
  let urban = k === 1 && ref === 3420 && a.z > -1820 && a.x > -547;
  for (let side of [-1, 1]) {
    let tail = side * (half + 0.1);
    if (k === 0 && !junction) ribbon(paint, (half - 0.24) * side, (half - 0.12) * side, 0.136, 0xe9e9de);
    let paved = urban && side < 0 && (a.x < -359 || (a.x > -193 && a.z > -972));
    if (
      paved &&
      !junction &&
      !br &&
      !onBuilding(pa(side * (half + 0.98)), 0.15) &&
      clearRoad(pa(side * (half + 1.1)), 0.21)
    ) {
      ribbon(walk, side * (half + 0.09), side * (half + 1.32), 0.235, 0xe0ebfa, 0, 1, 1.72);
      ribbon(cement, side * (half - 0.04), side * (half + 0.12), 0.247, 0xfaf9f4);
      for (let x of [(half - 0.04) * side, (half + 1.32) * side])
        g.quad(
          solid,
          roadP(x, 0, -0.08),
          roadP(x, 1, -0.08),
          roadP(x, 1, 0.245),
          roadP(x, 0, 0.245),
          0x928e85,
        );
    }
    if (paved && !junction && !br && L > 0.74 && Math.floor(A.s / 32) !== Math.floor(B.s / 32)) {
      const drain = (u, v, h) => roadP(side * (half - 0.301 + u), 0.5 + v / L, h);
      g.quad(
        solid,
        drain(-0.203, -0.28, 0.133),
        drain(0.203, -0.28, 0.133),
        drain(0.203, 0.28, 0.133),
        drain(-0.203, 0.28, 0.133),
        0x363837,
      );
      for (let j = -4; j <= 4; j++) {
        const v = j * 0.059;
        g.quad(
          solid,
          drain(-0.19, v, 0.138),
          drain(0.19, v, 0.138),
          drain(0.19, v + 0.023, 0.138),
          drain(-0.19, v + 0.023, 0.138),
          0x77756c,
        );
      }
    }
    if (urban && a.x >= -314 && a.x < -259 && side > 0) {
      let x = half + 1.12;
      g.quad(
        cement,
        roadP(x, 0, -0.55),
        roadP(x, 1, -0.55),
        roadP(x, 1, 1.31),
        roadP(x, 0, 1.31),
        new T.Color(2.64, 2.93, 3.2),
        [
          [A.s / 4, 0],
          [B.s / 4, 0],
          [B.s / 4, 1],
          [A.s / 4, 1],
        ],
      );
      g.beam(roadP(x, 0, -0.37), roadP(x, 0, 1.34), 0.097, 0xb4b3b0, solid, 4);
      g.beam(roadP(x, 0, 1.34), roadP(x, 1, 1.34), 0.097, 0x99978f, solid, 4);
      for (let h of [0.3, 0.64, 0.98, 1.26])
        g.beam(roadP(x - 0.035, 0, h), roadP(x - 0.035, 1, h), 0.012, 0x62615e, solid, 4);
    }
    if (urban && a.x >= -224 && a.x < -172 && side < 0) {
      let x = side * (half + (a.x > -193 ? 1.31 : 0.37));
      g.beam(roadP(x, 0, -0.2), roadP(x, 0, 1.15), 0.066, 0x214985, solid, 6);
      for (let h of [0.35, 0.66, 1.15]) g.beam(roadP(x, 0, h), roadP(x, 1, h), 0.055, 0x225bb0);
      g.quad(
        solid,
        roadP(x + 0.16, 0, 0.49),
        roadP(x + 0.16, 0, 0.78),
        roadP(x + 0.16, 1, 0.78),
        roadP(x + 0.16, 1, 0.49),
        0xa7b0b9,
      );
    }
    if (urban && a.x > -177 && a.x < -132 && side < 0 && !junction) {
      let x = side * (half + 2.01);
      g.quad(
        granite,
        roadP(x, 0, -1.23),
        roadP(x, 0, 1.81),
        roadP(x, 1, 1.81),
        roadP(x, 1, -1.23),
        0xdfd7ca,
        [
          [A.s / 2.42, 0],
          [A.s / 2.42, 1.34],
          [B.s / 2.42, 1.34],
          [B.s / 2.42, 0],
        ],
      );
      g.beam(roadP(x, 0, 1.81), roadP(x, 1, 1.81), 0.115, 0xbba690);
    }
    if (urban && a.x > -155 && a.x < -86 && side === 1 && !junction) {
      let x = side * (half + 0.81);
      if (clearRoad(pa(x), 0.49) && clearRoad(pa(x, 1), 0.49)) {
        g.quad(
          granite,
          roadP(x, 0, -0.55),
          roadP(x, 1, -0.55),
          roadP(x, 1, 1.09),
          roadP(x, 0, 1.09),
          0xe2e1d7,
          [
            [A.s / 2, 0],
            [B.s / 2, 0],
            [B.s / 2, 0.83],
            [A.s / 2, 0.83],
          ],
        );
        g.beam(roadP(x, 0, 1.11), roadP(x, 1, 1.11), 0.102, 0xb1a99c, solid, 4);
      }
    }
    if (br || (k === 0 && abs(Y(a) - Y(offset(a, A.x, A.z, side * 7))) > 1.3)) {
      let x = side * (half + 0.19);
      const fenceColor = br && k > 0 ? 0x4173a1 : 0x99a3ac;
      g.beam(roadP(x, 0, 0), roadP(x, 0, 1.14), 0.09, fenceColor, solid, 4);
      for (let y of [0.5, 1.08]) g.beam(roadP(x, 0, y), roadP(x, 1, y), 0.068, fenceColor, solid, 4);
    }
    const localLine =
      k === 2 &&
      ((a.x < 300 && a.z < 260 && a.z > -1900) || (a.x > 890 && a.x < 1270 && a.z > 450 && a.z < 850));
    if (
      !junction &&
      !br &&
      (main || localLine) &&
      side === (urban ? -1 : 1) &&
      Math.floor(A.s / 34) !== Math.floor(B.s / 34)
    ) {
      let x = tail + side * (urban ? 1.13 : 0.83),
        p = pa(x),
        y = Y(p);
      if (onBuilding(p, 0.52) || nearest(p, false).d < half + 0.2 || inBrook(p, 0.6) || isAccess(p)) continue;
      if (urban || localLine) {
        g.beam(xyz(p, y - 0.3), xyz(p, y + 7.4), 0.119, 0x989d9a);
        g.beam(xyz(p, y + 6.84), xyz(p, y + 7.13), 0.134, 0x76736b, solid, 6);
        g.beam(roadP(x - 0.38, 0, 6.88), roadP(x + 0.38, 0, 6.88), 0.035, 0x353639, solid, 4);
        let lamp = roadP(x - side * 1.6, 0, 7.86);
        g.beam(xyz(p, y + 7.36), lamp, 0.061, 0x757d83);
        g.beam(lamp, roadP(x - side * 2.37, 0, 7.82), 0.167, 0x535f68, solid, 5);
        addLamp(roadP(x - side * 2.07, 0, 7.63));
        let last = os.findIndex((v) => Math.floor(v.s / 34) === Math.floor(A.s / 34));
        if (last > 0) {
          let f = offset(path[last - 1], os[last - 1].x, os[last - 1].z, x);

          if (
            onBuilding(f, 0.52) ||
            inBrook(f, 0.6) ||
            isAccess(f) ||
            nearest(f, false).d < half + 0.2 ||
            busy(path[last - 1]) ||
            busy(path[last]) ||
            dist(f, p) > 39
          )
            continue;
          for (let cord of [-0.29, 0.29]) {
            let step = (t) => {
              let q = offset(mixpt(f, p, t), A.x, A.z, cord);
              return xyz(q, lerp(Y(f), y, t) + 6.88 - 4 * t * (1 - t) * (cord < 0 ? 0.46 : 0.627));
            };
            for (let s = 0; s < 5; s++) g.beam(step(s / 5), step((s + 1) / 5), 0.016, 0x33363a, solid, 3);
          }
        }
      } else {
        g.beam(xyz(p, y), xyz(p, y + 1), 0.093, 0xffffff, solid, 4);
        g.beam(xyz(p, y + 0.62), xyz(p, y + 0.85), 0.098, 0x242526, solid, 4);
      }
    }
  }
  if (urban && a.x > -240 && a.x < -140) ribbon(paint, -0.053, 0.053, 0.138, 0xdedbc8);
  else if (k === 0 && !junction) {
    let t = A.s % 8;
    for (let s = -t; s < L; s += 8) {
      if (s + 3 > 0)
        ribbon(paint, -0.067, 0.067, 0.14, 0xf8f5e5, Math.max(0, s / L), Math.min(1, (s + 3) / L));
    }
  }
}
function populate(c) {
  seed = (c.key * 1987 + 17638) >>> 0;
  let obj = new T.Group(),
    g = new Batch();
  for (let [r, i] of c.parts) street(g, r, i);
  for (let b of c.build) house(g, b);
  villageObjects(g, c);
  treesAt(g, c);
  for (let b of c.build) garden(g, b);
  g.finish(obj);
  scene.add(obj);
  c.mesh = obj;
}
let lastLod = pt(5e4, 5e4);
function refresh(p, immediate = false) {
  let r = [185, 266, 365][level];
  if (!immediate && d2(p, lastLod) < 81) return;
  lastLod = pt(p.x, p.z);
  groundLod(p);
  woodlandLod(p);
  for (let c of decor.values()) {
    let d = d2(c, p);
    if (d < r * r && !c.mesh) populate(c);
    const detailRadius = [102, 136, 172][level];
    if (d < detailRadius ** 2 && !c.close && c.mesh) streetDetail(c);
    if (c.close) {
      c.close.visible = d < detailRadius ** 2;
      if (d > (detailRadius + 102) ** 2) {
        c.close.children.forEach((t) => t.geometry.dispose());
        scene.remove(c.close);
        c.close = null;
      }
    }
    if (c.mesh) {
      c.mesh.visible = d < r * r;
      if (d > (r + 220) ** 2) {
        c.mesh.children.forEach((t) => t.geometry.dispose());
        scene.remove(c.mesh);
        c.mesh = null;
        for (let b of c.build) b.trim = null;
      }
    }
  }
}

distantGround();
