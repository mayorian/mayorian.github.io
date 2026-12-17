function paintOffers() {
  let box = $('dispatch'),
    op = $('reopen');
  box.hidden = !ui.panel || !!guide;
  op.hidden = !box.hidden || !!guide;
  op.innerHTML = icon('box') + ' Objednávky <span class="tag">3</span>';
  if (box.hidden) return;
  let start = nearest(car).n;
  box.innerHTML =
    '<div class="row apart"><div class="row"><h2>Objednávky</h2><span class="tag">3</span></div><button id="hide" class="smallbtn" aria-label="Skryť objednávky" title="Voľná jazda (O)">' +
    icon('minus') +
    '</button></div><div id="choices">' +
    orders
      .map(({ shop, bl, length, pay }, i) => {
        let d = shop.gps.D[start.i] + length;
        return (
          '<button class="offer ' +
          (ui.selected === i ? 'selected' : '') +
          '" data-choice="' +
          i +
          '" aria-pressed="' +
          (ui.selected === i) +
          '"><span class="food" style="--c:' +
          shop.bg +
          '">' +
          icon(shop.pic) +
          '</span><span class="detail"><strong>' +
          shop.name +
          '</strong><span class="desc row">Kluknava ' +
          bl.num +
          '</span><span class="row trip">' +
          icon('route') +
          meters(d) +
          '</span></span><span class="price">' +
          money(pay) +
          '</span></button>'
        );
      })
      .join('') +
    '</div><button id="accept" class="primary">Prijať objednávku ' +
    icon('arrow') +
    '</button>';
  document.querySelectorAll('.offer').forEach(
    (b) =>
      (b.onclick = () => {
        ui.selected = Number(b.dataset.choice);
        paintOffers();
      }),
  );
  $('hide').onclick = toggleOrders;
  $('accept').onclick = () => startJob(ui.selected);
}
function toggleOrders() {
  if (guide) {
    confirmCancel();
    return;
  }
  ui.panel = !ui.panel;
  paintOffers();
}
let oldNav = '';
function drawNav() {
  if (!guide) return;
  let [dir, title, hint, flip] = instruction(),
    shop = leg === 'pickup',
    free = leg === 'free',
    bl = guide.goal.bl;
  let html =
    '<div class="row"><span class="dir">' +
    icon(dir, flip) +
    '</span><div style="flex:1"><div class="big">' +
    title +
    '</div><small>' +
    hint +
    '</small></div><button class="smallbtn" id="cancel" aria-label="Ukončiť trasu">' +
    icon('close') +
    '</button></div><div class="line"></div><div class="eyebrow lime">' +
    (shop ? '1 / 2 &nbsp; Vyzdvihnutie' : free ? 'Voľná jazda' : '2 / 2 &nbsp; Doručenie') +
    '</div><div class="destination">' +
    (shop ? job.shop.name + ' · č. ' + bl.num : 'Kluknava ' + bl.num) +
    '</div><div class="desc row">' +
    icon('route') +
    meters(remaining) +
    (job ? ' &nbsp; · &nbsp; ' + money(job.pay) : '') +
    '</div>';
  if (html !== oldNav) {
    $('nav').innerHTML = html;
    oldNav = html;
    $('cancel').onclick = confirmCancel;
  }
}
function clearKeys() {
  for (let k in keys) keys[k] = false;
  interact = false;
  document.querySelectorAll('.held').forEach((e) => e.classList.remove('held'));
}
function modal(name, body) {
  clearKeys();
  ui.dialog = name;
  $('modal').className = 'glass ' + (name === 'map' ? 'full' : '');
  $('modal').innerHTML = body;
  $('dialog').hidden = false;
  $('modal').scrollTop = 0;
  audioDrive();
}
function closeModal() {
  ui.dialog = '';
  $('dialog').hidden = true;
  $('modal').innerHTML = '';
  clearKeys();
  audioDrive();
  paintOffers();
  drawMap(false);
  dirty = true;
}
function confirmCancel() {
  if (!guide) return;
  if (leg === 'free') {
    clearTarget();
    ui.panel = false;
    paintOffers();
    return;
  }
  modal(
    'cancel',
    '<h2>Zrušiť objednávku?</h2><p>Za nedokončenú jazdu nedostaneš odmenu.</p><div class="row"><button id="discard" class="secondary" style="flex:1">Zrušiť</button><button id="keep" class="primary" style="flex:1">Pokračovať</button></div>',
  );
  $('keep').onclick = closeModal;
  $('discard').onclick = () => {
    job = null;
    clearTarget();
    generateOrders();
    ui.panel = true;
    closeModal();
  };
}
function changeCam() {
  ui.cam = (ui.cam + 1) % 3;
  orbit = 0;
  zoom = 1;
  camYaw = car.yaw;
  dirty = true;
  message(['Pohľad za autom', 'Pohľad vodiča', 'Pohľad zhora'][ui.cam], 1300);
}
function quality() {
  renderer.shadowMap.enabled = level > 0;
  let q = level === 2 ? 2048 : 1024;
  if (sun.shadow.map) {
    sun.shadow.map.dispose();
    sun.shadow.map = null;
  }
  sun.shadow.mapSize.set(q, q);
  scene.traverse((o) => {
    if (o.material) o.material.needsUpdate = true;
  });
  resize();
  refresh(car, true);
  dirty = true;
}
const steeringPref = 'kluknava.steering.response';
try {
  const saved = Number(localStorage.getItem(steeringPref));
  if (saved >= 60 && saved <= 140 && saved % 5 === 0) steeringResponse = saved / 100;
} catch {}
function pause() {
  if (ui.dialog) {
    closeModal();
    return;
  }
  modal(
    'pause',
    '<div class="row apart"><h2>Pauza</h2><button class="smallbtn" id="exitPause" aria-label="Zavrieť">' +
      icon('close') +
      '</button></div><p>Vyber objednávku, sleduj zelenú trasu a zastav v označenej zóne. Po naložení prejdi k zákazníkovi a počkaj na odovzdanie.</p>' +
      '<div class="sensitivity"><div class="row apart"><label for="response">Citlivosť riadenia</label><output id="responseValue" for="response"></output></div>' +
      '<input type="range" min="60" max="140" step="5" id="response" aria-describedby="responseHint">' +
      '<div id="responseHint" class="row apart"><span>Jemnejšie</span><span>Rýchlejšie</span></div></div>' +
      '<details class="controls"><summary>Ovládanie a klávesové skratky</summary><div class="help">' +
      [
        ['Plyn a brzda, podrž S po zastavení na cúvanie', 'W / S'],
        ['Zatáčanie', 'A / D'],
        ['Prudké brzdenie bez cúvania', 'Medzera'],
        ['Mapa a vyhľadávanie', 'M'],
        ['Objednávky', 'O'],
        ['Kamera', 'C'],
        ['Návrat na cestu', 'R'],
        ['Deň / noc', 'N'],
        ['Stretávacie svetlá', 'L'],
        ['Volič pri státí · D, N, R, P', 'X'],
        ['DSG / Tiptronic', 'G'],
        ['Podradiť / preradiť vyššie', 'Q / E'],
        ['Zvuk', 'V'],
        ['Pauza', 'Esc'],
      ]
        .map(([label, key]) => '<div>' + label + '</div><span><kbd>' + key + '</kbd></span>')
        .join('') +
      '</div><p>Fungujú aj šípky. Ťahaním myšou otočíš kameru a kolieskom zmeníš vzdialenosť. Pri krytom moste sa kamera prepne automaticky.</p></details><div class="row"><button class="secondary" id="quality" style="flex:1">Grafika · ' +
      ['Nízka', 'Stredná', 'Vysoká'][level] +
      '</button><button class="secondary" id="reset" style="flex:1">Späť na cestu</button></div><div class="row switches"><button id="bots" class="secondary">Premávka · ' +
      (weather.traffic ? 'Áno' : 'Nie') +
      '</button><button id="range" class="secondary">Volič · ' +
      box.mode +
      '</button></div><div class="row switches"><button id="downgear" class="secondary">−</button><button id="hand" class="secondary">' +
      (box.manual ? 'Tiptronic' : 'DSG 7') +
      '</button><button id="upgear" class="secondary">+</button></div><button id="sources" class="secondary" style="margin-top:8px">Údaje o obci a zdroje</button><button class="primary" id="resume">Pokračovať v jazde ' +
      icon('arrow') +
      '</button>',
  );
  $('exitPause').onclick = $('resume').onclick = closeModal;
  const response = $('response');
  response.value = Math.round(steeringResponse * 100);
  const showResponse = () => {
    $('responseValue').value = response.value + ' %';
    response.setAttribute('aria-valuetext', $('responseValue').value);
  };
  showResponse();
  response.oninput = () => {
    steeringResponse = response.valueAsNumber / 100;
    showResponse();
    try {
      localStorage.setItem(steeringPref, response.value);
    } catch {}
  };
  $('quality').onclick = () => {
    level = (level + 1) % 3;
    quality();
    $('quality').textContent = 'Grafika · ' + ['Nízka', 'Stredná', 'Vysoká'][level];
  };
  $('bots').onclick = () => {
    weather.traffic = !weather.traffic;
    for (let bot of trafficFleet) relocateNPC(bot, 0);
    $('bots').textContent = 'Premávka · ' + (weather.traffic ? 'Áno' : 'Nie');
    dirty = true;
  };
  $('range').onclick = () => {
    selectRange();
    $('range').textContent = 'Volič · ' + box.mode;
  };
  $('hand').onclick = () => {
    modeDSG();
    $('hand').textContent = box.manual ? 'Tiptronic' : 'DSG 7';
  };
  for (let [id, delta] of [
    ['upgear', 1],
    ['downgear', -1],
  ])
    $(id).onclick = () => {
      paddle(delta);
      $('hand').textContent = gearText();
    };
  $('reset').onclick = () => {
    recover();
    closeModal();
  };
  $('sources').onclick = info;
}
function info() {
  modal(
    'sources',
    '<div class="row apart"><h2>Kluknava a Štefanská Huta</h2><button class="smallbtn" id="xinfo">' +
      icon('close') +
      '</button></div>' +
      '<p>Herná simulácia rozvozu v hraniciach obce. Prevádzky sú orientačné body. Objednávky, jedlá a ceny sú vymyslené. Trasy nie sú určené na skutočnú jazdu.</p>' +
      '<h3>Mapa a budovy</h3><p>© <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">Prispievatelia OpenStreetMap</a>, <a target="_blank" rel="noopener" href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>. Hranica obce 2382076, komunikácie, vodné toky, pôdorysy, adresy a vybrané vlastnosti budov. Odvodená databáza OSM je v priečinku world pod licenciou ODbL 1.0.</p>' +
      '<p>GKÚ Bratislava, <a target="_blank" rel="noopener" href="https://www.gku.sk/geoportal/inspire/ukladacie-sluzby/">INSPIRE Budovy a Výška</a>. Pôdorysy a výšky sú priradené podľa priestorového prekrytia. Spolu ' +
      buildings.length +
      ' modelov stavieb vrátane príslušenstva, 624 očíslovaných budov a 39 ďalších adresných bodov. V mape klikni na budovu alebo zadaj číslo domu.</p>' +
      '<h3>Terén a grafika</h3><p>ÚGKK SR, DMR 5.0. GKÚ Bratislava, <a target="_blank" rel="noopener" href="https://www.gku.sk/gku/produkty-sluzby/na-stiahnutie/zbgis.html">Ortofotomozaika SR</a>. Úpravy zahŕňajú výrez, prepočet súradníc a výšok, prevzorkovanie, vyhladenie vozoviek a odhad farieb striech a vegetácie. Podklady GKÚ a ÚGKK sú použité podľa <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>' +
      '<p>Fasády, okná, chýbajúce výšky, časť striech, časť vybavenia ulíc sú rekonštrukcie. Hra nezachytáva každú stavbu ani aktuálny stav ciest.</p>' +
      '<p>Škoda Octavia Combi (2024) · geyges, Sketchfab Standard. Prevody vychádzajú z údajov 1.5 TSI mHEV. Pri modelovaní prostredia poslúžili pohľady z 35 miest v Google Street View vrátane Štefanskej Huty. Polohy značiek a vzhľad jednotlivých domov sú približné. Odkazy sú v súbore licenses/Teren.md.</p><p>Three.js r160 · MIT. Materiály, obloha a vegetácia z <a target="_blank" rel="noopener" href="https://polyhaven.com/">Poly Haven</a>. Inter a Barlow Condensed · SIL OFL.</p><button id="back" class="primary">Späť</button>',
  );
  $('xinfo').onclick = closeModal;
  $('back').onclick = () => {
    ui.dialog = '';
    pause();
  };
}
function toggleFull() {
  try {
    (document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    ).catch(() => message('Celá obrazovka nie je dostupná.'));
  } catch {
    message('Celá obrazovka nie je dostupná.');
  }
}
$('pause').onclick = pause;
$('cambtn').onclick = changeCam;
$('sound').onclick = switchSound;
$('fullbtn').onclick = toggleFull;
$('reopen').onclick = toggleOrders;
$('mini').onclick = mapOpen;
$('action').onclick = () => {
  interact = true;
};
$('dialog').onclick = (e) => {
  if (e.target === $('dialog')) closeModal();
};
function manual() {
  if (ui.panel && !guide) {
    ui.panel = false;
    paintOffers();
  }
  orbitHold = Math.min(0.62, orbitHold);
  interact = false;
}
window.addEventListener('keydown', (e) => {
  let code = e.code;
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (code === 'Escape') {
    e.preventDefault();
    if (!e.repeat) pause();
    return;
  }
  if (e.target.tagName === 'INPUT') return;
  if (code === 'KeyM' && (!ui.dialog || ui.dialog === 'map')) {
    if (!e.repeat) mapOpen();
    return;
  }
  if (ui.dialog) return;
  if (
    ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD'].includes(
      code,
    )
  ) {
    e.preventDefault();
    keys[code] = true;
    if (gas() || reverse()) manual();
    return;
  }
  if (e.repeat) return;
  if (code === 'KeyR') {
    recover();
    dirty = true;
  }
  if (code === 'KeyV') switchSound();
  if (code === 'KeyN') switchTime();
  if (code === 'KeyL') switchLamps();
  if (code === 'KeyG') modeDSG();
  if (code === 'KeyX') selectRange();
  if (code === 'KeyQ') paddle(-1);
  if (code === 'KeyE') paddle(1);
  if (code === 'KeyO') toggleOrders();
  if (code === 'KeyC') changeCam();
  if (code === 'KeyF') toggleFull();
  if (code === 'KeyP') pause();
  if (ui.panel && !guide) {
    let n = ['Digit1', 'Digit2', 'Digit3'].indexOf(code);
    if (n >= 0) {
      ui.selected = n;
      paintOffers();
    }
    if (code === 'Enter' && e.target.tagName !== 'BUTTON') startJob(ui.selected);
  }
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});
window.addEventListener('blur', () => {
  clearKeys();
  if (!ui.dialog && abs(car.v) > 1) pause();
});
document.addEventListener('visibilitychange', () => {
  clearKeys();
  audioDrive();
});
window.addEventListener('resize', () => {
  resize();
  if (ui.dialog === 'map') drawMap(true);
  dirty = true;
});
for (let b of document.querySelectorAll('[data-key]')) {
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    keys[b.dataset.key] = true;
    b.classList.add('held');
    if (gas() || reverse()) manual();
  };
  b.onlostpointercapture =
    b.onpointerup =
    b.onpointercancel =
      () => {
        keys[b.dataset.key] = false;
        b.classList.remove('held');
      };
}
world.onpointerdown = (e) => {
  world.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, orbit };
  orbitHold = 2;
};
world.onpointermove = (e) => {
  if (drag) {
    orbit = drag.orbit + (e.clientX - drag.x) * 0.006;
    dirty = true;
  }
};
world.onpointerup = world.onpointercancel = () => {
  drag = null;
  orbitHold = 2;
};
world.onwheel = (e) => {
  zoom = clamp(zoom + e.deltaY * 0.0007, 0.73, 1.65);
  dirty = true;
};
world.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  message('Grafický kontext sa prerušil. Obnov stránku.', 10000);
});
world.addEventListener('webglcontextrestored', () => {
  dirty = true;
});
