// Nạp Đốt — trình xem 3D giải phẫu bài tập (chạy trực tiếp trong app, không cần mạng).
// Người 3D dựng bằng code: xương, cơ (co giãn giữ thể tích), da dạng ảnh quét; cơ đang tập phát sáng.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MUS, EXM, GROUPS } from './anat-data.mjs';

const DEG = Math.PI / 180, UP = new THREE.Vector3(0, -1, 0), FWD = new THREE.Vector3(0, 0, 1);
const LEN = { ua: 0.3, fa: 0.255, grip: 0.325, th: 0.43, sh: 0.42 };
const v3 = a => new THREE.Vector3(a[0], a[1], a[2]);
const mir = a => a && [-a[0], a[1], a[2]];
const lerp = (a, b, t) => a + (b - a) * t;
const lerpA = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
const ease = t => t < 0 ? 0 : t > 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * t);

// ---------- vật liệu ----------
let MAT = null;
function fiberTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 150; i++) {
    const x = Math.random() * 128, w = 0.6 + Math.random() * 1.6, v = Math.floor(150 + Math.random() * 105);
    g.strokeStyle = `rgba(${v},${v},${v},${0.35 + Math.random() * 0.5})`; g.lineWidth = w;
    g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 256; y += 16) g.lineTo(x + Math.sin(y * 0.05 + i) * 1.2, y); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function mats() {
  if (MAT) return MAT;
  const fib = fiberTex();
  const mus = (col, em) => new THREE.MeshPhysicalMaterial({ color: col, vertexColors: true, map: fib, bumpMap: fib, bumpScale: 0.6, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.32, sheen: 0.4, sheenColor: new THREE.Color('#ff9c8c'), emissive: em || 0x000000, emissiveIntensity: 0 });
  MAT = {
    n: mus(new THREE.Color(0.66, 0.6, 0.6)),
    p: mus(new THREE.Color(1, 0.96, 0.95), new THREE.Color('#ff2414')),
    s: mus(new THREE.Color(1, 0.92, 0.86), new THREE.Color('#ff7a12')),
    g: new THREE.MeshPhysicalMaterial({ color: 0x8a5a5a, transparent: true, opacity: 0.16, roughness: 0.5, depthWrite: false }),
    pick: new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, map: fib, emissive: new THREE.Color('#38c8ff'), emissiveIntensity: 0.9, roughness: 0.4 }),
    bone: new THREE.MeshPhysicalMaterial({ color: 0xeadfc8, roughness: 0.48, clearcoat: 0.25, clearcoatRoughness: 0.5, side: THREE.DoubleSide }),
    dark: new THREE.MeshStandardMaterial({ color: 0x241612, roughness: 0.9 }),
    cart: new THREE.MeshPhysicalMaterial({ color: 0xc9d6d8, roughness: 0.3, clearcoat: 0.6, transparent: true, opacity: 0.85 }),
    skin: new THREE.ShaderMaterial({
      uniforms: { c: { value: new THREE.Color('#4fc3ff') }, k: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec3 n;varying vec3 v;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);n=normalize(normalMatrix*normal);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform vec3 c;uniform float k;varying vec3 n;varying vec3 v;void main(){float f=pow(1.0-abs(dot(normalize(n),normalize(v))),2.4);gl_FragColor=vec4(c*(f*0.9+0.025)*k,1.0);}'
    }),
    steel: new THREE.MeshPhysicalMaterial({ color: 0xc8ccd2, metalness: 1, roughness: 0.28 }),
    iron: new THREE.MeshPhysicalMaterial({ color: 0x24272c, metalness: 0.6, roughness: 0.45 }),
    pad: new THREE.MeshPhysicalMaterial({ color: 0x23262d, roughness: 0.75, clearcoat: 0.2 }),
    frame: new THREE.MeshPhysicalMaterial({ color: 0x3a3f48, metalness: 0.7, roughness: 0.35 }),
    cable: new THREE.LineBasicMaterial({ color: 0x9fb4c8, transparent: true, opacity: 0.8 })
  };
  return MAT;
}

// ---------- hình học ----------
const spindleCache = {};
function spindle(pk) {
  const key = pk.toFixed(2); if (spindleCache[key]) return spindleCache[key];
  const pts = [], N = 22, rf = t => { const s = t < pk ? Math.sin(Math.PI / 2 * t / pk) : Math.sin(Math.PI / 2 * (1 - t) / (1 - pk)); return Math.max(0.06, Math.pow(Math.max(0, s), 0.75)) * 0.5 };
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push(new THREE.Vector2(i === 0 || i === N ? 0.0001 : rf(t), t - 0.5)) }
  const g = new THREE.LatheGeometry(pts, 20);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), belly = new THREE.Color('#b52a24'), deep = new THREE.Color('#7d1716'), tend = new THREE.Color('#e9dccb'), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) + 0.5, r = Math.hypot(pos.getX(i), pos.getZ(i)) * 2;
    const w = 1 - THREE.MathUtils.smoothstep(r, 0.18, 0.5);
    tmp.copy(belly).lerp(deep, Math.abs(Math.sin(Math.atan2(pos.getZ(i), pos.getX(i)) * 3)) * 0.25).lerp(tend, w);
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b; void y;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  return spindleCache[key] = g;
}
function longBone(len, r, kneeA = 0.85, kneeB = 0.75) {
  const pts = [], N = 28;
  for (let i = 0; i <= N; i++) {
    const t = i / N, e = Math.sin(Math.PI * Math.min(t, 1 - t) * 6.5), env = Math.min(1, e < 0 ? 1 : e) * (t < 0.08 || t > 0.92 ? Math.sin(Math.PI * Math.min(t, 1 - t) / 0.16) : 1);
    const rr = r * (1 + kneeA * Math.exp(-(((t - 0.05) / 0.07) ** 2)) + kneeB * Math.exp(-(((t - 0.95) / 0.07) ** 2))) * Math.max(0.02, env);
    pts.push(new THREE.Vector2(i === 0 || i === N ? 0.0001 : rr, -t * len));
  }
  return new THREE.LatheGeometry(pts, 14);
}
function tube(points, r, seg = 20) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(v3)), seg, r, 7, false) }
function add(parent, geo, mat, pos, rot, scale, name) {
  const m = new THREE.Mesh(geo, mat); if (pos) m.position.set(...pos); if (rot) m.rotation.set(rot[0] * DEG, rot[1] * DEG, rot[2] * DEG);
  if (scale) m.scale.set(...scale); m.castShadow = true; if (name) m.userData.n = name; parent.add(m); return m;
}
function obj(parent, p) { const o = new THREE.Object3D(); o.position.set(...p); parent.add(o); return o }

// ---------- khung xương có khớp ----------
function buildRig() {
  const root = new THREE.Object3D(), pelP = obj(root, [0, -0.07, 0]), pel = obj(pelP, [0, 0.07, 0]);
  const sp = obj(pel, [0, 0.08, 0]), ch = obj(sp, [0, 0.17, 0]), nk = obj(ch, [0, 0.3, 0]), hd = obj(nk, [0, 0.09, 0]);
  const J = { root, pelP, pel, sp, ch, nk, hd };
  for (const s of [1, -1]) {
    const X = s > 0 ? 'L' : 'R';
    const ua = obj(ch, [0.185 * s, 0.255, -0.01]), fa = obj(ua, [0, -LEN.ua, 0]), hn = obj(fa, [0, -LEN.fa, 0]);
    const th = obj(root, [0.095 * s, -0.07, 0]), sh = obj(th, [0, -LEN.th, 0]), ft = obj(sh, [0, -LEN.sh, 0]);
    Object.assign(J, { ['ua' + X]: ua, ['fa' + X]: fa, ['hn' + X]: hn, ['th' + X]: th, ['sh' + X]: sh, ['ft' + X]: ft });
  }
  return J;
}
function buildBones(J) {
  const M = mats(), B = M.bone, grp = [];
  const put = (...a) => { const m = add(...a); grp.push(m); return m };
  // hộp sọ
  put(J.hd, new THREE.SphereGeometry(0.093, 36, 28), B, [0, 0.105, -0.012], null, [0.86, 1, 1.08], 'Hộp sọ');
  put(J.hd, new THREE.SphereGeometry(0.055, 24, 18), B, [0, 0.05, 0.045], null, [1.05, 0.95, 0.9], 'Xương hàm trên');
  put(J.hd, tube([[-0.052, 0.045, 0.0], [-0.048, 0.0, 0.035], [0, -0.022, 0.078], [0.048, 0.0, 0.035], [0.052, 0.045, 0.0]], 0.011), B, null, null, null, 'Xương hàm dưới');
  for (const s of [1, -1]) {
    put(J.hd, new THREE.SphereGeometry(0.02, 16, 12), M.dark, [0.032 * s, 0.09, 0.072], null, [1, 0.85, 0.6]);
    put(J.hd, new THREE.SphereGeometry(0.016, 12, 10), B, [0.06 * s, 0.065, 0.045], null, [1.3, 0.7, 1], 'Xương gò má');
  }
  put(J.hd, new THREE.ConeGeometry(0.009, 0.022, 3), M.dark, [0, 0.062, 0.093], [180, 0, 0]);
  put(J.hd, new THREE.CylinderGeometry(0.03, 0.03, 0.012, 18, 1, true, -1.2, 2.4), new THREE.MeshPhysicalMaterial({ color: 0xf6f1e6, roughness: 0.25, side: THREE.DoubleSide }), [0, 0.018, 0.05]);
  // cột sống
  const vert = (p, y, r, z) => { put(p, new THREE.CylinderGeometry(r, r * 1.05, 0.017, 14), B, [0, y, z], null, null, 'Cột sống'); put(p, new THREE.BoxGeometry(0.012, 0.014, 0.03), B, [0, y - 0.004, z - 0.03], [-20, 0, 0], null, 'Cột sống'); put(p, new THREE.BoxGeometry(0.05, 0.008, 0.01), B, [0, y, z - 0.012]) };
  for (let i = 0; i < 4; i++) vert(J.pel, 0.04 + i * 0.022, 0.019, -0.055);
  for (let i = 0; i < 7; i++) vert(J.sp, 0.0 + i * 0.024, 0.02, -0.058);
  for (let i = 0; i < 12; i++) vert(J.ch, 0.0 + i * 0.024, 0.016 - i * 0.0003, -0.062);
  for (let i = 0; i < 4; i++) vert(J.nk, 0.0 + i * 0.022, 0.012, -0.03);
  // lồng ngực
  for (let i = 0; i < 11; i++) {
    const y = 0.255 - i * 0.021, a = 0.07 + 0.065 * Math.sin(Math.PI * (i + 1.6) / 12), b = 0.075 + 0.025 * Math.sin(Math.PI * (i + 1) / 12);
    const fmax = (i < 7 ? 168 : 150 - (i - 7) * 26) * DEG;
    for (const s of [1, -1]) {
      const pts = []; for (let k = 0; k <= 14; k++) { const f = 0.22 + (fmax - 0.22) * k / 14; pts.push([s * a * Math.sin(f), y - 0.055 * (1 - Math.cos(f)) * 0.5 - (i > 6 ? 0.01 : 0), -0.06 - b * Math.cos(f) + b * 0.0 + 0.055]) }
      put(J.ch, tube(pts, 0.0072, 26), B, null, null, null, 'Xương sườn');
      if (i < 7) { const e = pts[pts.length - 1]; put(J.ch, tube([e, [s * 0.016, e[1] + 0.01, 0.098]], 0.005, 6), M.cart, null, null, null, 'Sụn sườn') }
    }
  }
  put(J.ch, new THREE.BoxGeometry(0.032, 0.17, 0.014), B, [0, 0.175, 0.1], [-9, 0, 0], null, 'Xương ức');
  for (const s of [1, -1]) {
    put(J.ch, tube([[0.018 * s, 0.278, 0.09], [0.09 * s, 0.296, 0.068], [0.175 * s, 0.288, 0.006]], 0.008, 14), B, null, null, null, 'Xương đòn');
    const shp = new THREE.Shape(); shp.moveTo(0, 0); shp.lineTo(0.085 * s, 0.035); shp.lineTo(0.08 * s, 0.17); shp.lineTo(0.0, 0.165); shp.lineTo(0, 0);
    put(J.ch, new THREE.ExtrudeGeometry(shp, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.004, bevelSegments: 2 }), B, [0.055 * s, 0.1, -0.118], [0, 14 * s, 0], null, 'Xương bả vai');
    // xương chậu
    put(J.pel, new THREE.SphereGeometry(0.1, 22, 14, s > 0 ? -0.2 : Math.PI - 1.5, 1.7, 0.42 * Math.PI, 0.38 * Math.PI), B, [0.03 * s, -0.01, 0.0], [0, 0, -12 * s], [1, 1.15, 0.85], 'Xương chậu');
    put(J.pel, tube([[0.09 * s, -0.07, 0.0], [0.07 * s, -0.1, 0.045], [0.02 * s, -0.095, 0.06]], 0.011, 10), B, null, null, null, 'Xương chậu');
    put(J.pel, tube([[0.08 * s, -0.09, -0.03], [0.05 * s, -0.12, -0.03], [0.02 * s, -0.1, 0.04]], 0.01, 10), B, null, null, null, 'Xương ngồi');
    // tay
    const ua = J['ua' + (s > 0 ? 'L' : 'R')], fa = J['fa' + (s > 0 ? 'L' : 'R')], hn = J['hn' + (s > 0 ? 'L' : 'R')];
    put(ua, new THREE.SphereGeometry(0.024, 18, 14), B, [0.004 * s, 0.002, 0], null, null, 'Xương cánh tay');
    put(ua, longBone(0.3, 0.012, 0.9, 1.2), B, [0, 0, 0], null, null, 'Xương cánh tay');
    put(fa, longBone(0.255, 0.0085, 1.1, 0.9), B, [0.012 * s, 0, 0.004], null, null, 'Xương quay');
    put(fa, longBone(0.265, 0.008, 1.5, 0.5), B, [-0.012 * s, 0.012, -0.006], null, null, 'Xương trụ');
    put(hn, new THREE.SphereGeometry(0.018, 12, 10), B, [0, -0.012, 0], null, [1.4, 0.8, 0.7], 'Xương cổ tay');
    for (let f = 0; f < 4; f++) { const x = (-0.02 + f * 0.013) * s, L = f === 3 ? 0.85 : f === 0 ? 0.92 : 1; put(hn, tube([[x, -0.02, 0], [x * 1.08, -0.082, 0.004], [x * 1.1, -0.082 - 0.032 * L, 0.022], [x * 1.1, -0.088 - 0.02 * L, 0.05], [x * 1.08, -0.072, 0.052]], 0.0045, 14), B, null, null, null, 'Xương bàn & ngón tay') }
    put(hn, tube([[0.022 * s, -0.018, 0.008], [0.04 * s, -0.045, 0.03], [0.03 * s, -0.07, 0.055], [0.012 * s, -0.08, 0.058]], 0.005, 10), B, null, null, null, 'Xương ngón cái');
    // chân
    const th = J['th' + (s > 0 ? 'L' : 'R')], sh = J['sh' + (s > 0 ? 'L' : 'R')], ft = J['ft' + (s > 0 ? 'L' : 'R')];
    put(th, new THREE.SphereGeometry(0.024, 18, 14), B, [-0.012 * s, 0.006, 0], null, null, 'Xương đùi');
    put(th, tube([[-0.012 * s, 0.004, 0], [0.012 * s, -0.025, 0], [0.018 * s, -0.04, 0]], 0.012, 8), B, null, null, null, 'Xương đùi');
    put(th, new THREE.SphereGeometry(0.02, 12, 10), B, [0.04 * s, -0.03, -0.005], null, null, 'Mấu chuyển lớn');
    put(th, longBone(0.405, 0.014, 0.6, 0.4), B, [0.016 * s, -0.025, 0], [0, 0, -2.2 * s], null, 'Xương đùi');
    for (const q of [1, -1]) put(th, new THREE.SphereGeometry(0.022, 14, 12), B, [q * 0.022, -0.413, -0.006], null, [1, 1, 1.2], 'Lồi cầu xương đùi');
    put(sh, new THREE.SphereGeometry(0.022, 14, 12), B, [0, 0.008, 0.046], null, [1, 1.2, 0.55], 'Xương bánh chè');
    put(sh, longBone(0.415, 0.0155, 1.6, 0.7), B, [-0.004 * s, -0.005, 0.0], null, null, 'Xương chày');
    put(sh, longBone(0.39, 0.0065, 1.4, 1.2), B, [0.03 * s, -0.025, -0.01], null, null, 'Xương mác');
    put(ft, new THREE.SphereGeometry(0.02, 12, 10), B, [0, -0.012, 0.005], null, null, 'Xương sên');
    put(ft, new THREE.SphereGeometry(0.024, 14, 10), B, [0, -0.04, -0.042], null, [0.8, 0.9, 1.4], 'Xương gót');
    for (let f = 0; f < 5; f++) { const x = (-0.024 + f * 0.012) * s; put(ft, tube([[x * 0.6, -0.03, 0.02], [x, -0.05, 0.09], [x * 1.05, -0.062, 0.145], [x * 1.08, -0.064, 0.18]], f === 0 ? 0.0062 : 0.0045, 10), B, null, null, null, 'Xương bàn & ngón chân') }
  }
  put(J.pel, new THREE.ConeGeometry(0.04, 0.11, 14), B, [0, 0.0, -0.065], [180 + 25, 0, 0], [1, 1, 0.5], 'Xương cùng');
  return grp;
}
function buildSkin(J) {
  const M = mats(), K = M.skin, g = [];
  const cap = (p, r, l, pos, rot, sc) => { const m = add(p, new THREE.CapsuleGeometry(r, l, 8, 20), K, pos, rot, sc); m.castShadow = false; m.renderOrder = 5; g.push(m) };
  cap(J.ch, 0.155, 0.12, [0, 0.16, -0.005], null, [1, 1, 0.66]);
  cap(J.sp, 0.135, 0.06, [0, 0.07, -0.005], null, [1, 1, 0.66]);
  cap(J.pel, 0.155, 0.04, [0, -0.01, -0.01], null, [1, 1, 0.7]);
  cap(J.nk, 0.05, 0.06, [0, 0.04, -0.01]);
  const hm = add(J.hd, new THREE.SphereGeometry(0.1, 28, 22), K, [0, 0.085, 0.005], null, [0.85, 1.12, 1.02]); hm.castShadow = false; hm.renderOrder = 5; g.push(hm);
  for (const X of ['L', 'R']) {
    cap(J['ua' + X], 0.052, 0.21, [0, -0.15, 0]); cap(J['fa' + X], 0.042, 0.19, [0, -0.125, 0]); cap(J['hn' + X], 0.03, 0.09, [0, -0.08, 0.008], null, [1.2, 1, 0.6]);
    cap(J['th' + X], 0.083, 0.28, [0, -0.2, 0]); cap(J['sh' + X], 0.056, 0.3, [0, -0.2, -0.008]); cap(J['ft' + X], 0.042, 0.15, [0, -0.04, 0.06], [90, 0, 0], [1, 1, 0.75]);
  }
  return g;
}
function buildMuscles(J, scene) {
  const out = [];
  for (const m of MUS) for (const s of [1, -1]) {
    const X = s > 0 ? 'L' : 'R', fr = n => ['ua', 'fa', 'hn', 'th', 'sh', 'ft'].includes(n) ? J[n + X] : J[n];
    const o = fr(m[3]), i = fr(m[5]), sx = a => [a[0] * s, a[1], a[2]];
    const segs = m[11] || 1;
    for (let k = 0; k < segs; k++) {
      const mesh = new THREE.Mesh(spindle(segs > 1 ? 0.5 : m[10]), mats().n);
      mesh.matrixAutoUpdate = false; mesh.castShadow = true; scene.add(mesh);
      out.push({ mesh, id: m[0], g: m[1], n: m[2], o, i, op: v3(sx(m[4])), ip: v3(sx(m[6])), w: m[7], t: m[8], hint: v3(sx(m[9])).normalize(), seg: [k / segs, (k + 1) / segs], segs, L0: 0 });
      mesh.userData.n = m[2]; mesh.userData.g = GROUPS[m[1]];
    }
  }
  return out;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _q = new THREE.Quaternion(), _h = new THREE.Vector3();
function placeMuscles(list, init) {
  for (const u of list) {
    u.o.localToWorld(_a.copy(u.op)); u.i.localToWorld(_b.copy(u.ip));
    _d.subVectors(_b, _a); const L = _d.length();
    if (init) { u.L0 = L; }
    const len = L * (u.seg[1] - u.seg[0]) * (u.segs > 1 ? 0.9 : 1);
    _y.copy(_d).divideScalar(L || 1);
    u.o.getWorldQuaternion(_q); _h.copy(u.hint).applyQuaternion(_q);
    _z.copy(_h).addScaledVector(_y, -_h.dot(_y)); if (_z.lengthSq() < 1e-6) _z.set(0, 0, 1); _z.normalize();
    _x.crossVectors(_y, _z);
    const vol = Math.min(1.45, Math.max(0.78, Math.sqrt((u.L0 || L) / (L || 1))));
    const mid = _a.clone().addScaledVector(_d, (u.seg[0] + u.seg[1]) / 2);
    const e = u.mesh.matrix.elements, sx = u.w * vol, sz = u.t * vol;
    e[0] = _x.x * sx; e[1] = _x.y * sx; e[2] = _x.z * sx; e[3] = 0;
    e[4] = _y.x * len; e[5] = _y.y * len; e[6] = _y.z * len; e[7] = 0;
    e[8] = _z.x * sz; e[9] = _z.y * sz; e[10] = _z.z * sz; e[11] = 0;
    e[12] = mid.x; e[13] = mid.y; e[14] = mid.z; e[15] = 1;
    u.mesh.matrixWorldNeedsUpdate = true; u.vol = vol;
  }
}

// ---------- tư thế ----------
function resolve(P) {
  const side = (X) => {
    const R = X === 'R', pick = k => P[k + X] !== undefined ? { v: P[k + X], own: 1 } : P[k] !== undefined ? { v: P[k], own: 0 } : null;
    const conv = (o, isDir2) => !o || o.v === null ? null : (R && !o.own ? (isDir2 ? o.v.map(mir) : mir(o.v)) : o.v);
    const arm = {}, leg = {};
    const h = pick('h'), hc = pick('hc'), hp = pick('hp'), a = pick('a');
    if (h) Object.assign(arm, { m: 'ik', f: 'w', t: conv(h) }); else if (hc) Object.assign(arm, { m: 'ik', f: 'c', t: conv(hc) }); else if (hp) Object.assign(arm, { m: 'ik', f: 'p', t: conv(hp) });
    else Object.assign(arm, { m: 'dir', f: P.af === 'w' ? 'w' : 'c', d: conv(a || { v: [[0.13, -1, 0], [0.08, -1, 0.1]] }, 1) });
    arm.hf = conv(pick('hf'));
    arm.p = conv(pick('ep')) || (R ? [-0.6, -0.3, -0.6] : [0.6, -0.3, -0.6]);
    const f = pick('f'), l = pick('l');
    if (f && f.v) Object.assign(leg, { m: 'ik', t: conv(f) }); else Object.assign(leg, { m: 'dir', f: P.lf || 'b', d: conv(l || { v: [[0.05, -1, 0], [0.02, -1, -0.02]] }, 1) });
    leg.p = conv(pick('kp')) || (R ? [-0.15, 0, 1] : [0.15, 0, 1]);
    leg.fd = conv(pick('fd')) || (R ? [-0.06, -0.25, 1] : [0.06, -0.25, 1]);
    return { arm, leg };
  };
  const an = P.S ? ['S', P.S] : P.A ? ['A', P.A] : P.K ? ['K', P.K] : ['b', P.b || [0, 0.985, 0]];
  return { an: an[0], av: an[1], r: P.r || [0, 0, 0], t: P.t || [0, 0, 0], sp: P.sp || [0, 0, 0], ch: P.ch || [0, 0, 0], nk: P.nk || [0, 0, 0], hd: P.hd || [0, 0, 0], L: side('L'), R: side('R') };
}
function mixLimb(a, b, t) {
  if (a.m !== b.m || a.f !== b.f) return t < 0.5 ? a : b;
  const o = { ...a, p: lerpA(a.p, b.p, t) };
  if (a.t) o.t = lerpA(a.t, b.t, t); if (a.d) o.d = [lerpA(a.d[0], b.d[0], t), lerpA(a.d[1], b.d[1], t)]; if (a.fd) o.fd = lerpA(a.fd, b.fd, t);
  return o;
}
function mix(A, B, t) {
  if (t <= 0) return A; if (t >= 1) return B;
  const o = { an: A.an, av: lerpA(A.av, B.av, t) };
  for (const k of ['r', 't', 'sp', 'ch', 'nk', 'hd']) o[k] = lerpA(A[k], B[k], t);
  for (const X of ['L', 'R']) o[X] = { arm: mixLimb(A[X].arm, B[X].arm, t), leg: mixLimb(A[X].leg, B[X].leg, t) };
  return o;
}
const _pq = new THREE.Quaternion(), _dl = new THREE.Vector3();
function aim(joint, dirW, rest = UP) {
  joint.parent.getWorldQuaternion(_pq); _dl.copy(dirW).normalize().applyQuaternion(_pq.invert());
  joint.quaternion.setFromUnitVectors(rest, _dl); joint.updateMatrixWorld(true);
}
function frameDir(J, f, a) { const v = v3(a); if (f === 'w') return v; const fr = f === 'c' ? J.ch : f === 'p' ? J.pel : J.root; fr.getWorldQuaternion(_q); return v.applyQuaternion(_q) }
function framePos(J, f, a) { const v = v3(a); if (f === 'w') return v; return (f === 'c' ? J.ch : f === 'p' ? J.pel : J.root).localToWorld(v) }
function ik(j1, j2, T, pole, a, b) {
  const S = j1.getWorldPosition(new THREE.Vector3()), d = T.clone().sub(S); let dist = d.length();
  dist = Math.min(a + b - 1e-4, Math.max(Math.abs(a - b) + 1e-3, dist)); const u = d.normalize();
  const w = pole.clone().addScaledVector(u, -pole.dot(u)); if (w.lengthSq() < 1e-6) w.set(0, 0, 1).addScaledVector(u, -u.z); w.normalize();
  const ca = (a * a + dist * dist - b * b) / (2 * a * dist), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  const E = S.clone().addScaledVector(u, a * ca).addScaledVector(w, a * sa), Tt = S.clone().addScaledVector(u, dist);
  aim(j1, E.clone().sub(S)); aim(j2, Tt.sub(E));
}
const mid = (A, B) => A.getWorldPosition(new THREE.Vector3()).add(B.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5);
function applyPose(J, P) {
  const R = J.root;
  R.position.set(...(P.an === 'b' ? P.av : [0, 0, 0])); R.rotation.set(P.r[0] * DEG, P.r[1] * DEG, P.r[2] * DEG);
  J.pelP.rotation.set(P.t[0] * DEG, P.t[1] * DEG, P.t[2] * DEG);
  for (const k of ['sp', 'ch', 'nk', 'hd']) J[k].rotation.set(P[k][0] * DEG, P[k][1] * DEG, P[k][2] * DEG);
  R.updateMatrixWorld(true);
  for (const X of ['L', 'R']) { const g = P[X].leg; if (g.m === 'dir') { aim(J['th' + X], frameDir(J, g.f, g.d[0])); aim(J['sh' + X], frameDir(J, g.f, g.d[1])) } }
  if (P.an !== 'b') {
    const cur = P.an === 'S' ? mid(J.uaL, J.uaR) : P.an === 'A' ? mid(J.ftL, J.ftR) : mid(J.shL, J.shR);
    R.position.add(v3(P.av).sub(cur)); R.updateMatrixWorld(true);
  }
  for (const X of ['L', 'R']) {
    const g = P[X].leg; if (g.m === 'ik') ik(J['th' + X], J['sh' + X], v3(g.t), v3(g.p).normalize(), LEN.th, LEN.sh);
    aim(J['ft' + X], v3(g.fd), FWD);
    const a = P[X].arm;
    if (a.m === 'ik') ik(J['ua' + X], J['fa' + X], framePos(J, a.f, a.t), v3(a.p).normalize(), LEN.ua, LEN.grip);
    else { aim(J['ua' + X], frameDir(J, a.f, a.d[0])); aim(J['fa' + X], frameDir(J, a.f, a.d[1])) }
    J['hn' + X].quaternion.identity(); if (a.hf) aim(J['hn' + X], v3(a.hf));
  }
  R.updateMatrixWorld(true);
}

// ---------- đạo cụ ----------
function buildProps(ex, scene) {
  const M = mats(), P = ex.props || {}, dyn = [], g = new THREE.Group(); scene.add(g);
  const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; g.add(m); return m };
  for (const b of P.box || []) { const m = mesh(new THREE.BoxGeometry(b[3], b[4], b[5]), M.pad); m.position.set(b[0], b[1], b[2]); m.rotation.x = (b[6] || 0) * DEG;
    if (b[1] - b[4] / 2 > 0.05) { const leg = mesh(new THREE.CylinderGeometry(0.02, 0.02, b[1] - b[4] / 2, 8), M.frame); leg.position.set(b[0], (b[1] - b[4] / 2) / 2, b[2]) } }
  const barGeo = (len) => { const o = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, len, 16), M.steel); sh.rotation.z = Math.PI / 2; o.add(sh); return o };
  if (P.bar) {
    const len = P.bar === 'short' ? 0.5 : P.bar === 'ez' ? 1.2 : P.bar === 'lat' ? 1.25 : 1.9, b = barGeo(len);
    if (P.plates) for (const s of [1, -1]) for (let i = 0; i < 2; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.225 - i * 0.07, 0.225 - i * 0.07, 0.04, 36), M.iron); p.rotation.z = Math.PI / 2; p.position.x = s * (0.72 + i * 0.045); p.castShadow = true; b.add(p) }
    else if (P.bar !== 'short' && P.bar !== 'lat') for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 28), M.iron); p.rotation.z = Math.PI / 2; p.position.x = s * (len / 2 - 0.08); b.add(p) }
    b.traverse(o => o.castShadow = true); g.add(b); dyn.push({ k: 'bar', o: b });
  }
  const dumb = () => { const o = new THREE.Group(); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 12), M.steel); h.rotation.z = Math.PI / 2; o.add(h); for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 6), M.iron); w.rotation.z = Math.PI / 2; w.position.x = s * 0.11; o.add(w) } o.traverse(x => x.castShadow = true); g.add(o); return o };
  if (P.db) for (const X of P.db === 'R' ? ['R'] : ['L', 'R']) dyn.push({ k: 'db', X, h: P.db === 'h', o: dumb() });
  if (P.db1) { const o = dumb(); dyn.push({ k: 'db1', o }) }
  if (P.kb) { const o = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 18), M.iron); b.position.y = -0.13; o.add(b); const h = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 20, Math.PI), M.iron); h.position.y = -0.06; o.add(h); o.traverse(x => x.castShadow = true); g.add(o); dyn.push({ k: 'db1', o, kb: 1 }) }
  if (P.handle) { for (const X of ['L', 'R']) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.13, 12), M.frame); g.add(o); dyn.push({ k: 'grip', X, o }) } }
  if (P.rope || P.handle === 2) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), M.frame); g.add(o); dyn.push({ k: 'mid', o }) }
  if (P.cable) { const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]); const l = new THREE.Line(geo, M.cable); g.add(l); dyn.push({ k: 'cable', o: l, to: v3(P.cable) });
    const pul = mesh(new THREE.TorusGeometry(0.05, 0.015, 8, 20), M.frame); pul.position.set(...P.cable); pul.rotation.y = Math.PI / 2;
    const col = mesh(new THREE.BoxGeometry(0.12, 2.4, 0.12), M.frame); col.position.set(P.cable[0], 1.2, P.cable[2] + (P.cable[2] > 0 ? 0.3 : -0.3)) }
  if (P.bars) { const b = barGeo(1.3); b.position.set(0, P.bars, 0.02); g.add(b); for (const s of [1, -1]) { const p = mesh(new THREE.CylinderGeometry(0.025, 0.025, P.bars, 10), M.frame); p.position.set(s * 0.65, P.bars / 2, 0.02) } }
  if (P.pbars) for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 12), M.steel); b.rotation.x = Math.PI / 2; b.position.set(s * 0.26, 1.24, 0.05); b.castShadow = true; g.add(b); for (const z of [-0.35, 0.45]) { const p = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.24, 8), M.frame); p.position.set(s * 0.26, 0.62, z) } }
  if (P.tbar) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 12), M.steel); b.castShadow = true; g.add(b); const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 28), M.iron); pl.castShadow = true; g.add(pl); dyn.push({ k: 'tbar', o: b, pl, from: v3(P.tbar) }) }
  if (P.wheel) { const o = new THREE.Group(); const w = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.025, 12, 28), M.iron); w.rotation.y = Math.PI / 2; o.add(w); const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 10), M.steel); ax.rotation.z = Math.PI / 2; o.add(ax); o.traverse(x => x.castShadow = true); g.add(o); dyn.push({ k: 'wheel', o }) }
  if (P.plate) { const o = mesh(new THREE.BoxGeometry(0.62, 0.5, 0.03), M.frame); dyn.push({ k: 'plate', o }) }
  if (P.pad) for (const X of ['L', 'R']) { const o = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 14), M.pad); dyn.push({ k: 'pad', X, o }) }
  if (P.bike) { const c = P.bike; const fr = mesh(new THREE.BoxGeometry(0.08, 0.08, 0.8), M.frame); fr.position.set(0, 0.55, 0.15); fr.rotation.x = -0.35;
    const seat = mesh(new THREE.BoxGeometry(0.22, 0.05, 0.26), M.pad); seat.position.set(0, 0.83, -0.12); const fly = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 32), M.iron); fly.rotation.z = Math.PI / 2; fly.position.set(0, 0.32, 0.68);
    const bar = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 10), M.steel); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.08, 0.55); const st = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.75, 8), M.frame); st.position.set(0, 0.7, 0.58);
    const cr = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 14), M.steel); cr.rotation.z = Math.PI / 2; cr.position.set(...c) }
  if (P.jump) { const curve = new THREE.EllipseCurve(0, 0, 0.62, 1.0, 0, Math.PI * 2); const pts = curve.getPoints(48).map(p => new THREE.Vector3(0, p.y, p.x)); const geo = new THREE.BufferGeometry().setFromPoints(pts); const l = new THREE.LineLoop(geo, new THREE.LineBasicMaterial({ color: 0xffd166 })); g.add(l); dyn.push({ k: 'rope', o: l }) }
  return { g, dyn };
}
const _m1 = new THREE.Vector3(), _m2 = new THREE.Vector3(), _gp = new THREE.Vector3();
function gripPos(J, X, out) { return J['hn' + X].localToWorld(out.set(0, -0.085, 0.03)) }
function updateProps(pr, J, time) {
  for (const d of pr.dyn) {
    if (d.k === 'bar' || d.k === 'mid' || d.k === 'db1' || d.k === 'wheel') {
      gripPos(J, 'L', _m1); gripPos(J, 'R', _m2); const c = _gp.addVectors(_m1, _m2).multiplyScalar(0.5);
      d.o.position.copy(c);
      if (d.k === 'bar') { const dir = _m1.clone().sub(_m2); dir.y = d.o.userData.lvl ? 0 : dir.y; if (dir.lengthSq() > 1e-5) d.o.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.normalize()) }
      if (d.k === 'db1' && !d.kb) d.o.rotation.set(0, 0, Math.PI / 2);
      if (d.k === 'wheel') d.o.position.y = 0.1;
    } else if (d.k === 'db' || d.k === 'grip') {
      gripPos(J, d.X, d.o.position); J['hn' + d.X].getWorldQuaternion(d.o.quaternion);
      if (d.k === 'db' && d.h) d.o.rotateY(Math.PI / 2); if (d.k === 'grip') d.o.rotateZ(Math.PI / 2);
    } else if (d.k === 'cable') {
      gripPos(J, 'L', _m1); gripPos(J, 'R', _m2); const c = _gp.addVectors(_m1, _m2).multiplyScalar(0.5);
      const a = d.o.geometry.attributes.position; a.setXYZ(0, c.x, c.y, c.z); a.setXYZ(1, d.to.x, d.to.y, d.to.z); a.needsUpdate = true;
    } else if (d.k === 'tbar') {
      gripPos(J, 'L', _m1); gripPos(J, 'R', _m2); const c = _gp.addVectors(_m1, _m2).multiplyScalar(0.5).add(new THREE.Vector3(0, -0.02, 0.06));
      const dir = c.clone().sub(d.from), len = dir.length() + 0.15; d.o.scale.set(1, len, 1); d.o.position.copy(d.from).addScaledVector(dir.normalize(), len / 2); d.o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      d.pl.position.copy(d.from).addScaledVector(dir, len - 0.12); d.pl.quaternion.copy(d.o.quaternion);
    } else if (d.k === 'plate') {
      const c = mid(J.ftL, J.ftR); d.o.position.copy(c).add(new THREE.Vector3(0, 0.05, 0.05)); d.o.rotation.set(-45 * DEG, 0, 0);
    } else if (d.k === 'pad') {
      J['sh' + d.X].localToWorld(d.o.position.set(0, -0.36, 0.07)); J['sh' + d.X].getWorldQuaternion(d.o.quaternion); d.o.rotateZ(Math.PI / 2);
    } else if (d.k === 'rope') {
      gripPos(J, 'L', _m1); gripPos(J, 'R', _m2); d.o.position.set(0, (_m1.y + _m2.y) / 2 - 0.0, (_m1.z + _m2.z) / 2); d.o.position.y = 0.95; d.o.rotation.x = time * Math.PI * 4;
      d.o.scale.set(1, 1, 1);
    }
  }
}

// ---------- gắn vào giao diện ----------
let RENDERER = null;
function renderer() {
  if (RENDERER) return RENDERER;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
  r.outputColorSpace = THREE.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  return RENDERER = r;
}
export function supported() { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))) } catch (e) { return false } }
export function has(k) { return !!EXM[k] }
export function groups(k) { const e = EXM[k]; return e ? { p: e.p.map(g => GROUPS[g]), s: e.s.map(g => GROUPS[g]) } : null }

export function mount(el, key, opt = {}) {
  const ex = EXM[key]; if (!ex) return null;
  const M = mats(), r = renderer();
  el.classList.add('a3d');
  el.innerHTML = `<div class="a3v"><div class="a3leg"></div><div class="a3tip" hidden></div><div class="a3hint">Kéo để xoay · chụm để phóng to · chạm vào cơ để xem tên</div></div>
  <div class="a3bar"><div class="a3seg" role="group" aria-label="Lớp hiển thị"><button data-ly="skin" class="on">Da</button><button data-ly="mus" class="on">Cơ</button><button data-ly="bone" class="on">Xương</button><button data-ly="focus">Cơ tập</button></div>
  <div class="a3seg"><button data-pl aria-label="Tạm dừng">❚❚</button><button data-sp>1×</button></div>
  <div class="a3seg" role="group" aria-label="Góc nhìn"><button data-vw="front">Trước</button><button data-vw="side">Bên</button><button data-vw="back">Sau</button></div></div>`;
  const view = el.querySelector('.a3v'); view.prepend(r.domElement); r.domElement.className = 'a3c';
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r); const env = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = env; scene.environmentIntensity = 0.5; pm.dispose();
  scene.add(new THREE.HemisphereLight(0xa8c4ff, 0x2a1d16, 0.55));
  const key1 = new THREE.DirectionalLight(0xfff0e0, 2.4); key1.position.set(1.8, 3.6, 2.6); key1.castShadow = true; key1.shadow.mapSize.set(1024, 1024);
  Object.assign(key1.shadow.camera, { left: -1.6, right: 1.6, top: 2.6, bottom: -0.6, near: 0.5, far: 9 }); key1.shadow.bias = -0.0004; key1.shadow.radius = 4; scene.add(key1);
  const rim = new THREE.DirectionalLight(0x6fb6ff, 1.6); rim.position.set(-2.5, 2.2, -3); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0xff9a7a, 0.6); rim2.position.set(3, 1, -2); scene.add(rim2);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(2.2, 64), new THREE.ShadowMaterial({ opacity: 0.38 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const grid = new THREE.PolarGridHelper(1.6, 12, 6, 64, 0x2c5d7a, 0x1b3447); grid.position.y = 0.002; grid.material.transparent = true; grid.material.opacity = 0.55; scene.add(grid);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.58, 1.62, 96), new THREE.MeshBasicMaterial({ color: 0x45c6ff, transparent: true, opacity: 0.6 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.003; scene.add(ring);

  const J = buildRig(); scene.add(J.root);
  const bones = buildBones(J), skin = buildSkin(J), mus = buildMuscles(J, scene);
  applyPose(J, resolve({})); placeMuscles(mus, true);
  const P = new Set(ex.p), S = new Set(ex.s);
  const role = u => P.has(u.g) ? 'p' : S.has(u.g) ? 's' : 'n';
  const props = buildProps(ex, scene);
  const keys = ex.k.map(resolve), cyc = ex.k.length > 2, T = cyc ? (ex.cy || 1.2) : ex.st ? 5.2 : 3.4;
  const st = { t: 0, speed: 1, play: true, ly: { skin: true, mus: true, bone: true, focus: false }, pick: null, pickT: 0, glow: 0 };
  // tư thế theo thời gian
  const at = (time) => {
    if (cyc) { const n = keys.length, f = ((time / T) % 1 + 1) % 1 * n, i = Math.floor(f); return { P: mix(keys[i], keys[(i + 1) % n], f - i), v: 1 } }
    const ph = ((time / T) % 1 + 1) % 1, a = 0.1, b = 0.45, c = 0.55; let u, v;
    if (ph < a) { u = 0; v = 0 } else if (ph < b) { const q = (ph - a) / (b - a); u = ease(q); v = Math.sin(Math.PI * q) } else if (ph < c) { u = 1; v = 0 } else { const q = (ph - c) / (1 - c); u = 1 - ease(q); v = Math.sin(Math.PI * q) * 0.8 }
    return { P: mix(keys[0], keys[1], u), v };
  };
  // khung camera
  const cam = new THREE.PerspectiveCamera(32, 1, 0.05, 40);
  const box = new THREE.Box3();
  for (const q of [0, 0.25, 0.5, 0.75]) { applyPose(J, at(q * T).P); J.root.updateMatrixWorld(true); for (const n of ['hd', 'hnL', 'hnR', 'ftL', 'ftR', 'pel', 'ch', 'faL', 'faR', 'shL', 'shR']) box.expandByPoint(J[n].getWorldPosition(new THREE.Vector3()));
    box.expandByPoint(J.hd.localToWorld(new THREE.Vector3(0, 0.21, 0))); for (const X of ['L', 'R']) box.expandByPoint(J['ft' + X].localToWorld(new THREE.Vector3(0, -0.06, 0.2))) }
  box.expandByScalar(0.1); box.min.y = Math.max(0, box.min.y - 0.05);
  const ctr = box.getCenter(new THREE.Vector3()), rad = box.getSize(new THREE.Vector3()).length() / 2;
  const ctl = new OrbitControls(cam, r.domElement); ctl.target.copy(ctr); ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = 0.6; ctl.maxDistance = 7; ctl.maxPolarAngle = Math.PI * 0.62;
  const setView = (az, el2) => { const d = rad / Math.sin(16 * DEG) * Math.max(1.05, 1.15 / Math.min(1, cam.aspect * 1.25)); const A = az * DEG, E = el2 * DEG; cam.position.set(ctr.x + d * Math.cos(E) * Math.sin(A), ctr.y + d * Math.sin(E), ctr.z + d * Math.cos(E) * Math.cos(A)); ctl.update() };
  setView(ex.cam ? ex.cam[0] : 40, ex.cam ? ex.cam[1] : 10);
  // chú thích nhóm cơ
  el.querySelector('.a3leg').innerHTML = `<span><i class="a3p"></i>Cơ chính: ${ex.p.map(g => GROUPS[g]).join(', ')}</span>${ex.s.length ? `<span><i class="a3s"></i>Hỗ trợ: ${ex.s.map(g => GROUPS[g]).join(', ')}</span>` : ''}`;
  const applyLayers = () => {
    for (const m of bones) m.visible = st.ly.bone; for (const m of skin) m.visible = st.ly.skin;
    for (const u of mus) { const ro = role(u); u.mesh.visible = st.ly.mus || st.ly.focus; u.mesh.material = st.pick === u.mesh ? M.pick : ro === 'n' ? (st.ly.focus ? M.g : M.n) : M[ro]; u.mesh.castShadow = !(st.ly.focus && ro === 'n') }
    el.querySelectorAll('[data-ly]').forEach(b => b.classList.toggle('on', !!st.ly[b.dataset.ly]));
  };
  applyLayers();
  // điều khiển
  const tip = el.querySelector('.a3tip'), hint = el.querySelector('.a3hint');
  const onBar = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ly) { const k = b.dataset.ly; st.ly[k] = !st.ly[k]; if (k === 'focus' && st.ly.focus) st.ly.mus = false; if (k === 'mus' && st.ly.mus) st.ly.focus = false; applyLayers() }
    else if (b.hasAttribute('data-pl')) { st.play = !st.play; b.textContent = st.play ? '❚❚' : '▶'; b.setAttribute('aria-label', st.play ? 'Tạm dừng' : 'Phát') }
    else if (b.hasAttribute('data-sp')) { st.speed = st.speed === 1 ? 0.5 : st.speed === 0.5 ? 0.25 : 1; b.textContent = (st.speed === 1 ? '1' : st.speed === 0.5 ? '0,5' : '0,25') + '×' }
    else if (b.dataset.vw) { const base = ex.cam ? ex.cam[0] : 40; setView(b.dataset.vw === 'front' ? 0 : b.dataset.vw === 'back' ? 180 : (base >= 0 ? 90 : -90), 8) }
  };
  el.querySelector('.a3bar').addEventListener('click', onBar);
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
  const pd = e => { down = [e.clientX, e.clientY]; hint.classList.add('off') };
  const pu = e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) { down = null; return } down = null;
    const rc = r.domElement.getBoundingClientRect(); ptr.set((e.clientX - rc.left) / rc.width * 2 - 1, -(e.clientY - rc.top) / rc.height * 2 + 1); ray.setFromCamera(ptr, cam);
    const cand = [...mus.filter(u => u.mesh.visible).map(u => u.mesh), ...(st.ly.bone ? bones : [])];
    const hit = ray.intersectObjects(cand, false).find(h => h.object.userData.n);
    st.pick = hit && hit.object.userData.g ? hit.object : null; applyLayers();
    if (hit) { tip.hidden = false; tip.innerHTML = `<b>${hit.object.userData.n}</b>${hit.object.userData.g ? `<small>Nhóm: ${hit.object.userData.g}${P.has(Object.keys(GROUPS).find(k => GROUPS[k] === hit.object.userData.g)) ? ' · đang tập chính' : ''}</small>` : '<small>Xương</small>'}`; st.pickT = 3.2 } else tip.hidden = true;
  };
  r.domElement.addEventListener('pointerdown', pd); r.domElement.addEventListener('pointerup', pu);
  setTimeout(() => hint.classList.add('off'), 4200);
  // kích thước
  const fit = () => { const w = view.clientWidth || 320, h = view.clientHeight || 400; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() };
  const ro = new ResizeObserver(fit); ro.observe(view); fit();
  // vòng lặp
  let raf = 0, last = performance.now(), alive = true;
  const frame = (now) => {
    if (!alive) return; raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; if (document.hidden) return;
    if (st.play) st.t += dt * st.speed;
    const cur = at(st.t); let Pz = cur.P;
    if (ex.alt) { const o = at(st.t + T / 2).P; Pz = { ...Pz, R: { ...Pz.R, arm: o.R.arm } } }
    applyPose(J, Pz); placeMuscles(mus, false); updateProps(props, J, st.t);
    const pulse = cyc ? 0.75 + 0.25 * Math.sin(st.t * 6) : ex.st ? 0.7 + 0.15 * Math.sin(st.t * 1.6) : 0.35 + 0.65 * cur.v;
    st.glow += (pulse - st.glow) * Math.min(1, dt * 8);
    M.p.emissiveIntensity = 0.08 + 0.55 * st.glow; M.s.emissiveIntensity = 0.04 + 0.28 * st.glow;
    if (st.pickT > 0) { st.pickT -= dt; if (st.pickT <= 0) { tip.hidden = true; st.pick = null; applyLayers() } }
    ctl.update(); r.render(scene, cam);
  };
  raf = requestAnimationFrame(frame);
  return {
    el, setLayer(k, v) { st.ly[k] = v; applyLayers() }, setTime(t) { st.t = t; st.play = false }, view: setView,
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); ctl.dispose(); r.domElement.removeEventListener('pointerdown', pd); r.domElement.removeEventListener('pointerup', pu);
      scene.traverse(o => { if (o.geometry && !Object.values(spindleCache).includes(o.geometry)) o.geometry.dispose() }); env.dispose(); r.renderLists.dispose(); r.domElement.remove();
    }
  };
}
window.NDA = { mount, has, groups, supported, keys: Object.keys(EXM) };
