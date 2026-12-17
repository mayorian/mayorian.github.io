// Four small cutout patches rendered on the same batched surface. The atlas is
// drawn once, using seeded variation in stems, leaves and flower heads.
const floraAtlas = canvasTexture(1024, 256, (c) => {
  const save = seed;
  seed = 5137;
  for (let j = 0; j < 4; j++) {
    c.save();
    c.translate(j * 256, 0);
    c.beginPath();
    c.rect(1, 1, 254, 253);
    c.clip();
    let n = j === 3 ? 74 : 184;
    for (let i = 0; i < n; i++) {
      let x = 43 + rnd() * 174,
        h = 31 + rnd() * (j === 3 ? 177 : 139),
        top = 253 - h;
      let y = x + (x - 130) * 0.22 + rnd() * 47 - 22;
      let t = rnd(),
        hue = (j === 2 ? 54 : 69) + rnd() * 24;
      let stem = c.createLinearGradient(0, 250, 0, top);
      stem.addColorStop(0, '#2e3814');
      stem.addColorStop(1, 'hsl(' + hue + ', ' + (33 + 20 * t) + '%, ' + (30 + 26 * rnd()) + '%)');
      c.fillStyle = stem;
      c.beginPath();
      c.moveTo(x - 3, 256);
      c.quadraticCurveTo(x - 4, top + h * 0.2, y, top);
      c.quadraticCurveTo(x + 3, top + h * 0.31, x + 4, 256);
      c.fill();
      if (j === 3 || i % 4 === 0) {
        c.fillStyle = 'hsl(' + hue + ',45%,' + (23 + rnd() * 20) + '%)';
        for (let s of [-1, 1]) {
          let yp = top + h * (0.25 + 0.51 * rnd()),
            xp = lerp(x, y, 0.4);
          c.beginPath();
          c.moveTo(xp, yp);
          c.quadraticCurveTo(xp + s * 11, yp - 29, xp + s * 32, yp - 23);
          c.quadraticCurveTo(xp + s * 13, yp - 15, xp, yp);
          c.fill();
        }
      }
    }
    for (let i = 0; i < (j === 1 ? 9 : j === 2 ? 5 : 12); i++) {
      const x = 24 + rnd() * 204,
        y = 28 + rnd() * 113;
      c.strokeStyle = j === 0 ? '#aaa369' : '#78873b';
      c.lineWidth = 1.84;
      c.beginPath();
      c.moveTo(x * 0.62 + 53, 256);
      c.quadraticCurveTo(x + 8, y + 30, x, y);
      c.stroke();
      if (j === 1 || j === 2) {
        for (let n = 0; n < 7; n++) {
          let a = (n * TAU) / 7;
          c.fillStyle = j === 1 ? '#fff9d6' : '#ffce31';
          c.beginPath();
          c.ellipse(x + cos(a) * 4, y + sin(a) * 3.2, 3, 1.93, a, 0, TAU);
          c.fill();
        }
        c.fillStyle = j === 1 ? '#dca62c' : '#d28413';
        c.beginPath();
        c.arc(x, y, 2.1, 0, TAU);
        c.fill();
      } else {
        c.fillStyle = j === 0 ? '#c3b66b' : '#9d983e';
        for (let k = 0; k < 8; k++) {
          c.beginPath();
          c.ellipse(x + (k % 2 ? 2 : -2), y - k * 2.35, 1.51, 3.8, k % 2 ? -0.4 : 0.4, 0, TAU);
          c.fill();
        }
      }
    }
    c.restore();
  }
  seed = save;
});
const herbs = lam(floraAtlas, { alphaTest: 0.335, alphaToCoverage: true });
herbs.onBeforeCompile = (s) => {
  s.uniforms.seconds = timeU;
  s.vertexShader =
    'uniform float seconds;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
 #include <begin_vertex>
 transformed.x+=.035*sin(position.z+.67*position.x+seconds*2.6)*uv.y*uv.y;
 transformed.z+=.021*cos(position.x*1.1+seconds*1.3)*uv.y*uv.y;`,
    );
  s.fragmentShader = s.fragmentShader.replace(
    '#include <normal_fragment_maps>',
    `
 normal=normalize(normal*.22+mat3(viewMatrix)*vec3(0.,1.,0.));`,
  );
};
function wildFlowers(g, a, d, k) {
  if (k % 3 !== 0 || d < 0.21) return;
  const patch = sin(a.x * 0.506 + a.z * 0.214) + cos(a.x * 0.337 - a.z * 0.497);
  if ((d > 2.42 && patch < 0.21) || (d < 2.42 && patch < -0.7)) return;
  const h = (0.21 + rnd() * 0.242) * (1 + patch * 0.112) * (d < 1.6 ? 0.823 : 1),
    ang = rnd() * pi;
  const tile = patch > 1.3 ? (sin(a.x * 0.133 + a.z * 0.23) > 0 ? 1 : 2) : patch < 0.55 ? 3 : 0;
  const w = h * 0.63,
    base = Y(a) - 0.059,
    col = tile === 1 ? 0xfffef2 : tile === 3 ? 0xd4e39b : 0xf0f0d7;
  for (let i = 0; i < 2; i++) {
    const t = ang + i * pi * 0.5,
      p = offset(a, cos(t), sin(t), -w),
      q = offset(a, cos(t), sin(t), w);
    let u = (tile + 0.008) * 0.25;
    g.quad(herbs, xyz(p, base), xyz(q, base), xyz(q, base + h), xyz(p, base + h), col, [
      [u, 0],
      [u + 0.246, 0],
      [u + 0.246, 1],
      [u, 1],
    ]);
  }
}
// Distant crowns use a second mesh, culled in 320 m blocks. They only fill
// the gap between the full tree meshes and the hills on the orthophoto.
const woods = [],
  woodStart = { value: 330 },
  distantTree = lam(tex.oak, { alphaTest: 0.31, alphaToCoverage: true });
distantTree.onBeforeCompile = (s) => {
  s.uniforms.innerEdge = woodStart;
  s.vertexShader =
    'uniform float innerEdge;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
 #include <begin_vertex>
 float distanceToEye=length(cameraPosition.xz-position.xz);
 float fade=smoothstep(innerEdge-45.,innerEdge+47.,distanceToEye)*(1.-smoothstep(1020.,1490.,distanceToEye));
 transformed.y-=19.*(1.-fade);
 `,
    );
  s.fragmentShader = s.fragmentShader.replace(
    '#include <normal_fragment_maps>',
    'normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));',
  );
};
function forestBelt() {
  let batches = new Map(),
    restore = seed;
  seed = 144226;
  for (let i = 0; i < trees.length; i += 2) {
    if (rnd() > 0.42) continue;
    const p = pt(trees[i], trees[i + 1]);
    if (!clearRoad(p, 4.2) || onBuilding(p, 2)) continue;
    let x = Math.floor(p.x / 320),
      z = Math.floor(p.z / 320),
      key = cid(x, z);
    if (!batches.has(key)) batches.set(key, { x: x * 320 + 160, z: z * 320 + 160, g: new Batch() });
    let batch = batches.get(key),
      height = 10.4 + rnd() * 9.66,
      y = Y(p) - 2.15;
    let tint = new T.Color().setRGB(0.718 + rnd() * 0.33, 0.864 + rnd() * 0.55, 0.72 + rnd() * 0.25),
      ang = rnd() * pi;
    for (let k = 0; k < 2; k++) {
      let t = ang + k * pi * 0.5;
      let a = offset(p, cos(t), sin(t), height * 0.433),
        b = offset(p, cos(t), sin(t), -height * 0.433);
      batch.g.face(distantTree, a, b, y, y + height, tint);
    }
  }
  for (let { x, z, g } of batches.values()) {
    let group = new T.Group();
    g.finish(group, false);
    for (let o of group.children) o.receiveShadow = false;
    scene.add(group);
    woods.push({ x, z, group });
  }
  seed = restore;
}
function woodlandLod(p) {
  const limit = [0, 905, 1560][level];
  woodStart.value = [150, 251, 349][level];
  for (let cell of woods) {
    let d = d2(p, cell);
    cell.group.visible = !!limit && d < limit * limit && d > Math.max(0, woodStart.value - 277) ** 2;
  }
}
forestBelt();
