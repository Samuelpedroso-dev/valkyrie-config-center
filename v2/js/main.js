// Montagem do filme: planos, cortes, interface, som e ateliê.
import gsap from 'gsap';
import Lenis from 'lenis';
import * as THREE from 'three';
import { createStage, BASE, S, user } from './stage.js';
import { U } from './materials.js';
import { createScore } from './score.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, test = new URLSearchParams(location.search).has('teste');
const cl = gsap.utils.clamp, lerp = (a, b, t) => a + (b - a) * t, ez = t => t * t * (3 - 2 * t), at = (a, b, t) => ez(cl(0, 1, (t - a) / (b - a))), fmt = n => Math.round(n).toLocaleString('pt-BR');

/* ---------- Roteiro. Cada plano tem suas chaves, e entre planos há corte seco ---------- */
const NIGHT = { env: .62, bloom: .13, streak: .4, warm: -.35, haze: .3, hr: .5, hg: .58, hb: .75, ap: .1 };
const TUN = { tun: 1, env: .12, head: 1, tail: 1, dust: 0, warm: .35, bloom: .13, streak: .45, refl: 1, ap: .1, glass: .7, spin: 0, hand: .6 };
const DAWN = { dawn: 1, expo: .5, env: 1.35, key: 9, sat: 1.08, head: 1, tail: .6, bloom: .11, streak: .2, warm: 0, dust: 0, glass: .6, hand: .3, fix: 0 };
const SHOTS = [
  { act: 0, look: { ...NIGHT, title: 0, tk: 1, fov: 19, l2: 4.5, l0: 1.7, l1: 1.7, side: .5, sideY: 1.6, hs: 11, hy: 1.6, haze: .34, fix: 0, ty: .9, sy: .02, h: 2.9, refl: .6, l3: 1.6, env: .6 }, k: [[0, { yaw: -90, pitch: 1.4, w: 8.8 }], [1.25, { yaw: -83, pitch: 2.4, w: 7.2, tk: .9 }]] },
  { act: 0, look: { ...NIGHT, fit: 0, dist: 2.5, fov: 22, ap: .5, haze: .12, fix: 0, l0: 2.2, l2: 1.6, l1: 2.2, hand: .5 }, k: [[1.25, { yaw: 28, pitch: 9, tx: .66, ty: .56, tz: 1.75, lx: -2.6 }], [1.75, { yaw: 40, pitch: 7, lx: 2.2, head: .6 }]] },
  { act: 0, look: { ...NIGHT, fit: 0, dist: 2.3, fov: 22, ap: .5, haze: .1, fix: 0, l0: 4, l1: 4, side: 2.6, sideY: 1.7, env: .9, hand: .5, spin: .25 }, k: [[1.75, { yaw: 62, pitch: 5, tx: .9, ty: .40, tz: 1.25, lx: -1 }], [2.2, { yaw: 74, lx: 2 }]] },
  { act: 0, look: { ...NIGHT, fit: 0, dist: 3, fov: 23, ap: .4, haze: .08, fix: 0, l0: 1.6, l1: 1.6, l3: 0, tail: 1, warm: 0, hand: .5 }, k: [[2.2, { yaw: 150, pitch: 9, tx: .25, ty: .62, tz: -2.05, lx: -2.4 }], [2.65, { yaw: 164, pitch: 6, lx: 1.8 }]], fo: .1 },
  { act: 1, look: { ...NIGHT, title: 1, tk: 1, w: 8.4, h: 3, ty: .8, sy: .02, l0: 4, l1: 2.6, side: .8, refl: .65, env: .8, spin: 1, haze: .34, fix: .5, fov: 21 }, k: [[2.65, { yaw: -104, pitch: 3 }], [2.95, { flow: 0 }], [3.6, { flow: 1, yaw: -78, pitch: 4 }], [4.2, { yaw: -58, pitch: 6, w: 7.6 }]], fi: .12 },
  { act: 1, look: { ...NIGHT, flow: 1, spin: 1, w: 9, h: 4.2, fov: 26, ap: .05, haze: 0, fix: 0, l0: 3.4, l1: 3.4, l2: 1.4, refl: .5, env: 1 }, k: [[4.2, { yaw: -90, pitch: 66, tz: -.2 }], [4.9, { yaw: -76, pitch: 74, w: 7.6 }]], fo: .1 },
  { act: 2, look: { ...NIGHT, title: 2, tk: 1, warm: 0, env: 1.3, key: 1.4, l0: 5, l1: 4.4, l2: 1.6, side: 1.8, refl: .6, fov: 22, h: 3.7, fix: 0, haze: .3, hr: .62, hg: .6, hb: .6, ap: .05 }, k: [[4.9, { yaw: -128, pitch: 7, w: 8.6, ty: 1.02 }], [5.15, { ex: 0 }], [5.85, { ex: 1, exWheel: 1, ty: 1.2, yaw: -146, pitch: 8, tk: .1 }], [6.6, { yaw: -172, pitch: 10 }]], fi: .12, fo: .1 },
  { act: 3, look: { warm: .6, env: 1, key: 1, refl: .7, ex: 1, exWheel: 0, up: 1.3, title: 3, tk: 1, l0: 3, l1: 3, l2: 1, side: .6, fov: 24, fix: 0, haze: .5, hr: 1, hg: .24, hb: .06, hs: 9, dust: 1.4, rise: .34, bloom: .16, streak: .4, ap: .16, hand: .5 }, k: [[6.6, { yaw: -204, pitch: 15, w: 6, h: 2.6, ty: .95, tz: -.8, heat: .1 }], [7.6, { heat: 1, yaw: -218, w: 5.5, pitch: 12 }], [8.1, { yaw: -224, heat: .55 }]], fi: .12, fo: .12 },
  { act: 4, look: { ...NIGHT, title: 4, tk: 1, warm: .1, env: 1, l0: 4.6, l1: 4.6, l2: 2.2, side: 1.2, refl: .7, fov: 21, w: 8.2, h: 3.6, ty: 1.0, fix: 0, haze: .34, hr: .7, hg: .55, hb: .45 }, k: [[8.1, { yaw: -322, pitch: 5 }], [8.6, { doorA: 1, doorB: 1 }], [8.9, { yaw: -334, pitch: 7, w: 7.2 }]], fi: .1 },
  { act: 4, look: { fit: 0, fov: 56, env: 2.6, key: 1.3, l0: 1.8, l1: 1.8, l2: .6, fix: 0, glass: .25, warm: .3, dust: .5, ap: .05, hand: .7, doorA: 0, doorB: 0, bloom: .12, haze: 0 }, k: [[8.9, { dist: 1.02, yaw: -184, pitch: 17, tx: .2, ty: .62, tz: 1.0 }], [10.1, { dist: .82, yaw: -174, pitch: 13, tx: .22 }]], fo: .08 },
  { act: 5, look: { ...TUN, title: 5, tk: 1, fov: 34, h: 2.1, ty: .72 }, k: [[10.1, { yaw: 34, pitch: 2.6, w: 6.6, speed: .06 }], [10.9, { yaw: 48, w: 6, speed: .5, tk: .85 }]], fi: .08 },
  { act: 5, look: { ...TUN, fit: 0, fov: 52, ap: .14, hand: 1 }, k: [[10.9, { yaw: 152, pitch: 3, dist: 2.5, tx: .95, ty: .46, tz: -.9, speed: .55, rad: .05 }], [11.4, { yaw: 146, dist: 2.2, speed: .75, rad: .09 }]] },
  { act: 5, look: { ...TUN, fit: 0, fov: 74, ap: 0, tail: 1 }, k: [[11.4, { yaw: 180, pitch: 78, dist: 3.5, ty: .7, tz: .2, speed: .8, rad: .05 }], [11.9, { yaw: 196, pitch: 70, speed: .9, rad: .09 }]] },
  { act: 5, look: { ...TUN, fit: 0, fov: 46, ty: .95, tz: .6, ap: .05, hand: 1 }, k: [[11.9, { yaw: 186, pitch: 4.5, dist: 7.4, speed: .92, rad: .07, exit: .12 }], [12.55, { exit: .78, speed: 1, rad: .16, dist: 6.6, yaw: 180 }], [12.8, { exit: .96, expo: 3.4, fov: 52, white: 0 }], [12.9, { exit: 1, white: 1, expo: 5, fov: 54 }]] },
  { act: 6, look: { ...DAWN, title: 6, tk: 1, fov: 24, h: 3.6, ap: .04 }, k: [[12.9, { white: 1, yaw: 40, pitch: 1.6, w: 17, ty: 1.5 }], [13.12, { white: 0 }], [13.95, { yaw: 34, w: 10.5, ty: 1.15, pitch: 2 }], [14.5, { yaw: 38, pitch: 4, w: 9, h: 3.1, ty: .62, tk: 0, title: 6, sy: -.05, ap: .03 }], [15.2, {}]] },
];
for (const s of SHOTS) { let acc = { ...BASE, ...s.look }; for (const k of s.k) k[1] = acc = { ...acc, ...k[1] }; s.a = s.k[0][0]; s.b = s.k.at(-1)[0]; }
const END = SHOTS.at(-1).b, ACTS = ['Abertura', 'Ar', 'Corpo', 'Coração', 'Dentro', 'Fuga', 'Aurora', 'Ateliê'], ACT_T = [0, 2.65, 4.9, 6.6, 8.1, 10.1, 12.9, 14.7], CUTS = SHOTS.slice(1).map(s => s.a);
const TITLES = [
  { text: 'VALKYRIE', cam: SHOTS[0].k[0][1], back: 5, frac: .94, y: .06, gain: 1.05 }, { text: 'AR', camN: SHOTS[4].k[2][1], cam: SHOTS[4].k[1][1], back: 6, frac: .62, turn: 12, y: .05, tall: .72 }, { text: 'CORPO', cam: SHOTS[6].k[2][1], back: 6, frac: .9, turn: -8, y: .05, tall: 1.5 },
  { text: 'CORAÇÃO', cam: SHOTS[7].k[1][1], back: 4.6, frac: .9, y: -.12, tall: 1.15, color: '#ff4a18', gain: 1.15 }, { text: 'DENTRO', cam: SHOTS[8].k[2][1], back: 6, frac: .86, turn: 4, dx: -.04, y: .05, tall: 1.35 }, { text: 'FUGA', camN: SHOTS[10].k[1][1], cam: SHOTS[10].k[0][1], back: 5, frac: .62, turn: 0, y: 1.05, gain: 1.5 }, { text: 'AURORA', cam: SHOTS[14].k[2][1], back: 26, frac: .8, turn: 2, y: .1, color: '#fff1e2', gain: 1.9, tall: 1.1 }];
let cur = 0;
function evaluate(t) {
  let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].a) i++; cur = i; const s = SHOTS[i], K = s.k; let j = 0; while (j < K.length - 2 && t > K[j + 1][0]) j++;
  const [a, A] = K[j], [b, B] = K[j + 1], u = cl(0, 1, (t - a) / (b - a)), q = K.length > 2 ? ez(u) : u * .8 + ez(u) * .2; for (const k in A) S[k] = lerp(A[k], B[k], q);
  let f = 0; if (s.fi) f = Math.max(f, 1 - at(s.a, s.a + s.fi, t)); if (s.fo) f = Math.max(f, at(s.b - s.fo, s.b, t)); S.fade = f;
}

/* ---------- Ateliê ---------- */
const PAINTS = [['Obsidiana', '#030304', .0, .1, '#16171a', '#fff'], ['Verde Podium', '#04603f', .45, .3, '#0c5a46', '#fff'], ['Prata Lunar', '#b9bcc0', .85, .32, '#b9bcc0', '#000'], ['Lima Ácida', '#a4cf12', .3, .3, '#a4cf12', '#000'], ['Vinho Noturno', '#6a0618', .5, .28, '#5a0f1c', '#fff'], ['Azul Abissal', '#0636a8', .5, .28, '#0f3a8c', '#fff'], ['Laranja Sinal', '#e8480c', .35, .3, '#e8480c', '#000'], ['Branco Gelo', '#eceef0', .1, .34, '#eceef0', '#000']];
const ACC = [['Grafite', '#17191c'], ['Lima', '#b4dc1c'], ['Vermelho', '#d41a12'], ['Ouro', '#b98a35'], ['Branco', '#eceef0']], FIN = { Metálico: null, Sólido: [0, .42, 1], Acetinado: [.55, .42, .06] };
const SETS = { Aurora: null, Estúdio: { dawn: 0, expo: 1, env: .9, key: 1.4, l0: 5, l1: 4, l2: 2.4, side: 2, head: 0, tail: 0, haze: .4, hr: .62, hg: .62, hb: .68, hs: 11, hy: 1.4, fix: 0, warm: -.1, dust: .4, bloom: .12, streak: .35 }, Túnel: { dawn: 0, expo: 1, tun: 1, env: .12, key: 0, head: 1, tail: 1, dust: 0, warm: .35, bloom: .13, streak: .45, fix: 0 } };
const cfg = { p: 0, f: 'Metálico', a: 0, s: 'Aurora' }; try { const o = JSON.parse(localStorage.getItem('valk-2') || '{}'); if (PAINTS[o.p]) cfg.p = o.p; if (o.f in FIN) cfg.f = o.f; if (ACC[o.a]) cfg.a = o.a; } catch { }
$('#atl').innerHTML = `<div class="op"><fieldset role="radiogroup"><legend>Acabamento</legend>${Object.keys(FIN).map(k => `<button type="button" role="radio" data-f="${k}">${k}</button>`).join('')}</fieldset>
<fieldset role="radiogroup"><legend>Detalhes</legend>${ACC.map(([n, c], i) => `<button type="button" role="radio" class="ch" data-a="${i}" aria-label="${n}" title="${n}" style="--c:${c}"></button>`).join('')}</fieldset>
<fieldset role="radiogroup"><legend>Cenário</legend>${Object.keys(SETS).map(k => `<button type="button" role="radio" data-s="${k}">${k}</button>`).join('')}</fieldset>
<fieldset><button type="button" aria-pressed="false" data-g="doors">Portas</button><button type="button" aria-pressed="false" data-g="spin">Girar</button></fieldset></div>
<div class="rib" role="radiogroup" aria-label="Pintura">${PAINTS.map(([n, , , , c, t], i) => `<button type="button" role="radio" data-p="${i}" aria-label="${n}" style="--c:${c};--t:${t}"><span>${n}</span></button>`).join('')}</div>`;
let sw; const cx = { doors: 0, spin: 0, dip: 0 };
function paint(instant) {
  for (const k of ['p', 'f', 'a', 's']) $$(`#atl [data-${k}]`).forEach(b => b.setAttribute('aria-checked', String(b.dataset[k] === String(cfg[k]))));
  const [, c, m, r] = PAINTS[cfg.p]; sw?.progress(1); U.uPaintA.value.copy(U.uPaintB.value); U.uPropA.value.copy(U.uPropB.value); U.uAccA.value.copy(U.uAccB.value); U.uPaintB.value.set(c); U.uPropB.value.set(...(FIN[cfg.f] || [m, r, 1])); U.uAccB.value.set(ACC[cfg.a][1]);
  if (instant || calm) { U.uSweep.value = -3; return; } U.uSweepOn.value = 1; sw = gsap.fromTo(U.uSweep, { value: 2.5 }, { value: -2.6, duration: 1.7, ease: 'power2.inOut', onComplete() { U.uSweepOn.value = 0; } });
  try { localStorage.setItem('valk-2', JSON.stringify(cfg)); } catch { }
}
$('#atl').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.p) cfg.p = +d.p, paint(); else if (d.f) cfg.f = d.f, paint(); else if (d.a) cfg.a = +d.a, paint(); else if (d.s && d.s !== cfg.s) { score.hit(.5, true); gsap.timeline().to(cx, { dip: 1, duration: .28, ease: 'power2.in' }).add(() => { cfg.s = d.s; $$('#atl [data-s]').forEach(x => x.setAttribute('aria-checked', String(x === b))); }).to(cx, { dip: 0, duration: .8, ease: 'power2.out' }); } else if (d.g) { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); gsap.to(cx, { [d.g]: +on, duration: d.g === 'doors' ? 2 : .8, ease: 'power3.inOut' }); } });

/* ---------- Navegação e modo assistir ---------- */
const score = createScore(), film = $('#film'), lenis = calm || test ? null : new Lenis({ lerp: .075, wheelMultiplier: .85, autoRaf: false }); lenis?.stop();
const span = () => Math.max(1, film.offsetHeight - innerHeight), toY = t => t / END * span(), T = () => cl(0, END, scrollY / span() * END);
let playing = false, playT = 0, ready = false;
function play(v) { if (v === playing) return; playing = v; $('#play').classList.toggle('on', v); $('#play').setAttribute('aria-label', v ? 'Pausar' : 'Assistir'); if (v) { playT = T(); if (playT > 14.2) { playT = 0; ts = 0; scrollTo(0, 0); } lenis?.stop(); sound(true); } else if (ready) lenis?.start(); }
function go(t) { play(false); idx(false); if (lenis) { const far = Math.abs(t - T()) > 1.2; if (far) { gsap.timeline().to(cx, { dip: 1, duration: .35, ease: 'power2.in' }).add(() => { ts = t; lenis.scrollTo(toY(t) + 1, { immediate: true, force: true }); score.hit(.9); }).to(cx, { dip: 0, duration: .9, ease: 'power2.out' }, '+=.08'); } else lenis.scrollTo(toY(t) + 1, { duration: 1.4 }); } else { ts = t; scrollTo(0, toY(t) + 1); } }
['wheel', 'touchmove'].forEach(k => addEventListener(k, () => playing && play(false), { passive: true })); addEventListener('keydown', e => { if (e.key === 'Escape') idx(false); if (e.target.closest?.('button,[role=slider],a')) return; if (e.key === ' ') { e.preventDefault(); play(!playing); } else if (/^(Arrow|Page|Home|End)/.test(e.key)) play(false); });
$('#play').onclick = () => play(!playing); $('#watch').onclick = () => play(true);
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { e.preventDefault(); go(+b.dataset.go); } });
function sound(v) { v ? score.start() : score.stop(); $('#snd').setAttribute('aria-pressed', v); $('#snd').textContent = v ? 'Som ligado' : 'Som desligado'; } $('#snd').onclick = () => sound(!score.on);
document.addEventListener('visibilitychange', () => { score.hush(document.hidden); if (document.hidden) play(false); });
$('#idx').innerHTML = ACTS.map((a, i) => `<button data-go="${ACT_T[i] + (i && i < 7 ? .3 : 0)}">${a.toUpperCase()}</button>`).join(''); const ixB = $$('#idx button'); $('#idx').inert = true;
function idx(v) { $('#ix').setAttribute('aria-expanded', v); $('#ix').textContent = v ? 'Fechar' : 'Atos'; $('#idx').inert = !v; $('#idx').setAttribute('aria-hidden', !v); gsap.to('#idx', { autoAlpha: +v, duration: calm ? 0 : .35 }); if (v && !calm) gsap.fromTo(ixB, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, stagger: .04, ease: 'power4.out', clearProps: 'all' }); } $('#ix').onclick = () => idx($('#ix').getAttribute('aria-expanded') !== 'true');
const tl = $('#tl'); tl.insertAdjacentHTML('beforeend', ACT_T.slice(1).map(t => `<b style="left:${t / END * 100}%"></b>`).join('')); const tb = $$('#tl b'); let td = false;
const seek = e => { const r = tl.getBoundingClientRect(), t = cl(0, 1, (e.clientX - r.x) / r.width) * END; if (lenis) lenis.scrollTo(toY(t), { immediate: true, force: true }); else scrollTo(0, toY(t)); };
tl.addEventListener('pointerdown', e => { td = true; play(false); tl.setPointerCapture(e.pointerId); seek(e); }); tl.addEventListener('pointermove', e => td && seek(e)); ['pointerup', 'pointercancel'].forEach(k => tl.addEventListener(k, () => td = false)); tl.addEventListener('keydown', e => { const d = { ArrowRight: .25, ArrowLeft: -.25 }[e.key]; if (d) { e.preventDefault(); play(false); const y = toY(cl(0, END, T() + d)); lenis ? lenis.scrollTo(y, { duration: .5 }) : scrollTo(0, y); } });

/* ---------- Partida ---------- */
const ign = $('#ign'), ig = { p: 0, on: false, done: false }; const hold = v => { ig.on = v; if (v) { score.start(); sound(true); } }; ign.addEventListener('pointerdown', e => { ign.setPointerCapture(e.pointerId); hold(true); }); ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(k => ign.addEventListener(k, () => hold(false))); ign.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); hold(true); } }); ign.addEventListener('keyup', () => hold(false)); ign.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- Arrastar ---------- */
const gl = $('#gl'); let dr = null; const drag = { yaw: 0, pitch: 0 };
gl.addEventListener('pointerdown', e => { dr = { x: e.clientX, y: e.clientY }; user.vy = 0; gl.setPointerCapture(e.pointerId); gl.classList.add('g'); }); gl.addEventListener('pointermove', e => { if (!dr) return; const free = ts > 14.2, k = (free ? 260 : 60) / innerWidth; user.vy = -(e.clientX - dr.x) * k; drag.yaw += user.vy; if (e.pointerType !== 'touch') drag.pitch = cl(-6, free ? 40 : 6, drag.pitch + (e.clientY - dr.y) * k * .5); dr = { x: e.clientX, y: e.clientY }; }); ['pointerup', 'pointercancel'].forEach(k => gl.addEventListener(k, () => { dr = null; gl.classList.remove('g'); }));

/* ---------- Rótulos do ato Corpo ---------- */
const spots = [['Teto', 'shell_41', [-.35, 1.0, -.6], -1, .03], ['Pele de carbono', 'shell_2', [-.8, .62, -1.6], 1, -.05], ['V12', 'engine', [-.3, .72, -1.2], 1, .02], ['Cockpit', 'cabin', [.5, .6, .4], -1, .03], ['Rodas de magnésio', 'wheel_B_R', [-.95, .36, -1.45], 1, -.03]].map(([t, part, p, s, dy]) => { const el = document.createElement('span'); el.className = 'sp'; el.textContent = t; $('#spots').append(el); const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'); $('#wires').append(ln); return { el, ln, part, p, s, dy, out: {} }; });
function placeSpots(t) { const k = at(5.75, 6.0, t) * (1 - at(6.42, 6.52, t)), W = stage.size.w, H = stage.size.h; spots.forEach((s, i) => { const q = cl(0, 1, k * 1.8 - i * .16), vis = q > .01 && !(W < 760 && i > 3); s.el.style.visibility = vis ? 'visible' : 'hidden'; s.ln.style.display = vis ? '' : 'none'; if (!vis) return; const o = stage.project(s, s.out), L = Math.min(150, W * .12), w = s.el.offsetWidth, x = cl(w + 24, W - w - 24, o.x + s.s * L * q), y = o.y + s.dy * H; s.el.style.opacity = q; s.el.style.transform = `translate(${(s.s > 0 ? x + 10 : x - w - 10).toFixed(1)}px,${(y - 12).toFixed(1)}px)`; for (const [a, b] of [['x1', o.x], ['y1', o.y], ['x2', x], ['y2', y]]) s.ln.setAttribute(a, b.toFixed(1)); }); }

/* ---------- Quadro ---------- */
const caps = $$('#caps>*').map(el => ({ el, a: +el.dataset.a, b: +el.dataset.b, big: el.classList.contains('big'), v: -1 })); let ts = 0, stage, lastT = 0, lastA = -1, vals = {};
const put = (id, v) => { if (vals[id] !== v) { vals[id] = v; $(id).textContent = v; } }; const intro = { k: test || calm ? 1 : 0 };
function tick(dt, force, fixed) {
  if (playing) { const slow = playT > 13 ? .7 : 1; playT += dt / 4.3 * slow; if (playT >= 14.75) { playT = 14.75; play(false); } scrollTo(0, toY(playT)); }
  if (ig.on || ig.p > 0) { ig.p = cl(0, 1, ig.p + (ig.on ? dt / 1.15 : -dt / .5)); ign.style.setProperty('--p', ig.p); if (ig.p >= 1 && !ig.done) { ig.done = true; ig.on = false; score.hit(1); play(true); playT = Math.max(playT, 9.98); } if (ig.p === 0) ig.done = false; }
  const g = fixed ?? (playing ? playT : T()); ts = calm || force || playing ? g : ts + (g - ts) * (1 - Math.exp(-dt * 8)); if (Math.abs(g - ts) < 1e-4) ts = g; const t = ts; evaluate(t);
  // batida em cada corte que se cruza para a frente
  if (t > lastT && t - lastT < .6) for (const c of CUTS) if (lastT < c && t >= c) score.hit(ACT_T.includes(c) ? 1 : .55, !ACT_T.includes(c)); lastT = t;
  const fw = at(14.0, 14.5, t); if (fw > 0 && SETS[cfg.s]) { const L = SETS[cfg.s]; if (t > 14.1) for (const k in L) S[k] = L[k]; if (L.dawn === 0) S.tk = 0; }
  S.fade = Math.max(S.fade, cx.dip, 1 - intro.k); if (intro.k < 1) { S.w += (1 - intro.k) * 1.6; for (const k of ['l0', 'l1', 'l2', 'side', 'haze']) S[k] *= intro.k; S.fade = Math.max(cx.dip, 1 - at(0, .25, intro.k)); }
  if (!dr) { drag.yaw += user.vy; user.vy *= Math.exp(-dt * 4); if (Math.abs(user.vy) < .002) user.vy = 0; const b = Math.exp(-dt * 2 * (1 - fw)); drag.yaw *= b; drag.pitch *= b; drag.yaw += dt * 14 * cx.spin * fw; } user.yaw = drag.yaw; user.pitch = drag.pitch; user.doors = cx.doors * fw;
  // números vivos
  const run = t >= 10.1 && t < 12.95, u = cl(0, 1, (t - 10.12) / 2.45), kmh = 402 * Math.pow(u, .75), gear = Math.min(7, 1 + Math.floor(kmh / 402 * 6.99)); let rpm = 900, ev = 0;
  if (run) { rpm = 5400 + (kmh / 402 * 7 % 1) * 5500; ev = .85 * (1 - at(12.6, 12.92, t)); put('#kmh', fmt(kmh)); put('#gear', gear + 'ª'); } else if (t > 6.6 && t < 8.1) { rpm = lerp(1000, 11100, Math.pow(cl(0, 1, (t - 6.75) / .95), 1.3)) - at(7.75, 8.1, t) * 7000; ev = .55; put('#rpm', fmt(Math.round(rpm / 50) * 50)); } else if (t > 8.9 && t < 10.1) { rpm = 900 + 8200 * ig.p; ev = ig.p > .15 ? .6 : 0; }
  const act = ACT_T.reduce((a, v, i) => t >= v - .001 ? i : a, 0); score.set({ act, light: act >= 6 ? .85 : act === 3 ? S.heat * .5 : act === 5 ? .35 + .4 * u : act === 1 ? .3 : .15, wind: S.flow * .6 + (run ? kmh / 402 : 0), pulse: run ? .5 + .5 * u : t > 1.2 && t < 2.65 ? .25 : 0, rpm, engine: ev });
  if (act !== lastA) { lastA = act; put('#an', ACTS[act]); tb.forEach((b, i) => b.classList.toggle('on', i < act)); ixB.forEach((b, i) => b.classList.toggle('on', i === act)); }
  $('#tf').style.transform = `scaleX(${t / END})`; tl.setAttribute('aria-valuenow', Math.round(t / END * 100)); film.classList.toggle('free', t > 14.2); $('#bb').classList.toggle('off', t > 14.35);
  for (const c of caps) { let v = intro.k >= .98 ? at(c.a, c.a + (c.big ? .06 : .14), t) * (1 - at(c.b - (c.big ? .03 : .12), c.b, t)) : 0; if (c.a < 0) v = intro.k >= .98 ? 1 - at(.55, .95, t) : 0; if (Math.abs(v - c.v) > .002) { c.v = v; const s = c.el.style; s.opacity = v; s.visibility = v > .01 ? 'visible' : 'hidden'; s.transform = c.big ? `translateX(${(1 - v) * -24}px)` : `translateY(${(1 - v) * 16}px)`; } }
  const av = at(14.35, 14.7, t), A = $('#atl').style; A.opacity = av; A.visibility = av > .01 ? 'visible' : 'hidden'; A.transform = `translateY(${(1 - av) * 60}px)`;
  if (!stage) return; stage.frame(dt, force); placeSpots(t); if (!force) meter(performance.now());
}
const mt = { t: 0, n: 0, s: 0 }; function meter(n) { const d = n - mt.t; mt.t = n; if (d > 400) return; mt.n++; mt.s += d; if (mt.s > 3000) { if (location.hash === '#fps') { const b = $('#fps') || document.body.appendChild(Object.assign(document.createElement('pre'), { id: 'fps', style: 'position:fixed;left:8px;top:64px;z-index:99;color:#0f0;font:12px monospace' })); b.textContent += `plano ${ts.toFixed(1)}  ${Math.round(mt.n / mt.s * 1000)} qps  escala ${stage.dpr().toFixed(2)}\n`; } mt.n = mt.s = 0; } }

async function boot() {
  try { history.scrollRestoration = 'manual'; } catch { } scrollTo(0, 0); paint(true); const lw = $('#lw'), pr = { v: 0 }, set = () => lw.style.fontStretch = 50 + pr.v * 100 + '%', to = gsap.quickTo(pr, 'v', { duration: .6, ease: 'power2', onUpdate: set });
  try { await Promise.all([document.fonts.load('800 80px Anybody'), document.fonts.load('500 20px Sans')]); } catch { }
  try { stage = await createStage(gl, TITLES, p => to(p)); } catch (e) { console.error(e); $('#lm').textContent = 'O 3D não abriu neste navegador. Confira se a aceleração de vídeo está ligada e recarregue a página.'; return; }
  addEventListener('resize', () => stage.resize());
  if (test) { $('#load').remove(); document.body.classList.remove('loading'); window.__v = { S, U, user, cfg, cx, stage, score, paint, at(t, n = 2) { for (let i = 0; i < n; i++) tick(.033, true, t); } }; return; }
  let prev = performance.now(), vis = true, last = 0; new IntersectionObserver(e => vis = e[0].isIntersecting).observe($('#set')); gsap.ticker.lagSmoothing(0);
  gsap.ticker.add(time => { lenis?.raf(time * 1000); const n = performance.now(), dt = Math.min(.05, (n - prev) / 1000); prev = n; if (vis) tick(dt); });
  gsap.timeline({ delay: calm ? 0 : .5 }).to('#lm', { autoAlpha: 0, duration: .3 }).to(lw, { opacity: 0, duration: calm ? 0 : .7, ease: 'power2.in' }).add(() => { $('#load').style.background = 'none'; }).to(intro, { k: 1, duration: calm ? 0 : 3.2, ease: 'power2.inOut' }).add(() => { $('#load').remove(); document.body.classList.remove('loading'); ready = true; if (!playing) lenis?.start(); }, '<1.4');
}
boot();
