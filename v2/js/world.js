// Cenários. Céu do amanhecer, túnel de estrada, chão molhado, letreiros, névoa e poeira.
import * as THREE from 'three';
import { U } from './materials.js';
import { SALT } from './effects.js';

const NOISE = `float h2(vec2 p){p=fract(p*vec2(127.31,311.77));p+=dot(p,p+34.45);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}`;
export const SUN = new THREE.Vector3(Math.sin(1.2), .075, Math.cos(1.2)).normalize();

// Céu desenhado uma vez numa textura panorâmica, depois serve de fundo e de luz
export function bakeSky(renderer) {
  const rt = new THREE.WebGLRenderTarget(4096, 2048, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const m = new THREE.ShaderMaterial({ uniforms: { sun: { value: SUN } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: NOISE + `varying vec2 u;uniform vec3 sun;
    vec3 sky(vec3 d){float y=max(d.y,0.),c=max(dot(normalize(d.xz),normalize(sun.xz)),-1.)*.5+.5,s=max(dot(d,sun),0.);float n=pow(c,3.);
      vec3 hz=mix(vec3(1.05,.70,.52),vec3(1.7,.80,.34),n);vec3 mid=mix(vec3(.26,.46,.92),vec3(.55,.50,.66),n);vec3 up=vec3(.045,.135,.46);
      vec3 k=mix(hz,mid,smoothstep(0.,.17,y));k=mix(k,up,smoothstep(.08,.72,y));
      k+=vec3(1.5,.55,.16)*pow(s,14.)*.7+vec3(2.4,1.1,.4)*pow(s,130.)*1.3;
      return k;}
    void main(){float ph=(u.x-.5)*6.28318,th=(u.y-.5)*3.14159;vec3 d=vec3(cos(ph)*cos(th),sin(th),sin(ph)*cos(th));vec3 e=vec3(d.x,abs(d.y),d.z);
      vec3 c=sky(e);float s=max(dot(e,sun),0.);
      vec2 q=e.xz/(e.y+.09);vec2 w=q*vec2(.55,.55);w=vec2(dot(w,vec2(.83,.55)),dot(w,vec2(-.55,.83))*2.8);
      float f=fbm(w*.7+fbm(w*.35)*1.3),dn=smoothstep(.46,.8,f)*smoothstep(.02,.11,e.y)*(1.-smoothstep(.55,.95,e.y)*.7);
      float n=pow(max(dot(normalize(d.xz),normalize(sun.xz)),-1.)*.5+.5,2.2);
      vec3 cl=mix(vec3(1.45,.92,.72),vec3(1.9,.85,.45),n*(1.-smoothstep(.0,.6,e.y)*.65));cl*=.82+.5*smoothstep(.75,.45,f);c=mix(c,cl,dn*.82);
      c+=vec3(90.,50.,20.)*smoothstep(.99970,.99995,s)*(1.-dn*.6);
      float a=ph*3.;float ridge=.012+.05*fbm(vec2(a*1.7+9.,1.))*fbm(vec2(a*.6+2.,7.))*1.9;float r2=.006+.03*fbm(vec2(a*2.6+31.,3.));
      vec3 far_=mix(c,mix(vec3(.20,.25,.50),vec3(.62,.32,.26),n),.75);c=mix(c,far_,smoothstep(.0015,-.0015,e.y-ridge));c=mix(c,far_*.62,smoothstep(.0012,-.0012,e.y-r2));
      if(d.y<0.)c*=.55;
      gl_FragColor=vec4(c,1.);}` });
  const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); renderer.setRenderTarget(rt); renderer.render(s, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); renderer.setRenderTarget(null); m.dispose();
  rt.texture.mapping = THREE.EquirectangularReflectionMapping; return rt.texture;
}

const LAMPS = `vec3 lamps(vec3 p){ // duas fileiras de luminárias, período de 6 m
  vec3 c=vec3(0.);float z=abs(fract((p.z+uPh)/6.)-.5)*6.;float g=exp(-max(z-1.2,0.)*max(z-1.2,0.)*mix(.22,.05,uSm));
  for(int i=0;i<2;i++){float x=i==0?-1.7:1.7;vec2 d=vec2(p.x-x,p.y-4.55);c+=1./(.55+dot(d,d)*.62)*mix(g,.6,uSm*.5);}return c;}`;

export function buildTunnel(noise) {
  const u = { uN: { value: noise }, uPh: { value: 0 }, uSm: { value: 0 }, uK: { value: 0 }, uRail: { value: new THREE.Color('#ff3b14') }, uLamp: { value: new THREE.Color('#ffd9b0') } };
  const geo = new THREE.CylinderGeometry(6.3, 6.3, 240, 56, 1, true, 0, Math.PI); geo.rotateX(Math.PI / 2); geo.rotateZ(Math.PI / 2 * 0);
  { const p = geo.attributes.position; let lo = 1e9; for (let i = 0; i < p.count; i++) lo = Math.min(lo, p.getY(i)); if (lo < -1) { geo.rotateZ(-Math.PI / 2); lo = 1e9; for (let i = 0; i < p.count; i++) lo = Math.min(lo, p.getY(i)); if (lo < -1) geo.rotateZ(Math.PI); } for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0, p.getY(i)) * .82); p.needsUpdate = true; }
  const wall = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: `uniform sampler2D uN;uniform float uPh,uSm,uK;uniform vec3 uRail,uLamp;varying vec3 p;` + LAMPS + `void main(){
      vec2 w=vec2(p.z+uPh,p.y);float ang=atan(p.y,abs(p.x));float blur=uSm;
      vec4 A=texture2D(uN,vec2(w.x*.1125,ang*.875)),F=texture2D(uN,vec2(w.x*.55,ang*4.));float n=mix(A.r+(F.r-.48)*.35,texture2D(uN,vec2(w.x*.006,ang*.875)).r,blur);
      float seam=(1.-smoothstep(.0,.05+blur*.5,abs(fract(w.x/3.)-.5)*3.))*(1.-blur*.85);
      vec3 base=vec3(.105,.10,.098)*(.55+n*.9)*(1.-seam*.6)*(1.+(A.a*.8+F.a*1.3)*(1.-blur));
      float low=1.-smoothstep(1.55,1.6,p.y);base=mix(base,vec3(.028,.03,.034),low*.85);
      vec3 c=base*lamps(p)*uLamp*4.2;
      c+=uRail*(1.-smoothstep(.025,.06,abs(p.y-1.62)))*2.6;c+=uRail*exp(-abs(p.y-1.62)*3.2)*.05;
      float dz=abs(p.z-cameraPosition.z);c*=exp(-dz*.014);c+=uLamp*.05*(1.-exp(-dz*.022));
      gl_FragColor=vec4(c*uK,1.);}` })); wall.frustumCulled = false;
  // luminárias
  const n = 26, lg = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(.34, 3.0); b.rotateX(Math.PI / 2); lg.index = b.index; lg.setAttribute('position', b.attributes.position); const a = new Float32Array(n * 2 * 2); for (let i = 0; i < n * 2; i++) a.set([i % 2 ? 1.7 : -1.7, Math.floor(i / 2)], i * 2); lg.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 2)); lg.instanceCount = n * 2;
  const lamp = new THREE.Mesh(lg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: 'attribute vec2 aI;uniform float uPh;varying float d;void main(){float z=mod(aI.y*6.-uPh+3.,156.)-78.;vec4 w=vec4(position.x+aI.x,4.62,position.z+z,1.);d=abs(z);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'uniform vec3 uLamp;uniform float uK;varying float d;void main(){gl_FragColor=vec4(uLamp*9.*uK*exp(-d*.014),1.);}' })); lamp.frustumCulled = false;
  const ex = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float k;void main(){float r=length(u);float a=exp(-r*r*5.);gl_FragColor=vec4(vec3(1.,.74,.5)*(a*2.4+exp(-r*r*20.)*9.+exp(-r*r*70.)*14.)*k,min(1.,a*1.1)*min(k*3.,1.)*(1.-smoothstep(.55,1.,r)));}' })); ex.rotation.y = Math.PI; ex.renderOrder = 2;
  const g = new THREE.Group(); g.add(wall, lamp, ex); g.visible = false;
  return { g, set(k, ph, sm, exit) { g.visible = k > .005; u.uK.value = k; u.uPh.value = ph; u.uSm.value = sm; const z = 95 * Math.pow(1 - exit, 1.6) + 9; ex.position.set(0, 2.3, z); ex.scale.setScalar(16); ex.material.uniforms.k.value = exit > 0 ? .25 + exit * 1.2 : 0; ex.visible = exit > .001; } };
}

export function buildFloor(reflTex, salt, pile) {
  const u = { ...salt, uPile: { value: pile }, uSM: { value: null }, uSMx: { value: new THREE.Matrix4() }, uSunD: { value: SUN }, uTx: { value: .8 }, t: { value: reflTex }, res: { value: new THREE.Vector2(1, 1) }, uPh: { value: 0 }, uSm: { value: 0 }, uTun: { value: 0 }, uSalt: { value: 0 }, uRefl: { value: 1 }, uLod: { value: 1.6 }, uLamp: { value: new THREE.Color('#ffd9b0') }, uRail: { value: new THREE.Color('#ff3b14') }, uStrips: U.uStrips, uStripC: U.uStripC, sT: { value: null }, uSh: { value: 1 }, uHeadK: { value: 0 }, uEx: { value: 0 }, uTime: U.uTime };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: `uniform sampler2D t,sT,uPile;uniform sampler2DShadow uSM;uniform mat4 uSMx;uniform vec2 res;uniform float uPh,uSm,uTun,uSalt,uRefl,uLod,uSh,uHeadK,uTime,uEx,uTx;uniform vec3 uLamp,uRail,uSunD;uniform vec4 uStrips[4],uStripC[4];varying vec3 p;` + SALT + LAMPS + `
    float ign(vec2 q){return fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715))));}
    float h2(vec2 q){q=fract(q*vec2(127.31,311.77));q+=dot(q,q+34.45);return fract(q.x*q.y);}
    vec4 crust(vec2 q){vec2 i=floor(q),f=fract(q),A=vec2(0.),B=vec2(0.);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=g+vec2(h2(i+g),h2(i+g+17.))*.8+.1-f;float d=length(o);if(d<a){b=a;B=A;a=d;A=o;id=h2(i+g+5.);}else if(d<b){b=d;B=o;}}return vec4(b-a,normalize(A+1e-5)-normalize(B+1e-5),id);}
    // Sombra do carro, cinco leituras filtradas. A borda abre conforme se afasta de quem a projeta
    float sun(vec3 q){float s=1.-texture2D(uPile,q.xz/240.+.5,.6).r;vec4 k=uSMx*vec4(q,1.);if(abs(k.x-.5)>.5||abs(k.y-.5)>.5||k.z>1.)return s;
      float far=clamp((dot(q.xz,-normalize(uL.xz))-.6)*.35,0.,3.),r=(1.6+far*7.)/2048.,a=ign(gl_FragCoord.xy)*6.283,c=0.;
      for(int i=0;i<5;i++){float f=float(i),d=sqrt((f+.5)/5.)*r;c+=texture(uSM,vec3(k.xy+vec2(cos(a+f*2.4),sin(a+f*2.4))*d,k.z-.0012));}return s*c*.2;}
    // Rastro dos pneus. x presença, y altura do desenho da banda, z inclinação da borda
    vec3 track(vec2 q,float fade){if(q.y>-1.1)return vec3(0.);float bend=(texture2D(uN,vec2(q.y*.004,.37)).r-.48)*3.*smoothstep(-5.,-30.,q.y),x=q.x-bend,s=sign(x);x=abs(x)-uTx;float W=.165,on=smoothstep(-1.1,-1.7,q.y)*fade;
      float inn=smoothstep(W,W-.025,abs(x)),zz=fract(q.y*7.+abs(x)*5.),tr=smoothstep(.0,.12,zz)*smoothstep(.62,.5,zz)*(1.-smoothstep(.018,.008,abs(abs(x)-.07)));
      return vec3(inn*on,tr*inn*on,s*sign(x)*smoothstep(.05,.0,abs(abs(x)-W))*on);}
    void main(){
      vec2 uv=gl_FragCoord.xy/res;uv.x=1.-uv.x;vec3 v=cameraPosition-p;float D=length(v);v/=D;float fr=pow(1.-max(v.y,0.),4.);
      vec2 w=vec2(p.x,p.z+uPh);float wet,lod;vec3 base;vec2 off=vec2(0.);vec3 add=vec3(0.);float sh=0.;if(abs(p.x)<2.1&&abs(p.z)<3.5)sh=texture2D(sT,vec2(p.x/4.2+.5,.5-p.z/7.)).r*uSh;
      if(uSalt>.5){
        // Crosta de sal em placas, com a borda erguida, e uma lâmina d'água parada entre elas
        vec2 q=p.xz;vec4 a=texture2D(uN,q/97.),b=texture2D(uN,q/19.+.31),f=texture2D(uN,q/1.7),g=texture2D(uN,q/.43);float near=smoothstep(26.,4.,D),mid=smoothstep(80.,20.,D);
        vec2 qq=q*.52+(b.rg-.48)*.7+(f.rg-.48)*.10;vec4 ce=crust(qq);float aa=length(fwidth(qq)),wd=max(.075,aa*1.3)+.05*(f.g-.4);
        float rg=(1.-smoothstep(0.,wd,ce.x))*mix(.35,1.,smoothstep(.36,.58,b.g))*min(1.,.09/max(aa,.02));
        float film=1.-smoothstep(.46,.60,a.r*.55+b.r*.45+(f.r-.48)*.05-.10*smoothstep(12.,3.,length(q)));
        float dry=clamp(max(1.-film,smoothstep(.25,.6,rg+(f.r-.48)*.5)),0.,1.);
        vec3 tk=track(q,smoothstep(-46.,-14.,q.y)*(.25+.75*smoothstep(40.,16.,D)))*(.35+.65*dry);
        vec2 sl=ce.yz*rg*(1.-rg)*2.6*mid+(f.ba*.55*mid+g.ba*.8*near)*dry+b.ba*.25*dry;sl+=vec2(tk.z*.8*near,(tk.y-.4)*tk.x*.3*near);
        vec3 n=normalize(vec3(-sl.x,1.,-sl.y));
        float rip=texture2D(uN,q*vec2(.31,.37)+uTime*.012).r+texture2D(uN,q*vec2(.53,.61)-uTime*.010).r-.96;off=vec2(rip*.0016,rip*.004)*exp(-D*.05);
        float rough=mix(.06,.85,dry),S=sun(p);
        vec3 alb=vec3(.93,.92,.91)*(.80+.16*ce.w+.22*(g.r-.48)*near+.30*(f.r-.48))*(1.-tk.x*.22)*(1.-tk.y*.14);
        vec3 amb=skyL(vec3(-.3,.9,-.3),6.)*(1.-sh*.8)*1.15;
        vec3 lit=alb*(sss(n,v,S)*.62+amb);
        base=mix(lit*.42*vec3(.80,.93,1.),lit,dry);
        add=uSunC*ggx(n,v,uSunD,max(rough,.12))*schlick(dot(n,v),.03)*S;
        add+=uSunC*glint(q*58.,v,length(fwidth(q*58.)))*dry*S*.5*near;
        wet=.95*mix(.42,1.,fr)*(1.-dry*.97);lod=.15+rough*2.;
      } else {
        vec4 A=texture2D(uN,w*vec2(.069,.0525)),B=texture2D(uN,vec2(w.x*.1125,w.y*.0038));vec4 F=texture2D(uN,w*.62);vec3 tk=track(p.xz,.8*uTun);
        float n=mix(A.r,B.r,uSm)+(F.r-.48)*.10*(1.-uSm);float pud=smoothstep(.30,.66,n)*(1.-tk.x*.55);
        float fine=mix(F.r+(F.g-.48)*.8,texture2D(uN,vec2(w.x*3.2,w.y*.05)).r,max(uSm,smoothstep(8.,20.,D)));fine=clamp((fine-.48)*2.2+.5,0.,1.);
        vec2 sl=(A.ba*.3+F.ba)*(1.-uSm)*(1.-pud*.85)*smoothstep(26.,5.,D);off=vec2(-sl.x*.010,(fine-.5)*.012*(1.-pud*.8)+sl.y*.022);
        wet=mix(.5,.95,pud)*mix(.35,1.,fr);lod=mix(2.6,.7,pud);
        vec3 pc=vec3(0.);for(int i=0;i<4;i++){vec2 q=max(abs(p.xz-uStrips[i].xy)-uStrips[i].zw,0.);pc+=uStripC[i].rgb*uStripC[i].a*exp(-dot(q,q)*.24)*min(1.,uStrips[i].z*uStrips[i].w*.7);}
        base=vec3(.017,.018,.02)*(.75+fine*.35)*(1.-pud*.55)*pc*(1.+sl.x*.6);
        if(uTun>0.){vec3 lp=lamps(vec3(p.x,.0,p.z));vec3 asp=vec3(.055,.054,.056)*(.55+fine*.8)*(1.-pud*.5);
          float ln=smoothstep(.07,.05,abs(abs(p.x)-3.1))+smoothstep(.06,.04,abs(p.x-0.))*step(.5,fract(w.y/7.))*step(.8,abs(p.x)+1.)*(1.-uSm*.55);
          asp=mix(asp,vec3(.5,.47,.42)*(.7+.6*fine),ln*.8);float hd=uHeadK*exp(-pow(max(0.,abs(p.x)-.9-(p.z-2.)*.10),2.)*1.1)*smoothstep(2.1,4.,p.z)*exp(-(p.z-2.)*.085);
          base=(asp*lp*uLamp*3.4+asp*vec3(1.,.97,.9)*hd*3.4)*uTun;float zE=95.*pow(1.-uEx,1.6)+9.;base+=vec3(1.,.70,.42)*step(.001,uEx)*(.08+uEx*uEx*1.6)*exp(-max(0.,zE-p.z)*mix(.10,.16,uEx))*exp(-p.x*p.x*.045)*(.7+fine*.5);}
      }
      vec3 r=vec3(0.);float px_=(1.+lod*2.2);
      for(int i=0;i<6;i++){float a=float(i)*2.4+.5,q=sqrt((float(i)+.5)/6.)*px_;r+=textureLod(t,uv+off+vec2(cos(a),sin(a)*1.9)*q/res,lod*uLod*.55).rgb;}r/=6.;
      vec3 c=base*(1.-sh*(uSalt>.5?.65:.95))+r*wet*uRefl*(1.-sh*.35)+add;
      if(uSalt<.5)c*=uTun>0.?exp(-D*.012):1.-smoothstep(16.,46.,D);
      else c=mix(c,skyL(vec3(-v.x,.03,-v.z),3.),(1.-exp(-D*.0062))*.9); // névoa com a cor do próprio céu
      gl_FragColor=vec4(c,1.);}` })); m.rotation.x = -Math.PI / 2; m.frustumCulled = false; return { mesh: m, u };
}

// Letreiros que moram dentro da cena, atrás do carro
export function buildTitles(list, refl) {
  const g = new THREE.Group(), items = [];
  for (const d of list) {
    const c = document.createElement('canvas'); c.width = 2048; const x = c.getContext('2d'); let fs = 600;
    const setF = () => { x.font = `${d.weight || 800} ${fs}px Anybody`; try { x.fontStretch = d.stretch || 'ultra-expanded'; } catch { } }; setF(); let mt = x.measureText(d.text); fs *= 1960 / mt.width; c.height = 8; setF(); mt = x.measureText(d.text); const asc = mt.actualBoundingBoxAscent, desc = Math.max(4, mt.actualBoundingBoxDescent), H = Math.ceil(asc + desc + 16); c.height = H; setF(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(d.text, 1024, asc + 8);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    const geo = new THREE.PlaneGeometry(1, H / 2048); geo.translate(0, H / 4096, 0);
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { t: { value: t }, c: { value: new THREE.Color(d.color || '#ece6dc') }, k: { value: 0 }, w: { value: 1 }, sw: { value: 0 } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D t;uniform vec3 c;uniform float k,w,sw;void main(){float a=texture2D(t,vec2((u.x-.5)/w+.5,u.y)).r;if(abs(u.x-.5)>.5*w)a=0.;if(a*k<.02)discard;
        float s=smoothstep(sw-.5,sw,1.-abs(u.x-.5)*2.);gl_FragColor=vec4(c*(.55+.45*u.y),a*min(k,1.)*s);}` }));
    m.visible = false; m.renderOrder = 1; g.add(m); items.push({ ...d, m, ratio: H / 2048 });
  }
  return { g, items };
}

export function buildHaze() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, c: { value: new THREE.Color() }, uT: U.uTime }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: NOISE + 'varying vec2 u;uniform float k,uT;uniform vec3 c;void main(){float r=length(u*vec2(1.,1.));float n=.6+.6*fbm(u*vec2(2.2,3.)+vec2(uT*.03,-uT*.012));gl_FragColor=vec4(c*k*n*pow(max(0.,1.-r),2.2),1.);}' }));
  m.renderOrder = 0; return m;
}

export function buildDust(n) {
  const a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const u = { uT: U.uTime, k: { value: 0 }, c: { value: new THREE.Color('#ffe9d0') }, rise: { value: .05 }, px: { value: 600 }, o: { value: new THREE.Vector3() } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'uniform float uT,rise,px;uniform vec3 o;varying float a;void main(){vec3 q=position;vec3 w=vec3(mod(q.x*9.+sin(uT*.2+q.y*40.)*.4-o.x+4.5,9.)-4.5,mod(q.y*3.6+uT*rise*(.4+q.x),3.6),mod(q.z*9.+cos(uT*.17+q.x*40.)*.4-o.z+4.5,9.)-4.5)+vec3(o.x,0.,o.z);vec4 v=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*v;float s=px*(.004+.011*fract(q.x*77.))/-v.z;gl_PointSize=clamp(s,1.,26.);a=min(1.,s*.5)*(.3+.7*fract(q.z*91.))*smoothstep(.2,.9,-v.z);}', fragmentShader: 'uniform float k;uniform vec3 c;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*a*k*smoothstep(1.,.2,r),1.);}' })); m.frustumCulled = false; m.renderOrder = 8; m.layers.set(1);
  return { mesh: m, u };
}
