let toastTimer, audioContext, engineGain;
function message(s, t = 2200) {
  clearTimeout(toastTimer);
  $('toast').hidden = false;
  $('toast').textContent = s;
  toastTimer = setTimeout(() => ($('toast').hidden = true), t);
}
function sfx(...frequencies) {
  if (!audioContext || !ui.sound) return;
  frequencies.forEach((f, i) => {
    let ctx = audioContext,
      o = ctx.createOscillator(),
      v = ctx.createGain(),
      t = ctx.currentTime + i * 0.107;
    o.frequency.value = f;
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(0.068, t + 0.012);
    v.gain.exponentialRampToValueAtTime(0.0001, t + 0.27);
    o.connect(v);
    v.connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.28);
  });
}

// Three phase-matched recordings blended under load. A quiet second order
// harmonic follows two firing events per crank revolution in a four-cylinder.
const layers = [];
let airFilter,
  roadNoise,
  windNoise,
  induction,
  combustion,
  passBy,
  latchGear = 1;
function audioInit() {
  if (audioContext) return;
  let ctx = (audioContext = new AudioContext()),
    mix = (engineGain = ctx.createGain()),
    lim = ctx.createDynamicsCompressor();
  mix.gain.value = 0;
  airFilter = ctx.createBiquadFilter();
  airFilter.type = 'lowpass';
  airFilter.frequency.value = 1200;
  lim.threshold.value = -14;
  lim.ratio.value = 5;
  lim.attack.value = 0.007;
  lim.release.value = 0.13;
  airFilter.connect(mix);
  mix.connect(lim);
  lim.connect(ctx.destination);
  for (let { hz, rpm, pcm } of engineLoops) {
    let raw = Uint8Array.from(atob(pcm), (ch) => ch.charCodeAt(0)),
      audio = new Int16Array(raw.buffer);
    let clip = ctx.createBuffer(1, audio.length, hz),
      channel = clip.getChannelData(0);
    for (let i = 0; i < channel.length; i++) channel[i] = audio[i] / 32768;
    let source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = clip;
    source.loop = true;
    gain.gain.value = 0;
    source.connect(gain);
    gain.connect(airFilter);
    source.start();
    layers.push({ source, gain, rpm });
  }
  let noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate),
    d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  function noise(f, q) {
    let gen = ctx.createBufferSource(),
      filt = ctx.createBiquadFilter(),
      amp = ctx.createGain();
    gen.buffer = noiseBuf;
    gen.loop = true;
    filt.type = 'bandpass';
    filt.frequency.value = f;
    filt.Q.value = q;
    amp.gain.value = 0;
    gen.connect(filt);
    filt.connect(amp);
    amp.connect(airFilter);
    gen.start(0, Math.random() * 2);
    return { gen, filt, amp };
  }
  roadNoise = noise(420, 0.72);
  windNoise = noise(1350, 0.72);
  induction = noise(220, 4.2);
  passBy = noise(220, 0.93);
  let cyl = ctx.createOscillator(),
    level = ctx.createGain();
  cyl.setPeriodicWave(
    ctx.createPeriodicWave(
      new Float32Array(11),
      Float32Array.from([0, 0.6, 0.75, 0.32, 0.12, 0.17, 0.08, 0.03, 0.044, 0.036, 0.01]),
    ),
  );
  level.gain.value = 0;
  cyl.connect(level);
  level.connect(airFilter);
  cyl.start();
  combustion = { cyl, level };
}
function switchSound() {
  try {
    audioInit();
    audioContext.resume();
    ui.sound = !ui.sound;
    $('sound').innerHTML = icon(ui.sound ? 'audio' : 'mute');
    audioDrive();
  } catch {
    message('Tento prehliadač nepodporuje zvuk.');
  }
}
function startMotor() {
  if (!audioContext) switchSound();
}
window.addEventListener('keydown', (e) => {
  if (['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'].includes(e.code) && !ui.dialog) startMotor();
});
window.addEventListener('pointerdown', (e) => {
  if (e.target.closest('#accept,[data-key]')) startMotor();
});
function audioDrive() {
  if (!audioContext || !combustion) return;
  let ctx = audioContext,
    t = ctx.currentTime;
  const set = (param, v, tau = 0.073) => param.setTargetAtTime(v, t, tau);
  set(engineGain.gain, ui.sound && !ui.dialog && !document.hidden ? 0.78 : 0, 0.055);
  if (!ui.sound || ui.dialog || document.hidden) return;
  let rpm = box.rpm,
    s = abs(car.v),
    load = box.throttle * clamp(1 - 2.7 * box.shift),
    cab = insideCar;
  let a = clamp((rpm - 970) / 780),
    b = clamp((rpm - 2480) / 1160);
  const levels = [Math.sqrt(1 - a) * 0.49, Math.sqrt(a * (1 - b)) * 0.56, Math.sqrt(b) * 0.53];
  layers.forEach((v, i) => {
    set(v.source.playbackRate, clamp(rpm / v.rpm, 0.45, 2.13), 0.04);
    set(v.gain.gain, levels[i] * (0.67 + 0.55 * load) * (cab ? 0.82 : 1));
  });
  set(airFilter.frequency, (cab ? 1100 : 3250) + load * 1300, 0.11);
  set(combustion.cyl.frequency, rpm / 30, 0.043);
  set(combustion.level.gain, (0.016 + 0.065 * load) * clamp(rpm / 1600, 0.53, 1.3));
  let shoulder = nearest(car, false);
  set(roadNoise.amp.gain, clamp(s * 0.006, 0, 0.139) * (shoulder.d > shoulder.e.rd.w / 2 ? 2.45 : 1));
  set(roadNoise.filt.frequency, 160 + s * 23);
  set(windNoise.amp.gain, clamp(s * s * 0.00011, 0, 0.15));
  set(induction.filt.frequency, rpm / 14 + 128);
  set(induction.amp.gain, 0.145 * load);
  let gap = 80;
  if (weather.traffic) for (let n of trafficFleet) if (n.model.visible) gap = Math.min(gap, dist(car, n));
  set(passBy.amp.gain, clamp((19 - gap) / 17) ** 2 * 0.135);
  set(passBy.filt.frequency, 185 + clamp(19 - gap, 0, 18) * 31);
  if (latchGear !== box.gear) {
    latchGear = box.gear;
    let pulse = ctx.createOscillator(),
      gain = ctx.createGain();
    pulse.frequency.setValueAtTime(116, t);
    pulse.frequency.exponentialRampToValueAtTime(43, t + 0.09);
    gain.gain.setValueAtTime(0.043, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    pulse.connect(gain);
    gain.connect(airFilter);
    pulse.start();
    pulse.stop(t + 0.15);
  }
}
