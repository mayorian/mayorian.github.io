const money = (v) => v.toFixed(2).replace('.', ',') + ' €',
  meters = (m) => (m >= 1000 ? (m / 1000).toFixed(2).replace('.', ',') + ' km' : Math.round(m) + ' m');
const car = { ...spawn, yaw: 2.03504, v: 0, steer: 0, roll: 0, grade: 0, total: 0 },
  keys = {},
  ui = { panel: true, selected: 0, dialog: '', cam: 0, sound: false };
let completed = 0,
  earnings = 0,
  job = null,
  orders = [],
  leg = null,
  route = [],
  remaining = 0,
  stopped = 0,
  waiting = 0,
  nearby = false,
  lastNode = -1,
  guide = null,
  interact = false;
try {
  let obj = JSON.parse(localStorage.getItem('kluknava.courier.2'));
  if (obj && isFinite(obj.money) && isFinite(obj.n)) {
    completed = +obj.n;
    earnings = +obj.money;
  }
} catch {}
const shops = [
  {
    id: '493',
    name: 'Melody pizza',
    item: 'Margherita a salámová pizza',
    pic: 'pizza',
    bg: '#503929',
    base: 3.3,
  },
  { id: '176', name: 'Karmen CBA', item: 'Pečivo, ovocie a mlieko', pic: 'shop', bg: '#304535', base: 2.9 },
  {
    id: '201',
    name: 'Hostinec u Mili',
    item: 'Čapovaná kofola a utopence',
    pic: 'pub',
    bg: '#514328',
    base: 3.45,
  },
  { id: '294', name: 'MILK–AGRO', item: 'Syry, maslo a jogurty', pic: 'shop', bg: '#304535', base: 3.1 },
  {
    id: '178',
    name: 'Biela dáma',
    item: 'Polievka a bryndzové halušky',
    pic: 'meal',
    bg: '#304255',
    base: 3.65,
  },
];
function atStop(bl) {
  if (bl.park) return bl.park;
  const loc = bl.stop || nearest(bl),
    e = loc.e,
    a = e.a,
    b = e.b,
    p = loc.q;
  const dx = (b.x - a.x) / e.d,
    dz = (b.z - a.z) / e.d,
    s = -dz * (bl.x - p.x) + dx * (bl.z - p.z) < 0 ? -1 : 1;
  let spot = offset(p, -dz, dx, (e.rd.w * 0.5 - 0.66) * s);
  if (onBuilding(spot, 1) || !inside(spot, boundary)) spot = p;
  return (bl.park = { ...spot, n: loc.n, dx, dz, bl });
}
for (let s of shops) {
  s.house = byNumber.get(s.id);
  s.park = atStop(s.house);
  s.gps = directions(s.park.n);
}
function generateOrders() {
  let start = nearest(car).n,
    used = new Set();
  orders = [0, 1, 2].map((v) => {
    let shop = shops[(v + completed * 2) % shops.length],
      s = shop.gps.D;
    let min = [360, 180, 820][v],
      max = [980, 510, 2600][v];
    let choices = customers.filter(
      (b) =>
        s[b.stop.n.i] >= min &&
        s[b.stop.n.i] < max &&
        b.stop.e.rd.kind < 3 &&
        !used.has(b.num) &&
        !onBuilding(atStop(b), 0.8),
    );
    if (!choices.length) choices = customers.filter((b) => s[b.stop.n.i] > 140 && isFinite(s[b.stop.n.i]));
    let bl = choices[(completed * 91 + v * 27 + 57) % choices.length],
      target = atStop(bl);
    used.add(bl.num);
    let length = s[target.n.i],
      total = length + s[start.i],
      pay = Math.round((shop.base + 0.00145 * total) * 10) * 0.1;
    return { shop, bl, target, length, total, pay };
  });
  ui.selected = 0;
}
function counters() {
  $('count').textContent = completed;
  $('cash').textContent = money(earnings);
}
function startJob(i) {
  job = { ...orders[i], at: car.total };
  leg = 'pickup';
  ui.panel = false;
  setTarget(job.shop.park, job.shop.gps);
  paintOffers();
  sfx(520, 780);
  message('Objednávka prijatá · ' + job.shop.item, 2600);
}
function setTarget(goal, nav) {
  guide = { goal, ...(nav || directions(goal.n)) };
  stopped = waiting = 0;
  lastNode = -1;
  interact = false;
  nearby = false;
  $('nav').hidden = false;
  oldNav = '';
  drawTarget();
  updateRoute();
  drawNav();
  drawMap();
}
function clearTarget() {
  guide = null;
  leg = null;
  route = [];
  remaining = 0;
  stopped = waiting = 0;
  nearby = false;
  interact = false;
  lastNode = -1;
  $('nav').hidden = $('beacon').hidden = $('action').hidden = true;
  destroyGroup(trail);
  destroyGroup(zone);
}
function complete() {
  let order = job;
  job = null;
  clearTarget();
  completed++;
  earnings += order.pay;
  try {
    localStorage.setItem('kluknava.courier.2', JSON.stringify({ money: earnings, n: completed }));
  } catch {}
  counters();
  sfx(523, 659, 784, 1046);
  generateOrders();
  modal(
    'success',
    '<div class="win"><div class="mark">' +
      icon('ok') +
      '</div><h2>Objednávka doručená</h2><p>' +
      order.shop.name +
      ' &nbsp; → &nbsp; Kluknava ' +
      order.bl.num +
      '</p><div class="total lime">+' +
      money(order.pay) +
      '</div><p>Prejdená vzdialenosť &nbsp; ' +
      meters(car.total - order.at) +
      '</p><button class="primary" id="more">Ďalšie objednávky ' +
      icon('arrow') +
      '</button></div>',
  );
  $('more').onclick = () => {
    closeModal();
    ui.panel = true;
    paintOffers();
  };
}
const zone = new T.Group(),
  trail = new T.Group();
scene.add(zone, trail);
const gpsPaint = new T.MeshBasicMaterial({
  color: 0xc2fa46,
  transparent: true,
  opacity: 0.91,
  side: T.DoubleSide,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -4,
  polygonOffsetUnits: -6,
});
const fillZone = gpsPaint.clone();
fillZone.opacity = 0.2;
function destroyGroup(g) {
  for (let o of g.children) o.geometry.dispose();
  g.clear();
}
function drawTarget() {
  destroyGroup(zone);
  let g = new Batch(),
    p = guide.goal;
  const v = (x, z) => {
    let b = pt(p.x + x * p.dx - z * p.dz, p.z + x * p.dz + z * p.dx);
    return coord(b, 0.21);
  };
  for (let x = -4; x < 4; x += 1) {
    g.quad(fillZone, v(x, -2.05), v(x + 1, -2.05), v(x + 1, 2.05), v(x, 2.05));
    for (let j of [-2.05, 1.9]) g.quad(gpsPaint, v(x, j), v(x + 1, j), v(x + 1, j + 0.15), v(x, j + 0.15));
  }
  for (let x of [-4, 3.8]) g.quad(gpsPaint, v(x, -2), v(x + 0.2, -2), v(x + 0.2, 2), v(x, 2));
  g.finish(zone, false);
}
function drawTrail() {
  destroyGroup(trail);
  let g = new Batch(),
    l = 0;
  for (let j = 1; j < route.length && l < 180; j++) {
    const a = route[j - 1],
      b = route[j],
      d = dist(a, b);
    if (!d) continue;
    let spacing = a.links && a.links.some((e) => e.rd.kind === 3) ? 4.5 : 9;
    if (Math.floor((l + d) / spacing) > Math.floor(l / spacing) && remaining - l > 7 && l > 1) {
      let dx = (b.x - a.x) / d,
        dz = (b.z - a.z) / d;
      let v = (s, t) => coord(pt(a.x + dx * s - dz * t, a.z + dz * s + dx * t), 0.2);
      for (let sign of [-1, 1])
        g.quad(gpsPaint, v(1.05, 0), v(0.26, 0.64 * sign), v(-0.21, 0.64 * sign), v(0.52, 0));
    }
    l += d;
  }
  g.finish(trail, false);
}
function updateRoute() {
  if (!guide) return;
  let near = nearest(car),
    n = near.n;
  remaining = guide.D[n.i] + dist(car, n);
  if (n.i !== lastNode) {
    lastNode = n.i;
    route = [];
    for (let p = n; p && route.length < nodes.length; p = nodes[guide.next[p.i]]) route.push(p);
    route.push(guide.goal);
    drawTrail();
  }
  if (dist(car, guide.goal) < 10) remaining = dist(car, guide.goal);
}
function instruction() {
  if (nearby) return ['brake', 'Zaparkuj', 'Zastav vo vyznačenej zóne', false];
  if (remaining < 23 || route.length < 2) return ['flag', meters(remaining), 'Príjazd k cieľu', false];
  let look = route[Math.min(8, route.length - 1)],
    f = angle(atan(look.x - car.x, car.z - look.z) - car.yaw);
  if (abs(f) > 2) return ['back', 'Otoč sa', 'Pokračuj opačným smerom', f < 0];
  for (let i = 1, d = 0; i < route.length - 1 && d < 220; i++) {
    let b = route[i];
    d += dist(route[i - 1], b);
    if (b.links.length < 3) continue;
    let a = route[Math.max(0, i - 5)],
      c = route[Math.min(route.length - 1, i + 5)],
      f = angle(atan(c.x - b.x, b.z - c.z) - atan(b.x - a.x, a.z - b.z));
    if (abs(f) > 0.52) return ['turn', meters(d), f < 0 ? 'Odboč doľava' : 'Odboč doprava', f < 0];
  }
  return ['straight', meters(remaining), 'Pokračuj po trase', false];
}
function delivery(dt) {
  if (!guide) return;
  const p = guide.goal,
    dx = car.x - p.x,
    dz = car.z - p.z;
  nearby = abs(dx * p.dx + dz * p.dz) < 5.3 && abs(dz * p.dx - dx * p.dz) < 3.45;
  let slow = abs(car.v) < 0.48;
  if (!nearby) {
    $('action').hidden = true;
    waiting = stopped = 0;
    interact = false;
    return;
  }
  if (leg === 'free' && slow) {
    clearTarget();
    message('Si v cieli · Kluknava ' + p.bl.num);
    paintOffers();
    return;
  }
  let text = '';
  if (leg === 'free') return;
  if (!slow) {
    text = icon('brake') + ' Zastav v zelenej zóne';
    stopped = 0;
    waiting = 0;
  } else {
    stopped += dt;
    car.v = 0;
    if (stopped < 0.55 && !interact) text = 'Parkovanie…';
    else {
      let pickup = leg === 'pickup',
        duration = pickup ? 4 : 3;
      waiting += dt;
      text =
        icon(pickup ? 'box' : 'ok') +
        (pickup ? 'Nakladajú objednávku' : 'Zákazník preberá objednávku') +
        ' <b>' +
        Math.ceil(duration - waiting) +
        ' s</b><i id="bar" style="transform:scaleX(' +
        clamp(waiting / duration) +
        ')"></i>';
      if (waiting >= duration) {
        $('action').hidden = true;
        if (pickup) {
          leg = 'delivery';
          setTarget(job.target);
          sfx(659, 880);
          message('Naložené · Doruč na adresu Kluknava ' + job.bl.num);
        } else complete();
        return;
      }
    }
  }
  $('action').hidden = false;
  $('action').innerHTML = text;
}
