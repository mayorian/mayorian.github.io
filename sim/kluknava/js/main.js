let dirty = true,
  previous = null,
  nextHUD = 0,
  introAngle = 0.235;
function updateSwitches() {
  $('cycle').innerHTML = icon(weather.night ? 'night' : 'day');
  $('lamps').innerHTML = icon('lamps');
  $('lamps').classList.toggle('enabled', weather.lamps);
  $('lamps').setAttribute('aria-pressed', String(weather.lamps));
  $('cycle').setAttribute('aria-pressed', String(weather.night));
}
function switchTime() {
  weather.night = !weather.night;
  applySky();
  message(weather.night ? (weather.lamps ? 'Nočná jazda' : 'Noc · Zapni svetlá klávesom L') : 'Denná jazda');
}
function switchLamps() {
  weather.lamps = !weather.lamps;
  updateSwitches();
  dirty = true;
  message('Stretávacie svetlá · ' + (weather.lamps ? 'Zapnuté' : 'Vypnuté'), 1400);
}
$('cycle').onclick = switchTime;
$('lamps').onclick = switchLamps;
function hud() {
  const speed = Math.round(abs(car.v) * 3.6);
  $('speed').textContent = speed;
  $('gear').textContent = gearText();
  $('rev').textContent = Math.round(box.rpm / 10) * 10 + ' ot/min';
  $('trans').textContent = box.manual ? 'TIPTRONIC' : 'DSG 7';
  const bars = clamp(Math.round((box.rpm * 24) / 6500), 1, 24);
  if ($('rpm').dataset.bars !== String(bars)) {
    $('rpm').dataset.bars = bars;
    $('rpm').innerHTML = Array.from(
      { length: 24 },
      (_, i) => '<i' + (i < bars ? ' class="on"' : '') + '></i>',
    ).join('');
  }
  drawMap(false);
  drawNav();
  drawInfotainment();
  audioDrive();
}
let lastRender = -1;
function loop(now) {
  requestAnimationFrame(loop);
  if (document.hidden || ui.dialog || !Number.isFinite(now)) {
    previous = null;
    return;
  }
  // Use only animation frame timestamps. The first can predate the end of loading.
  if (previous === null) {
    previous = now;
    return;
  }
  if (now <= previous) return;
  // Limit GPU use while parked, but continue to simulate the road and traffic.
  if (
    !dirty &&
    !gas() &&
    !reverse() &&
    !brake() &&
    !steeringInput() &&
    !drag &&
    abs(car.v) < 0.01 &&
    car.steer === 0 &&
    car.rack === 0 &&
    now - lastRender < 43
  )
    return;
  const dt = Math.min((now - previous) / 1000, 0.135);
  previous = lastRender = now;
  let count = Math.max(1, Math.ceil(dt * 100));
  for (let i = 0; i < count; i++) drive(dt / count);
  trafficStep(dt);
  refresh(car);
  if (guide) {
    updateRoute();
    delivery(dt);
  }
  if (now > nextHUD) {
    hud();
    nextHUD = now + 95;
  }
  if (!ui.panel) introAngle *= Math.exp(-dt * 5);
  view(dt);
  atmosphere(dt);
  reflectBehind(now);
  renderer.render(scene, camera);
  dirty = false;
}
async function startGame() {
  await progress(77, 'Vypočítavam trasy');
  initTraffic();
  applySky();
  refresh(car, true);
  counters();
  generateOrders();
  paintOffers();
  hud();
  view(0.01);
  atmosphere(0.01);
  await progress(93, 'Spúšťam jazdu');
  renderer.render(scene, camera);
  await progress(100, 'Kluknava');
  $('loader').hidden = true;
  requestAnimationFrame(loop);
}
