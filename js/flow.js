// Linhas de ar que contornam a lataria de verdade, a partir do mapa de altura do modelo.
import * as THREE from 'three';

export function buildFlow(height, weak) {
  const N = weak ? 78 : 130, K = 110, under = 14, pos = [], dir = [], att = [], idx = [];
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const z0 = 4.6, z1 = -6.4, dz = (z1 - z0) / (K - 1);
  for (let l = 0; l < N + under; l++) {
    const low = l >= N, x0 = low ? ((l - N) / (under - 1) - .5) * 1.5 : ((l % 26) / 25 - .5) * 2.5 + (rnd() - .5) * .05, layer = low ? 0 : Math.floor(l / 26), y0 = low ? .06 : .05 + layer * .16 + rnd() * .05;
    const ys = [], xs = [], sp = [];
    for (let i = 0; i < K; i++) {
      const z = z0 + dz * i;
      if (low) { const k = Math.max(0, (-1.2 - z)); ys.push(.07 + Math.min(.55, k * .3) + .03 * Math.sin(z * 2 + l)); xs.push(x0 * (1 + Math.min(.35, k * .16))); continue; }
      let h = 0; for (let q = -5; q <= 5; q++) h = Math.max(h, height(x0, z + q * .05) * (1 - Math.abs(q) * .05)); ys.push(h); xs.push(x0);
    }
    if (!low) { // suaviza a silhueta e empilha as camadas por cima
      for (let r = 0; r < 5; r++) { const c = ys.slice(); for (let i = 1; i < K - 1; i++) ys[i] = Math.max(c[i] * .92, (c[i - 1] + c[i] * 1.2 + c[i + 1]) / 3.2); }
      for (let i = 0; i < K; i++) { const h = ys[i], z = z0 + dz * i, w = Math.max(0, -2.2 - z); ys[i] = h + .035 + y0 * (1 - h / 2.4) + Math.sin(z * 3.1 + l * 1.7) * .035 * w * (h < .3 ? 1 : .5); xs[i] = x0 + Math.sin(z * 2.3 + l) * .03 * w; }
      for (let r = 0; r < 3; r++) { const c = ys.slice(); for (let i = 1; i < K - 1; i++) ys[i] = (c[i - 1] + c[i] * 2 + c[i + 1]) / 4; }
    }
    const seed = rnd(), b = pos.length / 3;
    for (let i = 0; i < K; i++) {
      const j = Math.min(K - 1, i + 1), h = Math.max(0, i - 1), d = new THREE.Vector3(xs[j] - xs[h], ys[j] - ys[h], dz * (j - h)).normalize(), fast = Math.min(1, Math.max(0, (ys[i] - y0 - .03) * .55 + Math.abs(d.y) * .75));
      for (const s of [-1, 1]) { pos.push(xs[i], ys[i], z0 + dz * i); dir.push(d.x, d.y, d.z); att.push(s, i / (K - 1), seed, low ? 1 : fast); }
      if (i) { const a = b + i * 2; idx.push(a - 2, a - 1, a, a, a - 1, a + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(dir, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(att, 4)); g.setIndex(idx);
  const u = { uT: { value: 0 }, uO: { value: 0 }, uCam: { value: new THREE.Vector3() } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `attribute vec3 aD;attribute vec4 aA;varying vec4 vA;uniform vec3 uCam;void main(){vA=aA;vec4 w=modelMatrix*vec4(position,1.);vec3 v=uCam-w.xyz;float d=length(v);vec3 s=normalize(cross(aD,v));w.xyz+=s*aA.x*(.0022+.00055*d)*(.7+aA.w*.7);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec4 vA;uniform float uT,uO;void main(){
      float grow=smoothstep(vA.y-.12,vA.y,uO*1.15);
      float p=fract(vA.y*1.6-uT*(.34+vA.w*.12)+vA.z); float dash=pow(p,5.);
      vec3 c=mix(vec3(.45,.72,1.),mix(vec3(.75,1.,.35),vec3(1.,.62,.16),smoothstep(.55,1.,vA.w)),smoothstep(.12,.6,vA.w));
      float e=smoothstep(0.,.08,vA.y)*(1.-smoothstep(.72,1.,vA.y));
      gl_FragColor=vec4(c,(.07+dash*.8)*e*grow*(1.-abs(vA.x)*.5));}` }));
  m.frustumCulled = false; m.renderOrder = 7; m.visible = false;
  return { mesh: m, set(t, o, cam) { m.visible = o > .01; u.uT.value = t; u.uO.value = o; u.uCam.value.copy(cam.position); } };
}

export function buildStreaks(n) {
  const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; g.setAttribute('position', p.attributes.position);
  const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const s = Math.random() < .5 ? -1 : 1, up = Math.random(); a.set([s * (2.6 + Math.random() * 7), .05 + up * up * 4.5, Math.random(), Math.random()], i * 4); }
  g.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const u = { uP: { value: 0 }, uO: { value: 0 }, uS: { value: 0 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `attribute vec4 aI;uniform float uP,uS;varying float vX,vK,vC;void main(){float L=.3+uS*(3.+aI.w*5.);float z=mod(aI.z*60.-uP*(.8+aI.w*.5),60.)-34.;vX=position.x;vC=aI.w;vec3 w=vec3(aI.x,aI.y+position.y*(.006+.009*aI.w)*clamp(length(vec3(aI.x,aI.y,z)-cameraPosition)/9.,.12,1.4),z+position.x*L);vK=smoothstep(-34.,-10.,z)*(1.-smoothstep(14.,26.,z));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `uniform float uO;varying float vX,vK,vC;void main(){float a=(1.-pow(abs(vX)*2.,2.))*vK*uO;vec3 c=mix(vec3(.7,.85,1.),vec3(1.,.55,.3),step(.82,vC));gl_FragColor=vec4(c,a*.8);}` }));
  m.frustumCulled = false; m.renderOrder = 6; m.visible = false;
  return { mesh: m, set(ph, o, s) { m.visible = o > .01; u.uP.value = ph; u.uO.value = o; u.uS.value = s; } };
}
