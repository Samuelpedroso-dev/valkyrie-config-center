// V12 sintetizado no navegador. Doze cilindros disparam seis vezes por volta.
export function createEngine() {
  let ctx, osc = [], out, filt, noise, nG, on = false; const parts = [[.5, .16], [1, .5], [1.5, .2], [2, .34], [3, .22], [4, .1]];
  function boot() {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0;
    const sh = ctx.createWaveShaper(), c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * 2.6); } sh.curve = c;
    filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.Q.value = 1.4; const body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 900; body.gain.value = 7; body.Q.value = .8;
    const comp = ctx.createDynamicsCompressor();
    for (const [m, g] of parts) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = (Math.random() - .5) * 9; const a = ctx.createGain(); a.gain.value = g * .5; o.connect(a).connect(sh); o.start(); osc.push([o, m]); }
    const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noise = ctx.createBufferSource(); noise.buffer = b; noise.loop = true; nG = ctx.createGain(); nG.gain.value = .02; noise.connect(nG).connect(sh); noise.start();
    sh.connect(filt).connect(body).connect(comp).connect(out).connect(ctx.destination);
  }
  return {
    start() { try { if (!ctx) boot(); ctx.resume(); on = true; } catch (e) { on = false; } },
    set(rpm, vol) { if (!ctx || !on) return; const n = ctx.currentTime, f = rpm / 60 * 6; for (const [o, m] of osc) o.frequency.setTargetAtTime(f * m, n, .018); filt.frequency.setTargetAtTime(420 + rpm * .62, n, .03); nG.gain.setTargetAtTime(.015 + rpm / 11100 * .1, n, .05); out.gain.setTargetAtTime(vol * .2, n, .05); if (vol < .001) { on = false; setTimeout(() => !on && ctx.suspend(), 400); } },
  };
}
