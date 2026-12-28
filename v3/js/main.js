import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { PLANOS, ONDA } from './corte.js'

gsap.registerPlugin(ScrollTrigger)
const $ = s => document.querySelector(s), M = document.body.dataset.midia, calmo = matchMedia('(prefers-reduced-motion:reduce)').matches
const FPS = 24, DUR = 30, fino = matchMedia('(pointer:fine)').matches, pequeno = innerWidth < 760
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

/* rolagem com inércia, no mesmo relógio do gsap */
const lenis = new Lenis({ lerp: .1, smoothWheel: !calmo })
lenis.on('scroll', ScrollTrigger.update)
gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0)

/* ------------------------------------------------ sala */
const fundo = $('#fundo')
if (calmo) { fundo.removeAttribute('autoplay'); fundo.pause() }
new IntersectionObserver(([e]) => { if (calmo) return; e.isIntersecting && !cinema.open ? fundo.play().catch(() => {}) : fundo.pause() }).observe($('#sala'))
if (!calmo) {
  gsap.from('.nome', { fontStretch: '50%', letterSpacing: '-.09em', duration: 1.9, ease: 'expo.out', delay: .15 })
  gsap.to('#fundo', { scale: 1.12, yPercent: 8, ease: 'none', scrollTrigger: { trigger: '#sala', start: 'top top', end: 'bottom top', scrub: true } })
}

/* ------------------------------------------------ cinema */
const cinema = $('#cinema'), filme = $('#filme'), barra = $('#barra'), tempo = $('#tempo')
filme.src = M + (pequeno ? 'filme-1280.mp4' : 'filme.mp4')
let ini = 0
PLANOS.forEach(p => { p.t = ini / FPS; ini += p.n })
const seg = PLANOS.map(p => { const i = document.createElement('i'); i.style.setProperty('--n', p.n); barra.append(i); return i })
let quieto
const acorda = () => { cinema.classList.remove('quieto'); clearTimeout(quieto); quieto = setTimeout(() => { if (!filme.paused) cinema.classList.add('quieto') }, 2200) }
function abre(t = 0, de) {
  fundo.pause(); previa.pause(); lenis.stop(); cinema.classList.remove('acabou'); cinema.showModal(); acorda()
  filme.preload = 'auto'; filme.muted = false; cinema.classList.remove('mudo')
  const vai = () => { try { filme.currentTime = t } catch {} filme.play().catch(() => cinema.classList.add('pausado')) }
  if (filme.readyState) vai(); else { filme.addEventListener('loadedmetadata', vai, { once: true }); filme.load(); filme.play().catch(() => {}) }
  if (!calmo && de) {
    const r = de.getBoundingClientRect(), i = [r.top, innerWidth - r.right, innerHeight - r.bottom, r.left]
    gsap.fromTo(cinema, { clipPath: `inset(${i.map(v => v + 'px').join(' ')})` }, { clipPath: 'inset(0px 0px 0px 0px)', duration: .9, ease: 'expo.inOut', clearProps: 'clipPath' })
  }
}
function fecha() { filme.pause(); if (document.fullscreenElement) document.exitFullscreen(); cinema.close() }
cinema.addEventListener('close', () => { filme.pause(); lenis.start(); if (!calmo && scrollY < innerHeight) fundo.play().catch(() => {}) })
const acoes = {
  tocar: () => filme.paused ? filme.play() : filme.pause(),
  som: () => { filme.muted = !filme.muted; cinema.classList.toggle('mudo', filme.muted) },
  cheia: () => document.fullscreenElement ? document.exitFullscreen() : (cinema.requestFullscreen?.() ?? filme.webkitEnterFullscreen?.()),
  fechar: b => { fecha(); if (b?.closest('#fim')) lenis.scrollTo('#passeio', { duration: 1.6 }) },
  rever: () => { cinema.classList.remove('acabou'); filme.currentTime = 0; filme.play() }
}
cinema.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) acoes[b.dataset.a](b); else if (e.target === filme) { fino ? acoes.tocar() : 0; acorda() } })
cinema.addEventListener('pointermove', acorda)
filme.addEventListener('play', () => { cinema.classList.remove('pausado', 'acabou'); acorda() })
filme.addEventListener('pause', () => cinema.classList.add('pausado'))
filme.addEventListener('ended', () => { cinema.classList.add('acabou'); cinema.classList.remove('quieto') })
const pinta = () => {
  const t = filme.currentTime
  seg.forEach((i, k) => i.style.setProperty('--p', clamp((t - PLANOS[k].t) / (PLANOS[k].n / FPS), 0, 1) * 100 + '%'))
  tempo.textContent = `0:${String(Math.floor(t)).padStart(2, '0')}`; barra.setAttribute('aria-valuenow', Math.round(t))
}
gsap.ticker.add(() => { if (cinema.open) pinta() })
const vaiPara = e => { const r = barra.getBoundingClientRect(); filme.currentTime = clamp((e.clientX - r.left) / r.width, 0, .999) * DUR; cinema.classList.remove('acabou'); acorda() }
barra.addEventListener('pointerdown', e => { barra.setPointerCapture(e.pointerId); vaiPara(e); barra.onpointermove = vaiPara })
barra.addEventListener('pointerup', () => { barra.onpointermove = null })
cinema.addEventListener('keydown', e => {
  const k = e.key
  if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); acoes.tocar() }
  else if (k === 'ArrowRight' || k === 'ArrowLeft') { filme.currentTime = clamp(filme.currentTime + (k === 'ArrowRight' ? 1 : -1), 0, DUR - .1); acorda() }
  else if (k === 'm') acoes.som(); else if (k === 'f') acoes.cheia()
})
$('#assistir').addEventListener('click', e => abre(0, e.currentTarget))

/* ------------------------------------------------ ilha de edição */
const trilho = $('#trilho'), clipes = $('#clipes'), agulha = $('#agulha'), previa = $('#previa'), onda = $('#onda'), rot = $('#plano')
const cl = PLANOS.map((p, k) => { const i = document.createElement('i'); i.style.setProperty('--n', p.n); if (p.id) i.style.backgroundImage = `url(${M}planos/${p.id}.webp)`; clipes.append(i); return i })
let alvo = 2.6, pos = 2.6, sobre = false, ativo = false, pronto = false, ultimo = -1
function desenhaOnda() {
  const r = onda.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2), c = onda.getContext('2d'); onda.width = r.width * d; onda.height = r.height * d
  const passo = 3 * d, n = Math.floor(onda.width / passo), h = onda.height / 2
  for (let k = 0; k < n; k++) { const v = ONDA[Math.floor(k / n * ONDA.length)] / 99, t = k / n * DUR; c.fillStyle = t < pos ? '#ff5a14' : '#5d5248'; c.fillRect(k * passo, h - Math.max(1, v * h), 2 * d, Math.max(2, v * h * 2)) }
}
const tc = t => { const f = Math.floor(t * FPS); return [Math.floor(f / FPS / 60), Math.floor(f / FPS) % 60, f % FPS].map(v => String(v).padStart(2, '0')).join(':') }
new IntersectionObserver(async ([e], o) => { // o corte leve só desce quando a seção chega perto
  if (!e.isIntersecting) return; o.disconnect()
  try { const b = await (await fetch(M + 'corte.mp4')).blob(); previa.src = URL.createObjectURL(b); previa.addEventListener('loadeddata', () => { pronto = true; ultimo = -1 }, { once: true }); previa.load() } catch {}
}, { rootMargin: '60%' }).observe($('#corte'))
new IntersectionObserver(([e]) => { ativo = e.isIntersecting }).observe($('#corte'))
const mira = e => { const r = trilho.getBoundingClientRect(); alvo = clamp((e.clientX - r.left) / r.width, 0, .9999) * DUR; sobre = true }
trilho.addEventListener('pointermove', mira); trilho.addEventListener('pointerleave', () => { sobre = false })
trilho.addEventListener('click', e => { mira(e); abre(alvo, $('#monitor')) })
$('#monitor').addEventListener('click', () => abre(pos, $('#monitor')))
trilho.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); alvo = clamp(alvo + (e.key === 'ArrowRight' ? .5 : -.5), 0, DUR - .1); sobre = true } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abre(alvo, $('#monitor')) } })
gsap.ticker.add((t, dt) => {
  if (!ativo || cinema.open) return
  if (!sobre && !calmo && pronto) alvo = (alvo + dt / 1000) % DUR // parado, o corte roda sozinho
  pos = sobre ? pos + (alvo - pos) * .35 : alvo
  const f = Math.floor(pos * FPS); if (f === ultimo) return; ultimo = f
  const w = trilho.clientWidth; agulha.style.transform = `translateX(${pos / DUR * w}px)`
  if (pronto && !previa.seeking) previa.currentTime = f / FPS + .001
  const k = PLANOS.findLastIndex(p => pos >= p.t); cl.forEach((i, j) => i.classList.toggle('on', j === k))
  rot.firstChild.textContent = PLANOS[k].nome; rot.lastChild.textContent = tc(pos); trilho.setAttribute('aria-valuenow', Math.round(pos)); trilho.setAttribute('aria-valuetext', PLANOS[k].nome)
  desenhaOnda()
})

/* ------------------------------------------------ sequências de imagem */
class Sequencia {
  constructor(tela, n, url, foco = [.5, .5]) { this.c = tela; this.x = tela.getContext('2d'); this.n = n; this.url = url; this.foco = foco; this.img = {}; this.f = 0; this.chave = ''; new ResizeObserver(() => { this.mede(); this.pinta(true) }).observe(tela) }
  mede() { const r = this.c.getBoundingClientRect(), d = Math.min(devicePixelRatio, 1.6); this.c.width = Math.round(r.width * d); this.c.height = Math.round(r.height * d) }
  async carrega(chave = '') { // primeiro um esqueleto, depois os quadros do meio
    this.chave = chave; if (!this.img[chave]) this.img[chave] = []
    const L = this.img[chave], ordem = []; for (const p of [12, 6, 3, 1]) for (let i = 0; i < this.n; i += p) if (!ordem.includes(i)) ordem.push(i)
    ordem.sort((a, b) => (a % 12 ? 1 : 0) - (b % 12 ? 1 : 0)); let k = 0
    const fio = async () => { while (k < ordem.length) { const i = ordem[k++]; if (L[i]) continue; const m = new Image(); m.src = this.url(i, chave); try { await m.decode(); L[i] = m; if (this.chave === chave && Math.abs(i - this.f) < 12) this.pinta(true) } catch {} } }
    await Promise.all(Array.from({ length: 6 }, fio))
  }
  perto(i, L) { for (let d = 0; d < this.n; d++) { if (L[i - d]) return L[i - d]; if (L[i + d]) return L[i + d] } }
  pinta(forca) {
    const i = Math.round(this.f), L = this.img[this.chave]; if (!L || (!forca && i === this.ant)) return; const m = this.perto(i, L); if (!m) return; this.ant = i
    const { width: W, height: H } = this.c, k = Math.max(W / m.naturalWidth, H / m.naturalHeight), w = m.naturalWidth * k, h = m.naturalHeight * k
    this.x.drawImage(m, (W - w) * this.foco[0], (H - h) * this.foco[1], w, h)
  }
}
const n3 = i => String(i).padStart(3, '0'), tam = pequeno ? 'p' : 'g'

/* passeio */
const NP = 144, passeio = new Sequencia($('#quadro'), NP, i => `${M}passeio/${tam}/${n3(i)}.webp`)
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); passeio.carrega() } }, { rootMargin: '150%' }).observe($('#passeio'))
const falas = [...document.querySelectorAll('.fala')].map(el => ({ el, h: el.querySelector('h2'), a: +el.dataset.a, b: +el.dataset.b, on: null }))
let pp = 0, ps = 0
ScrollTrigger.create({ trigger: '#passeio', start: 'top top', end: 'bottom bottom', onUpdate: s => { pp = s.progress } })
gsap.ticker.add(() => {
  if (Math.abs(pp - ps) < 1e-5 && falas[0].on !== null) return
  ps += (pp - ps) * (calmo ? 1 : .14); passeio.f = ps * (NP - 1); passeio.pinta()
  for (const f of falas) {
    const on = ps >= f.a - .001 && ps <= f.b; if (on === f.on) continue; f.on = on
    gsap.to(f.el, { autoAlpha: on ? 1 : 0, duration: calmo ? 0 : on ? .5 : .3, overwrite: true })
    if (on && !calmo) gsap.fromTo(f.h, { fontStretch: '60%' }, { fontStretch: '118%', duration: 1.1, ease: 'expo.out', overwrite: true })
  }
})

/* números esticam ao cruzar o meio da tela */
document.querySelectorAll('.n b').forEach(b => {
  const cabe = () => pequeno ? 128 : 150
  if (calmo) { b.style.setProperty('--w', 100); return }
  gsap.fromTo(b, { '--w': 50 }, { '--w': cabe(), ease: 'sine.inOut', scrollTrigger: { trigger: b.parentNode, start: 'top 96%', end: 'center 46%', scrub: .5 } })
})

/* giro */
const NG = 72, volta = $('#volta'), giro = new Sequencia(volta, NG, (i, c) => `${M}giro/${c}/${tam}${n3(i)}.webp`, [.5, .62])
let ang = 9, vel = 0, pega = null, girou = false
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); giro.f = ang; giro.carrega('papaia') } }, { rootMargin: '90%' }).observe($('#giro'))
let vendo = false; new IntersectionObserver(([e]) => { vendo = e.isIntersecting }).observe(volta)
volta.addEventListener('pointerdown', e => { pega = e.clientX; vel = 0; girou = true; volta.setPointerCapture(e.pointerId) })
volta.addEventListener('pointermove', e => { if (pega === null) return; const d = (e.clientX - pega) / volta.clientWidth * NG * 1.15; pega = e.clientX; ang += d; vel = d })
for (const n of ['pointerup', 'pointercancel']) volta.addEventListener(n, () => { pega = null })
volta.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); girou = true; vel = e.key === 'ArrowRight' ? 1.1 : -1.1 } })
gsap.ticker.add((t, dt) => {
  if (!vendo) return; if (pega === null) { ang += vel * dt / 16.7; vel *= Math.pow(.93, dt / 16.7); if (!girou && !calmo) ang += dt * .0042 }
  giro.f = ((ang % NG) + NG) % NG; if (giro.f > NG - .5) giro.f = 0; giro.pinta(); volta.setAttribute('aria-valuenow', Math.round(giro.f * 5))
})
$('#cores').addEventListener('change', async e => {
  const c = e.target.value; giro.img[c] ||= []; const i = Math.round(giro.f) % NG, m = new Image(); m.src = giro.url(i, c); try { await m.decode(); giro.img[c][i] = m } catch {}
  giro.carrega(c); giro.pinta(true)
})

/* antes e depois */
const PARES = ['heroi', 'rosto', 'tinta', 'fim'], par = $('#par'), pares = $('#pares')
const troca = p => { $('#antes').src = `${M}cor/${p}-antes.webp`; $('#depois').src = `${M}cor/${p}-depois.webp`; pares.childNodes.forEach(b => b.setAttribute('aria-pressed', b.dataset.p === p)) }
PARES.forEach((p, k) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.p = p; b.setAttribute('aria-label', `Quadro ${k + 1}`); b.style.backgroundImage = `url(${M}planos/${p}.webp)`; b.onclick = () => troca(p); pares.append(b) })
troca('heroi')
$('#cortina').addEventListener('input', e => { mexeu = true; par.style.setProperty('--x', e.target.value + '%') })
par.addEventListener('pointermove', e => { if (!fino) return; mexeu = true; const r = par.getBoundingClientRect(), v = clamp((e.clientX - r.left) / r.width * 100, 0, 100); par.style.setProperty('--x', v + '%'); $('#cortina').value = v })
let mexeu = false
if (!calmo) ScrollTrigger.create({ trigger: par, start: 'top 70%', once: true, onEnter: () => { const o = { v: 96 }; gsap.to(o, { v: 50, duration: 1.8, ease: 'expo.inOut', onUpdate: () => { if (!mexeu) par.style.setProperty('--x', o.v + '%') } }) } })

addEventListener('resize', () => { ultimo = -1 })
document.fonts.ready.then(() => ScrollTrigger.refresh())
