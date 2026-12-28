// Lente e laboratório. Oclusão, desfoque de movimento, raios de sol, foco, brilho anamórfico, aberração, granulação e correção de cor.
import * as THREE from 'three';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mat = (uniforms, fs) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false });

export function createPost(renderer, weak) {
  const HF = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  const main = new THREE.WebGLRenderTarget(4, 4, { ...HF, depthBuffer: true, samples: weak ? 2 : 4 }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const N = weak ? 5 : 6, down = [], up = []; for (let i = 0; i < N; i++) { down.push(new THREE.WebGLRenderTarget(4, 4, HF)); up.push(new THREE.WebGLRenderTarget(4, 4, HF)); }
  const sa = new THREE.WebGLRenderTarget(4, 4, HF), sb = new THREE.WebGLRenderTarget(4, 4, HF);
  const ao = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), ao2 = ao.clone(), mix_ = new THREE.WebGLRenderTarget(4, 4, HF), ray = new THREE.WebGLRenderTarget(4, 4, HF), ray2 = new THREE.WebGLRenderTarget(4, 4, HF);
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  const V2 = () => ({ value: new THREE.Vector2() }), T = () => ({ value: null }), F = v => ({ value: v });
  const M4 = () => ({ value: new THREE.Matrix4() });
  // Oclusão em meia resolução. Oito amostras em espiral a partir da profundidade
  const mA = mat({ dp: T(), iP: M4(), p: V2(), pr: F(1) }, `uniform sampler2D dp;uniform mat4 iP;uniform vec2 p;uniform float pr;varying vec2 u;
    vec3 P(vec2 q){float z=texture2D(dp,q).r;vec4 v=iP*vec4(vec3(q,z)*2.-1.,1.);return v.xyz/v.w;}
    void main(){float z=texture2D(dp,u).r;if(z>.99999){gl_FragColor=vec4(1.);return;}
      vec3 c=P(u),l=P(u-vec2(p.x,0.)),r=P(u+vec2(p.x,0.)),b=P(u-vec2(0.,p.y)),t=P(u+vec2(0.,p.y));
      vec3 dx=abs(l.z-c.z)<abs(r.z-c.z)?c-l:r-c,dy=abs(b.z-c.z)<abs(t.z-c.z)?c-b:t-c,n=normalize(cross(dx,dy));float D=-c.z;
      float R=.42,s=clamp(R*pr/D,.004,.16),a=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.283,o=0.;
      for(int i=0;i<8;i++){float f=(float(i)+.6)/8.,g=a+float(i)*2.4;vec3 d=P(u+vec2(cos(g)*p.x/p.y,sin(g))*f*s)-c;float L=dot(d,d);o+=max(dot(n,d)/sqrt(L+1e-5)-.12-.004*D,0.)*smoothstep(R*R*2.2,R*R*.35,L);}
      gl_FragColor=vec4(mix(1.-clamp(o/8.*2.1,0.,.82),1.,smoothstep(22.,42.,D)),clamp(D/60.,0.,1.),0.,1.);}`);
  const mAB = mat({ t: T(), p: V2() }, `uniform sampler2D t;uniform vec2 p;varying vec2 u;void main(){vec2 c=texture2D(t,u).rg;float s=0.,w=0.;for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){vec2 q=texture2D(t,u+(vec2(x,y)-.5)*p).rg;float k=max(.002,1.-abs(q.g-c.g)*160.);s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`);
  // Raios de sol. Só o céu acende, o resto tapa, e o desfoque radial espalha a partir do sol
  const mR = mat({ t: T(), dp: T(), sun: V2(), asp: F(1) }, `uniform sampler2D t,dp;uniform vec2 sun;uniform float asp;varying vec2 u;void main(){vec2 d=(sun-u)/18.;vec3 c=vec3(0.);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),w=1.;
      for(int i=0;i<18;i++){vec2 q=u+d*(float(i)+j)*.92;float s=step(.99999,texture2D(dp,q).r)*smoothstep(.34,.0,length((q-sun)*vec2(asp,1.)));c+=min(texture2D(t,q).rgb,vec3(7.))*s*w;w*=.955;}gl_FragColor=vec4(c/18.,1.);}`);
  const mRB = mat({ t: T(), p: V2() }, `uniform sampler2D t;uniform vec2 p;varying vec2 u;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture2D(t,u+vec2(x,y)*p*1.4).rgb;gl_FragColor=vec4(c/9.,1.);}`);
  // Junta tudo. A posição no mundo sai da profundidade e vai para o quadro anterior, e a diferença diz para onde borrar. O carro fica fora da máscara
  const mM = mat({ t: T(), dp: T(), ao: T(), ry: T(), iVP: M4(), pVP: M4(), mv: F(0), mk: F(0), aoK: F(1), rk: F(0), rc: { value: new THREE.Color('#ffc48a') }, tP: { value: new THREE.Vector4() }, tN: { value: new THREE.Vector4() } }, `uniform sampler2D t,dp,ao,ry;uniform mat4 iVP,pVP;uniform float mv,mk,aoK,rk;uniform vec3 rc;uniform vec4 tP,tN;varying vec2 u;
    vec3 W(vec2 q){vec4 w=iVP*vec4(vec3(q,texture2D(dp,q).r)*2.-1.,1.);return w.xyz/w.w;}
    float car(vec3 w){vec3 a=abs(w-vec3(0.,.67,-.05))-vec3(1.12,.655,2.62);float k=step(max(a.x,max(a.y,a.z)),0.);vec3 q=w-tP.xyz; // o letreiro anda junto com o carro
      if(tP.w>0.&&abs(dot(q.xz,tN.xy))<.05&&abs(dot(q.xz,vec2(tN.y,-tN.x)))<tP.w&&q.y>0.&&q.y<tN.z)k=1.;return k;}
    void main(){vec3 c=texture2D(t,u).rgb;
      if(mk>.0001){vec3 w=W(u);if(car(w)<.5){vec4 q=pVP*vec4(w+vec3(0.,0.,mv),1.);vec2 d=(u-(q.xy/q.w*.5+.5))*mk;float l=length(d);if(q.w>.05&&l>.0006){d*=min(1.,.13/l);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),n=1.;
        for(int i=0;i<8;i++){vec2 o=clamp(u+d*((float(i)+j)/8.-.5),.001,.999);float k=1.-car(W(o));c+=texture2D(t,o).rgb*k;n+=k;}c/=n;}}}
      float o=texture2D(ao,u).r,l=max(c.r,max(c.g,c.b));c*=mix(1.,o,aoK*(1.-smoothstep(1.2,4.,l)));
      if(rk>.001)c+=texture2D(ry,u).rgb*rc*rk;gl_FragColor=vec4(c,1.);}`);
  const mD = mat({ t: T(), p: V2(), first: F(0) }, `uniform sampler2D t;uniform vec2 p;uniform float first;varying vec2 u;
    vec3 s(vec2 o){vec3 c=min(texture2D(t,u+o*p).rgb,vec3(24.));return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c;}
    void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.1875;gl_FragColor=vec4(c,1.);}`);
  const mU = mat({ t: T(), b: T(), p: V2(), k: F(.6) }, `uniform sampler2D t,b;uniform vec2 p;uniform float k;varying vec2 u;
    void main(){vec3 c=texture2D(t,u).rgb*.25;c+=(texture2D(t,u+p*vec2(1.,0.)).rgb+texture2D(t,u-p*vec2(1.,0.)).rgb+texture2D(t,u+p*vec2(0.,1.)).rgb+texture2D(t,u-p*vec2(0.,1.)).rgb)*.125;
    c+=(texture2D(t,u+p).rgb+texture2D(t,u-p).rgb+texture2D(t,u+p*vec2(1.,-1.)).rgb+texture2D(t,u+p*vec2(-1.,1.)).rgb)*.0625;gl_FragColor=vec4(texture2D(b,u).rgb+c*k,1.);}`);
  const mS = mat({ t: T(), p: F(0), cut: F(1) }, `uniform sampler2D t;uniform float p,cut;varying vec2 u;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-7;i<=7;i++){float f=float(i),g=exp(-f*f/18.);vec3 s=texture2D(t,u+vec2(f*p,0.)).rgb;c+=max(s-cut,0.)*g;w+=g;}gl_FragColor=vec4(c/w,1.);}`);
  const mF = mat({
    t: T(), half_: T(), bl: T(), st: T(), dp: T(), px: V2(), uT: F(0), near: F(.05), far: F(400), focus: F(5), ap: F(0), bloom: F(.1), streak: F(.3), warm: F(0), sat: F(1), expo: F(1), fade: F(0), white: F(0), grain: F(.05), vig: F(1), ca: F(.4), rad: F(0), sharp: F(.3), sTint: { value: new THREE.Color('#ff9a5c') } },
  `uniform sampler2D t,half_,bl,st,dp;uniform vec2 px;uniform float uT,near,far,focus,ap,bloom,streak,warm,sat,expo,fade,white,grain,vig,ca,rad,sharp;uniform vec3 sTint;varying vec2 u;
    float h(vec2 p){uvec2 q=uvec2(ivec2(floor(p)))*uvec2(1597334673u,3812015801u);uint n=(q.x^q.y)*1597334673u;n^=n>>15u;n*=2246822519u;n^=n>>13u;return float(n)*(1./4294967295.);}
    vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
    void main(){
      vec2 d=u-.5;float r2=dot(d,d);
      vec2 o=d*r2*ca*.022;
      vec3 c;
      if(rad>.002){ // arrasto radial da velocidade
        c=vec3(0.);float m=smoothstep(.05,.34,length(d*vec2(1.,1.25)));float j=h(gl_FragCoord.xy+floor(uT*24.))*.7;
        for(int i=0;i<7;i++){float k=(float(i)+j)/7.*rad*m;c+=texture2D(t,.5+d*(1.-k)).rgb;}c/=7.;
      } else c=vec3(texture2D(t,u-o).r,texture2D(t,u).g,texture2D(t,u+o).b);
      if(ap>.001){
        float z=texture2D(dp,u).r*2.-1.;z=2.*near*far/(far+near-z*(far-near));
        float k=clamp(ap*abs(1./focus-1./z)*focus,0.,1.);
        if(k>.03){vec3 b=vec3(0.);float a=h(gl_FragCoord.xy)*6.28;for(int i=0;i<10;i++){float f=float(i),q=sqrt((f+.5)/10.);b+=min(texture2D(half_,u+vec2(cos(a+f*2.4),sin(a+f*2.4))*q*k*16.*px).rgb,vec3(9.));}c=mix(c,b/10.,smoothstep(.03,.22,k));}
      }
      if(sharp>0.){vec3 s=texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb;vec3 g=texture2D(t,u).rgb;c+=clamp((g-s*.25)*sharp,-.08,.08);}
      c+=texture2D(bl,u).rgb*bloom+texture2D(st,u).rgb*sTint*streak;
      c*=expo*mix(1.,smoothstep(.62,.08,r2*.9),vig*.62);
      float l=dot(c,vec3(.25,.65,.1));c=max(mix(vec3(l),c,sat),0.);
      c*=mix(vec3(1.),vec3(1.07,1.,.90),max(warm,0.));c*=mix(vec3(1.),vec3(.88,.99,1.12),max(-warm,0.));
      c=aces(c*1.55);
      // sombras no violeta, altas luzes no âmbar, contraste suave e cor viva sem mexer no que já é saturado
      float y=dot(c,vec3(.3,.6,.1)),lo=(1.-y)*(1.-y),hi=smoothstep(.25,.95,y);
      c+=vec3(.0022,-.0006,.0062)*lo*smoothstep(0.,.02,y)+vec3(.020,.004,-.026)*hi*(1.-hi*.45);
      c=mix(c,c*c*(3.-2.*c),.10);float hiC=max(c.r,max(c.g,c.b)),loC=min(c.r,min(c.g,c.b)),st=(hiC-loC)/(hiC+.001);c=max(mix(vec3(dot(c,vec3(.25,.65,.1))),c,1.+.16*(1.-st)),0.);
      c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(.41666))-.055,step(.0031308,c));
      float ft=floor(uT*24.);float g=h(gl_FragCoord.xy+ft*vec2(131.,71.))+h(gl_FragCoord.xy+ft*vec2(57.,193.)+9.)-1.;c+=g*grain*(1.-.55*y);
      c=mix(c,vec3(1.,.975,.94),white);c*=1.-fade;
      gl_FragColor=vec4(c,1.);
    }`);
  const run = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(sc, cam); };
  let W = 1, H = 1;
  return {
    main, u: mF.uniforms, fx: { iP: mA.uniforms.iP.value, iVP: mM.uniforms.iVP.value, pVP: mM.uniforms.pVP.value, mv: mM.uniforms.mv, mk: mM.uniforms.mk, aoK: mM.uniforms.aoK, rk: mM.uniforms.rk, tP: mM.uniforms.tP.value, tN: mM.uniforms.tN.value, pr: mA.uniforms.pr, sun: mR.uniforms.sun.value },
    size(w, h) { W = w; H = h; main.setSize(w, h); mix_.setSize(w, h); { const a = Math.max(2, w >> 1), b = Math.max(2, h >> 1); ao.setSize(a, b); ao2.setSize(a, b); mA.uniforms.p.value.set(1 / a, 1 / b); mAB.uniforms.p.value.set(1 / a, 1 / b); const c = Math.max(2, w >> 2), d = Math.max(2, h >> 2); ray.setSize(c, d); ray2.setSize(c, d); mRB.uniforms.p.value.set(1 / c, 1 / d); mR.uniforms.asp.value = w / h; } main.depthTexture.image.width = w; main.depthTexture.image.height = h; main.depthTexture.needsUpdate = true; for (let i = 0, a = w, b = h; i < N; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); down[i].setSize(a, b); up[i].setSize(a, b); } sa.setSize(down[2].width, down[2].height); sb.setSize(down[2].width, down[2].height); },
    render(t, near, far) {
      const ac = renderer.autoClear; renderer.autoClear = false;
      const x = mM.uniforms, dt = main.depthTexture;
      if (x.aoK.value > .01) { mA.uniforms.dp.value = dt; run(mA, ao); mAB.uniforms.t.value = ao.texture; run(mAB, ao2); }
      if (x.rk.value > .001) { mR.uniforms.t.value = main.texture; mR.uniforms.dp.value = dt; run(mR, ray); mRB.uniforms.t.value = ray.texture; run(mRB, ray2); }
      x.t.value = main.texture; x.dp.value = dt; x.ao.value = ao2.texture; x.ry.value = ray2.texture; run(mM, mix_);
      for (let i = 0; i < N; i++) { const s = i ? down[i - 1] : mix_; mD.uniforms.t.value = s.texture; mD.uniforms.p.value.set(1 / s.width, 1 / s.height); mD.uniforms.first.value = i ? 0 : 1; run(mD, down[i]); }
      let last = down[N - 1]; for (let i = N - 2; i >= 1; i--) { mU.uniforms.t.value = last.texture; mU.uniforms.b.value = down[i].texture; mU.uniforms.p.value.set(1 / last.width, 1 / last.height); run(mU, up[i]); last = up[i]; }
      mS.uniforms.t.value = down[2].texture; mS.uniforms.p.value = 1.6 / down[2].width; mS.uniforms.cut.value = 1.1; run(mS, sa); mS.uniforms.t.value = sa.texture; mS.uniforms.p.value = 9 / down[2].width; mS.uniforms.cut.value = 0; run(mS, sb);
      const f = mF.uniforms; f.t.value = mix_.texture; f.half_.value = down[0].texture; f.bl.value = last.texture; f.st.value = sb.texture; f.dp.value = main.depthTexture; f.px.value.set(1 / W, 1 / H); f.uT.value = t % 100; f.near.value = near; f.far.value = far; run(mF, null);
      renderer.autoClear = ac;
    },
  };
}
