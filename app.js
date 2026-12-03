// مدينة شرحوت: the followers' 3D city page. Same layout as the Day 8 video (same seeded random), final state of the streets episode.
// Data: data/city.json (built from «سكان مدينة شرحوت.xlsx» by tools/build_site.py).
import * as THREE from './lib/three.module.min.js';
import {OrbitControls} from './lib/OrbitControls.js';

// ---------- Remotion's deterministic random (identical results to the video) ----------
const mulberry32 = (a) => { let t = a + 0x6d2b79f5; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hashCode = (s) => { let h = 0; for (let i = 0; i < s.length; i++) { h = (h << 5) - h + s.charCodeAt(i); h |= 0; } return h; };
const random = (seed) => typeof seed === 'string' ? mulberry32(hashCode(seed)) : mulberry32(seed * 10000000000);

const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const INK = '#2b2723', FH = 3.2, BW = 3.4, CELL = 56, ROAD = 12, GI = 3, SPAN = CELL * GI;
const NAVY = '#2A2D34', YEL = '#F5C343';
const FONT = 'Cairo, Tahoma, Arial, sans-serif';
const SHOPS = [
  {x: -38, word: 'بقالة', key: 'بقالات', bg: '#2f9e44'},
  {x: -18, word: 'مغسلة', key: 'مغاسل', bg: '#1c7ed6'},
  {x: 18, word: 'مطعم', key: 'مطاعم', bg: '#c92a2a'},
];
const LOT = {x0: 8, x1: 48, z0: 8, z1: 48};
const STALLS = [];
for (const z of [14.5, 26.5, 34, 45]) for (let x = 11; x <= 45; x += 3.1) STALLS.push([x, z]);
const DHAHAB = [-12, 22];
const CAR_COLORS = ['#d9d9d9', '#f4f4f4', '#2f6fd6', '#c8372d', '#2e9a5a', '#e0b23a', '#3a3f4b', '#9aa3ad', '#f39a2b'];
const WALLS = ['#f1e8d4', '#eadbbb', '#f6f2ea', '#efd2ad'];

const layout = () => {
  const blds = [];
  [[-38, 18, 2, 0], [-18, 18, 3, 2], [18, 18, 2, 3], [38, 18, 3, 1]].forEach(([x, w, f, v]) => blds.push({x, z: -16, w, d: 16, f, v}));
  for (let i = -GI; i < GI; i++) for (let j = -GI; j < GI; j++) {
    const cx = (i + 0.5) * CELL, cz = (j + 0.5) * CELL, sd = `${i}_${j}`;
    if (j === 0 && i === 0) continue;
    if (j === -1 && i === 1) continue;
    const inner = CELL - ROAD - 4;
    const shopRow = j === -1 && (i === -1 || i === 0);
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      if (shopRow && b === 1) continue;
      if (j === 0 && b === 0) continue;
      const s2 = sd + a + b;
      if (random('gap' + s2) < 0.12) continue;
      const lw = inner / 2, w = lw - 2 - random('w' + s2) * 4, d = lw - 3 - random('d' + s2) * 5;
      const x = cx - inner / 2 + lw * (a + 0.5);
      const z = cz - inner / 2 + lw * (b + 0.5) + (b === 1 ? (lw - 2 - d) / 2 : -(lw - 2 - d) / 2);
      blds.push({x, z, w, d, f: 1 + Math.floor(random('f' + s2) * 3.2), v: Math.floor(random('v' + s2) * 4)});
    }
  }
  return blds;
};

// ---------- materials / textures ----------
const gradient = (() => { const t = new THREE.DataTexture(new Uint8Array([105, 190, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (o) => new THREE.MeshToonMaterial({gradientMap: gradient, ...o});
const MATS = {};
const tm = (c) => (MATS[c] || (MATS[c] = toon({color: c})));
const canvasTex = (w, h, draw, rep = false) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const facadeTex = (v) => canvasTex(128, 128, (g) => {
  g.fillStyle = WALLS[v]; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(0, 0, 128, 7); g.fillStyle = 'rgba(60,40,20,0.55)'; g.fillRect(0, 0, 128, 2);
  const wood = v === 1;
  g.fillStyle = INK; g.fillRect(30, 30, 68, 64);
  g.fillStyle = wood ? '#9a6a3f' : v === 3 ? '#4d79b8' : '#3f6bb3'; g.fillRect(35, 35, 58, 54);
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(35, 35, 58, 9);
  g.fillStyle = INK; g.fillRect(62, 35, 4, 54);
  if (wood) { g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 48; y < 89; y += 9) g.fillRect(35, y, 58, 2); }
  g.fillStyle = '#d9ccb2'; g.fillRect(26, 94, 76, 6); g.fillStyle = INK; g.fillRect(26, 100, 76, 2);
}, true);
const roofTex = () => canvasTex(64, 64, (g) => { g.fillStyle = '#e4ddd0'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(0, 31, 64, 2); g.fillRect(31, 0, 2, 64); }, true);
const groundTex = () => canvasTex(512, 512, (g) => {
  const S = 512, h = (ROAD / 2) * (S / CELL);
  g.fillStyle = '#ecd6a6'; g.fillRect(0, 0, S, S);
  for (let n = 0; n < 260; n++) { g.fillStyle = `rgba(150,110,60,${0.05 + random('gs' + n) * 0.08})`; g.fillRect(random('gx' + n) * S, random('gy' + n) * S, 3, 3); }
  g.fillStyle = '#41465a'; g.fillRect(0, 0, S, h); g.fillRect(0, S - h, S, h); g.fillRect(0, 0, h, S); g.fillRect(S - h, 0, h, S);
  g.fillStyle = '#c9bfa8'; g.fillRect(h, h, S - 2 * h, 6); g.fillRect(h, S - h - 6, S - 2 * h, 6); g.fillRect(h, h, 6, S - 2 * h); g.fillRect(S - h - 6, h, 6, S - 2 * h);
  g.fillStyle = '#f2f2ec';
  for (let i = h + 20; i < S - h - 20; i += 36) { g.fillRect(i, -2, 18, 4); g.fillRect(i, S - 2, 18, 4); g.fillRect(-2, i, 4, 18); g.fillRect(S - 2, i, 4, 18); }
}, true);
const stallTex = () => canvasTex(512, 512, (g) => {
  g.fillStyle = '#41465a'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#f2f2ec';
  const sx = (x) => ((x - LOT.x0) / (LOT.x1 - LOT.x0)) * 512, sz = (z) => ((z - LOT.z0) / (LOT.z1 - LOT.z0)) * 512;
  for (const z of [14.5, 26.5, 34, 45]) for (let x = 9.45; x <= 47; x += 3.1) g.fillRect(sx(x) - 2, sz(z) - 32, 4, 64);
});
const textBoard = (w, h, bg, lines, border = '#fff') => canvasTex(w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = border; g.lineWidth = Math.max(8, h * 0.05); g.strokeRect(g.lineWidth, g.lineWidth, w - 2 * g.lineWidth, h - 2 * g.lineWidth);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const L of lines) { g.font = L.font; g.direction = L.dir ?? 'rtl'; g.fillStyle = L.color; g.fillText(L.text, w / 2, L.y); }
});
const roofNameTex = (n, h) => textBoard(512, 256, '#e4ddd0', [
  {text: n, y: 106, color: NAVY, font: `900 ${n.length > 8 ? 78 : 104}px ${FONT}`},
  {text: h, y: 198, color: '#d9480f', font: `700 ${h.length > 18 ? 30 : 40}px Arial, sans-serif`, dir: 'ltr'},
], YEL);

// ---------- geometry helpers ----------
const buildGeo = (blds) => {
  const walls = [0, 1, 2, 3].map(() => ({p: [], n: [], u: []}));
  const roof = {p: [], n: [], u: []}, edges = [];
  const quad = (g, a, b, c, d, nn, us, vs) => { g.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) g.n.push(...nn); g.u.push(0, 0, us, 0, us, vs, 0, 0, us, vs, 0, vs); };
  for (const b of blds) {
    const h = b.f * FH, x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2;
    const g = walls[b.v], uw = Math.max(1, Math.round(b.w / BW)), ud = Math.max(1, Math.round(b.d / BW));
    quad(g, [x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1], [0, 0, 1], uw, b.f);
    quad(g, [x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0], [0, 0, -1], uw, b.f);
    quad(g, [x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1], [1, 0, 0], ud, b.f);
    quad(g, [x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0], [-1, 0, 0], ud, b.f);
    quad(roof, [x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], [0, 1, 0], b.w / 4, b.d / 4);
    const cs = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    for (let i = 0; i < 4; i++) {
      const [ax, az] = cs[i], [bx, bz] = cs[(i + 1) % 4], k = 0.55, ix = (v, c) => v + Math.sign(c - v) * k;
      edges.push(ax, 0.02, az, ax, h, az, ax, h, az, bx, h, bz, ix(ax, b.x), h + 0.01, ix(az, b.z), ix(bx, b.x), h + 0.01, ix(bz, b.z));
    }
  }
  const mk = (g) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); return geo; };
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(edges, 3));
  return {walls: walls.map(mk), roof: mk(roof), edges: eg};
};
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3();
const setI = (m, i, p, ry = 0, s = [1, 1, 1], rx = 0, rz = 0) => { E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E); V.set(p[0], p[1], p[2]); SC.set(s[0], s[1], s[2]); M4.compose(V, Q, SC); m.setMatrixAt(i, M4); };
const instanced = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.count = n; m.castShadow = m.receiveShadow = true; return m; };
const box = (w, h, d, c, x, y, z, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), tm(c)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
const plane = (w, d, mat, x, y, z, parent, rx = -Math.PI / 2) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = rx; m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m; };
const carMesh = (color) => {
  const g = new THREE.Group();
  box(4.2, 0.95, 1.9, color, 0, 0.75, 0, g); box(2.3, 0.7, 1.7, '#2b3442', -0.25, 1.55, 0, g);
  for (const [x, z] of [[1.35, 0.95], [1.35, -0.95], [-1.35, 0.95], [-1.35, -0.95]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 10), tm('#1d1f24')); w.rotation.x = Math.PI / 2; w.position.set(x, 0.38, z); g.add(w); }
  return g;
};

// ---------- build the city ----------
const data = await fetch('./data/city.json?t=' + Date.now()).then((r) => r.json());
await Promise.race([document.fonts.load(`900 40px Cairo`).catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
document.getElementById('day').textContent = `وصلنا اليوم ${AR(data.day)}، وفيها ${AR(data.houses.length)} بيت`;

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true});
const PHONE = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
renderer.setPixelRatio(Math.min(PHONE ? 1.5 : 2, window.devicePixelRatio));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#cfe6f3'); scene.fog = new THREE.Fog('#cfe6f3', 300, 900);
const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 2000);
scene.add(new THREE.HemisphereLight('#fffaf0', '#b9a98c', 1.2));
const sun = new THREE.DirectionalLight('#fff4e0', 2.1);
sun.position.set(-90, 160, 110); sun.castShadow = true;
sun.shadow.mapSize.set(PHONE ? 1024 : 2048, PHONE ? 1024 : 2048); Object.assign(sun.shadow.camera, {left: -200, right: 200, top: 200, bottom: -200, near: 1, far: 500});
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.08; scene.add(sun);

const city = new THREE.Group(); scene.add(city);
const gt = groundTex(); gt.repeat.set(2 * GI, 2 * GI);
plane(2 * SPAN, 2 * SPAN, toon({map: gt}), 0, 0, 0, city);
plane(SPAN * 10, SPAN * 10, toon({color: '#6fb44e'}), 0, -0.05, 0, city); // grass outside the city
// main street dashes + cross street + sidewalks + crossings
const intersections = [-112, -56, 0, 56, 112];
for (let i = 0; i < 6; i++) {
  const a = -SPAN + i * CELL + (i ? 6 : 0), b = -SPAN + (i + 1) * CELL - (i < 5 ? 6 : 0);
  for (const sd of [1, -1]) box(b - a, 0.24, 3, '#d9cdb5', (a + b) / 2, 0.12, sd * 7.5, city);
}
for (const z of [37, -37]) for (const sd of [1, -1]) box(3, 0.24, 56, '#d9cdb5', sd * 7.5, 0.12, z, city); // cross-street sidewalks stop at the main street (no curb across the road)
const white = new THREE.MeshBasicMaterial({color: '#f8f9fa'});
for (const ix of intersections) for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) plane(2.6, 1.05, white, ix + sd * 8.2, 0.05, -5 + k * 2, city);
for (const x of [-30, -6, 18, 42]) for (const z of [5.5, -5.5]) box(1.2, 0.04, 0.6, '#202227', x, 0.06, z, city);
// parking lot + shades + cars
plane(LOT.x1 - LOT.x0, LOT.z1 - LOT.z0, toon({map: stallTex()}), (LOT.x0 + LOT.x1) / 2, 0.03, (LOT.z0 + LOT.z1) / 2, city);
for (const [z, c] of [[26.5, '#f2c230'], [34, '#2aa3b8']]) {
  box(38, 0.25, 5.4, c, 28, 3.3, z, city);
  for (const x of [-17, -6, 6, 17]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.2, 6), tm('#5c5f66')); p.position.set(28 + x, 1.6, z); city.add(p); }
}
STALLS.forEach(([x, z], i) => { if (random('st' + i) > 0.55) return; const c = carMesh(CAR_COLORS[Math.floor(random('sc' + i) * CAR_COLORS.length)]); c.position.set(x, 0.03, z); c.rotation.y = Math.PI / 2; city.add(c); });
// buildings
const blds = layout();
const named = [...blds].filter((b) => b.w > 9 && b.d > 7).sort((a, b) => Math.hypot(a.x, a.z + 14) - Math.hypot(b.x, b.z + 14)).slice(0, data.houses.length);
const geo = buildGeo(blds);
geo.walls.forEach((g, i) => { const m = new THREE.Mesh(g, toon({map: facadeTex(i)})); m.castShadow = m.receiveShadow = true; city.add(m); });
{ const m = new THREE.Mesh(geo.roof, toon({map: roofTex()})); m.castShadow = m.receiveShadow = true; city.add(m); }
city.add(new THREE.LineSegments(geo.edges, new THREE.LineBasicMaterial({color: INK, transparent: true, opacity: 0.85})));
const homes = named.map((b, i) => {
  const r = data.houses[i];
  const w = Math.min(b.w - 1.6, (b.d - 1.6) * 2), d = w / 2;
  plane(w, d, new THREE.MeshBasicMaterial({map: roofNameTex(r.n, r.h)}), b.x, b.f * FH + 0.03, b.z, city);
  return {...r, b, kind: 'بيت'};
});
// roof clutter (not on named roofs)
const tanks = [], acs = [];
for (const b of blds) {
  if (named.includes(b)) continue;
  const h = b.f * FH, sd = `${b.x}_${b.z}`;
  for (let i = 0; i < 1 + Math.floor(random('nt' + sd) * 2); i++) tanks.push([b.x + (random('tx' + sd + i) - 0.5) * (b.w - 3), h, b.z + (random('tz' + sd + i) - 0.5) * (b.d - 3)]);
  for (let i = 0; i < 2 + Math.floor(random('na' + sd) * 3); i++) acs.push([b.x + (random('ax' + sd + i) - 0.5) * (b.w - 2.5), h, b.z + (random('az' + sd + i) - 0.5) * (b.d - 2.5), random('ar' + sd + i) * 3]);
}
{ const g = new THREE.CylinderGeometry(0.55, 0.55, 1.3, 12); g.translate(0, 1.05, 0); const m = instanced(g, toon({color: '#3f86d6'}), tanks.length); tanks.forEach((p, i) => setI(m, i, p)); city.add(m); }
{ const g = new THREE.BoxGeometry(0.9, 0.6, 0.7); g.translate(0, 0.3, 0); const m = instanced(g, toon({color: '#d2d0ca'}), acs.length); acs.forEach((p, i) => setI(m, i, p, p[3])); city.add(m); }
// palms
const palms = [];
for (let i = -GI; i < GI; i++) for (let j = -GI; j < GI; j++) for (let k = 0; k < 3; k++) if (random('pl' + i + j + k) < 0.6 && !(j === 0 && i === 0) && !(j === -1 && i === 1))
  palms.push([(i + 0.5) * CELL + (random('plx' + i + j + k) - 0.5) * 40, (j + 0.5) * CELL + (random('plz' + i + j + k) - 0.5) * 40, random('pls' + i + j + k)]);
for (let z = -50; z <= -12; z += 9) for (const x of [-7.6, 7.6]) palms.push([x, z, random('cp' + x + z)]);
for (let z = -160; z <= 160; z += 10) if (Math.abs(z) > 10) for (const x of [-63.6, -48.4, 48.4, 63.6]) palms.push([x, z, random('cq' + x + z)]);
for (let x = -160; x <= 160; x += 10) if (Math.abs(x) > 70 && Math.abs(x % 56) > 9 && Math.abs(x % 56) < 47) palms.push([x, 7.8, random('cr' + x)]);
palms.push([DHAHAB[0], DHAHAB[1], 1.6]);
{
  const tg = new THREE.CylinderGeometry(0.16, 0.24, 6, 6); tg.translate(0, 3, 0);
  const fg = new THREE.BoxGeometry(2.6, 0.08, 0.6); fg.translate(1.3, 0, 0);
  const trunks = instanced(tg, toon({color: '#8b6a45'}), palms.length), fronds = instanced(fg, toon({color: '#5f9a33'}), palms.length * 7);
  palms.forEach((p, i) => { const s = 0.8 + p[2] * 0.4; setI(trunks, i, [p[0], 0, p[1]], 0, [s, s, s]); for (let k = 0; k < 7; k++) setI(fronds, i * 7 + k, [p[0], 6 * s, p[1]], (k / 7) * Math.PI * 2 + p[2] * 3, [s, s, s], 0, -0.5); });
  city.add(trunks, fronds);
}
// named palms (plate next to the palm)
const palmSpots = [DHAHAB];
const palmHomes = data.palms.map((p, i) => {
  const [x, z] = palmSpots[i] ?? [DHAHAB[0] - 6 * i, DHAHAB[1] + 4];
  const g = new THREE.Group(); g.position.set(x + 2.2, 0, z - 1); city.add(g);
  box(0.15, 2, 0.15, '#6b4a2a', 0, 1, 0, g);
  plane(2.6, 1.02, new THREE.MeshBasicMaterial({map: textBoard(512, 200, '#2f9e44', [{text: `نخلة ${p.n}`, y: 104, color: '#fff', font: `900 84px ${FONT}`}])}), 0, 2.2, 0.09, g, 0);
  return {...p, b: {x, z, w: 6, d: 6, f: 2.2}, kind: 'نخلة'};
});
// shops: glass, awnings, signs (word + follower names if any)
SHOPS.forEach((sh) => {
  const g = new THREE.Group(); g.position.set(sh.x, 0, -8); city.add(g);
  box(15.6, 3.1, 0.1, '#2a2d34', 0, 1.55, 0.06, g); box(15, 2.7, 0.05, '#7fb3d9', 0, 1.5, 0.13, g);
  for (const x of [-5, 0, 5]) box(0.14, 2.7, 0.06, '#2a2d34', x, 1.5, 0.17, g);
  const aw = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.06, 1.9), toon({map: canvasTex(256, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff' : sh.bg; c.fillRect(i * 32, 0, 32, 64); } })}));
  aw.position.set(0, 3.3, 0.9); aw.rotation.x = 0.42; g.add(aw);
  const owners = data.shops[sh.key] ?? [];
  const title = owners.length ? `${sh.word} ${owners[0].n}` : sh.word;
  box(9.4, 2.5, 0.16, '#ffffff', 0, 4.75, 0.25, g);
  plane(9.2, 2.3, new THREE.MeshBasicMaterial({map: textBoard(1024, 256, sh.bg, [{text: title, y: 132, color: '#fff', font: `900 ${title.length > 10 ? 110 : 150}px ${FONT}`}])}), 0, 4.75, 0.34, g, 0);
});
// repair workshop (محلات ثانية: the entry that starts with «ورشة») with a tow truck (سطحة) in front
const WS = {x: 38, bg: '#e8590c'};
const wsOwner = (data.shops['محلات ثانية'] ?? []).find((o) => o.n.startsWith('ورشة'));
if (wsOwner) {
  const g = new THREE.Group(); g.position.set(WS.x, 0, -8); city.add(g);
  box(15.6, 3.3, 0.1, '#2a2d34', 0, 1.65, 0.06, g);
  const door = canvasTex(128, 128, (c) => { c.fillStyle = '#adb5bd'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#868e96'; for (let y = 0; y < 128; y += 12) c.fillRect(0, y, 128, 3); });
  for (const x of [-3.9, 3.9]) { const m = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.9, 0.05), toon({map: door})); m.position.set(x, 1.45, 0.13); g.add(m); }
  box(0.5, 3.3, 0.2, '#2a2d34', 0, 1.65, 0.18, g);
  for (const x of [-7.2, 7.2]) box(0.3, 0.3, 4.2, '#fcc419', x, 0.15, 2.3, g); // yellow bollards marking the bay
  const t2 = `${wsOwner.n}`;
  box(10.4, 2.9, 0.16, '#ffffff', 0, 4.95, 0.25, g);
  plane(10.2, 2.7, new THREE.MeshBasicMaterial({map: textBoard(1024, 272, WS.bg, [
    {text: '🔧 ' + t2, y: 108, color: '#fff', font: `900 ${t2.length > 10 ? 104 : 128}px ${FONT}`},
    {text: wsOwner.h, y: 220, color: '#fff3bf', font: `700 52px Arial, sans-serif`, dir: 'ltr'},
  ])}), 0, 4.95, 0.34, g, 0);
  // سطحة: cab + chassis + flatbed carrying a broken-down car, parked at the curb in front
  const t = new THREE.Group(); t.position.set(WS.x - 1, 0, -3.4); t.rotation.y = Math.PI; city.add(t);
  box(2.4, 2.2, 2.3, '#f08c00', 4.2, 1.6, 0, t); box(0.08, 0.9, 1.9, '#2b3442', 5.42, 2.05, 0, t); // cab + windscreen
  box(2.5, 0.12, 2.0, '#2b3442', 4.2, 2.75, 0, t); box(0.3, 0.2, 1.2, '#fa5252', 4.2, 2.88, 0, t); // roof + beacon
  box(9.4, 0.45, 1.6, '#343a40', 0.6, 0.75, 0, t); // chassis
  const bed = new THREE.Group(); bed.position.set(-0.6, 1.25, 0); bed.rotation.z = 0.04; t.add(bed);
  box(7.4, 0.22, 2.4, '#e9ecef', 0, 0, 0, bed); for (const z of [1.2, -1.2]) box(7.4, 0.3, 0.08, '#fd7e14', 0, 0.1, z, bed);
  const wreck = carMesh('#4dabf7'); wreck.scale.setScalar(0.92); wreck.position.set(-0.2, 0.1, 0); bed.add(wreck);
  for (const x of [4.3, 0.2, -2.4]) for (const z of [1.05, -1.05]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12), tm('#1d1f24')); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); t.add(w); }
}
// lamps, signal, street sign
for (const x of [-150, -134, -96, -80, -40, -24, 24, 40, 80, 96, 134, 150]) for (const z of [6.7, -6.7]) {
  const g = new THREE.Group(); g.position.set(x, 0, z); city.add(g);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 7.2, 8), tm('#495057')); p.position.y = 3.6; g.add(p);
  box(0.12, 0.12, 2, '#495057', 0, 7.1, -Math.sign(z), g); box(0.45, 0.18, 0.7, '#ced4da', 0, 7.0, -Math.sign(z) * 1.9, g);
}
const lights = []; // (the centre traffic light was replaced by the roundabout)
// roundabout in the centre with the city flag (شرحوت's profile picture)
const RB = 4.6;
let flagGeo = null;
{
  const g = new THREE.Group(); city.add(g);
  const cyl = (r, h, c, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48), c.isMaterial ? c : tm(c)); m.position.y = y; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  plane(2 * RB + 3, 2 * RB + 3, new THREE.MeshBasicMaterial({color: '#41465a'}), 0, 0.02, 0, g); // asphalt over the old crossing marks
  cyl(RB, 0.4, toon({map: canvasTex(256, 16, (c) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f8f9fa' : '#e03131'; c.fillRect(i * 16, 0, 16, 16); } })}), 0.2); // red/white curb
  cyl(RB - 0.35, 0.46, '#69b04a', 0.23); // grass
  cyl(1.5, 0.7, '#e9dcc0', 0.6); cyl(1.2, 0.3, '#f5c343', 1.05); // flag plinth
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; const f = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), tm(['#f03e3e', '#fcc419', '#f8f9fa'][k % 3])); f.position.set(Math.cos(a) * (RB - 1), 0.6, Math.sin(a) * (RB - 1)); g.add(f); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 13, 10), tm('#ced4da')); pole.position.y = 7.4; pole.castShadow = true; g.add(pole);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), tm('#f5c343')); knob.position.y = 14; g.add(knob);
  const tex = canvasTex(768, 512, (c) => { c.fillStyle = '#fbb040'; c.fillRect(0, 0, 768, 512); });
  const img = new Image(); img.onload = () => { const c = tex.image.getContext('2d'); c.drawImage(img, 128, 0, 512, 512); tex.needsUpdate = true; }; img.src = './img/flag.jpg';
  flagGeo = new THREE.PlaneGeometry(6, 4, 24, 1); flagGeo.translate(3, 0, 0); flagGeo.userData.x = Float32Array.from(flagGeo.attributes.position.array);
  const flag = new THREE.Mesh(flagGeo, toon({map: tex, side: THREE.DoubleSide})); flag.position.set(0.12, 11.6, 0); flag.castShadow = true; g.add(flag);
}
// big welcome sign: stands on the sand behind the city, facing it (seen above the rooftops)
{
  const g = new THREE.Group(); g.position.set(0, 0, -188); city.add(g);
  const W = 64, H = 13, Y = 15;
  for (const x of [-24, 0, 24]) { box(1.4, Y, 1.4, '#495057', x, Y / 2, 0, g); box(4, 0.6, 4, '#868e96', x, 0.3, 0, g); }
  box(W + 2, H + 2, 1, '#2A2D34', 0, Y + H / 2 - 1, 0, g);
  const face = textBoard(2048, 416, '#F5C343', [
    {text: 'مدينة شرحوت ترحب بكم', y: 230, color: '#2A2D34', font: `900 172px ${FONT}`},
  ], '#2A2D34');
  for (const s of [1, -1]) { const m = plane(W, H, new THREE.MeshBasicMaterial({map: face}), 0, Y + H / 2 - 1, s * 0.52, g, 0); if (s < 0) m.rotation.y = Math.PI; }
  for (let k = 0; k < 9; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshBasicMaterial({color: '#fff3bf'})); b.position.set(-W / 2 + 4 + k * ((W - 8) / 8), Y + H, 0.2); g.add(b); }
}
// ---------- nature around the city: forest right at the edge, green mountains behind it, a waterfall behind the welcome sign ----------
let fallTex = null;
{
  const EDGE = SPAN + 2, OUT = 300;
  // forest: pines + round trees, instanced (no shadows: cheap on phones)
  const pines = [], rounds = [];
  for (let n = 0; n < 5200 && pines.length + rounds.length < (PHONE ? 1400 : 2400); n++) {
    const x = (random('fx' + n) - 0.5) * 2 * OUT, z = (random('fz' + n) - 0.5) * 2 * OUT;
    const m = Math.max(Math.abs(x), Math.abs(z));
    if (m < EDGE || m > OUT) continue;
    if (Math.abs(x) < 40 && z < -176 && z > -200) continue; // clearing around the welcome sign posts
    if (Math.abs(x) < 34 && z < -330) continue;             // the lake / waterfall
    const s = 0.8 + random('fs' + n) * 0.9;
    (random('ft' + n) < 0.6 ? pines : rounds).push([x, z, s, random('fc' + n)]);
  }
  const trunkG = new THREE.CylinderGeometry(0.35, 0.5, 3, 6); trunkG.translate(0, 1.5, 0);
  const pineG = new THREE.ConeGeometry(3, 9, 7); pineG.translate(0, 7, 0);
  const roundG = new THREE.IcosahedronGeometry(3.6, 0); roundG.translate(0, 5.6, 0);
  const all = [...pines, ...rounds];
  const trunks = instanced(trunkG, tm('#7a5537'), all.length);
  const pineM = instanced(pineG, toon({color: '#ffffff'}), pines.length), roundM = instanced(roundG, toon({color: '#ffffff'}), rounds.length);
  const greens = ['#2f7d32', '#3d8b37', '#4c9a2a', '#2b6e3f', '#5aa843'].map((c) => new THREE.Color(c));
  all.forEach((p, i) => setI(trunks, i, [p[0], 0, p[1]], 0, [p[2], p[2], p[2]]));
  pines.forEach((p, i) => { setI(pineM, i, [p[0], 0, p[1]], p[3] * 6, [p[2], p[2] * (0.9 + p[3] * 0.4), p[2]]); pineM.setColorAt(i, greens[Math.floor(p[3] * 5)]); });
  rounds.forEach((p, i) => { setI(roundM, i, [p[0], 0, p[1]], p[3] * 6, [p[2], p[2], p[2]]); roundM.setColorAt(i, greens[4 - Math.floor(p[3] * 5)]); });
  for (const m of [trunks, pineM, roundM]) { m.castShadow = false; m.receiveShadow = false; city.add(m); }
  // brown mountains in a ring (low-poly cones) with snow caps
  const mg = new THREE.ConeGeometry(1, 1, 8, 1); mg.translate(0, 0.5, 0);
  const peaks = [];
  for (let k = 0; k < 46; k++) {
    const a = (k / 46) * Math.PI * 2 + random('ma' + k) * 0.1, r = 360 + random('mr' + k) * 90;
    const x = Math.sin(a) * r, z = -Math.cos(a) * r;
    if (Math.abs(x) < 40 && z < 0) continue; // gap for the waterfall (straight behind the sign)
    peaks.push([x, z, 70 + random('mh' + k) * 90, 70 + random('mw' + k) * 50, random('mc' + k)]);
  }
  peaks.push([-62, -415, 150, 70, 0.3], [62, -415, 140, 70, 0.7]); // the two mountains that hold the waterfall
  const mtn = instanced(mg, toon({color: '#ffffff', flatShading: true}), peaks.length);
  const mcol = ['#8b6b4a', '#7a5c3e', '#9c7a55', '#6e5238'].map((c) => new THREE.Color(c));
  peaks.forEach((p, i) => { setI(mtn, i, [p[0], -2, p[1]], p[4] * 3, [p[3], p[2], p[3]]); mtn.setColorAt(i, mcol[Math.floor(p[4] * 4)]); });
  mtn.castShadow = mtn.receiveShadow = false; city.add(mtn);
  // snow caps: the same cone shape, the top 32% of each mountain, a touch wider so it sits over the rock
  const SN = 0.32, snow = instanced(mg, toon({color: '#f8fbff', flatShading: true}), peaks.length);
  peaks.forEach((p, i) => setI(snow, i, [p[0], -2 + p[2] * (1 - SN), p[1]], p[4] * 3, [p[3] * SN * 1.04, p[2] * SN * 1.01, p[3] * SN * 1.04]));
  snow.castShadow = snow.receiveShadow = false; city.add(snow);
  // the waterfall: a cliff between the two mountains, falling water (scrolling texture), a lake and foam
  const W = 26, TOP = 96, ZC = -392;
  box(64, TOP, 30, '#7a5c3e', 0, TOP / 2 - 2, ZC - 18, city);
  box(64, 4, 30, '#f8fbff', 0, TOP, ZC - 18, city);
  for (const x of [-26, -14, 16, 27]) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(5 + random('rk' + x) * 3, 0), tm('#6b7280')); r.position.set(x, 3, ZC - 1); city.add(r); }
  fallTex = canvasTex(64, 256, (c) => {
    c.fillStyle = '#7cc8f0'; c.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,255,255,${0.35 + random('wf' + i) * 0.5})`; c.fillRect(random('wx' + i) * 64, random('wy' + i) * 256, 2 + random('ww' + i) * 4, 20 + random('wl' + i) * 50); }
  }, true);
  fallTex.repeat.set(2, 2);
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(W, TOP), new THREE.MeshBasicMaterial({map: fallTex, transparent: true, opacity: 0.95}));
  fall.position.set(0, TOP / 2 - 1, ZC - 2.6); city.add(fall);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.MeshBasicMaterial({color: '#4aa8e0'}));
  lake.rotation.x = -Math.PI / 2; lake.scale.set(1.25, 1, 1); lake.position.set(0, 0.06, ZC + 22); city.add(lake);
  for (let k = 0; k < 14; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(2 + random('fo' + k) * 2.5, 8, 6), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.85})); f.position.set((random('fox' + k) - 0.5) * (W + 4), 0.5, ZC + 1 + random('foz' + k) * 5); f.scale.y = 0.5; city.add(f); }
}
const streetName = data.streets[0] ? `شارع ${data.streets[0]}` : 'شارع ؟؟؟';
{
  const g = new THREE.Group(); g.position.set(6.5, 0, -7.5); city.add(g);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.6, 8), tm('#495057')); p.position.y = 1.8; g.add(p);
  box(2.5, 0.85, 0.08, '#ffffff', 0, 3.6, 0, g);
  plane(2.4, 0.75, new THREE.MeshBasicMaterial({map: textBoard(512, 160, '#1c5fb8', [{text: streetName, y: 84, color: '#fff', font: `900 ${streetName.length > 10 ? 60 : 78}px ${FONT}`}])}), 0, 3.6, 0.06, g, 0);
}
// moving traffic
const traffic = Array.from({length: 9}, (_, i) => { const c = carMesh(CAR_COLORS[Math.floor(random('tc' + i) * CAR_COLORS.length)]); city.add(c); return {c, lane: i % 2 ? 1 : -1, x0: -150 + i * 37, v: 8 + random('tv' + i) * 3}; });

// ---------- camera + controls ----------
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.maxPolarAngle = 1.38; controls.minDistance = 12; controls.maxDistance = 320; // stays inside the mountain ring
controls.autoRotate = true; controls.autoRotateSpeed = 0.45;
controls.screenSpacePanning = false;
const HOME = {pos: new THREE.Vector3(-120, 150, 200), tgt: new THREE.Vector3(0, 0, -10)};
camera.position.copy(HOME.pos); controls.target.copy(HOME.tgt);
let fly = null;
const flyTo = (pos, tgt) => { fly = {p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: tgt, k: 0}; controls.autoRotate = false; };
const resize = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();

// ---------- highlight + search ----------
const hint = document.getElementById('hint');
const tag = document.getElementById('tag'), tagN = document.getElementById('tagN'), tagH = document.getElementById('tagH');
const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 8, 48), new THREE.MeshBasicMaterial({color: YEL}));
ring.rotation.x = Math.PI / 2; ring.visible = false; scene.add(ring);
let picked = null;
const pick = (r) => {
  picked = r; hint.style.opacity = 0;
  const b = r.b, h = b.f * FH;
  const R = Math.max(b.w, b.d) * 0.75;
  ring.position.set(b.x, r.up ? 0.3 : h + 0.4, b.z + (r.ringDz ?? (r.up ? 4 : 0))); ring.scale.setScalar(R); ring.visible = !r.noRing;
  const sub = (txt, ar) => { tagH.textContent = txt; tagH.style.direction = ar ? 'rtl' : 'ltr'; tagH.style.fontFamily = ar ? FONT : ''; };
  if (r.kind === 'فاضي') { tagN.textContent = '🏗️ بيت فاضي'; sub('علّق باسمك على آخر مقطع ويصير لك!', true); }
  else if (r.kind === 'شارع') { tagN.textContent = `🛣️ ${r.n}`; sub(r.note, true); }
  else if (r.kind === 'معلم') { tagN.textContent = `${r.icon} ${r.n}`; sub(r.note, true); }
  else if (r.kind === 'محل') { tagN.textContent = `${r.icon} ${r.n}`; r.owner ? sub(r.owner.h || r.owner.n, !r.owner.h) : sub('اللوحة فاضية، علّق باسمك عشان نكتبه عليها!', true); }
  else { tagN.textContent = r.kind === 'نخلة' ? `🌴 نخلة ${r.n}` : `🏠 بيت ${r.n}`; sub(r.h || '', false); }
  if (r.front) { // shops and street signs: look at them from the street
    flyTo(new THREE.Vector3(b.x - 4, h + (r.up ?? 5), b.z + r.front), new THREE.Vector3(b.x, r.ty ?? h * (r.up ? 0.5 : 0.85), b.z + (r.up ? 2 : 0)));
  } else {
    const dist = 34 + R * 1.6;
    flyTo(new THREE.Vector3(b.x - dist * 0.35, h + dist * 0.75, b.z + dist * 0.85), new THREE.Vector3(b.x, h * 0.6, b.z));
  }
  if (r.kind !== 'فاضي') history.replaceState(null, '', `?بيت=${encodeURIComponent(r.n + (r.h ? ' ' + r.h : ''))}`);
};
// the first street (its name sign) and the shops are searchable and tappable too
const streets = [{n: streetName, h: '', kind: 'شارع', note: 'أول شارع في مدينة شرحوت', b: {x: 6.5, z: -7.5, w: 3, d: 3, f: 1.15}, front: 13}];
const shopIcon = {'بقالات': '🛒', 'مغاسل': '🧺', 'مطاعم': '🍽️'};
const shopItems = SHOPS.map((sh) => {
  const owner = (data.shops[sh.key] ?? [])[0];
  return {n: owner ? `${sh.word} ${owner.n}` : sh.word, h: owner?.h ?? '', owner, kind: 'محل', icon: shopIcon[sh.key], x: sh.x, b: {x: sh.x, z: -8.6, w: 16, d: 3, f: 1.45}, front: 21};
});
if (wsOwner) shopItems.push({n: wsOwner.n, h: wsOwner.h, owner: wsOwner, kind: 'محل', icon: '🔧', x: WS.x, b: {x: WS.x, z: -8.6, w: 16, d: 3, f: 1.5}, front: 24, up: 13});
const landmarks = [
  {n: 'دوّار العلم', h: '', kind: 'معلم', icon: '🚩', note: 'علم مدينة شرحوت في نص المدينة', b: {x: 0, z: 0, w: 12, d: 12, f: 1}, front: 30, up: 10, ringDz: 0, ty: 7},
  {n: 'لوحة مدينة شرحوت ترحب بكم', h: '', kind: 'معلم', icon: '🏙️', note: 'أكبر لوحة في المدينة', b: {x: 0, z: -188, w: 64, d: 2, f: 7}, front: 130, up: 4, noRing: true, ty: 18},
];
const icon = (r) => r.kind === 'نخلة' ? '🌴' : r.kind === 'شارع' ? '🛣️' : r.kind === 'محل' || r.kind === 'معلم' ? r.icon : '🏠';
const everyone = [...homes, ...palmHomes, ...streets, ...shopItems, ...landmarks];
const norm = (s) => s.toLowerCase().replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْ\s@_.]/g, '');
const q = document.getElementById('q'), res = document.getElementById('res');
const show = () => {
  const v = norm(q.value.trim());
  if (!v) { res.hidden = true; return; }
  const hits = everyone.filter((r) => norm(r.n + r.h).includes(v)).slice(0, 12);
  const wait = data.pending.filter((r) => norm(r.n + r.h).includes(v));
  res.innerHTML = '';
  hits.forEach((r) => { const b = document.createElement('button'); b.innerHTML = `<span>${icon(r)} ${r.n}</span><small>${r.h}</small>`; b.onclick = () => { pick(r); res.hidden = true; q.blur(); }; res.appendChild(b); });
  wait.forEach((r) => { const d = document.createElement('div'); d.className = 'msg'; d.textContent = `🏗️ ${r.n}: بيتك ينبني الحين، يطلع في الحلقة الجاية!`; res.appendChild(d); });
  if (!hits.length && !wait.length) { const d = document.createElement('div'); d.className = 'msg'; d.innerHTML = 'ما لقينا هالاسم 🤔<br>علّق باسمك على آخر مقطع لـ @shar7oot وبيكون لك بيت في المدينة!'; res.appendChild(d); }
  res.hidden = false;
};
q.addEventListener('input', show);
document.getElementById('homeBtn').onclick = () => { picked = null; ring.visible = false; tag.style.display = 'none'; flyTo(HOME.pos.clone(), HOME.tgt.clone()); history.replaceState(null, '', location.pathname); };
// residents list panel
const panel = document.getElementById('panel'), list = document.getElementById('list');
const section = (title, rows) => {
  if (!rows.length) return;
  const h = document.createElement('h3'); h.textContent = title; list.appendChild(h);
  rows.forEach((r) => { const b = document.createElement('button'); b.innerHTML = `<span>${r.kind === 'محل' || r.kind === 'شارع' || r.kind === 'معلم' ? icon(r) + ' ' : ''}${r.n}</span><small>${r.h}</small>`; b.onclick = () => { panel.classList.remove('open'); pick(everyone.find((x) => x.kind === r.kind && x.n === r.n && x.b === r.b) ?? r); }; list.appendChild(b); });
};
section(`🏠 البيوت (${AR(homes.length)})`, homes);
section(`🌴 النخل (${AR(palmHomes.length)})`, palmHomes);
section(`🛣️ الشوارع (${AR(streets.length)})`, streets);
section(`🚩 معالم المدينة (${AR(landmarks.length)})`, landmarks);
section(`🏪 المحلات (${AR(shopItems.length)})`, shopItems.map((r) => ({...r, h: r.owner ? r.h : 'اللوحة فاضية'})));
if (data.pending.length) { const h = document.createElement('h3'); h.textContent = `🏗️ ينبنون في الحلقة الجاية (${AR(data.pending.length)})`; list.appendChild(h); data.pending.forEach((r) => { const d = document.createElement('div'); d.className = 'msg'; d.textContent = `${r.n} ${r.h}`; list.appendChild(d); }); }
document.getElementById('listBtn').onclick = () => panel.classList.add('open');
document.getElementById('closeP').onclick = () => panel.classList.remove('open');
canvas.addEventListener('pointerdown', () => { controls.autoRotate = false; hint.style.opacity = 0; res.hidden = true; }, {once: false});

// tap a house (or a named palm) to select it; a short tap only, not a drag
const ray = new THREE.Raycaster(); ray.params.Line.threshold = 0.1;
const ptr = new THREE.Vector2(); let down = null;
canvas.addEventListener('pointerdown', (e) => { down = {x: e.clientX, y: e.clientY}; });
canvas.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) return;
  ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  for (const h of ray.intersectObjects(city.children, true)) {
    const p = h.point;
    if (Math.hypot(p.x - 6.5, p.z + 7.5) < 1.8 && p.y > 0.3) { pick(streets[0]); return; }
    const shop = shopItems.find((r) => Math.abs(p.x - r.x) < 8.4 && p.z > -8.7 && p.z < -6 && p.y > 0.3);
    if (shop) { pick(shop); return; }
    const palm = palmHomes.find((r) => Math.hypot(p.x - r.b.x, p.z - r.b.z) < 3.5 && p.y > 0.5);
    if (palm) { pick(palm); return; }
    const b = blds.find((b) => Math.abs(p.x - b.x) <= b.w / 2 + 0.3 && Math.abs(p.z - b.z) <= b.d / 2 + 0.3 && p.y > 0.3);
    if (b) { pick(homes.find((r) => r.b === b) ?? {n: '', h: '', b, kind: 'فاضي'}); return; }
    if (p.y < 0.3) return; // ground / street: nothing to pick
  }
});

// deep link: ?بيت=اسم
{ const p = new URLSearchParams(location.search).get('بيت'); if (p) { const v = norm(p); const r = everyone.find((x) => norm(x.n + x.h) === v) ?? everyone.find((x) => norm(x.n + x.h).includes(v)); if (r) setTimeout(() => pick(r), 900); } }

// ---------- loop ----------
const clock = new THREE.Clock();
const P = new THREE.Vector3();
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
  if (fly) {
    fly.k = Math.min(1, fly.k + dt / 1.6);
    const e = fly.k < 0.5 ? 4 * fly.k ** 3 : 1 - (-2 * fly.k + 2) ** 3 / 2;
    camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e);
    if (fly.k >= 1) fly = null;
  }
  controls.update();
  traffic.forEach((c) => {
    const L = 2 * SPAN; let s = c.x0 + c.lane * c.v * t; s = ((s + SPAN) % L + L) % L - SPAN;
    // swing around the roundabout: lane offset grows near x = 0
    const R = 10, k = Math.abs(s) < R ? Math.cos((s / R) * Math.PI / 2) ** 2 : 0, off = 3 + k * (RB + 1.6 - 3);
    const dk = Math.abs(s) < R ? -Math.sin((s / R) * Math.PI) * (Math.PI / (2 * R)) * (RB + 1.6 - 3) : 0;
    c.c.position.set(s, 0.05, c.lane * off); c.c.rotation.y = (c.lane > 0 ? 0 : Math.PI) - Math.atan(dk);
  });
  if (fallTex) fallTex.offset.y = (t * 0.9) % 1;
  if (flagGeo) { const p = flagGeo.attributes.position, b = flagGeo.userData.x; for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, Math.sin(x * 1.1 - t * 4) * 0.35 * (x / 6)); } p.needsUpdate = true; }
  const ph = Math.floor((t * 0.5) % 3); lights.forEach(([m, c], k) => m.material.color.set(2 - ph === k ? c : '#3b3f45'));
  if (ring.visible) { ring.rotation.z = t * 1.5; ring.material.opacity = 1; ring.position.y = (picked.up ? 0.3 : picked.b.f * FH + 0.4) + Math.sin(t * 4) * 0.15; }
  renderer.render(scene, camera);
  if (picked) {
    P.set(picked.b.x, picked.b.f * FH + (picked.front ? 1.1 : 2.5), picked.b.z).project(camera);
    if (P.z < 1) { tag.style.display = 'block'; tag.style.left = `${(P.x * 0.5 + 0.5) * innerWidth}px`; tag.style.top = `${(-P.y * 0.5 + 0.5) * innerHeight - 10}px`; } else tag.style.display = 'none';
  }
});
const ld = document.getElementById('loading'); ld.style.opacity = 0; setTimeout(() => ld.remove(), 600);
