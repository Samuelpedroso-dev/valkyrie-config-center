// Matéria da cena. Ruído, montes de sal, sombra, fachos de farol e água levantada pelas rodas.
import * as THREE from 'three';

const FS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
function pass(renderer, rt, frag, uniforms = {}) {
  const m = new THREE.ShaderMaterial({ uniforms, vertexShader: FS, fragmentShader: frag, depthTest: false, depthWrite: false }), s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
  q.frustumCulled = false; s.add(q); const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(s, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); renderer.setRenderTarget(old); m.dispose(); q.geometry.dispose();
}

/* Textura fbm de cinco oitavas que se repete sem emenda.
   R altura, G segunda altura, B e A inclinação da primeira */
export function bakeNoise(renderer) {
  const N = 1024, o = { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping };
  const a = new THREE.WebGLRenderTarget(N, N, o), b = new THREE.WebGLRenderTarget(N, N, { ...o, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 });
  pass(renderer, a, `varying vec2 u;
    float h(vec2 p,float s){p=fract((p+s)*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
    float vn(vec2 p,float f,float s){vec2 i=floor(p),k=fract(p);k=k*k*k*(k*(k*6.-15.)+10.);vec2 j=mod(i+1.,f);i=mod(i,f);return mix(mix(h(i,s),h(vec2(j.x,i.y),s),k.x),mix(h(vec2(i.x,j.y),s),h(j,s),k.x),k.y);}
    float fbm(vec2 p,float s){float a=.5,f=8.,r=0.;for(int i=0;i<5;i++){r+=a*vn(p*f,f,s+f*3.);a*=.5;f*=2.;}return r;}
    void main(){gl_FragColor=vec4(fbm(u,1.),fbm(u,71.),0.,1.);}`);
  pass(renderer, b, `varying vec2 u;uniform sampler2D t;void main(){float e=1./${N}.;vec4 c=texture2D(t,u);
    float x=texture2D(t,u+vec2(e,0.)).r-texture2D(t,u-vec2(e,0.)).r,y=texture2D(t,u+vec2(0.,e)).r-texture2D(t,u-vec2(0.,e)).r;gl_FragColor=vec4(c.rg,vec2(x,y)*16.);}`, { t: { value: a.texture } });
  a.dispose(); return b.texture;
}

// Cópia do céu com o disco do sol contido, para a névoa e os reflexos foscos lerem os mipmaps sem mancha
export function softSky(renderer, sky) {
  const rt = new THREE.WebGLRenderTarget(1024, 512, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  pass(renderer, rt, 'varying vec2 u;uniform sampler2D t;void main(){vec3 c=textureLod(t,u,2.).rgb;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*min(1.,2.1/max(m,.001)),1.);}', { t: { value: sky } }); return rt.texture;
}

/* Luz do sal, a mesma no chão e nos montes */
export const SALT = /* glsl */`
uniform sampler2D uN,uSky;uniform vec3 uL,uSunC;
vec3 skyL(vec3 d,float r){d=normalize(d);return min(textureLod(uSky,vec2(atan(d.z,d.x)*.1591549+.5,asin(clamp(d.y,-1.,1.))*.3183099+.5),r).rgb,vec3(6.));}
float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=r*r,a2=a*a,nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,v),.02),k=a*.5+.0001;float d=nh*nh*(a2-1.)+1.;
  return a2/(3.14159*d*d)*nl/(4.*(nl*(1.-k)+k)*(nv*(1.-k)+k));}
float schlick(float c,float f0){return f0+(1.-f0)*pow(1.-clamp(c,0.,1.),5.);}
// A luz entra no sal, anda por dentro e sai adiante, por isso passa do limite e fica rosada
vec3 sss(vec3 n,vec3 v,float s){float d=dot(n,uL),w=clamp((d+.45)/1.45,0.,1.);vec3 c=uSunC*w*w*mix(.03,1.,s);
  float edge=smoothstep(-.45,.0,d)*smoothstep(.38,.02,d);c+=uSunC*vec3(1.,.36,.34)*edge*.17*mix(.0,1.,s);
  float back=pow(max(dot(-v,uL),0.),5.)*pow(1.-max(dot(n,v),0.),2.);return c+uSunC*vec3(1.,.62,.46)*back*.9;}
// Cristais que acendem e apagam conforme o ângulo da câmera
float glint(vec2 p,vec3 v,float d){vec2 i=floor(p),f=fract(p)-.5;vec3 h=fract(sin(vec3(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3)),dot(i,vec2(419.2,371.9))))*43758.5453);
  float a=fract(h.x+dot(v,(h-.5)*46.));return smoothstep(.965,1.,a)*smoothstep(.34,.05,length(f-(h.yz-.5)*.4))*(1.-smoothstep(.3,1.1,d));}
`;

export function saltUniforms(noise, sky, L) { return { uN: { value: noise }, uSky: { value: sky }, uL: { value: L }, uSunC: { value: new THREE.Color(5.2, 2.35, 1.05) } }; }

/* Montes de sal alinhados, como na colheita do salar. Deixam livre o lado por onde a câmera anda */
export function buildPiles(renderer, u0, weak) {
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, D = Math.PI / 180, list = [];
  for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) {
    const a0 = i * 12.5, b0 = j * 12.5, c = Math.cos(.34), k = Math.sin(.34), x = a0 * c - b0 * k + (rnd() - .5) * 3.2, z = a0 * k + b0 * c + (rnd() - .5) * 3.2, r = Math.hypot(x, z), h = 1.15 + rnd() * 1.5, sp = rnd();
    if (r < 40 || r > 112 || sp < .22) continue; let d = Math.atan2(x, z) / D - 37; d = ((d + 540) % 360) - 180; if (Math.abs(d) < 30) continue;
    list.push([x, z, h, h * (1.55 + rnd() * .35), rnd()]);
  }
  const R = weak ? 26 : 44, H = weak ? 8 : 14, pos = [], idx = [];
  for (let j = 0; j <= H; j++) for (let i = 0; i <= R; i++) { const a = i / R * Math.PI * 2, t = j / H; pos.push(Math.cos(a), t, Math.sin(a)); if (j && i) { const q = j * (R + 1) + i; idx.push(q - 1, q, q - R - 1, q - 1, q - R - 1, q - R - 2); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.instanceCount = list.length;
  const A = new Float32Array(list.length * 4), B = new Float32Array(list.length); list.forEach((q, i) => { A.set(q.slice(0, 4), i * 4); B[i] = q[4]; }); g.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(B, 1));
  const SHAPE = `attribute vec4 aP;attribute float aS;uniform sampler2D uN;
    vec3 shape(vec3 p){float t=p.y,r=pow(1.-t,.86)*(1.+.10*t),n=textureLod(uN,vec2(atan(p.z,p.x)*.1591549*.5+aS,t*.28+aS*3.),2.).r-.48;r+=n*.42*(1.-t)*smoothstep(0.,.12,1.-t);
      return vec3(aP.x+p.x*r*aP.w,(1.-pow(1.-t,1.35))*aP.z*(1.+n*.12)-.02,aP.y+p.z*r*aP.w);}`;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...u0 }, vertexShader: SHAPE + 'varying vec3 p;varying vec4 c;void main(){p=shape(position);c=vec4(position,aS);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: SALT + `varying vec3 p;varying vec4 c;void main(){
      vec3 v=cameraPosition-p;float D=length(v);v/=D;vec3 n=normalize(cross(dFdx(p),dFdy(p)));if(dot(n,v)<0.)n=-n;
      vec3 soft=normalize(vec3(c.x,.78,c.z));n=normalize(mix(soft,n,.25));
      vec2 q=vec2(atan(c.z,c.x)*1.6+c.w*9.,p.y*.9);vec4 a=texture2D(uN,q*.9),b=texture2D(uN,q*3.7);n=normalize(n+vec3(a.b+b.b*.5,a.a*.5,a.a+b.a*.5)*.42);
      float ao=mix(.42,1.,smoothstep(-.02,.7,p.y));vec3 alb=vec3(.86,.80,.78)*(.72+.5*a.r);
      vec3 col=alb*(sss(n,v,1.)*.46+skyL(vec3(n.x,abs(n.y)+.15,n.z),5.)*vec3(.78,.78,1.16)*.70*ao);
      col+=uSunC*ggx(n,v,uL,.62)*schlick(dot(n,v),.04)*.6+uSunC*glint(q*46.,v,length(fwidth(q*46.)))*.5;
      vec3 fog=skyL(vec3(-v.x,.05,-v.z),3.);gl_FragColor=vec4(mix(col,fog,1.-exp(-D*.0082)),1.);}` }));
  m.frustumCulled = false; m.visible = false;
  // Sombra comprida dos montes, projetada uma vez sobre o chão
  const rt = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), sc = new THREE.Scene(), L = u0.uL.value;
  const sm = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, uniforms: { ...u0 }, vertexShader: SHAPE + 'uniform vec3 uL;void main(){vec3 p=shape(position);vec2 q=p.xz-uL.xz/uL.y*max(p.y,0.);gl_Position=vec4(q/120.,0.,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' })); sm.frustumCulled = false; sc.add(sm);
  const cc = new THREE.Color(); renderer.getClearColor(cc); renderer.setClearColor(0, 1); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, new THREE.Camera()); renderer.setRenderTarget(null); renderer.setClearColor(cc, 1); sm.material.dispose();
  return { mesh: m, mask: rt.texture };
}

/* Facho dos faróis, com ruído andando por dentro */
export function buildBeams(noise) {
  const geo = new THREE.CylinderGeometry(1, .055, 1, 40, 10, true); geo.translate(0, .5, 0); geo.rotateX(Math.PI / 2);
  const u = { uN: { value: noise }, k: { value: 0 }, uT: { value: 0 }, uV: { value: 0 }, c: { value: new THREE.Color('#fff1dc') } }, g = new THREE.Group();
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: 'varying vec3 w,n;varying float d;void main(){d=position.z;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(vec3(normal.x/1.75,normal.y/.95,0.));gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec3 w,n;varying float d;uniform sampler2D uN;uniform float k,uT,uV;uniform vec3 c;void main(){vec3 v=normalize(cameraPosition-w);float e=pow(abs(dot(normalize(n),normalize(vec3(v.xy,0.)+1e-4))),2.6)*smoothstep(.02,.35,length(v.xy));
      float s=texture2D(uN,vec2(w.z*.055+uT*(.02+uV*.9),w.y*.16+w.x*.05-uT*.015)).r;float f=exp(-d*3.4)*(1.-smoothstep(.55,1.,d))*smoothstep(0.,.03,d);
      f*=smoothstep(.3,1.6,length(cameraPosition-w));gl_FragColor=vec4(c*k*f*e*(.35+1.5*smoothstep(.28,.72,s)),1.);}` });
  for (const x of [.72, -.72]) { const b = new THREE.Mesh(geo, m); b.position.set(x, .57, 1.98); b.scale.set(1.75, .95, 11); b.rotation.set(.028, x * .05, 0); b.renderOrder = 6; b.frustumCulled = false; g.add(b); }
  g.visible = false; return { g, u };
}

/* Água levantada pelas rodas de trás. Cada gota nasce no pneu, herda parte da velocidade, cresce e some */
export function buildSpray(n, wheels) {
  const a = new Float32Array(n * 3), b = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const w = wheels[i % wheels.length]; a.set([w[0], w[1], w[2]], i * 3); b.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aR', new THREE.BufferAttribute(b, 4));
  const u = { uT: { value: 0 }, k: { value: 0 }, px: { value: 600 }, uPh: { value: 0 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: `attribute vec4 aR;uniform float uT,k,px,uPh;varying vec4 c;void main(){
      float life=.55+aR.y*.5,cy=uT/life+aR.x,t=fract(cy),id=floor(cy),r1=fract(sin(id*12.9+aR.z*78.2)*4375.5),r2=fract(sin(id*39.3+aR.w*11.1)*2375.5),s=t*life,fog=step(.42,aR.w);
      vec3 p=position;float side=sign(p.x);p.x+=(r1-.5)*.26+side*s*(.2+r2*1.1)*k;p.y+=s*(1.1+r1*2.6)*k-1.9*s*s;p.y=max(p.y,.03);
      p.z-=k*(s*7.5+s*s*9.)*(.55+r2*.6); // herda parte do movimento e vai ficando para trás
      vec4 w=modelMatrix*vec4(p,1.),v=viewMatrix*w;gl_Position=projectionMatrix*v;
      float size=mix(.012+.01*r2,.10+t*.75,fog);gl_PointSize=clamp(px*size/max(-v.z,.1),1.,190.);
      // cor vem das luminárias do teto e das lanternas
      float z=abs(fract((w.z+uPh)/6.)-.5)*6.;float lamp=mix(.35+.9*exp(-max(z-1.2,0.)*max(z-1.2,0.)*.22),.75,k);vec3 col=vec3(1.,.82,.62)*lamp+vec3(1.,.10,.04)*1.1*exp(-abs(w.z+2.6)*.9);
      float al=smoothstep(0.,.06,t)*pow(1.-t,1.6)*k*smoothstep(.5,2.4,-v.z);c=vec4(col*mix(.9,.075,fog),al);}`,
    fragmentShader: 'varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c.rgb*c.a*exp(-r*r*3.2)*smoothstep(1.,.7,r),1.);}' }));
  m.frustumCulled = false; m.renderOrder = 8; m.visible = false; m.layers.set(1); return { mesh: m, u };
}
