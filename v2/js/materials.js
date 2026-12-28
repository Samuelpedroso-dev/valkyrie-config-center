// Materiais do carro. Pintura, fibra de carbono e luz de estúdio calculadas no shader.
import * as THREE from 'three';

const col = h => new THREE.Color(h);

// Uniforms compartilhados por todos os materiais do carro.
export const U = {
  uTime: { value: 0 },
  uCarInv: { value: new THREE.Matrix4() },
  uPaintA: { value: col('#0b0c0e') }, uPaintB: { value: col('#0b0c0e') },
  uPropA: { value: new THREE.Vector3(.55, .3, 1) }, uPropB: { value: new THREE.Vector3(.55, .3, 1) }, // metal, rugosidade, verniz
  uAccA: { value: col('#15171a') }, uAccB: { value: col('#15171a') },
  uSweep: { value: -3 }, uSweepOn: { value: 0 },
  uCaliper: { value: col('#c9d61f') },
  uHead: { value: 0 }, uTail: { value: 0 }, uHeat: { value: 0 },
  uGlass: { value: .62 },
  uStripH: { value: 4.2 },
  uStrips: { value: [new THREE.Vector4(-1.5, 0, .2, 3.4), new THREE.Vector4(1.5, 0, .2, 3.4), new THREE.Vector4(0, 0, .12, 3.8), new THREE.Vector4(0, 5.2, 2.2, .35)] },
  uStripC: { value: [new THREE.Vector4(1, 1, 1, 0), new THREE.Vector4(1, 1, 1, 0), new THREE.Vector4(1, 1, 1, 0), new THREE.Vector4(1, 1, 1, 0)] },
  uSide: { value: new THREE.Vector4(1.9, .32, 4.4, 0) }, // altura, meia altura, meio comprimento, força
  uDust: { value: 0 }, uNoise: { value: null },
  uTunnel: { value: 0 }, uPhase: { value: 0 }, uTunnelC: { value: col('#ffd9b0') },
};

const COMMON = /* glsl */`
uniform sampler2D uNoise;uniform float uDust;
uniform float uTime,uSweep,uSweepOn,uHead,uTail,uHeat,uGlass,uStripH,uTunnel,uPhase;
uniform vec3 uPaintA,uPaintB,uPropA,uPropB,uAccA,uAccB,uCaliper,uTunnelC;
uniform vec4 uStrips[4]; uniform vec4 uStripC[4]; uniform vec4 uSide;
varying vec3 vWP,vCP,vPP,vON;
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float box1(float d,float s){return 1.-smoothstep(-s,s,d);}
// Painéis de luz com paralaxe correta. O reflexo desliza pela lataria como num estúdio real.
vec3 studio(vec3 p,vec3 d,float r){
  vec3 c=vec3(0.);
  float s=.04+r*1.9;
  if(d.y>.015){
    vec2 h=p.xz+d.xz*((uStripH-p.y)/d.y);
    for(int i=0;i<4;i++){
      vec2 q=abs(h-uStrips[i].xy)-uStrips[i].zw;
      c+=uStripC[i].rgb*uStripC[i].a*box1(q.x,s)*box1(q.y,s);
    }
    if(uTunnel>0.){
      vec2 k=p.xz+d.xz*((4.62-p.y)/d.y);float z=abs(fract((k.y+uPhase)/6.)-.5)*6.;
      c+=uTunnelC*uTunnel*(box1(z-1.5,s)*box1(abs(abs(k.x)-1.7)-.17,s)+.012);
    }
    c*=smoothstep(.015,.16,d.y);
  }
  if(uSide.w>0.&&abs(d.x)>.05){
    float t=(sign(d.x)*5.-p.x)/d.x; vec3 q=p+d*t;
    c+=vec3(uSide.w)*box1(abs(q.y-uSide.x)-uSide.y,s)*box1(abs(q.z)-uSide.z,s*2.);
  }
  if(uTunnel>0.&&abs(d.x)>.02){float t=(sign(d.x)*5.9-p.x)/d.x;float y=p.y+d.y*t;c+=vec3(1.,.16,.04)*uTunnel*.28*box1(abs(y-1.62)-.07,s);c+=uTunnelC*uTunnel*.010*box1(abs(y-3.)-1.3,s*3.);}
  return c;
}
`;

const VERT_HEAD = 'uniform mat4 uCarInv; varying vec3 vWP,vCP,vPP,vON;\n';
const VERT = `#include <project_vertex>
vec4 wp_=modelMatrix*vec4(transformed,1.); vWP=wp_.xyz; vCP=(uCarInv*wp_).xyz; vPP=position; vON=normal;`;

const MAP = kind => `#include <map_fragment>
float mP=0.,mA=0.,mC=0.,mCu=0.,kS=1.,eS=0.,dS=0.; vec3 weaveN=vec3(0.); vec3 tb=diffuseColor.rgb;
${kind === 'paint' ? `
mP=clamp((tb.b-tb.r-.02)/.14,0.,1.);
mA=clamp((tb.g-tb.b-.07)/.28,0.,1.)*step(tb.r,tb.g*1.06);
mCu=clamp((tb.r-tb.g-.12)/.15,0.,1.);
float rip=sin(vCP.x*7.+vCP.y*9.)*.05+sin(vCP.y*23.-vCP.x*11.)*.018;
eS=vCP.z+rip-uSweep; kS=smoothstep(-.015,.015,eS);
float lum=dot(tb,vec3(.3,.59,.11));
mC=(1.-max(mP,mA))*(1.-smoothstep(.03,.075,lum));
// Sarja 2x2 de carbono projetada pelo eixo dominante
vec3 an=abs(vON); vec2 w=(an.x>an.y&&an.x>an.z)?vCP.zy:(an.y>an.z?vCP.xz:vCP.xy); w*=135.;
float px=max(length(fwidth(w))*.7,1e-4); float wf=1.-smoothstep(.16,.55,px);
vec2 wc=floor(w),wl=fract(w)-.5; float tw=step(2.,mod(wc.x-wc.y,4.));
float along=mix(wl.x,wl.y,tw);
float fib=.72+.28*sin((mix(wl.y,wl.x,tw))*38.);
vec3 carb=mix(vec3(.013),vec3(.034),tw)*(1.-along*along*1.6)*fib;
carb=mix(vec3(.018),carb,wf);
vec3 pc=mix(uPaintA,uPaintB,kS), ac=mix(uAccA,uAccB,kS);
diffuseColor.rgb=mix(mix(mix(tb,carb,mC),pc,mP),ac,mA);
// Sal fino pousa nas faces viradas para cima e sobe pela parte baixa da lataria
vec4 dn=texture2D(uNoise,vCP.xz*.42+vCP.y*.21),dg=texture2D(uNoise,vCP.zy*1.9+vCP.x);
dS=uDust*clamp(smoothstep(.47,.66,dn.r*.7+dg.r*.3+.03)*smoothstep(.55,.98,vON.y)*.13+smoothstep(.40,.08,vCP.y+(dg.r-.48)*.6)*.14,0.,.8);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.58,.56),dS);
weaveN=mC*wf*(tw>.5?vec3(0.,along,0.):vec3(along,0.,0.))*.42;
` : ''}
${kind === 'caliper' ? `float an_=atan(vPP.y,-vPP.z*sign(vCP.z)); float cal=1.-smoothstep(.62,.66,abs(an_-.15)); float rd=length(vPP.yz);
vec2 hp=vec2(fract(an_*9.5+floor(rd*38.)*.5),fract(rd*38.))-.5; float hole=1.-smoothstep(.16,.24,length(hp*vec2(1.,1.)));
diffuseColor.rgb=mix(vec3(.12,.122,.128)*(1.-hole*.85),uCaliper,cal);` : ''}`;

const ROUGH = kind => `#include <metalnessmap_fragment>
${kind === 'caliper' ? 'roughnessFactor=mix(.38,.3,cal);metalnessFactor=mix(.8,.05,cal);' : ''}${kind === 'paint' ? `
vec3 pr=mix(uPropA,uPropB,kS);
roughnessFactor=mix(roughnessFactor,pr.y,mP); metalnessFactor=mix(metalnessFactor,pr.x,mP);
roughnessFactor=mix(roughnessFactor,.34,max(mA,mC*.9)); metalnessFactor=mix(metalnessFactor,.1,mA); metalnessFactor=mix(metalnessFactor,.35,mC);
roughnessFactor=mix(roughnessFactor,.85,dS);metalnessFactor*=1.-dS;
` : ''}`;

const NORM = kind => `#include <normal_fragment_maps>
${kind === 'paint' ? `
{ vec3 cell=floor(vCP*620.); float ff=mP*(1.-smoothstep(.25,1.1,length(fwidth(vCP*620.))))*mix(uPropA.x,uPropB.x,kS);
  vec3 fl=vec3(h13(cell),h13(cell+7.1),h13(cell+3.7))-.5; normal=normalize(normal+fl*ff*.2+weaveN); }` : ''}`;

const LIGHTPHYS = kind => `#include <lights_physical_fragment>
${kind === 'paint' ? `
#ifdef USE_CLEARCOAT
material.clearcoat*=mix(1.,.55,mC)*clamp(max(mP,mA)*mix(uPropA.z,uPropB.z,kS)+mC*.55,0.,1.)*(1.-dS*.85);
#endif` : ''}`;

const MAPS = `#include <lights_fragment_maps>
{ vec3 rr_=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
  radiance+=studio(vWP,rr_,material.roughness);
  #ifdef USE_CLEARCOAT
  clearcoatRadiance+=studio(vWP,inverseTransformDirection(reflect(-geometryViewDir,geometryClearcoatNormal),viewMatrix),material.clearcoatRoughness);
  #endif
}`;

const EMIS = kind => `#include <emissivemap_fragment>
${kind === 'paint' ? `
totalEmissiveRadiance+=(uPaintB*2.+.25)*exp(-abs(eS)*42.)*uSweepOn*max(mP,mA*.6);
totalEmissiveRadiance+=mix(vec3(1.1,.10,.01),vec3(2.6,.75,.12),smoothstep(-1.1,-1.75,vCP.z)*uHeat)*uHeat*uHeat*mCu*(.75+.25*sin(vCP.z*9.+uTime*3.));` : ''}
${kind === 'front' ? 'float pd=length(vec3(abs(vCP.x),vCP.y,vCP.z)-vec3(.815,.565,1.80));totalEmissiveRadiance=vec3(1.,.96,.90)*uHead*(26.*exp(-pow(pd/.024,4.))+tb*2.2*exp(-pd*16.))*step(1.,vCP.z);' : ''}
${kind === 'rear' ? 'totalEmissiveRadiance=vec3(1.,.0,.02)*.36*smoothstep(.12,.7,max(totalEmissiveRadiance.r,totalEmissiveRadiance.g))*uTail*step(vCP.z,-1.);' : ''}
${kind === 'screen' ? 'totalEmissiveRadiance*=1.6;' : ''}`;

export function inject(m, kind = 'plain') {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = VERT_HEAD + s.vertexShader.replace('#include <project_vertex>', VERT);
    let f = COMMON + s.fragmentShader;
    f = f.replace('#include <map_fragment>', MAP(kind))
      .replace('#include <metalnessmap_fragment>', ROUGH(kind))
      .replace('#include <normal_fragment_maps>', NORM(kind))
      .replace('#include <lights_physical_fragment>', LIGHTPHYS(kind))
      .replace('#include <lights_fragment_maps>', MAPS)
      .replace('#include <emissivemap_fragment>', EMIS(kind));
    if (kind === 'glass') f = f.replace('#include <opaque_fragment>', `
      float lens=max(step(1.15,vCP.z)*step(.45,abs(vCP.x)),step(vCP.z,-1.3));
      float sp_=max(totalSpecular.r,max(totalSpecular.g,totalSpecular.b));
      diffuseColor.a=clamp(mix(uGlass,.1,lens)+sp_*1.3,0.,1.);
      #include <opaque_fragment>`);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'vk-' + kind;
  return m;
}

export function convert(src) {
  const n = src.name;
  const grab = { map: src.map, normalMap: src.normalMap, roughnessMap: src.roughnessMap, metalnessMap: src.metalnessMap, aoMap: src.aoMap, emissiveMap: src.emissiveMap, side: src.side };
  if (n === 'Shell_t' || n === 'Door_t')
    return inject(new THREE.MeshPhysicalMaterial({ ...grab, name: n, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: .045, envMapIntensity: 1 }), 'paint');
  if (n === 'Lamp_glass_t')
    return inject(new THREE.MeshPhysicalMaterial({ name: n, color: '#04060a', roughness: .05, metalness: 0, transparent: true, depthWrite: false, side: THREE.FrontSide, specularIntensity: 1, ior: 1.6 }), 'glass');
  const kind = { Brake_pads_F_L1: 'caliper', Lamp_s_t: 'front', Lamp_m_t: 'rear', Steering_Wheel_M_t: 'screen', Inside_tu_t: 'screen' }[n] || 'plain';
  const m = src; if (src.emissiveMap) src.emissive.set('#ffffff');
  if (n === 'Tyre_F_L_t') { m.metalness = 0; m.metalnessMap = null; m.color.set('#8d8d90'); m.roughness = .95; m.roughnessMap = null; }
  return inject(m, kind);
}
