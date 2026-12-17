(() => {
  const results = [];
  let origin = { ...car },
    startBox = { ...box };
  let originalCompleted = completed;
  const init = { ...car },
    orig = localStorage.getItem('kluknava.courier.2');
  weather.traffic = false;
  for (let shop of shops) {
    completed = originalCompleted;
    earnings = 0;
    Object.assign(car, origin);
    Object.assign(box, startBox);
    clearKeys();
    let cust = orders.find((o) => o.shop === shop)?.bl || byNumber.get('107');
    job = { shop, bl: cust, target: atStop(cust), pay: 4, at: 0 };
    leg = 'pickup';
    setTarget(shop.park, shop.gps);
    let tf = 0,
      stuck = 0,
      passes = 0,
      gears = new Set();
    for (let i = 0; i < 60 * 450 && leg; i++) {
      let dt = 1 / 60;
      tf += dt;
      if (i % 5 === 0) {
        updateRoute();
        let goal = guide.goal;
        let dx = goal.x - car.x,
          dz = goal.z - car.z;
        let parkSoon = abs(dx * goal.dx + dz * goal.dz) < 4.2 && abs(dz * goal.dx - dx * goal.dz) < 2.99;
        let aim = route.find((p) => dist(p, car) > (nearest(car).e.rd.kind === 3 ? 4.2 : 5.9)) || goal;
        let delta = angle(atan(aim.x - car.x, car.z - aim.z) - car.yaw);
        let desire = Math.min(
          9,
          Math.max(3, 10 - abs(delta) * 8),
          Math.max(1.3, Math.sqrt(Math.max(0, dist(goal, car) - 2) * 5.3)),
        );
        keys.KeyA = delta < -0.056;
        keys.KeyD = delta > 0.056;
        keys.Space = parkSoon || car.v > desire + 0.68;
        keys.KeyW = !parkSoon && car.v < desire;
        if (abs(car.v) < 0.05 && !parkSoon) stuck++;
        else stuck = 0;
        if (stuck > 30) break;
        let a = car.yaw,
          pos1 = offset(car, sin(a), -cos(a), 1.25),
          pos2 = offset(car, sin(a), -cos(a), -1.25);
        car.grade = clamp((Y(pos1) - Y(pos2)) / 2.5, -0.35, 0.35);
      }
      drive(dt);
      gears.add(box.gear);
      let prev = leg;
      delivery(dt);
      if (leg !== prev) {
        passes++;
        if (leg === 'delivery') {
          clearKeys();
          if (abs(angle(atan(route[6].x - car.x, car.z - route[6].z) - car.yaw)) > 1.5) recover();
        }
      }
    }
    results.push({
      shop: shop.id,
      num: cust.num,
      passes,
      distance: Math.round(car.total),
      time: Math.round(tf),
      leg,
      remaining,
      stuck,
      gears: [...gears],
      x: car.x,
      z: car.z,
    });
    clearKeys();
    clearTarget();
    job = null;
    closeModal();
    completed = originalCompleted;
    generateOrders();
  }
  if (orig == null) localStorage.removeItem('kluknava.courier.2');
  else localStorage.setItem('kluknava.courier.2', orig);
  return results;
})();
