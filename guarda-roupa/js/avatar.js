// Avatar 3D: pele, olhos, cabelo, poses e palco. As roupas entram por roupas.js.
import * as THREE from '../vendor/three.module.min.js';
import * as C from './corpo.js';
import { CENARIOS, pintar } from './cenarios.js';
import { cachos, ehGerado, cabeca, linhaDoCabelo } from './cachos.js';
import { vestir } from './roupas.js';

const carregador = new THREE.TextureLoader(), cache = {};
export const tex = (n, srgb = true) => cache[n] ??= (() => { const t = carregador.load(`data/${n}.webp`); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
export const RUIDO = `
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ruido(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 relevo(vec3 n,vec3 vp,float h){vec3 dx=dFdx(vp),dy=dFdy(vp);vec3 r1=cross(dy,n),r2=cross(n,dx);float d=dot(dx,r1);d*=gl_FrontFacing?1.:-1.;vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(max(abs(d),1e-9)*n-g);}`;

// ---------- materiais
function matPele() {
  const m = new THREE.MeshPhysicalMaterial({ map: tex('pele'), roughness: .5, clearcoat: .22, clearcoatRoughness: .38, sheen: .35, sheenRoughness: .5, sheenColor: '#ff7a5c' });
  m.u = { tom: { value: new THREE.Color() }, batom: { value: new THREE.Color() }, fBatom: { value: 0 }, blush: { value: new THREE.Color('#e0526a') }, fBlush: { value: .3 }, sombra: { value: new THREE.Color('#7a4030') }, fio: { value: new THREE.Color() }, fSombra: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lip,couro;attribute vec2 maq;varying float vCo;attribute float esc;varying float vL;varying vec2 vM;varying vec3 vR;centroid varying float vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCo=couro;vL=lip;vM=maq;vR=position;vE=esc;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 tom,batom,blush,sombra;uniform float fBatom,fBlush,fSombra;uniform vec3 fio;varying float vL,vCo;varying vec2 vM;varying vec3 vR;centroid varying float vE;${RUIDO}`)
      .replace('#include <map_fragment>', `
      if(vE>.0)discard;
      vec3 det=texture2D(map,vMapUv).rgb/pow(.784,2.2);
      vec3 pl=tom*mix(vec3(1.),max(det,vec3(.62)),.7);
      float lb=smoothstep(.22,.55,vL);
      pl=mix(pl,tom*vec3(.86,.5,.5),lb*.45);
      pl=mix(pl,batom*(.75+.25*det.g),lb*fBatom);
      pl=mix(pl,pl*mix(vec3(1.),blush*1.35/max(blush.r,.2),.75),smoothstep(0.,1.,vM.x)*fBlush*1.1);
      pl=mix(pl,sombra,vM.y*fSombra);pl=mix(pl,vec3(.06,.03,.03),smoothstep(.93,1.,vM.y)*.5);
      pl=mix(pl,fio*.8,smoothstep(.0,.16,vCo+.05*ruido(vR*30.))*.94);
      pl*=.97+.06*ruido(vR*2.);
      diffuseColor.rgb=pl;`)
      .replace('#include <normal_fragment_maps>', 'float poro=ruido(vR*34.)*.0016+ruido(vR*70.)*.0007;normal=relevo(normal,-vViewPosition,poro*(1.-lb*.5));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness+.06*ruido(vR*9.),.3,lb*(.35+.65*fBatom));')
      .replace('#include <opaque_fragment>', `
      float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.6);
      outgoingLight+=tom*vec3(1.,.32,.18)*fr*.12*(.3+dot(irradiance,vec3(.33)));
      #include <opaque_fragment>`);
  };
  return m;
}
function matCabelo(mapa) {
  const m = new THREE.MeshPhysicalMaterial({ map: mapa, roughness: .52, sheen: .2, sheenRoughness: .4, side: THREE.DoubleSide, alphaTest: mapa ? .35 : 0, envMapIntensity: .8 });
  if (mapa) m.alphaToCoverage = true;
  m.u = { raiz: { value: new THREE.Color() }, ponta: { value: new THREE.Color() } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float comp,tom;varying float vC,vTm;varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=comp;vR=position;vTm=tom;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 raiz,ponta;varying float vC,vTm;varying vec3 vR;${RUIDO}`)
      .replace('#include <map_fragment>', `
      vec4 tx=vec4(.32,.32,.32,1.);
      #ifdef USE_MAP
      tx=texture2D(map,vMapUv);
      #endif
      float mecha=ruido(vec3(vR.x*5.,vR.y*.6,vR.z*5.));
      vec3 k=mix(raiz,ponta,smoothstep(.25,.95,vC+mecha*.35-.15));
      diffuseColor.rgb=k*min(pow(tx.r/.3,1.5),1.7)*(.72+.5*mecha)*(.72+.6*vTm);diffuseColor.a*=tx.a;`);
  };
  return m;
}
const matOlho = () => {
  const m = new THREE.MeshPhysicalMaterial({ map: tex('eye'), roughness: .12, clearcoat: 1, clearcoatRoughness: .03 });
  m.u = { iris: { value: new THREE.Color('#5a3018') } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, m.u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 iris;').replace('#include <map_fragment>', `vec2 oc=vMapUv.x+vMapUv.y>1.?vec2(.706,.704):vec2(.29,.29);vec4 tx=texture2D(map,oc+(vMapUv-oc)*.8);float mx=max(tx.r,max(tx.g,tx.b)),mi=min(tx.r,min(tx.g,tx.b));float sat=(mx-mi)/(mx+.001);float ir=smoothstep(.55,.8,sat)*step(.004,mx);diffuseColor.rgb=mix(tx.rgb*1.05,iris*(mx/.1),ir);`).replace('#include <opaque_fragment>', `vec3 vv=normalize(vViewPosition),rr=reflect(-vv,normal);outgoingLight+=vec3(1.)*(smoothstep(.972,.982,dot(rr,normalize(vec3(-.42,.5,.76))))*.95+smoothstep(.985,.992,dot(rr,normalize(vec3(.35,-.3,.88))))*.25);\n#include <opaque_fragment>`); };
  return m;
};
const matFio = (n, a) => { const m = new THREE.MeshStandardMaterial({ map: tex(n), transparent: true, depthWrite: false, roughness: .8, side: THREE.DoubleSide, alphaTest: a, polygonOffset: true, polygonOffsetFactor: -2 }); return m; };

// ---------- poses: rotações (graus) em eixos do mundo, a partir da pose A
const R = Math.PI / 180;
export const POSES = {
  natural: { nome: 'Natural', b: { Hips: [0, 4, 3], Spine: [0, 0, -2], Spine2: [0, -3, -2], Neck: [4, 0, 0], Head: [-2, 6, 3], LeftArm: [4, 0, -27], RightArm: [4, 0, 30], LeftForeArm: [8, 0, -6], RightForeArm: [4, 0, 8], LeftUpLeg: [-6, 8, -4], LeftLeg: [9, 0, 1], LeftFoot: [-3, 6, 3], RightUpLeg: [0, -4, 1], RightLeg: [0, 0, 0], RightFoot: [0, 0, 2] } },
  quadril: { nome: 'Mão na cintura', b: { Hips: [0, -6, -6], Spine: [0, 0, 3], Spine1: [0, 0, 3], Spine2: [0, 5, 3], Neck: [3, 0, 0], Head: [-2, -4, -5], LeftArm: [6, 0, -26], LeftForeArm: [4, 0, -6], RightArm: [14, 0, 10], RightForeArm: [30, -44, 98], RightHand: [0, 0, 26], RightUpLeg: [-1, 0, 6], LeftUpLeg: [-9, 0, 10], LeftLeg: [14, 0, -4], LeftFoot: [-4, 14, 0] } },
  capa: { nome: 'Capa de jogo', b: { Hips: [0, 24, 5], Spine: [0, -4, -3], Spine1: [-2, -4, -3], Spine2: [-3, -7, -2], Neck: [4, -6, 0], Head: [-5, -8, 5], LeftArm: [14, 0, -10], LeftForeArm: [30, 44, -98], LeftHand: [0, 0, -26], RightArm: [6, 0, 28], RightForeArm: [2, 0, 6], LeftUpLeg: [-2, 0, -5], RightUpLeg: [-14, 0, -7], RightLeg: [20, 0, 0], RightFoot: [-6, 0, 0] } },
  braços: { nome: 'De boa', b: { Hips: [0, 0, 4], Spine1: [-2, 0, -2], Spine2: [-2, 0, -3], Neck: [2, 0, 0], Head: [-3, -10, 5], LeftArm: [30, 0, 62], LeftForeArm: [10, 70, 92], LeftHand: [0, 0, 20], RightArm: [4, 0, 30], RightForeArm: [2, 0, 6], LeftUpLeg: [0, 0, -4], RightUpLeg: [-7, 0, -8], RightLeg: [12, 0, 2] } },
  passarela: { nome: 'Passarela', anda: true, b: { Spine2: [-2, 0, 0], Neck: [3, 0, 0], LeftArm: [2, 0, -31], RightArm: [2, 0, 31], LeftForeArm: [2, 0, -5], RightForeArm: [2, 0, 5] } },
  provador: { nome: 'Provador', b: { LeftArm: [0, 0, -8], RightArm: [0, 0, 8] } },
};

const PADRAO = { masc: 0, musc: .32, peso: .42, altura: 165, seios: .5, af: 1, as: 0, eu: 1, ideal: .85, sorriso: .45, pele: '#c68863', cabelo: 'ondalonga', corCabelo: '#2e1a12', pontas: '#5a3420', sobrancelha: 8, olhos: '#5a3018', batom: '#b8434f', fBatom: .45, fBlush: .3, sombra: '#6b3a30', fSombra: .05, rosto: 'invertedtriangular', lipup: .6, liplow: .55, eyesize: .35, eyeopen: .15, eyeang: .1, nosew: -.55, nosed: -.4, noseh: -.15, nosetip: -.7, chinw: -.45, jaw: -.65, browh: .55, browang: 1, smile: .35, age: -.3, forehead: -.15, shoulder: -.6 };
export const padrao = () => ({ ...PADRAO });

export class Avatar {
  constructor(canvas, { alpha = false } = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = .58;
    this.cena = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(27, 1, .5, 400);
    this.giro = new THREE.Group(); this.corpo = new THREE.Group(); this.giro.add(this.corpo); this.cena.add(this.giro);
    this.ang = .12; this.vang = 0; this.foco = { y: 8.4, d: 44 }; this.alvo = { ...this.foco }; this.desl = 0;
    const L = this.luz = { sol: new THREE.DirectionalLight(), cheia: new THREE.DirectionalLight(), contra: new THREE.DirectionalLight(), contra2: new THREE.DirectionalLight(), amb: new THREE.HemisphereLight() };
    L.sol.position.set(14, 26, 26); L.cheia.position.set(-20, 14, 26); L.contra.position.set(-24, 18, -20); L.contra2.position.set(24, 20, -22);
    L.sol.castShadow = true; L.sol.shadow.mapSize.set(2048, 2048); Object.assign(L.sol.shadow.camera, { left: -11, right: 11, top: 13, bottom: -13, near: 5, far: 80 }); L.sol.shadow.bias = -.0006; L.sol.shadow.normalBias = .05; L.sol.shadow.radius = 5; L.sol.target.position.set(0, 9, 0);
    this.cena.add(...Object.values(L), L.sol.target);
    this.fundo = new THREE.Mesh(new THREE.PlaneGeometry(256, 144), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false })); this.fundo.position.set(0, 14, -130); this.fundo.renderOrder = -10; this.cena.add(this.fundo);
    this.piso = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ roughness: .55, transparent: true })); this.piso.rotation.x = -Math.PI / 2; this.piso.receiveShadow = true; this.cena.add(this.piso);
    this.mPele = matPele(); this.mOlho = matOlho(); this.mCilio = matFio('lash', .05);
    this.pose = 'natural'; this.q = {}; this.t = 0; this.salto = 0; this.pecas = [];
  }
  cenario(n) {
    const k = this.cen = CENARIOS[n], L = this.luz; const t = new THREE.CanvasTexture(pintar(n)); t.colorSpace = THREE.SRGBColorSpace; this.fundo.material.map?.dispose(); this.fundo.material.map = t; this.fundo.material.needsUpdate = true;
    for (const x of ['sol', 'cheia', 'contra', 'contra2']) { L[x].color.set(k[x][0]); L[x].intensity = k[x][1]; } L.amb.color.set(k.amb[0]); L.amb.groundColor.set(k.amb[1]); L.amb.intensity = k.amb[2];
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), q = g.createRadialGradient(256, 256, 0, 256, 256, 256); q.addColorStop(0, k.piso[0]); q.addColorStop(.3, k.piso[1]); q.addColorStop(1, k.piso[1] + '00'); g.fillStyle = q; g.fillRect(0, 0, 512, 512);
    const pt = new THREE.CanvasTexture(c); pt.colorSpace = THREE.SRGBColorSpace; this.piso.material.map?.dispose(); this.piso.material.map = pt; this.piso.material.needsUpdate = true;
    // ambiente para reflexos
    const s = new THREE.Scene(), v = [new THREE.Color(k.env[0]), new THREE.Color(k.env[1]), new THREE.Color(k.env[2])], e = new THREE.SphereGeometry(50, 32, 24), col = [];
    for (let i = 0; i < e.attributes.position.count; i++) { const y = e.attributes.position.getY(i) / 50; const m = y > 0 ? v[1].clone().lerp(v[0], Math.min(1, y * 1.6)) : v[1].clone().lerp(v[2], Math.min(1, -y * 3)); col.push(m.r, m.g, m.b); }
    e.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); s.add(new THREE.Mesh(e, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    for (const [x, y, z, w, h, i] of [[18, 22, 26, 16, 22, 7], [-28, 16, 14, 8, 26, 3.5]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k.cheia[0]).multiplyScalar(i), side: THREE.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); s.add(p); }
    const pm = new THREE.PMREMGenerator(this.r); this.env?.dispose(); this.env = pm.fromScene(s, .02).texture; pm.dispose(); this.cena.environment = this.env;
  }
  malha(geo, mat, som = true) { const m = new THREE.SkinnedMesh(geo, mat); m.frustumCulled = false; m.bind(this.esq, new THREE.Matrix4()); m.castShadow = som; if (geo.attributes.sdf || geo.attributes.esc) m.customDepthMaterial = this.sombraDe(geo.attributes.sdf ? 'sdf' : 'esc'); m.receiveShadow = som; this.corpo.add(m); return m; }
  /** sombra que respeita os recortes (sem isso, partes invisíveis das roupas mancham a pele) */
  sombraDe(k) {
    return (this.somb ??= {})[k] ??= (() => {
      const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), r = k === 'sdf';
      m.onBeforeCompile = s => {
        s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float ${r ? 'sdf,cob' : 'esc'};varying float vS;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvS=${r ? 'min(sdf,-cob)' : '-esc'};`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS;').replace('#include <map_fragment>', 'if(vS<0.)discard;');
      };
      m.customProgramCacheKey = () => 'sombra' + k; return m;
    })();
  }
  /** remonta o corpo inteiro a partir dos parâmetros */
  montar(p) {
    this.p = p; const { P, med } = C.modelar(p); this.P = P; this.med = med;
    for (const m of [...this.corpo.children]) { this.corpo.remove(m); m.geometry?.dispose(); }
    this.J = C.juntas(P); this.esq = C.criarEsqueleto(this.J); this.corpo.add(this.esq.bones[0]); this.osso = {}; this.esq.bones.forEach(b => { this.osso[b.name] = b; b.userData.p0 = b.position.clone(); });
    const g = C.geoCorpo(P), n = g.attributes.position.count, s = C.D.body_src, mq = new Float32Array(n * 2);
    const forca = nome => { const d = C.deltaMorph(nome), f = new Float32Array(C.meta.n); let mx = 0; for (let i = 0; i < f.length; i++) mx = Math.max(mx, f[i] = Math.hypot(d[i * 3], d[i * 3 + 1], d[i * 3 + 2])); return i => f[i] / mx; };
    const bl = this.fBl ??= forca('cheekbone-incr'), pa = this.fPa ??= forca('x_blink'); for (let i = 0; i < n; i++) { mq[i * 2] = Math.min(1, bl(s[i]) * 1.3); mq[i * 2 + 1] = Math.min(1, pa(s[i]) * 1.2); }
    const hc = cabeca(P), co = new Float32Array(n), q = g.attributes.position; for (let i = 0; i < n; i++) { const x = q.getX(i) / hc.rx, y = (q.getY(i) - hc.cy) / hc.ry, z = (q.getZ(i) - hc.cz) / hc.rz, l = Math.hypot(x, y, z); co[i] = l > .75 && y > -.75 && Math.abs(x) < 1.02 ? linhaDoCabelo(x / l, y / l, z / l) : -1; } g.setAttribute('couro', new THREE.BufferAttribute(co, 1));
    g.setAttribute('maq', new THREE.BufferAttribute(mq, 2)); g.setAttribute('esc', new THREE.BufferAttribute(new Float32Array(n).fill(-1), 1));
    this.mCorpo = this.malha(g, this.mPele); this.mOlhos = this.malha(C.geoProxy('eye', P), this.mOlho, false);
    this.mCil = this.malha(C.geoProxy('lash', P, true), this.mCilio, false);
    this.mSob = this.malha(C.geoProxy('b_' + (p.sobrancelha || 1), P), this.fios ??= {}, false);
    this.cores(p); this.cabelo(p); this.pecas = []; this.vestir(this.look || []); this.posar(0, true);
  }
  /** troca as peças; o corpo nunca fica sem a peça-base */
  vestir(lista) { this.look = lista; vestir(this, lista); }
  cores(p) {
    this.p = p; const u = this.mPele.u; u.tom.value.set(p.pele); u.batom.value.set(p.batom); u.fBatom.value = p.fBatom; u.fBlush.value = p.fBlush; u.sombra.value.set(p.sombra); u.fSombra.value = p.fSombra; this.mOlho.u.iris.value.set(p.olhos); u.fio.value.set(p.cabelo && p.cabelo !== 'careca' ? p.corCabelo : p.pele);
    const k = 'b_' + (p.sobrancelha || 1); const m = (this.mats ??= {})[k] ??= matFio(k, .02); m.color.set(p.corCabelo).lerp(new THREE.Color('#1a0f0a'), .35).multiplyScalar(1.5); this.mSob.material = m;
    if (this.mCab) { const c = this.mCab.material.u; c.raiz.value.set(p.corCabelo); c.ponta.value.set(p.pontas || p.corCabelo); }
  }
  cabelo(p, esconder) {
    if (this.mCab) { this.corpo.remove(this.mCab); this.mCab.geometry.dispose(); this.mCab = null; }
    if (!p.cabelo || p.cabelo === 'careca') return;
    const proc = ehGerado(p.cabelo);
    const g = proc ? cachos(p.cabelo, this.P, this.J) : C.geoProxy('h_' + p.cabelo, this.P), q = g.attributes.position, n = q.count, c = new Float32Array(n); let a = -1e9, b = 1e9;
    for (let i = 0; i < n; i++) { a = Math.max(a, q.getY(i)); b = Math.min(b, q.getY(i)); } b = Math.min(b, a - 3); for (let i = 0; i < n; i++) c[i] = (a - q.getY(i)) / (a - b);
    g.setAttribute('comp', new THREE.BufferAttribute(c, 1)); if (!g.attributes.tom) g.setAttribute('tom', new THREE.BufferAttribute(new Float32Array(n).fill(.47), 1));
    const k = 'h_' + (proc ? 'proc' : p.cabelo); this.mCab = this.malha(g, (this.mats ??= {})[k] ??= matCabelo(proc ? null : tex(k))); this.cores(p);
  }
  posar(dt, ja) {
    this.t += dt; const t = this.t, po = POSES[this.pose] || POSES.natural, calmo = this.calmo ? 0 : 1, e = new THREE.Euler(), alvo = new THREE.Quaternion(), f = ja ? 1 : 1 - Math.exp(-dt * 7);
    const w = t * 5.2, sw = Math.sin(w), resp = Math.sin(t * 1.7) * calmo;
    const extra = {};
    const ad = (n, x, y, z) => { const v = extra[n] ??= [0, 0, 0]; v[0] += x; v[1] += y; v[2] += z; };
    ad('Spine1', -.7 * resp, 0, 0); ad('Spine2', -.8 * resp, 0, 0); ad('LeftArm', 0, 0, .6 * resp); ad('RightArm', 0, 0, -.6 * resp); ad('Head', .8 * resp, 2.2 * Math.sin(t * .53) * calmo, 1.1 * Math.sin(t * .37) * calmo); ad('Hips', 0, 0, .5 * Math.sin(t * .6) * calmo);
    if (po.anda && calmo) for (const [s, k] of [['Left', 1], ['Right', -1]]) { const a = k * sw, c = Math.cos(w) * k; ad(s + 'UpLeg', -24 * a, 0, -3 * k); ad(s + 'Leg', Math.max(0, c) * 42 + 5, 0, 0); ad(s + 'Foot', -Math.max(0, c) * 8, 0, 0); ad(s + 'Arm', 19 * a, 0, 0); ad(s + 'ForeArm', -8 - 8 * Math.max(0, a), 0, 0); ad('Hips', 0, -4 * a, 2 * c); ad('Spine2', 0, 3.5 * a, -1.2 * c); }
    if (this.salto) for (const s of ['Left', 'Right']) { ad(s + 'Foot', 34 * this.salto, 0, 0); ad(s + 'ToeBase', -30 * this.salto, 0, 0); }
    for (const n in this.osso) { if (/Hand(?=[A-Z])/.test(n)) { if (ja) { const d = n[0] === 'L' ? 1 : -1, th = n.includes('Thumb'); this.osso[n].rotation.set(th ? 4 : 11 * R, th ? 0 : 0, th ? 0 : -9 * d * R); if (th) this.osso[n].rotation.set(0, 0, 0); } continue; }
      const b = po.b[n] || [0, 0, 0], x = extra[n] || [0, 0, 0]; alvo.setFromEuler(e.set((b[0] + x[0]) * R, (b[1] + x[1]) * R, (b[2] + x[2]) * R)); this.osso[n].quaternion.slerp(alvo, f); }
    // piscar
    const pc = calmo && (t % 4.3) < .16 ? Math.sin((t % 4.3) / .16 * Math.PI) : 0; for (const m of [this.mCorpo, this.mCil]) if (m?.morphTargetInfluences) m.morphTargetInfluences[0] = pc;
    // mantém o pé de apoio no chão
    this.corpo.position.y = 0; this.corpo.updateMatrixWorld(true); const v = new THREE.Vector3(); let y = 1e9;
    for (const s of ['Left', 'Right']) { const i = this.J.find(j => j.n === s + 'ToeBase'), h = i.h[1]; v.setFromMatrixPosition(this.osso[s + 'ToeBase'].matrixWorld); y = Math.min(y, v.y - h); if (!this.salto) { const k = this.J.find(j => j.n === s + 'Foot').h[1]; v.setFromMatrixPosition(this.osso[s + 'Foot'].matrixWorld); y = Math.min(y, v.y - k); } }
    this.corpo.position.y = -y + (this.sola || 0);
  }
  enquadrar(m) { const h = (this.med?.altura || 165) / 10; this.modo = m; this.alvo = m === 'rosto' ? { y: h * .915, d: 12.5 } : m === 'busto' ? { y: h * .8, d: 22 } : m === 'pes' ? { y: h * .13, d: 18 } : m === 'pernas' ? { y: h * .3, d: 31 } : { y: h * .5, d: h * 2.55 }; }
  tamanho(w, h, margem = {}) { this.w = w; this.h = h; this.margem = margem; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * (this.nitidez || 1)); this.r.setSize(w, h, false); }
  quadro(dt) {
    const f = this.pronto1 ? 1 - Math.exp(-dt * 6) : 1; this.pronto1 = true; for (const k of ['y', 'd']) this.foco[k] += (this.alvo[k] - this.foco[k]) * f;
    this.ang += this.vang * dt; this.vang *= Math.exp(-dt * 3.5); this.giro.rotation.y = this.ang; this.posar(dt);
    const { w, h } = this, m = { e: 0, d: 0, t: 0, b: 0, ...this.margem }, iw = Math.max(80, w - m.e - m.d), ih = Math.max(80, h - m.t - m.b);
    const c = this.cam; c.aspect = w / h; const v = Math.min(1, iw / ih / .5), d = this.foco.d * h / ih / v; c.position.set(0, this.foco.y + d * .03, d); c.lookAt(0, this.foco.y, 0);
    c.setViewOffset(w, h, -(m.e - m.d) / 2, -(m.t - m.b) / 2, w, h); c.updateProjectionMatrix();
    const zb = 130 + d, hv = 2 * zb * Math.tan(c.fov * R / 2), k = Math.max(hv / 144, hv * c.aspect / 256) * 1.12; this.fundo.scale.set(k, k, 1); this.fundo.position.y = 14 * .4 + this.foco.y * .6 ;
    this.r.render(this.cena, c);
  }
  foto(w = 360, h = 480) { const o = [this.w, this.h, this.margem, this.r.getPixelRatio()], f = { ...this.foco }, a = this.ang, H = this.med.altura / 10; this.ang = .15; this.foco = { y: H * .5, d: H * 2.35 }; const al = this.alvo; this.alvo = this.foco; this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.w = w; this.h = h; this.margem = {}; this.quadro(0); const u = this.r.domElement.toDataURL('image/webp', .82); [this.w, this.h, this.margem] = o; this.r.setPixelRatio(o[3]); this.r.setSize(o[0], o[1], false); this.foco = f; this.alvo = al; this.ang = a; this.quadro(0); return u; }
}
