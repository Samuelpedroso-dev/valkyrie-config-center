// Roteiro, interface e interação.
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import * as THREE from 'three';
import { createStage, S, user } from './stage.js';
import { U } from './materials.js';
import { createEngine } from './audio.js';

gsap.registerPlugin(SplitText);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const clamp = gsap.utils.clamp, lerp = (a, b, t) => a + (b - a) * t, fmt = n => Math.round(n).toLocaleString('pt-BR');

/* ---------- Dados ---------- */
const PAINTS = [['Obsidiana', '#08090b', .5, .28], ['Verde Podium', '#0c4a3a', .72, .3], ['Prata Lunar', '#b9bcc0', .85, .32], ['Lima Ácida', '#a4cf12', .3, .3], ['Vinho Noturno', '#3a0a12', .7, .28], ['Azul Abissal', '#0a2c6b', .78, .28], ['Laranja Sinal', '#e8480c', .35, .3], ['Branco Gelo', '#eceef0', .1, .34]];
const ACCENTS = [['Grafite', '#17191c'], ['Lima', '#b4dc1c'], ['Vermelho', '#d41a12'], ['Ouro', '#b98a35'], ['Branco', '#eceef0']];
const CALIPERS = [['Lima', '#c4e538'], ['Vermelho', '#d8170f'], ['Ouro', '#c79a3e'], ['Preto', '#1a1b1e']];
const FINISH = { Metálico: null, Sólido: [0, .42, 1], Acetinado: [.55, .42, .06] };
const TABS = {
  Desempenho: { pose: {}, spots: [
    { p: [-.5, .84, -2.05], o: [34, -76], t: 'Asa traseira ativa', d: 'Ajusta o ângulo acima de 220 km/h' }, { p: [-.1, 1.06, .1], o: [30, -92], t: 'Monocoque de carbono', d: 'Leve, rígido e feito para dois' },
    { p: [-.97, .37, -1.45], o: [-216, 10], t: 'V12 híbrido', d: '1.160 bhp combinados' }, { p: [-.95, .2, .1], o: [-40, 34], t: 'Túneis Venturi', d: 'O ar acelera por baixo do carro' }, { p: [-.97, .37, 1.31], o: [40, 4], t: 'Freios de cerâmica', d: 'Discos dianteiros de 420 mm' }] },
  Design: { pose: { yaw: 36, pitch: 7, w: -.7, ty: .02 }, spots: [
    { p: [0, .98, .62], o: [-90, -110], t: 'Cabine em gota', d: 'O menor volume que cabe duas pessoas' }, { p: [-.72, .62, 1.86], o: [70, -64], t: 'Faróis expostos', d: 'Mecânica à mostra atrás da lente' }, { p: [-.75, .62, -1.0], o: [-190, -84], t: 'Cintura vazada', d: 'O ar passa por dentro da lataria' }] },
  Segurança: { pose: { yaw: -40, pitch: 6, w: -.5 }, spots: [
    { p: [0, .95, -.95], o: [40, -96], t: 'Luz de freio elevada', d: 'Visível acima do motor' }, { p: [-.97, .37, -1.45], o: [40, 30], t: 'Discos traseiros', d: 'Carbono cerâmica com 385 mm' }, { p: [-.9, .55, .6], o: [70, -40], t: 'Controle Bosch', d: 'Tração e estabilidade eletrônicas' }] },
  Luxo: { pose: { yaw: 34, pitch: 12, w: 1.3, ty: .34, sy: -.02, door: 1 }, spots: [
    { p: [-.55, 1.62, .2], o: [-210, -20], t: 'Portas asa de gaivota', d: 'Abrem junto com o teto' }, { p: [-.24, .72, .1], o: [-210, 40], t: 'Bancos moldados', d: 'Formados na própria estrutura' }] },
  Multimídia: { pose: { yaw: 50, pitch: 27, w: .2, ty: .36, tz: .2, sy: -.055, door: 1 }, spots: [
    { p: [.23, .68, .56], o: [70, -80], t: 'Tela no volante', d: 'Faz o papel do painel' }, { p: [-.46, .7, .72], o: [-220, 10], t: 'Câmera lateral', d: 'Tela no lugar do retrovisor' }] },
};
const I = { seat: 'M7 4v9h8l2 7M7 13l-1 7M11 4H7', eng: 'M5 10h3l2-3h5v3h3l2 2v5h-3l-2 2H9l-2-3H5z', pow: 'M13 3 5 13.5h6L10.5 21 19 10h-6.5z', gear: 'M6 5v14M12 5v14M18 5v7H6', time: 'M12 8v5l3 2M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM10 2h4', top: 'M4 17a8 8 0 1 1 16 0M12 17l4-6', wt: 'M5 20h14l-2-11H7zM12 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' };
const FEATS = [['Lugares', 'seat', 2, '', 'pessoas', 3], ['Motor', 'eng', 6.5, '', 'litros, V12', 2], ['Potência', 'pow', 1160, '', 'bhp', 2], ['Câmbio', 'gear', 7, '', 'marchas', 4], ['0 a 97 km/h', 'time', 3, 'menos de ', 's', 4], ['Máxima estimada', 'top', 402, '', 'km/h', 4], ['Giro máximo', 'wt', 11100, '', 'rpm', 2]];

/* ---------- Roteiro: tempo em telas roladas ---------- */
const base = { ...S };
const HERO = { yaw: -90, pitch: 3.2, w: 6.75, h: 2.5, fit: 1, fov: 22, tx: 0, ty: .5, tz: 0, sx: .02, sy: -.05, roll: 0, ex: 0, exWheel: 0, up: 0, doorA: 0, doorB: 0, spin: 0, steer: 0, head: 0, tail: 0, env: .9, key: 1.2, l0: 3, l1: 2, l2: 1.4, l3: 1.4, lx: 0, side: 1.5, sideY: 1.25, tunnel: 0, speed: 0, flow: 0, streak: 0, refl: .13, shadow: .82, dark: 0, shake: 0, glass: .62 };
const KEYS = [
  [0, HERO], [.55, {}],
  [1.5, { yaw: -62, pitch: 7, w: 7.9, dark: 1, env: .34, key: 0, l0: 4, l1: 2.6, l2: 0, l3: 1.2, side: .9, refl: .32, shadow: 0, spin: .5, sx: -.01, sy: -.12, flow: 0 }],
  [2.1, { flow: 1, spin: 1 }],
  [3.0, { yaw: -128, pitch: 13, w: 7.6, lx: 1.2 }],
  [3.9, { yaw: -140, pitch: 12, flow: 0, spin: 0, dark: 0, env: 1, key: 1.6, l0: 3.2, l1: 2.6, l2: 1.4, l3: 1.4, side: 1.4, refl: .1, shadow: .8, w: 7.6, h: 3.1, ty: .85, lx: 0, sx: .1, sy: .02 }],
  [4.6, { ex: 1, exWheel: 1, yaw: -148, pitch: 11, w: 8.6, h: 3.5, ty: 1.12, sx: .13 }],
  [5.3, { yaw: -166 }],
  [6.1, { yaw: -204, pitch: 26, w: 5.9, h: 2.4, ty: .62, tz: -1.0, up: 1, env: 1.5, key: 2.4, sx: .045, sy: -.05 }],
  [6.9, { yaw: -216 }],
  [7.8, { ex: 0, exWheel: 0, up: 0, yaw: -318, pitch: 13, w: 6.2, h: 2.7, ty: .82, tz: 0, dark: 1, env: .62, key: .5, l0: 5, l1: 5, l2: 3, l3: 2, side: 1.6, refl: .3, shadow: 0, doorA: 0, doorB: 0, sx: .13 }],
  [8.3, { doorA: 1, doorB: 1, yaw: -324, ty: .95 }],
  [9.1, { fit: 0, dist: .98, fov: 58, yaw: -180, pitch: 17, tx: .2, ty: .62, tz: .98, sx: .04, sy: 0, env: 1.25, key: 1, l0: 1.6, l1: 1.6, l2: .5, glass: .2, h: 1.2 }],
  [9.9, { yaw: -172, pitch: 14, dist: .9 }],
  [10.7, { fit: 1, dist: 3, fov: 30, yaw: -402, pitch: 3.5, w: 5.8, h: 1.9, tx: 0, ty: .52, tz: .1, doorA: 0, doorB: 0, env: .34, key: 0, l0: 1.6, l1: 1.6, l2: 0, l3: 1, side: .9, glass: .7, tunnel: 0, head: 1, tail: 1, refl: .7, streak: 1, sx: .04, sy: .03 }],
  [11.3, { tunnel: 4, speed: .45, yaw: -400 }],
  [12.3, { tunnel: 6.5, speed: 1, shake: 1, yaw: -418, pitch: 2.6, w: 6.6, fov: 44, roll: -1.6 }],
  [12.7, { yaw: -452, pitch: 5 }],
  [13.5, { ...HERO, yaw: -405, pitch: 9, w: 8.8, h: 2.6, sx: -.035, sy: .09, dark: 0, l3: 1.1 }],
  [14.2, {}],
];
{ let acc = {}; for (const k of KEYS) k[1] = acc = { ...acc, ...k[1] }; for (const k in HERO) for (const x of KEYS) if (!(k in x[1])) x[1][k] = HERO[k]; for (const x of KEYS) if (!('dist' in x[1])) x[1].dist = 3; }
const END = KEYS.at(-1)[0];
const eio = t => t * t * (3 - 2 * t);
function evaluate(t) { let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++; const [a, A] = KEYS[i], [b, B] = KEYS[i + 1], q = eio(clamp(0, 1, (t - a) / (b - a))); for (const k in A) S[k] = lerp(A[k], B[k], q); }
// [entra, sai, elemento, capítulo]
const SCENES = [['.s0', -1, .42], ['.s1', 1.35, 3.1], ['.s2', 4.0, 5.35], ['.s2b', 5.85, 7.0], ['.s3', 7.6, 8.45], ['.s3b', 8.9, 10.0], ['.s4', 10.55, 12.75], ['.s5', 13.25, 99]];
const CH = [0, 2.15, 4.75, 8.2, 11.4, 14.2], CHB = [0, 1, 3.5, 7.35, 10.25, 13, 14.2];

/* ---------- Rótulos ---------- */
const spots = []; let tab = 'Desempenho';
function addSpot(def, group) { const el = document.createElement('div'); el.className = 'spot'; el.innerHTML = `<i class="dot"></i><div class="tag"><b></b><span></span></div>`; el.querySelector('b').textContent = def.t; el.querySelector('span').textContent = def.d || ''; if (!def.d) el.querySelector('span').remove(); const tg = el.querySelector('.tag'); tg.style.left = def.o[0] + 'px'; tg.style.top = def.o[1] + 'px'; $('#spots').append(el);
  const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'); $('#wires').append(ln); const s = { ...def, el, tg, ln, group, v: 0, on: false, out: {} }; gsap.set(tg, { autoAlpha: 0 }); spots.push(s); return s; }
for (const k in TABS) TABS[k].spots.forEach(s => addSpot(s, 't:' + k));
[{ part: 'shell_41', p: [-.35, 1.0, -.6], o: [-230, -34], t: 'Teto e tomada de ar' }, { part: 'shell_2', p: [.8, .7, 1.3], o: [-120, -84], t: 'Carenagem', d: 'Pele fina de carbono' }, { part: 'engine', p: [-.35, .75, -1.1], o: [60, -20], t: 'V12 Cosworth' }, { part: 'cabin', p: [.5, .5, .5], o: [-240, -10], t: 'Célula do cockpit' }, { part: 'wheel_B_R', p: [-.95, .36, -1.45], o: [46, 26], t: 'Rodas de magnésio', d: '21 polegadas atrás' }].forEach(s => addSpot(s, 'ex'));
[{ p: [.23, .66, .6], o: [60, -100], t: 'Volante removível', d: 'Tela central e comandos' }, { p: [-.45, .72, .72], o: [-40, 40], t: 'Câmera direita', d: 'Sem espelho do lado de fora' }].forEach(s => addSpot(s, 'cab'));

/* ---------- Interface montada por dados ---------- */
$('#tabs').innerHTML = Object.keys(TABS).map((k, i) => `<button role="tab" aria-selected="${!i}" data-t="${k}">${k}</button>`).join('');
$('#track').innerHTML = FEATS.map(([h, ic, n, pre, u, go]) => `<button class="ft" data-go="${go}"><span class="h">${h}<svg viewBox="0 0 24 24"><path d="${I[ic]}"/></svg></span><span>${pre ? `<em style="margin:0 5px 0 0">${pre}</em>` : ''}<b data-n="${n}">0</b><em>${u}</em></span></button>`).join('');
const swHTML = (list, sel, k) => list.map(([n, c], i) => `<button type="button" role="radio" aria-checked="${i === sel}" aria-label="${n}" title="${n}" data-${k}="${i}" style="--c:${c}"><i></i></button>`).join('');
$('#sw0').innerHTML = swHTML(PAINTS.slice(0, 5), 0, 'paint');
$('#cfg').innerHTML = `<fieldset><legend>Pintura<b id="c-p">Obsidiana</b></legend><div class="sw" role="radiogroup">${swHTML(PAINTS, 0, 'paint')}</div></fieldset>
<fieldset><legend>Acabamento</legend><div class="seg" role="radiogroup">${Object.keys(FINISH).map((f, i) => `<button type="button" role="radio" aria-checked="${!i}" data-fin="${f}">${f}</button>`).join('')}</div></fieldset>
<fieldset class="hf"><legend>Detalhes<b id="c-a">Grafite</b></legend><div class="sw" role="radiogroup">${swHTML(ACCENTS, 0, 'acc')}</div></fieldset>
<fieldset class="hf"><legend>Pinças<b id="c-c">Lima</b></legend><div class="sw" role="radiogroup">${swHTML(CALIPERS, 0, 'cal')}</div></fieldset>
<fieldset><legend>Ambiente</legend><div class="seg" role="radiogroup"><button type="button" role="radio" aria-checked="true" data-env="0">Estúdio</button><button type="button" role="radio" aria-checked="false" data-env="1">Noite</button></div></fieldset>
<div class="seg"><button type="button" aria-pressed="false" data-tg="doors">Portas</button><button type="button" aria-pressed="false" data-tg="head">Faróis</button><button type="button" aria-pressed="false" data-tg="auto">Girar</button></div>`;

/* ---------- Configuração escolhida, guardada só neste navegador ---------- */
const cfg = { paint: 0, fin: 'Metálico', acc: 0, cal: 0 }; try { const o = JSON.parse(localStorage.getItem('valk-cfg') || '{}'); if (PAINTS[o.paint]) cfg.paint = o.paint; if (o.fin in FINISH) cfg.fin = o.fin; if (ACCENTS[o.acc]) cfg.acc = o.acc; if (CALIPERS[o.cal]) cfg.cal = o.cal; } catch { }
const pick = (sel, at, v) => $$(`[data-${sel}]`).forEach(b => b.setAttribute(at, String(b.dataset[sel] === String(v))));
const summary = () => `${PAINTS[cfg.paint][0]}, ${cfg.fin.toLowerCase()}, detalhes em ${ACCENTS[cfg.acc][0].toLowerCase()} e pinças em ${CALIPERS[cfg.cal][0].toLowerCase()}`;
let sweepTw;
function applyCfg(instant) {
  const [n, c, m, r] = PAINTS[cfg.paint], f = FINISH[cfg.fin], pr = f || [m, r, 1];
  pick('paint', 'aria-checked', cfg.paint); pick('acc', 'aria-checked', cfg.acc); pick('cal', 'aria-checked', cfg.cal); pick('fin', 'aria-checked', cfg.fin);
  $('#pname').textContent = $('#c-p').textContent = n; $('#c-a').textContent = ACCENTS[cfg.acc][0]; $('#c-c').textContent = CALIPERS[cfg.cal][0]; $('#sum').textContent = summary();
  const k = new THREE.Color(CALIPERS[cfg.cal][1]); gsap.to(U.uCaliper.value, { r: k.r, g: k.g, b: k.b, duration: instant ? 0 : .7 });
  // a cor nova varre o carro da frente para trás
  sweepTw?.progress(1); U.uPaintA.value.copy(U.uPaintB.value); U.uPropA.value.copy(U.uPropB.value); U.uAccA.value.copy(U.uAccB.value);
  U.uPaintB.value.set(c); U.uPropB.value.set(...pr); U.uAccB.value.set(ACCENTS[cfg.acc][1]);
  if (instant || calm) { U.uSweep.value = -3; return; }
  U.uSweepOn.value = 1; sweepTw = gsap.fromTo(U.uSweep, { value: 2.5 }, { value: -2.6, duration: 1.5, ease: 'power2.inOut', onComplete() { U.uSweepOn.value = 0; } });
  try { localStorage.setItem('valk-cfg', JSON.stringify(cfg)); } catch { }
}
document.addEventListener('click', e => { const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
  if (d.paint) cfg.paint = +d.paint, applyCfg(); else if (d.acc) cfg.acc = +d.acc, applyCfg(); else if (d.cal) cfg.cal = +d.cal, applyCfg(); else if (d.fin) cfg.fin = d.fin, applyCfg();
  else if (d.env) { pick('env', 'aria-checked', d.env); gsap.to(cx, { night: +d.env, duration: calm ? 0 : 1.6, ease: 'power2.inOut' }); }
  else if (d.tg) { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); gsap.to(cx, { [d.tg]: +on, duration: calm ? 0 : d.tg === 'doors' ? 1.8 : .5, ease: 'power3.inOut' }); }
  else if (d.t) setTab(d.t); else if (d.go) { e.preventDefault(); go(+d.go); } });

/* ---------- Abas do início ---------- */
const pose = { yaw: 0, pitch: 0, w: 0, ty: 0, sy: 0, tz: 0, door: 0 }, cx = { night: 0, doors: 0, head: 0, auto: 0 }, drag = { yaw: 0, pitch: 0 }, intro = { light: 0, sweep: -5, env: 0, cam: 1, ready: false };
function setTab(k) { tab = k; $$('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === k)); gsap.to(pose, { yaw: 0, pitch: 0, w: 0, ty: 0, sy: 0, tz: 0, door: 0, ...TABS[k].pose, duration: calm ? 0 : 1.7, ease: 'power3.inOut', overwrite: true }); gsap.to(drag, { yaw: 0, pitch: 0, duration: 1 }); spotHold = performance.now() + (calm ? 0 : 1150); }
let spotHold = Infinity;

/* ---------- Carregamento ---------- */
const load = { v: 0, shown: 0 }; const loadTw = gsap.quickTo(load, 'shown', { duration: .5, onUpdate() { if (!$('#l-n')) return; $('#l-n').textContent = Math.round(load.shown); $('#l-b').style.transform = `scaleX(${load.shown / 100})`; } });
let stage; const engine = createEngine(); let sound = false;
const lenis = calm ? null : new Lenis({ lerp: .085, wheelMultiplier: .9, autoRaf: false }); lenis?.stop();
const story = $('#story'), T = () => clamp(0, END, (scrollY / Math.max(1, story.offsetHeight - innerHeight)) * END);
function go(i) { closeMenu(); const y = CH[i] / END * (story.offsetHeight - innerHeight); lenis ? lenis.scrollTo(y, { duration: 2.2, easing: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, force: true }) : scrollTo(0, y); }

/* ---------- Entradas e saídas de texto ---------- */
const scn = SCENES.map(([sel, a, b]) => ({ el: $(sel), a, b, on: false }));
function buildScenes() {
  for (const s of scn.slice(1)) {
    const h = s.el.querySelectorAll('[data-split]'), f = s.el.querySelectorAll('[data-fade]'); const sp = new SplitText(h, { type: 'lines,chars', mask: 'lines', linesClass: 'ln', aria: 'auto' });
    s.tl = gsap.timeline({ paused: true, defaults: { ease: 'power4.out' } }).set(s.el, { visibility: 'visible' }).fromTo(sp.chars, { yPercent: 115, rotate: 7 }, { yPercent: 0, rotate: 0, duration: .95, stagger: .014 }, 0).fromTo(f, { y: 34, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8, stagger: .09 }, .2);
    s.el.querySelectorAll('[data-n]').forEach(n => s.tl.fromTo({ v: 0 }, { v: 0 }, { v: +n.dataset.n, duration: 1.5, ease: 'expo.out', onUpdate() { n.textContent = fmt(this.targets()[0].v); } }, .2));
  }
  const h = scn[0], sp = new SplitText('.ttl h1', { type: 'chars' });
  h.tl = gsap.timeline({ paused: true, defaults: { ease: 'power4.out' } }).set(h.el, { visibility: 'visible' }).fromTo(sp.chars, { yPercent: 110 }, { yPercent: 0, duration: 1, stagger: .03 }, 0).fromTo('.ttl p', { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8 }, .35)
    .fromTo('#tabs button', { x: -60, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .8, stagger: .06, clearProps: 'transform' }, .25).fromTo('.power', { x: 60, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .9 }, .3)
    .fromTo('.lh>*', { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .7, stagger: .1 }, .4).fromTo('.ft,.arr', { y: 90, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .9, stagger: .06 }, .45);
  $$('.ft b').forEach((n, i) => { const v = +n.dataset.n, dec = v % 1 ? 1 : 0; h.tl.fromTo({ v: 0 }, { v: 0 }, { v, duration: 1.6, ease: 'expo.out', onUpdate() { n.textContent = this.targets()[0].v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec }); } }, .6 + i * .06); });
}
function sceneState(t) { for (const s of scn) { const on = t >= s.a && t < s.b && intro.ready; if (on !== s.on) { s.on = on; if (on) { s.el.inert = false; s.tl.timeScale(1).play(); } else { s.el.inert = true; s.tl.timeScale(2.6).reverse(); } if (calm) s.tl.progress(on ? 1 : 0); } } }

/* ---------- Conta giros ---------- */
const tach = $('#tach'); { let h = ''; for (let i = 0; i <= 55; i++) { const a = (-225 + i / 55 * 270) * Math.PI / 180, big = i % 5 === 0, r = big ? 88 : 95; h += `<line x1="${120 + Math.cos(a) * r}" y1="${120 + Math.sin(a) * r}" x2="${120 + Math.cos(a) * 106}" y2="${120 + Math.sin(a) * 106}" stroke-width="${big ? 3 : 1.6}"/>`; } tach.innerHTML = h; }
const ticks = [...tach.children], rev = { rpm: 0, on: false }; let lastTick = -1;
const holdB = $('#hold'), press = on => { rev.on = on; holdB.classList.toggle('on', on); if (on) { engine.start(); setSound(true); } };
holdB.addEventListener('pointerdown', e => { holdB.setPointerCapture(e.pointerId); press(true); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(k => holdB.addEventListener(k, () => press(false)));
holdB.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(true); } }); holdB.addEventListener('keyup', () => press(false)); holdB.addEventListener('contextmenu', e => e.preventDefault()); holdB.addEventListener('blur', () => press(false));
function setSound(v) { sound = v; $('#snd').setAttribute('aria-pressed', v); if (v) engine.start(); } $('#snd').onclick = () => setSound(!sound);

/* ---------- Menu ---------- */
let menuOn = false; const mtl = gsap.timeline({ paused: true }).set('#menu', { visibility: 'visible' }).fromTo('#menu', { clipPath: 'circle(0% at calc(100% - 60px) 38px)' }, { clipPath: 'circle(150% at calc(100% - 60px) 38px)', duration: .9, ease: 'power3.inOut' }).fromTo('#menu span', { yPercent: 110 }, { yPercent: 0, duration: .7, stagger: .05, ease: 'power4.out' }, .35);
function menu(v) { menuOn = v; $('#mn').setAttribute('aria-expanded', v); $('#mn').setAttribute('aria-label', v ? 'Fechar menu' : 'Abrir menu'); $('#menu').setAttribute('aria-hidden', !v); $('#menu').inert = !v; calm ? mtl.progress(+v) : v ? mtl.timeScale(1).play() : mtl.timeScale(1.7).reverse(); } function closeMenu() { if (menuOn) menu(false); } $('#menu').inert = true; $('#mn').onclick = () => menu(!menuOn); addEventListener('keydown', e => e.key === 'Escape' && closeMenu());

/* ---------- Arrastar, cursor, cartões ---------- */
const gl = $('#gl'); let dr = null;
gl.addEventListener('pointerdown', e => { dr = { x: e.clientX, y: e.clientY }; user.vy = user.vp = 0; gl.setPointerCapture(e.pointerId); gl.classList.add('g'); });
gl.addEventListener('pointermove', e => { if (!dr) return; const k = 190 / innerWidth * (S.fit < .5 ? .35 : 1.5); user.vy = -(e.clientX - dr.x) * k; user.vp = e.pointerType === 'touch' ? 0 : (e.clientY - dr.y) * k * .5; drag.yaw += user.vy; drag.pitch = clamp(-8, 34, drag.pitch + user.vp); dr = { x: e.clientX, y: e.clientY }; });
['pointerup', 'pointercancel'].forEach(k => gl.addEventListener(k, () => { dr = null; gl.classList.remove('g'); }));
if (fine && !calm) { const c = $('#cur'), x = gsap.quickTo(c, 'x', { duration: .45, ease: 'power3' }), y = gsap.quickTo(c, 'y', { duration: .45, ease: 'power3' }); let seen = 0;
  addEventListener('pointermove', e => { x(e.clientX + 4); y(e.clientY + 62); }); const show = v => gsap.to(c, { scale: v ? 1 : 0, opacity: v ? 1 : 0, duration: .4, ease: v ? 'back.out(1.7)' : 'power2.in' });
  gl.addEventListener('pointerenter', () => { if (seen < 2 && intro.ready && (S.fit > .5)) show(true); }); gl.addEventListener('pointerleave', () => show(false)); gl.addEventListener('pointerdown', () => { seen++; show(false); });
  $$('.ic,.cta,#hold').forEach(b => { const bx = gsap.quickTo(b, 'x', { duration: .5, ease: 'power3' }), by = gsap.quickTo(b, 'y', { duration: .5, ease: 'power3' }); b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); bx((e.clientX - r.x - r.width / 2) * .22); by((e.clientY - r.y - r.height / 2) * .28); }); b.addEventListener('pointerleave', () => { bx(0); by(0); }); }); }
$$('.ft').forEach(f => f.addEventListener('pointerenter', e => { const r = f.getBoundingClientRect(); f.style.setProperty('--mx', e.clientX - r.x + 'px'); f.style.setProperty('--my', e.clientY - r.y + 'px'); }));
const track = $('#track'); $('#fn').onclick = () => track.scrollBy({ left: 380, behavior: calm ? 'auto' : 'smooth' }); $('#fp').onclick = () => track.scrollBy({ left: -380, behavior: calm ? 'auto' : 'smooth' });
$('#copy').onclick = async () => { const s = $('#copy span'); try { await navigator.clipboard.writeText('Meu Valkyrie. ' + summary() + '.'); s.textContent = 'Copiado'; } catch { s.textContent = 'Não deu para copiar'; } setTimeout(() => s.textContent = 'Copiar minha configuração', 1800); };

/* ---------- Laço principal ---------- */
const cL = new THREE.Color('#f3f3f2'), cD = new THREE.Color('#08090b'), cc = new THREE.Color(), html = document.documentElement; let ts = 0, navI = -1, lastBg = '', frozen = null;
const pill = $('#nav .pill'), navB = $$('#nav button'), railL = $$('#rail li'), gears = $$('.gears span'), kmh = $('#kmh'); let lastK = -1, lastG = -1;
function tick(dt, force) {
  const target = frozen ?? T(); ts = calm || force ? target : ts + (target - ts) * (1 - Math.exp(-dt * 9)); if (Math.abs(target - ts) < 1e-4) ts = target;
  const t = ts; evaluate(t);
  // pesos do início e do estúdio final
  const hw = 1 - eio(clamp(0, 1, (t - .3) / .7)), fw = eio(clamp(0, 1, (t - 12.9) / .6)), mid = 1 - Math.max(hw, fw);
  S.env *= lerp(1, intro.env, hw); for (const k of ['l0', 'l1', 'l2', 'l3', 'side']) S[k] *= lerp(1, intro.light, hw); S.key *= lerp(1, intro.env, hw); S.lx += intro.sweep * hw; S.yaw += (intro.cam * 46) * hw; S.pitch += intro.cam * 7 * hw; S.w -= intro.cam * 2.1 * hw; S.dark = Math.max(S.dark, (1 - intro.env) * hw); S.shadow *= lerp(1, intro.env, hw);
  const nn = cx.night * fw; if (nn) { S.dark = Math.max(S.dark, nn); S.env = lerp(S.env, .14, nn); S.key *= 1 - nn; S.side = lerp(S.side, .5, nn); S.refl = lerp(S.refl, .5, nn); S.shadow *= 1 - nn; S.l3 *= 1 - nn; }
  if (innerWidth < 760) { S.sy += mid * .09 - fw * .2; S.up *= 2.2; if (S.fit < 1) S.fov += 14 * (1 - S.fit); }
  S.w += pose.w * hw; S.ty += pose.ty * hw; S.tz += pose.tz * hw; S.sy += pose.sy * hw;
  // inércia do arraste. No meio da história a câmera volta sozinha ao roteiro
  if (!dr) { drag.yaw += user.vy; user.vy *= Math.exp(-dt * 4); if (Math.abs(user.vy) < .002) user.vy = 0; const back = Math.exp(-dt * 1.4 * mid); drag.yaw *= back; drag.pitch *= back; if (mid > .5 && S.fit < .5) drag.yaw = clamp(-50, 50, drag.yaw); if (cx.auto && fw > .5) drag.yaw += dt * 16 * cx.auto; }
  user.yaw = drag.yaw + pose.yaw * hw; user.pitch = drag.pitch + pose.pitch * hw; user.doors = Math.max(pose.door * hw, cx.doors * fw); user.head = cx.head * fw;
  // motor
  const spd = S.speed * eio(clamp(0, 1, (t - 10.7) / 1.4)), k = clamp(0, 402, 402 * Math.pow(clamp(0, 1, (t - 10.75) / 1.6), .72)), run = t > 10.6 && t < 12.95, g = Math.min(6, Math.floor(k / 402 * 6.999)), inEng = t > 5.7 && t < 7.1;
  const want = rev.on ? 11100 : inEng ? 1050 : 0; rev.rpm += (want - rev.rpm) * (1 - Math.exp(-dt * (rev.on ? 2.6 : 3.4))); if (rev.on && rev.rpm > 10850) rev.rpm = 10500 + Math.random() * 500;
  const rr = run ? 5200 + ((k / 402 * 7) % 1) * 5800 : rev.rpm; engine.set(Math.max(700, rr), sound && !document.hidden ? (run ? .75 : (rev.on || rev.rpm > 1200) ? 1 : inEng ? .35 : 0) : 0);
  U.uHeat.value = inEng ? clamp(0, 1, (rev.rpm - 3000) / 7500) : 0; if (inEng) S.shake = Math.max(S.shake, (rev.rpm / 11100) ** 2 * .55 * (rev.rpm > 2500));
  const n = Math.round(rev.rpm / 11100 * 55); if (n !== lastTick && inEng) { ticks.forEach((l, i) => { l.style.stroke = i <= n ? (i > 49 ? '#ff4a26' : 'var(--ink)') : 'var(--line)'; }); $('#rpm').textContent = fmt(rev.rpm / 50 | 0) === '0' ? '0' : fmt(Math.round(rev.rpm / 50) * 50); lastTick = n; } if (inEng) holdB.style.setProperty('--p', clamp(0, 1, (rev.rpm - 1050) / 9600));
  if (Math.round(k) !== lastK) { lastK = Math.round(k); kmh.textContent = lastK; } if (g !== lastG) { lastG = g; gears.forEach((e, i) => e.classList.toggle('on', i === g)); }
  // fundo e tipografia atrás do carro
  const dk = S.dark; cc.copy(cL).lerp(cD, dk); const bg = '#' + cc.getHexString(); if (bg !== lastBg) { lastBg = bg; html.style.setProperty('--bg', bg); $('.halo').style.opacity = 1 - dk; $('#vig').style.opacity = dk; document.body.classList.toggle('dark', dk > .5); }
  const gh = (sel, a, b, dx) => { const q = clamp(0, 1, (t - a) / .5) * clamp(0, 1, (b - t) / .4), e = $(sel); e.style.opacity = q; if (q > 0) e.style.transform = `translate3d(${(t - (a + b) / 2) * dx}vw,0,0)`; }; gh('.g1', 1.25, 3.3, -9); gh('.g2', 5.75, 7.2, -5); gh('.g4', 10.8, 12.95, 0);
  sceneState(t);
  // navegação
  let ci = 0; for (let i = 0; i < 6; i++) { const p = clamp(0, 1, (t - CHB[i]) / (CHB[i + 1] - CHB[i])); railL[i].style.setProperty('--p', p); if (t >= CHB[i] - .001) ci = i; } if (ci !== navI) { navI = ci; navB.forEach((b, i) => b.classList.toggle('on', i === ci)); movePill(); }
  if (!stage) return; const drew = stage.frame(dt, force); placeSpots(t, dt, force); return drew;
}
function movePill(now) { const b = navB[Math.max(0, navI)]; if (!b.offsetWidth) return; gsap.to(pill, { x: b.offsetLeft, width: b.offsetWidth, duration: now || calm ? 0 : .7, ease: 'elastic.out(1,.85)', overwrite: true }); }
function placeSpots(t, dt, force) {
  const W = stage.size.w, H = stage.size.h, small = W < 760, now = performance.now();
  const act = !intro.ready ? '' : t < .32 && (now > spotHold || force) ? 't:' + tab : t > 4.35 && t < 5.3 ? 'ex' : t > 9.0 && t < 9.95 ? 'cab' : '';
  let shown = 0;
  for (const s of spots) {
    const on = s.group === act && !(small && ++shown > 2); if (on !== s.on) { s.on = on; gsap.to(s.tg, { autoAlpha: +on, scale: on ? 1 : .86, y: on ? 0 : 14, duration: calm ? 0 : on ? .6 : .25, ease: on ? 'back.out(1.6)' : 'power2.in', delay: on ? spots.filter(q => q.group === s.group).indexOf(s) * .07 : 0, overwrite: true }); gsap.to(s, { v: +on, duration: on ? .5 : .25, overwrite: 'auto' }); }
    const vis = on || s.v > .01; s.el.style.visibility = vis ? 'visible' : 'hidden'; s.ln.style.display = vis ? '' : 'none'; if (!vis) continue;
    const o = stage.project(s, s.out), x = o.x, y = o.y; s.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; s.el.querySelector('.dot').style.transform = `scale(${s.v})`;
    const tw = s.tg.offsetWidth, th = s.tg.offsetHeight, ox = small ? s.o[0] * .5 : s.o[0], left = clamp(small ? 10 : 188, W - tw - 14, x + ox) - x, top = clamp(82, H - th - (t < 1 ? 205 : 14), y + s.o[1]) - y; s.tg.style.left = left + 'px'; s.tg.style.top = top + 'px';
    const ex = clamp(x + left, x + left + tw, x), ey = clamp(y + top, y + top + th, y); s.ln.setAttribute('x1', x); s.ln.setAttribute('y1', y); s.ln.setAttribute('x2', lerp(x, ex, s.v)); s.ln.setAttribute('y2', lerp(y, ey, s.v));
  }
}

/* ---------- Abertura ---------- */
function reveal() {
  document.body.classList.remove('loading'); movePill(true);
  const done = () => { intro.ready = true; spotHold = performance.now() + 900; lenis?.start(); };
  if (calm) { Object.assign(intro, { light: 1, env: 1, sweep: 0, cam: 0 }); $('#loader').remove(); gsap.set('#top', { autoAlpha: 1 }); return done(); }
  gsap.timeline().to('#l-n', { yPercent: -110, duration: .8, ease: 'power3.in' }).to('.l-top,.l-bar', { autoAlpha: 0, duration: .4 }, '<.2').to('#loader', { backgroundColor: 'rgba(8,9,11,0)', duration: .5 }, '>').set('#loader', { display: 'none' })
    .fromTo(intro, { light: 0, sweep: -5 }, { light: 1.25, sweep: 2.4, duration: 2.1, ease: 'power2.inOut' }, '<').to(intro, { env: 1, light: 1, sweep: 0, duration: 1.3, ease: 'power2.inOut' }, '>-.25').to(intro, { cam: 0, duration: 3, ease: 'power3.inOut' }, .9).add(done, '>-.75').fromTo('#top>*', { y: -70, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .9, stagger: .08, ease: 'power4.out', clearProps: 'transform' }, '>-.4');
}
// diagnóstico discreto no console, a cada 4 segundos de animação
const mt = { t: 0, n: 0, sum: 0, logs: 0 }; function meter(n) { const d = n - mt.t; mt.t = n; if (d > 400 || mt.logs > 14) return; mt.n++; mt.sum += d; if (mt.sum > 4000) { const m = `[valkyrie] cena ${ts.toFixed(1)}, ${Math.round(mt.n / mt.sum * 1000)} fps, escala ${stage.renderer.getPixelRatio().toFixed(2)}, ${stage.gpu}`; console.info(m); if (location.hash === '#fps') { let b = $('#fps') || document.body.appendChild(Object.assign(document.createElement('pre'), { id: 'fps', style: 'position:fixed;left:8px;bottom:8px;z-index:99;background:#000;color:#0f0;font:12px monospace;padding:6px' })); b.textContent += m + '\n'; } mt.n = mt.sum = 0; mt.logs++; } }
async function boot() {
  try { history.scrollRestoration = 'manual'; } catch { } scrollTo(0, 0);
  gsap.set('#top>*', { autoAlpha: calm ? 1 : 0 }); await document.fonts.ready.catch(() => { });
  buildScenes(); applyCfg(true); scn.forEach(s => s.el.inert = true);
  try { stage = await createStage(gl, p => { loadTw(p * 100); }); }
  catch (e) { console.error(e); $('#l-msg').textContent = 'O 3D não abriu neste navegador. Confira se a aceleração de vídeo está ligada e recarregue a página.'; return; }
  document.documentElement.classList.toggle('lite', stage.weak);
  addEventListener('resize', () => { stage.resize(); movePill(true); }); let vis = true; new IntersectionObserver(e => vis = e[0].isIntersecting).observe($('#stage'));
  if (new URLSearchParams(location.search).has('teste')) { window.__v = { setPose: p => { gsap.killTweensOf(pose); Object.assign(pose, p); }, S, U, user, intro, cx, cfg, stage, setTab, applyCfg, rev, at(t) { frozen = t; Object.assign(intro, { light: 1, env: 1, sweep: 0, cam: 0, ready: true }); $('#loader')?.remove(); document.body.classList.remove('loading'); gsap.set('#top>*', { autoAlpha: 1 }); for (let i = 0; i < 3; i++) { tick(.016, true); gsap.globalTimeline.getChildren(true, true, true); } scn.forEach(s => s.tl.progress(s.on ? 1 : 0)); tick(.016, true); } }; return; }
  let prev = performance.now(); gsap.ticker.lagSmoothing(0); gsap.ticker.add(time => { lenis?.raf(time * 1000); const n = performance.now(), dt = Math.min(.05, (n - prev) / 1000); prev = n; if (vis && tick(dt)) meter(n); else if (!vis) engine.set(700, 0); });
  setTimeout(reveal, calm ? 0 : 650);
}
boot();
