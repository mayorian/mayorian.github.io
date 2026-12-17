// All light sources keep a stable shader layout when the time changes.
const weather = { night: false, lamps: false, traffic: true },
  timeU = { value: 0 },
  nightU = { value: 0 };
const glowMap = canvasTexture(128, 128, (c) => {
  let r = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  ['#ffffffff', '#ffffffb0', '#ffffff39', '#ffffff10', '#ffffff00'].forEach((col, i) =>
    r.addColorStop([0, 0.09, 0.21, 0.53, 1][i], col),
  );
  c.fillStyle = r;
  c.fillRect(0, 0, 128, 128);
});
const bulbs = [];
function glowSprite(parent, p, color, w, kind) {
  let m = new T.SpriteMaterial({
    map: glowMap,
    color,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  let o = new T.Sprite(m);
  o.position.copy(p);
  o.scale.setScalar(w);
  parent.add(o);
  bulbs.push({ o, kind });
  return o;
}
const darkSky = canvasTexture(2048, 1024, (ctx, w, h) => {
  let gradient = ctx.createLinearGradient(0, 0, 0, h * 0.57);
  gradient.addColorStop(0, '#020818');
  gradient.addColorStop(0.65, '#10203e');
  gradient.addColorStop(0.88, '#405373');
  gradient.addColorStop(1, '#192335');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.21;
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(tex.sky.image, 0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#fff9e2';
  for (let i = 0; i < 3300; i++) {
    ctx.globalAlpha = 0.16 + rnd() * 0.81;
    ctx.fillRect(rnd() * w, rnd() * 428, 0.3 + rnd() * 0.88, 0.8);
  }
  ctx.globalAlpha = 1;
  let halo = ctx.createRadialGradient(1180, 380, 7, 1180, 380, 122);
  halo.addColorStop(0, '#b4dffff0');
  halo.addColorStop(0.14, '#adcfff54');
  halo.addColorStop(1, '#aedcff00');
  ctx.fillStyle = halo;
  ctx.fillRect(1000, 220, 350, 330);
  ctx.fillStyle = '#fffee6';
  ctx.beginPath();
  ctx.arc(1180, 380, 6, 0, TAU);
  ctx.fill();
});
darkSky.mapping = T.EquirectangularReflectionMapping;
const lampPositions = new Map(),
  streetBulbs = [];
function addLamp(p) {
  let id = p[0].toFixed(1) + '_' + p[2].toFixed(1);
  if (lampPositions.has(id)) return;
  let pos = vec(...p);
  lampPositions.set(id, pos);
  streetBulbs.push(glowSprite(scene, pos, 0xffcb82, 3.8, 'street'));
}
const pools = [0, 1, 2].map(() => {
  let o = new T.PointLight(0xffcb86, 0, 23, 1.65);
  scene.add(o);
  return o;
});
function applySky() {
  let n = weather.night;
  nightU.value = n ? 1 : 0;
  scene.background = n ? darkSky : sky;
  scene.backgroundIntensity = n ? 0.84 : 1.16;
  scene.fog.color.setHex(n ? 0x18243b : 0xc8d7e3);
  scene.fog.density = n ? 0.0031 : 0.00064;
  hemi.color.setHex(n ? 0xa9c6ff : 0xe0efff);
  hemi.groundColor.setHex(n ? 0x566883 : 0xdbcdb7);
  hemi.intensity = n ? 0.23 : 1.93;
  sun.color.setHex(n ? 0x9ebdff : 0xfff2d9);
  sun.intensity = n ? 0.28 : 2.82;
  for (const mat of carMats) if ('envMapIntensity' in mat) mat.envMapIntensity = n ? 0.084 : 1.16;
  if (typeof trafficFleet !== 'undefined') for (let npc of trafficFleet) npcLighting(npc);
  for (const l of pools) l.intensity = 0;
  document.body.classList.toggle('night', n);
  dirty = true;
  updateSwitches();
}
function atmosphere(dt) {
  timeU.value += dt;
  grassUpdate();
  let n = weather.night;
  if (n) {
    let near = [...lampPositions.values()]
      .filter((p) => d2(car, p) < 1450)
      .sort((a, b) => d2(a, car) - d2(b, car));
    pools.forEach((lamp, i) => {
      let p = near[i];
      if (p) lamp.position.copy(p).y -= 0.36;
      lamp.intensity = p ? 86 * clamp((37 - dist(car, p)) / 11) : 0;
    });
  }
  for (let { o, kind } of bulbs) {
    let street = kind === 'street',
      value = street
        ? n && d2(car, o.position) < 33000
          ? 0.86
          : 0
        : kind === 'beam'
          ? weather.lamps && !insideCar
            ? 0.8
            : 0
          : car.braking
            ? 0.88
            : weather.lamps
              ? 0.58
              : 0;
    o.visible = value > 0;
    o.material.opacity = value;
  }
}
// Thousands of short tapered blades, grouped into local patches for culling.
const meadow = new Map(),
  grassMaterial = lam();
grassMaterial.onBeforeCompile = (s) => {
  s.uniforms.uTime = timeU;
  s.vertexShader =
    'uniform float uTime;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
  #include <begin_vertex>
  float blade=clamp(color.g*4.-.24,0.,1.);
  transformed.x+=.053*blade*sin(position.x*.56+position.z*.85+uTime*2.4);
  transformed.z+=.029*blade*sin(position.x*1.44-uTime*1.7);
 `,
    );
};
function meadowTile(i, j) {
  const clusters = new Batch();
  let geo = new T.BufferGeometry(),
    p = [],
    colors = [],
    pos = pt(i * 20 + 10, j * 20 + 10);
  let restore = seed;
  seed = (cid(i, j) * 6571 + 771) >>> 0;
  for (let k = 0; k < 980; k++) {
    let a = pt(i * 20 + rnd() * 20, j * 20 + rnd() * 20),
      list = roadIndex.at(a),
      d = 99;
    for (let e of list)
      d = Math.min(
        d,
        dist(a, foot(a, e.a, e.b)) - e.rd.w * 0.5 - (e.rd.ref === 3420 && a.x > -193 ? 1.31 : 0.33),
      );
    if (
      d < 0.1 ||
      onBuilding(a, 0.48) ||
      pathIndex.at(a).some((e) => d2(a, foot(a, e.a, e.b)) < e.h ** 2) ||
      isAccess(a, 0.39) ||
      atPlot(a, 'parking') ||
      atPlot(a, 'pitch')
    )
      continue;
    if (brookIndex.at(a).some((e) => dist(a, foot(a, e.a, e.b)) < e.w + 0.17)) continue;
    if (level > 0) wildFlowers(clusters, a, d, k);
    let y = Y(a) - 0.055,
      h = (0.096 + rnd() * 0.242) * clamp(0.65 + d * 0.11, 0.71, 1.25),
      r = rnd(),
      b = rnd();
    for (let m = 0; m < 4; m++) {
      let x = a.x + rnd() * 0.26,
        z = a.z + rnd() * 0.21,
        theta = rnd() * pi,
        w = 0.009 + rnd() * 0.013,
        dx = cos(theta) * w,
        dz = sin(theta) * w;
      p.push(x - dx, y, z - dz, x + dx, y, z + dz, x + dz * 3, y + h * (0.6 + rnd() * 0.57), z + dx * 3);
      colors.push(
        0.046,
        0.082,
        0.018,
        0.05,
        0.097,
        0.021,
        0.137 + r * 0.15,
        0.224 + b * 0.118,
        0.028 + r * 0.04,
      );
    }
  }
  seed = restore;
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  let o = new T.Mesh(geo, grassMaterial);
  o.receiveShadow = true;
  clusters.finish(o, false);
  scene.add(o);
  return { pos, o };
}
let grassLast = pt(5e4, 5e4),
  grassLevel = -1;
function grassUpdate() {
  if (grassLevel === level && d2(car, grassLast) < 36) return;
  grassLevel = level;
  grassLast = pt(car.x, car.z);
  let range = [0, 31, 49][level],
    x = Math.floor(car.x / 20),
    z = Math.floor(car.z / 20);
  for (let i = x - 3; i <= x + 3; i++)
    for (let j = z - 3; j <= z + 3; j++) {
      let key = cid(i, j);
      if (!meadow.has(key) && dist(car, pt(i * 20 + 10, j * 20 + 10)) < range)
        meadow.set(key, meadowTile(i, j));
    }
  for (let [k, t] of meadow)
    if (!range || dist(t.pos, car) > range + 12) {
      scene.remove(t.o);
      t.o.children.forEach((o) => o.geometry.dispose());
      t.o.geometry.dispose();
      meadow.delete(k);
    }
}
