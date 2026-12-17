// Look-through lattice and wire mesh. Repeating alpha cutouts keep the profile
// thin even at oblique angles. Posts and rails are solid geometry.
function metalScreen(welded) {
  const t = canvasTexture(512, 512, (c, w, h) => {
    c.strokeStyle = '#eee';
    c.lineWidth = welded ? 3.5 : 10;
    if (welded) {
      for (let i = -16; i < 34; i++) {
        c.beginPath();
        c.moveTo(i * 32, 0);
        c.lineTo(i * 32 + 512, 512);
        c.moveTo(i * 32, 0);
        c.lineTo(i * 32 - 512, 512);
        c.stroke();
      }
    } else {
      for (let i = 0; i < 8; i++) {
        c.beginPath();
        c.moveTo(i * 64, 0);
        c.lineTo(i * 64, 512);
        c.stroke();
        c.beginPath();
        c.arc(i * 64 + 32, 108, 30, 0, TAU);
        c.stroke();
        c.beginPath();
        c.arc(i * 64 + 32, 400, 29, 0, TAU);
        c.stroke();
      }
      for (let h of [72, 143, 366, 436]) {
        c.beginPath();
        c.moveTo(0, h);
        c.lineTo(512, h);
        c.stroke();
      }
    }
  });
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return lam(t, { alphaTest: welded ? 0.165 : 0.22, alphaToCoverage: true });
}
const chainLink = metalScreen(true),
  wrought = metalScreen(false);
function pier(g, p, lo, hi, r, col, mat = solid, angle = 0) {
  let q = [];
  for (let i = 0; i < 4; i++) {
    let a = angle + (i * pi) / 2 + pi / 4;
    q.push(offset(p, cos(a), sin(a), r * 1.4142));
  }
  for (let i = 0; i < 4; i++) g.face(mat, q[i], q[(i + 1) % 4], lo, hi, col, r * 1.5, (hi - lo) / 1.44);
  g.quad(solid, ...q.map((a) => xyz(a, hi)), mat === solid ? col : 0xaba395);
}
function pillar(g, p, hh, w, style, rot) {
  const y = Y(p);
  if (style === 'mesh' || style === 'iron') {
    let color = style === 'mesh' ? 0x375143 : 0x716966;
    g.beam(xyz(p, y - 0.21), xyz(p, y + hh + 0.048), 0.05, color, solid, 6);
    return;
  }
  const warm = style === 'horizontal' || style === 'solid';
  pier(g, p, y - 0.35, y + hh, w, warm ? 0xffead9 : 0xe9e9e9, dressed, rot);
  pier(g, p, y + hh, y + hh + 0.068, w + 0.035, warm ? 0x87695a : 0xb8b3a5, solid, rot);
}
function fenceBay(g, a, b, type, col, h, gate = false) {
  const L = dist(a, b);
  if (L < 0.2) return;
  const low = gate ? 0.118 : type === 'mesh' ? 0.062 : 0.312;
  const bottom = Y(a),
    end = Y(b);
  const face = (m, l, r, c, u, v, lo = 0, hi = 1) => {
    let s = mixpt(a, b, lo),
      t = mixpt(a, b, hi),
      y = lerp(bottom, end, lo),
      z = lerp(bottom, end, hi);
    g.quad(m, xyz(s, y + l), xyz(t, z + l), xyz(t, z + r), xyz(s, y + r), c, [
      [0, 0],
      [u, 0],
      [u, v],
      [0, v],
    ]);
  };
  if (!gate && type !== 'mesh') {
    face(dressed, -0.42, low, 0xf5ebdd, L / 1.82, 0.38);
    g.beam(coord(a, low), coord(b, low), 0.056, 0xa59b8c, solid, 4);
  }
  if (type === 'mesh' || type === 'iron')
    face(type === 'mesh' ? chainLink : wrought, low, h, col, L / (type === 'mesh' ? 0.93 : 1.26), 1);
  else if (type === 'horizontal') {
    const n = Math.ceil((h - low) / 0.137);
    for (let i = 0; i < n; i++)
      face(pickets, low + (i * (h - low)) / n, low + ((i + 0.83) * (h - low)) / n, col, L / 1.72, 0.1);
  } else if (type === 'solid') {
    face(pickets, low, h - 0.09, col, L / 1.6, 0.83);
    for (let i = 0; i <= L; i += 0.216)
      face(solid, low, h - 0.09, 0x56372f, 1, 1, i / L, Math.min(1, (i + 0.012) / L));
  } else {
    const count = Math.floor(L / 0.16);
    for (let k = 0; k < count; k++) {
      let u = k / count,
        v = (k + 0.784) / count;
      let top = h - 0.045 + 0.074 * sin((u + 0.04) * pi);
      face(pickets, low + 0.014, top, col, 0.125, 0.86, u, v);
      g.tri(
        solid,
        coord(mixpt(a, b, u), top),
        coord(mixpt(a, b, (u + v) * 0.5), top + 0.046),
        coord(mixpt(a, b, v), top),
        col,
      );
    }
  }
  if (type !== 'mesh' || gate)
    for (let y of [low + 0.049, h - (type === 'wood' ? 0.168 : 0.021)])
      g.beam(coord(a, y), coord(b, y), gate ? 0.038 : 0.026, col, solid, 4);
  if (gate) for (let p of [a, b]) g.beam(coord(p, low), coord(p, h), 0.035, col, solid, 4);
}
function frontage(g, b) {
  if (!b.lot || stores[b.num] != null || b.use === 'church' || b.num === '672') return;
  let { axis, tx, tz, span, sign } = b.lot,
    style = b.style,
    type = style.barrier;
  if (type === 'none') return;
  if (b.num === '43') span = 25.3;
  let h = type === 'mesh' ? 1.42 : type === 'solid' ? 1.55 : 1.26 + (+b.num % 4) * 0.067;
  let rot = atan(tz, tx),
    gate = 1.69;
  let allowed = (p) =>
    clearRoad(p, 0.698) &&
    !onBuilding(p, 0.143) &&
    !inBrook(p, 0.69) &&
    !atPlot(p, 'parking') &&
    !accessLines.at(p).some((o) => o !== b.lot.access && d2(p, foot(p, o.a, o.b)) < (o.w + 0.15) ** 2);
  if (!allowed(axis(0)) || !allowed(axis(-gate)) || !allowed(axis(gate))) return;
  if (b.x > -327 && b.x < -248 && b.z < -74 && axis(0).z < -70 && b.lot.q.z > -101) return;
  let tint = style.tint;
  if (type === 'mesh' && (b.num === '13' || b.num === '43')) tint = 0x2b5745;
  for (let s of [-1, 1]) {
    let start = axis(s * gate),
      l = gate;
    pillar(g, start, h + 0.128, 0.137, type === 'mesh' ? 'mesh' : 'stone', rot);
    for (let step = 0; step < 12 && l < span - 0.72; step++) {
      let end = Math.min(l + 2.35, span),
        a = axis(s * l),
        z = axis(s * end);
      if (!allowed(z) || !allowed(mixpt(a, z, 0.5))) break;
      fenceBay(g, a, z, type, tint, h);
      pillar(g, z, h + 0.067, 0.11, type, rot);
      l = end;
    }
    if (b.num !== '43' && +b.num % 7 !== 0) {
      let gateType = type === 'mesh' ? (b.num === '13' ? 'solid' : 'mesh') : type;
      fenceBay(g, start, axis(s * 0.025), gateType, tint, h + 0.044, true);
    }
    if (l > gate + 1.6 && (+b.num % 3 === 0 || type === 'mesh')) {
      let start = axis(l * s);
      for (let j = 1; j <= 3; j++) {
        let q = axis(l * s, j * 2.52);
        if (!allowed(q) || !allowed(mixpt(start, q, 0.5))) break;
        fenceBay(g, start, q, 'mesh', 0x37513c, h * 0.917);
        pillar(g, q, h * 0.94, 0.044, 'mesh', rot);
        start = q;
      }
    }
  }
  const p = axis(gate + 0.24, -0.11);
  if (allowed(p) && +b.num % 3 !== 0) {
    let y = Y(p) + 0.931;
    pier(g, p, y - 0.117, y + 0.127, 0.129, +b.num % 2 ? 0x43554a : 0x6a7377, solid, rot);
    g.face(solid, axis(gate + 0.149, -0.25), axis(gate + 0.341, -0.25), y + 0.041, y + 0.067, 0x202426);
  }
}
function garden(g, b) {
  if (!b.lot || stores[b.num] != null || b.num === '672') return;
  const { axis, span } = b.lot;
  let hedge = +b.num % 3 === 1 || b.num === '489' || b.num === '1',
    garden = b.style.zone === 'gardens';
  for (let j of [-1, 1]) {
    let h = hedge ? 1.09 + rnd() * 0.65 : 0.49 + rnd() * 0.71;
    for (let f = 2.18; f < span; f += hedge ? 0.78 : 1.42) {
      const p = axis(f * j, 0.89 + 0.35 * rnd());
      if (!hedge && rnd() < 0.33) continue;
      if (onBuilding(p, 0.38) || !clearRoad(p, 1.34) || isAccess(p, 0.26) || inBrook(p, 0.48)) continue;
      treeAt(g, p, h * (0.9 + rnd() * 0.23), hedge ? 4 : 3);
    }
    if (garden || rnd() < 0.54) {
      let p = axis(j * (span - 0.9), 2.88 + rnd() * 3);
      if (!onBuilding(p, 1.68) && clearRoad(p, 2.38) && !isAccess(p, 1.64) && !inBrook(p, 0.32))
        treeAt(g, p, 4.1 + rnd() * 3.43, rnd() < 0.48 ? 0 : 1);
    }
  }
}
function mappedDetail(g, c) {
  for (let area of plots) {
    if (area.owner !== c) continue;
    const { polygon: p, type, from, to } = area;
    if (type === 'fence') {
      for (let i = 1; i < p.length; i++) {
        let a = p[i - 1],
          b = p[i],
          n = Math.ceil(dist(a, b) / 2.76);
        for (let j = 0; j < n; j++) {
          let m = mixpt(a, b, j / n),
            z = mixpt(a, b, (j + 1) / n);
          if (!clearRoad(m, 0.3) || !clearRoad(z, 0.3) || !clearRoad(mixpt(m, z, 0.5), 0.3) || isAccess(m))
            continue;
          fenceBay(g, m, z, 'mesh', 0x38533d, 1.56);
          pillar(g, m, 1.62, 0.043, 'mesh', 0);
        }
      }
    } else if (type === 'cemetery') {
      if (from.x > -180 && to.x < -125 && to.z < 30) continue;
      let span = to.x - from.x,
        depth = to.z - from.z;
      for (let i = 0; i < Math.min(140, (span * depth) / 8); i++) {
        let x = from.x + 1.6 + 2.18 * (i % Math.floor(span / 2.18)),
          z = from.z + 1.7 + Math.floor(i / Math.floor(span / 2.18)) * 3.34;
        let u = pt(x, z);
        if (!inside(u, p) || !clearRoad(u, 1.15) || onBuilding(u, 1.43) || rnd() < 0.15) continue;
        let y = Y(u),
          col = rnd() < 0.4 ? 0xbbada0 : 0x625e57;
        g.face(solid, pt(x - 0.371, z), pt(x + 0.371, z), y - 0.223, y + 0.72 + rnd() * 0.44, col);
        g.beam([x, y - 0.11, z], [x, y + 1.31, z], 0.038, 0x564f48, solid, 4);
        g.beam([x - 0.244, y + 1.082, z], [x + 0.244, y + 1.082, z], 0.035, 0x564f48, solid, 4);
      }
    } else if (type === 'pitch' && p.length >= 4) {
      let edges = p
        .slice(1)
        .map((b, i) => [p[i], b, dist(p[i], b)])
        .sort((a, b) => a[2] - b[2]);
      if (edges.length !== 4) continue;
      for (let [a, b, L] of edges.slice(0, 2)) {
        let d = Math.min(0.221, 2.79 / L),
          l = mixpt(a, b, 0.5 - d),
          r = mixpt(a, b, 0.5 + d);
        if (!clearRoad(l) || !clearRoad(r)) continue;
        for (let o of [l, r]) g.beam(coord(o), coord(o, 2.06), 0.05, 0xf2eee6, solid, 6);
        g.beam(coord(l, 2.06), coord(r, 2.06), 0.053, 0xf2eee6, solid, 6);
      }
    }
  }
}
function streetDetail(c) {
  let g = new Batch(),
    group = new T.Group();
  seed = (c.key * 52831 + 15) >>> 0;
  for (let b of c.build) {
    trimHouse(g, b);
    frontage(g, b);
  }
  mappedDetail(g, c);
  g.finish(group);
  scene.add(group);
  c.close = group;
}
