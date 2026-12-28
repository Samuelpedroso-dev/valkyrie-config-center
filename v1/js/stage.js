// Palco 3D. Carrega o carro, monta luz, chão, sombra, câmera e efeitos.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { U, convert } from './materials.js';
import { buildFlow, buildStreaks } from './flow.js';

const D = Math.PI / 180, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// Estado animável. A linha do tempo da rolagem mexe só nestes números.
export const S = {
  yaw: -90, pitch: 4, w: 7.4, h: 1.7, dist: 3, fit: 1, fov: 22, tx: 0, ty: .52, tz: 0, sx: 0, sy: 0, roll: 0,
  ex: 0, exWheel: 0, up: 0, doorA: 0, doorB: 0, spin: 0, steer: 0, head: 0, tail: 0,
  env: 0, key: 0, l0: 0, l1: 0, l2: 0, l3: 0, lx: 0, side: 0, sideY: 1.9,
  tunnel: 0, speed: 0, flow: 0, streak: 0, refl: .16, shadow: 1, dark: 0, shake: 0, glass: .62, cal: 1,
};
// Ajustes do usuário, somados ao roteiro.
export const user = { yaw: 0, pitch: 0, zoom: 1, vy: 0, vp: 0, drag: false, auto: 0, doors: 0, head: 0 };

// Direção em que cada peça sai na vista explodida: x, y, z, atraso
const EX = {
  shell_41: [0, 1.55, -.1, 0], glass: [0, 1.2, .12, .05], shell_xiangiao: [0, 1.2, .12, .05], shell_1117: [0, 1.2, .12, .05],
  shell_1076: [0, .98, 0, .1], doorA: [-.62, 1.0, 0, .08], doorB: [.62, 1.0, 0, .08], shell_1093: [0, 1.0, 0, .1],
  shell_2: [0, .92, 0, .16], shell_1098: [0, .92, 0, .16], shell_heise: [0, .92, 0, .16], lamp: [0, .92, 0, .16], shell_LOGO: [0, .92, 0, .16], yuan: [0, .92, 0, .16],
  seat: [0, .34, 0, .3], steering: [0, .42, .1, .3], cabin: [0, .12, 0, .32], engine: [0, .3, -.12, .3],
};

export async function createStage(canvas, onProgress) {
  const q = new URLSearchParams(location.search);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const gl = renderer.getContext(); const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '';
  const small = Math.min(innerWidth, innerHeight) < 620;
  const weak = small || /intel|uhd|iris|mali|adreno|powervr|swiftshader|llvmpipe/i.test(gpu);
  let dprMax = Math.min(devicePixelRatio || 1, weak ? 1.25 : 1.75), dpr = dprMax;
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0, 0);

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, .05, 80);

  /* Ambiente de estúdio desenhado em código, sem arquivo HDR */
  {
    const es = new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.SphereGeometry(20, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 p;void main(){vec3 d=normalize(p);float y=d.y;
        vec3 c=mix(vec3(.34,.35,.37),vec3(.86,.88,.92),smoothstep(-.05,.55,y));
        c=mix(c,vec3(.05,.052,.056),smoothstep(.03,-.16,y));           // piso escuro dá contraste
        c*=mix(1.,.35,smoothstep(.5,.0,abs(y-.2))*smoothstep(.25,.9,abs(d.z)));
        c+=vec3(1.7)*smoothstep(.965,.99,y);
        gl_FragColor=vec4(c,1.);}` })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0, .1, 50).texture; pm.dispose();
  }
  const key = new THREE.DirectionalLight('#ffffff', 0); key.position.set(-4, 6, 3); scene.add(key);

  /* Modelo, com progresso real em bytes */
  const url = `../assets/valkyrie-${weak && small ? 'lo' : 'hi'}.glb`, sizeOf = { hi: 8190452, lo: 4205964 }[weak && small ? 'lo' : 'hi'];
  const res = await fetch(url); if (!res.ok) throw new Error('Modelo indisponível, código ' + res.status);
  const chunks = []; let got = 0; const rd = res.body.getReader();
  for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); got += value.length; onProgress(Math.min(.92, got / sizeOf * .92)); }
  const buf = await new Blob(chunks).arrayBuffer();
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buf, '');

  const car = new THREE.Group(); scene.add(car);
  const parts = {}, mats = new Map(), wheels = [];
  for (const p of [...gltf.scene.children]) {
    const name = p.name.replace(/^p_/, ''); const g = new THREE.Group(); g.position.copy(p.position); g.userData.home = p.position.clone(); g.userData.open = p.userData.open;
    p.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(p.matrixWorld).invert();
    p.traverse(o => {
      if (!o.isMesh) return;
      const geo = o.geometry; geo.applyMatrix4 && dequant(geo, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      let m = mats.get(o.material); if (!m) mats.set(o.material, m = convert(o.material));
      const mesh = new THREE.Mesh(geo, m); if (m.transparent) mesh.renderOrder = 5; g.add(mesh);
    });
    parts[name] = g; car.add(g);
  }
  for (const k of ['F_L', 'F_R', 'B_L', 'B_R']) {
    const w = parts['wheel_' + k], spin = new THREE.Group(); while (w.children.length) spin.add(w.children[0]); w.add(spin); wheels.push({ k, g: w, spin, front: k[0] === 'F', x: w.userData.home.x });
  }
  onProgress(.95);

  /* Sombra de contato e mapa de altura, calculados uma vez */
  const { shadowTex, height } = bake(renderer, scene, car, weak);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 7), new THREE.MeshBasicMaterial({ color: 0, alphaMap: null, map: null, transparent: true, depthWrite: false, toneMapped: false }));
  shadow.material.onBeforeCompile = s => { s.uniforms.tS = { value: shadowTex }; s.uniforms.uS = shadow.userData.u = { value: 1 };
    s.vertexShader = 'varying vec2 vU;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvU=uv;');
    s.fragmentShader = 'varying vec2 vU;uniform sampler2D tS;uniform float uS;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a*=texture2D(tS,vU).r*uS;'); };
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .004; shadow.renderOrder = 1; car.add(shadow);

  /* Chão com reflexo planar */
  const rs = weak ? .36 : .7;
  const floor = new Reflector(new THREE.PlaneGeometry(60, 60), { textureWidth: 512, textureHeight: 512, clipBias: .001, multisample: weak ? 0 : 4, shader: {
    name: 'Chao', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uK: { value: .2 }, uT: { value: 0 }, uRoad: { value: 0 }, uPh: { value: 0 }, uPx: { value: new THREE.Vector2(1 / 512, 1 / 512) } },
    vertexShader: 'uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 vW;void main(){vUv=textureMatrix*vec4(position,1.);vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float uK,uRoad,uPh;uniform vec2 uPx;varying vec4 vUv;varying vec3 vW;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 uv=vUv.xy/vUv.w;vec2 rp=vec2(vW.x,vW.z+uPh);
        float wet=uRoad*(n(rp*vec2(9.,1.6))-.5); uv+=vec2(wet*.018,wet*.03);
        vec4 c=vec4(0.);float j=.7;
        for(int i=0;i<18;i++){float a=float(i)*2.4+j,r=sqrt(float(i)+.5)*1.5;c+=texture2D(tDiffuse,uv+vec2(cos(a),sin(a)*1.6)*r*2.2*uPx,2.2);}
        c/=18.;
        float fade=1.-smoothstep(3.,9.,length(vW.xz*vec2(1.,.8)));
        vec3 col=c.rgb;float al=c.a*uK*fade;
        if(uRoad>0.){ // asfalto molhado com faixas de luz correndo
          float z=abs(fract((vW.z+uPh)/3.4)-.5)*3.4; float b=smoothstep(1.,.1,z)*smoothstep(4.6,.5,abs(vW.x))*.13;
          float ln=smoothstep(.06,.04,abs(abs(vW.x)-2.05))*.55+smoothstep(.05,.03,abs(abs(vW.x)-3.6))*step(.45,fract((vW.z+uPh)/5.))*.5;
          float ff=1.-smoothstep(6.,24.,length(vW.xz)); vec3 rd=vec3(.012)+vec3(.8,.9,1.)*(b*(.6+.8*n(rp*vec2(14.,3.)))+ln*.4);
          col=mix(col,(col*al+rd*ff*uRoad),uRoad); al=mix(al,max(al,ff*.92),uRoad);
        }
        gl_FragColor=vec4(col,al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` } });
  floor.material.transparent = true; floor.material.depthWrite = false; floor.rotation.x = -Math.PI / 2; floor.renderOrder = 0; scene.add(floor);
  { const rt = floor.getRenderTarget().texture; rt.generateMipmaps = true; rt.minFilter = THREE.LinearMipmapLinearFilter; }
  const fu = floor.material.uniforms;

  /* Faróis e lanternas */
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.12, 'rgba(255,255,255,.55)'); g.addColorStop(.4, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const glows = [[.72, .58, 1.86, '#eaf2ff', 1.5, 'head'], [-.72, .58, 1.86, '#eaf2ff', 1.5, 'head'], [.62, .68, -2.16, '#ff1a14', .9, 'tail'], [-.62, .68, -2.16, '#ff1a14', .9, 'tail']].map(([x, y, z, c, s, k]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false })); sp.position.set(x, y, z); sp.userData = { s, k, z }; sp.renderOrder = 9; car.add(sp); return sp;
  });

  const flow = buildFlow(height, weak); car.add(flow.mesh);
  const streaks = buildStreaks(weak ? 140 : 260); scene.add(streaks.mesh);

  /* Pontos presos às peças, para os rótulos */
  const anchorPos = (a, out) => { const p = a.part && parts[a.part]; out.set(a.p[0], a.p[1], a.p[2]); if (p) out.add(p.position).sub(p.userData.home); return car.localToWorld(out); };

  const size = { w: 1, h: 1 };
  function resize() {
    size.w = canvas.clientWidth || innerWidth; size.h = canvas.clientHeight || innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(size.w, size.h, false); camera.aspect = size.w / size.h;
    const rw = Math.round(size.w * dpr * rs), rh = Math.round(size.h * dpr * rs); floor.getRenderTarget().setSize(rw, rh); fu.uPx.value.set(1 / rw, 1 / rh); last = ''; sharp = false;
  }

  // parado, o quadro final sai em resolução cheia. Em movimento, vale a resolução adaptativa
  let sharp = false, idle = 0; const setRes = r => { renderer.setPixelRatio(r); renderer.setSize(size.w, size.h, false); };
  let phase = 0, roll = 0, last = '', t = 0, slow = 0, fast = 0;
  const qO = new THREE.Quaternion(), qI = new THREE.Quaternion(), tgt = new THREE.Vector3(), v = new THREE.Vector3();
  function apply(dt) {
    t += dt; U.uTime.value = t;
    phase += dt * S.speed * 34; roll += dt * (S.spin * 6 + S.speed * 58);
    U.uPhase.value = phase % 340; U.uTunnel.value = S.tunnel;
    // luzes
    scene.environmentIntensity = S.env; key.intensity = S.key;
    ['l0', 'l1', 'l2', 'l3'].forEach((k, i) => U.uStripC.value[i].w = S[k]);
    U.uStrips.value[0].x = -1.5 + S.lx; U.uStrips.value[1].x = 1.5 + S.lx; U.uStrips.value[2].x = S.lx;
    U.uSide.value.w = S.side; U.uSide.value.x = S.sideY;
    const head = Math.max(S.head, user.head); U.uHead.value = head; U.uTail.value = .15 + Math.max(S.tail, user.head) * 2.4; U.uGlass.value = S.glass;
    // peças
    for (const k in EX) { const p = parts[k]; if (!p) continue; const e = EX[k], a = ss(e[3], e[3] + .62, S.ex), h = p.userData.home; p.position.set(h.x + e[0] * a, h.y + e[1] * a + (e[3] < .3 ? S.up * a * 1.9 : 0), h.z + e[2] * a); }
    for (const [k, s] of [['doorA', S.doorA], ['doorB', S.doorB]]) { const p = parts[k]; qO.fromArray(p.userData.open); p.quaternion.slerpQuaternions(qI, qO, Math.max(s, user.doors)); }
    for (const w of wheels) { w.spin.rotation.x = roll; const dx = Math.sign(w.x) * .55 * ss(.2, .9, S.ex) * S.exWheel; w.g.position.x = w.x + dx; w.g.rotation.y = w.front ? S.steer : 0; const c = parts['caliper_' + w.k]; c.position.x = c.userData.home.x + dx * .55; c.rotation.y = w.g.rotation.y; }
    // câmera
    const asp = size.w / size.h, narrow = clamp((1.25 - asp) / .75, 0, 1);
    camera.fov = S.fov; const T = Math.tan(S.fov * D / 2);
    const wv = S.w * lerp(1, .82, narrow), dFit = Math.max(wv / (2 * T * asp), S.h / (2 * T));
    const d = lerp(S.dist, dFit, S.fit) * lerp(1, user.zoom, S.fit), yaw = (S.yaw + user.yaw) * D, pit = clamp(S.pitch + user.pitch, S.fit > .5 ? 1.2 : -30, 80) * D;
    tgt.set(S.tx, S.ty, S.tz); const sh = S.shake * .012;
    camera.position.set(tgt.x + d * Math.sin(yaw) * Math.cos(pit), tgt.y + d * Math.sin(pit), tgt.z + d * Math.cos(yaw) * Math.cos(pit));
    if (sh) { camera.position.x += Math.sin(t * 61) * sh; camera.position.y += Math.sin(t * 47 + 1) * sh; }
    camera.lookAt(tgt); camera.rotateZ(S.roll * D);
    camera.setViewOffset(size.w, size.h, -S.sx * size.w * (1 - narrow), -S.sy * size.h, size.w, size.h);
    camera.updateMatrixWorld(); car.updateMatrixWorld(true); U.uCarInv.value.copy(car.matrixWorld).invert();
    // efeitos
    fu.uK.value = S.refl * (1 - ss(0, .5, S.ex)); fu.uRoad.value = S.streak; fu.uPh.value = phase % 340; floor.visible = S.refl > (weak ? .17 : .01) && camera.position.y > 0;
    if (shadow.userData.u) shadow.userData.u.value = S.shadow * (1 - .55 * S.ex); shadow.visible = S.shadow > .01;
    flow.set(t, S.flow, camera); streaks.set(phase, S.streak, S.speed);
    for (const g of glows) { const on = g.userData.k === 'head' ? head : Math.max(S.tail, user.head); v.setFromMatrixPosition(g.matrixWorld).sub(camera.position); const f = Math.sign(g.userData.z) * -v.z / v.length(); g.visible = on > .01 && S.ex < .1; g.material.opacity = on * ss(-.35, .5, f) * .95; g.scale.setScalar(g.userData.s * (.5 + .6 * ss(0, 1, f))); }
  }
  function frame(dt, force) {
    const moving = S.speed > .001 || S.spin > .001 || S.flow > .01 || S.shake > .01 || U.uHeat.value > .02;
    let sig = ''; if (!moving && !force) { for (const k in S) sig += S[k].toFixed(4) + ','; sig += [user.yaw, user.pitch, user.zoom, user.doors, user.head, U.uSweep.value].map(x => x.toFixed(3)).join() + U.uCaliper.value.getHex() + U.uPaintB.value.getHex() + dpr; if (sig === last) { if (!sharp && dpr < dprMax && ++idle > 9) { sharp = true; setRes(dprMax); renderer.render(scene, camera); } return false; } }
    idle = 0; if (sharp) { sharp = false; setRes(dpr); }
    last = sig; apply(dt); renderer.render(scene, camera);
    // resolução adaptativa. O navegador entrega dt alto quando a placa não acompanha
    if (dt > .026) { slow++; fast = 0; } else { fast++; slow = Math.max(0, slow - .5); }
    if (slow > 30 && dpr > .72) { dpr = Math.max(.72, dpr * .9); slow = 0; resize(); } else if (fast > 600 && dpr < dprMax) { dpr = Math.min(dprMax, dpr * 1.1); fast = 0; resize(); }
    return true;
  }
  resize(); renderer.compile(scene, camera); onProgress(1);
  return { renderer, scene, camera, car, parts, resize, frame, size, gpu, weak, project(a, out) { anchorPos(a, v); const dist = v.distanceTo(camera.position); v.project(camera); out.x = (v.x * .5 + .5) * size.w; out.y = (-v.y * .5 + .5) * size.h; out.z = v.z; out.d = dist; return out; }, info: () => renderer.info.render };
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
  const cam = new THREE.OrthographicCamera(-2.1, 2.1, 3.5, -3.5, 0, 4), env = scene.environment; const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; scene.environment = null;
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
  renderer.setRenderTarget(null); renderer.setClearColor(0, 0); renderer.toneMapping = tm; scene.environment = env;
  const height = (x, z) => { // com o topo da imagem em +z, a direita da câmera é -x
    const i = clamp(Math.round((-x / 2.6 + .5) * (hw - 1)), 0, hw - 1), j = Math.round((z / 6.4 + .5) * (hh - 1)); return j < 0 || j >= hh ? 0 : px[(j * hw + i) * 4] / 255 * 1.3; };
  return { shadowTex: a.texture, height };
}
