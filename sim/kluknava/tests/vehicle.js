(() => {
  let c0 = { ...car },
    b0 = { ...box },
    earlier = weather.traffic,
    report = {},
    shifts = [];
  weather.traffic = true;
  let npc = trafficFleet.find(
    (c) => c.track.ref === 3420 && c.dir === 1 && c.s > 180 && c.s < c.track.length - 300,
  );
  let target = sampleRoad(npc.track, npc.s + 23, npc.dir);
  Object.assign(car, { x: target.x, z: target.z });
  let before = dist(npc, car);
  for (let i = 0; i < 320; i++) trafficStep(0.025);
  report.npc = { before, after: dist(npc, car), speed: npc.speed, fleet: trafficFleet.length };
  report.out = trafficFleet.filter((n) => !inside(n, boundary)).length;
  Object.assign(car, c0);
  keys.KeyW = true;
  let gear = 0,
    s = 0;
  for (let i = 0; i < 4500; i++) {
    car.v = motor(0.01);
    if (s < 100 && car.v * 3.6 >= 100) report.sprint = i / 100;
    s = car.v * 3.6;
    if (gear !== box.gear) {
      gear = box.gear;
      shifts.push([gear, Math.round(s), Math.round(box.rpm)]);
    }
  }
  report.shifts = shifts;
  report.vmax = s;
  clearKeys();
  Object.assign(car, c0);
  Object.assign(box, b0);
  weather.traffic = false;
  keys.KeyS = true;
  for (let i = 0; i < 90; i++) drive(0.01);
  report.rev = [car.v, box.gear, car.spin];
  clearKeys();
  Object.assign(car, c0);
  Object.assign(box, b0);
  keys.KeyD = true;
  keys.KeyW = true;
  for (let i = 0; i < 80; i++) drive(0.01);
  view(0.01);
  report.turn = [
    car.v,
    car.rack,
    tires.map((q) => q.ax.rotation.y),
    vehicleParts.steering.quaternion.toArray(),
    tires[0].wheel.rotation.x,
  ];
  clearKeys();
  Object.assign(car, c0);
  Object.assign(box, b0);
  weather.traffic = earlier;
  report.map = [
    buildings.length,
    byNumber.size,
    customers.length,
    roads.length,
    edges.filter((e) => e.a.inNet).reduce((a, e) => a + e.d, 0),
  ];
  report.blocked = edges.filter(
    (e) =>
      e.a.inNet && (onBuilding(e.a, 0.87) || onBuilding(e.b, 0.87) || onBuilding(mixpt(e.a, e.b, 0.5), 0.87)),
  ).length;
  return report;
})();
