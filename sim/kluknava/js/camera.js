// Stabilise the moving light frustum in light-space texels. This avoids
// subpixel shadow shimmer on posts, railings and utility lines during driving.
const lightOffset = vec(41, 67, -48),
  lightRight = vec()
    .crossVectors(vec(0, 1, 0), lightOffset)
    .normalize(),
  lightUp = vec().crossVectors(lightOffset, lightRight).normalize();
function trackShadows(target) {
  const step = (sun.shadow.camera.right - sun.shadow.camera.left) / sun.shadow.mapSize.x;
  sun.target.position.copy(target);
  for (const axis of [lightRight, lightUp]) {
    const d = target.dot(axis);
    sun.target.position.addScaledVector(axis, Math.round(d / step) * step - d);
  }
  sun.position.copy(sun.target.position).add(lightOffset);
}
function view(dt) {
  const a = car.yaw,
    front = offset(car, sin(a), -cos(a), 1.25),
    back = offset(car, sin(a), -cos(a), -1.25);
  const n = nearest(car, false),
    raise = n.e.rd.bridge === 2 ? 0.206 : 0.129;
  car.grade = clamp((surface(n.e.rd, front) - surface(n.e.rd, back)) / 2.5, -0.35, 0.35);
  vehicle.position.set(car.x, surface(n.e.rd, car) + raise, car.z);
  vehicle.rotation.set(Math.atan(car.grade), -a, 0, 'YXZ');

  let inBridge = n.e.rd.bridge === 2 || (car.x > 838 && car.x < 902 && abs(car.z - 607) < 11);
  const mode = inBridge ? 1 : ui.cam,
    driver = mode === 1;
  if (!drag) orbitHold -= dt;
  if (orbitHold <= 0 && !drag) orbit = lerp(orbit, 0, 1 - Math.exp(-dt * 4));
  camYaw += angle(a - camYaw) * (1 - Math.exp(-dt * 7.8));
  const yaw = (driver ? a : camYaw) + orbit + (mode === 0 ? introAngle : 0);
  let height = mode === 2 ? 9.5 : driver ? 1.31 : 2.95,
    far = mode === 2 ? 8.4 : driver ? -0.26 : 7.34;
  if (!driver) {
    height *= zoom;
    far *= zoom;
  }
  let target = vehicle.position.clone(),
    q = offset(car, -sin(yaw), cos(yaw), far);
  if (!driver)
    for (let i = 1; i <= 9; i++) {
      let p = mixpt(car, q, i / 9);
      if (onBuilding(p, 0.15)) {
        q = mixpt(car, q, (i - 1) / 9);
        height += 1.3;
        break;
      }
    }
  camera.position.set(q.x, Math.max(Y(q) + 1.2, target.y + height - car.grade * far * 0.78), q.z);
  camera.fov =
    (driver ? 71 : mode === 2 ? 60 : 54) + Math.min(abs(car.v) * 0.32, 6) + (camera.aspect < 1 ? 12 : 0);
  let aim = target
    .clone()
    .add(vec(sin(yaw) * 6, (driver ? 0.88 : mode === 2 ? -0.1 : 0.87) + car.grade * 4.65, -cos(yaw) * 6));
  poseOctavia(driver);
  if (driver) {
    vehicle.updateMatrixWorld(true);
    camera.position.copy(vehicle.localToWorld(vec(-0.359, 1.161, 0.096)));
    let gaze = vec(sin(orbit), -0.139 + 0.011 * car.pitch, -cos(orbit));
    aim.copy(camera.position).add(gaze.applyQuaternion(vehicle.quaternion));
  }
  $('keys').hidden = driver || abs(car.v) > 3;
  camera.lookAt(aim);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  trackShadows(target);
  if (guide) {
    let g = guide.goal,
      proj = vec(g.x, Y(g) + 3.6, g.z).project(camera);
    const sx = ((1 + proj.x) * innerWidth) / 2,
      sy = ((1 - proj.y) * innerHeight) / 2;
    let visible =
      proj.z > 0 &&
      proj.z < 1 &&
      sx > 58 &&
      sx < innerWidth - 58 &&
      sy > 56 &&
      sy < innerHeight - 10 &&
      !nearby &&
      remaining < 410;
    if (visible)
      for (let id of ['nav', 'mini', 'drive', 'brand', 'tools']) {
        let rect = $(id).getBoundingClientRect();
        if (sx + 58 > rect.left && sx - 58 < rect.right && sy + 10 > rect.top && sy - 44 < rect.bottom) {
          visible = false;
          break;
        }
      }
    let e = $('beacon');
    e.hidden = !visible;
    if (visible) {
      e.style.left = sx + 'px';
      e.style.top = sy + 'px';
      let label = leg + '_' + meters(remaining);
      if (e.dataset.goal !== label) {
        e.dataset.goal = label;
        e.innerHTML = icon(leg === 'pickup' ? 'store' : 'flag') + meters(remaining);
      }
    }
  }
}
