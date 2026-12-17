const vehicle = new T.Group();
scene.add(vehicle);
const environment = canvasTexture(2048, 1024, (ctx, w, h) => {
  ctx.drawImage(tex.sky.image, 0, 0, w, h);
  let grad = ctx.createLinearGradient(0, 460, 0, h);
  grad.addColorStop(0, '#b7d0de');
  grad.addColorStop(0.12, '#364030');
  grad.addColorStop(0.2, '#242b31');
  grad.addColorStop(1, '#73716b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 460, w, h);
  for (let i = 0; i < 150; i++) {
    let x = rnd() * w,
      y = 416 + rnd() * 114;
    ctx.fillStyle = rnd() > 0.5 ? '#424939' : '#343c37';
    ctx.fillRect(x, y, 15 + 35 * rnd(), 570 - y);
    if (i % 3 === 0) ctx.drawImage(tex.tree.image, x, y - 70, 72, 111);
  }
});
environment.mapping = T.EquirectangularReflectionMapping;
const contact = new T.Mesh(
  new T.PlaneGeometry(3.65, 7.05),
  new T.MeshBasicMaterial({
    map: canvasTexture(256, 256, (c, w, h) => {
      let g = c.createRadialGradient(128, 128, 45, 128, 128, 128);
      g.addColorStop(0, '#000000cf');
      g.addColorStop(0.58, '#00000069');
      g.addColorStop(1, '#00000000');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  }),
);
contact.rotation.x = -pi / 2;
contact.position.y = 0.027;
vehicle.add(contact);

// The compressed file retains the source materials, original UVs, wheel and steering meshes.
const wheelRadius = 0.3319,
  wheelBase = 2.686,
  vehicleParts = {},
  carMats = [],
  tires = [],
  headlamps = [];
const steeringCenter = vec(...OCTAVIA.steering.center),
  steeringAxis = vec(...OCTAVIA.steering.axis).normalize(),
  steeringRatio = 14.9;
const instrumentTexture = canvasTexture(768, 220, () => {});
let lastCluster = '',
  insideCar = false;
function cluster() {
  let speed = Math.round(abs(car.v) * 3.6),
    rpm = Math.round(box.rpm / 50) * 50,
    gear = gearText();
  let key = [speed, rpm, gear, weather.lamps].join('/');
  if (lastCluster === key) return;
  lastCluster = key;
  let c = instrumentTexture.image.getContext('2d');
  c.fillStyle = '#06101b';
  c.fillRect(0, 0, 768, 220);
  c.textAlign = 'center';
  c.fillStyle = '#e6fafc';
  c.font = '700 111px Inter';
  c.fillText(speed, 384, 146);
  c.fillStyle = '#9daebd';
  c.font = '500 33px Inter';
  c.fillText('km/h', 384, 189);
  c.fillStyle = '#bdedce';
  c.font = '700 68px Inter';
  c.fillText(gear, 109, 144);
  c.fillStyle = '#cfe3ed';
  c.font = '600 43px Inter';
  c.fillText(rpm, 630, 138);
  c.font = '500 26px Inter';
  c.fillStyle = '#9daebd';
  c.fillText('ot/min', 630, 173);
  for (let i = 0; i < 38; i++) {
    c.fillStyle = i / 38 < rpm / 6500 ? (i >= 33 ? '#ff634e' : '#8de4c8') : '#243245';
    c.fillRect(24 + 19 * i, 18, 16, 10);
  }
  if (weather.lamps) {
    c.fillStyle = '#58ed81';
    c.fillRect(65, 49, 85, 6);
  }
  instrumentTexture.needsUpdate = true;
}
async function loadOctavia() {
  let images = [];
  const maps = Promise.all(
    Object.entries(OCTAVIA.images).map(async ([n, url]) => {
      const t = await loader.loadAsync(url);
      t.colorSpace = [0, 2, 3, 4, 5, 8, 9, 10, 12, 14, 15, 16, 19, 20, 21].includes(+n)
        ? T.NoColorSpace
        : T.SRGBColorSpace;
      t.flipY = false;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = 4;
      images[n] = t;
    }),
  );
  let raw = Uint8Array.from(atob(OCTAVIA.buffer), (c) => c.charCodeAt(0));
  let buffer = await new Response(
    new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer();
  await maps;
  OCTAVIA.buffer = null;
  OCTAVIA.images = null;
  for (const [i, d] of OCTAVIA.materials.entries()) {
    let [r, g, b, a] = d.rgba,
      options = {
        color: new T.Color(Math.max(0.003, r), Math.max(0.003, g), Math.max(0.003, b)),
        roughness: clamp(d.rough, 0.12, 0.96),
        metalness: d.metal,
        side: T.DoubleSide,
      };
    for (let key of ['map', 'normalMap', 'emissiveMap'])
      if (images[d[key]]) {
        options[key] = images[d[key]];
        options[key].colorSpace = key === 'normalMap' ? T.NoColorSpace : T.SRGBColorSpace;
      }
    if (options.emissiveMap) options.emissive = 0x9ea9b1;
    if (options.normalMap) options.normalScale = new T.Vector2(0.47, 0.47);
    if ([32, 52, 53, 61].includes(i)) options.alphaTest = 0.38;
    if ([37, 21, 1, 2, 11, 24, 18].includes(i))
      Object.assign(options, { transparent: true, opacity: a, depthWrite: false, side: T.FrontSide });
    if (i === 21 || i === 37)
      Object.assign(options, {
        metalness: 0.16,
        color: 0x233640,
        roughness: 0.08,
        opacity: i === 21 ? 0.7 : 0.37,
      });
    if (i === 20)
      Object.assign(options, {
        color: 0x576472,
        metalness: 0.66,
        roughness: 0.264,
        clearcoat: 1,
        clearcoatRoughness: 0.133,
      });
    if (i === 60) options.color = 0x17181a;
    if (i === 10 || i === 24) options.color = 0x850006;
    if (i === 62) options.color = 0xd4dbdf;
    if (i === 3) options.color = 0xe0f3ff;
    if ([29, 35].includes(i)) {
      options.emissiveMap = options.map;
      options.emissive = 0xdddddd;
    }
    let m = i === 20 ? new T.MeshPhysicalMaterial(options) : new T.MeshStandardMaterial(options);
    if (i === 29) {
      m = new T.MeshBasicMaterial({ map: instrumentTexture, side: T.DoubleSide });
      instrumentTexture.flipY = false;
    }
    if (i === 35) m = new T.MeshBasicMaterial({ map: infotainment, side: T.DoubleSide });
    if (i === 19 || i === 40)
      m = new T.MeshBasicMaterial({ map: rearFeed.texture, color: 0xdfebf5, side: T.DoubleSide });
    m.name = d.name;
    carMats.push(m);
  }
  scene.environment = environment;
  vehicleParts.body = new T.Group();
  vehicleParts.steering = new T.Group();
  vehicleParts.steering.name = 'Volant • veniec, stred, tlačidlá a pádla';
  vehicle.add(vehicleParts.body);
  vehicleParts.body.add(vehicleParts.steering);
  vehicleParts.steering.position.copy(steeringCenter);
  for (let k = 0; k < 4; k++) {
    const front = k < 2,
      ax = new T.Group(),
      wheel = new T.Group(),
      side = k % 2 === 0 ? -1 : 1;
    ax.position.set(side * 0.76325, wheelRadius, (front ? -1 : 1) * wheelBase * 0.5);
    ax.add(wheel);
    vehicle.add(ax);
    vehicleParts['wheel' + k] = wheel;
    tires.push({ front, side, ax, wheel });
  }
  for (const [name, id, from, n, ni] of OCTAVIA.parts) {
    const geom = new T.BufferGeometry(),
      packed = new Int16Array(buffer, from, n * 8);
    const pivot =
      name === 'steering' ? steeringCenter : name === 'body' ? vec() : vehicleParts[name].parent.position;
    const positions = new Float32Array(n * 3),
      normals = new Float32Array(n * 3),
      uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      let k = 8 * i;
      positions[3 * i] = packed[k] * 0.0001 - pivot.x;
      positions[3 * i + 1] = packed[k + 1] * 0.0001 - pivot.y;
      positions[3 * i + 2] = packed[k + 2] * 0.0001 - pivot.z;
      for (let j = 0; j < 3; j++) normals[i * 3 + j] = packed[k + 3 + j] / 32760;
      uv[2 * i] = packed[k + 6] / 2048;
      uv[2 * i + 1] = packed[k + 7] / 2048;
      if (id === 19) {
        uv[2 * i] = 0.5 - positions[3 * i] * 2.73;
        uv[2 * i + 1] = 0.5 + (positions[3 * i + 1] - 1.236) * 6.52;
      }
      if (id === 40) {
        let x = positions[3 * i];
        uv[2 * i] = 0.5 - Math.sign(x) * 0.32 - (x - Math.sign(x) * 0.908) * 1.81;
        uv[2 * i + 1] = 0.5 + (positions[3 * i + 1] - 1.029) * 4.68;
      }
    }
    for (const [label, buf, size] of [
      ['position', positions, 3],
      ['normal', normals, 3],
      ['uv', uv, 2],
    ])
      geom.setAttribute(label, new T.BufferAttribute(buf, size));
    let ints = n >= 65535 ? Uint32Array : Uint16Array;
    geom.setIndex(new T.BufferAttribute(new ints(buffer, from + 16 * n, ni), 1));
    let obj = new T.Mesh(geom, carMats[id]);
    obj.name = name + ' ' + obj.material.name;
    obj.castShadow = !obj.material.transparent && name !== 'steering' && ![36, 32, 29, 53, 35].includes(id);
    obj.receiveShadow = true;
    obj.renderOrder = id === 1 ? 3 : id === 21 || id === 37 ? 4 : 0;
    vehicleParts[name].add(obj);
  }
  for (let s of [-1, 1]) {
    const lamp = new T.SpotLight(0xfff4e3, 0, 73, 0.347, 0.66, 1.72);
    lamp.position.set(s * 0.663, 0.666, -2.16);
    lamp.target.position.set(s * 2.15, -0.84, -24);
    vehicle.add(lamp, lamp.target);
    headlamps.push(lamp);
    glowSprite(vehicle, vec(0.633 * s, 0.694, -2.078), 0xe2f3ff, 1.15, 'beam');
    glowSprite(vehicle, vec(0.641 * s, 0.848, 2.273), 0xff3218, 0.79, 'tail');
  }
  // A soft instrument wash keeps the cabin usable in night mode.
  const cabinLamp = new T.PointLight(0xbdd7ec, 0, 1.03, 1.65);
  cabinLamp.position.set(-0.19, 1.22, -0.13);
  vehicle.add(cabinLamp);
  vehicleParts.cabinLamp = cabinLamp;
  vehicle.name = 'Škoda Octavia Combi 2024 • geyges';
}
function poseOctavia(driver) {
  insideCar = driver;
  vehicleParts.steering.quaternion.setFromAxisAngle(steeringAxis, -car.rack * steeringRatio);
  vehicleParts.body.rotation.set(car.pitch, 0, car.roll);
  let tc = car.turn;
  for (const t of tires) {
    t.ax.rotation.y = t.front ? -Math.atan((wheelBase * tc) / (1 - t.side * 0.76325 * tc)) : 0;
  }
  vehicleParts.cabinLamp.intensity = driver ? (weather.night ? 0.051 : 0.064) : 0;
  for (let l of headlamps) l.intensity = weather.lamps ? (weather.night ? 135 : 45) : 0;
  carMats[3].emissive.setHex(weather.lamps ? 0xf9fcff : 0x4b5357).multiplyScalar(weather.lamps ? 3 : 0.58);
  carMats[37].opacity = driver ? 0.018 : 0.46;
  carMats[37].side = T.FrontSide;
  carMats[10].emissive
    .setHex(car.braking ? 0xff1203 : weather.lamps ? 0xf00000 : 0x8c0500)
    .multiplyScalar(car.braking ? 4 : 1);
  carMats[1].emissive.setHex(car.braking ? 0xdc0703 : weather.lamps ? 0x860308 : 0x280203);
  carMats[24].emissive.setHex(car.braking ? 0xff0a00 : 0x360000);
  carMats[2].emissive.setHex(box.gear === -1 ? 0xffedd7 : 0);
  if (driver) cluster();
}
// One rear camera feeds all three mirrors, with distinct crops and a reversed X axis.
const rearFeed = new T.WebGLRenderTarget(640, 256, {
  depthBuffer: true,
  minFilter: T.LinearFilter,
  magFilter: T.LinearFilter,
});
const rearEye = new T.PerspectiveCamera(42, 2.5, 0.18, 220),
  infotainment = canvasTexture(768, 392, () => {});
infotainment.flipY = false;
let rearUpdated = -1;
function reflectBehind(now) {
  if (!insideCar || now - rearUpdated < (level === 2 ? 78 : level === 1 ? 145 : 235)) return;
  rearUpdated = now;
  vehicle.updateMatrixWorld(true);
  rearEye.position.copy(vehicle.localToWorld(vec(0, 1.235, 1.91)));
  rearEye.lookAt(vehicle.localToWorld(vec(0, 0.63, 9.91)));
  let shadow = renderer.shadowMap.autoUpdate,
    old = renderer.getRenderTarget();
  renderer.shadowMap.autoUpdate = false;
  vehicle.visible = false;
  renderer.setRenderTarget(rearFeed);
  renderer.render(scene, rearEye);
  renderer.setRenderTarget(old);
  vehicle.visible = true;
  renderer.shadowMap.autoUpdate = shadow;
}
function drawInfotainment() {
  const c = infotainment.image.getContext('2d');
  c.fillStyle = '#0c161b';
  c.fillRect(0, 0, 768, 392);
  c.drawImage($('minimap'), 0, 0, 537, 392);
  c.fillStyle = '#101d22';
  c.fillRect(537, 0, 231, 392);
  c.font = '800 24px Inter';
  c.textAlign = 'left';
  c.fillStyle = '#c9ff47';
  c.fillText('KLUKNAVA', 557, 51);
  c.font = '600 25px Inter';
  c.fillStyle = '#e3edeb';
  c.fillText(
    guide
      ? leg === 'pickup'
        ? 'Vyzdvihnutie'
        : leg === 'delivery'
          ? 'Doručenie'
          : 'Navigácia'
      : 'Voľná jazda',
    557,
    130,
    193,
  );
  c.font = '800 43px Inter';
  c.fillText(guide ? meters(remaining) : gearText(), 557, 192, 190);
  c.fillStyle = '#a5bcbc';
  c.font = '500 22px Inter';
  c.fillText(guide ? 'č. ' + guide.goal.bl.num : 'Škoda Octavia', 557, 236);
  c.font = 'bold 24px Inter';
  c.fillStyle = '#c9ff47';
  c.fillText(weather.lamps ? 'Svetlá zapnuté' : '', 557, 350, 193);
  infotainment.needsUpdate = true;
}
