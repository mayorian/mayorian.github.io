// 2024 Octavia Combi 1.5 TSI mHEV, FWD. Ratios and final drives, Škoda TD p. 10.
// With the two layshafts, 5th has a lower effective ratio than 4th.
const DSG = {
  gear: [3.722, 3.5, 2.087, 1.343, 0.94, 0.974, 0.78, 0.653],
  final: [4.5, 4.8, 4.8, 4.8, 4.8, 3.429, 3.429, 3.429],
  mass: 1482,
  dragArea: 0.63,
  rollingRadius: 0.318,
  idle: 805,
  redline: 6490,
  efficiency: 0.916,
};
const ratio = (g) => DSG.gear[Math.max(g, 0)] * DSG.final[Math.max(g, 0)];
const box = {
  mode: 'D',
  gear: 1,
  rpm: 805,
  manual: false,
  shift: 0,
  lock: 0,
  throttle: 0,
  brakeTime: 0,
  reverseHold: 0,
  engagement: 0,
};
Object.assign(car, { pitch: 0, rack: 0, turn: 0, spin: 0, braking: false, accel: 0 });
let cooldown = 0,
  steeringResponse = 1,
  camYaw = car.yaw,
  orbit = 0,
  orbitHold = 0,
  zoom = 1,
  drag = null;
const active = (k) => !!keys[k],
  steeringInput = () =>
    Number(active('KeyD') || active('ArrowRight')) - Number(active('KeyA') || active('ArrowLeft')),
  gas = () => active('KeyW') || active('ArrowUp'),
  reverse = () => active('KeyS') || active('ArrowDown'),
  brake = () => active('Space') || interact;
const gearText = () =>
  box.mode === 'D' ? (box.gear === -1 ? 'R' : (box.manual ? 'M' : 'D') + box.gear) : box.mode;
const rpmAt = (g, speed) => (abs(speed) * ratio(g) * 60) / (TAU * DSG.rollingRadius);
function selectRange() {
  if (abs(car.v) > 0.2) {
    message('Pred zmenou režimu úplne zastav.');
    return;
  }
  box.mode = { D: 'N', N: 'R', R: 'P', P: 'D' }[box.mode];
  box.gear = box.mode === 'D' ? 1 : box.mode === 'R' ? -1 : 0;
  box.shift = 0.23;
  box.lock = 0.28;
  box.reverseHold = box.brakeTime = 0;
  box.throttle = 0;
  box.manual = false;
  message(
    { D: 'D · Jazda vpred', R: 'R · Cúvanie plynom W', N: 'N · Neutrál', P: 'P · Parkovanie' }[box.mode],
  );
  dirty = true;
}
function modeDSG() {
  if (box.mode !== 'D' || box.gear < 1) {
    message('Tiptronic je dostupný v režime D.');
    return;
  }
  box.manual = !box.manual;
  message(box.manual ? 'Tiptronic · Q podradiť, E preradiť vyššie' : 'DSG · Automatické radenie');
  dirty = true;
}
function shiftTo(g) {
  if (g === box.gear || g < 1 || g > 7) return false;
  box.gear = g;
  box.shift = 0.19;
  box.lock = 0.43;
  return true;
}
function paddle(dir) {
  if (box.mode !== 'D' || box.gear < 1) return;
  box.manual = true;
  let g = box.gear + dir,
    r = rpmAt(g, car.v);
  if (g < 1 || g > 7 || r > 6120 || (r < 1050 && g > 1)) {
    message('Pre tento stupeň uprav rýchlosť.', 1300);
    return;
  }
  shiftTo(g);
  dirty = true;
}
function torqueCurve(r) {
  const x = [750, 1000, 1500, 3500, 4200, 5000, 6000, 6490],
    v = [106, 165, 250, 250, 238, 210, 175, 135];
  for (let i = 1; i < x.length; i++)
    if (r <= x[i]) return lerp(v[i - 1], v[i], clamp((r - x[i - 1]) / (x[i] - x[i - 1])));
  return 0;
}
// A tap should trim the line, while a held key must still reach full parking lock.
// The first stage limits how fast the driver turns the wheel. The second filters
// the rack angle before it is sent to both the tyre geometry and the yaw model.
function steerVehicle(dt, speed) {
  const input = steeringInput();
  const cruise = clamp((speed - 3) / 13);
  const unwind = !input || car.steer * input < 0;
  const rate = unwind ? 4.25 + 1.5 * cruise : (2.55 - 0.73 * cruise) * steeringResponse;
  const delta = (input - car.steer) * (1 - Math.exp(-dt * (unwind ? 15 : 7.5)));
  car.steer += clamp(delta, -rate * dt, rate * dt);
  if (!input && abs(car.steer) < 0.0001) car.steer = 0;
  const request = car.steer * (0.77 + 0.23 * car.steer * car.steer);
  // Soft minimum between the mechanical steering lock and cornering grip.
  const parking = 0.562 / (1 + 0.0038 * speed * speed);
  const grip = Math.atan2(wheelBase * 7.95, speed * speed);
  const lock = parking / Math.pow(1 + (parking / grip) ** 4, 0.25);
  car.rack = lerp(car.rack, request * lock, 1 - Math.exp(-dt * (unwind ? 24 : 20)));
  if (car.steer === 0 && abs(car.rack) < 0.00005) car.rack = 0;
  car.turn = Math.tan(car.rack) / wheelBase;
}

function brakeSpeed(dt, v, emergency) {
  const s = abs(v);
  // The pedal builds pressure progressively. Space bypasses the comfort ramp.
  box.brakeTime = Math.min(0.14, box.brakeTime + dt);
  const t = box.brakeTime / 0.14;
  const pressure = 0.34 + 0.66 * t * t * (3 - 2 * t);
  const easeOut = 0.66 + 0.34 * clamp(s / 1.2);
  const decel = emergency ? 10.2 : 8.8 * pressure * easeOut;
  return Math.sign(v) * Math.max(0, s - decel * dt);
}
function motor(dt) {
  let v = car.v,
    s = abs(v),
    a = gas(),
    b = reverse(),
    emergency = brake(),
    forceBrake = emergency,
    accelerate = a;
  box.shift = Math.max(0, box.shift - dt);
  box.lock = Math.max(0, box.lock - dt);
  if (box.mode === 'D') {
    if (b && !a && v === 0 && !forceBrake && !waiting) {
      box.reverseHold += dt;
      if (box.gear > 0 && box.reverseHold >= 0.56) {
        box.gear = -1;
        box.shift = 0.19;
        box.manual = false;
      }
    } else box.reverseHold = 0;
    if (a && box.gear < 0 && v > -0.04) {
      box.gear = 1;
      box.shift = 0.16;
      box.lock = 0.48;
    }
    accelerate = box.gear === -1 ? b : a;
    forceBrake = forceBrake || (box.gear === -1 ? a : b);
  } else forceBrake = forceBrake || b || box.mode === 'P';
  let target = accelerate && !forceBrake && !waiting ? 1 : 0;
  const pedalRate = target ? 3.7 + 1.7 * clamp(s / 9) : forceBrake || waiting ? 30 : 15;
  box.throttle = lerp(box.throttle, target, 1 - Math.exp(-dt * pedalRate));
  if (box.mode === 'D' && box.gear > 0 && box.lock <= 0) {
    let g = box.gear,
      r = rpmAt(g, s),
      up = box.manual ? 6310 : 2490 + box.throttle * 2440 + clamp(car.grade * 4, -0.25, 0.4) * 1200;
    if (r > up && g < 7) shiftTo(g + 1);
    else if (g > 1 && r < (box.manual ? 1010 : 1170 + box.throttle * 515) && rpmAt(g - 1, s) < up * 0.95)
      shiftTo(g - 1);
  }
  let neutral = box.mode === 'P' || box.mode === 'N',
    r = neutral ? 0 : rpmAt(box.gear, s);
  let targetRpm = neutral
    ? 805 + 5450 * box.throttle
    : Math.max(805 + box.throttle * (box.gear === -1 ? 560 : 835), r);
  box.rpm = lerp(box.rpm, Math.min(6550, targetRpm), 1 - Math.exp(-dt * (box.shift > 0 ? 14 : 10)));
  let shiftRamp = 1 - 0.67 * Math.sin(pi * clamp(box.shift / 0.19));
  box.engagement = neutral ? 0 : shiftRamp * clamp(0.65 + r / 2600, 0.67, 1);
  let wheelTorque = torqueCurve(box.rpm) * ratio(box.gear) * DSG.efficiency * box.throttle * box.engagement;
  let traction = Math.min(4.78, wheelTorque / DSG.rollingRadius / DSG.mass) * (box.gear === -1 ? -0.61 : 1);
  let resistance = 0.138 + (0.5 * 1.225 * DSG.dragArea * s * s) / DSG.mass;
  if (!neutral) resistance += clamp(0.088 * ratio(box.gear), 0.22, 1.13) * (1 - box.throttle) * clamp(s * 2);
  let slope = (9.81 * car.grade) / sqrt(1 + car.grade * car.grade);
  car.braking = forceBrake || waiting > 0;
  if (!forceBrake || waiting > 0 || box.mode === 'P') box.brakeTime = 0;
  if (waiting > 0 || box.mode === 'P') return 0;
  if (forceBrake) return brakeSpeed(dt, v, emergency);
  if (s < 0.045 && !target) return 0; // Auto Hold
  let next = v + dt * (traction - slope - Math.sign(v) * resistance);
  if (
    (!target && v * next <= 0) ||
    (s < 0.08 && box.throttle < 0.11) ||
    (target && s < 0.09 && next * (box.gear < 0 ? -1 : 1) < 0)
  )
    return 0;
  return clamp(next, -9, 62.5);
}
function drive(dt) {
  // A repeated frame has no acceleration sample. Never divide by a zero time step.
  if (!Number.isFinite(dt) || dt <= 0) return;
  cooldown -= dt;
  let v = motor(dt),
    s = abs(v);
  steerVehicle(dt, s);
  let a = angle(car.yaw + car.turn * v * dt),
    slip = Math.atan(car.turn * wheelBase * 0.5),
    mid = angle(a - 0.5 * car.turn * v * dt + slip);
  car.accel = lerp(car.accel, (v - car.v) / dt, 1 - Math.exp(-dt * 7));
  car.pitch = lerp(car.pitch, clamp(car.accel * 0.0028, -0.028, 0.018), 1 - Math.exp(-dt * 8));
  car.roll = lerp(car.roll, clamp(car.turn * v * v * 0.0056, -0.046, 0.046), 1 - Math.exp(-dt * 6.7));
  if (!v) {
    car.v = 0;
    return;
  }
  let p = offset(car, sin(mid), -cos(mid), v * dt);
  let on = nearest(p, false),
    off = on.d - on.e.rd.w * 0.5;
  if (off > 0.38) v = Math.sign(v) * Math.min(s, Math.max(2.45, 7 - 1.42 * off));
  let forward = offset(p, sin(a), -cos(a), Math.sign(v) * 1.61);
  const hit = trafficBlock(p, a);
  let blocked =
    off > (on.e.rd.bridge ? -0.65 : 3.65) ||
    !inside(p, boundary) ||
    onBuilding(forward, 0.83) ||
    onBuilding(p, 0.81) ||
    hit;
  if (blocked) {
    if (cooldown < 0) {
      message(
        hit
          ? 'Premávka · Pribrzdi alebo cúvni'
          : off > 3.65
            ? 'Vráť sa na cestu'
            : !inside(p, boundary)
              ? 'Hranica obce · Otoč sa'
              : 'Prekážka · Cúvni alebo stlač R',
        1500,
      );
      cooldown = 2.2;
    }
    car.v = 0;
    return;
  }
  car.x = p.x;
  car.z = p.z;
  car.v = v;
  car.yaw = a;
  car.total += abs(v) * dt;
  car.spin = (car.spin + (v * dt) / wheelRadius) % TAU;
  for (let t of tires) t.wheel.rotation.x -= (v * dt * (1 - t.side * 0.76325 * car.turn)) / wheelRadius;
}
function recover() {
  let { e, q, n } = nearest(car),
    ang = atan(e.b.x - e.a.x, e.a.z - e.b.z);
  if (guide && guide.next[n.i] >= 0) {
    let dest = nodes[guide.next[n.i]];
    if ((dest.x - q.x) * sin(ang) - (dest.z - q.z) * cos(ang) < 0) ang += pi;
  } else if (cos(ang - car.yaw) < 0) ang += pi;
  let right = offset(q, cos(ang), sin(ang), e.rd.w >= 5.8 ? 1.39 : 0);
  if (!onBuilding(right, 1.05) && inside(right, boundary) && !trafficBlock(right, ang)) q = right;
  if (onBuilding(q, 1) || trafficBlock(q, ang)) {
    let v = todo
      .filter((n) => !onBuilding(n, 1.55) && !trafficBlock(n, ang))
      .sort((a, b) => d2(a, car) - d2(b, car))[0];
    if (v) q = v;
  }
  Object.assign(car, {
    x: q.x,
    z: q.z,
    yaw: ang,
    v: 0,
    steer: 0,
    roll: 0,
    turn: 0,
    rack: 0,
    pitch: 0,
    accel: 0,
  });
  Object.assign(box, {
    mode: 'D',
    gear: 1,
    rpm: 805,
    manual: false,
    throttle: 0,
    brakeTime: 0,
    reverseHold: 0,
    lock: 0,
    shift: 0,
    engagement: 0,
  });
  camYaw = ang;
  orbit = 0;
  message('Auto je späť na ceste');
  lastNode = -1;
  interact = false;
  dirty = true;
}
