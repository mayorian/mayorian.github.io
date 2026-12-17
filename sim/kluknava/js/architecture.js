// Local wall coordinates. The second component of f measures projection out of the wall.
function ledge(g, f, l, r, back, front, y, t, col, m = solid) {
  let a = f(l, back),
    b = f(r, back),
    c = f(r, front),
    d = f(l, front);
  g.quad(m, xyz(a, y), xyz(b, y), xyz(c, y), xyz(d, y), col);
  for (let [s, t0] of [
    [b, c],
    [c, d],
    [d, f(l, back)],
  ])
    g.face(m, s, t0, y - t, y, col);
}
function archivolt(g, f, c, y, r, w, d, col, fill = false) {
  for (let i = 0; i < 14; i++) {
    let at = (k, rad) => xyz(f(c + cos((k * pi) / 14) * rad, d), y + sin((k * pi) / 14) * rad);
    g.quad(solid, at(i, r), at(i, r + w), at(i + 1, r + w), at(i + 1, r), col);
    if (fill) g.tri(solid, at(i, r), at(i + 1, r), xyz(f(c, d), y), 0x40362c);
  }
}
function flowerBox(g, f, c, width, y, d) {
  const l = c - width * 0.46,
    r = c + width * 0.46;
  ledge(g, f, l, r, d - 0.21, d, y, 0.158, 0x793f2c);
  g.face(solid, f(l - 0.025, d + 0.013), f(r + 0.025, d + 0.013), y - 0.049, y + 0.012, 0xaf6350);
  for (let i = 0; i < 21; i++) {
    let x = lerp(l + 0.022, r - 0.022, rnd()),
      t = d - 0.14 + rnd() * 0.23,
      h = y + 0.045 + rnd() * 0.175;
    let a = f(x - 0.112, t),
      b = f(x + 0.104, t + 0.064),
      p = f(x, t + 0.093);
    g.tri(solid, xyz(a, h - 0.105), xyz(p, h + 0.031), xyz(b, h - 0.1), i % 2 ? 0x3e6025 : 0x648134);
    g.tri(solid, xyz(a, h - 0.12), xyz(b, h - 0.14), xyz(f(x, t + 0.023), y - 0.119), 0x365329);
    const flower = i % 4 ? 0xcb243b : 0xec5960;
    let o = f(x, t + 0.074);
    for (let j = 0; j < 5; j++) {
      let k = (j * TAU) / 5;
      g.tri(
        solid,
        xyz(o, h),
        xyz(f(x + cos(k) * 0.058, t + 0.12), h + 0.062 * sin(k)),
        xyz(f(x + cos(k + 1.23) * 0.055, t + 0.109), h + sin(k + 1.23) * 0.055),
        flower,
      );
    }
  }
}
function addBalcony(g, f, c, h, w, style) {
  const l = c - w * 0.5,
    r = c + w * 0.5,
    col = style.tint,
    d = 1.14;
  ledge(g, f, l, r, 0.005, d + 0.12, h, 0.184, 0xded4c6);
  for (let x of [l + 0.201, r - 0.201])
    g.beam(xyz(f(x, 0.05), h - 0.71), xyz(f(x, d - 0.12), h - 0.109), 0.052, col, solid, 4);
  let solidSlats = style.barrier === 'wood' || style.barrier === 'horizontal' || style.zone === 'upper';
  for (let [a, b] of [
    [f(l, 0.03), f(l, d)],
    [f(l, d), f(r, d)],
    [f(r, d), f(r, 0.03)],
  ]) {
    for (const z of [0.19, 1.015]) g.beam(xyz(a, h + z), xyz(b, h + z), 0.041, col, solid, 4);
    let count = Math.floor(dist(a, b) / 0.147);
    for (let k = 0; k <= count; k++) {
      let p = mixpt(a, b, k / count);
      if (k === 0 || k === count || k % 8 === 0) g.beam(xyz(p, h), xyz(p, h + 1.03), 0.037, col, solid, 4);
      if (k === count) continue;
      let x = mixpt(a, b, (k + 0.11) / count),
        y = mixpt(a, b, (k + (solidSlats ? 0.88 : 0.36)) / count);
      g.face(solidSlats ? pickets : solid, x, y, h + 0.09, h + 0.978, col, 0.152, 1);
    }
  }
  if (style.bloom) flowerBox(g, f, c, Math.min(w - 0.3, 1.56), h + 1.13, d + 0.173);
}
function garageDoor(g, f, c, w, y, h, col) {
  g.face(solid, f(c - w - 0.08, 0.048), f(c + w + 0.08, 0.048), y - 0.03, y + h + 0.09, 0x423e38);
  g.face(solid, f(c - w, 0.067), f(c + w, 0.067), y, y + h, col);
  for (let i = 1; i < 13; i++)
    g.face(solid, f(c - w, 0.083), f(c + w, 0.083), y + (i * h) / 13 - 0.019, y + (i * h) / 13, 0x413732);
  g.face(solid, f(c - 0.12, 0.099), f(c + 0.12, 0.099), y + 0.84, y + 0.893, 0xd3cabb);
}
function facade(g, bl, run) {
  const {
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
  } = run;
  const civic = bl.use === 'publicServices',
    store = num === '176';
  let bays = clamp(Math.floor(L / (church ? 4.7 : shop || civic ? 2.77 : 3.03)), 1, 12),
    floorHt = (eave - base) / stories;
  if (!shed && !chapel && !church && L > 4) {
    const high = roofY(f(L * 0.5)) - eave;
    if (!flat && !hip && high > 1.5 && Math.abs(roofY(f(0)) - roofY(f(L))) < 1.6) {
      let h = Math.min(1.11, high * 0.48),
        bw = Math.min(0.59, L * 0.091);
      let wood = style.zone === 'gardens' || style.barrier === 'wood';
      if (wood)
        g.tri(
          pickets,
          xyz(f(0.12, 0.021), eave),
          xyz(f(L - 0.12, 0.021), eave),
          xyz(f(L * 0.5, 0.021), eave + high - 0.08),
          style.tint,
          [
            [0, 0],
            [L / 1.94, 0],
            [L / 3.88, 1.45],
          ],
        );
      pane(g, f(L * 0.5 - bw, 0.052), f(L * 0.5 + bw, 0.052), eave + 0.21, h, 2);
      g.face(
        solid,
        f(L * 0.5 - bw - 0.07, 0.084),
        f(L * 0.5 + bw + 0.07, 0.084),
        eave + 0.15,
        eave + 0.23,
        0xe6e1d7,
      );
    }
    bl.trim.push({ run, kind: 'edge' });
  }
  if (church || chapel) {
    if (chapel && !frontSide) return;
    for (let j = 0; j < bays; j++) {
      let c = (L * (j + 0.5)) / bays,
        w = Math.min((L / bays) * 0.225, church ? 0.88 : 0.65),
        y = base + (chapel ? 0.12 : 3.16),
        hh = chapel ? 2.8 : 3.55;
      pane(g, f(c - w, 0.075), f(c + w, 0.075), y, hh, chapel ? 7 : 2);
      archivolt(g, f, c, y + hh, w, 0.13, 0.087, 0xd9c7aa, true);
      for (let side of [-1, 1]) {
        let t = c + w * side;
        g.face(solid, f(t, 0.09), f(t + side * 0.13, 0.09), y - 0.095, y + hh, 0xe5d6bd);
        g.face(
          solid,
          f(c + ((side * L) / bays) * 0.49, 0.133),
          f(c + side * ((L / bays) * 0.49 - 0.21), 0.133),
          base + 0.4,
          eave,
          0xede3cc,
        );
      }
      ledge(g, f, c - w - 0.16, c + w + 0.16, 0, 0.24, y, 0.13, 0xbba993);
    }
    return;
  }
  if (store) g.face(solid, f(0, 0.044), f(L, 0.044), eave - 0.56, eave + 0.14, 0x484749);
  for (let row = 0; row < (store ? 1 : stories); row++) {
    for (let j = 0; j < bays; j++) {
      const candidate = !row && frontSide && j === Math.floor((bays - 1) / 2);
      const grade = Y(f((L * (j + 0.5)) / bays, 0.39));
      const door = candidate && (shed || Math.abs(grade - base) < 1.17);
      if (shed && !door && rnd() < 0.7) continue;
      let c = (L * (j + 0.5)) / bays,
        ww = Math.min((L / bays) * 0.322, door ? 0.585 : shop ? 1.13 : style.mid ? 0.82 : 0.728);
      let garage = door && (shed || (!shop && style.garage && L / bays > 2.66));
      let balcony = row === 1 && frontSide && bays > 1 && !shed && !shop && style.balcony && j === bays - 1;
      let h = door ? 2.29 : store ? 0.77 : balcony ? 2.08 : shop ? 1.49 : 1.415;
      let y =
        base +
        (door ? 0.048 : balcony ? 0.136 : store ? 2.38 : shop ? 0.84 : baseHeight + 0.324) +
        row * floorHt;
      if (door) y = grade + (garage ? 0.024 : 0.143);
      if (!row && !door && !store) y = Math.max(y, grade + 0.39);
      h = Math.min(h, eave - y - (flat ? 0.355 : 0.214));
      if (h < 0.42 || (!row && shop && frontSide && !door && Math.abs(L * 0.5 - c) < 3.15 && store)) continue;
      if (garage) {
        garageDoor(g, f, c, Math.min(1.29, (L / bays) * 0.414), y, h, style.tint);
        continue;
      }
      const tile = door
        ? 7
        : store
          ? j % 3 === 0
            ? 1
            : 3
          : shop
            ? j % 4 === 0
              ? 0
              : 3
            : style.frame !== 0xf9f6ec
              ? j % 4 === 2
                ? 3
                : 2
              : [0, 3, 4, 0, 1, 3, 4, 5][(idx + j * 3 + row) % 8];
      g.face(solid, f(c - ww - 0.055, 0.039), f(c + ww + 0.055, 0.039), y - 0.057, y + h + 0.06, 0x746e64);
      pane(g, f(c - ww, 0.061), f(c + ww, 0.061), y, h, tile);
      g.face(solid, f(c - ww - 0.078, 0.156), f(c + ww + 0.078, 0.156), y - 0.088, y + 0.006, 0xd8d4c6);
      let close = !shed && (frontSide || clearRoad(f(c), 10) === false);
      if (!close) continue;
      bl.trim.push({ run, c, ww, y, h, tile, door, kind: 'frame' });
      if (balcony && clearRoad(f(c, 1.4), 0.15)) {
        let width = clamp(L / bays - 0.44, 1.85, 3.8);
        addBalcony(g, f, c, base + floorHt + 0.033, width, style);
      } else if (!shop && frontSide && !door && style.bloom && j < 4)
        bl.trim.push({ run, c, ww, y, kind: 'flowers' });
      if (frontSide && door && !shop && clearRoad(f(c, 1.1), 0.16)) {
        let l = c - ww - 0.32,
          r = c + ww + 0.32,
          top = Math.min(y + h + 0.36, eave - 0.07);
        ledge(g, f, l, r, 0.03, 0.77, y + 0.016, 0.368, 0xb5ab9b);
        for (let j = 1; j <= 6; j++) {
          let step = 0.77 + j * 0.301,
            lev = y + 0.016 - j * 0.155;
          if (Y(f(c, step)) > lev + 0.031 || !clearRoad(f(c, step), 0.285)) break;
          ledge(g, f, l, r, step - 0.31, step, lev, 0.427, 0xbab5a8);
        }
        g.quad(
          solid,
          xyz(f(l, 0.01), top),
          xyz(f(r, 0.01), top),
          xyz(f(r, 0.98), top - 0.18),
          xyz(f(l, 0.98), top - 0.18),
          rc,
        );
        g.face(solid, f(l, 0.98), f(r, 0.98), top - 0.237, top - 0.172, style.tint);
        for (const side of [l + 0.09, r - 0.09])
          g.beam(xyz(f(side, 0.07), top - 0.62), xyz(f(side, 0.92), top - 0.19), 0.04, style.tint, solid, 4);
      }
    }
  }
}
function trimHouse(g, b) {
  for (let data of b.trim || []) {
    const { run, kind, c, ww, y, h, tile, door } = data;
    const { f, style, base, baseHeight, frontSide, L, eave, roofY, flat, hip } = run;
    if (kind === 'flowers') {
      flowerBox(g, f, c, ww * 1.94, y + 0.108, 0.372);
      continue;
    }
    if (kind === 'frame') {
      let col = door ? style.tint : run.num === '176' ? 0xfffdf8 : tile === 2 ? 0x754533 : style.frame;
      const l = c - ww - 0.05,
        r = c + ww + 0.05,
        top = y + h;
      ledge(g, f, l - 0.042, r + 0.042, 0.043, 0.206, y + 0.01, 0.074, 0xe1dfd5);
      for (let [x, t] of [
        [l, 1],
        [r, -1],
      ]) {
        g.face(solid, f(x, 0.106), f(x + t * 0.083, 0.106), y, top + 0.036, col);
        g.face(solid, f(x, 0.018), f(x, 0.106), y, top + 0.036, 0xe4dbc8);
        g.face(solid, f(x + t * 0.083, 0.057), f(x + t * 0.083, 0.106), y, top + 0.037, 0x999188);
      }
      g.face(solid, f(l, 0.109), f(r, 0.109), top - 0.03, top + 0.054, col);
      if (!door) {
        let x = c + (tile === 3 ? -0.259 * ww : 0.006);
        g.face(solid, f(x - 0.024, 0.097), f(x + 0.027, 0.097), y, top, col);
      }
      if (frontSide && baseHeight > 0.62 && !door && y < base + 1.6) {
        let v = base + baseHeight - 0.25;
        g.face(solid, f(c - 0.349, 0.046), f(c + 0.349, 0.046), v - 0.143, v + 0.122, 0x444442);
        for (let i = -2; i <= 2; i++)
          g.face(
            solid,
            f(c + i * 0.13, 0.065),
            f(c + i * 0.13 + 0.021, 0.065),
            v - 0.143,
            v + 0.122,
            0x9a9488,
          );
      }
      continue;
    }
    const gutter = style.barrier === 'mesh' ? 0x756964 : 0x564738;
    if (!flat && Math.abs(roofY(f(L * 0.5)) - eave) < 0.28) {
      g.beam(xyz(f(0, 0.29), eave - 0.121), xyz(f(L, 0.29), eave - 0.121), 0.087, gutter, solid, 5);
    }
    let x = 0.186;
    g.beam(xyz(f(x, 0.087), Y(f(x)) - 0.076), xyz(f(x, 0.087), eave - 0.41), 0.059, gutter, solid, 6);
    g.beam(xyz(f(x, 0.087), eave - 0.41), xyz(f(x, 0.292), eave - 0.11), 0.063, gutter, solid, 5);
    if (frontSide)
      for (let y = base + 0.34; y < eave - 0.54; y += 1.8)
        g.beam(xyz(f(x, 0.087), y), xyz(f(x, 0.087), y + 0.047), 0.076, 0x958880, solid, 6);
    if (frontSide && style.mid)
      for (let x of [0, L - 0.166])
        g.face(solid, f(x, 0.042), f(x + 0.166, 0.042), base + baseHeight, eave - 0.12, 0xfff0d7);
  }
}
// Courtyard, four corner bastions, retroussé lower slopes and dormers.
// Corner centres follow the four polygonal bays of the mapped footprint.
function manorHouse(g, b) {
  const corners = [pt(-102, 150), pt(-60, 162), pt(-81, 207), pt(-119, 191)];
  const base = Y(mixpt(corners[0], corners[1], 0.5)) + 0.09,
    eave = base + 7.82,
    white = 0xfffbef,
    clayTone = new T.Color(1.59, 0.563, 0.358);
  const centre = pt(-90, 178);
  for (let i = 0; i < 4; i++) {
    let a = corners[i],
      z = corners[(i + 1) % 4],
      L = dist(a, z),
      dx = (z.x - a.x) / L,
      dz = (z.z - a.z) / L;
    let f = (s, t = 0) => pt(a.x + dx * s + dz * t, a.z + dz * s - dx * t);
    tower(g, a, base, 3.35, 8.48, white, 0x535759);
    const innerA = mixpt(a, centre, 0.485),
      innerB = mixpt(z, centre, 0.485);
    g.face(plaster, a, z, base - 3.4, eave, white, L / 5, 2.4);
    g.face(plaster, innerA, innerB, base - 2.6, eave, white, L / 10, 2.4);
    g.face(granite, f(0, 0.044), f(L, 0.044), base - 3, base + 0.49, 0xbbb2a4, L / 3, 1.3);
    for (let h of [base + 3.83, eave - 0.32, eave - 0.09])
      ledge(g, f, 0, L, 0.016, 0.228, h, 0.123, 0xe6e1d5);
    let count = i === 0 ? 9 : 11;
    for (let row = 0; row < 2; row++)
      for (let j = 0; j < count; j++) {
        const c = 3.18 + ((j + 0.5) * (L - 6.36)) / count,
          gate = !row && i === 0 && j === 4;
        let w = gate ? 1.32 : 0.667,
          y = base + (gate ? 0.034 : 1.04) + row * 3.65,
          h = gate ? 2.16 : 1.861;
        if (gate) {
          g.face(pickets, f(c - w, 0.079), f(c + w, 0.079), y, y + h, 0x67452e, 1.5, 1.5);
          archivolt(g, f, c, y + h, w, 0.293, 0.157, 0xc1ac90, true);
        } else {
          pane(g, f(c - w, 0.06), f(c + w, 0.06), y, h, 2);
          let u = mixpt(innerA, innerB, c / L - 0.019),
            v = mixpt(innerA, innerB, c / L + 0.019);
          pane(g, mixpt(u, centre, 0.006), mixpt(v, centre, 0.006), y, h, 2);
        }
        for (let side of [-1, 1]) {
          const x = c + side * w;
          g.face(
            solid,
            f(x, 0.131),
            f(x + side * (gate ? 0.29 : 0.12), 0.131),
            y - 0.07,
            y + h,
            gate ? 0xc1ac90 : 0xeee7db,
          );
        }
        if (!gate)
          for (const h0 of [y, y + h + 0.09])
            ledge(g, f, c - w - 0.15, c + w + 0.15, 0, 0.19, h0, 0.107, 0xe4ddcd);
      }
    const rows = [
      [0, 0],
      [0.073, 2.162],
      [0.272, 3.973],
      [0.485, 0],
    ];
    for (let k = 1; k < rows.length; k++) {
      let [t, y] = rows[k - 1],
        [u, v] = rows[k];
      g.quad(
        clay,
        xyz(mixpt(a, centre, t), eave + y),
        xyz(mixpt(z, centre, t), eave + y),
        xyz(mixpt(z, centre, u), eave + v),
        xyz(mixpt(a, centre, u), eave + v),
        clayTone,
        [
          [0, k - 1],
          [L / 3.2, k - 1],
          [L / 3.2, k],
          [0, k],
        ],
      );
      g.beam(xyz(mixpt(a, centre, t), eave + y), xyz(mixpt(a, centre, u), eave + v), 0.117, 0xa65031);
    }
    for (let j = 0; j < 5; j++) {
      let c = L * (0.158 + j * 0.171),
        left = f(c - 0.74, -0.4),
        right = f(c + 0.74, -0.4),
        y = eave + 0.44;
      g.face(solid, left, right, y, y + 1.317, 0xfff0d7);
      pane(g, f(c - 0.453, -0.355), f(c + 0.453, -0.355), y + 0.14, 1.03, 2);
      g.tri(solid, xyz(left, y + 1.3), xyz(right, y + 1.3), xyz(f(c, -0.4), y + 1.775), 0xfff0d7);
      for (let side of [-1, 1]) {
        g.quad(
          solid,
          xyz(f(c + side * 0.866, -0.199), y + 1.3),
          xyz(f(c, -0.199), y + 1.86),
          xyz(f(c, -2.14), y + 1.86),
          xyz(f(c + side * 0.866, -2.14), y + 1.3),
          0x6e5140,
        );
        g.tri(
          solid,
          xyz(f(c + side * 0.74, -0.4), y),
          xyz(f(c + side * 0.74, -0.4), y + 1.31),
          xyz(f(c + side * 0.74, -1.89), y + 1.31),
          0xedd7b8,
        );
      }
    }
    if (!i) sign(g, f(L * 0.5 + 6.6, 0.18), f(L * 0.5 + 3.1, 0.18), base + 3, 0.627, 4);
  }
}
