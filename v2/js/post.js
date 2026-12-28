// Lente e laboratório. Foco, brilho anamórfico, aberração, granulação e correção de cor.
import * as THREE from 'three';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mat = (uniforms, fs) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false });

export function createPost(renderer, weak) {
  const HF = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  const main = new THREE.WebGLRenderTarget(4, 4, { ...HF, depthBuffer: true, samples: weak ? 2 : 4 }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const N = weak ? 5 : 6, down = [], up = []; for (let i = 0; i < N; i++) { down.push(new THREE.WebGLRenderTarget(4, 4, HF)); up.push(new THREE.WebGLRenderTarget(4, 4, HF)); }
  const sa = new THREE.WebGLRenderTarget(4, 4, HF), sb = new THREE.WebGLRenderTarget(4, 4, HF);
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  const V2 = () => ({ value: new THREE.Vector2() }), T = () => ({ value: null }), F = v => ({ value: v });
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
      c*=mix(vec3(1.),vec3(1.09,1.,.88),max(warm,0.));c*=mix(vec3(1.),vec3(.88,.99,1.12),max(-warm,0.));
      c=aces(c*1.55);
      // sombras levemente frias e altas luzes quentes
      float y=dot(c,vec3(.3,.6,.1));c+=(vec3(-.0004,.0002,.0016)*(1.-y)*(1.-y)+vec3(.014,.004,-.016)*y)*(1.-y*.4);
      c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(.41666))-.055,step(.0031308,c));
      float ft=floor(uT*24.);float g=h(gl_FragCoord.xy+ft*vec2(131.,71.))+h(gl_FragCoord.xy+ft*vec2(57.,193.)+9.)-1.;c+=g*grain*(1.-.55*y);
      c=mix(c,vec3(1.,.975,.94),white);c*=1.-fade;
      gl_FragColor=vec4(c,1.);
    }`);
  const run = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(sc, cam); };
  let W = 1, H = 1;
  return {
    main, u: mF.uniforms,
    size(w, h) { W = w; H = h; main.setSize(w, h); main.depthTexture.image.width = w; main.depthTexture.image.height = h; main.depthTexture.needsUpdate = true; for (let i = 0, a = w, b = h; i < N; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); down[i].setSize(a, b); up[i].setSize(a, b); } sa.setSize(down[2].width, down[2].height); sb.setSize(down[2].width, down[2].height); },
    render(t, near, far) {
      const ac = renderer.autoClear; renderer.autoClear = false;
      for (let i = 0; i < N; i++) { const s = i ? down[i - 1] : main; mD.uniforms.t.value = s.texture; mD.uniforms.p.value.set(1 / s.width, 1 / s.height); mD.uniforms.first.value = i ? 0 : 1; run(mD, down[i]); }
      let last = down[N - 1]; for (let i = N - 2; i >= 1; i--) { mU.uniforms.t.value = last.texture; mU.uniforms.b.value = down[i].texture; mU.uniforms.p.value.set(1 / last.width, 1 / last.height); run(mU, up[i]); last = up[i]; }
      mS.uniforms.t.value = down[2].texture; mS.uniforms.p.value = 1.6 / down[2].width; mS.uniforms.cut.value = 1.1; run(mS, sa); mS.uniforms.t.value = sa.texture; mS.uniforms.p.value = 9 / down[2].width; mS.uniforms.cut.value = 0; run(mS, sb);
      const f = mF.uniforms; f.t.value = main.texture; f.half_.value = down[0].texture; f.bl.value = last.texture; f.st.value = sb.texture; f.dp.value = main.depthTexture; f.px.value.set(1 / W, 1 / H); f.uT.value = t % 100; f.near.value = near; f.far.value = far; run(mF, null);
      renderer.autoClear = ac;
    },
  };
}
