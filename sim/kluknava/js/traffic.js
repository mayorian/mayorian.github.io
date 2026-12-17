// The previous playable hatchback is repurposed as a lightweight traffic car.
function trafficTemplate() {
  const vehicle = new T.Group();
  const carPaint = new T.MeshPhysicalMaterial({
    color: 0x9bd92b,
    metalness: 0.38,
    roughness: 0.245,
    clearcoat: 1,
    clearcoatRoughness: 0.14,
    envMap: environment,
    envMapIntensity: 1.04,
    side: T.DoubleSide,
  });
  const gloss = (color, spec = 0.25, shine = 50, r = 0.3) =>
    new T.MeshPhongMaterial({
      color,
      specular: new T.Color(spec, spec, spec),
      shininess: shine,
      envMap: environment,
      reflectivity: r,
      combine: T.MixOperation,
      side: T.DoubleSide,
    });
  const dark = gloss(0x12171a, 0.07, 20, 0.055),
    rubber = gloss(0x121416, 0.02, 8, 0.01),
    alloy = gloss(0xb9bec1, 0.8, 70, 0.36),
    glass = gloss(0x07121b, 0.32, 115, 0.41),
    black = gloss(0x05080a, 0.07, 42, 0.14),
    red = gloss(0xb40812, 0.85, 88, 0.13),
    lights = gloss(0xf6f5d8, 0.95, 70, 0.5),
    stopLight = gloss(0xe0050a, 0.65, 95, 0.05);
  const mesh = (geo, m, pos, parent = vehicle) => {
    let o = new T.Mesh(geo, m);
    o.position.set(...pos);
    o.castShadow = true;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  function cube(x, y, z, w, h, d, m, o = vehicle) {
    return mesh(new T.BoxGeometry(w, h, d), m, [x, y, z], o);
  }
  function oval(x, y, z, w, h, d, m, o = vehicle) {
    let t = mesh(new T.SphereGeometry(1, 10, 7), m, [x, y, z], o);
    t.scale.set(w, h, d);
    return t;
  }
  function barrel(a, b, r, m, parent = vehicle, n = 12) {
    let v = vec(...b).sub(vec(...a)),
      c = vec(...a).addScaledVector(v, 0.5),
      obj = mesh(new T.CylinderGeometry(r, r, v.length(), n), m, c.toArray(), parent);
    obj.quaternion.setFromUnitVectors(vec(0, 1, 0), v.normalize());
    return obj;
  }
  function panel(m, pts, parent = vehicle) {
    let geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3));
    let id = [];
    for (let i = 2; i < pts.length; i++) id.push(0, i - 1, i);
    geo.setIndex(id);
    geo.computeVertexNormals();
    return mesh(geo, m, [0, 0, 0], parent);
  }
  function shell(rows, m) {
    let pos = [],
      idx = [],
      N = 24;
    for (let j = 0; j < rows.length; j++) {
      const [y, w, f, b, r] = rows[j];
      for (let corner = 0; corner < 4; corner++) {
        let x = (corner === 0 || corner === 3 ? 1 : -1) * (w - r),
          z = corner < 2 ? b - r : f + r;
        for (let i = 0; i < 6; i++) {
          let t = (corner + i / 5) * pi * 0.5;
          pos.push(x + r * cos(t), y, z + r * sin(t));
        }
      }
      if (j > 0)
        for (let k = 0; k < N; k++) {
          let a = (j - 1) * N + k,
            b = (j - 1) * N + ((k + 1) % N);
          idx.push(a, a + N, b, b, a + N, b + N);
        }
    }
    for (let k = 1; k < N - 1; k++) {
      let j = N * (rows.length - 1);
      idx.push(j, j + k + 1, j + k);
    }
    let geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    mesh(geo, m, [0, 0, 0]);
  }
  shell(
    [
      [0.175, 0.69, -1.641, 1.607, 0.31],
      [0.218, 0.773, -1.718, 1.719, 0.32],
      [0.36, 0.812, -1.78, 1.78, 0.292],
      [0.468, 0.824, -1.782, 1.781, 0.254],
      [0.55, 0.824, -1.756, 1.74, 0.22],
      [0.658, 0.821, -1.728, 1.707, 0.2],
      [0.772, 0.814, -1.65, 1.693, 0.22],
      [0.836, 0.81, -1.51, 1.69, 0.2],
      [0.92, 0.795, -1.16, 1.678, 0.19],
      [0.951, 0.789, -0.968, 1.671, 0.185],
    ],
    carPaint,
  );
  shell(
    [
      [0.932, 0.789, -0.998, 1.671, 0.195],
      [0.983, 0.783, -0.921, 1.669, 0.193],
      [1.206, 0.734, -0.65, 1.616, 0.186],
      [1.37, 0.686, -0.389, 1.538, 0.211],
      [1.416, 0.655, -0.311, 1.469, 0.235],
    ],
    glass,
  );
  shell(
    [
      [1.383, 0.687, -0.366, 1.526, 0.22],
      [1.43, 0.662, -0.312, 1.469, 0.245],
      [1.468, 0.58, -0.217, 1.348, 0.247],
      [1.48, 0.455, -0.036, 1.15, 0.206],
    ],
    carPaint,
  );
  const tires = [];
  for (let s of [-1, 1]) {
    for (let z of [-1.196, 1.218]) {
      let x = 0.762 * s,
        y = 0.306,
        ax = new T.Group();
      ax.position.set(x, y, z);
      vehicle.add(ax);
      let wheel = new T.Group();
      ax.add(wheel);
      tires.push({ wheel, ax, front: z < 0 });
      let ring = (r, d, m, x = 0) => {
        let o = mesh(new T.CylinderGeometry(r, r, d, 16), m, [x, 0, 0], wheel);
        o.rotation.z = pi / 2;
        return o;
      };
      ring(0.306, 0.187, rubber);
      ring(0.214, 0.202, alloy);
      ring(0.193, 0.207, dark);
      ring(0.141, 0.209, alloy);
      for (let i = 0; i < 7; i++) {
        let t = (i * TAU) / 7;
        cube(0.111 * s, 0.108 * cos(t), 0.108 * sin(t), 0.023, 0.166, 0.043, alloy, wheel).rotation.x =
          t + 0.08;
      }
      ring(0.054, 0.245, dark);
      let arch = mesh(new T.TorusGeometry(0.322, 0.022, 5, 19, pi * 1.14), carPaint, [0.822 * s, 0.305, z]);
      arch.rotation.set(0, pi * 0.5, -0.07 * pi, 'YXZ');
      let edge = mesh(new T.TorusGeometry(0.31, 0.017, 5, 19, pi * 1.12), rubber, [0.829 * s, 0.305, z]);
      edge.rotation.set(0, pi * 0.5, -0.06 * pi, 'YXZ');
    }
    panel(carPaint, [
      [s * 0.786, 0.936, -1.01],
      [s * 0.791, 0.948, -0.832],
      [s * 0.686, 1.395, -0.282],
      [s * 0.652, 1.413, -0.38],
    ]);
    panel(black, [
      [s * 0.793, 0.944, 0.176],
      [s * 0.794, 0.944, 0.29],
      [s * 0.69, 1.395, 0.29],
      [s * 0.69, 1.395, 0.145],
    ]);
    panel(carPaint, [
      [s * 0.788, 0.938, 1.176],
      [s * 0.802, 0.934, 1.49],
      [s * 0.712, 1.366, 1.429],
      [s * 0.662, 1.426, 1.142],
      [s * 0.688, 1.35, 1.16],
    ]);
    barrel([s * 0.786, 0.945, -0.92], [s * 0.794, 0.945, 1.31], 0.015, black);
    for (let z of [0.19, 1.141, -0.932]) {
      barrel([s * 0.814, 0.82, z], [s * 0.821, 0.47, z], 0.0058, dark);
      barrel([s * 0.814, 0.82, z], [s * 0.791, 0.941, z], 0.005, dark);
    }
    for (let z of [0.003, 0.947]) oval(s * 0.815, 0.829, z, 0.021, 0.029, 0.109, carPaint);
    barrel([s * 0.77, 0.979, -0.79], [s * 0.91, 1.002, -0.76], 0.036, black);
    oval(s * 0.914, 1.042, -0.765, 0.114, 0.078, 0.096, dark);
    oval(s * 0.921, 1.071, -0.776, 0.107, 0.06, 0.098, carPaint);
    oval(s * 0.921, 1.039, -0.689, 0.087, 0.047, 0.012, alloy);
    panel(red, [
      [s * 0.526, 0.628, 1.732],
      [s * 0.754, 0.64, 1.68],
      [s * 0.796, 0.803, 1.608],
      [s * 0.729, 1.046, 1.597],
      [s * 0.566, 1.09, 1.683],
    ]);
    panel(red, [
      [s * 0.516, 0.65, 1.741],
      [s * 0.74, 0.66, 1.715],
      [s * 0.731, 1.036, 1.656],
      [s * 0.563, 1.092, 1.683],
    ]);
    panel(stopLight, [
      [s * 0.542, 0.691, 1.749],
      [s * 0.699, 0.702, 1.724],
      [s * 0.687, 0.815, 1.723],
      [s * 0.558, 0.802, 1.738],
    ]);
    for (let j of [0, 1, 2, 3])
      barrel(
        [s * 0.554, 0.71 + j * 0.025, 1.752 - j * 0.004],
        [s * 0.7, 0.72 + j * 0.025, 1.73 - j * 0.004],
        0.006,
        red,
      );
    panel(lights, [
      [s * 0.556, 0.824, 1.737],
      [s * 0.695, 0.831, 1.714],
      [s * 0.678, 0.89, 1.704],
      [s * 0.564, 0.885, 1.727],
    ]);
    barrel([s * 0.574, 1.042, 1.708], [s * 0.692, 1.01, 1.68], 0.017, stopLight);
    oval(s * 0.639, 0.331, 1.766, 0.095, 0.023, 0.014, red);
    panel(lights, [
      [s * 0.312, 0.62, -1.758],
      [s * 0.712, 0.633, -1.709],
      [s * 0.778, 0.782, -1.59],
      [s * 0.399, 0.754, -1.686],
    ]);
    oval(s * 0.623, 0.429, -1.75, 0.084, 0.051, 0.041, lights);
  }
  panel(black, [
    [-0.55, 0.616, 1.737],
    [0.55, 0.616, 1.737],
    [0.573, 1.074, 1.684],
    [-0.573, 1.074, 1.684],
  ]);
  panel(carPaint, [
    [-0.535, 0.62, 1.747],
    [0.535, 0.62, 1.747],
    [0.557, 0.956, 1.706],
    [-0.557, 0.956, 1.706],
  ]);
  panel(glass, [
    [-0.574, 0.97, 1.701],
    [0.574, 0.97, 1.701],
    [0.626, 1.306, 1.587],
    [0.548, 1.371, 1.56],
    [-0.548, 1.371, 1.56],
    [-0.626, 1.306, 1.587],
  ]);
  cube(0, 1.383, 1.525, 1.19, 0.042, 0.148, carPaint).rotation.x = 0.075;
  cube(0, 1.357, 1.598, 0.405, 0.032, 0.025, stopLight);
  barrel([0.026, 1.024, 1.697], [-0.358, 1.04, 1.7], 0.011, rubber);
  barrel([0.086, 1.009, 1.703], [-0.012, 1.031, 1.71], 0.016, black);
  barrel([0, 1.474, 0.97], [0, 1.831, 1.225], 0.008, dark);
  oval(0, 1.468, 0.97, 0.033, 0.039, 0.083, black);
  cube(0, 0.242, 1.706, 0.98, 0.082, 0.046, dark);
  cube(0, 0.373, -1.774, 0.873, 0.12, 0.028, black);
  cube(0, 0.687, -1.737, 0.69, 0.14, 0.026, dark);
  for (let i = -6; i <= 6; i++) cube(i * 0.047, 0.693, -1.757, 0.009, 0.12, 0.013, alloy);

  for (let s of [-1, 1]) cube(0, 0.448, 1.799 * s, 0.529, 0.116, 0.031, alloy);
  let root = new T.Group();
  function batch(parts) {
    let positions = [],
      colors = [],
      normals = [],
      ids = [];
    for (let o of parts) {
      o.updateMatrix();
      let g = o.geometry.clone().applyMatrix4(o.matrix),
        n = positions.length / 3,
        m = o.material;
      positions.push(...g.attributes.position.array);
      normals.push(...g.attributes.normal.array);
      for (let j = 0; j < g.attributes.position.count; j++) colors.push(m.color.r, m.color.g, m.color.b);
      if (g.index) for (let k of g.index.array) ids.push(k + n);
      else for (let j = 0; j < g.attributes.position.count; j++) ids.push(j + n);
    }
    let g = new T.BufferGeometry();
    g.setIndex(ids);
    for (let [key, arr] of [
      ['position', positions],
      ['normal', normals],
      ['color', colors],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(arr, 3));
    return g;
  }
  const chunks = [carPaint, lights, stopLight, null].map((m) =>
    batch(
      vehicle.children.filter(
        (o) => o.isMesh && (m ? o.material === m : ![lights, stopLight, carPaint].includes(o.material)),
      ),
    ),
  );
  let rims = tires.map((t) => ({
    geo: batch(t.wheel.children),
    position: t.ax.position.clone(),
    front: t.front,
  }));
  return { chunks, rims };
}
const npcTemplate = trafficTemplate();
const paintOptions = [0x9b2625, 0xc0c4c6, 0xf6f2de, 0x214868, 0x9facba, 0x223342, 0x649142, 0x764d3a];
const npcMetal = new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, shininess: 43 });
const trafficFleet = [];
function trafficCar(track, dir, s, id) {
  let model = new T.Group(),
    body = new T.MeshStandardMaterial({
      color: paintOptions[id % 8],
      metalness: 0.39,
      roughness: 0.37,
      side: T.DoubleSide,
    });
  let front = new T.MeshLambertMaterial({ color: 0xeee9e4, side: T.DoubleSide }),
    rear = new T.MeshLambertMaterial({ color: 0xba1109, side: T.DoubleSide });
  [body, front, rear, npcMetal].forEach((m, i) => {
    let o = new T.Mesh(npcTemplate.chunks[i], m);
    o.castShadow = i === 0 || i === 3;
    o.receiveShadow = true;
    model.add(o);
  });
  let wheels = npcTemplate.rims.map((r) => {
    let m = new T.Mesh(r.geo, npcMetal);
    m.position.copy(r.position);
    m.rotation.order = 'YXZ';
    model.add(m);
    return m;
  });
  let shade = contact.clone();
  shade.scale.set(0.86, 0.85, 1);
  model.add(shade);
  let length = [1, 1.11, 1.18, 1.03][id % 4];
  model.scale.set(id % 3 === 2 ? 1.06 : 1, 1 + (id % 3) * 0.035, length);
  scene.add(model);
  model.visible = false;
  let c = {
    model,
    wheels,
    body,
    front,
    rear,
    track,
    dir,
    s,
    id,
    desired: 8.6 + (id % 4),
    braking: false,
    speed: 7.8,
    half: 1.75 * length,
    x: 0,
    z: 0,
  };
  relocateNPC(c, 0);
  trafficFleet.push(c);
}
function npcLighting(c) {
  c.body.envMapIntensity = weather.night ? 0.075 : 0.88;
  c.front.emissive.setHex(weather.night ? 0xfff3da : 0x39362b);
  c.rear.emissive.setHex(c.braking ? 0xff2200 : weather.night ? 0xb50800 : 0x280000);
}
function roadTrack(ref) {
  const list = roads.filter((r) => r.ref === ref && r.kind <= 1 && r.length > 0.1);
  let parts = list.map((section) => [section]);
  for (let a of parts)
    if (a.length) {
      for (let i = 0; i < parts.length; i++) {
        let b = parts[i];
        if (!b.length || a === b) continue;
        if (a.at(-1).path.at(-1) === b[0].path[0]) {
          a.push(...b);
          b.length = 0;
          i = -1;
        } else if (b.at(-1).path.at(-1) === a[0].path[0]) {
          a.unshift(...b);
          b.length = 0;
          i = -1;
        }
      }
    }
  const set = parts.sort(
    (a, b) => b.reduce((s, t) => s + t.length, 0) - a.reduce((s, t) => s + t.length, 0),
  )[0];
  let path = [],
    length = 0;
  for (let rd of set)
    for (let i = 1; i < rd.path.length; i++) {
      let a = rd.path[i - 1],
        b = rd.path[i],
        d = dist(a, b);
      if (d < 0.002) continue;
      path.push({ a, b, d, start: length, rd });
      length += d;
    }
  return { path, length, ref };
}
function sampleRoad(track, s, dir) {
  const ar = track.path;
  let l = 0,
    h = ar.length - 1;
  while (l < h) {
    let m = (l + h + 1) >> 1;
    if (ar[m].start > s) h = m - 1;
    else l = m;
  }
  let { a, b, d, start, rd } = ar[l],
    p = mixpt(a, b, clamp((s - start) / d));
  let right = dir * (rd.w * 0.232),
    x = (b.x - a.x) / d,
    z = (b.z - a.z) / d;
  let q = offset(p, -z, x, right);
  return { ...q, y: surface(rd, q) + 0.127, rd };
}
function relocateNPC(c, dt) {
  let pos = sampleRoad(c.track, c.s, c.dir),
    a = sampleRoad(c.track, c.s - c.dir * 1.56, c.dir),
    b = sampleRoad(c.track, c.s + c.dir * 1.56, c.dir);
  c.x = pos.x;
  c.z = pos.z;
  c.yaw = atan(b.x - a.x, a.z - b.z);
  let m = c.model;
  m.visible =
    weather.traffic && d2(c, car) < [134, 195, 268][level] ** 2 && c.s > 1 && c.s < c.track.length - 1;
  if (!m.visible) return;
  m.position.set(c.x, pos.y, c.z);
  m.rotation.set(Math.atan((b.y - a.y) / 3.12), -c.yaw, 0, 'YXZ');
  for (let wheel of c.wheels) {
    wheel.rotation.x -= (c.speed * dt) / 0.307;
    if (wheel.position.z < 0) wheel.rotation.y = -c.bend * 0.31 || 0;
  }
  npcLighting(c);
}
function initTraffic() {
  for (let [ref, gap] of [
    [3420, 252],
    [547, 305],
    [3280, 235],
  ]) {
    let line = roadTrack(ref);
    for (let dir of [1, -1]) {
      let tail = ref === 3420 ? (dir === 1 ? 145 : 325) : gap * 0.4 + (dir + 1) * 52;
      for (let s = line.length - tail; s > 7; s -= gap) trafficCar(line, dir, s, trafficFleet.length);
    }
  }
}
function trafficStep(dt) {
  if (!weather.traffic) return;
  for (let c of trafficFleet) {
    let ahead = sampleRoad(c.track, c.s + c.dir * 12, c.dir);
    c.bend = angle(atan(ahead.x - c.x, c.z - ahead.z) - c.yaw);
    let speed = Math.min(c.desired, Math.max(3, 14 - abs(c.bend) * 24)),
      gap = Infinity;
    for (let peer of trafficFleet) {
      if (peer === c || peer.track !== c.track || peer.dir !== c.dir) continue;
      let d = (peer.s - c.s) * c.dir;
      if (d > 0) gap = Math.min(gap, d - 4.55);
    }
    let x = car.x - c.x,
      z = car.z - c.z,
      forward = x * sin(c.yaw) - z * cos(c.yaw),
      side = x * cos(c.yaw) + z * sin(c.yaw);
    if (forward > 0 && forward < 38 && abs(side) < 2.06) gap = Math.min(gap, forward - 4.6);
    let target = Math.min(speed, Math.max(0, (gap - 2.25) * 0.87));
    c.braking = target < c.speed - 0.5;
    c.speed += clamp(target - c.speed, -7.2 * dt, 1.84 * dt);
    c.s += Math.min(c.speed * dt, Math.max(0, gap - 0.85)) * c.dir;
    if (c.s > c.track.length || c.s < 0) {
      let otherEnd = c.dir > 0 ? 2 : c.track.length - 2,
        point = sampleRoad(c.track, otherEnd, c.dir);
      if (dist(car, point) > 78 && !trafficFleet.some((v) => v !== c && d2(v, point) < 22 ** 2)) {
        c.s = otherEnd;
        c.speed = 6.2;
      } else {
        c.s = c.dir > 0 ? c.track.length : 0;
        c.speed = 0;
      }
    }
    relocateNPC(c, dt);
  }
}
function trafficBlock(p, yaw) {
  if (!weather.traffic) return false;
  for (let bot of trafficFleet) {
    if (!bot.model.visible || d2(bot, p) > 30) continue;
    for (let side of [-1, 0, 1]) {
      const corner = offset(p, sin(yaw), -cos(yaw), side * 1.42);
      let dx = corner.x - bot.x,
        dz = corner.z - bot.z;
      let longitudinal = dx * sin(bot.yaw) - dz * cos(bot.yaw),
        lateral = abs(dx * cos(bot.yaw) + dz * sin(bot.yaw));
      if (lateral < 1.71 && abs(longitudinal) < bot.half + 0.69 && d2(p, bot) < d2(car, bot)) return true;
    }
  }
  return false;
}
