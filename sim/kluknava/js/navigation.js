const bigView = { x: 0, z: 0, scale: 0.32, sat: false, chosen: null },
  labels = [
    [-145, 25, 'Kostol'],
    [-93, 204, 'Kaštieľ'],
    [871, 590, 'Krytý most'],
    [1110, 793, 'Štefanská Huta'],
    [-348, -260, 'ZŠ Kluknava'],
    [115, -390, 'Kultúrny dom'],
    [0, -770, 'K L U K N A V A'],
    [2360, -3440, 'Sv. Anna'],
    [1390, -1740, 'Green Point'],
  ];
function strokePath(c, p, col, width) {
  if (!p.length) return;
  c.beginPath();
  c.moveTo(p[0].x, p[0].z);
  for (let i = 1; i < p.length; i++) c.lineTo(p[i].x, p[i].z);
  c.lineWidth = width;
  c.strokeStyle = col;
  c.stroke();
}
function drawMap(big = ui.dialog === 'map') {
  let canvas = big ? $('bigmap') : $('minimap');
  if (!canvas) return;
  let c = canvas.getContext('2d', { alpha: false }),
    mult = big ? Math.min(2, devicePixelRatio) : 2;
  if (big) {
    canvas.width = Math.round(canvas.clientWidth * mult);
    canvas.height = Math.round(canvas.clientHeight * mult);
  }
  let W = canvas.width,
    H = canvas.height,
    center = big ? bigView : car,
    scale = big ? bigView.scale * mult : W / 188,
    rotation = big ? 0 : -car.yaw;
  let x0 = W * 0.5,
    y0 = H * (big ? 0.5 : 0.605),
    rc = (Math.hypot(W, H) * 0.65) / scale,
    unit = mult / scale;
  let visible = (p) => abs(p.x - center.x) < rc + 70 && abs(p.z - center.z) < rc + 70;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#19282d';
  c.fillRect(0, 0, W, H);
  c.save();
  c.translate(x0, y0);
  c.rotate(rotation);
  c.scale(scale, scale);
  c.translate(-center.x, -center.z);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.beginPath();
  boundary.forEach((p) => c.lineTo(p.x, p.z));
  c.closePath();
  if (big && bigView.sat) {
    c.save();
    c.clip();
    c.drawImage(tex.air.image, -4096, -4096, 10240, 10240);
    if (bigView.scale > 0.33)
      for (let i = 0; i < 4; i++) {
        let x = -1050 + 1200 * Math.floor(i / 2),
          z = -1650 + 1200 * (i % 2);
        c.drawImage(tex['detail' + i].image, x, z, 1200, 1200);
      }
    c.restore();
  } else {
    c.fillStyle = '#263a37';
    c.fill();
    c.save();
    c.clip();
    c.globalAlpha = 0.095;
    c.drawImage(tex.air.image, -4096, -4096, 10240, 10240);
    c.restore();
  }
  if (big) {
    c.strokeStyle = '#b9e8a999';
    c.lineWidth = 1.6 * unit;
    c.setLineDash([6 * unit, 4 * unit]);
    c.stroke();
    c.setLineDash([]);
  }
  let rds = roads.filter((r) => r.path.some(visible));
  for (let r of rds) {
    if (r.kind === 6 || r.kind === 7) strokePath(c, r.line, '#3784a1', Math.max(1.7 * unit, r.w));
    if (r.kind === 4 || r.kind === 5) strokePath(c, r.line, '#8e9f8c64', Math.max(1.2 * unit, r.w * 0.65));
    if (r.kind === 8) strokePath(c, r.line, '#ad847e', 1.2 * unit);
  }
  if (!big || !bigView.sat) {
    c.fillStyle = '#50605e';
    c.strokeStyle = '#a5ada966';
    c.lineWidth = 0.55 * unit;
    c.beginPath();
    for (let b of buildings)
      if (visible(b)) {
        let p = b.p;
        c.moveTo(p[0].x, p[0].z);
        p.forEach((q) => c.lineTo(q.x, q.z));
        c.closePath();
      }
    c.fill();
    c.stroke();
  }
  for (let pass = 0; pass < 2; pass++)
    for (let r of rds) {
      if (r.kind > 3) continue;
      let sz = big ? [4.4, 3.8, 2.4, 1.9][r.kind] : [6.1, 5.9, 4.1, 3.1][r.kind];
      strokePath(
        c,
        r.line,
        pass ? (r.kind < 2 ? '#c5c6b8' : r.kind === 2 ? '#9ca8a7' : '#859093') : '#13262a',
        Math.max(sz * unit, r.w * 0.87) + (pass ? 0 : 1.65 * unit),
      );
    }
  if (guide) {
    let a = [car, ...route];
    strokePath(c, a, '#254522', 6.9 * unit);
    strokePath(c, a, '#c7ff3a', 4.4 * unit);
  }
  function badge(p, type, col, text) {
    if (!visible(p)) return;
    c.save();
    c.translate(p.x, p.z);
    c.rotate(-rotation);
    c.scale(unit, unit);
    c.fillStyle = col;
    c.strokeStyle = '#14201d';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, type === 'target' ? 10 : 8, 0, TAU);
    c.fill();
    c.stroke();
    if (text) {
      c.fillStyle = '#132313';
      c.font = '850 11px Inter';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, 0, 0.7);
    }
    c.restore();
  }
  if (big) {
    c.font = '650 ' + Math.max(0.01, 11.8 * unit) + 'px Inter';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#e3ecec';
    c.strokeStyle = '#142124ee';
    c.lineWidth = 3.1 * unit;
    function label(name, x, z) {
      c.strokeText(name, x, z);
      c.fillText(name, x, z);
    }
    if (scale / mult > 0.12)
      for (let [x, z, name] of labels)
        if (visible({ x, z }) && (scale / mult > 0.42 || name.length > 10)) label(name, x, z);
    if (bigView.scale > 1.88)
      for (let b of byNumber.values())
        if (visible(b) && !stores.hasOwnProperty(b.num) && b.num !== '173' && b.num !== '43')
          label(b.num, b.x, b.z);
    for (let shop of shops) {
      if (guide?.goal.bl === shop.house) continue;
      badge(
        shop.house,
        'poi',
        '#ffd584',
        shop.pic === 'pizza' ? 'P' : shop.pic === 'pub' ? 'H' : shop.pic === 'meal' ? 'R' : 'O',
      );
      if (bigView.scale > 0.64) label(shop.name, shop.house.x, shop.house.z - 15 * unit);
    }
    if (bigView.chosen) {
      let b = bigView.chosen;
      if (b.p) {
        strokePath(c, [...b.p, b.p[0]], '#fcdc72', 2 * unit);
        c.fillStyle = '#ffe87455';
        c.fill();
      }
      if (guide?.goal.bl !== b) badge(b, 'target', '#ffd66a', '•');
    }
  } else if (!guide) {
    for (let shop of shops) badge(shop.house, 'poi', '#ffd584', '•');
  }
  if (guide) badge(guide.goal, 'target', '#ccff46', leg === 'pickup' ? 'P' : '✓');
  c.save();
  c.translate(car.x, car.z);
  c.rotate(car.yaw);
  c.scale(unit, unit);
  c.fillStyle = '#c9ff4b3b';
  c.beginPath();
  c.arc(0, 0, 17, 0, TAU);
  c.fill();
  c.beginPath();
  c.moveTo(0, -14);
  c.lineTo(10, 10);
  c.lineTo(0, 6);
  c.lineTo(-10, 10);
  c.closePath();
  c.fillStyle = '#caff45';
  c.lineWidth = 2;
  c.strokeStyle = '#101d22';
  c.fill();
  c.stroke();
  c.restore();
  c.restore();
  c.save();
  c.scale(mult, mult);
  c.translate(21, 21);
  c.fillStyle = '#122025db';
  c.beginPath();
  c.arc(0, 0, 13, 0, TAU);
  c.fill();
  c.font = '750 11px Inter';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#f0f3f5';
  c.fillText('S', 0, 0.6);
  c.rotate(rotation);
  c.fillStyle = '#ced4d6';
  c.beginPath();
  c.moveTo(-2.8, -9);
  c.lineTo(0, -14);
  c.lineTo(2.8, -9);
  c.fill();
  c.restore();
  if (!big) {
    const n = nearest(car, false);
    let area = car.x > 800 && car.z > 390 ? 'Štefanská Huta' : 'Kluknava';
    $('street').textContent = n.e.rd.ref
      ? (n.e.rd.ref === 547 ? 'II/547' : 'III/' + n.e.rd.ref) + ' · ' + area
      : area;
  }
}
function selectPlace(b) {
  let html = '',
    btn = '';
  if (!b) {
    html =
      '<b>Kluknava</b><small>Vyber budovu alebo vyhľadaj súpisné číslo. Kolieskom priblížiš mapu.</small>';
  } else {
    let merchant = shops.find((s) => s.id === b.num);
    let title = (merchant?.name || b.name || '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');
    html = '<b>' + (title ? title + ' · ' : '') + (b.num ? 'Kluknava ' + b.num : 'Budova bez čísla') + '</b>';
    if (!b.point) {
      let kind = {
        individualResidence: 'Rodinný dom',
        residential: 'Obytná budova',
        ancillary: 'Vedľajšia stavba',
        church: 'Kostol',
        trade: 'Obchod',
        industrial: 'Priemyselná budova',
        agriculture: 'Hospodárska budova',
        publicServices: 'Verejná budova',
      }[b.use];
      let shape = {
        gabled: 'sedlová',
        hipped: 'valbová',
        pyramidal: 'stanová',
        flat: 'plochá',
        skillion: 'pultová',
      }[b.roof];
      html +=
        '<small>' +
        (kind ? kind + ' · ' : '') +
        b.area +
        ' m² · ' +
        String(b.height).replace('.', ',') +
        ' m (' +
        ['odhad', 'OSM', 'meranie ZBGIS', 'ZBGIS'][b.src] +
        ') · ' +
        (shape ? shape + ' strecha' : 'tvar strechy odhadnutý') +
        '</small>';
    } else html += '<small>Adresný bod bez priradeného pôdorysu</small>';
    html +=
      '<small>' +
      (48.922 - b.z / 111210).toFixed(5) +
      '° N &nbsp; ' +
      (20.94 + b.x / 73287).toFixed(5) +
      '° E · približne ' +
      Math.round(Y(b) + 300) +
      ' m n. m.</small>';
    if (!job && b.num && b.stop.d >= 65)
      html += '<small>V blízkosti nie je cesta dostupná v rámci obce.</small>';
    if (!job && b.num && b.stop.d < 65)
      btn = '<button class="primary" id="go">Navigovať ' + icon('arrow') + '</button>';
  }
  bigView.chosen = b;
  $('readout').innerHTML = html;
  $('destActions').innerHTML = btn;
  if ($('go'))
    $('go').onclick = () => {
      closeModal();
      ui.panel = false;
      leg = 'free';
      setTarget(atStop(b));
      paintOffers();
    };
  drawMap(true);
}
function mapFocus() {
  let b = bigView,
    c = $('bigmap'),
    pts = guide ? [car, ...route] : [pt(-690, -2010), pt(1400, 1160)];
  let x = pts.map((p) => p.x),
    z = pts.map((p) => p.z),
    l = Math.min(...x),
    r = Math.max(...x),
    t = Math.min(...z),
    bt = Math.max(...z);
  b.x = (l + r) / 2;
  b.z = (t + bt) / 2;
  b.scale = Math.min(c.clientWidth / (r - l + 145), c.clientHeight / (bt - t + 145), 2.5);
  drawMap(true);
}
function mapOpen() {
  if (ui.dialog === 'map') {
    closeModal();
    return;
  }
  modal(
    'map',
    '<div class="row apart" id="mapheader"><h2>Mapa obce</h2><form id="find"><input type="search" inputmode="numeric" id="lookup" autocomplete="off" placeholder="Číslo domu" aria-label="Súpisné číslo"><button class="square" title="Vyhľadať">' +
      icon('find') +
      '</button></form><button class="square secondary" id="xmap" aria-label="Zavrieť">' +
      icon('close') +
      '</button></div><div id="mapwrap"><canvas id="bigmap"></canvas><div class="col" id="mapopts"><button id="zin" aria-label="Priblížiť">' +
      icon('plus') +
      '</button><button id="zout" aria-label="Oddialiť">' +
      icon('minus') +
      '</button><button id="mypos" aria-label="Moja poloha">' +
      icon('loc') +
      '</button><button id="fit" aria-label="Zobraziť trasu">' +
      icon('route') +
      '</button></div><div id="credits">© OpenStreetMap · GKÚ Bratislava · ÚGKK SR</div></div><div id="mapactions"><div id="readout"></div><button class="secondary" id="sat">Ortofoto</button><div id="destActions"></div></div>',
  );
  let b = bigView,
    c = $('bigmap'),
    hold;
  const zoomMap = (k) => {
    b.scale = clamp(b.scale * k, 0.05, 12);
    drawMap(true);
  };
  $('xmap').onclick = closeModal;
  $('zin').onclick = () => zoomMap(1.58);
  $('zout').onclick = () => zoomMap(1 / 1.58);
  $('mypos').onclick = () => {
    b.x = car.x;
    b.z = car.z;
    b.scale = 1.7;
    drawMap(true);
  };
  $('fit').onclick = mapFocus;
  $('sat').textContent = b.sat ? 'Ulice' : 'Ortofoto';
  $('sat').onclick = () => {
    b.sat = !b.sat;
    $('sat').textContent = b.sat ? 'Ulice' : 'Ortofoto';
    drawMap(true);
  };
  $('find').onsubmit = (e) => {
    e.preventDefault();
    let n = $('lookup').value.trim().replace(/^0+/, '');
    let found = byNumber.get(n);
    if (found) {
      b.x = found.x;
      b.z = found.z;
      b.scale = 4.1;
      selectPlace(found);
      $('lookup').blur();
    } else {
      selectPlace(null);
      $('readout').textContent = 'Číslo sa v dostupných údajoch nenašlo.';
    }
  };
  c.onwheel = (e) => {
    e.preventDefault();
    zoomMap(Math.exp(-e.deltaY * 0.00165));
  };
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId);
    hold = { x: e.clientX, y: e.clientY, a: b.x, d: b.z };
  };
  c.onpointermove = (e) => {
    if (hold) {
      b.x = clamp(hold.a - (e.clientX - hold.x) / b.scale, -2600, 4750);
      b.z = clamp(hold.d - (e.clientY - hold.y) / b.scale, -4350, 3900);
      drawMap(true);
    }
  };
  c.onpointerup = (e) => {
    if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < 6) {
      let p = pt(
        b.x + (e.offsetX - c.clientWidth / 2) / b.scale,
        b.z + (e.offsetY - c.clientHeight / 2) / b.scale,
      );
      let v = onBuilding(p, 0.1);
      if (!v) {
        let best = Math.max(8, 16 / b.scale);
        for (let bl of byNumber.values()) {
          let d = dist(p, bl);
          if (d < best) {
            best = d;
            v = bl;
          }
        }
      }
      selectPlace(v || null);
    }
    hold = null;
  };
  c.onpointercancel = () => {
    hold = null;
  };
  selectPlace(guide?.goal.bl || null);
  mapFocus();
}
