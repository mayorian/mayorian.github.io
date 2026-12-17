// Exercise geometry generation for the entire database without retaining the
// resulting meshes. Only the currently visible tiles should stay in the scene.
(() => {
  let saved = seed,
    buildingsSeen = 0,
    sections = 0,
    gates = 0,
    points = 0,
    primitiveCount = 0;
  const barriers = new Set(),
    zones = new Set();
  const requireValue = (ok, what) => {
    if (!ok) throw new Error(what);
  };
  const checkPoint = (p) => {
    requireValue(Array.isArray(p) && p.length === 3 && p.every(Number.isFinite), 'World vertex ' + p);
    ++points;
  };
  const probe = {
    tri(m, a, b, c, col, uv = rectUV) {
      requireValue(!!m && m.isMaterial, 'No material');
      checkPoint(a);
      checkPoint(b);
      checkPoint(c);
      requireValue(!m.map || uv.every((q) => q.every(Number.isFinite)), 'UV');
      let tone = rgb(col ?? white);
      requireValue(Number.isFinite(tone.r + tone.g + tone.b), 'Colour');
      primitiveCount++;
    },
    face: Batch.prototype.face,
    quad: Batch.prototype.quad,
    beam(a, b, w, col, m = solid, n = 5) {
      checkPoint(a);
      checkPoint(b);
      requireValue(w > 0 && Number.isFinite(w) && m.isMaterial && n >= 3, 'Beam specification');
      primitiveCount += 2 * n;
    },
  };
  for (let b of buildings) {
    let old = b.trim;
    house(probe, b);
    trimHouse(probe, b);
    let before = primitiveCount;
    frontage(probe, b);
    if (before !== primitiveCount) {
      gates++;
      barriers.add(b.style.barrier);
    }
    garden(probe, b);
    zones.add(b.style.zone);
    b.trim = old;
    buildingsSeen++;
  }
  for (let r of roads) {
    for (let i = 0; i < r.path.length - 1; i++) {
      street(probe, r, i);
      sections++;
    }
    if (r.kind === 6) requireValue(r.waterline.every(Number.isFinite), 'River profile');
  }
  const bridge = roads.find((r) => r.bridge === 2);
  requireValue(bridge, 'Missing covered bridge');
  let mid = mixpt(bridge.path[0], bridge.path[bridge.path.length - 1], 0.5);
  let river = brookIndex.at(mid).filter((e) => e.level !== undefined && dist(mid, foot(mid, e.a, e.b)) < 3);
  requireValue(
    river.length && river.every((e) => surface(bridge, mid) - e.level > 3),
    'Hornad deck clearance',
  );
  requireValue(
    zones.size === 4 && barriers.size === 5 && gates > 240,
    'Missing districts or incomplete fencing',
  );
  requireValue(plots.length === 18, 'Missing cadastral features');
  requireValue(
    ['terracottaN', 'plasterN', 'asphaltN'].every((name) => tex[name].colorSpace === T.NoColorSpace),
    'Normal colour space',
  );
  for (let s of ['15', '35', '43', '51', '176', '201', '269', '497', '677'])
    requireValue(byNumber.get(s).style.walls === localStyles[s][0], 'Wrong facade ' + s);
  seed = saved;
  return { buildingsSeen, sections, gates, barriers: [...barriers], zones: [...zones], points };
})();
