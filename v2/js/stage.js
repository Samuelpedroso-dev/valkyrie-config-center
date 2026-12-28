// Palco 3D. Um único carro, três cenários e uma câmera de cinema.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { U, convert } from './materials.js';
import { buildFlow } from './flow.js';
import { createPost } from './post.js';
import { bakeNoise, softSky, saltUniforms, buildPiles, buildBeams, buildSpray } from './effects.js';
import { bakeSky, buildTunnel, buildFloor, buildTitles, buildHaze, buildDust, SUN } from './world.js';

const D = Math.PI / 180, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// Estado animável. O roteiro mexe só nestes números.
export const BASE = {
  yaw: -90, pitch: 3, w: 7, h: 1.6, dist: 3, fit: 1, fov: 20, tx: 0, ty: .5, tz: 0, sx: 0, sy: 0, roll: 0, hand: .35, ap: .1, fz: 0,
  ex: 0, exWheel: 0, up: 0, doorA: 0, doorB: 0, spin: 0, steer: 0, head: 0, tail: 0, heat: 0,
  env: .1, key: 0, l0: 0, l1: 0, l2: 0, l3: 0, lx: 0, lz: 0, side: 0, sideY: 1.25, fix: 1,
  haze: 0, hr: 1, hg: .5, hb: .25, hx: 0, hy: 1.1, hs: 9, dust: .5, rise: .04,
  tun: 0, speed: 0, rad: 0, exit: 0, dawn: 0, flow: 0, refl: 1, glass: .62,
  bloom: .12, streak: .35, warm: 0, sat: 1, expo: 1, fade: 0, white: 0, bars: 1, title: -1, tk: 0, sweep: 0,
};
export const S = { ...BASE };
export const user = { yaw: 0, pitch: 0, zoom: 1, vy: 0, vp: 0, doors: 0, head: 0 };

// Direção em que cada peça sai na vista explodida: x, y, z, atraso
const EX = {
  shell_41: [0, 1.55, -.1, 0], glass: [0, 1.2, .12, .05], shell_xiangiao: [0, 1.2, .12, .05], shell_1117: [0, 1.2, .12, .05],
  shell_1076: [0, .98, 0, .1], doorA: [-.62, 1.0, 0, .08], doorB: [.62, 1.0, 0, .08], shell_1093: [0, 1.0, 0, .1],
  shell_2: [0, .92, 0, .16], shell_1098: [0, .92, 0, .16], shell_heise: [0, .92, 0, .16], lamp: [0, .92, 0, .16], shell_LOGO: [0, .92, 0, .16], yuan: [0, .92, 0, .16],
  seat: [0, .34, 0, .3], steering: [0, .42, .1, .3], cabin: [0, .12, 0, .32], engine: [0, .3, -.12, .3],
};

export async function createStage(canvas, titles, onProgress) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info'), gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '';
  const small = Math.min(innerWidth, innerHeight) < 560, weak = small || /intel|uhd|iris|mali|adreno|powervr|swiftshader|llvmpipe/i.test(gpu);
  const dprMax = Math.min(devicePixelRatio || 1, weak ? 1.15 : 1.75); let dpr = weak ? Math.min(1, dprMax) : dprMax;
  renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(0, 1); renderer.info.autoReset = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, .05, 600), mirror = new THREE.PerspectiveCamera(); mirror.matrixAutoUpdate = false; mirror.matrixWorldAutoUpdate = false; camera.layers.enable(1);

  /* Luz de ambiente: estúdio desenhado em código e céu do amanhecer */
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene();
  es.add(new THREE.Mesh(new THREE.SphereGeometry(20, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;float bx(float d,float s){return smoothstep(s,-s,d);}void main(){vec3 d=normalize(p);float y=d.y;
      vec3 c=mix(vec3(.07,.075,.09),vec3(.19,.20,.23),smoothstep(-.05,.7,y));c=mix(c,vec3(.03,.031,.034),smoothstep(.02,-.14,y));
      if(y>.02){vec2 h=d.xz/y;c+=vec3(2.6,2.55,2.5)*bx(abs(h.x)-.26,.06)*bx(abs(h.y)-1.5,.25);}
      if(abs(d.x)>.1){vec2 h=d.zy/abs(d.x);c+=(d.x>0.?vec3(1.9,1.95,2.1):vec3(1.5,1.6,1.9))*bx(abs(h.y-.62)-.20,.10)*bx(abs(h.x)-1.1,.3);}
      if(abs(d.z)>.1){vec2 h=d.xy/abs(d.z);c+=vec3(1.1)*bx(abs(h.y-.55)-.14,.08)*bx(abs(h.x)-.7,.2);}
      gl_FragColor=vec4(c,1.);}` })));
  const envStudio = pm.fromScene(es, .012, .1, 50).texture, sky = bakeSky(renderer), envDawn = pm.fromEquirectangular(sky).texture; scene.environment = envStudio;
  const noise = bakeNoise(renderer), sunL = SUN.clone().multiplyScalar(20).setY(6).normalize(), salt = saltUniforms(noise, softSky(renderer, sky), sunL); U.uNoise.value = noise;
  const key = new THREE.DirectionalLight('#ffffff', 0); scene.add(key);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4.4, right: 4.4, top: 3.4, bottom: -3.4, near: .5, far: 34 }); key.shadow.normalBias = .012; key.shadow.bias = -.0004; key.shadow.radius = 1.6;

  /* Modelo, com progresso real em bytes */
  const lo = small, url = new URL(`../../assets/valkyrie-${lo ? "lo" : "hi"}.glb`, import.meta.url).href, sizeOf = lo ? 4205964 : 8190452;
  const res = await fetch(url); if (!res.ok) throw new Error('Modelo indisponível, código ' + res.status);
  const chunks = []; let got = 0; const rd = res.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); got += value.length; onProgress(Math.min(.9, got / sizeOf * .9)); }
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await new Blob(chunks).arrayBuffer(), '');
  const car = new THREE.Group(); scene.add(car); const parts = {}, mats = new Map(), wheels = [];
  for (const p of [...gltf.scene.children]) {
    const name = p.name.replace(/^p_/, ''), g = new THREE.Group(); g.position.copy(p.position); g.userData.home = p.position.clone(); g.userData.open = p.userData.open;
    p.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(p.matrixWorld).invert();
    p.traverse(o => { if (!o.isMesh) return; dequant(o.geometry, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); let m = mats.get(o.material); if (!m) mats.set(o.material, m = convert(o.material)); const mesh = new THREE.Mesh(o.geometry, m); if (m.transparent) mesh.renderOrder = 5; else mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); });
    parts[name] = g; car.add(g);
  }
  for (const k of ['F_L', 'F_R', 'B_L', 'B_R']) { const w = parts['wheel_' + k], spin = new THREE.Group(); while (w.children.length) spin.add(w.children[0]); w.add(spin); wheels.push({ k, g: w, spin, front: k[0] === 'F', x: w.userData.home.x }); }
  onProgress(.93); const { shadowTex, height } = bake(renderer, scene, car, weak);

  /* Cenário */
  const HF = { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter };
  const refl = new THREE.WebGLRenderTarget(4, 4, HF), piles = buildPiles(renderer, salt, weak), floor = buildFloor(refl.texture, salt, piles.mask); scene.add(piles.mesh); floor.u.sT.value = shadowTex; scene.add(floor.mesh);
  const tunnel = buildTunnel(noise); scene.add(tunnel.g);
  const haze = buildHaze(), hazeC = haze.material.uniforms; scene.add(haze); const T3 = buildTitles(titles); scene.add(T3.g); const dust = buildDust(weak ? 160 : 420); scene.add(dust.mesh);
  const beams = buildBeams(noise); car.add(beams.g); const rear = wheels.filter(w => !w.front); floor.u.uTx.value = Math.abs(rear[0].x);
  const spray = buildSpray(weak ? 260 : 620, rear.map(w => [w.x, .07, w.g.position.z - .24])); car.add(spray.mesh);
  const flow = buildFlow(height, weak); car.add(flow.mesh);
  const fixtures = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#fff' })); scene.add(m); return m; });
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 24; i++) { const r = i / 24; g.addColorStop(r, `rgba(255,255,255,${(Math.exp(-r * 26) * .9 + Math.pow(1 - r, 5) * .035).toFixed(4)})`); }  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const glows = [[.815, .565, 1.82, '#fff6ea', .7, 'head'], [-.815, .565, 1.82, '#fff6ea', .7, 'head']].map(([x, y, z, c, s, k]) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: 0 })); sp.material.color.multiplyScalar(k === 'head' ? 6 : 3); sp.position.set(x, y, z); sp.userData = { s, k, z }; sp.renderOrder = 9; car.add(sp); return sp; });
  const post = createPost(renderer, weak);

  const size = { w: 1, h: 1, rw: 1, rh: 1 };
  function resize() { size.w = canvas.clientWidth || innerWidth; size.h = canvas.clientHeight || innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(size.w, size.h, false); size.rw = canvas.width; size.rh = canvas.height; camera.aspect = size.w / size.h; post.size(size.rw, size.rh); const k = weak ? .5 : .75; refl.setSize(Math.max(8, Math.round(size.rw * k)), Math.max(8, Math.round(size.rh * k))); floor.u.res.value.set(size.rw, size.rh); floor.u.uLod.value = weak ? 1.1 : 1.7; }

  /* Câmera. Devolve posição e alvo para um conjunto de valores */
  const narrowOf = () => clamp((1.25 - size.w / size.h) / .75, 0, 1);
  const fovOf = K => (K.tun > .5 && K.fit > .5 ? lerp(K.fov, 66, narrowOf()) : K.fov) + K.tun * K.speed * K.speed * 7; // no celular a lente abre para não furar a parede do túnel
  function camDist(K) { const asp = size.w / size.h, n = narrowOf(), T = Math.tan(fovOf(K) * D / 2), wv = K.w * lerp(1, .82, n); return lerp(K.dist * lerp(1, 1.25, n), Math.max(wv / (2 * T * asp), K.h / (2 * T)), K.fit); }
  function placeTitles() { // cada letreiro é medido contra o quadro do seu ato
    const asp = size.w / size.h, n = narrowOf();
    for (const it of T3.items) { const K = n > .5 && it.camN || it.cam, d = camDist(K), T = Math.tan(fovOf(K) * D / 2), y = (K.yaw + (it.turn || 0) * (1 - n)) * D, back = it.back, full = 2 * (d + back) * T * asp * lerp(it.frac, it.camN ? .78 : .92, n); it.m.scale.set(full, full * lerp(1, it.tall || 1, 1), 1); it.m.position.set(K.tx - Math.sin(y) * back + Math.cos(y) * (it.dx || 0) * full, it.y || 0, K.tz - Math.cos(y) * back - Math.sin(y) * (it.dx || 0) * full); it.m.rotation.y = y; }
  }
  const low = weak ? .7 : .8; let shSig = '', still = false; const VP = new THREE.Matrix4(), lastVP = new THREE.Matrix4(), lastP = new THREE.Vector3(1e3, 0, 0), lastD = new THREE.Vector3();
  let phase = 0, roll = 0, t = 0, fno = 0, avg = .02, since = 0, trial = null, hold = 0;
  const qO = new THREE.Quaternion(), qI = new THREE.Quaternion(), tgt = new THREE.Vector3(), v = new THREE.Vector3(), M = new THREE.Matrix4().makeScale(1, -1, 1), Fx = new THREE.Matrix4().makeScale(-1, 1, 1);
  function apply(dt) {
    t += dt; U.uTime.value = t; phase += dt * S.speed * 46; roll += dt * (S.spin * 6 + S.speed * 60); const ph = phase % 600; U.uPhase.value = ph; U.uTunnel.value = S.tun * 7.5;
    const dawn = S.dawn > .5; scene.background = dawn ? sky : null; scene.environment = dawn ? envDawn : envStudio; scene.environmentIntensity = S.env; if (dawn) { key.position.copy(SUN).multiplyScalar(20).setY(6); key.color.set('#ffc896'); } else { key.position.set(-4, 6, 3); key.color.set('#ffffff'); } key.intensity = S.key;
    ['l0', 'l1', 'l2', 'l3'].forEach((k, i) => { U.uStripC.value[i].w = S[k]; const f = fixtures[i], q = U.uStrips.value[i]; if (i < 3) q.y = S.lz; f.visible = S.fix * S[k] > .05; f.position.set(q.x, U.uStripH.value + .03, q.y); f.scale.set(q.z * 2, .05, q.w * 2); f.material.color.setScalar(S[k] * 1.6 * S.fix); });
    U.uStrips.value[0].x = -1.5 + S.lx; U.uStrips.value[1].x = 1.5 + S.lx; U.uStrips.value[2].x = S.lx; U.uSide.value.w = S.side; U.uSide.value.x = S.sideY;
    const head = Math.max(S.head, user.head); U.uHead.value = head; U.uTail.value = .12 + Math.max(S.tail, user.head) * 4.5; U.uGlass.value = S.glass; U.uHeat.value = S.heat;
    for (const k in EX) { const p = parts[k]; if (!p) continue; const e = EX[k], a = ss(e[3], e[3] + .62, S.ex), h = p.userData.home; p.position.set(h.x + e[0] * a, h.y + e[1] * a + (e[3] < .3 ? S.up * a * 1.9 : 0), h.z + e[2] * a); }
    for (const [k, s] of [['doorA', S.doorA], ['doorB', S.doorB]]) { qO.fromArray(parts[k].userData.open); parts[k].quaternion.slerpQuaternions(qI, qO, Math.max(s, user.doors)); }
    for (const w of wheels) { w.spin.rotation.x = roll; const dx = Math.sign(w.x) * .55 * ss(.2, .9, S.ex) * S.exWheel; w.g.position.x = w.x + dx; w.g.rotation.y = w.front ? S.steer : 0; const c = parts['caliper_' + w.k]; c.position.x = c.userData.home.x + dx * .55; c.rotation.y = w.g.rotation.y; }
    // câmera com respiração de operador
    const n = narrowOf(); let d = camDist(S) * lerp(1, user.zoom, S.fit); const hw = S.hand, yaw = (S.yaw + user.yaw + hw * (Math.sin(t * .31) * .5 + Math.sin(t * .83 + 2) * .14)) * D, pit = clamp(S.pitch + user.pitch + hw * (Math.sin(t * .27 + 1) * .22 + Math.sin(t * .71) * .07), S.fit > .5 ? .6 : -30, 86) * D;
    camera.fov = fovOf(S); tgt.set(S.tx, S.ty, S.tz); if (S.tun > .5) d = Math.min(d, 5.2 / Math.max(.05, Math.abs(Math.sin(yaw))));
    camera.position.set(tgt.x + d * Math.sin(yaw) * Math.cos(pit), tgt.y + d * Math.sin(pit), tgt.z + d * Math.cos(yaw) * Math.cos(pit));
    const sh = S.speed * S.speed * .010 + S.heat * S.heat * .006; if (sh > 1e-4) { camera.position.x += Math.sin(t * 61) * sh; camera.position.y += Math.sin(t * 47 + 1) * sh; }
    camera.position.y = Math.max(.09, camera.position.y); camera.lookAt(tgt); camera.rotateZ(S.roll * D); camera.setViewOffset(size.w, size.h, -S.sx * size.w * (1 - n), -S.sy * size.h, size.w, size.h);
    camera.updateMatrixWorld(); camera.updateProjectionMatrix(); car.updateMatrixWorld(true); U.uCarInv.value.copy(car.matrixWorld).invert();
    // atmosfera
    const cx = Math.sin(yaw), cz = Math.cos(yaw); haze.visible = S.haze > .004; haze.position.set(tgt.x - cx * 11 + cz * S.hx, S.hy, tgt.z - cz * 11 - cx * S.hx); haze.rotation.y = yaw; haze.scale.set(S.hs * 2, S.hs, 1); hazeC.k.value = S.haze; hazeC.c.value.setRGB(S.hr, S.hg, S.hb);
    dust.mesh.visible = S.dust > .01 || dawn; dust.u.k.value = dawn ? .55 : S.dust; dust.u.rise.value = S.rise; dust.u.px.value = size.rh / Math.tan(camera.fov * D / 2) * .5; dust.u.o.value.copy(tgt); dust.u.c.value.setRGB(1, lerp(.9, .42, S.heat), lerp(.78, .12, S.heat));
    tunnel.set(S.tun, ph, S.speed, S.exit); const f = floor.u; f.uPh.value = ph; f.uSm.value = S.speed; f.uTun.value = S.tun; f.uSalt.value = dawn ? 1 : 0; f.uRefl.value = S.refl; f.uSh.value = (1 - .6 * S.ex) * (dawn ? .8 : 1); f.uHeadK.value = head * S.tun; f.uEx.value = S.exit; floor.mesh.visible = camera.position.y > 0;
    flow.set(t, S.flow, camera);
    // sombra só redesenha quando algo que a projeta mudou
    const sig = [dawn, S.ex, S.up, S.exWheel, S.steer, Math.max(S.doorA, user.doors), Math.max(S.doorB, user.doors)].map(x => +(+x).toFixed(3)).join(); if (sig !== shSig) { shSig = sig; renderer.shadowMap.needsUpdate = true; } key.shadow.intensity = dawn ? 1 : .75;
    if (key.shadow.map) { f.uSM.value = key.shadow.map.depthTexture; f.uSMx.value.copy(key.shadow.matrix); }
    piles.mesh.visible = dawn; U.uDust.value = dawn ? .3 : 0;
    const bk = head * (1 - ss(.02, .2, S.ex)) * (dawn || S.tun < .3 ? 0 : .07); beams.g.visible = bk > .01; beams.u.k.value = bk; beams.u.uT.value = t; beams.u.uV.value = S.speed;
    const sk = S.tun * ss(.04, .5, S.speed) * (1 - S.exit * .5); spray.mesh.visible = sk > .01; spray.u.k.value = sk; spray.u.uT.value = t % 900; spray.u.uPh.value = ph; spray.u.px.value = size.rh / Math.tan(camera.fov * D / 2) * .5;
    // desfoque de movimento, matriz do quadro anterior. No túnel quem anda é a estrada
    const fx = post.fx; VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fx.iVP.copy(VP).invert(); fx.iP.copy(camera.projectionMatrixInverse); fx.pr.value = 1 / Math.tan(camera.fov * D / 2) * .5;
    camera.getWorldDirection(v); const cut = still || camera.position.distanceTo(lastP) > 1.6 || v.dot(lastD) < .955; fx.pVP.copy(cut ? VP : lastVP); lastVP.copy(VP); lastP.copy(camera.position); lastD.copy(v);
    const run = S.tun * S.speed, shut = clamp(.0208 / Math.max(dt, .004), .25, 1.25); fx.mv.value = run * 46 * .07 / shut; const it = S.tun > .5 && S.tk > .02 ? T3.items[Math.round(S.title)] : null; if (it) { const m = it.m; fx.tP.set(m.position.x, m.position.y, m.position.z, m.scale.x * .5); fx.tN.set(Math.sin(m.rotation.y), Math.cos(m.rotation.y), m.scale.y * it.ratio, 0); } else fx.tP.w = 0; fx.mk.value = !cut || run > .01 ? shut : 0;
    // raios de sol
    v.copy(SUN).multiplyScalar(300).add(camera.position).project(camera); const vis = dawn && v.z < 1 ? ss(1.35, .8, Math.max(Math.abs(v.x), Math.abs(v.y))) : 0; fx.sun.set(v.x * .5 + .5, v.y * .5 + .5); fx.rk.value = vis * .26; fx.aoK.value = 1;
    T3.items.forEach((it, i) => { const on = Math.round(S.title) === i ? S.tk : 0; it.m.visible = on > .02; if (on) { it.m.material.uniforms.k.value = on; it.m.material.uniforms.sw.value = 0; it.m.material.uniforms.c.value.set(it.color || '#ece6dc').multiplyScalar(it.gain || 1.15); } });
    for (const g of glows) { const on = g.userData.k === 'head' ? head : Math.max(S.tail, user.head); v.setFromMatrixPosition(g.matrixWorld).sub(camera.position); const fd = v.length(), fc = Math.sign(g.userData.z) * -v.z / fd; g.visible = on > .01 && S.ex < .1; g.material.opacity = on * ss(.25, .8, fc) * lerp(.10, .7, ss(1.5, 8, fd)); g.scale.setScalar(g.userData.s * lerp(.5, 1.3, ss(2, 12, fd))); }
    const p = post.u; p.focus.value = Math.max(.2, d + S.fz); p.ap.value = S.ap * (weak ? .9 : 1); p.bloom.value = S.bloom; p.streak.value = S.streak; p.sTint.value.set(dawn ? '#ffb27a' : S.tun > .3 ? '#ffc9a0' : '#cfdcff'); p.warm.value = S.warm; p.sat.value = S.sat; p.expo.value = S.expo; p.fade.value = S.fade; p.white.value = S.white; p.rad.value = 0; p.grain.value = .02; p.sharp.value = dpr < 1 ? .55 : .25;
  }
  function draw() {
    renderer.info.reset(); fno++;
    if (floor.mesh.visible && S.refl > .02 && (!weak || fno % 2 || force2)) { // câmera espelhada sob o chão
      mirror.projectionMatrix.copy(camera.projectionMatrix); mirror.projectionMatrix.elements[8] *= -1; mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
      mirror.matrixWorld.copy(M).multiply(camera.matrixWorld).multiply(Fx); mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert(); mirror.near = camera.near; mirror.far = camera.far;
      const skip = S.ex < .01 && S.doorA < .01 && user.doors < .01 ? ['cabin', 'seat', 'steering', 'engine'] : []; for (const k of skip) parts[k].visible = false; // o chão não enxerga o que está dentro do carro
      floor.mesh.visible = false; renderer.setRenderTarget(refl); renderer.clear(); renderer.render(scene, mirror); floor.mesh.visible = true; for (const k of skip) parts[k].visible = true;
    }
    renderer.setRenderTarget(post.main); renderer.clear(); renderer.render(scene, camera); post.render(t, camera.near, camera.far); renderer.setRenderTarget(null);
  }
  let force2 = false;
  function frame(dt, force) {
    force2 = still = !!force; if (S.fade >= .999 && !force) { t += dt; } apply(dt); draw();
    if (force) return true;
    // resolução adaptativa. Se baixar não acelerar, a causa é outra e a nitidez volta
    avg += (dt - avg) * .04; since++;
    if (trial && since > 110) { if (avg > trial.avg * .9) { dpr = trial.dpr; hold = 1500; resize(); } trial = null; since = 0; }
    else if (hold > 0) hold--; else if (!trial && since > 70 && avg > .0275 && dpr > low) { trial = { avg, dpr }; dpr = Math.max(low, dpr * .84); since = 0; resize(); }
    else if (!trial && since > 700 && avg < .0185 && dpr < dprMax) { dpr = Math.min(dprMax, dpr * 1.1); since = 0; resize(); }
    return true;
  }
  const doSize = () => { resize(); placeTitles(); }; doSize(); renderer.compile(scene, camera); onProgress(1);
  const project = (a, out) => { const p = a.part && parts[a.part]; v.set(a.p[0], a.p[1], a.p[2]); if (p) v.add(p.position).sub(p.userData.home); car.localToWorld(v).project(camera); out.x = (v.x * .5 + .5) * size.w; out.y = (-v.y * .5 + .5) * size.h; return out; };
  return { renderer, scene, camera, car, parts, resize: doSize, frame, size, gpu, weak, project, dpr: () => dpr, info: () => renderer.info.render };
}

// Converte os atributos comprimidos em metros, no espaço da própria peça
function dequant(geo, m) {
  const P = geo.attributes.position, N = geo.attributes.normal, n = P.count, p = new Float32Array(n * 3), q = new Float32Array(n * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m).toArray(p, i * 3); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(q, i * 3); }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(q, 3)); geo.computeBoundingSphere(); geo.computeBoundingBox();
}

function bake(renderer, scene, car, weak) {
  const W = weak ? 256 : 512, H = Math.round(W * 7 / 4.2 / 2) * 2, opt = { depthBuffer: true };
  let a = new THREE.WebGLRenderTarget(W, H, opt), b = new THREE.WebGLRenderTarget(W, H, opt);
  const cam = new THREE.OrthographicCamera(-2.1, 2.1, 3.5, -3.5, 0, 4), env = scene.environment; const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; scene.environment = null; const bg = scene.background; scene.background = null;
  const over = f => new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float y;void main(){vec4 w=modelMatrix*vec4(position,1.);y=w.y;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying float y;void main(){gl_FragColor=vec4(${f},0.,0.,1.);}` });
  // vista de baixo: quanto mais perto do chão, mais escura
  cam.position.set(0, 0, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 1, 0); cam.updateMatrixWorld();
  const draw = (rt, m, c) => { scene.overrideMaterial = m; renderer.setRenderTarget(rt); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, c); scene.overrideMaterial = null; };
  draw(a, over('pow(clamp(1.-y/.75,0.,1.),1.4)'), cam);
  const fs = new THREE.Scene(), fc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), bm = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() }, fin: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;uniform vec2 d;varying vec2 u;void main(){float s=0.,w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/16.);s+=texture2D(t,u+d*float(i)).r*g;w+=g;}gl_FragColor=vec4(s/w,0.,0.,1.);}' });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bm); fs.add(quad);
  for (const r of [.0018, .003, .0045]) for (const ax of [0, 1]) { bm.uniforms.t.value = a.texture; bm.uniforms.d.value.set(ax ? 0 : r * 1.67, ax ? r : 0); renderer.setRenderTarget(b); renderer.render(fs, fc);[a, b] = [b, a]; }
  // vista de cima: altura da lataria para desviar o ar
  const hw = 64, hh = 192, hr = new THREE.WebGLRenderTarget(hw, hh), c2 = new THREE.OrthographicCamera(-1.3, 1.3, 3.2, -3.2, 0, 4); c2.position.set(0, 3, 0); c2.up.set(0, 0, 1); c2.lookAt(0, 0, 0); c2.updateMatrixWorld();
  draw(hr, over('y/1.3'), c2); const px = new Uint8Array(hw * hh * 4); renderer.readRenderTargetPixels(hr, 0, 0, hw, hh, px); hr.dispose(); b.dispose();
  renderer.setRenderTarget(null); renderer.setClearColor(0, 1); scene.background = bg; renderer.toneMapping = tm; scene.environment = env;
  const height = (x, z) => { // com o topo da imagem em +z, a direita da câmera é -x
    const i = clamp(Math.round((-x / 2.6 + .5) * (hw - 1)), 0, hw - 1), j = Math.round((z / 6.4 + .5) * (hh - 1)); return j < 0 || j >= hh ? 0 : px[(j * hw + i) * 4] / 255 * 1.3; };
  return { shadowTex: a.texture, height };
}
