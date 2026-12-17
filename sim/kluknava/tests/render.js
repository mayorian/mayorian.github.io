// Confirm that scene changes and the three graphics settings render on a real
// WebGL context. Sample a small grid from the active back buffer before swap.
(() => {
  const result = [];
  const gl = renderer.getContext();
  const pixel = new Uint8Array(4);
  for (const [x, z, heading, detail, dark] of [
    [38, -179, 26, 2, false],
    [85, -278, 26, 1, true],
    [868, 607, 286, 0, false],
    [-83, 131, 166, 2, false],
  ]) {
    level = detail;
    const near = nearest(pt(x, z), false);
    Object.assign(car, { x: near.q.x, z: near.q.z, yaw: (heading * pi) / 180, v: 0 });
    camYaw = car.yaw;
    ui.panel = false;
    introAngle = 0;
    ui.cam = 0;
    weather.night = dark;
    weather.lamps = dark;
    quality();
    applySky();
    refresh(car, true);
    view(0.016);
    atmosphere(0.016);
    renderer.render(scene, camera);
    let shades = new Set();
    for (let i = 1; i <= 9; i++)
      for (let j = 1; j <= 7; j++) {
        gl.readPixels(
          Math.floor((i * gl.drawingBufferWidth) / 10),
          Math.floor((j * gl.drawingBufferHeight) / 8),
          1,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          pixel,
        );
        shades.add(pixel[0] * 65536 + pixel[1] * 256 + pixel[2]);
      }
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR || shades.size < 15)
      throw Error('Missing world at ' + x + ', ' + z);
    if (x === 868 && !insideCar) throw Error('Bridge camera');
    if (x === 38 && !meadow.size) throw Error('Vegetation');
    if (!detail && meadow.size) throw Error('Low preset');
    result.push({ x, z, detail, dark, shades: shades.size });
  }
  return result;
})();
