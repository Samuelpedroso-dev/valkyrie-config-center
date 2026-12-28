// Trilha e desenho de som, tudo sintetizado. Nenhum arquivo de áudio.
export function createScore() {
  let c, master, wet, pad = [], sub, pulseT = 0, on = false, bright, padG, pulseG, windG, windF, eng;
  // acordes por ato, em Hz
  const CH = [[55, 82.41, 110, 164.8], [55, 82.41, 123.5, 164.8], [48.99, 73.42, 110, 146.8], [43.65, 65.41, 103.8, 130.8], [51.91, 77.78, 116.5, 155.6], [55, 82.41, 130.8, 196], [58.27, 87.31, 146.8, 233.1, 349.2], [58.27, 87.31, 146.8, 220]];
  const noiseBuf = s => { const b = c.createBuffer(2, c.sampleRate * s, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return b; };
  let NB;
  function boot(ctx) {
    c = ctx || new (window.AudioContext || window.webkitAudioContext)(); NB = noiseBuf(3);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; master = c.createGain(); master.gain.value = 0; master.connect(comp).connect(c.destination);
    const ir = c.createBuffer(2, c.sampleRate * 3.6, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < d.length; i++) { const x = i / d.length; lp += ((Math.random() * 2 - 1) - lp) * (.7 - .6 * x); d[i] = lp * Math.pow(1 - x, 3.2); } }
    const rv = c.createConvolver(); rv.buffer = ir; wet = c.createGain(); wet.gain.value = .55; wet.connect(rv).connect(master);
    bright = c.createBiquadFilter(); bright.type = 'lowpass'; bright.frequency.value = 260; bright.Q.value = .6; padG = c.createGain(); padG.gain.value = .16; bright.connect(padG); padG.connect(master); padG.connect(wet);
    for (let i = 0; i < 5; i++) for (const dt of [-6, 5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.detune.value = dt + i; o.frequency.value = CH[0][Math.min(i, 3)]; const g = c.createGain(), p = c.createStereoPanner(); g.gain.value = i > 3 ? 0 : .22 / (1 + i * .5); p.pan.value = dt / 12; o.connect(g).connect(p).connect(bright); o.start(); pad.push({ o, g, i }); }
    sub = c.createOscillator(); sub.frequency.value = 55; const sg = c.createGain(); sg.gain.value = .16; sub.connect(sg).connect(master); sub.start();
    pulseG = c.createGain(); pulseG.gain.value = 0; pulseG.connect(master); pulseG.connect(wet);
    const w = c.createBufferSource(); w.buffer = NB; w.loop = true; windF = c.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = .7; windF.frequency.value = 500; windG = c.createGain(); windG.gain.value = 0; w.connect(windF).connect(windG).connect(master); w.start();
    // V12, seis explosões por volta
    const osc = [], sh = c.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) cv[i] = Math.tanh((i / 512 - 1) * 2.4); sh.curve = cv; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.2; const b = c.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = 900; b.gain.value = 6; b.Q.value = .8; const g = c.createGain(); g.gain.value = 0;
    for (const [m, a] of [[.5, .18], [1, .5], [1.5, .2], [2, .32], [3, .2], [4, .09]]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.detune.value = (Math.random() - .5) * 10; const q = c.createGain(); q.gain.value = a * .5; o.connect(q).connect(sh); o.start(); osc.push([o, m]); } sh.connect(f).connect(b).connect(g); g.connect(master); const ew = c.createGain(); ew.gain.value = .35; g.connect(ew).connect(wet); eng = { osc, f, g };
  }
  function hit(v = 1, dark) { if (!on) return; const n = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(dark ? 78 : 104, n); o.frequency.exponentialRampToValueAtTime(29, n + .9); g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(.75 * v, n + .012); g.gain.exponentialRampToValueAtTime(.0001, n + 1.9); o.connect(g); g.connect(master); g.connect(wet); o.start(n); o.stop(n + 2);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), q = c.createGain(); s.buffer = NB; f.type = 'lowpass'; f.frequency.setValueAtTime(2600, n); f.frequency.exponentialRampToValueAtTime(160, n + .5); q.gain.setValueAtTime(.22 * v, n); q.gain.exponentialRampToValueAtTime(.0001, n + .7); s.connect(f).connect(q); q.connect(wet); s.start(n); s.stop(n + .8); }
  function tick(n, acc) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = NB; f.type = 'bandpass'; f.frequency.value = acc ? 1700 : 3400; f.Q.value = 3; g.gain.setValueAtTime(acc ? .5 : .2, n); g.gain.exponentialRampToValueAtTime(.0001, n + .06); s.connect(f).connect(g).connect(pulseG); s.start(n, Math.random()); s.stop(n + .08); const o = c.createOscillator(), h = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(acc ? 110 : 82.4, n); o.frequency.exponentialRampToValueAtTime(48, n + .11); h.gain.setValueAtTime(.7, n); h.gain.exponentialRampToValueAtTime(.0001, n + .16); o.connect(h).connect(pulseG); o.start(n); o.stop(n + .2); }
  return {
    boot, get on() { return on; }, get ctx() { return c; },
    start() { try { if (!c) boot(); c.resume(); on = true; master.gain.setTargetAtTime(.8, c.currentTime, .5); } catch { on = false; } },
    stop() { if (!c) return; on = false; master.gain.setTargetAtTime(0, c.currentTime, .15); setTimeout(() => !on && c.suspend(), 900); },
    hush(v) { if (c && on) master.gain.setTargetAtTime(v ? 0 : .8, c.currentTime, .2); },
    hit,
    // chamado a cada quadro com o estado do filme
    set({ act, light, wind, pulse, rpm, engine }) {
      if (!on) return; const n = c.currentTime, k = CH[act] || CH[0];
      for (const p of pad) { p.o.frequency.setTargetAtTime(k[p.i] || k[k.length - 1] * 1.5, n, .5); p.g.gain.setTargetAtTime(k[p.i] ? .22 / (1 + p.i * .45) : 0, n, .6); } sub.frequency.setTargetAtTime(k[0], n, .4);
      bright.frequency.setTargetAtTime(180 + light * light * 2600, n, .25); padG.gain.setTargetAtTime(.13 + light * .1, n, .3); windG.gain.setTargetAtTime(wind * .22, n, .15); windF.frequency.setTargetAtTime(350 + wind * 900, n, .2);
      pulseG.gain.setTargetAtTime(pulse * .32, n, .15); if (pulse > .02) { const st = .125; if (pulseT < n) pulseT = n + .02; while (pulseT < n + .12) { tick(pulseT, Math.round(pulseT / st) % 4 === 0); pulseT += st; } }
      const f = Math.max(600, rpm) / 10; for (const [o, m] of eng.osc) o.frequency.setTargetAtTime(f * m, n, .02); eng.f.frequency.setTargetAtTime(380 + rpm * .55, n, .03); eng.g.gain.setTargetAtTime(engine * .2, n, .06);
    },
  };
}
