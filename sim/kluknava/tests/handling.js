// Check the complete rig in the supplied model. Distances are in game metres.
(() => {
  const savedCar = { ...car },
    savedBox = { ...box },
    savedResponse = steeringResponse;
  const assert = (ok, detail) => {
    if (!ok) throw new Error(detail);
  };
  const rim = vehicleParts.steering,
    body = vehicleParts.body;
  const faces = (node, id) =>
    node.children
      .filter((m) => m.material === carMats[id])
      .reduce((n, m) => n + m.geometry.index.count / 3, 0);
  // Upper insert, leather, stitching, button labels and plastics, hub, trim and paddles.
  const layout = {
    36: 13640,
    51: 1938,
    52: 32,
    53: 132,
    54: 600,
    55: 3079,
    56: 5491,
    57: 5240,
    58: 5046,
    59: 512,
  };
  for (const [id, count] of Object.entries(layout))
    assert(faces(rim, id) === count, 'Incorrect steering mesh ' + id);
  assert(faces(body, 54) === 0 && faces(body, 58) === 0, 'Static rim left on column');
  assert(
    faces(body, 51) === 9395 && faces(body, 53) === 240 && faces(body, 56) === 10386,
    'Fixed stalks not isolated',
  );

  function reset() {
    clearKeys();
    Object.assign(car, savedCar, { v: 0, grade: 0, roll: 0, pitch: 0, rack: 0, steer: 0, turn: 0, accel: 0 });
    Object.assign(box, savedBox, {
      mode: 'D',
      gear: 1,
      throttle: 0,
      shift: 0,
      lock: 0,
      brakeTime: 0,
      reverseHold: 0,
    });
    steeringResponse = 1;
  }
  reset();
  poseOctavia(false);
  vehicle.updateMatrixWorld(true);
  const fixed = body.children.filter((m) => m.isMesh).map((m) => [m, m.matrixWorld.clone()]);
  const pivot = rim.position.clone();
  const axis = vec(0, 0.389291, 0.921115).normalize();
  const local = vec(),
    expected = vec(),
    actual = vec(),
    rot = new T.Quaternion();
  let worst = 0,
    steps = 0,
    points = 0;
  const endStop = (0.562 * steeringRatio * 180) / pi;
  const angles = [-endStop, ...Array.from({ length: 63 }, (_, i) => (i - 31) * 15), endStop];
  for (const degrees of angles) {
    car.rack = (degrees * pi) / 180 / steeringRatio;
    car.turn = Math.tan(car.rack) / wheelBase;
    poseOctavia(false);
    vehicle.updateMatrixWorld(true);
    rot.setFromAxisAngle(axis, (-degrees * pi) / 180);
    const inverse = body.matrixWorld.clone().invert();
    for (const mesh of rim.children) {
      const relative = inverse.clone().multiply(mesh.matrixWorld);
      const positions = mesh.geometry.attributes.position;
      for (let i = 0; i < positions.count; i++) {
        local.fromBufferAttribute(positions, i);
        expected.copy(local).applyQuaternion(rot).add(pivot);
        actual.copy(local).applyMatrix4(relative);
        worst = Math.max(worst, actual.distanceToSquared(expected));
      }
      if (steps === 0) points += positions.count;
    }
    for (let [part, matrix] of fixed)
      assert(matrix.equals(part.matrixWorld), 'Fixed component moved: ' + part.name);
    for (const t of tires) {
      const expectedAngle = t.front
        ? -Math.atan((wheelBase * car.turn) / (1 - t.side * 0.76325 * car.turn))
        : 0;
      assert(abs(t.ax.rotation.y - expectedAngle) < 1e-8, 'Wheel angle out of sync');
    }
    steps++;
  }
  assert(worst < 1e-12, 'Steering parts drifted');
  function stop(speed, key) {
    reset();
    car.v = speed / 3.6;
    box.gear = 4;
    keys[key] = true;
    let distance = 0;
    for (let i = 0; i < 1200 && car.v > 0; i++) {
      car.v = motor(0.005);
      distance += car.v * 0.005;
      assert(car.braking && car.v >= 0, 'Failed to brake');
    }
    assert(car.v === 0, 'Failed to stop');
    for (let i = 0; i < 48; i++) car.v = motor(0.01);
    assert(car.v === 0 && box.gear > 0, 'Reversed immediately at stop');
    return distance;
  }
  const regular = stop(50, 'KeyS'),
    full = stop(50, 'Space');
  assert(regular > 11 && regular < 12 && full > 9 && full < 10, 'Braking regression on level road');
  for (let i = 0; i < 110; i++) car.v = motor(0.01);
  assert(car.v === 0 && box.gear > 0, 'Space selected reverse');
  function tap(speed, duration, dt, key = 'KeyD', response = 1) {
    reset();
    keys[key] = true;
    steeringResponse = response;
    const run = (time) => {
      const count = Math.ceil(time / dt);
      for (let i = 0; i < count; i++) steerVehicle(time / count, speed / 3.6);
    };
    run(duration);
    let atRelease = (car.rack * 180) / pi;
    clearKeys();
    run(1.15);
    assert(car.rack === 0 && car.turn === 0, 'Wheel failed to return to centre');
    return atRelease;
  }
  const tap50 = tap(50, 0.1, 0.005),
    low = tap(10, 0.1, 0.005),
    parking = tap(0, 1.3, 0.005);
  assert(tap50 > 0.3 && tap50 < 1 && low > tap50 && low < 5, 'Tap did not scale with speed');
  assert(parking > 31.5 && parking < 32.3, 'Lost parking lock');
  assert(abs(tap(50, 0.1, 0.005, 'KeyA') + tap50) < 1e-7, 'Left and right taps unequal');
  assert(
    tap(50, 0.1, 0.005, 'KeyD', 0.6) < tap50 && tap50 < tap(50, 0.1, 0.005, 'KeyD', 1.4),
    'Sensitivity ineffective',
  );
  for (const hz of [30, 60, 90, 120, 144]) {
    const dt = 1 / (hz * Math.ceil(100 / hz));
    assert(abs(tap(50, 0.1, dt) - tap50) < 0.035, 'Frame rate affects steering response');
  }
  reset();
  Object.assign(car, savedCar);
  Object.assign(box, savedBox);
  steeringResponse = savedResponse;
  poseOctavia(insideCar);
  vehicle.updateMatrixWorld(true);
  return { steps, points, worstErrorMetres: Math.sqrt(worst), regular, full, tap50, low, parking };
})();
