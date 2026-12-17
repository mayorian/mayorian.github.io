// Plain scripts keep offline play possible even when the game is opened via file://.
(async function boot() {
  const status = document.getElementById('loadtext');
  let problem = '';
  function fail(s) {
    status.textContent = s;
    document.getElementById('loadbar').hidden = true;
  }
  window.addEventListener('error', (e) => {
    if (e.message) {
      problem = e.message;
      fail('Chyba pri spustení. ' + problem);
    }
  });
  const script = (path) =>
    new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = path + '.js';
      el.onload = () => (problem ? reject(Error(problem)) : resolve());
      el.onerror = () => reject(Error('Chýba ' + el.src + ' • Rozbaľ celý priečinok hry.'));
      document.body.appendChild(el);
    });
  async function load(...paths) {
    for (const path of paths) await script(path);
  }
  try {
    await load(
      'lib/three.min',
      'world/data',
      'world/elevation',
      'world/houses',
      'world/trees',
      'assets/sources',
      'assets/surfaces',
      'world/parcels',
      'world/character',
      'js/core',
    );
    await progress(14, 'Načítavam terén a ortofoto');
    await Promise.all([initTerrain(), textures, load('assets/octavia', 'assets/powertrain', 'js/network')]);
    await progress(37, 'Tvarujem cesty a ulice');
    await load(
      'js/landscape',
      'js/houses',
      'js/environment',
      'js/materials',
      'js/architecture',
      'js/streetscape',
      'js/flora',
      'js/signs',
      'js/roads',
      'js/octavia',
    );
    await progress(54, 'Škoda Octavia Combi • 2024');
    await loadOctavia();
    await load(
      'js/courier',
      'js/physics',
      'js/traffic',
      'js/camera',
      'js/navigation',
      'js/sound',
      'js/interface',
      'js/main',
    );
    await startGame();
  } catch (err) {
    console.error(err);
    fail('Hru sa nepodarilo spustiť. ' + err.message);
  }
})();
