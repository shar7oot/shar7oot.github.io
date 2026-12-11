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
const DHAHAB = [-12, 22], FAHAD = [-12, 32]; // named palms of followers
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
// phones: signs / boards / names are drawn full size then kept at half size (a quarter of the memory). With 500+ of them
// the city outgrew the GPU memory of some phones, and a texture that cannot be uploaded renders black.
const LOW_TEX = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
const canvasTex = (w, h, draw, rep = false) => {
  let c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'));
  if (LOW_TEX && w * h >= 256 * 128) { const s = document.createElement('canvas'); s.width = Math.ceil(w / 2); s.height = Math.ceil(h / 2);
    const g = s.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, s.width, s.height); c = s; }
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
  // an Arabic @handle written left-to-right comes out scrambled: write it right-to-left (the @ then sits on its right)
  for (const L of lines) { const arH = L.dir === 'ltr' && /[؀-ۿ]/.test(L.text); g.font = arH ? L.font.replace(/Arial, sans-serif/, FONT) : L.font; g.direction = arH ? 'rtl' : L.dir ?? 'rtl'; g.fillStyle = L.color; g.fillText(L.text, w / 2, L.y); }
});
const roofNameTex = (n, h, vip = false) => textBoard(512, 256, vip ? '#ffe38a' : '#e4ddd0', [
  ...(vip ? [{text: '⭐ ⭐ ⭐', y: 34, color: '#c77c00', font: `900 30px ${FONT}`}] : []),
  {text: n, y: vip ? 114 : 106, color: NAVY, font: `900 ${n.length > 8 ? 78 : 104}px ${FONT}`},
  {text: h, y: 198, color: vip ? '#9c3d00' : '#d9480f', font: `700 ${h.length > 18 ? 30 : 40}px Arial, sans-serif`, dir: 'ltr'},
], vip ? '#e8a400' : YEL);

// ---------- geometry helpers ----------
const buildGeo = (blds) => {
  const walls = [0, 1, 2, 3].map(() => ({p: [], n: [], u: []}));
  const roof = {p: [], n: [], u: []}, edges = [];
  const quad = (g, a, b, c, d, nn, us, vs) => { g.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) g.n.push(...nn); g.u.push(0, 0, us, 0, us, vs, 0, 0, us, vs, 0, vs); };
  for (const b of blds) {
    const h = b.f * FH, x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2;
    const g = walls[b.v], uw = Math.max(1, Math.round(b.w / BW)), ud = Math.max(1, Math.round(b.d / BW));
    if (b.open) { g.p.push(x0, FH, z1, x1, FH, z1, x1, h, z1, x0, FH, z1, x1, h, z1, x0, h, z1); for (let i = 0; i < 6; i++) g.n.push(0, 0, 1); g.u.push(0, 1, uw, 1, uw, b.f, 0, 1, uw, b.f, 0, b.f); } // ground floor left open (a shop)
    else quad(g, [x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1], [0, 0, 1], uw, b.f);
    if (b.openBack) quad(g, [x1, FH, z0], [x0, FH, z0], [x0, h, z0], [x1, h, z0], [0, 0, -1], uw, b.f - 1); // ground floor open (a shop facing -z)
    else quad(g, [x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0], [0, 0, -1], uw, b.f);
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
// ---------- vehicles (front = +x, right side = +z): shapes and colours follow the real cars, without brand logos:
// Camry-style fastback sedan, Accent-style notchback, white taxi, «شاص» (single-cab Land Cruiser 79-style pickup with
// its snorkel on the right) and «ددسن» (the classic small Nissan/Datsun pickup) ----------
// floating name tag over a follower who plays a role in the city (name + @handle), always faces the camera
const nameTag = (name, handle, role, color = '#1f6f43') => {
  const t = canvasTex(512, 200, (c) => { c.clearRect(0, 0, 512, 200); c.fillStyle = 'rgba(255,255,255,0.95)'; c.strokeStyle = color; c.lineWidth = 8; c.beginPath(); c.roundRect(8, 8, 496, 150, 34); c.fill(); c.stroke();
    c.fillStyle = color; c.beginPath(); c.moveTo(236, 156); c.lineTo(276, 156); c.lineTo(256, 192); c.closePath(); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = color; c.font = `800 34px ${FONT}`; c.fillText(role, 256, 44);
    c.fillStyle = '#212529'; c.font = `900 50px ${FONT}`; c.fillText(name, 256, 92); c.direction = 'ltr'; c.fillStyle = '#868e96'; c.font = '700 26px Arial, sans-serif'; c.fillText(handle, 256, 134); });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthWrite: false})); sp.scale.set(2.3, 0.9, 1); sp.renderOrder = 5; return sp;
};
// followers with a role in the city (police officer, principal…): tapping them or their name tag flies up close to them
const roleItems = [];
const addRole = (p, tg, n, h, icon, role, side = 1.4) => { p.g.traverse((m) => { m.userData.noBake = true; }); roleItems.push({n, h, kind: 'دور', icon, role, obj: p.g, tag: tg, b: {x: 0, z: 0, w: 1, d: 1, f: 0}, noRing: true, side}); };
const VEH = (() => {
  // profile with rounded corners (r = corner radius, clamped to the edges), extruded with a rounded bevel that stays
  // inside the outline (bevelOffset), so lamps and grilles on the old outline still sit on the surface
  const rshape = (pts, r) => { const s = new THREE.Shape(), n = pts.length;
    if (!r) { pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; }
    for (let i = 0; i < n; i++) { const [px, py] = pts[i], [ax, ay] = pts[(i + n - 1) % n], [bx, by] = pts[(i + 1) % n];
      const da = Math.hypot(ax - px, ay - py), db = Math.hypot(bx - px, by - py), rr = Math.min(r, da * 0.45, db * 0.45);
      const x1 = px + (ax - px) / da * rr, y1 = py + (ay - py) / da * rr, x2 = px + (bx - px) / db * rr, y2 = py + (by - py) / db * rr;
      if (i) s.lineTo(x1, y1); else s.moveTo(x1, y1); s.quadraticCurveTo(px, py, x2, y2); }
    return s; };
  const ext = (pts, depth, bevel = 0.04, r = 0) => { const g = new THREE.ExtrudeGeometry(rshape(pts, r), {depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: r ? -bevel : 0, bevelSegments: r ? 4 : 2, curveSegments: r ? 6 : 4}); g.translate(0, 0, -(depth - bevel * 2) / 2); return g; };
  const paint = (c) => new THREE.MeshPhongMaterial({color: c, shininess: 110, specular: '#8a8a8a'});
  const glass = new THREE.MeshPhongMaterial({color: '#1c2733', shininess: 120, specular: '#888'}), dark = tm('#1f2126'), black = tm('#0f1012'), chrome = new THREE.MeshPhongMaterial({color: '#d5d9de', shininess: 120, specular: '#fff'}), tyre = tm('#151618');
  const head = new THREE.MeshBasicMaterial({color: '#f4f8ff'}), amber = new THREE.MeshBasicMaterial({color: '#ffa94d'}), tail = new THREE.MeshBasicMaterial({color: '#d6232d'}), plate = tm('#f8f9fa');
  const B = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 18);
  const P = (geo, mat, p, s, r, g) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); if (s) m.scale.set(...s); if (r) m.rotation.set(...r); m.castShadow = true; g.add(m); return m; };
  // decals: painted names / stripes on a transparent sheet stuck to the body
  const lightPaint = (col) => { const n = parseInt(col.slice(1), 16); return (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255 > 0.55; }; // judged on the sRGB hex
  const decalTex = (text, ink, stripes, w = 512, h = 160) => canvasTex(w, h, (c) => {
    c.clearRect(0, 0, w, h);
    stripes.forEach((s, i) => { c.fillStyle = s; c.fillRect(0, h - 26 - i * 14, w, 9); });
    if (text) { c.font = `900 ${Math.round(h * 0.56)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = ink; c.fillText(text, w / 2, h * 0.4); }
  });
  const decal = (g, tex, w, h, p, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false})); m.position.set(...p); m.rotation.y = ry; g.add(m); return m; };
  // tyre: a lathe with a rounded shoulder and sidewall (not a flat cylinder); rim: dished disc, 5 spokes, centre cap
  const TYRE = new THREE.LatheGeometry([[0.6, -0.5], [0.84, -0.5], [0.94, -0.46], [0.99, -0.36], [1, -0.2], [1, 0.2], [0.99, 0.36], [0.94, 0.46], [0.84, 0.5], [0.6, 0.5]].map(([a, b]) => new THREE.Vector2(a, b)), 22);
  const wheel = (g, x, z, r, w, rim = chrome, hubcap = false) => {
    const sd = Math.sign(z) || 1;
    P(TYRE, tyre, [x, r, z], [r, w, r], [Math.PI / 2, 0, 0], g);
    P(CYL, hubcap ? rim : dark, [x, r, z + sd * 0.004], [r * (hubcap ? 0.7 : 0.62), w * 0.9, r * (hubcap ? 0.7 : 0.62)], [Math.PI / 2, 0, 0], g);
    if (hubcap) return;
    P(CYL, rim, [x, r, z + sd * (w * 0.45)], [r * 0.62, 0.03, r * 0.62], [Math.PI / 2, 0, 0], g);          // rim lip
    P(CYL, dark, [x, r, z + sd * (w * 0.46)], [r * 0.54, 0.03, r * 0.54], [Math.PI / 2, 0, 0], g);          // dark dish behind the spokes
    for (let k = 0; k < 5; k++) { const a = k * 1.2566 + 0.3; P(B, rim, [x + Math.cos(a) * r * 0.29, r + Math.sin(a) * r * 0.29, z + sd * (w * 0.47 + 0.012)], [r * 0.54, r * 0.13, 0.025], [0, 0, a], g); }
    P(CYL, rim, [x, r, z + sd * (w * 0.47 + 0.02)], [r * 0.13, 0.03, r * 0.13], [Math.PI / 2, 0, 0], g);  // centre cap
  };
  const plates = (g, front, back, yf, yb) => { P(B, plate, [front + 0.02, yf, 0], [0.02, 0.11, 0.4], null, g); P(B, plate, [back - 0.02, yb, 0], [0.02, 0.11, 0.4], null, g); };
  const mirrors = (g, x, y, W, mat) => { for (const s of [-1, 1]) { P(B, mat, [x, y, s * (W / 2 + 0.1)], [0.1, 0.1, 0.16], null, g); P(B, black, [x - 0.02, y - 0.06, s * (W / 2 + 0.03)], [0.05, 0.03, 0.06], null, g); } };
  // passenger cars: lower body + greenhouse + roof, pillars, door gaps, bumpers, lights
  const car = (col, d) => {
    const g = new THREE.Group(), body = paint(col), W = d.W;
    P(ext(d.body, W, 0.12, 0.22), body, [0, 0, 0], null, null, g);
    P(ext(d.cab, W - 0.2, 0.09, 0.14), glass, [0, 0, 0], null, null, g);
    const [a, r0, r1, c] = d.cab;
    P(ext([[a[0] - 0.02, a[1]], [r0[0], r0[1] + 0.035], [r1[0], r1[1] + 0.035], [c[0] + 0.02, c[1]], [r1[0] - 0.02, r1[1] - 0.03], [r0[0] + 0.02, r0[1] - 0.03]], W - 0.16, 0.07, 0.12), body, [0, 0, 0], null, null, g); // roof + A/C pillars band
    // black wheel arches, side skirt, beltline chrome under the windows, shark-fin aerial, front lower lip
    for (const s of [-1, 1]) {
      for (const wx of [d.wf, d.wb]) P(new THREE.TorusGeometry(d.wr + 0.06, 0.045, 6, 20, Math.PI), black, [wx, d.wr + 0.02, s * (W / 2 - 0.06)], [1, 1, 1.4], null, g);
      P(B, black, [(d.wf + d.wb) / 2, d.low + 0.03, s * (W / 2 - 0.05)], [d.wf - d.wb - 2 * d.wr - 0.2, 0.07, 0.06], null, g);
      P(B, chrome, [(a[0] + c[0]) / 2, a[1] + 0.005, s * (W / 2 - 0.1)], [a[0] - c[0], 0.025, 0.02], null, g);
    }
    P(B, black, [r1[0] + 0.15, r1[1] + 0.07, 0], [0.18, 0.07, 0.05], null, g);
    P(B, black, [d.front - 0.06, d.low + 0.03, 0], [0.12, 0.06, W - 0.4], null, g);
    P(B, body, [d.bpX, (a[1] + r0[1]) / 2 + 0.02, 0], [0.1, r0[1] - a[1], W - 0.11], null, g);                               // B-pillar
    for (const s of [-1, 1]) { P(B, dark, [d.bpX, d.low + 0.32, s * (W / 2 + 0.002)], [0.012, 0.5, 0.01], null, g); P(B, dark, [d.door2, d.low + 0.32, s * (W / 2 + 0.002)], [0.012, 0.5, 0.01], null, g); P(B, chrome, [d.bpX + 0.35, d.low + 0.52, s * (W / 2 + 0.01)], [0.14, 0.025, 0.02], null, g); } // door gaps + handles
    // front: headlights, grille, lower intake; rear: tail lights
    const F = d.front, R = d.rear;
    for (const s of [-1, 1]) {
      P(B, head, [F - 0.2, d.low + 0.47, s * (W / 2 - 0.36)], [0.14, 0.09, 0.36], [0, s * 0.12, 0], g);
      P(B, tail, [R + 0.1, d.low + 0.56, s * (W / 2 - 0.26)], [0.1, 0.1, 0.38], [0, -s * 0.28, 0], g);
    }
    P(B, d.grille === 'big' ? black : dark, [F + 0.01, d.low + 0.24, 0], [0.04, d.grille === 'big' ? 0.24 : 0.14, W - 0.5], null, g);
    P(B, dark, [F - 0.02, d.low + 0.48, 0], [0.04, 0.06, W - 0.95], null, g);
    plates(g, F, R, d.low + 0.12, d.low + 0.4);
    mirrors(g, a[0] - 0.12, a[1] + 0.06, W, body);
    for (const s of [-1, 1]) { wheel(g, d.wf, s * (W / 2 - 0.15), d.wr, 0.24); wheel(g, d.wb, s * (W / 2 - 0.15), d.wr, 0.24); }
    return g;
  };
  // Camry-style: long hood, raked screen, fastback roof flowing into a short boot, big lower grille
  const camry = (col) => car(col, {W: 1.84, low: 0.3, front: 2.44, rear: -2.44, wf: 1.47, wb: -1.35, wr: 0.34, bpX: -0.32, door2: -1.15, grille: 'big',
    body: [[-2.42, 0.3], [2.42, 0.3], [2.47, 0.5], [2.42, 0.66], [2.28, 0.78], [1.05, 0.93], [-1.55, 0.98], [-2.3, 0.97], [-2.47, 0.74], [-2.45, 0.42]],
    cab: [[1.05, 0.93], [0.15, 1.42], [-0.95, 1.44], [-1.78, 0.98]]});
  // Accent-style: shorter, taller glass, notchback with a proper boot
  const accent = (col) => car(col, {W: 1.73, low: 0.3, front: 2.18, rear: -2.18, wf: 1.33, wb: -1.27, wr: 0.31, bpX: -0.3, door2: -1.05, grille: 'small',
    body: [[-2.15, 0.3], [2.15, 0.3], [2.2, 0.5], [2.14, 0.7], [2.0, 0.8], [0.88, 0.93], [-1.3, 0.97], [-2.05, 0.99], [-2.2, 0.72], [-2.18, 0.4]],
    cab: [[0.88, 0.93], [0.05, 1.44], [-0.85, 1.46], [-1.42, 0.97]]});
  const taxi = () => {
    const g = accent('#f6f7f4');
    const sign = canvasTex(256, 64, (c) => { c.fillStyle = '#fab005'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#212529'; c.font = '900 34px Tahoma'; c.textAlign = 'center'; c.fillText('TAXI أجرة', 128, 44); });
    P(B, tm('#fab005'), [-0.4, 1.57, 0], [0.32, 0.17, 0.85], null, g);
    for (const s of [1, -1]) P(new THREE.PlaneGeometry(0.84, 0.16), new THREE.MeshBasicMaterial({map: sign}), [-0.4, 1.57, s * 0.427], null, [0, s > 0 ? 0 : Math.PI, 0], g);
    for (const s of [-1, 1]) P(B, tm('#2b8a3e'), [0, 0.68, s * 0.872], [3.4, 0.05, 0.006], null, g); // green side stripe
    const word = decalTex('أجرة', '#2b8a3e', []);
    for (const s of [-1, 1]) decal(g, word, 0.78, 0.24, [0.45, 0.86, s * 0.873], s > 0 ? 0 : Math.PI);     // «أجرة» on the front doors
    decal(g, word, 0.62, 0.19, [-2.215, 0.83, 0], -Math.PI / 2);                                             // and on the boot
    return g;
  };
  // patrol car (Day 13): white Camry-style sedan, Saudi police livery (green + blue bands along the sides, «شرطة / POLICE»
  // on the doors, «٩٩٩» on the rear wings), red/blue light bar on the roof with a speaker, push bar on the front.
  const siren = []; // [red lens, blue lens] per patrol car, flashed in the render loop
  const police = () => {
    const g = camry('#f8f9fa'), W = 1.84;
    for (const s of [-1, 1]) {
      P(B, tm('#1f6f43'), [0, 0.6, s * (W / 2 + 0.006)], [4.6, 0.13, 0.01], null, g);   // green band
      P(B, tm('#1864ab'), [0, 0.47, s * (W / 2 + 0.006)], [4.6, 0.09, 0.01], null, g);  // blue band under it
    }
    const word = canvasTex(512, 180, (c) => { c.clearRect(0, 0, 512, 180); c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = '#1f6f43'; c.font = `900 96px ${FONT}`; c.fillText('شرطة', 256, 70); c.direction = 'ltr'; c.fillStyle = '#1864ab'; c.font = '900 50px Arial, sans-serif'; c.fillText('POLICE', 256, 150); });
    for (const s of [-1, 1]) decal(g, word, 0.95, 0.33, [0.1, 0.83, s * (W / 2 + 0.009)], s > 0 ? 0 : Math.PI);
    const num = canvasTex(256, 96, (c) => { c.clearRect(0, 0, 256, 96); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1f6f43'; c.font = '900 70px Arial, sans-serif'; c.fillText('999', 128, 50); });
    for (const s of [-1, 1]) decal(g, num, 0.5, 0.19, [-1.85, 0.83, s * (W / 2 + 0.009)], s > 0 ? 0 : Math.PI);
    decal(g, word, 0.8, 0.28, [-2.465, 0.83, 0], -Math.PI / 2); // on the boot
    // light bar: black base, red (driver side) + blue lenses, a white takedown light in the middle, PA speaker in front
    const rl = new THREE.MeshBasicMaterial({color: '#ff2b2b'}), bl = new THREE.MeshBasicMaterial({color: '#2f6bff'});
    P(B, black, [-0.35, 1.5, 0], [0.34, 0.08, 1.32], null, g);
    P(B, rl, [-0.35, 1.6, -0.36], [0.3, 0.12, 0.56], null, g); P(B, bl, [-0.35, 1.6, 0.36], [0.3, 0.12, 0.56], null, g);
    P(B, head, [-0.35, 1.6, 0], [0.3, 0.12, 0.14], null, g);
    P(B, dark, [-0.12, 1.49, 0], [0.12, 0.08, 0.3], null, g);
    siren.push([rl, bl]);
    // push bar (bull bar) with two small flashers
    P(B, black, [2.55, 0.5, 0], [0.08, 0.34, 1.0], null, g); for (const s of [-1, 1]) P(B, black, [2.47, 0.5, s * 0.42], [0.18, 0.06, 0.06], null, g);
    const fr = new THREE.MeshBasicMaterial({color: '#ff2b2b'}), fb = new THREE.MeshBasicMaterial({color: '#2f6bff'});
    P(B, fr, [2.6, 0.62, -0.25], [0.02, 0.06, 0.16], null, g); P(B, fb, [2.6, 0.62, 0.25], [0.02, 0.06, 0.16], null, g); siren.push([fr, fb]);
    P(B, dark, [-0.9, 1.47, 0.6], [0.02, 0.14, 0.02], null, g); // radio antenna base
    P(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 4), dark, [-0.9, 1.75, 0.6], null, null, g);
    return g;
  };
  // «شاص»: boxy single cab, long flat hood with a raised centre, separate flat fenders, tall grille, steel bumper,
  // high tub with tall sides, big tyres with black flares and the snorkel up the right A-pillar
  // rounded box: a rectangle profile with rounded corners, extruded with a rounded bevel (for the boxy pickups)
  const RB = (mat, [x, y, z], [w, h, d], g, r = 0.07) => P(ext([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], d, Math.min(r, d * 0.3), Math.min(r * 1.6, w * 0.3, h * 0.3)), mat, [0, 0, z], null, null, g);
  const shas = (col) => { // matched to the customer's photos (champagne single-cab 79 pickup)
    const g = new THREE.Group(), body = paint(col), W = 1.87, steel = tm('#2a2b2e');
    P(B, black, [0, 0.62, 0], [4.8, 0.22, 1.2], null, g);                                                   // ladder frame
    RB(body, [1.8, 1.05, 0], [1.55, 0.5, W - 0.26], g);                                             // engine bay
    P(ext([[1.02, 1.28], [2.56, 1.28], [2.6, 1.33], [1.05, 1.36]], W - 0.26, Math.max(0.02, 0.05), 0.12), body, [0, 0, 0], null, null, g); // flat bonnet
    P(ext([[1.15, 1.34], [2.45, 1.32], [2.42, 1.4], [1.2, 1.43]], 0.95, Math.max(0.03, 0.05), 0.12), body, [0, 0, 0], null, null, g);      // raised bulge
    for (const s of [-1, 1]) P(ext([[1.0, 0.86], [2.6, 0.86], [2.6, 1.2], [1.12, 1.23]], 0.26, Math.max(0.03, 0.05), 0.12), body, [0, 0, s * (W / 2 - 0.13)], null, null, g); // fenders
    P(ext([[-0.2, 0.84], [1.05, 0.84], [1.05, 1.36], [0.9, 1.95], [-0.2, 1.97]], W, Math.max(0.05, 0.05), 0.12), body, [0, 0, 0], null, null, g); // cab
    P(ext([[-0.06, 1.44], [0.95, 1.44], [0.83, 1.87], [-0.06, 1.88]], W + 0.02, Math.max(0.01, 0.05), 0.12), glass, [0, 0, 0], null, null, g);  // door windows
    P(B, glass, [0.99, 1.65, 0], [0.03, 0.5, W - 0.22], [0, 0, 0.22], g);                                    // upright windscreen
    P(B, glass, [-0.21, 1.68, 0], [0.02, 0.3, W - 0.6], null, g);                                            // small rear window
    for (const s of [-1, 1]) { P(B, dark, [0.47, 1.12, s * (W / 2 + 0.005)], [0.012, 0.62, 0.01], null, g); P(B, black, [0.78, 1.3, s * (W / 2 + 0.012)], [0.15, 0.03, 0.02], null, g); }
    // front: wide black grille with one chrome bar across, rectangular lamps in chrome bezels, black steel bumper with amber corners
    P(B, black, [2.615, 1.1, 0], [0.04, 0.4, 1.05], null, g);
    for (let k = 0; k < 5; k++) P(B, dark, [2.635, 0.95 + k * 0.075, 0], [0.01, 0.025, 1.02], null, g);
    P(B, chrome, [2.645, 1.12, 0], [0.02, 0.05, 1.04], null, g);
    for (const s of [-1, 1]) { P(B, chrome, [2.615, 1.12, s * 0.72], [0.035, 0.27, 0.31], null, g); P(B, head, [2.635, 1.12, s * 0.72], [0.03, 0.21, 0.25], null, g); }
    RB(steel, [2.72, 0.74, 0], [0.18, 0.26, W + 0.08], g);
    for (const s of [-1, 1]) P(B, amber, [2.815, 0.76, s * (W / 2 - 0.12)], [0.01, 0.09, 0.2], null, g);
    // tub with tall sides, vertical tail lamps, black step bumper
    RB(body, [-1.45, 1.03, 0], [2.4, 0.08, W - 0.08], g);
    for (const s of [-1, 1]) RB(body, [-1.45, 1.3, s * (W / 2 - 0.04)], [2.4, 0.52, 0.07], g);
    RB(body, [-2.62, 1.3, 0], [0.07, 0.52, W - 0.05], g); RB(body, [-0.28, 1.3, 0], [0.07, 0.52, W - 0.05], g);
    RB(body, [-1.45, 0.83, 0], [2.4, 0.36, W - 0.25], g);
    for (const s of [-1, 1]) { P(B, tail, [-2.665, 1.36, s * (W / 2 - 0.1)], [0.03, 0.22, 0.13], null, g); P(B, amber, [-2.665, 1.18, s * (W / 2 - 0.1)], [0.03, 0.1, 0.13], null, g); }
    RB(steel, [-2.72, 0.72, 0], [0.14, 0.16, W - 0.1], g);
    plates(g, 2.82, -2.79, 0.74, 0.95);
    mirrors(g, 0.95, 1.6, W, black);
    // black steel wheels under big black flares
    for (const [x, s] of [[1.76, -1], [1.76, 1], [-1.42, -1], [-1.42, 1]]) {
      P(new THREE.TorusGeometry(0.5, 0.07, 6, 18, Math.PI), black, [x, 0.42, s * (W / 2 + 0.01)], [1, 1, 1.6], null, g);
      wheel(g, x, s * (W / 2 - 0.1), 0.41, 0.3, steel);
    }
    // snorkel on the right A-pillar (+z), intake facing forward at roof height
    P(new THREE.CylinderGeometry(0.055, 0.055, 1.0, 10), black, [1.1, 1.45, W / 2 + 0.07], null, [0, 0, -0.06], g);
    P(B, black, [1.18, 1.97, W / 2 + 0.07], [0.24, 0.12, 0.13], null, g);
    // lettering as on the customer's photos: TOYOTA across the doors, the tailgate and the grille bar, and the small
    // red sticker on the tub side by the tail lamps
    const ink = lightPaint(col) ? '#3a3a3a' : '#f1f3f5';
    const word = (txt, colr, w = 512, h = 128, font = '900 92px Arial Black, Arial, sans-serif') => canvasTex(w, h, (c) => { c.clearRect(0, 0, w, h); c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = colr; c.fillText(txt, w / 2, h / 2 + 4); });
    const door = word('TOYOTA', ink), gate = word('TOYOTA', ink), bar = word('TOYOTA', '#e9ecef', 512, 96, '900 70px Arial Black, Arial, sans-serif');
    const sticker = canvasTex(256, 96, (c) => { c.clearRect(0, 0, 256, 96); c.fillStyle = '#c92a2a'; c.fillRect(0, 22, 256, 16); c.fillStyle = '#868e96'; c.fillRect(0, 44, 256, 8); c.font = '900 40px Arial Black, Arial'; c.fillStyle = '#c92a2a'; c.textAlign = 'right'; c.fillText('4x4', 250, 86); });
    for (const s of [-1, 1]) { decal(g, door, 1.15, 0.29, [0.44, 1.05, s * (W / 2 + 0.06)], s > 0 ? 0 : Math.PI); decal(g, sticker, 0.75, 0.28, [-2.1, 1.32, s * (W / 2 + 0.003)], s > 0 ? 0 : Math.PI); }
    decal(g, gate, 1.5, 0.38, [-2.665, 1.35, 0], -Math.PI / 2);
    decal(g, bar, 0.62, 0.12, [2.672, 1.12, 0], Math.PI / 2);
    return g;
  };
  // «ددسن»: the classic small pickup: low flat hood, upright cab, rectangular headlights, chrome bumper, low bed, hubcaps
  const datsun = (col) => {
    const g = new THREE.Group(), body = paint(col), W = 1.65;
    P(B, black, [0, 0.5, 0], [4.3, 0.16, 1.0], null, g);
    P(ext([[0.75, 0.6], [2.3, 0.6], [2.33, 0.95], [2.25, 1.02], [0.8, 1.06]], W, Math.max(0.04, 0.05), 0.12), body, [0, 0, 0], null, null, g); // front + hood
    P(ext([[-0.25, 0.6], [0.8, 0.6], [0.8, 1.06], [0.62, 1.56], [-0.25, 1.58]], W, Math.max(0.04, 0.05), 0.12), body, [0, 0, 0], null, null, g); // cab
    P(ext([[-0.14, 1.1], [0.72, 1.1], [0.58, 1.5], [-0.14, 1.51]], W + 0.02, Math.max(0.01, 0.05), 0.12), glass, [0, 0, 0], null, null, g);
    P(B, glass, [0.73, 1.31, 0], [0.03, 0.42, W - 0.18], [0, 0, 0.35], g);
    for (const s of [-1, 1]) { P(B, dark, [0.22, 0.85, s * (W / 2 + 0.003)], [0.012, 0.45, 0.01], null, g); P(B, chrome, [0.5, 1.0, s * (W / 2 + 0.01)], [0.12, 0.025, 0.02], null, g); }
    P(B, dark, [2.33, 0.82, 0], [0.03, 0.18, 0.75], null, g);
    for (let k = 0; k < 4; k++) P(B, chrome, [2.345, 0.76 + k * 0.045, 0], [0.01, 0.012, 0.74], null, g);
    for (const s of [-1, 1]) { P(B, head, [2.34, 0.83, s * 0.58], [0.03, 0.14, 0.24], null, g); P(B, amber, [2.34, 0.7, s * 0.6], [0.03, 0.06, 0.16], null, g); }
    P(B, chrome, [2.4, 0.6, 0], [0.08, 0.12, W + 0.04], null, g); P(B, chrome, [-2.32, 0.62, 0], [0.08, 0.1, W], null, g);
    // bed with low sides
    RB(body, [-1.3, 0.78, 0], [2.0, 0.35, W - 0.1], g);
    for (const s of [-1, 1]) RB(body, [-1.3, 1.08, s * (W / 2 - 0.035)], [2.0, 0.3, 0.06], g);
    RB(body, [-2.27, 1.08, 0], [0.06, 0.3, W - 0.05], g); RB(body, [-0.33, 1.08, 0], [0.06, 0.3, W - 0.05], g);
    for (const s of [-1, 1]) P(B, tail, [-2.31, 0.9, s * (W / 2 - 0.15)], [0.03, 0.14, 0.2], null, g);
    plates(g, 2.42, -2.36, 0.62, 0.78);
    mirrors(g, 0.7, 1.18, W, chrome);
    for (const [x, s] of [[1.45, -1], [1.45, 1], [-1.35, -1], [-1.35, 1]]) wheel(g, x, s * (W / 2 - 0.13), 0.32, 0.2, chrome, true);
    const ink = lightPaint(col) ? '#1c3d5a' : '#f8f9fa', stripes = lightPaint(col) ? ['#1c7ed6', '#74c0fc'] : ['#f8f9fa', '#dee2e6'];
    const side = decalTex('ددسن', ink, stripes), gate = decalTex('ددسن', ink, []);
    for (const s of [-1, 1]) decal(g, side, 1.2, 0.34, [-1.3, 0.92, s * (W / 2 + 0.003)], s > 0 ? 0 : Math.PI);
    decal(g, gate, 1.05, 0.32, [-2.305, 1.06, 0], -Math.PI / 2);
    return g;
  };
  // real-world colour mixes (mostly white and silver, as on Saudi roads)
  const KINDS = [
    ['camry', ['#f4f4f0', '#f4f4f0', '#c3c7cc', '#8d939a', '#2c2f34', '#1d1f23', '#6b1d24']],
    ['accent', ['#f4f4f0', '#f4f4f0', '#c3c7cc', '#a61e22', '#2f4f7f', '#8d939a']],
    ['taxi', ['']],
    ['shas', ['#cdbb98', '#cdbb98', '#f4f4f0', '#f4f4f0', '#d6c7a6']],   // champagne / beige like the photos, and white
    ['datsun', ['#f4f4f0', '#f4f4f0', '#9cc3e6', '#b8322c', '#d9cdb1']],
  ];
  const mergeCar = (g) => {
    g.updateMatrixWorld(true); const by = new Map(), keep = [];
    g.traverse((m) => { if (!m.isMesh) return; const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); geo.applyMatrix4(m.matrixWorld);
      if (!geo.attributes.uv) { keep.push(m); return; } (by.get(m.material) ?? by.set(m.material, []).get(m.material)).push(geo); });
    const out = new THREE.Group();
    for (const [mat, list] of by) { let n = 0; for (const q of list) n += q.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
      for (const q of list) { pos.set(q.attributes.position.array, o * 3); nor.set(q.attributes.normal.array, o * 3); uv.set(q.attributes.uv.array, o * 2); o += q.attributes.position.count; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      const m = new THREE.Mesh(geo, mat); m.castShadow = !mat.transparent; m.receiveShadow = true; out.add(m); }
    keep.forEach((m) => { m.removeFromParent(); out.add(m); });
    return out; };
  const make = Object.fromEntries(Object.entries({camry, accent, taxi, shas, datsun, police}).map(([k, f]) => [k, (...a) => mergeCar(f(...a))]));
  return {make, siren, paint, P, ext, wheel, glass, head, tail, amber, black, dark, chrome,
    random: (seed) => { const [k, cols] = KINDS[Math.floor(random('vk' + seed) * KINDS.length)]; return make[k](cols[Math.floor(random('vc' + seed) * cols.length)]); }};
})();
const carMesh = (color, seed = color) => VEH.random(seed);

// ---------- build the city ----------
const data = await fetch('./data/city.json?t=' + Date.now()).then((r) => r.json());
// residents added during TikTok lives (data/live.json, written by sharhoot/live/live_server.mjs); each keeps the house it got (x, z)
const liveData = await fetch('./data/live.json?t=' + Date.now()).then((r) => (r.ok ? r.json() : {houses: []})).catch(() => ({houses: []}));
const LIVE = new URLSearchParams(location.search).has('live'); // the stream page: ?live=1
if (LIVE) document.body.classList.add('live');
await Promise.race([document.fonts.load(`900 40px Cairo`).catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
const dayLine = () => { document.getElementById('day').textContent = `وصلنا اليوم ${AR(data.day)}، وفيها ${AR(data.houses.length + liveData.houses.length)} بيت`; };
dayLine();

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true});
const PHONE = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
renderer.setPixelRatio(Math.min(PHONE ? 1.5 : 2, window.devicePixelRatio));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#cfe6f3'); scene.fog = new THREE.Fog('#cfe6f3', 300, 900);
const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 2000);
const hemi = new THREE.HemisphereLight('#fffaf0', '#b9a98c', 1.2); scene.add(hemi);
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
// raised sidewalks (0.24 high) with a grey kerb along both sides of every street, and on the inner side of the ring
// road; they stop at each crossing street. Main street and the cross street by the roundabout are 3 m wide, the rest 2 m.
const SWL = [-112, -56, 0, 56, 112], SW_H = 0.24;
const SW_SEGS = [[-162, -118], [-106, -62], [-50, -6], [6, 50], [62, 106], [118, 162]];
const swAlong = (u) => Math.abs(u) <= 162 && !SWL.some((c) => Math.abs(u - c) < 6);
const sidewalkY = (x, z) => {
  for (const [u, v] of [[x, z], [z, x]]) { // u: along the street, v: across it
    if (!swAlong(u)) continue;
    for (const L of SWL) { const d = Math.abs(v - L); if (d >= 6 && d <= (L === 0 ? 9 : 8)) return SW_H; }
    if (Math.abs(v) >= 160 && Math.abs(v) <= 162) return SW_H;
  }
  return 0;
};
{
  const bands = []; // [axis the street runs along, across offset of the road-side edge (signed), width]
  for (const L of SWL) for (const sd of [-1, 1]) for (const ax of ['x', 'z']) bands.push([ax, L + sd * 6, sd * (L === 0 ? 3 : 2)]);
  for (const sd of [-1, 1]) for (const ax of ['x', 'z']) bands.push([ax, sd * 162, -sd * 2]);
  const n = bands.length * SW_SEGS.length, B = new THREE.BoxGeometry(1, 1, 1);
  const KL = 1; // kerb painted in 1 m black and white stripes
  const nk = bands.length * SW_SEGS.reduce((t, [a, b]) => t + Math.ceil((b - a) / KL), 0);
  const slab = instanced(B, tm('#c9c4ba'), n), kerbs = [instanced(B, tm('#f4f3ee'), nk), instanced(B, tm('#26282c'), nk)];
  let i = 0; const ki = [0, 0];
  // no two faces share a plane (that made them flicker): the slab starts behind the kerb, and the sidewalks along z
  // stop where the crossing street's sidewalk (along x) begins, so the corners belong to one slab only
  const trim = (c) => (Math.abs(c) > 161 ? 2 : c === 0 ? 3 : 2); // width of the crossing sidewalk at a segment end
  for (const [ax, e, w0] of bands) for (const [a0, b0] of SW_SEGS) {
    const a = ax === 'z' ? a0 + trim(a0 === -162 ? -165 : a0 - 6) : a0, b = ax === 'z' ? b0 - trim(b0 === 162 ? 165 : b0 + 6) : b0;
    const sg = Math.sign(w0), w = w0 - sg * 0.3, mid = (a + b) / 2, len = b - a, c = e + sg * 0.3 + w / 2, k = e + sg * 0.15;
    const at = (o) => (ax === 'x' ? [mid, 0, o] : [o, 0, mid]), sc = (h, wd) => (ax === 'x' ? [len, h, wd] : [wd, h, len]);
    const ps = at(c), pk = at(k); ps[1] = SW_H / 2; pk[1] = 0.135;
    setI(slab, i, ps, 0, sc(SW_H, Math.abs(w))); i++;
    for (let u = a, j = 0; u < b - 0.01; u += KL, j++) { const l = Math.min(KL, b - u), q = j % 2, m = u + l / 2;
      const pos = ax === 'x' ? [m, 0.135, pk[2]] : [pk[0], 0.135, m]; setI(kerbs[q], ki[q]++, pos, 0, ax === 'x' ? [l, 0.27, 0.3] : [0.3, 0.27, l]); }
  }
  kerbs.forEach((k, q) => { k.count = ki[q]; k.castShadow = false; }); slab.castShadow = false; city.add(slab, ...kerbs);
}
const white = new THREE.MeshBasicMaterial({color: '#f8f9fa'});
for (const ix of intersections) for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) plane(2.6, 1.05, white, ix + sd * 8.2, 0.05, -5 + k * 2, city);
for (const x of [-30, -6, 18, 42]) for (const z of [5.5, -5.5]) box(1.2, 0.04, 0.6, '#202227', x, 0.06, z, city);
// parking lot + shades + cars
plane(LOT.x1 - LOT.x0, LOT.z1 - LOT.z0, toon({map: stallTex()}), (LOT.x0 + LOT.x1) / 2, 0.03, (LOT.z0 + LOT.z1) / 2, city);
for (const [z, c] of [[26.5, '#f2c230'], [34, '#2aa3b8']]) {
  box(38, 0.25, 5.4, c, 28, 3.3, z, city);
  for (const x of [-17, -6, 6, 17]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.2, 6), tm('#5c5f66')); p.position.set(28 + x, 1.6, z); city.add(p); }
}
STALLS.forEach(([x, z], i) => { if (random('st' + i) > 0.55) return; const c = carMesh(null, 'st' + i); c.position.set(x, 0.03, z); c.rotation.y = Math.PI / 2; city.add(c); });
// buildings
const blds = layout();
for (const b of blds) if ((b.z === -16 && [-38, -18, 18, 38].includes(b.x)) || (Math.abs(b.x + 94) < 0.6 && Math.abs(b.z + b.d / 2 + 9) < 0.6)) b.open = true;
// followers' shops on the ground floor of houses (restaurants after the first, salons, perfumes, clothes, offices…):
// no separate market (one main market only), a glass front + awning + sign on the street side of a house
const UNDER_SKIP = (o) => /^(سوق|ورشة|ألعاب|مزرعة|علم)/.test(o.n) || o.n.includes('الإطفاء') || o.n.includes('عمار') || o.n.includes('مستشفى');
const UNDER_LOOK = [
  [/مطعم|تسالي|مشويات|بخاري/, '🍽️', '#c92a2a'], [/عطور|عطر/, '🌸', '#862e9c'], [/صالون|كوافير/, '💇', '#d6336c'],
  [/ملابس|أزياء|عبايات/, '👗', '#e8590c'], [/مكتب|مهندس|محامي/, '📐', '#1864ab'], [/مغسلة|غسال/, '🧺', '#1c7ed6'],
  [/بقالة|سوبر|ماركت/, '🛒', '#2f9e44'], [/./, '🏪', '#5f3dc4'],
];
const underOwners = [
  ...['بقالات', 'مغاسل', 'مطاعم'].flatMap((k) => (data.shops[k] ?? []).filter((o) => o !== (k === 'مطاعم' ? (data.shops['مطاعم'] ?? [])[0] : null)).slice(1)),
  ...(data.shops['محلات ثانية'] ?? []).filter((o) => !UNDER_SKIP(o)),
];
// street-facing houses: every building's street side is at cell centre ± 19; main street (z -9) first, then nearest the centre.
// Their ground floor is left open (b.open faces +z, b.openBack faces -z) and a real shop is built inside further down.
const UNDER = [];
{
  const face = (b) => { const cz = (Math.floor(b.z / CELL) + 0.5) * CELL; return b.z > cz ? 1 : -1; };
  const taken = (b) => b.open || b.z === -16 || (b.x > 60 && b.x < 100 && b.z > -45 && b.z < 30);
  const spots = blds.filter((b) => !taken(b) && b.w > 11)
    .sort((a, b) => (Math.abs(a.z + a.d / 2 + 9) < 0.6 ? 0 : 1) - (Math.abs(b.z + b.d / 2 + 9) < 0.6 ? 0 : 1) || Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  underOwners.forEach((o, i) => { const b = spots[i]; if (!b) return; const s = face(b); if (s > 0) b.open = true; else b.openBack = true; UNDER.push({o, b, s}); });
}
const CAND = [...blds].filter((b) => b.w > 9 && b.d > 7).sort((a, b) => Math.hypot(a.x, a.z + 14) - Math.hypot(b.x, b.z + 14));
const bAt = (x, z) => CAND.find((b) => Math.abs(b.x - x) < 0.01 && Math.abs(b.z - z) < 0.01);
const liveB = liveData.houses.map((r) => bAt(r.x, r.z)).filter(Boolean);
// houses a follower asked to have next to something (handle → [x, z]); the rest fill plots from the centre out
const NEAR_HOUSE = {'@mohazz3': [-12, 8.6]}; // فاطمة: next to her flag «علم فاطمة» (FLAG2)
const named = (() => {
  const pool = CAND.filter((b) => !liveB.includes(b)), pick = {};
  data.houses.forEach((r, i) => { const p = NEAR_HOUSE[r.h]; if (!p) return;
    const b = [...pool].sort((a, c) => Math.hypot(a.x - p[0], a.z - p[1]) - Math.hypot(c.x - p[0], c.z - p[1]))[0];
    if (b) { pick[i] = b; pool.splice(pool.indexOf(b), 1); } });
  return data.houses.map((r, i) => pick[i] ?? pool.shift()).filter(Boolean);
})();
const VIP_N = 6; // gift houses: the free houses closest to the main street, kept for people who send a gift in the live
const spareB = () => CAND.filter((b) => !named.includes(b) && !liveB.includes(b));
const vipB = () => [...CAND.filter((b) => !named.includes(b))].sort((a, b) => Math.hypot(a.x * 0.35, a.z) - Math.hypot(b.x * 0.35, b.z)).slice(0, VIP_N).filter((b) => !liveB.includes(b));
const geo = buildGeo(blds);
// lit windows for the night: only the window panes glow (emissive map), dark by day
const winGlowTex = (v) => canvasTex(128, 128, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = v === 1 ? '#ffb45c' : '#ffd98a'; g.fillRect(35, 44, 58, 45); g.fillStyle = v === 2 ? '#000' : 'rgba(0,0,0,0)'; g.fillRect(35, 35, 27, 54); g.fillStyle = '#000'; g.fillRect(62, 35, 4, 54); }, true);
const facadeMats = [];
geo.walls.forEach((g, i) => { const mat = toon({map: facadeTex(i), emissive: '#ffffff', emissiveMap: winGlowTex(i), emissiveIntensity: 0}); facadeMats.push(mat); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; city.add(m); });
{ const m = new THREE.Mesh(geo.roof, toon({map: roofTex()})); m.castShadow = m.receiveShadow = true; city.add(m); }
city.add(new THREE.LineSegments(geo.edges, new THREE.LineBasicMaterial({color: INK, transparent: true, opacity: 0.85})));
const roofPlate = (r, b) => { const w = Math.min(b.w - 1.6, (b.d - 1.6) * 2), d = w / 2;
  return plane(w, d, new THREE.MeshBasicMaterial({map: roofNameTex(r.n, r.h, r.vip)}), b.x, b.f * FH + 0.03, b.z, city); };
const homes = named.map((b, i) => { const r = data.houses[i]; roofPlate(r, b); return {...r, b, kind: 'بيت'}; });
liveData.houses.forEach((r) => { const b = bAt(r.x, r.z); if (!b) return; roofPlate(r, b); homes.push({n: r.n, h: r.h, vip: r.vip, b, kind: 'بيت'}); });
// roof clutter (not on named roofs)
const tanks = [], acs = [];
for (const b of blds) {
  if (named.includes(b) || liveB.includes(b)) continue;
  const h = b.f * FH, sd = `${b.x}_${b.z}`;
  b.tk = [tanks.length, 1 + Math.floor(random('nt' + sd) * 2)]; b.ac = [acs.length, 2 + Math.floor(random('na' + sd) * 3)];
  for (let i = 0; i < 1 + Math.floor(random('nt' + sd) * 2); i++) tanks.push([b.x + (random('tx' + sd + i) - 0.5) * (b.w - 3), h, b.z + (random('tz' + sd + i) - 0.5) * (b.d - 3)]);
  for (let i = 0; i < 2 + Math.floor(random('na' + sd) * 3); i++) acs.push([b.x + (random('ax' + sd + i) - 0.5) * (b.w - 2.5), h, b.z + (random('az' + sd + i) - 0.5) * (b.d - 2.5), random('ar' + sd + i) * 3]);
}
{ const g = new THREE.CylinderGeometry(0.55, 0.55, 1.3, 12); g.translate(0, 1.05, 0); const m = instanced(g, toon({color: '#3f86d6'}), tanks.length); tanks.forEach((p, i) => setI(m, i, p)); city.add(m); tanks.mesh = m; }
{ const g = new THREE.BoxGeometry(0.9, 0.6, 0.7); g.translate(0, 0.3, 0); const m = instanced(g, toon({color: '#d2d0ca'}), acs.length); acs.forEach((p, i) => setI(m, i, p, p[3])); city.add(m); acs.mesh = m; }
// palms
const palms = [];
for (let i = -GI; i < GI; i++) for (let j = -GI; j < GI; j++) for (let k = 0; k < 3; k++) if (random('pl' + i + j + k) < 0.6 && !(j === 0 && i === 0) && !(j === -1 && i === 1))
  palms.push([(i + 0.5) * CELL + (random('plx' + i + j + k) - 0.5) * 40, (j + 0.5) * CELL + (random('plz' + i + j + k) - 0.5) * 40, random('pls' + i + j + k)]);
// a palm that fell inside a house moves out to the nearest side of it (its crown used to stick out of the roof)
const inBld = (x, z, m = 1.2) => blds.some((b) => Math.abs(x - b.x) < b.w / 2 + m && Math.abs(z - b.z) < b.d / 2 + m);
const offRoad = (x, z) => [x, z].every((u) => Math.abs(u) < 160 && SWL.every((c) => Math.abs(u - c) > 9.5));
for (const p of palms) {
  const b = blds.find((b) => Math.abs(p[0] - b.x) < b.w / 2 + 1.2 && Math.abs(p[1] - b.z) < b.d / 2 + 1.2); if (!b) continue;
  const tries = [[b.x - b.w / 2 - 2, p[1]], [b.x + b.w / 2 + 2, p[1]], [p[0], b.z - b.d / 2 - 2], [p[0], b.z + b.d / 2 + 2]]
    .sort((u, v) => Math.hypot(u[0] - p[0], u[1] - p[1]) - Math.hypot(v[0] - p[0], v[1] - p[1]));
  const t = tries.find(([x, z]) => !inBld(x, z) && offRoad(x, z) && !palms.some((q) => q !== p && Math.hypot(q[0] - x, q[1] - z) < 3));
  if (t) { p[0] = t[0]; p[1] = t[1]; }
}
const clearOfCross = (u) => SWL.every((c) => Math.abs(u - c) > 9); // a sidewalk palm never stands in a crossing street
for (let z = -50; z <= -12; z += 9) if (clearOfCross(z)) for (const x of [-7.6, 7.6]) palms.push([x, z, random('cp' + x + z)]);
for (let z = -160; z <= 160; z += 10) if (clearOfCross(z)) for (const x of [-63.6, -48.4, 48.4, 63.6]) palms.push([x, z, random('cq' + x + z)]);
for (let x = -160; x <= 160; x += 10) if (Math.abs(x) > 70 && Math.abs(x % 56) > 9 && Math.abs(x % 56) < 47) palms.push([x, 7.8, random('cr' + x)]);
palms.push([DHAHAB[0], DHAHAB[1], 1.6]);
palms.push([FAHAD[0], FAHAD[1], 1.5]);
for (let i = palms.length - 1; i >= 0; i--) if (palms[i][0] > 120.5 && palms[i][0] < 161.5 && palms[i][1] > 9 && palms[i][1] < 31.5) palms.splice(i, 1); // police station plot (Day 13)
for (let i = palms.length - 1; i >= 0; i--) if (Math.abs(palms[i][0] + 88) < 4 && palms[i][1] > 6 && palms[i][1] < 9.5) palms.splice(i, 1); // the hospital bus stop (Day 14)
// palms that stood inside a shop building (hidden before, visible now that the shops are open)
for (let i = palms.length - 1; i >= 0; i--) if (blds.some((b) => (b.open || b.openBack) && Math.abs(palms[i][0] - b.x) < b.w / 2 + 0.6 && Math.abs(palms[i][1] - b.z) < b.d / 2 + 0.6)) palms.splice(i, 1);
// keep the civil-defence apron clear (the engines drive straight out to the main street)
for (let i = palms.length - 1; i >= 0; i--) if (palms[i][0] > 68 && palms[i][0] < 96 && palms[i][1] > 5 && palms[i][1] < 14) palms.splice(i, 1);
// keep مستشفى عمرو's plot clear (Day 11)
for (let i = palms.length - 1; i >= 0; i--) if (palms[i][0] > -107 && palms[i][0] < -62.5 && palms[i][1] > 9.5 && palms[i][1] < 28.5) palms.splice(i, 1);
// keep مدرسة شرحوت's plot clear (Day 12)
for (let i = palms.length - 1; i >= 0; i--) if (palms[i][0] > -50.5 && palms[i][0] < -16.5 && palms[i][1] > 9.2 && palms[i][1] < 28.5) palms.splice(i, 1);
// no palm left inside a house (no free spot next to it), in the civil-defence hall, or on a street lamp
for (let i = palms.length - 1; i >= 0; i--) if (inBld(palms[i][0], palms[i][1])) palms.splice(i, 1);
for (let i = palms.length - 1; i >= 0; i--) if (palms[i][0] > 68 && palms[i][0] < 90 && palms[i][1] > 12 && palms[i][1] < 28) palms.splice(i, 1);
{ const lamps = [];
  for (const x of [-150, -134, -96, -80, -40, -24, 24, 40, 80, 96, 134, 150]) for (const z of [6.7, -6.7]) lamps.push([x, z]); // main street
  for (const L of SWL) for (const ax of ['x', 'z']) { if (ax === 'x' && L === 0) continue; // the other streets (same spots as the night lamps)
    SW_SEGS.forEach(([a, b], si) => [a + 7, (a + b) / 2, b - 7].forEach((u, k) => { const off = L + ((k + si) % 2 ? 1 : -1) * (L === 0 ? 8.3 : 7.5); lamps.push(ax === 'x' ? [u, off] : [off, u]); })); }
  for (let i = palms.length - 1; i >= 0; i--) if (lamps.some(([x, z]) => Math.hypot(palms[i][0] - x, palms[i][1] - z) < 2.5)) palms.splice(i, 1); }
for (let x = -227; x <= -175; x += 8) palms.push([x, -50.4, random('gp' + x)]); // محطة شرحوت (Day 15): palms behind the back row and along the sides
for (const x of [-233.4, -168.6]) for (let z = -44; z <= -12; z += 8) palms.push([x, z, random('gq' + x + z)]);
const STD = {x: 0, z: 258}; // ملعب مدينة شرحوت (Day 16): plot centre, south of the city past the ring road
for (let z = 172; z <= 184; z += 6) for (const x of [-11, 11]) palms.push([STD.x + x, z, random('sdp' + x + z)]); // the approach road
for (let x = -84; x <= 84; x += 12) { if (Math.abs(x) > 14) palms.push([STD.x + x, STD.z - 70.5, random('sdn' + x)]); palms.push([STD.x + x, STD.z + 70.5, random('sds' + x)]); } // plaza edges
{
  // date palms: a slightly bent trunk with diamond bark scars, a crown of 11 arching fronds with leaflets (alpha
  // texture), a dark heart and, on some palms, hanging date clusters
  const barkTex = canvasTex(64, 128, (c) => { c.fillStyle = '#8a6a48'; c.fillRect(0, 0, 64, 128); c.strokeStyle = '#5e4630'; c.lineWidth = 3; for (let y = -16; y < 140; y += 14) { c.beginPath(); c.moveTo(0, y); c.lineTo(32, y + 8); c.lineTo(64, y); c.stroke(); } c.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 60; i++) c.fillRect((i * 37) % 64, (i * 53) % 128, 3, 2); }, true);
  barkTex.repeat.set(2, 4);
  const tg = new THREE.CylinderGeometry(0.17, 0.27, 6, 10, 14); tg.translate(0, 3, 0);
  { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const f = p.getY(i) / 6; p.setX(i, p.getX(i) + f * f * 0.55); } tg.computeVertexNormals(); }
  const frondTex = canvasTex(256, 64, (c) => {
    c.clearRect(0, 0, 256, 64);
    for (let x = 8; x < 250; x += 6) { const len = 26 * Math.sin(Math.PI * (x / 256)) + 4; c.strokeStyle = x % 12 ? '#4f8f2f' : '#3f7a28'; c.lineWidth = 3; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, 32); c.lineTo(x + 10, 32 + s * len); c.stroke(); } }
    c.strokeStyle = '#7a6a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 32); c.lineTo(256, 32); c.stroke();
  });
  const fg = new THREE.PlaneGeometry(3.3, 1.0, 14, 2); fg.translate(1.65, 0, 0); fg.rotateX(-Math.PI / 2);
  { const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 3.3; p.setY(i, p.getY(i) - x * x * 1.25 + Math.abs(p.getZ(i)) * 0.25); } fg.computeVertexNormals(); }
  const frondMat = new THREE.MeshLambertMaterial({map: frondTex, alphaTest: 0.45, side: THREE.DoubleSide});
  const trunks = instanced(tg, toon({map: barkTex}), palms.length), N = 11, fronds = instanced(fg, frondMat, palms.length * N);
  const heart = instanced(new THREE.SphereGeometry(0.32, 8, 6), tm('#3f6b2a'), palms.length);
  const dated = palms.filter((p, i) => random('dt' + i) < 0.4);
  const dates = instanced(new THREE.SphereGeometry(0.22, 8, 6), tm('#c2681f'), dated.length * 3);
  palms.forEach((p, i) => {
    const s = 0.8 + p[2] * 0.4, ry = random('pr' + i) * Math.PI * 2, top = [p[0] + Math.cos(-ry) * 0.55 * s, 6 * s, p[1] + Math.sin(-ry) * 0.55 * s];
    setI(trunks, i, [p[0], 0, p[1]], ry, [s, s, s]);
    setI(heart, i, top, 0, [s, s * 0.8, s]);
    for (let k = 0; k < N; k++) setI(fronds, i * N + k, top, (k / N) * Math.PI * 2 + p[2] * 3, [s, s, s], 0, k % 2 ? 0.25 : -0.12);
  });
  dated.forEach((p, j) => { const s = 0.8 + p[2] * 0.4, i = palms.indexOf(p), ry = random('pr' + i) * Math.PI * 2; for (let k = 0; k < 3; k++) { const a = k * 2.1 + p[2]; setI(dates, j * 3 + k, [p[0] + Math.cos(-ry) * 0.55 * s + Math.cos(a) * 0.35 * s, 5.55 * s, p[1] + Math.sin(-ry) * 0.55 * s + Math.sin(a) * 0.35 * s], a, [s, s * 1.4, s]); } });
  for (const m of [trunks, fronds, heart, dates]) city.add(m);
}
// named palms (plate next to the palm)
const palmSpots = [DHAHAB, FAHAD];
const fitFont = (text, max, maxW) => { const c = document.createElement('canvas').getContext('2d'); let sz = max; for (; sz > 30; sz -= 4) { c.font = `900 ${sz}px ${FONT}`; if (c.measureText(text).width * 1.08 <= maxW) break; } return sz; };
const palmHomes = data.palms.map((p, i) => {
  const [x, z] = palmSpots[i] ?? [DHAHAB[0] - 6 * i, DHAHAB[1] + 4];
  const g = new THREE.Group(); g.position.set(x + 2.2, 0, z - 1); city.add(g);
  box(0.15, 2, 0.15, '#6b4a2a', 0, 1, 0, g);
  const fs = fitFont(p.n, 84, 430); // the name shrinks until it fits the plate
  plane(2.6, 1.3, new THREE.MeshBasicMaterial({map: textBoard(512, 256, '#2f9e44', [{text: '🌴 نخلة', y: 72, color: '#ffe066', font: `900 54px ${FONT}`}, {text: p.n, y: 166, color: '#fff', font: `900 ${fs}px ${FONT}`}])}), 0, 2.35, 0.09, g, 0);
  return {...p, b: {x, z, w: 6, d: 6, f: 2.2}, kind: 'نخلة'};
});
// shops: glass, awnings, signs (word + follower names if any)
// followers who own a shop inside سوق الفهم: index = market shop (5 مطعم = تسالي محمد)
const MK_OWN = {5: (data.shops['مطاعم'] ?? [])[0]};
const MK_USED = new Set(Object.values(MK_OWN).filter(Boolean));
const mkTitle = (i, word) => MK_OWN[i]?.n ?? word;
// an open shopfront: dark frame, clear glass on both sides, the glass doors in the middle swung open, stone piers to the
// building's corners (the building's ground floor front is left open in buildGeo, the room behind is built further down)
const GLASS = new THREE.MeshPhongMaterial({color: '#cfe8ff', transparent: true, opacity: 0.22, shininess: 120, specular: '#ffffff', depthWrite: false});
const shopFront = (g, W, BW_, frame = '#2a2d34') => {
  const hw = W / 2, door = 1.3;
  box(W, 0.3, 0.14, frame, 0, 2.95, 0.08, g);
  for (const x of [-hw, -door, door, hw]) box(0.14, 2.8, 0.14, frame, x, 1.4, 0.08, g);
  for (const s2 of [-1, 1]) {
    box(hw - door, 0.35, 0.1, frame, s2 * (hw + door) / 2, 0.18, 0.08, g);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(hw - door - 0.14, 2.4, 0.04), GLASS); gl.position.set(s2 * (hw + door) / 2, 1.58, 0.08); g.add(gl);
    const dl = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.6, 0.04), GLASS); dl.position.set(s2 * (door - 0.08), 1.35, 0.68); dl.rotation.y = Math.PI / 2; g.add(dl); // door leaf swung open
    box(0.06, 2.6, 0.06, frame, s2 * (door - 0.08), 1.35, 1.28, g);
    if (BW_ / 2 > hw + 0.1) box(BW_ / 2 - hw, FH, 0.3, '#d8cbb0', s2 * (hw + (BW_ / 2 - hw) / 2), FH / 2, -0.1, g);
  }
};
SHOPS.forEach((sh) => {
  const g = new THREE.Group(); g.position.set(sh.x, 0, -8); city.add(g);
  shopFront(g, 15.6, 18);
  const owners = (data.shops[sh.key] ?? []).filter((o) => !MK_USED.has(o));
  const title = owners.length ? (/^(مطعم|مغسلة|بقالة|سوبر|غسال)/.test(owners[0].n) ? owners[0].n : `${sh.word} ${owners[0].n}`) : sh.word;
  const oh = owners.length ? owners[0].h : '';
  // cladding, lightbox sign, awning, glass stickers and sidewalk things are added by dressShop further down
  sh.g = g; sh.signMat = new THREE.MeshBasicMaterial({map: textBoard(1024, 256, sh.bg, oh ? [
    {text: title, y: 96, color: '#fff', font: `900 ${title.length > 12 ? 84 : 104}px ${FONT}`},
    {text: oh, y: 200, color: '#ffe066', font: `800 ${oh.length > 16 ? 50 : 60}px Arial, sans-serif`, dir: 'ltr'},
  ] : [{text: title, y: 132, color: '#fff', font: `900 ${title.length > 10 ? 110 : 150}px ${FONT}`}], '#f1f3f5')});
});
// repair workshop (محلات ثانية: the entry that starts with «ورشة») with a tow truck (سطحة) in front
const WS = {x: 38, bg: '#e8590c'};
const wsOwner = (data.shops['محلات ثانية'] ?? []).find((o) => o.n.startsWith('ورشة'));
if (wsOwner) {
  const g = new THREE.Group(); g.position.set(WS.x, 0, -8); city.add(g);
  const door = canvasTex(128, 128, (c) => { c.fillStyle = '#adb5bd'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#868e96'; for (let y = 0; y < 128; y += 12) c.fillRect(0, y, 128, 3); });
  for (const x of [-3.9, 3.9]) { const m = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.45, 0.45), toon({map: door})); m.position.set(x, 3.05, 0.2); g.add(m); } // doors rolled up: open
  for (const x of [-8.3, 8.3]) box(1.4, FH, 0.3, '#d8cbb0', x, FH / 2, -0.1, g);
  box(15.6, 0.25, 0.12, '#2a2d34', 0, 3.25, 0.1, g);
  box(0.5, 3.3, 0.2, '#2a2d34', 0, 1.65, 0.18, g);
  for (const x of [-7.2, 7.2]) box(0.3, 0.3, 4.2, '#fcc419', x, 0.15, 2.3, g); // yellow bollards marking the bay
  const t2 = `${wsOwner.n}`;
  box(10.4, 2.9, 0.16, '#ffffff', 0, 4.95, 0.25, g);
  plane(10.2, 2.7, new THREE.MeshBasicMaterial({map: textBoard(1024, 272, WS.bg, [
    {text: '🔧 ' + t2, y: 108, color: '#fff', font: `900 ${t2.length > 10 ? 104 : 128}px ${FONT}`},
    {text: wsOwner.h, y: 220, color: '#fff3bf', font: `700 52px Arial, sans-serif`, dir: 'ltr'},
  ])}), 0, 4.95, 0.34, g, 0);
  // سطحة: like the ones on Saudi roads: a white cab-over light truck (rounded nose, big windscreen, black grille), a long
  // steel deck with red side boards that say «سطحة», a headboard with the winch, amber beacons, dual rear wheels,
  // toolboxes, folded ramps and a broken-down car chained on the deck
  const t = new THREE.Group(); t.position.set(WS.x - 1, 0, -4.75); t.rotation.y = Math.PI; city.add(t);
  const {P, ext, paint, glass, head, tail, amber, black, dark, chrome} = VEH, B = new THREE.BoxGeometry(1, 1, 1), W = 2.0;
  const white = paint('#f6f7f4');
  P(B, black, [0.3, 0.82, 0], [7.4, 0.26, 0.95], null, t);                                                   // chassis rails
  P(ext([[2.45, 0.78], [4.22, 0.78], [4.3, 1.05], [4.27, 1.6], [4.16, 1.78], [3.95, 2.72], [3.78, 2.85], [2.45, 2.86]], W, 0.1), white, [0, 0, 0], null, null, t); // cab
  P(ext([[4.02, 1.86], [4.16, 1.82], [3.95, 2.7], [3.82, 2.74]], W - 0.12, 0.02), glass, [0.03, 0, 0], null, null, t); // windscreen band
  for (const s of [-1, 1]) {
    P(ext([[3.0, 1.75], [3.95, 1.75], [3.78, 2.62], [3.0, 2.62]], 0.03, 0.01), glass, [0, 0, s * (W / 2 + 0.005)], null, null, t); // door window
    P(B, dark, [2.95, 1.6, s * (W / 2 + 0.004)], [0.012, 1.4, 0.01], null, t);
    P(B, black, [4.32, 2.25, s * (W / 2 + 0.2)], [0.05, 0.42, 0.14], null, t); P(B, chrome, [4.2, 2.45, s * (W / 2 + 0.1)], [0.04, 0.03, 0.22], null, t); // big mirrors
    P(B, head, [4.29, 1.2, s * 0.72], [0.04, 0.18, 0.36], null, t); P(B, amber, [4.29, 1.0, s * 0.8], [0.04, 0.07, 0.2], null, t);
    P(B, tm('#2b2d31'), [3.9, 0.84, s * 1.0], [0.4, 0.5, 0.05], null, t);                                       // step
  }
  P(B, black, [4.3, 1.42, 0], [0.04, 0.32, 1.0], null, t);                                                      // grille
  for (let k = 0; k < 4; k++) P(B, dark, [4.32, 1.3 + k * 0.08, 0], [0.01, 0.02, 0.98], null, t);
  P(B, tm('#3a3d42'), [4.36, 0.86, 0], [0.12, 0.24, W + 0.1], null, t);                                          // bumper
  P(B, amber, [3.4, 2.95, 0], [0.32, 0.12, 1.5], null, t); for (const s of [-1, 1]) P(B, tm('#ff922b'), [3.4, 2.98, s * 0.85], [0.2, 0.16, 0.2], null, t); // light bar
  const word = (w, h, size) => new THREE.MeshBasicMaterial({map: textBoard(512, Math.round(512 * h / w), '#c92a2a', [{text: 'سطحة', y: Math.round(256 * h / w) + 6, color: '#ffffff', font: `900 ${size}px ${FONT}`}], '#ffffff'), transparent: false});
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.32), word(0.75, 0.32, 120)); m.position.set(3.45, 1.25, s * (W / 2 + 0.06)); m.rotation.y = s > 0 ? 0 : Math.PI; t.add(m); } // on the doors
  // the deck
  const bed = new THREE.Group(); bed.position.set(-0.85, 1.3, 0); t.add(bed);
  P(B, tm('#3a3d42'), [0, 0, 0], [5.7, 0.16, 2.3], null, bed);
  const deck = canvasTex(64, 64, (c) => { c.fillStyle = '#9aa0a7'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#80868d'; for (let x = 0; x < 64; x += 8) c.fillRect(x, 0, 2, 64); }, true); deck.repeat.set(7, 1);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.24), toon({map: deck})); m.rotation.x = -Math.PI / 2; m.position.y = 0.085; bed.add(m); }
  for (const s of [-1, 1]) {
    P(B, tm('#c92a2a'), [0, -0.12, s * 1.16], [5.7, 0.38, 0.05], null, bed);                                    // red side boards
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.34), word(1.5, 0.34, 150)); m.position.set(0.4, -0.12, s * 1.19); m.rotation.y = s > 0 ? 0 : Math.PI; bed.add(m);
    for (let k = 0; k < 5; k++) P(B, k % 2 ? tm('#ffd43b') : black, [-2.75, -0.12, s * (0.3 + k * 0.17)], [0.03, 0.36, 0.17], null, bed); // rear chevrons
  }
  P(B, tm('#3a3d42'), [2.8, 0.7, 0], [0.12, 1.3, 2.3], null, bed);                                              // headboard
  for (const z of [-0.85, -0.3, 0.3, 0.85]) P(B, black, [2.75, 0.7, z], [0.04, 1.25, 0.06], null, bed);
  { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.75, 16), black); w.rotation.x = Math.PI / 2; w.position.set(2.5, 0.3, 0); bed.add(w); P(B, chrome, [2.0, 0.2, 0], [1.0, 0.02, 0.02], null, bed); }
  for (const s of [-1, 1]) P(B, chrome, [-3.05, -0.32, s * 0.6], [0.55, 0.05, 0.45], [0, 0, 0.55], bed);         // ramps
  // toolboxes, wheels, mudflaps, tail lights
  for (const s of [-1, 1]) { P(B, chrome, [0.7, 0.9, s * 0.92], [1.2, 0.48, 0.4], null, t); P(B, black, [-2.35, 0.6, s * 1.02], [0.04, 0.5, 0.48], null, t); P(B, tail, [-3.6, 1.0, s * 0.92], [0.05, 0.14, 0.3], null, t); }
  for (const s of [-1, 1]) { VEH.wheel(t, 3.45, s * 0.92, 0.45, 0.3); VEH.wheel(t, -1.65, s * 0.86, 0.45, 0.28); VEH.wheel(t, -1.65, s * 1.17, 0.45, 0.28); }
  // the broken-down car on the deck, chained down
  const wreck = VEH.make.camry('#c3c7cc'); wreck.position.set(-0.55, 0.09, 0); bed.add(wreck);
  for (const x of [-1.9, 0.9]) for (const s of [-1, 1]) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 6), tm('#495057')); ch.position.set(x - 0.55, 0.3, s * 0.98); ch.rotation.x = s * 0.6; bed.add(ch); }
}
// lamps, signal, street sign
const PERCH = [], LAMPS = [], lampGlow = new THREE.MeshBasicMaterial({color: '#ced4da'}), LAMP_HEAD = new THREE.BoxGeometry(0.4, 0.1, 0.62);
for (const x of [-150, -134, -96, -80, -40, -24, 24, 40, 80, 96, 134, 150]) for (const z of [6.7, -6.7]) {
  if (x === -96 && z < 0) continue; // the games shop (GAME) is behind this spot
  const g = new THREE.Group(); g.position.set(x, 0, z); city.add(g);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 7.2, 8), tm('#495057')); p.position.y = 3.6; g.add(p);
  box(0.12, 0.12, 2, '#495057', 0, 7.1, -Math.sign(z), g); box(0.45, 0.18, 0.7, '#ced4da', 0, 7.0, -Math.sign(z) * 1.9, g);
  const hd = new THREE.Mesh(LAMP_HEAD, lampGlow); hd.position.set(0, 6.9, -Math.sign(z) * 1.9); g.add(hd); LAMPS.push([x, z - Math.sign(z) * 1.9]); PERCH.push({x, y: 7.16, z: z - Math.sign(z) * 1.1, sx: 0.05, sz: 0.55, yaw: Math.PI / 2});
}
const lights = []; // (the centre traffic light was replaced by the roundabout)
// roundabout in the centre with the city flag (شرحوت's profile picture)
const RB = 4.6;
let flagGeo = null;
let schoolTick = null; // the futsal match in the school yard (set by the school block)
// the back of a cloth shows its texture mirrored; give it its own mesh with a flipped copy so the writing reads right from both sides
const backTex = (t) => { const b = t.clone(); b.wrapS = THREE.RepeatWrapping; b.repeat.x = -1; b.offset.x = 1; b.needsUpdate = true; return b; };
const twoSided = (geo, Mat, opts, tex) => { const g = new THREE.Group();
  const f = new THREE.Mesh(geo, new Mat({...opts, map: tex ?? null, side: THREE.FrontSide})), k = new THREE.Mesh(geo, new Mat({...opts, map: tex ? backTex(tex) : null, side: THREE.BackSide}));
  f.castShadow = true; g.add(f, k); g.userData.set = (t) => { f.material.map = t; k.material.map = backTex(t); f.material.needsUpdate = k.material.needsUpdate = true; }; return g; };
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
  const img = new Image(); let flag; img.onload = () => { const c = tex.image.getContext('2d'), k = tex.image.width / 768; c.drawImage(img, 128 * k, 0, 512 * k, 512 * k); tex.needsUpdate = true; flag.userData.set(tex); }; img.src = './img/flag.jpg';
  flagGeo = new THREE.PlaneGeometry(6, 4, 32, 16); flagGeo.translate(3, 0, 0); flagGeo.userData.x = Float32Array.from(flagGeo.attributes.position.array);
  flag = twoSided(flagGeo, THREE.MeshLambertMaterial, {}, tex); flag.position.set(0.12, 11.6, 0); g.add(flag);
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
const natureFx = {mist: [], ripples: []};
{
  const EDGE = SPAN + 2, OUT = 300;
  // forest: pines + round trees, instanced (no shadows: cheap on phones)
  const pines = [], rounds = [];
  for (let n = 0; n < 5200 && pines.length + rounds.length < (PHONE ? 1400 : 2400); n++) {
    const x = (random('fx' + n) - 0.5) * 2 * OUT, z = (random('fz' + n) - 0.5) * 2 * OUT;
    const m = Math.max(Math.abs(x), Math.abs(z));
    if (m < EDGE || m > OUT) continue;
    if (Math.abs(x) < 40 && z < -176 && z > -200) continue; // clearing around the welcome sign posts
    if (x < -164 && x > -246 && z > -8 && z < 62) continue; // clearing for مزرعة أمين للدواجن (FARM, west of the main street's end)
    if (x > 163 && x < 234 && Math.abs(z) < 38) continue;   // محطة باصات شرحوت (Day 14, past the east end of the main street)
    if (x > -242 && x < -160 && z > -58 && z < 6) continue;  // محطة شرحوت (Day 15) + the road west to it
    if (Math.abs(x - STD.x) < 128 && z > 166 && z < STD.z + 82) continue; // ملعب مدينة شرحوت (Day 16) + its car parks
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
  // rocky mountains: each one its own displaced cone (ridges, gullies, a jagged top), coloured by height:
  // forest at the foot, brown/grey rock, then an uneven snowline
  const nz = (a, b, s) => Math.sin(a * 1.7 + s) * Math.cos(b * 2.3 + s * 1.3) + 0.5 * Math.sin(a * 3.1 + b * 2.7 + s * 2.1) + 0.25 * Math.sin(a * 6.3 - b * 5.1 + s * 3.7);
  const C3 = (h) => new THREE.Color(h);
  const ROCK = [C3('#7d6650'), C3('#8c7a66'), C3('#6f6257'), C3('#9a8b78')], MOSS = C3('#3f6b38'), MOSS2 = C3('#557a3c'), SNOW = C3('#f7f9fc'), SNOW2 = C3('#dfe7ef');
  const mtnMat = new THREE.MeshLambertMaterial({vertexColors: true});
  const mountain = (x, z, h, w, seed) => {
    const geo = new THREE.CylinderGeometry(w * 0.01, w, h, 48, 20, true); geo.translate(0, h / 2, 0); // (ConeGeometry here drops every other triangle)
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i), f = vy / h, th = Math.atan2(vz, vx);
      // smooth, low-frequency shapes: a few big ridges and gullies, a slightly uneven skyline
      const n = 0.6 * Math.sin(th * 2 + seed) * Math.cos(f * 2.2 + seed * 0.7) + 0.4 * Math.sin(th * 3 + f * 1.5 + seed * 1.9);
      const ridge = Math.pow(Math.abs(Math.sin(th * 2.5 + seed)), 2);
      const k = 1 + 0.18 * n * (1 - f * 0.3) - 0.1 * ridge * (1 - f);
      pos.setXYZ(i, vx * k, vy + h * 0.05 * Math.sin(th * 2 + seed * 3) * f, vz * k);
      const snowLine = 0.62 + 0.08 * nz(th * 4, 1, seed + 9), grass = 0.14 + 0.04 * nz(th * 6, 0, seed + 2);
      const rock = ROCK[0].clone().lerp(ROCK[2], Math.min(1, Math.max(0, (n + 1.2) / 2.4))).lerp(C3('#5f544a'), ridge * 0.2);
      let c;
      if (f > snowLine + 0.04) c = SNOW.clone();
      else if (f > snowLine - 0.04) c = rock.clone().lerp(SNOW2, (f - snowLine + 0.04) / 0.08);       // soft snow edge
      else if (f < grass) c = MOSS.clone().lerp(rock, f / grass * 0.6);
      else c = rock;
      col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mtnMat); m.position.set(x, -3, z); m.rotation.y = seed * 2; m.frustumCulled = false; city.add(m);
  };
  for (let k = 0; k < 46; k++) {
    const a = (k / 46) * Math.PI * 2 + random('ma' + k) * 0.1, r0 = 360 + random('mr' + k) * 90;
    const r = -Math.cos(a) > 0.55 ? r0 + 120 : r0; // pushed back behind the stadium (Day 16)
    const x = Math.sin(a) * r, z = -Math.cos(a) * r;
    if (Math.abs(x) < 40 && z < 0) continue; // gap for the waterfall (straight behind the sign)
    mountain(x, z, 70 + random('mh' + k) * 90, 70 + random('mw' + k) * 50, random('mc' + k) * 10);
  }
  mountain(-62, -415, 150, 70, 3.3); mountain(62, -415, 140, 70, 7.7); // the two that hold the waterfall
  // the waterfall: a rough rock cliff, water that arcs off the lip in two scrolling layers, mist, foam and ripples
  const W = 26, TOP = 96, ZC = -392;
  {
    const geo = new THREE.BoxGeometry(64, TOP, 30, 20, 28, 6); geo.translate(0, TOP / 2 - 2, ZC - 18);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i), f = (vy + 2) / TOP;
      const n = nz(vx * 0.15, vy * 0.08, 4.2), front = vz > ZC - 4;
      if (Math.abs(vx) > 14 || !front) pos.setXYZ(i, vx + n * 1.5, vy, vz + n * 2.2 * (front ? 1 : 0.5));
      const c = f > 0.96 ? SNOW.clone() : ROCK[0].clone().lerp(ROCK[2], Math.min(1, Math.max(0, (n + 1.2) / 2.4))).lerp(MOSS2, n > 1.1 ? 0.6 : 0);
      col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    city.add(new THREE.Mesh(geo, mtnMat));
  }
  for (const [x, z, r] of [[-26, ZC - 1, 7], [-15, ZC + 2, 5], [17, ZC + 1, 6], [28, ZC - 1, 8], [-34, ZC + 30, 6], [36, ZC + 28, 5], [-10, ZC + 46, 3], [14, ZC + 47, 4]]) {
    const g = new THREE.DodecahedronGeometry(r, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + 0.18 * nz(p.getX(i), p.getY(i), x); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({color: '#7b746b', flatShading: true})); m.position.set(x, r * 0.25, z); city.add(m);
  }
  // the water slides over the lip, curls down in a free-fall curve (out ∝ √drop), widens as it falls and sinks into
  // the lake; soft streaks scroll at three speeds, the sides fade out, a white crest rolls over the lip
  const streakTex = (seed, n, op) => canvasTex(128, 512, (c) => {
    c.clearRect(0, 0, 128, 512); const bg = c.createLinearGradient(0, 0, 128, 0);
    bg.addColorStop(0, 'rgba(150,205,240,0.5)'); bg.addColorStop(0.5, 'rgba(185,225,250,0.62)'); bg.addColorStop(1, 'rgba(150,205,240,0.5)'); c.fillStyle = bg; c.fillRect(0, 0, 128, 512);
    c.filter = 'blur(1.6px)';
    for (let i = 0; i < n; i++) { const x = random(seed + 'x' + i) * 128, y = random(seed + 'y' + i) * 512, h = 60 + random(seed + 'h' + i) * 180, w = 1.5 + random(seed + 'w' + i) * 5;
      for (const yy of [y, y - 512]) { const g = c.createLinearGradient(0, yy, 0, yy + h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${op * (0.4 + random(seed + 'o' + i) * 0.6)})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - w / 2, yy, w, h); } }
  }, true);
  const LIP = TOP - 2, FACE = ZC - 3, FOUT = 7.5;
  const curve = (s) => { // s: 0 on top of the cliff → 1 in the lake; returns [y, z, width]
    if (s < 0.05) { const q = s / 0.05; return [LIP + 0.5 - q * 0.5, FACE - 5 + q * 5, W * 0.78]; }
    const q = (s - 0.05) / 0.95, drop = q * LIP; return [LIP - drop, FACE + FOUT * Math.sqrt(q) + 0.6 * Math.sin(q * Math.PI), W * (0.8 + 0.32 * q)];
  };
  const ribbon = (off, rep, op, tex) => {
    const NS = 70, NX = 14, pos = [], uv = [], col = [], idx = [];
    for (let j = 0; j <= NS; j++) { const s = j / NS, [y, z, w] = curve(s), ww = w - off * 2;
      for (let i = 0; i <= NX; i++) { const u = i / NX, x = (u - 0.5) * ww + Math.sin(s * 9 + u * 5 + off) * 0.25, edge = Math.min(1, Math.min(u, 1 - u) * 7);
        pos.push(x, y, z + off * 0.35 + Math.sin(u * Math.PI * 3 + s * 4) * 0.15); uv.push(u * rep, (1 - s) * 2); col.push(1, 1, 1, edge * (s > 0.93 ? (1 - s) / 0.07 * 0.7 + 0.3 : 1)); } }
    for (let j = 0; j < NS; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({map: tex, transparent: true, opacity: op, vertexColors: true, depthWrite: false, side: THREE.DoubleSide})); m.renderOrder = 2; city.add(m); natureFx.water.push(m.material);
    return tex;
  };
  natureFx.water = [];
  const fA = ribbon(0, 2, 0.95, streakTex('fa', 70, 0.9)), fB = ribbon(1.2, 3, 0.6, streakTex('fb', 50, 1)), fC = ribbon(2.2, 1.5, 0.45, streakTex('fc', 30, 1));
  // white crest where the water rolls over the lip
  { const crest = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, W * 0.74, 6, 12).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({color: '#f4fbff', transparent: true, opacity: 0.85})); crest.position.set(0, LIP + 0.2, FACE + 0.2); crest.scale.set(1, 0.7, 1); city.add(crest); natureFx.water.push(crest.material); }
  fallTex = {offset: {set y(v) { fA.offset.y = v; fB.offset.y = (v * 1.45) % 1; fC.offset.y = (v * 0.8 + 0.3) % 1; }}};
  // lake: deep blue towards the edges, white water under the fall
  const lakeTex = canvasTex(256, 256, (c) => { const g = c.createRadialGradient(128, 30, 10, 128, 128, 140); g.addColorStop(0, '#e7f5ff'); g.addColorStop(0.25, '#74c0fc'); g.addColorStop(0.7, '#2f86c8'); g.addColorStop(1, '#1d5f8f'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
  const lake = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshBasicMaterial({map: lakeTex}));
  lake.rotation.x = -Math.PI / 2; lake.scale.set(1.25, 1, 1); lake.position.set(0, 0.06, ZC + 22); city.add(lake);
  const puff = canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  for (let k = 0; k < 28; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: puff, transparent: true, depthWrite: false})); sp.userData = {x: (random('mx' + k) - 0.5) * (W + 6), z: ZC + 3 + random('mz' + k) * 8, k: random('mk' + k)}; city.add(sp); natureFx.mist.push(sp); }
  for (let k = 0; k < 4; k++) { const rg = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 40), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, depthWrite: false})); rg.rotation.x = -Math.PI / 2; rg.position.set(0, 0.09, ZC + 8); rg.userData = {k: k / 4}; city.add(rg); natureFx.ripples.push(rg); }
}
const streetName = data.streets[0] ? `شارع ${data.streets[0]}` : 'شارع ؟؟؟';
{
  const g = new THREE.Group(); g.position.set(6.5, 0, -7.5); city.add(g);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.6, 8), tm('#495057')); p.position.y = 1.8; g.add(p);
  box(2.5, 0.85, 0.08, '#ffffff', 0, 3.6, 0, g);
  plane(2.4, 0.75, new THREE.MeshBasicMaterial({map: textBoard(512, 160, '#1c5fb8', [{text: streetName, y: 84, color: '#fff', font: `900 ${streetName.length > 10 ? 60 : 78}px ${FONT}`}])}), 0, 3.6, 0.06, g, 0);
}
// ---------- townsfolk: men in thobe + shemagh / ghutra / taqiyah / bare head, men in suits, women in abayas,
// boys in thobes and girls in dresses; faces (eyes, brows, nose, mouth, some beards) and arms with hands that swing ----------
const PEOPLE = (() => {
  // realistic proportions (≈7.5 heads tall), lathe-turned bodies with shoulders and a waist, two-part arms with hands
  // and thumbs, sandals under the hem, faces with ears, nose, eye whites + irises, lips; draped ghutra/shemagh with a
  // double agal; abaya + niqab; suits with lapels and trousers; children with bigger heads.
  const SKIN = ['#d9a77a', '#c68e5f', '#e2b48c', '#b07a4f', '#cf9d73'];
  const checker = (a, b) => { const t = canvasTex(32, 32, (c) => { c.fillStyle = b; c.fillRect(0, 0, 32, 32); c.fillStyle = a; for (let y = 0; y < 32; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < 32; x += 8) c.fillRect(x, y, 4, 4); }, true); t.repeat.set(4, 4); return toon({map: t}); };
  const M = {shemagh: checker('#c92a2a', '#f8f9fa'), ghutra: tm('#fbfbfb'), black: tm('#17171b'), hair: tm('#1e1612'), iris: tm('#2b1d14'), sclera: tm('#fbfbf8'), lip: tm('#a5524a'), white: tm('#f8f9fa'), agal: tm('#0f0f10'), sandal: tm('#5c3d22'), shoe: tm('#1b1b1f')};
  const part = (geo, mat, p, s = [1, 1, 1], r = [0, 0, 0], parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); m.castShadow = true; parent.add(m); return m; };
  const lathe = (pts, seg = 18, p0 = 0, pl = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, p0, pl);
  const dbl = (m) => { const c = m.clone(); c.side = THREE.DoubleSide; return c; };
  const G = {
    sph: new THREE.SphereGeometry(1, 16, 12), cap: new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), box: new THREE.BoxGeometry(1, 1, 1),
    limb: new THREE.CylinderGeometry(1, 0.85, 1, 10), cone: new THREE.ConeGeometry(1, 1, 10), ring: new THREE.TorusGeometry(1, 0.13, 6, 20),
    beard: new THREE.SphereGeometry(1, 16, 10, -Math.PI * 0.05, Math.PI * 1.1, Math.PI * 0.55, Math.PI * 0.4), // lower front of the face
    thobe: lathe([[0.001, 0.0], [0.25, 0.02], [0.255, 0.3], [0.235, 0.65], [0.205, 0.95], [0.21, 1.12], [0.235, 1.28], [0.225, 1.38], [0.14, 1.44], [0.06, 1.47], [0.001, 1.47]]),
    abaya: lathe([[0.001, 0.0], [0.3, 0.02], [0.29, 0.35], [0.25, 0.75], [0.21, 1.0], [0.215, 1.15], [0.23, 1.28], [0.22, 1.38], [0.13, 1.44], [0.06, 1.47], [0.001, 1.47]]),
    jacket: lathe([[0.001, 0.8], [0.2, 0.8], [0.205, 0.95], [0.2, 1.1], [0.23, 1.27], [0.225, 1.38], [0.14, 1.44], [0.06, 1.46], [0.001, 1.46]]),
    dress: lathe([[0.001, 0.3], [0.3, 0.3], [0.27, 0.55], [0.2, 0.85], [0.17, 1.0], [0.18, 1.12], [0.2, 1.24], [0.19, 1.33], [0.11, 1.38], [0.05, 1.4], [0.001, 1.4]]),
    drape: lathe([[0.25, 0.0], [0.21, 0.12], [0.16, 0.3], [0.135, 0.42], [0.06, 0.47]], 16, 0.9, Math.PI * 2 - 1.8), // open at the front
    coat: lathe([[0.001, 0.42], [0.262, 0.42], [0.245, 0.62], [0.212, 0.95], [0.215, 1.12], [0.24, 1.28], [0.23, 1.38], [0.145, 1.44], [0.06, 1.47], [0.001, 1.47]]), // knee-length lab coat
    gown: lathe([[0.001, 0.5], [0.27, 0.5], [0.25, 0.75], [0.215, 1.0], [0.215, 1.15], [0.235, 1.28], [0.225, 1.38], [0.14, 1.44], [0.06, 1.47], [0.001, 1.47]]),
  };
  const MED = ['doctor', 'nurse', 'surgeon', 'patient'];
  const hand = (parent, skin, y) => { const h = new THREE.Group(); h.position.y = y; parent.add(h); part(G.sph, skin, [0, -0.05, 0.005], [0.038, 0.07, 0.022], [0, 0, 0], h); part(G.sph, skin, [0.03, -0.03, 0.015], [0.014, 0.03, 0.014], [0, 0, 0.5], h); return h; };
  return (kind, seed) => {
    const g = new THREE.Group(), r = (k) => random('pp' + seed + k);
    const sport = kind.startsWith('sport') || kind.startsWith('pro') || kind.startsWith('gk') || kind === 'ref'; // football kit: sport1/2 = school teams (kids); pro1 = شرحوت (orange), pro2 = visitors (blue), ref = referee (Day 16)
    const kid = kind === 'boy' || kind === 'girl' || kind.startsWith('sport');
    const skin = tm(SKIN[Math.floor(r('s') * SKIN.length)]);
    const robe = kind === 'sport1' ? tm('#2b8a3e') : kind === 'sport2' || kind === 'pro2' ? tm('#1971c2') : kind === 'pro1' ? tm('#f39a2b') : kind === 'gk1' ? tm('#2f9e44') : kind === 'gk2' ? tm('#fab005') : kind === 'ref' ? tm('#17171b') : kind === 'abaya' ? M.black : kind === 'cd' ? tm('#22325a') : kind === 'fuel' ? tm('#1f3b63') : kind === 'police' || kind === 'traffic' ? tm('#b9a37b') : kind === 'suit' ? tm(['#2A2D34', '#343a40', '#1c3d5a', '#3b3b3b'][Math.floor(r('su') * 4)]) : kind === 'girl' ? tm(['#e64980', '#f783ac', '#7048e8', '#ffd43b', '#4dabf7'][Math.floor(r('dr') * 5)]) : kind === 'doctor' ? tm('#fbfbfb') : kind === 'nurse' ? tm(['#1f4e79', '#2c7a7b', '#3b5bdb'][Math.floor(r('nu') * 3)]) : kind === 'surgeon' ? tm('#2f8f7a') : kind === 'patient' ? tm('#a5c8e4') : tm(['#f8f9fa', '#f3f3ef', '#eef2f6', '#e9e4da'][Math.floor(r('th') * 4)]);
    const legs = [], arms = [];
    const body = new THREE.Group(); g.add(body);
    // body
    if (kind === 'cd' || kind === 'fuel') { // civil-defence firefighter: navy coverall, lime + silver reflective bands, boots (fuel attendant: same coverall in station blue with orange bands)
      const LIME = tm(kind === 'fuel' ? '#f39a2b' : '#d8f5a2'), SIL = tm('#dee2e6');
      part(G.jacket, robe, [0, 0, 0], [1, 1, 0.74], [0, 0, 0], body);
      part(G.limb, robe, [0, 0.83, 0], [0.205, 0.12, 0.152], [0, 0, 0], body);
      part(G.limb, LIME, [0, 1.0, 0], [0.208, 0.05, 0.156], [0, 0, 0], body); part(G.limb, SIL, [0, 1.06, 0], [0.21, 0.025, 0.157], [0, 0, 0], body);
      part(G.limb, LIME, [0, 1.2, 0], [0.222, 0.05, 0.166], [0, 0, 0], body);
      part(G.box, tm('#1b1b1f'), [0, 0.86, 0], [0.42, 0.05, 0.31], [0, 0, 0], body); // belt
      for (const s of [-1, 1]) { const hip = new THREE.Group(); hip.position.set(s * 0.09, 0.84, 0); g.add(hip); part(G.limb, robe, [0, -0.4, 0], [0.078, 0.8, 0.078], [0, 0, 0], hip); part(G.limb, LIME, [0, -0.6, 0], [0.074, 0.05, 0.074], [0, 0, 0], hip); part(G.limb, M.shoe, [0, -0.73, 0.01], [0.072, 0.16, 0.08], [0, 0, 0], hip); part(G.box, M.shoe, [0, -0.81, 0.05], [0.1, 0.06, 0.24], [0, 0, 0], hip); legs.push(hip); }
    } else if (kind === 'police' || kind === 'traffic') { // Day 13: khaki shirt + trousers, duty belt (radio, holster, cuffs), badge, epaulettes, boots
      part(G.jacket, robe, [0, 0, 0], [1, 1, 0.74], [0, 0, 0], body);
      part(G.limb, robe, [0, 0.83, 0], [0.205, 0.12, 0.152], [0, 0, 0], body);
      for (const s of [-1, 1]) part(G.box, tm('#a48e66'), [s * 0.09, 1.25, 0.163], [0.085, 0.075, 0.01], [0, 0, 0], body); // chest pockets
      part(G.box, tm('#a48e66'), [0, 1.2, 0.165], [0.014, 0.34, 0.006], [0, 0, 0], body); // placket
      const belt = tm('#15171b');
      part(G.box, belt, [0, 0.87, 0], [0.43, 0.07, 0.32], [0, 0, 0], body);
      part(G.box, tm('#c9a227'), [0, 0.87, 0.162], [0.06, 0.045, 0.006], [0, 0, 0], body); // buckle
      part(G.box, belt, [-0.2, 0.8, 0.06], [0.07, 0.15, 0.09], [0, 0, 0], body); // holster
      part(G.box, tm('#22252b'), [0.17, 0.9, 0.12], [0.05, 0.12, 0.035], [0, 0, 0], body); // radio
      part(G.limb, tm('#22252b'), [0.17, 1.0, 0.12], [0.006, 0.08, 0.006], [0, 0, 0], body); // antenna
      part(G.box, tm('#adb5bd'), [0.06, 0.84, -0.16], [0.1, 0.05, 0.02], [0, 0, 0], body); // handcuffs
      part(G.box, tm('#d4af37'), [-0.1, 1.31, 0.172], [0.045, 0.055, 0.008], [0, 0, 0], body); // badge
      part(G.box, tm('#1f6f43'), [0.1, 1.33, 0.17], [0.08, 0.02, 0.006], [0, 0, 0], body); // name tag
      for (const s of [-1, 1]) { part(G.box, tm('#1f6f43'), [s * 0.2, 1.405, 0], [0.09, 0.014, 0.11], [0, 0, 0], body); part(G.box, tm('#d4af37'), [s * 0.2, 1.413, 0.02], [0.025, 0.006, 0.025], [0, 0, 0], body); } // epaulettes + stars
      if (kind === 'traffic') { // white hi-vis vest with yellow + silver bands
        part(G.jacket, tm('#f8f9fa'), [0, 0.12, 0], [1.08, 0.9, 0.8], [0, 0, 0], body);
        for (const y of [1.08, 1.2]) part(G.limb, tm('#e8f53a'), [0, y, 0], [0.228, 0.03, 0.17], [0, 0, 0], body);
        for (const y of [1.11, 1.23]) part(G.limb, tm('#dee2e6'), [0, y, 0], [0.229, 0.012, 0.171], [0, 0, 0], body);
      }
      for (const s of [-1, 1]) { const hip = new THREE.Group(); hip.position.set(s * 0.09, 0.84, 0); g.add(hip); part(G.limb, robe, [0, -0.4, 0], [0.074, 0.8, 0.074], [0, 0, 0], hip); part(G.limb, M.shoe, [0, -0.74, 0.01], [0.07, 0.13, 0.078], [0, 0, 0], hip); part(G.box, M.shoe, [0, -0.81, 0.05], [0.1, 0.06, 0.25], [0, 0, 0], hip); legs.push(hip); }
    } else if (kind === 'suit') {
      part(G.jacket, robe, [0, 0, 0], [1, 1, 0.72], [0, 0, 0], body);
      part(G.box, M.white, [0, 1.3, 0.155], [0.1, 0.24, 0.01], [0, 0, 0], body);
      part(G.box, tm(['#c92a2a', '#1864ab', '#5c3d1e'][Math.floor(r('tie') * 3)]), [0, 1.26, 0.163], [0.035, 0.22, 0.008], [0, 0, 0], body);
      for (const s of [-1, 1]) part(G.box, robe, [s * 0.07, 1.27, 0.16], [0.07, 0.28, 0.012], [0, 0, s * -0.32], body); // lapels
      for (let i = 0; i < 2; i++) part(G.sph, M.black, [0, 1.05 + i * 0.1, 0.152], [0.01, 0.01, 0.006], [0, 0, 0], body);
      for (const s of [-1, 1]) { const hip = new THREE.Group(); hip.position.set(s * 0.09, 0.84, 0); g.add(hip); part(G.limb, robe, [0, -0.4, 0], [0.072, 0.8, 0.072], [0, 0, 0], hip); part(G.box, M.shoe, [0, -0.81, 0.04], [0.095, 0.06, 0.24], [0, 0, 0], hip); legs.push(hip); }
    } else if (MED.includes(kind)) { // hospital staff + patients
      const pants = kind === 'doctor' ? tm('#2b2d33') : kind === 'patient' ? skin : robe, shoe = kind === 'doctor' ? M.shoe : kind === 'patient' ? tm('#dee2e6') : M.white;
      if (kind === 'doctor') {
        part(G.coat, robe, [0, 0, 0], [1, 1, 0.74], [0, 0, 0], body);
        part(G.box, tm('#a5c8e4'), [0, 1.33, 0.155], [0.1, 0.2, 0.01], [0, 0, 0], body); part(G.box, tm('#1c3d5a'), [0, 1.29, 0.162], [0.032, 0.2, 0.008], [0, 0, 0], body); // shirt + tie
        for (const sd2 of [-1, 1]) part(G.box, robe, [sd2 * 0.075, 1.29, 0.163], [0.075, 0.3, 0.012], [0, 0, sd2 * -0.3], body); // lapels
        part(G.box, tm('#e9ecef'), [-0.12, 1.2, 0.16], [0.09, 0.1, 0.01], [0, 0, 0], body); for (const [px, c] of [[-0.14, '#1c7ed6'], [-0.12, '#212529']]) part(G.limb, tm(c), [px, 1.26, 0.163], [0.008, 0.08, 0.008], [0, 0, 0], body); // pocket + pens
        part(G.box, tm('#1864ab'), [0.12, 1.24, 0.163], [0.07, 0.045, 0.006], [0, 0, 0], body); // name badge
        const st = tm('#212529'); part(G.ring, st, [0, 1.42, 0.02], [0.13, 0.13, 0.11], [Math.PI / 2 - 0.25, 0, 0], body); for (const sd2 of [-1, 1]) part(G.limb, st, [sd2 * 0.06, 1.28, 0.15], [0.01, 0.26, 0.01], [0, 0, sd2 * 0.12], body);
        part(G.limb, tm('#adb5bd'), [0.05, 1.14, 0.155], [0.028, 0.012, 0.028], [Math.PI / 2, 0, 0], body); // chest piece
      } else if (kind === 'patient') {
        part(G.gown, robe, [0, 0, 0], [1, 1, 0.76], [0, 0, 0], body);
        part(G.box, tm('#e9ecef'), [-0.17, 1.0, 0.05], [0.02, 0.025, 0.06], [0, 0, 0], body); // wristband side
      } else { // nurse / surgeon scrubs: V-neck top, pocket, trousers
        part(G.jacket, robe, [0, 0, 0], [1, 1, 0.72], [0, 0, 0], body);
        part(G.box, skin, [0, 1.385, 0.15], [0.07, 0.06, 0.01], [0, 0, Math.PI / 4], body);
        part(G.box, robe, [0.1, 1.1, 0.155], [0.1, 0.09, 0.01], [0, 0, 0], body);
        if (kind === 'nurse') { part(G.limb, tm('#868e96'), [0.1, 1.17, 0.158], [0.006, 0.07, 0.006], [0, 0, 0], body); part(G.box, tm('#f8f9fa'), [-0.1, 1.25, 0.158], [0.06, 0.04, 0.006], [0, 0, 0], body); }
      }
      for (const sd2 of [-1, 1]) { const hip = new THREE.Group(); hip.position.set(sd2 * 0.09, 0.84, 0); g.add(hip);
        part(G.limb, pants, [0, -0.4, 0], [kind === 'patient' ? 0.05 : 0.074, 0.8, kind === 'patient' ? 0.05 : 0.074], [0, 0, 0], hip);
        part(G.box, shoe, [0, -0.81, 0.04], [0.095, 0.07, 0.24], [0, 0, 0], hip); legs.push(hip); }
    } else if (sport) { // jersey with a white collar + back number, shorts, white socks, trainers
      const JER = tm(kind === 'sport1' ? '#2b8a3e' : kind === 'pro1' ? '#f39a2b' : kind === 'gk1' ? '#2f9e44' : kind === 'gk2' ? '#fab005' : kind === 'ref' ? '#17171b' : '#1971c2'), SH = tm(kind === 'sport1' || kind === 'pro1' ? '#f8f9fa' : kind === 'ref' || kind.startsWith('gk') ? '#17171b' : '#0b2e59'), SOCK = tm(kind === 'ref' ? '#17171b' : kind === 'gk1' ? '#2f9e44' : kind === 'gk2' ? '#fab005' : '#f8f9fa');
      part(G.jacket, robe, [0, 0, 0], [1, 1, 0.72], [0, 0, 0], body);
      part(G.limb, JER, [0, 0.83, 0], [0.205, 0.08, 0.15], [0, 0, 0], body); // hem tucked over the shorts
      part(G.ring, M.white, [0, 1.44, 0.01], [0.085, 0.085, 0.07], [Math.PI / 2, 0, 0], body); // collar
      for (const [px, w] of [[-0.045, 0.05], [0.045, 0.05]]) part(G.box, M.white, [px, 1.15, -0.152], [w, 0.16, 0.006], [0, 0, 0], body); // back number
      part(G.box, M.white, [0.07, 1.3, 0.152], [0.05, 0.05, 0.006], [0, 0, 0], body); // badge
      part(G.limb, SH, [0, 0.72, 0], [0.19, 0.2, 0.14], [0, 0, 0], body); // shorts
      for (const sd2 of [-1, 1]) { const hip = new THREE.Group(); hip.position.set(sd2 * 0.085, 0.8, 0); g.add(hip);
        part(G.limb, SH, [0, -0.08, 0], [0.085, 0.18, 0.085], [0, 0, 0], hip); // shorts leg
        part(G.limb, skin, [0, -0.3, 0], [0.058, 0.3, 0.058], [0, 0, 0], hip); // knee
        part(G.limb, SOCK, [0, -0.6, 0], [0.056, 0.32, 0.056], [0, 0, 0], hip); part(G.limb, JER, [0, -0.46, 0], [0.058, 0.04, 0.058], [0, 0, 0], hip); // socks with a team band
        part(G.box, tm('#212529'), [0, -0.77, 0.04], [0.095, 0.07, 0.23], [0, 0, 0], hip); part(G.box, M.white, [0, -0.8, 0.04], [0.098, 0.02, 0.232], [0, 0, 0], hip); // trainers with white soles
        legs.push(hip); }
    } else if (kind === 'girl') {
      part(G.dress, robe, [0, 0, 0], [1, 1, 0.78], [0, 0, 0], body);
      part(G.box, M.white, [0, 1.36, 0.08], [0.09, 0.03, 0.02], [0, 0, 0], body); // collar
      for (const s of [-1, 1]) { const hip = new THREE.Group(); hip.position.set(s * 0.07, 0.62, 0); g.add(hip); part(G.limb, skin, [0, -0.29, 0], [0.042, 0.58, 0.042], [0, 0, 0], hip); part(G.box, tm('#f783ac'), [0, -0.6, 0.03], [0.07, 0.05, 0.14], [0, 0, 0], hip); legs.push(hip); }
    } else {
      part(kind === 'abaya' ? G.abaya : G.thobe, robe, [0, 0, 0], [1, 1, 0.74], [0, 0, 0], body);
      if (kind !== 'abaya') { part(G.box, robe, [0, 1.43, 0.06], [0.1, 0.05, 0.05], [0, 0, 0], body); part(G.box, tm('#d9d9d4'), [0, 1.25, 0.165], [0.012, 0.3, 0.004], [0, 0, 0], body); for (let i = 0; i < 3; i++) part(G.sph, tm('#c8c8c2'), [0, 1.36 - i * 0.07, 0.168], [0.009, 0.009, 0.005], [0, 0, 0], body); }
      for (const s of [-1, 1]) { const hip = new THREE.Group(); hip.position.set(s * 0.085, 0.75, 0); g.add(hip); part(G.box, kind === 'abaya' ? M.shoe : M.sandal, [0, -0.735, 0.06], [0.09, 0.03, 0.24], [0, 0, 0], hip); if (kind !== 'abaya') part(G.sph, skin, [0, -0.71, 0.13], [0.04, 0.025, 0.04], [0, 0, 0], hip); legs.push(hip); }
    }
    // neck
    part(new THREE.CylinderGeometry(0.048, 0.055, 0.12, 12), skin, [0, kind === 'girl' ? 1.42 : 1.5, 0.005], [1, 1, 1], [0, 0, 0], g);
    // arms: upper arm + forearm (slightly bent) + hand with thumb
    const sleeve = robe;
    for (const s of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(s * (kind === 'girl' ? 0.19 : 0.235), kind === 'girl' ? 1.3 : 1.37, 0); g.add(sh);
      part(G.sph, sleeve, [-s * 0.012, -0.01, 0], [0.05, 0.048, 0.052], [0, 0, 0], sh);
      part(G.limb, sleeve, [0, -0.15, 0], [0.05, 0.3, 0.05], [0, 0, 0], sh);
      const el = new THREE.Group(); el.position.y = -0.3; el.rotation.x = -0.18; sh.add(el);
      part(G.limb, ['nurse', 'surgeon', 'patient'].includes(kind) || sport ? skin : sleeve, [0, -0.13, 0], [0.045, 0.27, 0.045], [0, 0, 0], el); // scrubs + gowns: short sleeves
      if (['nurse', 'surgeon', 'patient'].includes(kind) || sport) part(G.limb, sleeve, [0, 0.0, 0], [0.051, 0.06, 0.051], [0, 0, 0], el);
      if (kind === 'thobe' || kind === 'shemagh' || kind === 'ghutra' || kind === 'taqiyah' || kind === 'boy') part(G.limb, M.white, [0, -0.255, 0], [0.047, 0.03, 0.047], [0, 0, 0], el); // cuff
      if (kind === 'cd' || kind === 'fuel') part(G.limb, tm(kind === 'fuel' ? '#f39a2b' : '#d8f5a2'), [0, -0.18, 0], [0.05, 0.035, 0.05], [0, 0, 0], el);
      hand(el, kind === 'surgeon' ? tm('#74c0fc') : skin, -0.27).scale.x = s; // surgeons: blue gloves
      sh.rotation.z = s * 0.06; arms.push(sh);
    }
    // head (the face looks along +z)
    const hy = kind === 'girl' ? 1.55 : 1.63, head = new THREE.Group(); head.position.y = hy; g.add(head);
    part(G.sph, skin, [0, 0, 0], [0.1, 0.122, 0.112], [0, 0, 0], head);
    part(G.sph, skin, [0, -0.06, 0.035], [0.075, 0.06, 0.075], [0, 0, 0], head); // jaw + chin
    for (const s of [-1, 1]) {
      part(G.sph, skin, [s * 0.1, 0.0, -0.005], [0.016, 0.03, 0.012], [0, 0, 0], head);                            // ears
      part(G.sph, M.sclera, [s * 0.038, 0.018, 0.097], [0.02, 0.012, 0.008], [0, 0, 0], head);                    // eye white
      part(G.sph, M.iris, [s * 0.038, 0.018, 0.103], [0.009, 0.01, 0.004], [0, 0, 0], head);                      // iris
      part(G.box, M.hair, [s * 0.04, 0.045, 0.1], [0.042, 0.009, 0.008], [0, 0, s * -0.1], head);              // brows
    }
    const covered = kind === 'abaya';
    if (!covered) {
      part(G.cone, skin, [0, -0.008, 0.115], [0.017, 0.045, 0.018], [-0.25, 0, 0], head);                        // nose
      part(G.sph, M.lip, [0, -0.052, 0.098], [0.026, 0.007, 0.007], [0, 0, 0], head);                            // lips
    }
    const man = ['shemagh', 'ghutra', 'taqiyah', 'thobe', 'suit', 'cd', 'fuel', 'doctor', 'patient'].includes(kind);
    if (man) {
      const full = r('bd') < 0.6;
      if (full) part(G.beard, M.hair, [0, -0.01, 0.01], [0.108, 0.128, 0.12], [0, 0, 0], head);
      part(G.box, M.hair, [0, -0.035, 0.108], [0.055, 0.012, 0.01], [0, 0, 0], head); // moustache
    }
    // headwear / hair
    if (kind === 'shemagh' || kind === 'ghutra') {
      const cloth = kind === 'shemagh' ? M.shemagh : M.ghutra;
      part(G.cap, cloth, [0, 0.02, -0.005], [0.118, 0.13, 0.127], [-0.1, 0, 0], head);
      part(G.drape, dbl(cloth), [0, -0.36, -0.02], [1.05, 1, 0.8], [0, 0, 0], head);                                  // cloth over the shoulders and back
      for (const s of [-1, 1]) part(G.box, cloth, [s * 0.115, -0.1, 0.03], [0.02, 0.24, 0.12], [0.1, 0, s * -0.12], head); // sides framing the face
      for (const dy of [0.085, 0.11]) part(G.ring, M.agal, [0, dy, -0.012], [0.1, 0.105, 0.1], [Math.PI / 2 + 0.12, 0, 0], head); // double agal
    } else if (kind === 'taqiyah' || (kind === 'boy' && r('bt') < 0.5)) {
      part(G.cap, M.hair, [0, 0.03, -0.012], [0.106, 0.11, 0.118], [-0.42, 0, 0], head);
      part(G.cap, M.white, [0, 0.055, -0.008], [0.106, 0.08, 0.116], [0, 0, 0], head);
    } else if (kind === 'abaya') {
      part(G.sph, M.black, [0, 0.01, -0.02], [0.118, 0.14, 0.128], [0, 0, 0], head);
      part(G.sph, M.black, [0, -0.06, 0.018], [0.108, 0.075, 0.105], [0, 0, 0], head);                           // niqab: below the eyes
      part(G.sph, M.black, [0, 0.075, 0.015], [0.106, 0.05, 0.103], [0, 0, 0], head);                            // and the forehead
      part(G.drape, dbl(M.black), [0, -0.36, -0.02], [1.0, 1, 0.82], [0, 0, 0], head);                               // shayla over the shoulders
    } else if (kind === 'nurse') { // hijab framing the face, wrapped under the chin
      const hj = tm(r('hj') < 0.5 ? '#f8f9fa' : '#1b1b2f');
      part(G.cap, hj, [0, 0.02, -0.005], [0.12, 0.135, 0.128], [-0.1, 0, 0], head);
      part(G.drape, dbl(hj), [0, -0.36, -0.02], [1.0, 1, 0.8], [0, 0, 0], head);
      for (const s of [-1, 1]) part(G.box, hj, [s * 0.112, -0.06, 0.02], [0.02, 0.2, 0.12], [0.05, 0, s * -0.08], head);
      part(G.sph, hj, [0, -0.115, 0.03], [0.09, 0.04, 0.085], [0, 0, 0], head);
    } else if (kind === 'surgeon') { // scrub cap + surgical mask
      part(G.cap, robe, [0, 0.03, -0.01], [0.116, 0.12, 0.125], [-0.3, 0, 0], head);
      part(G.box, tm('#a5d8ff'), [0, -0.04, 0.095], [0.13, 0.085, 0.03], [0, 0, 0], head);
      for (const s of [-1, 1]) part(G.box, tm('#e7f5ff'), [s * 0.08, -0.01, 0.06], [0.004, 0.006, 0.09], [0, s * 0.5, 0], head);
    } else if (kind === 'girl') {
      part(G.cap, M.hair, [0, 0.025, -0.012], [0.112, 0.13, 0.122], [-0.42, 0, 0], head);
      part(G.sph, M.hair, [0, -0.12, -0.07], [0.105, 0.2, 0.055], [0.12, 0, 0], head);
      for (const s of [-1, 1]) { part(G.sph, M.hair, [s * 0.1, -0.09, -0.005], [0.035, 0.14, 0.05], [0, 0, s * -0.1], head); part(G.sph, tm('#f783ac'), [s * 0.09, 0.07, 0.045], [0.02, 0.02, 0.02], [0, 0, 0], head); }
    } else {
      part(G.cap, M.hair, [0, 0.025, -0.012], [0.108, 0.13, 0.12], [-0.42, 0, 0], head);
      part(G.sph, M.hair, [0, -0.015, -0.045], [0.098, 0.1, 0.08], [0, 0, 0], head);
    }
    if (kind === 'police' || kind === 'traffic') { // khaki peaked cap: green band, black visor, gold emblem
      part(G.limb, tm('#1f6f43'), [0, 0.085, -0.005], [0.112, 0.035, 0.122], [-0.08, 0, 0], head);
      part(G.limb, robe, [0, 0.13, -0.012], [0.132, 0.05, 0.14], [-0.12, 0, 0], head);
      part(G.limb, robe, [0, 0.155, -0.015], [0.14, 0.012, 0.15], [-0.12, 0, 0], head);
      part(G.box, tm('#111317'), [0, 0.07, 0.115], [0.16, 0.012, 0.085], [0.3, 0, 0], head);
      part(G.sph, tm('#d4af37'), [0, 0.12, 0.125], [0.026, 0.03, 0.008], [0, 0, 0], head);
    }
    if (kind === 'fuel') { // orange station cap with a navy visor
      part(G.cap, tm('#f39a2b'), [0, 0.035, -0.01], [0.122, 0.11, 0.13], [-0.12, 0, 0], head);
      part(G.box, tm('#1f3b63'), [0, 0.04, 0.12], [0.2, 0.012, 0.1], [0.12, 0, 0], head);
    }
    if (kind === 'cd') { // yellow fire helmet with a brim and a lime band
      const HY = tm('#fcc419');
      part(G.cap, HY, [0, 0.035, -0.01], [0.128, 0.135, 0.138], [-0.12, 0, 0], head);
      part(G.limb, HY, [0, 0.03, -0.03], [0.15, 0.014, 0.17], [-0.12, 0, 0], head);
      part(G.limb, tm('#d8f5a2'), [0, 0.07, -0.01], [0.13, 0.02, 0.14], [-0.12, 0, 0], head);
    }
    if (kid) head.scale.setScalar(1.22); // children: bigger heads for their size
    g.scale.setScalar(kid ? 0.6 + r('ks') * 0.08 : 0.96 + r('as') * 0.08);
    g.userData.person = true;
    return {g, arms, legs, head, body, kind, skin, robe};
  };
})();
const animatePerson = (p, ph, moving = true) => {
  const a = moving ? Math.sin(ph) * 0.45 : 0;
  p.arms[0].rotation.x = a; p.arms[1].rotation.x = -a;
  if (p.legs.length) { p.legs[0].rotation.x = -a * 0.7; p.legs[1].rotation.x = a * 0.7; }
  return moving ? Math.abs(Math.cos(ph)) * 0.025 : 0;
};
// sitting down: the robe / coat is cut at the hips and the legs bend at the knee (thighs forward on the seat, shins down
// to the floor), so nobody's dress goes through the chair. drop = seat height in world units (shins length)
const SIT_GEO = new Map(), SIT_LONG = ['thobe', 'shemagh', 'ghutra', 'taqiyah', 'boy', 'abaya'], SIT_SHOE = new THREE.MeshStandardMaterial({color: '#3b2a1e', roughness: 0.7});
const sitDown = (p, drop) => {
  if (p.sat || !p.legs.length) return p; p.sat = true;
  const hipY = p.legs[0].position.y, hx = Math.max(0.08, Math.abs(p.legs[0].position.x)), long = SIT_LONG.includes(p.kind);
  const rm = p.body.children[0];
  if (rm && rm.geometry.type === 'LatheGeometry') { const key = rm.geometry.uuid + '|' + hipY; let geo = SIT_GEO.get(key);
    if (!geo) { geo = rm.geometry.clone(); const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) if (pos.getY(i) < hipY - 0.03) pos.setY(i, hipY - 0.03); geo.computeVertexNormals(); SIT_GEO.set(key, geo); }
    rm.geometry = geo; }
  p.body.children.forEach((c, i) => { if (i && c.position.y < hipY - 0.06) c.visible = false; });
  p.legs.forEach((l) => { l.visible = false; });
  const thighM = long || p.kind === 'girl' ? p.robe : p.legs[0].children[0]?.material ?? p.robe;
  const shinM = long ? p.robe : p.kind === 'girl' || p.kind === 'patient' || p.kind.startsWith('sport') || p.kind.startsWith('pro') || p.kind.startsWith('gk') || p.kind === 'ref' ? p.skin : thighM;
  const knee = 0.44, top = hipY - 0.02, bot = Math.max(0.04, hipY - (drop ? drop / p.g.scale.y : hipY));
  const add = (geo, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; p.g.add(o); return o; };
  const BOX = SIT_GEO.get('box') ?? SIT_GEO.set('box', new THREE.BoxGeometry(1, 1, 1)).get('box'), CY = SIT_GEO.get('cyl') ?? SIT_GEO.set('cyl', new THREE.CylinderGeometry(1, 0.9, 1, 10)).get('cyl');
  if (long || p.kind === 'girl') add(BOX, thighM, 0, top, knee / 2 - 0.02, hx * 2 + 0.24, 0.17, knee + 0.04); // lap
  else for (const s of [-1, 1]) add(CY, thighM, s * hx, top, knee / 2 - 0.02, 0.075, knee + 0.06, 0.075).rotation.x = Math.PI / 2;
  const sh = top - bot;
  if (long) add(BOX, p.robe, 0, bot + sh / 2 + 0.02, knee, hx * 2 + 0.22, sh, 0.14); // the robe hangs over the shins
  else for (const s of [-1, 1]) add(CY, shinM, s * hx, bot + sh / 2, knee, 0.06, sh, 0.06);
  for (const s of [-1, 1]) add(BOX, SIT_SHOE, s * hx, bot + 0.03, knee + 0.07, 0.09, 0.06, 0.22);
  return p;
};
const MIX = ['shemagh', 'abaya', 'ghutra', 'taqiyah', 'girl', 'suit', 'thobe', 'boy', 'abaya', 'shemagh', 'girl', 'ghutra', 'boy', 'abaya', 'suit', 'taqiyah'];

// ---------- سوق الفهم (Day 9): the market on the north-east block, same layout as the episode ----------
// Two shop rows face a central aisle (x = 84): west fronts at x = 78 (face +x), east fronts at x = 90 (face -x);
// shop centres along z: -16.5 .. -40.5; covered walkway; entrance arch on the main street side (z = -10.8).
const MK = {ax: 84, zs: [-16.5, -24.5, -32.5, -40.5], west: 78, east: 90};
const MSHOPS = [
  {side: 1, z: MK.zs[0], word: 'بقالة', bg: '#2f9e44', icon: '🛒', goods: ['#ff6b6b', '#ffd43b', '#4dabf7', '#69db7c', '#f8f9fa']},
  {side: 1, z: MK.zs[1], word: 'ملحمة', bg: '#c92a2a', icon: '🥩', goods: ['#d6455a', '#e8590c', '#c92a2a']},
  {side: 1, z: MK.zs[2], word: 'خضار', bg: '#5c940d', icon: '🥕', goods: ['#2f9e44', '#f08c00', '#e03131', '#82c91e']},
  {side: 1, z: MK.zs[3], word: 'حلويات', bg: '#d6336c', icon: '🍬', goods: ['#f783ac', '#ffd8a8', '#b197fc', '#ffe066']},
  {side: -1, z: MK.zs[0], word: 'عطور', bg: '#7048e8', icon: '🌸', goods: ['#b197fc', '#ffd43b', '#e599f7', '#fcc2d7']},
  {side: -1, z: MK.zs[1], word: 'مطعم', bg: '#e8590c', icon: '🍽️', goods: ['#ffa94d', '#ffe066']},
  {side: -1, z: MK.zs[2], word: 'ملابس', bg: '#1c7ed6', icon: '👕', goods: ['#4dabf7', '#ff8787', '#f8f9fa', '#ffd43b', '#69db7c']},
  {side: -1, z: MK.zs[3], word: 'جوالات', bg: '#343a40', icon: '📱', goods: ['#212529', '#495057', '#e9ecef']},
];
const mkFront = (side) => (side > 0 ? MK.west : MK.east);
const marketName = (data.shops['محلات ثانية'] ?? []).find((o) => o.n.startsWith('سوق')) ?? {n: 'سوق الفهم', h: '@512p_'};
let chimSmoke = [];
const incense = [];
const spits = []; // shawarma cones turning in the restaurant // smoke curling up from the perfume shop's incense burner
const shopLamps = []; // only on while walking inside (from above they light up the roofs)
const mkWalkers = [];
{
  const M = new THREE.Group(); city.add(M);
  // paving
  const pave = canvasTex(256, 256, (g) => { g.fillStyle = '#b9bdc2'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(60,60,70,0.3)'; g.lineWidth = 2; for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } }, true);
  pave.repeat.set(6, 5);
  plane(44, 38, toon({map: pave}), MK.ax, 0.04, -29, M);
  // ---- produce, digital scale and cashier (shown up close in walk mode) ----
  const PG = {
    sph: new THREE.SphereGeometry(1, 12, 9), cone: new THREE.ConeGeometry(1, 1, 6), cap: new THREE.CapsuleGeometry(0.06, 0.3, 4, 8),
    banana: new THREE.TorusGeometry(0.17, 0.042, 6, 10, Math.PI / 2.4), small: new THREE.SphereGeometry(0.045, 7, 5),
  };
  const pineTex = canvasTex(64, 64, (g) => { g.fillStyle = '#d9a03a'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#7a5418'; g.lineWidth = 3; for (let i = -64; i < 128; i += 12) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); g.beginPath(); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); } });
  const melonTex = canvasTex(64, 64, (g) => { g.fillStyle = '#2b8a3e'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#69db7c'; for (let i = 0; i < 64; i += 10) g.fillRect(i, 0, 4, 64); });
  const M_ = {pine: toon({map: pineTex}), melon: toon({map: melonTex})};
  const mesh = (geo, mat, p, s, parent, r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); parent.add(m); return m; };
  const PRODUCE = {
    tomato: (p, g, k) => { mesh(PG.sph, tm(k % 3 ? '#e03131' : '#f03e3e'), p, [0.13, 0.11, 0.13], g); mesh(PG.cone, tm('#2f9e44'), [p[0], p[1] + 0.11, p[2]], [0.06, 0.03, 0.06], g); },
    cucumber: (p, g, k) => mesh(PG.cap, tm(k % 2 ? '#2b8a3e' : '#37b24d'), p, [1, 1, 1], g, [0, k * 0.7, Math.PI / 2]),
    apple: (p, g, k) => { mesh(PG.sph, tm(k % 4 === 1 ? '#94d82d' : '#c92a2a'), p, [0.12, 0.11, 0.12], g); mesh(PG.cap, tm('#5c3d1e'), [p[0], p[1] + 0.12, p[2]], [0.25, 0.12, 0.25], g); },
    grapes: (p, g, k) => { for (let i = 0; i < 14; i++) { const lv = Math.floor(i / 4); mesh(PG.small, tm(k % 2 ? '#7048e8' : '#5f3dc4'), [p[0] + Math.cos(i * 2.1) * (0.11 - lv * 0.025), p[1] + 0.12 - lv * 0.05, p[2] + Math.sin(i * 2.1) * (0.11 - lv * 0.025)], [1, 1, 1], g); } },
    banana: (p, g, k) => { for (let i = 0; i < 4; i++) mesh(PG.banana, tm(i % 2 ? '#fcc419' : '#ffd43b'), [p[0] + i * 0.05 - 0.08, p[1], p[2]], [1, 1, 1], g, [Math.PI / 2 + 0.2, k * 0.8, 0.3 + i * 0.12]); },
    pineapple: (p, g) => { mesh(PG.sph, M_.pine, [p[0], p[1] + 0.12, p[2]], [0.13, 0.22, 0.13], g); for (let i = 0; i < 5; i++) mesh(PG.cone, tm('#2f9e44'), [p[0] + Math.cos(i * 1.26) * 0.04, p[1] + 0.4, p[2] + Math.sin(i * 1.26) * 0.04], [0.04, 0.22, 0.04], g, [Math.cos(i * 1.26) * 0.4, 0, -Math.sin(i * 1.26) * 0.4]); },
    orange: (p, g, k) => { mesh(PG.sph, tm(k % 3 ? '#f08c00' : '#fd7e14'), p, [0.12, 0.115, 0.12], g); mesh(PG.cone, tm('#2f9e44'), [p[0], p[1] + 0.12, p[2] + 0.03], [0.04, 0.02, 0.06], g); },
    melon: (p, g) => mesh(PG.sph, M_.melon, p, [0.32, 0.25, 0.25], g, [0, 0.3, 0]),
  };
  // a slanted crate full of one kind of produce
  const produceCrate = (kind, x, y, z, g, cols = 4, rows = 3, gap = 0.24) => {
    const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.x = 0.22; g.add(c);
    box(1.05, 0.3, 0.85, '#c8a06a', 0, 0.15, 0, c);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) PRODUCE[kind]([(i - (cols - 1) / 2) * gap, 0.34, (j - (rows - 1) / 2) * gap], c, i + j * cols);
  };
  // ---- butcher: meat models ----
  const steakTex = canvasTex(128, 96, (c) => { c.fillStyle = '#f1e3d3'; c.beginPath(); c.ellipse(64, 48, 62, 46, 0, 0, 7); c.fill(); c.fillStyle = '#b3243a'; c.beginPath(); c.ellipse(60, 50, 52, 38, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,235,225,0.75)'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(20 + i * 10, 20 + (i % 3) * 8); c.quadraticCurveTo(50 + i * 4, 50, 30 + i * 9, 82); c.stroke(); } });
  const minceTex = canvasTex(64, 64, (c) => { c.fillStyle = '#c2364a'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? '#a61e36' : '#f0b8b8'; c.fillRect((i * 37) % 64, (i * 23) % 64, 2, 2); } });
  const carcassTex = canvasTex(128, 256, (c) => {
    c.fillStyle = '#c23a3a'; c.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(245,222,200,${0.35 + ((i * 37) % 10) / 20})`; c.beginPath(); c.ellipse((i * 53) % 128, (i * 97) % 256, 6 + (i % 5) * 3, 3 + (i % 4) * 2, (i % 7) * 0.4, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(250,235,220,0.8)'; c.lineWidth = 4; for (let y = 120; y < 200; y += 11) { c.beginPath(); c.moveTo(70, y); c.quadraticCurveTo(100, y - 8, 128, y + 2); c.stroke(); } // ribs on the cut side
    c.fillStyle = 'rgba(140,20,30,0.35)'; c.fillRect(0, 0, 128, 18); });
  const lambGeo = new THREE.LatheGeometry([[0.001, -0.62], [0.1, -0.58], [0.15, -0.45], [0.24, -0.22], [0.3, 0.02], [0.27, 0.2], [0.3, 0.36], [0.24, 0.5], [0.13, 0.6], [0.001, 0.62]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  const chickenTex = canvasTex(64, 64, (c) => { c.fillStyle = '#f2c28b'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 80; i++) { c.fillStyle = 'rgba(200,120,60,0.25)'; c.fillRect((i * 29) % 64, (i * 17) % 64, 3, 3); } });
  const MM = {steak: new THREE.MeshToonMaterial({gradientMap: gradient, map: steakTex}), mince: toon({map: minceTex}), carcass: toon({map: carcassTex}), chicken: toon({map: chickenTex}), red: tm('#b8283f'), bone: tm('#f8f0e3'), tray: tm('#f8f9fa')};
  const MEAT = {
    steak: (x, y, z, g, r = 0) => { const s = plane(0.36, 0.26, MM.steak, x, y + 0.03, z, g); s.rotation.z = r; box(0.34, 0.03, 0.24, '#b3243a', x, y + 0.01, z, g); },
    mince: (x, y, z, g) => mesh(PG.sph, MM.mince, [x, y, z], [0.32, 0.1, 0.22], g),
    chicken: (x, y, z, g, r = 0) => { const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = r; g.add(c); mesh(PG.sph, MM.chicken, [0, 0.08, 0], [0.2, 0.12, 0.15], c); for (const s of [1, -1]) { mesh(PG.sph, MM.chicken, [0.16, 0.06, s * 0.09], [0.1, 0.06, 0.06], c, [0, 0, -0.4]); mesh(PG.cap, MM.bone, [0.26, 0.09, s * 0.09], [0.4, 0.2, 0.4], c, [0, 0, Math.PI / 2]); } },
    ribs: (x, y, z, g) => { box(0.44, 0.06, 0.26, '#b8283f', x, y + 0.03, z, g); for (let i = 0; i < 6; i++) mesh(PG.cap, MM.bone, [x - 0.2 + i * 0.08, y + 0.07, z - 0.15], [0.35, 0.25, 0.35], g, [Math.PI / 2, 0, 0]); },
    kofta: (x, y, z, g) => { for (let i = 0; i < 4; i++) mesh(PG.cap, tm('#8f2d1f'), [x - 0.15 + i * 0.1, y + 0.05, z], [0.55, 0.65, 0.55], g, [Math.PI / 2, 0, 0]); },
    carcass: (x, z, g) => { // hanging half lamb on a hook
      mesh(new THREE.TorusGeometry(0.07, 0.015, 6, 12, Math.PI * 1.5), tm('#adb5bd'), [x, 3.28, z], [1, 1, 1], g);
      mesh(lambGeo, MM.carcass, [x, 2.45, z], [1, 1, 0.62], g, [Math.PI, 0.5, 0]); // hung upside down: hips on top, neck at the bottom
      for (const s of [1, -1]) { mesh(PG.cap, MM.red, [x + s * 0.11, 3.02, z], [1.3, 0.9, 1.2], g, [0, 0, s * 0.3]); mesh(PG.cap, MM.bone, [x + s * 0.16, 3.2, z], [0.45, 0.35, 0.45], g, [0, 0, s * 0.3]); }
    },
    leg: (x, z, g) => { mesh(new THREE.TorusGeometry(0.06, 0.014, 6, 12, Math.PI * 1.5), tm('#adb5bd'), [x, 3.28, z], [1, 1, 1], g); mesh(PG.sph, MM.red, [x, 2.75, z], [0.17, 0.32, 0.15], g); mesh(PG.cap, MM.bone, [x, 3.1, z], [0.5, 0.6, 0.5], g); },
  };
  // ---- perfume shop: bottles ----
  const glassMat = (c, o = 0.55) => new THREE.MeshToonMaterial({gradientMap: gradient, color: c, transparent: true, opacity: o});
  const GOLD = tm('#e0b23a');
  const bottle = (x, y, z, g, style, color, s = 1) => {
    const b = new THREE.Group(); b.position.set(x, y, z); b.scale.setScalar(s); g.add(b);
    const liquid = tm(color), glass = glassMat('#e7f5ff', 0.45);
    if (style === 0) { mesh(new THREE.BoxGeometry(0.16, 0.2, 0.09), glass, [0, 0.1, 0], [1, 1, 1], b); mesh(new THREE.BoxGeometry(0.13, 0.15, 0.07), liquid, [0, 0.085, 0], [1, 1, 1], b); mesh(new THREE.BoxGeometry(0.08, 0.07, 0.06), GOLD, [0, 0.24, 0], [1, 1, 1], b); }
    else if (style === 1) { mesh(PG.sph, glass, [0, 0.1, 0], [0.11, 0.1, 0.06], b); mesh(PG.sph, liquid, [0, 0.09, 0], [0.09, 0.075, 0.045], b); mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.06, 8), glass, [0, 0.22, 0], [1, 1, 1], b); mesh(PG.sph, GOLD, [0, 0.27, 0], [0.045, 0.045, 0.045], b); }
    else if (style === 2) { mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 12), glass, [0, 0.13, 0], [1, 1, 1], b); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 12), liquid, [0, 0.11, 0], [1, 1, 1], b); mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 12), tm('#212529'), [0, 0.3, 0], [1, 1, 1], b); }
    else { mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 8), liquid, [0, 0.06, 0], [1, 1, 1], b); mesh(new THREE.ConeGeometry(0.03, 0.12, 8), GOLD, [0, 0.18, 0], [1, 1, 1], b); } // دهن عود
    return b;
  };
  const PERF = ['#f08c00', '#e64980', '#7048e8', '#1c7ed6', '#e0b23a', '#c92a2a', '#2b8a3e', '#5c3d1e'];
  const flagTexP = new THREE.TextureLoader().load('./img/flag.jpg'); flagTexP.colorSpace = THREE.SRGBColorSpace;
  // ---- sweets shop: kunafa, baklava, basbousa, donuts, cupcakes, maamoul, cakes, candy jars, chocolate boxes ----
  const kunafaTex = canvasTex(128, 128, (c) => { c.fillStyle = '#e8590c'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#ffa94d'; c.lineWidth = 2; for (let i = 0; i < 120; i++) { c.beginPath(); const x = (i * 53) % 128, y = (i * 29) % 128; c.moveTo(x, y); c.quadraticCurveTo(x + 10, y + 6, x + 18, y - 4); c.stroke(); } c.fillStyle = '#69db7c'; for (let i = 0; i < 40; i++) c.fillRect((i * 37) % 128, (i * 71) % 128, 4, 4); });
  const baklavaTex = canvasTex(128, 128, (c) => { c.fillStyle = '#e0a03a'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#8f5b1e'; c.lineWidth = 3; for (let i = -128; i < 256; i += 22) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 128, 128); c.stroke(); c.beginPath(); c.moveTo(i + 128, 0); c.lineTo(i, 128); c.stroke(); } c.fillStyle = '#5c940d'; for (let x = 11; x < 128; x += 22) for (let y = 11; y < 128; y += 22) c.fillRect(x - 2, y - 2, 5, 5); });
  const basbousaTex = canvasTex(128, 128, (c) => { c.fillStyle = '#f2b84b'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#b07a1e'; c.lineWidth = 3; for (let i = 0; i <= 128; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(128, i); c.stroke(); } c.fillStyle = '#f8f0e3'; for (let x = 16; x < 128; x += 32) for (let y = 16; y < 128; y += 32) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } });
  const sprinkleTex = (base) => canvasTex(64, 64, (c) => { c.fillStyle = base; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 40; i++) { c.fillStyle = ['#ffd43b', '#4dabf7', '#69db7c', '#ffffff', '#ff8787'][i % 5]; c.fillRect((i * 37) % 64, (i * 23) % 64, 5, 2); } });
  const SW = {kunafa: toon({map: kunafaTex}), baklava: toon({map: baklavaTex}), basbousa: toon({map: basbousaTex}), dough: tm('#e0a96d'), pink: toon({map: sprinkleTex('#f783ac')}), choc: toon({map: sprinkleTex('#5c3d1e')}), white: toon({map: sprinkleTex('#fff5f5')})};
  const tray = (x, y, z, g, w = 0.92, d = 0.66) => box(w, 0.04, d, '#ced4da', x, y, z, g);
  const SWEETS = {
    kunafa: (x, y, z, g) => { mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.05, 24), tm('#adb5bd'), [x, y + 0.025, z], [1, 1, 1], g); mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.07, 24), SW.kunafa, [x, y + 0.08, z], [1, 1, 1], g); },
    baklava: (x, y, z, g) => { tray(x, y, z, g); box(0.84, 0.08, 0.58, '#e0a03a', x, y + 0.06, z, g).material = SW.baklava; },
    basbousa: (x, y, z, g) => { tray(x, y, z, g); box(0.84, 0.1, 0.58, '#f2b84b', x, y + 0.07, z, g).material = SW.basbousa; },
    donuts: (x, y, z, g) => { tray(x, y, z, g); for (let i = 0; i < 6; i++) { const d = mesh(new THREE.TorusGeometry(0.09, 0.045, 8, 16), [SW.pink, SW.choc, SW.white][i % 3], [x - 0.27 + (i % 3) * 0.27, y + 0.07, z - 0.13 + Math.floor(i / 3) * 0.26], [1, 1, 1], g, [Math.PI / 2, 0, 0]); void d; } },
    cupcakes: (x, y, z, g) => { tray(x, y, z, g); for (let i = 0; i < 6; i++) { const cx = x - 0.27 + (i % 3) * 0.27, cz = z - 0.13 + Math.floor(i / 3) * 0.26; mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.09, 10), tm(['#f783ac', '#74c0fc', '#ffd43b'][i % 3]), [cx, y + 0.065, cz], [1, 1, 1], g); mesh(new THREE.ConeGeometry(0.08, 0.12, 10), [SW.white, SW.pink, SW.choc][i % 3], [cx, y + 0.17, cz], [1, 1, 1], g); mesh(PG.sph, tm('#e03131'), [cx, y + 0.24, cz], [0.02, 0.02, 0.02], g); } },
    maamoul: (x, y, z, g) => { tray(x, y, z, g); for (let i = 0; i < 12; i++) mesh(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), SW.dough, [x - 0.33 + (i % 4) * 0.22, y + 0.02, z - 0.2 + Math.floor(i / 4) * 0.2], [0.075, 0.07, 0.075], g); },
    cake: (x, y, z, g, s = 1) => { const c = new THREE.Group(); c.position.set(x, y, z); c.scale.setScalar(s); g.add(c);
      mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.16, 12), tm('#f8f9fa'), [0, 0.08, 0], [1, 1, 1], c); mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 24), tm('#f8f9fa'), [0, 0.17, 0], [1, 1, 1], c);
      mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.2, 24), tm('#fcc2d7'), [0, 0.28, 0], [1, 1, 1], c); mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 24), tm('#fff0f6'), [0, 0.46, 0], [1, 1, 1], c);
      for (let i = 0; i < 10; i++) mesh(PG.sph, tm('#e64980'), [Math.cos(i * 0.63) * 0.25, 0.39, Math.sin(i * 0.63) * 0.25], [0.025, 0.025, 0.025], c);
      for (let i = 0; i < 5; i++) mesh(PG.sph, tm('#c92a2a'), [Math.cos(i * 1.26) * 0.11, 0.56, Math.sin(i * 1.26) * 0.11], [0.03, 0.03, 0.03], c); },
    jar: (x, y, z, g, col) => { mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.32, 14), glassMat('#e7f5ff', 0.35), [x, y + 0.16, z], [1, 1, 1], g); for (let i = 0; i < 12; i++) mesh(PG.sph, tm(col[i % col.length]), [x + Math.cos(i * 2.4) * 0.07, y + 0.05 + Math.floor(i / 4) * 0.06, z + Math.sin(i * 2.4) * 0.07], [0.035, 0.035, 0.035], g); mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 14), tm('#e64980'), [x, y + 0.34, z], [1, 1, 1], g); },
    choc: (x, y, z, g, col) => { box(0.34, 0.12, 0.24, col, x, y + 0.06, z, g); box(0.35, 0.125, 0.04, '#e0b23a', x, y + 0.06, z, g); box(0.04, 0.125, 0.25, '#e0b23a', x, y + 0.06, z, g); },
    lolly: (x, y, z, g, col) => { box(0.02, 0.3, 0.02, '#f8f9fa', x, y + 0.15, z, g); const l = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.025, 16), tm(col), [x, y + 0.36, z], [1, 1, 1], g, [Math.PI / 2, 0, 0]); void l; },
  };
  // ---- clothes shop: garments on hangers, mannequins, folded stacks, shoes ----
  const hanger = (c) => { mesh(new THREE.TorusGeometry(0.035, 0.008, 4, 10, Math.PI * 1.4), tm('#adb5bd'), [0, 0.03, 0], [1, 1, 1], c); const bar = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6), tm('#8c6a45'), [0, -0.03, 0], [1, 1, 1], c, [0, 0, Math.PI / 2]); void bar; };
  const GARMENT = {
    shirt: (c, col) => { hanger(c); box(0.42, 0.55, 0.05, col, 0, -0.32, 0, c); for (const s of [1, -1]) box(0.14, 0.26, 0.05, col, s * 0.26, -0.15, 0, c).rotation.z = s * 0.7; box(0.12, 0.05, 0.055, '#f8f9fa', 0, -0.06, 0.005, c); },
    thobe: (c, col) => { hanger(c); box(0.44, 1.3, 0.05, col, 0, -0.7, 0, c); for (const s of [1, -1]) box(0.12, 0.5, 0.05, col, s * 0.27, -0.3, 0, c).rotation.z = s * 0.35; box(0.1, 0.08, 0.06, '#dee2e6', 0, -0.07, 0.005, c); for (let i = 0; i < 3; i++) mesh(PG.sph, tm('#adb5bd'), [0, -0.15 - i * 0.08, 0.03], [0.012, 0.012, 0.012], c); },
    abaya: (c, col) => { hanger(c); const a = mesh(new THREE.CylinderGeometry(0.2, 0.34, 1.3, 12), tm(col), [0, -0.68, 0], [1, 1, 0.22], c); void a; for (const s of [1, -1]) box(0.16, 0.55, 0.05, col, s * 0.3, -0.33, 0, c).rotation.z = s * 0.4; },
    dress: (c, col) => { hanger(c); box(0.36, 0.4, 0.05, col, 0, -0.25, 0, c); mesh(new THREE.CylinderGeometry(0.17, 0.32, 0.6, 12), tm(col), [0, -0.75, 0], [1, 1, 0.25], c); },
  };
  const rack = (x, z0, z1, g, items) => { // a rail along the wall with garments fanned towards the middle
    const s = Math.sign(x);
    for (const z of [z0, z1]) { box(0.06, 2.1, 0.06, '#495057', x, 1.05, z, g); box(0.5, 0.04, 0.3, '#495057', x, 0.02, z, g); }
    const rail = mesh(new THREE.CylinderGeometry(0.025, 0.025, Math.abs(z1 - z0), 8), tm('#ced4da'), [x, 2.08, (z0 + z1) / 2], [1, 1, 1], g, [Math.PI / 2, 0, 0]); void rail;
    items.forEach(([kind, col], i) => { const c = new THREE.Group(); c.position.set(x, 2.08, z0 + (z1 - z0) * (i + 0.5) / items.length); c.rotation.y = -s * 0.95; g.add(c); GARMENT[kind](c, col); });
  };
  const mannequin = (x, z, g, outfit) => {
    const m = new THREE.Group(); m.position.set(x, 0, z); g.add(m);
    mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.12, 16), tm('#212529'), [0, 0.06, 0], [1, 1, 1], m);
    box(0.04, 0.4, 0.04, '#adb5bd', 0, 0.3, 0, m);
    const body = outfit === 'abaya' ? '#1f1f24' : '#f8f9fa';
    mesh(new THREE.CylinderGeometry(0.17, 0.27, 1.35, 14), tm(body), [0, 1.17, 0], [1, 1, 0.75], m);
    for (const s of [1, -1]) box(0.1, 0.62, 0.1, body, s * 0.22, 1.42, 0, m).rotation.z = s * 0.12;
    mesh(PG.sph, tm(outfit === 'abaya' ? '#1f1f24' : '#e9ecef'), [0, 2.0, 0], [0.13, 0.15, 0.13], m);
    if (outfit === 'thobe') { mesh(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 1.9), tm('#d63a3a'), [0, 2.05, 0], [0.155, 0.13, 0.155], m); box(0.06, 0.4, 0.34, '#d63a3a', 0, 1.85, -0.1, m); mesh(new THREE.TorusGeometry(0.12, 0.022, 6, 14), tm('#151515'), [0, 2.13, 0], [1, 1, 1], m, [Math.PI / 2, 0, 0]); }
    return m;
  };
  const folded = (x, y, z, g, cols) => cols.forEach((c, i) => box(0.42, 0.07, 0.32, c, x, y + 0.04 + i * 0.075, z, g));
  const shoes = (x, y, z, g, col) => { for (const s of [-0.07, 0.07]) { box(0.11, 0.08, 0.28, col, x + s, y + 0.05, z, g); box(0.12, 0.025, 0.3, '#f8f9fa', x + s, y + 0.012, z, g); } };
  // ---- phone shop: phones with lit screens, watches, earbuds, accessories wall, boxes ----
  const WALL = [['#4dabf7', '#7048e8'], ['#ff922b', '#e64980'], ['#69db7c', '#1c7ed6'], ['#ffd43b', '#f76707'], ['#e599f7', '#5f3dc4'], ['#63e6be', '#0b7285']];
  const screenTex = WALL.map(([a, b], i) => canvasTex(64, 128, (c) => { const gr = c.createLinearGradient(0, 0, 64, 128); gr.addColorStop(0, a); gr.addColorStop(1, b); c.fillStyle = gr; c.fillRect(0, 0, 64, 128); c.fillStyle = 'rgba(255,255,255,0.85)'; c.font = '700 14px Arial'; c.textAlign = 'center'; c.fillText(`${9 + i}:41`, 32, 30); for (let k = 0; k < 8; k++) { c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(8 + (k % 4) * 13, 70 + Math.floor(k / 4) * 16, 9, 9); } }));
  const SCR = screenTex.map((m) => new THREE.MeshBasicMaterial({map: m}));
  const BODY = ['#212529', '#dee2e6', '#1864ab', '#e64980', '#495057', '#e0b23a'];
  const phone = (x, y, z, g, k, tilt = -0.35, ry = 0) => { // standing on a small stand, screen towards +z
    const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.set(tilt, ry, 0); p.scale.setScalar(1.5); g.add(p);
    box(0.1, 0.2, 0.012, BODY[k % BODY.length], 0, 0.1, 0, p);
    plane(0.088, 0.186, SCR[k % SCR.length], 0, 0.1, 0.007, p, 0);
    box(0.03, 0.03, 0.006, '#343a40', -0.025, 0.17, -0.009, p);
    box(0.06, 0.02, 0.08, '#adb5bd', 0, 0.01, -0.04, g === p ? p : g).position.set(x, y + 0.01, z - 0.04);
    return p;
  };
  const tablet = (x, y, z, g, k) => { const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.x = -0.4; g.add(p); box(0.3, 0.22, 0.012, '#495057', 0, 0.11, 0, p); plane(0.28, 0.2, SCR[k % SCR.length], 0, 0.11, 0.007, p, 0); };
  const watch = (x, y, z, g, col) => { box(0.05, 0.06, 0.015, '#212529', x, y + 0.04, z, g); box(0.022, 0.1, 0.01, col, x, y + 0.04, z - 0.005, g); plane(0.04, 0.05, SCR[2], x, y + 0.04, z + 0.008, g, 0); };
  const buds = (x, y, z, g) => { mesh(new THREE.CapsuleGeometry(0.03, 0.02, 4, 8), tm('#f8f9fa'), [x, y + 0.035, z], [1, 1, 0.6], g, [0, 0, Math.PI / 2]); };
  const phoneBox = (x, y, z, g, k) => { box(0.12, 0.22, 0.05, '#f8f9fa', x, y + 0.11, z, g); plane(0.08, 0.16, SCR[k % SCR.length], x, y + 0.11, z + 0.026, g, 0); };
  // ---- grocery: packaged products on gondola shelves, drinks fridge, sacks and water packs ----
  const labelTex = (bg, stripe, word) => canvasTex(64, 96, (c) => { c.fillStyle = bg; c.fillRect(0, 0, 64, 96); c.fillStyle = stripe; c.fillRect(0, 30, 64, 26); c.fillStyle = bg; c.font = '900 16px Tahoma'; c.textAlign = 'center'; c.fillText(word, 32, 49); c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(32, 74, 10, 0, 7); c.fill(); });
  const LBL = [['#e03131', '#ffd43b', 'رقائق'], ['#1c7ed6', '#ffffff', 'حليب'], ['#f08c00', '#ffffff', 'عصير'], ['#2f9e44', '#ffe066', 'شاي'], ['#7048e8', '#ffffff', 'بسكويت'], ['#c92a2a', '#ffffff', 'معكرونة'], ['#e8590c', '#fff3bf', 'كورن'], ['#0b7285', '#ffffff', 'تونة']].map(([a, b, w]) => toon({map: labelTex(a, b, w)}));
  const GROC = {
    cereal: (x, y, z, g, k, ry) => { const m = mesh(new THREE.BoxGeometry(0.2, 0.28, 0.07), LBL[k % LBL.length], [x, y + 0.14, z], [1, 1, 1], g, [0, ry, 0]); void m; },
    chips: (x, y, z, g, k, ry) => mesh(PG.sph, LBL[(k * 3) % LBL.length], [x, y + 0.13, z], [0.1, 0.13, 0.045], g, [0, ry, 0]),
    can: (x, y, z, g, k) => { mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.11, 10), tm(['#e03131', '#2f9e44', '#1c7ed6', '#fab005', '#0b7285'][k % 5]), [x, y + 0.055, z], [1, 1, 1], g); mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 10), tm('#ced4da'), [x, y + 0.115, z], [1, 1, 1], g); },
    bottle: (x, y, z, g, k) => { mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.24, 10), glassMat(['#a5d8ff', '#ffc078', '#b2f2bb', '#ffa8a8'][k % 4], 0.75), [x, y + 0.12, z], [1, 1, 1], g); mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 8), tm(['#1c7ed6', '#f08c00', '#2f9e44', '#e03131'][k % 4]), [x, y + 0.255, z], [1, 1, 1], g); },
    carton: (x, y, z, g, k, ry) => mesh(new THREE.BoxGeometry(0.08, 0.2, 0.08), LBL[k % 2 ? 1 : 2], [x, y + 0.1, z], [1, 1, 1], g, [0, ry, 0]),
  };
  const KINDS = ['cereal', 'chips', 'can', 'bottle', 'carton'];
  // a gondola along a side wall (x = ±3.2), its products facing the middle of the shop
  const gondola = (x, g, start) => {
    const s = Math.sign(x), ry = -s * Math.PI / 2;
    box(0.06, 1.95, 3.6, '#e9ecef', x + s * 0.28, 0.975, -2.6, g); box(0.6, 0.12, 3.62, '#1c7ed6', x, 2.0, -2.6, g); for (const z of [-0.8, -4.4]) box(0.56, 1.95, 0.05, '#dee2e6', x, 0.975, z, g);
    [0.08, 0.55, 1.02, 1.49].forEach((y, r) => {
      box(0.52, 0.03, 3.5, '#ced4da', x, y, -2.6, g);
      const kind = KINDS[(start + r) % KINDS.length], n = kind === 'cereal' ? 13 : kind === 'chips' ? 14 : 22;
      for (let i = 0; i < n; i++) GROC[kind](x - s * 0.08, y + 0.015, -0.95 - i * (3.3 / n), g, i + r, ry);
    });
  };
  // ---- restaurant: kabsa, burger, fries, shawarma, drinks, tables and chairs ----
  const riceTex = canvasTex(64, 64, (c) => { c.fillStyle = '#e8a33d'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 160; i++) { c.fillStyle = i % 4 ? '#f6c66b' : '#b5651d'; c.fillRect((i * 37) % 64, (i * 23) % 64, 3, 1); } });
  const meatConeTex = canvasTex(64, 64, (c) => { c.fillStyle = '#9c5a2c'; c.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 6) { c.fillStyle = y % 12 ? '#b8743a' : '#7a3f1c'; c.fillRect(0, y, 64, 3); } });
  const FOOD = {
    kabsa: (x, y, z, g) => { mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.03, 20), tm('#f8f9fa'), [x, y + 0.015, z], [1, 1, 1], g); mesh(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon({map: riceTex}), [x, y + 0.03, z], [0.29, 0.13, 0.29], g); for (let i = 0; i < 3; i++) mesh(PG.sph, tm('#c97b3a'), [x + Math.cos(i * 2.1) * 0.08, y + 0.15, z + Math.sin(i * 2.1) * 0.08], [0.09, 0.06, 0.07], g); for (let i = 0; i < 8; i++) mesh(PG.sph, tm(i % 2 ? '#f8f0e3' : '#2b2b2b'), [x + Math.cos(i * 0.8) * 0.2, y + 0.1, z + Math.sin(i * 0.8) * 0.2], [0.015, 0.012, 0.015], g); },
    burger: (x, y, z, g) => { mesh(PG.sph, tm('#d9a35a'), [x, y + 0.03, z], [0.085, 0.03, 0.085], g); mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 14), tm('#5c3317'), [x, y + 0.07, z], [1, 1, 1], g); box(0.15, 0.008, 0.15, '#ffd43b', x, y + 0.09, z, g).rotation.y = 0.4; mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.01, 14), tm('#69db7c'), [x, y + 0.1, z], [1, 1, 1], g); mesh(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), tm('#d9a35a'), [x, y + 0.105, z], [0.09, 0.06, 0.09], g); },
    fries: (x, y, z, g) => { box(0.1, 0.12, 0.06, '#e03131', x, y + 0.06, z, g); for (let i = 0; i < 9; i++) box(0.012, 0.1, 0.012, '#ffd43b', x - 0.035 + (i % 5) * 0.018, y + 0.14 + (i % 3) * 0.01, z - 0.01 + Math.floor(i / 5) * 0.02, g).rotation.z = (i - 4) * 0.06; },
    cup: (x, y, z, g, col = '#e03131') => { mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.15, 12), tm(col), [x, y + 0.075, z], [1, 1, 1], g); mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.012, 12), tm('#f8f9fa'), [x, y + 0.155, z], [1, 1, 1], g); box(0.008, 0.12, 0.008, '#f8f9fa', x + 0.01, y + 0.2, z, g).rotation.z = 0.2; },
    wrap: (x, y, z, g) => { mesh(PG.cap, tm('#f1e3c6'), [x, y + 0.04, z], [0.7, 0.75, 0.7], g, [0, 0.4, Math.PI / 2]); mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 10), tm('#f8f9fa'), [x + 0.08, y + 0.04, z - 0.03], [1, 1, 1], g, [0, 0.4, Math.PI / 2]); },
    tray: (x, y, z, g) => box(0.45, 0.02, 0.32, '#c92a2a', x, y + 0.01, z, g),
  };
  const diningTable = (x, z, g, food) => {
    box(0.95, 0.05, 0.95, '#a0784f', x, 0.76, z, g); box(0.08, 0.74, 0.08, '#495057', x, 0.37, z, g); box(0.5, 0.04, 0.5, '#495057', x, 0.02, z, g);
    for (const s of [-1, 1]) { const cz = z + s * 0.72; box(0.42, 0.05, 0.42, '#e8590c', x, 0.45, cz, g); box(0.42, 0.45, 0.05, '#e8590c', x, 0.7, cz + s * 0.19, g); for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) box(0.03, 0.44, 0.03, '#343a40', x + lx, 0.22, cz + lz, g); }
    food(x, 0.785, z);
    box(0.01, 1.4, 0.01, '#343a40', x, 3.1, z, g); mesh(new THREE.ConeGeometry(0.22, 0.2, 14, 1, true), tm('#2A2D34'), [x, 2.35, z], [1, 1, 1], g); mesh(PG.sph, new THREE.MeshBasicMaterial({color: '#fff3bf'}), [x, 2.27, z], [0.07, 0.07, 0.07], g);
  };
  // digital scale: steel pan + green display
  const digitalScale = (x, y, z, g) => {
    box(0.7, 0.12, 0.55, '#dee2e6', x, y + 0.06, z, g);
    mesh(new THREE.BoxGeometry(0.62, 0.02, 0.48), tm('#adb5bd'), [x, y + 0.14, z - 0.02], [1, 1, 1], g);
    const scr = textBoard(256, 96, '#0b1d12', [{text: '1.250 kg', y: 50, color: '#51cf66', font: '700 52px Arial, sans-serif', dir: 'ltr'}], '#495057');
    const pole = box(0.08, 0.3, 0.08, '#adb5bd', x, y + 0.27, z + 0.3, g);
    void pole; plane(0.42, 0.16, new THREE.MeshBasicMaterial({map: scr}), x, y + 0.46, z + 0.31, g, 0);
  };
  // cashier: till with a tilted screen, keypad, drawer, receipt and a card machine
  const cashier = (x, y, z, g) => {
    box(0.8, 0.22, 0.6, '#343a40', x, y + 0.11, z, g); // drawer
    box(0.55, 0.06, 0.32, '#495057', x, y + 0.25, z + 0.08, g); // keypad
    const keys = canvasTex(64, 40, (c) => { c.fillStyle = '#495057'; c.fillRect(0, 0, 64, 40); c.fillStyle = '#e9ecef'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) c.fillRect(4 + i * 15, 4 + j * 12, 11, 8); c.fillStyle = '#51cf66'; c.fillRect(49, 28, 11, 8); });
    plane(0.5, 0.28, new THREE.MeshBasicMaterial({map: keys}), x, y + 0.285, z + 0.08, g);
    box(0.06, 0.32, 0.06, '#212529', x, y + 0.4, z - 0.18, g);
    const scr = textBoard(320, 200, '#1864ab', [{text: 'المجموع', y: 60, color: '#fff', font: `900 46px ${FONT}`}, {text: '25.50 ر.س', y: 140, color: '#ffe066', font: `900 54px ${FONT}`}], '#212529');
    const s = plane(0.48, 0.3, new THREE.MeshBasicMaterial({map: scr}), x, y + 0.625, z - 0.13, g, 0); s.rotation.x = -0.25;
    box(0.52, 0.34, 0.04, '#212529', x, y + 0.62, z - 0.18, g).rotation.x = -0.25;
    box(0.14, 0.18, 0.02, '#ffffff', x + 0.32, y + 0.34, z - 0.1, g); // receipt
    box(0.14, 0.04, 0.24, '#111', x - 0.55, y + 0.02, z + 0.12, g); // card machine
    plane(0.1, 0.07, new THREE.MeshBasicMaterial({color: '#74c0fc'}), x - 0.55, y + 0.045, z + 0.08, g);
  };
  const shopMat = {wall: tm('#f4ead6'), side: tm('#e6d3ae'), roof: tm('#c97b4a'), post: tm('#6b4a2a')};
  MSHOPS.forEach((d, i) => {
    const g = new THREE.Group(); g.position.set(mkFront(d.side), 0, d.z); g.rotation.y = d.side > 0 ? Math.PI / 2 : -Math.PI / 2; M.add(g);
    box(7.6, 3.8, 0.3, '#f4ead6', 0, 1.9, -9, g);
    for (const x of [-3.8, 3.8]) box(0.3, 3.8, 9, '#e6d3ae', x, 1.9, -4.5, g);
    for (const x of [-3.75, 3.75]) box(0.45, 3.8, 0.45, '#6b4a2a', x, 1.9, 0, g);
    box(8, 0.3, 9.3, '#c97b4a', 0, 3.95, -4.5, g);
    box(7.6, 0.5, 0.3, '#2a2d34', 0, 3.55, 0, g);
    const aw = new THREE.Mesh(new THREE.BoxGeometry(8, 0.06, 1.8), toon({map: canvasTex(256, 64, (c) => { for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#fff' : d.bg; c.fillRect(k * 32, 0, 32, 64); } })}));
    aw.position.set(0, 3.25, 0.85); aw.rotation.x = 0.42; aw.castShadow = true; g.add(aw);
    box(7.2, 1.95, 0.14, '#ffffff', 0, 4.75, 0.25, g);
    { const o = MK_OWN[i], tt = mkTitle(i, d.word);
      const L = o ? [{text: tt, y: 100, color: '#fff', font: `900 ${tt.length > 14 ? 78 : tt.length > 9 ? 100 : 120}px ${FONT}`}, {text: o.h, y: 206, color: '#ffe066', font: `700 50px Arial`, dir: 'ltr'}] : [{text: d.word, y: 132, color: '#fff', font: `900 150px ${FONT}`}];
      plane(7, 1.75, new THREE.MeshBasicMaterial({map: textBoard(1024, 256, d.bg, L)}), 0, 4.75, 0.33, g, 0); }
    // interior: counter, back shelves with goods
    box(5, 1, 1, '#a0784f', 0, 0.5, -5, g);
    const lamp = new THREE.PointLight('#fff1d6', 14, 11, 1.6); lamp.position.set(0, 3.3, -4.5); lamp.visible = false; shopLamps.push(lamp); g.add(lamp);
    box(6.4, 2.6, 0.5, '#8c6a45', 0, 1.6, -8.6, g);
    for (const y of [0.9, 1.7, 2.5]) box(6.2, 0.08, 0.7, '#6b4a2a', 0, y, -8.2, g);
    if (d.word === 'خضار') { const K = ['tomato', 'apple', 'orange', 'grapes', 'banana', 'cucumber']; for (let k = 0; k < 9; k++) { const c = new THREE.Group(); c.position.set(-2.1 + (k % 3) * 2.1, 0.95 + Math.floor(k / 3) * 0.8, -8.15); c.scale.setScalar(0.85); g.add(c); produceCrate(K[k % K.length], 0, 0, 0, c, 4, 2, 0.24); c.children[0].rotation.x = 0; } }
    else if (d.word === 'مطعم') { for (const y of [0.9, 1.7, 2.5]) for (let k = 0; k < 6; k++) { const x = -2.6 + k * 1.04; if ((k + y * 10) % 2 < 1) { mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.28, 14), tm('#ced4da'), [x, y + 0.16, -8.1], [1, 1, 1], g); mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.03, 14), tm('#868e96'), [x, y + 0.31, -8.1], [1, 1, 1], g); } else for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.025, 14), tm('#f8f9fa'), [x, y + 0.03 + i * 0.03, -8.1], [1, 1, 1], g); } }
    else if (d.word === 'جوالات') { for (const y of [0.9, 1.7]) for (let k = 0; k < 12; k++) phoneBox(-2.75 + k * 0.5, y, -8.1, g, k); }
    else if (d.word === 'ملابس') { for (const y of [1.7, 2.5]) for (let k = 0; k < 6; k++) folded(-2.6 + k * 1.04, y, -8.1, g, [['#f8f9fa', '#dee2e6', '#f8f9fa'], ['#1c7ed6', '#74c0fc', '#1c7ed6'], ['#2A2D34', '#495057', '#2A2D34'], ['#e64980', '#f783ac', '#e64980'], ['#ffd43b', '#fab005', '#ffd43b'], ['#2f9e44', '#69db7c', '#2f9e44']][k]); for (let k = 0; k < 7; k++) shoes(-2.7 + k * 0.9, 0.9, -8.1, g, ['#212529', '#8f5b3a', '#f8f9fa', '#1c7ed6', '#c92a2a', '#495057', '#e0b23a'][k]); }
    else if (d.word === 'حلويات') { for (const y of [0.9, 1.7, 2.5]) for (let k = 0; k < 5; k++) { const x = -2.6 + k * 1.3; if (y < 1.5) SWEETS.choc(x, y + 0.04, -8.1, g, ['#c92a2a', '#5c3d1e', '#7048e8', '#1c7ed6', '#e64980'][k]); else if (y < 2) SWEETS.jar(x, y + 0.04, -8.1, g, [['#f03e3e', '#ffd43b'], ['#69db7c', '#ffffff'], ['#e599f7', '#4dabf7'], ['#ff922b', '#f8f9fa'], ['#5c3d1e', '#e0b23a']][k]); else SWEETS.cake(x, y + 0.04, -8.1, g, 0.6); } }
    else if (d.word === 'عطور') { for (const y of [0.9, 1.7, 2.5]) for (let k = 0; k < 9; k++) bottle(-2.7 + k * 0.68, y + 0.04, -8.1, g, (k + y * 10) % 4 | 0, PERF[(k + Math.round(y * 3)) % PERF.length], 1.25); }
    else if (d.word === 'ملحمة') { for (let k = 0; k < 18; k++) { const j = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.36, 10), tm(['#c92a2a', '#f08c00', '#fab005', '#5c940d', '#8f5b3a', '#e8590c'][k % 6])); j.position.set(-2.6 + (k % 6) * 1.04, 1.1 + Math.floor(k / 6) * 0.8, -8.1); g.add(j); const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 10), tm('#dee2e6')); lid.position.set(j.position.x, j.position.y + 0.21, -8.1); g.add(lid); } }
    else if (d.word === 'بقالة') { [0.9, 1.7, 2.5].forEach((y, r) => { const kind = ['cereal', 'can', 'bottle'][r], n = kind === 'cereal' ? 18 : 30; for (let i = 0; i < n; i++) GROC[kind](-1.7 + i * (4.8 / n), y + 0.02, -8.1, g, i + r * 3, 0); }); }
    else for (let k = 0; k < 15; k++) { const c = d.goods[k % d.goods.length]; box(0.6, 0.45, 0.4, c, -2.6 + (k % 5) * 1.3, 1.17 + Math.floor(k / 5) * 0.8, -8.1, g); }
    if (d.word === 'خضار') {
      // two tiered stands (low crates in front, high at the back) on each side, the middle left free to walk to the counter
      const SL = [[-1, ['tomato', 'cucumber'], ['apple', 'grapes']], [1, ['banana', 'pineapple'], ['orange', 'apple']]];
      for (const [s, front, back] of SL) {
        for (const [y, z] of [[0.42, -1.9], [0.86, -2.85]]) { box(2.3, 0.08, 0.95, '#8c6a45', s * 2.6, y, z, g); for (const lx of [-1.05, 1.05]) box(0.08, y, 0.08, '#6b4a2a', s * 2.6 + lx, y / 2, z + 0.4, g); }
        front.forEach((k, j) => k === 'pineapple' ? produceCrate(k, s * (2.05 + j * 1.1), 0.46, -1.9, g, 2, 2, 0.42) : produceCrate(k, s * (2.05 + j * 1.1), 0.46, -1.9, g));
        back.forEach((k, j) => produceCrate(k, s * (2.05 + j * 1.1), 0.9, -2.85, g));
      }
      // watermelons piled on a pallet by the door, one cut open
      box(1.2, 0.12, 1, '#a0784f', -2.7, 0.06, -0.7, g);
      for (let k = 0; k < 5; k++) PRODUCE.melon([-3.0 + (k % 3) * 0.32, 0.36 + Math.floor(k / 3) * 0.36, -0.85 + (k % 2) * 0.32], g);
      { const half = new THREE.Group(); half.position.set(-2.5, 0.42, -0.35); g.add(half);
        mesh(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M_.melon, [0, 0, 0], [0.3, 0.24, 0.24], half, [Math.PI, 0, 0]);
        const cut = plane(0.58, 0.46, new THREE.MeshBasicMaterial({map: canvasTex(128, 100, (c) => { c.fillStyle = '#2b8a3e'; c.beginPath(); c.ellipse(64, 50, 62, 48, 0, 0, 7); c.fill(); c.fillStyle = '#f5f5dc'; c.beginPath(); c.ellipse(64, 50, 56, 43, 0, 0, 7); c.fill(); c.fillStyle = '#e8384f'; c.beginPath(); c.ellipse(64, 50, 52, 39, 0, 0, 7); c.fill(); c.fillStyle = '#212529'; for (let i = 0; i < 18; i++) c.fillRect(30 + (i * 37) % 70, 24 + (i * 23) % 52, 4, 6); }), transparent: true}), 0, 0.005, 0, half); void cut; }
      digitalScale(-1.3, 1.0, -5, g); cashier(1.2, 1.0, -5, g);
    }
    if (d.word === 'ملحمة') { // display fridge with glass
      box(5.4, 1.1, 1.4, '#e9ecef', 0, 0.55, -1.6, g);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.8, 1.1), new THREE.MeshBasicMaterial({color: '#a5d8ff', transparent: true, opacity: 0.45})); gl.position.set(0, 1.45, -1.5); g.add(gl);
      if (d.word === 'ملحمة') {
        gl.material.opacity = 0.22;
        // trays: steaks, mince, chickens, ribs, kofta
        [-2.05, -1.03, 0, 1.03, 2.05].forEach((x) => box(0.92, 0.04, 0.7, '#f8f9fa', x, 1.12, -1.5, g));
        MEAT.steak(-2.25, 1.14, -1.6, g, 0.3); MEAT.steak(-1.9, 1.14, -1.35, g, -0.2); MEAT.steak(-2.1, 1.17, -1.4, g, 0.1);
        MEAT.mince(-1.03, 1.16, -1.5, g);
        MEAT.chicken(-0.15, 1.14, -1.6, g, 0.2); MEAT.chicken(0.2, 1.14, -1.35, g, -0.3);
        MEAT.ribs(1.03, 1.14, -1.45, g);
        MEAT.kofta(2.05, 1.14, -1.6, g); MEAT.kofta(2.05, 1.14, -1.35, g);
        // price tags
        ['٤٥', '٣٨', '٢٢', '٥٢', '٣٥'].forEach((p, k) => plane(0.3, 0.14, new THREE.MeshBasicMaterial({map: textBoard(128, 60, '#ffffff', [{text: p + ' ر.س', y: 32, color: '#c92a2a', font: `900 34px ${FONT}`}], '#c92a2a')}), -2.05 + k * 1.03, 1.0, -0.88, g, 0));
      } else for (let k = 0; k < 4; k++) box(0.8, 0.3, 0.6, d.goods[k % d.goods.length], -1.8 + k * 1.2, 1.2, -1.5, g);
    }
    if (d.word === 'ملحمة') {
      // hanging rail behind the counter: lamb halves and legs on hooks
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 6.4, 8), tm('#adb5bd')); rail.rotation.z = Math.PI / 2; rail.position.set(0, 3.35, -6.9); g.add(rail);
      for (const x of [-3.1, 3.1]) box(0.08, 0.45, 0.08, '#868e96', x, 3.55, -6.9, g);
      MEAT.carcass(-2.3, -6.9, g); MEAT.leg(-1.3, -6.9, g); MEAT.carcass(-0.2, -6.9, g); MEAT.leg(0.9, -6.9, g); MEAT.carcass(2.1, -6.9, g);
      // counter: scale, chopping block + cleaver, cashier
      digitalScale(-1.5, 1.0, -5, g);
      { const blk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 16), tm('#a0784f')); blk.position.set(0, 1.1, -5); g.add(blk); box(0.08, 0.02, 0.36, '#ced4da', 0.1, 1.22, -5, g); box(0.06, 0.05, 0.18, '#343a40', 0.1, 1.22, -4.72, g); }
      cashier(1.4, 1.0, -5, g);
    }
    if (d.word === 'بقالة') {
      gondola(-3.2, g, 0); gondola(3.2, g, 2);
      // upright drinks fridge with glass doors in the back-left corner
      { const f = new THREE.Group(); f.position.set(-2.6, 0, -7.0); f.rotation.y = Math.PI / 2; g.add(f);
        box(1.6, 2.2, 0.8, '#dee2e6', 0, 1.1, 0, f); box(1.5, 2.0, 0.05, '#212529', 0, 1.1, 0.38, f);
        for (const [y, kind] of [[0.25, 'bottle'], [0.75, 'can'], [1.25, 'bottle'], [1.7, 'carton']]) { box(1.4, 0.02, 0.6, '#f8f9fa', 0, y, 0, f); for (let i = 0; i < 10; i++) GROC[kind](-0.62 + i * 0.138, y + 0.01, 0.15, f, i, 0); }
        mesh(new THREE.BoxGeometry(1.44, 1.9, 0.02), glassMat('#d0ebff', 0.25), [0, 1.1, 0.42], [1, 1, 1], f);
        box(0.02, 1.9, 0.03, '#868e96', 0, 1.1, 0.43, f); for (const x of [-0.08, 0.08]) box(0.03, 0.4, 0.04, '#adb5bd', x, 1.2, 0.46, f);
        const glow = plane(1.4, 0.18, new THREE.MeshBasicMaterial({map: textBoard(256, 34, '#1c7ed6', [{text: 'مشروبات باردة', y: 18, color: '#fff', font: `900 24px ${FONT}`}], '#1c7ed6')}), 0, 2.08, 0.43, f, 0); void glow; }
      // by the door: rice sacks and packs of water
      for (let i = 0; i < 4; i++) { const sk = mesh(PG.sph, toon({map: canvasTex(32, 32, (c) => { c.fillStyle = '#f1e3c6'; c.fillRect(0, 0, 32, 32); c.fillStyle = '#c92a2a'; c.fillRect(0, 12, 32, 7); })}), [2.8 - (i % 2) * 0.45, 0.16 + Math.floor(i / 2) * 0.26, -0.55], [0.21, 0.13, 0.16], g); void sk; }
      for (let p = 0; p < 2; p++) for (let i = 0; i < 6; i++) GROC.bottle(-2.95 + (i % 3) * 0.1 + p * 0.38, 0.02 + Math.floor(i / 3) * 0.26, -0.55 + Math.floor(i / 3) * 0, g, 0);
      // counter: scale, cashier, a rack of sweets and a basket of bread
      digitalScale(1.4, 1.0, -5, g); cashier(-1.2, 1.0, -5, g);
      { box(0.5, 0.5, 0.2, '#e03131', 0.2, 1.25, -5.2, g); for (let i = 0; i < 12; i++) box(0.09, 0.06, 0.04, ['#ffd43b', '#69db7c', '#4dabf7', '#f783ac'][i % 4], 0.05 + (i % 4) * 0.1, 1.1 + Math.floor(i / 4) * 0.13, -5.08, g); }
      { mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.14, 12), tm('#a0784f'), [-2.0, 1.07, -5], [1, 1, 1], g); for (let i = 0; i < 4; i++) mesh(PG.cap, tm('#d9a35a'), [-2.12 + i * 0.08, 1.18, -5], [1.1, 0.9, 1.1], g, [Math.PI / 2, 0, 0.2]); }
    }
    if (d.word === 'مطعم') { // oven, hood, chimney, two tables
      box(2.6, 1.4, 1.4, '#495057', 0, 0.7, -7.6, g); box(2.8, 0.6, 1.6, '#ced4da', 0, 2.7, -7.6, g);
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 3.6, 12), tm('#adb5bd')); ch.position.set(0, 4.6, -7.6); ch.castShadow = true; g.add(ch);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.5, 0.4, 12), tm('#868e96')); cap.position.set(0, 6.5, -7.6); g.add(cap);
      // dining area: four tables with chairs, food and hanging lamps (middle left free to walk to the counter)
      diningTable(-2.4, -1.5, g, (x, y, z) => { FOOD.kabsa(x, y, z, g); FOOD.cup(x + 0.36, y, z - 0.3, g, '#1c7ed6'); });
      diningTable(2.4, -1.5, g, (x, y, z) => { FOOD.tray(x, y, z, g); FOOD.burger(x - 0.1, y + 0.02, z, g); FOOD.fries(x + 0.12, y + 0.02, z - 0.05, g); FOOD.cup(x + 0.3, y, z + 0.25, g); });
      diningTable(-2.4, -3.3, g, (x, y, z) => { FOOD.wrap(x - 0.1, y, z + 0.1, g); FOOD.wrap(x + 0.12, y, z - 0.1, g); FOOD.cup(x + 0.3, y, z + 0.28, g, '#2f9e44'); });
      diningTable(2.4, -3.3, g, (x, y, z) => { FOOD.kabsa(x, y, z, g); FOOD.cup(x - 0.36, y, z + 0.3, g, '#e8590c'); });
      // kitchen behind the counter: shawarma spit with its heater, a fryer; the oven + hood above stay
      { const sp = new THREE.Group(); sp.position.set(-2.0, 1.0, -6.5); g.add(sp);
        box(0.7, 0.06, 0.7, '#adb5bd', 0, 0, 0, sp); box(0.03, 1.4, 0.03, '#ced4da', 0, 0.7, 0, sp);
        const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.85, 14), toon({map: meatConeTex})); cone.position.y = 0.62; sp.add(cone); spits.push(cone);
        box(0.55, 1.0, 0.06, '#495057', 0, 0.62, -0.38, sp); plane(0.45, 0.85, new THREE.MeshBasicMaterial({color: '#ff922b'}), 0, 0.62, -0.345, sp, 0); }
      { box(0.9, 0.95, 0.7, '#ced4da', 2.0, 0.475, -6.6, g); box(0.7, 0.04, 0.5, '#ffd43b', 2.0, 0.96, -6.6, g); for (const x of [1.82, 2.18]) { box(0.16, 0.12, 0.3, '#868e96', x, 1.05, -6.6, g); box(0.02, 0.02, 0.3, '#343a40', x, 1.12, -6.35, g); } }
      // menu board above the back shelves and an «اطلب هنا» sign over the counter
      plane(5.8, 0.82, new THREE.MeshBasicMaterial({map: textBoard(1400, 200, '#2A2D34', [{text: 'كبسة ٢٥  •  شاورما ١٢  •  برجر ١٨  •  بطاطس ٨  •  مشروب ٥', y: 108, color: '#ffe066', font: `900 50px ${FONT}`}], '#F5C343')}), 0, 3.25, -4.55, g, 0); for (const x of [-2.6, 2.6]) box(0.015, 0.3, 0.015, '#343a40', x, 3.8, -4.55, g);
      { const s = plane(1.3, 0.35, new THREE.MeshBasicMaterial({map: textBoard(320, 86, '#e8590c', [{text: 'اطلب هنا 👇', y: 46, color: '#fff', font: `900 44px ${FONT}`}], '#fff')}), 0.4, 2.55, -4.7, g, 0); void s; box(0.01, 0.3, 0.01, '#343a40', -0.15, 2.8, -4.7, g); box(0.01, 0.3, 0.01, '#343a40', 0.95, 2.8, -4.7, g); }
      // counter: cashier and a ready order on a tray
      cashier(1.6, 1.0, -5, g); FOOD.tray(-0.1, 1.0, -5, g); FOOD.burger(-0.2, 1.02, -5, g); FOOD.fries(0.05, 1.02, -5.05, g); FOOD.cup(0.18, 1.0, -4.92, g);
      { const st = new THREE.Group(); st.position.set(-1.4, 1.0, -5); g.add(st); for (let i = 0; i < 2; i++) FOOD.wrap(-0.1 + i * 0.2, 0, 0, st); }
      const w = new THREE.Vector3(); ch.getWorldPosition(w);
      chimSmoke = Array.from({length: 8}, (_, k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshBasicMaterial({color: '#ced4da', transparent: true, opacity: 0.4})); m.userData = {x: w.x, z: w.z, k: k / 8}; M.add(m); return m; });
    }
    if (d.word === 'ملابس') {
      rack(-3.25, -1.0, -4.3, g, [['thobe', '#f8f9fa'], ['thobe', '#f1f3f5'], ['thobe', '#e7f5ff'], ['thobe', '#868e96'], ['thobe', '#f8f9fa'], ['thobe', '#dee2e6'], ['thobe', '#495057']]);
      rack(3.25, -1.0, -4.3, g, [['abaya', '#1f1f24'], ['dress', '#e64980'], ['abaya', '#1f1f24'], ['dress', '#4dabf7'], ['shirt', '#ffd43b'], ['shirt', '#69db7c'], ['shirt', '#ff8787']]);
      mannequin(-2.2, -0.9, g, 'thobe'); mannequin(2.2, -0.9, g, 'abaya');
      // a mirror and a fitting-room curtain at the back corners
      box(0.05, 1.8, 0.8, '#6b4a2a', -3.6, 1.3, -6.5, g); const mir = plane(0.7, 1.7, new THREE.MeshBasicMaterial({color: '#d0ebff'}), -3.57, 1.3, -6.5, g, 0); mir.rotation.y = Math.PI / 2;
      { const cur = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.04), toon({map: canvasTex(64, 64, (c) => { c.fillStyle = '#5f3dc4'; c.fillRect(0, 0, 64, 64); c.fillStyle = 'rgba(0,0,0,0.18)'; for (let i = 0; i < 64; i += 8) c.fillRect(i, 0, 3, 64); })})); cur.position.set(2.9, 1.15, -6.0); g.add(cur); box(1.5, 0.05, 0.05, '#adb5bd', 2.9, 2.3, -6.0, g); }
      // counter: cashier, folded shirts, shopping bags
      cashier(1.4, 1.0, -5, g); folded(-0.2, 1.0, -5, g, ['#f8f9fa', '#74c0fc', '#ffd43b', '#f8f9fa']); folded(-1.0, 1.0, -5, g, ['#495057', '#e64980', '#69db7c']);
      for (const [x, c] of [[-1.7, '#1c7ed6'], [-2.05, '#2A2D34']]) { box(0.3, 0.38, 0.14, c, x, 1.19, -5.1, g); mesh(new THREE.TorusGeometry(0.07, 0.01, 4, 10, Math.PI), tm('#ffffff'), [x, 1.38, -5.1], [1, 1, 1], g); }
    }
    if (d.word === 'عطور') {
      // glass cabinets along both side walls, full of bottles
      for (const s of [-1, 1]) {
        box(0.9, 0.9, 3.4, '#4a3426', s * 3.2, 0.45, -2.6, g);
        mesh(new THREE.BoxGeometry(0.88, 1.4, 3.36), glassMat('#d0ebff', 0.18), [s * 3.2, 1.6, -2.6], [1, 1, 1], g);
        for (const y of [0.9, 1.55]) { box(0.86, 0.03, 3.3, '#e9ecef', s * 3.2, y, -2.6, g); for (let k = 0; k < 7; k++) bottle(s * (3.0 + (k % 2) * 0.3), y + 0.02, -1.2 - k * 0.42, g, k % 4, PERF[(k + (y > 1 ? 3 : 0)) % PERF.length]); }
      }
      // عطر شرحوت: the hero bottle on a pedestal in the middle, under a spotlight
      box(0.9, 0.9, 0.9, '#f8f9fa', 0, 0.45, -2.2, g); box(0.96, 0.08, 0.96, '#e0b23a', 0, 0.94, -2.2, g);
      { const hb = new THREE.Group(); hb.position.set(0, 0.98, -2.2); g.add(hb);
        mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), glassMat('#ffc078', 0.55), [0, 0.28, 0], [1, 1, 1], hb);
        mesh(new THREE.BoxGeometry(0.36, 0.48, 0.18), tm('#f7a531'), [0, 0.26, 0], [1, 1, 1], hb);
        mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 12), glassMat('#ffc078', 0.6), [0, 0.6, 0], [1, 1, 1], hb);
        mesh(new THREE.BoxGeometry(0.22, 0.16, 0.16), GOLD, [0, 0.72, 0], [1, 1, 1], hb);
        mesh(PG.sph, tm('#2A2D34'), [0, 0.84, 0], [0.06, 0.05, 0.06], hb);
        plane(0.26, 0.26, new THREE.MeshBasicMaterial({map: flagTexP}), 0, 0.3, 0.125, hb, 0); // the logo on the label
        hb.scale.setScalar(1.35);
        plane(0.78, 0.25, new THREE.MeshBasicMaterial({map: textBoard(512, 160, '#2A2D34', [{text: 'عطر شرحوت', y: 84, color: '#F5C343', font: `900 92px ${FONT}`}], '#F5C343')}), 0, 0.5, -1.74, g, 0);
        // small boxes of the perfume around the pedestal foot
        for (const [x, z] of [[-0.62, -2.0], [0.62, -2.0]]) { box(0.24, 0.34, 0.16, '#f7a531', x, 0.17, z, g); plane(0.16, 0.16, new THREE.MeshBasicMaterial({map: flagTexP}), x, 0.2, z + 0.085, g, 0); }
        const spot = new THREE.PointLight('#fff4d6', 6, 3, 1.4); spot.position.set(0, 2.4, -1.8); spot.visible = false; shopLamps.push(spot); g.add(spot);
      }
      // poster on the side wall
      { const ps = plane(1.6, 1.1, new THREE.MeshBasicMaterial({map: textBoard(512, 352, '#F39A2B', [{text: 'جديد ✨', y: 115, color: '#2A2D34', font: `900 76px ${FONT}`}, {text: 'عطر شرحوت', y: 235, color: '#ffffff', font: `900 96px ${FONT}`}], '#2A2D34')}), -3.62, 2.75, -2.6, g, 0); ps.rotation.y = Math.PI / 2; }
      // counter: cashier, gift bags and an incense burner with smoke
      cashier(1.4, 1.0, -5, g);
      for (const [x, c] of [[-0.3, '#7048e8'], [0.15, '#f7a531']]) { box(0.3, 0.36, 0.14, c, x, 1.18, -5.1, g); mesh(new THREE.TorusGeometry(0.07, 0.01, 4, 10, Math.PI), tm('#212529'), [x, 1.36, -5.1], [1, 1, 1], g); }
      { const mb = new THREE.Group(); mb.position.set(-1.4, 1.0, -5); g.add(mb); mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.22, 8), GOLD, [0, 0.11, 0], [1, 1, 1], mb); mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.12, 8), GOLD, [0, 0.28, 0], [1, 1, 1], mb); mesh(new THREE.ConeGeometry(0.1, 0.18, 8), GOLD, [0, 0.43, 0], [1, 1, 1], mb);
        const w = new THREE.Vector3(); mb.getWorldPosition(w);
        for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({color: '#f1f3f5', transparent: true, opacity: 0.5})); m.userData = {x: w.x, y: w.y + 0.5, z: w.z, k: k / 6}; M.add(m); incense.push(m); } }
    }
    if (d.word === 'جوالات') {
      // front glass counter: phones on stands, watches and earbuds
      box(5.6, 1.0, 1.2, '#212529', 0, 0.5, -1.6, g); box(5.62, 0.06, 1.22, '#4dabf7', 0, 0.55, -1.6, g);
      mesh(new THREE.BoxGeometry(5.4, 0.45, 1.0), glassMat('#e7f5ff', 0.18), [0, 1.23, -1.6], [1, 1, 1], g);
      for (let k = 0; k < 10; k++) phone(-2.4 + k * 0.53, 1.01, -1.45, g, k);
      for (let k = 0; k < 6; k++) watch(-2.3 + k * 0.92, 1.01, -1.85, g, ['#f8f9fa', '#212529', '#e64980', '#1c7ed6', '#e0b23a', '#69db7c'][k]);
      for (let k = 0; k < 5; k++) buds(-1.9 + k * 0.92, 1.01, -1.85, g);
      // side wall displays: rows of demo phones and tablets with price tags
      for (const s of [-1, 1]) {
        box(0.5, 1.0, 3.3, '#f1f3f5', s * 3.4, 0.5, -2.6, g); box(0.08, 1.7, 3.3, '#2A2D34', s * 3.66, 1.85, -2.6, g);
        const wall = new THREE.Group(); wall.position.set(s * 3.3, 0, -2.6); wall.rotation.y = -s * Math.PI / 2; g.add(wall);
        for (let k = 0; k < 6; k++) phone(-1.3 + k * 0.52, 1.0, 0, wall, k + (s > 0 ? 3 : 0), -0.3);
        for (let k = 0; k < 3; k++) tablet(-1.0 + k * 1.0, 1.65, -0.25, wall, k + 2);
        ['٨٩٩', '١٢٩٩', '٦٤٩'].forEach((p, k) => plane(0.4, 0.14, new THREE.MeshBasicMaterial({map: textBoard(160, 56, '#ffffff', [{text: p + ' ر.س', y: 30, color: '#1c7ed6', font: `900 30px ${FONT}`}], '#1c7ed6')}), -1.0 + k * 1.0, 0.93, 0.26, wall, 0));
      }
      // back wall: accessory pegboard (cases, chargers, headphones) above boxed phones
      { const peg = plane(6.2, 1.2, toon({map: canvasTex(128, 32, (c) => { c.fillStyle = '#e9ecef'; c.fillRect(0, 0, 128, 32); c.fillStyle = '#adb5bd'; for (let x = 4; x < 128; x += 8) for (let y = 4; y < 32; y += 8) c.fillRect(x, y, 2, 2); })}), 0, 2.55, -8.3, g, 0); void peg;
        for (let k = 0; k < 9; k++) { const x = -2.6 + k * 0.65; box(0.012, 0.12, 0.012, '#868e96', x, 2.9, -8.25, g);
          if (k % 3 === 0) { mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 16, Math.PI), tm(['#212529', '#e64980', '#4dabf7'][k % 3 ? 1 : (k / 3) % 3]), [x, 2.7, -8.2], [1, 1, 1], g); box(0.05, 0.09, 0.05, '#212529', x - 0.11, 2.62, -8.2, g); box(0.05, 0.09, 0.05, '#212529', x + 0.11, 2.62, -8.2, g); }
          else if (k % 3 === 1) { box(0.14, 0.26, 0.03, ['#ffd43b', '#69db7c', '#e599f7', '#ff8787'][k % 4], x, 2.7, -8.22, g); box(0.1, 0.2, 0.012, '#f8f9fa', x, 2.68, -8.2, g); }
          else { box(0.12, 0.14, 0.04, '#f8f9fa', x, 2.75, -8.2, g); const cb = mesh(new THREE.TorusGeometry(0.06, 0.008, 4, 12), tm('#f8f9fa'), [x, 2.55, -8.2], [1, 1, 1], g); void cb; } }
      }
      // a promo sign on the side wall
      { const ps = plane(1.6, 0.8, new THREE.MeshBasicMaterial({map: textBoard(512, 256, '#1c7ed6', [{text: 'عروض 📱', y: 80, color: '#ffffff', font: `900 80px ${FONT}`}, {text: 'جوالات • ساعات • سماعات', y: 180, color: '#ffe066', font: `800 44px ${FONT}`}], '#ffffff')}), 3.6, 3.0, -2.6, g, 0); ps.rotation.y = -Math.PI / 2; }
      // counter: cashier, a couple of phone boxes and a charging dock
      cashier(1.4, 1.0, -5, g); phoneBox(-0.3, 1.0, -5, g, 1); phoneBox(-0.6, 1.0, -5.05, g, 4); tablet(-1.6, 1.0, -5, g, 0);
    }
    if (d.word === 'حلويات') {
      // glass display counter with trays
      box(5.6, 1.1, 1.4, '#fff0f6', 0, 0.55, -1.6, g); box(5.62, 0.1, 1.42, '#e64980', 0, 0.3, -1.6, g);
      mesh(new THREE.BoxGeometry(5.4, 0.8, 1.1), glassMat('#e7f5ff', 0.2), [0, 1.45, -1.5], [1, 1, 1], g);
      SWEETS.kunafa(-2.25, 1.1, -1.5, g); SWEETS.baklava(-1.25, 1.1, -1.5, g); SWEETS.basbousa(-0.25, 1.1, -1.5, g); SWEETS.donuts(0.75, 1.1, -1.5, g); SWEETS.cupcakes(1.8, 1.1, -1.5, g);
      ['كنافة', 'بقلاوة', 'بسبوسة', 'دونات', 'كب كيك'].forEach((n, k) => plane(0.5, 0.15, new THREE.MeshBasicMaterial({map: textBoard(200, 60, '#ffffff', [{text: n, y: 32, color: '#d6336c', font: `900 34px ${FONT}`}], '#e64980')}), -2.25 + k * 1.02, 0.95, -0.88, g, 0));
      // a big cake on a stand by the side wall, lollipop bunch on the other side
      box(0.9, 1.0, 0.9, '#fff0f6', -3.0, 0.5, -3.4, g); SWEETS.cake(-3.0, 1.0, -3.4, g, 1.5);
      box(0.6, 0.9, 0.6, '#f8f9fa', 3.1, 0.45, -3.4, g); for (let i = 0; i < 9; i++) SWEETS.lolly(3.1 + Math.cos(i * 0.7) * 0.18, 0.9, -3.4 + Math.sin(i * 0.7) * 0.18, g, ['#f03e3e', '#ffd43b', '#4dabf7', '#69db7c', '#e599f7'][i % 5]);
      // counter: cashier, maamoul tray, candy jar
      cashier(1.4, 1.0, -5, g); SWEETS.maamoul(-1.2, 1.0, -5, g); SWEETS.jar(0.2, 1.0, -5, g, ['#f03e3e', '#ffd43b', '#4dabf7']);
    }
  });
  // covered walkway: posts + striped fabric roof
  for (const z of [-44.5, -36.5, -28.5, -20.5, -12.5]) for (const x of [78.7, 89.3]) box(0.35, 6.6, 0.35, '#8c6a45', x, 3.3, z, M);
  const canopy = toon({map: canvasTex(64, 256, (g) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#e9b949' : '#fbf3df'; g.fillRect(0, k * 32, 64, 32); } }), side: THREE.DoubleSide});
  for (const sd of [1, -1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.15, 34), canopy); m.position.set(MK.ax - sd * 3.25, 7.45, -28.5); m.rotation.z = sd * 0.17; m.castShadow = true; M.add(m); }
  // ATM + cameras
  { const g = new THREE.Group(); g.position.set(80.3, 0, -12.2); M.add(g); box(1.1, 2.2, 0.8, '#1971c2', 0, 1.1, 0, g); plane(0.7, 0.45, new THREE.MeshBasicMaterial({color: '#99e9f2'}), 0, 1.55, 0.41, g, 0); plane(0.9, 0.2, new THREE.MeshBasicMaterial({color: '#fff'}), 0, 2.05, 0.41, g, 0); }
  for (const [x, z] of [[78.7, -12.5], [89.3, -12.5], [78.7, -28.5], [89.3, -28.5]]) { const g = new THREE.Group(); g.position.set(x + (x < MK.ax ? 0.5 : -0.5), 5.6, z); g.rotation.y = x < MK.ax ? 0.6 : Math.PI - 0.6; M.add(g); box(0.7, 0.35, 0.35, '#f8f9fa', 0, 0, 0, g); }
  // entrance arch with the market's name and who chose it
  { const g = new THREE.Group(); g.position.set(MK.ax, 0, -10.8); M.add(g);
    for (const x of [-6.6, 6.6]) box(0.9, 9.2, 0.9, '#2A2D34', x, 4.6, 0, g);
    box(14.4, 3.6, 0.6, '#2A2D34', 0, 9.4, 0, g);
    const face = textBoard(1536, 384, '#2A2D34', [{text: marketName.n, y: 160, color: '#F5C343', font: `900 170px ${FONT}`}, {text: marketName.h, y: 300, color: '#ffffff', font: '700 58px Arial, sans-serif', dir: 'ltr'}], '#F5C343');
    for (const s of [1, -1]) { const m = plane(13.6, 3.4, new THREE.MeshBasicMaterial({map: face}), 0, 9.4, s * 0.31, g, 0); if (s < 0) m.rotation.y = Math.PI; }
  }
  // shoppers walking up and down the aisle (a mix of men, women and children)
  for (let i = 0; i < 16; i++) { const p = PEOPLE(MIX[i], 'mk' + i); M.add(p.g); mkWalkers.push({p, x: 80.6 + random('mwx' + i) * 6.8, z0: -12 - random('mwz' + i) * 34, v: (random('mwv' + i) < 0.5 ? -1 : 1) * (0.9 + random('mws' + i) * 0.5)}); }
}
// ---------- شرحوت and his goat walking around the city (from brand/sharhout_character_sheet.png) ----------
// hard hat, orange hoodie with the blue badge, tool belt + wrench, navy trousers, white shoes, simple face with pink
// cheeks, a lightbulb that pops up above his head now and then; the little white goat with the orange bandana trots on
// his left. They loop the main street's sidewalks, crossing at the zebra crossings.
const SHAR = (() => {
  const pp = (geo, mat, p, s = [1, 1, 1], r = [0, 0, 0], parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); m.castShadow = true; parent.add(m); return m; };
  const lathe = (pts, seg = 20, p0 = 0, pl = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, p0, pl);
  const SPH = new THREE.SphereGeometry(1, 18, 14), CAP = new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), LIMB = new THREE.CylinderGeometry(1, 0.88, 1, 12), BOX = new THREE.BoxGeometry(1, 1, 1), CONE = new THREE.ConeGeometry(1, 1, 10);
  const C = {hood: tm('#F39A2B'), hoodDark: tm('#d97f22'), skin: tm('#e9b48c'), hat: tm('#F5C343'), hatDark: tm('#dba52e'), jeans: tm('#2A2D34'), white: tm('#f8f9fa'), sole: tm('#ced4da'), belt: tm('#6e4426'), pouch: tm('#8a5a34'), blue: tm('#2F6FD6'), ink: tm('#1b1b1f'), iris: tm('#3b2a1c'), sclera: tm('#fbfbf8'), lip: tm('#b0605a'), cheek: tm('#eaa0a0'), steel: tm('#9AA3A9'), hair: tm('#2a1d14')};
  // --- شرحوت: same design as the character sheet, with real proportions ---
  const s = new THREE.Group();
  const legs = [], arms = [];
  for (const sd of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(sd * 0.1, 0.86, 0); s.add(hip);
    pp(LIMB, C.jeans, [0, -0.21, 0], [0.08, 0.42, 0.08], [0, 0, 0], hip);
    const knee = new THREE.Group(); knee.position.y = -0.42; hip.add(knee);
    pp(LIMB, C.jeans, [0, -0.2, 0], [0.07, 0.4, 0.07], [0, 0, 0], knee);
    pp(BOX, C.white, [0, -0.41, 0.045], [0.11, 0.08, 0.27], [0, 0, 0], knee); pp(BOX, C.sole, [0, -0.45, 0.045], [0.115, 0.025, 0.28], [0, 0, 0], knee); // sneakers
    legs.push(hip);
  }
  pp(lathe([[0.001, 0.82], [0.22, 0.82], [0.23, 0.95], [0.235, 1.12], [0.26, 1.3], [0.25, 1.4], [0.15, 1.47], [0.07, 1.5], [0.001, 1.5]]), C.hood, [0, 0, 0], [1, 1, 0.74], [0, 0, 0], s); // hoodie
  pp(lathe([[0.2, 0], [0.17, 0.1], [0.1, 0.16]], 16, Math.PI * 0.6, Math.PI * 0.8), C.hoodDark, [0, 1.43, -0.03], [1, 1, 0.9], [0, 0, 0], s); // hood lying behind the neck
  pp(BOX, C.hoodDark, [0, 0.98, 0.17], [0.28, 0.13, 0.02], [0, 0, 0], s);                                       // kangaroo pocket
  for (const sd of [-1, 1]) pp(LIMB, C.white, [sd * 0.05, 1.32, 0.175], [0.006, 0.14, 0.006], [0, 0, 0], s); // drawstrings
  pp(new THREE.CylinderGeometry(0.065, 0.065, 0.012, 24), C.blue, [0, 1.2, 0.18], [1, 1, 1], [Math.PI / 2, 0, 0], s); // the blue badge
  pp(new THREE.CylinderGeometry(0.025, 0.025, 0.014, 16), C.white, [0, 1.2, 0.186], [1, 1, 1], [Math.PI / 2, 0, 0], s);
  pp(new THREE.CylinderGeometry(0.235, 0.235, 0.06, 20), C.belt, [0, 0.86, 0], [1, 1, 0.76], [0, 0, 0], s);    // tool belt
  pp(BOX, C.hat, [0, 0.86, 0.178], [0.055, 0.045, 0.01], [0, 0, 0], s);
  for (const sd of [-1, 1]) pp(BOX, C.pouch, [sd * 0.18, 0.78, 0.1], [0.09, 0.13, 0.07], [0, sd * 0.4, 0], s);   // pouches
  pp(LIMB, C.steel, [0.2, 0.7, 0.14], [0.016, 0.22, 0.016], [0, 0, 0.08], s); pp(new THREE.TorusGeometry(0.03, 0.011, 6, 12, Math.PI * 1.6), C.steel, [0.21, 0.57, 0.14], [1, 1, 1], [0, 0, -0.6], s); // wrench
  for (const sd of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sd * 0.27, 1.38, 0); s.add(sh);
    pp(SPH, C.hood, [-sd * 0.01, 0, 0], [0.065, 0.06, 0.065], [0, 0, 0], sh);
    pp(LIMB, C.hood, [0, -0.15, 0], [0.058, 0.3, 0.058], [0, 0, 0], sh);
    const el = new THREE.Group(); el.position.y = -0.3; el.rotation.x = -0.2; sh.add(el);
    pp(LIMB, C.hood, [0, -0.13, 0], [0.052, 0.26, 0.052], [0, 0, 0], el);
    pp(LIMB, C.hoodDark, [0, -0.255, 0], [0.054, 0.04, 0.054], [0, 0, 0], el); // cuff
    pp(SPH, C.skin, [0, -0.33, 0.005], [0.04, 0.07, 0.024], [0, 0, 0], el); pp(SPH, C.skin, [sd * -0.032, -0.31, 0.015], [0.015, 0.03, 0.015], [0, 0, 0.5], el); // hand + thumb
    sh.rotation.z = sd * 0.06; arms.push(sh);
  }
  pp(new THREE.CylinderGeometry(0.05, 0.057, 0.1, 12), C.skin, [0, 1.52, 0], [1, 1, 1], [0, 0, 0], s);         // neck
  const head = new THREE.Group(); head.position.y = 1.66; s.add(head);
  // face like the character sheet: round face framed by the orange hood, dot eyes with a glint, arched brows,
  // a tiny nose and a clear open smile showing the teeth (no moustache, no cheeks)
  pp(SPH, C.skin, [0, 0, 0.005], [0.105, 0.12, 0.112], [0, 0, 0], head);
  pp(SPH, C.skin, [0, -0.055, 0.03], [0.08, 0.065, 0.08], [0, 0, 0], head);
  pp(SPH, C.hood, [0, -0.01, -0.03], [0.13, 0.148, 0.125], [0, 0, 0], head);                                  // hood up around the face
  const ink = tm('#2A2D34'), glint = new THREE.MeshBasicMaterial({color: '#ffffff'});
  for (const sd of [-1, 1]) {
    pp(SPH, ink, [sd * 0.038, 0.002, 0.108], [0.014, 0.02, 0.008], [0, 0, 0], head);                          // dot eyes
    pp(SPH, glint, [sd * 0.038 - 0.004, 0.009, 0.1155], [0.004, 0.004, 0.002], [0, 0, 0], head);
    pp(new THREE.TorusGeometry(0.02, 0.0035, 6, 14, Math.PI * 0.75), ink, [sd * 0.04, 0.026, 0.1148], [1, 0.75, 1], [-0.15, 0, Math.PI * 0.125], head); // arched brows
  }
  pp(SPH, tm('#dda27a'), [0, -0.012, 0.117], [0.011, 0.009, 0.008], [0, 0, 0], head);                         // tiny nose
  { // open smile: dark mouth; the white teeth follow its shape: a top row under the flat lip and a row along the curve at the bottom (no tongue)
    const mg = new THREE.Group(); mg.position.set(0, -0.045, 0.113); mg.rotation.x = -0.35; head.add(mg);
    const off = (c, f = -2) => new THREE.MeshLambertMaterial({color: c, emissive: c, emissiveIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f * 2});
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.032, 24, Math.PI, Math.PI), tm('#5a1d18')); mouth.scale.y = 0.85; mg.add(mouth);
    const enamel = off('#ffffff', -4), TB = new THREE.BoxGeometry(1, 1, 1);
    const R = 0.032, RY = R * 0.85, ell = (k, a) => [k * R * Math.cos(a), k * RY * Math.sin(a)];
    { const sh = new THREE.Shape(), h = 0.0095, xw = R * Math.sqrt(1 - (h / RY) ** 2) * 0.97; // top row: flat top, sides on the mouth's curve, bottom bowed like the smile
      sh.moveTo(-R * 0.97, -0.0005); sh.lineTo(R * 0.97, -0.0005);
      for (let k = 0; k <= 8; k++) { const y = -0.0005 - h * k / 8; sh.lineTo(R * 0.97 * Math.sqrt(Math.max(0, 1 - (y / RY) ** 2)), y); }
      for (let k = 0; k <= 16; k++) { const x = xw - 2 * xw * k / 16; sh.lineTo(x, -h - 0.0025 * (1 - (x / xw) ** 2)); }
      for (let k = 8; k >= 0; k--) { const y = -0.0005 - h * k / 8; sh.lineTo(-R * 0.97 * Math.sqrt(Math.max(0, 1 - (y / RY) ** 2)), y); }
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), enamel); m.position.z = 0.0012; mg.add(m); }
    { const sh = new THREE.Shape(), a0 = Math.PI * 1.22, a1 = Math.PI * 1.78; // bottom row: a crescent along the curve
      sh.moveTo(...ell(0.95, a0)); for (let k = 1; k <= 20; k++) sh.lineTo(...ell(0.95, a0 + (a1 - a0) * k / 20));
      for (let k = 20; k >= 0; k--) sh.lineTo(...ell(0.74, a0 + (a1 - a0) * k / 20));
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), enamel); m.position.z = 0.0012; mg.add(m); }
  }
  // hard hat: shell with a centre ridge and a brim with a peak
  pp(CAP, C.hat, [0, 0.045, 0], [0.128, 0.115, 0.138], [0, 0, 0], head);
  pp(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 28), C.hatDark, [0, 0.05, 0.015], [1, 1, 1.08], [0, 0, 0], head);
  pp(BOX, C.hatDark, [0, 0.11, 0.0], [0.03, 0.06, 0.27], [0, 0, 0], head);
  const bulb = new THREE.Group(); bulb.position.y = 2.15; s.add(bulb);
  pp(SPH, new THREE.MeshBasicMaterial({color: '#ffe066'}), [0, 0.06, 0], [0.1, 0.11, 0.1], [0, 0, 0], bulb);
  pp(new THREE.CylinderGeometry(0.045, 0.045, 0.07, 12), C.steel, [0, -0.07, 0], [1, 1, 1], [0, 0, 0], bulb);
  for (let k = 0; k < 5; k++) pp(BOX, new THREE.MeshBasicMaterial({color: '#f5c343'}), [Math.cos(k * 0.6 + 0.3) * 0.18, 0.06 + Math.sin(k * 0.6 + 0.3) * 0.18, 0], [0.01, 0.05, 0.01], [0, 0, k * 0.6 + 0.3 - Math.PI / 2], bulb);
  // --- the goat: a small white goat with a long head, floppy ears, back-swept horns, a beard and the orange bandana ---
  const goat = new THREE.Group(), gl = [];
  const coat = tm('#f2efe8'), coatShade = tm('#e2ddd2');
  pp(lathe([[0.001, -0.36], [0.12, -0.32], [0.18, -0.15], [0.19, 0.05], [0.17, 0.22], [0.11, 0.33], [0.001, 0.36]], 16), coat, [0, 0.55, 0], [1, 1, 0.85], [Math.PI / 2, 0, 0], goat); // barrel body along z
  pp(SPH, coatShade, [0, 0.47, 0], [0.14, 0.07, 0.25], [0, 0, 0], goat);                                     // belly shade
  for (const [x, z] of [[-0.09, 0.22], [0.09, 0.22], [-0.09, -0.22], [0.09, -0.22]]) {
    const h = new THREE.Group(); h.position.set(x, 0.48, z); goat.add(h);
    pp(LIMB, coat, [0, -0.1, 0], [0.04, 0.2, 0.045], [0, 0, 0], h);
    const kn = new THREE.Group(); kn.position.y = -0.2; h.add(kn);
    pp(LIMB, coat, [0, -0.1, 0], [0.026, 0.2, 0.026], [0, 0, 0], kn); pp(BOX, tm('#4a3628'), [0, -0.215, 0.01], [0.04, 0.04, 0.05], [0, 0, 0], kn);
    gl.push(h);
  }
  pp(new THREE.CylinderGeometry(0.06, 0.09, 0.26, 12), coat, [0, 0.7, 0.3], [1, 1, 0.9], [0.6, 0, 0], goat);        // neck
  const gh = new THREE.Group(); gh.position.set(0, 0.82, 0.38); goat.add(gh);
  pp(SPH, coat, [0, 0, 0], [0.085, 0.09, 0.1], [0, 0, 0], gh);
  pp(SPH, coat, [0, -0.045, 0.1], [0.055, 0.055, 0.09], [0.3, 0, 0], gh);                                      // long muzzle
  pp(SPH, tm('#e7c2b6'), [0, -0.06, 0.18], [0.03, 0.022, 0.015], [0, 0, 0], gh);                               // nose
  for (const sd of [-1, 1]) {
    pp(SPH, C.sclera, [sd * 0.055, 0.02, 0.07], [0.016, 0.014, 0.01], [0, 0, 0], gh); pp(BOX, C.ink, [sd * 0.058, 0.02, 0.078], [0.016, 0.006, 0.004], [0, 0, 0], gh); // goat pupils
    pp(SPH, coat, [sd * 0.1, 0.0, -0.01], [0.075, 0.022, 0.035], [0, 0, sd * 0.5], gh);                       // floppy ears
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(sd * 0.03, 0.07, 0.0), new THREE.Vector3(sd * 0.05, 0.14, -0.06), new THREE.Vector3(sd * 0.07, 0.15, -0.16), new THREE.Vector3(sd * 0.08, 0.1, -0.22)]);
    pp(new THREE.TubeGeometry(curve, 10, 0.016, 6), tm('#9c7a55'), [0, 0, 0], [1, 1, 1], [0, 0, 0], gh);       // horns swept back
  }
  pp(CONE, tm('#e2ddd2'), [0, -0.12, 0.12], [0.02, 0.07, 0.02], [Math.PI - 0.2, 0, 0], gh);                    // beard
  pp(CONE, C.hood, [0, 0.66, 0.36], [0.13, 0.13, 0.08], [Math.PI + 0.7, 0, 0], goat);                          // bandana
  pp(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 14), C.blue, [0, 0.61, 0.42], [1, 1, 1], [Math.PI / 2 - 0.7, 0, 0], goat);
  pp(CONE, coat, [0, 0.66, -0.36], [0.03, 0.09, 0.03], [-0.6, 0, 0], goat);                                    // little tail up
  city.add(s, goat);
  // the walk: a loop on the main street's sidewalks, crossing at the zebra crossings at x = 8.2 and x = -47.8
  const PTS = [[-47.8, 8.7], [8.2, 8.7], [8.2, -7.0], [-47.8, -7.0]];
  const segs = PTS.map((a, i) => { const b = PTS[(i + 1) % PTS.length]; return {a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1])}; });
  const total = segs.reduce((n, g) => n + g.len, 0);
  const at = (d) => { d = ((d % total) + total) % total; for (const g of segs) { if (d <= g.len) { const k = d / g.len; return {x: g.a[0] + (g.b[0] - g.a[0]) * k, z: g.a[1] + (g.b[1] - g.a[1]) * k, dx: (g.b[0] - g.a[0]) / g.len, dz: (g.b[1] - g.a[1]) / g.len}; } d -= g.len; } return {x: 0, z: 0, dx: 1, dz: 0}; };
  const item = {n: 'شرحوت والعنز', h: '', kind: 'معلم', icon: '👷', note: 'يتمشون في شوارع المدينة 🐐', b: {x: 0, z: 0, w: 3, d: 3, f: 0.75}, front: 9, up: 3, ty: 1.2};
  const tick = (t) => {
    const sp = 1.25, d = t * sp, p = at(d), yaw = Math.atan2(p.dx, p.dz);
    const kerb = sidewalkY(p.x, p.z);
    const ph = t * 6.2, a = Math.sin(ph) * 0.5;
    s.position.set(p.x, kerb + Math.abs(Math.cos(ph)) * 0.03, p.z); s.rotation.y = yaw;
    arms[0].rotation.x = a; arms[1].rotation.x = -a; legs[0].rotation.x = -a * 0.8; legs[1].rotation.x = a * 0.8;
    const think = (t % 14) > 10.5; bulb.visible = think; bulb.position.y = 2.06 + Math.sin(t * 5) * 0.03; head.rotation.z = think ? Math.sin(t * 2) * 0.08 : 0;
    // goat: a step behind, on his left
    const q = at(d - 1.7), lx = q.dz, lz = -q.dx; // left of the walking direction
    const gx = q.x + lx * 0.75, gz = q.z + lz * 0.75, gkerb = sidewalkY(gx, gz);
    goat.position.set(gx, gkerb + Math.abs(Math.sin(t * 9)) * 0.04, gz); goat.rotation.y = Math.atan2(q.dx, q.dz);
    gl.forEach((h, i) => { h.rotation.x = Math.sin(t * 9 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.5; });
    gh.rotation.x = Math.sin(t * 4.5) * 0.08;
    item.b.x = s.position.x; item.b.z = s.position.z;
    return {s, goat};
  };
  return {item, tick, s, goat};
})();
let TRL = null;
// the roundabout: cars keep to the right (eastbound on z = +3, westbound on z = -3), slow down as they come in, then
// follow a true circle around the island anticlockwise (seen from above) and straighten out again on the far side
const RC = RB + 2.3;
const roundZ = (x, lane) => { const circ = Math.sqrt(Math.max(0, RC * RC - x * x)); return lane * Math.pow(Math.pow(3, 8) + Math.pow(circ, 8), 1 / 8); };
// ---------- people walking on the sidewalks of every street ----------
// each walker follows one street (a row z = L or a column x = L) on one side, and at each corner either goes straight on
// (crossing the side street) or turns the corner and carries on along the side street. Main street: raised sidewalks.
const GRID = [-165, -112, -56, 0, 56, 112, 165], INNER = [-112, -56, 0, 56, 112];
const walkOff = (axis, L) => (axis === 'x' && L === 0 ? 8.0 : axis === 'z' && L === 0 ? 7.5 : 7.0);
const walkY = (x, z) => sidewalkY(x, z) || 0.03; // on the sidewalks, or crossing the street
const NW = PHONE ? 22 : 38;
const sideWalkers = Array.from({length: NW}, (_, i) => {
  const p = PEOPLE(MIX[(i * 5) % MIX.length], 'sw' + i); city.add(p.g);
  const r = (k) => random('sw' + k + i), axis = r('a') < 0.5 ? 'x' : 'z', L = INNER[Math.floor(r('l') * 5)];
  return {p, axis, L, side: r('s') < 0.5 ? -1 : 1, dir: r('d') < 0.5 ? -1 : 1, pos: -150 + r('p') * 300, v: 1.0 + r('v') * 0.5, n: 0};
});
const stepWalker = (w, dt) => {
  const off = walkOff(w.axis, w.L), old = w.pos; w.pos += w.dir * w.v * dt;
  // corners: one corner before each crossing street (the street centre minus the sidewalk offset on our side)
  for (const c of GRID) {
    const corner = c - w.dir * walkOff(w.axis === 'x' ? 'z' : 'x', c);
    if ((old - corner) * (w.pos - corner) <= 0 && old !== corner) {
      w.n++;
      const k = random('wt' + w.p.g.id + w.n);
      if (Math.abs(c) === 165 || k < 0.35) { // turn the corner, away from our street (or along the edge of the city)
        const cornerAcross = w.L + w.side * off;
        const nd = Math.abs(c) === 165 ? (Math.abs(cornerAcross) > 150 ? -Math.sign(cornerAcross) : w.side) : w.side;
        w.axis = w.axis === 'x' ? 'z' : 'x'; w.side = -w.dir; w.L = c; w.dir = nd; w.pos = cornerAcross;
        return;
      }
    }
  }
  if (Math.abs(w.pos) > 160) { w.dir = -Math.sign(w.pos); w.pos = Math.sign(w.pos) * 160; }
};
const placeWalker = (w, t, i) => {
  const off = walkOff(w.axis, w.L) * w.side, x = w.axis === 'x' ? w.pos : w.L + off, z = w.axis === 'x' ? w.L + off : w.pos;
  const bob = animatePerson(w.p, t * 5.5 + i); w.p.g.position.set(x, walkY(x, z) + bob, z);
  w.p.g.rotation.y = w.axis === 'x' ? (w.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (w.dir > 0 ? 0 : Math.PI);
  w.p.g.visible = !walk || Math.hypot(x - walk.x, z - walk.z) > 1.6;
};

// ---------- باصات شرحوت (Day 14): a 12 m low-floor city bus like the episode's (white body, orange sweep, blue stripe,
// «باصات شرحوت»), front = +x, doors on the right (+z). Tinted windows with the driver, seats, grab poles and riders
// inside, folding glass doors that open at the stops, amber LED destination boards front / side / back, roof A/C pod,
// GPS dome with a blinking light, rear engine grille, card readers at the doors, wheelchair sign, mirrors on arms. ----------
const BUS_DEST = '١  السوق ⇄ المستشفى';
const BUSV = (() => {
  const {P, paint, head, tail, amber, black, dark, chrome} = VEH;
  const B = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 16), SPH = new THREE.SphereGeometry(1, 12, 9);
  const L = 12, W = 2.55, F0 = 0.36; // length, width, floor height
  const white = paint('#f8f9fa'), roofM = tm('#e9ecef'), grey = tm('#ced4da'), seatM = tm('#2f5fa8'), pole = tm('#f5c343'), floorM = tm('#5c636e');
  const tint = new THREE.MeshPhongMaterial({color: '#20303f', shininess: 120, specular: '#aaa', transparent: true, opacity: 0.62, depthWrite: false});
  const led = new THREE.MeshBasicMaterial({color: '#40c057'}), ledOff = '#1f5f2c';
  // livery on the lower body: orange sweep rising to the front, blue stripe, the name, the route number by the front
  // (the left side is drawn mirrored, so the front is on the canvas's left there)
  const side = (front) => canvasTex(1536, 160, (c) => {
    const X = (x) => (front > 0 ? x : 1536 - x); c.clearRect(0, 0, 1536, 160);
    c.fillStyle = '#f39a2b'; c.beginPath(); c.moveTo(X(0), 100); c.lineTo(X(1536), 56); c.lineTo(X(1536), 120); c.lineTo(X(0), 146); c.fill();
    c.fillStyle = '#2f6fd6'; c.fillRect(0, 146, 1536, 14);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = '#2a2d34'; c.font = `900 58px ${FONT}`; c.fillText('باصات شرحوت', X(860), 42);
    c.direction = 'ltr'; c.font = '700 28px Arial, sans-serif'; c.fillStyle = '#5c636e'; c.fillText('SHARHOUT BUS', X(470), 44);
    c.fillStyle = '#2f6fd6'; c.beginPath(); c.arc(X(1420), 42, 32, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = `900 44px ${FONT}`; c.fillText('١', X(1420), 46); });
  const sideMs = {1: new THREE.MeshBasicMaterial({map: side(1), transparent: true, depthWrite: false}), [-1]: new THREE.MeshBasicMaterial({map: side(-1), transparent: true, depthWrite: false})};
  const destM = new THREE.MeshBasicMaterial({map: canvasTex(512, 96, (c) => { c.fillStyle = '#0d0f12'; c.fillRect(0, 0, 512, 96); c.fillStyle = '#ffb000'; c.font = `900 56px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillText(BUS_DEST, 256, 52); })});
  const numM = new THREE.MeshBasicMaterial({map: canvasTex(128, 96, (c) => { c.fillStyle = '#0d0f12'; c.fillRect(0, 0, 128, 96); c.fillStyle = '#ffb000'; c.font = `900 70px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('١', 64, 54); })});
  const grilleM = new THREE.MeshBasicMaterial({map: canvasTex(128, 96, (c) => { c.fillStyle = '#2a2d34'; c.fillRect(0, 0, 128, 96); c.fillStyle = '#5c636e'; for (let y = 6; y < 96; y += 11) c.fillRect(6, y, 116, 5); })});
  const wcM = new THREE.MeshBasicMaterial({map: canvasTex(64, 64, (c) => { c.fillStyle = '#1c7ed6'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(30, 40, 13, 0.3, 5.2); c.stroke(); c.beginPath(); c.arc(32, 13, 5, 0, 7); c.fill(); c.fillRect(29, 18, 6, 18); c.fillRect(29, 31, 16, 5); c.fillRect(41, 31, 5, 18); })});
  const SKIN = ['#e0ac69', '#c68642', '#8d5524', '#f1c27d', '#a0663a'].map(tm);
  const plane = (w, h, mat, p, ry, g) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(...p); m.rotation.y = ry; g.add(m); return m; };
  // a bus is one rigid body: its fixed parts are merged into one mesh per material (hundreds of draw calls → a few dozen)
  const mergeRigid = (g) => {
    const by = new Map(), nm = new THREE.Matrix3(), V3 = new THREE.Vector3();
    for (const m of [...g.children]) if (m.isMesh && !m.isInstancedMesh && !Array.isArray(m.material) && m.geometry.attributes.uv && m.geometry.attributes.normal) { m.updateMatrix(); if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(m); }
    for (const [mat, list] of by) {
      if (list.length < 2) continue;
      let nv = 0, ni = 0; for (const m of list) { const q = m.geometry; nv += q.attributes.position.count; ni += q.index ? q.index.count : q.attributes.position.count; }
      const P3 = new Float32Array(nv * 3), N3 = new Float32Array(nv * 3), U2 = new Float32Array(nv * 2), I = new Uint32Array(ni); let v = 0, i = 0;
      for (const m of list) { const q = m.geometry, p = q.attributes.position, n = q.attributes.normal, u = q.attributes.uv; nm.getNormalMatrix(m.matrix);
        for (let k = 0; k < p.count; k++) { V3.fromBufferAttribute(p, k).applyMatrix4(m.matrix); P3.set([V3.x, V3.y, V3.z], (v + k) * 3); V3.fromBufferAttribute(n, k).applyMatrix3(nm).normalize(); N3.set([V3.x, V3.y, V3.z], (v + k) * 3); U2[(v + k) * 2] = u.getX(k); U2[(v + k) * 2 + 1] = u.getY(k); }
        if (q.index) for (let k = 0; k < q.index.count; k++) I[i++] = q.index.getX(k) + v; else for (let k = 0; k < p.count; k++) I[i++] = v + k;
        v += p.count; g.remove(m); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P3, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N3, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U2, 2)); geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.computeBoundingSphere();
      const mm = new THREE.Mesh(geo, mat); mm.castShadow = !mat.transparent; mm.receiveShadow = true; g.add(mm);
    }
  };
  const make = (seed) => {
    const g = new THREE.Group(), doors = [];
    // body: skirt + lower body, window band, roof band; rounded-ish corners from slimmer end caps
    P(B, white, [0, F0 + 0.62, 0], [L - 0.1, 1.24, W], null, g);
    P(B, white, [0, 2.97, 0], [L - 0.1, 0.42, W], null, g);
    P(B, roofM, [0, 3.2, 0], [L - 0.3, 0.06, W - 0.12], null, g);
    P(B, dark, [0, 0.42, 0], [L - 1.0, 0.2, W - 0.3], null, g); // underbody
    for (const sd of [-1, 1]) {
      P(B, tint, [-0.4, 2.27, sd * (W / 2 - 0.02)], [L - 1.7, 0.98, 0.04], null, g); // side windows
      for (let i = 0; i < 8; i++) P(B, white, [-5.6 + i * 1.32, 2.27, sd * (W / 2 - 0.01)], [0.12, 1.0, 0.05], null, g); // pillars
      P(B, black, [0, 1.73, sd * (W / 2 + 0.003)], [L - 0.2, 0.05, 0.01], null, g); // rubber strip under the glass
      plane(L - 0.6, 1.2, sideMs[sd], [0, F0 + 0.62, sd * (W / 2 + 0.012)], sd > 0 ? 0 : Math.PI, g);
    }
    // the side destination board above the front door
    plane(1.4, 0.26, destM, [L / 2 - 2.6, 2.95, W / 2 + 0.012], 0, g);
    // front: big windscreen, destination board, headlights, indicators, bumper, plate, wipers, mirrors on arms
    P(B, white, [L / 2 - 0.05, F0 + 0.6, 0], [0.12, 1.2, W], null, g);
    P(B, tint, [L / 2 + 0.01, 2.08, 0], [0.04, 1.62, W - 0.18], [0, 0, -0.06], g);
    P(B, black, [L / 2 + 0.02, 2.95, 0], [0.06, 0.4, W - 0.2], null, g); plane(2.1, 0.32, destM, [L / 2 + 0.06, 2.95, 0], Math.PI / 2, g);
    for (const sd of [-1, 1]) { P(B, head, [L / 2 + 0.03, 0.82, sd * 0.95], [0.04, 0.16, 0.36], null, g); P(B, amber, [L / 2 + 0.03, 0.82, sd * 1.18], [0.04, 0.12, 0.1], null, g);
      const arm = new THREE.Group(); arm.position.set(L / 2 + 0.05, 2.75, sd * (W / 2 - 0.1)); g.add(arm); P(B, black, [0.25, 0, sd * 0.1], [0.5, 0.05, 0.05], null, arm); P(B, black, [0.5, -0.32, sd * 0.16], [0.06, 0.55, 0.26], null, arm); // «rabbit-ear» mirror
      P(B, black, [L / 2 + 0.04, 1.55 + sd * 0.0, sd * 0.45], [0.02, 0.03, 0.8], [sd * 0.5, 0, 0], g); } // wipers
    P(B, dark, [L / 2 + 0.06, 0.52, 0], [0.16, 0.3, W + 0.02], null, g); P(B, tm('#f8f9fa'), [L / 2 + 0.15, 0.55, 0], [0.02, 0.11, 0.5], null, g);
    // back: engine grille, tail light clusters, route number, bumper, plate, roof ladder
    plane(2.0, 0.9, grilleM, [-L / 2 - 0.01, 1.05, 0], -Math.PI / 2, g);
    for (const sd of [-1, 1]) { P(B, tail, [-L / 2 - 0.01, 1.05, sd * 1.1], [0.04, 0.6, 0.2], null, g); P(B, amber, [-L / 2 - 0.01, 0.65, sd * 1.1], [0.04, 0.14, 0.2], null, g); }
    P(B, tint, [-L / 2 - 0.0, 2.3, 0], [0.04, 0.9, W - 0.5], null, g); plane(0.5, 0.36, numM, [-L / 2 - 0.03, 2.95, 0], -Math.PI / 2, g);
    P(B, dark, [-L / 2 - 0.06, 0.52, 0], [0.16, 0.3, W + 0.02], null, g); P(B, tm('#f8f9fa'), [-L / 2 - 0.15, 0.85, 0], [0.02, 0.11, 0.5], null, g);
    // roof: A/C pod, GPS dome with a blinking light, radio aerial
    P(B, tm('#dee2e6'), [-1.4, 3.42, 0], [3.4, 0.36, 1.9], null, g); P(B, grey, [-1.4, 3.61, 0], [3.0, 0.04, 1.6], null, g);
    for (const dx of [-0.8, 0.8]) P(CYL, dark, [-1.4 + dx, 3.62, 0], [0.42, 0.02, 0.42], null, g);
    P(SPH, tm('#2f6fd6'), [L / 2 - 1.6, 3.23, 0], [0.18, 0.08, 0.18], null, g); P(SPH, led, [L / 2 - 1.6, 3.33, 0.0], [0.04, 0.04, 0.04], null, g);
    P(CYL, dark, [L / 2 - 2.3, 3.45, -0.6], [0.01, 0.5, 0.01], null, g);
    // doors on the right: the front one ahead of the front wheels, the middle one; two folding glass leaves each
    for (const dx of [L / 2 - 1.25, -0.45]) {
      P(B, black, [dx, 1.62, W / 2 + 0.004], [1.25, 2.55, 0.02], null, g);
      const lv = [-1, 1].map((i) => { const h = new THREE.Group(); h.position.set(dx + i * 0.58, 0, W / 2 + 0.02); g.add(h); P(B, tint, [-i * 0.28, 1.62, 0], [0.54, 2.45, 0.03], null, h); P(B, black, [-i * 0.28, 1.62, 0.02], [0.04, 2.4, 0.02], null, h); return {h, i}; });
      doors.push(...lv);
      P(B, pole, [dx + 0.7, 1.4, W / 2 - 0.25], [0.05, 2.0, 0.05], null, g); // grab pole at the door
      P(B, tm('#f8f9fa'), [dx - 0.7, 1.25, W / 2 - 0.3], [0.16, 0.22, 0.1], null, g); P(B, led, [dx - 0.7, 1.3, W / 2 - 0.24], [0.08, 0.04, 0.01], null, g); // card reader
    }
    plane(0.28, 0.28, wcM, [-1.25, 1.35, W / 2 + 0.013], 0, g);
    // wheels under black arches (front axle behind the front door, rear axle under the engine)
    for (const x of [L / 2 - 2.75, -L / 2 + 2.6]) for (const sd of [-1, 1]) {
      P(new THREE.TorusGeometry(0.62, 0.06, 6, 18, Math.PI), black, [x, 0.55, sd * (W / 2 + 0.005)], [1, 1, 1], null, g);
      VEH.wheel(g, x, sd * (W / 2 - 0.16), 0.5, 0.32, tm('#adb5bd'));
    }
    // inside: floor, rows of blue seats, yellow poles, the driver's cab, the driver and the riders
    P(B, floorM, [0, F0 + 0.02, 0], [L - 0.4, 0.04, W - 0.2], null, g);
    const rows = [-5.2, -4.3, -3.4, -2.5, 1.2, 2.1, 3.0];
    const seatI = instanced(B, seatM, rows.length * 4 + 4); let si = 0;
    for (const x of rows) for (const z of [-0.95, -0.5, 0.5, 0.95]) { if (x > 0 && z > 0) continue; setI(seatI, si++, [x, F0 + 0.45, z], 0, [0.45, 0.1, 0.42]); setI(seatI, si++, [x - 0.2, F0 + 0.75, z], 0, [0.08, 0.6, 0.42]); }
    seatI.count = si; g.add(seatI);
    for (const x of [-4.8, -3, -1.6, 0.7, 2.5]) P(CYL, pole, [x, 1.95, 0], [0.03, 3.1 - F0 - 0.6, 0.03], null, g);
    P(B, pole, [0, 2.9, 0.6], [L - 1.6, 0.03, 0.03], null, g);
    P(B, dark, [L / 2 - 0.55, F0 + 0.55, -0.7], [0.5, 1.0, 0.9], null, g); // dashboard
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 16), black); wheel.position.set(L / 2 - 0.85, 1.45, -0.7); wheel.rotation.set(0, Math.PI / 2, 0.5); g.add(wheel);
    const drv = PEOPLE('shemagh', 'busdrv' + seed); animatePerson(drv, 0, false); sitDown(drv, 0.54); drv.g.position.set(L / 2 - 1.35, F0 + 0.55 - drv.g.scale.y * (drv.legs[0]?.position.y ?? 0.84), -0.7); drv.g.rotation.y = Math.PI / 2; drv.arms.forEach((a) => { a.rotation.x = -1.1; }); g.add(drv.g);
    // riders: simple seated figures (head, headwear, shoulders) so a full bus stays cheap
    const n = 6 + Math.floor(random('br' + seed) * 7), torso = new THREE.BoxGeometry(0.4, 0.5, 0.34);
    for (let k = 0; k < n; k++) {
      const x = rows[Math.floor(random('bx' + seed + k) * rows.length)], z = [-0.95, -0.5, 0.95][Math.floor(random('bz' + seed + k) * 3)];
      const kind = Math.floor(random('bk' + seed + k) * 4); // 0 ghutra, 1 shemagh, 2 abaya + shayla, 3 bare head
      const body = kind === 2 ? tm('#1b1b1f') : tm(random('bt' + seed + k) < 0.8 ? '#f4f3ee' : '#d9d2c3');
      const t = new THREE.Mesh(torso, body); t.position.set(x + 0.05, F0 + 0.8, z); g.add(t);
      const hd = new THREE.Mesh(SPH, SKIN[k % 5]); hd.scale.setScalar(0.13); hd.position.set(x + 0.08, F0 + 1.2, z); g.add(hd);
      if (kind !== 3) { const cap = new THREE.Mesh(SPH, kind === 1 ? tm('#c92a2a') : kind === 2 ? tm('#1b1b1f') : tm('#f8f9fa')); cap.scale.set(0.16, kind === 2 ? 0.17 : 0.11, 0.16); cap.position.set(x + 0.04, F0 + (kind === 2 ? 1.2 : 1.28), z); g.add(cap); }
    }
    mergeRigid(g);
    g.traverse((m) => { m.userData.noBake = true; });
    return {g, doors, open: (k) => { for (const {h, i} of doors) h.rotation.y = i * k * 1.35; }, L, W};
  };
  return {make, led, ledOff, L, W, destM, numM};
})();
// ---------- traffic on every street: lanes, turns, signals, car-following ----------
// Streets: rows z = GRID[j] and columns x = GRID[i]; the outer ring (±165) is a narrow road (lanes at ±1.5), the inner
// streets have one lane each way at ±2.2 (right-hand traffic) and a kerb lane at ±4.5 that only the buses use (Day 14:
// painted red as a bus lane on the main street). Cars follow the one in front (IDM: they keep a gap, brake
// when it stops and queue behind it), stop at red lights at every inner crossing except the roundabout, slow for turns,
// and at each crossing pick a new street (straight / right / left, no U-turns). The centre crossing is the roundabout.
const TR = (() => {
  const NI = GRID.length, isPer = (i) => i === 0 || i === NI - 1;
  const node = (i, j) => ({i, j, x: GRID[i], z: GRID[j]});
  const corner = (n) => isPer(n.i) && isPer(n.j), perim = (n) => isPer(n.i) || isPer(n.j), round = (n) => n.x === 0 && n.z === 0;
  const signal = (n) => !perim(n) && !round(n);
  const margin = (n, d) => { if (round(n)) return 9.5; if (corner(n)) return 3.5; if (perim(n)) { const alongX = isPer(n.j); return (d[0] !== 0) === alongX ? 7.5 : 4.5; } return 7.5; };
  const edges = [], E = {};
  const addEdge = (a, b) => {
    const len0 = Math.hypot(b.x - a.x, b.z - a.z), d = [(b.x - a.x) / len0, (b.z - a.z) / len0], right = [-d[1], d[0]];
    const per = (isPer(a.i) && a.i === b.i) || (isPer(a.j) && a.j === b.j), off = per ? 1.5 : 2.2;
    const ma = margin(a, d), mb = margin(b, d);
    const at = (o) => [[a.x + d[0] * ma + right[0] * o, a.z + d[1] * ma + right[1] * o], [b.x - d[0] * mb + right[0] * o, b.z - d[1] * mb + right[1] * o]];
    const e = {a, b, d, right, off, ma, id: edges.length, seg: null, bseg: null, at}; e.seg = poly(at(off), 'lane', e); edges.push(e); (E[`${a.i},${a.j}`] ??= []).push(e);
  };
  const poly = (pts, kind, e) => { const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); return {pts, cum, len: cum[cum.length - 1], kind, e, cars: []}; };
  for (let i = 0; i < NI; i++) for (let j = 0; j < NI; j++) { if (i + 1 < NI) { addEdge(node(i, j), node(i + 1, j)); addEdge(node(i + 1, j), node(i, j)); } if (j + 1 < NI) { addEdge(node(i, j), node(i, j + 1)); addEdge(node(i, j + 1), node(i, j)); } }
  const turns = {};
  const turnSeg = (e1, e2, s1 = e1.seg, s2 = e2.seg) => {
    const key = e1.id + '>' + e2.id + (s1 === e1.seg ? '' : 'b') + (s2 === e2.seg ? '' : 'b'); if (turns[key]) return turns[key];
    const P0 = s1.pts[1], P2 = s2.pts[0], pts = [];
    if (round(e1.b)) { // around the island, anticlockwise from above (angle decreasing)
      let a0 = Math.atan2(P0[1], P0[0]), a1 = Math.atan2(P2[1], P2[0]); while (a1 >= a0) a1 -= Math.PI * 2;
      const r0 = Math.hypot(P0[0], P0[1]), r1 = Math.hypot(P2[0], P2[1]), RCc = RB + 2.3, N = 18;
      for (let k = 0; k <= N; k++) { const u = k / N, a = a0 + (a1 - a0) * u, blend = Math.sin(Math.PI * u), r = (r0 * (1 - u) + r1 * u) * (1 - blend) + RCc * blend; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    } else {
      const d1 = e1.d, d2 = e2.d, cross = d1[0] * d2[1] - d1[1] * d2[0];
      let C;
      if (Math.abs(cross) < 1e-6) C = [(P0[0] + P2[0]) / 2, (P0[1] + P2[1]) / 2];
      else { const t = ((P2[0] - P0[0]) * d2[1] - (P2[1] - P0[1]) * d2[0]) / cross; C = [P0[0] + d1[0] * t, P0[1] + d1[1] * t]; }
      const N = 10; for (let k = 0; k <= N; k++) { const u = k / N, w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u; pts.push([w0 * P0[0] + w1 * C[0] + w2 * P2[0], w0 * P0[1] + w1 * C[1] + w2 * P2[1]]); }
    }
    const sg = poly(pts, 'turn', null); sg.to = e2; sg.toSeg = s2; sg.from = e1; turns[key] = sg; return sg;
  };
  const pick = (e, seed) => {
    const opts = (E[`${e.b.i},${e.b.j}`] ?? []).filter((o) => !(o.b.i === e.a.i && o.b.j === e.a.j));
    const w = opts.map((o) => { const c = e.d[0] * o.d[1] - e.d[1] * o.d[0], dot = e.d[0] * o.d[0] + e.d[1] * o.d[1]; return dot > 0.5 ? 0.5 : c > 0 ? 0.3 : 0.2; });
    let r = random(seed) * w.reduce((a, b) => a + b, 0); for (let k = 0; k < opts.length; k++) { r -= w[k]; if (r <= 0) return opts[k]; } return opts[opts.length - 1];
  };
  const at = (sg, s) => { const c = sg.cum; let k = 1; while (k < c.length - 1 && c[k] < s) k++; const a = sg.pts[k - 1], b = sg.pts[k], L = c[k] - c[k - 1] || 1, u = Math.min(1, Math.max(0, (s - c[k - 1]) / L)); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  // signals: one head per approach, at the near-right corner, facing the oncoming cars. Cycle 26 s, offset per crossing.
  const CYC = 26, phaseOf = (n) => { const tt = ((tNow + (n.i * 7 + n.j * 11) % CYC) % CYC); return tt < 10 ? ['g', 'r'] : tt < 12 ? ['y', 'r'] : tt < 13 ? ['r', 'r'] : tt < 23 ? ['r', 'g'] : tt < 25 ? ['r', 'y'] : ['r', 'r']; };
  let tNow = 0;
  const heads = [];
  for (const e of edges) if (signal(e.b)) heads.push({e, x: e.b.x - e.d[0] * 7.6 + e.right[0] * 7.0, z: e.b.z - e.d[1] * 7.6 + e.right[1] * 7.0});
  {
    const pole = instanced(new THREE.CylinderGeometry(0.08, 0.1, 4.6, 6), tm('#3b3f45'), heads.length), box_ = instanced(new THREE.BoxGeometry(0.34, 1.05, 0.34), tm('#1f2126'), heads.length);
    const lamp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({color: '#ffffff'}), heads.length * 3);
    heads.forEach((h, k) => { const yaw = Math.atan2(-h.e.d[0], -h.e.d[1]); setI(pole, k, [h.x, 2.3, h.z]); setI(box_, k, [h.x, 4.25, h.z], yaw); for (let q = 0; q < 3; q++) setI(lamp, k * 3 + q, [h.x - h.e.d[0] * 0.18, 4.6 - q * 0.33, h.z - h.e.d[1] * 0.18]); });
    city.add(pole, box_, lamp);
    TRL = {lamp, cols: {r: new THREE.Color('#ff3030'), y: new THREE.Color('#ffc12e'), g: new THREE.Color('#35e06a'), off: new THREE.Color('#33363c')}};
  }
  // cars
  const NC = PHONE ? 24 : 40, cars = [];
  const pool = edges.filter((e) => e.seg.len > 20);
  for (let k = 0; k < NC; k++) {
    const e = pool[(k * 37 + 11) % pool.length], c = k === 3 || k === 17 ? VEH.make.police() : carMesh(null, 'tr' + k); city.add(c); // two patrol cars on the streets
    const car = {c, seg: e.seg, s: e.seg.len * (0.2 + random('cs' + k) * 0.5), v: 6, v0: 10 + random('cv' + k) * 3, k, n: 0, next: null, half: 2.4};
    car.next = pick(e, 'cp' + k + 'x'); cars.push(car);
  }
  // باصات شرحوت (Day 14), route ١, the episode's loop: east along the main street (through the roundabout), north up
  // x = 112, west along z = -112, south down x = -112 and back onto the main street. They keep to the kerb lane, stop at
  // each stop with the doors open, and cars queue behind them where there is no bus lane.
  const RN = [[1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [5, 2], [5, 1], [4, 1], [3, 1], [2, 1], [1, 1], [1, 2]];
  const route = RN.map(([i, j], k) => { const [i2, j2] = RN[(k + 1) % RN.length]; return E[`${i},${j}`].find((o) => o.b.i === i2 && o.b.j === j2); });
  // the kerb lane on every route street, except past the school, where its yellow bus waits at the gate
  route.forEach((e) => { if (!(e.a.i === 2 && e.a.j === 3)) e.bseg = poly(e.at(4.5), 'lane', e); });
  const laneOf = (car, e) => (car.bus && e.bseg ? e.bseg : e.seg);
  // stops: [route edge, where the shelter stands (along the street), name]; the bus stops with its front door at the shelter's far end
  const STOPS = [[0, -88, 'موقف المستشفى'], [2, 32, 'موقف دوّار العلم'], [4, -36, 'موقف سوق الفهم'], [7, 40, 'موقف الحي الشمالي'], [11, -28, 'موقف الحي الغربي']].map(([ri, u, name], id) => {
    const e = route[ri], sg = laneOf({bus: true}, e), along = e.d[0] !== 0 ? 0 : 1, u0 = sg.pts[0][along], dir = e.d[along];
    const sStop = (u - u0) * dir - 2.5; // bus centre 2.5 m before the shelter's centre: front door at its far end
    const kerb = [e.a.x + e.right[0] * 6, e.a.z + e.right[1] * 6]; // the kerb line on this side
    return {id, ri, e, s: sStop, name, x: along === 0 ? u : kerb[0], z: along === 0 ? kerb[1] : u, ry: Math.atan2(e.right[0], e.right[1]), u: ri * 56 + e.ma + sStop};
  });
  const NB = PHONE ? 2 : 3, buses = [];
  for (let k = 0; k < NB; k++) {
    const m = BUSV.make(k); city.add(m.g); const ri = [0, 4, 8][k], e = route[ri];
    const bus = {c: m.g, m, bus: true, half: 6.1, ri, seg: laneOf({bus: true}, e), s: 3 + k * 2, v: 0, v0: 8.5, k: 'bus' + k, n: 0, next: route[(ri + 1) % route.length], served: -1, dwell: 0, door: 0};
    cars.push(bus); buses.push(bus);
  }
  const nextSeg = (car) => car.seg.kind === 'lane' ? turnSeg(car.seg.e, car.next, car.seg, laneOf(car, car.next)) : car.seg.toSeg;
  const A = 1.8, Bc = 2.6, S0 = 2.2, T = 1.1;
  const leaderGap = (car) => { // distance to the rear of whatever is ahead (car, bus, red light or bus stop), and its speed
    let best = 60, bv = car.v0;
    const scan = (sg, base) => { for (const o of sg.cars) { if (o === car) continue; const g = base + o.s - (sg === car.seg ? car.s : 0) - o.half - car.half; if ((sg !== car.seg || o.s > car.s) && g < best) { best = g; bv = o.v; } } };
    scan(car.seg, 0);
    if (best >= 60) {
      const rem = car.seg.len - car.s, n1 = nextSeg(car); scan(n1, rem);
      if (best >= 60 && n1.kind === 'turn') scan(n1.toSeg, rem + n1.len);
      if (car.seg.kind === 'turn') for (const o of car.seg.toSeg.cars) { const g = rem + o.s - o.half - car.half; if (g < best) { best = g; bv = o.v; } }
    }
    if (car.seg.kind === 'turn') { // others merging into the same lane, further through their turn
      const myRem = car.seg.len - car.s;
      for (const o of cars) if (o !== car && o.seg.kind === 'turn' && o.seg.toSeg === car.seg.toSeg && o.seg !== car.seg) { const oRem = o.seg.len - o.s; if (oRem < myRem) { const g = myRem - oRem - o.half - car.half; if (g < best) { best = g; bv = o.v; } } }
    }
    if (car.bus && car.seg.kind === 'lane') { // pull up at the stop (the stop acts like a red light until the doors have closed)
      if (car.dwell > 0) { best = 0; bv = 0; }
      else for (const st of STOPS) if (st.ri === car.ri && st.id !== car.served && st.s - car.s > -1) { const g = st.s - car.s + S0; if (g < best) { best = g; bv = 0; } }
    }
    if (car.seg.kind === 'lane' && signal(car.seg.e.b)) {
      const axis = car.seg.e.d[0] !== 0 ? 0 : 1, ph = phaseOf(car.seg.e.b)[axis], rem = car.seg.len - car.s;
      if (ph === 'r' || (ph === 'y' && rem > car.v * car.v / (2 * 3.5) + 1)) if (rem - 0.5 < best) { best = rem - 0.5; bv = 0; }
    }
    return [best, bv];
  };
  const tick = (t, dt) => {
    tNow = t;
    for (const e of edges) { e.seg.cars.length = 0; if (e.bseg) e.bseg.cars.length = 0; } for (const k in turns) turns[k].cars.length = 0;
    for (const c of cars) c.seg.cars.push(c);
    for (const c of cars) {
      if (c.bus) { // at a stop: open the doors, wait, close them, go
        if (c.dwell > 0) { c.dwell -= dt; c.door = c.dwell > 1.2 ? Math.min(1, c.door + dt * 1.5) : Math.max(0, c.door - dt * 1.2); c.m.open(c.door); if (c.dwell <= 0) c.door = 0, c.m.open(0); }
        else if (c.seg.kind === 'lane' && c.v < 0.25) { const st = STOPS.find((o) => o.ri === c.ri && o.id !== c.served && Math.abs(o.s - c.s) < 2.5); if (st) { c.served = st.id; c.dwell = 9 + random('dw' + c.k + c.n) * 4; } }
      }
      const [gap, lv] = leaderGap(c);
      let v0 = c.seg.kind === 'turn' ? (round(c.seg.from.b) ? (c.bus ? 4.5 : 6) : (c.bus ? 4 : 5.5)) : c.v0;
      if (c.seg.kind === 'lane') v0 = Math.min(v0, Math.sqrt(5.5 * 5.5 + 2 * 2.2 * Math.max(0, c.seg.len - c.s))); // slow down before the crossing
      const ss = S0 + Math.max(0, c.v * T + c.v * (c.v - lv) / (2 * Math.sqrt(A * Bc)));
      let acc = A * (1 - Math.pow(c.v / v0, 4) - Math.pow(ss / Math.max(0.1, gap), 2));
      acc = Math.max(-7, Math.min(A, acc));
      c.v = Math.max(0, c.v + acc * dt); if (gap < 0.3) c.v = 0;
      c.s += c.v * dt;
      while (c.s >= c.seg.len) {
        c.s -= c.seg.len;
        if (c.seg.kind === 'lane') c.seg = nextSeg(c);
        else if (c.bus) { c.seg = c.seg.toSeg; c.n++; c.ri = (c.ri + 1) % route.length; c.next = route[(c.ri + 1) % route.length]; }
        else { const e = c.seg.to; c.seg = e.seg; c.n++; c.next = pick(e, 'cp' + c.k + 'n' + c.n); }
      }
      const [x, z, dx, dz] = at(c.seg, c.s);
      c.c.position.set(x, 0.05, z); c.c.rotation.y = Math.atan2(-dz, dx);
    }
    const {lamp, cols} = TRL;
    heads.forEach((h, k) => { const ph = phaseOf(h.e.b)[h.e.d[0] !== 0 ? 0 : 1]; lamp.setColorAt(k * 3, ph === 'r' ? cols.r : cols.off); lamp.setColorAt(k * 3 + 1, ph === 'y' ? cols.y : cols.off); lamp.setColorAt(k * 3 + 2, ph === 'g' ? cols.g : cols.off); });
    lamp.instanceColor.needsUpdate = true;
  };
  // where a bus is along the loop (metres from the start of the route), for the arrival screens
  const LOOP = route.length * 56;
  const busU = (b) => b.seg.kind === 'lane' ? b.ri * 56 + b.seg.e.ma + b.s : (b.ri + 1) * 56 - 7 + b.s * 0.5;
  const eta = (st) => buses.map((b) => { let d = ((st.u - busU(b)) % LOOP + LOOP) % LOOP; if (b.served === st.id && d > LOOP - 20) d = 0; const nStops = STOPS.filter((o) => { const q = ((o.u - busU(b)) % LOOP + LOOP) % LOOP; return q > 1 && q < d; }).length; return d / 6.2 + nStops * 11 + (b.served === st.id && b.dwell > 0 ? -999 : 0); }).sort((a, b) => a - b);
  return {tick, cars, buses, route, STOPS, eta};
})();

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
if (new URLSearchParams(location.search).has('dbg')) window.__dbg = {flyTo, THREE, city, camera, controls}; // dev only: ?dbg
const resize = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();

// ---------- highlight + search ----------
const hint = document.getElementById('hint');
const tag = document.getElementById('tag'), tagN = document.getElementById('tagN'), tagH = document.getElementById('tagH');
const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 8, 48), new THREE.MeshBasicMaterial({color: YEL}));
ring.rotation.x = Math.PI / 2; ring.visible = false; scene.add(ring);
let picked = null;
const pick = (r) => {
  if (r.walk) { enterWalk(...r.walk); return; }
  if (walk) exitWalk();
  picked = r; hint.style.opacity = 0; controls.minDistance = 12;
  if (r.kind === 'دور') { // up close, in front of them (a bit to the side so the name tag shows too)
    const W = r.obj.getWorldPosition(new THREE.Vector3()), F = new THREE.Vector3(0, 0, 1).applyQuaternion(r.obj.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize();
    r.b.x = W.x; r.b.z = W.z; r.b.f = (W.y + 0.9) / FH; ring.visible = false; controls.minDistance = 2;
    tagN.textContent = `${r.icon} ${r.n}`; tagH.textContent = `${r.role} · ${r.h}`; tagH.style.direction = 'rtl'; tagH.style.fontFamily = FONT;
    flyTo(new THREE.Vector3(W.x + F.x * 5.2 + F.z * r.side, W.y + 2.3, W.z + F.z * 5.2 - F.x * r.side), new THREE.Vector3(W.x, W.y + 1.75, W.z));
    if (!LIVE) history.replaceState(null, '', `?بيت=${encodeURIComponent(r.n + ' ' + r.h)}`);
    return;
  }
  const b = r.b, h = b.f * FH;
  const R = Math.max(b.w, b.d) * 0.75;
  ring.position.set(b.x, r.up ? 0.3 : h + 0.4, b.z + (r.ringDz ?? (r.up ? 4 : 0))); ring.scale.setScalar(R); ring.visible = !r.noRing;
  const sub = (txt, ar) => { ar = ar || /[؀-ۿ]/.test(txt); tagH.textContent = txt; tagH.style.direction = ar ? 'rtl' : 'ltr'; tagH.style.fontFamily = ar ? FONT : ''; };
  if (r.kind === 'فاضي') { tagN.textContent = '🏗️ بيت فاضي'; sub('علّق باسمك على آخر مقطع ويصير لك!', true); }
  else if (r.kind === 'شارع') { tagN.textContent = `🛣️ ${r.n}`; r.h ? sub(r.h, false) : sub(r.note, true); }
  else if (r.kind === 'معلم') { tagN.textContent = `${r.icon} ${r.n}`; sub(r.note, true); }
  else if (r.kind === 'محل') { tagN.textContent = `${r.icon} ${r.n}`; r.owner ? sub(r.owner.h || r.owner.n, !r.owner.h) : sub('اللوحة فاضية، علّق باسمك عشان نكتبه عليها!', true); }
  else { tagN.textContent = r.kind === 'نخلة' ? `🌴 نخلة ${r.n}` : `${r.vip ? '⭐' : '🏠'} بيت ${r.n}`; sub(r.h || '', false); }
  if (r.bus) { // behind the bus on its door side, looking ahead along the road; the loop keeps the camera with it
    const y = r.bus.c.rotation.y, f = [Math.cos(y), -Math.sin(y)], rt = [Math.sin(y), Math.cos(y)];
    flyTo(new THREE.Vector3(b.x - f[0] * 17 + rt[0] * 8, 8, b.z - f[1] * 17 + rt[1] * 8), new THREE.Vector3(b.x + f[0] * 4, 1.6, b.z + f[1] * 4));
  } else if (r === SHAR.item) { // in front of them, a little to the side, so you see his face and the goat
    const y = SHAR.s.rotation.y, fx = Math.sin(y), fz = Math.cos(y);
    flyTo(new THREE.Vector3(b.x + fx * 6.5 + fz * 2.5, 3.4, b.z + fz * 6.5 - fx * 2.5), new THREE.Vector3(b.x + fx * 1.5, 1.1, b.z + fz * 1.5));
  } else if (r.front) { // shops and street signs: look at them from the street
    flyTo(new THREE.Vector3(b.x - 4, h + (r.up ?? 5), b.z + r.front), new THREE.Vector3(b.x, r.ty ?? h * (r.up ? 0.5 : 0.85), b.z + (r.up ? 2 : 0)));
  } else {
    const dist = 34 + R * 1.6;
    flyTo(new THREE.Vector3(b.x - dist * 0.35, h + dist * 0.75, b.z + dist * 0.85), new THREE.Vector3(b.x, h * 0.6, b.z));
  }
  if (r.kind !== 'فاضي' && !LIVE) history.replaceState(null, '', `?بيت=${encodeURIComponent(r.n + (r.h ? ' ' + r.h : ''))}`);
};
// ---------- مركز الدفاع المدني (Day 10): across the main street from the market, same place as the episode ----------
// garage x 70..94, z 14..26 (doors face the street), hose-drying tower at (99, 21), two fire engines on the apron,
// an emergency-exit sign under the market arch and an assembly point by the market's west corner.
const STN = {x0: 70, x1: 94, z0: 14, z1: 26, h: 6.5, tower: [99, 21]};
const STN_SOLIDS = [{x: 82, z: 20, w: 24, d: 12}, {x: 99, z: 21, w: 4.4, d: 4.4}, {x: 85.1, z: 11.8, w: 2.9, d: 4.4}];
const fireTrucks = []; // [red lens material, blue lens material] per truck, flashed in the render loop
{
  const S = new THREE.Group(); city.add(S);
  const {P, ext, paint, glass, head, tail, amber, black, dark, chrome} = VEH, B = new THREE.BoxGeometry(1, 1, 1);
  const cx = (STN.x0 + STN.x1) / 2, w = STN.x1 - STN.x0;
  // beige stone cladding (like most government buildings in Riyadh)
  const stone = (rx, ry) => { const t = canvasTex(128, 128, (g) => { g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#d4c3a1'; g.lineWidth = 2; for (let y = 0; y <= 128; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); for (let x = (y / 32) % 2 ? 0 : 32; x < 128; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } }, true); t.repeat.set(rx, ry); return toon({map: t}); };
  const sbox = (bw, bh, bd, x, y, z, rx = bw / 3, ry = bh / 3) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), stone(rx, ry)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; S.add(m); return m; };
  // apron: concrete, yellow box in front of each bay, the kerb cut to the street
  plane(w + 12, 10, tm('#c9c9c4'), cx + 3, 0.05, 9, S);
  for (const x of [73.2, 79.2, 85.1]) { for (const dx of [-2.7, 2.7]) box(0.18, 0.02, 8, '#fcc419', x + dx, 0.07, 9.8, S); box(5.6, 0.02, 0.18, '#fcc419', x, 0.07, 5.9, S); }
  // ---- vehicle hall (3 bays), x 70..88, z 14..26, hollow so the open bays show the engines inside
  const H = 6.2, HX0 = 70, HX1 = 88, HC = (HX0 + HX1) / 2;
  sbox(HX1 - HX0, H, 0.4, HC, H / 2, 25.8);
  sbox(0.4, H, 12, HX0 + 0.2, H / 2, 20);
  box(HX1 - HX0, 0.4, 12, '#d9cdb3', HC, H + 0.2, 20, S);
  plane(HX1 - HX0, 12, tm('#8d8f93'), HC, 0.08, 20, S);
  for (let k = 0; k < 9; k++) box(0.5, 1.1, 0.3, k % 3 ? '#e8a317' : '#2b2d31', 71.4 + k * 1.9, 1.8, 25.4, S); // turnout gear on hooks
  for (let k = 0; k < 9; k++) box(0.42, 0.3, 0.35, '#e8a317', 71.4 + k * 1.9, 2.55, 25.4, S);                    // helmets
  for (const x of [HX0 + 0.4, 76.2, 82.2]) sbox(0.8, H, 0.5, x, H / 2, 14.2, 0.3, 2);
  sbox(HX1 - HX0, 1.2, 0.5, HC, H - 0.6, 14.2, 6, 0.4);
  // parapet with Najdi triangles
  sbox(HX1 - HX0, 0.8, 0.4, HC, H + 0.8, 14.2, 6, 0.3);
  { const tri = new THREE.ConeGeometry(0.32, 0.55, 4); tri.rotateY(Math.PI / 4); const m = instanced(tri, tm('#e9dcc0'), 38); for (let k = 0; k < 19; k++) { setI(m, k, [HX0 + 0.5 + k * 0.95, H + 1.48, 14.2]); setI(m, 19 + k, [HX0 + 0.5 + k * 0.95, H + 1.48, 25.8]); } S.add(m); }
  // roll-up doors: bay 1 closed, bays 2 and 3 open (the shutter rolled up under the lintel)
  const doorMat = toon({map: canvasTex(128, 128, (g) => { g.fillStyle = '#c92a2a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#a61e1e'; for (let y = 0; y < 128; y += 9) g.fillRect(0, y, 128, 2); g.fillStyle = '#e9ecef'; g.fillRect(0, 60, 128, 7); })});
  [[73.2, false], [79.2, true], [85.1, true]].forEach(([x, open], i) => {
    if (open) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 5.3, 14), doorMat); r.rotation.z = Math.PI / 2; r.position.set(x, 4.65, 14.4); S.add(r); }
    else { const m = new THREE.Mesh(new THREE.BoxGeometry(5.3, 5.0, 0.08), doorMat); m.position.set(x, 2.5, 14.15); S.add(m); }
    box(1.0, 0.8, 0.06, '#ffffff', x, 5.6, 13.92, S);
    plane(0.92, 0.72, new THREE.MeshBasicMaterial({map: textBoard(128, 100, '#c92a2a', [{text: AR(i + 1), y: 56, color: '#fff', font: `900 76px ${FONT}`}])}), x, 5.6, 13.88, S, 0).rotation.y = Math.PI;
  });
  // ---- admin block (two floors), x 88..94
  sbox(6, 8.4, 12, 91, 4.2, 20);
  sbox(6.4, 0.6, 12.4, 91, 8.7, 20);
  { const tri = new THREE.ConeGeometry(0.32, 0.55, 4); tri.rotateY(Math.PI / 4); const m = instanced(tri, tm('#e9dcc0'), 7); for (let k = 0; k < 7; k++) setI(m, k, [88.3 + k * 0.9, 9.27, 13.85]); S.add(m); }
  const win = new THREE.MeshPhongMaterial({color: '#2f6f62', shininess: 90, specular: '#9fd'});
  for (const y of [2.2, 5.9]) for (const x of [89.6, 92.4]) { if (y < 3 && x < 90) continue; box(1.9, 1.6, 0.06, '#b8a88a', x, y, 13.97, S); P(B, win, [x, y, 13.93], [1.7, 1.4, 0.04], null, S); }
  for (const y of [2.2, 5.9]) for (const z of [16.5, 20, 23.5]) { box(0.06, 1.6, 2.2, '#b8a88a', 94.03, y, z, S); P(B, win, [94.07, y, z], [0.04, 1.4, 2.0], null, S); }
  P(B, win, [89.6, 1.25, 13.93], [1.5, 2.5, 0.04], null, S); box(2.4, 0.15, 1.6, '#495057', 89.6, 2.75, 13.2, S); // entrance + canopy
  for (const s of [-1, 1]) box(0.08, 2.7, 0.08, '#495057', 89.6 + s * 1.1, 1.35, 12.5, S);
  // name board on the hall parapet: Saudi green, the international civil-defence sign (blue triangle in an orange circle)
  box(15.4, 2.6, 0.2, '#ffffff', 79, 8.6, 14.0, S);
  const sign = plane(15.1, 2.35, new THREE.MeshBasicMaterial({map: canvasTex(1600, 250, (g) => {
    g.fillStyle = '#0b6b3a'; g.fillRect(0, 0, 1600, 250); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(10, 10, 1580, 230);
    const ex = 1460, ey = 125; g.fillStyle = '#f76707'; g.beginPath(); g.arc(ex, ey, 92, 0, 7); g.fill(); g.fillStyle = '#1864ab'; g.beginPath(); g.moveTo(ex, ey - 70); g.lineTo(ex + 64, ey + 46); g.lineTo(ex - 64, ey + 46); g.closePath(); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillStyle = '#fff';
    g.font = `700 44px ${FONT}`; g.fillText('المديرية العامة للدفاع المدني', 690, 58);
    g.font = `900 104px ${FONT}`; g.fillText('مركز الدفاع المدني', 690, 150);
    g.font = `700 36px ${FONT}`; g.fillStyle = '#d3f9d8'; g.fillText('مدينة شرحوت · ٩٩٨', 690, 222);
  })}), 79, 8.6, 13.88, S, 0);
  sign.rotation.y = Math.PI;
  // ---- drill tower (concrete, window openings, balconies), at STN.tower
  { const T = new THREE.Group(); T.position.set(STN.tower[0], 0, STN.tower[1]); S.add(T);
    const tw = new THREE.Mesh(new THREE.BoxGeometry(4.2, 15, 4.2), stone(1.4, 5)); tw.position.y = 7.5; tw.castShadow = true; T.add(tw);
    box(4.5, 0.7, 4.5, '#c92a2a', 0, 15.35, 0, T);
    for (const y of [3.4, 7.0, 10.6]) { box(1.4, 1.8, 0.05, '#1f2126', -0.8, y, -2.13, T); box(0.05, 1.8, 1.4, '#1f2126', -2.13, y, 0.6, T); box(2.6, 0.15, 1.1, '#adb5bd', 0.6, y - 1.0, -2.65, T); box(2.6, 0.06, 0.06, '#c92a2a', 0.6, y - 0.1, -3.18, T); for (const x of [-0.7, 0.6, 1.9]) box(0.06, 0.9, 0.06, '#c92a2a', x, y - 0.5, -3.18, T); }
    const hose = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 9, 8), tm('#f8f9fa')); hose.position.set(1.6, 9.5, -2.25); T.add(hose); }
  // ---- fire engines: Saudi Civil Defence style (red, crew cab, roller shutters, white/lime stripes, blue-red light bar)
  const W = 2.5;
  const decal = (text, sub, bw, bh, bg = '#c92a2a') => new THREE.MeshBasicMaterial({map: textBoard(512, Math.round(512 * bh / bw), bg, [{text, y: Math.round(256 * bh / bw) - (sub ? 18 : -6), color: '#fff', font: `900 ${Math.round(512 * bh / bw * 0.38)}px ${FONT}`}, ...(sub ? [{text: sub, y: Math.round(512 * bh / bw) - 30, color: '#d8f5a2', font: `900 ${Math.round(512 * bh / bw * 0.26)}px Arial`, dir: 'ltr'}] : [])], bg), transparent: false});
  const shutterTex = canvasTex(64, 128, (g) => { g.fillStyle = '#d5d9de'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#aab1b9'; for (let y = 0; y < 128; y += 6) g.fillRect(0, y, 64, 1.5); g.fillStyle = '#868e96'; g.fillRect(24, 112, 16, 6); });
  const chevTex = canvasTex(256, 256, (g) => { g.fillStyle = '#c92a2a'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#d8f5a2'; for (let i = -256; i < 512; i += 64) { g.beginPath(); g.moveTo(i, 256); g.lineTo(i + 32, 256); g.lineTo(i + 160, 0); g.lineTo(i + 128, 0); g.closePath(); g.fill(); } });
  const engine = (x, z, ry, ladder) => {
    const t = new THREE.Group(); t.position.set(x, 0.05, z); t.rotation.y = ry; S.add(t);
    const red = paint('#d01f1f');
    P(B, black, [0, 0.85, 0], [9.4, 0.3, 1.2], null, t);
    // crew cab, forward control
    P(ext([[1.3, 0.85], [4.55, 0.85], [4.65, 1.15], [4.62, 1.8], [4.5, 2.0], [4.35, 3.1], [4.12, 3.3], [1.3, 3.3]], W, 0.1), red, [0, 0, 0], null, null, t);
    P(ext([[4.4, 2.05], [4.53, 2.0], [4.33, 3.05], [4.2, 3.1]], W - 0.16, 0.02), glass, [0.02, 0, 0], null, null, t);
    P(B, paint('#f8f9fa'), [2.9, 3.33, 0], [3.2, 0.06, W - 0.1], null, t); // white roof
    for (const s of [-1, 1]) {
      P(ext([[3.35, 2.05], [4.3, 2.05], [4.17, 2.95], [3.35, 2.95]], 0.03, 0.01), glass, [0, 0, s * (W / 2 + 0.005)], null, null, t);
      P(B, glass, [2.25, 2.5, s * (W / 2 + 0.005)], [1.5, 0.85, 0.02], null, t);
      for (const xx of [3.25, 1.4]) P(B, dark, [xx, 1.9, s * (W / 2 + 0.004)], [0.02, 2.2, 0.01], null, t);
      const d = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.55), decal('الدفاع المدني', '998', 1.0, 0.55)); d.position.set(3.8, 1.45, s * (W / 2 + 0.012)); d.rotation.y = s > 0 ? 0 : Math.PI; t.add(d);
      P(B, black, [4.7, 2.5, s * (W / 2 + 0.25)], [0.06, 0.5, 0.16], null, t); P(B, chrome, [4.6, 2.75, s * (W / 2 + 0.12)], [0.04, 0.04, 0.26], null, t);
      P(B, head, [4.64, 1.3, s * 0.85], [0.04, 0.2, 0.4], null, t); P(B, amber, [4.64, 1.08, s * 0.95], [0.04, 0.08, 0.22], null, t);
      P(B, tm('#2b2d31'), [4.1, 0.95, s * (W / 2 + 0.02)], [0.5, 0.45, 0.05], null, t);
    }
    P(B, black, [4.66, 1.55, 0], [0.04, 0.38, 1.2], null, t);
    for (let k = 0; k < 4; k++) P(B, chrome, [4.68, 1.42 + k * 0.09, 0], [0.01, 0.02, 1.18], null, t);
    P(B, paint('#f8f9fa'), [4.72, 0.92, 0], [0.14, 0.26, W + 0.1], null, t);
    // light bar (red / blue) on the cab roof
    const rl = new THREE.MeshBasicMaterial({color: '#ff2b2b'}), bl = new THREE.MeshBasicMaterial({color: '#2f6bff'});
    P(B, dark, [3.7, 3.42, 0], [0.38, 0.12, 2.0], null, t); P(B, rl, [3.7, 3.54, -0.5], [0.34, 0.14, 0.9], null, t); P(B, bl, [3.7, 3.54, 0.5], [0.34, 0.14, 0.9], null, t);
    fireTrucks.push([rl, bl]);
    // body with roller-shutter lockers
    P(B, red, [-1.75, 2.05, 0], [5.9, 2.25, W], null, t);
    for (const s of [-1, 1]) for (const lx of [-3.75, -1.75, 0.25]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.55), toon({map: shutterTex})); m.position.set(lx, 2.2, s * (W / 2 + 0.012)); m.rotation.y = s > 0 ? 0 : Math.PI; t.add(m); }
    for (const s of [-1, 1]) { P(B, paint('#f8f9fa'), [-0.2, 1.17, s * (W / 2 + 0.01)], [9.0, 0.16, 0.02], null, t); P(B, tm('#c0eb75'), [-0.2, 1.03, s * (W / 2 + 0.01)], [9.0, 0.1, 0.02], null, t); }
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.1, 2.2), toon({map: chevTex})); m.position.set(-4.71, 2.05, 0); m.rotation.y = -Math.PI / 2; t.add(m); }
    for (const s of [-1, 1]) P(B, tail, [-4.72, 1.1, s * 0.95], [0.04, 0.22, 0.32], null, t);
    // roof: ladder rails / turntable + aerial ladder over the cab
    if (ladder) {
      const tt = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 0.4, 20), tm('#495057')); tt.position.set(-3.4, 3.4, 0); t.add(tt);
      const L = new THREE.Group(); L.position.set(-3.4, 3.75, 0); L.rotation.z = 0.06; t.add(L);
      for (const zz of [-0.45, 0.45]) { P(B, chrome, [3.7, 0, zz], [8.6, 0.16, 0.08], null, L); P(B, chrome, [3.4, 0.35, zz], [7.6, 0.08, 0.06], null, L); }
      for (let k = 0; k < 18; k++) P(B, chrome, [-0.3 + k * 0.48, 0.03, 0], [0.05, 0.05, 0.9], null, L);
      P(B, tm('#d01f1f'), [7.7, 0.1, 0], [0.6, 0.5, 1.1], null, L); // basket
    } else {
      for (const zz of [-0.6, 0.6]) P(B, chrome, [-1.8, 3.3, zz], [5.0, 0.08, 0.08], null, t);
      for (let k = 0; k < 10; k++) P(B, chrome, [-4.0 + k * 0.5, 3.3, 0], [0.05, 0.05, 1.2], null, t);
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.9, 16), tm('#e9ecef')); reel.rotation.x = Math.PI / 2; reel.position.set(0.6, 3.55, 0); t.add(reel);
    }
    for (const s of [-1, 1]) { VEH.wheel(t, 3.35, s * (W / 2 - 0.2), 0.55, 0.36); VEH.wheel(t, -2.4, s * (W / 2 - 0.2), 0.55, 0.36); if (ladder) VEH.wheel(t, -3.6, s * (W / 2 - 0.2), 0.55, 0.36); }
  };
  engine(79.2, 19.8, Math.PI / 2, false); // in bay 2, nose out
  engine(85.1, 14.4, Math.PI / 2, true);  // ladder engine half out of bay 3
  // emergency exit under the market arch
  box(4.2, 1.35, 0.14, '#ffffff', 84, 6.75, -10.45, S);
  plane(4, 1.25, new THREE.MeshBasicMaterial({map: textBoard(512, 160, '#2b8a3e', [{text: 'مخرج طوارئ ⬅', y: 84, color: '#fff', font: `900 66px ${FONT}`}])}), 84, 6.75, -10.37, S, 0);
  // assembly point
  { const A = new THREE.Group(); A.position.set(66, 0, -9.2); S.add(A);
    plane(7, 6, new THREE.MeshBasicMaterial({color: '#40c057', transparent: true, opacity: 0.55}), 0, 0.07, -3.6, A);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 8), tm('#adb5bd')); pole.position.y = 1.6; A.add(pole);
    box(2.6, 2.6, 0.12, '#ffffff', 0, 3.9, 0.05, A);
    plane(2.45, 2.45, new THREE.MeshBasicMaterial({map: textBoard(512, 512, '#2b8a3e', [{text: '⬇ ⬆', y: 200, color: '#fff', font: `900 150px Arial`, dir: 'ltr'}, {text: 'نقطة تجمّع', y: 420, color: '#fff', font: `900 78px ${FONT}`}])}), 0, 3.9, 0.12, A, 0); }
}
// ---------- مركز شرطة شرحوت (Day 13): the empty plot east of the civil-defence tower, same place as the episode ----------
// plot x 121..161, z 9.2..31 (block wall + steel railing, sliding gate, boom barrier, guard booth); two-storey stone
// building x 127..155, z 17..27 facing the street: glass-fronted operations room (3x3 CCTV video wall, consoles with twin
// monitors, seated operators with headsets, a supervisor), lobby (glass doors, reception counter, waiting seats, flags),
// holding cell (bars, barred door, steel bench + toilet); upstairs window band with stone fins; big green sign, «٩٩٩»
// boards, canopy on columns, roof parapet, AC units, water tanks, radio mast and the city flag. Patrol cars parked in
// their bays, officers walking the yard, a guard at the gate and a traffic officer on the corner.
const PS = {x0: 121, x1: 161, z0: 9.2, z1: 31}, PB = {x0: 127, x1: 155, z0: 17, z1: 27}, PRH = 3.6, PG0 = 0.15, PG1 = PG0 + PRH;
const POPS = [127, 139], PLOB = [139, 145], PCELL = [145, 155], PGATE = [134.2, 139.8];
STN_SOLIDS.push({x: 141, z: 22, w: 28.6, d: 10.6}, {x: PGATE[0] - 2.2, z: PS.z0 + 1.6, w: 2.2, d: 2.2},
  {x: (PS.x0 + PGATE[0]) / 2, z: PS.z0, w: PGATE[0] - PS.x0, d: 0.5}, {x: (PGATE[1] + PS.x1) / 2, z: PS.z0, w: PS.x1 - PGATE[1], d: 0.5},
  {x: PS.x0, z: 20, w: 0.5, d: 21.8}, {x: PS.x1, z: 20, w: 0.5, d: 21.8}, {x: 141, z: PS.z1, w: 40, d: 0.5}, {x: 150.6, z: 13.4, w: 7.4, d: 5});
const polWalkers = []; let polFlag = null;
{
  const S = new THREE.Group(); city.add(S);
  const {P, glass, chrome} = VEH, B = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 14);
  const cx = (PB.x0 + PB.x1) / 2, W = PB.x1 - PB.x0;
  const stone = (rx, ry, col = '#e6d7b8', line = '#cdb994') => { const t = canvasTex(128, 128, (g) => { g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.strokeStyle = line; g.lineWidth = 2; for (let y = 0; y <= 128; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); for (let x = (y / 32) % 2 ? 0 : 32; x < 128; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } }, true); t.repeat.set(rx, ry); return toon({map: t}); };
  const sbox = (bw, bh, bd, x, y, z, rx = bw / 3, ry = bh / 3, col, par = S) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), stone(rx, ry, col)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; par.add(m); return m; };
  const win = new THREE.MeshPhongMaterial({color: '#2f6f62', shininess: 90, specular: '#9fd', transparent: true, opacity: 0.55, depthWrite: false}); // glass must not hide the name tags behind it
  const steel = new THREE.MeshPhongMaterial({color: '#9aa1a9', shininess: 80, specular: '#ddd'}), rail = tm('#2f3a35'), GREEN = '#1f6f43';
  const cyl = (r, h, mat, x, y, z, par = S, seg) => { const m = new THREE.Mesh(seg ? new THREE.CylinderGeometry(r, r, h, seg) : CYL, mat); if (!seg) m.scale.set(r, h, r); m.position.set(x, y, z); m.castShadow = true; par.add(m); return m; };
  const vsign = (w, h, tex, x, y, z, ry = Math.PI, par = S) => { const m = plane(w, h, new THREE.MeshBasicMaterial({map: tex}), x, y, z, par, 0); m.rotation.y = ry; return m; };
  const person = (kind, seed, x, z, ry, y = 0.07) => { const p = PEOPLE(kind, seed); p.g.position.set(x, y, z); p.g.rotation.y = ry; animatePerson(p, 0, false); S.add(p.g); return p; };
  // CCTV feeds: dark frames with a street, cars, a timestamp, the camera name and a red REC dot
  const feed = (i) => canvasTex(256, 144, (g) => {
    g.fillStyle = '#1b2430'; g.fillRect(0, 0, 256, 144); g.fillStyle = '#3a4250'; g.fillRect(0, 70 + (i % 3) * 8, 256, 34);
    g.strokeStyle = '#d9d9d9'; g.setLineDash([12, 10]); g.lineWidth = 2; g.beginPath(); g.moveTo(0, 87 + (i % 3) * 8); g.lineTo(256, 87 + (i % 3) * 8); g.stroke(); g.setLineDash([]);
    for (let k = 0; k < 4; k++) { g.fillStyle = ['#c9b48f', '#b8a27a', '#d6c4a0'][(i + k) % 3]; g.fillRect(8 + k * 64, 18 + ((i + k) % 2) * 8, 48, 46); g.fillStyle = '#2b5f86'; for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) g.fillRect(14 + k * 64 + c * 14, 26 + r * 16 + ((i + k) % 2) * 8, 8, 9); }
    for (let k = 0; k < 2; k++) { g.fillStyle = ['#f1f3f5', '#c92a2a', '#495057', '#1971c2'][(i + k * 2) % 4]; g.fillRect(30 + ((i * 53 + k * 110) % 190), 76 + (i % 3) * 8 + k * 12, 30, 11); }
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, 256, 18); g.fillStyle = '#fff'; g.font = '700 12px Arial'; g.fillText('CAM-0' + (i + 1), 6, 13); g.fillText('2026-12-08 14:' + String(20 + i * 3).padStart(2, '0'), 140, 13);
    g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(250 - 2, 135, 4, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 10px Arial'; g.fillText('REC', 220, 139);
    if (i === 4) { g.strokeStyle = '#ff3b3b'; g.lineWidth = 3; g.strokeRect(150, 64, 26, 40); g.fillStyle = '#ff3b3b'; g.font = '700 11px Arial'; g.fillText('MOTION', 146, 60); g.fillStyle = '#222'; g.fillRect(156, 70, 14, 30); }
  });
  const feeds = Array.from({length: 9}, (_, i) => feed(i));
  // ---- the plot: paving, kerb, boundary wall + railing, gate pillars with lamps, sliding gate, boom barrier ----
  plane(PS.x1 - PS.x0, PS.z1 - PS.z0, tm('#cfc6b4'), (PS.x0 + PS.x1) / 2, 0.045, (PS.z0 + PS.z1) / 2, S);
  { const t = canvasTex(64, 64, (g) => { g.fillStyle = '#d8cfbd'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#bfb49f'; g.lineWidth = 2; g.strokeRect(0, 0, 32, 32); g.strokeRect(32, 32, 32, 32); }, true); t.repeat.set(10, 3); plane(W + 2, 6.6, toon({map: t}), cx, 0.055, 13.4, S); } // interlocking pavers in front
  const wallRun = (a, b, z) => { sbox(b - a, 1.1, 0.35, (a + b) / 2, 0.55, z, (b - a) / 3, 0.4, '#d9c9a6'); const n = Math.floor((b - a) / 0.35), m = instanced(new THREE.BoxGeometry(0.04, 0.9, 0.04), rail, n); for (let j = 0; j < n; j++) setI(m, j, [a + 0.2 + j * 0.35, 1.55, z]); S.add(m); box(b - a, 0.06, 0.08, '#2f3a35', (a + b) / 2, 2.0, z, S); };
  wallRun(PS.x0, PGATE[0] - 0.4, PS.z0); wallRun(PGATE[1] + 0.4, PS.x1, PS.z0);
  for (const x of [PS.x0, PS.x1]) sbox(0.35, 1.8, PS.z1 - PS.z0, x, 0.9, (PS.z0 + PS.z1) / 2, 0.2, 0.6, '#d9c9a6');
  sbox(PS.x1 - PS.x0, 1.8, 0.35, (PS.x0 + PS.x1) / 2, 0.9, PS.z1, 13, 0.6, '#d9c9a6');
  for (const x of [PGATE[0] - 0.4, PGATE[1] + 0.4]) { sbox(0.7, 2.6, 0.7, x, 1.3, PS.z0, 0.3, 0.9, '#d9c9a6'); cyl(0.2, 0.3, toon({color: '#fff3bf', emissive: '#ffe066', emissiveIntensity: 0.5}), x, 2.75, PS.z0, S, 12); }
  { const gt = new THREE.Group(); gt.position.set(PGATE[1] + 2.6, 0, PS.z0 + 0.5); S.add(gt); box(5.2, 0.12, 0.08, '#2f3a35', 0, 1.85, 0, gt); box(5.2, 0.12, 0.08, '#2f3a35', 0, 0.2, 0, gt); const m = instanced(new THREE.BoxGeometry(0.05, 1.65, 0.05), rail, 26); for (let j = 0; j < 26; j++) setI(m, j, [-2.5 + j * 0.2, 1.02, 0]); gt.add(m); } // sliding gate, slid open
  { const bm = new THREE.Group(); bm.position.set(PGATE[0] + 0.1, 0, PS.z0 - 0.35); S.add(bm); box(0.4, 1.0, 0.4, '#e9ecef', 0, 0.5, 0, bm); const arm = new THREE.Group(); arm.position.y = 0.95; bm.add(arm); for (let k = 0; k < 5; k++) box(1.0, 0.09, 0.09, k % 2 ? '#ffffff' : '#e03131', 0.6 + k * 1.0, 0, 0, arm); }
  // number plate of the station on the left gate pillar
  vsign(1.2, 0.6, textBoard(256, 128, '#1f6f43', [{text: 'شرطة', y: 52, color: '#fff', font: `900 50px ${FONT}`}, {text: '٩٩٩', y: 106, color: '#ffe066', font: `900 40px ${FONT}`}]), PGATE[0] - 0.4, 2.0, PS.z0 - 0.37);
  // guard booth with a window, green roof and the gate officer
  { const gb = new THREE.Group(); gb.position.set(PGATE[0] - 2.2, 0, PS.z0 + 1.6); S.add(gb);
    sbox(1.8, 2.6, 1.8, 0, 1.3, 0, 0.6, 0.9, undefined, gb); box(2.2, 0.2, 2.2, GREEN, 0, 2.7, 0, gb);
    P(B, glass, [0, 1.6, -0.91], [1.3, 0.9, 0.04], null, gb); P(B, glass, [0.91, 1.6, 0], [0.04, 0.9, 1.1], null, gb); }
  const gate = person('police', 'gate', PGATE[0] + 0.75, PS.z0 + 0.45, Math.PI); // in the gateway by the barrier, so he can be seen; // دحوم @dhoom10.yy asked «انا الشرطه»: the gate officer
  { const tg = nameTag('دحوم', '@dhoom10.yy', '👮 شرطي البوابة'); tg.position.set(PGATE[0] + 0.75, 2.75, PS.z0 + 0.45); S.add(tg); addRole(gate, tg, 'الشرطي دحوم', '@dhoom10.yy', '👮', 'شرطي البوابة في مركز الشرطة', -1.4); }
  vsign(1.5, 0.4, textBoard(512, 144, '#ffffff', [{text: 'نقطة الحراسة', y: 50, color: GREEN, font: `900 52px ${FONT}`}, {text: 'الشرطي دحوم', y: 110, color: '#212529', font: `900 46px ${FONT}`}], GREEN), PGATE[0] - 2.2, 2.36, PS.z0 + 0.67);
  // parking bays + two parked patrol cars (nose to the gate), palms, flowerbed
  for (let i = 0; i < 4; i++) box(0.1, 0.02, 5, '#ffffff', 146.6 + i * 3.1, 0.07, 13.2, S);
  for (const x of [148.15, 151.25]) { const c = VEH.make.police(); c.position.set(x, 0.05, 13.4); c.rotation.y = Math.PI / 2; S.add(c); }
  vsign(2.6, 0.5, textBoard(512, 100, '#1f6f43', [{text: 'مواقف الدوريات', y: 52, color: '#fff', font: `900 56px ${FONT}`}]), 149.7, 1.6, 10.6);
  for (const x of [148.4, 151]) box(0.08, 1.4, 0.08, '#495057', x, 0.7, 10.64, S);
  box(W, 0.3, 1.2, '#b9a37b', cx, 0.2, PB.z0 - 1.3, S);
  { const n = 18, m = instanced(new THREE.SphereGeometry(0.42, 10, 8), tm('#3c8d3c'), n); for (let i = 0; i < n; i++) setI(m, i, [PB.x0 + 0.8 + i * 1.55, 0.55, PB.z0 - 1.3], 0, [1, 0.8, 1]); S.add(m); }
  // ---- the building (two storeys) ----
  box(W + 0.6, PG0, PB.z1 - PB.z0 + 0.6, '#b8a988', cx, PG0 / 2, 22, S);
  sbox(W, 2 * PRH, 0.3, cx, PG0 + PRH, PB.z1, W / 3, 2.4);
  for (const x of [PB.x0, PB.x1]) sbox(0.3, 2 * PRH, PB.z1 - PB.z0, x, PG0 + PRH, 22, 3.4, 2.4);
  // ground floor front: operations room glass curtain wall with mullions | lobby glass doors | cell-room wall
  // the operations room is a double-height glass hall (both floors), so its video wall shows from the street
  P(B, win, [(POPS[0] + POPS[1]) / 2, PG0 + PRH, PB.z0 + 0.05], [POPS[1] - POPS[0] - 0.2, 2 * PRH - 0.1, 0.06], null, S);
  for (let i = 0; i < 7; i++) box(0.12, 2 * PRH, 0.14, '#3d342b', POPS[0] + 0.1 + i * ((POPS[1] - POPS[0] - 0.2) / 6), PG0 + PRH, PB.z0 + 0.02, S);
  for (const y of [PG1, PG1 + PRH - 0.1]) box(POPS[1] - POPS[0], 0.12, 0.16, '#3d342b', (POPS[0] + POPS[1]) / 2, y, PB.z0 + 0.02, S); // transoms
  box(POPS[1] - POPS[0], 0.2, 0.18, '#3d342b', (POPS[0] + POPS[1]) / 2, PG0 + 0.12, PB.z0 + 0.02, S);
  sbox(0.9, PRH, 0.3, PLOB[0] + 0.45, (PG0 + PG1) / 2, PB.z0, 0.3, 1.2); sbox(0.9, PRH, 0.3, PLOB[1] - 0.45, (PG0 + PG1) / 2, PB.z0, 0.3, 1.2);
  sbox(PLOB[1] - PLOB[0] - 1.8, PRH - 2.7, 0.3, (PLOB[0] + PLOB[1]) / 2, PG1 - (PRH - 2.7) / 2, PB.z0, 1.4, 0.3);
  for (const s of [-1, 1]) { P(B, win, [(PLOB[0] + PLOB[1]) / 2 + s * 1.05, PG0 + 1.35, PB.z0 + 0.05], [2.0, 2.7, 0.05], null, S); box(0.05, 2.7, 0.08, '#9aa1a9', (PLOB[0] + PLOB[1]) / 2 + s * 0.05, PG0 + 1.35, PB.z0 + 0.03, S); box(0.04, 0.5, 0.06, '#d5d9de', (PLOB[0] + PLOB[1]) / 2 + s * 0.25, PG0 + 1.2, PB.z0 - 0.04, S); }
  sbox(PCELL[1] - PCELL[0], PRH, 0.3, (PCELL[0] + PCELL[1]) / 2, (PG0 + PG1) / 2, PB.z0, 3.4, 1.2);
  { const wx = (PCELL[0] + PCELL[1]) / 2 - 2.5; P(B, win, [wx, PG0 + 2.6, PB.z0 - 0.17], [1.4, 0.7, 0.04], null, S); for (let k = 0; k < 5; k++) box(0.04, 0.7, 0.04, '#5c636a', wx - 0.56 + k * 0.28, PG0 + 2.6, PB.z0 - 0.22, S); }
  { const wx = (PCELL[0] + PCELL[1]) / 2 + 1.5; P(B, win, [wx, PG0 + 1.7, PB.z0 - 0.17], [2.4, 1.6, 0.04], null, S); box(2.6, 0.12, 0.2, '#cdbb95', wx, PG0 + 0.86, PB.z0 - 0.22, S); }
  // partitions + ceiling slab (the ground floor is hollow so the rooms show through the glass)
  box(0.2, 2 * PRH, PB.z1 - PB.z0, '#efe9dc', POPS[1], PG0 + PRH, 22, S); box(0.2, PRH, PB.z1 - PB.z0, '#efe9dc', PLOB[1], (PG0 + PG1) / 2, 22, S);
  box(PB.x1 - POPS[1], 0.25, PB.z1 - PB.z0, '#efe9dc', (POPS[1] + PB.x1) / 2, PG1, 22, S);
  box(POPS[1] - POPS[0], 0.25, PB.z1 - PB.z0, '#efe9dc', (POPS[0] + POPS[1]) / 2, PG1 + PRH - 0.1, 22, S); // hall ceiling under the roof
  // upstairs: stone front with a band of windows between stone fins
  sbox(PB.x1 - POPS[1], PRH, 0.3, (POPS[1] + PB.x1) / 2, PG1 + PRH / 2, PB.z0, 5.3, 1.2);
  for (let i = 4; i < 9; i++) { const x = PB.x0 + 1.6 + i * 3.1; box(2.3, 1.8, 0.1, '#b8a88a', x, PG1 + 1.75, PB.z0 - 0.17, S); P(B, win, [x, PG1 + 1.75, PB.z0 - 0.22], [2.1, 1.6, 0.04], null, S); box(2.1, 0.04, 0.05, '#b8a88a', x, PG1 + 1.75, PB.z0 - 0.24, S); }
  for (let i = 4; i < 10; i++) box(0.22, PRH, 0.4, '#cdbb95', PB.x0 + 0.05 + i * 3.1, PG1 + PRH / 2, PB.z0 - 0.35, S);
  for (const z of [19.5, 24.5]) for (const y of [PG0 + 1.8, PG1 + 1.75]) { box(0.1, 1.5, 2.2, '#b8a88a', PB.x1 + 0.16, y, z, S); P(B, win, [PB.x1 + 0.22, y, z], [0.04, 1.3, 2.0], null, S); }
  box(W + 0.4, 0.3, 0.35, GREEN, cx, PG1 + 0.1, PB.z0 - 0.2, S); // green band between the floors
  // roof: slab, parapet with Najdi triangles, AC condensers, water tanks, radio mast
  box(W + 0.3, 0.25, PB.z1 - PB.z0 + 0.3, '#d8cfbd', cx, PG1 + PRH, 22, S);
  sbox(W + 0.3, 0.8, 0.3, cx, PG1 + PRH + 0.5, PB.z0, W / 3, 0.3); sbox(W + 0.3, 0.8, 0.3, cx, PG1 + PRH + 0.5, PB.z1, W / 3, 0.3);
  for (const x of [PB.x0, PB.x1]) sbox(0.3, 0.8, PB.z1 - PB.z0, x, PG1 + PRH + 0.5, 22, 3, 0.3);
  { const tri = new THREE.ConeGeometry(0.3, 0.5, 4); tri.rotateY(Math.PI / 4); const n = 30, m = instanced(tri, tm('#e6d7b8'), n); for (let k = 0; k < n; k++) setI(m, k, [PB.x0 + 0.4 + k * 0.94, PG1 + PRH + 1.15, PB.z0]); S.add(m); }
  for (let i = 0; i < 4; i++) { box(1.4, 0.9, 1.0, '#e9ecef', PB.x0 + 3 + i * 2.2, PG1 + PRH + 0.57, PB.z1 - 2, S); cyl(0.4, 0.04, tm('#343a40'), PB.x0 + 3 + i * 2.2, PG1 + PRH + 1.03, PB.z1 - 2, S, 14); }
  for (let i = 0; i < 2; i++) cyl(0.7, 1.4, tm('#3b82c4'), PB.x1 - 3 - i * 1.8, PG1 + PRH + 0.85, PB.z1 - 2.2, S, 16);
  { const mx = PB.x1 - 2.2, mz = 19.2, y0 = PG1 + PRH + 0.12; cyl(0.08, 7, steel, mx, y0 + 3.5, mz, S, 8);
    for (const h of [2.5, 4.5, 6.3]) for (const s of [-1, 1]) box(0.9, 0.05, 0.05, '#9aa1a9', mx + s * 0.45, y0 + h, mz, S);
    for (const s of [-1, 1]) cyl(0.03, 1.4, steel, mx + s * 0.9, y0 + 6.3, mz, S, 6);
    cyl(0.12, 0.12, new THREE.MeshBasicMaterial({color: '#ff3b3b'}), mx, y0 + 7.05, mz, S, 10); } // red aircraft light on top
  // CCTV cameras on the corners, split ACs on the east wall
  for (const [x, ry] of [[PB.x0 - 0.15, 0.6], [PB.x1 + 0.15, -0.6]]) { const c = new THREE.Group(); c.position.set(x, PG1 - 0.3, PB.z0 - 0.15); c.rotation.y = ry; S.add(c); box(0.08, 0.08, 0.3, '#e9ecef', 0, 0, 0.15, c); box(0.18, 0.16, 0.4, '#f1f3f5', 0, -0.1, -0.2, c); box(0.12, 0.1, 0.02, '#111', 0, -0.1, -0.41, c); }
  for (const z of [19, 22, 25]) { box(0.3, 0.32, 0.9, '#f8f9fa', PB.x1 + 0.32, PG1 + 1.2, z, S); box(0.5, 0.55, 0.7, '#dee2e6', PB.x1 + 0.5, PG0 + 0.4, z, S); }
  // the big sign: Saudi police green, a gold palm + crossed swords badge, «شرطة مدينة شرحوت» and the English line
  const SX = 147.4; box(12.3, 2.3, 0.12, '#ffffff', SX, PG1 + PRH - 0.75, PB.z0 - 0.52, S);
  vsign(12.1, 2.1, canvasTex(1600, 280, (g) => {
    g.fillStyle = GREEN; g.fillRect(0, 0, 1600, 280); g.strokeStyle = '#d4af37'; g.lineWidth = 8; g.strokeRect(12, 12, 1576, 256);
    const ex = 1440, ey = 140; g.fillStyle = '#d4af37'; g.beginPath(); g.arc(ex, ey, 104, 0, 7); g.fill(); g.fillStyle = GREEN; g.beginPath(); g.arc(ex, ey, 90, 0, 7); g.fill();
    g.strokeStyle = '#d4af37'; g.lineCap = 'round'; g.lineWidth = 10; g.beginPath(); g.moveTo(ex, ey + 50); g.lineTo(ex, ey - 30); g.stroke();
    for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) { g.beginPath(); g.moveTo(ex, ey - 30); g.quadraticCurveTo(ex + Math.sin(a) * 50, ey - 70, ex + Math.sin(a) * 70, ey - 20 - Math.cos(a) * 20); g.stroke(); }
    g.lineWidth = 8; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(ex - s * 62, ey + 62); g.quadraticCurveTo(ex, ey + 20, ex + s * 62, ey + 10); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillStyle = '#fff';
    g.font = `700 46px ${FONT}`; g.fillText('المديرية العامة للأمن العام', 680, 58);
    g.font = `900 112px ${FONT}`; g.fillText('شرطة مدينة شرحوت', 680, 152);
    g.direction = 'ltr'; g.font = '800 38px Arial, sans-serif'; g.fillStyle = '#d3f9d8'; g.fillText('SHARHOOT CITY POLICE  ·  999', 680, 238);
  }), SX, PG1 + PRH - 0.75, PB.z0 - 0.59);
  // «طوارئ ٩٩٩» board beside the entrance and the opening hours plate
  vsign(0.8, 0.5, textBoard(256, 160, '#c92a2a', [{text: 'طوارئ', y: 56, color: '#fff', font: `900 54px ${FONT}`}, {text: '999', y: 124, color: '#fff', font: '900 60px Arial', dir: 'ltr'}]), PLOB[0] + 0.45, PG0 + 2.2, PB.z0 - 0.17);
  vsign(1.1, 0.7, textBoard(256, 160, '#f8f9fa', [{text: 'مفتوح', y: 50, color: GREEN, font: `900 48px ${FONT}`}, {text: '٢٤ ساعة', y: 118, color: '#212529', font: `900 46px ${FONT}`}], GREEN), PLOB[1] + 1.4, PG0 + 1.9, PB.z0 - 0.17);
  // entrance canopy on two columns, three steps and a ramp with a rail
  box(PLOB[1] - PLOB[0] + 1.4, 0.3, 3.2, GREEN, (PLOB[0] + PLOB[1]) / 2, PG0 + 3.0, PB.z0 - 1.6, S);
  for (const x of [PLOB[0] - 0.3, PLOB[1] + 0.3]) cyl(0.2, 2.9, stone(0.4, 1), x, PG0 + 1.45, PB.z0 - 2.9, S, 14);
  for (let i = 0; i < 3; i++) box(PLOB[1] - PLOB[0] + 1.4, 0.12 + i * 0.1, 1.2 - i * 0.2, '#d9cdb5', (PLOB[0] + PLOB[1]) / 2, 0.06 + i * 0.05, PB.z0 - 3.4 + i * 0.5, S);
  // flagpoles by the entrance: the city flag (شرحوت) on the roof, green flags at the door
  { const flagTex = new THREE.TextureLoader().load('./img/flag.jpg'); flagTex.colorSpace = THREE.SRGBColorSpace;
    const fx = 141, fz = 22, fy = PG1 + PRH + 0.12; cyl(0.06, 6, steel, fx, fy + 3, fz, S, 8); cyl(0.1, 0.1, tm('#d4af37'), fx, fy + 6.05, fz, S, 10);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6, 8, 1), new THREE.MeshBasicMaterial({map: flagTex, side: THREE.DoubleSide})); fl.position.set(fx + 1.25, fy + 5.1, fz); S.add(fl); polFlag = fl; }
  // ---- inside: the operations room (glass front) ----
  { const x0 = POPS[0], x1 = POPS[1], ox = (x0 + x1) / 2;
    plane(x1 - x0 - 0.3, PB.z1 - PB.z0 - 0.3, tm('#5c6470'), ox, PG0 + 0.01, 22, S);
    box(7.9, 2.95, 0.2, '#16181c', ox, 3.2, PB.z1 - 0.3, S); // video wall: 3 rows x 4 in the double-height hall
    for (let i = 0; i < 12; i++) { const c = i % 4, r = Math.floor(i / 4); vsign(1.86, 0.86, feeds[i === 5 ? 4 : i % 9], ox - 2.85 + c * 1.9, 4.2 - r * 0.92, PB.z1 - 0.42, Math.PI); }
    vsign(4.2, 0.6, textBoard(512, 72, GREEN, [{text: 'غرفة العمليات · ٩٩٩', y: 38, color: '#fff', font: `900 46px ${FONT}`}]), ox, 5.2, PB.z1 - 0.2, Math.PI);
    for (const dx of [-3, 0, 3]) { box(0.9, 0.05, 0.25, '#f8f9fa', ox + dx, PG1 + PRH - 0.25, 21.5, S); box(0.9, 0.05, 0.25, '#f8f9fa', ox + dx, PG1 + PRH - 0.25, 24.5, S); } // ceiling lights
    vsign(4.2, 2.0, textBoard(512, 256, '#e9ecef', [{text: 'خريطة مدينة شرحوت', y: 40, color: '#212529', font: `900 36px ${FONT}`}, {text: '▦ ▦ ▦ ▦ ▦', y: 140, color: '#adb5bd', font: '900 70px Arial', dir: 'ltr'}, {text: '🚓 دورية ١ · ٢ · ٣ · ٤', y: 222, color: GREEN, font: `900 30px ${FONT}`}], '#495057'), x0 + 0.3, 2.1, 22, -Math.PI / 2);
    [-3.2, -1.1, 1.1, 3.2].forEach((dx, i) => {
      const k = new THREE.Group(); k.position.set(ox + dx, PG0, 23.0 + Math.abs(dx) * 0.18); k.rotation.y = -dx * 0.05; S.add(k);
      box(1.9, 0.06, 0.8, '#3a3f48', 0, 0.74, 0, k); box(1.85, 0.74, 0.06, '#2b2f36', 0, 0.37, 0.25, k);
      for (const mx of [-0.42, 0.42]) { const mo = new THREE.Group(); mo.position.set(mx, 1.12, 0.18); mo.rotation.y = mx * -0.35; k.add(mo); box(0.78, 0.48, 0.04, '#16181c', 0, 0, 0, mo); vsign(0.72, 0.42, feeds[(i * 2 + (mx > 0 ? 1 : 0)) % 9], 0, 0, -0.025, Math.PI, mo); box(0.06, 0.2, 0.06, '#16181c', 0, -0.32, 0.02, mo); }
      box(0.5, 0.03, 0.18, '#16181c', 0, 0.79, -0.15, k);
      const ch = new THREE.Group(); ch.position.set(0, 0, -0.75); k.add(ch); cyl(0.03, 0.5, steel, 0, 0.25, 0, ch, 6); box(0.5, 0.08, 0.5, '#1b1d22', 0, 0.5, 0, ch); box(0.48, 0.62, 0.08, '#1b1d22', 0, 0.85, -0.22, ch);
      const op = PEOPLE('police', 'op' + i); animatePerson(op, 0, false); op.g.position.set(0, 0.56 - op.g.scale.y * (op.legs[0]?.position.y ?? 0.84), 0.02); sitDown(op, 0.54); ch.add(op.g); op.arms.forEach((a) => { a.rotation.x = -0.9; });
      box(0.06, 0.1, 0.24, '#16181c', 0, 1.62, 0.02, ch); // headset band
    });
    const sup = person('police', 'sup', ox + 4.6, 20.3, -Math.PI * 0.85, PG0); // الملازم فوفه @ii28ii: the duty officer of the ops room
    { const tg = nameTag('الملازم فوفه', '@ii28ii', '⭐ ضابط المناوبة'); tg.position.set(ox + 4.6, PG0 + 2.55, 20.3); S.add(tg); addRole(sup, tg, 'الملازم فوفه', '@ii28ii', '⭐', 'ضابط المناوبة في غرفة العمليات'); }
    vsign(2.2, 0.5, textBoard(512, 116, '#ffffff', [{text: 'ضابط المناوبة', y: 38, color: GREEN, font: `800 38px ${FONT}`}, {text: 'الملازم فوفه', y: 86, color: '#212529', font: `900 46px ${FONT}`}], GREEN), ox - 3.4, PG0 + 2.9, PB.z0 + 0.12); sup.arms[0].rotation.x = -0.8; box(0.26, 0.02, 0.36, '#16181c', ox + 4.3, PG0 + 1.2, 20.6, S);
  }
  // ---- inside: the lobby (reception counter, officer, waiting seats, wall clock) ----
  { const lx = (PLOB[0] + PLOB[1]) / 2;
    plane(PLOB[1] - PLOB[0] - 0.2, PB.z1 - PB.z0 - 0.3, tm('#e4dccb'), lx, PG0 + 0.01, 22, S);
    box(3.2, 1.1, 0.8, '#6b5640', lx, PG0 + 0.55, 24.5, S); box(3.4, 0.06, 1.0, '#e9ecef', lx, PG0 + 1.13, 24.5, S);
    person('police', 'desk', lx, 25.4, Math.PI, PG0);
    for (let i = 0; i < 3; i++) { box(0.5, 0.45, 0.5, '#1c3d5a', PLOB[0] + 0.7, PG0 + 0.25, 19.5 + i * 0.6, S); box(0.08, 0.5, 0.5, '#1c3d5a', PLOB[0] + 0.45, PG0 + 0.7, 19.5 + i * 0.6, S); }
    vsign(1.8, 0.5, textBoard(512, 140, GREEN, [{text: 'الاستقبال', y: 72, color: '#fff', font: `900 76px ${FONT}`}]), lx, PG0 + 2.3, PB.z1 - 0.22);
    cyl(0.3, 0.04, tm('#f8f9fa'), lx + 2.2, PG0 + 2.5, PB.z1 - 0.18, S, 20).rotation.x = Math.PI / 2; }
  // ---- inside: the holding cell (bars, barred door with a lock, steel bench with a mattress, toilet, high window) ----
  { const x0 = PCELL[0], x1 = PCELL[1], ccx = (x0 + x1) / 2, BZ = 23.2;
    plane(x1 - x0 - 0.3, PB.z1 - PB.z0 - 0.3, tm('#bfc3c7'), ccx, PG0 + 0.01, 22, S);
    box(x1 - x0 - 0.4, 0.14, 0.14, '#9aa1a9', ccx, PG1 - 0.25, BZ, S); box(x1 - x0 - 0.4, 0.14, 0.14, '#9aa1a9', ccx, PG0 + 0.08, BZ, S);
    { const n = 34, m = instanced(new THREE.CylinderGeometry(0.03, 0.03, PRH - 0.35, 8), steel, n); for (let i = 0; i < n; i++) setI(m, i, [x0 + 0.4 + i * ((x1 - x0 - 0.8) / (n - 1)), (PG0 + PG1) / 2 - 0.08, BZ]); S.add(m); }
    box(0.22, 0.32, 0.12, '#3d4046', ccx + 1.4, 1.2, BZ - 0.08, S); box(0.06, 2.8, 0.18, '#9aa1a9', ccx + 0.55, 1.6, BZ, S);
    box(3.2, 0.1, 0.9, '#9aa1a9', ccx - 1.5, 0.55, PB.z1 - 0.5, S); box(3.0, 0.12, 0.8, '#4d6a8a', ccx - 1.5, 0.66, PB.z1 - 0.5, S);
    cyl(0.25, 0.5, steel, ccx + 2.3, 0.45, PB.z1 - 0.45, S, 14);
    P(B, win, [ccx, 2.8, PB.z1 - 0.17], [1.2, 0.5, 0.04], null, S); for (const dx of [-0.45, -0.15, 0.15, 0.45]) box(0.04, 0.5, 0.04, '#9aa1a9', ccx + dx, 2.8, PB.z1 - 0.2, S);
    person('police', 'cellguard', ccx - 2.5, 20.2, Math.PI * 0.5, PG0); }
  // ---- officers walking the yard (lobby door → along the wall → back) ----
  const PATH = [[142, 14.0], [142, 11.2], [129, 11.2], [129, 11.9], [141.4, 11.9], [141.4, 14.0]];
  const SEGS = PATH.map((a, i) => { const b = PATH[(i + 1) % PATH.length]; return {a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1])}; });
  const LEN = SEGS.reduce((n, g) => n + g.len, 0);
  for (let i = 0; i < 2; i++) { const p = PEOPLE('police', 'yard' + i); S.add(p.g); polWalkers.push({p, segs: SEGS, len: LEN, off: i * LEN / 2}); }
  // traffic officer on the corner, one arm up
  { const tp = person('traffic', 'corner', 118.6, 7.2, -Math.PI * 0.75); tp.arms[1].rotation.x = -2.6; }
}
// ---------- مواصلات شرحوت (Day 14): bus lane, bus stops, محطة باصات شرحوت and the taxi rank, same places as the episode ----------
// Route ١'s five stops (TR.STOPS): a steel + glass shelter with a glass roof and the stop's name on the orange fascia, a
// bench, the route map, a live arrival screen (it counts down to the real buses), the «موقف» sign pole with the route
// number, a bin, yellow tactile paving at the kerb, «موقف باص» painted in the kerb lane, a card top-up machine at the
// busy ones, and people waiting. The main street's kerb lane is a red bus lane («باص فقط»). The bus station stands on
// a cleared plot past the east end of the main street: terminal hall with a glass front, clock tower and big sign,
// ticket counters, seats and a departures screen inside; a bay canopy over three platforms with parked buses; a taxi
// rank with a queue; ticket / tap-to-pay machines, light poles and planters.
const busScreens = [];
const STA = {x0: 168.2, x1: 226, z0: -30, z1: 30}, HALL = {x0: 207, x1: 222, z0: -22, z1: 22, h: 7.5};
STN_SOLIDS.push({x: (HALL.x0 + HALL.x1) / 2, z: 0, w: HALL.x1 - HALL.x0, d: HALL.z1 - HALL.z0});
let busItem = null;
{
  const S = new THREE.Group(); city.add(S);
  const B = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 14);
  const steel = new THREE.MeshPhongMaterial({color: '#aeb5bd', shininess: 80, specular: '#ddd'});
  const gl = new THREE.MeshPhongMaterial({color: '#a9cfe6', shininess: 120, specular: '#fff', transparent: true, opacity: 0.3, depthWrite: false});
  const ORANGE = '#f39a2b', BLUE = '#2f6fd6', glow = new THREE.MeshBasicMaterial({color: '#fff8e6'});
  const bx = (w, h, d, mat, x, y, z, par = S, ry = 0) => { const m = new THREE.Mesh(B, typeof mat === 'string' ? tm(mat) : mat); m.scale.set(w, h, d); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; par.add(m); return m; };
  const cy = (r, h, mat, x, y, z, par = S) => { const m = new THREE.Mesh(CYL, typeof mat === 'string' ? tm(mat) : mat); m.scale.set(r, h, r); m.position.set(x, y, z); m.castShadow = true; par.add(m); return m; };
  const pl = (w, h, mat, x, y, z, ry = 0, par = S) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat.isMaterial ? mat : new THREE.MeshBasicMaterial({map: mat})); m.position.set(x, y, z); m.rotation.y = ry; par.add(m); return m; };
  const flat = (w, h, tex, x, y, z, rz = 0, par = S) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false})); m.rotation.set(-Math.PI / 2, 0, rz); m.position.set(x, y, z); par.add(m); return m; };
  const person = (kind, seed, x, z, ry, par = S, y = 0) => { const p = PEOPLE(kind, seed); p.g.position.set(x, y, z); p.g.rotation.y = ry; animatePerson(p, 0, false); par.add(p.g); return p; };
  const seated = (kind, seed, x, z, ry, seatY, par = S) => { const p = PEOPLE(kind, seed); animatePerson(p, 0, false); sitDown(p, seatY); p.g.position.set(x, seatY + 0.02 - p.g.scale.y * (p.legs[0]?.position.y ?? 0.84), z); p.g.rotation.y = ry; par.add(p.g); return p; };
  const word = (txt, col, w = 512, h = 128, font = `900 80px ${FONT}`) => canvasTex(w, h, (c) => { c.clearRect(0, 0, w, h); c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = col; c.fillText(txt, w / 2, h / 2 + 4); });
  // ---- textures ----
  const stopSign = canvasTex(256, 320, (g) => { // «موقف» + bus pictogram + route number
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 320); g.strokeStyle = BLUE; g.lineWidth = 14; g.strokeRect(7, 7, 242, 306); g.fillStyle = BLUE; g.fillRect(7, 7, 242, 92);
    g.fillStyle = '#fff'; g.font = `900 60px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText('موقف', 128, 54);
    g.fillStyle = '#2a2d34'; g.beginPath(); g.roundRect(52, 116, 152, 74, 12); g.fill(); g.fillStyle = '#8fc1e3'; for (let k = 0; k < 3; k++) g.fillRect(64 + k * 44, 126, 36, 30);
    g.fillStyle = '#111'; g.beginPath(); g.arc(86, 194, 13, 0, 7); g.arc(172, 194, 13, 0, 7); g.fill();
    g.fillStyle = ORANGE; g.beginPath(); g.arc(128, 262, 42, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `900 60px ${FONT}`; g.fillText('١', 128, 266); });
  const routeMap = (here) => canvasTex(512, 640, (g) => { // the route map on the shelter's back glass, «أنت هنا» on this stop
    g.fillStyle = '#f8f9fa'; g.fillRect(0, 0, 512, 640); g.fillStyle = BLUE; g.fillRect(0, 0, 512, 96);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillStyle = '#fff'; g.font = `900 46px ${FONT}`; g.fillText('خريطة المسار ١', 256, 50);
    const X = (x) => 256 + x * 1.6, Z = (z) => 430 + z * 1.9, pts = [[-112, 0], [112, 0], [112, -112], [-112, -112]];
    g.strokeStyle = '#dee2e6'; g.lineWidth = 6; for (const v of [-56, 0, 56]) { g.beginPath(); g.moveTo(X(v), Z(-150)); g.lineTo(X(v), Z(30)); g.stroke(); }
    g.strokeStyle = ORANGE; g.lineWidth = 14; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); g.stroke();
    TR.STOPS.forEach((st) => { const me = st === here; g.fillStyle = me ? '#e03131' : '#fff'; g.strokeStyle = '#2a2d34'; g.lineWidth = 5; g.beginPath(); g.arc(X(st.x), Z(st.z), me ? 16 : 11, 0, 7); g.fill(); g.stroke(); });
    g.fillStyle = '#2a2d34'; g.font = `800 26px ${FONT}`;
    TR.STOPS.forEach((st) => { const t = st.name.replace('موقف ', ''), x = X(st.x), z = Z(st.z); g.fillText(t, Math.min(430, Math.max(82, x)), z + (st.z > -50 ? 40 : -34)); });
    g.fillStyle = '#e03131'; g.font = `900 34px ${FONT}`; g.fillText('📍 أنت هنا: ' + here.name.replace('موقف ', ''), 256, 596); });
  const screenTex = () => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return {c, t}; };
  // ---- the red bus lane on the main street (kerb lane of the eastbound side), «باص فقط» every 24 m, a solid white edge ----
  const red = tm('#b23a30'), busOnly = word('باص فقط', 'rgba(255,255,255,0.92)', 512, 160, `900 104px ${FONT}`);
  for (const e of TR.route) if (e.bseg && e.a.j === 3 && e.b.j === 3) {
    const [p0, p1] = e.bseg.pts, x0 = Math.min(p0[0], p1[0]), x1 = Math.max(p0[0], p1[0]), len = x1 - x0;
    const m = plane(len, 2.5, red, (x0 + x1) / 2, 0.035, 4.5, S); m.receiveShadow = true;
    bx(len, 0.005, 0.16, '#f8f9fa', (x0 + x1) / 2, 0.04, 3.17);
    for (let x = x0 + 8; x < x1 - 6; x += 24) flat(2.4, 0.75, busOnly, x, 0.045, 4.5, -Math.PI / 2);
  }
  const stopWord = word('موقف باص', '#ffd43b', 512, 128, `900 92px ${FONT}`);
  // ---- the stops ----
  for (const st of TR.STOPS) {
    const g = new THREE.Group(); g.position.set(st.x, SW_H, st.z); g.rotation.y = st.ry; S.add(g);
    const r = [Math.sin(st.ry), Math.cos(st.ry)], f = [Math.cos(st.ry), -Math.sin(st.ry)]; // away from the road / along the travel direction
    LAMPS.push([st.x + r[0] * 1.2, st.z + r[1] * 1.2]);
    // shelter: four posts, back glass, an end panel with a lit ad, glass roof, orange fascia with the stop's name, LED strip
    for (const x of [-2.1, 2.1]) for (const z of [0.55, 1.85]) cy(0.055, 2.55, steel, x, 1.27, z, g);
    bx(4.2, 2.1, 0.03, gl, 0, 1.3, 1.85, g); bx(4.24, 0.08, 0.06, steel, 0, 0.22, 1.85, g); bx(4.24, 0.06, 0.06, steel, 0, 2.38, 1.85, g);
    bx(0.03, 2.1, 1.3, gl, 2.1, 1.3, 1.2, g);
    bx(0.12, 1.7, 1.05, '#e9ecef', -2.1, 1.25, 1.2, g);
    for (const s of [-1, 1]) pl(0.95, 1.55, textBoard(256, 420, '#fff4e6', [{text: 'سوق الفهم', y: 120, color: '#d9480f', font: `900 52px ${FONT}`}, {text: '🛒', y: 230, color: '#000', font: '120px serif'}, {text: 'كل شي تحتاجه', y: 340, color: '#495057', font: `800 36px ${FONT}`}], ORANGE), -2.1 + s * 0.065, 1.25, 1.2, s * Math.PI / 2, g);
    bx(4.7, 0.08, 1.9, gl, 0, 2.62, 1.2, g); for (const x of [-2.36, 2.36]) bx(0.06, 0.16, 1.9, steel, x, 2.62, 1.2, g);
    bx(4.75, 0.3, 0.07, ORANGE, 0, 2.62, 0.24, g); bx(4.75, 0.2, 0.06, steel, 0, 2.62, 2.16, g);
    pl(3.3, 0.26, word(st.name, '#ffffff', 1024, 96, `900 70px ${FONT}`), 0.3, 2.62, 0.2, Math.PI, g);
    pl(3.3, 0.26, word(st.name, '#ffffff', 1024, 96, `900 70px ${FONT}`), 0.3, 2.62, 0.28, 0, g);
    bx(4.2, 0.03, 0.08, glow, 0, 2.55, 0.45, g);
    // bench (wooden slats on steel legs) with a back against the glass, a leaning rail at the end
    for (let k = 0; k < 3; k++) bx(2.8, 0.04, 0.12, '#9a6b3f', -0.3, 0.46, 1.32 + k * 0.14, g);
    for (let k = 0; k < 2; k++) bx(2.8, 0.1, 0.03, '#9a6b3f', -0.3, 0.72 + k * 0.16, 1.66, g);
    for (const x of [-1.5, -0.3, 0.9]) bx(0.05, 0.44, 0.36, steel, x, 0.22, 1.45, g);
    bx(0.9, 0.06, 0.08, steel, 1.55, 0.85, 1.7, g);
    // route map inside on the back glass, the arrival screen under the roof (both faces), the sign pole, bin, tactile strip
    pl(0.8, 1.0, routeMap(st), 1.55, 1.45, 1.82, Math.PI, g);
    { const sc = screenTex(), mat = new THREE.MeshBasicMaterial({map: sc.t, toneMapped: false}); bx(1.36, 0.66, 0.1, '#16181c', 1.0, 2.15, 0.6, g);
      pl(1.26, 0.6, mat, 1.0, 2.15, 0.545, Math.PI, g); pl(1.26, 0.6, mat, 1.0, 2.15, 0.655, 0, g);
      for (const x of [0.5, 1.5]) bx(0.025, 0.12, 0.025, steel, x, 2.52, 0.6, g);
      busScreens.push({st, ...sc, last: ''}); }
    { const sg = new THREE.Group(); sg.position.set(-3.0, 0, 0.32); g.add(sg); cy(0.05, 3.0, steel, 0, 1.5, 0, sg); bx(0.06, 0.82, 0.66, BLUE, 0, 2.55, 0, sg);
      pl(0.6, 0.76, stopSign, -0.035, 2.55, 0, -Math.PI / 2, sg); pl(0.6, 0.76, stopSign, 0.035, 2.55, 0, Math.PI / 2, sg); cy(0.2, 0.05, steel, 0, 0.03, 0, sg); }
    cy(0.22, 0.8, '#6c757d', 2.75, 0.4, 1.3, g); cy(0.24, 0.06, '#343a40', 2.75, 0.82, 1.3, g);
    bx(5.2, 0.012, 0.4, '#ffd43b', 0, 0.006, 0.32, g);
    if (st.id < 2) { const k = new THREE.Group(); k.position.set(3.35, 0, 1.4); k.rotation.y = Math.PI; g.add(k); // card top-up machine
      bx(0.62, 1.6, 0.42, '#e9ecef', 0, 0.8, 0, k); bx(0.66, 0.14, 0.46, BLUE, 0, 1.66, 0, k);
      pl(0.46, 0.34, textBoard(256, 190, '#0b1d33', [{text: 'اشحن بطاقتك', y: 60, color: '#fff', font: `900 36px ${FONT}`}, {text: '💳 ادفع بلمسة', y: 130, color: '#ffd43b', font: `800 34px ${FONT}`}], '#1c7ed6'), 0, 1.28, 0.215, 0, k);
      bx(0.22, 0.04, 0.12, '#343a40', 0, 0.95, 0.24, k); bx(0.16, 0.16, 0.02, '#ffd43b', 0.18, 1.02, 0.22, k); }
    // «موقف باص» painted on the kerb lane where the bus pulls up
    flat(2.4, 0.6, stopWord, st.x - r[0] * 1.5 - f[0] * 2.5, 0.046, st.z - r[1] * 1.5 - f[1] * 2.5, Math.atan2(-f[0], -f[1]));
    // people waiting: one on the bench, others by the kerb looking up the road for the bus
    seated(MIX[(st.id * 3 + 1) % MIX.length], 'bw' + st.id, -0.8, 1.35, Math.PI, 0.46, g);
    person(MIX[(st.id * 3 + 2) % MIX.length], 'bs' + st.id, -1.6, 0.85, -Math.PI / 2 - 0.3, g);
    if (st.id % 2 === 0) person(MIX[(st.id * 3 + 5) % MIX.length], 'bt' + st.id, 0.6, 0.95, -Math.PI / 2 + 0.4, g);
  }
  // ---- محطة باصات شرحوت ----
  const cx = (STA.x0 + STA.x1) / 2;
  { const t = canvasTex(256, 256, (g) => { g.fillStyle = '#4a4f57'; g.fillRect(0, 0, 256, 256); for (let n = 0; n < 500; n++) { g.fillStyle = `rgba(255,255,255,${0.02 + random('pz' + n) * 0.05})`; g.fillRect(random('px' + n) * 256, random('py' + n) * 256, 2, 2); } }, true);
    t.repeat.set(8, 8); plane(STA.x1 - STA.x0 + 2, STA.z1 - STA.z0, toon({map: t}), cx - 1, 0.025, 0, S); }
  bx(1.6, 0.02, 9, '#4a4f57', 167.6, 0.028, 0); // the mouth of the plaza off the ring road
  for (const z of [STA.z0, STA.z1]) bx(STA.x1 - STA.x0, 0.22, 0.3, '#d6d0c4', cx, 0.11, z);
  bx(0.3, 0.22, STA.z1 - STA.z0, '#d6d0c4', STA.x1, 0.11, 0);
  for (const s of [-1, 1]) bx(0.3, 0.22, 25.5, '#d6d0c4', STA.x0, 0.11, s * 17.25); // kerbs either side of the mouth
  // the terminal hall: stone walls, a glass front with mullions facing the city, roof slab, clock tower, the big sign
  const hw = HALL.x1 - HALL.x0, hd = HALL.z1 - HALL.z0, hx = (HALL.x0 + HALL.x1) / 2;
  bx(hw + 0.4, 0.2, hd + 0.4, '#d9d0bd', hx, 0.1, 0);
  bx(0.4, HALL.h, hd, '#efe6d2', HALL.x1, HALL.h / 2, 0); for (const z of [HALL.z0, HALL.z1]) bx(hw, HALL.h, 0.4, '#efe6d2', hx, HALL.h / 2, z);
  bx(hw + 0.6, 0.4, hd + 0.6, '#d9d0bd', hx, HALL.h + 0.1, 0);
  bx(0.05, HALL.h - 2.4, hd - 0.4, gl, HALL.x0, (HALL.h - 2.4) / 2 + 0.2, 0);
  for (let i = 0; i <= 14; i++) bx(0.12, HALL.h - 2.2, 0.14, '#5c636e', HALL.x0 - 0.04, (HALL.h - 2.2) / 2 + 0.2, HALL.z0 + 0.2 + i * (hd - 0.4) / 14);
  bx(0.14, 0.14, hd, '#5c636e', HALL.x0 - 0.04, 2.9, 0);
  bx(0.5, 2.2, hd + 0.4, '#efe6d2', HALL.x0, HALL.h - 1.1, 0);
  bx(3.4, 0.25, hd + 1, BLUE, HALL.x0 - 1.7, HALL.h - 2.25, 0); // entrance canopy
  pl(24, 3.5, canvasTex(2048, 300, (g) => { const grd = g.createLinearGradient(0, 0, 0, 300); grd.addColorStop(0, BLUE); grd.addColorStop(1, '#2458ad'); g.fillStyle = grd; g.fillRect(0, 0, 2048, 300); g.fillStyle = ORANGE; g.fillRect(0, 262, 2048, 38);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillStyle = '#fff'; g.font = `900 150px ${FONT}`; g.fillText('محطة باصات شرحوت', 1024, 120); g.direction = 'ltr'; g.font = '700 50px Arial, sans-serif'; g.fillStyle = '#ffe8cc'; g.fillText('SHARHOUT BUS STATION', 1024, 228); }), HALL.x0 - 0.3, HALL.h + 2.2, 0, -Math.PI / 2);
  bx(0.2, 3.7, 24.4, '#1d4f9c', HALL.x0 - 0.18, HALL.h + 2.2, 0);
  { const tx = HALL.x0 + 3, tz = 0, th = 7; bx(3, th, 3, '#efe6d2', tx, HALL.h + th / 2, tz); bx(3.4, 0.3, 3.4, '#d9d0bd', tx, HALL.h + th + 0.15, tz); cy(0.9, 0.9, '#d9d0bd', tx, HALL.h + th + 0.75, tz);
    const face = pl(2.0, 2.0, canvasTex(256, 256, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#2a2d34'; g.lineWidth = 8; g.stroke(); g.fillStyle = '#2a2d34'; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.fillRect(128 + Math.cos(a) * 100 - 4, 128 + Math.sin(a) * 100 - 4, 8, 8); } g.lineCap = 'round'; g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 60); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(178, 150); g.stroke(); }), tx - 1.52, HALL.h + th - 1.6, tz, -Math.PI / 2); face.material.transparent = true; }
  // inside the hall: floor, ticket counters with staff, rows of seats with travellers, the departures screen, a café kiosk
  plane(hw - 0.5, hd - 0.5, tm('#e4dccb'), hx, 0.21, 0, S);
  for (let k = 0; k < 3; k++) { const z = -15 + k * 5; bx(2.6, 1.1, 0.8, '#6b5640', HALL.x1 - 2.2, 0.75, z, S, Math.PI / 2); bx(2.8, 0.06, 1.0, '#e9ecef', HALL.x1 - 2.2, 1.33, z, S, Math.PI / 2); bx(0.06, 0.5, 2.4, gl, HALL.x1 - 2.6, 1.6, z); person('suit', 'tk' + k, HALL.x1 - 1.2, z, -Math.PI / 2, S, 0.21); }
  pl(6, 0.7, textBoard(1024, 120, BLUE, [{text: 'التذاكر · TICKETS', y: 62, color: '#fff', font: `900 70px ${FONT}`}]), HALL.x1 - 0.22, 3.4, -10, -Math.PI / 2);
  const board = textBoard(1024, 420, '#05070a', [{text: 'الرحلات · DEPARTURES', y: 50, color: '#ffd43b', font: `900 50px ${FONT}`}, {text: '١  السوق ⇄ المستشفى      رصيف ١      ٣ د', y: 140, color: '#fff', font: `800 46px ${FONT}`}, {text: '٢  المدرسة · مركز الشرطة      رصيف ٢      ٩ د', y: 230, color: '#fff', font: `800 46px ${FONT}`}, {text: '٣  مزرعة أمين للدواجن      رصيف ٣      ١٥ د', y: 320, color: '#fff', font: `800 46px ${FONT}`}], '#2a2d34');
  pl(6, 2.4, board, HALL.x1 - 0.22, 4.5, 6, -Math.PI / 2);
  for (let row = 0; row < 3; row++) for (let k = 0; k < 6; k++) { const x = HALL.x0 + 4 + row * 2.4, z = 3 + k * 0.62; bx(0.5, 0.06, 0.5, BLUE, x, 0.66, z); bx(0.06, 0.5, 0.5, BLUE, x + 0.25, 0.92, z); bx(0.06, 0.44, 0.06, steel, x, 0.43, z); }
  for (let k = 0; k < 5; k++) seated(MIX[(k * 3) % MIX.length], 'hs' + k, HALL.x0 + 4 + (k % 3) * 2.4 - 0.02, 3 + ((k * 2) % 6) * 0.62, -Math.PI / 2, 0.68 - 0.21 + 0.21);
  { const kx = HALL.x0 + 4, kz = -12; bx(2.4, 1.05, 1.2, '#8a5a34', kx, 0.73, kz); bx(2.6, 0.08, 1.4, '#f1f3f5', kx, 1.29, kz); cy(0.12, 0.28, '#c92a2a', kx - 0.6, 1.47, kz); person('thobe', 'cafe', kx + 0.9, kz, -Math.PI / 2, S, 0.21);
    pl(2.4, 0.5, textBoard(512, 110, '#3b2a1c', [{text: 'قهوة وشاي ☕', y: 58, color: '#fff', font: `900 56px ${FONT}`}]), kx, 2.6, kz - 0.75, Math.PI); bx(2.4, 0.05, 1.4, '#3b2a1c', kx, 2.3, kz); for (const s of [-1, 1]) cy(0.03, 1.0, steel, kx + s * 1.1, 1.8, kz - 0.6); }
  for (let z = -18; z <= 18; z += 6) bx(1.2, 0.04, 0.3, glow, hx, HALL.h - 0.25, z);
  // the bay canopy over three platforms, the departures board, platform signs, parked buses with their doors open
  for (const z of [-21.5, -16.2, -10.7, -5.2]) { bx(22, 0.18, 1.4, '#d6d0c4', 190, 0.12, z); bx(22, 0.012, 0.3, '#ffd43b', 190, 0.22, z + 0.55); bx(22, 0.012, 0.3, '#ffd43b', 190, 0.22, z - 0.55); }
  { const cg = new THREE.Group(); cg.position.set(190, 0, -13.4); S.add(cg);
    for (const x of [-10, -3.4, 3.4, 10]) for (const z of [-8.1, -2.8, 2.7, 8.2]) cy(0.16, 5.5, steel, x, 2.75, z, cg);
    bx(23, 0.3, 18.6, '#f8f9fa', 0, 5.6, 0, cg); for (const z of [-9.3, 9.3]) bx(23.2, 0.55, 0.15, ORANGE, 0, 5.6, z, cg);
    for (let x = -9; x <= 9; x += 3) bx(0.9, 0.04, 16, glow, x, 5.43, 0, cg);
    bx(5.8, 2.3, 0.1, '#16181c', 0, 4.25, 9.2, cg); pl(5.6, 2.1, board, 0, 4.25, 9.26, 0, cg);
    [[-8.1, '١'], [-2.8, '٢'], [2.7, '٣']].forEach(([z, n], i) => { const p = pl(1.4, 0.5, textBoard(320, 110, BLUE, [{text: 'رصيف ' + n, y: 58, color: '#fff', font: `900 60px ${FONT}`}]), -10.4, 3.2, z, -Math.PI / 2, cg);
      for (let k = 0; k < 2; k++) { bx(1.8, 0.05, 0.42, '#9a6b3f', -4 + k * 7, 0.65, z, cg); for (const s of [-1, 1]) bx(0.05, 0.42, 0.36, steel, -4 + k * 7 + s * 0.8, 0.43, z, cg); }
      seated(MIX[(i * 4 + 3) % MIX.length], 'pw' + i, -4, z + 0.05, i % 2 ? 0 : Math.PI, 0.67, cg); person(MIX[(i * 4 + 6) % MIX.length], 'pp' + i, 2.6, z, Math.PI / 2, cg, 0.21); }); }
  [-19, -13.5, -8].slice(0, PHONE ? 2 : 3).forEach((z, i) => { const b = BUSV.make('st' + i); b.g.position.set(190 + i * 1.5, 0.02, z); b.g.rotation.y = Math.PI; b.open(1); S.add(b.g); });
  // taxi rank on the south side: island, sign, three white taxis in a row, a queue with suitcases
  bx(22, 0.18, 1.4, '#d6d0c4', 192, 0.12, 9.5); bx(22, 0.012, 0.3, '#ffd43b', 192, 0.22, 10.05);
  { const tg = new THREE.Group(); tg.position.set(181.2, 0.2, 9.5); S.add(tg); cy(0.05, 2.8, steel, 0, 1.4, 0, tg); bx(0.1, 0.55, 1.3, '#fab005', 0, 2.65, 0, tg);
    for (const s of [-1, 1]) pl(1.2, 0.48, textBoard(320, 128, '#fab005', [{text: 'تاكسي 🚕', y: 66, color: '#212529', font: `900 64px ${FONT}`}], '#212529'), s * 0.055, 2.65, 0, s * Math.PI / 2, tg); }
  [186, 192.6, 199.2].forEach((x) => { const c = VEH.make.taxi(); c.position.set(x, 0.05, 12.3); c.rotation.y = Math.PI; S.add(c); });
  for (let k = 0; k < 3; k++) { const x = 183 + k * 1.1; person(MIX[(k * 5 + 2) % MIX.length], 'tq' + k, x, 9.4, -Math.PI / 2, S, 0.21); bx(0.4, 0.55, 0.24, ['#495057', '#c92a2a', '#1c7ed6'][k], x - 0.45, 0.5, 9.75); bx(0.03, 0.4, 0.03, '#212529', x - 0.45, 0.95, 9.75); }
  // ticket / tap-to-pay machines by the hall door, tall light poles, planters with shrubs, a zebra crossing to the hall
  for (const z of [-3, 3]) { const k = new THREE.Group(); k.position.set(HALL.x0 - 4.2, 0.03, z); k.rotation.y = -Math.PI / 2; S.add(k);
    bx(0.7, 1.7, 0.5, '#e9ecef', 0, 0.85, 0, k); bx(0.74, 0.16, 0.54, BLUE, 0, 1.76, 0, k);
    pl(0.52, 0.4, textBoard(256, 200, '#0b1d33', [{text: 'تذاكر', y: 50, color: '#fff', font: `900 44px ${FONT}`}, {text: '💳 ادفع بلمسة', y: 128, color: '#ffd43b', font: `800 34px ${FONT}`}], '#1c7ed6'), 0, 1.3, 0.255, 0, k); }
  for (const [x, z] of [[172, -27], [172, 27], [203, -27], [203, 27], [203, 0]]) { cy(0.12, 9, '#495057', x, 4.5, z); bx(0.5, 0.2, 1.6, '#ced4da', x, 9.0, z); bx(0.42, 0.06, 1.4, glow, x, 8.88, z); LAMPS.push([x, z]); }
  for (const [x, z] of [[178, 25.5], [198, 25.5], [178, -26.5], [198, -26.5]]) { bx(3, 0.6, 1.4, '#cdbb95', x, 0.3, z); const n = 6, m = instanced(new THREE.SphereGeometry(0.45, 10, 8), tm('#3c8d3c'), n); for (let i = 0; i < n; i++) setI(m, i, [x - 1.2 + i * 0.48, 0.8, z], 0, [1, 0.8, 1]); S.add(m); }
  // a blue direction sign on the main street before the ring road
  { const g = new THREE.Group(); g.position.set(157, SW_H, 7.9); S.add(g); for (const z of [-0.5, 0.5]) cy(0.07, 3.6, steel, 0, 1.8, z, g);
    pl(2.4, 1.1, textBoard(512, 240, '#1c4f9c', [{text: 'محطة الباصات', y: 80, color: '#fff', font: `900 70px ${FONT}`}, {text: 'BUS STATION  →', y: 178, color: '#fff', font: '800 52px Arial, sans-serif', dir: 'ltr'}]), -0.05, 3.1, 0, -Math.PI / 2, g); }
  // the bus to follow from the list: the first one on route ١
  busItem = {n: 'باص شرحوت ١', h: '', kind: 'معلم', icon: '🚌', note: 'المسار ١: السوق ⇄ المستشفى · يوقف في ٥ مواقف 🚏', b: {x: 0, z: 0, w: 12, d: 3, f: 1.1}, noRing: true, bus: TR.buses[0]};
}
// arrival screens: line, destination, the next two buses (from where the buses really are), redrawn when they change
const drawBusScreens = () => {
  for (const sc of busScreens) {
    const e = TR.eta(sc.st), t0 = e[0], t1 = e[1];
    const fmt = (s) => (s < 25 ? 'يوصل الحين 🚌' : `بعد ${AR(Math.max(1, Math.ceil(s / 60)))} دقيقة`);
    const txt = fmt(t0) + '|' + (t1 !== undefined ? fmt(t1) : '');
    if (txt === sc.last) continue; sc.last = txt;
    const g = sc.c.getContext('2d'); g.fillStyle = '#05070a'; g.fillRect(0, 0, 512, 256);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    g.fillStyle = '#f39a2b'; g.beginPath(); g.arc(468, 50, 30, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `900 40px ${FONT}`; g.fillText('١', 468, 53);
    g.font = `800 36px ${FONT}`; g.fillText('السوق ⇄ المستشفى', 225, 52);
    g.fillStyle = t0 < 25 ? '#69db7c' : '#ffd43b'; g.font = `900 58px ${FONT}`; g.fillText(fmt(t0), 256, 138);
    if (t1 !== undefined) { g.fillStyle = '#adb5bd'; g.font = `700 32px ${FONT}`; g.fillText('اللي بعده: ' + fmt(t1), 256, 214); }
    sc.t.needsUpdate = true;
  }
};
// ---------- محطة شرحوت (Day 15): the fuel station at the west entrance, on the main street across from مزرعة أمين ----------
// Same station as the episode, in full detail: a paved road continues the main street west; the forecourt has a canopy
// (white deck, orange + blue fascia with «محطة شرحوت», LED panels underneath) over two rows of three islands, each
// island with a dispenser (screens for riyals / litres / price per litre on both faces, 91 green, 95 red, diesel yellow
// nozzles in holsters, hoses from the risers), crash posts, bin, paper towels, squeegee bucket and an extinguisher.
// Safety: no-smoking signs and an emergency stop on the columns. Underground tanks show as coloured manhole lids + fill
// points, with the vent stack in the corner. Behind: the station mosque (dome + minaret, toilets), the minimarket with
// a glass front (gondolas, lit drinks fridges, cashier, coffee corner), ATM, gas-cylinder cage and ice chest outside,
// an oil-change bay and a drive-through car wash. A price pylon on the corner, an air + water machine, palms and lamps.
// Cars stand at the pumps with the nozzle in their tank (the screens count up), attendants in station overalls.
const GS = {x: -201, z: -26}, GY = 0.2;                       // plot centre (world) and the forecourt level
const GAS_SOLIDS = [];                                         // walk-mode blocks (world x, z, w, d)
let gasTick = null, gasNight = null, cashTick = null, doorTick = null;
{
  const G = new THREE.Group(); G.position.set(GS.x, 0, GS.z); city.add(G);
  const B = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 18);
  const steel = new THREE.MeshPhongMaterial({color: '#c9ced4', shininess: 90, specular: '#e9ecef'});
  const glassM = new THREE.MeshPhongMaterial({color: '#9fc6de', shininess: 140, specular: '#ffffff', transparent: true, opacity: 0.32, depthWrite: false});
  const glow = (c) => new THREE.MeshBasicMaterial({color: c});
  const ORANGE = '#f39a2b', BLUE = '#1f5fbf', NAVY = '#1f3b63', WHITE = '#f8f9fa';
  const bx = (w, h, d, mat, x, y, z, par = G, ry = 0) => { const m = new THREE.Mesh(B, typeof mat === 'string' ? tm(mat) : mat); m.scale.set(w, h, d); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; par.add(m); return m; };
  const cy = (r, h, mat, x, y, z, par = G, rx = 0, rz = 0) => { const m = new THREE.Mesh(CYL, typeof mat === 'string' ? tm(mat) : mat); m.scale.set(r, h, r); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; par.add(m); return m; };
  const pl = (w, h, map, x, y, z, ry = 0, par = G, tr = false) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), map.isMaterial ? map : new THREE.MeshBasicMaterial({map, transparent: tr, depthWrite: !tr})); m.position.set(x, y, z); m.rotation.y = ry; par.add(m); return m; };
  const flat = (w, h, map, x, z, rz = 0, y = GY + 0.012) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map, transparent: true, depthWrite: false})); m.rotation.set(-Math.PI / 2, 0, rz); m.position.set(x, y, z); G.add(m); return m; };
  const solid = (x, z, w, d) => GAS_SOLIDS.push({x: GS.x + x, z: GS.z + z, w, d});
  const word = (txt, col, w = 512, h = 128, font = `900 80px ${FONT}`, bg = null) => canvasTex(w, h, (c) => { if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, h); } else c.clearRect(0, 0, w, h); c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = col; c.fillText(txt, w / 2, h / 2 + 4); });
  const person = (kind, seed, x, z, ry) => { const p = PEOPLE(kind, seed); p.g.position.set(x, GY, z); p.g.rotation.y = ry; animatePerson(p, 0, false); G.add(p.g); return p; };
  // people who walk a loop: pts = [x, z, wait s, hidden while waiting (inside a door), face angle while waiting]
  const walkers = [];
  const walker = (p, pts, v = 1.15, once = null) => {
    const ev = []; let T = 0;
    pts.forEach((a, i) => { if (once && i === pts.length - 1) return; const b = pts[(i + 1) % pts.length];
      if (a[2]) { ev.push({t0: T, dur: a[2], wait: a, face: a[4]}); T += a[2]; }
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len > 0.01) { ev.push({t0: T, dur: len / v, a, b, ry: Math.atan2(b[0] - a[0], b[1] - a[1])}); T += len / v; } });
    walkers.push({p, ev, T, ry: 0, once}); return p; };
  const walkTick = (t) => { for (const w of [...walkers]) {
    if (w.once && w.once.t0 === undefined) w.once.t0 = t;
    if (w.once && t - w.once.t0 >= w.T) { w.p.g.removeFromParent(); walkers.splice(walkers.indexOf(w), 1); if (w.once.end) w.once.end(t); continue; }
    const tt = w.once ? t - w.once.t0 : t % w.T, e = w.ev.find((q) => tt >= q.t0 && tt < q.t0 + q.dur) ?? w.ev[0], g = w.p.g;
    if (e.wait) { g.position.set(e.wait[0], GY, e.wait[1]); g.visible = !e.wait[3]; if (e.face !== undefined && e.face !== null) w.ry = e.face; animatePerson(w.p, 0, false); }
    else { const u = (tt - e.t0) / e.dur; g.visible = true; w.ry = e.ry; g.position.set(e.a[0] + (e.b[0] - e.a[0]) * u, GY + animatePerson(w.p, (tt - e.t0) * 7, true), e.a[1] + (e.b[1] - e.a[1]) * u); }
    g.rotation.y = w.ry; } };
  const tube = (pts, r, mat) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, r, 7), mat); m.castShadow = true; G.add(m); return m; };

  // ---- the road: the main street carries on west past the ring road to the station and the farm ----
  { const road = new THREE.Mesh(B, tm('#3a3d44')); road.scale.set(68, 0.2, 7.4); road.position.set(-234 + 34 - GS.x, 0.1, -GS.z); road.receiveShadow = true; G.add(road);
    for (let x = -232; x < -168; x += 6) bx(3, 0.02, 0.18, glow('#f1f3f5'), x - GS.x, 0.205, -GS.z);
    for (const s of [-1, 1]) bx(68, 0.02, 0.14, glow('#f1f3f5'), -200 - GS.x, 0.205, -GS.z + s * 3.45); }

  // ---- the forecourt: concrete slab with saw-cut joints, kerbs, driveways onto the road ----
  const slabTex = canvasTex(512, 512, (c) => { c.fillStyle = '#d3cfc6'; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${90 + Math.random() * 60},${85 + Math.random() * 60},${80 + Math.random() * 50},0.07)`; c.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 4, 2 + Math.random() * 4); }
    c.strokeStyle = 'rgba(60,60,60,0.35)'; c.lineWidth = 3; c.strokeRect(0, 0, 512, 512);
    c.fillStyle = 'rgba(70,60,50,0.10)'; c.beginPath(); c.ellipse(300, 220, 60, 30, 0.3, 0, 7); c.fill(); }, true);
  slabTex.repeat.set(12, 9);
  { const s = new THREE.Mesh(B, toon({map: slabTex})); s.scale.set(62, 0.25, 45.8); s.position.set(0, GY - 0.125, -0.5); s.receiveShadow = true; G.add(s); }
  for (const z of [-23.3]) bx(62, 0.3, 0.3, '#bfb9ad', 0, GY + 0.05, z);
  for (const x of [-31, 31]) bx(0.3, 0.3, 45.6, '#bfb9ad', x, GY + 0.05, -0.5);
  // front planters between the two driveways and at the corners (kerbs + low shrubs + flowers)
  const shrub = toon({color: '#3f8f3a'}), flower = toon({color: '#e64980'});
  for (const [x0, x1] of [[-31, -25], [-9, 9], [25, 31]]) {
    const w = x1 - x0, cxp = (x0 + x1) / 2; bx(w, 0.45, 1.6, '#e9e4da', cxp, GY + 0.22, 21.5); bx(w - 0.3, 0.1, 1.3, '#6b4f35', cxp, GY + 0.46, 21.5);
    for (let x = x0 + 0.7; x < x1 - 0.4; x += 1.1) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), random('gsh' + x) > 0.75 ? flower : shrub); m.position.set(x, GY + 0.75, 21.5 + (random('gsz' + x) - 0.5) * 0.4); m.scale.y = 0.8; m.castShadow = true; G.add(m); }
  }
  // painted arrows + «دخول» / «خروج» on the driveways, white lane lines under the canopy
  const arrow = canvasTex(128, 256, (c) => { c.clearRect(0, 0, 128, 256); c.fillStyle = '#f8f9fa'; c.beginPath(); c.moveTo(64, 8); c.lineTo(120, 92); c.lineTo(82, 92); c.lineTo(82, 248); c.lineTo(46, 248); c.lineTo(46, 92); c.lineTo(8, 92); c.closePath(); c.fill(); });
  flat(1.4, 2.8, arrow, -17, 18.2, 0); flat(1.4, 2.8, arrow, 17, 18.2, Math.PI);
  flat(4.2, 1.05, word('دخول', '#f8f9fa'), -17, 15.6); flat(4.2, 1.05, word('خروج', '#f8f9fa'), 17, 15.6, Math.PI);
  for (const z of [-4.6, 4.3, 13.6]) bx(36, 0.01, 0.12, glow('#f1f3f5'), 0, GY + 0.006, z);

  // ---- canopy: deck, fascia with the name, LED panels, columns on the islands ----
  const CX0 = -18, CX1 = 18, CZ0 = -7, CZ1 = 15, CH = 5.6, CT = 1.25, ccz = (CZ0 + CZ1) / 2;
  // the fascia lights up at night (backlit like a real station canopy): emissive faces faded in by the night mode
  const FAS = {white: toon({color: WHITE, emissive: '#fffaf0', emissiveIntensity: 0}), orange: toon({color: ORANGE, emissive: ORANGE, emissiveIntensity: 0}), blue: toon({color: BLUE, emissive: '#3b82f6', emissiveIntensity: 0})};
  gasNight = (on) => { FAS.white.emissiveIntensity = on * 0.95; FAS.orange.emissiveIntensity = on * 0.9; FAS.blue.emissiveIntensity = on * 0.8; };
  bx(CX1 - CX0, CT, CZ1 - CZ0, WHITE, 0, CH + CT / 2, ccz);
  for (const [w, x, z, ry] of [[CX1 - CX0, 0, CZ1, 0], [CX1 - CX0, 0, CZ0, Math.PI], [CZ1 - CZ0, CX1, ccz, Math.PI / 2], [CZ1 - CZ0, CX0, ccz, -Math.PI / 2]]) {
    const nx = Math.sin(ry), nz = Math.cos(ry);
    bx(w + 0.06, 0.34, 0.06, FAS.orange, x + nx * 0.02, CH + 0.17, z + nz * 0.02, G, ry);               // orange band along the bottom
    bx(w + 0.06, 0.08, 0.06, FAS.blue, x + nx * 0.02, CH + 0.38, z + nz * 0.02, G, ry);                 // thin blue line
    bx(w + 0.06, CT - 0.42, 0.04, FAS.white, x + nx * 0.03, CH + 0.42 + (CT - 0.42) / 2, z + nz * 0.03, G, ry); // the white fascia face (a lightbox at night)
    const sign = canvasTex(1024, 128, (c) => { c.clearRect(0, 0, 1024, 128); c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = NAVY; c.font = `900 92px ${FONT}`; c.fillText('محطة شرحوت', 560, 70);
      c.fillStyle = ORANGE; c.beginPath(); c.arc(250, 64, 46, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(250, 30); c.quadraticCurveTo(278, 70, 266, 84); c.arc(250, 80, 16, 0.3, Math.PI - 0.3); c.quadraticCurveTo(222, 70, 250, 30); c.fill(); });
    pl(6.8, 0.85, sign, x + nx * 0.1, CH + 0.82, z + nz * 0.1, ry, G, true);
  }
  // LED panels under the deck (they glow, day and night) + the white soffit
  for (let ix = 0; ix < 6; ix++) for (let iz = 0; iz < 4; iz++) bx(1.5, 0.04, 0.9, glow('#fffdf2'), CX0 + 3 + ix * 6, CH - 0.02, CZ0 + 2.75 + iz * 5.5);
  const ISL = [-11, 0, 11], ROWS = [0, 9];
  for (const zr of ROWS) for (const xi of ISL) {
    const x = xi + 2.6;                                                                                 // column at the island's east end
    bx(0.62, CH, 0.62, WHITE, x, GY + CH / 2, zr); bx(0.66, 0.9, 0.66, ORANGE, x, GY + 0.45 + 0.18, zr); bx(0.66, 0.12, 0.66, BLUE, x, GY + 1.12, zr);
  }

  // ---- islands + dispensers ----
  const GRADE = [['91', '#2b8a3e', '2.18'], ['95', '#c92a2a', '2.33'], ['ديزل', '#f59f00', '1.66']];
  const stripes = canvasTex(128, 64, (c) => { c.fillStyle = '#ffd43b'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#212529'; for (let i = -64; i < 160; i += 32) { c.beginPath(); c.moveTo(i, 64); c.lineTo(i + 16, 64); c.lineTo(i + 80, 0); c.lineTo(i + 64, 0); c.closePath(); c.fill(); } });
  const screens = [];                                                                                    // live dispenser screens: {cv, tex, grade, l, rate}
  const screenTex = (grade, active) => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 200; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const o = {cv, tex, grade, l: active ? random('gl' + screens.length) * 30 : 0, rate: active ? 0.55 + random('gr' + screens.length) * 0.35 : 0};
    screens.push(o); drawScreen(o); return tex; };
  const drawScreen = (o) => { const c = o.cv.getContext('2d'), price = +GRADE[o.grade][2];
    c.fillStyle = '#1d2229'; c.fillRect(0, 0, 256, 200); c.fillStyle = '#0c1a12'; c.fillRect(10, 10, 236, 180);
    c.font = '700 22px ' + FONT; c.fillStyle = '#9fe6b8'; c.textAlign = 'right'; c.direction = 'rtl';
    c.fillText('ريال', 238, 44); c.fillText('لتر', 238, 104); c.fillText('سعر اللتر', 238, 160);
    c.direction = 'ltr'; c.textAlign = 'left'; c.fillStyle = '#7dff9e'; c.font = '700 44px "Courier New", monospace';
    c.fillText((o.l * price).toFixed(2), 20, 52); c.fillText(o.l.toFixed(2), 20, 112); c.font = '700 34px "Courier New", monospace'; c.fillText(price.toFixed(2), 20, 168);
    o.tex.needsUpdate = true; };
  const holsters = [];                                                                                   // [x, y, z, face, grade] in G coords
  const disp = (xi, zr, idx) => {
    const g = new THREE.Group(); g.position.set(xi - 0.4, GY, zr); G.add(g);
    // island: raised concrete with a steel edge, striped noses, crash posts at both ends
    bx(6.6, 0.2, 1.5, '#e3ded4', 0.4, 0.1, 0, g); bx(6.66, 0.05, 1.56, steel, 0.4, 0.2, 0, g);
    for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 20, 1, false, 0, Math.PI), toon({map: stripes})); n.position.set(0.4 + s * 3.3, 0.1, 0); n.rotation.y = s > 0 ? 0 : Math.PI; g.add(n);
      for (const z of [-0.45, 0.45]) { cy(0.08, 1.0, '#ffd43b', 0.4 + s * 3.75, 0.5, z, g); cy(0.085, 0.12, '#212529', 0.4 + s * 3.75, 0.75, z, g); } }
    // dispenser: plinth, two hose risers, body with louvres, the screen head, the orange crown with the name
    bx(1.5, 0.16, 0.8, '#6c757d', 0, 0.28, 0, g);
    bx(1.3, 1.05, 0.62, steel, 0, 0.88, 0, g);
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) bx(1.0, 0.03, 0.01, '#868e96', 0, 0.55 + k * 0.13, s * 0.315, g);
    bx(1.36, 1.05, 0.56, WHITE, 0, 1.94, 0, g);
    for (const s of [-1, 1]) bx(0.16, 2.5, 0.5, '#adb5bd', s * 0.76, 1.6, 0, g);
    bx(1.7, 0.42, 0.66, ORANGE, 0, 2.72, 0, g); bx(1.72, 0.06, 0.68, BLUE, 0, 2.5, 0, g);
    const crown = word('شرحوت', '#ffffff', 512, 128, `900 86px ${FONT}`);
    for (const s of [-1, 1]) {
      const ry = s > 0 ? 0 : Math.PI;
      pl(1.4, 0.35, crown, 0, 2.74, s * 0.335, ry, g, true);
      pl(0.78, 0.6, screenTex(idx % 3, false), -0.12, 2.04, s * 0.285, ry, g); screens[screens.length - 1].key = idx + ':' + s;
      for (let k = 0; k < 3; k++) { bx(0.14, 0.1, 0.02, glow(GRADE[k][1]), -0.4 + k * 0.28, 1.62, s * 0.29, g); }
      pl(0.3, 0.42, canvasTex(64, 96, (c) => { c.fillStyle = '#1d2229'; c.fillRect(0, 0, 64, 96); c.fillStyle = '#adb5bd'; for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) c.fillRect(6 + q * 19, 8 + r * 22, 14, 16); }), 0.44, 1.98, s * 0.285, ry, g); // keypad
      // three nozzles in holsters on this face, price tags above
      for (let k = 0; k < 3; k++) {
        const hx = -0.45 + k * 0.45, hz = s * 0.34;
        bx(0.2, 0.22, 0.1, '#343a40', hx, 1.2, hz, g);                                                    // holster
        bx(0.26, 0.1, 0.02, GRADE[k][1], hx, 1.4, s * 0.32, g);
        pl(0.3, 0.13, word(GRADE[k][0], '#ffffff', 256, 110, `900 80px ${FONT}`, GRADE[k][1]), hx, 1.47, s * 0.332, ry, g);
        holsters.push([xi - 0.4 + hx, GY + 1.2, zr + hz, s, k, idx]);
      }
    }
    solid(xi, zr, 7.2, 1.6);
  };
  let n = 0; for (const zr of ROWS) for (const xi of ISL) disp(xi, zr, n++);
  // nozzles + hoses: a hose loops from the riser top down to the nozzle in its holster; the busy pumps' hose goes to a car
  const HOSE = toon({color: '#1d1f23'});
  const nozzle = (x, y, z, s, k, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; G.add(g);
    bx(0.08, 0.22, 0.1, GRADE[k][1], 0, 0, s * 0.05, g); bx(0.06, 0.05, 0.26, '#adb5bd', 0, 0.09, s * 0.17, g); bx(0.06, 0.1, 0.02, '#343a40', 0, -0.05, s * 0.12, g); return g; };
  // ---- cars that come in from the city, stop at a pump, fill up for a few seconds and drive back out ----
  // one car per lane; lanes on the +z side of an island drive east (+x, island on the car's left), lanes on the −z side
  // drive west. Each stop: the attendant walks to the tank, the nozzle leaves its holster and goes into the car, the
  // screen counts riyals + litres, then the nozzle goes back and the car leaves by the other driveway.
  const holsterSet = new Map();                                                                          // 'idx:s:grade' → [nozzle, hose]
  holsters.forEach((h) => { const [x, y, z, s, k, idx] = h; const nz = nozzle(x, y + 0.04, z, s, k);
    const hs = tube([[x, GY + 2.6, z - s * 0.08], [x + 0.08, GY + 1.5, z + s * 0.32], [x + 0.12, GY + 0.62, z + s * 0.36], [x + 0.04, GY + 0.88, z + s * 0.24], [x, y - 0.02, z + s * 0.12]], 0.03, HOSE);
    holsterSet.set(`${idx}:${s}:${k}`, [nz, hs]); });
  const V3 = (x, z) => new THREE.Vector3(x, GY, z);
  const LANES = [
    {z: 2.45, row: 0, dir: 1, mk: 'camry', col: '#f4f4f0', off: 0},
    {z: 11.4, row: 1, dir: 1, mk: 'shas', col: '#cdbb98', off: 9},
    {z: -2.45, row: 0, dir: -1, mk: 'accent', col: '#a61e22', off: 4},
    {z: 6.55, row: 1, dir: -1, mk: 'datsun', col: '#9cc3e6', off: 14},
  ];
  const VMAX = 7, FILL = 7, movers = [];
  LANES.forEach((L, li) => {
    const s = L.dir, car = VEH.make[L.mk](L.col); car.visible = false; G.add(car);
    const capY = GY + (L.mk === 'shas' ? 1.15 : L.mk === 'datsun' ? 0.95 : 0.95), capZ = L.z - s * (L.mk === 'shas' ? 0.98 : 0.92);
    // in from the city on the westbound lane of the road, out on the eastbound lane
    const inPts = s > 0 ? [[46, 24.2], [-8, 24.2], [-16, 22], [-17.5, 16], [-17.5, L.z + 4], [-14, L.z]] : [[46, 24.2], [26, 24.2], [22.5, 21], [22.5, L.z + 3.5], [19, L.z]];
    const outPts = s > 0 ? [[20, L.z], [22.5, L.z + 3.5], [22.5, 19], [25, 23.6], [31, 27.8], [46, 27.8]] : [[-19, L.z], [-22, L.z + 3.5], [-22, 19], [-19, 24], [-12, 27.8], [46, 27.8]];
    const stops = [0, 1, 2].map((i) => [0, 1, 2].map((k) => { const hx = ISL[i] - 0.4 + (-0.45 + k * 0.45); return s > 0 ? hx + 1.55 + 0.3 : hx - 1.55 - 0.3; }));
    const curve = (pts) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V3(x, z)), false, 'centripetal'); return {c, len: c.getLength()}; };
    // a hose + nozzle into the car for every island and grade this lane can stop at (shown only while filling)
    const fills = new Map();
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) {
      const cx = stops[i][k], cap = [cx - s * 1.55, capY, capZ], idx = L.row * 3 + i, h = holsters.find((q) => q[5] === idx && q[3] === s && q[4] === k);
      const flip = s < 0, face = s;
      const hs = tube([[h[0], GY + 2.6, h[2] - face * 0.05], [h[0] + (cap[0] - h[0]) * 0.3, GY + 1.1, h[2] + face * 0.35], [cap[0] - (flip ? -0.5 : 0.5), GY + 0.55, cap[2] - face * 0.3], [cap[0] - (flip ? -0.15 : 0.15), cap[1] - 0.05, cap[2] - face * 0.2]], 0.035, HOSE);
      const nz = nozzle(cap[0], cap[1], cap[2] - face * 0.12, -face, k, flip ? Math.PI : 0); nz.rotation.x = face * 0.5;
      hs.visible = nz.visible = false; fills.set(`${i}:${k}`, {hs, nz, cap, idx});
    }
    const att = person('fuel', 'gsa' + li, ISL[1] - 1, L.z - s * 1.45, s > 0 ? 0 : Math.PI);
    movers.push({L, s, car, stops, curve, outPts, inPts, fills, att, n: 0, ph: 'wait', t: -L.off, cur: null, ax: ISL[1] - 1, aph: 0});
  });
  const TAN = new THREE.Vector3();
  const place = (m, cv, u) => { const p = cv.c.getPointAt(u); cv.c.getTangentAt(u, TAN); m.car.position.copy(p); m.car.rotation.y = Math.atan2(-TAN.z, TAN.x); };
  const moveCars = (dt) => { for (const m of movers) {
    m.t += dt; const {L, s} = m;
    if (m.ph === 'wait' && m.t > 0) {                                    // a new car comes in: pick the island + fuel
      const i = [1, 0, 2][m.n % 3], k = Math.floor(random('gk' + L.z + m.n) * 3); m.n++;
      const cx = m.stops[i][k], inC = m.curve([...m.inPts.slice(0, -1), [cx, L.z]]);
      m.cur = {i, k, cx, inC, outC: m.curve([[cx, L.z], ...m.outPts]), f: m.fills.get(`${i}:${k}`)};
      m.cur.T = 2 * inC.len / VMAX; m.ph = 'in'; m.t = 0; m.car.visible = true; }
    if (m.ph === 'in') { const p = Math.min(1, m.t / m.cur.T); place(m, m.cur.inC, 1 - (1 - p) * (1 - p));
      if (p >= 1) { m.ph = 'fill'; m.t = 0; const {f, k} = m.cur; const hol = holsterSet.get(`${f.idx}:${s}:${k}`); hol[0].visible = hol[1].visible = false; f.hs.visible = f.nz.visible = true;
        const sc = screens.find((o) => o.key === f.idx + ':' + s); sc.grade = k; sc.l = 0; m.sc = sc; } }
    else if (m.ph === 'fill') { m.sc.l += dt * (3.5 + random('gr' + m.n) * 1.5); m.sc.dirty = true;
      if (m.t > FILL) { m.ph = 'out'; m.t = 0; const {f, k} = m.cur; const hol = holsterSet.get(`${f.idx}:${s}:${k}`); hol[0].visible = hol[1].visible = true; f.hs.visible = f.nz.visible = false; m.cur.T = 2 * m.cur.outC.len / VMAX; } }
    else if (m.ph === 'out') { const p = Math.min(1, m.t / m.cur.T); place(m, m.cur.outC, p * p);
      if (p >= 1) { m.ph = 'wait'; m.car.visible = false; m.t = -(2 + random('gw' + L.z + m.n) * 5); } }
    // the attendant walks to the tank while the car pulls in / fills, back to the middle when it leaves
    const tx = m.ph === 'fill' || (m.ph === 'in' && m.t > m.cur.T * 0.6) ? m.cur.f.cap[0] - s * 0.7 : ISL[1] - 1, d = tx - m.ax;
    if (Math.abs(d) > 0.05) { m.ax += Math.sign(d) * Math.min(Math.abs(d), 1.4 * dt); m.aph += dt * 8; m.att.g.rotation.y = d > 0 ? Math.PI / 2 : -Math.PI / 2; m.att.g.position.y = GY + animatePerson(m.att, m.aph, true); }
    else { m.att.g.rotation.y = s > 0 ? 0 : Math.PI; animatePerson(m.att, 0, false); m.att.g.position.y = GY; }
    m.att.g.position.x = m.ax;
  } };
  // island kit: bin, paper towels, squeegee bucket, extinguisher on a stand, «أطفئ المحرك» plate
  for (const zr of ROWS) for (const xi of ISL) {
    const x = xi + 1.7;
    cy(0.22, 0.75, '#495057', x, GY + 0.58, zr - 0.35); cy(0.23, 0.05, '#343a40', x, GY + 0.97, zr - 0.35);
    bx(0.26, 0.34, 0.16, '#dee2e6', x, GY + 1.3, zr + 0.2); bx(0.16, 0.05, 0.12, WHITE, x, GY + 1.1, zr + 0.2);
    cy(0.17, 0.3, '#1c7ed6', x - 0.45, GY + 0.36, zr + 0.35); cy(0.012, 0.6, '#212529', x - 0.42, GY + 0.65, zr + 0.35, G, 0.2);
    const ex = new THREE.Group(); ex.position.set(xi - 2.7, GY + 0.2, zr); G.add(ex);
    cy(0.11, 0.55, '#e03131', 0, 0.47, 0, ex); cy(0.04, 0.08, '#212529', 0, 0.78, 0, ex); bx(0.12, 0.04, 0.04, '#212529', 0.06, 0.8, 0, ex); bx(0.4, 0.04, 0.3, '#495057', 0, 0.02, 0, ex);
    for (const s of [-1, 1]) pl(0.5, 0.22, word('أطفئ المحرك', '#c92a2a', 512, 200, `900 90px ${FONT}`, '#fff'), xi + 2.6, GY + 2.1, zr + s * 0.315, s > 0 ? 0 : Math.PI);
  }
  // safety on the columns: no-smoking + no-phone signs, the red emergency-stop box on the first column
  const noSmoke = canvasTex(256, 320, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 320); c.fillStyle = '#212529'; c.fillRect(54, 112, 130, 26); c.fillStyle = '#e8590c'; c.fillRect(184, 112, 18, 26);
    c.strokeStyle = '#e03131'; c.lineWidth = 22; c.beginPath(); c.arc(128, 125, 92, 0, 7); c.stroke(); c.beginPath(); c.moveTo(63, 60); c.lineTo(193, 190); c.stroke();
    c.fillStyle = '#e03131'; c.font = `900 40px ${FONT}`; c.textAlign = 'center'; c.direction = 'rtl'; c.fillText('ممنوع التدخين', 128, 280); });
  const noPhone = canvasTex(256, 320, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 320); c.fillStyle = '#212529'; c.beginPath(); c.roundRect(98, 60, 60, 110, 10); c.fill(); c.fillStyle = '#74c0fc'; c.fillRect(106, 72, 44, 78);
    c.strokeStyle = '#e03131'; c.lineWidth = 22; c.beginPath(); c.arc(128, 125, 92, 0, 7); c.stroke(); c.beginPath(); c.moveTo(63, 60); c.lineTo(193, 190); c.stroke();
    c.fillStyle = '#e03131'; c.font = `900 40px ${FONT}`; c.textAlign = 'center'; c.direction = 'rtl'; c.fillText('ممنوع الجوال', 128, 280); });
  for (const zr of ROWS) for (const xi of ISL) { const x = xi + 2.6;
    pl(0.5, 0.62, noSmoke, x, GY + 3.2, zr + 0.315); pl(0.5, 0.62, noPhone, x, GY + 3.2, zr - 0.315, Math.PI);
    pl(0.5, 0.62, noSmoke, x + 0.315, GY + 3.2, zr, Math.PI / 2); }
  { const x = ISL[0] + 2.6, z = 0; bx(0.4, 0.5, 0.14, '#e03131', x - 0.38, GY + 1.6, z, G, Math.PI / 2); cy(0.11, 0.08, '#ffd43b', x - 0.46, GY + 1.62, z, G, 0, Math.PI / 2); cy(0.08, 0.1, '#c92a2a', x - 0.5, GY + 1.62, z, G, 0, Math.PI / 2);
    pl(0.6, 0.22, word('إيقاف طوارئ', '#fff', 512, 180, `900 84px ${FONT}`, '#c92a2a'), x - 0.32, GY + 2.05, z, -Math.PI / 2); }

  // ---- underground tanks: manhole lids (grade colours), fill points with caps, the vent stack in the corner ----
  for (let k = 0; k < 3; k++) { const x = -6 + k * 6, z = -9.8;
    cy(1.0, 0.04, '#868e96', x, GY + 0.02, z); cy(0.86, 0.05, GRADE[k][1], x, GY + 0.04, z); cy(0.6, 0.06, '#5c636a', x, GY + 0.05, z);
    flat(1.3, 0.5, word(GRADE[k][0], '#fff', 256, 100, `900 70px ${FONT}`), x, z + 1.45, Math.PI);
    bx(0.7, 0.06, 0.7, '#495057', x + 1.5, GY + 0.03, z); cy(0.12, 0.2, GRADE[k][1], x + 1.5, GY + 0.12, z); }
  flat(6, 0.7, word('خزانات الوقود تحت الأرض', '#495057', 1024, 120, `900 74px ${FONT}`), 0, -11.6, Math.PI);
  { const x = 29.6, z = -6; bx(1.6, 0.6, 1.0, '#adb5bd', x, GY + 0.3, z);
    for (let k = 0; k < 3; k++) { cy(0.07, 5.2, steel, x - 0.5 + k * 0.5, GY + 2.9, z); cy(0.12, 0.25, '#343a40', x - 0.5 + k * 0.5, GY + 5.6, z); bx(0.12, 0.08, 0.04, GRADE[k][1], x - 0.5 + k * 0.5, GY + 1.2, z + 0.08); }
    solid(x, z, 1.6, 1.0); }

  // ---- back row: mosque, minimarket, oil change, car wash ----
  const BZ0 = -22.6, BZ1 = -12.4, bzc = (BZ0 + BZ1) / 2, BD = BZ1 - BZ0;
  // mosque (x -30..-19): white walls, green trim, arched windows, dome on a drum, a slim minaret, toilets at the side
  { const x0 = -30.2, x1 = -19.4, w = x1 - x0, cxm = (x0 + x1) / 2, h = 4.4;
    bx(w, h, BD, '#f6f2ea', cxm, GY + h / 2, bzc); bx(w + 0.3, 0.4, BD + 0.3, '#2b8a3e', cxm, GY + h + 0.2, bzc);
    const arch = canvasTex(128, 192, (c) => { c.fillStyle = '#f6f2ea'; c.fillRect(0, 0, 128, 192); c.fillStyle = '#2b8a3e'; c.beginPath(); c.moveTo(14, 192); c.lineTo(14, 70); c.quadraticCurveTo(64, -6, 114, 70); c.lineTo(114, 192); c.fill(); c.fillStyle = '#3d5a6c'; c.beginPath(); c.moveTo(24, 182); c.lineTo(24, 74); c.quadraticCurveTo(64, 10, 104, 74); c.lineTo(104, 182); c.fill(); c.strokeStyle = '#d4c9a8'; c.lineWidth = 3; for (let y = 40; y < 182; y += 22) { c.beginPath(); c.moveTo(24, y); c.lineTo(104, y); c.stroke(); } c.beginPath(); c.moveTo(64, 20); c.lineTo(64, 182); c.stroke(); });
    for (const wx of [x0 + 1.8, x0 + 8.8]) pl(1.3, 2.0, arch, wx, GY + 2.2, BZ1 + 0.02);
    const door = canvasTex(128, 192, (c) => { c.fillStyle = '#7a4a26'; c.beginPath(); c.moveTo(4, 192); c.lineTo(4, 66); c.quadraticCurveTo(64, -10, 124, 66); c.lineTo(124, 192); c.fill(); c.strokeStyle = '#d4a373'; c.lineWidth = 4; c.beginPath(); c.moveTo(64, 20); c.lineTo(64, 192); c.stroke(); c.fillStyle = '#ffd43b'; c.fillRect(54, 110, 6, 18); c.fillRect(68, 110, 6, 18); });
    pl(1.6, 2.6, door, x0 + 5.4, GY + 1.3, BZ1 + 0.03);
    pl(4.6, 0.75, word('مسجد المحطة', '#2b8a3e', 1024, 170, `900 110px ${FONT}`, '#fff'), cxm, GY + 3.7, BZ1 + 0.03);
    cy(1.9, 0.8, '#f6f2ea', cxm + 1, GY + h + 0.8, bzc);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.0, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon({color: '#2b8a3e'})); dome.position.set(cxm + 1, GY + h + 1.2, bzc); dome.scale.y = 1.15; dome.castShadow = true; G.add(dome);
    cy(0.05, 0.9, '#d4af37', cxm + 1, GY + h + 3.9, bzc); { const m = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 16, Math.PI * 1.4), tm('#d4af37')); m.position.set(cxm + 1, GY + h + 4.5, bzc); m.rotation.z = 0.6; G.add(m); }
    // minaret at the front-west corner
    { const mx = x0 + 0.9, mz = BZ1 - 0.9;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 11, 8), tm('#f6f2ea')); shaft.position.set(mx, GY + 5.5, mz); shaft.castShadow = true; G.add(shaft);
      for (const y of [4.6, 8.4]) cy(0.82, 0.25, '#2b8a3e', mx, GY + y, mz);
      cy(0.95, 0.18, '#f6f2ea', mx, GY + 10.2, mz); cy(0.5, 1.2, '#f6f2ea', mx, GY + 11.4, mz);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.6, 8), tm('#2b8a3e')); tip.position.set(mx, GY + 12.8, mz); G.add(tip); cy(0.04, 0.7, '#d4af37', mx, GY + 13.9, mz); }
    // toilets on the east side (sign + doors)
    pl(2.6, 0.55, word('دورات مياه 🚻', NAVY, 1024, 200, `900 110px ${FONT}`, '#fff'), x1 + 0.02, GY + 3.1, bzc + 2, Math.PI / 2);
    for (const dz of [-1.0, 1.0]) bx(0.05, 2.1, 0.95, '#adb5bd', x1 + 0.03, GY + 1.05, bzc + 2 + dz);
    solid(cxm, bzc, w, BD); solid(x0 + 0.9, BZ1 - 0.9, 1.6, 1.6);
  }
  // minimarket (x -18..3): glass front with aluminium mullions, automatic doors, a lightbox sign; inside gondolas, lit
  // drinks fridges, a cashier counter with the cashier, coffee machine, ice-cream freezer; ATM, gas cage, ice chest outside
  { const x0 = -18, x1 = 3, w = x1 - x0, cxs = (x0 + x1) / 2, h = 4.8, fz = BZ1;
    const shell = new THREE.Group(); G.add(shell);
    bx(w, h, 0.25, '#ece7dd', cxs, GY + h / 2, BZ0 + 0.12, shell);                                         // back wall
    for (const x of [x0 + 0.12, x1 - 0.12]) bx(0.25, h, BD, '#ece7dd', x, GY + h / 2, bzc, shell);           // side walls
    bx(w, 0.3, BD, '#dee2e6', cxs, GY + h - 0.15, bzc, shell);                                               // roof slab
    bx(w + 0.4, 1.1, 0.4, ORANGE, cxs, GY + h + 0.2, fz + 0.1, shell); bx(w + 0.4, 0.12, 0.42, BLUE, cxs, GY + h - 0.38, fz + 0.1, shell);
    pl(10, 0.95, word('سوبرماركت المحطة', '#ffffff', 1024, 120, `900 84px ${FONT}`), cxs, GY + h + 0.22, fz + 0.31, 0, G, true);
    // shop front: plinth + glass on both sides of a real doorway (x DX0..DX1) with automatic sliding doors
    const DX0 = -6.8, DX1 = -4.2, dcx = (DX0 + DX1) / 2, DH = 2.5;
    for (const [a, b] of [[x0, DX0], [DX1, x1]]) { const pw = b - a, pc = (a + b) / 2;
      bx(pw, 0.5, 0.2, '#495057', pc, GY + 0.25, fz - 0.1, shell);                                            // plinth under the glass
      const gl = new THREE.Mesh(B, glassM); gl.scale.set(pw - 0.1, h - 1.35, 0.05); gl.position.set(pc, GY + 0.5 + (h - 1.35) / 2, fz - 0.1); G.add(gl);
      const n = Math.max(1, Math.round(pw / 3)); for (let k = 1; k < n; k++) bx(0.1, h - 1.1, 0.12, '#adb5bd', a + (pw * k) / n, GY + (h - 0.6) / 2 + 0.05, fz - 0.08); }
    for (const x of [x0 + 0.05, DX0, DX1, x1 - 0.05]) bx(0.16, h - 0.85, 0.16, '#adb5bd', x, GY + (h - 0.85) / 2, fz - 0.08);     // posts (the two at the doorway carry the door)
    bx(w, 0.1, 0.12, '#adb5bd', cxs, GY + h - 0.85, fz - 0.08);
    bx(DX1 - DX0, 0.2, 0.2, '#868e96', dcx, GY + DH + 0.1, fz - 0.08);                                      // door head with the track
    { const tg = new THREE.Mesh(B, glassM); tg.scale.set(DX1 - DX0 - 0.1, h - 0.85 - DH - 0.2, 0.05); tg.position.set(dcx, GY + DH + 0.2 + (h - 0.85 - DH - 0.2) / 2, fz - 0.1); G.add(tg); } // transom glass
    bx(0.36, 0.12, 0.14, '#343a40', dcx, GY + DH + 0.3, fz + 0.02); bx(0.08, 0.04, 0.02, glow('#ff6b6b'), dcx + 0.1, GY + DH + 0.3, fz + 0.1); // motion sensor
    bx(DX1 - DX0, 0.02, 0.18, '#868e96', dcx, GY + 0.01, fz - 0.1);                                         // floor track
    const welcome = word('أهلاً وسهلاً', '#ffffff', 512, 128, `900 72px ${FONT}`, '#1f5fbf');
    const leaves = [-1, 1].map((sd) => { const g = new THREE.Group(); G.add(g);
      const lg = new THREE.Mesh(B, glassM); lg.scale.set(1.28, DH - 0.1, 0.04); lg.position.y = DH / 2; g.add(lg);
      for (const [lw, lh, lx, ly] of [[1.3, 0.07, 0, DH - 0.06], [1.3, 0.12, 0, 0.06], [0.07, DH, -0.62, DH / 2], [0.07, DH, 0.62, DH / 2]]) bx(lw, lh, 0.06, '#ced4da', lx, ly, 0, g);
      bx(0.04, 0.5, 0.05, '#adb5bd', -sd * 0.52, 1.1, 0.05, g);                                                 // handle strip
      pl(0.9, 0.22, welcome, 0, 1.55, 0.035, 0, g); return {g, sd}; });
    let door = 0;
    doorTick = (dt) => { const near = walkers.some((w) => w.p.g.visible && Math.abs(w.p.g.position.x - dcx) < 1.8 && Math.abs(w.p.g.position.z - fz) < 2.6);
      door = Math.max(0, Math.min(1, door + (near ? 2.2 : -1.2) * dt));
      const o = door * door * (3 - 2 * door) * 1.2; for (const {g, sd} of leaves) g.position.set(dcx + sd * (0.65 + o), GY, fz - 0.16); };
    doorTick(0);
    for (const z of [fz + 0.8, fz - 1.0]) bx(2.4, 0.02, 1.2, '#343a40', dcx, GY + 0.01, z);               // door mats
    bx(2.6, 0.05, 1.4, '#adb5bd', dcx, GY + 3.0, fz + 0.75);                                                  // door canopy
    pl(1.3, 0.32, word('مفتوح ٢٤ ساعة', '#ffffff', 512, 128, `900 64px ${FONT}`, '#2b8a3e'), DX0 - 0.9, GY + 2.2, fz - 0.06);
    const promo = (t1, t2, col) => canvasTex(256, 360, (c) => { c.fillStyle = col; c.fillRect(0, 0, 256, 360); c.fillStyle = '#fff'; c.textAlign = 'center'; c.direction = 'rtl'; c.font = `900 70px ${FONT}`; c.fillText(t1, 128, 120); c.font = `800 40px ${FONT}`; c.fillText(t2, 128, 220); c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(128, 300, 34, 0, 7); c.fill(); c.fillStyle = col; c.font = `900 30px ${FONT}`; c.fillText('٪', 128, 312); });
    pl(0.9, 1.25, promo('عروض', 'قهوة + كيك', '#e03131'), -9.2, GY + 1.5, fz - 0.04, 0, G); pl(0.9, 1.25, promo('جديد', 'مشروب بارد', '#1971c2'), -1.8, GY + 1.5, fz - 0.04, 0, G);
    // floor tiles + ceiling lights inside
    const tile = canvasTex(256, 256, (c) => { c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#e9e4da'; c.fillRect(0, 0, 128, 128); c.fillRect(128, 128, 128, 128); c.strokeStyle = '#d6d0c4'; c.lineWidth = 3; c.strokeRect(0, 0, 128, 128); c.strokeRect(128, 128, 128, 128); c.strokeRect(128, 0, 128, 128); c.strokeRect(0, 128, 128, 128); }, true);
    tile.repeat.set((w - 0.5) / 1.2, (BD - 0.4) / 1.2);
    { const f = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.5, BD - 0.4), toon({map: tile})); f.rotation.x = -Math.PI / 2; f.position.set(cxs, GY + 0.015, bzc); f.receiveShadow = true; G.add(f); }
    for (let x = x0 + 2.5; x < x1 - 1; x += 4) for (const z of [bzc - 2.5, bzc + 2.5]) bx(2.2, 0.04, 0.3, glow('#fffdf2'), x, GY + h - 0.32, z);
    // drinks fridges along the back wall: glass doors, lit shelves of bottles and cans
    const fridgeTex = canvasTex(256, 512, (c) => { c.fillStyle = '#e7f5ff'; c.fillRect(0, 0, 256, 512); const cols = ['#c92a2a', '#1c7ed6', '#f59f00', '#2b8a3e', '#e64980', '#fab005', '#7048e8', '#f8f9fa'];
      for (let r = 0; r < 5; r++) { c.fillStyle = '#adb5bd'; c.fillRect(0, 96 + r * 96, 256, 6); for (let i = 0; i < 10; i++) { c.fillStyle = cols[(i * 3 + r * 5) % cols.length]; c.fillRect(8 + i * 24, 30 + r * 96, 18, 64); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(10 + i * 24, 34 + r * 96, 4, 52); } }
      c.strokeStyle = '#868e96'; c.lineWidth = 8; c.strokeRect(4, 4, 248, 504); c.beginPath(); c.moveTo(128, 0); c.lineTo(128, 512); c.stroke(); });
    for (let k = 0; k < 5; k++) { const x = x0 + 1.6 + k * 2.1; bx(2.0, 2.4, 0.8, '#dee2e6', x, GY + 1.2, BZ0 + 0.7); pl(1.86, 2.2, new THREE.MeshBasicMaterial({map: fridgeTex}), x, GY + 1.22, BZ0 + 1.11); }
    // gondolas (three runs, packed shelves on both faces)
    const shelfTex = canvasTex(512, 256, (c) => { c.fillStyle = '#f8f9fa'; c.fillRect(0, 0, 512, 256); const cols = ['#e03131', '#fab005', '#1971c2', '#37b24d', '#f76707', '#ae3ec9', '#ffe066', '#a5d8ff', '#8d6e63'];
      for (let r = 0; r < 4; r++) { c.fillStyle = '#868e96'; c.fillRect(0, 60 + r * 64, 512, 6); for (let i = 0; i < 22; i++) { const hh = 28 + ((i * 7 + r * 3) % 4) * 6; c.fillStyle = cols[(i * 5 + r * 2) % cols.length]; c.fillRect(4 + i * 23, 60 + r * 64 - hh, 19, hh); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(7 + i * 23, 60 + r * 64 - hh + 6, 12, 5); } } });
    for (const gx of [-14.5, -10.5]) for (const gz of [bzc + 0.6]) { bx(0.7, 1.7, 5.6, '#ced4da', gx, GY + 0.85, gz);
      for (const s of [-1, 1]) pl(5.4, 1.5, new THREE.MeshBasicMaterial({map: shelfTex}), gx + s * 0.36, GY + 0.9, gz, s * Math.PI / 2); }
    // cashier counter (east end, by the door) with till, card machine, cigarette-free snack stand, the cashier
    bx(3.6, 1.0, 0.9, '#2A2D34', -3.2, GY + 0.5, bzc + 1.6); bx(3.7, 0.06, 1.0, '#f1f3f5', -3.2, GY + 1.03, bzc + 1.6);
    bx(0.45, 0.32, 0.36, '#343a40', -2.4, GY + 1.22, bzc + 1.55); bx(0.4, 0.28, 0.03, glow('#a5d8ff'), -2.4, GY + 1.44, bzc + 1.38);
    bx(0.12, 0.2, 0.08, '#212529', -3.4, GY + 1.16, bzc + 1.95);
    bx(1.2, 0.5, 0.4, '#f08c00', -4.3, GY + 1.3, bzc + 1.75);
    const cashier = person('suit', 'gscash', -3.0, bzc + 0.6, 0);
    cashTick = (t) => { cashier.g.rotation.y = Math.sin(t * 0.45) * 0.5; const a = Math.max(0, Math.sin(t * 1.3)) * 0.6; cashier.arms[1].rotation.x = -a; };
    // coffee corner: counter, two machines, cups, «قهوة» sign
    bx(2.6, 1.0, 0.7, '#7a4a26', 0.8, GY + 0.5, BZ0 + 0.7 + 1.0); bx(0.5, 0.6, 0.45, '#343a40', 0.2, GY + 1.3, BZ0 + 1.7); bx(0.5, 0.6, 0.45, '#c92a2a', 1.0, GY + 1.3, BZ0 + 1.7);
    for (let k = 0; k < 5; k++) cy(0.05, 0.12, WHITE, 1.6 + (k % 3) * 0.12, GY + 1.07 + Math.floor(k / 3) * 0.12, BZ0 + 1.6);
    // ice-cream chest freezer
    bx(1.6, 0.85, 0.8, WHITE, -7.8, GY + 0.43, bzc + 2.6); bx(1.5, 0.04, 0.7, glassM, -7.8, GY + 0.87, bzc + 2.6);
    // aisle signs hanging over the gondolas and the fridges, end-cap offers, baskets, bread rack, oil shelf, checkout
    // impulse rack, card machine screen, CCTV dome, wall clock
    const hang = (txt, col, x, z, wdt = 2.2) => { const t = word(txt, '#ffffff', 512, 128, `900 78px ${FONT}`, col);
      for (const s2 of [1, -1]) pl(wdt, 0.5, t, x, GY + h - 1.15, z + s2 * 0.01, s2 > 0 ? 0 : Math.PI);
      for (const dx of [-wdt / 2 + 0.15, wdt / 2 - 0.15]) bx(0.02, 0.6, 0.02, '#868e96', x + dx, GY + h - 0.6, z); };
    hang('سناكات', '#e8590c', -14.5, -14.2); hang('مواد غذائية', '#2b8a3e', -10.5, -14.2, 2.6); hang('مشروبات باردة', '#1971c2', -9.5, BZ0 + 1.6, 3.2); hang('قهوة ☕', '#7a4a26', 0.8, BZ0 + 2.6, 1.8);
    for (const [gx, col] of [[-14.5, '#c92a2a'], [-10.5, '#f59f00']]) { bx(0.9, 1.3, 0.5, col, gx, GY + 0.65, -13.85); bx(0.95, 0.12, 0.55, '#ffffff', gx, GY + 1.32, -13.85);
      pl(0.8, 0.45, word('عرض', '#ffffff', 256, 128, `900 86px ${FONT}`), gx, GY + 1.0, -13.59, 0, G, true); }
    for (let k = 0; k < 6; k++) { bx(0.5, 0.2, 0.36, '#e03131', -3.55, GY + 0.12 + k * 0.08, -12.95); }                       // stacked shopping baskets
    { const bx0 = -0.6, bz0 = -13.4; bx(1.1, 1.5, 0.5, '#ced4da', bx0, GY + 0.75, bz0);
      for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.14, 3, 8), tm(r === 1 ? '#c08552' : '#d9a066')); m.rotation.z = Math.PI / 2; m.position.set(bx0 - 0.36 + k * 0.24, GY + 0.45 + r * 0.45, bz0 + 0.05); G.add(m); }
      pl(1.0, 0.25, word('خبز طازج', '#ffffff', 512, 128, `900 74px ${FONT}`, '#c08552'), bx0, GY + 1.62, bz0 + 0.26); }
    { const oilTex = canvasTex(512, 256, (c) => { c.fillStyle = '#f1f3f5'; c.fillRect(0, 0, 512, 256); const cols = ['#f59f00', '#1971c2', '#2b8a3e', '#c92a2a', '#212529'];
        for (let r = 0; r < 3; r++) { c.fillStyle = '#868e96'; c.fillRect(0, 80 + r * 84, 512, 6); for (let i = 0; i < 12; i++) { c.fillStyle = cols[(i + r) % 5]; c.beginPath(); c.roundRect(8 + i * 42, 18 + r * 84, 32, 62, 6); c.fill(); c.fillStyle = '#fff'; c.fillRect(14 + i * 42, 40 + r * 84, 20, 12); } } });
      bx(0.4, 1.8, 3.0, '#ced4da', x0 + 0.45, GY + 0.9, -17.2); pl(2.9, 1.6, new THREE.MeshBasicMaterial({map: oilTex}), x0 + 0.66, GY + 0.95, -17.2, Math.PI / 2);
      hang('زيوت السيارات', '#495057', x0 + 1.4, -15.5, 2.4); }
    { for (let k = 0; k < 3; k++) bx(1.0, 0.05, 0.2, '#ced4da', -2.2, GY + 0.35 + k * 0.28, -15.32);                          // impulse rack on the counter front
      for (let k = 0; k < 15; k++) bx(0.12, 0.16, 0.06, ['#e03131', '#f59f00', '#7048e8', '#2b8a3e', '#1c7ed6'][k % 5], -2.6 + (k % 5) * 0.2, GY + 0.46 + Math.floor(k / 5) * 0.28, -15.3);
      bx(0.04, 0.3, 0.22, '#212529', -4.4, GY + 1.25, bzc + 1.4); bx(0.02, 0.24, 0.18, glow('#74c0fc'), -4.37, GY + 1.25, bzc + 1.4); // customer screen
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), tm('#212529')); dome.rotation.x = Math.PI; dome.position.set(-1.5, GY + h - 0.31, -13.4); G.add(dome);
      const clock = canvasTex(128, 128, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill(); c.strokeStyle = '#212529'; c.lineWidth = 6; c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(64, 64); c.lineTo(64, 24); c.moveTo(64, 64); c.lineTo(92, 70); c.stroke(); });
      pl(0.5, 0.5, clock, -9.5, GY + 3.05, BZ0 + 0.27, 0, G, true); }
    // a customer shopping
    // outside: ATM in the wall, gas cylinder cage, ice chest
    { const ax = x1 - 0.9; bx(1.0, 1.9, 0.5, '#495057', ax, GY + 0.95, fz + 0.22); bx(0.6, 0.45, 0.03, glow('#a5d8ff'), ax, GY + 1.45, fz + 0.48); bx(0.5, 0.06, 0.18, '#212529', ax, GY + 1.08, fz + 0.52);
      pl(0.95, 0.3, word('صراف آلي', '#fff', 512, 160, `900 90px ${FONT}`, '#1c7ed6'), ax, GY + 2.05, fz + 0.48); }
    { const gx = x0 + 2.4, gz = fz + 1.4; bx(3.0, 0.08, 1.4, '#495057', gx, GY + 0.04, gz);
      for (let k = 0; k < 10; k++) { const c = cy(0.2, 0.62, k % 3 ? '#e9ecef' : '#d9480f', gx - 1.2 + (k % 5) * 0.6, GY + 0.4, gz - 0.3 + Math.floor(k / 5) * 0.6); cy(0.06, 0.12, '#495057', c.position.x, GY + 0.77, c.position.z); }
      const cage = new THREE.Mesh(B, new THREE.MeshBasicMaterial({color: '#495057', wireframe: true})); cage.scale.set(3.0, 1.3, 1.4); cage.position.set(gx, GY + 0.66, gz); G.add(cage);
      pl(1.4, 0.35, word('غاز', '#fff', 256, 120, `900 84px ${FONT}`, '#d9480f'), gx, GY + 1.55, gz + 0.72); solid(gx, gz, 3.0, 1.4); }
    { const ix = x0 + 5.6, iz = fz + 1.1; bx(1.6, 1.0, 0.85, '#1c7ed6', ix, GY + 0.5, iz); bx(1.65, 0.1, 0.9, '#d0ebff', ix, GY + 1.05, iz);
      pl(1.0, 0.35, word('ثلج ❄️', '#fff', 512, 170, `900 100px ${FONT}`), ix, GY + 0.6, iz + 0.44, 0, G, true); solid(ix, iz, 1.6, 0.85); }
    solid(cxs, bzc, w, BD);
  }
  // oil change bay (x 4..13): roller shutter half up, a car over the pit inside, oil drums, tyre stack, sign
  { const x0 = 4.2, x1 = 13.2, w = x1 - x0, cxo = (x0 + x1) / 2, h = 4.8;
    bx(w, h, 0.25, '#e3ded4', cxo, GY + h / 2, BZ0 + 0.12); for (const x of [x0 + 0.12, x1 - 0.12]) bx(0.25, h, BD, '#e3ded4', x, GY + h / 2, bzc); bx(w, 0.3, BD, '#ced4da', cxo, GY + h - 0.15, bzc);
    bx(w, 1.4, 0.3, '#2A2D34', cxo, GY + h - 0.6, BZ1); const sh = canvasTex(64, 64, (c) => { c.fillStyle = '#adb5bd'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#868e96'; for (let y = 0; y < 64; y += 8) c.fillRect(0, y, 64, 3); }, true); sh.repeat.set(4, 2);
    bx(w - 0.6, 1.1, 0.08, toon({map: sh}), cxo, GY + h - 1.85, BZ1 - 0.05);
    pl(6.5, 0.9, word('تغيير زيوت 🛢️', '#ffd43b', 1024, 150, `900 96px ${FONT}`), cxo, GY + h - 0.6, BZ1 + 0.17, 0, G, true);
    bx(w - 0.8, 0.02, 1.2, '#212529', cxo, GY + 0.012, bzc); bx(w - 0.8, 0.03, 0.1, '#ffd43b', cxo, GY + 0.02, bzc - 0.65); bx(w - 0.8, 0.03, 0.1, '#ffd43b', cxo, GY + 0.02, bzc + 0.65);
    const c = VEH.make.camry('#8d939a'); c.position.set(cxo, GY, bzc); G.add(c);
    for (let k = 0; k < 3; k++) { cy(0.3, 0.9, ['#1c7ed6', '#e03131', '#2b8a3e'][k], x1 - 0.8, GY + 0.45, BZ0 + 0.8 + k * 0.7); cy(0.31, 0.04, '#212529', x1 - 0.8, GY + 0.9, BZ0 + 0.8 + k * 0.7); }
    for (let k = 0; k < 4; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.12, 8, 18), tm('#1b1b1d')); t.rotation.x = Math.PI / 2; t.position.set(x0 + 0.8, GY + 0.12 + k * 0.24, BZ0 + 1.0); G.add(t); }
    walker(person('fuel', 'gsoil', cxo + 2.4, bzc + 1.2, 0), [[cxo + 2.6, bzc + 1.8, 3, false, -Math.PI / 2], [cxo - 2.6, bzc + 1.8, 2, false, Math.PI / 2], [cxo - 2.6, bzc - 2.0, 2.5, false, Math.PI / 2], [cxo + 2.6, bzc - 2.0, 2, false, -Math.PI / 2]], 0.9);
    solid(cxo, bzc - 2.5, w, BD - 5);
  }
  // car wash (x 15..29): two bays that open onto the forecourt like the oil-change bay (blue header with the sign, the
  // shutter rolled up): bay ١ an automatic wash, a car inside and a gantry with two upright brushes + a top brush that
  // rolls front to back; bay ٢ a hand wash, a worker with a pressure lance, foam on the car; puddles, vacuum outside
  let washTick = null, washer = null;
  { const x0 = 14.6, x1 = 29.6, xm = (x0 + x1) / 2, w = x1 - x0, cxw = xm, h = 4.8, z0 = BZ0, z1 = BZ1, cz = (z0 + z1) / 2, d = z1 - z0;
    bx(w, h, 0.25, '#dee2e6', cxw, GY + h / 2, z0 + 0.12);                                                  // back wall
    for (const x of [x0 + 0.12, xm, x1 - 0.12]) bx(0.25, h, d, '#dee2e6', x, GY + h / 2, cz);               // side walls + the middle wall
    bx(w, 0.3, d, '#ced4da', cxw, GY + h - 0.15, cz);                                                      // roof slab
    bx(w, 1.4, 0.3, '#1c7ed6', cxw, GY + h - 0.6, z1);                                                     // blue header over both openings
    bx(w + 0.04, 0.12, 0.32, WHITE, cxw, GY + h - 1.36, z1);
    const sh = canvasTex(64, 64, (c) => { c.fillStyle = '#adb5bd'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#868e96'; for (let y = 0; y < 64; y += 8) c.fillRect(0, y, 64, 3); }, true); sh.repeat.set(3, 2);
    for (const bxm of [(x0 + xm) / 2, (xm + x1) / 2]) bx(w / 2 - 0.6, 0.9, 0.08, toon({map: sh}), bxm, GY + h - 1.85, z1 - 0.05); // shutters rolled up
    pl(7.5, 0.9, word('مغسلة سيارات 🚿', '#ffffff', 1024, 130, `900 90px ${FONT}`), cxw, GY + h - 0.6, z1 + 0.17, 0, G, true);
    pl(1.2, 0.4, word('آلي ١', '#ffffff', 256, 90, `900 64px ${FONT}`, '#1864ab'), (x0 + xm) / 2, GY + h - 1.62, z1 + 0.17);
    pl(1.2, 0.4, word('يدوي ٢', '#ffffff', 256, 90, `900 64px ${FONT}`, '#1864ab'), (xm + x1) / 2, GY + h - 1.62, z1 + 0.17);
    for (const bxm of [(x0 + xm) / 2, (xm + x1) / 2]) { bx(w / 2 - 0.8, 0.02, d - 0.6, '#9aa3ad', bxm, GY + 0.01, cz); bx(0.5, 0.03, d - 1, '#495057', bxm, GY + 0.025, cz); } // wet floor + drain
    // bay ١: car nose-in, gantry rolling over it
    const b1 = (x0 + xm) / 2;
    { const car = VEH.make.camry('#2c2f34'); car.position.set(b1, GY, cz + 0.4); car.rotation.y = Math.PI / 2; G.add(car); }
    const gantry = new THREE.Group(); gantry.position.set(b1, GY, cz); G.add(gantry);
    for (const s of [-1, 1]) bx(0.3, 3.3, 0.3, '#adb5bd', s * 3.0, 1.65, 0, gantry);
    bx(6.3, 0.3, 0.3, '#adb5bd', 0, 3.3, 0, gantry);
    const brush = new THREE.MeshLambertMaterial({color: '#4dabf7', emissive: '#1c7ed6', emissiveIntensity: 0.15});
    const brushes = [];
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.4, 14), brush); b.position.set(s * 1.75, 1.4, 0.5); gantry.add(b); brushes.push(b); }
    { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.9, 14), brush); b.rotation.z = Math.PI / 2; b.position.set(0, 2.25, 0.5); gantry.add(b); brushes.push(b); }
    // bay ٢: hand wash
    const b2 = (xm + x1) / 2;
    { const car = VEH.make.camry('#f4f4f0'); car.position.set(b2, GY, cz + 0.4); car.rotation.y = Math.PI / 2; G.add(car);
      const foam = toon({color: '#ffffff'});
      for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22 + random('fo' + k) * 0.18, 1), foam); m.position.set(b2 + (random('fx' + k) - 0.5) * 1.7, GY + 1.0 + random('fy' + k) * 0.5, cz + 0.4 + (random('fz' + k) - 0.5) * 3.6); G.add(m); }
      const wk = person('fuel', 'gswash', b2 + 1.55, cz + 2.4, -Math.PI / 2); const lance = cy(0.025, 1.0, '#495057', b2 + 1.2, GY + 1.0, cz + 2.4, G, 0, 1.1);
      washer = (t) => { const z = cz + 0.4 + Math.sin(t * 0.5) * 2.0, mv = Math.abs(Math.cos(t * 0.5)) > 0.25; wk.g.position.set(b2 + 1.55, GY + animatePerson(wk, t * 6, mv), z); wk.g.rotation.y = -Math.PI / 2; lance.position.set(b2 + 1.2, GY + 1.0, z); lance.rotation.z = 1.1 + Math.sin(t * 3) * 0.15; };
      tube([[b2 + 1.5, GY + 0.9, cz + 2.4], [b2 + 2.2, GY + 0.1, cz + 3.2], [x1 - 0.6, GY + 0.1, z1 - 1], [x1 - 0.6, GY + 0.6, z0 + 1.2]], 0.03, tm('#f59f00'));
      bx(0.8, 0.9, 0.6, '#d9480f', x1 - 0.7, GY + 0.45, z0 + 1.0); }                                  // pressure washer
    const pud = canvasTex(128, 128, (c) => { const r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(80,110,140,0.45)'); r.addColorStop(1, 'rgba(80,110,140,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); });
    for (const [px, pz, sx] of [[b1, z1 + 1.2, 4], [b2, z1 + 1.0, 3.5]]) flat(sx, sx * 0.6, pud, px, pz);
    solid(cxw, z0 + 0.12, w, 0.3); for (const x of [x0 + 0.12, xm, x1 - 0.12]) solid(x, cz, 0.3, d);
    washTick = (t) => { washer(t); brushes[0].rotation.y = t * 6; brushes[1].rotation.y = -t * 6; brushes[2].rotation.x = t * 5; gantry.position.z = cz + 0.4 + Math.sin(t * 0.4) * 2.4; };
  }
  // air + water machine at the west side of the forecourt
  { const ax = -26.5, az = 3; bx(0.7, 1.6, 0.5, '#1c7ed6', ax, GY + 0.8, az); bx(0.5, 0.35, 0.03, glow('#d0ebff'), ax, GY + 1.25, az + 0.26);
    pl(0.66, 0.3, word('هواء · ماء', '#fff', 512, 160, `900 90px ${FONT}`, '#1864ab'), ax, GY + 1.78, az + 0.26);
    tube([[ax + 0.2, GY + 1.2, az + 0.25], [ax + 0.6, GY + 0.5, az + 0.7], [ax + 0.2, GY + 0.3, az + 1.1], [ax - 0.2, GY + 0.9, az + 0.35]], 0.025, tm('#212529'));
    tube([[ax - 0.2, GY + 1.2, az + 0.25], [ax - 0.6, GY + 0.4, az + 0.6], [ax - 0.3, GY + 0.6, az + 0.3]], 0.025, tm('#1971c2'));
    solid(ax, az, 0.7, 0.5); }
  // price pylon on the east front corner, facing the road both ways
  { const px = 27.6, pz = 18.6, ph = 9;
    bx(2.4, ph, 0.7, WHITE, px, GY + ph / 2, pz); bx(2.5, 0.6, 0.75, '#495057', px, GY + 0.3, pz);
    const face = canvasTex(256, 960, (c) => {
      c.fillStyle = '#f8f9fa'; c.fillRect(0, 0, 256, 960); c.fillStyle = ORANGE; c.fillRect(0, 0, 256, 300); c.fillStyle = BLUE; c.fillRect(0, 300, 256, 16);
      c.fillStyle = '#fff'; c.beginPath(); c.arc(128, 110, 64, 0, 7); c.fill(); c.fillStyle = ORANGE; c.beginPath(); c.moveTo(128, 62); c.quadraticCurveTo(168, 116, 150, 136); c.arc(128, 128, 22, 0.3, Math.PI - 0.3); c.quadraticCurveTo(88, 116, 128, 62); c.fill();
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = '#fff'; c.font = `900 36px ${FONT}`; c.fillText('محطة شرحوت', 128, 240, 236);
      GRADE.forEach(([g, col, pr], i) => { const y = 350 + i * 170; c.fillStyle = col; c.fillRect(14, y, 228, 52); c.fillStyle = '#fff'; c.font = `900 40px ${FONT}`; c.fillText(g === 'ديزل' ? 'ديزل' : 'بنزين ' + g, 128, y + 28);
        c.fillStyle = '#111'; c.fillRect(14, y + 58, 228, 96); c.fillStyle = '#ff4d3a'; c.shadowColor = '#ff4d3a'; c.shadowBlur = 14; c.font = '900 76px "Courier New", monospace'; c.direction = 'ltr'; c.fillText(pr, 128, y + 108); c.shadowBlur = 0; c.direction = 'rtl'; });
      c.fillStyle = '#495057'; c.font = `700 30px ${FONT}`; c.fillText('ريال / لتر', 128, 930); });
    for (const s of [-1, 1]) pl(2.3, 8.6, new THREE.MeshBasicMaterial({map: face}), px + s * 1.205, GY + ph / 2, pz, s * Math.PI / 2);
    solid(px, pz, 2.5, 0.8); }
  // lamp poles around the edge (double heads), palms are added with the city palms (GAS_PALMS)
  for (const [x, z] of [[-30, 19], [-30, -2], [30, -2], [-30, -14.5]]) { cy(0.12, 8, '#adb5bd', x, GY + 4, z); bx(1.6, 0.12, 0.25, '#adb5bd', x + (x < 0 ? 0.7 : -0.7), GY + 8, z); bx(0.6, 0.1, 0.35, glow('#fff8e6'), x + (x < 0 ? 1.3 : -1.3), GY + 7.94, z); }
  // a waiting driver and a family going to the mosque / shop
  walker(person('shemagh', 'gsdrv', ISL[0] + 1.5, 14.3, Math.PI), [[-9.5, 14.6, 4, false, Math.PI], [-20, 15.2], [-25.6, 4.6, 5, false, Math.PI], [-20, 15.2]]);  // driver to the air machine and back
  // shoppers: a party (a man alone, a mother with a child, a father with his son…) walks in from the city along the road,
  // crosses the forecourt to the minimarket, goes in through the sliding doors, picks something from the fridges or the
  // shelves, pays at the till, comes out and walks off back towards the city; then a different party comes.
  const PARTIES = [['ghutra'], ['abaya', 'girl'], ['shemagh', 'boy'], ['suit'], ['abaya', 'boy'], ['taqiyah'], ['thobe', 'girl'], ['shemagh'], ['abaya', 'abaya'], ['ghutra', 'boy']];
  const ROUTES = [
    [[-12.5, -13.0], [-12.5, -20.3, 3, false, Math.PI], [-9, -20.9, 2.5, false, Math.PI]],                         // snacks aisle → fridges
    [[-6.2, -17.8], [-8.6, -20.4, 4, false, Math.PI]],                                                              // straight to the drinks
    [[-8.6, -13.2], [-8.6, -13.9, 3, false, Math.PI], [-6.2, -17.8], [-0.2, -19.2, 3, false, Math.PI]],              // offers, then the coffee
  ];
  let partyN = 0;
  const party = (t) => {
    const kinds = PARTIES[partyN % PARTIES.length], route = ROUTES[partyN % ROUTES.length], n = partyN++;
    const pts = [[46, 19.9], [25.6, 19.9], [25.6, -7.4], [-2, -9.5], [-5.5, -10.2], [-5.5, -13.4], ...route, [-6.2, -17.6], [-5.9, -14.6], [-3.2, -14.7, 4, false, Math.PI], [-5.5, -13.4], [-5.5, -10.2], [-2, -9.8], [26.2, -7.8], [26.2, 19.6], [46, 19.6]]; // a footpath along the front edge + east side, clear of the cars' lanes
    let left = kinds.length;
    kinds.forEach((k, i) => { const dx = i ? -0.5 : 0, dz = i ? 0.35 : 0;
      walker(person(k, 'gsp' + n + '_' + i, 46, 19.9, 0), pts.map(([x, z, ...r]) => [x + dx, z + dz, ...r]), k === 'girl' || k === 'boy' || kinds.length > 1 ? 0.95 : 1.15,
        {end: () => { if (--left === 0) setTimeout(() => party(), 2500 + Math.random() * 5000); }}); });
  };
  party(); setTimeout(party, 26000);
  walker(person('thobe', 'gsmos', -22, -10.4, Math.PI * 0.9), [[-12, -7.2, 2], [-21, -9.4], [-24.8, -11.7], [-24.8, -12.0, 9, true], [-24.8, -11.7], [-18, -8.2]]);     // to the mosque, inside, out again
  // night: warm light pools under the canopy, at the lamp poles and in front of the shops (the city's night mode fades them in)
  for (const x of [-13.5, -4.5, 4.5, 13.5]) for (const z of [-3, 4, 11]) LAMPS.push([GS.x + x, GS.z + z]);
  for (const [x, z] of [[-28.7, 19], [-28.7, -2], [28.7, -2], [-28.7, -14.5], [-7.5, -9.5], [8.7, -9.5], [22, -9.5], [-24.8, -9.8]]) LAMPS.push([GS.x + x, GS.z + z]);
  // every frame: cars, attendants, car wash; the pump screens redraw 4× a second
  let acc = 0;
  gasTick = (t, dt) => { moveCars(Math.min(dt, 0.1)); washTick(t); walkTick(t); cashTick(t); doorTick(Math.min(dt, 0.1)); acc += dt; if (acc < 0.25) return; acc = 0; for (const o of screens) if (o.dirty) { o.dirty = false; drawScreen(o); } };
}
// ---------- استاد شرحوت الدولي (Day 16 «ملعب مدينة شرحوت»): south of the city, past the ring road, same stadium as the episode ----------
// Real sizes: pitch 105 × 68 m with full FIFA markings (box 40.32 × 16.5, six-yard box, D, spots, 9.15 m circle, corner
// arcs + flags), goals 7.32 × 2.44 with nets, a linear drain around the pitch. Four stands of 22 stepped rows (0.8 m tread,
// 0.4 m rise) with seats in orange / blue sections, white top rows, yellow aisle stairs and fans in their seats; ad boards
// on the front wall. A cantilever roof on steel trusses at 24 m over every stand, four 45 m floodlight towers in the
// corners (light beams + a lit pitch at night), 7 goal-line cameras under the roof behind each goal, a scoreboard whose
// clock at 00:00, the players' tunnel «غرف التبديل», two dugouts with subs and coaches, grow-light rigs parked behind
// the east goal (they glow at night). Outside: the façade with 8 numbered gates, turnstiles, ticket booths, the big lit
// name «استاد شرحوت الدولي» on a lit signboard (+ an entrance board at the road), ad boards with شرحوت's TikTok / YouTube /
// Snapchat accounts, a plaza with lamps and palms, two car parks, and the approach road off the ring road.
// Before kick-off: شرحوت (orange) and the visitors (blue) lined up 4-3-3 with their keepers (green / yellow), the referee
// at the centre spot, the board at 0 - 0.
let stadTick = null, stadNight = null;
const STD_INFO = {seats: 0};
{
  const G = new THREE.Group(); G.position.set(STD.x, 0, STD.z); city.add(G);
  const B = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 16);
  const mat = (m) => typeof m === 'string' ? tm(m) : m;
  const bx = (w, h, d, m, x, y, z, par = G, ry = 0) => { const o = new THREE.Mesh(B, mat(m)); o.scale.set(w, h, d); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; par.add(o); return o; };
  const cy = (r, h, m, x, y, z, par = G, rx = 0, rz = 0) => { const o = new THREE.Mesh(CYL, mat(m)); o.scale.set(r, h, r); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; par.add(o); return o; };
  const pl = (w, h, map, x, y, z, ry = 0, par = G, tr = false) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), map.isMaterial ? map : new THREE.MeshBasicMaterial({map, transparent: tr, depthWrite: !tr})); o.position.set(x, y, z); o.rotation.y = ry; par.add(o); return o; };
  const flat = (w, d, m, x, y, z, par = G) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.receiveShadow = true; par.add(o); return o; };
  const glow = (c) => new THREE.MeshBasicMaterial({color: c});
  const word = (txt, col, bg, w = 1024, h = 256, font = `900 150px ${FONT}`) => canvasTex(w, h, (c) => { if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, h); } else c.clearRect(0, 0, w, h); c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = col; c.fillText(txt, w / 2, h / 2 + 6); });
  const ORANGE = '#f39a2b', BLUE = '#1f5fbf', NAVY = '#1f3b63', AR = (n) => n.toLocaleString('ar-SA');
  const PL = 105, PW = 68, HL = PL / 2, HW = PW / 2;
  const SIDE0 = 40, END0 = 60.5, ROWS = 22, TREAD = 0.8, RISE = 0.4, WALL = 1.6, DEPTH = ROWS * TREAD, TOPH = WALL + ROWS * RISE;
  const SIDE1 = SIDE0 + DEPTH, END1 = END0 + DEPTH, ROOFY = 24;
  const nightMats = []; // [material, emissive strength at night]
  const lit = (o, k) => { nightMats.push([o, k]); return o; };

  // ---- approach road off the ring road + the plaza ----
  { const road = bx(14, 0.2, 20, '#3a3d44', 0, 0.1, -80); road.castShadow = false;
    for (let z = -88; z < -71; z += 6) bx(0.18, 0.02, 3, glow('#f1f3f5'), 0, 0.205, z);
    for (const s of [-1, 1]) { bx(3, 0.24, 20, '#d9d3c7', s * 8.5, 0.12, -80); bx(0.3, 0.3, 20, '#bfb9ad', s * 7.1, 0.15, -80); } }
  const plazaTex = canvasTex(512, 512, (c) => { c.fillStyle = '#d8d3c8'; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2200; i++) { c.fillStyle = `rgba(0,0,0,${0.02 + random('sp' + i) * 0.04})`; c.fillRect(random('sx' + i) * 512, random('sy' + i) * 512, 2, 2); }
    c.strokeStyle = '#c2bcb0'; c.lineWidth = 3; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, 512); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(512, i * 64); c.stroke(); } }, true);
  plazaTex.repeat.set(22, 18);
  { const s = new THREE.Mesh(B, toon({map: plazaTex})); s.scale.set(180, 0.2, 144); s.position.set(0, 0.1, 0); s.receiveShadow = true; G.add(s); }
  for (const z of [-72, 72]) bx(180, 0.3, 0.3, '#bfb9ad', 0, 0.2, z);
  for (const x of [-90, 90]) bx(0.3, 0.3, 144, '#bfb9ad', x, 0.2, 0);

  // ---- car parks east and west: painted bays, cars ----
  const bayTex = canvasTex(512, 256, (c) => { c.fillStyle = '#45474c'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#f4f4f4'; for (let x = 0; x <= 512; x += 32) { c.fillRect(x, 0, 4, 100); c.fillRect(x, 156, 4, 100); } c.fillStyle = '#f5c343'; for (let x = 8; x < 512; x += 64) c.fillRect(x, 126, 34, 5); }, true);
  bayTex.wrapS = THREE.RepeatWrapping; bayTex.repeat.set(140 / 51.2 * 1, 1);
  const parked = [];
  for (const sx of [-1, 1]) {
    const lot = new THREE.Mesh(new THREE.PlaneGeometry(140, 26), toon({map: bayTex})); lot.rotation.set(-Math.PI / 2, 0, Math.PI / 2); lot.position.set(sx * 104, 0.21, 0); lot.receiveShadow = true; G.add(lot);
    bx(0.3, 0.3, 140, '#bfb9ad', sx * 117.2, 0.2, 0);
    for (let i = 0; i < 44; i++) { const row = i % 2, k = Math.floor(i / 2), z = -66 + k * 6.25 + row * 3.1;
      if (random('pk' + sx + i) < (PHONE ? 0.55 : 0.25)) continue;
      const car = carMesh(null, 'std' + sx + i); car.position.set(sx * (104 + (row ? 1 : -1) * 7.6), 0.21, z); car.rotation.y = row ? Math.PI : 0; G.add(car); parked.push(car); } }

  // ---- the bowl floor and the pitch: mown stripes, full markings ----
  flat(2 * END0, 2 * SIDE0, toon({color: '#3d8636'}), 0, 0.22, 0);
  const grassTex = canvasTex(2048, 1328, (c) => {
    const w = 2048, h = 1328, sx = w / (PL + 8), sz = h / (PW + 8), ox = 4 * sx, oz = 4 * sz;
    for (let i = 0; i < 18; i++) { c.fillStyle = i % 2 ? '#3f8f3a' : '#4a9c42'; c.fillRect(i * w / 18, 0, w / 18 + 1, h); }
    for (let i = 0; i < 22000; i++) { c.fillStyle = `rgba(${random('gq' + i) < 0.5 ? '20,60,20' : '120,190,90'},0.1)`; c.fillRect(random('gx' + i) * w, random('gy' + i) * h, 2, 3); }
    c.strokeStyle = 'rgba(255,255,255,0.95)'; c.fillStyle = '#fff'; c.lineWidth = 0.12 * sx;
    const R = (x, z, ww, hh) => c.strokeRect(ox + x * sx, oz + z * sz, ww * sx, hh * sz);
    const dot = (x, z) => { c.beginPath(); c.arc(ox + x * sx, oz + z * sz, 0.22 * sx, 0, 7); c.fill(); };
    R(0, 0, PL, PW); c.beginPath(); c.moveTo(ox + HL * sx, oz); c.lineTo(ox + HL * sx, oz + PW * sz); c.stroke();
    c.beginPath(); c.ellipse(ox + HL * sx, oz + HW * sz, 9.15 * sx, 9.15 * sz, 0, 0, 7); c.stroke(); dot(HL, HW);
    for (const e of [0, 1]) {
      R(e ? PL - 16.5 : 0, HW - 20.16, 16.5, 40.32); R(e ? PL - 5.5 : 0, HW - 9.16, 5.5, 18.32);
      const px = e ? PL - 11 : 11; dot(px, HW);
      c.beginPath(); c.ellipse(ox + px * sx, oz + HW * sz, 9.15 * sx, 9.15 * sz, 0, e ? Math.PI - 0.927 : -0.927, e ? Math.PI + 0.927 : 0.927); c.stroke();
    }
    for (const [x, z, a] of [[0, 0, 0], [PL, 0, Math.PI / 2], [PL, PW, Math.PI], [0, PW, -Math.PI / 2]]) { c.beginPath(); c.ellipse(ox + x * sx, oz + z * sz, sx, sz, 0, a, a + Math.PI / 2); c.stroke(); }
    // technical areas in front of the dugouts (north side), dashed
    c.setLineDash([0.5 * sx, 0.4 * sx]); for (const x of [HL - 22, HL + 10]) c.strokeRect(ox + x * sx, oz - 3.6 * sz, 12 * sx, 3.2 * sz); c.setLineDash([]);
  });
  const grassM = toon({map: grassTex, emissive: '#ffffff', emissiveMap: grassTex, emissiveIntensity: 0});
  lit(grassM, 0.55);
  flat(PL + 8, PW + 8, grassM, 0, 0.24, 0);
  // linear drain (slot channel) all round the pitch: the rain water runs off the grass into it and out to the storm drain
  const grate = canvasTex(64, 16, (c) => { c.fillStyle = '#5c6066'; c.fillRect(0, 0, 64, 16); c.fillStyle = '#1d1f22'; for (let x = 2; x < 64; x += 6) c.fillRect(x, 3, 3, 10); }, true);
  for (const [w, d, x, z] of [[PL + 9, 0.3, 0, -(HW + 4.6)], [PL + 9, 0.3, 0, HW + 4.6], [0.3, PW + 9, -(HL + 4.6), 0], [0.3, PW + 9, HL + 4.6, 0]]) {
    const t = grate.clone(); t.needsUpdate = true; t.repeat.set(Math.max(w, d) / 1.2, 1); const m = flat(Math.max(w, d), 0.3, toon({map: t}), x, 0.245, z); if (d > w) m.rotation.z = Math.PI / 2; }
  // goals: posts + crossbar (12 cm), net box (back, sides, roof), stanchions
  const netTex = canvasTex(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2; for (let i = 0; i <= 128; i += 12) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(128, i); c.stroke(); } }, true);
  netTex.repeat.set(10, 3);
  const netM = new THREE.MeshBasicMaterial({map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false});
  const postM = toon({color: '#ffffff'});
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * HL, 0.24, 0); g.rotation.y = s > 0 ? 0 : Math.PI; G.add(g);
    for (const z of [-3.72, 3.72]) cy(0.06, 2.5, postM, 0, 1.25, z, g);
    cy(0.06, 7.56, postM, 0, 2.5, 0, g, Math.PI / 2);
    for (const z of [-3.72, 3.72]) { cy(0.025, 2.3, '#dee2e6', 1.9, 1.15, z, g); const t = cy(0.025, 1.9, '#dee2e6', 0.95, 2.48, z, g, 0, Math.PI / 2); t.rotation.z = Math.PI / 2 + 0.1; }
    const back = pl(7.44, 2.3, netM, 1.95, 1.17, 0, Math.PI / 2, g); back.rotation.z = -0.08;
    for (const z of [-3.72, 3.72]) pl(1.95, 2.45, netM, 0.98, 1.22, z, 0, g);
    const top = pl(1.95, 7.44, netM, 0.98, 2.46, 0, 0, g); top.rotation.set(-Math.PI / 2, 0, 0);
  }
  // corner flags
  for (const [x, z] of [[-HL, -HW], [HL, -HW], [-HL, HW], [HL, HW]]) { cy(0.025, 1.5, '#f8f9fa', x, 0.99, z); const f = pl(0.4, 0.3, word('', '#fff', ORANGE, 64, 48), x + 0.2, 1.55, z, 0, G); f.material.side = THREE.DoubleSide; }

  // ---- the four stands: stepped concrete, ad boards, aisles, back façade ----
  const concrete = toon({color: '#c9c4ba'}), concreteDk = toon({color: '#9d988f'});
  lit(concrete, 0.18);
  const profile = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, WALL);
    for (let r = 0; r < ROWS; r++) { s.lineTo(r * TREAD, WALL + r * RISE); s.lineTo((r + 1) * TREAD, WALL + r * RISE); }
    s.lineTo(DEPTH, WALL + (ROWS - 1) * RISE + 1.2); s.lineTo(DEPTH + 0.4, WALL + (ROWS - 1) * RISE + 1.2); s.lineTo(DEPTH + 0.4, 0); s.closePath(); return s; };
  const ADS = [['تيك توك', '@shar7oot', '#111111', '#ffffff', '#25f4ee', '#fe2c55'], ['يوتيوب', '@شرحوت', '#ff0000', '#ffffff', '#ffffff', '#cc0000'], ['سناب', '@shar7oot', '#fffc00', '#111111', '#111111', '#e6e300']]; // شرحوت's accounts: TikTok, YouTube, Snapchat
  const adTex = canvasTex(2048, 128, (c) => { for (let i = 0; i < 6; i++) { const [name, handle, bg, fg, a1, a2] = ADS[i % 3], x0 = i * 2048 / 6, w = 2048 / 6;
    c.fillStyle = bg; c.fillRect(x0, 0, w, 128); c.fillStyle = a1; c.fillRect(x0, 0, w, 7); c.fillStyle = a2; c.fillRect(x0, 121, w, 7);
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.font = `900 46px ${FONT}`; c.fillText(name, x0 + w / 2, 40); c.direction = 'ltr'; c.font = `800 40px ${FONT}`; c.fillText(handle, x0 + w / 2, 92); } }, true);
  const adM = toon({map: adTex, emissive: '#ffffff', emissiveMap: adTex, emissiveIntensity: 0}); lit(adM, 0.9);
  const facTex = canvasTex(1024, 256, (c) => { c.fillStyle = '#e9e4da'; c.fillRect(0, 0, 1024, 256); c.fillStyle = '#d6cfc2'; for (let x = 0; x < 1024; x += 48) c.fillRect(x, 0, 5, 256); c.fillStyle = 'rgba(40,50,60,0.35)'; for (let x = 18; x < 1024; x += 96) c.fillRect(x, 40, 34, 60); c.fillStyle = ORANGE; c.fillRect(0, 210, 1024, 18); c.fillStyle = BLUE; c.fillRect(0, 230, 1024, 8); }, true);
  const cladTex = canvasTex(256, 512, (c) => { c.fillStyle = '#b8c0c7'; c.fillRect(0, 0, 256, 512); for (let y = 0; y < 512; y += 24) { c.fillStyle = '#9aa3ab'; c.fillRect(0, y, 256, 8); c.fillStyle = '#d0d6db'; c.fillRect(0, y + 8, 256, 3); } c.fillStyle = '#8a939b'; c.fillRect(0, 0, 6, 512); }, true);
  // night: warm uplight wash on the outer façades (a row of light cones from the ground)
  const washT = canvasTex(512, 256, (c) => { c.clearRect(0, 0, 512, 256); for (let i = 0; i < 8; i++) { const x = 32 + i * 64, gr = c.createRadialGradient(x, 256, 0, x, 256, 230); gr.addColorStop(0, 'rgba(255,214,150,0.95)'); gr.addColorStop(0.35, 'rgba(255,200,130,0.45)'); gr.addColorStop(1, 'rgba(255,190,120,0)'); c.fillStyle = gr; c.fillRect(x - 64, 0, 128, 256); } }, true);
  washT.repeat.set(6, 1);
  const washM = new THREE.MeshBasicMaterial({map: washT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending});
  const washes = [];
  const seatSlots = [];
  const stand = (cx, cz, len, rot, side) => {
    const g = new THREE.Group(); g.position.set(cx, 0.2, cz); g.rotation.y = rot; G.add(g);
    const geo = new THREE.ExtrudeGeometry(profile(), {depth: len, bevelEnabled: false}); geo.translate(0, 0, -len / 2); geo.rotateY(-Math.PI / 2);
    const m = new THREE.Mesh(geo, [concrete, concreteDk]); m.castShadow = m.receiveShadow = true; g.add(m);
    const t = adM.map.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(len / 60)), 1);
    const am = adM.clone(); am.map = t; am.emissiveMap = t; lit(am, 0.9);
    pl(len, WALL - 0.35, am, 0, (WALL - 0.35) / 2 + 0.15, -0.03, Math.PI, g);
    for (let x = -len / 2 + 6; x < len / 2; x += 12) for (let r = 0; r < ROWS; r++) bx(1.1, 0.03, TREAD, '#f2c94c', x, WALL + r * RISE + 0.015, r * TREAD + TREAD / 2, g); // yellow aisle steps
    const ft = facTex.clone(); ft.needsUpdate = true; ft.repeat.set(Math.round(len / 24), 1);
    pl(len, TOPH + 1.2, toon({map: ft}), 0, (TOPH + 1.2) / 2, DEPTH + 0.42, 0, g);
    bx(len, 1.1, 0.12, '#adb5bd', 0, WALL + (ROWS - 1) * RISE + 1.75, DEPTH + 0.2, g); // rear rail
    { const ct = cladTex.clone(); ct.needsUpdate = true; ct.repeat.set(Math.round(len / 6), 1); const hh = ROOFY + 0.3 - (TOPH + 1.2); pl(len, hh, toon({map: ct, side: THREE.DoubleSide}), 0, TOPH + 1.2 + hh / 2, DEPTH + 0.44, 0, g); } // back cladding up to the roof (closes the bowl)
    bx(len, 0.08, 0.06, '#dee2e6', 0, WALL + 1.05, 0.02, g); // front rail
    { const w = pl(len, TOPH + 1.2, washM, 0, (TOPH + 1.2) / 2, DEPTH + 0.5, 0, g); w.visible = false; w.userData.noBake = true; w.renderOrder = 2; washes.push(w); } // façade uplights at night
    for (let r = 0; r < ROWS; r++) for (let x = -len / 2 + 0.6; x < len / 2 - 0.4; x += 0.5) {
      if (Math.abs(((x + len / 2) % 12) - 6) < 0.75) continue;
      const p = new THREE.Vector3(x, WALL + r * RISE + 0.2, r * TREAD + 0.3).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot).add(new THREE.Vector3(cx, 0, cz));
      seatSlots.push([p, rot, r, side, x]);
    }
    return g;
  };
  stand(0, SIDE0, 121, 0, 0); stand(0, -SIDE0, 121, Math.PI, 1); stand(END0, 0, 82, Math.PI / 2, 2); stand(-END0, 0, 82, -Math.PI / 2, 3);
  // corner infills: concrete wedges behind the open corners so the bowl reads closed from outside
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(DEPTH, 6, DEPTH, '#d6cfc2', x * (END0 + DEPTH / 2), 3.2, z * (SIDE0 + DEPTH / 2));
  // seats: one instanced mesh per stand (seat + backrest), fans in ~70% of them (fewer on phones)
  const seatG = (() => { const a = new THREE.BoxGeometry(0.44, 0.08, 0.4).translate(0, 0.42, 0.04).toNonIndexed(), b = new THREE.BoxGeometry(0.44, 0.38, 0.05).translate(0, 0.62, 0.24).toNonIndexed();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...a.attributes.position.array, ...b.attributes.position.array]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([...a.attributes.normal.array, ...b.attributes.normal.array]), 3)); return g; })();
  // ---- the crowd: real proportions, seated with thighs + shins, Saudi fans in thobes with ghutra / red shemagh + black
  // egal, home fans in orange شرحوت shirts, the away end (east stand, north half) in blue الصقور shirts, some standing,
  // some with arms up cheering (they sway), empty seats thicker in the top rows. All instanced, one mesh per part per stand.
  const seatM = toon({color: '#ffffff'}); lit(seatM, 0.12);
  const SEATC = ['#f39a2b', '#1f5fbf', '#f8f9fa'].map((c) => new THREE.Color(c));
  const mergeG = (list) => { const pos = [], nor = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; };
  const torsoG = (y) => new THREE.CylinderGeometry(0.19, 0.155, 0.5, 6).scale(1, 1, 0.68).translate(0, y, 0.07);
  const armG = (x, y, z, rz, rx = 0) => new THREE.BoxGeometry(0.085, 0.42, 0.1).rotateX(rx).rotateZ(rz).translate(x, y, z);
  const upperSit = mergeG([torsoG(0.86), armG(-0.225, 0.8, 0.0, 0.08, -0.35), armG(0.225, 0.8, 0.0, -0.08, -0.35)]);
  const upperCheer = mergeG([torsoG(0.86), armG(-0.25, 1.28, 0.05, -0.32), armG(0.25, 1.28, 0.05, 0.32)]);
  const legsSit = mergeG([new THREE.BoxGeometry(0.34, 0.15, 0.44).translate(0, 0.53, -0.1), new THREE.BoxGeometry(0.3, 0.46, 0.13).translate(0, 0.28, -0.3), new THREE.BoxGeometry(0.3, 0.07, 0.22).translate(0, 0.04, -0.36)]);
  const legsStand = mergeG([new THREE.BoxGeometry(0.32, 0.82, 0.15).translate(0, 0.42, -0.12), new THREE.BoxGeometry(0.3, 0.07, 0.24).translate(0, 0.04, -0.17)]);
  const headG = new THREE.IcosahedronGeometry(0.108, 0).scale(0.95, 1.08, 1).translate(0, 1.25, 0.03);
  const ghutraG = mergeG([new THREE.SphereGeometry(0.124, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.27, 0.035), new THREE.CylinderGeometry(0.124, 0.2, 0.3, 7, 1, true).translate(0, 1.13, 0.07)]);
  const egalG = new THREE.TorusGeometry(0.112, 0.017, 3, 8).rotateX(Math.PI / 2).translate(0, 1.32, 0.035);
  const fanM = toon({color: '#ffffff', side: THREE.DoubleSide}), egalM = tm('#141414'); lit(fanM, 0.12);
  const C = (h) => new THREE.Color(h);
  const SKIN = ['#d9a77a', '#c68e5f', '#e2b48c', '#b07a4f', '#8d5a3b', '#edc39c'].map(C);
  const CASUAL = ['#1d1d1f', '#495057', '#2b3a55', '#6c757d', '#f1f3f5', '#7a4b2a', '#2f9e44'].map(C), PANTS = ['#2b3a55', '#1d1d1f', '#3d4652', '#5c4a3a'].map(C);
  const WHITE = C('#f8f9fa'), ORG = C('#f39a2b'), BLU = C('#1971c2'), RED = C('#d62828'), SHM = C('#f1f3f5');
  const FILLB = PHONE ? 0.5 : 0.88, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), SC = new THREE.Vector3(), BACK = new THREE.Vector3();
  const cheerers = [];
  for (let side = 0; side < 4; side++) {
    const slots = seatSlots.filter((s) => s[3] === side);
    const fans = slots.filter(([, , r], i) => random('fan' + side + '_' + i) < FILLB - (r > 17 ? (r - 17) * 0.06 : 0));
    const S = new THREE.InstancedMesh(seatG, seatM, slots.length);
    slots.forEach(([p, rot, r, sd, x], i) => { Q.setFromAxisAngle(Y, rot); M4.compose(p, Q, SC.set(1, 1, 1)); S.setMatrixAt(i, M4); S.setColorAt(i, SEATC[r > 15 ? 2 : (Math.floor((x + 60) / 12) + sd) % 2]); });
    const looks = fans.map(([p, rot, r, sd, x], i) => { const R = (k) => random(k + side + '_' + i);
      const away = side === 2 && x < -4; // the visitors' end
      const thobe = R('look') < (away ? 0.3 : 0.42), jersey = !thobe && R('jer') < (away ? 0.85 : 0.6);
      const top = thobe ? WHITE : jersey ? (away ? BLU : ORG) : CASUAL[Math.floor(R('cas') * CASUAL.length)];
      const legs = thobe ? WHITE : PANTS[Math.floor(R('pan') * PANTS.length)];
      const head = thobe ? (R('gh') < 0.88 ? (R('red') < 0.45 ? RED : SHM) : null) : null;
      const stand = R('st') < (away || r < 3 ? 0.3 : 0.07), cheer = R('ch') < (away ? 0.25 : 0.12);
      return {p, rot, top, legs, head, stand, cheer, sc: 0.93 + R('sc') * 0.14, yaw: (R('yw') - 0.5) * 0.35, skin: SKIN[Math.floor(R('sk') * SKIN.length)]}; });
    const n = (f) => looks.filter(f).length;
    const mk = (g, m, cnt) => { const im = new THREE.InstancedMesh(g, m, Math.max(1, cnt)); im.count = cnt; im.castShadow = false; im.receiveShadow = true; G.add(im); return im; };
    const UP = mk(upperSit, fanM, n((l) => !l.cheer)), UC = mk(upperCheer, fanM, n((l) => l.cheer)), LS = mk(legsSit, fanM, n((l) => !l.stand)), LT = mk(legsStand, fanM, n((l) => l.stand));
    const HD = mk(headG, fanM, looks.length), GH = mk(ghutraG, fanM, n((l) => l.head)), EG = mk(egalG, egalM, n((l) => l.head));
    const k = {UP: 0, UC: 0, LS: 0, LT: 0, GH: 0, EG: 0};
    looks.forEach((l, i) => {
      Q.setFromAxisAngle(Y, l.rot + l.yaw); SC.set(l.sc, l.sc, l.sc);
      V.copy(l.p); M4.compose(V, Q, SC);
      if (l.stand) { LT.setMatrixAt(k.LT, M4); LT.setColorAt(k.LT++, l.legs); V.y += 0.37 * l.sc; V.add(BACK.set(0, 0, -0.1).applyAxisAngle(Y, l.rot)); M4.compose(V, Q, SC); }
      else { LS.setMatrixAt(k.LS, M4); LS.setColorAt(k.LS++, l.legs); }
      if (l.cheer) { UC.setMatrixAt(k.UC, M4); UC.setColorAt(k.UC, l.top); cheerers.push({im: UC, i: k.UC++, pos: V.clone(), q: Q.clone(), sc: l.sc, ph: random('cp' + side + '_' + i) * 6.28}); }
      else { UP.setMatrixAt(k.UP, M4); UP.setColorAt(k.UP++, l.top); }
      HD.setMatrixAt(i, M4); HD.setColorAt(i, l.skin);
      if (l.head) { GH.setMatrixAt(k.GH, M4); GH.setColorAt(k.GH++, l.head); EG.setMatrixAt(k.EG++, M4); }
    });
    S.castShadow = false; S.receiveShadow = true; G.add(S); S.computeBoundingSphere();
    for (const im of [UP, UC, LS, LT, HD, GH, EG]) { im.boundingSphere = S.boundingSphere.clone(); im.boundingSphere.radius += 3; }
    STD_INFO.seats += slots.length;
  }

  // ---- roof: membrane on steel trusses, columns behind the stands, orange fascia with a light strip ----
  const membrane = toon({color: '#f4f4f2', side: THREE.DoubleSide}), steel = new THREE.MeshPhongMaterial({color: '#9aa2aa', shininess: 80, specular: '#dee2e6'});
  const stripM = new THREE.MeshBasicMaterial({color: '#6c757d'});
  const outStripM = new THREE.MeshBasicMaterial({color: '#868e96', toneMapped: false});
  const roof = (cx, cz, len, rot) => {
    const g = new THREE.Group(); g.position.set(cx, 0.2, cz); g.rotation.y = rot; G.add(g); const D = DEPTH + 4.5;
    const s = bx(len, 0.5, D, membrane, 0, ROOFY, D / 2 - 2.5, g); s.rotation.x = -0.04;
    for (let x = -len / 2 + 4; x <= len / 2 - 4; x += 10) {
      const t = bx(0.35, 2.2, D, steel, x, ROOFY + 1.4, D / 2 - 2.5, g); t.rotation.x = -0.04;
      cy(0.45, ROOFY + 3, steel, x, (ROOFY + 3) / 2, DEPTH + 1.8, g);
      const tie = bx(0.15, 0.15, 9, steel, x, ROOFY + 3.4, DEPTH - 2.5, g); tie.rotation.x = 0.36;
    }
    bx(len, 1.4, 0.5, ORANGE, 0, ROOFY - 0.4, -2.6, g);
    const st = bx(len, 0.12, 0.3, stripM, 0, ROOFY - 1.15, -2.3, g); st.castShadow = false;
    const os = bx(len, 0.3, 0.12, outStripM, 0, ROOFY - 0.15, D - 2.45, g); os.castShadow = false; os.userData.noBake = true; // LED strip on the outer roof edge
  };
  roof(0, SIDE0, 121, 0); roof(0, -SIDE0, 121, Math.PI); roof(END0, 0, 82, Math.PI / 2); roof(-END0, 0, 82, -Math.PI / 2);
  // cooling: grilles in the riser under the seats (cold air comes out at the fans' feet), shown on the north stand
  { const ventT = canvasTex(64, 16, (c) => { c.fillStyle = '#6f7880'; c.fillRect(0, 0, 64, 16); c.fillStyle = '#2b2f33'; for (let x = 3; x < 64; x += 5) c.fillRect(x, 3, 2, 10); }, true);
    ventT.repeat.set(30, 1); const vm = toon({map: ventT});
    for (let r = 1; r < ROWS; r++) { const m = pl(119, 0.1, vm, 0, 0.2 + WALL + (r - 1) * RISE + 0.2, -SIDE0 - r * TREAD + 0.02, 0, G); m.castShadow = false; } }

  // ---- floodlight towers (45 m) in the four open corners: lamp banks aimed at the centre; at night real spotlights light the bowl ----
  const lampOff = toon({color: '#dfe4e8'}), lampOn = new THREE.MeshBasicMaterial({color: '#fffbe8'});
  const lampMeshes = [], floods = [], halos = [], glares = [];
  const LENS_G = new THREE.PlaneGeometry(0.88, 0.78), lensMat = new THREE.MeshBasicMaterial({color: '#cfd4d8', toneMapped: false});
  const glareT = canvasTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,250,1)'); gr.addColorStop(0.3, 'rgba(255,246,220,0.55)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
  const glareM = new THREE.SpriteMaterial({map: glareT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending});
  const haloT = canvasTex(128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,235,1)'); gr.addColorStop(0.18, 'rgba(255,240,200,0.75)'); gr.addColorStop(0.5, 'rgba(255,225,170,0.18)'); gr.addColorStop(1, 'rgba(255,220,160,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); });
  const haloM = new THREE.SpriteMaterial({map: haloT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending});
  const hazeM = new THREE.SpriteMaterial({map: haloT, color: '#ffe9c4', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending});
  const haze = new THREE.Sprite(hazeM); haze.scale.set(230, 150, 1); haze.position.set(0, 30, 0); haze.visible = false; haze.userData.noBake = true; G.add(haze); // the glow over a lit stadium at night
  for (const [x, z] of [[-74, -56], [74, -56], [-74, 56], [74, 56]]) {
    const g = new THREE.Group(); g.position.set(x, 0.2, z); G.add(g);
    cy(0.7, 2, '#adb5bd', 0, 1, 0, g); const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.3, 45, 14), steel); mast.position.y = 22.5; mast.castShadow = true; g.add(mast);
    for (let y = 6; y < 44; y += 6) { const ld = bx(0.08, 6, 0.08, '#6c757d', 0.75 - y * 0.008, y, 0, g); ld.castShadow = false; } // service ladder
    const head = new THREE.Group(); head.position.set(0, 46, 0); g.add(head); head.lookAt(new THREE.Vector3(STD.x, 0, STD.z)); head.rotateX(0.35);
    // lamp bank: steel frame with 5 rails of 8 LED floodlights (housing + yoke + lens), catwalk under it
    bx(10.6, 7.4, 0.3, '#5c636a', 0, 0, -0.45, head); for (let j = 0; j < 5; j++) bx(10.4, 0.16, 0.3, '#adb5bd', 0, -2.9 + j * 1.45 - 0.55, -0.15, head);
    for (const xx of [-5.2, 5.2]) bx(0.2, 7.6, 0.3, '#adb5bd', xx, 0, -0.15, head);
    bx(11, 0.2, 1.8, '#6c757d', 0, -4.0, 0.5, head); bx(11, 0.7, 0.05, '#adb5bd', 0, -3.6, 1.4, head); // catwalk + rail
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const lx = -4.55 + i * 1.3, ly = -2.9 + j * 1.45;
      const hs = bx(1.05, 0.95, 0.42, '#3d4247', lx, ly, 0.12, head); hs.castShadow = false; hs.rotation.x = (j - 2) * 0.05; hs.rotation.y = (i - 3.5) * -0.03;
      const lens = new THREE.Mesh(LENS_G, lensMat); lens.position.set(lx, ly, 0.34); lens.rotation.copy(hs.rotation); lens.userData.noBake = true; head.add(lens);
      if (!PHONE) { const gl = new THREE.Sprite(glareM); gl.scale.set(2.6, 2.6, 1); gl.position.set(lx, ly, 0.9); gl.visible = false; gl.userData.noBake = true; head.add(gl); glares.push(gl); } }
    // real light: a spotlight per mast aimed at the centre spot (on at night), plus a soft halo round the lamp bank
    if (!PHONE || x * z > 0) { const sp = new THREE.SpotLight('#fff3dc', 0, 230, 0.62, 0.55, 0); sp.position.set(STD.x + x, 46, STD.z + z); sp.target.position.set(STD.x, 0, STD.z); sp.visible = false; scene.add(sp, sp.target); floods.push(sp); }
    const halo = new THREE.Sprite(haloM); halo.scale.set(26, 26, 1); halo.position.set(x, 46.3, z); halo.visible = false; halo.userData.noBake = true; G.add(halo); halos.push(halo);
  }

  // ---- goal-line technology: 7 cameras under the roof behind each goal, aimed at the goal mouth ----
  const camM = toon({color: '#2b2d33'}), lensM = toon({color: '#0b0c0e'}), recM = new THREE.MeshBasicMaterial({color: '#ff1744'});
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const p = i < 3 ? new THREE.Vector3(s * (END0 - 2.2), ROOFY - 1.3, (i - 1) * 11) : new THREE.Vector3(s * (i < 5 ? HL - 12 : HL + 3), ROOFY - 1.3, (i % 2 ? 1 : -1) * (SIDE0 - 2.2)); // under the front edge of the end roof (3) and the side roofs (4)
    const g = new THREE.Group(); g.position.copy(p); G.add(g); g.lookAt(new THREE.Vector3(STD.x + s * HL, 0.3, STD.z));
    bx(0.6, 0.45, 1.0, camM, 0, 0, 0, g); cy(0.16, 0.3, lensM, 0, 0, 0.62, g, Math.PI / 2); const r = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), recM); r.position.set(0.22, 0.25, 0.3); g.add(r);
    bx(0.08, 1.2, 0.08, '#6c757d', 0, 0.8, 0, g);
  }

  // ---- scoreboard under the west roof: the clock runs ----
  const scoreC = document.createElement('canvas'); scoreC.width = 1024; scoreC.height = 420;
  const scoreT = new THREE.CanvasTexture(scoreC); scoreT.colorSpace = THREE.SRGBColorSpace;
  const crestS = new Image(), crestF = new Image(); crestS.src = './img/club-sharhoot.png'; crestF.src = './img/club-suqoor.png'; // نادي شرحوت (العنز) / نادي الصقور
  const drawScore = (sec) => { const c = scoreC.getContext('2d'), w = 1024, h = 420;
    c.fillStyle = '#05080d'; c.fillRect(0, 0, w, h); c.strokeStyle = ORANGE; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = '#fff'; if (crestS.complete && crestS.naturalWidth) c.drawImage(crestS, w * 0.8 - 100, 14, 200, 200); if (crestF.complete && crestF.naturalWidth) c.drawImage(crestF, w * 0.2 - 100, 14, 200, 200);
    c.font = `900 46px ${FONT}`; c.fillText('شرحوت', w * 0.8, 252); c.fillText('الصقور', w * 0.2, 252);
    c.fillStyle = ORANGE; c.fillRect(w * 0.68, 290, w * 0.24, 10); c.fillStyle = '#4dabf7'; c.fillRect(w * 0.08, 290, w * 0.24, 10);
    c.direction = 'ltr'; c.fillStyle = '#ffd84d'; c.font = `900 170px ${FONT}`; c.fillText('0 - 0', w / 2, 150);
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60); c.fillStyle = '#7cff9b'; c.font = '900 84px Arial, sans-serif'; c.fillText(`${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`, w / 2, 330);
    scoreT.needsUpdate = true; };
  drawScore(0); crestS.onload = crestF.onload = () => drawScore(0);
  { const g = new THREE.Group(); g.position.set(-END0 - 1.2, ROOFY - 6, 0); G.add(g);
    bx(1.0, 9.6, 23, '#1d1d1f', 0, 0, 0, g); pl(22.2, 9.1, new THREE.MeshBasicMaterial({map: scoreT, toneMapped: false}), 0.52, 0, 0, Math.PI / 2, g);
    for (const z of [-8, 8]) bx(0.15, 7, 0.15, steel, 0, 8, z, g); }
  pl(9, 3.7, word('استاد شرحوت الدولي', '#fff', '#1f3b63', 1024, 420, `900 110px ${FONT}`), END0 + 1.0, ROOFY - 6, 0, -Math.PI / 2, G); // matching panel on the east end

  // ---- players' tunnel «غرف التبديل» + two dugouts with subs and coaches (north side, in front of the main stand) ----
  { const g = new THREE.Group(); g.position.set(0, 0.2, -SIDE0 + 0.3); g.rotation.y = Math.PI; G.add(g);
    bx(7, 3.2, 3, '#2b2d33', 0, 1.6, -1.2, g); bx(5, 2.6, 0.2, '#0b0d10', 0, 1.3, -2.75, g);
    const t = pl(5, 0.9, word('غرف التبديل', '#fff', ORANGE, 1024, 180, `900 120px ${FONT}`), 0, 3.05, -2.72, Math.PI, g);
    bx(7.4, 0.22, 0.4, ORANGE, 0, 3.72, -2.75, g); }
  const tubeM = new THREE.MeshPhongMaterial({color: '#cfe8f5', shininess: 120, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false});
  const seatedP = (kind, seed, x, z, ry, y, par) => { const p = PEOPLE(kind, seed); animatePerson(p, 0, false); sitDown(p, 0.65); p.g.position.set(x, y + 0.67 - p.g.scale.y * (p.legs[0]?.position.y ?? 0.84), z); p.g.rotation.y = ry; par.add(p.g); return p; };
  for (const [sx, team] of [[-1, 'pro1'], [1, 'pro2']]) {
    const g = new THREE.Group(); g.position.set(sx * 12, 0.24, -(HW + 3.4)); G.add(g);
    bx(9, 0.15, 1.8, '#9aa2aa', 0, 0.08, 0, g);
    for (let k = 0; k < 10; k++) bx(0.5, 0.5, 0.5, team === 'pro1' ? ORANGE : BLUE, -4.2 + k * 0.93, 0.4, -0.35, g);
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 9, 24, 1, true, Math.PI / 2, Math.PI), tubeM); shell.rotation.z = Math.PI / 2; shell.position.set(0, 0.15, 0); shell.userData.noBake = true; g.add(shell);
    for (let k = 0; k < 6; k++) seatedP(team, 'sub' + sx + k, -3.7 + k * 1.4, -0.35, 0, 0.0, g);
    const coach = PEOPLE('suit', 'coach' + sx); animatePerson(coach, 0, false); coach.g.position.set(sx * -6.2, 0, 2.4); coach.g.rotation.y = 0; coach.arms[0].rotation.x = -0.4; g.add(coach.g);
  }

  // ---- grow-light rigs parked behind the east goal: the roof shades the grass, so at night these roll over it ----
  const rigLamp = toon({color: '#fff4d6', emissive: '#ffd08a', emissiveIntensity: 0}); lit(rigLamp, 2.2);
  const rigY = '#f5c343';
  for (const z of [-15, 15]) {
    const g = new THREE.Group(); g.position.set(HL + 5, 0.24, z); g.rotation.y = Math.PI / 2; G.add(g); const Lr = 18, Wr = 4.6;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cy(0.08, 3.2, rigY, sx * (Lr / 2 - 0.3), 1.8, sz * Wr / 2, g); cy(0.35, 0.22, '#1d1d1f', sx * (Lr / 2 - 0.3), 0.35, sz * Wr / 2, g, Math.PI / 2); }
    for (const sz of [-1, 1]) bx(Lr, 0.2, 0.2, rigY, 0, 3.4, sz * Wr / 2, g);
    for (let k = 0; k < 9; k++) { bx(0.15, 0.2, Wr, rigY, -Lr / 2 + 1 + k * 2, 3.4, 0, g); for (const zz of [-1.1, 1.1]) bx(1.2, 0.22, 0.7, rigLamp, -Lr / 2 + 1 + k * 2, 3.17, zz, g); }
    bx(1.2, 1.0, 0.9, '#495057', Lr / 2 - 1.2, 0.8, 0, g); // generator / control box
  }

  // ---- outside: façade gates (north, facing the city), turnstiles, ticket booths, the name, flags ----
  const GATEX = [-48, -34, -20, -6, 6, 20, 34, 48];
  GATEX.forEach((x, i) => {
    const g = new THREE.Group(); g.position.set(x, 0.2, -SIDE1 - 0.45); g.rotation.y = Math.PI; G.add(g);
    bx(5.4, 4.4, 0.3, '#2b2d33', 0, 2.2, 0.05, g); bx(5.2, 0.5, 0.2, '#aab2ba', 0, 4.15, 0.12, g); // open roller shutter (rolled up)
    const n = pl(2.4, 1.1, word(`بوابة ${AR(i + 1)}`, '#fff', BLUE, 512, 236, `900 110px ${FONT}`), 0, 5.1, 0.25, 0, g);
    for (let k = -2; k <= 2; k++) { if (!k) continue; bx(0.12, 1.0, 1.1, '#adb5bd', k * 1.0, 0.5, 1.6, g); cy(0.03, 0.8, '#ced4da', k * 1.0 + 0.3, 0.95, 1.6, g, 0, Math.PI / 2); } // turnstiles
  });
  for (const x of [-27, 27]) { // ticket booths
    const g = new THREE.Group(); g.position.set(x, 0.2, -SIDE1 - 9); G.add(g);
    bx(4, 2.8, 2.4, '#f8f9fa', 0, 1.4, 0, g); bx(4.4, 0.25, 2.8, ORANGE, 0, 2.92, 0, g); bx(3.2, 1.0, 0.05, toon({color: '#9fc6de'}), 0, 1.7, -1.22, g);
    pl(3.4, 0.7, word('التذاكر 🎟️', '#fff', NAVY, 512, 104, `900 64px ${FONT}`), 0, 3.4, -1.25, Math.PI, g); }
  // the name on a big lit signboard over the gates: steel frame, white face, orange band, Arabic + English
  const nameT = canvasTex(2048, 420, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 2048, 420); c.fillStyle = ORANGE; c.fillRect(0, 360, 2048, 60); c.fillStyle = BLUE; c.fillRect(0, 348, 2048, 12);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = '#2A2D34'; c.font = `900 178px ${FONT}`; c.fillText('استاد شرحوت الدولي', 1024, 150);
    c.direction = 'ltr'; c.fillStyle = '#495057'; c.font = '800 62px Arial, sans-serif'; c.fillText('SHARHOOT INTERNATIONAL STADIUM', 1024, 290); });
  const nameM = toon({map: nameT, emissive: '#ffffff', emissiveMap: nameT, emissiveIntensity: 0}); lit(nameM, 1.0);
  { const g = new THREE.Group(); g.position.set(0, 0.2, -SIDE1 - 3.4); G.add(g); const W = 48, H = 9.8, Y = TOPH + 5.6; // in front of the roof columns
    bx(W + 0.8, H + 0.8, 0.5, '#343a40', 0, Y, 0.2, g); // frame
    pl(W, H, nameM, 0, Y, -0.08, Math.PI, g);
    for (const x of [-W / 2 + 3, -W / 6, W / 6, W / 2 - 3]) for (const dy of [-H / 3, H / 3]) bx(0.35, 0.35, 3.0, '#343a40', x, Y + dy, 1.9, g); // steel arms back to the façade
    for (let x = -W / 2 + 2; x <= W / 2 - 2; x += 4) bx(0.25, 0.25, 0.8, '#212529', x, Y + H / 2 + 0.55, -0.3, g); } // floodlights on top of the sign
  // entrance board (totem) at the approach road, both faces
  { const g = new THREE.Group(); g.position.set(13, 0.2, -78); G.add(g);
    for (const x of [-3.6, 3.6]) bx(0.5, 8.6, 0.5, '#343a40', x, 4.3, 0, g);
    bx(8.4, 4.6, 0.4, '#343a40', 0, 6.2, 0, g);
    for (const ry of [0, Math.PI]) pl(8, 4.2, nameM, 0, 6.2, ry ? 0.21 : -0.21, ry ? 0 : Math.PI, g);
    bx(9.2, 0.5, 1.2, ORANGE, 0, 8.7, 0, g); bx(2.4, 0.6, 2.4, '#adb5bd', -3.6, 0.3, 0, g); bx(2.4, 0.6, 2.4, '#adb5bd', 3.6, 0.3, 0, g); }
  for (let x = -80; x <= 80; x += 20) { // flag poles along the plaza edge, orange + blue city banners
    cy(0.08, 10, '#ced4da', x, 5.2, -68); const f = pl(2.6, 1.5, word('شرحوت', '#fff', (x / 20) % 2 ? BLUE : ORANGE, 256, 148, `900 70px ${FONT}`), x - 1.3, 9.2, -68, Math.PI, G); }
  // plaza lamp posts
  const lampG = toon({color: '#495057'}), lampHead = new THREE.MeshBasicMaterial({color: '#ced4da'});
  const lampHeads = [];
  for (const [x, z] of [[-7.8, -84], [7.8, -84], [-7.8, -76], [7.8, -76], [-60, -66], [-40, -66], [-20, -66], [20, -66], [40, -66], [60, -66], [-86, -40], [-86, 0], [-86, 40], [86, -40], [86, 0], [86, 40], [-60, 66], [0, 66], [60, 66]]) {
    cy(0.12, 9, lampG, x, 4.6, z); const h = bx(0.5, 0.18, 1.4, lampHead, x, 9.1, z); h.castShadow = false; lampHeads.push(h); LAMPS.push([STD.x + x, STD.z + z]); }

  // tall 14 m double-headed lights all round the plaza and over both car parks (each throws a light pool at night)
  const tallHeadM = new THREE.MeshBasicMaterial({color: '#ced4da'}), tallHeads = [];
  const tall = (x, z) => { cy(0.18, 14, lampG, x, 7.2, z); bx(3.2, 0.14, 0.14, '#495057', x, 14, z);
    for (const sx of [-1.5, 1.5]) { const h = bx(0.9, 0.22, 0.6, tallHeadM, x + sx, 13.85, z); h.castShadow = false; h.userData.noBake = true; tallHeads.push(h); LAMPS.push([STD.x + x + sx * 2, STD.z + z]); } };
  for (let x = -96; x <= 96; x += 24) { if (x !== 0) tall(x, -74); tall(x, 74); } // x = 0 is the approach road
  for (const z of [-55, -20, 20, 55]) { tall(-89, z); tall(89, z); }
  for (const sx of [-1, 1]) for (const z of [-45, -15, 15, 45]) tall(sx * 104, z);

  // ---- the line-up before kick-off: both teams standing in a 4-3-3 in their own half, facing the other goal ----
  // شرحوت (orange, left half) vs the visitors (blue, right half); each goalkeeper in his own colour (green / yellow) with
  // gloves; the ball on the centre spot, the referee beside it, the two assistants on the touchlines with their flags.
  const ballTex = canvasTex(256, 128, (c) => { c.fillStyle = '#fafafa'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#1d1d1f'; for (let i = 0; i < 12; i++) { const x = (i % 6) * 43 + (i < 6 ? 10 : 31), y = i < 6 ? 35 : 93; c.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; c.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 15); } c.fill(); } });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 12), toon({map: ballTex})); ball.castShadow = true; ball.position.set(0, 0.35, 0); G.add(ball);
  const F433 = [[-50, 0], [-36, -22], [-38, -8], [-38, 8], [-36, 22], [-24, -14], [-26, 0], [-24, 14], [-10, -20], [-4, 0], [-10, 20]]; // GK, 4 defenders, 3 midfield, 3 forwards
  const stand1 = (kind, seed, x, z, ry) => { const p = PEOPLE(kind, seed); animatePerson(p, 0, false); p.g.position.set(x, 0.24, z); p.g.rotation.y = ry; G.add(p.g); return p; };
  const badgeM = (src) => { const t = new THREE.TextureLoader().load(src); t.colorSpace = THREE.SRGBColorSpace; return toon({map: t, transparent: true, alphaTest: 0.3}); };
  const BADGE_G = new THREE.PlaneGeometry(0.17, 0.17), BADGE_S = badgeM('./img/club-sharhoot.png'), BADGE_F = badgeM('./img/club-suqoor.png');
  for (const s of [1, -1]) F433.forEach(([fx0, fz0], i) => { const [fx, fz] = i === 9 ? (s > 0 ? [-0.5, 0.5] : [-10.5, 0]) : i === 8 && s > 0 ? [-3, -9] : i === 10 && s > 0 ? [-3, 9] : [fx0, fz0];
    const kind = i === 0 ? (s > 0 ? 'gk1' : 'gk2') : s > 0 ? 'pro1' : 'pro2';
    const p = stand1(kind, 'pl' + s + i, s * fx, s * fz, s > 0 ? Math.PI / 2 : -Math.PI / 2);
    { const b = new THREE.Mesh(BADGE_G, s > 0 ? BADGE_S : BADGE_F); b.position.set(-0.085, 1.31, 0.16); p.g.add(b); } // club crest on the left chest
    if (i === 0) for (const arm of p.arms) { const gl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), tm(s > 0 ? '#f8f9fa' : '#1d1d1f')); gl.scale.set(1, 1.3, 0.7); gl.position.set(0, -0.6, 0); arm.add(gl); } // keeper gloves
  });
  stand1('ref', 'ref', 1.2, 2.6, -2.6);
  const flagM = toon({color: '#ffd43b', side: THREE.DoubleSide});
  for (const [x, z, ry] of [[-HL / 2, -HW - 1, 0], [HL / 2, HW + 1, Math.PI]]) { const p = stand1('ref', 'ar' + x, x, z, ry); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.28), flagM); f.position.set(0.18, -0.55, 0.05); p.arms[0].add(f); }

  // fourth official between the dugouts, holding the electronic substitution board
  { const p = stand1('ref', 'ref4', -4.6, -HW - 1.6, 0.3); const bd = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.05), [tm('#111'), tm('#111'), tm('#111'), tm('#111'), new THREE.MeshBasicMaterial({map: word('00', '#ff3b30', '#111', 256, 160, '900 120px Arial, sans-serif')}), tm('#111')]); bd.position.set(0.3, 1.25, 0.28); p.g.add(bd); }
  // the two clubs' crests painted on the grass, one in each half (readable from the main stand)
  for (const [x, src] of [[-27, './img/club-sharhoot.png'], [27, './img/club-suqoor.png']]) {
    const t = new THREE.TextureLoader().load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), new THREE.MeshLambertMaterial({map: t, transparent: true, opacity: 0.88, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}));
    m.rotation.set(-Math.PI / 2, 0, Math.PI); m.position.set(x, 0.245, 0); m.userData.noBake = true; m.receiveShadow = true; G.add(m); }

  // ---- شرحوت flags on poles along the outer edge of every roof, flapping in the wind ----
  // flag cloth 3:2: the logo (not stretched) on the hoist side, «شرحوت» + the handle on the fly side; the back face gets a
  // mirrored copy so the writing reads right from both sides
  const fcv = document.createElement('canvas'); fcv.width = 960; fcv.height = 640; const stFlagTex = new THREE.CanvasTexture(fcv); stFlagTex.colorSpace = THREE.SRGBColorSpace;
  const fImg = new Image(); fImg.onload = () => { const c = fcv.getContext('2d'), gr = c.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, '#ffb53a'); gr.addColorStop(1, '#f08a12'); c.fillStyle = gr; c.fillRect(0, 0, 960, 640);
    c.fillStyle = '#1f3b63'; c.fillRect(0, 0, 960, 34); c.fillRect(0, 606, 960, 34);
    c.save(); c.beginPath(); c.arc(250, 320, 215, 0, Math.PI * 2); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.arc(250, 320, 203, 0, Math.PI * 2); c.clip(); c.drawImage(fImg, 140, 20, 800, 800, 47, 117, 406, 406); c.restore();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = '#fff'; c.font = `900 140px ${FONT}`; c.lineWidth = 12; c.strokeStyle = '#1f3b63'; c.strokeText('شرحوت', 690, 285); c.fillText('شرحوت', 690, 285);
    c.direction = 'ltr'; c.font = '800 54px Arial, sans-serif'; c.fillStyle = '#1f3b63'; c.fillText('@shar7oot', 690, 440); stFlagTex.needsUpdate = true; stFlagTexB.needsUpdate = true; };
  const stFlagTexB = stFlagTex.clone(); stFlagTexB.repeat.x = -1; stFlagTexB.offset.x = 1; fImg.src = './img/flag.jpg';
  const stFlagM = toon({map: stFlagTex}), stFlagMB = toon({map: stFlagTexB, side: THREE.BackSide}), poleM = tm('#dee2e6');
  const roofFlags = [], RE = DEPTH + 1.6, FY = ROOFY + 0.6;
  const spots = []; for (let x = -54; x <= 54; x += 18) spots.push([x, -SIDE0 - RE], [x, SIDE0 + RE]); for (let z = -30; z <= 30; z += 15) spots.push([-END0 - RE, z], [END0 + RE, z]);
  spots.forEach(([x, z], i) => { const g = new THREE.Group(); g.position.set(x, FY, z); g.scale.setScalar(1.7); G.add(g);
    cy(0.09, 7, poleM, 0, 3.5, 0, g); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), tm('#f5a623')); ball.position.y = 7.05; g.add(ball);
    const geo = new THREE.PlaneGeometry(3.3, 2.2, 10, 3); geo.translate(1.65, 0, 0); const f = new THREE.Mesh(geo, stFlagM); f.position.y = 5.8; f.rotation.y = -0.5; f.castShadow = true; f.userData.noBake = true; g.add(f); const fb = new THREE.Mesh(geo, stFlagMB); fb.position.copy(f.position); fb.rotation.copy(f.rotation); fb.userData.noBake = true; g.add(fb);
    roofFlags.push({geo, ph: i * 0.7}); });
  stadTick = (t) => { if (camera.position.distanceTo(new THREE.Vector3(STD.x, 20, STD.z)) > (PHONE ? 300 : 420)) return;
    if (!PHONE && (stadTick.f = (stadTick.f || 0) + 1) % 2 === 0) { const ims = new Set(); const E = new THREE.Euler(), q2 = new THREE.Quaternion(), m = new THREE.Matrix4(), sv = new THREE.Vector3(); for (const c of cheerers) { E.set(0, 0, Math.sin(t * 4 + c.ph) * 0.12); q2.setFromEuler(E).premultiply(c.q); m.compose(c.pos, q2, sv.set(c.sc, c.sc, c.sc)); c.im.setMatrixAt(c.i, m); ims.add(c.im); } for (const im of ims) im.instanceMatrix.needsUpdate = true; } // the cheering fans sway
    for (const {geo, ph} of roofFlags) { const pos = geo.attributes.position; for (let k = 0; k < pos.count; k++) { const x = pos.getX(k), y = pos.getY(k); pos.setZ(k, (Math.sin(x * 1.9 - t * 5 + ph) * 0.32 + Math.sin(x * 3.1 - t * 7.3 + ph + y) * 0.08) * x / 3.3); } pos.needsUpdate = true; } };

  // ---- night: floodlights on (lamp faces, beams, the pitch lit), name + ads + rig lamps glow ----
  stadNight = (on) => {
    for (const [m, k] of nightMats) m.emissiveIntensity !== undefined ? (m.emissiveIntensity = on * k) : null;
    lampMeshes.forEach((l) => { l.material = on > 0.3 ? lampOn : lampOff; });
    lensMat.color.set(on > 0.3 ? '#fffdf2' : '#cfd4d8'); glares.forEach((g) => { g.visible = on > 0.05; }); glareM.opacity = on * 0.9;
    washM.opacity = on * 0.85; washes.forEach((w) => { w.visible = on > 0.05; }); outStripM.color.set(on > 0.3 ? '#ffd27a' : '#868e96');
    tallHeads.forEach((h) => { h.visible = true; }); tallHeadM.color.set(on > 0.3 ? '#fff3d0' : '#ced4da');
    floods.forEach((f) => { f.visible = on > 0.3; f.intensity = on * (PHONE ? 1.5 : 0.95); }); halos.forEach((h) => { h.visible = on > 0.05; }); haloM.opacity = on; haze.visible = on > 0.05; hazeM.opacity = on * 0.08;
    stripM.color.set(on > 0.3 ? '#fff8e1' : '#6c757d');
    lampHeads.forEach((h) => h.material.color.set(on > 0.3 ? '#ffe6a3' : '#ced4da'));
  };
}
// ---------- مستشفى عمرو (Day 11): on the empty frontage west of the cross street, same place as the episode ----------
// x -106..-67, z 13..25, three floors (11.4 m): glass ground floor showing the clinic, X-ray, emergency, operating room and
// blood bank; pharmacy + lab signs on the 2nd floor, helipad with a medical helicopter on the roof; ER canopy with an
// ambulance on the bay; backup generator on the east side. Named after @a_mr715 who asked for a hospital.
const HOSP = {x0: -106, x1: -67, z0: 13, z1: 25, rh: 3.8};
const hospOwner = (data.shops['محلات ثانية'] ?? []).find((o) => o.n.includes('مستشفى')) ?? {n: 'مستشفى عمرو', h: '@a_mr715'};
STN_SOLIDS.push({x: (HOSP.x0 + HOSP.x1) / 2, z: 19, w: HOSP.x1 - HOSP.x0, d: 12}, {x: -64.6, z: 20.5, w: 2.4, d: 5.2}, {x: -87, z: 10.4, w: 6.2, d: 2.4});
{
  const S = new THREE.Group(); city.add(S);
  const {x0, x1, z0, z1, rh} = HOSP, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0, TOPH = rh * 3;
  const std = (c, r = 0.5, m = 0) => new THREE.MeshStandardMaterial({color: c, roughness: r, metalness: m});
  const STEEL = std('#c9ced4', 0.3, 0.8), WHITE = std('#f4f2ee', 0.85);
  const sb = (w, h, d, mat, x, y, z, parent = S) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const sign = (w, h, bg, text, x, y, z, icon = '', sub = '') => { sb(w + 0.14, h + 0.1, 0.1, WHITE, x, y, z + 0.06);
    plane(w, h, new THREE.MeshBasicMaterial({map: textBoard(Math.round(256 * w / h), 256, bg, [{text: icon + text, y: sub ? 100 : 132, color: '#fff', font: `900 ${sub ? 120 : 150}px ${FONT}`}, ...(sub ? [{text: sub, y: 206, color: '#ffe066', font: '700 58px Arial, sans-serif', dir: 'ltr'}] : [])])}), x, y, z - 0.01, S, 0).rotation.y = Math.PI; };
  const cyl = (rt, rb, h, mat, x, y, z, parent = S, seg = 16) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const grp = (x, y, z, ry = 0, parent = S) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g; };
  const person = (kind, seed, x, z, ry = Math.PI, parent = S, y = 0.07) => { const p = PEOPLE(kind, seed); p.g.position.set(x, y, z); p.g.rotation.y = ry; animatePerson(p, 0, false); parent.add(p.g); return p; };
  const basic = (c) => new THREE.MeshBasicMaterial({color: c});
  const tex = (w, h, draw) => new THREE.MeshBasicMaterial({map: canvasTex(w, h, draw)});
  const M = {
    frame: std('#dfe3e8', 0.35, 0.4), mattress: std('#f8f9fa', 0.9), blanket: std('#9ec5e8', 0.95), dark: std('#2b2d33', 0.5), black: std('#141518', 0.4),
    caster: std('#3a3d44', 0.7), floorOR: std('#cfdcd8', 0.4), wallOR: std('#d6efe6', 0.8), lead: std('#9fb7c9', 0.1, 0.2),
    glassT: new THREE.MeshStandardMaterial({color: '#cfe8ff', transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.2, depthWrite: false}),
    frost: new THREE.MeshBasicMaterial({map: canvasTex(256, 128, (c) => { c.fillStyle = 'rgba(244,247,250,0.86)'; c.fillRect(0, 0, 256, 128); c.fillStyle = 'rgba(28,126,214,0.35)'; for (let i = 0; i < 9; i++) c.fillRect(i * 29 + 6, 0, 3, 128); }), transparent: true, depthWrite: false}),
    ecg: tex(256, 160, (c) => { c.fillStyle = '#05140c'; c.fillRect(0, 0, 256, 160); c.strokeStyle = '#40c057'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= 256; x += 2) { const k = x % 64; c.lineTo(x, 60 - (k > 26 && k < 30 ? 38 : k >= 30 && k < 33 ? -24 : k > 40 && k < 48 ? 6 : 0)); } c.stroke();
      c.strokeStyle = '#4dabf7'; c.beginPath(); for (let x = 0; x <= 256; x += 2) c.lineTo(x, 115 + Math.sin(x / 9) * 8); c.stroke(); c.fillStyle = '#40c057'; c.font = '900 30px Arial'; c.fillText('78', 200, 40); c.fillStyle = '#ffd43b'; c.fillText('98%', 186, 150); }),
    curtain: new THREE.MeshLambertMaterial({side: THREE.DoubleSide, map: canvasTex(256, 64, (c) => { for (let x = 0; x < 256; x++) { const v = 200 + Math.sin(x / 6) * 40; c.fillStyle = `rgb(${v * 0.62},${v * 0.82},${v})`; c.fillRect(x, 0, 1, 64); } c.fillStyle = 'rgba(255,255,255,0.35)'; for (let y = 8; y < 64; y += 16) for (let x = 6; x < 256; x += 24) c.fillRect(x, y, 6, 6); })}),
  };
  // ---- hospital furniture ----
  const bed = (x, z, ry, pt) => { // electric hospital bed: casters, frame, mattress, raised back, side rails, head/foot boards, blanket (+ patient)
    const g = grp(x, 0.07, z, ry);
    for (const bx of [-0.4, 0.4]) for (const bz of [-0.9, 0.9]) cyl(0.06, 0.06, 0.05, M.caster, bx, 0.07, bz, g, 12).rotation.z = Math.PI / 2;
    sb(0.9, 0.08, 1.95, M.frame, 0, 0.42, 0, g); for (const bz of [-0.85, 0.85]) sb(0.7, 0.3, 0.08, M.dark, 0, 0.25, bz, g);
    sb(0.88, 0.14, 1.25, M.mattress, 0, 0.53, 0.33, g);
    const back = sb(0.88, 0.14, 0.75, M.mattress, 0, 0.68, -0.6, g); back.rotation.x = -0.45; sb(0.6, 0.1, 0.3, std('#ffffff', 0.9), 0, 0.88, -0.78, g).rotation.x = -0.45; // pillow
    for (const bz of [-1.0, 1.0]) sb(0.95, 0.55, 0.05, std('#c9b79c', 0.6), 0, 0.68, bz, g);
    for (const sx of [-0.47, 0.47]) { sb(0.03, 0.04, 0.9, M.frame, sx, 0.82, -0.45, g); sb(0.03, 0.04, 0.9, M.frame, sx, 0.68, -0.45, g); for (const bz of [-0.85, -0.05]) sb(0.03, 0.22, 0.03, M.frame, sx, 0.71, bz, g); }
    if (pt) { const p = PEOPLE('patient', pt); p.g.rotation.x = -Math.PI / 2 + 0.45; p.g.position.set(0, 0.78, 0.82); animatePerson(p, 0, false); g.add(p.g); p.g.scale.multiplyScalar(0.92); sb(0.86, 0.12, 0.95, M.blanket, 0, 0.7, 0.45, g); }
    else sb(0.92, 0.05, 1.05, M.blanket, 0, 0.63, 0.42, g);
    return g; };
  const monitor = (x, y, z, ry, parent = S) => { const g = grp(x, y, z, ry, parent); sb(0.06, 0.06, 0.4, M.dark, 0, 0, -0.2, g); sb(0.48, 0.36, 0.08, M.black, 0, 0, 0.02, g); plane(0.42, 0.29, M.ecg, 0, 0, 0.065, g, 0); return g; };
  const ivPole = (x, z, parent = S, bags = 1) => { const g = grp(x, 0.07, z, 0, parent); for (let i = 0; i < 5; i++) { const a = i * 1.256; const l = sb(0.3, 0.025, 0.03, M.frame, Math.cos(a) * 0.15, 0.06, -Math.sin(a) * 0.15, g); l.rotation.y = a; cyl(0.025, 0.025, 0.03, M.caster, Math.cos(a) * 0.29, 0.03, -Math.sin(a) * 0.29, g, 8); }
    cyl(0.013, 0.013, 1.95, M.frame, 0, 1.0, 0, g, 8); sb(0.32, 0.015, 0.015, M.frame, 0, 1.96, 0, g);
    for (let k = 0; k < bags; k++) { const sx = k ? 0.12 : -0.12; sb(0.11, 0.18, 0.035, new THREE.MeshStandardMaterial({color: '#e7f5ff', transparent: true, opacity: 0.75, roughness: 0.2}), sx, 1.82, 0, g); sb(0.1, 0.05, 0.03, std('#1c7ed6'), sx, 1.85, 0.02, g); cyl(0.004, 0.004, 0.9, std('#f1f3f5'), sx, 1.28, 0, g, 4); }
    return g; };
  const curtainRun = (x0c, z0c, x1c, z1c) => { const L = Math.hypot(x1c - x0c, z1c - z0c), ry = Math.atan2(-(z1c - z0c), x1c - x0c), mx = (x0c + x1c) / 2, mz = (z0c + z1c) / 2;
    const g = grp(mx, 0, mz, ry); sb(L, 0.04, 0.05, M.frame, 0, 2.75, 0, g); plane(L, 2.25, M.curtain, 0, 1.58, 0, g, 0); return g; };
  const chairRow = (x, z, n, ry, col = '#1c7ed6') => { const g = grp(x, 0.07, z, ry); const seat = std(col, 0.6); sb(n * 0.55, 0.06, 0.06, M.dark, 0, 0.35, 0, g);
    for (let i = 0; i < n; i++) { const cx2 = (i - (n - 1) / 2) * 0.55; sb(0.48, 0.06, 0.46, seat, cx2, 0.45, 0, g); const bk = sb(0.48, 0.48, 0.05, seat, cx2, 0.72, -0.22, g); bk.rotation.x = -0.12; }
    for (const sx of [-1, 1]) { sb(0.05, 0.35, 0.05, M.dark, sx * (n * 0.275 - 0.1), 0.18, 0, g); sb(0.05, 0.03, 0.5, M.dark, sx * (n * 0.275 - 0.1), 0.02, 0, g); } return g; };
  const wheelchair = (x, z, ry, sitter) => { const g = grp(x, 0.07, z, ry); for (const sx of [-0.3, 0.3]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.025, 6, 24), M.dark); w.position.set(sx, 0.31, -0.05); w.rotation.y = Math.PI / 2; g.add(w); const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.01, 4, 24), M.frame); r2.position.set(sx * 1.08, 0.31, -0.05); r2.rotation.y = Math.PI / 2; g.add(r2); cyl(0.05, 0.05, 0.03, M.dark, sx * 0.8, 0.06, 0.35, g, 10).rotation.z = Math.PI / 2; }
    sb(0.5, 0.05, 0.45, std('#212529', 0.8), 0, 0.5, 0, g); sb(0.5, 0.45, 0.04, std('#212529', 0.8), 0, 0.75, -0.23, g); for (const sx of [-0.27, 0.27]) { sb(0.03, 0.03, 0.42, M.frame, sx, 0.72, -0.02, g); sb(0.03, 0.6, 0.03, M.frame, sx, 0.62, -0.25, g); sb(0.03, 0.03, 0.15, std('#111111'), sx, 0.96, -0.33, g); }
    sb(0.36, 0.02, 0.14, M.frame, 0, 0.12, 0.38, g);
    if (sitter) { const p = PEOPLE(sitter, 'wc' + x); animatePerson(p, 0, false); sitDown(p, 0.42); p.g.position.set(0, -0.25, 0.05); g.add(p.g); }
    return g; };
  const ward = tex(512, 160, (c) => { c.fillStyle = '#0b3d2e'; c.fillRect(0, 0, 512, 160); c.fillStyle = '#ffd43b'; c.font = '900 64px Arial'; c.textAlign = 'center'; c.fillText('042  →  3', 256, 72); c.fillStyle = '#fff'; c.font = `800 40px ${FONT}`; c.fillText('رقم الانتظار • العيادة', 256, 132); });
  // forecourt paving with bollards and a yellow-hatched ambulance-only bay
  plane(W + 7, 4.2, tm('#d8d3c8'), cx + 1.5, 0.06, 10.8, S);
  plane(7, 2.8, new THREE.MeshStandardMaterial({map: canvasTex(512, 200, (c) => { c.fillStyle = '#5c5f66'; c.fillRect(0, 0, 512, 200); c.strokeStyle = '#fcc419'; c.lineWidth = 12; c.strokeRect(8, 8, 496, 184); c.lineWidth = 8; for (let i = -6; i < 18; i++) { c.beginPath(); c.moveTo(i * 40, 192); c.lineTo(i * 40 + 120, 8); c.stroke(); }
    c.fillStyle = '#5c5f66'; c.fillRect(120, 64, 272, 72); c.fillStyle = '#fcc419'; c.font = `900 52px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('إسعاف فقط', 256, 102); }), roughness: 0.9}), -87, 0.1, 10.4, S).rotation.z = Math.PI;
  for (let x = -106; x <= -67; x += 2.4) if (Math.abs(x + 87) > 6 && Math.abs(x + 102.5) > 4) { cyl(0.09, 0.1, 0.85, std('#ced4da', 0.4, 0.4), x, 0.47, 8.95); cyl(0.095, 0.095, 0.06, std('#fcc419'), x, 0.8, 8.95); }
  // ground floor: tiled floor, back + side walls, room dividers, ceiling slab with light panels
  plane(W, D, std('#eef1f3', 0.35), cx, 0.07, cz, S);
  sb(W, rh, 0.25, WHITE, cx, rh / 2, z1); for (const x of [x0, x1]) sb(0.25, rh, D, WHITE, x, rh / 2, cz);
  for (const x of [-99, -92, -82, -74]) sb(0.18, rh, D, WHITE, x, rh / 2, cz);
  sb(W + 0.2, 0.3, D + 0.2, std('#e9ecef', 0.8), cx, rh + 0.15, cz);
  for (let x = x0 + 1.5; x < x1 - 1; x += 3) for (const z of [15.5, 19, 22.5]) plane(1.2, 0.6, basic('#fffdf5'), x, rh - 0.02, z, S, Math.PI / 2);
  // ---- clinic / outpatients (-106..-99): reception + waiting at the front, an examination room behind ----
  sb(2.8, 1.05, 0.7, std('#f1f3f5', 0.5), -102.5, 0.6, 15.8); sb(2.9, 0.05, 0.8, std('#2f9e44', 0.4), -102.5, 1.15, 15.8); sb(2.8, 0.25, 0.02, std('#2f9e44'), -102.5, 0.95, 15.44);
  monitor(-102.0, 1.42, 16.0, 0); person('nurse', 'rcp', -102.5, 16.6, Math.PI);
  plane(1.5, 0.47, ward, -100.3, 2.7, 13.2, S, 0).rotation.y = Math.PI;
  chairRow(-104.6, 17.6, 4, Math.PI / 2); chairRow(-104.6, 19.2, 4, Math.PI / 2, '#2f9e44');
  person('abaya', 'cw1', -104.0, 16.9, -Math.PI / 2); person('thobe', 'cw2', -101.0, 18.4, -Math.PI / 2);
  sb(6.9, 2.6, 0.12, WHITE, -102.5, 1.37, 20.6); sb(1.0, 2.2, 0.06, std('#a47148', 0.6), -100.3, 1.17, 20.55); // exam room wall + door
  { const e = grp(-104.4, 0.07, 23.2, Math.PI / 2); sb(0.62, 0.55, 1.75, std('#ced4da', 0.5), 0, 0.3, 0, e); sb(0.66, 0.1, 1.75, std('#5c7cfa', 0.7), 0, 0.62, 0, e); const hd = sb(0.66, 0.1, 0.55, std('#5c7cfa', 0.7), 0, 0.78, -0.75, e); hd.rotation.x = -0.5; sb(0.5, 0.015, 1.7, std('#ffffff', 0.95), 0, 0.68, 0.1, e); cyl(0.06, 0.06, 0.55, std('#ffffff'), 0, 0.72, 0.95, e, 12).rotation.z = Math.PI / 2; }
  curtainRun(-103.2, 21.2, -103.2, 24.8);
  sb(1.5, 0.05, 0.75, std('#a47148', 0.5), -100.6, 0.76, 23.4); for (const sx of [-0.65, 0.65]) sb(0.05, 0.72, 0.7, M.dark, -100.6 + sx, 0.4, 23.4); monitor(-100.6, 1.0, 23.6, 0);
  person('doctor', 'cd1', -100.6, 24.2, Math.PI); person('abaya', 'cp1', -100.9, 22.5, 0);
  sb(0.5, 0.35, 0.1, std('#f8f9fa'), -99.4, 1.6, 24.8); cyl(0.11, 0.11, 0.04, std('#e9ecef'), -99.4, 1.62, 24.74).rotation.x = Math.PI / 2; // BP monitor
  plane(0.5, 0.75, tex(128, 192, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 192); c.fillStyle = '#111'; c.textAlign = 'center'; [[52, 'E'], [34, 'F P'], [24, 'T O Z'], [16, 'L P E D'], [11, 'P E C F D']].reduce((y, [s2, t]) => { c.font = `900 ${s2}px Arial`; c.fillText(t, 64, y + s2); return y + s2 + 10; }, 4); }), -105.8, 1.6, 23.0, S, 0).rotation.y = Math.PI / 2;
  // ---- X-ray (-99..-92): table, ceiling tube on rails, wall bucky, control booth behind lead glass ----
  { const t = grp(-95.8, 0.07, 19.6); sb(0.5, 0.65, 0.8, M.frame, 0, 0.33, 0, t); sb(0.8, 0.07, 2.3, std('#f8f9fa', 0.3), 0, 0.72, 0, t); sb(0.66, 0.05, 1.9, std('#adb5bd', 0.6), 0, 0.77, 0, t); }
  for (const x of [-97.2, -94.4]) sb(0.12, 0.1, 6.5, M.frame, x, rh - 0.12, 19.6);
  sb(3.0, 0.14, 0.4, M.frame, -95.8, rh - 0.27, 19.4); sb(0.5, 0.35, 0.5, std('#e9ecef', 0.4), -95.8, rh - 0.5, 19.4); sb(0.16, 0.9, 0.16, M.frame, -95.8, rh - 1.1, 19.4);
  cyl(0.17, 0.17, 0.62, std('#f1f3f5', 0.3, 0.2), -95.8, 2.35, 19.4, S, 18).rotation.z = Math.PI / 2; sb(0.32, 0.26, 0.32, M.dark, -95.8, 2.1, 19.4); plane(0.22, 0.22, basic('#fff3bf'), -95.8, 1.96, 19.4, S, Math.PI / 2);
  sb(0.3, 2.3, 0.22, M.frame, -95.8, 1.15, 24.6); sb(0.55, 0.55, 0.1, std('#f8f9fa', 0.4), -95.8, 1.45, 24.45);
  sb(0.12, 2.3, 3.2, std('#f1f3f5'), -93.8, 1.15, 16.0); sb(1.9, 1.1, 0.12, std('#f1f3f5'), -92.9, 0.55, 17.6); sb(1.9, 0.9, 0.06, M.lead, -92.9, 1.55, 17.6); // booth + lead glass
  sb(1.6, 0.05, 0.6, std('#dee2e6'), -92.9, 0.86, 15.4); for (const dx of [-0.35, 0.35]) monitor(-92.9 + dx, 1.15, 15.5, 0);
  person('nurse', 'xr1', -92.9, 16.1, 0);
  plane(0.6, 0.6, tex(128, 128, (c) => { c.fillStyle = '#fcc419'; c.beginPath(); c.moveTo(64, 6); c.lineTo(124, 118); c.lineTo(4, 118); c.closePath(); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(64, 78, 8, 0, 7); c.fill(); for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(64, 78); c.arc(64, 78, 30, -Math.PI / 2 + k * 2.094 - 0.5, -Math.PI / 2 + k * 2.094 + 0.5); c.closePath(); c.fill(); } }), -93.86, 2.2, 15.9, S, 0).rotation.y = -Math.PI / 2;
  // ---- emergency (-92..-82): three bays with curtains, monitors, IV poles, headwall gases; triage desk, crash cart, wheelchair ----
  [-90.3, -87, -83.7].forEach((x, i) => { bed(x, 22.6, Math.PI, i === 1 ? 'er1' : i === 2 ? 'er2' : null); monitor(x + 0.75, 1.9, 24.6, Math.PI); ivPole(x - 0.75, 22.2);
    sb(2.4, 0.3, 0.08, std('#e9ecef', 0.5), x, 1.45, 24.82); for (let k = 0; k < 4; k++) cyl(0.035, 0.035, 0.03, std(['#2f9e44', '#f8f9fa', '#fcc419', '#1c7ed6'][k]), x - 0.6 + k * 0.4, 1.45, 24.76, S, 10).rotation.x = Math.PI / 2; });
  for (const x of [-88.65, -85.35]) curtainRun(x, 20.4, x, 24.8);
  person('doctor', 'erd', -87.2, 21.0, 0); person('nurse', 'ern', -84.4, 21.3, -0.6);
  sb(2.6, 1.05, 0.7, std('#f1f3f5'), -86.5, 0.57, 15.6); sb(2.7, 0.05, 0.8, std('#e03131', 0.5), -86.5, 1.12, 15.6); monitor(-86.0, 1.38, 15.8, 0); person('nurse', 'tri', -86.5, 16.4, Math.PI);
  { const c = grp(-82.9, 0.07, 19.0, -Math.PI / 2); sb(0.6, 1.0, 0.5, std('#e03131', 0.45), 0, 0.55, 0, c); for (let k = 0; k < 4; k++) sb(0.56, 0.02, 0.02, std('#adb5bd'), 0, 0.3 + k * 0.22, 0.26, c); sb(0.4, 0.3, 0.3, std('#fcc419'), 0, 1.2, 0, c); for (const sx of [-0.25, 0.25]) for (const sz of [-0.2, 0.2]) cyl(0.04, 0.04, 0.03, M.caster, sx, 0.04, sz, c, 8).rotation.z = Math.PI / 2; } // crash cart + defibrillator
  wheelchair(-90.6, 16.2, Math.PI * 0.85, 'patient'); person('thobe', 'erv', -89.6, 15.2, Math.PI);
  // ---- operating room (-82..-74): green walls, table with a draped patient, two surgical lights on arms, anaesthesia machine, instrument trolley, scrub sink ----
  plane(7.8, 11.8, M.floorOR, -78, 0.11, 19, S); plane(7.8, rh, M.wallOR, -78, rh / 2, 24.75, S, 0).rotation.y = Math.PI;
  { const t = grp(-78, 0.07, 19.5); sb(0.45, 0.75, 0.6, M.frame, 0, 0.38, 0, t); sb(0.7, 0.1, 2.1, M.dark, 0, 0.82, 0, t); sb(0.62, 0.06, 2.0, std('#1c3d5a', 0.8), 0, 0.89, 0, t); for (const sx of [-1, 1]) sb(0.6, 0.04, 0.16, M.dark, sx * 0.62, 0.86, -0.4, t);
    const p = PEOPLE('patient', 'orp'); p.g.rotation.x = -Math.PI / 2; p.g.position.set(0, 1.02, 0.85); animatePerson(p, 0, false); t.add(p.g); sb(0.9, 0.05, 1.5, std('#2f8f7a', 0.9), 0, 1.12, 0.25, t); sb(0.9, 0.6, 0.05, std('#2f8f7a', 0.9), 0, 1.35, -0.55, t); }
  for (const [dx, dz] of [[-0.6, -0.2], [0.6, 0.5]]) { const L = grp(-78, 0, 19.5); sb(0.3, 0.2, 0.3, M.frame, 0, rh - 0.1, 0, L); const a1 = sb(Math.hypot(dx, dz) + 0.1, 0.08, 0.08, M.frame, dx / 2, rh - 0.3, dz / 2, L); a1.rotation.y = -Math.atan2(dz, dx); sb(0.06, 0.95, 0.06, M.frame, dx, rh - 0.75, dz, L);
    cyl(0.42, 0.25, 0.2, std('#f1f3f5', 0.25, 0.3), dx, 2.65, dz, L, 24); const glow = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), basic('#ffffff')); glow.rotation.x = Math.PI / 2; glow.position.set(dx, 2.54, dz); L.add(glow);
    for (let k = 0; k < 6; k++) { const b2 = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), basic('#fff9db')); b2.rotation.x = Math.PI / 2; b2.position.set(dx + Math.cos(k) * 0.22, 2.535, dz + Math.sin(k) * 0.22); L.add(b2); } }
  { const a = grp(-80.6, 0.07, 18.4, Math.PI / 2); sb(0.75, 1.15, 0.6, std('#e9ecef', 0.5), 0, 0.65, 0, a); sb(0.8, 0.05, 0.65, std('#ced4da'), 0, 1.25, 0, a); monitor(0, 1.6, 0.05, 0, a); for (const [sx, c] of [[-0.25, '#1c7ed6'], [0, '#f8f9fa'], [0.25, '#2f9e44']]) cyl(0.07, 0.07, 0.7, std(c, 0.3, 0.2), sx, 0.45, -0.38, a, 12); sb(0.4, 0.25, 0.1, std('#adb5bd'), 0, 1.0, 0.32, a); } // anaesthesia machine
  monitor(-75.8, 1.7, 19.4, -Math.PI / 2);
  { const tr = grp(-76.4, 0.07, 21.1); sb(1.2, 0.04, 0.6, std('#dee2e6', 0.25, 0.7), 0, 0.9, 0, tr); for (const sx of [-0.55, 0.55]) for (const sz of [-0.25, 0.25]) sb(0.03, 0.88, 0.03, M.frame, sx, 0.45, sz, tr); sb(1.1, 0.02, 0.5, std('#2f8f7a', 0.9), 0, 0.93, 0, tr); for (let k = 0; k < 9; k++) sb(0.015, 0.008, 0.18, std('#e9ecef', 0.2, 0.9), -0.45 + k * 0.11, 0.945, -0.05, tr); }
  person('surgeon', 'su1', -77.1, 19.3, -Math.PI / 2); person('surgeon', 'su2', -78.9, 19.8, Math.PI / 2); person('nurse', 'su3', -77.0, 21.0, Math.PI);
  sb(2.0, 0.35, 0.6, std('#dee2e6', 0.3, 0.3), -76.0, 0.95, 24.5); for (const dx of [-0.5, 0.5]) { cyl(0.015, 0.015, 0.4, std('#dee2e6', 0.2, 0.9), -76 + dx, 1.3, 24.6, S, 6); sb(0.03, 0.03, 0.2, std('#dee2e6', 0.2, 0.9), -76 + dx, 1.5, 24.5); }
  { const ac = std('#d3d7dc', 0.35, 0.25); sb(1.3, 1.8, 1.0, ac, -80.6, 0.9, 23.6); cyl(0.38, 0.38, 0.06, std('#adb5bd', 0.3, 0.4), -80.6, 1.15, 23.08, S, 24).rotation.x = Math.PI / 2; sb(0.4, 0.25, 0.04, M.black, -80.2, 1.6, 23.09); } // autoclave
  // ---- blood bank (-74..-67): glass-door blood fridges full of bags, donation chairs with a donor, centrifuge, sample racks ----
  for (const x of [-72.6, -71.0]) { { const fw = std('#f8f9fa', 0.4); sb(1.4, 2.1, 0.08, fw, x, 1.12, 24.71); for (const sx of [-0.66, 0.66]) sb(0.08, 2.1, 0.9, fw, x + sx, 1.12, 24.3); sb(1.4, 0.3, 0.9, fw, x, 0.22, 24.3); sb(1.4, 0.25, 0.9, fw, x, 2.05, 24.3); plane(1.24, 1.55, basic('#eef6ff'), x, 1.15, 24.66, S, 0); sb(0.04, 0.5, 0.05, M.frame, x + 0.55, 1.2, 23.82); } plane(1.2, 1.6, M.glassT, x, 1.2, 23.84, S, 0).rotation.y = Math.PI;
    plane(0.6, 0.18, tex(128, 40, (c) => { c.fillStyle = '#111'; c.fillRect(0, 0, 128, 40); c.fillStyle = '#ff6b6b'; c.font = '900 30px Arial'; c.textAlign = 'center'; c.fillText('4.0°C', 64, 31); }), x, 2.0, 23.83, S, 0).rotation.y = Math.PI;
    for (let k = 0; k < 4; k++) { sb(1.2, 0.02, 0.7, std('#dee2e6'), x, 0.55 + k * 0.4, 24.3); for (let j = 0; j < 6; j++) sb(0.14, 0.24, 0.05, std(j % 3 ? '#a61e1e' : '#c92a2a', 0.3), x - 0.45 + j * 0.18, 0.69 + k * 0.4, 24.0); } }
  [17.6, 20.6].forEach((z, i) => { const ch = grp(-69.6, 0.07, z, -Math.PI / 2); sb(0.6, 0.45, 0.6, M.dark, 0, 0.25, 0, ch); sb(0.66, 0.12, 0.7, std('#364fc7', 0.6), 0, 0.55, 0, ch); const bk = sb(0.66, 0.8, 0.12, std('#364fc7', 0.6), 0, 0.95, -0.42, ch); bk.rotation.x = -0.35; sb(0.4, 0.15, 0.14, std('#364fc7', 0.6), 0, 1.4, -0.58, ch).rotation.x = -0.35; const lg = sb(0.66, 0.12, 0.55, std('#364fc7', 0.6), 0, 0.43, 0.52, ch); lg.rotation.x = 0.6;
    for (const sx of [-0.4, 0.4]) sb(0.14, 0.08, 0.6, std('#364fc7', 0.6), sx, 0.72, 0, ch);
    if (i === 0) { const p = PEOPLE('thobe', 'dn'); animatePerson(p, 0, false); p.g.rotation.x = -0.3; p.g.position.set(0, -0.1, 0.18); sitDown(p, 0.4); ch.add(p.g); sb(0.12, 0.16, 0.04, std('#c92a2a', 0.3), 0.55, 0.3, 0.1, ch); sb(0.3, 0.12, 0.25, std('#f1f3f5'), 0.55, 0.15, 0.1, ch); } });
  person('nurse', 'bb1', -70.4, 17.0, -Math.PI / 2);
  sb(2.2, 0.9, 0.6, std('#f1f3f5'), -69.4, 0.5, 23.0); sb(2.3, 0.04, 0.7, std('#ced4da'), -69.4, 0.97, 23.0); cyl(0.22, 0.24, 0.3, std('#e9ecef', 0.3), -68.8, 1.14, 23.0, S, 20);
  for (let k = 0; k < 8; k++) cyl(0.012, 0.012, 0.1, std(k % 2 ? '#c92a2a' : '#7048e8'), -70.2 + k * 0.05, 1.04, 23.0, S, 6);
  // glass front: clear for the clinic and emergency, frosted band for privacy at X-ray, theatre and blood bank
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(W, rh), new THREE.MeshStandardMaterial({color: '#a5d8ff', transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide})); g.position.set(cx, rh / 2, z0 - 0.05); S.add(g); }
  for (const [a0, a1] of [[-99, -92], [-82, -74], [-74, -67]]) plane(a1 - a0, 1.5, M.frost, (a0 + a1) / 2, 1.0, z0 + 0.08, S, 0).rotation.y = Math.PI;
  for (let i = 0; i <= 13; i++) sb(0.12, rh, 0.14, std('#b8bec6', 0.3, 0.7), x0 + i * 3, rh / 2, z0 - 0.08);
  sb(W, 0.12, 0.16, std('#b8bec6', 0.3, 0.7), cx, 2.75, z0 - 0.08);
  sign(5.4, 0.78, '#2f9e44', 'العيادات', -102.5, rh + 0.55, z0 - 0.18, '✚ ');
  sign(5.4, 0.78, '#1c7ed6', 'الأشعة', -95.5, rh + 0.55, z0 - 0.18, '☢ ');
  sign(5.8, 0.78, '#087f5b', 'غرفة العمليات', -78, rh + 0.55, z0 - 0.18);
  sign(5.4, 0.78, '#c92a2a', 'بنك الدم', -70.5, rh + 0.55, z0 - 0.18);
  // ---- main entrance (outpatients): canopy on two columns with down-lights, automatic sliding doors, benches, planters, a nurse pushing a wheelchair ----
  sb(7.2, 0.4, 4.4, std('#f8f9fa', 0.5), -102.5, 3.55, 11.0); sb(7.24, 0.5, 0.08, std('#2f9e44', 0.5), -102.5, 3.55, 8.78);
  plane(6.6, 0.42, new THREE.MeshBasicMaterial({map: textBoard(1600, 100, '#2f9e44', [{text: 'المدخل الرئيسي  MAIN ENTRANCE', y: 54, color: '#fff', font: `900 66px ${FONT}`}], '#2f9e44')}), -102.5, 3.55, 8.73, S, 0).rotation.y = Math.PI;
  for (const x of [-105.4, -99.6]) cyl(0.18, 0.18, 3.4, std('#e9ecef', 0.4, 0.3), x, 1.7, 9.3);
  for (const x of [-104.5, -102.5, -100.5]) for (const z of [9.8, 11.6]) { const d2 = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), basic('#fffbe6')); d2.rotation.x = Math.PI / 2; d2.position.set(x, 3.34, z); S.add(d2); }
  { const dr = grp(-102.5, 0, z0 - 0.15); sb(3.4, 0.35, 0.25, std('#b8bec6', 0.3, 0.7), 0, 2.7, 0, dr); for (const sx of [-1, 1]) { sb(0.08, 2.55, 0.12, std('#b8bec6', 0.3, 0.7), sx * 1.7, 1.27, 0, dr); sb(1.05, 2.45, 0.04, M.glassT, sx * 1.12, 1.25, -0.06, dr); sb(0.04, 2.45, 0.06, std('#b8bec6', 0.3, 0.7), sx * 0.6, 1.25, -0.06, dr); }
    plane(0.9, 0.12, tex(256, 32, (c) => { c.fillStyle = '#fff'; c.font = '900 26px Arial'; c.textAlign = 'center'; c.fillText('←   ●   →', 128, 25); }), 0, 1.5, -0.09, dr, 0).rotation.y = Math.PI; }
  for (const x of [-105.7, -99.3]) { const b2 = grp(x, 0.07, 9.9, Math.PI / 2); sb(1.6, 0.06, 0.45, std('#8d6e52', 0.7), 0, 0.45, 0, b2); sb(1.6, 0.4, 0.05, std('#8d6e52', 0.7), 0, 0.7, -0.2, b2); for (const sx of [-0.7, 0.7]) sb(0.06, 0.45, 0.45, M.dark, sx, 0.23, 0, b2); }
  for (const x of [-106.6, -98.4]) { cyl(0.45, 0.38, 0.6, std('#d8cbb0', 0.8), x, 0.37, 12.2); const f = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), std('#2f9e44', 0.9)); f.position.set(x, 0.95, 12.2); f.scale.set(1, 0.8, 1); S.add(f); }
  wheelchair(-101.2, 10.6, Math.PI, 'patient'); person('nurse', 'wcn', -101.2, 11.45, Math.PI); person('abaya', 'vis', -103.8, 10.2, 0.3);
  person('suit', 'sec', -100.2, 12.4, Math.PI); // security at the door
  // ---- floors 2-3: blue-green glass curtain wall between vertical aluminium fins, white spandrel bands, stone end towers with slot windows ----
  const fac = canvasTex(512, 256, (g) => { g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 4; i++) { const x = 14 + i * 126, gr = g.createLinearGradient(0, 40, 0, 200); gr.addColorStop(0, '#6ea8d6'); gr.addColorStop(1, '#2f5f8a'); g.fillStyle = '#c9cdd2'; g.fillRect(x - 4, 36, 106, 168); g.fillStyle = gr; g.fillRect(x, 40, 98, 160); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(x, 40); g.lineTo(x + 40, 40); g.lineTo(x, 110); g.closePath(); g.fill(); g.fillStyle = '#c9cdd2'; g.fillRect(x + 47, 40, 4, 160); }
    g.fillStyle = '#d8d4cb'; g.fillRect(0, 228, 512, 28); }, true);
  fac.repeat.set(4, 1);
  const facM = new THREE.MeshStandardMaterial({map: fac, roughness: 0.6});
  const cw = canvasTex(256, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#a9d3ee'); gr.addColorStop(0.55, '#5f97bf'); gr.addColorStop(1, '#2f5d80'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(90, 0); g.lineTo(0, 140); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(150, 0, 30, 256);
    g.fillStyle = '#d5dade'; g.fillRect(0, 168, 256, 6); g.fillRect(0, 0, 4, 256); g.fillStyle = 'rgba(240,240,235,0.55)'; g.fillRect(8, 180, 240, 70);
    g.fillStyle = 'rgba(0,0,0,0.08)'; for (let y = 184; y < 248; y += 8) g.fillRect(8, y, 240, 2); }, true);
  const xe0 = x0 + 2.4, xe1 = x1 - 2.4, cwW = xe1 - xe0; cw.repeat.set(cwW / 1.5, 1);
  const cwM = new THREE.MeshStandardMaterial({map: cw, roughness: 0.15, metalness: 0.35});
  for (const fl of [1, 2]) { sb(W - 0.3, rh, D - 0.3, std('#e9dcc7', 0.9), cx, rh * fl + rh / 2, cz); plane(cwW, rh - 0.5, cwM, (xe0 + xe1) / 2, rh * fl + rh / 2 + 0.25, z0 - 0.15, S, 0).rotation.y = Math.PI;
    sb(cwW, 0.5, 0.35, std('#f4f5f7', 0.5), (xe0 + xe1) / 2, rh * fl + 0.25, z0 - 0.3); plane(W - 4.8, rh, facM, cx, rh * fl + rh / 2, z1 + 0.05, S, 0); }
  { const n = Math.floor(cwW / 1.5) + 1, fin = instanced(new THREE.BoxGeometry(0.1, rh * 2, 0.5), std('#eef0f2', 0.4, 0.5), n); for (let i = 0; i < n; i++) setI(fin, i, [xe0 + i * 1.5, rh * 2, z0 - 0.28]); S.add(fin); }
  const stone = new THREE.MeshStandardMaterial({roughness: 0.85, map: canvasTex(256, 512, (g) => { g.fillStyle = '#e2d6bf'; g.fillRect(0, 0, 256, 512); g.fillStyle = 'rgba(120,100,70,0.18)'; for (let y = 0; y < 512; y += 64) g.fillRect(0, y, 256, 3); for (let y = 0; y < 512; y += 64) for (let x = (y / 64) % 2 ? 64 : 0; x < 256; x += 128) g.fillRect(x, y, 3, 64);
    g.fillStyle = '#2f4f6b'; for (const y of [60, 300]) g.fillRect(110, y, 36, 150); g.fillStyle = 'rgba(255,255,255,0.25)'; for (const y of [60, 300]) g.fillRect(110, y, 12, 150); })});
  for (const x of [x0 + 1.2, x1 - 1.2]) sb(2.4, rh * 2 + 0.9, D + 0.3, stone, x, rh + rh + 0.45, cz);
  // parapet: white with a thin red line
  sb(W + 0.3, 0.8, 0.25, WHITE, cx, TOPH + 0.4, z0 + 0.1); sb(W + 0.34, 0.12, 0.27, std('#e03131', 0.5), cx, TOPH + 0.55, z0 + 0.1); sb(W + 0.3, 0.8, 0.25, WHITE, cx, TOPH + 0.4, z1 - 0.1);
  for (const x of [x0, x1]) sb(0.25, 0.8, D, WHITE, x, TOPH + 0.4, cz);
  sign(5.4, 0.72, '#2f9e44', 'صيدلية', -94.5, rh + 3.25, z0 - 0.6, '✚ ');
  sign(5.4, 0.72, '#1864ab', 'مختبر', -79, rh + 3.25, z0 - 0.6, '🧪 ');
  // the name board on steel posts at the roof edge + red crescent
  for (const x of [cx - 13, cx + 1]) sb(0.15, 2.4, 0.15, STEEL, x, TOPH + 1.2, z0 + 0.2);
  sign(16, 2.2, '#c92a2a', hospOwner.n.replace(/^ال(?=مستشفى)/, ''), cx - 6, TOPH + 1.7, z0 - 0.2, '', hospOwner.h);
  { const cres = canvasTex(256, 256, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#e03131'; g.beginPath(); g.arc(128, 128, 96, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(164, 120, 79, 0, 7); g.fill(); });
    const c = new THREE.Mesh(new THREE.CircleGeometry(1.25, 32), new THREE.MeshBasicMaterial({map: cres})); c.rotation.y = Math.PI; c.position.set(cx + 4, TOPH + 1.8, z0 - 0.3); S.add(c); }
  // roof: chillers with fans, water tanks, stair + lift room, railing round the helipad, windsock
  for (const x of [-74, -70.4]) { const ch = grp(x, TOPH, 22.2); sb(3.0, 1.5, 2.0, std('#d0d4d9', 0.5, 0.4), 0, 0.75, 0, ch); for (const sx of [-0.8, 0.8]) { cyl(0.6, 0.6, 0.1, M.dark, sx, 1.52, 0, ch, 20); for (let k = 0; k < 4; k++) { const bl = sb(1.0, 0.02, 0.14, std('#868e96'), sx, 1.58, 0, ch); bl.rotation.y = k * 0.785; } } for (let k = 0; k < 7; k++) sb(2.9, 0.04, 0.02, M.dark, 0, 0.25 + k * 0.16, 1.01, ch); }
  for (const x of [-104, -101.6]) cyl(0.95, 0.95, 1.9, std('#4dabf7', 0.5, 0.1), x, TOPH + 0.95, 22.4, S, 20);
  sb(4.2, 3.0, 3.6, WHITE, -78.5, TOPH + 1.5, 21.8); sb(1.0, 2.1, 0.06, std('#868e96', 0.4, 0.5), -78.5, TOPH + 1.05, 19.97);
  { const n = 28, post = instanced(new THREE.BoxGeometry(0.05, 1.05, 0.05), std('#fcc419', 0.5), n); for (let i = 0; i < n; i++) { const a2 = (i / n) * Math.PI * 2; setI(post, i, [-90 + Math.cos(a2) * 5.6, TOPH + 0.85, 19 + Math.sin(a2) * 5.6]); } S.add(post);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.035, 6, 56), std('#fcc419', 0.5)); ring2.rotation.x = Math.PI / 2; ring2.position.set(-90, TOPH + 1.35, 19); S.add(ring2);
    for (let i = 0; i < 12; i++) { const a2 = (i / 12) * Math.PI * 2; const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.16), basic(i % 2 ? '#51cf66' : '#ffd43b')); l.position.set(-90 + Math.cos(a2) * 5.05, TOPH + 0.36, 19 + Math.sin(a2) * 5.05); S.add(l); } }
  { cyl(0.04, 0.05, 3.2, STEEL, -99, TOPH + 1.6, 16); const ws = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.08, 1.2, 12, 1, true), new THREE.MeshLambertMaterial({color: '#ff922b', side: THREE.DoubleSide})); ws.rotation.z = Math.PI / 2 - 0.25; ws.position.set(-98.4, TOPH + 3.05, 16); S.add(ws); }
  // helipad + a medical helicopter: rounded fuselage, cockpit glass, tail boom with fin and tail rotor, skids, rotor hub with four blades
  { const pad = canvasTex(512, 512, (g) => { g.fillStyle = '#495057'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#ffd43b'; g.lineWidth = 18; g.beginPath(); g.arc(256, 256, 220, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.font = '900 300px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', 256, 270); });
    const p = new THREE.Mesh(new THREE.CircleGeometry(5, 40), new THREE.MeshStandardMaterial({map: pad, roughness: 0.8})); p.rotation.x = -Math.PI / 2; p.position.set(-90, TOPH + 0.32, 19); S.add(p);
    const H = grp(-90, TOPH + 0.32, 19, -0.6); const hw = std('#f8f9fa', 0.3, 0.15), hr = std('#e03131', 0.4), hg = std('#24323f', 0.05, 0.5);
    const fus = new THREE.Mesh(new THREE.LatheGeometry([[0.01, -1.7], [0.55, -1.45], [0.85, -0.8], [0.95, 0.2], [0.9, 0.9], [0.6, 1.45], [0.25, 1.75], [0.01, 1.8]].map(([r2, y]) => new THREE.Vector2(r2, y)), 20), hw);
    fus.rotation.z = Math.PI / 2; fus.scale.set(1, 1, 0.82); fus.position.set(0, 1.35, 0); fus.castShadow = true; H.add(fus);
    const cock = new THREE.Mesh(new THREE.SphereGeometry(0.82, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), hg); cock.rotation.z = -Math.PI / 2 + 0.35; cock.scale.set(1, 1.05, 0.86); cock.position.set(0.95, 1.5, 0); H.add(cock);
    sb(2.4, 0.22, 1.42, hr, -0.1, 1.05, 0, H); for (const z of [0.72, -0.72]) { sb(0.75, 0.42, 0.02, hg, -0.45, 1.5, z, H); sb(0.55, 0.42, 0.02, hg, 0.35, 1.5, z, H); }
    const boom = cyl(0.2, 0.11, 3.4, hw, -3.1, 1.6, 0, H, 14); boom.rotation.z = Math.PI / 2 + 0.03; sb(0.9, 0.06, 0.12, hr, -4.6, 1.65, 0, H);
    const fin2 = sb(0.75, 1.25, 0.1, hr, -4.85, 2.15, 0, H); fin2.rotation.z = -0.35; cyl(0.42, 0.42, 0.14, std('#ced4da', 0.4, 0.4), -4.85, 1.75, 0.05, H, 20).rotation.x = Math.PI / 2;
    for (const z of [0.88, -0.88]) { const sk = cyl(0.05, 0.05, 3.3, std('#343a40', 0.4, 0.5), 0.1, 0.06, z, H, 8); sk.rotation.z = Math.PI / 2; for (const x of [-0.7, 0.8]) { const st = sb(0.06, 0.7, 0.06, std('#343a40'), x, 0.42, z * 0.85, H); st.rotation.x = z > 0 ? 0.25 : -0.25; } }
    cyl(0.25, 0.32, 0.4, std('#adb5bd', 0.4, 0.5), 0, 2.4, 0, H, 14); cyl(0.12, 0.12, 0.3, M.dark, 0, 2.7, 0, H, 10);
    for (let i = 0; i < 4; i++) { const bg = new THREE.BoxGeometry(4.6, 0.04, 0.28); bg.translate(2.3, 0, 0); const b2 = new THREE.Mesh(bg, std('#2b2d33', 0.5)); b2.position.set(0, 2.85, 0); b2.rotation.y = i * Math.PI / 2 + 0.3; b2.castShadow = true; H.add(b2); }
    plane(0.7, 0.7, tex(128, 128, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#e03131'; c.beginPath(); c.arc(64, 64, 50, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(80, 58, 42, 0, 7); c.fill(); }), -1.4, 1.5, 0.79, H, 0); }
  // ER canopy: white slab, red fascia with a lit sign, steel columns, down-lights, sliding doors behind
  sb(11, 0.4, 5.2, std('#f1f3f5', 0.6), -87, 3.75, 10.5);
  for (const x of [-91.6, -82.4]) cyl(0.18, 0.18, 3.6, std('#ced4da', 0.4, 0.3), x, 1.8, 8.4);
  sb(11.1, 0.62, 0.3, std('#e03131', 0.5), -87, 3.75, 7.88);
  plane(8.4, 0.5, new THREE.MeshBasicMaterial({map: textBoard(1600, 100, '#ffffff', [{text: 'الطوارئ  EMERGENCY', y: 54, color: '#e03131', font: `900 70px ${FONT}`}], '#ffffff')}), -87, 3.75, 7.72, S, 0).rotation.y = Math.PI;
  for (const x of [-90, -87, -84]) for (const z of [9.2, 11.6]) { const d2 = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), basic('#fffbe6')); d2.rotation.x = Math.PI / 2; d2.position.set(x, 3.54, z); S.add(d2); }
  { const dr = grp(-87, 0, z0 - 0.15); sb(3.6, 0.35, 0.25, std('#b8bec6', 0.3, 0.7), 0, 2.85, 0, dr); for (const sx of [-1, 1]) { sb(0.08, 2.7, 0.12, std('#b8bec6', 0.3, 0.7), sx * 1.8, 1.35, 0, dr); sb(1.1, 2.6, 0.04, M.glassT, sx * 1.2, 1.32, -0.06, dr); } plane(1.2, 0.3, tex(256, 64, (c) => { c.fillStyle = '#e03131'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#fff'; c.font = `900 40px ${FONT}`; c.textAlign = 'center'; c.fillText('طوارئ', 128, 46); }), 0, 2.3, -0.09, dr, 0).rotation.y = Math.PI; }
  // ambulance on the bay (front +x): cab with bonnet, grille, headlights, mirrors; box body with stripes, side door + windows, rear doors, light bars, rimmed wheels
  { const A = grp(-87, 0.05, 10.4);
    const side = canvasTex(1024, 384, (g) => { g.fillStyle = '#fbfbfb'; g.fillRect(0, 0, 1024, 384); g.fillStyle = '#e03131'; g.fillRect(0, 222, 1024, 40); g.fillStyle = '#2f9e44'; g.fillRect(0, 262, 1024, 14);
      for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#fcc419' : '#e03131'; g.fillRect(i * 64, 300, 64, 34); }
      g.fillStyle = '#e03131'; g.beginPath(); g.arc(860, 110, 66, 0, 7); g.fill(); g.fillStyle = '#fbfbfb'; g.beginPath(); g.arc(886, 104, 54, 0, 7); g.fill();
      g.fillStyle = '#dbe4ee'; g.fillRect(560, 40, 150, 110); g.strokeStyle = '#adb5bd'; g.lineWidth = 6; g.strokeRect(540, 20, 200, 340);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillStyle = '#c92a2a'; g.font = `900 100px ${FONT}`; g.fillText('إسعاف', 300, 110);
      g.fillStyle = '#fff'; g.font = '900 34px Arial'; g.direction = 'ltr'; g.fillText('AMBULANCE · 997', 300, 243); });
    const sideM = new THREE.MeshStandardMaterial({map: side, roughness: 0.35}), white = std('#fbfbfb', 0.3, 0.05), glass = std('#24323f', 0.05, 0.5), chrome = std('#d9dde2', 0.2, 0.9);
    sb(6.2, 0.35, 1.9, std('#24272c', 0.8), 0, 0.6, 0, A);
    sb(4.0, 2.25, 2.3, white, -1.1, 1.9, 0, A); for (const s2 of [1, -1]) { const p = plane(3.98, 2.2, sideM, -1.1, 1.9, s2 * 1.152, A, 0); if (s2 < 0) p.rotation.y = Math.PI; }
    sb(4.04, 0.12, 2.34, std('#e9ecef', 0.5), -1.1, 3.05, 0, A);
    sb(1.75, 1.35, 2.15, white, 1.85, 1.45, 0, A); const bon = sb(0.85, 0.55, 2.05, white, 2.9, 1.05, 0, A); bon.rotation.z = -0.18;
    const ws = sb(0.05, 0.9, 1.95, glass, 2.55, 1.85, 0, A); ws.rotation.z = -0.5; sb(0.04, 0.55, 2.0, std('#343a40'), 3.32, 0.85, 0, A); for (let k = 0; k < 4; k++) sb(0.05, 0.04, 1.6, chrome, 3.35, 0.68 + k * 0.1, 0, A);
    for (const z of [0.78, -0.78]) { sb(0.06, 0.18, 0.36, basic('#fffbe6'), 3.32, 1.05, z, A); sb(0.05, 0.08, 0.14, basic('#ffa94d'), 3.3, 0.86, z * 1.18, A); }
    sb(0.35, 0.28, 2.3, std('#2b2d33', 0.7), 3.25, 0.55, 0, A);
    for (const z of [1.08, -1.08]) { sb(1.0, 0.6, 0.04, glass, 1.8, 1.75, z, A); sb(0.05, 0.05, 0.25, M.dark, 2.35, 1.95, z * 1.12, A); sb(0.08, 0.28, 0.16, M.dark, 2.35, 1.95, z * 1.25, A); }
    sb(0.04, 1.9, 2.1, std('#f1f3f5', 0.3), -3.12, 1.85, 0, A); for (const z of [0.5, -0.5]) { sb(0.03, 0.55, 0.75, glass, -3.14, 2.3, z, A); sb(0.04, 0.05, 0.2, chrome, -3.15, 1.6, z * 0.5, A); }
    const chev = canvasTex(256, 256, (g) => { g.fillStyle = '#ffd43b'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#e03131'; for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * 64, 256); g.lineTo(i * 64 + 32, 256); g.lineTo(i * 64 + 160, 0); g.lineTo(i * 64 + 128, 0); g.closePath(); g.fill(); } });
    plane(2.0, 0.6, new THREE.MeshStandardMaterial({map: chev}), -3.15, 1.2, 0, A, 0).rotation.y = -Math.PI / 2;
    for (const z of [0.85, -0.85]) sb(0.05, 0.25, 0.16, basic('#ff3b3b'), -3.15, 0.95, z, A);
    const rl = basic('#ff2b2b'), bl = basic('#2f6bff');
    for (const [z, m] of [[0.55, rl], [-0.55, bl]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.9), m); l.position.set(2.15, 2.2, z); l.userData.noBake = true; A.add(l); }
    for (const [x, z, m] of [[-3.0, 1.05, rl], [-3.0, -1.05, bl]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.2), m); l.position.set(x, 3.15, z); l.userData.noBake = true; A.add(l); }
    fireTrucks.push([rl, bl]);
    for (const x of [2.0, -2.0]) for (const z of [1.0, -1.0]) { const w = cyl(0.46, 0.46, 0.3, std('#1b1d21', 0.9), x, 0.47, z, A, 20); w.rotation.x = Math.PI / 2; const rim = cyl(0.27, 0.27, 0.32, chrome, x, 0.47, z, A, 16); rim.rotation.x = Math.PI / 2; sb(1.15, 0.12, 0.25, std('#2b2d33'), x, 0.98, z * 1.04, A); }
    person('nurse', 'amb', -0.6, 1.7, 0, A, 0.0); }
  // backup generator in its acoustic enclosure with louvres, exhaust stack, warning sign
  { const G = grp(-64.6, 0, 20.5);
    sb(2.4, 0.5, 5.2, std('#495057', 0.6, 0.3), 0, 0.25, 0, G); sb(2.2, 1.9, 4.8, std('#f2c230', 0.45, 0.25), 0, 1.45, 0, G);
    for (const z of [-1.6, -0.8, 0, 0.8, 1.6]) for (let k = 0; k < 6; k++) sb(0.04, 0.05, 0.5, std('#343a40'), 1.11, 1.1 + k * 0.14, z, G);
    sb(0.04, 1.4, 0.9, std('#d4a017', 0.5), -1.11, 1.3, 1.5, G); plane(0.5, 0.5, tex(128, 128, (c) => { c.fillStyle = '#fcc419'; c.beginPath(); c.moveTo(64, 6); c.lineTo(122, 120); c.lineTo(6, 120); c.closePath(); c.fill(); c.fillStyle = '#111'; c.font = '900 70px Arial'; c.textAlign = 'center'; c.fillText('⚡', 64, 105); }), 1.13, 2.0, -0.6, G, 0).rotation.y = Math.PI / 2;
    cyl(0.14, 0.14, 1.2, std('#868e96', 0.4, 0.7), -0.6, 2.9, -1.6, G); cyl(0.17, 0.14, 0.15, std('#343a40'), -0.6, 3.5, -1.6, G); }
}
// ---------- مدرسة شرحوت (Day 12): the frontage east of the hospital, same layout as the episode ----------
// two floors: 1st/2nd/3rd grade classrooms + school clinic downstairs (open fronts on a covered corridor), library,
// science lab and computer lab upstairs; canteen wing with a service window, paved yard with a futsal court, flagpole
// + assembly podium, fence with a sliding gate, guard booth and CCTV; a yellow school bus with its STOP arm at the gate.
const SCH = {x0: -49, x1: -24.5, fz: 19, bz: 27, cz: 17.2, rh: 3.6};
STN_SOLIDS.push({x: -36.75, z: 23, w: 24.7, d: 8.3}, {x: -20.8, z: 23.1, w: 6.5, d: 7.1}, {x: -23.5, z: 10.9, w: 2.1, d: 1.8}, {x: -34, z: 4.6, w: 9.8, d: 2.6});
{
  const S = new THREE.Group(); city.add(S);
  const {fz, bz, cz, rh} = SCH, Y0 = 0.07, Y1 = Y0 + rh + 0.25;
  const std = (c, r = 0.5, m = 0) => new THREE.MeshStandardMaterial({color: c, roughness: r, metalness: m});
  const sb = (w, h, d, mat, x, y, z, parent = S) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const cyl = (rt, rb, h, mat, x, y, z, parent = S, seg = 14) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const grp = (x, y, z, ry = 0, parent = S) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g; };
  const vplane = (w, h, mat, x, y, z, ry, parent = S) => { const m = plane(w, h, mat, x, y, z, parent, 0); m.rotation.y = ry; return m; };
  const board = (w, h, bg, lines) => new THREE.MeshBasicMaterial({map: textBoard(w, h, bg, lines)});
  const person = (kind, seed, x, y, z, ry, opt = {}) => { const p = PEOPLE(kind, seed); animatePerson(p, 0, false); p.g.position.set(x, y, z); p.g.rotation.y = ry;
    if (opt.s) p.g.scale.multiplyScalar(opt.s);
    if (opt.sit) { const hy = p.legs[0]?.position.y ?? 0.75; p.g.position.y = y - p.g.scale.y * hy + 0.02; sitDown(p, opt.drop ?? 0.42); }
    if (opt.arms) { p.arms[0].rotation.x = opt.arms[0]; p.arms[1].rotation.x = opt.arms[1]; }
    S.add(p.g); return p; };
  // ---- life inside the school: per-frame updates (teachers walk + gesture, pupils write / read / type / experiment) ----
  const SA = [];
  const turnTo = (p, a, dt, k = 5) => { let d = a - p.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); p.g.rotation.y += d * Math.min(1, dt * k); };
  const ease = (o, key, v, dt, k = 4) => { o[key] += (v - o[key]) * Math.min(1, dt * k); };
  const gesture = (p, g, t, ph, dt) => {
    let a0 = 0, a1 = 0;
    if (g === 'point') { a0 = -2.1 + Math.sin(t * 2 + ph) * 0.15; a1 = -0.3; }
    else if (g === 'talk') { a0 = -0.9 + Math.sin(t * 2.6 + ph) * 0.35; a1 = -0.6 + Math.sin(t * 2.1 + ph + 1) * 0.25; }
    else if (g === 'reach') { a0 = -1.9 + Math.sin(t * 1.5 + ph) * 0.2; a1 = -0.2; }
    else if (g === 'serve') { a0 = -1.3 + Math.sin(t * 3 + ph) * 0.2; a1 = -1.2 + Math.sin(t * 3.4 + ph) * 0.2; }
    ease(p.arms[0].rotation, 'x', a0, dt, 6); ease(p.arms[1].rotation, 'x', a1, dt, 6);
    if (p.head) ease(p.head.rotation, 'y', Math.sin(t * 0.6 + ph) * 0.35, dt, 3);
  };
  // walks between waypoints [x, z, faceAngle?, pauseSeconds, gesture] and back again
  const walker = (p, pts, sp = 0.85) => { let i = 1, dir = 1, cur = 0, wait = 0.5 + Math.random() * 2, ph = 0; const y0 = p.g.position.y, gp = Math.random() * 6;
    p.g.position.x = pts[0][0]; p.g.position.z = pts[0][1];
    SA.push((t, dt) => {
      const P = pts[cur];
      if (wait > 0) { wait -= dt; p.g.position.y = y0; p.legs.forEach((l) => { l.rotation.x = 0; }); if (P[2] !== undefined) turnTo(p, P[2], dt); gesture(p, P[4], t, gp, dt); return; }
      const [tx, tz] = pts[i], dx = tx - p.g.position.x, dz = tz - p.g.position.z, d = Math.hypot(dx, dz);
      if (d < 0.04) { cur = i; wait = pts[i][3] ?? 2; i += dir; if (i >= pts.length || i < 0) { dir = -dir; i = cur + dir; } return; }
      const m = Math.min(d, sp * dt); p.g.position.x += dx / d * m; p.g.position.z += dz / d * m; ph += dt * sp * 7.5;
      p.g.position.y = y0 + animatePerson(p, ph, true); turnTo(p, Math.atan2(dx, dz), dt, 7); if (p.head) ease(p.head.rotation, 'y', 0, dt);
    }); return p; };
  // seated / standing pupils: small continuous motions around their pose
  const seated = (p, mode = 'write') => { const ph = Math.random() * 6.28, a0 = p.arms[0].rotation.x, a1 = p.arms[1].rotation.x, raiser = mode === 'write' && Math.random() < 0.3;
    SA.push((t, dt) => { const h = p.head; let hx = 0.35, hy = 0, r0 = a0 + Math.sin(t * 9 + ph) * 0.07, r1 = a1;
      if (mode === 'type') { r0 = a0 + Math.sin(t * 15 + ph) * 0.06; r1 = a1 + Math.sin(t * 13 + ph + 2) * 0.06; hx = 0.05; hy = Math.sin(t * 0.2 + ph) * 0.15; }
      else if (mode === 'read') { const k = (t * 0.1 + ph) % 1; r0 = a0 - (k < 0.06 ? Math.sin(k / 0.06 * Math.PI) * 0.45 : 0); hx = 0.4; hy = Math.sin(t * 0.13 + ph) * 0.1; }
      else if (mode === 'lab') { r0 = a0 + Math.sin(t * 2.2 + ph) * 0.25; r1 = a1 + Math.sin(t * 1.7 + ph + 1) * 0.2; hx = 0.3; hy = Math.sin(t * 0.3 + ph) * 0.4; }
      else if (mode === 'idle') { r0 = a0; hx = 0; hy = Math.sin(t * 0.4 + ph) * 0.5; }
      else { const k = (t * 0.045 + ph / 6.28) % 1; // write: scribbles, looks up at the board, some raise a hand
        if (raiser && k < 0.14) { r0 = -2.9; hx = -0.1; } else if (Math.sin(t * 0.33 + ph) > 0.1) { hx = -0.05; hy = Math.sin(t * 0.5 + ph) * 0.12; } else hy = Math.sin(t * 0.21 + ph) * 0.15; }
      ease(p.arms[0].rotation, 'x', r0, dt, 6); ease(p.arms[1].rotation, 'x', r1, dt, 6); if (h) { ease(h.rotation, 'x', hx, dt, 3); ease(h.rotation, 'y', hy, dt, 3); }
    }); return p; };
  const chair = (x, y, z, ry, mat) => { const g = grp(x, y, z, ry); sb(0.4, 0.04, 0.38, mat, 0, 0.42, 0, g); sb(0.38, 0.34, 0.04, mat, 0, 0.66, -0.19, g); for (const [a, b] of [[-0.17, 0.16], [0.17, 0.16], [-0.17, -0.17], [0.17, -0.17]]) sb(0.03, 0.42, 0.03, M.steel, a, 0.21, b, g); return g; };
  const officeChair = (x, y, z, ry) => { const g = grp(x, y, z, ry), K = std('#2b2d33', 0.6); for (let k = 0; k < 5; k++) { const a = k * 1.2566; sb(0.03, 0.03, 0.26, K, Math.sin(a) * 0.12, 0.05, Math.cos(a) * 0.12, g).rotation.y = a; }
    cyl(0.025, 0.025, 0.36, M.steel, 0, 0.24, 0, g, 8); sb(0.42, 0.06, 0.4, K, 0, 0.44, 0, g); sb(0.4, 0.42, 0.05, K, 0, 0.72, -0.21, g); return g; };
  const gogM = new THREE.MeshStandardMaterial({color: '#99e9f2', transparent: true, opacity: 0.6, roughness: 0.1}), strapM = new THREE.MeshStandardMaterial({color: '#1b1b1f', roughness: 0.6});
  const goggles = (p) => { if (!p.head) return p; const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.035), gogM); m.position.set(0, 0.02, 0.105); p.head.add(m);
    const st = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.007, 4, 20), strapM); st.rotation.x = Math.PI / 2; st.position.y = 0.02; p.head.add(st); return p; };
  const headphones = (p) => { if (!p.head) return p; p.head.add(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 6, 16, Math.PI), strapM));
    for (const sd of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12), strapM); c.rotation.z = Math.PI / 2; c.position.set(sd * 0.12, -0.01, 0); p.head.add(c); } return p; };
  const M = {
    ext: std('#e6d6b8', 0.92), trim: std('#2b8a3e', 0.6), paint: std('#f6f3ea', 0.9), dado: std('#cfe3d2', 0.85), slab: std('#ece8de', 0.85),
    alu: std('#dee2e6', 0.3, 0.7), steel: std('#c9ced4', 0.3, 0.8), lam: std('#e3c79f', 0.45), wood: std('#c08a52', 0.6), dark: std('#212529', 0.4),
    glass: new THREE.MeshStandardMaterial({color: '#a5d8ff', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.3, depthWrite: false}),
    floor: new THREE.MeshStandardMaterial({roughness: 0.45, map: canvasTex(256, 256, (c) => { c.fillStyle = '#e8e3d6'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#cfc6b3'; c.lineWidth = 3; for (let i = 0; i <= 6; i++) { c.beginPath(); c.moveTo(i * 42.7, 0); c.lineTo(i * 42.7, 256); c.stroke(); c.beginPath(); c.moveTo(0, i * 42.7); c.lineTo(256, i * 42.7); c.stroke(); } }, true)}),
    light: new THREE.MeshBasicMaterial({color: '#fffbea'}),
  };
  M.floor.map.repeat.set(3, 4);
  // walls with real window openings (holes: [cx, w, sill, h]) along x at depth z; inDir = which side is the room
  const wallX = (x0, x1, z, y0, H, holes, inDir, skin = true) => {
    let cur = x0; const rs = [];
    [...holes].sort((a, b) => a[0] - b[0]).forEach(([hx, w, y, h]) => { const a = hx - w / 2, b = hx + w / 2; if (a > cur) rs.push([cur, a, 0, H]); if (y > 0) rs.push([a, b, 0, y]); if (y + h < H) rs.push([a, b, y + h, H]); cur = b; });
    if (x1 > cur) rs.push([cur, x1, 0, H]);
    const zi = z + inDir * 0.133;
    for (const [a, b, ya, yb] of rs) { sb(b - a, yb - ya, 0.25, M.ext, (a + b) / 2, y0 + (ya + yb) / 2, z);
      if (skin) { const lo = Math.min(yb, 1.1), hi = Math.max(ya, 1.1); if (lo > ya) sb(b - a, lo - ya, 0.012, M.dado, (a + b) / 2, y0 + (ya + lo) / 2, zi); if (yb > hi) sb(b - a, yb - hi, 0.012, M.paint, (a + b) / 2, y0 + (hi + yb) / 2, zi); } }
    for (const [hx, w, y, h] of holes) { const g = grp(hx, y0 + y + h / 2, z);
      for (const yy of [h / 2 - 0.03, -h / 2 + 0.03]) sb(w, 0.06, 0.15, M.alu, 0, yy, 0, g);
      for (const xx of [-w / 2 + 0.03, w / 2 - 0.03, 0]) sb(0.05, h, 0.14, M.alu, xx, 0, 0, g);
      sb(w - 0.08, h - 0.08, 0.02, M.glass, 0, 0, 0, g); sb(w + 0.16, 0.07, 0.14, std('#d8cfbd', 0.8), 0, -h / 2 - 0.04, -inDir * 0.18, g); }
  };
  // one room: floor, back wall with two windows, side walls (painted inside, dado), ceiling slab with light panels
  const room = (x0, x1, y0, west, east, westExt = false, eastExt = false) => {
    const w = x1 - x0, cx = (x0 + x1) / 2, d = bz - fz, czr = (fz + bz) / 2;
    plane(w, d, M.floor, cx, y0 + 0.004, czr, S);
    wallX(x0 - 0.11, x1 + 0.11, bz, y0, rh, [[x0 + w * 0.29, Math.min(2, w * 0.3), 0.85, 1.65], [x0 + w * 0.71, Math.min(2, w * 0.3), 0.85, 1.65]], -1);
    const side = (x, ext, dir) => { sb(0.22, rh, d, ext ? M.ext : M.paint, x, y0 + rh / 2, czr); for (const s of ext ? [dir] : [dir, -dir]) { sb(0.012, 1.1, d - 0.3, M.dado, x + s * 0.116, y0 + 0.55, czr); sb(0.03, 0.05, d - 0.3, M.trim, x + s * 0.12, y0 + 1.12, czr); } };
    if (west) side(x0, westExt, 1); if (east) side(x1, eastExt, -1);
    sb(w + 0.22, 0.25, d + 1.8 + 0.25, M.slab, cx, y0 + rh + 0.125, czr - 0.9);
    for (const s of [-1, 1]) plane(1.2, 0.6, M.light, cx + s * w * 0.22, y0 + rh - 0.01, czr, S, Math.PI / 2);
    sb(w + 0.22, 0.27, 0.06, M.trim, cx, y0 + rh + 0.125, cz - 0.02);
    // split AC + outdoor unit
    const ac = grp(cx, y0 + 2.95, bz - 0.25, Math.PI); sb(1.0, 0.3, 0.22, std('#f8f9fa', 0.35), 0, 0, 0, ac); sb(0.92, 0.04, 0.05, std('#495057'), 0, -0.12, 0.1, ac); sb(0.1, 0.035, 0.01, new THREE.MeshBasicMaterial({color: '#4dabf7'}), 0.36, 0.04, 0.115, ac);
    sb(0.8, 0.55, 0.3, std('#f1f3f5', 0.5), cx + 1.2, y0 + 2.2, bz + 0.4); };
  const sign = (w, mat, x, y, z) => { sb(w + 0.1, 0.52, 0.05, std('#ffffff', 0.5), x, y, z + 0.03); vplane(w, 0.46, mat, x, y, z, Math.PI); };
  const plaque = (text, bg) => board(1024, 200, bg, [{text, y: 104, color: '#fff', font: `900 110px ${FONT}`}]);
  // student desk + chair (origin = the seat; the student faces local +z)
  const seatCols = ['#1c7ed6', '#2f9e44', '#e8590c', '#f08c00'].map((c) => std(c, 0.45)), bagCols = ['#1c7ed6', '#e8590c', '#7048e8', '#c2255c', '#2b8a3e'].map((c) => std(c, 0.6));
  const desk = (x, y, z, ry, seed) => { const g = grp(x, y, z, ry);
    sb(0.66, 0.03, 0.46, M.lam, 0, 0.66, 0.5, g); sb(0.6, 0.015, 0.36, M.steel, 0, 0.54, 0.52, g);
    for (const [a, b] of [[-0.3, 0.3], [0.3, 0.3], [-0.3, 0.7], [0.3, 0.7]]) sb(0.03, 0.64, 0.03, M.steel, a, 0.32, b, g);
    const sc = seatCols[Math.floor(random('ch' + seed) * 4)]; sb(0.38, 0.035, 0.36, sc, 0, 0.4, 0.02, g); sb(0.36, 0.28, 0.03, sc, 0, 0.66, -0.17, g);
    for (const [a, b] of [[-0.16, 0.15], [0.16, 0.15], [-0.16, -0.14], [0.16, -0.14]]) sb(0.025, 0.4, 0.025, M.steel, a, 0.2, b, g);
    sb(0.21, 0.01, 0.29, std('#ffffff', 0.9), 0.02, 0.682, 0.48, g); sb(0.17, 0.025, 0.23, bagCols[Math.floor(random('bk' + seed) * 5)], -0.2, 0.69, 0.52, g); sb(0.008, 0.008, 0.15, std('#fab005', 0.5), 0.1, 0.692, 0.46, g); sb(0.16, 0.04, 0.06, std('#e64980', 0.6), 0.2, 0.7, 0.62, g); sb(0.3, 0.34, 0.14, bagCols[Math.floor(random('bg' + seed) * 5)], 0, 0.5, -0.27, g); return g; };
  const whiteboard = (x, y, z, ry, rows, title, w = 3.0) => { const g = grp(x, y, z, ry); sb(w + 0.1, 1.25, 0.04, M.alu, 0, 0, -0.01, g);
    vplane(w, 1.15, board(1024, 384, '#fbfbfb', [{text: title, y: 52, color: '#c92a2a', font: `700 44px ${FONT}`}, ...rows.map(([t, c], i) => ({text: t, y: 150 + i * 130, color: c, font: `900 96px ${FONT}`}))]), 0, 0, 0.012, 0, g);
    sb(w * 0.8, 0.03, 0.1, M.alu, 0, -0.66, 0.06, g); return g; };
  const teacherDesk = (x, z, ry) => { const g = grp(x, Y0, z, ry); sb(1.3, 0.05, 0.7, M.wood, 0, 0.74, 0, g); sb(0.36, 0.72, 0.66, std('#a9773f', 0.6), -0.5, 0.37, 0, g); sb(0.04, 0.72, 0.66, std('#a9773f', 0.6), 0.6, 0.37, 0, g);
    sb(0.32, 0.09, 0.24, std('#1864ab', 0.6), 0.25, 0.8, -0.05, g); cyl(0.045, 0.045, 0.13, std('#495057'), -0.4, 0.83, -0.15, g); sb(0.5, 0.08, 0.48, M.dark, 0, 0.48, -0.62, g); sb(0.46, 0.6, 0.07, M.dark, 0, 0.85, -0.84, g); };
  // ---- ground floor: three classrooms + the school clinic ----
  const CL = [[-49, -43, 'الصف الأول', '#2b8a3e', [['أ  ب  ت  ث', '#1c3faa'], ['أَرْنَب 🐇', '#2b8a3e']], 'حرف الألف', 0.95],
    [-43, -37, 'الصف الثاني', '#1c7ed6', [['٢ + ٣ = ٥', '#1c3faa'], ['٤ + ١ = ٥', '#c92a2a']], 'الجمع', 1.1],
    [-37, -31, 'الصف الثالث', '#e8590c', [['١٢ × ٣ = ٣٦', '#1c3faa'], ['٩ × ٤ = ٣٦', '#2b8a3e']], 'جدول الضرب', 1.25]];
  const corkTex = canvasTex(512, 320, (c) => { c.fillStyle = '#c79a63'; c.fillRect(0, 0, 512, 320); c.strokeStyle = '#8d6e46'; c.lineWidth = 16; c.strokeRect(0, 0, 512, 320);
    [[30, 30, 150, 110, '#ffffff', 'نجمة الأسبوع ⭐'], [200, 40, 130, 100, '#ffec99', 'جدول الحصص'], [350, 30, 130, 120, '#d0ebff', 'رسمتي'], [40, 170, 200, 120, '#d3f9d8', 'النظافة من الإيمان'], [270, 180, 200, 110, '#ffe3e3', 'أذكار الصباح']]
      .forEach(([x, y, w, h, col, s]) => { c.fillStyle = col; c.fillRect(x, y, w, h); c.fillStyle = '#343a40'; c.font = `700 20px ${FONT}`; c.textAlign = 'center'; c.direction = 'rtl'; c.fillText(s, x + w / 2, y + h / 2 + 6); }); });
  CL.forEach(([x0, x1, name, bg, rows, title, ks], ci) => {
    room(x0, x1, Y0, true, false, ci === 0, false);
    whiteboard(x0 + 0.14, Y0 + 1.55, 23, Math.PI / 2, rows, title);
    teacherDesk(x0 + 1.25, 25.6, Math.PI / 2);
    vplane(2.2, 1.3, new THREE.MeshStandardMaterial({map: corkTex, roughness: 0.9}), x1 - 0.13, Y0 + 1.75, 23.2, -Math.PI / 2);
    sign(2.4, plaque(name, bg), (x0 + x1) / 2, Y0 + rh - 0.45, fz - 0.16);
    for (let c = 0; c < 3; c++) for (let rw = 0; rw < 3; rw++) { const x = x0 + 2.75 + c * 1.3, z = 20.7 + rw * 1.75, i = c * 3 + rw;
      desk(x, Y0, z, -Math.PI / 2, ci + '_' + i);
      if (random('sk' + ci + i) < 0.82) seated(person(random('kk' + ci + i) < 0.74 ? 'boy' : 'girl', 'sk' + ci + '_' + i, x - 0.05, Y0 + 0.42, z, -Math.PI / 2, {sit: true, s: ks, arms: [-0.9, -0.95]})); }
    walker(person(['shemagh', 'ghutra', 'thobe'][ci], 'stch' + ci, x0 + 0.9, Y0, 24.2, Math.PI / 2), [[x0 + 0.9, 24.2, Math.PI / 2, 4, 'talk'], [x0 + 0.9, 22.9, -Math.PI / 2, 3, 'point'], [x0 + 1.4, 21.58, Math.PI / 2, 1.5, 'talk'], [x0 + 4.3, 21.58, 0, 3, 'talk']]);
  });
  // clinic: couch with paper roll, curtain, medicine cabinet with the red crescent, sink, scale; nurse with a pupil
  { const x0 = -31, x1 = -26.5, cx = (x0 + x1) / 2; room(x0, x1, Y0, true, true);
    const c = grp(cx - 0.5, Y0, 25.6); sb(1.9, 0.12, 0.7, std('#4dabf7', 0.5), 0, 0.62, 0, c); sb(1.8, 0.01, 0.55, std('#ffffff', 0.9), 0, 0.69, 0, c); sb(0.36, 0.1, 0.5, std('#ffffff', 0.8), -0.78, 0.76, 0, c);
    for (const [a, b] of [[-0.85, -0.28], [0.85, -0.28], [-0.85, 0.28], [0.85, 0.28]]) sb(0.04, 0.6, 0.04, M.steel, a, 0.3, b, c);
    sb(2.4, 0.03, 0.03, M.steel, cx - 0.5, Y0 + 3.4, 24.6); sb(0.03, 2.7, 1.4, std('#a5d8ff', 0.9), cx + 0.75, Y0 + 2.0, 25.3);
    const mc = grp(x1 - 0.3, Y0, 22); sb(0.5, 1.6, 1.2, std('#f8f9fa', 0.4), 0, 1.3, 0, mc); sb(0.01, 1.5, 1.1, M.glass, -0.26, 1.3, 0, mc);
    for (const y of [0.8, 1.15, 1.5, 1.85]) for (const [i, z] of [-0.35, -0.12, 0.12, 0.35].entries()) sb(0.12, 0.14, 0.1, std(['#ffffff', '#ffe3e3', '#d0ebff', '#d3f9d8'][(i + Math.round(y * 10)) % 4], 0.5), -0.05, y, z, mc);
    vplane(0.36, 0.36, new THREE.MeshBasicMaterial({map: canvasTex(256, 256, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#e03131'; g.beginPath(); g.arc(128, 128, 92, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(163, 120, 76, 0, 7); g.fill(); })}), -0.27, 2.3, 0, -Math.PI / 2, mc);
    sb(0.45, 0.06, 0.6, std('#f1f3f5', 0.3), x0 + 0.35, Y0 + 0.82, 23.6); sb(0.4, 0.8, 0.5, std('#dee2e6', 0.5), x0 + 0.35, Y0 + 0.4, 23.6);
    sign(3.2, plaque('✚ العيادة المدرسية', '#c92a2a'), cx, Y0 + rh - 0.45, fz - 0.16);
    seated(person('boy', 'clinicboy', cx - 0.2, Y0 + 0.68, 25.3, Math.PI, {sit: true, s: 1.15, arms: [-0.5, -0.5]}), 'idle'); sb(0.1, 0.06, 0.08, std('#f8f9fa', 0.6), cx - 0.27, Y0 + 0.7, 24.95);
    seated(person('nurse', 'snurse', cx - 0.05, Y0, 24.2, 0, {arms: [-1.2, -1.1]}), 'lab'); }
  // corridor: tiled floor, canopy slab, columns with green plinths
  const cX0 = -49.12, cX1 = -24.38, colX = [-49, -43, -37, -31, -26.5, -24.5];
  plane(cX1 - cX0, fz - cz, std('#d9d2c3', 0.6), (cX0 + cX1) / 2, 0.04, (cz + fz) / 2, S);
  sb(cX1 - cX0, 0.25, fz - cz, M.slab, (cX0 + cX1) / 2, Y0 + rh + 0.125, (cz + fz) / 2);
  for (const x of colX) { sb(0.36, rh, 0.36, M.ext, x, Y0 + rh / 2, cz + 0.2); sb(0.4, 0.6, 0.4, M.trim, x, Y0 + 0.3, cz + 0.2); }
  // ---- upper floor: library, science lab, computer lab ----
  room(-49, -41, Y1, true, false, true); room(-41, -33, Y1, true, false); room(-33, -26.5, Y1, true, true);
  { const spines = canvasTex(512, 128, (c) => { c.fillStyle = '#5c3d22'; c.fillRect(0, 0, 512, 128); let x = 0, i = 0; const cs = ['#c92a2a', '#1864ab', '#2b8a3e', '#e67700', '#5f3dc4', '#0b7285', '#a61e4d', '#343a40', '#f1f3f5', '#fab005'];
      while (x < 512) { const w = 8 + random('sp' + i) * 14, h = 84 + random('sh' + i) * 40; c.fillStyle = cs[Math.floor(random('sc' + i) * cs.length)]; c.fillRect(x, 128 - h, w - 1, h); x += w; i++; } }, true); spines.repeat.set(4, 1);
    const books = new THREE.MeshStandardMaterial({map: spines, roughness: 0.8});
    const shelf = (x, z, ry, w = 2.2, h = 2.1) => { const g = grp(x, Y1, z, ry); sb(w, h, 0.03, M.wood, 0, h / 2, -0.15, g); for (const sx of [-w / 2, w / 2]) sb(0.04, h, 0.32, M.wood, sx, h / 2, 0, g);
      for (let i = 0; i < 5; i++) { const y = 0.06 + i * (h - 0.1) / 4.6; sb(w, 0.03, 0.32, M.wood, 0, y, 0, g); if (i < 4) vplane(w - 0.06, 0.34, books, 0, y + 0.19, 0, 0, g); } };
    for (const z of [21.2, 24.4]) { shelf(-48.7, z, Math.PI / 2); shelf(-41.3, z, -Math.PI / 2); }
    for (const [x, ti] of [[-46.4, 0], [-43.6, 1]]) { cyl(0.6, 0.6, 0.04, M.lam, x, Y1 + 0.72, 22.3, S, 24); cyl(0.05, 0.05, 0.7, M.steel, x, Y1 + 0.36, 22.3);
      for (let j = 0; j < 2; j++) { const a = j * Math.PI + 0.6 + ti * 1.57; const px = x + Math.cos(a) * 0.85, pz = 22.3 + Math.sin(a) * 0.85; chair(px, Y1, pz, -a - Math.PI / 2, M.wood); seated(person(random('lk' + ti + j) < 0.6 ? 'boy' : 'girl', 'lk' + ti + j, px, Y1 + 0.43, pz, -a - Math.PI / 2, {sit: true, s: 1.15, arms: [-1.0, -1.0]}), 'read');
        const bk = sb(0.26, 0.02, 0.2, std('#fbfbf5', 0.9), x + Math.cos(a) * 0.36, Y1 + 0.75, 22.3 + Math.sin(a) * 0.36); bk.rotation.y = -a; } }
    const ld = grp(-43.5, Y1, 25.4); sb(1.6, 1.0, 0.6, M.wood, 0, 0.5, 0, ld); sb(1.7, 0.04, 0.7, M.lam, 0, 1.02, 0, ld); seated(person('ghutra', 'libr', -43.5, Y1, 25.95, Math.PI, {arms: [-1.0, -1.0]}), 'type');
    sign(2.9, plaque('📚 المكتبة', '#5f3dc4'), -45, Y1 + rh - 0.45, fz - 0.16);
    // science lab: two island benches (black tops, sinks, gooseneck taps), glassware, periodic table, fume hood, skeleton model
    for (const z of [22, 24.6]) { const g = grp(-37, Y1, z); sb(4.0, 0.86, 0.9, std('#f1f3f5', 0.6), 0, 0.44, 0, g); sb(4.1, 0.05, 1.0, std('#212529', 0.4), 0, 0.9, 0, g); sb(0.4, 0.06, 0.34, M.steel, 1.55, 0.9, 0, g);
      cyl(0.015, 0.015, 0.4, M.steel, 1.55, 1.12, -0.3, g); for (const [k, col] of ['#40c057', '#4dabf7', '#e64980', '#fab005'].entries()) { cyl(0.05, 0.05, 0.12, M.glass, -1.4 + k * 0.45, 0.99, 0.1, g); cyl(0.046, 0.046, 0.07, new THREE.MeshBasicMaterial({color: col}), -1.4 + k * 0.45, 0.96, 0.1, g); } }
    vplane(2.6, 1.5, new THREE.MeshBasicMaterial({map: canvasTex(512, 300, (c) => { c.fillStyle = '#f8f9fa'; c.fillRect(0, 0, 512, 300); c.fillStyle = '#212529'; c.font = `700 26px ${FONT}`; c.textAlign = 'center'; c.fillText('الجدول الدوري', 256, 28); const cs = ['#ffc9c9', '#ffe066', '#b2f2bb', '#a5d8ff', '#d0bfff', '#ffd8a8'];
      for (let y = 0; y < 7; y++) for (let x = 0; x < 18; x++) { if (y === 0 && x > 0 && x < 17) continue; if ((y === 1 || y === 2) && x > 1 && x < 12) continue; c.fillStyle = cs[(x + y * 3) % 6]; c.fillRect(14 + x * 27.4, 46 + y * 34, 25, 31); } })}), -40.87, Y1 + 2.0, 23.2, Math.PI / 2);
    sb(0.8, 0.9, 1.4, std('#e9ecef', 0.6), -33.55, Y1 + 0.45, 25.6); sb(0.7, 1.2, 1.3, std('#dee2e6', 0.5), -33.5, Y1 + 1.5, 25.6);
    for (const [i, [dx, z]] of [[-1.4, 21.3], [-0.2, 21.3], [0.9, 21.3], [-0.8, 23.9], [0.6, 23.9]].entries()) goggles(seated(person(random('sl' + i) < 0.7 ? 'boy' : 'girl', 'sl' + i, -37 + dx, Y1, z, 0, {s: 1.2, arms: [-1.1, -0.9]}), 'lab'));
    walker(person('shemagh', 'scit', -34.7, Y1, 23.3, -Math.PI / 2), [[-34.7, 23.3, Math.PI, 3, 'talk'], [-37, 23.3, Math.PI, 3, 'talk'], [-39.6, 23.3, -Math.PI / 2, 3, 'point']]);
    sign(2.9, plaque('🧪 مختبر العلوم', '#0b7285'), -37, Y1 + rh - 0.45, fz - 0.16);
    // computer lab: desks along both side walls with monitors, keyboards, towers; pupils typing
    const scr = (seed) => new THREE.MeshBasicMaterial({map: canvasTex(256, 160, (c) => { c.fillStyle = '#1b2433'; c.fillRect(0, 0, 256, 160); c.fillStyle = '#2f6fd6'; c.fillRect(0, 0, 256, 16); const cs = ['#f59f00', '#4c6ef5', '#be4bdb', '#12b886', '#fa5252']; for (let i = 0; i < 6; i++) { c.fillStyle = cs[Math.floor(random(seed + i) * 5)]; c.fillRect(20 + (i % 2) * 14, 28 + i * 21, 90 + random(seed + 'w' + i) * 100, 16); } })});
    const screens = [scr('a'), scr('b'), scr('c')];
    for (const [si, x] of [-32.5, -27].entries()) { sb(0.8, 0.04, 6.4, M.lam, x, Y1 + 0.74, 23);
      [20.6, 22.2, 23.8, 25.4].forEach((z, i) => { const g = grp(x + (si ? 0.15 : -0.15), Y1 + 0.76, z, si ? -Math.PI / 2 : Math.PI / 2);
        sb(0.56, 0.36, 0.03, std('#16181d', 0.35), 0, 0.38, -0.05, g); vplane(0.52, 0.32, screens[(i + si) % 3], 0, 0.38, -0.034, 0, g); sb(0.05, 0.26, 0.04, M.dark, 0, 0.16, -0.08, g); sb(0.44, 0.02, 0.15, std('#343a40'), 0, 0.015, 0.22, g); sb(0.2, 0.005, 0.18, std('#1864ab', 0.8), 0.36, 0.005, 0.24, g); sb(0.06, 0.025, 0.1, M.dark, 0.36, 0.02, 0.24, g); sb(0.18, 0.42, 0.42, M.dark, -0.42, -0.25, -0.05, g);
        officeChair(x + (si ? -0.75 : 0.75), Y1, z, si ? Math.PI / 2 : -Math.PI / 2);
        if (i < 3) { const pk = seated(person(random('ck' + si + i) < 0.7 ? 'boy' : 'girl', 'ck' + si + i, x + (si ? -0.75 : 0.75), Y1 + 0.47, z, si ? Math.PI / 2 : -Math.PI / 2, {sit: true, s: 1.15, arms: [-1.15, -1.15]}), 'type'); if (random('hp' + si + i) < 0.5) headphones(pk); } }); }
    sign(2.9, plaque('💻 معمل الحاسب', '#1864ab'), -29.75, Y1 + rh - 0.45, fz - 0.16); }
  // upper balcony (parapet + green rail), roof slab, parapet, water tanks, condensers; the stairwell at the east end
  sb(cX1 - cX0, 0.6, 0.16, M.ext, (cX0 + cX1) / 2, Y1 + 0.3, cz + 0.08); sb(cX1 - cX0, 0.06, 0.08, std('#2b5d3a', 0.5, 0.4), (cX0 + cX1) / 2, Y1 + 1.1, cz + 0.08);
  for (let x = cX0 + 0.3; x < cX1; x += 0.3) sb(0.03, 0.5, 0.03, std('#2b5d3a', 0.5, 0.4), x, Y1 + 0.85, cz + 0.08);
  for (const x of colX) sb(0.36, rh, 0.36, M.ext, x, Y1 + rh / 2, cz + 0.2);
  sb(cX1 - cX0, 0.25, fz - cz, M.slab, (cX0 + cX1) / 2, Y1 + rh + 0.125, (cz + fz) / 2); sb(cX1 - cX0, 0.27, 0.06, M.trim, (cX0 + cX1) / 2, Y1 + rh + 0.125, cz - 0.02);
  for (const z of [cz, bz + 0.1]) sb(cX1 - cX0, 0.8, 0.15, M.ext, (cX0 + cX1) / 2, Y1 + rh + 0.65, z);
  for (const x of [cX0, cX1]) sb(0.15, 0.8, bz - cz, M.ext, x, Y1 + rh + 0.65, (cz + bz) / 2);
  for (const x of [-46, -43.5, -41]) { cyl(0.6, 0.6, 1.5, std('#f8f9fa', 0.4), x, Y1 + rh + 1.0, 25); cyl(0.3, 0.62, 0.2, std('#f8f9fa', 0.4), x, Y1 + rh + 1.85, 25); }
  for (const x of [-37, -35, -33, -31, -29]) sb(0.8, 0.6, 0.35, std('#f1f3f5', 0.5), x, Y1 + rh + 0.55, 24.8);
  sb(0.25, Y1 + rh, bz - fz, M.ext, -24.5, (Y1 + rh) / 2, (fz + bz) / 2); sb(2, Y1 + rh, 0.25, M.ext, -25.5, (Y1 + rh) / 2, bz);
  sb(0.22, rh, bz - fz, M.paint, -26.5, Y1 + rh / 2, (fz + bz) / 2);
  for (let i = 0; i < 20; i++) sb(1.6, 0.18, 0.34, std('#d8d2c4', 0.7), -25.5, Y0 + 0.09 + i * 0.19, fz + 0.6 + i * 0.32);
  sb(2.25, 0.25, bz - fz, M.slab, -25.5, Y1 + rh + 0.125, (fz + bz) / 2);
  // main sign on the roof parapet
  { const g = grp(-37.4, Y1 + rh + 1.45, cz - 0.12); sb(12.2, 1.5, 0.12, std('#ffffff', 0.5), 0, 0, 0.05, g);
    vplane(12, 1.4, board(1800, 300, '#2b8a3e', [{text: 'مدرسة شرحوت الابتدائية', y: 128, color: '#fff', font: `900 126px ${FONT}`}, {text: 'مدينة شرحوت', y: 236, color: '#ffe066', font: `700 60px ${FONT}`}]), 0, 0, -0.02, Math.PI, g);
    for (const x of [-5, 0, 5]) sb(0.12, 0.5, 0.12, M.steel, x, -0.9, 0.12, g); }
  // ---- canteen wing: service window with a steel counter, menu board, shelves of snacks, drinks fridge ----
  { const x0 = -24, x1 = -17.6, z0 = 19.6, z1 = 26.6, cx = (x0 + x1) / 2, H = 3.4;
    plane(x1 - x0, z1 - z0, M.floor, cx, Y0 + 0.004, (z0 + z1) / 2, S);
    wallX(x0, x1, z0, 0, H, [[cx - 0.6, 2.8, 0.95, 1.25]], 1, false);
    sb(x1 - x0, H, 0.25, M.ext, cx, H / 2, z1); for (const x of [x0, x1]) sb(0.25, H, z1 - z0, M.ext, x, H / 2, (z0 + z1) / 2);
    sb(x1 - x0 + 0.6, 0.3, z1 - z0 + 1.2, M.slab, cx, H + 0.15, (z0 + z1) / 2 - 0.5); sb(x1 - x0 + 0.62, 0.32, 0.06, M.trim, cx, H + 0.15, z0 - 1.12);
    sb(3.0, 0.05, 0.5, M.steel, cx - 0.6, 0.96, z0 - 0.25); sb(3.0, 0.22, 0.2, std('#adb5bd', 0.4, 0.5), cx - 0.6, 2.32, z0 - 0.12);
    vplane(3.2, 0.6, plaque('🥪 المقصف المدرسي', '#e67700'), cx - 0.6, 2.75, z0 - 0.14, Math.PI);
    vplane(0.75, 0.95, new THREE.MeshBasicMaterial({map: canvasTex(512, 640, (c) => { c.fillStyle = '#1f3d2b'; c.fillRect(0, 0, 512, 640); c.strokeStyle = '#c9a227'; c.lineWidth = 12; c.strokeRect(8, 8, 496, 624); c.textAlign = 'center'; c.direction = 'rtl'; c.fillStyle = '#ffe066'; c.font = `900 60px ${FONT}`; c.fillText('المقصف', 256, 80);
      c.font = `700 38px ${FONT}`; [['ساندويتش جبن', '٢'], ['ساندويتش زعتر', '٢'], ['عصير برتقال', '١'], ['حليب', '١'], ['ماء', '١'], ['كيك', '١'], ['تفاح', '١']].forEach(([n, p], i) => { c.textAlign = 'right'; c.fillStyle = '#fff'; c.fillText(n, 470, 160 + i * 66); c.textAlign = 'left'; c.fillStyle = '#ffe066'; c.fillText(p + ' ر', 40, 160 + i * 66); }); })}), x0 + 0.55, 1.55, z0 - 0.14, Math.PI);
    for (const [i, y] of [0.6, 1.1, 1.6].entries()) { sb(2.6, 0.03, 0.4, M.steel, cx - 0.6, y, z1 - 0.45); for (let j = 0; j < 12; j++) sb(0.13, 0.19, 0.08, std(['#e03131', '#fab005', '#1c7ed6', '#2f9e44', '#f76707'][(j + i * 2) % 5], 0.5), cx - 1.8 + j * 0.22, y + 0.11, z1 - 0.45); }
    sb(0.75, 1.9, 0.7, std('#f8f9fa', 0.4), x1 - 0.55, 0.95, z1 - 0.6); sb(0.62, 1.6, 0.02, new THREE.MeshBasicMaterial({color: '#e7f5ff'}), x1 - 0.55, 1.0, z1 - 0.96);
    walker(person('taqiyah', 'cw', cx - 0.6, Y0, z0 + 0.65, Math.PI), [[cx - 1.5, z0 + 0.65, Math.PI, 2.5, 'serve'], [cx + 0.3, z0 + 0.65, Math.PI, 2, 'serve'], [cx - 0.6, z1 - 1.0, 0, 2, 'reach']], 0.7);
    for (let i = 0; i < 4; i++) seated(person(random('cq' + i) < 0.7 ? 'boy' : 'girl', 'cq' + i, cx - 0.8 + (i % 2) * 0.15, 0.05, z0 - 0.75 - i * 0.65, 0, {s: 1.1}), i ? 'idle' : 'lab'); }
  // ---- realism pass: clocks, blinds, projectors, lockers, posters; library corner; lab equipment; computer-lab screen; canteen + shade ----
  const blindM = new THREE.MeshStandardMaterial({roughness: 0.9, map: canvasTex(64, 128, (c) => { c.fillStyle = '#efe6d2'; c.fillRect(0, 0, 64, 128); c.fillStyle = '#d6cbb3'; for (let y = 0; y < 128; y += 8) c.fillRect(0, y, 64, 2); })});
  const clockM = new THREE.MeshBasicMaterial({map: canvasTex(128, 128, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#212529'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.save(); c.translate(64, 64); c.rotate(a); c.fillRect(-2, -58, 4, i % 3 ? 8 : 14); c.restore(); }
    c.strokeStyle = '#212529'; c.lineCap = 'round'; c.lineWidth = 6; c.beginPath(); c.moveTo(64, 64); c.lineTo(64, 30); c.stroke(); c.lineWidth = 4; c.beginPath(); c.moveTo(64, 64); c.lineTo(98, 74); c.stroke(); c.strokeStyle = '#e03131'; c.lineWidth = 2; c.beginPath(); c.moveTo(64, 64); c.lineTo(40, 102); c.stroke(); })});
  const clock = (x, y, z, ry) => { const g = grp(x, y, z, ry); cyl(0.2, 0.2, 0.04, M.dark, 0, 0, 0, g, 24).rotation.x = Math.PI / 2; const f = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24), clockM); f.position.z = 0.022; g.add(f); return g; };
  const poster = (w, h, bg, title, items, x, y, z, ry) => vplane(w, h, new THREE.MeshBasicMaterial({map: canvasTex(256, Math.round(256 * h / w), (c) => { const H = c.canvas.height; c.fillStyle = bg; c.fillRect(0, 0, 256, H); c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(4, 4, 248, H - 8);
    c.textAlign = 'center'; c.direction = 'rtl'; c.fillStyle = '#fff'; c.font = `900 30px ${FONT}`; c.fillText(title, 128, 48); c.font = `700 21px ${FONT}`; items.forEach((it, i) => { c.fillStyle = i % 2 ? '#ffe066' : '#fff'; c.fillText(it, 128, 100 + i * ((H - 120) / Math.max(1, items.length))); }); })}), x, y, z, ry);
  const extinguisher = (x, y, z) => { cyl(0.08, 0.08, 0.5, std('#e03131', 0.35), x, y + 0.3, z); cyl(0.03, 0.04, 0.08, M.dark, x, y + 0.59, z); sb(0.14, 0.03, 0.03, M.dark, x, y + 0.64, z); };
  const potPlant = (x, y, z) => { cyl(0.16, 0.12, 0.32, std('#b5651d', 0.8), x, y + 0.16, z); for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), std(k % 2 ? '#2f9e44' : '#37b24d', 0.7)); l.scale.set(0.09, 0.28, 0.05); l.position.set(x + Math.cos(k) * 0.08, y + 0.55, z + Math.sin(k) * 0.08); l.rotation.set(Math.sin(k) * 0.5, k, Math.cos(k) * 0.5); S.add(l); } };
  // classrooms
  const RULES = ['قوانين الفصل', ['احترم زميلك 🤝', 'ارفع يدك ✋', 'حافظ على النظافة', 'انتبه للمعلم 👀']];
  const TOPIC = [['الحروف', ['أ ب ت ث', 'ج ح خ د', 'ذ ر ز س']], ['الأرقام', ['١ ٢ ٣ ٤ ٥', '٦ ٧ ٨ ٩ ١٠', '+ − = ✓']], ['جدول الضرب', ['٢ × ٢ = ٤', '٣ × ٣ = ٩', '٤ × ٤ = ١٦']]];
  CL.forEach(([x0, x1, , bg], ci) => { const w = x1 - x0;
    clock(x0 + 0.13, Y0 + 2.85, 23, Math.PI / 2);
    for (const f of [0.29, 0.71]) sb(1.85, 0.6, 0.03, blindM, x0 + w * f, Y0 + 2.2, bz - 0.2);
    { const pj = grp(x0 + 3.2, Y0 + rh, 23); cyl(0.025, 0.025, 0.35, M.steel, 0, -0.18, 0, pj); sb(0.34, 0.12, 0.3, std('#f1f3f5', 0.4), 0, -0.4, 0, pj); cyl(0.045, 0.045, 0.04, M.dark, -0.18, -0.4, 0, pj, 12).rotation.z = Math.PI / 2; }
    { const lk = grp(x1 - 0.42, Y0, 26.3); sb(0.6, 1.8, 1.0, std('#adb5bd', 0.4, 0.5), 0, 0.9, 0, lk); sb(0.01, 1.7, 0.01, M.dark, -0.305, 0.9, 0, lk);
      for (const z of [-0.07, 0.07]) sb(0.02, 0.14, 0.02, M.dark, -0.31, 0.95, z, lk); for (let k = 0; k < 6; k++) sb(0.01, 0.02, 0.3, M.dark, -0.305, 1.5 + (k % 3) * 0.05, k < 3 ? -0.25 : 0.25, lk); }
    cyl(0.15, 0.12, 0.42, std('#2f9e44', 0.6), x0 + 0.45, Y0 + 0.21, 26.5);
    sb(0.34, 0.02, 0.24, M.dark, x0 + 1.3, Y0 + 0.775, 25.4); sb(0.015, 0.22, 0.34, M.dark, x0 + 1.46, Y0 + 0.89, 25.4); vplane(0.3, 0.19, new THREE.MeshBasicMaterial({color: '#a5d8ff'}), x0 + 1.45, Y0 + 0.89, 25.4, -Math.PI / 2);
    poster(0.8, 1.1, bg, TOPIC[ci][0], TOPIC[ci][1], x1 - 0.125, Y0 + 1.75, 20.4, -Math.PI / 2);
    poster(0.8, 1.1, '#343a40', RULES[0], RULES[1], x1 - 0.125, Y0 + 1.75, 25.2, -Math.PI / 2);
    extinguisher(x0 + 0.35, Y0, 19.35);
  });
  // library: reading rug + bean bags, librarian's computer and globe, book cart, «اقرأ» poster, plant
  { plane(2.3, 1.5, new THREE.MeshStandardMaterial({roughness: 1, map: canvasTex(256, 168, (c) => { c.fillStyle = '#c92a2a'; c.fillRect(0, 0, 256, 168); c.strokeStyle = '#ffe066'; c.lineWidth = 10; c.strokeRect(12, 12, 232, 144); c.fillStyle = '#1864ab'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(40 + i * 44, 84, 14, 0, 7); c.fill(); } })}), -46.6, Y1 + 0.012, 25.9, S);
    for (const [x, z, col] of [[-47.3, 25.8, '#fab005'], [-46.0, 26.1, '#4dabf7']]) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), std(col, 0.85)); b.scale.set(0.36, 0.24, 0.36); b.position.set(x, Y1 + 0.2, z); b.castShadow = true; S.add(b); }
    const ry = Math.PI / 2 + 0.5; seated(person('girl', 'lbean', -47.3, Y1 + 0.38, 25.8, ry, {sit: true, s: 1.15, arms: [-1.1, -1.1]}), 'read');
    sb(0.2, 0.26, 0.03, std('#5f3dc4', 0.6), -47.3 + Math.sin(ry) * 0.3, Y1 + 0.62, 25.8 + Math.cos(ry) * 0.3).rotation.y = ry;
    sb(0.5, 0.32, 0.03, M.dark, -43.1, Y1 + 1.27, 25.25); vplane(0.46, 0.28, new THREE.MeshBasicMaterial({color: '#d0ebff'}), -43.1, Y1 + 1.27, 25.27, 0); sb(0.05, 0.12, 0.05, M.dark, -43.1, Y1 + 1.1, 25.23); sb(0.4, 0.02, 0.14, M.dark, -43.1, Y1 + 1.05, 25.55);
    { const gl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), new THREE.MeshStandardMaterial({roughness: 0.5, map: canvasTex(256, 128, (c) => { c.fillStyle = '#1c7ed6'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#69db7c'; for (const [x, y, rx, ry2] of [[50, 40, 26, 18], [70, 85, 14, 26], [130, 38, 30, 16], [140, 80, 18, 24], [200, 45, 34, 20], [215, 95, 16, 10]]) { c.beginPath(); c.ellipse(x, y, rx, ry2, 0.3, 0, 7); c.fill(); } })}));
      gl.position.set(-44.0, Y1 + 1.3, 25.35); gl.rotation.z = 0.4; S.add(gl); cyl(0.06, 0.08, 0.03, M.wood, -44.0, Y1 + 1.06, 25.35); cyl(0.01, 0.01, 0.12, M.steel, -44.0, Y1 + 1.12, 25.35); }
    for (let k = 0; k < 4; k++) sb(0.22 - k * 0.02, 0.04, 0.16, std(['#c92a2a', '#1864ab', '#2b8a3e', '#e67700'][k], 0.6), -42.85, Y1 + 1.06 + k * 0.04, 25.4);
    { const bc = grp(-42.2, Y1, 20.6, Math.PI / 2); for (const y of [0.3, 0.7]) { sb(0.9, 0.04, 0.4, M.wood, 0, y, 0, bc); for (let k = 0; k < 11; k++) sb(0.06, 0.2 + random('bc' + y + k) * 0.08, 0.26, std(['#c92a2a', '#1864ab', '#2b8a3e', '#e67700', '#5f3dc4'][k % 5], 0.6), -0.38 + k * 0.075, y + 0.13, 0, bc); }
      for (const x of [-0.43, 0.43]) sb(0.03, 0.8, 0.4, M.wood, x, 0.45, 0, bc); for (const [x, z] of [[-0.38, -0.15], [0.38, -0.15], [-0.38, 0.15], [0.38, 0.15]]) cyl(0.04, 0.04, 0.03, M.dark, x, 0.05, z, bc, 10).rotation.x = Math.PI / 2; }
    poster(1.0, 1.3, '#5f3dc4', '📖 اقرأ', ['القراءة غذاء العقل', 'استعر كتابًا', 'كل أسبوع'], -45, Y1 + 1.8, bz - 0.14, Math.PI);
    potPlant(-41.6, Y1, 26.4); }
  // science lab: microscopes, Bunsen burners (flickering flames), flasks, test-tube racks, a skeleton model, glassware cabinet, safety poster
  { const LY = Y1 + 0.925, bone = std('#f1ead8', 0.6), flames = [];
    const microscope = (x, z) => { const g = grp(x, LY, z, Math.PI); sb(0.13, 0.025, 0.17, M.dark, 0, 0.013, 0, g); sb(0.035, 0.24, 0.04, std('#f1f3f5', 0.4), 0, 0.14, -0.06, g); sb(0.11, 0.012, 0.1, M.dark, 0, 0.1, 0.01, g);
      const tb = cyl(0.022, 0.022, 0.17, std('#f1f3f5', 0.4), 0, 0.25, -0.01, g, 12); tb.rotation.x = 0.35; cyl(0.014, 0.014, 0.05, M.dark, 0, 0.35, -0.04, g, 10).rotation.x = 0.35; cyl(0.012, 0.012, 0.05, M.dark, 0, 0.15, 0.015, g, 8); };
    const burner = (x, z) => { cyl(0.05, 0.06, 0.02, M.dark, x, LY + 0.01, z); cyl(0.012, 0.012, 0.14, M.steel, x, LY + 0.09, z, S, 8);
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.018, 0.09, 10), new THREE.MeshBasicMaterial({color: '#74c0fc', transparent: true, opacity: 0.75})); f.position.set(x, LY + 0.205, z); S.add(f); flames.push(f);
      for (const a of [0, 2.1, 4.2]) cyl(0.004, 0.004, 0.2, M.steel, x + Math.cos(a) * 0.07, LY + 0.1, z + Math.sin(a) * 0.07, S, 4); sb(0.16, 0.004, 0.16, std('#adb5bd', 0.6, 0.5), x, LY + 0.2, z); };
    const flask = (x, z, col) => { cyl(0.012, 0.065, 0.13, M.glass, x, LY + 0.065, z, S, 16); cyl(0.032, 0.06, 0.05, new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: 0.8}), x, LY + 0.027, z, S, 16); cyl(0.013, 0.013, 0.06, M.glass, x, LY + 0.16, z, S, 10); };
    const rack = (x, z) => { sb(0.24, 0.06, 0.07, M.wood, x, LY + 0.06, z); for (let k = 0; k < 5; k++) cyl(0.011, 0.011, 0.13, new THREE.MeshBasicMaterial({color: ['#40c057', '#4dabf7', '#e64980', '#fab005', '#7950f2'][k]}), x - 0.09 + k * 0.045, LY + 0.09, z, S, 8); };
    microscope(-38.4, 21.75); burner(-37.2, 21.75); flask(-37.2, 21.75, '#e64980'); flask(-36.1, 21.75, '#40c057'); rack(-37.7, 21.9);
    microscope(-36.4, 24.35); burner(-37.8, 24.35); flask(-37.8, 24.35, '#4dabf7'); rack(-37.1, 24.5); flask(-36.9, 24.35, '#fab005');
    SA.push((t) => flames.forEach((f, i) => { f.scale.set(1, 0.85 + Math.sin(t * 23 + i * 2) * 0.12 + Math.sin(t * 37 + i) * 0.06, 1); }));
    { const k = grp(-40.25, Y1, 25.9, Math.PI / 2); cyl(0.2, 0.22, 0.04, M.dark, 0, 0.02, 0, k); cyl(0.015, 0.015, 1.6, M.steel, 0, 0.8, -0.12, k);
      const sk = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), bone); sk.position.set(0, 1.5, 0); k.add(sk); sb(0.07, 0.04, 0.06, bone, 0, 1.42, 0.03, k);
      for (const s2 of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), M.dark); e.position.set(s2 * 0.03, 1.51, 0.07); k.add(e); }
      cyl(0.015, 0.015, 0.55, bone, 0, 1.1, -0.02, k);
      for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.1 - Math.abs(i - 1.5) * 0.008, 0.008, 4, 18), bone); r.rotation.x = Math.PI / 2 + 0.2; r.scale.set(1, 0.75, 1); r.position.set(0, 1.3 - i * 0.055, 0.01); k.add(r); }
      sb(0.2, 0.08, 0.08, bone, 0, 0.82, 0, k);
      for (const s2 of [-1, 1]) { cyl(0.013, 0.011, 0.42, bone, s2 * 0.06, 0.58, 0, k); cyl(0.011, 0.009, 0.38, bone, s2 * 0.06, 0.18, 0, k); cyl(0.011, 0.01, 0.3, bone, s2 * 0.16, 1.2, 0, k).rotation.z = s2 * 0.15; cyl(0.009, 0.008, 0.27, bone, s2 * 0.19, 0.93, 0.02, k).rotation.z = s2 * 0.05; } }
    { const gc = grp(-33.38, Y1, 21.2); sb(0.45, 2.0, 1.3, std('#e9ecef', 0.5), 0, 1.0, 0, gc); sb(0.01, 1.4, 1.2, M.glass, -0.23, 1.25, 0, gc);
      for (const y of [0.75, 1.2, 1.65]) { sb(0.4, 0.02, 1.2, M.alu, 0, y, 0, gc); for (let k = 0; k < 5; k++) { cyl(0.04, 0.05, 0.14, M.glass, -0.05, y + 0.08, -0.45 + k * 0.22, gc, 10); cyl(0.038, 0.048, 0.06, new THREE.MeshBasicMaterial({color: ['#4dabf7', '#40c057', '#fab005', '#e64980', '#7950f2'][(k + Math.round(y * 10)) % 5]}), -0.05, y + 0.04, -0.45 + k * 0.22, gc, 10); } } }
    poster(1.0, 1.3, '#e67700', '⚠️ السلامة أولاً', ['البس النظارة 🥽', 'لا تلمس المواد', 'اغسل يديك 🧼'], -37, Y1 + 1.8, bz - 0.14, Math.PI);
    extinguisher(-40.6, Y1, 19.4); }
  // computer lab: projector screen with a lesson, ceiling projector, teacher desk + printer, cable trunking, teacher walking the aisle
  { vplane(2.5, 1.6, new THREE.MeshBasicMaterial({map: canvasTex(512, 328, (c) => { const gr = c.createLinearGradient(0, 0, 0, 328); gr.addColorStop(0, '#1864ab'); gr.addColorStop(1, '#4dabf7'); c.fillStyle = gr; c.fillRect(0, 0, 512, 328); c.textAlign = 'center'; c.direction = 'rtl'; c.fillStyle = '#fff'; c.font = `900 46px ${FONT}`; c.fillText('البرمجة للأطفال 💻', 256, 70);
      [['#fab005', 'تحرك ١٠ خطوات'], ['#40c057', 'كرر ٤ مرات'], ['#e64980', 'استدر ٩٠°']].forEach(([col, txt], i) => { c.fillStyle = col; c.fillRect(120, 110 + i * 64, 272, 50); c.fillStyle = '#212529'; c.font = `800 28px ${FONT}`; c.fillText(txt, 256, 145 + i * 64); }); })}), -29.75, Y1 + 2.3, 26.6, Math.PI);
    sb(2.7, 0.1, 0.1, std('#f8f9fa', 0.4), -29.75, Y1 + 3.15, 26.62);
    { const pj = grp(-29.75, Y1 + rh, 22.6); cyl(0.025, 0.025, 0.35, M.steel, 0, -0.18, 0, pj); sb(0.34, 0.12, 0.3, std('#f1f3f5', 0.4), 0, -0.4, 0, pj); cyl(0.045, 0.045, 0.04, M.dark, 0, -0.4, 0.17, pj, 12).rotation.x = Math.PI / 2; }
    sb(1.4, 0.04, 0.7, M.lam, -29.75, Y1 + 0.74, 25.4); for (const [x, z] of [[-30.4, 25.1], [-29.1, 25.1], [-30.4, 25.7], [-29.1, 25.7]]) sb(0.04, 0.72, 0.04, M.steel, x, Y1 + 0.36, z);
    sb(0.34, 0.02, 0.24, M.dark, -29.95, Y1 + 0.77, 25.3); sb(0.34, 0.22, 0.015, M.dark, -29.95, Y1 + 0.89, 25.45); vplane(0.3, 0.19, new THREE.MeshBasicMaterial({color: '#a5d8ff'}), -29.95, Y1 + 0.89, 25.44, Math.PI);
    sb(0.42, 0.2, 0.35, std('#dee2e6', 0.5), -29.25, Y1 + 0.86, 25.5); sb(0.3, 0.01, 0.2, std('#ffffff', 0.9), -29.25, Y1 + 0.965, 25.45);
    for (const x of [-32.86, -26.64]) sb(0.05, 0.07, 6.4, std('#f8f9fa', 0.5), x, Y1 + 0.95, 23);
    walker(person('suit', 'cteach', -29.75, Y1, 20.4, 0), [[-29.75, 20.4, -Math.PI / 2, 3, 'talk'], [-29.75, 22.6, Math.PI / 2, 3, 'talk'], [-29.75, 24.5, 0, 3, 'point']]);
    extinguisher(-31.3, Y1, 26.55); }
  // canteen: sandwich display, till, juice cartons, napkins; water cooler; shaded picnic tables with pupils eating
  { const cx = -20.8, z0 = 19.6;
    const dsp = grp(cx - 1.55, 0.985, z0 - 0.25); sb(0.85, 0.02, 0.38, M.steel, 0, 0.01, 0, dsp); sb(0.85, 0.36, 0.38, M.glass, 0, 0.2, 0, dsp); sb(0.86, 0.02, 0.39, M.steel, 0, 0.38, 0, dsp); sb(0.8, 0.01, 0.34, M.steel, 0, 0.19, 0, dsp);
    for (let i = 0; i < 8; i++) { const sw = sb(0.12, 0.05, 0.09, std(i % 2 ? '#f4d9a6' : '#e9c98f', 0.8), -0.3 + (i % 4) * 0.2, 0.05 + Math.floor(i / 4) * 0.18, 0, dsp); sw.rotation.y = 0.3; }
    sb(0.3, 0.1, 0.28, M.dark, cx + 0.55, 1.04, z0 - 0.25); sb(0.24, 0.16, 0.02, M.dark, cx + 0.55, 1.18, z0 - 0.3); vplane(0.2, 0.12, new THREE.MeshBasicMaterial({color: '#69db7c'}), cx + 0.55, 1.18, z0 - 0.315, Math.PI);
    for (let k = 0; k < 6; k++) sb(0.06, 0.11, 0.06, std(['#fd7e14', '#fab005', '#e03131', '#fd7e14', '#40c057', '#f8f9fa'][k], 0.5), cx - 0.7 + k * 0.09, 1.04, z0 - 0.15);
    sb(0.12, 0.08, 0.1, std('#ffffff', 0.7), cx + 0.1, 1.02, z0 - 0.3);
    { const x = -18.3, z = 19.15; sb(0.45, 1.05, 0.4, std('#f1f3f5', 0.4), x, 0.55, z); sb(0.47, 0.03, 0.42, M.steel, x, 1.09, z); sb(0.3, 0.02, 0.1, M.steel, x, 0.75, z - 0.23);
      for (const dx of [-0.09, 0.09]) cyl(0.012, 0.012, 0.06, M.steel, x + dx, 0.95, z - 0.22, S, 8).rotation.x = Math.PI / 2;
      vplane(0.7, 0.3, board(256, 110, '#1c7ed6', [{text: '💧 ماء بارد', y: 60, color: '#fff', font: `900 44px ${FONT}`}]), x, 1.6, z0 - 0.14, Math.PI); }
    const sh = grp(-25, 0.05, 14.5);
    for (const [x, z] of [[-2.3, -1.8], [2.3, -1.8], [-2.3, 1.8], [2.3, 1.8]]) cyl(0.06, 0.06, 2.8, M.steel, x, 1.4, z, sh, 10);
    sb(4.9, 0.04, 4.0, std('#f1e3c2', 0.95), 0, 2.85, 0, sh); for (const z of [-2.0, 2.0]) for (let k = 0; k < 10; k++) sb(0.48, 0.16, 0.015, std(k % 2 ? '#2b8a3e' : '#f1e3c2', 0.9), -2.2 + k * 0.49, 2.75, z, sh);
    for (const tx of [-1.1, 1.1]) { sb(0.75, 0.05, 1.6, M.wood, tx, 0.74, 0, sh); for (const [a, b] of [[-0.3, -0.7], [0.3, -0.7], [-0.3, 0.7], [0.3, 0.7]]) sb(0.04, 0.72, 0.04, M.steel, tx + a, 0.36, b, sh);
      for (const s2 of [-1, 1]) { sb(0.3, 0.04, 1.6, M.wood, tx + s2 * 0.62, 0.44, 0, sh); for (const b of [-0.65, 0.65]) sb(0.04, 0.42, 0.04, M.steel, tx + s2 * 0.62, 0.21, b, sh); } }
    for (const [i, [x, z, r]] of [[-26.72, 14.1, Math.PI / 2], [-25.48, 14.9, -Math.PI / 2], [-24.52, 14.2, Math.PI / 2], [-23.28, 14.6, -Math.PI / 2]].entries()) {
      seated(person(random('pk' + i) < 0.65 ? 'boy' : 'girl', 'pic' + i, x, 0.5, z, r, {sit: true, s: 1.1, arms: [-1.1, -0.9]}), 'lab');
      sb(0.12, 0.05, 0.09, std('#e9c98f', 0.8), x + Math.sin(r) * 0.32, 0.82, z); sb(0.06, 0.11, 0.06, std('#fd7e14', 0.5), x + Math.sin(r) * 0.3, 0.85, z + 0.15); }
    cyl(0.2, 0.17, 0.6, std('#2b8a3e', 0.6), -22.6, 0.35, 12.4); cyl(0.21, 0.21, 0.04, std('#212529'), -22.6, 0.66, 12.4); }
  // pupils walking along the corridors, downstairs and on the upper balcony
  [[Y0, 18.3, -48.2, -32], [Y0, 18.65, -45, -25.2], [Y0, 18.45, -38, -27.5], [Y1, 18.4, -48, -36], [Y1, 18.6, -40, -27.4]].forEach(([y, z, xa, xb], i) =>
    walker(person(random('cw' + i) < 0.65 ? 'boy' : 'girl', 'cwk' + i, xa, y, z, Math.PI / 2, {s: 1.1}), [[xa, z, undefined, 1 + i * 0.7, 'idle'], [xb, z, undefined, 2, 'idle']], 1.0));
  // ---- yard: interlocking pavers, futsal court, goals, benches, flagpole + podium ----
  plane(32.6, 7.5, new THREE.MeshStandardMaterial({roughness: 0.9, map: (() => { const t = canvasTex(256, 256, (c) => { c.fillStyle = '#b9b1a3'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const k = random('pv' + x + '_' + y); c.fillStyle = k < 0.15 ? '#a9502f' : k < 0.3 ? '#9f978a' : '#cfc7b8'; c.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); } }, true); t.repeat.set(14, 4); return t; })()}), -33.3, 0.035, 13.45, S);
  plane(15, 5.8, new THREE.MeshStandardMaterial({roughness: 0.95, map: canvasTex(1024, 396, (c) => { for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#2f9e44' : '#37b24d'; c.fillRect(i * 102.4, 0, 102.4, 396); } c.strokeStyle = '#fff'; c.lineWidth = 7; c.strokeRect(20, 20, 984, 356); c.beginPath(); c.moveTo(512, 20); c.lineTo(512, 376); c.stroke(); c.beginPath(); c.arc(512, 198, 60, 0, 7); c.stroke(); c.beginPath(); c.arc(20, 198, 110, -Math.PI / 2, Math.PI / 2); c.stroke(); c.beginPath(); c.arc(1004, 198, 110, Math.PI / 2, Math.PI * 1.5); c.stroke(); })}), -40.1, 0.05, 13.7, S);
  const netM = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.45, wireframe: true, side: THREE.DoubleSide}), postM = std('#ffffff', 0.4);
  for (const [x, ry] of [[-47.55, 0], [-32.65, Math.PI]]) { const g = grp(x, 0.05, 13.7, ry); for (const z of [-1.5, 1.5]) cyl(0.05, 0.05, 2, postM, 0, 1, z, g); cyl(0.05, 0.05, 3, postM, 0, 2, 0, g).rotation.x = Math.PI / 2; vplane(3, 2, netM, -0.5, 1, 0, Math.PI / 2, g); }
  for (const x of [-27.8, -33.5]) { const g = grp(x, 0.04, 17.7, Math.PI); for (let i = 0; i < 3; i++) sb(1.6, 0.04, 0.1, M.wood, 0, 0.45, -0.12 + i * 0.12, g); sb(1.6, 0.25, 0.04, M.wood, 0, 0.72, -0.2, g); for (const sx of [-0.7, 0.7]) sb(0.06, 0.45, 0.4, std('#343a40', 0.5, 0.4), sx, 0.22, 0, g); }
  { const g = grp(-29.4, 0, 15.6); for (let i = 0; i < 3; i++) sb(1.6 - i * 0.45, 0.2, 1.6 - i * 0.45, std(i ? '#d8cfbd' : '#c9bfa9', 0.8), 0, 0.1 + i * 0.2, 0, g);
    cyl(0.05, 0.08, 8.6, std('#dee2e6', 0.25, 0.85), 0, 4.9, 0, g); const top = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), std('#ffd43b', 0.3, 0.8)); top.position.y = 9.25; g.add(top);
    const fl = new THREE.MeshStandardMaterial({roughness: 0.9}), flb = new THREE.MeshStandardMaterial({roughness: 0.9, side: THREE.BackSide}); new THREE.TextureLoader().load('./img/flag.jpg', (t) => { t.colorSpace = THREE.SRGBColorSpace; fl.map = t; flb.map = backTex(t); fl.needsUpdate = flb.needsUpdate = true; });
    vplane(1.9, 1.25, fl, 1.03, 8.3, 0, 0, g); vplane(1.9, 1.25, flb, 1.03, 8.3, 0, 0, g); }
  { const g = grp(-30.7, 0, 12.6); sb(1.6, 0.4, 2.4, std('#c9bfa9', 0.8), 0, 0.2, 0, g); sb(1.62, 0.02, 2.42, std('#8b1e2b', 0.95), 0, 0.41, 0, g); cyl(0.015, 0.015, 1.1, M.dark, -0.2, 0.95, 0, g);
    for (const z of [-1.4, 1.4]) { cyl(0.04, 0.04, 2.4, M.steel, 0.2, 1.2, z, g); sb(0.3, 0.45, 0.3, M.dark, 0.1, 2.5, z, g); }
    // the principal جواد @JX7-e8 («أبي مدير مدرسه») at the podium, a lectern with his name, talking to the yard
    sb(0.5, 1.05, 0.7, M.wood, -0.35, 0.93, 0.5, g); vplane(0.68, 0.36, board(360, 190, '#2b8a3e', [{text: 'المدير', y: 60, color: '#ffe066', font: `800 52px ${FONT}`}, {text: 'جواد', y: 138, color: '#fff', font: `900 70px ${FONT}`}]), -0.61, 1.1, 0.5, -Math.PI / 2, g);
    const pr = PEOPLE('shemagh', 'principal'); animatePerson(pr, 0, false); pr.g.position.set(0.25, 0.42, 0.5); pr.g.rotation.y = -Math.PI / 2; pr.arms[1].rotation.x = -0.9; g.add(pr.g);
    const tg = nameTag('جواد', '@JX7-e8', '🏫 مدير المدرسة', '#2b8a3e'); tg.position.set(0.25, 2.95, 0.5); g.add(tg); addRole(pr, tg, 'المدير جواد', '@JX7-e8', '🏫', 'مدير مدرسة شرحوت'); }
  // pupils at recess: football on the court, a few on the benches
  // two teams of three in football kit; the ball is passed, dribbled and shot at the goals, and resets to the centre after a goal
  { const GX = [-47.3, -32.9], CZ = 13.7, Z0 = 11.4, Z1 = 16.0, X0 = -46.8, X1 = -33.4, clampX = (x) => Math.min(X1, Math.max(X0, x)), clampZ = (z) => Math.min(Z1, Math.max(Z0, z));
    const HOME = [[-44.5, 12.6], [-42.3, 15.0], [-39.6, 12.2], [-35.7, 14.8], [-37.9, 12.4], [-40.6, 15.4]]; // 0-2 green (attack +x), 3-5 blue (attack -x)
    const kids = HOME.map(([hx, hz], i) => { const tA = i < 3; const p = person(tA ? 'sport1' : 'sport2', 'fb' + i, hx, 0.06, hz, tA ? Math.PI / 2 : -Math.PI / 2, {s: 1.05 + (i % 3) * 0.08}); return {p, hx, hz, x: hx, z: hz, ph: i * 1.3, team: tA ? 0 : 1, by: 0.06}; });
    const bt = canvasTex(256, 128, (c) => { c.fillStyle = '#f8f9fa'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#212529'; for (const [x, y] of [[30, 30], [100, 70], [170, 25], [230, 90], [60, 105], [140, 120], [200, 60]]) { c.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; c.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16); } c.fill(); } });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshStandardMaterial({map: bt, roughness: 0.5})); ball.castShadow = true; ball.position.set(-40.1, 0.16, CZ); S.add(ball);
    const B = {mode: 'dribble', holder: 0, k: 0, dur: 1, wait: 1.2, fx: -40.1, fz: CZ, tx: 0, tz: 0, recv: 0, h: 0};
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const startPass = (to) => { const r = kids[to], h = kids[B.holder]; B.mode = 'pass'; B.recv = to; B.fx = ball.position.x; B.fz = ball.position.z;
      B.tx = clampX(r.x + (r.team ? -0.8 : 0.8)); B.tz = clampZ(r.z + (Math.random() - 0.5)); B.k = 0; B.dur = Math.max(0.5, Math.hypot(B.tx - h.x, B.tz - h.z) / 6); B.h = 0.25; };
    schoolTick = (t, dt) => {
      const hk = kids[B.holder];
      if (B.mode === 'dribble') { // holder runs at the other goal with the ball at his feet
        const gx = GX[1 - hk.team]; B.wait -= dt;
        const tx = clampX(hk.x + (gx > hk.x ? 1 : -1) * 2), tz = clampZ(hk.z + Math.sin(t * 1.7 + B.holder) * 0.8);
        hk.tgx = tx; hk.tgz = tz;
        const a = hk.p.g.rotation.y; ball.position.x = hk.x + Math.sin(a) * 0.32; ball.position.z = hk.z + Math.cos(a) * 0.32; ball.position.y = 0.16 + Math.abs(Math.sin(t * 9)) * 0.03;
        if (B.wait <= 0) {
          if (Math.abs(gx - hk.x) < 3.6 && Math.random() < 0.45) { B.mode = 'shot'; B.fx = ball.position.x; B.fz = ball.position.z; B.tx = gx; B.tz = CZ + (Math.random() - 0.5) * 2; B.k = 0; B.dur = 0.55; B.h = 0.6; }
          else { const mates = kids.map((_, i) => i).filter((i) => i !== B.holder && (kids[i].team === hk.team || Math.random() < 0.3)); startPass(pick(mates)); }
        }
      } else if (B.mode === 'pass' || B.mode === 'shot') {
        B.k = Math.min(1, B.k + dt / B.dur); const e = B.k;
        const px = ball.position.x, pz = ball.position.z;
        ball.position.set(B.fx + (B.tx - B.fx) * e, 0.16 + Math.sin(e * Math.PI) * B.h, B.fz + (B.tz - B.fz) * e);
        ball.rotation.z -= Math.hypot(ball.position.x - px, ball.position.z - pz) / 0.11;
        if (B.mode === 'pass') { kids[B.recv].tgx = B.tx; kids[B.recv].tgz = B.tz; }
        if (B.k >= 1) { if (B.mode === 'pass') { B.mode = 'dribble'; B.holder = B.recv; B.wait = 0.8 + Math.random() * 1.2; } else { B.mode = 'goal'; B.wait = 1.6; } }
      } else if (B.mode === 'goal') { // ball rests in the net, then kick-off from the centre by the other team
        B.wait -= dt; if (B.wait <= 0) { const team = 1 - hk.team; B.holder = pick([0, 1, 2].map((i) => i + team * 3)); const n = kids[B.holder]; n.x = -40.1 + (team ? 0.4 : -0.4); n.z = CZ; ball.position.set(-40.1, 0.16, CZ); B.mode = 'dribble'; B.wait = 1 + Math.random(); }
      }
      kids.forEach((k, i) => {
        if (i !== B.holder && !(B.mode === 'pass' && i === B.recv)) { // shadow the ball from their own zone
          k.tgx = clampX(k.hx + (ball.position.x - k.hx) * 0.45 + (k.team === kids[B.holder].team ? (k.team ? -1.5 : 1.5) : 0)); k.tgz = clampZ(k.hz + (ball.position.z - k.hz) * 0.35); }
        const dx = k.tgx - k.x, dz = k.tgz - k.z, d = Math.hypot(dx, dz), sp = (i === B.holder ? 2.3 : 2.8) * dt;
        let lift = 0;
        if (d > 0.05) { const m = Math.min(d, sp); k.x += dx / d * m; k.z += dz / d * m; k.ph += dt * 11; lift = animatePerson(k.p, k.ph, true) * 3;
          const ry = Math.atan2(dx, dz); let dr = ry - k.p.g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); k.p.g.rotation.y += dr * Math.min(1, dt * 8); }
        else { animatePerson(k.p, 0, false); let dr = Math.atan2(ball.position.x - k.x, ball.position.z - k.z) - k.p.g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); k.p.g.rotation.y += dr * Math.min(1, dt * 5); }
        k.p.g.position.set(k.x, k.by + lift, k.z);
      });
    };
  }
  // ---- fence (block wall + green steel railing), sliding gate, name plaque, guard booth, CCTV ----
  const barsT = canvasTex(128, 256, (c) => { c.clearRect(0, 0, 128, 256); c.fillStyle = '#2b5d3a'; c.fillRect(0, 0, 128, 14); c.fillRect(0, 222, 128, 12); for (let i = 0; i < 4; i++) c.fillRect(10 + i * 32, 0, 9, 256); }, true);
  const run = (a, b, fixed, alongX) => { const len = b - a, n = Math.max(1, Math.round(len / 3)), mid = (a + b) / 2, ry = alongX ? 0 : Math.PI / 2;
    const P = (u) => (alongX ? [a + u, fixed] : [fixed, a + u]);
    const [mx, mz] = P(len / 2); sb(alongX ? len : 0.22, 0.9, alongX ? 0.22 : len, M.ext, mx, 0.45, mz); sb(alongX ? len + 0.05 : 0.3, 0.07, alongX ? 0.3 : len + 0.05, std('#d8cfbd', 0.8), mx, 0.93, mz);
    const t = barsT.clone(); t.needsUpdate = true; t.repeat.set(len / 1.2, 1); vplane(len, 1.3, new THREE.MeshStandardMaterial({map: t, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4}), mx, 1.6, mz, ry);
    for (let i = 0; i <= n; i++) { const [px, pz] = P(i * len / n); sb(0.4, 2.2, 0.4, M.ext, px, 1.1, pz); sb(0.48, 0.08, 0.48, M.trim, px, 2.24, pz); } void mid; };
  run(-49.6, -21.2, 9.7, true); run(9.7, 27.7, -49.6, false); run(9.7, 27.7, -17, false); run(-49.6, -17, 27.7, true);
  for (const x of [-21.2, -17.6]) { sb(0.6, 2.8, 0.6, M.ext, x, 1.4, 9.7); sb(0.7, 0.12, 0.7, M.trim, x, 2.86, 9.7); }
  sb(4.4, 0.5, 0.2, std('#ffffff', 0.5), -19.4, 3.15, 9.7); vplane(4.3, 0.44, plaque('مدرسة شرحوت', '#2b8a3e'), -19.4, 3.15, 9.59, Math.PI);
  sb(1.9, 0.5, 0.1, std('#ffffff', 0.5), -24.6, 2.2, 9.62); vplane(1.85, 0.46, board(512, 124, '#2b8a3e', [{text: 'مدير المدرسة', y: 40, color: '#ffe066', font: `800 40px ${FONT}`}, {text: 'الأستاذ جواد', y: 92, color: '#fff', font: `900 50px ${FONT}`}]), -24.6, 2.2, 9.56, Math.PI);
  { const g = grp(-23.5, 0, 10.9); sb(2.0, 0.12, 1.7, std('#c9bfa9', 0.8), 0, 0.06, 0, g); sb(1.8, 0.8, 1.5, std('#f8f9fa', 0.6), 0, 0.5, 0, g); sb(1.78, 1.3, 1.48, M.glass, 0, 1.55, 0, g);
    for (const [x, z] of [[-0.88, -0.73], [0.88, -0.73], [-0.88, 0.73], [0.88, 0.73]]) sb(0.06, 1.3, 0.06, std('#f8f9fa', 0.5), x, 1.55, z, g);
    sb(2.2, 0.2, 1.9, std('#f8f9fa', 0.5), 0, 2.3, 0, g); sb(2.22, 0.06, 1.92, M.trim, 0, 2.42, 0, g); vplane(1.2, 0.2, board(512, 100, '#212529', [{text: 'الأمن · SECURITY', y: 52, color: '#fff', font: `900 54px ${FONT}`}]), 0, 2.3, -0.96, Math.PI, g);
    person('suit', 'sguard', -23.5 + 1.25, 0.05, 10.9 - 0.2, Math.PI / 2 + 0.6); }
  const cctv = (x, y, z, ry) => { const g = grp(x, y, z, ry); sb(0.05, 0.05, 0.22, std('#f1f3f5', 0.4), 0, 0, 0.1, g); const h = grp(0, -0.05, 0.25, 0, g); h.rotation.x = 0.35; sb(0.13, 0.12, 0.32, std('#f8f9fa', 0.35), 0, 0, 0.1, h); sb(0.17, 0.02, 0.38, std('#f8f9fa', 0.35), 0, 0.075, 0.12, h); sb(0.07, 0.07, 0.01, M.dark, 0, 0, 0.262, h); };
  cctv(-21.25, 2.95, 9.45, Math.PI - 0.4); cctv(-17.55, 2.95, 9.45, Math.PI + 0.4); cctv(-49.35, 2.4, 9.95, 0.7);
  { const fut = schoolTick; schoolTick = (t, dt) => { if (fut) fut(t, dt); for (const f of SA) f(t, dt); }; }
  // ---- the yellow school bus parked at the gate (front = +x, door on the school side) ----
  { const g = grp(-34, 0.05, 4.75, 0), Y = std('#f6c012', 0.38, 0.05), K = std('#16181d', 0.5), L = 9.6, Wd = 2.45;
    const busG = new THREE.MeshStandardMaterial({color: '#1e2a36', transparent: true, opacity: 0.6, roughness: 0.05, metalness: 0.4, depthWrite: false});
    sb(L, 1.5, Wd, Y, 0, 1.2, 0, g); sb(L - 0.1, 0.3, Wd - 0.06, Y, 0, 2.82, 0, g); const roof = new THREE.Mesh(new THREE.CylinderGeometry(Wd / 2 - 0.05, Wd / 2 - 0.05, L - 0.2, 20, 1, false, 0, Math.PI), std('#fbfbf5', 0.4)); roof.rotation.z = Math.PI / 2; roof.position.y = 2.97; g.add(roof);
    sb(L - 0.7, 0.86, Wd - 0.04, busG, -0.25, 2.25, 0, g);
    const sideTex = canvasTex(1024, 256, (c) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = '#111'; c.font = `900 120px ${FONT}`; c.fillText('مدرسة شرحوت', 512, 100); c.font = `800 54px ${FONT}`; c.fillText('باص مدرسي · SCHOOL BUS', 512, 205); });
    const sideM = new THREE.MeshBasicMaterial({map: sideTex, transparent: true, depthWrite: false});
    for (const sd of [-1, 1]) { for (let i = 0; i < 10; i++) sb(0.12, 0.86, 0.04, Y, -4.6 + i * 0.95, 2.25, sd * (Wd / 2 - 0.02), g); for (const y of [0.72, 1.42, 1.78]) sb(L + 0.01, 0.07, 0.02, K, 0, y, sd * (Wd / 2 + 0.012), g);
      vplane(5.6, 0.62, sideM, -0.6, 1.08, sd * (Wd / 2 + 0.025), sd > 0 ? 0 : Math.PI, g); }
    sb(0.04, 1.2, Wd - 0.12, busG, L / 2 - 0.02, 2.1, 0, g);
    vplane(1.9, 0.42, board(512, 128, '#f6c012', [{text: 'باص مدرسي', y: 44, color: '#111', font: `900 54px ${FONT}`}, {text: 'SCHOOL BUS', y: 100, color: '#111', font: '900 40px Arial, sans-serif', dir: 'ltr'}]), L / 2 + 0.005, 2.83, 0, Math.PI / 2, g);
    for (const z of [-0.85, 0.85]) sb(0.02, 0.24, 0.26, new THREE.MeshBasicMaterial({color: '#fff8e1'}), L / 2 + 0.01, 0.95, z, g);
    sb(0.18, 0.3, Wd + 0.04, K, L / 2 + 0.08, 0.55, 0, g); sb(0.18, 0.3, Wd + 0.04, K, -L / 2 - 0.08, 0.55, 0, g);
    for (const z of [-0.95, 0.95]) sb(0.03, 0.4, 0.18, new THREE.MeshBasicMaterial({color: '#e03131'}), -L / 2 - 0.02, 1.0, z, g);
    for (const x of [L / 2 + 0.02, -L / 2 - 0.02]) for (const [i, z] of [-0.75, -0.45, 0.45, 0.75].entries()) sb(0.03, 0.16, 0.16, std(i === 1 || i === 2 ? '#c92a2a' : '#f59f00', 0.4), x, 2.82, z, g);
    for (const x of [2.9, -2.6]) for (const sd of [-1, 1]) { const w = cyl(0.5, 0.5, 0.3, std('#1d1f24', 0.8), x, 0.5, sd * (Wd / 2 - 0.12), g, 18); w.rotation.x = Math.PI / 2; const rim = cyl(0.24, 0.24, 0.32, std('#ced4da', 0.3, 0.8), x, 0.5, sd * (Wd / 2 - 0.12), g, 12); rim.rotation.x = Math.PI / 2; }
    sb(0.95, 2.1, 0.03, busG, L / 2 - 0.95, 1.4, Wd / 2 + 0.02, g);
    for (const sd of [-1, 1]) { sb(0.35, 0.04, 0.04, K, L / 2 + 0.15, 2.35, sd * (Wd / 2), g); sb(0.06, 0.45, 0.22, K, L / 2 + 0.33, 2.1, sd * (Wd / 2 + 0.05), g); }
    const stop = new THREE.Mesh(new THREE.CircleGeometry(0.32, 8, Math.PI / 8), new THREE.MeshBasicMaterial({side: THREE.DoubleSide, map: canvasTex(256, 256, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#d0021b'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; c.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); } c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 92px ${FONT}`; c.fillText('قف', 128, 108); c.font = '900 44px Arial'; c.fillText('STOP', 128, 180); })}));
    stop.position.set(L / 2 - 2.05, 1.75, -Wd / 2 - 0.04); stop.rotation.y = Math.PI; g.add(stop);
    person('shemagh', 'busdrv', L / 2 - 1.0 - 34, 0.95 + 0.05, 4.75 - 0.6, Math.PI / 2, {sit: true}); }
}
// four civil-defence men on a loop: along the sidewalk, into the open bay 2 beside the engine (to the gear at the back),
// out again on the other side of the lane, back along the sidewalk. They stop a moment at the back and at the far end.
const CD_PATH = [[92, 8.0], [77.6, 8.0], [77.6, 23.4], [76.9, 23.4], [76.9, 8.8], [92, 8.8]];
const CD_SEGS = CD_PATH.map((a, i) => { const b = CD_PATH[(i + 1) % CD_PATH.length]; return {a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1])}; });
const CD_LEN = CD_SEGS.reduce((n, g) => n + g.len, 0), CD_V = 1.05, CD_STOP = 2.2; // m/s, seconds stopped at points 2 and 5
const CD_T = CD_LEN / CD_V + 2 * CD_STOP;
const cdAt = (tt) => { // -> {x, z, dx, dz, moving}
  let d = ((tt % CD_T) + CD_T) % CD_T;
  for (let i = 0; i < CD_SEGS.length; i++) {
    const g = CD_SEGS[i], dur = g.len / CD_V;
    if (d <= dur) { const k = d / dur, dx = (g.b[0] - g.a[0]) / g.len, dz = (g.b[1] - g.a[1]) / g.len; return {x: g.a[0] + (g.b[0] - g.a[0]) * k, z: g.a[1] + (g.b[1] - g.a[1]) * k, dx, dz, moving: true}; }
    d -= dur;
    if (i === 1 || i === 4) { if (d <= CD_STOP) { const n = CD_SEGS[(i + 1) % CD_SEGS.length]; return {x: g.b[0], z: g.b[1], dx: i === 1 ? 0 : -1, dz: i === 1 ? 1 : 0, moving: false}; } d -= CD_STOP; }
  }
  return {x: CD_PATH[0][0], z: CD_PATH[0][1], dx: -1, dz: 0, moving: true};
};
const cdWalkers = [0, 1, 2, 3].map((i) => { const p = PEOPLE('cd', 'cd' + i); city.add(p.g); return {p, off: i * CD_T / 4}; });
const stnOwner = (data.shops['محلات ثانية'] ?? []).find((o) => o.n.includes('الإطفاء') || o.n.includes('عمار'));
// the station's named staff: the director at the admin entrance, عمار in turnout gear by the ladder engine (tappable)
for (const [kind, seed, x, z, n, h, icon, title, role, color, sn] of [
  ['shemagh', 'cdboss', 89.6, 11.7, 'أبو سويلم', '@t1iq0', '⭐', '⭐ مدير الدفاع المدني', 'مدير مركز الدفاع المدني', '#c92a2a', 'المدير أبو سويلم'],
  ['cd', 'cdammar', 82.3, 11.4, 'عمار النظاري', '@ammar_alnadhari', '🧑‍🚒', '🧑‍🚒 موظف الإطفاء', 'موظف الإطفاء في مركز الدفاع المدني', '#c92a2a', 'الإطفائي عمار النظاري']]) {
  const p = PEOPLE(kind, seed); animatePerson(p, 0, false); p.g.position.set(x, 0.07, z); p.g.rotation.y = Math.PI; city.add(p.g);
  if (kind === 'shemagh') p.arms[1].rotation.x = -0.5;
  const tg = nameTag(n, h, title, color); tg.position.set(x, 2.75, z); city.add(tg);
  addRole(p, tg, sn, h, icon, role);
}

// ألعاب (محلات ثانية: the entry that starts with «ألعاب»): a games shop on the ground floor of a house on the main street
// (building at x -94, its north face at z -9 looks at the street): glass front, neon sign, consoles and controllers inside
const GAME = {x: -94, z: -9, w: 14};
const gameOwner = (data.shops['محلات ثانية'] ?? []).find((o) => o.n.startsWith('ألعاب'));
if (gameOwner) {
  const g = new THREE.Group(); g.position.set(GAME.x, 0, GAME.z); city.add(g); // local +z = towards the street
  const NEON = '#7b2ff7', CY = '#15aabf';
  shopFront(g, GAME.w + 0.4, 16.3, '#1b1b2f');
  box(GAME.w + 0.4, 0.12, 0.14, CY, 0, 3.1, 0.18, g); // neon strip
  const aw = new THREE.Mesh(new THREE.BoxGeometry(GAME.w + 0.4, 0.06, 1.6), toon({map: canvasTex(256, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#111' : NEON; c.fillRect(i * 32, 0, 32, 64); } })}));
  aw.position.set(0, 3.0, 0.85); aw.rotation.x = 0.42; g.add(aw);
  const t = gameOwner.n;
  box(10.6, 2.0, 0.14, '#111', 0, 4.3, 0.12, g);
  plane(10.4, 1.85, new THREE.MeshBasicMaterial({map: textBoard(1024, 182, NEON, [
    {text: '🎮 ' + t, y: 70, color: '#fff', font: `900 ${t.length > 12 ? 70 : 82}px ${FONT}`},
    {text: gameOwner.h, y: 146, color: '#ffe066', font: `800 52px Arial, sans-serif`, dir: 'ltr'},
  ], CY)}), 0, 4.3, 0.21, g, 0);
}

// ---- real rooms for the shops under houses: the ground floor is open, a lit room with furniture per kind of shop ----
const UL = {}; const ulit = (c) => (UL[c] || (UL[c] = new THREE.MeshLambertMaterial({color: c, emissive: c, emissiveIntensity: 0.12})));
const uB = (w, h, d, c, x, y, z, p, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? ulit(c) : c); m.position.set(x, y, z); m.rotation.y = ry; p.add(m); return m; };
const uC = (rt, rb, h, c, x, y, z, p, seg = 14) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof c === 'string' ? ulit(c) : c); m.position.set(x, y, z); p.add(m); return m; };
const uP = (w, h, mat, x, y, z, p, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); p.add(m); return m; };
const uTex = (w, h, draw) => new THREE.MeshBasicMaterial({map: canvasTex(w, h, draw)});
const uKeeper = (kind, seed, x, z, g, ry = 0) => { const p = PEOPLE(kind, seed); p.g.position.set(x, 0.03, z); p.g.rotation.y = ry; animatePerson(p, 0, false); g.add(p.g); return p; };
const uChair = (g, x, z, ry, c) => { const k = new THREE.Group(); k.position.set(x, 0, z); k.rotation.y = ry; g.add(k);
  uB(0.45, 0.06, 0.45, c, 0, 0.46, 0, k); uB(0.45, 0.5, 0.06, c, 0, 0.72, -0.2, k); for (const [a, b2] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) uB(0.04, 0.46, 0.04, '#3a3a3a', a, 0.23, b2, k); };
const uShelves = (g, w, h, d, x, z, ry, wood, fill, rows = 4) => { const k = new THREE.Group(); k.position.set(x, 0, z); k.rotation.y = ry; g.add(k);
  uB(w, h, 0.05, wood, 0, h / 2, -d / 2, k); for (const sx of [-w / 2, w / 2]) uB(0.05, h, d, wood, sx, h / 2, 0, k);
  for (let r = 0; r <= rows; r++) uB(w, 0.04, d, wood, 0, 0.12 + r * (h - 0.2) / rows, 0, k);
  if (fill) for (let r = 0; r < rows; r++) fill(k, 0.14 + r * (h - 0.2) / rows, (h - 0.2) / rows, r); return k; };
// a food menu board with pictures and prices (no brands)
const menuMat = (col, items) => uTex(512, 192, (c) => { c.fillStyle = '#1b1b1f'; c.fillRect(0, 0, 512, 192); c.fillStyle = col; c.fillRect(0, 0, 512, 30);
  c.fillStyle = '#fff'; c.font = `900 22px ${FONT}`; c.textAlign = 'center'; c.fillText('المنيو', 256, 22);
  items.forEach(([emo, name, pr], i) => { const x = 64 + i * 128; c.fillStyle = '#2b2b31'; c.fillRect(x - 56, 40, 112, 140); c.font = `54px ${FONT}`; c.fillText(emo, x, 104);
    c.fillStyle = '#fff'; c.font = `800 20px ${FONT}`; c.fillText(name, x, 142); c.fillStyle = '#ffd43b'; c.font = `800 18px ${FONT}`; c.fillText(pr + ' ريال', x, 168); c.fillStyle = '#fff'; }); });
// ---- perfume shop stock: instanced so a shop full of bottles stays cheap ----
const PF = (() => {
  const G = (geo, f) => { f(geo); return geo; };
  const geo = {
    sq: G(new THREE.BoxGeometry(0.13, 0.16, 0.07), (g) => g.translate(0, 0.08, 0)),
    rd: G(new THREE.SphereGeometry(0.085, 14, 10), (g) => { g.scale(1, 1, 0.6); g.translate(0, 0.085, 0); }),
    cy: G(new THREE.CylinderGeometry(0.045, 0.045, 0.21, 16), (g) => g.translate(0, 0.105, 0)),
    ov: G(new THREE.CylinderGeometry(0.095, 0.095, 0.055, 20), (g) => { g.rotateX(Math.PI / 2); g.translate(0, 0.1, 0); }),
    ou: G(new THREE.CylinderGeometry(0.052, 0.07, 0.15, 6), (g) => g.translate(0, 0.075, 0)),
    collar: G(new THREE.CylinderGeometry(0.02, 0.023, 0.022, 12), (g) => g.translate(0, 0.011, 0)),
    act: G(new THREE.CylinderGeometry(0.017, 0.017, 0.034, 12), (g) => g.translate(0, 0.017, 0)),
    noz: G(new THREE.CylinderGeometry(0.005, 0.005, 0.012, 6), (g) => { g.rotateX(Math.PI / 2); g.translate(0, 0.022, 0.018); }),
    cap: G(new THREE.ConeGeometry(0.03, 0.12, 6), (g) => g.translate(0, 0.06, 0)),
    capBall: G(new THREE.SphereGeometry(0.024, 10, 8), (g) => g.translate(0, 0.13, 0)),
    pack: G(new THREE.BoxGeometry(0.12, 0.2, 0.07), (g) => g.translate(0, 0.1, 0)),
    bk: G(new THREE.BoxGeometry(0.3, 0.075, 0.2), (g) => g.translate(0, 0.0375, 0)),
    edBody: G(new THREE.SphereGeometry(0.075, 16, 12), (g) => { g.scale(1, 1.55, 1); g.translate(0, 0.15, 0); }),
    edBase: G(new THREE.CylinderGeometry(0.07, 0.08, 0.045, 18), (g) => g.translate(0, 0.0225, 0)),
    mist: G(new THREE.SphereGeometry(0.05, 10, 8), (g) => { g.scale(1, 1.8, 1); g.translate(0, 0.33, 0); }),
    jar: G(new THREE.CylinderGeometry(0.045, 0.06, 0.11, 14), (g) => g.translate(0, 0.055, 0)),
    reed: G(new THREE.CylinderGeometry(0.0035, 0.0035, 0.32, 4), (g) => g.translate(0, 0.16, 0)),
  };
  const TOP = {sq: 0.16, rd: 0.17, cy: 0.21, ov: 0.195, ou: 0.15};
  const bkTex = (base) => canvasTex(128, 96, (c) => { c.fillStyle = base; c.fillRect(0, 0, 128, 96); c.strokeStyle = '#d4af37'; c.lineWidth = 5; c.strokeRect(5, 5, 118, 86); c.lineWidth = 2; c.strokeRect(13, 13, 102, 70);
    c.fillStyle = '#d4af37'; for (const [x, y] of [[13, 13], [115, 13], [13, 83], [115, 83]]) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); }
    c.beginPath(); c.arc(64, 48, 18, 0, 7); c.lineWidth = 3; c.stroke(); for (let k = 0; k < 8; k++) { c.beginPath(); c.arc(64 + Math.cos(k * 0.785) * 18, 48 + Math.sin(k * 0.785) * 18, 5, 0, 7); c.fill(); }
    c.font = `900 18px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('بخور', 64, 49); });
  const mats = {
    glass: new THREE.MeshPhongMaterial({color: '#ffffff', shininess: 160, specular: '#ffffff', transparent: true, opacity: 0.86}),
    gold: new THREE.MeshPhongMaterial({color: '#d4af37', shininess: 110, specular: '#fff3c4'}),
    silver: new THREE.MeshPhongMaterial({color: '#c9ced6', shininess: 140, specular: '#ffffff'}),
    black: new THREE.MeshPhongMaterial({color: '#16161a', shininess: 80}),
    pack: new THREE.MeshLambertMaterial({color: '#ffffff'}),
    bk: ['#7a1f2b', '#1f4d3a', '#1d2b5c', '#3a2414'].map((c) => new THREE.MeshLambertMaterial({map: bkTex(c)})),
    white: new THREE.MeshPhongMaterial({color: '#ffffff', shininess: 60}),
    mist: new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false}),
    amber: new THREE.MeshPhongMaterial({color: '#c77c2a', shininess: 140, specular: '#ffffff', transparent: true, opacity: 0.8}),
    wood: new THREE.MeshLambertMaterial({color: '#4a2f1c'}),
  };
  return {geo, TOP, mats};
})();
const BOTTLE_COLS = ['#d4a017', '#9c1c3a', '#5f3dc4', '#e8590c', '#212529', '#e9c46a', '#1971c2', '#f783ac', '#2b8a3e', '#c0eb75', '#ffffff'];
const perfumeStock = (g, W, D, sd) => {
  const L = {}; const put = (key, mat, p, ry = 0, s = [1, 1, 1], c = null, rx = 0, rz = 0) => { (L[key + '|' + (mat.uuid)] ??= {key, mat, list: []}).list.push([p, ry, s, c, rx, rz]); };
  const V3 = new THREE.Vector3();
  const shelves = [];
  const fillRec = (k, y, h, r) => shelves.push([k, y, r]);
  shelves.length = 0;
  // the walls are lined with shelf units: along the back wall and down both side walls (the front stays open)
  const S = [], nb = Math.max(1, Math.floor((W - 0.6) / 2.8)), ns = Math.max(1, Math.floor((D - 2.2) / 2.8));
  for (let i = 0; i < nb; i++) S.push(uShelves(g, 2.7, 2.6, 0.45, -(nb - 1) * 1.4 + i * 2.8, -D + 0.3, 0, '#5c3b24', fillRec, 5));
  for (let i = 0; i < ns; i++) for (const sx of [-1, 1]) S.push(uShelves(g, 2.7, 2.6, 0.45, sx * (W / 2 - 0.3), -D + 2.0 + i * 2.8, -sx * Math.PI / 2, '#5c3b24', fillRec, 5));
  S.forEach((k) => k.updateMatrix());
  // warm LED strip under every shelf board, a lit back panel behind the bottles
  const LED = new THREE.MeshBasicMaterial({color: '#ffe8b0'}), PANEL = new THREE.MeshBasicMaterial({color: '#6b4426'});
  for (const k of S) { for (let r = 1; r <= 5; r++) uB(2.6, 0.015, 0.025, LED, 0, 0.1 + r * 0.48, 0.18, k); uP(2.6, 2.4, PANEL, 0, 1.3, -0.2, k); }
  const P = (k, x, y, z) => V3.set(x, y, z).applyMatrix4(k.matrix).toArray();
  const SHAPES = ['sq', 'rd', 'cy', 'ov', 'ou'];
  // one bottle: body (coloured glass) + its spray head (collar, actuator, nozzle) or, for oud oils, a tall gold cap
  const bottle = (p, ry, shape, c, sc = 1) => {
    put(shape, PF.mats.glass, p, ry, [sc, sc, sc], c);
    const top = [p[0], p[1] + PF.TOP[shape] * sc, p[2]];
    if (shape === 'ou') { put('cap', PF.mats.gold, top, ry, [sc, sc, sc]); put('capBall', PF.mats.gold, top, ry, [sc, sc, sc]); return; }
    const metal = (shape.length + c.length) % 2 ? PF.mats.gold : PF.mats.silver;
    put('collar', metal, top, ry, [sc, sc, sc]);
    const a = [top[0], top[1] + 0.022 * sc, top[2]];
    put('act', shape === 'cy' ? PF.mats.black : metal, a, ry, [sc, sc, sc]); put('noz', PF.mats.black, a, ry, [sc, sc, sc]);
  };
  const eDiff = (p, ry, c) => { put('edBase', PF.mats.wood, p, ry); put('edBody', PF.mats.white, p, ry, [1, 1, 1], c); put('mist', PF.mats.mist, p, ry); };
  const reedD = (p, ry, sdk) => { put('jar', PF.mats.amber, p, ry); for (let i = 0; i < 7; i++) put('reed', PF.mats.wood, [p[0], p[1] + 0.05, p[2]], ry, [1, 1, 1], null, Math.cos(i * 0.9 + sdk) * 0.28, Math.sin(i * 0.9 + sdk) * 0.28); };
  const bkStack = (p, ry, n, j) => { for (let h = 0; h < n; h++) put('bk', PF.mats.bk[(j + h) % 4], [p[0], p[1] + h * 0.076, p[2]], ry + (random(sd + 'bk' + j + h) - 0.5) * 0.12); };
  shelves.forEach(([k, y, r], si) => {
    const ry = k.rotation.y;
    if (r === 0) { for (let i = 0; i < 8; i++) bkStack(P(k, -1.1 + i * 0.314, y, -0.02), ry, 2 + Math.floor(random(sd + 'bs' + si + i) * 3), i + si); return; }
    if (r === 4) { for (let i = 0; i < 7; i++) { const p = P(k, -1.05 + i * 0.35, y, 0); if (i % 2) reedD(p, ry, i + si); else eDiff(p, ry, ['#ffffff', '#e9dcc9', '#2b2b2b'][(i / 2 + si) % 3]); } return; }
    for (let i = 0; i < 8; i++) { const x = -1.1 + i * 0.314, shape = SHAPES[(i + r * 2 + si) % 5], c = BOTTLE_COLS[Math.floor(random(sd + 'pc' + si + i) * BOTTLE_COLS.length)];
      put('pack', PF.mats.pack, P(k, x, y, -0.12), ry, [1, 1, 1], darker(c, 0.75)); bottle(P(k, x, y, 0.07), ry, shape, c); }
  });
  // centre glass case: big testers on top, diffusers and incense on the glass shelf inside
  const cz = -D / 2 + 0.6;
  uB(2.0, 0.9, 1.0, '#5c3b24', 0, 0.45, cz, g); uB(2.0, 0.5, 1.0, new THREE.MeshPhongMaterial({color: '#e7f5ff', transparent: true, opacity: 0.25, shininess: 140}), 0, 1.15, cz, g);
  for (let i = 0; i < 5; i++) bottle([-0.72 + i * 0.36, 1.4, cz - 0.15], 0, SHAPES[i], BOTTLE_COLS[(i * 3) % BOTTLE_COLS.length], 1.4);
  eDiff([-0.6, 1.4, cz + 0.25], 0, '#e9dcc9'); reedD([0, 1.4, cz + 0.25], 0, 1); eDiff([0.6, 1.4, cz + 0.25], 0, '#ffffff');
  for (let i = 0; i < 4; i++) bkStack([-0.6 + i * 0.4, 0.92, cz], 0, 2, i);
  // on the counter: an open incense box with oud chips, a reed diffuser
  const oz = -D + 1.4;
  put('bk', PF.mats.bk[0], [-0.7, 1.045, oz], 0.2); uB(0.26, 0.02, 0.17, '#5a3a22', -0.7, 1.11, oz, g);
  for (let i = 0; i < 10; i++) uB(0.05, 0.02, 0.03, '#3b2414', -0.8 + (i % 5) * 0.05, 1.125, oz - 0.05 + Math.floor(i / 5) * 0.08, g).rotation.y = random(sd + 'ch' + i) * 3;
  const lid = uB(0.3, 0.2, 0.02, PF.mats.bk[0], -0.7, 1.15, oz - 0.12, g); lid.rotation.x = -0.35;
  reedD([0.3, 1.045, oz], 0, 3);
  for (const it of Object.values(L)) { const m = instanced(PF.geo[it.key], it.mat, it.list.length);
    it.list.forEach(([p, ry, s, c, rx, rz], i) => { setI(m, i, p, ry, s, rx, rz); if (c) m.setColorAt(i, new THREE.Color(c)); });
    if (it.list.some((x) => !x[3]) && m.instanceColor) it.list.forEach((x, i) => { if (!x[3]) m.setColorAt(i, new THREE.Color('#ffffff')); });
    g.add(m); }
};
const UFURN = {
  '🍽️': (g, W, D, col, sd) => { // restaurant: menu board, counter + till, drinks fridge, tables with chairs, a cook at the grill
    uB(W, 0.02, D, '#e9e2d4', 0, 0.02, -D / 2, g);
    uB(W * 0.55, 1.05, 0.7, '#7a5537', -W * 0.12, 0.53, -D + 1.7, g); uB(W * 0.55 + 0.1, 0.06, 0.82, '#f1f3f5', -W * 0.12, 1.08, -D + 1.7, g);
    uB(0.42, 0.3, 0.06, '#111', -W * 0.3, 1.33, -D + 1.6, g); uB(0.35, 0.22, 0.03, ulit('#4dabf7'), -W * 0.3, 1.34, -D + 1.565, g);
    uP(W * 0.6, 1.2, menuMat(col, [['🍔', 'برجر', 18], ['🌯', 'شاورما', 9], ['🍗', 'بروستد', 22], ['🍕', 'بيتزا', 25]]), -W * 0.12, 2.35, -D + 0.04, g);
    uB(1.4, 0.9, 0.7, '#adb5bd', W * 0.25, 0.45, -D + 0.5, g); uB(1.2, 0.04, 0.55, '#e8590c', W * 0.25, 0.92, -D + 0.5, g); uB(1.6, 0.5, 0.9, '#ced4da', W * 0.25, 2.6, -D + 0.5, g); uB(0.35, 0.4, 0.35, '#ced4da', W * 0.25, 3.0, -D + 0.5, g); // grill under a hood
    uKeeper('taqiyah', sd + 'k', -W * 0.12, -D + 0.9, g); 
    const fr = uB(1.0, 2.1, 0.7, '#dee2e6', W / 2 - 0.7, 1.05, -D + 1.6, g); uP(0.8, 1.7, uTex(64, 128, (c) => { c.fillStyle = '#d0ebff'; c.fillRect(0, 0, 64, 128); for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) { c.fillStyle = ['#e03131', '#2f9e44', '#f76707', '#1c7ed6'][(r + k) % 4]; c.fillRect(4 + k * 15, 8 + r * 24, 10, 18); } }), W / 2 - 0.7, 1.1, -D + 1.96 + 0.01, g);
    const tz = [-1.8, -3.9], tx = [-W * 0.28, W * 0.1];
    for (const z of tz) for (const x of tx) { if (-z > D - 2.4) continue; uC(0.55, 0.55, 0.05, '#f8f9fa', x, 0.76, z, g, 20); uC(0.06, 0.06, 0.74, '#495057', x, 0.38, z, g);
      for (const [dx, dz, ry] of [[0.8, 0, -Math.PI / 2], [-0.8, 0, Math.PI / 2]]) uChair(g, x + dx, z + dz, ry, col); }
  },
  '🌸': (g, W, D, col, sd) => { // perfumes: dark wood shelves of real-looking bottles (square, round, tall, flat, oud) with spray heads and their boxes, incense boxes, diffusers
    uB(W, 0.02, D, '#3b2a20', 0, 0.02, -D / 2, g);
    perfumeStock(g, W, D, sd);
    uB(2.4, 1.0, 0.6, '#2b1d14', 0, 0.5, -D + 1.4, g); uB(2.5, 0.05, 0.7, '#d4af37', 0, 1.02, -D + 1.4, g);
    uC(0.12, 0.16, 0.28, '#d4af37', 0.8, 1.18, -D + 1.4, g, 8); // مبخرة
    uKeeper('shemagh', sd + 'k', -0.3, -D + 0.85, g);
  },
  '💇': (g, W, D, col) => { // salon: styling chairs facing big mirrors on the back wall, wash basins, reception desk, waiting sofa, product shelf
    uB(W, 0.02, D, '#f8f0f2', 0, 0.02, -D / 2, g);
    const n = Math.min(4, Math.floor((W - 2) / 2.2)), mir = new THREE.MeshPhongMaterial({color: '#dbe4ee', shininess: 140, specular: '#ffffff'});
    for (let i = 0; i < n; i++) { const x = -((n - 1) * 2.2) / 2 + i * 2.2;
      uB(1.3, 1.5, 0.06, col, x, 1.7, -D + 0.05, g); uP(1.15, 1.35, mir, x, 1.7, -D + 0.09, g);
      for (let k = 0; k < 6; k++) uB(0.08, 0.08, 0.08, ulit('#fff9db'), x - 0.6 + k * 0.24, 2.48, -D + 0.1, g); // mirror bulbs
      uB(1.3, 0.06, 0.45, '#fff', x, 0.95, -D + 0.3, g); uC(0.05, 0.05, 0.2, '#ae3ec9', x - 0.4, 1.08, -D + 0.3, g, 8); uC(0.04, 0.04, 0.14, '#fab005', x - 0.25, 1.05, -D + 0.3, g, 8); uB(0.25, 0.08, 0.15, '#222', x + 0.35, 1.02, -D + 0.3, g); // products + dryer
      const ch = new THREE.Group(); ch.position.set(x, 0, -D + 1.3); g.add(ch); uC(0.25, 0.3, 0.4, '#222', 0, 0.2, 0, ch); uB(0.6, 0.12, 0.6, '#1b1b1f', 0, 0.55, 0, ch); uB(0.6, 0.75, 0.1, '#1b1b1f', 0, 0.95, 0.27, ch); for (const sx of [-0.3, 0.3]) uB(0.07, 0.07, 0.5, '#1b1b1f', sx, 0.78, 0, ch); }
    uB(1.4, 0.9, 0.6, '#f1f3f5', -W / 2 + 1.1, 0.45, -D / 2, g, Math.PI / 2); uC(0.26, 0.2, 0.12, '#fff', -W / 2 + 1.1, 0.95, -D / 2, g); // wash basin
    uB(0.6, 1.0, 0.9, '#222', -W / 2 + 1.9, 0.5, -D / 2, g);
    uB(1.8, 1.05, 0.6, col, W / 4, 0.53, -1.5, g); uB(1.9, 0.05, 0.7, '#fff', W / 4, 1.07, -1.5, g); uB(0.35, 0.25, 0.04, '#111', W / 4 + 0.4, 1.25, -1.6, g); // reception
    uB(2.0, 0.42, 0.75, '#f8f9fa', -W / 4, 0.25, -1.4, g); uB(2.0, 0.55, 0.15, '#f8f9fa', -W / 4, 0.7, -1.75, g); for (const sx of [-0.8, 0.8]) uB(0.4, 0.2, 0.35, col, -W / 4 + sx, 0.55, -1.4, g); // sofa + cushions
    uShelves(g, 1.6, 1.8, 0.35, W / 2 - 0.25, -D / 2, -Math.PI / 2, '#fff', (k, y, h, r) => { for (let i = 0; i < 6; i++) uC(0.05, 0.05, 0.18, ['#d6336c', '#ae3ec9', '#fab005'][(i + r) % 3], -0.6 + i * 0.24, y + 0.09, 0, k, 8); }, 3);
    uC(0.25, 0.2, 0.5, '#e9ecef', W / 2 - 0.6, 0.25, -1.2, g); for (let k = 0; k < 5; k++) uC(0.02, 0.02, 0.8, '#2f9e44', W / 2 - 0.6 + (k - 2) * 0.06, 0.85, -1.2, g, 5); // plant
  },
  '👗': (g, W, D, col, sd) => { // clothes: two rails of hanging clothes, wall shelves of folded clothes, fitting room, mirror, counter
    uB(W, 0.02, D, '#efe7dc', 0, 0.02, -D / 2, g);
    const hang = []; const cols = ['#111', '#1c1c2b', '#7048e8', '#e8590c', '#2f9e44', '#c92a2a', '#f8f9fa', '#1864ab', '#d6336c'];
    for (const x of [-W * 0.22, W * 0.12]) { for (const z of [-1.4, -D + 2.6]) { if (z > -1.2) continue; uC(0.02, 0.02, 1.5, '#adb5bd', x, 0.75, z - 0.0, g, 6); }
      uB(0.04, 0.04, D - 3.8, '#adb5bd', x, 1.5, -(1.4 + D - 2.6) / 2, g);
      for (let z = -1.6; z > -D + 2.8; z -= 0.22) hang.push([x, z]); }
    const hm = instanced(new THREE.BoxGeometry(0.5, 1.0, 0.06), new THREE.MeshLambertMaterial({color: '#fff'}), hang.length);
    hang.forEach(([x, z], i) => { setI(hm, i, [x, 0.95, z], Math.PI / 2 + (random(sd + i) - 0.5) * 0.2); hm.setColorAt(i, new THREE.Color(cols[Math.floor(random(sd + 'c' + i) * cols.length)])); }); g.add(hm);
    uShelves(g, 3.0, 2.4, 0.5, W / 2 - 0.3, -D / 2 - 0.5, -Math.PI / 2, '#fff', (k, y, h, r) => { for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) uB(0.45, 0.09, 0.4, cols[(i + r + j) % cols.length], -1.2 + i * 0.6, y + 0.05 + j * 0.1, 0, k); });
    uB(1.4, 2.3, 0.05, '#adb5bd', -W / 2 + 0.8, 1.15, -D + 1.6, g); uB(1.4, 2.0, 0.04, ulit(col), -W / 2 + 0.8, 1.15, -D + 0.3 + 1.3, g); // fitting room curtain
    uP(0.7, 1.8, new THREE.MeshPhongMaterial({color: '#dbe4ee', shininess: 140, specular: '#fff'}), -W / 2 + 0.03, 1.2, -2.4, g, Math.PI / 2);
    uB(1.8, 1.0, 0.6, '#f1f3f5', W * 0.15, 0.5, -D + 1.0, g); uKeeper('suit', sd + 'k', W * 0.15, -D + 0.5, g);
  },
  '📐': (g, W, D, col, sd) => { // engineering office: desks with screens, a drafting table with a plan, blueprints on the wall, binders, meeting table
    uB(W, 0.02, D, '#c9ced6', 0, 0.02, -D / 2, g);
    const bp = uTex(256, 160, (c) => { c.fillStyle = '#1864ab'; c.fillRect(0, 0, 256, 160); c.strokeStyle = '#e7f5ff'; c.lineWidth = 2; c.strokeRect(20, 20, 140, 110); c.strokeRect(20, 20, 70, 55); c.strokeRect(90, 75, 70, 55); c.beginPath(); c.arc(90, 75, 30, 0, Math.PI / 2); c.stroke(); for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(180, 30 + i * 18); c.lineTo(240, 30 + i * 18); c.stroke(); } });
    uP(1.6, 1.0, bp, -W / 4, 2.0, -D + 0.04, g); uP(1.6, 1.0, bp, W / 5, 2.0, -D + 0.04, g);
    for (const [x, z] of [[-W / 4, -D + 1.4], [W / 5, -D + 1.4]]) { uB(1.6, 0.05, 0.8, '#f1f3f5', x, 0.76, z, g); for (const sx of [-0.75, 0.75]) uB(0.05, 0.74, 0.75, '#495057', x + sx, 0.38, z, g);
      uB(0.7, 0.42, 0.04, '#111', x, 1.05, z - 0.25, g); uB(0.62, 0.34, 0.01, ulit('#74c0fc'), x, 1.05, z - 0.225, g); uB(0.08, 0.2, 0.08, '#333', x, 0.86, z - 0.27, g); uChair(g, x, z + 0.7, Math.PI, '#212529'); }
    const dt = new THREE.Group(); dt.position.set(-W / 2 + 1.2, 0, -2.4); g.add(dt); uB(0.06, 0.9, 0.06, '#495057', 0, 0.45, 0, dt); const top = uB(1.3, 0.04, 0.9, '#f8f9fa', 0, 1.0, 0, dt); top.rotation.x = -0.35;
    const pl = uP(1.1, 0.7, bp, 0, 1.03, 0, dt, 0, -Math.PI / 2 - 0.35);
    uShelves(g, 1.8, 2.0, 0.35, W / 2 - 0.25, -2.6, -Math.PI / 2, '#adb5bd', (k, y, h, r) => { for (let i = 0; i < 12; i++) uB(0.1, h * 0.75, 0.3, ['#1864ab', '#2b8a3e', '#c92a2a', '#495057'][(i + r) % 4], -0.8 + i * 0.145, y + h * 0.38, 0, k); }, 4);
    uC(0.6, 0.6, 0.05, '#e9ecef', 0.4, 0.74, -2.2, g, 24); uC(0.06, 0.06, 0.72, '#495057', 0.4, 0.37, -2.2, g); for (let i = 0; i < 3; i++) uC(0.04, 0.04, 0.6, '#f8f9fa', 0.3 + i * 0.1, 0.8, -2.2, g, 6).rotation.z = Math.PI / 2;
    uKeeper('suit', sd + 'k', -W / 4, -D + 2.0, g, Math.PI);
  },
  '🏪': (g, W, D, col, sd) => { // a general shop: back wall full of goods, two gondola rows facing the door, drinks fridges, counter with a till
    uB(W, 0.02, D, '#e9ecef', 0, 0.02, -D / 2, g);
    const goodsFill = (k, y, h, r) => { for (let i = 0; i < 10; i++) { const hh = h * (0.4 + random(sd + r + 'h' + i + k.position.x) * 0.4); uB(0.2, hh, 0.28, ['#e03131', '#f59f00', '#2f9e44', '#1c7ed6', '#ae3ec9', '#fab005', '#f76707', '#12b886'][Math.floor(random(sd + r + 'c' + i + k.position.z) * 8)], -0.99 + i * 0.22, y + hh / 2, 0, k); } };
    for (let x = -W / 2 + 1.4; x < W / 2 - 2.6; x += 2.5) uShelves(g, 2.4, 2.3, 0.45, x, -D + 0.3, 0, '#ced4da', goodsFill, 5);
    for (const z of [-D / 2 - 0.8, -D / 2 + 1.4]) for (const x of [-W / 4, W / 8]) { uShelves(g, 2.4, 1.5, 0.4, x, z, 0, '#adb5bd', goodsFill, 3); }
    for (const dx of [0, 1.1]) { uB(1.0, 2.1, 0.7, '#dee2e6', W / 2 - 0.7 - dx, 1.05, -D + 0.45, g); uP(0.85, 1.75, uTex(64, 128, (c) => { c.fillStyle = '#d0ebff'; c.fillRect(0, 0, 64, 128); for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) { c.fillStyle = ['#e03131', '#2f9e44', '#f76707', '#1c7ed6'][(r + k + dx) % 4]; c.fillRect(4 + k * 15, 8 + r * 24, 10, 18); } }), W / 2 - 0.7 - dx, 1.1, -D + 0.81, g); }
    uB(1.8, 1.0, 0.6, '#7a5537', W / 2 - 1.4, 0.5, -1.4, g); uB(1.9, 0.05, 0.7, '#f1f3f5', W / 2 - 1.4, 1.02, -1.4, g); uB(0.4, 0.28, 0.06, '#111', W / 2 - 1.0, 1.2, -1.45, g);
    uKeeper('ghutra', sd + 'k', W / 2 - 1.4, -2.0, g);
  },
};
UFURN['🧺'] = (g, W, D, col, sd) => { // laundry: washers with dryers stacked on top along the back wall, a rail of ironed thobes in bags, ironing table, counter
  uB(W, 0.02, D, '#e7f1fb', 0, 0.02, -D / 2, g);
  const n = Math.min(10, Math.floor((W - 1.2) / 0.78)), door = (x, y) => { const r = uC(0.23, 0.23, 0.03, '#343a40', x, y, -D + 0.74, g, 20); r.rotation.x = Math.PI / 2; const q = uC(0.18, 0.18, 0.035, ulit('#a5d8ff'), x, y, -D + 0.75, g, 20); q.rotation.x = Math.PI / 2; };
  for (let i = 0; i < n; i++) { const x = -W / 2 + 0.7 + i * 0.78;
    uB(0.72, 0.88, 0.66, '#f8f9fa', x, 0.45, -D + 0.4, g); door(x, 0.47); uB(0.5, 0.06, 0.02, '#ced4da', x, 0.82, -D + 0.74, g);
    uB(0.72, 0.8, 0.66, '#eef1f4', x, 1.3, -D + 0.4, g); door(x, 1.3); }
  const hang = []; for (let z = -1.8; z > -D + 2.2; z -= 0.2) hang.push(z);
  uB(0.04, 0.04, D - 3.6, '#adb5bd', W / 2 - 0.55, 2.15, -(1.8 + D - 2.2) / 2, g);
  for (const z of [-1.7, -D + 2.3]) uB(0.04, 2.15, 0.04, '#adb5bd', W / 2 - 0.55, 1.08, z, g);
  const hm = instanced(new THREE.BoxGeometry(0.08, 1.4, 0.52), new THREE.MeshLambertMaterial({color: '#f4f7fb'}), hang.length);
  hang.forEach((z, i) => setI(hm, i, [W / 2 - 0.55, 1.38, z], (random(sd + 'th' + i) - 0.5) * 0.15)); g.add(hm);
  const ib = new THREE.Group(); ib.position.set(-W / 2 + 1.4, 0, -2.6); g.add(ib); uB(1.5, 0.05, 0.45, '#74c0fc', 0, 0.9, 0, ib); for (const sx of [-0.55, 0.55]) uB(0.04, 0.9, 0.04, '#495057', sx, 0.45, 0, ib); uB(0.25, 0.12, 0.14, '#e9ecef', 0.3, 0.98, 0, ib);
  uB(2.0, 1.0, 0.6, col, W / 4, 0.5, -1.5, g); uB(2.1, 0.05, 0.7, '#f8f9fa', W / 4, 1.02, -1.5, g); for (let k = 0; k < 3; k++) uB(0.45, 0.25, 0.35, ['#e7f5ff', '#fff', '#d0ebff'][k], W / 4 - 0.6 + k * 0.5, 1.17, -1.5, g); // folded clothes waiting
  uKeeper('taqiyah', sd + 'k', W / 4, -2.1, g);
};
UFURN['🛒'] = UFURN['🏪'];
// ---- real-street shopfronts for the shops under houses: aluminium cladding in the shop's colour around the glass, a granite
// plinth, a rolled-up shutter box, a lightbox sign with spotlights, a split AC on the wall, stickers on the glass, and on the
// sidewalk the things that tell what kind of shop it is ----
const darker = (c, f) => '#' + new THREE.Color(c).multiplyScalar(f).getHexString();
const cladTex = (c0) => canvasTex(128, 128, (c) => { c.fillStyle = c0; c.fillRect(0, 0, 128, 128); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(0, 62, 128, 3); c.fillRect(62, 0, 3, 128); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(0, 0, 128, 12); }, true);
const stripeTex = (col) => canvasTex(256, 64, (c) => { for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#fff' : col; c.fillRect(k * 32, 0, 32, 64); } c.fillStyle = 'rgba(0,0,0,0.08)'; c.fillRect(0, 0, 256, 6); });
const valanceMat = (col) => new THREE.MeshLambertMaterial({side: THREE.DoubleSide, alphaTest: 0.5, map: canvasTex(512, 48, (c) => { for (let k = 0; k < 16; k++) { c.fillStyle = k % 2 ? '#fff' : col; c.fillRect(k * 32, 0, 32, 26); c.beginPath(); c.arc(k * 32 + 16, 26, 16, 0, Math.PI); c.fill(); } })});
// writing on the glass (white vinyl letters, or frosted film for shops that keep the inside private)
const stickerMat = (lines, frost) => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, map: canvasTex(512, 256, (c) => {
  if (frost) { c.fillStyle = 'rgba(236,240,244,0.88)'; c.fillRect(0, 0, 512, 256); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl';
  for (const [t, y, sz, color] of lines) { c.font = `900 ${sz}px ${FONT}`; c.lineWidth = 6; c.strokeStyle = frost ? 'rgba(255,255,255,0)' : 'rgba(0,0,0,0.35)'; c.strokeText(t, 256, y); c.fillStyle = color; c.fillText(t, 256, y); }
})});
const OPEN_MAT = new THREE.MeshBasicMaterial({map: canvasTex(256, 100, (c) => { c.fillStyle = '#121214'; c.fillRect(0, 0, 256, 100); c.strokeStyle = '#ff6b6b'; c.lineWidth = 6; c.strokeRect(8, 8, 240, 84); c.shadowColor = '#ff2d2d'; c.shadowBlur = 16; c.fillStyle = '#ffe3e3'; c.font = `900 54px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('مفتوح', 128, 52); })});
const GLASS_WORDS = {
  '🍽️': [['برجر • شاورما • بروستد', 90, 50, '#fff'], ['توصيل سريع 🛵', 180, 46, '#ffd43b']],
  '🛒': [['خضار • فواكه • مواد غذائية', 90, 46, '#fff'], ['مفتوح ٢٤ ساعة', 180, 50, '#ffd43b']],
  '🧺': [['غسيل • كوي • تنظيف جاف', 90, 48, '#fff'], ['استلام خلال ٢٤ ساعة', 180, 44, '#a5d8ff']],
  '🌸': [['عطور • دهن عود • بخور', 90, 50, '#ffe8a3'], ['عطور شرقية وفرنسية', 180, 42, '#fff']],
  '👗': [['تخفيضات ٣٠٪', 90, 64, '#fff'], ['وصل حديثاً', 180, 48, '#ffd43b']],
  '💇': [['صالون نسائي', 100, 64, '#a61e4d'], ['للسيدات فقط', 185, 46, '#495057']],
  '📐': [['تصميم • إشراف • رخص بناء', 120, 44, '#1864ab']],
  '🏪': [['أهلاً وسهلاً', 128, 60, '#fff']],
};
const FROST = new Set(['💇', '📐']);
const AB_MAT = new THREE.MeshBasicMaterial({map: canvasTex(256, 256, (c) => { c.fillStyle = '#23262b'; c.fillRect(0, 0, 256, 256); c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl';
  c.fillStyle = '#ffd43b'; c.font = `900 46px ${FONT}`; c.fillText('عرض اليوم', 128, 44); c.fillStyle = '#fff'; c.font = `800 36px ${FONT}`; c.fillText('برجر ١٨', 128, 112); c.fillText('شاورما ٩', 128, 164); c.fillStyle = '#ff8787'; c.fillText('بروستد ٢٢', 128, 216); })});
const fruitGeo = new THREE.SphereGeometry(0.075, 8, 6);
const pot = (p, x, z) => { uC(0.24, 0.18, 0.45, '#8d7b6a', x, 0.23, z, p, 12); const f = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), ulit('#2f9e44')); f.position.set(x, 0.78, z); f.scale.set(1, 1.25, 1); p.add(f); };
// a delivery scooter parked on its side stand (front = +z): tyres with rims and hubs, a raked fork, handlebar with grips,
// levers and mirrors, headlight + indicators, leg shield, floorboard, seat, engine + chrome exhaust, rear rack with the
// restaurant's insulated delivery box, tail light and number plate
const CHROME = new THREE.MeshPhongMaterial({color: '#d9dde2', shininess: 140, specular: '#ffffff'});
const BIKE_BOX = {};
const bikeBoxMat = (col) => BIKE_BOX[col] || (BIKE_BOX[col] = new THREE.MeshLambertMaterial({map: canvasTex(256, 224, (c) => { c.fillStyle = '#f8f9fa'; c.fillRect(0, 0, 256, 224); c.fillStyle = col; c.fillRect(0, 0, 256, 54); c.fillRect(0, 190, 256, 34);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = col; c.font = `900 64px ${FONT}`; c.fillText('توصيل', 128, 112); c.fillStyle = '#495057'; c.font = `700 30px ${FONT}`; c.fillText('🛵 طلبك يوصلك حار', 128, 160); })}));
const deliveryBike = (p, col, sd) => {
  const k = new THREE.Group(); k.rotation.z = 0.09; p.add(k); // leans on the side stand
  const axX = (m) => { m.rotation.z = Math.PI / 2; return m; };
  for (const [wz, front] of [[0.62, true], [-0.58, false]]) {
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.075, 10, 24), ulit('#18181b')); tyre.position.set(0, 0.31, wz); tyre.rotation.y = Math.PI / 2; k.add(tyre);
    axX(uC(0.18, 0.18, 0.07, '#2b2d33', 0, 0.31, wz, k, 20)); axX(uC(0.16, 0.16, 0.075, CHROME, 0, 0.31, wz, k, 20)); axX(uC(0.05, 0.05, 0.16, '#3a3d44', 0, 0.31, wz, k, 10));
    for (let i = 0; i < 5; i++) { const sp = uB(0.02, 0.3, 0.03, '#2b2d33', 0, 0.31, wz, k); sp.rotation.x = (i / 5) * Math.PI; }
    if (front) { const disc = axX(uC(0.11, 0.11, 0.01, CHROME, 0.06, 0.31, wz, k, 16)); disc.position.x = 0.065; }
  }
  // front: fork legs, mudguard, cowl with headlight, indicators, handlebar
  for (const fx of [-0.075, 0.075]) { const f = uC(0.025, 0.03, 0.68, CHROME, fx, 0.64, 0.56, k, 8); f.rotation.x = -0.24; }
  const mg = uB(0.13, 0.035, 0.42, col, 0, 0.6, 0.62, k); mg.rotation.x = 0.12;
  uB(0.3, 0.32, 0.22, col, 0, 1.0, 0.47, k);
  const hl = uC(0.075, 0.08, 0.05, new THREE.MeshBasicMaterial({color: '#fffbe6'}), 0, 1.02, 0.585, k, 16); hl.rotation.x = Math.PI / 2;
  for (const ix of [-0.17, 0.17]) uB(0.05, 0.035, 0.05, new THREE.MeshBasicMaterial({color: '#ffa94d'}), ix, 0.95, 0.57, k);
  axX(uC(0.017, 0.017, 0.64, '#2b2d33', 0, 1.18, 0.42, k, 8));
  for (const sx of [-1, 1]) { axX(uC(0.026, 0.026, 0.12, '#111', sx * 0.3, 1.18, 0.42, k, 8)); const lv = uB(0.14, 0.012, 0.025, '#adb5bd', sx * 0.24, 1.17, 0.47, k); lv.rotation.y = sx * 0.25;
    const st = uC(0.008, 0.008, 0.2, '#2b2d33', sx * 0.22, 1.28, 0.42, k, 6); st.rotation.z = -sx * 0.3; const mr = uC(0.055, 0.055, 0.015, '#1b1b1f', sx * 0.26, 1.39, 0.42, k, 12); mr.rotation.x = Math.PI / 2; mr.scale.set(1.3, 1, 1); }
  // middle: leg shield, floorboard, frame, seat
  const ls = uB(0.4, 0.56, 0.05, col, 0, 0.7, 0.36, k); ls.rotation.x = -0.2;
  uB(0.3, 0.05, 0.46, '#2b2d33', 0, 0.37, 0.08, k);
  const fr = uB(0.06, 0.06, 0.5, '#2b2d33', 0, 0.52, 0.32, k); fr.rotation.x = -0.8;
  uB(0.34, 0.3, 0.7, col, 0, 0.6, -0.32, k); uB(0.3, 0.08, 0.66, '#3a3d44', 0, 0.43, -0.32, k);
  const seat = uB(0.3, 0.11, 0.62, '#151517', 0, 0.8, -0.27, k); seat.scale.set(1, 1, 1); uB(0.32, 0.02, 0.6, '#2b2d33', 0, 0.75, -0.27, k);
  // engine, swing arm, exhaust, side stand
  uB(0.22, 0.22, 0.42, '#6c7077', 0.04, 0.36, -0.38, k); uB(0.05, 0.08, 0.6, '#2b2d33', -0.13, 0.33, -0.33, k);
  const ex = uC(0.045, 0.055, 0.55, CHROME, 0.17, 0.32, -0.45, k, 10); ex.rotation.x = Math.PI / 2 - 0.12; const tip = uC(0.04, 0.04, 0.06, '#111', 0.17, 0.35, -0.73, k, 10); tip.rotation.x = Math.PI / 2 - 0.12;
  const ss = uC(0.012, 0.012, 0.36, '#2b2d33', -0.16, 0.16, -0.05, k, 6); ss.rotation.z = -0.5;
  // back: rack, delivery box, tail light, plate
  uB(0.36, 0.025, 0.36, '#2b2d33', 0, 0.86, -0.62, k);
  const bx = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.44), [bikeBoxMat(col), bikeBoxMat(col), ulit(col), ulit('#e9ecef'), bikeBoxMat(col), bikeBoxMat(col)]);
  bx.position.set(0, 1.09, -0.62); k.add(bx); uB(0.48, 0.03, 0.46, col, 0, 1.31, -0.62, k);
  uB(0.16, 0.06, 0.03, new THREE.MeshBasicMaterial({color: '#ff3b3b'}), 0, 0.7, -0.68, k);
  for (const ix of [-0.12, 0.12]) uB(0.04, 0.03, 0.04, new THREE.MeshBasicMaterial({color: '#ffa94d'}), ix, 0.7, -0.68, k);
  uB(0.2, 0.11, 0.01, ulit('#f8f9fa'), 0, 0.58, -0.7, k); uB(0.2, 0.025, 0.012, ulit('#1c7ed6'), 0, 0.62, -0.705, k);
};
const dressShop = (g, b, s, zf, W, col, icon, sd, signMat) => {
  const hw = W / 2, door = 1.3, pw = hw - door - 0.14, pcx = (hw + door) / 2;
  const at = (lx, lz) => { const p = new THREE.Group(); p.position.set(lx, sidewalkY(b.x + s * lx, zf + s * lz), lz); g.add(p); return p; };
  // cladding + plinth + shutter box
  const clad = toon({map: cladTex(icon === '🌸' ? '#211c18' : darker(col, 0.72))});
  const fas = new THREE.Mesh(new THREE.BoxGeometry(W + 0.9, 0.62, 0.28), clad); fas.position.set(0, 3.2, 0.15); g.add(fas);
  for (const sx of [-1, 1]) { const pr = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.9, 0.28), clad); pr.position.set(sx * (hw + 0.22), 1.45, 0.15); g.add(pr); }
  box(W + 0.95, 0.24, 0.34, '#4a4d55', 0, 0.12, 0.16, g);
  if (icon === '🌸') for (const y of [2.9, 3.5]) box(W + 0.96, 0.05, 0.3, '#d4af37', 0, y, 0.16, g);
  box(W - 0.1, 0.28, 0.3, '#b7bcc3', 0, 2.75, 0.28, g);
  for (const sx of [-1, 1]) box(0.07, 2.55, 0.08, '#9aa0a8', sx * (hw - 0.07), 1.3, 0.2, g);
  // lightbox sign with two spotlights on arms
  const sw = Math.min(W, 10.4);
  box(sw + 0.34, 2.56, 0.36, '#d5d9de', 0, 4.6, 0.2, g);
  plane(sw, 2.3, signMat, 0, 4.6, 0.42, g, 0);
  for (const sx of [-0.32, 0.32]) { box(0.06, 0.06, 0.75, '#2b2d33', sx * sw, 5.98, 0.6, g); const h = uC(0.08, 0.11, 0.22, '#2b2d33', sx * sw, 5.92, 0.98, g, 10); h.rotation.x = 0.8; }
  // split AC on the wall beside the sign, its pipe going up to the flat above
  if (b.w / 2 - sw / 2 > 1.5) { const ax = (sw / 2 + 0.85) * (random(sd + 'ac') < 0.5 ? -1 : 1);
    box(0.86, 0.6, 0.32, '#eef0f2', ax, 4.15, 0.18, g); const f = uC(0.21, 0.21, 0.02, '#5c6066', ax - 0.1, 4.15, 0.35, g, 16); f.rotation.x = Math.PI / 2;
    box(0.05, 1.1, 0.05, '#f1f3f5', ax + 0.32, 5.0, 0.06, g); }
  // awning: shops that sell food keep the sun off their door
  if (['🍽️', '🛒', '🏪'].includes(icon)) {
    const aw = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, 0.05, 1.6), toon({map: stripeTex(col)})); aw.position.set(0, 2.66, 1.2); aw.rotation.x = 0.35; g.add(aw);
    uP(W + 0.2, 0.32, valanceMat(col), 0, 2.22, 1.96, g);
    for (const sx of [-1, 1]) { const arm = box(0.04, 0.04, 1.6, '#495057', sx * (hw + 0.08), 2.6, 1.2, g); arm.rotation.x = 0.35; }
  }
  // the glass: words on the left pane, a lit «مفتوح» sign on the right one
  const words = GLASS_WORDS[icon] ?? GLASS_WORDS['🏪'], frost = FROST.has(icon);
  if (frost) for (const sx of [-1, 1]) uP(pw, 1.5, stickerMat(sx < 0 ? words : [], true), sx * pcx, 0.95, 0.14, g);
  else uP(pw, pw / 2, stickerMat(words, false), -pcx, 1.25, 0.14, g);
  uP(0.72, 0.28, OPEN_MAT, pcx, 2.15, 0.14, g);
  // on the sidewalk / in the window
  if (icon === '🍽️') {
    const ab = at(hw - 0.8, 1.6); for (const sz of [-1, 1]) { const l = uB(0.6, 0.95, 0.03, '#2b2b31', 0, 0.47, sz * 0.13, ab); l.rotation.x = sz * 0.28; }
    uP(0.52, 0.52, AB_MAT, 0, 0.55, 0.15, ab, 0, -0.28);
    for (const tx of [-hw + 1.0, -hw + 2.7]) { if (tx > -door - 0.6) continue; const t = at(tx, 1.7); uB(0.7, 0.04, 0.7, '#f1f3f5', 0, 0.74, 0, t); uB(0.06, 0.72, 0.06, '#495057', 0, 0.37, 0, t); uChair(t, -0.6, 0, Math.PI / 2, col); uChair(t, 0.6, 0, -Math.PI / 2, col); }
    const mb = at(door + 0.6, 2.5); mb.rotation.y = Math.PI / 2; deliveryBike(mb, col, sd);
    pot(at(-door - 0.45, 0.55), 0, 0); pot(at(door + 0.45, 0.55), 0, 0);
  } else if (icon === '🛒' || icon === '🏪') {
    const st = at(-hw + 1.3, 1.1), fr = []; // fruit and veg crates on a tiered stand
    for (let r = 0; r < 3; r++) { uB(1.9, 0.06, 0.42, '#8b6b45', 0, 0.35 + r * 0.28, -0.3 + r * 0.32 - 0.32, st); for (let c2 = 0; c2 < 4; c2++) { uB(0.44, 0.16, 0.38, '#b08655', -0.69 + c2 * 0.46, 0.46 + r * 0.28, -0.62 + r * 0.32, st); for (let k = 0; k < 6; k++) fr.push([-0.82 + c2 * 0.46 + (k % 3) * 0.13, 0.57 + r * 0.28, -0.69 + r * 0.32 + Math.floor(k / 3) * 0.14, (r * 4 + c2) % 6]); } }
    for (const sx of [-0.92, 0.92]) uB(0.05, 0.95, 1.1, '#6b4f30', sx, 0.47, -0.3, st);
    const fm = instanced(fruitGeo, new THREE.MeshLambertMaterial({color: '#fff'}), fr.length); const FC = ['#e03131', '#f76707', '#fab005', '#2f9e44', '#ae3ec9', '#94d82d'];
    fr.forEach(([x, y, z, k], i) => { setI(fm, i, [x, y, z]); fm.setColorAt(i, new THREE.Color(FC[k])); }); st.add(fm);
    const wp = at(hw - 0.75, 1.3); for (let y = 0; y < 3; y++) for (let k = 0; k < 2; k++) uB(0.5, 0.3, 0.34, ulit('#74c0fc'), 0, 0.16 + y * 0.31, -0.18 + k * 0.36, wp);
    const fz = at(hw - 1.85, 1.2); uB(1.1, 0.85, 0.65, '#f8f9fa', 0, 0.43, 0, fz); uB(1.0, 0.04, 0.55, new THREE.MeshPhongMaterial({color: '#d0ebff', shininess: 120}), 0, 0.87, 0, fz); uB(1.1, 0.18, 0.02, ulit('#1c7ed6'), 0, 0.65, 0.33, fz);
  } else if (icon === '🌸') {
    for (const sx of [-1, 1]) { const u = at(sx * (door + 0.45), 0.6); uC(0.16, 0.24, 0.5, '#b08d3c', 0, 0.25, 0, u, 12); uC(0.26, 0.16, 0.3, '#d4af37', 0, 0.65, 0, u, 12); uC(0.05, 0.12, 0.25, '#d4af37', 0, 0.92, 0, u, 8); }
  } else if (icon === '👗') { // mannequins in the window
    for (const [mx, c2] of [[-pcx - 0.5, '#111'], [-pcx + 0.6, '#d6336c'], [pcx - 0.3, '#1864ab']]) { const m = at(mx, -0.7); m.position.y = 0;
      uC(0.18, 0.18, 0.04, '#adb5bd', 0, 0.02, 0, m); uC(0.02, 0.02, 0.5, '#adb5bd', 0, 0.27, 0, m, 6); uC(0.16, 0.36, 1.05, c2, 0, 1.0, 0, m, 14); uC(0.16, 0.13, 0.32, c2, 0, 1.68, 0, m, 12);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), ulit('#f1f3f5')); hd.position.set(0, 2.0, 0); m.add(hd); }
  } else { pot(at(-door - 0.45, 0.55), 0, 0); pot(at(door + 0.45, 0.55), 0, 0); }
};
SHOPS.forEach((sh) => dressShop(sh.g, {x: sh.x, w: 18}, 1, -8, 15.6, sh.bg, {'بقالات': '🛒', 'مغاسل': '🧺', 'مطاعم': '🍽️'}[sh.key], 'm' + sh.x, sh.signMat));
const underRoom = (g, W, D, col, icon, sd, wall) => {
  uP(W, D, ulit('#f8f9fa'), 0, FH - 0.03, -D / 2, g, 0, Math.PI / 2);
  uP(W, FH, ulit(wall), 0, FH / 2, -D, g);
  uP(D, FH, ulit(wall), -W / 2, FH / 2, -D / 2, g, Math.PI / 2); uP(D, FH, ulit(wall), W / 2, FH / 2, -D / 2, g, -Math.PI / 2);
  for (let k = 0; k < 3; k++) for (const lx of [-W / 4, W / 4]) uB(1.4, 0.04, 0.35, new THREE.MeshBasicMaterial({color: '#fffbe6'}), lx, FH - 0.06, -1.2 - k * (D - 2) / 2.4, g);
  (UFURN[icon] ?? UFURN['🏪'])(g, W, D, col, sd);
};
const UWALL = {'🍽️': '#fff1e6', '🌸': '#4a3326', '💇': '#ffe3ec', '👗': '#fff8f0', '📐': '#eef2f6', '🏪': '#f8f9fa'};
const underShops = [];
// handles that read better as words under the shop name (Arabic YouTube handles have no spaces)
const SIGN_SUB = {'@زينالعابدينعلاءالياسري': 'زين العابدين علاء الياسري'};
{
  UNDER.forEach(({o, b, s}) => {
    const zf = b.z + s * b.d / 2, W = Math.min(b.w - 1.6, 12.5);
    const [, icon, col] = UNDER_LOOK.find(([re]) => re.test(o.n));
    const g = new THREE.Group(); g.position.set(b.x, 0, zf + s * 0.02); g.rotation.y = s > 0 ? 0 : Math.PI; city.add(g);
    const RW = b.w - 0.5, RD = Math.min(b.d - 0.6, 11);
    underRoom(g, RW, RD, col, icon, 'u' + b.x + b.z, UWALL[icon] ?? '#f8f9fa');
    shopFront(g, W, b.w, '#2a2d34');
    const t = `${icon} ${o.n}`;
    dressShop(g, b, s, zf, W, col, icon, 'u' + b.x + b.z, new THREE.MeshBasicMaterial({map: textBoard(1024, 230, col, [
      {text: t, y: 80, color: '#fff', font: `900 ${t.length > 14 ? 66 : 80}px ${FONT}`},
      SIGN_SUB[o.h] ? {text: SIGN_SUB[o.h], y: 170, color: '#ffe066', font: `800 56px ${FONT}`} : {text: o.h, y: 170, color: '#ffe066', font: `800 ${o.h.length > 16 ? 50 : 58}px Arial, sans-serif`, dir: 'ltr'},
    ], '#f1f3f5')}));
    underShops.push({n: o.n, h: o.h, owner: SIGN_SUB[o.h] ? {...o, h: '', n: SIGN_SUB[o.h]} : o, kind: 'محل', icon, note: 'محل تحت بيت', x: b.x, b: {x: b.x, z: zf + s * 0.6, w: 8, d: 3, f: 1}, front: s * 15.5, up: 5.5, ty: 3, ringDz: s * 3.4});
  });
}
// علم فاطمة: a second flag pole with the city flag (same waving cloth as the roundabout) by the main street
const flagOwner = (data.shops['محلات ثانية'] ?? []).find((o) => o.n.startsWith('علم'));
const FLAG2 = {x: -12, z: 8.6}; // moved off the school gate: open sidewalk east of the school fence
if (flagOwner) {
  const g = new THREE.Group(); g.position.set(FLAG2.x, 0, FLAG2.z); city.add(g);
  box(1.6, 0.5, 1.6, '#e9dcc0', 0, 0.25, 0, g);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.8, 10), tm('#ced4da')); pole.position.y = 3.3; pole.castShadow = true; g.add(pole);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), tm('#f5c343')); knob.position.y = 6.25; g.add(knob);
  // her own flag: her name + @handle on the cloth (no شرحوت logo)
  const tex = textBoard(768, 512, '#c92a2a', [
    {text: flagOwner.n.replace(/^علم\s*/, ''), y: 220, color: '#fff', font: `900 190px ${FONT}`},
    {text: flagOwner.h, y: 390, color: '#ffe066', font: `700 80px Arial, sans-serif`, dir: 'ltr'},
  ], '#ffe066');
  const flag = twoSided(flagGeo, THREE.MeshLambertMaterial, {}, tex); flag.scale.set(0.4, 0.4, 0.4); flag.position.set(0.08, 5.3, 0); g.add(flag);
  box(2.4, 1.1, 0.1, '#ffffff', 0, 1.6, 0.85, g);
  plane(2.3, 1.0, new THREE.MeshBasicMaterial({map: textBoard(512, 224, '#c92a2a', [
    {text: '🚩 ' + flagOwner.n, y: 92, color: '#fff', font: `900 76px ${FONT}`},
    {text: flagOwner.h, y: 172, color: '#ffe066', font: `700 40px Arial, sans-serif`, dir: 'ltr'},
  ])}), 0, 1.6, 0.91, g, 0);
  { const pm = g.children[g.children.length - 1].material; const bk = plane(2.3, 1.0, new THREE.MeshBasicMaterial({map: pm.map}), 0, 1.6, 0.79, g, 0); bk.rotation.y = Math.PI; }
  const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), tm('#495057')); p2.position.set(0, 0.8, 0.85); g.add(p2);
}
// more named streets (data.streetsFull after the first): a blue sign at the corner of the next cross street
const STREET_SIGNS = [[-49.4, -14], [62.6, 14], [-62.6, 14], [49.4, -14]];
const moreStreets = (data.streetsFull ?? []).slice(1).map((r, i) => {
  const [x, z] = STREET_SIGNS[i % STREET_SIGNS.length], nm = `شارع ${r.n}`;
  const g = new THREE.Group(); g.position.set(x, 0, z); city.add(g);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.6, 8), tm('#495057')); p.position.y = 1.8; g.add(p);
  box(2.5, 1.15, 0.08, '#ffffff', 0, 3.75, 0, g);
  plane(2.4, 1.05, new THREE.MeshBasicMaterial({map: textBoard(512, 224, '#1c5fb8', [
    {text: nm, y: 84, color: '#fff', font: `900 ${nm.length > 10 ? 60 : 78}px ${FONT}`},
    {text: r.h, y: 168, color: '#ffe066', font: `700 ${r.h.length > 12 ? 38 : 46}px Arial, sans-serif`, dir: 'ltr'},
  ])}), 0, 3.75, 0.06, g, 0);
  return {n: nm, h: r.h, kind: 'شارع', note: 'شارع باسم متابع', b: {x, z, w: 3, d: 3, f: 1.15}, front: 13, noRing: true};
});

// ---------- shop interiors on the main street (lights on, open for business) ----------
{
  const lit = (c) => new THREE.MeshLambertMaterial({color: c, emissive: c, emissiveIntensity: 0.12});
  const IB = (w, h, d, c, x, y, z, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? lit(c) : c); m.position.set(x, y, z); p.add(m); return m; };
  const IC = (rt, rb, h, c, x, y, z, p, seg = 16) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof c === 'string' ? lit(c) : c); m.position.set(x, y, z); p.add(m); return m; };
  const IP = (w, h, mat, x, y, z, p, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; p.add(m); return m; };
  const basic = (draw, w = 256, h = 128) => new THREE.MeshBasicMaterial({map: canvasTex(w, h, draw)});
  // a room behind an open ground floor: local origin = middle of the shop front, -z goes into the building
  const room = (x, zFront, W, D, wall, floor) => {
    const g = new THREE.Group(); g.position.set(x, 0, zFront); city.add(g);
    const w = W - 0.3;
    IP(w, D, lit(floor), 0, 0.03, -D / 2, g).rotation.x = -Math.PI / 2;
    IP(w, D, lit('#f1f3f5'), 0, FH - 0.03, -D / 2, g).rotation.x = Math.PI / 2;
    IP(w, FH, lit(wall), 0, FH / 2, -D, g);
    IP(D, FH, lit(wall), -w / 2, FH / 2, -D / 2, g, Math.PI / 2); IP(D, FH, lit(wall), w / 2, FH / 2, -D / 2, g, -Math.PI / 2);
    for (let k = 0; k < 3; k++) for (const lx of [-w / 4, w / 4]) IB(1.6, 0.04, 0.4, new THREE.MeshBasicMaterial({color: '#fffbe6'}), lx, FH - 0.06, -1.3 - k * (D - 2) / 2.2, g); // ceiling lights
    return g;
  };
  const keeper = (kind, seed, x, z, g, ry = 0) => { const p = PEOPLE(kind, seed); p.g.position.set(x, 0.03, z); p.g.rotation.y = ry; animatePerson(p, 0, false); g.add(p.g); return p; };
  const goods = (seed, rows = 4, w = 256, h = 160) => canvasTex(w, h, (c) => { c.fillStyle = '#f8f9fa'; c.fillRect(0, 0, w, h); const rh = h / rows; for (let r = 0; r < rows; r++) { let x = 3; while (x < w - 6) { const bw = 8 + random(seed + r + 'w' + x) * 14, bh = rh * (0.45 + random(seed + r + 'h' + x) * 0.4); c.fillStyle = ['#e03131', '#f59f00', '#2f9e44', '#1c7ed6', '#ae3ec9', '#fab005', '#f76707', '#12b886', '#d6336c', '#ffffff'][Math.floor(random(seed + r + 'c' + x) * 10)]; c.fillRect(x, (r + 1) * rh - 4 - bh, bw, bh); x += bw + 2; } c.fillStyle = '#adb5bd'; c.fillRect(0, (r + 1) * rh - 4, w, 4); } });

  // ---- product textures drawn like real packs: bottles, cans, cartons, chip bags, cereal boxes, oil, detergent, tea
  const R = (s) => { let h = hashCode(String(s)) ^ 0x9e3779b9; h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; // well-mixed hash, similar seeds give different picks
  const pick = (s, a) => a[Math.floor(R(s) * a.length)];
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.fill(); };
  const drink = (c, kind, x, y, w, h, s) => { // one item standing on the shelf, (x, y) = bottom-left
    if (kind === 'water') { c.fillStyle = '#d0ebff'; rr(c, x + w * 0.15, y - h * 0.8, w * 0.7, h * 0.8, 3); c.fillRect(x + w * 0.35, y - h * 0.95, w * 0.3, h * 0.2); c.fillStyle = '#1c7ed6'; c.fillRect(x + w * 0.33, y - h, w * 0.34, h * 0.07); c.fillStyle = '#fff'; c.fillRect(x + w * 0.15, y - h * 0.5, w * 0.7, h * 0.18); c.fillStyle = '#4dabf7'; c.fillRect(x + w * 0.25, y - h * 0.45, w * 0.5, h * 0.06); }
    else if (kind === 'laban') { c.fillStyle = '#fff'; c.fillRect(x + w * 0.1, y - h * 0.75, w * 0.8, h * 0.75); c.fillStyle = pick(s, ['#2f9e44', '#1971c2', '#e03131']); c.beginPath(); c.moveTo(x + w * 0.1, y - h * 0.75); c.lineTo(x + w * 0.5, y - h * 0.95); c.lineTo(x + w * 0.9, y - h * 0.75); c.fill(); c.fillRect(x + w * 0.1, y - h * 0.4, w * 0.8, h * 0.12); }
    else if (kind === 'juice') { c.fillStyle = pick(s, ['#f76707', '#fab005', '#e03131', '#82c91e']); c.fillRect(x + w * 0.1, y - h * 0.8, w * 0.8, h * 0.8); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + w / 2, y - h * 0.45, w * 0.22, 0, 7); c.fill(); c.fillStyle = '#ffe066'; c.beginPath(); c.arc(x + w / 2, y - h * 0.45, w * 0.13, 0, 7); c.fill(); }
    else if (kind === 'can') { c.fillStyle = pick(s, ['#e03131', '#2f9e44', '#f76707', '#1c7ed6', '#f8f9fa', '#7048e8']); c.fillRect(x + w * 0.15, y - h * 0.62, w * 0.7, h * 0.62); c.fillStyle = '#ced4da'; c.fillRect(x + w * 0.15, y - h * 0.66, w * 0.7, h * 0.05); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x + w * 0.2, y - h * 0.45, w * 0.6, h * 0.1); }
    else { c.fillStyle = pick(s, ['#3b1f12', '#e8590c', '#2b8a3e']); rr(c, x + w * 0.2, y - h * 0.82, w * 0.6, h * 0.82, 4); c.fillRect(x + w * 0.38, y - h, w * 0.24, h * 0.2); c.fillStyle = '#e03131'; c.fillRect(x + w * 0.2, y - h * 0.55, w * 0.6, h * 0.2); c.fillStyle = '#fff'; c.fillRect(x + w * 0.3, y - h * 0.48, w * 0.4, h * 0.05); }
  };
  const drinksTex = (seed, rows = 5, W = 256, H = 256) => canvasTex(W, H, (c) => {
    c.fillStyle = '#e9f4ff'; c.fillRect(0, 0, W, H); const rh = H / rows;
    for (let r = 0; r < rows; r++) { const kind = ['water', 'laban', 'juice', 'can', 'soda'][(r + Math.floor(R(seed + 'o') * 5)) % 5], n = kind === 'can' ? 11 : 8, w = W / n;
      for (let k = 0; k < n; k++) drink(c, kind, k * w, (r + 1) * rh - 4, w, rh * 0.82, seed + r + kind + Math.floor(k / 3));
      c.fillStyle = '#adb5bd'; c.fillRect(0, (r + 1) * rh - 4, W, 4); }
  });
  const pack = (c, kind, x, y, w, h, s) => {
    const col = pick(s, ['#e03131', '#f59f00', '#1c7ed6', '#2f9e44', '#ae3ec9', '#f76707', '#d6336c', '#fab005']);
    if (kind === 'chips') { c.fillStyle = col; rr(c, x + 1, y - h * 0.85, w - 2, h * 0.85, 5); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + w / 2, y - h * 0.6, w * 0.3, h * 0.12, 0, 0, 7); c.fill(); c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(x + w / 2, y - h * 0.28, w * 0.18, 0, 7); c.fill(); }
    else if (kind === 'cereal') { c.fillStyle = col; c.fillRect(x + 1, y - h * 0.95, w - 2, h * 0.95); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + w / 2, y - h * 0.35, w * 0.3, 0, Math.PI); c.fill(); c.fillStyle = '#f4d58d'; c.fillRect(x + w * 0.25, y - h * 0.42, w * 0.5, h * 0.07); c.fillStyle = '#fff'; c.fillRect(x + w * 0.15, y - h * 0.85, w * 0.7, h * 0.12); }
    else if (kind === 'tins') { c.fillStyle = '#ced4da'; c.fillRect(x + 2, y - h * 0.55, w - 4, h * 0.55); c.fillStyle = col; c.fillRect(x + 2, y - h * 0.48, w - 4, h * 0.38); c.fillStyle = '#fff'; c.fillRect(x + w * 0.25, y - h * 0.36, w * 0.5, h * 0.12); }
    else if (kind === 'oil') { c.fillStyle = '#fcc419'; rr(c, x + w * 0.15, y - h * 0.85, w * 0.7, h * 0.85, 4); c.fillStyle = '#2f9e44'; c.fillRect(x + w * 0.35, y - h, w * 0.3, h * 0.16); c.fillStyle = '#fff'; c.fillRect(x + w * 0.15, y - h * 0.5, w * 0.7, h * 0.22); c.fillStyle = '#e03131'; c.fillRect(x + w * 0.3, y - h * 0.44, w * 0.4, h * 0.08); }
    else if (kind === 'soap') { c.fillStyle = pick(s, ['#1c7ed6', '#f76707', '#7048e8', '#0ca678']); rr(c, x + w * 0.1, y - h * 0.8, w * 0.8, h * 0.8, 5); c.fillRect(x + w * 0.55, y - h * 0.95, w * 0.25, h * 0.18); c.fillStyle = '#fff'; c.fillRect(x + w * 0.2, y - h * 0.55, w * 0.6, h * 0.2); }
    else { c.fillStyle = pick(s, ['#c92a2a', '#fab005', '#2b8a3e']); c.fillRect(x + 1, y - h * 0.6, w - 2, h * 0.6); c.fillStyle = '#fff3bf'; c.fillRect(x + w * 0.15, y - h * 0.45, w * 0.7, h * 0.15); } // tea / sugar boxes
  };
  const shelfTex = (seed, rows = 4, W = 512, H = 192) => canvasTex(W, H, (c) => {
    c.fillStyle = '#f1f3f5'; c.fillRect(0, 0, W, H); const rh = H / rows;
    for (let r = 0; r < rows; r++) { let x = 0; while (x < W - 10) { const kind = pick(seed + r + 'k' + x, ['chips', 'cereal', 'tins', 'oil', 'soap', 'tea']), n = 3 + Math.floor(R(seed + r + 'n' + x) * 3), w = {chips: 26, cereal: 24, tins: 17, oil: 16, soap: 20, tea: 22}[kind];
        for (let k = 0; k < n && x < W - 10; k++, x += w) pack(c, kind, x, (r + 1) * rh - 5, w, rh * 0.85, seed + r + kind + x - k * w); x += 4; }
      c.fillStyle = '#ced4da'; c.fillRect(0, (r + 1) * rh - 5, W, 5); c.fillStyle = '#ffe066'; for (let x2 = 10; x2 < W; x2 += 64) c.fillRect(x2, (r + 1) * rh - 5, 16, 5); } // shelf edges + price tags
  });
  const signTex = (bg, fg, text, W = 512, H = 64, size = 38) => basic((c) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.font = `900 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillText(text, W / 2, H / 2 + 2); }, W, H);

  // ---- بقالة (x -38): drinks fridges along the back, two islands of packed goods, bread rack, till with card machine, chips strip,
  // water + rice by the door, ice-cream chest, shopping baskets
  { const g = room(-38, -8, 18, 7.6, '#f1ece0', '#e3ddd0');
    // real 3D products: every item is a box, a cylinder or a sphere with its own colour, one instanced draw call per shape
    const P = {box: [], cyl: [], sph: []};
    let AX = 'x'; // shelves run along x (islands) or along z (the left wall)
    const put = (sh, a, y, f, sa, sy, sf, col) => (AX === 'x' ? P[sh].push([a, y, f, sa, sy, sf, col]) : P[sh].push([f, y, a, sf, sy, sa, col])); // y = bottom
    const COLS = ['#e03131', '#f59f00', '#1c7ed6', '#2f9e44', '#ae3ec9', '#f76707', '#d6336c', '#fab005', '#0ca678', '#c92a2a', '#1864ab', '#5c940d'];
    const KW = {cereal: 0.2, chips: 0.19, cans: 0.09, oil: 0.1, soap: 0.15, tissue: 0.26, tea: 0.12, water: 0.08, laban: 0.09, soda: 0.09, juice: 0.1};
    const item = (k, col, s, a, y, front, dir, maxH) => { const F = (dz) => front - dir * dz, d2 = (v) => dir * v;
      if (k === 'cereal') { const h = Math.min(0.3, maxH); for (const r of [0, 1, 2]) put('box', a, y, F(0.045 + r * 0.09), 0.18, h, 0.075, col); put('box', a, y + h * 0.5, F(0.004), 0.14, h * 0.25, 0.006, '#ffffff'); put('box', a, y + h * 0.82, F(0.004), 0.16, h * 0.08, 0.006, '#ffd43b'); }
      else if (k === 'chips') { const h = Math.min(0.27, maxH); for (const r of [0, 1]) put('box', a, y, F(0.05 + r * 0.11), 0.17, h, 0.09, col); put('sph', a, y + h * 0.45, F(0.002), 0.055, 0.04, 0.008, '#ffffff'); put('box', a, y + h * 0.88, F(0.008), 0.17, 0.02, 0.006, '#adb5bd'); }
      else if (k === 'cans') { for (const r of [0, 1]) for (const q of [0, 1]) { put('cyl', a, y + q * 0.122, F(0.045 + r * 0.09), 0.04, 0.12, 0.04, col); } put('box', a, y + 0.03, F(0.0), 0.06, 0.05, 0.004, '#ffffff'); put('box', a, y + 0.152, F(0.0), 0.06, 0.05, 0.004, '#ffffff'); }
      else if (k === 'oil') { const h = Math.min(0.26, maxH - 0.04); for (const r of [0, 1]) { put('cyl', a, y, F(0.05 + r * 0.1), 0.045, h, 0.045, '#fcc419'); put('cyl', a, y + h, F(0.05 + r * 0.1), 0.016, 0.04, 0.016, '#2f9e44'); } put('box', a, y + h * 0.35, F(0.003), 0.07, h * 0.3, 0.006, '#ffffff'); put('box', a, y + h * 0.42, F(0.0), 0.05, h * 0.1, 0.006, col); }
      else if (k === 'soap') { const h = Math.min(0.25, maxH - 0.05); for (const r of [0, 1]) { put('box', a, y, F(0.06 + r * 0.12), 0.13, h, 0.1, col); put('cyl', a + 0.035, y + h, F(0.06 + r * 0.12), 0.022, 0.05, 0.022, '#f8f9fa'); } put('box', a, y + h * 0.3, F(0.008), 0.1, h * 0.35, 0.006, '#ffffff'); }
      else if (k === 'tissue') { for (let q = 0; q < 3 && (q + 1) * 0.105 < maxH; q++) { put('box', a, y + q * 0.105, F(0.08), 0.25, 0.1, 0.16, '#f8f9fa'); put('box', a, y + q * 0.105 + 0.035, F(0.0), 0.25, 0.03, 0.006, col); } }
      else if (k === 'tea') { const h = Math.min(0.17, maxH); for (const r of [0, 1, 2]) put('box', a, y, F(0.035 + r * 0.075), 0.11, h, 0.065, col); put('box', a, y + h * 0.4, F(0.002), 0.08, h * 0.3, 0.006, '#fff3bf'); }
      else if (k === 'water') { for (const r of [0, 1, 2]) { put('cyl', a, y, F(0.04 + r * 0.08), 0.035, 0.2, 0.035, '#cfe8ff'); put('cyl', a, y + 0.2, F(0.04 + r * 0.08), 0.014, 0.025, 0.014, '#1c7ed6'); } put('box', a, y + 0.08, F(0.003), 0.07, 0.05, 0.006, '#ffffff'); }
      else if (k === 'laban') { for (const r of [0, 1, 2]) { put('box', a, y, F(0.04 + r * 0.08), 0.075, 0.18, 0.075, '#f8f9fa'); put('box', a, y + 0.18, F(0.04 + r * 0.08), 0.075, 0.03, 0.075, col); } put('box', a, y + 0.07, F(0.0), 0.075, 0.035, 0.004, col); }
      else if (k === 'soda') { const h = Math.min(0.26, maxH - 0.03); for (const r of [0, 1, 2]) { put('cyl', a, y, F(0.04 + r * 0.085), 0.038, h, 0.038, pick(s + 'sd', ['#3b1f12', '#e8590c', '#2b8a3e', '#c5f6fa'])); put('cyl', a, y + h, F(0.04 + r * 0.085), 0.014, 0.025, 0.014, '#e03131'); } put('box', a, y + h * 0.45, F(0.0), 0.08, h * 0.2, 0.006, col); }
      else { for (const r of [0, 1, 2]) put('box', a, y, F(0.045 + r * 0.09), 0.09, 0.2, 0.065, col); put('box', a, y + 0.07, F(0.0), 0.06, 0.06, 0.004, '#ffffff'); } // juice cartons
    };
    const fillShelf = (seed, a0, a1, y, front, dir, maxH, kinds) => { let a = a0 + 0.04, i = 0;
      while (a < a1 - 0.12) { const s = seed + '_' + i++, k = pick(s + 'k', kinds), col = pick(s + 'c', COLS), w = KW[k], n = 2 + Math.floor(R(s + 'n') * 4);
        put('box', a + 0.04, y - 0.05, front + dir * 0.012, 0.07, 0.035, 0.006, '#ffe066'); // price tag on the shelf edge
        for (let f = 0; f < n && a + w < a1; f++, a += w + 0.006) item(k, col, s, a + w / 2, y, front, dir, maxH);
        a += 0.03; } };
    const DRY = ['cereal', 'chips', 'cans', 'oil', 'soap', 'tissue', 'tea', 'chips', 'cans'], COLD = ['water', 'laban', 'soda', 'juice', 'cans', 'water'];
    IP(17.7, 7.6, basic((c) => { c.fillStyle = '#e9e3d6'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#cfc7b6'; c.lineWidth = 1; for (let x = 0; x < 256; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 128); c.stroke(); } for (let y = 0; y < 128; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); } }), 0, 0.035, -3.8, g).rotation.x = -Math.PI / 2; // tiled floor
    // drinks fridges: hollow cabinets, lit back, glass shelves full of bottles, cartons and cans, glass doors with handles
    for (let k = 0; k < 6; k++) { const x = -6.5 + k * 2.6;
      IB(2.4, 2.4, 0.05, '#f8f9fa', x, 1.2, -7.55, g); for (const s2 of [-1, 1]) IB(0.15, 2.4, 0.9, '#f8f9fa', x + s2 * 1.125, 1.2, -7.1, g);
      IB(2.4, 0.36, 0.9, '#f8f9fa', x, 2.22, -7.1, g); IB(2.1, 0.08, 0.02, new THREE.MeshBasicMaterial({color: '#fffbe6'}), x, 2.0, -6.7, g); IB(2.4, 0.22, 0.9, '#495057', x, 0.11, -7.1, g);
      IP(2.1, 1.8, new THREE.MeshBasicMaterial({map: drinksTex('fr' + k), color: '#c8ccd0'}), x, 1.12, -7.5, g);
      for (const [i, y] of [0.24, 0.6, 0.96, 1.32, 1.68].entries()) { IB(2.1, 0.02, 0.8, new THREE.MeshPhongMaterial({color: '#e7f5ff', transparent: true, opacity: 0.5}), x, y - 0.01, -7.1, g); fillShelf('fr' + k + i, x - 1.05, x + 1.05, y, -6.72, 1, 0.33, COLD); }
      IB(2.1, 2.0, 0.02, GLASS, x, 1.15, -6.62, g); IB(0.05, 2.0, 0.05, '#868e96', x, 1.15, -6.6, g); for (const s2 of [-1, 1]) IB(0.04, 0.5, 0.04, '#adb5bd', x + s2 * 0.12, 1.2, -6.56, g); }
    IP(15, 0.38, signTex('#2f9e44', '#fff', 'مشروبات باردة 🥤 ألبان 🥛 عصيرات', 1024, 52, 34), 0, 2.72, -6.64, g);
    // two double-sided islands: base, centre panel, four shelves a side stacked with real packs, tissue packs on top
    for (const zc of [-3.2, -5.0]) { IB(8.5, 0.12, 0.9, '#868e96', -1.6, 0.06, zc, g); IB(8.5, 1.7, 0.05, '#dee2e6', -1.6, 0.97, zc, g);
      for (const dir of [1, -1]) { const front = zc + dir * 0.45;
        for (const [i, y] of [0.14, 0.55, 0.96, 1.37].entries()) { IB(8.5, 0.03, 0.42, '#ced4da', -1.6, y - 0.015, zc + dir * 0.235, g); IB(8.5, 0.05, 0.012, '#f1f3f5', -1.6, y - 0.04, front, g); fillShelf('g' + zc + dir + i, -5.85, 2.65, y, front, dir, 0.36, DRY); } }
      for (const e of [-1, 1]) IP(0.85, 1.55, new THREE.MeshBasicMaterial({map: shelfTex('ec' + zc + e, 4, 128, 192)}), -1.6 + e * 4.26, 0.9, zc, g, e * Math.PI / 2); // end caps
      for (let k = 0; k < 14; k++) { const x = -5.55 + k * 0.6; for (let q = 0; q < 3; q++) put('box', x, 1.82 + q * 0.1, zc, 0.52, 0.1, 0.36, '#f8f9fa'); for (const s2 of [-1, 1]) put('box', x, 1.86, zc + s2 * 0.182, 0.52, 0.04, 0.006, pick('ts' + k, ['#1c7ed6', '#e64980', '#2f9e44'])); } }
    // tall shelves on the left wall: rice, sugar, oil, tins, cleaning stuff up to the ceiling
    IB(0.05, 2.3, 4.2, '#dee2e6', -8.8, 1.15, -4.25, g);
    AX = 'z'; for (const [i, y] of [0.14, 0.55, 0.96, 1.37, 1.78].entries()) { IB(0.45, 0.03, 4.2, '#ced4da', -8.6, y - 0.015, -4.25, g); fillShelf('w' + i, -6.3, -2.2, y, -8.38, 1, 0.36, DRY); } AX = 'x';
    // freezer chest: frozen chicken, vegetables, samosa boxes under a glass lid
    IB(2.0, 0.85, 0.9, '#f8f9fa', 5.6, 0.43, -5.0, g); IB(2.0, 0.15, 0.02, '#1c7ed6', 5.6, 0.7, -4.54, g); IB(1.9, 0.04, 0.8, GLASS, 5.6, 0.87, -5.0, g);
    for (let k = 0; k < 24; k++) put('box', 4.85 + (k % 8) * 0.21, 0.62 + (k > 15 ? 0.06 : 0), -5.25 + Math.floor(k / 8) * 0.25, 0.19, 0.08, 0.22, pick('fz' + k, ['#ffffff', '#ffa94d', '#69db7c', '#ff8787', '#74c0fc']));
    IP(1.6, 0.3, signTex('#1c7ed6', '#fff', 'مجمدات ❄️', 256, 48, 30), 5.6, 1.25, -5.46, g);
    // produce stand by the door: crates of tomatoes, onions, potatoes, oranges
    IB(3.2, 0.5, 0.75, '#8c6a45', -1.3, 0.25, -1.3, g);
    [['#e03131', 0.045], ['#b5562b', 0.05], ['#d4b483', 0.055], ['#fd7e14', 0.05]].forEach(([col, r], j) => { const cx = -2.45 + j * 0.77; IB(0.72, 0.18, 0.66, '#c49a6c', cx, 0.59, -1.3, g);
      for (let q = 0; q < 2; q++) for (let ix = 0; ix < 6 - q; ix++) for (let iz = 0; iz < 6 - q; iz++) put('sph', cx - 0.27 + (ix + q * 0.5) * 0.11, 0.62 + q * 0.07, -1.57 + (iz + q * 0.5) * 0.105, r, r * 0.9, r, col); });
    IP(6, 0.35, signTex('#1c7ed6', '#fff', 'مواد غذائية • منظفات • معلبات', 768, 48, 30), -1.6, 2.6, -4.1, g);
    // till: counter, register, card machine, chips strip, cigarettes/phone-card cabinet behind
    IB(2.6, 1.05, 0.8, '#a0784f', 5.6, 0.53, -1.3, g); IB(2.7, 0.06, 0.9, '#6b4a2a', 5.6, 1.08, -1.3, g);
    IB(0.45, 0.25, 0.35, '#212529', 5.0, 1.24, -1.3, g); IB(0.4, 0.3, 0.04, new THREE.MeshBasicMaterial({color: '#74c0fc'}), 5.0, 1.5, -1.42, g); IB(0.12, 0.05, 0.2, '#343a40', 6.2, 1.14, -1.1, g); IB(0.1, 0.02, 0.06, new THREE.MeshBasicMaterial({color: '#69db7c'}), 6.2, 1.17, -1.06, g); // register + card machine
    for (let k = 0; k < 6; k++) { IB(0.24, 0.3, 0.1, ['#e03131', '#fab005', '#1c7ed6', '#2f9e44', '#f76707', '#ae3ec9'][k], 6.7, 1.4 - k * 0.0, -0.95 + 0 * k, g).position.set(4.3 + k * 0.28, 1.26, -0.88); } // chocolates on the counter front
    { const strip = IB(0.04, 1.6, 0.02, '#868e96', 7.2, 1.6, -0.9, g); for (let k = 0; k < 5; k++) IB(0.3, 0.36, 0.08, ['#e03131', '#fab005', '#1c7ed6', '#2f9e44', '#f76707'][k], 7.2, 2.2 - k * 0.32, -0.85, g); } // chips clip strip
    IB(2.0, 1.4, 0.45, '#6b4a2a', 5.6, 2.2, -2.5, g); IP(1.9, 1.3, new THREE.MeshBasicMaterial({map: shelfTex('cig', 5, 256, 160)}), 5.6, 2.2, -2.27, g);
    keeper('shemagh', 'gk', 5.6, -2.0, g);
    // bread rack on the right wall
    { IB(0.6, 2.0, 1.8, '#adb5bd', 8.5, 1.0, -4.0, g); for (let r = 0; r < 4; r++) { IB(0.6, 0.04, 1.8, '#868e96', 8.5, 0.3 + r * 0.5, -4.0, g); for (let k = 0; k < 4; k++) IB(0.45, 0.22, 0.36, r % 2 ? '#e8c37a' : '#f3d9a4', 8.45, 0.43 + r * 0.5, -4.7 + k * 0.45, g); } IP(1.6, 0.3, signTex('#e67700', '#fff', 'خبز طازج', 256, 48, 30), 8.75, 2.2, -4.0, g, -Math.PI / 2); }
    // water packs + rice sacks with a printed label, shopping baskets by the door, ice-cream chest
    for (let k = 0; k < 6; k++) { IB(0.75, 0.32, 0.55, '#a5d8ff', -7.4 + (k % 2) * 0.8, 0.18 + Math.floor(k / 2) * 0.33, -1.2, g); IB(0.76, 0.08, 0.56, '#1c7ed6', -7.4 + (k % 2) * 0.8, 0.2 + Math.floor(k / 2) * 0.33, -1.2, g); }
    for (let k = 0; k < 4; k++) { IB(0.7, 0.28, 0.45, '#f4e9d0', -5.6, 0.16 + k * 0.29, -1.0, g); IB(0.4, 0.14, 0.01, k % 2 ? '#e03131' : '#2f9e44', -5.6, 0.16 + k * 0.29, -0.77, g); }
    for (let k = 0; k < 4; k++) { IB(0.5, 0.06, 0.35, '#e03131', -3.9, 0.06 + k * 0.08, -1.1, g); } IB(0.5, 0.25, 0.35, '#e03131', -3.9, 0.45, -1.1, g); IB(0.04, 0.2, 0.3, '#212529', -3.9, 0.66, -1.1, g); // basket stack
    IB(1.6, 0.8, 0.8, '#f8f9fa', 2.4, 0.4, -1.4, g); IB(1.6, 0.18, 0.02, '#1c7ed6', 2.4, 0.6, -0.99, g); IB(1.5, 0.04, 0.7, GLASS, 2.4, 0.82, -1.4, g); IP(1.4, 0.6, new THREE.MeshBasicMaterial({map: canvasTex(256, 96, (c) => { c.fillStyle = '#e7f5ff'; c.fillRect(0, 0, 256, 96); for (let k = 0; k < 14; k++) { c.fillStyle = ['#f783ac', '#ffd43b', '#8c5a2b', '#74c0fc', '#69db7c'][k % 5]; rr(c, 6 + (k % 7) * 36, 8 + Math.floor(k / 7) * 44, 30, 36, 5); c.fillStyle = '#fff'; c.fillRect(12 + (k % 7) * 36, 20 + Math.floor(k / 7) * 44, 18, 6); } })}), 2.4, 0.78, -1.4, g).rotation.x = -Math.PI / 2; // ice-cream chest
    { const geos = {box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), cyl: new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0), sph: new THREE.SphereGeometry(1, 8, 6).translate(0, 1, 0)};
      const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), c3 = new THREE.Color();
      for (const sh in P) { const L = P[sh]; if (!L.length) continue; const im = new THREE.InstancedMesh(geos[sh], new THREE.MeshLambertMaterial({color: '#ffffff', emissive: '#1e1e1e'}), L.length);
        L.forEach(([x, y, z, sx, sy, sz, col], i) => { im.setMatrixAt(i, m4.compose(v3.set(x, y, z), q4, s3.set(sx, sy, sz))); im.setColorAt(i, c3.set(col)); }); im.frustumCulled = false; g.add(im); } }
  }
  // ---- مغسلة (x -18): industrial washers + dryers, a two-level rail of thobes in plastic covers, wrapped bundles with tickets
  // on shelves, shemaghs folded red/white, steam press + ironing table, a price board over the counter, laundry carts
  { const g = room(-18, -8, 18, 7.6, '#e7f5ff', '#d5dbe0');
    for (let k = 0; k < 4; k++) { const x = -6.8 + k * 1.6; for (const [y, h] of [[0.7, 1.4], [2.15, 1.1]]) { IB(1.45, h, 1.0, '#f1f3f5', x, y, -6.9, g); const d = IC(0.42, 0.42, 0.06, new THREE.MeshPhongMaterial({color: '#4dabf7', shininess: 90, transparent: true, opacity: 0.8}), x, y, -6.38, g, 20); d.rotation.x = Math.PI / 2; IC(0.47, 0.47, 0.03, '#868e96', x, y, -6.4, g, 20).rotation.x = Math.PI / 2; IB(1.2, 0.12, 0.02, '#343a40', x, y + h / 2 - 0.12, -6.39, g); IB(0.1, 0.05, 0.02, new THREE.MeshBasicMaterial({color: '#69db7c'}), x + 0.45, y + h / 2 - 0.12, -6.38, g); } }
    // thobes on hangers in clear covers: silhouette with collar, placket and buttons
    const thobe = (col) => new THREE.MeshBasicMaterial({transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, map: canvasTex(64, 192, (c) => {
      c.fillStyle = col; c.beginPath(); c.moveTo(22, 14); c.lineTo(6, 24); c.lineTo(2, 74); c.lineTo(10, 76); c.lineTo(12, 40); c.lineTo(12, 188); c.lineTo(52, 188); c.lineTo(52, 40); c.lineTo(54, 76); c.lineTo(62, 74); c.lineTo(58, 24); c.lineTo(42, 14); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(32, 16); c.lineTo(32, 62); c.stroke(); c.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 24; y < 60; y += 10) { c.beginPath(); c.arc(32, y, 1.6, 0, 7); c.fill(); }
      c.fillStyle = col; c.fillRect(24, 8, 16, 9); c.strokeRect(24, 8, 16, 9); // collar
      c.fillStyle = 'rgba(200,230,255,.35)'; c.fillRect(0, 4, 64, 188); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(8, 30, 3, 150); // plastic cover sheen
      c.fillStyle = '#fab005'; c.fillRect(40, 90, 10, 12); // ticket
    })});
    const TH = ['#ffffff', '#ffffff', '#f8f9fa', '#ffffff', '#dfe7ef', '#e9e4da', '#c5ccd3', '#ffffff'].map(thobe);
    for (const [y, z] of [[2.95, -6.0], [1.55, -5.6]]) { IB(7.6, 0.06, 0.06, '#868e96', 3.2, y, z, g); for (let k = 0; k < 15; k++) { const x = -0.3 + k * 0.5; IP(0.42, 1.3, TH[(k * 3 + (y > 2 ? 1 : 0)) % TH.length], x, y - 0.68, z, g); IB(0.02, 0.1, 0.02, '#495057', x, y - 0.02, z, g); } }
    for (const x of [-0.6, 7.0]) IB(0.06, 3.0, 0.06, '#868e96', x, 1.5, -5.8, g); // rail posts
    // shelves on the right wall: wrapped bundles with yellow tickets, folded shemaghs red/white
    const shm = basic((c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 32); c.fillStyle = '#c92a2a'; for (let x = 0; x < 64; x += 8) for (let y = 0; y < 32; y += 8) if ((x + y) % 16 === 0) c.fillRect(x, y, 5, 5); }, 64, 32);
    IB(0.7, 2.6, 2.8, '#adb5bd', 8.45, 1.3, -3.3, g);
    for (let r = 0; r < 4; r++) { IB(0.7, 0.04, 2.8, '#868e96', 8.45, 0.2 + r * 0.65, -3.3, g); for (let k = 0; k < 5; k++) { const z = -4.4 + k * 0.55;
      if (r === 3) { for (let q = 0; q < 3; q++) { const m = IB(0.45, 0.07, 0.4, shm, 8.4, 0.26 + r * 0.65 + q * 0.075, z, g); } }
      else { IB(0.5, 0.3, 0.45, new THREE.MeshPhongMaterial({color: ['#ffffff', '#e7f5ff', '#f1f3f5'][(r + k) % 3], transparent: true, opacity: 0.92, shininess: 80}), 8.4, 0.37 + r * 0.65, z, g); IB(0.02, 0.1, 0.1, '#fab005', 8.14, 0.4 + r * 0.65, z, g); } } }
    // steam press + ironing table with iron
    IB(1.5, 0.9, 0.6, '#dee2e6', 3.0, 0.45, -3.4, g); IB(1.3, 0.08, 0.5, '#495057', 3.0, 1.15, -3.4, g); IB(0.06, 0.25, 0.06, '#495057', 3.65, 1.0, -3.4, g); IB(1.2, 0.05, 0.45, '#f8f9fa', 3.0, 0.93, -3.4, g);
    IB(1.8, 0.05, 0.45, '#74c0fc', -0.8, 0.9, -3.4, g); for (const s2 of [-1, 1]) IB(0.05, 0.9, 0.05, '#868e96', -0.8 + s2 * 0.6, 0.45, -3.4, g); IB(0.3, 0.15, 0.16, '#f8f9fa', -0.5, 0.99, -3.4, g); IB(0.02, 1.4, 0.02, '#212529', -0.5, 1.7, -3.4, g); // iron + its hanging cord
    { const th = IP(0.42, 1.3, TH[0], -1.2, 1.45, -3.0, g); th.rotation.y = 0.2; }
    // counter: price board above, wrapped orders, receipt printer
    IB(4.2, 1.05, 0.8, '#1c7ed6', 4.6, 0.53, -1.3, g); IB(4.3, 0.06, 0.9, '#e9ecef', 4.6, 1.08, -1.3, g);
    for (let k = 0; k < 3; k++) { IB(0.55, 0.16, 0.45, new THREE.MeshPhongMaterial({color: '#ffffff', transparent: true, opacity: 0.9, shininess: 80}), 3.0 + k * 0.7, 1.19, -1.3, g); IB(0.12, 0.02, 0.08, '#fab005', 3.0 + k * 0.7, 1.28, -1.2, g); }
    IB(0.4, 0.2, 0.35, '#212529', 5.6, 1.21, -1.3, g); IB(0.3, 0.25, 0.03, new THREE.MeshBasicMaterial({color: '#74c0fc'}), 5.6, 1.45, -1.45, g); IB(0.2, 0.12, 0.2, '#f8f9fa', 6.3, 1.17, -1.3, g);
    IP(3.4, 0.8, basic((c) => { c.fillStyle = '#1864ab'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#fff'; c.font = `900 26px ${FONT}`; c.textAlign = 'center'; c.direction = 'rtl'; c.fillText('الأسعار', 256, 30);
      c.font = `700 22px ${FONT}`; ['ثوب غسيل وكوي ٥', 'شماغ ٤', 'بشت ٢٥', 'كوي فقط ٣'].forEach((t, i) => c.fillText(t, 384 - (i % 2) * 256, 72 + Math.floor(i / 2) * 36)); }, 512, 128), 4.6, 2.72, -2.3, g);
    keeper('taqiyah', 'lk', 4.6, -2.1, g);
    for (const [x, col] of [[-6.0, '#ffd43b'], [-4.8, '#74c0fc']]) { IB(1.0, 0.7, 0.6, col, x, 0.45, -1.4, g); IB(1.0, 0.12, 0.6, '#f8f9fa', x, 0.85, -1.4, g); for (const dx of [-0.4, 0.4]) IC(0.06, 0.06, 0.04, '#212529', x + dx, 0.06, -1.4, g, 8).rotation.z = Math.PI / 2; } // laundry carts full of clothes
  }
  // ---- مطعم (x 18): tiled kitchen, picture menu, two shawarma spits with heaters, saj bread, broast pressure fryer, grill + hood,
  // order-number screen, sauces and napkins on the counter, drinks fridge, tables with trays of food
  { const g = room(18, -8, 18, 7.6, '#fff4e6', '#c8b8a0');
    IP(10.5, 3.15, basic((c) => { c.fillStyle = '#f8f9fa'; c.fillRect(0, 0, 256, 96); c.strokeStyle = '#dee2e6'; c.lineWidth = 1; for (let x = 0; x < 256; x += 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 96); c.stroke(); } for (let y = 0; y < 96; y += 12) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); } }), 2.6, 1.58, -7.56, g); // kitchen tiles
    const food = (c, i, cx, cy, r) => {
      if (i === 0) { c.fillStyle = '#f3e2c0'; c.save(); c.translate(cx, cy); c.rotate(-0.5); rr(c, -r * 0.35, -r, r * 0.7, r * 2, 10); c.fillStyle = '#c2783a'; c.fillRect(-r * 0.3, -r * 0.9, r * 0.6, r * 0.5); c.fillStyle = '#69db7c'; c.fillRect(-r * 0.2, -r * 0.95, r * 0.15, r * 0.2); c.restore(); }
      else if (i === 1) { for (const [dx, dy] of [[-0.4, 0.1], [0.35, 0.2], [0, -0.3]]) { c.fillStyle = '#d9822b'; c.beginPath(); c.ellipse(cx + dx * r, cy + dy * r, r * 0.42, r * 0.3, dx, 0, 7); c.fill(); c.fillStyle = '#f0a54a'; c.beginPath(); c.ellipse(cx + dx * r - 3, cy + dy * r - 3, r * 0.2, r * 0.12, dx, 0, 7); c.fill(); } }
      else if (i === 2) { c.fillStyle = '#e0a458'; c.beginPath(); c.ellipse(cx, cy - r * 0.35, r * 0.85, r * 0.42, 0, Math.PI, 0); c.fill(); c.fillStyle = '#69db7c'; c.fillRect(cx - r * 0.85, cy - r * 0.15, r * 1.7, r * 0.15); c.fillStyle = '#6b3d1f'; c.fillRect(cx - r * 0.8, cy, r * 1.6, r * 0.25); c.fillStyle = '#e0a458'; c.fillRect(cx - r * 0.8, cy + r * 0.25, r * 1.6, r * 0.25); }
      else { c.fillStyle = '#ffd43b'; for (let k = 0; k < 7; k++) c.fillRect(cx - r * 0.5 + k * r * 0.15, cy - r * 0.9 + (k % 3) * 5, r * 0.1, r * 0.8); c.fillStyle = '#e03131'; c.beginPath(); c.moveTo(cx - r * 0.65, cy - r * 0.2); c.lineTo(cx + r * 0.65, cy - r * 0.2); c.lineTo(cx + r * 0.5, cy + r * 0.8); c.lineTo(cx - r * 0.5, cy + r * 0.8); c.fill(); }
    };
    IP(6.2, 1.16, basic((c) => { c.fillStyle = "#212529"; c.fillRect(0, 0, 1024, 192); c.textAlign = 'center'; c.direction = 'rtl';
      ['شاورما ٨', 'بروستد ٢٢', 'برجر ١٥', 'بطاطس ٥'].forEach((t, i) => { const cx = 896 - i * 256; c.fillStyle = '#343a40'; c.fillRect(cx - 118, 10, 236, 172); food(c, i, cx, 82, 52); c.fillStyle = '#fff'; c.font = `900 30px ${FONT}`; c.fillText(t.split(' ')[0], cx, 160); c.fillStyle = '#ffd43b'; c.font = `900 28px ${FONT}`; c.fillText(t.split(' ')[1] + ' ر.س', cx, 186 - 2); }); }, 1024, 192), -1.0, 2.45, -7.5, g);
    IB(9.5, 1.05, 0.9, '#e8590c', 2.0, 0.53, -3.6, g); IB(9.6, 0.06, 1.0, '#ced4da', 2.0, 1.08, -3.6, g); IB(3.0, 0.45, 0.6, GLASS, 0.0, 1.33, -3.6, g);
    for (let k = 0; k < 4; k++) IC(0.16, 0.16, 0.06, '#f8f9fa', -1.1 + k * 0.7, 1.15, -3.6, g, 16); // plates of pickles/garlic in the glass case
    for (let k = 0; k < 4; k++) IC(0.13, 0.13, 0.05, ['#f1f3f5', '#ffd43b', '#e03131', '#69db7c'][k], -1.1 + k * 0.7, 1.2, -3.6, g, 16);
    // two spits: meat and chicken, each with a glowing heater behind
    for (const [x, meat] of [[-1.9, true], [-0.9, false]]) { const sp = new THREE.Group(); sp.position.set(x, 1.12, -5.8); g.add(sp); IB(0.7, 0.06, 0.7, '#adb5bd', 0, 0, 0, sp); IC(0.02, 0.02, 1.35, '#868e96', 0, 0.68, 0, sp, 8);
      const cone = IC(0.26, 0.15, 0.95, new THREE.MeshLambertMaterial({map: canvasTex(64, 64, (c) => { c.fillStyle = meat ? '#8a4b22' : '#d9a441'; c.fillRect(0, 0, 64, 64); c.fillStyle = meat ? '#b5672e' : '#f0c36a'; for (let y = 0; y < 64; y += 6) c.fillRect(0, y, 64, 3); c.fillStyle = meat ? '#5c2d10' : '#b07b26'; for (let k = 0; k < 18; k++) c.fillRect((k * 23) % 64, (k * 11) % 64, 4, 2); }), emissive: '#5a2a0a', emissiveIntensity: 0.3}), 0, 0.6, 0, sp); spits.push(cone);
      IB(0.55, 1.05, 0.06, '#495057', 0, 0.6, -0.4, sp); IP(0.45, 0.9, new THREE.MeshBasicMaterial({color: '#ff6b35'}), 0, 0.6, -0.36, sp); IC(0.32, 0.32, 0.03, '#adb5bd', 0, 0.06, 0, sp); }
    IB(1.1, 0.05, 0.6, '#c99a6b', 0.4, 1.14, -5.0, g); for (let k = 0; k < 6; k++) IC(0.24, 0.24, 0.012, '#f3e2c0', 0.25, 1.17 + k * 0.014, -5.0, g, 16); { const w = IC(0.05, 0.05, 0.3, '#e9ecef', 0.7, 1.19, -5.0, g, 8); w.rotation.z = Math.PI / 2; } // cutting board, saj bread stack, a wrapped sandwich
    // broast pressure fryer, flat grill + deep fryer under a hood
    IB(0.9, 1.1, 0.8, '#ced4da', 1.6, 0.55, -6.9, g); IC(0.32, 0.32, 0.12, '#868e96', 1.6, 1.16, -6.9, g, 18); IB(0.5, 0.08, 0.08, '#212529', 1.6, 1.3, -6.9, g); IC(0.08, 0.08, 0.04, '#e03131', 1.6, 0.85, -6.48, g, 12).rotation.x = Math.PI / 2;
    IB(4.0, 0.95, 0.7, '#ced4da', 4.3, 0.48, -6.9, g); IB(1.4, 0.06, 0.6, '#343a40', 3.2, 0.98, -6.9, g); for (let k = 0; k < 4; k++) IC(0.12, 0.12, 0.03, '#8a4b22', 2.8 + k * 0.28, 1.02, -6.9, g, 12); // grill with patties
    IB(1.2, 0.3, 0.6, '#212529', 5.0, 1.1, -6.9, g); IB(1.0, 0.04, 0.4, new THREE.MeshBasicMaterial({color: '#e0a458'}), 5.0, 1.26, -6.9, g); for (const s of [-1, 1]) IB(0.35, 0.25, 0.3, '#adb5bd', 5.0 + s * 0.3, 1.4, -6.75, g); // fryer + baskets
    IB(4.1, 0.7, 1.0, "#adb5bd", 4.35, 2.8, -7.0, g);
    // counter top: order screen, POS, sauces, napkins, trays
    IB(1.3, 0.5, 0.06, '#111', 4.6, 2.55, -3.9, g); IP(1.2, 0.42, basic((c) => { c.fillStyle = '#111'; c.fillRect(0, 0, 256, 96); c.fillStyle = '#ff6b6b'; c.font = '900 30px Arial'; c.textAlign = 'center'; c.fillText('57   58   59', 128, 44); c.fillStyle = '#69db7c'; c.font = `700 22px ${FONT}`; c.fillText('جاهز ✓ 56', 128, 82); }, 256, 96), 4.6, 2.55, -3.86, g); IB(0.02, 0.6, 0.02, '#495057', 4.6, 3.0, -3.9, g);
    IB(0.4, 0.22, 0.32, '#212529', 5.6, 1.22, -3.6, g); IB(0.36, 0.26, 0.03, new THREE.MeshBasicMaterial({color: '#74c0fc'}), 5.6, 1.44, -3.72, g);
    for (const [x, col] of [[3.4, '#e03131'], [3.55, '#f8f9fa'], [3.7, '#ffd43b']]) { IC(0.05, 0.05, 0.22, col, x, 1.22, -3.3, g, 10); IC(0.015, 0.03, 0.05, col, x, 1.36, -3.3, g, 8); }
    IB(0.22, 0.18, 0.14, '#adb5bd', 4.1, 1.2, -3.3, g); IB(0.18, 0.02, 0.1, '#ffffff', 4.1, 1.3, -3.3, g);
    for (let k = 0; k < 4; k++) IB(0.55, 0.025, 0.4, '#c92a2a', 6.6, 1.13 + k * 0.03, -3.6, g);
    IB(1.3, 2.2, 0.8, '#e03131', 7.6, 1.1, -6.9, g); IP(1.1, 1.8, new THREE.MeshBasicMaterial({map: drinksTex('dr', 6, 128, 192)}), 7.6, 1.15, -6.48, g); IB(1.1, 1.8, 0.02, GLASS, 7.6, 1.15, -6.47, g);
    keeper('taqiyah', 'rk', -1.4, -4.7, g); keeper('suit', 'rk2', 3.4, -4.6, g); keeper('ghutra', 'rc', 2.6, -2.5, g, Math.PI);
    // tables with trays: wrapped shawarma, fries box, cup with straw
    const meal = (x, z, s) => { IB(0.45, 0.02, 0.32, '#8c5a2b', x, 0.82, z, g); const w = IC(0.045, 0.045, 0.24, '#e9ecef', x - 0.08, 0.86, z, g, 8); w.rotation.z = Math.PI / 2; w.rotation.y = s;
      IB(0.1, 0.1, 0.07, '#e03131', x + 0.12, 0.88, z - 0.05, g); for (let k = 0; k < 4; k++) IB(0.015, 0.06, 0.015, '#ffd43b', x + 0.09 + k * 0.02, 0.95, z - 0.05, g);
      IC(0.04, 0.035, 0.13, '#f8f9fa', x + 0.15, 0.9, z + 0.08, g, 10); IC(0.006, 0.006, 0.08, '#e03131', x + 0.16, 1.0, z + 0.08, g, 6); };
    for (const [x, z] of [[-6.2, -1.6], [-6.2, -4.2], [-3.6, -1.6], [-3.6, -4.2]]) { IC(0.55, 0.55, 0.05, '#f8f9fa', x, 0.78, z, g); IC(0.06, 0.08, 0.75, '#495057', x, 0.38, z, g);
      for (const a of [0, Math.PI]) { const cx = x + Math.cos(a) * 0.85, cz = z + Math.sin(a) * 0.85; IB(0.42, 0.06, 0.42, '#e8590c', cx, 0.46, cz, g); IB(0.42, 0.5, 0.06, '#e8590c', cx + Math.cos(a) * 0.2, 0.72, cz, g).rotation.y = a + Math.PI / 2; for (const dx of [-0.17, 0.17]) for (const dz of [-0.17, 0.17]) IB(0.04, 0.44, 0.04, '#343a40', cx + dx, 0.22, cz + dz, g); }
      meal(x - 0.22, z, 0.3); if (z > -3) meal(x + 0.25, z + 0.05, -0.4); IB(0.12, 0.12, 0.08, '#adb5bd', x, 0.87, z - 0.3, g); }
    IP(1.6, 0.9, basic((c) => { c.fillStyle = '#2f9e44'; c.fillRect(0, 0, 256, 144); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(10, 10, 236, 124); c.beginPath(); c.moveTo(128, 10); c.lineTo(128, 134); c.stroke(); c.beginPath(); c.arc(128, 72, 20, 0, 7); c.stroke(); c.fillStyle = '#fff'; c.fillRect(70, 60, 6, 12); c.fillStyle = '#e03131'; c.fillRect(170, 80, 6, 12); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(8, 6, 64, 20); c.fillStyle = '#fff'; c.font = '700 14px Arial'; c.fillText('1 - 0', 22, 21); }, 256, 144), -8.75, 2.1, -2.9, g, Math.PI / 2); IB(0.06, 1.0, 1.7, '#111', -8.8, 2.1, -2.9, g); // TV with the match
  }
  // ---- ورشة أبو قحط (x 38): a car up on a two-post lift, tool chest, workbench, pegboard of tools, tyres, oil drums, compressor
  if (wsOwner) { const g = room(38, -8, 18, 7.6, '#dee2e6', '#868e96');
    IP(16, 4, lit('#6c7178'), 0, 0.035, -3.8, g).rotation.x = -Math.PI / 2;
    for (const x of [-6.3, -1.5]) { IB(0.35, FH - 0.2, 0.35, '#1c7ed6', x, (FH - 0.2) / 2, -3.6, g); IB(0.9, 0.1, 0.25, '#fab005', x + (x < -4 ? 0.6 : -0.6), 1.1, -3.6, g); }
    { const car = VEH.make.camry('#adb5bd'); car.position.set(-3.9, 1.15, -3.6); car.rotation.y = Math.PI / 2; car.scale.setScalar(0.92); g.add(car); }
    { const car = VEH.make.accent('#c92a2a'); car.position.set(3.6, 0.03, -3.4); car.rotation.y = Math.PI / 2 + 0.05; g.add(car); }
    IP(6.5, 1.6, basic((c) => { c.fillStyle = '#ced4da'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#adb5bd'; for (let x = 6; x < 512; x += 14) for (let y = 6; y < 128; y += 14) c.fillRect(x, y, 3, 3); c.fillStyle = '#343a40'; for (let k = 0; k < 18; k++) { const x = 20 + k * 27, y = 20 + (k % 3) * 34; if (k % 3 === 0) { c.fillRect(x, y, 5, 40); c.fillRect(x - 6, y, 17, 8); } else if (k % 3 === 1) { c.fillRect(x, y + 8, 5, 34); c.beginPath(); c.arc(x + 2, y + 6, 8, 0, 7); c.fill(); } else { c.fillStyle = '#e03131'; c.fillRect(x - 3, y + 14, 11, 26); c.fillStyle = '#343a40'; c.fillRect(x, y, 5, 16); } } }, 512, 128), 1.0, 2.1, -7.55, g);
    IB(4.0, 0.95, 0.9, '#8c6a45', 1.0, 0.48, -7.0, g); IB(4.1, 0.08, 1.0, '#495057', 1.0, 0.97, -7.0, g); IB(0.3, 0.25, 0.4, '#1c7ed6', -0.6, 1.13, -7.0, g); // workbench + vise
    { const tc = IB(1.6, 1.3, 0.75, '#e03131', 5.2, 0.65, -7.1, g); for (let k = 0; k < 6; k++) IB(1.5, 0.03, 0.02, '#adb5bd', 5.2, 0.15 + k * 0.2, -6.72, g); IB(1.5, 0.5, 0.65, '#c92a2a', 5.2, 1.55, -7.1, g); } // tool chest
    for (let k = 0; k < 6; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.15, 8, 16), lit('#1f2126')); t.rotation.x = Math.PI / 2; t.position.set(7.4, 0.16 + k * 0.3, -6.6 + (k > 2 ? 0 : 0)); g.add(t); }
    for (let k = 0; k < 4; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.15, 8, 16), lit('#1f2126')); t.position.set(7.4, 0.5, -5.2 + k * 0.32); t.rotation.y = Math.PI / 2; g.add(t); }
    for (const [x, c] of [[-7.4, '#1c7ed6'], [-6.6, '#2f9e44']]) { IC(0.32, 0.32, 0.9, c, x, 0.45, -7.0, g); IC(0.33, 0.33, 0.04, '#adb5bd', x, 0.62, -7.0, g); }
    { const cp = IC(0.3, 0.3, 1.1, '#e03131', -7.4, 0.45, -5.6, g); cp.rotation.z = Math.PI / 2; IB(0.4, 0.3, 0.3, '#343a40', -7.4, 0.85, -5.6, g); } // compressor
    IB(0.8, 0.4, 0.5, '#fab005', 0.6, 0.2, -2.0, g); IB(0.12, 0.12, 1.0, '#868e96', 0.6, 0.3, -1.4, g); // trolley jack
    keeper('suit', 'mk', 1.6, -4.4, g, -Math.PI / 2);
  }
  // ---- ألعاب جيش ملزلز (x -94): PlayStation-style game cases on the back shelves, controllers in a glass case and on a wall rack,
  // a racing-wheel demo seat in front of a screen running a racing game, two consoles on TVs with gaming chairs, LED strip
  if (gameOwner) { const g = room(GAME.x, GAME.z, 16.3, 7.0, '#1b1b2f', '#2b2d42');
    for (const s2 of [-1, 1]) IB(15.8, 0.06, 0.06, new THREE.MeshBasicMaterial({color: s2 > 0 ? '#7b2ff7' : '#15aabf'}), 0, FH - 0.15, s2 > 0 ? -6.9 : -0.2, g);
    // game cases: blue band on top, cover art below (racing, football, action, adventure), 5 shelves x 9 cases per unit
    const cover = (c, x, y, w, h, s) => {
      const r = (k) => random(s + k), kind = Math.floor(r('k') * 4);
      const sky = [['#4dabf7', '#d0ebff'], ['#2b8a3e', '#69db7c'], ['#212529', '#e8590c'], ['#5f3dc4', '#ffa94d']][kind];
      const gr = c.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); c.fillStyle = gr; c.fillRect(x, y, w, h);
      if (kind === 0) { c.fillStyle = '#495057'; c.beginPath(); c.moveTo(x + w * 0.42, y + h * 0.45); c.lineTo(x + w * 0.58, y + h * 0.45); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.fill(); c.fillStyle = ['#e03131', '#fab005', '#1c7ed6'][Math.floor(r('c') * 3)]; c.fillRect(x + w * 0.3, y + h * 0.68, w * 0.4, h * 0.16); c.fillStyle = '#111'; c.fillRect(x + w * 0.32, y + h * 0.82, w * 0.1, h * 0.06); c.fillRect(x + w * 0.58, y + h * 0.82, w * 0.1, h * 0.06); }
      else if (kind === 1) { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.strokeRect(x + w * 0.1, y + h * 0.55, w * 0.8, h * 0.4); c.beginPath(); c.arc(x + w / 2, y + h * 0.75, w * 0.12, 0, 7); c.stroke(); c.fillStyle = ['#e03131', '#1c7ed6', '#f8f9fa'][Math.floor(r('c') * 3)]; c.fillRect(x + w * 0.42, y + h * 0.25, w * 0.16, h * 0.3); c.beginPath(); c.arc(x + w / 2, y + h * 0.2, w * 0.08, 0, 7); c.fillStyle = '#f1c27d'; c.fill(); }
      else if (kind === 2) { c.fillStyle = '#111'; c.fillRect(x + w * 0.38, y + h * 0.35, w * 0.24, h * 0.55); c.beginPath(); c.arc(x + w / 2, y + h * 0.28, w * 0.11, 0, 7); c.fill(); c.fillStyle = '#ffd43b'; c.fillRect(x + w * 0.1, y + h * 0.15, w * 0.8, h * 0.05); }
      else { c.fillStyle = '#343a40'; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + w * 0.35, y + h * 0.4); c.lineTo(x + w * 0.6, y + h * 0.7); c.lineTo(x + w * 0.8, y + h * 0.5); c.lineTo(x + w, y + h); c.fill(); c.fillStyle = '#fff3bf'; c.beginPath(); c.arc(x + w * 0.75, y + h * 0.25, w * 0.1, 0, 7); c.fill(); }
      c.fillStyle = '#fff'; c.fillRect(x + w * 0.12, y + h * 0.08, w * 0.76, h * 0.05); // game title bar
      c.fillStyle = '#0b4fa8'; c.fillRect(x, y - h * 0.12, w, h * 0.12); c.fillStyle = '#fff'; c.fillRect(x + w * 0.08, y - h * 0.07, w * 0.3, h * 0.03); // blue PS-style band
    };
    const cases = (seed) => new THREE.MeshBasicMaterial({map: canvasTex(512, 384, (c) => {
      c.fillStyle = '#1c1c1c'; c.fillRect(0, 0, 512, 384);
      const rows = 5, rh = 384 / rows, cols = 9, cw = 512 / cols;
      for (let rr = 0; rr < rows; rr++) { for (let k = 0; k < cols; k++) { const hh = rh * 0.74; cover(c, k * cw + 3, rr * rh + rh * 0.17, cw - 6, hh, seed + rr + '_' + k); }
        c.fillStyle = '#e9ecef'; c.fillRect(0, (rr + 1) * rh - 5, 512, 5); c.fillStyle = '#ffd43b'; for (let k = 0; k < cols; k += 3) c.fillRect(k * cw + 8, (rr + 1) * rh - 5, 26, 5); } // shelf edges + price tags
    })});
    for (let k = 0; k < 3; k++) { const x = -3.6 + k * 3.6; IB(3.4, 2.5, 0.45, '#111', x, 1.3, -6.75, g); IP(3.2, 2.35, cases('gm' + k), x, 1.3, -6.51, g); }
    // 3D controller (generic two-grip pad), lying flat, scaled up a little so it reads from the street
    const pad = (body, accent) => { const p = new THREE.Group();
      IB(0.17, 0.034, 0.075, body, 0, 0, 0, p); IB(0.07, 0.006, 0.045, accent, 0, 0.019, -0.008, p);
      for (const s of [-1, 1]) { const gp = IB(0.048, 0.034, 0.095, body, s * 0.068, -0.003, 0.048, p); gp.rotation.y = s * 0.28;
        IC(0.013, 0.013, 0.02, '#111', s * 0.034, 0.025, 0.022, p, 10); IB(0.016, 0.03, 0.02, accent, s * 0.06, 0.008, -0.045, p); // stick, trigger
        for (const [dx, dz] of [[0.014, 0], [-0.014, 0], [0, 0.014], [0, -0.014]]) IB(0.009, 0.008, 0.009, s > 0 ? '#ced4da' : '#495057', s * 0.068 + dx, 0.02, -0.008 + dz, p); }
      p.scale.setScalar(1.6); return p; };
    // glass display counter by the door: controllers inside and on top, the till
    IB(3.2, 0.9, 0.9, '#212529', 2.6, 0.45, -1.4, g); IB(3.2, 0.12, 0.9, '#7b2ff7', 2.6, 0.06, -1.4, g);
    { const gl = IB(3.2, 0.32, 0.9, GLASS, 2.6, 1.06, -1.4, g); gl.renderOrder = 2; }
    for (let k = 0; k < 5; k++) { const p = pad(k % 2 ? '#f8f9fa' : '#212529', ['#1c7ed6', '#e03131', '#495057', '#7b2ff7', '#2f9e44'][k]); p.position.set(1.4 + k * 0.6, 0.94, -1.4); p.rotation.y = 0.2; g.add(p); }
    { const p = pad('#f8f9fa', '#212529'); p.position.set(3.4, 1.27, -1.2); p.rotation.y = -0.4; g.add(p); }
    IB(0.4, 0.3, 0.35, '#343a40', 1.5, 1.37, -1.5, g); IB(0.36, 0.22, 0.02, new THREE.MeshBasicMaterial({color: '#74c0fc'}), 1.5, 1.42, -1.33, g); // till
    // controllers rack on the left part of the back wall: slat panel with pads hanging face out, boxed pads below
    IB(2.6, 2.4, 0.08, '#e9ecef', -7.0 + 0.4, 1.5, -6.9, g);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { const p = pad(r === 1 ? '#212529' : '#f8f9fa', ['#1c7ed6', '#e03131', '#7b2ff7'][k]); p.rotation.x = Math.PI / 2; p.position.set(-7.4 + k * 0.8, 2.3 - r * 0.6, -6.8); g.add(p); }
    for (let k = 0; k < 4; k++) IB(0.5, 0.4, 0.12, k % 2 ? '#0b4fa8' : '#f8f9fa', -7.5 + k * 0.6, 0.55, -6.75, g);
    // racing wheel demo: screen on the left wall with a race running, wheel on a stand, pedals, bucket seat
    const race = basic((c) => {
      const gr = c.createLinearGradient(0, 0, 0, 120); gr.addColorStop(0, '#4dabf7'); gr.addColorStop(1, '#d0ebff'); c.fillStyle = gr; c.fillRect(0, 0, 512, 288);
      c.fillStyle = '#868e96'; for (let k = 0; k < 9; k++) c.fillRect(20 + k * 56, 90 - (k % 3) * 18, 30, 40 + (k % 3) * 18); // skyline
      c.fillStyle = '#51cf66'; c.fillRect(0, 128, 512, 160);
      c.fillStyle = '#495057'; c.beginPath(); c.moveTo(236, 128); c.lineTo(276, 128); c.lineTo(500, 288); c.lineTo(12, 288); c.fill();
      c.fillStyle = '#e03131'; for (const [a, b] of [[0, 1], [1, 0]]) { c.beginPath(); c.moveTo(a ? 236 : 276, 128); c.lineTo(a ? 12 : 500, 288); c.lineTo(a ? 40 : 472, 288); c.lineTo(a ? 240 : 272, 128); c.fill(); } // kerbs
      c.fillStyle = '#fff'; for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = t0 + 0.07, y0 = 128 + t0 * t0 * 160, y1 = 128 + t1 * t1 * 160; c.fillRect(254 - t0 * 4, y0, 4 + t0 * 8, y1 - y0); }
      c.fillStyle = '#1c7ed6'; c.fillRect(300, 150, 40, 18); c.fillStyle = '#111'; c.fillRect(302, 166, 10, 6); c.fillRect(328, 166, 10, 6); // car ahead
      c.fillStyle = '#c92a2a'; c.fillRect(176, 214, 160, 54); c.fillStyle = '#212529'; c.fillRect(196, 200, 120, 18); c.fillRect(180, 262, 36, 18); c.fillRect(296, 262, 36, 18); c.fillStyle = '#ffd43b'; c.fillRect(184, 226, 22, 10); c.fillRect(306, 226, 22, 10); // player car
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(398, 214, 104, 64); c.fillRect(10, 10, 92, 44);
      c.fillStyle = '#fff'; c.font = '900 34px Arial'; c.fillText('187', 410, 254); c.font = '700 16px Arial'; c.fillText('km/h', 466, 254); c.font = '900 28px Arial'; c.fillText('1/8', 26, 44);
      c.fillStyle = '#ffd43b'; c.fillRect(410, 262, 76, 6);
    }, 512, 288);
    { const z = -3.8; IB(0.1, 1.5, 2.6, '#111', -7.95, 1.75, z, g); IP(2.45, 1.38, race, -7.89, 1.75, z, g, Math.PI / 2);
      const st = new THREE.Group(); st.position.set(-5.2, 0, z); st.rotation.y = Math.PI / 2; g.add(st); // local -z = towards the screen
      IB(0.08, 0.9, 0.08, '#343a40', 0, 0.45, -1.15, st); IB(0.5, 0.06, 0.5, '#343a40', 0, 0.03, -1.15, st); IB(0.4, 0.08, 0.3, '#212529', 0, 0.92, -1.12, st); // wheel stand
      const wh = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 24), lit('#111')); wh.position.set(0, 1.08, -0.98); wh.rotation.x = -0.35; st.add(wh);
      const hub = IB(0.2, 0.08, 0.04, '#495057', 0, 1.08, -0.98, st); hub.rotation.x = -0.35; IB(0.03, 0.03, 0.02, '#e03131', 0, 1.25, -1.04, st);
      IB(0.5, 0.05, 0.35, '#343a40', 0, 0.06, -0.55, st); for (let k = 0; k < 3; k++) { const pd = IB(0.08, 0.16, 0.03, '#adb5bd', -0.14 + k * 0.14, 0.15, -0.6, st); pd.rotation.x = 0.5; } // pedals
      IB(0.6, 0.12, 0.6, '#212529', 0, 0.42, 0.1, st); IB(0.6, 0.8, 0.14, '#212529', 0, 0.85, 0.42, st); for (const s of [-1, 1]) { IB(0.1, 0.3, 0.6, '#e03131', s * 0.3, 0.55, 0.12, st); IB(0.1, 0.7, 0.14, '#e03131', s * 0.3, 0.9, 0.42, st); } // bucket seat
      IB(0.7, 0.36, 1.6, '#343a40', 0, 0.18, -0.2, st); // rig base
    }
    keeper('thobe', 'gc', -1.4, -5.3, g, Math.PI); // a customer browsing the games
    // two consoles on TVs on the right wall with gaming chairs
    const screen = (seed) => basic((c) => { const gr = c.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, ['#4dabf7', '#9775fa'][seed]); gr.addColorStop(1, ['#2f9e44', '#212529'][seed]); c.fillStyle = gr; c.fillRect(0, 0, 256, 128);
      if (seed === 0) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(20, 60, 216, 60); c.beginPath(); c.moveTo(128, 60); c.lineTo(128, 120); c.stroke(); c.fillStyle = '#e03131'; c.fillRect(80, 80, 8, 14); c.fillStyle = '#1c7ed6'; c.fillRect(170, 90, 8, 14); c.fillStyle = '#fff'; c.beginPath(); c.arc(130, 96, 4, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(8, 6, 70, 20); c.fillStyle = '#fff'; c.font = '700 16px Arial'; c.fillText('2 - 1', 22, 22); }
      else { c.fillStyle = '#ff922b'; c.fillRect(110, 70, 22, 40); c.beginPath(); c.arc(121, 62, 10, 0, 7); c.fill(); c.fillStyle = '#e03131'; c.fillRect(10, 8, 90, 8); c.fillStyle = '#ffd43b'; for (let i = 0; i < 5; i++) c.fillRect(160 + i * 16, 100 - i * 8, 10, 10); } });
    for (let k = 0; k < 2; k++) { const z = -2.0 - k * 2.6; IB(0.08, 1.15, 1.95, '#111', 7.9, 1.75, z, g); IP(1.85, 1.05, screen(k), 7.85, 1.75, z, g, -Math.PI / 2); IB(0.5, 0.6, 1.6, '#343a40', 7.6, 0.3, z, g);
      IB(0.36, 0.08, 0.28, k ? '#212529' : '#f8f9fa', 7.6, 0.64, z + 0.4, g); IB(0.06, 0.4, 0.3, k ? '#f8f9fa' : '#212529', 7.6, 0.8, z - 0.4, g); // console lying + standing
      const ch = new THREE.Group(); ch.position.set(5.8, 0, z); ch.rotation.y = -Math.PI / 2; g.add(ch); IB(0.6, 0.12, 0.6, '#e03131', 0, 0.5, 0, ch); IB(0.6, 0.9, 0.12, '#e03131', 0, 1.0, -0.3, ch); IB(0.62, 0.92, 0.04, '#111', 0, 1.0, -0.37, ch); IC(0.05, 0.05, 0.45, '#495057', 0, 0.25, 0, ch);
      const p = pad(k ? '#212529' : '#f8f9fa', '#1c7ed6'); p.position.set(0, 0.6, 0.1); p.rotation.y = Math.PI; ch.add(p); }
    keeper('ghutra', 'gs', 2.6, -2.2, g);
  }
}

// مزرعة أمين للدواجن: a broiler farm on the grass west of the city, at the end of the main street. Walkable: the dirt
// track from the main street, the yard, and broiler house ١ (عنبر ١) inside, full of chickens at feeder and drinker lines.
const farmOwner = (data.shops['محلات ثانية'] ?? []).find((o) => o.n.startsWith('مزرعة'));
const FARM = {x: -212, z: 32};
let farmTick = null, broilers = null;
// walking rules (local farm coords: x = wx - FARM.x, z = wz - FARM.z)
const FARM_SOLIDS = [ // [x, z, w, d]
  [-3, 9, 32.4, 8.4],                                  // house ٢ (closed)
  [-3, -3, 32.4, 0.5], [-3, -11, 32.4, 0.5], [-19, -7, 0.5, 8.4], [13, -9.75, 0.5, 2.9], [13, -4.25, 0.5, 2.9], // house ١ walls, door gap z -8.5..-5.5
  [17, 6, 3.4, 3.4], [17, 11, 3.4, 3.4], [18.2, -2.5, 2.8, 2.8], // silos, water tank
  [5.5, -16, 6.6, 3.0], [12.6, -16.4, 5.4, 2.6], [15.2, -9.6, 1.8, 1.5], [5, 1, 3.4, 2.8], // caravan, pickup, feed sacks, generator
  [-10.5, -15.8, 21.6, 6.8], [-6.5, 16.6, 29.6, 5.2],  // the two hen runs (wire fence)
  [8, -23.5, 10, 0.8],                                 // sign
];
const inFarm = (x, z) => { const lx = x - FARM.x, lz = z - FARM.z; return (x < -164 && x > -194 && Math.abs(z) < 3.4) || (lx > 16.6 && lx < 23.4 && lz > -32.4 && lz < -19) || (Math.abs(lx) < 22.6 && Math.abs(lz) < 19.6); };
const farmStand = (x, z) => {
  if (!farmOwner || !inFarm(x, z)) return false;
  const lx = x - FARM.x, lz = z - FARM.z;
  if (lz < -19.3 && lz > -20.7 && !(lx > 16.8 && lx < 22.6)) return false; // fence, only the gate is open
  return !FARM_SOLIDS.some(([bx, bz, w, d]) => Math.abs(lx - bx) < w / 2 + 0.3 && Math.abs(lz - bz) < d / 2 + 0.3);
};
if (farmOwner) {
  const g = new THREE.Group(); g.position.set(FARM.x, 0, FARM.z); city.add(g);
  const LM = (c, e = 0.3) => new THREE.MeshLambertMaterial({color: c, emissive: c, emissiveIntensity: e});
  const mb = (w, h, d, mat, x, y, z, p = g) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); p.add(m); return m; };
  const cyl = (rt, rb, h, mat, x, y, z, seg = 12, p = g) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
  // ---- chickens built from parts (one merged, vertex-coloured mesh for the body and one for the head, so heads can peck)
  const T = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  const merge = (parts) => { const pos = [], nor = [], col = [], c = new THREE.Color();
    for (const [geo, color, m] of parts) { const g2 = geo.toNonIndexed().applyMatrix4(m), pa = g2.attributes.position.array, na = g2.attributes.normal.array; c.set(color); for (let i = 0; i < pa.length; i++) { pos.push(pa[i]); nor.push(na[i]); } for (let i = 0; i < pa.length / 3; i++) col.push(c.r, c.g, c.b); }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return out; };
  const GS = new THREE.SphereGeometry(1, 10, 8), GC = new THREE.ConeGeometry(1, 1, 7), GY = new THREE.CylinderGeometry(1, 1, 1, 6), GB = new THREE.BoxGeometry(1, 1, 1);
  const NECK = [0, 0.4, 0.14]; // where the head pivots, in body space
  const BREED = {
    broiler: {main: '#fbfbf8', breast: '#fffdf6', wing: '#eeeee8', tail: '#f1f1ec', leg: '#f4c542', beak: '#f0b44a', comb: '#e03131', combN: 3, combH: 0.6, fat: 1.18, tails: [[-1.25, 0.11]]},
    white: {main: '#f8f9fa', breast: '#ffffff', wing: '#e9ecef', tail: '#e9ecef', leg: '#f4c542', beak: '#f0b44a', comb: '#e03131', combN: 4, combH: 1.0, fat: 1, tails: [[-0.75, 0.2]]},
    brown: {main: '#9c4a1f', breast: '#b5652d', wing: '#7a3814', tail: '#5a2a0e', leg: '#e9b949', beak: '#e0a04a', comb: '#e03131', combN: 4, combH: 1.0, fat: 1, tails: [[-0.75, 0.2]]},
    rooster: {main: '#b0441c', breast: '#2b1a10', wing: '#7a2e10', tail: '#1f4d3a', leg: '#e9b949', beak: '#e0a04a', comb: '#d61f1f', combN: 5, combH: 1.7, fat: 1, tails: [[-0.35, 0.34], [-0.75, 0.32], [-1.15, 0.28]], hackle: '#e8932f'},
  };
  const chickenGeo = (b) => {
    const f = b.fat, body = [
      [GS, b.main, T(0, 0.27, -0.01, 0.17 * f, 0.15 * f, 0.22, -0.12)],
      [GS, b.breast, T(0, 0.25, 0.1, 0.13 * f, 0.13 * f, 0.12)],
      [GS, b.hackle ?? b.main, T(0, 0.35, 0.12, 0.08, 0.11, 0.08, 0.35)], // neck
      ...[-1, 1].map((s) => [GS, b.wing, T(s * 0.145 * f, 0.28, -0.02, 0.045, 0.11, 0.17, -0.1)]),
      ...[-1, 1].flatMap((s) => [[GY, b.leg, T(s * 0.05, 0.075, 0.02, 0.013, 0.15, 0.013)], [GB, b.leg, T(s * 0.05, 0.006, 0.05, 0.05, 0.012, 0.08)], [GB, b.leg, T(s * 0.05, 0.006, 0.0, 0.012, 0.012, 0.05)]]),
      ...b.tails.map(([rx, h], i) => [GC, b.tail, T(0, 0.34 + h * 0.2, -0.17 - h * 0.25, 0.075 - i * 0.012, h, 0.035, rx)]),
    ];
    const head = [
      [GS, b.main, T(0, 0.04, 0.03, 0.058, 0.065, 0.07)],
      [GC, b.beak, T(0, 0.032, 0.11, 0.018, 0.05, 0.016, Math.PI / 2)],
      ...Array.from({length: b.combN}, (_, i) => [GS, b.comb, T(0, 0.09 + (i % 2) * 0.012 * b.combH, -0.02 + i * (0.09 / b.combN), 0.011, 0.028 * b.combH, 0.016)]),
      ...[-1, 1].map((s) => [GS, b.comb, T(s * 0.012, -0.012, 0.085, 0.012, 0.026 * b.combH, 0.012)]), // wattles
      ...[-1, 1].map((s) => [GS, '#111111', T(s * 0.05, 0.05, 0.06, 0.011, 0.011, 0.011)]),
      ...[-1, 1].map((s) => [GS, '#f8f0e0', T(s * 0.052, 0.035, 0.035, 0.008, 0.012, 0.01)]), // ear lobes
    ];
    return {body: merge(body), head: merge(head)};
  };
  const flockMesh = (breed, n, mat) => { const geo = chickenGeo(BREED[breed]); const b = instanced(geo.body, mat, n), h = instanced(geo.head, mat, n); b.castShadow = h.castShadow = n < 200; g.add(b, h); return {b, h}; };
  const placeBird = (fm, i, x, y, z, r, sc, pitch, yaw = 0, bob = 0) => {
    setI(fm.b, i, [x, y + bob, z], r, [sc, sc, sc]);
    setI(fm.h, i, [x + Math.sin(r) * NECK[2] * sc, y + bob + NECK[1] * sc, z + Math.cos(r) * NECK[2] * sc], r + yaw, [sc, sc, sc], pitch);
  };
  // dirt track from the end of the main street (local x 44, z -32) to the gate, the yard, tyre ruts
  const dirt = '#c9a46a';
  box(27, 0.18, 7, dirt, 33, 0.09, -32, g);
  box(7, 0.18, 12, dirt, 20, 0.09, -26, g);
  box(46, 0.12, 40, '#d8bf8a', 0, 0.06, 0, g); // the yard
  box(5, 0.14, 13, '#c9a46a', 20, 0.07, -13.5, g); box(8.3, 0.14, 4, '#c9a46a', 17.35, 0.07, -7, g); // inner track to house ١
  // perimeter fence: posts + two rails, gate posts with a crossbar
  const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 3); for (let k = 0; k <= n; k++) box(0.25, 1.6, 0.25, '#8a6a48', x0 + (x1 - x0) * k / n, 0.8, z0 + (z1 - z0) * k / n, g); for (const y of [0.6, 1.3]) { const r = box(L, 0.14, 0.1, '#a07850', (x0 + x1) / 2, y, (z0 + z1) / 2, g); r.rotation.y = -Math.atan2(z1 - z0, x1 - x0); } };
  fence(-23, -20, 16.4, -20); fence(23, -20, 23, 20); fence(23, 20, -23, 20); fence(-23, 20, -23, -20);
  for (const s of [-1, 1]) box(0.4, 3.4, 0.4, '#5c3d22', 20 + s * 3.6, 1.7, -20, g);
  box(7.6, 0.4, 0.4, '#5c3d22', 20, 3.4, -20, g);
  for (const s of [-1, 1]) { const lf = box(3.4, 1.4, 0.08, '#6b4a2a', 20 + s * 3.4, 0.9, -21.6, g); lf.rotation.y = s * 1.2; } // gate leaves swung open
  // textures: cooling pads (brown honeycomb), fan grill, litter floor
  const padTex = canvasTex(64, 64, (c) => { c.fillStyle = '#8c6239'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#6b4423'; c.lineWidth = 2; for (let k = -64; k < 64; k += 6) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 64, 64); c.stroke(); c.beginPath(); c.moveTo(k + 64, 0); c.lineTo(k, 64); c.stroke(); } }, true);
  padTex.repeat.set(6, 2);
  const grill = canvasTex(64, 64, (c) => { c.fillStyle = '#343a40'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#adb5bd'; c.lineWidth = 2; for (let r = 6; r < 32; r += 6) { c.beginPath(); c.arc(32, 32, r, 0, 7); c.stroke(); } for (let a = 0; a < 6; a++) { c.beginPath(); c.moveTo(32, 32); c.lineTo(32 + Math.cos(a) * 30, 32 + Math.sin(a) * 30); c.stroke(); } });
  const litter = canvasTex(128, 128, (c) => { c.fillStyle = '#d9c49a'; c.fillRect(0, 0, 128, 128); for (let k = 0; k < 900; k++) { c.fillStyle = ['#c8ad7f', '#e6d5b0', '#b89a6a'][k % 3]; c.fillRect(random('lt' + k) * 128, random('lu' + k) * 128, 3, 1.5); } }, true);
  litter.repeat.set(10, 3);
  // a broiler house: long white panel walls, blue side curtains, green gable roof, cooling pads at the door end, exhaust fans at the far end
  const gable = (x, hz) => { const sh = new THREE.Shape(); sh.moveTo(-4.15, 3.0); sh.lineTo(4.15, 3.0); sh.lineTo(0, 4.75); sh.closePath(); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshToonMaterial({gradientMap: gradient, color: '#f6f4ee', side: THREE.DoubleSide})); m.rotation.y = Math.PI / 2; m.position.set(x, 0, hz); g.add(m); };
  const shell = (hz, label) => {
    for (const s of [-1, 1]) { const r = box(33, 0.25, 5, '#2f9e44', -3, 3.9, hz + s * 2.1, g); r.rotation.x = s * 0.42; }
    box(33, 0.3, 0.3, '#2b8a3e', -3, 4.85, hz, g); gable(-19.05, hz); gable(13.05, hz);
    for (const s of [-1, 1]) { box(17, 1.0, 0.06, '#1971c2', -9, 1.9, hz + s * 4.05, g); const pd = mb(7.5, 2.0, 0.08, new THREE.MeshToonMaterial({gradientMap: gradient, map: padTex}), 8.3, 1.4, hz + s * 4.06); pd.castShadow = true; } // curtains, cooling pads
    for (const dz of [-2.6, 0, 2.6]) { mb(1.5, 1.5, 0.3, new THREE.MeshToonMaterial({gradientMap: gradient, color: '#495057'}), -19.2, 1.5, hz + dz).rotation.y = Math.PI / 2; const f = new THREE.Mesh(new THREE.CircleGeometry(0.66, 20), new THREE.MeshBasicMaterial({map: grill})); f.rotation.y = -Math.PI / 2; f.position.set(-19.37, 1.5, hz + dz); g.add(f); fanBlades.push(cyl(0.6, 0.6, 0.02, tm('#868e96'), -19.3, 1.5, hz + dz, 3)); fanBlades.at(-1).rotation.z = Math.PI / 2; } // fans
    plane(2.6, 0.7, new THREE.MeshBasicMaterial({map: textBoard(256, 64, '#2f9e44', [{text: label, y: 44, color: '#fff', font: `900 40px ${FONT}`}], '#2b8a3e')}), 13.12, 3.45, hz, g, 0).rotation.y = Math.PI / 2;
  };
  const fanBlades = [];
  // house ٢ (z 9): closed
  box(32, 3, 8, '#f6f4ee', -3, 1.5, 9, g); shell(9, 'عنبر ٢');
  // house ١ (z -7): hollow, door at the east end
  { const hz = -7, W = '#f6f4ee';
    box(32, 3, 0.15, W, -3, 1.5, hz - 4, g); box(32, 3, 0.15, W, -3, 1.5, hz + 4, g); box(0.15, 3, 8, W, -19, 1.5, hz, g);
    box(0.15, 3, 2.9, W, 13, 1.5, hz - 2.55, g); box(0.15, 3, 2.9, W, 13, 1.5, hz + 2.55, g); box(0.15, 0.6, 2.2, W, 13, 2.7, hz, g);
    { const d = box(1.1, 2.4, 0.06, '#adb5bd', 13.6, 1.2, hz - 1.55, g); d.rotation.y = -0.9; const d2 = box(1.1, 2.4, 0.06, '#adb5bd', 13.6, 1.2, hz + 1.55, g); d2.rotation.y = 0.9; }
    shell(hz, 'عنبر ١');
    // inside: lit lining, ceiling, litter floor, lights, feeder pan lines, nipple drinker lines, brooders, chickens
    const lin = LM('#f1f3f5', 0.45);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(31.7, 2.9), lin); p.position.set(-3, 1.5, hz + s * 3.9); p.rotation.y = s > 0 ? Math.PI : 0; g.add(p); }
    { const p = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 2.9), lin); p.position.set(-18.9, 1.5, hz); p.rotation.y = Math.PI / 2; g.add(p); }
    { const p = new THREE.Mesh(new THREE.PlaneGeometry(31.8, 7.8), LM('#e9ecef', 0.5)); p.position.set(-3, 2.98, hz); p.rotation.x = Math.PI / 2; g.add(p); }
    { const p = new THREE.Mesh(new THREE.PlaneGeometry(31.7, 7.7), new THREE.MeshLambertMaterial({map: litter, emissive: '#3a3020'})); p.position.set(-3, 0.13, hz); p.rotation.x = -Math.PI / 2; g.add(p); }
    for (let x = -16; x <= 10; x += 4) for (const dz of [-2, 2]) mb(0.9, 0.05, 0.12, new THREE.MeshBasicMaterial({color: '#fff9db'}), x, 2.95, hz + dz);
    const pipe = LM('#adb5bd', 0.2), red = LM('#e03131', 0.25);
    const pans = instanced(new THREE.CylinderGeometry(0.2, 0.15, 0.09, 14), red, 2 * 42), drops = instanced(new THREE.CylinderGeometry(0.025, 0.025, 0.35, 6), pipe, 2 * 42);
    let n = 0; for (const dz of [-2.0, 2.0]) { cyl(0.04, 0.04, 31.5, pipe, -3, 0.5, hz + dz).rotation.z = Math.PI / 2; for (let k = 0; k < 42; k++) { const x = -18.2 + k * 0.74; setI(pans, n, [x, 0.18, hz + dz]); setI(drops, n++, [x, 0.36, hz + dz]); } }
    g.add(pans, drops);
    const cups = instanced(new THREE.CylinderGeometry(0.045, 0.03, 0.05, 8), red, 4 * 62); n = 0;
    for (const dz of [-3.0, -1.0, 1.0, 3.0]) { cyl(0.025, 0.025, 31.5, LM('#868e96', 0.2), -3, 0.42, hz + dz).rotation.z = Math.PI / 2; for (let k = 0; k < 62; k++) setI(cups, n++, [-18.3 + k * 0.5, 0.37, hz + dz]); for (let x = -16; x <= 10; x += 6.5) cyl(0.006, 0.006, 2.55, LM('#495057'), x, 1.7, hz + dz, 4); }
    g.add(cups);
    for (let x = -15; x <= 9; x += 6) for (const dz of [-2, 2]) { cyl(0.32, 0.45, 0.22, LM('#adb5bd', 0.2), x, 1.55, hz + dz, 14); cyl(0.3, 0.3, 0.02, new THREE.MeshBasicMaterial({color: '#ff6b35'}), x, 1.43, hz + dz, 14); cyl(0.006, 0.006, 1.3, LM('#495057'), x, 2.3, hz + dz, 4); } // gas brooders
    // the flock: white broilers on both sides of the walkway (z hz ±0.7 stays clear); some eat, some drink, some look round
    const N = 950, BRO = flockMesh('broiler', N, new THREE.MeshLambertMaterial({vertexColors: true, emissive: '#707070'}));
    const bro = [];
    for (let k = 0; k < N; k++) { const side = k % 2 ? 1 : -1; bro.push({x: -18.5 + random('bx' + k) * 30.8, z: hz + side * (0.8 + random('bz' + k) * 3.0), r: random('br' + k) * 6.3, sc: 0.8 + random('bs' + k) * 0.25, ph: random('bp' + k) * 6.3, eat: random('be' + k) < 0.45}); }
    broilers = {fm: BRO, list: bro};
    const worker = PEOPLE('suit', 'farmw'); worker.g.position.set(-6, 0.13, hz); worker.g.rotation.y = Math.PI / 2; animatePerson(worker, 0, false); g.add(worker.g);
  }
  // feed silos with auger pipes into house ٢
  for (const [x, z] of [[17, 6], [17, 11]]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 6, 16), tm('#dee2e6')); s.position.set(x, 4, z); s.castShadow = true; g.add(s); for (let k = 0; k < 5; k++) cyl(1.42, 1.42, 0.05, tm('#adb5bd'), x, 1.6 + k * 1.2, z, 16); const c = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.4, 16), tm('#adb5bd')); c.position.set(x, 7.7, z); g.add(c); const cone = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.2, 16), tm('#adb5bd')); cone.rotation.x = Math.PI; cone.position.set(x, 0.6, z); g.add(cone); for (const a of [0, 1.6, 3.2, 4.8]) box(0.15, 1.2, 0.15, '#868e96', x + Math.cos(a) * 1.1, 0.6, z + Math.sin(a) * 1.1, g);
    cyl(0.12, 0.12, 4.2, tm('#868e96'), x - 2.1, 2.6, z).rotation.z = Math.PI / 2; cyl(0.2, 0.2, 0.5, tm('#495057'), x, 0.25, z); }
  // elevated water tank, generator room, feed sacks on a pallet, the farmer's caravan and his pickup
  { const x = 18.2, z = -2.5; for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) box(0.15, 4, 0.15, '#868e96', x + dx, 2, z + dz, g); box(2.4, 0.15, 2.4, '#868e96', x, 4.05, z, g); cyl(1.1, 1.1, 1.8, tm('#4dabf7'), x, 5.0, z, 18); cyl(0.06, 0.06, 4, tm('#495057'), x - 1.2, 2, z); }
  { box(3, 2.4, 2.4, '#e9e4da', 5, 1.2, 1, g); box(1.0, 1.6, 0.05, '#495057', 5, 0.8, -0.23, g); cyl(0.12, 0.12, 1.2, tm('#343a40'), 6.2, 2.9, 1.6); box(3.2, 0.12, 2.6, '#adb5bd', 5, 2.45, 1, g); }
  { box(1.6, 0.15, 1.3, '#a07850', 15.2, 0.08, -9.6, g); for (let k = 0; k < 9; k++) box(0.75, 0.25, 0.55, '#f1f3f5', 14.8 + (k % 2) * 0.8, 0.28 + Math.floor(k / 3) * 0.27, -9.9 + (k % 3) * 0.3, g); }
  { const cv = new THREE.Group(); cv.position.set(5.5, 0, -16); g.add(cv); box(6.2, 2.6, 2.6, '#f8f9fa', 0, 1.55, 0, cv); box(6.3, 0.15, 2.7, '#adb5bd', 0, 2.9, 0, cv); for (const x of [-2, 1.6]) box(1.0, 0.7, 0.05, '#74c0fc', x, 1.9, 1.32, cv); box(0.9, 2.0, 0.05, '#868e96', -0.4, 1.25, 1.32, cv); box(0.8, 0.5, 0.4, '#dee2e6', 2.6, 2.0, 1.45, cv); for (const x of [-2.6, 2.6]) box(0.3, 0.3, 2.4, '#495057', x, 0.15, 0, cv); box(1.2, 0.2, 0.8, '#ced4da', -0.4, 0.15, 1.75, cv);
    const fm = PEOPLE('ghutra', 'farmer'); fm.g.position.set(-0.4, 0.03, 2.6); animatePerson(fm, 0, false); cv.add(fm.g); }
  { const t = VEH.make.shas('#e9ecef'); t.position.set(12.6, 0.12, -16.4); g.add(t); }
  // two hen runs with wire-mesh fences, a coop, bell drinkers and a feeder; the hens wander and peck
  const meshMat = new THREE.MeshBasicMaterial({transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, map: canvasTex(64, 32, (c) => { c.clearRect(0, 0, 64, 32); c.strokeStyle = '#ced4da'; c.lineWidth = 1.5; for (let k = -32; k < 64; k += 6) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 32, 32); c.stroke(); c.beginPath(); c.moveTo(k + 32, 0); c.lineTo(k, 32); c.stroke(); } }, true)});
  const run = (x0, z0, x1, z1) => { const sides = [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]];
    for (const [a, b, c2, d] of sides) { const L = Math.hypot(c2 - a, d - b), t = meshMat.clone(); t.map = meshMat.map.clone(); t.map.needsUpdate = true; t.map.repeat.set(L / 1.5, 1); const p = new THREE.Mesh(new THREE.PlaneGeometry(L, 1.5), t); p.position.set((a + c2) / 2, 0.85, (b + d) / 2); p.rotation.y = -Math.atan2(d - b, c2 - a); g.add(p);
      const n = Math.max(1, Math.round(L / 2.5)); for (let k = 0; k <= n; k++) box(0.1, 1.7, 0.1, '#868e96', a + (c2 - a) * k / n, 0.85, b + (d - b) * k / n, g); } };
  run(-21.2, -19.1, 0.2, -12.5); run(-21.2, 14.1, 8.2, 19.1);
  { const c = new THREE.Group(); c.position.set(-17.5, 0, -17.2); g.add(c); box(3, 1.6, 2.2, '#a0784f', 0, 1.0, 0, c); const rf = box(3.4, 0.12, 2.8, '#6b4a2a', 0, 1.95, 0, c); rf.rotation.x = 0.2; box(0.6, 0.7, 0.05, '#3b2414', 0, 0.55, 1.12, c); const rp = box(0.5, 0.05, 1.2, '#8a6a48', 0, 0.3, 1.6, c); rp.rotation.x = 0.45; for (let k = 0; k < 4; k++) box(0.35, 0.35, 0.05, '#e9d29b', -1.1 + k * 0.6, 1.1, -1.12, c); }
  for (const [x, z] of [[-8, -15.5], [-2.5, -14], [-12, 16.5], [3, 17]]) { cyl(0.28, 0.32, 0.08, tm('#e03131'), x, 0.16, z, 14); cyl(0.12, 0.2, 0.35, tm('#e03131'), x, 0.36, z, 12); }
  { box(2.4, 0.25, 0.4, '#adb5bd', -5, 0.25, -17.8, g); box(2.4, 0.12, 0.42, '#f4d58d', -5, 0.38, -17.8, g); }
  // the yard flock: brown and white laying hens and three roosters wandering the runs, pecking at the ground
  const yard = [];
  for (let k = 0; k < 55; k++) { const south = k < 32, kind = k >= 52 ? 'rooster' : random('hc' + k) < 0.55 ? 'brown' : 'white';
    yard.push({kind, hx: south ? -20 + random('hx' + k) * 19.4 : -20 + random('hx' + k) * 27.4, hz: south ? -18.3 + random('hz' + k) * 5.1 : 14.9 + random('hz' + k) * 3.4, ph: random('hp' + k) * 6.3, sp: (0.12 + random('hs' + k) * 0.22) * (random('hd' + k) < 0.5 ? -1 : 1), rad: 0.4 + random('hr' + k) * 0.9, a: random('hp' + k) * 6.3, sc: kind === 'rooster' ? 1.35 : 1.05 + random('hk' + k) * 0.15}); }
  const yardMat = toon({vertexColors: true}), YM = {};
  for (const kind of ['brown', 'white', 'rooster']) { const n = yard.filter((h) => h.kind === kind).length; YM[kind] = flockMesh(kind, n, yardMat); }
  const FC = new THREE.Vector3(FARM.x, 0, FARM.z);
  let lastT = 0;
  farmTick = (t) => { const dt = Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
    fanBlades.forEach((f, i) => { f.rotation.x = t * 9 + i; });
    if (t !== 0 && camera.position.distanceTo(FC) > 140) return; // nobody is looking: skip the chickens
    const idx = {brown: 0, white: 0, rooster: 0};
    yard.forEach((h, k) => { const pause = Math.sin(t * 0.5 + h.ph * 3) > 0.3; // stop now and then to peck
      if (!pause) h.a += h.sp * dt;
      const x = h.hx + Math.cos(h.a) * h.rad, z = h.hz + Math.sin(h.a) * h.rad, r = Math.atan2(-Math.sin(h.a), Math.cos(h.a)) + (h.sp < 0 ? Math.PI : 0);
      const peck = pause ? Math.max(0, Math.sin(t * 5 + k)) ** 3 * 1.1 : Math.max(0, Math.sin(t * 2 + k * 1.3)) ** 8 * 0.5;
      const bob = pause ? 0 : Math.abs(Math.sin(t * 9 + k)) * 0.015, yaw = pause ? 0 : Math.sin(t * 1.7 + k) * 0.35;
      placeBird(YM[h.kind], idx[h.kind]++, x, 0.12, z, r, h.sc, peck - 0.1, yaw, bob); });
    for (const kind in YM) { YM[kind].b.instanceMatrix.needsUpdate = true; YM[kind].h.instanceMatrix.needsUpdate = true; }
    if (broilers) { const {fm, list} = broilers, near = camera.position.distanceTo(FC) < 45 || t === 0;
      if (near) { list.forEach((c, k) => { const peck = c.eat ? 0.7 + Math.max(0, Math.sin(t * 4 + c.ph)) ** 2 * 0.5 : Math.sin(t * 0.7 + c.ph) * 0.15 - 0.15; placeBird(fm, k, c.x, 0.13, c.z, c.r, c.sc, peck, Math.sin(t * 0.9 + c.ph) * 0.4); });
        fm.b.instanceMatrix.needsUpdate = true; fm.h.instanceMatrix.needsUpdate = true; } }
  };
  farmTick(0);
  // a few palms and a sidr tree inside the fence
  for (const [x, z] of [[-21.5, -2], [-21.5, 3], [21.5, 16], [10.5, 16], [22, -11]]) { cyl(0.18, 0.25, 5, tm('#8a6a48'), x, 2.5, z, 8); for (let k = 0; k < 7; k++) { const lf = box(2.4, 0.06, 0.45, '#5c940d', x + Math.cos(k * 0.9) * 1.0, 4.9, z + Math.sin(k * 0.9) * 1.0, g); lf.rotation.y = -k * 0.9; lf.rotation.z = -0.35; } }
  // big sign by the gate, facing the track (south)
  const sg = new THREE.Group(); sg.position.set(8, 0, -23.5); sg.rotation.y = Math.PI; g.add(sg);
  for (const x of [-4.6, 4.6]) box(0.35, 6.5, 0.35, '#495057', x, 3.25, 0, sg);
  box(10.4, 3.4, 0.25, '#ffffff', 0, 5, 0, sg);
  const ft = farmOwner.n;
  plane(10.2, 3.2, new THREE.MeshBasicMaterial({map: textBoard(1024, 320, '#2f9e44', [
    {text: '🐔 ' + ft, y: 140, color: '#fff', font: `900 ${ft.length > 14 ? 92 : 112}px ${FONT}`},
    {text: farmOwner.h, y: 262, color: '#ffe066', font: `700 54px Arial, sans-serif`, dir: 'ltr'},
  ], '#2b8a3e')}), 0, 5, 0.14, sg, 0);
}

// the first street (its name sign) and the shops are searchable and tappable too
const streets = [{n: streetName, h: '', kind: 'شارع', note: 'أول شارع في مدينة شرحوت', b: {x: 6.5, z: -7.5, w: 3, d: 3, f: 1.15}, front: 13}];
const shopIcon = {'بقالات': '🛒', 'مغاسل': '🧺', 'مطاعم': '🍽️'};
const shopItems = SHOPS.map((sh) => {
  const owner = (data.shops[sh.key] ?? []).filter((o) => !MK_USED.has(o))[0];
  return {n: owner ? (/^(مطعم|مغسلة|بقالة|سوبر|غسال)/.test(owner.n) ? owner.n : `${sh.word} ${owner.n}`) : sh.word, h: owner?.h ?? '', owner, kind: 'محل', icon: shopIcon[sh.key], x: sh.x, b: {x: sh.x, z: -8.6, w: 8, d: 3, f: 1.45}, front: 21, up: 5.5, ty: 3, ringDz: 3.4};
});
if (wsOwner) shopItems.push({n: wsOwner.n, h: wsOwner.h, owner: wsOwner, kind: 'محل', icon: '🔧', x: WS.x, b: {x: WS.x, z: -8.6, w: 8, d: 3, f: 1.5}, front: 24, up: 13, ringDz: 3.4});
if (gameOwner) shopItems.push({n: gameOwner.n, h: gameOwner.h, owner: gameOwner, kind: 'محل', icon: '🎮', x: GAME.x, b: {x: GAME.x, z: GAME.z - 0.6, w: 8, d: 3, f: 1}, front: 15.5, up: 5.5, ty: 3, ringDz: 3.4});
if (farmOwner) shopItems.push({n: farmOwner.n, h: farmOwner.h, owner: farmOwner, kind: 'محل', icon: '🐔', x: FARM.x, b: {x: FARM.x, z: FARM.z, w: 46, d: 40, f: 1}, front: -62, up: 34, ty: 1});
const landmarks = [
  {n: 'دوّار العلم', h: '', kind: 'معلم', icon: '🚩', note: 'علم مدينة شرحوت في نص المدينة', b: {x: 0, z: 0, w: 12, d: 12, f: 1}, front: 30, up: 10, ringDz: 0, ty: 7},
  {n: 'لوحة مدينة شرحوت ترحب بكم', h: '', kind: 'معلم', icon: '🏙️', note: 'أكبر لوحة في المدينة', b: {x: 0, z: -188, w: 64, d: 2, f: 7}, front: 130, up: 4, noRing: true, ty: 18},
];
landmarks.push({n: marketName.n, h: marketName.h, kind: 'معلم', icon: '🛒', note: 'اضغط «ادخل السوق» فوق البوابة وتمشّى 🚶', b: {x: MK.ax, z: -28, w: 24, d: 38, f: 3}, front: 62, up: 38, noRing: true, ty: 1});
const mktShops = MSHOPS.map((d, i) => ({n: MK_OWN[i] ? `${mkTitle(i, d.word)} (${marketName.n})` : `${d.word} (${marketName.n})`, h: MK_OWN[i]?.h ?? '', kind: 'محل', icon: d.icon, walk: [MK.ax + d.side * 2.6, d.z, d.side > 0 ? Math.PI / 2 : -Math.PI / 2], b: {x: mkFront(d.side), z: d.z, w: 8, d: 8, f: 1.3}}));
const icon = (r) => r.kind === 'نخلة' ? '🌴' : r.kind === 'شارع' ? '🛣️' : r.kind === 'محل' || r.kind === 'معلم' || r.kind === 'دور' ? r.icon : '🏠';
landmarks.push({n: 'مركز الدفاع المدني', h: '', kind: 'معلم', icon: '🚒', note: 'المدير: أبو سويلم @t1iq0 · عمار النظاري @ammar_alnadhari 🧑‍🚒', b: {x: 84, z: 20, w: 30, d: 14, f: 2.4}, front: -42, up: 16, ty: 4});
landmarks.push({n: 'مركز شرطة شرحوت', h: '', kind: 'معلم', icon: '🚓', note: 'ضابط المناوبة: الملازم فوفه @ii28ii · شرطي البوابة: دحوم @dhoom10.yy 👮', b: {x: 141, z: 20, w: 40, d: 22, f: 2.4}, front: -44, up: 18, ty: 4});
landmarks.push(SHAR.item);
landmarks.push({n: 'محطة باصات شرحوت', h: '', kind: 'معلم', icon: '🚏', note: '٣ أرصفة · شاشة الرحلات · تاكسي 🚕 · ادفع بالبطاقة بلمسة 💳', b: {x: 197, z: 0, w: 58, d: 60, f: 2.6}});
landmarks.push(busItem);
landmarks.push({n: 'محطة شرحوت', h: '', kind: 'معلم', icon: '⛽', note: '٦ مضخات: ٩١ · ٩٥ · ديزل · سوبرماركت · مسجد · مغسلة · تغيير زيوت · هواء وماء', b: {x: GS.x, z: GS.z, w: 62, d: 46, f: 2.6}, front: 52, up: 24, ty: 4});
landmarks.push({n: 'استاد شرحوت الدولي', h: '', kind: 'معلم', icon: '🏟️', note: `${STD_INFO.seats.toLocaleString('ar-SA')} مقعد · سقف يظلل · تكييف تحت الكراسي · كشافات ٤٥ م · كاميرات خط المرمى · ثمان بوابات · لمبات للعشب ⚽`, b: {x: STD.x, z: STD.z, w: 160, d: 120, f: 2.6}, front: -175, up: 95, noRing: true, ty: 6});
landmarks.push({n: 'مدرسة شرحوت', h: '', kind: 'معلم', icon: '🏫', note: 'المدير: جواد @JX7-e8 · فصول · مكتبة · مختبرات · مقصف · ملعب 🚌', b: {x: -33.3, z: 18.7, w: 32.6, d: 18, f: 2.6}, front: -34, up: 14, ty: 4});
landmarks.push({n: hospOwner.n.replace(/^ال(?=مستشفى)/, ''), h: hospOwner.h, kind: 'معلم', icon: '🏥', note: 'عيادة · أشعة · طوارئ · عمليات · بنك دم · صيدلية · مختبر · مهبط طيارة 🚑', b: {x: -86.5, z: 19, w: 39, d: 12, f: 3.6}, front: -46, up: 18, ty: 6});
if (flagOwner) landmarks.push({n: flagOwner.n, h: flagOwner.h, kind: 'معلم', icon: '🚩', note: 'علم مدينة شرحوت على الشارع الرئيسي', b: {x: FLAG2.x, z: FLAG2.z, w: 3, d: 3, f: 2.5}, front: 16, up: 6, ty: 5});
shopItems.push(...underShops); streets.push(...moreStreets);
const everyone = [...homes, ...palmHomes, ...streets, ...shopItems, ...landmarks, ...mktShops, ...roleItems];
if (window.__dbg) { window.__dbg.everyone = everyone; window.__dbg.TR = TR; window.__dbg.pick = (r) => pick(r); window.__dbg.busItem = busItem; window.__dbg.VEH = VEH; }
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
section(`🛒 محلات ${marketName.n} (${AR(mktShops.length)})`, mktShops.map((r) => ({...r, h: 'ادخل 🚶'})));
if (data.pending.length) { const h = document.createElement('h3'); h.textContent = `🏗️ ينبنون في الحلقة الجاية (${AR(data.pending.length)})`; list.appendChild(h); data.pending.forEach((r) => { const d = document.createElement('div'); d.className = 'msg'; d.textContent = `${r.n} ${r.h}`; list.appendChild(d); }); }
document.getElementById('listBtn').onclick = () => panel.classList.add('open');
document.getElementById('closeP').onclick = () => panel.classList.remove('open');
canvas.addEventListener('pointerdown', () => { controls.autoRotate = false; hint.style.opacity = 0; res.hidden = true; }, {once: false});

// tap a house (or a named palm) to select it; a short tap only, not a drag
const ray = new THREE.Raycaster(); ray.params.Line.threshold = 0.1;
const ptr = new THREE.Vector2(); let down = null;
canvas.addEventListener('pointerdown', (e) => { down = {x: e.clientX, y: e.clientY}; });
canvas.addEventListener('pointerup', (e) => {
  if (walk) return;
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) return;
  ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hits = ray.intersectObjects(city.children, true);
  // a follower with a role wins if they are within a few metres behind the first thing hit (railings, glass, posts in front)
  for (const h of hits) { if (hits[0] && h.distance > hits[0].distance + 4) break;
    const role = roleItems.find((r) => { for (let o = h.object; o; o = o.parent) if (o === r.obj || o === r.tag) return true; return false; });
    if (role) { pick(role); return; } }
  for (const h of hits) {
    const p = h.point;
    const roof = p.y > 2.5 && h.face && h.face.normal.clone().transformDirection(h.object.matrixWorld).y > 0.8; // single-storey roof = the house
    if (Math.hypot(p.x - SHAR.item.b.x, p.z - SHAR.item.b.z) < 1.6 && p.y > 0.2) { pick(SHAR.item); return; }
    { const bb = TR.buses.find((o) => { const c = o.c.position, y = o.c.rotation.y, dx = p.x - c.x, dz = p.z - c.z; return Math.abs(dx * Math.cos(y) - dz * Math.sin(y)) < 6.2 && Math.abs(dx * Math.sin(y) + dz * Math.cos(y)) < 1.5 && p.y > 0.3 && p.y < 3.8; });
      if (bb) { busItem.bus = bb; busItem.b.x = bb.c.position.x; busItem.b.z = bb.c.position.z; busItem.yaw = bb.c.rotation.y; pick(busItem); return; } }
    if (Math.hypot(p.x - 6.5, p.z + 7.5) < 1.8 && p.y > 0.3) { pick(streets[0]); return; }
    const shop = shopItems.find((r) => !underShops.includes(r) && Math.abs(p.x - r.x) < 8.4 && p.z > -8.7 && p.z < -6 && p.y > 0.3);
    if (shop) { pick(shop); return; }
    // every other named place is tappable by its footprint: market shops, under-house shops (ground floor only),
    // the workshop / games / farm, then the landmarks (market, hospital, school, police, civil defence, flags, sign)
    const inBox = (r, m) => r.b && Math.abs(p.x - r.b.x) <= r.b.w / 2 + m && Math.abs(p.z - r.b.z) <= r.b.d / 2 + m;
    const spot = mktShops.find((r) => inBox(r, 0.3) && p.y > 0.2)
      ?? shopItems.find((r) => inBox(r, 0.6) && (p.y > 0.3 || r.icon === '🐔') && (!underShops.includes(r) || (p.y < 3.6 && !roof)))
      ?? streets.find((r) => Math.hypot(p.x - r.b.x, p.z - r.b.z) < 1.8 && p.y > 0.3)
      ?? palmHomes.find((r) => Math.hypot(p.x - r.b.x, p.z - r.b.z) < 3.5 && p.y > 0.5)
      ?? landmarks.find((r) => r !== SHAR.item && inBox(r, 1) && p.y > 0.15);
    if (spot) { pick(spot); return; }
    const b = blds.find((b) => Math.abs(p.x - b.x) <= b.w / 2 + 0.3 && Math.abs(p.z - b.z) <= b.d / 2 + 0.3 && p.y > 0.3);
    // a tap anywhere inside an open shop on a house's ground floor (counter, shelves, back wall) is the shop
    const under = b && p.y < 3.6 && !roof && underShops.filter((r) => Math.abs(r.b.x - b.x) < 0.5 && Math.abs(r.b.z - b.z) <= b.d / 2 + 2.5)
      .sort((u, v) => Math.abs(p.z - u.b.z) - Math.abs(p.z - v.b.z))[0];
    if (under) { pick(under); return; }
    if (b) { pick(homes.find((r) => r.b === b) ?? {n: '', h: '', b, kind: 'فاضي'}); return; }
    if (p.y < 0.3) return; // ground / street: nothing to pick
  }
});

// deep link: ?بيت=اسم
{ const p = new URLSearchParams(location.search).get('بيت'); if (p) { const v = norm(p); const r = everyone.find((x) => norm(x.n + x.h) === v) ?? everyone.find((x) => norm(x.n + x.h).includes(v)); if (r) setTimeout(() => pick(r), 900); } }

// ---------- walk mode: step inside the market at eye level ----------
// drag to look around; hold ⬆ / ⬇ (or arrow keys / W S) to walk; ← → keys turn. You can walk the aisle and into any
// shop through its open front; walls, counters and the street side stop you.
let walk = null, mv = 0, side = 0, turn = 0;
const EYE = 1.65;
const walkUI = document.getElementById('walk'), bottomUI = document.querySelector('.bottom');
const marketStand = (x, z) => {
  if (z > -11.4 || z < -45.6 || x < 69.6 || x > 98.4) return false;
  if (x > 78.4 && x < 89.6) return true; // the aisle
  const zc = MK.zs.find((c) => Math.abs(z - c) < 3.3);
  if (zc === undefined) return false;
  const depth = x < MK.ax ? MK.west - x : x - MK.east; // metres inside the shop
  if (depth > 4.2 && depth < 5.7 && Math.abs(z - zc) < 2.7) return false; // the counter
  const shop = MSHOPS.find((d) => d.z === zc && (x < MK.ax ? d.side > 0 : d.side < 0));
  if ((shop.word === 'ملحمة' || shop.word === 'حلويات' || shop.word === 'جوالات') && depth > 0.7 && depth < 2.5 && Math.abs(z - zc) < 2.9) return false; // display fridge
  if (shop.word === 'بقالة' && ((depth > 0.3 && depth < 4.5 && Math.abs(z - zc) > 2.7) || (depth > 6.4 && Math.abs(z - zc) > 1.6))) return false; // gondolas, sacks, water, drinks fridge
  if (shop.word === 'جوالات' && depth > 0.6 && depth < 4.4 && Math.abs(z - zc) > 2.9) return false; // side displays
  if (shop.word === 'ملابس' && ((depth > 0.4 && depth < 4.5 && Math.abs(z - zc) > 2.6) || (depth > 0.4 && depth < 1.4 && Math.abs(Math.abs(z - zc) - 2.2) < 0.45) || (depth > 5.6 && Math.abs(z - zc) > 2.1))) return false; // racks, mannequins, mirror/curtain
  if (shop.word === 'حلويات' && depth > 2.8 && depth < 3.9 && Math.abs(z - zc) > 2.5) return false; // cake stand + lollipops
  if (shop.word === 'خضار' && depth > 0.3 && depth < 3.4 && Math.abs(z - zc) > 1.3) return false; // produce stands + melons
  if (shop.word === 'عطور' && ((depth > 0.6 && depth < 4.4 && Math.abs(z - zc) > 2.6) || (depth > 1.6 && depth < 2.8 && Math.abs(z - zc) < 0.75))) return false; // cabinets + pedestal
  if (shop.word === 'مطعم' && depth > 0.6 && depth < 4.2 && Math.abs(z - zc) > 1.75) return false; // tables + chairs
  return true;
};
// walking the whole city: streets, yards and parking are open; buildings, the roundabout island and the market's
// shop walls stop you (inside the market the market rules apply)
const inMarket = (x, z) => x > 68.8 && x < 99.2 && z > -44.6 && z < -12.4;
const cityStand = (x, z) => {
  if (inFarm(x, z)) return farmStand(x, z); // the farm west of the city and its track
  if (x > -233 && x < -166 && z > -49 && z < 3.6) return !GAS_SOLIDS.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.3 && Math.abs(z - b.z) < b.d / 2 + 0.3); // محطة شرحوت + its road
  if (Math.abs(x) > 166 || Math.abs(z) > 166) return false;
  if (inMarket(x, z)) return marketStand(x, z);
  if (Math.hypot(x, z) < RB + 0.4) return false;
  if (STN_SOLIDS.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.4 && Math.abs(z - b.z) < b.d / 2 + 0.4)) return false;
  return !blds.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.4 && Math.abs(z - b.z) < b.d / 2 + 0.4);
};
const enterWalk = (x, z, yaw, mode = 'market') => {
  walk = {x, z, yaw, pitch: -0.05, mode}; fly = null; picked = null; ring.visible = false; tag.style.display = 'none';
  controls.enabled = false; controls.autoRotate = false; hint.style.opacity = 0; res.hidden = true; panel.classList.remove('open');
  walkUI.hidden = false; bottomUI.style.display = 'none'; document.querySelector('.search').style.display = 'none'; shopLamps.forEach((l) => { l.visible = true; });
  history.replaceState(null, '', mode === 'market' ? `?بيت=${encodeURIComponent(marketName.n)}` : location.pathname);
};
const exitWalk = () => {
  if (!walk) return;
  const ahead = new THREE.Vector3(walk.x - Math.sin(walk.yaw) * 6, 1, walk.z - Math.cos(walk.yaw) * 6);
  const wasCity = walk.mode === 'city';
  controls.target.copy(ahead); walk = null; mv = 0; side = 0; turn = 0;
  controls.enabled = true; walkUI.hidden = true; bottomUI.style.display = ''; document.querySelector('.search').style.display = ''; shopLamps.forEach((l) => { l.visible = false; });
  if (wasCity) flyTo(HOME.pos.clone(), HOME.tgt.clone()); else flyTo(new THREE.Vector3(MK.ax - 30, 46, 30), new THREE.Vector3(MK.ax, 0, -28));
  history.replaceState(null, '', location.pathname);
};
const updateWalk = (dt) => {
  walk.yaw += turn * dt * 1.6;
  if (mv || side) {
    const can = walk.mode === 'city' ? cityStand : marketStand;
    const sp = (walk.mode === 'city' && !inMarket(walk.x, walk.z) ? 6.5 : 3.2) * dt, fx = -Math.sin(walk.yaw), fz = -Math.cos(walk.yaw); // forward; right = (-fz, fx)
    const nx = walk.x + (fx * mv - fz * side) * sp, nz = walk.z + (fz * mv + fx * side) * sp;
    if (can(nx, nz)) { walk.x = nx; walk.z = nz; } else if (can(nx, walk.z)) walk.x = nx; else if (can(walk.x, nz)) walk.z = nz;
  }
  const bob = mv || side ? Math.sin(performance.now() / 140) * 0.04 : 0;
  const up = walk.mode === 'city' ? sidewalkY(walk.x, walk.z) : 0;
  camera.position.set(walk.x, EYE + up + bob, walk.z);
  camera.lookAt(walk.x - Math.sin(walk.yaw) * Math.cos(walk.pitch), EYE + up + bob + Math.sin(walk.pitch), walk.z - Math.cos(walk.yaw) * Math.cos(walk.pitch));
};
// look around by dragging (one finger / mouse)
let look = null;
canvas.addEventListener('pointerdown', (e) => { if (walk) look = {x: e.clientX, y: e.clientY}; });
addEventListener('pointermove', (e) => {
  if (!walk || !look) return;
  walk.yaw += (e.clientX - look.x) * 0.006; walk.pitch = Math.max(-0.6, Math.min(0.5, walk.pitch - (e.clientY - look.y) * 0.004));
  look = {x: e.clientX, y: e.clientY};
});
addEventListener('pointerup', () => { look = null; });
const hold = (id, v, axis = 'mv') => {
  const b = document.getElementById(id);
  const set = (x) => { if (axis === 'mv') mv = x; else side = x; }, get = () => (axis === 'mv' ? mv : side);
  const on = (e) => { e.preventDefault(); set(v); }, off = () => { if (get() === v) set(0); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
};
hold('fwd', 1); hold('back', -1); hold('right', 1, 'side'); hold('left', -1, 'side');
addEventListener('keydown', (e) => {
  if (!walk || e.target === q) return;
  if (e.key === 'ArrowUp' || e.key === 'w') mv = 1; else if (e.key === 'ArrowDown' || e.key === 's') mv = -1;
  else if (e.key === 'ArrowLeft') turn = 1; else if (e.key === 'ArrowRight') turn = -1;
  else if (e.key === 'a') side = -1; else if (e.key === 'd') side = 1;
  else if (e.key === 'Escape') exitWalk(); else return;
  e.preventDefault();
});
addEventListener('keyup', (e) => {
  if (['ArrowUp', 'ArrowDown', 'w', 's'].includes(e.key)) mv = 0;
  if (['ArrowLeft', 'ArrowRight'].includes(e.key)) turn = 0;
  if (['a', 'd'].includes(e.key)) side = 0;
});
document.getElementById('exitWalk').onclick = exitWalk;
const mktTag = document.getElementById('mktTag');
mktTag.onclick = () => enterWalk(MK.ax, -8.5 - 3, 0);
document.getElementById('cityWalk').onclick = () => enterWalk(-16, 8.6, -Math.PI / 2, 'city');
const MKP = new THREE.Vector3();
const farmTag = document.getElementById('farmTag') ?? Object.assign(document.body.appendChild(document.createElement('button')), {className: 'mtag', id: 'farmTag', textContent: '🚶 ادخل المزرعة'}), FMP = new THREE.Vector3();
farmTag.onclick = () => enterWalk(FARM.x + 20, FARM.z - 27, Math.PI, 'city'); // on the track, facing the gate
const placeFarmTag = () => { // «ادخل المزرعة» floats above the farm's gate
  if (!farmOwner || walk || camera.position.distanceTo(FMP.set(FARM.x, 0, FARM.z)) > 170) { farmTag.style.display = 'none'; return; }
  FMP.set(FARM.x + 20, 5.5, FARM.z - 20).project(camera);
  const x = (FMP.x * 0.5 + 0.5) * innerWidth, y = (-FMP.y * 0.5 + 0.5) * innerHeight;
  const on = FMP.z < 1 && x > -90 && x < innerWidth + 90 && y > 150 && y < innerHeight - 70;
  farmTag.style.display = on ? 'block' : 'none';
  if (on) { farmTag.style.left = `${Math.min(innerWidth - 78, Math.max(78, x))}px`; farmTag.style.top = `${y}px`; }
};
const placeMktTag = () => { // the «ادخل السوق» button floats above the market's arch
  if (walk || camera.position.distanceTo(MKP.set(MK.ax, 0, -28)) > 150) { mktTag.style.display = 'none'; return; } // only when you're close to the market
  MKP.set(MK.ax, 12.5, -11).project(camera);
  const x = (MKP.x * 0.5 + 0.5) * innerWidth, y = (-MKP.y * 0.5 + 0.5) * innerHeight;
  const on = MKP.z < 1 && x > -90 && x < innerWidth + 90 && y > 150 && y < innerHeight - 70;
  mktTag.style.display = on ? 'block' : 'none';
  if (on) { mktTag.style.left = `${Math.min(innerWidth - 78, Math.max(78, x))}px`; mktTag.style.top = `${y}px`; }
};

// ---------- loop ----------
const clock = new THREE.Clock();
const P = new THREE.Vector3();
// ---------- night mode (🌙 button): the sun sets in two seconds, stars and moon come out, windows, street lamps
// and their pools of light come on; press again for day. Everything is faked (no extra real lights) so phones keep up.
{
  // street lamps along every other street (the main street has its own), on the sidewalks, arms over the road
  const spots = [];
  for (const L of SWL) for (const ax of ['x', 'z']) { if (ax === 'x' && L === 0) continue;
    SW_SEGS.forEach(([a, b], si) => [a + 7, (a + b) / 2, b - 7].forEach((u, k) => { const sd = (k + si) % 2 ? 1 : -1, off = L + sd * (L === 0 ? 8.3 : 7.5);
      if (ax === 'z' && L === 0 && Math.abs(u) < 9) return;
      spots.push(ax === 'x' ? {x: u, z: off, ry: sd > 0 ? Math.PI : 0} : {x: off, z: u, ry: -sd * Math.PI / 2}); })); }
  const pole = instanced(new THREE.CylinderGeometry(0.08, 0.12, 6.4, 7).translate(0, 3.2, 0), tm('#495057'), spots.length);
  const arm = instanced(new THREE.BoxGeometry(0.1, 0.1, 1.7).translate(0, 6.3, 0.8), tm('#495057'), spots.length);
  const hd = instanced(LAMP_HEAD.clone().translate(0, 6.2, 1.6), lampGlow, spots.length);
  spots.forEach((p, i) => { for (const m of [pole, arm, hd]) setI(m, i, [p.x, 0, p.z], p.ry); LAMPS.push([p.x + Math.sin(p.ry) * 1.6, p.z + Math.cos(p.ry) * 1.6]); PERCH.push({x: p.x + Math.sin(p.ry) * 0.8, y: 6.35, z: p.z + Math.cos(p.ry) * 0.8, sx: Math.abs(Math.sin(p.ry)) * 0.6 + 0.04, sz: Math.abs(Math.cos(p.ry)) * 0.6 + 0.04, yaw: p.ry + Math.PI / 2}); });
  arm.castShadow = hd.castShadow = false; city.add(pole, arm, hd);
}
const NIGHT = (() => {
  const pool = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,226,160,0.85)'); r.addColorStop(0.45, 'rgba(255,210,130,0.35)'); r.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const poolMat = new THREE.MeshBasicMaterial({map: pool, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false});
  const pools = instanced(new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), poolMat, LAMPS.length);
  LAMPS.forEach(([x, z], i) => setI(pools, i, [x, 0.3, z])); pools.castShadow = pools.receiveShadow = false; pools.visible = false; city.add(pools);
  // stars + moon (no fog, far away)
  const N = 1400, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const a = random('sa' + i) * Math.PI * 2, e = 0.06 + Math.acos(1 - random('se' + i)) * 0.9, r = 1500; pos.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const starMat = new THREE.PointsMaterial({color: '#ffffff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false});
  const stars = new THREE.Points(sg, starMat); stars.visible = false; stars.frustumCulled = false; scene.add(stars);
  // sun and moon both sit in the sky straight above the waterfall: the sun sinks behind the mountains, the moon rises
  const disc = (draw) => canvasTex(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); draw(c, g); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
  const sunTex = disc((c, g) => { g.addColorStop(0, '#fffef6'); g.addColorStop(0.2, '#fff6c8'); g.addColorStop(0.27, 'rgba(255,214,110,0.85)'); g.addColorStop(0.55, 'rgba(255,200,100,0.3)'); g.addColorStop(1, 'rgba(255,210,120,0)'); });
  const moonTex = canvasTex(256, 256, (c) => {
    const h = c.createRadialGradient(128, 128, 0, 128, 128, 128); h.addColorStop(0, 'rgba(220,230,255,0.35)'); h.addColorStop(0.3, 'rgba(200,215,255,0.18)'); h.addColorStop(1, 'rgba(200,215,255,0)'); c.fillStyle = h; c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#f6f1df'; c.beginPath(); c.arc(128, 128, 40, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(170,165,150,0.45)'; for (const [x, y, r] of [[114, 118, 9], [140, 138, 7], [132, 108, 5], [118, 146, 5], [146, 118, 4]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  });
  const sunMat = new THREE.SpriteMaterial({map: sunTex, color: '#ffffff', transparent: true, depthWrite: false, fog: false});
  const moonMat = new THREE.SpriteMaterial({map: moonTex, transparent: true, opacity: 0, depthWrite: false, fog: false});
  const sunS = new THREE.Sprite(sunMat), moon = new THREE.Sprite(moonMat); sunS.scale.setScalar(560); moon.scale.setScalar(360); moon.visible = false; scene.add(sunS, moon);
  // placed by direction from the camera (like a real sun, infinitely far): towards the waterfall, a few degrees above
  // its cliff as seen from where you stand; rise 0..1 lifts it from behind the cliff to its spot
  const FALL = {x: 0, z: -392, top: 98}, D = 1500;
  const placeSky = (spr, rise) => {
    const dx = FALL.x - camera.position.x, dz = FALL.z - camera.position.z, hd = Math.max(1, Math.hypot(dx, dz));
    const cliff = Math.atan2(FALL.top - camera.position.y, hd), e = cliff + THREE.MathUtils.degToRad(-9 + 12 * rise);
    spr.position.set(camera.position.x + (dx / hd) * Math.cos(e) * D, camera.position.y + Math.sin(e) * D, camera.position.z + (dz / hd) * Math.cos(e) * D);
  };
  let sunRise = 1, moonRise = 0;
  // ---- birds: a flock circling the sun above the waterfall (dark silhouettes against it) and a few gliding over the
  // city. Each bird = body + two wings that flap (instanced, so they cost almost nothing). They scatter and fade at
  // sunset and come back with the morning sun.
  const birdGeo = (() => {
    const wing = new THREE.BufferGeometry(); // left wing, pivot at the body (x 0), span along -x
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.32, -0.7, 0.06, 0.18, 0, 0, -0.3, -0.7, 0.06, 0.18, -1.55, -0.05, -0.28, 0, 0, -0.3, -0.7, 0.06, 0.18, -1.55, -0.05, -0.28, -0.5, 0.03, -0.3], 3));
    wing.computeVertexNormals();
    const body = new THREE.SphereGeometry(1, 8, 6).scale(0.16, 0.13, 0.62);
    const tail = new THREE.ConeGeometry(0.2, 0.45, 4).rotateX(-Math.PI / 2).translate(0, 0, -0.72);
    return {wing, body, tail};
  })();
  const birdMat = new THREE.MeshBasicMaterial({color: '#2b2723', side: THREE.DoubleSide, transparent: true, fog: false});
  const flock = (n) => { const m = [birdGeo.body, birdGeo.tail, birdGeo.wing, birdGeo.wing].map((g) => { const im = instanced(g, birdMat, n); im.castShadow = im.receiveShadow = false; im.frustumCulled = false; scene.add(im); return im; }); return m; };
  const SUNB = flock(11);
  const sb = Array.from({length: 11}, (_, i) => ({r: 20 + random('br' + i) * 26, w: (0.16 + random('bw' + i) * 0.12) * (i % 4 ? 1 : -1), a: random('ba' + i) * 6.3, h: (random('bh' + i) - 0.5) * 14, f: 7 + random('bf' + i) * 4, ph: random('bp' + i) * 6.3, sc: 2.2 + random('bs' + i) * 0.9}));
  const BM = new THREE.Matrix4(), WM = new THREE.Matrix4(), MIR = new THREE.Matrix4().makeScale(-1, 1, 1), dummy = new THREE.Object3D(), tgt = new THREE.Vector3();
  const setBird = (fl, i, pos, ahead, sc, flap) => {
    dummy.position.copy(pos); dummy.scale.setScalar(sc); dummy.lookAt(ahead); dummy.updateMatrix(); BM.copy(dummy.matrix);
    fl[0].setMatrixAt(i, BM); fl[1].setMatrixAt(i, BM);
    WM.makeRotationZ(flap); fl[2].setMatrixAt(i, WM.premultiply(BM));
    WM.makeRotationZ(flap).premultiply(MIR); fl[3].setMatrixAt(i, WM.premultiply(BM));
  };
  const DIR = new THREE.Vector3(), RT = new THREE.Vector3(), UPV = new THREE.Vector3(), CEN = new THREE.Vector3(), P = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  // ---- white pigeons: they sit on the street-lamp arms and on the roof edges, look round and peck, and every so often
  // take off (often together with the others on the same perch), fly a low arc and land on another lamp or roof.
  // Real size (about 33 cm), white with pale grey wing tips, pink beak and legs, orange eyes. At night they stay put.
  const pigeons = (() => {
    const T4 = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    const mergeC = (parts) => { const pos = [], nor = [], col = [], c = new THREE.Color();
      for (const [geo, color, m] of parts) { const g2 = geo.toNonIndexed().applyMatrix4(m), pa = g2.attributes.position.array, na = g2.attributes.normal.array; c.set(color); for (let i = 0; i < pa.length; i++) { pos.push(pa[i]); nor.push(na[i]); } for (let i = 0; i < pa.length / 3; i++) col.push(c.r, c.g, c.b); }
      const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return out; };
    const S = new THREE.SphereGeometry(1, 10, 8), CO = new THREE.ConeGeometry(1, 1, 6), CY = new THREE.CylinderGeometry(1, 1, 1, 5), BX = new THREE.BoxGeometry(1, 1, 1);
    const WH = '#f5f5f2', W2 = '#e8e8e3', GR = '#c9c9c4', PINK = '#d8737a';
    const body = mergeC([
      [S, WH, T4(0, 0.13, -0.01, 0.075, 0.075, 0.14, -0.18)], [S, WH, T4(0, 0.125, 0.06, 0.07, 0.072, 0.075)],
      [S, WH, T4(0, 0.185, 0.085, 0.042, 0.06, 0.042, 0.3)],                                                     // neck
      ...[-1, 1].map((d) => [S, W2, T4(d * 0.062, 0.14, -0.04, 0.025, 0.055, 0.13, -0.2)]),                      // folded wings
      ...[-1, 1].map((d) => [S, GR, T4(d * 0.06, 0.13, -0.15, 0.02, 0.03, 0.05, -0.3)]),                         // grey wing tips
      [BX, W2, T4(0, 0.12, -0.17, 0.075, 0.016, 0.12, -0.25)], [BX, GR, T4(0, 0.103, -0.235, 0.075, 0.017, 0.03, -0.25)], // tail
      ...[-1, 1].flatMap((d) => [[CY, PINK, T4(d * 0.024, 0.03, 0.02, 0.007, 0.06, 0.007)], [BX, PINK, T4(d * 0.024, 0.003, 0.035, 0.02, 0.006, 0.04)]]),
    ]);
    const head = mergeC([ // around the neck pivot
      [S, WH, T4(0, 0.03, 0.02, 0.038, 0.04, 0.045)], [CO, '#e0a2a6', T4(0, 0.022, 0.075, 0.009, 0.03, 0.009, Math.PI / 2)], [S, '#ffffff', T4(0, 0.03, 0.06, 0.012, 0.01, 0.012)],
      ...[-1, 1].map((d) => [S, '#e8590c', T4(d * 0.03, 0.04, 0.035, 0.008, 0.008, 0.008)]), ...[-1, 1].map((d) => [S, '#111111', T4(d * 0.034, 0.04, 0.036, 0.004, 0.004, 0.004)]),
    ]);
    const wing = new THREE.BufferGeometry(); // left wing, spread; shoulder at the origin
    const V = {sf: [0, 0, 0.05], sb: [0, 0, -0.07], mf: [-0.16, 0.012, 0.06], mb: [-0.16, 0, -0.1], tp: [-0.34, -0.01, -0.05], tb: [-0.3, 0, -0.14]};
    const tris = [['sf', 'mf', 'sb'], ['sb', 'mf', 'mb'], ['mf', 'tp', 'mb'], ['mb', 'tp', 'tb']], grey = new Set(['tp', 'tb']), cw = new THREE.Color(W2), cg = new THREE.Color(GR);
    wing.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat().flatMap((k) => V[k]), 3));
    wing.setAttribute('color', new THREE.Float32BufferAttribute(tris.flat().flatMap((k) => (grey.has(k) ? cg : cw).toArray()), 3)); wing.computeVertexNormals();
    const N = PHONE ? 22 : 40, mat = toon({vertexColors: true}), wmat = toon({vertexColors: true, side: THREE.DoubleSide});
    const M = [instanced(body, mat, N), instanced(head, mat, N), instanced(wing, wmat, N), instanced(wing, wmat, N)];
    M.forEach((m) => { m.castShadow = false; m.frustumCulled = false; city.add(m); });
    // perches: lamp arms (already listed) + the front edge of the roofs of houses near the middle of the city
    const roofs = blds.filter((b) => !b.open && Math.hypot(b.x, b.z) < 150 && random('pr' + b.x + b.z) < 0.5).slice(0, 50)
      .map((b) => ({x: b.x, y: b.f * FH, z: b.z + b.d / 2 - 0.12, sx: b.w / 2 - 0.6, sz: 0.02, yaw: 0}));
    const P = [...PERCH, ...roofs];
    const spot = (pi, i) => { const q = P[pi]; return new THREE.Vector3(q.x + (random('psx' + i + pi) * 2 - 1) * q.sx, q.y, q.z + (random('psz' + i + pi) * 2 - 1) * q.sz); };
    const birds = Array.from({length: N}, (_, i) => { const pi = Math.floor(random('pp' + i) * P.length); return {pi, pos: spot(pi, i), yaw: P[pi].yaw + (random('py' + i) < 0.5 ? 0 : Math.PI) + (random('pyy' + i) - 0.5), timer: 3 + random('pt' + i) * 20, fly: null, n: 0, ph: random('pph' + i) * 6.3}; });
    const near = (pi, n) => { const a = P[pi]; for (let tries = 0; tries < 12; tries++) { const j = Math.floor(random('pn' + pi + '_' + n + '_' + tries) * P.length); if (j !== pi && Math.hypot(P[j].x - a.x, P[j].z - a.z) < 70) return j; } return Math.floor(random('pf' + pi + n) * P.length); };
    const takeOff = (b, i, to) => { const from = b.pos.clone(), dest = spot(to, i + b.n * 7), d = from.distanceTo(dest); b.fly = {from, to: dest, pi: to, u: 0, dur: 1.2 + d / 9, arc: 2.5 + d * 0.12, d}; };
    const BM = new THREE.Matrix4(), HM = new THREE.Matrix4(), WM = new THREE.Matrix4(), MIR = new THREE.Matrix4().makeScale(-1, 1, 1), dm = new THREE.Object3D(), A = new THREE.Vector3(), R = new THREE.Matrix4(), EU = new THREE.Euler();
    const NECK = new THREE.Matrix4().makeTranslation(0, 0.2, 0.1), SH = (d) => new THREE.Matrix4().makeTranslation(d * 0.05, 0.155, 0.02), SHL = SH(1), SHR = SH(-1);
    const FOLD = new THREE.Matrix4().makeScale(0.001, 0.001, 0.001), SC = 1.35;
    let pt = 0;
    const arcAt = (f, u, out) => out.lerpVectors(f.from, f.to, u).setY(f.from.y + (f.to.y - f.from.y) * u + Math.sin(Math.PI * u) * f.arc);
    return (dt, night) => {
      pt += dt;
      birds.forEach((b, i) => {
        let flap = 0, pitch = 0, turn = 0, spread = false;
        if (b.fly) { const f = b.fly; f.u = Math.min(1, f.u + dt / f.dur); arcAt(f, f.u, b.pos); arcAt(f, Math.min(1, f.u + 0.02), A); if (f.u >= 1) { b.pos.copy(f.to); b.pi = f.pi; b.fly = null; b.timer = 6 + random('pt' + i + b.n) * 22; b.yaw = Math.atan2(A.x - f.from.x, A.z - f.from.z); }
          else { spread = true; const glide = f.d > 22 && f.u > 0.3 && f.u < 0.7; flap = glide ? 0.15 + Math.sin(pt * 3 + i) * 0.05 : Math.sin(pt * 24 + i) * 0.95; if (A.distanceToSquared(b.pos) < 1e-6) A.set(b.pos.x + Math.sin(b.yaw), b.pos.y, b.pos.z + Math.cos(b.yaw)); } }
        if (!b.fly) {
          b.timer -= dt;
          if (b.timer <= 0) { if (night) b.timer = 5; else { b.n++; const to = near(b.pi, b.n); const old = b.pi; takeOff(b, i, to);
            birds.forEach((o, j) => { if (j !== i && !o.fly && o.pi === old && random('pfl' + j + b.n) < 0.65) o.timer = Math.min(o.timer, 0.15 + random('pd' + j + b.n) * 0.6); }); } }
          if (!b.fly) { // sitting: turn now and then, look round, peck at roofs
            const look = Math.sin(pt * 0.7 + b.ph * 3); turn = look > 0.6 ? 0.6 : look < -0.6 ? -0.6 : 0;
            pitch = Math.max(0, Math.sin(pt * 1.3 + b.ph)) ** 12 * 0.9; A.set(b.pos.x + Math.sin(b.yaw), b.pos.y, b.pos.z + Math.cos(b.yaw)); }
        }
        dm.position.copy(b.pos); dm.scale.setScalar(SC); dm.lookAt(A); dm.updateMatrix(); BM.copy(dm.matrix);
        M[0].setMatrixAt(i, BM);
        HM.copy(BM).multiply(NECK).multiply(R.makeRotationFromEuler(EU.set(pitch, turn, 0, 'YXZ'))); M[1].setMatrixAt(i, HM);
        if (spread) { R.makeRotationZ(flap); WM.copy(BM).multiply(SHL).multiply(R); M[2].setMatrixAt(i, WM); WM.copy(BM).multiply(SHR).multiply(MIR).multiply(R); M[3].setMatrixAt(i, WM); }
        else { WM.copy(BM).multiply(FOLD); M[2].setMatrixAt(i, WM); M[3].setMatrixAt(i, WM); }
      });
      M.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    };
  })();
  let birdT = 0;
  const birdsTick = (dt) => {
    const on = Math.max(0, Math.min(1, 1 - k * 2.2)); // gone by dusk
    birdMat.opacity = on; SUNB.forEach((m) => { m.visible = on > 0; });
    if (on <= 0) return;
    birdT += dt; const t = birdT, spread = 1 + (1 - on) * 2.5;
    // the sun flock lives in a frame 420 m from the camera, in the sun's direction (so it stays in front of the sun)
    DIR.copy(sunS.position).sub(camera.position).normalize(); RT.crossVectors(DIR, Y).normalize(); UPV.crossVectors(RT, DIR);
    CEN.copy(camera.position).addScaledVector(DIR, 420);
    const orbit = (b, tt, out) => { const a = b.a + tt * b.w, r = b.r * spread; return out.copy(CEN).addScaledVector(RT, Math.cos(a) * r).addScaledVector(UPV, Math.sin(a) * r * 0.42 + b.h + Math.sin(tt * 0.7 + b.ph) * 2).addScaledVector(DIR, Math.sin(a) * r * 0.6); };
    sb.forEach((b, i) => { orbit(b, t, P); orbit(b, t + 0.15, tgt); const glide = Math.sin(t * 0.5 + b.ph) > 0.4;
      setBird(SUNB, i, P, tgt, b.sc, glide ? 0.12 : Math.sin(t * b.f + b.ph) * 0.65); });
    SUNB.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  };
  const C = (c) => new THREE.Color(c);
  const DAY = {sunDisc: C('#ffffff'), water: C('#ffffff'), sky: C('#cfe6f3'), hs: C('#fffaf0'), hg: C('#b9a98c'), sun: C('#fff4e0'), lamp: C('#ced4da')};
  const DUSK = {sky: C('#f2a46b'), sunDisc: C('#ff8a3d')};
  const NGT = {water: C('#9db4dc'), sky: C('#0c1633'), hs: C('#7f95c9'), hg: C('#2e2a40'), sun: C('#9fb3ff'), lamp: C('#ffe6a3')};
  const sky = new THREE.Color();
  let k = 0, target = 0;
  const btn = document.getElementById('nightBtn') ?? Object.assign(document.querySelector('.bar').appendChild(document.createElement('button')), {id: 'nightBtn', className: 'nightBtn'});
  const label = () => { btn.textContent = target ? '☀️' : '🌙'; btn.setAttribute('aria-label', target ? 'نهار' : 'ليل'); };
  btn.onclick = () => { target = target ? 0 : 1; label(); };
  label();
  const apply = () => {
    // sky goes day → orange dusk → night blue; lights come on in the second half
    if (k < 0.5) sky.lerpColors(DAY.sky, DUSK.sky, k * 2); else sky.lerpColors(DUSK.sky, NGT.sky, (k - 0.5) * 2);
    scene.background.copy(sky); scene.fog.color.copy(sky);
    hemi.intensity = 1.2 - 0.75 * k; hemi.color.lerpColors(DAY.hs, NGT.hs, k); hemi.groundColor.lerpColors(DAY.hg, NGT.hg, k);
    sun.intensity = 2.1 - 1.65 * k; sun.color.lerpColors(DAY.sun, NGT.sun, k);
    const on = Math.max(0, (k - 0.45) / 0.55);
    facadeMats.forEach((m) => { m.emissiveIntensity = on * 0.95; });
    lampGlow.color.lerpColors(DAY.lamp, NGT.lamp, on);
    poolMat.opacity = on * 0.9; pools.visible = on > 0;
    if (gasNight) gasNight(on);
    if (stadNight) stadNight(on);
    starMat.opacity = on; stars.visible = on > 0;
    const sk = Math.min(1, k * 2), mk = Math.max(0, k * 2 - 1); // sun goes down in the first half, moon comes up in the second
    sunRise = 1 - sk; sunS.visible = sk < 1; sunMat.color.lerpColors(DAY.sunDisc, DUSK.sunDisc, sk);
    moonRise = mk; moon.visible = mk > 0; moonMat.opacity = mk;
    natureFx.water.forEach((m) => m.color.lerpColors(DAY.water, NGT.water, k));
  };
  return {tick: (dt) => { if (sunS.visible) placeSky(sunS, sunRise); birdsTick(dt); pigeons(dt, k > 0.5); if (moon.visible) placeSky(moon, moonRise); if (k === target) return; k = target > k ? Math.min(target, k + dt / 2) : Math.max(target, k - dt / 2); apply(); }};
})();
// ---------- static bake: pieces that never move are merged into one mesh per material per 64 m cell (thousands of draw calls → a few hundred).
// Watches every mesh for the first seconds; anything that moves, hides or deforms in that time stays a separate mesh.
const BAKE = (() => {
  const watch = new Map(), nodes = new Map(), movers = []; let t0 = -1, frames = 0, done = false;
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const ok = (m) => m.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh && !Array.isArray(m.material) && !m.material.transparent && m.geometry?.attributes?.position
    && !m.geometry.morphAttributes?.position && m.geometry.drawRange.count === Infinity && m.geometry.drawRange.start === 0 && !m.userData.noBake;
  const sig = (m) => [m.matrixWorld.clone(), m.geometry.attributes.position.version, m.geometry.attributes.normal?.version ?? 0];
  const begin = () => { scene.updateMatrixWorld(true); scene.traverse((m) => { nodes.set(m, m.matrixWorld.clone()); if (ok(m) && shown(m)) watch.set(m, sig(m)); }); };
  const check = () => { for (const [m, [M, v, n]] of watch) if (!shown(m) || !m.matrixWorld.equals(M) || m.geometry.attributes.position.version !== v || (m.geometry.attributes.normal?.version ?? 0) !== n) watch.delete(m); };
  const rootOf = (o) => { while (o.parent && o.parent !== scene) o = o.parent; return o; };
  const C = new THREE.Vector3(), N3 = new THREE.Matrix3(), M4 = new THREE.Matrix4(), V = new THREE.Vector3();
  const bake = () => {
    // things that move (people, cars, birds…): far away they are only a few pixels, so they are skipped there (see tick)
    const moved = new Set(); for (const [o, M] of nodes) if (o.parent && !o.matrixWorld.equals(M)) moved.add(o);
    // people: if any part of them moved (head, arms, walking) the whole person stays live, else the body would freeze
    const personOf = (o) => { for (let q = o; q; q = q.parent) if (q.userData.person) return q; return null; }, livePeople = new Set();
    for (const o of moved) { const pr = personOf(o); if (pr) livePeople.add(pr); }
    for (const pr of livePeople) moved.add(pr);
    for (const m of [...watch.keys()]) { const pr = personOf(m); if (pr && livePeople.has(pr)) watch.delete(m); }
    const box = new THREE.Box3(), sph = new THREE.Sphere();
    for (const o of moved) { const pr = personOf(o); if ((pr && pr !== o) || moved.has(o.parent) || o.isInstancedMesh || o.isCamera || o.isLight) continue;
      let meshes = 0; o.traverse((c) => { if (c.isMesh && !c.isInstancedMesh) meshes++; }); if (meshes < 3) continue;
      box.setFromObject(o).getBoundingSphere(sph); movers.push({o, r: Math.max(0.5, sph.radius), hid: false}); }
    nodes.clear();
    const groups = new Map();
    for (const m of watch.keys()) {
      const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
      C.copy(g.boundingSphere.center).applyMatrix4(m.matrixWorld);
      const root = rootOf(m), names = Object.keys(g.attributes).sort().join(',');
      const key = [root.id, m.material.id, m.castShadow, m.receiveShadow, m.renderOrder, m.frustumCulled, names, Math.floor(C.x / 64), Math.floor(C.z / 64)].join('|');
      let G = groups.get(key); if (!G) groups.set(key, G = {root, mat: m.material, names: names.split(','), list: [], cast: m.castShadow, recv: m.receiveShadow, ro: m.renderOrder, fc: m.frustumCulled}); G.list.push(m);
    }
    const used = new Map(); scene.traverse((o) => { if (o.isMesh) used.set(o.geometry, (used.get(o.geometry) ?? 0) + 1); });
    const gone = new Map();
    for (const G of groups.values()) {
      if (G.list.length < 2) continue;
      G.root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(G.root.matrixWorld).invert();
      let nv = 0, ni = 0; for (const m of G.list) { nv += m.geometry.attributes.position.count; ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; }
      const out = {}; for (const a of G.names) { const src = G.list[0].geometry.attributes[a]; out[a] = {size: src.itemSize, norm: src.normalized, arr: new Float32Array(nv * src.itemSize)}; }
      const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let vo = 0, io = 0;
      for (const m of G.list) {
        const g = m.geometry, cnt = g.attributes.position.count;
        M4.multiplyMatrices(inv, m.matrixWorld); N3.getNormalMatrix(M4);
        for (const a of G.names) { const src = g.attributes[a], o = out[a], sz = o.size;
          for (let i = 0; i < cnt; i++) {
            if (a === 'position') { V.fromBufferAttribute(src, i).applyMatrix4(M4); o.arr.set([V.x, V.y, V.z], (vo + i) * 3); }
            else if (a === 'normal') { V.fromBufferAttribute(src, i).applyMatrix3(N3).normalize(); o.arr.set([V.x, V.y, V.z], (vo + i) * 3); }
            else for (let c = 0; c < sz; c++) o.arr[(vo + i) * sz + c] = src.getComponent(i, c);
          } }
        const flip = M4.determinant() < 0, n = g.index ? g.index.count : cnt;
        for (let i = 0; i < n; i += 3) { const a = g.index ? g.index.getX(i) : i, b = g.index ? g.index.getX(i + 1) : i + 1, c = g.index ? g.index.getX(i + 2) : i + 2;
          idx[io++] = vo + a; idx[io++] = vo + (flip ? c : b); idx[io++] = vo + (flip ? b : c); }
        vo += cnt; m.visible = false; m.userData.baked = true; gone.set(g, (gone.get(g) ?? 0) + 1);
      }
      const geo = new THREE.BufferGeometry(); for (const a of G.names) geo.setAttribute(a, new THREE.BufferAttribute(out[a].arr, out[a].size, out[a].norm));
      geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere(); geo.computeBoundingBox();
      const mm = new THREE.Mesh(geo, G.mat); mm.castShadow = G.cast; mm.receiveShadow = G.recv; mm.renderOrder = G.ro; mm.frustumCulled = G.fc; mm.matrixAutoUpdate = false; mm.userData.bake = true; G.root.add(mm);
    }
    for (const [g, k] of gone) if (k === used.get(g)) g.dispose(); // GPU copy no longer needed (the CPU copy stays for tap-picking)
  };
  const FAR = PHONE ? 45 : 90, MIN = PHONE ? 70 : 140, W = new THREE.Vector3();
  // distance = from the point you look at + the zoom, so it stays the same while the camera spins round (no popping in and
  // out = no blinking); a 15% band between hiding and showing again stops anything sitting on the limit from flipping
  const cull = () => { const zoom = walk ? 0 : camera.position.distanceTo(controls.target);
    for (const m of movers) { m.o.getWorldPosition(W); const d = walk ? W.distanceTo(camera.position) : W.distanceTo(controls.target) * 0.7 + zoom, lim = Math.max(MIN, m.r * FAR) * 1.25;
      if (m.hid) { if (d < lim) { m.o.visible = true; m.hid = false; } else m.o.visible = false; } else if (m.o.visible && d > lim * 1.15) { m.o.visible = false; m.hid = true; } } };
  return {tick: (t) => { if (done) { cull(); return; } if (t0 < 0) { t0 = t; begin(); return; } check(); frames++; if (t - t0 > 2.5 && frames > 20) { done = true; bake(); } }};
})();
// phones: the sun's shadow only covers the area around what you are looking at (fewer shadow draws, sharper shadows)
const SHADOW_NEAR = PHONE ? 75 : 0, SUN_OFF = sun.position.clone();
if (PHONE) { Object.assign(sun.shadow.camera, {left: -SHADOW_NEAR, right: SHADOW_NEAR, top: SHADOW_NEAR, bottom: -SHADOW_NEAR}); sun.shadow.camera.updateProjectionMatrix(); scene.add(sun.target); }
scene.add(sun.target);
const followSun = () => { if (!PHONE) { const far = Math.hypot(controls.target.x, controls.target.z) > 150, x = far ? Math.round(controls.target.x / 8) * 8 : 0, z = far ? Math.round(controls.target.z / 8) * 8 : 0; sun.target.position.set(x, 0, z); sun.position.set(x + SUN_OFF.x, SUN_OFF.y, z + SUN_OFF.z); return; } /* desktop: the ±200 m shadow box follows you out to the stadium */ const s = (2 * SHADOW_NEAR) / sun.shadow.mapSize.x, x = Math.round(controls.target.x / s) * s, z = Math.round(controls.target.z / s) * s;
  sun.target.position.set(x, 0, z); sun.position.set(x + SUN_OFF.x, SUN_OFF.y, z + SUN_OFF.z); };
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
  NIGHT.tick(dt);
  if (schoolTick) schoolTick(t, dt);
  if (gasTick) gasTick(t, dt);
  if (stadTick) stadTick(t, dt);
  if (fly) {
    fly.k = Math.min(1, fly.k + dt / 1.6);
    const e = fly.k < 0.5 ? 4 * fly.k ** 3 : 1 - (-2 * fly.k + 2) ** 3 / 2;
    camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e);
    if (fly.k >= 1) fly = null;
  }
  if (walk) updateWalk(dt); else controls.update();
  mkWalkers.forEach((w, i) => { let z = w.z0 + w.v * t; z = -45 + (((z + 45) % 33) + 33) % 33; const bob = animatePerson(w.p, t * 5.5 + i); w.p.g.position.set(w.x, 0.05 + bob, z); w.p.g.rotation.y = w.v > 0 ? 0 : Math.PI; w.p.g.visible = !walk || Math.hypot(w.x - walk.x, z - walk.z) > 1.6; });
  sideWalkers.forEach((w, i) => { stepWalker(w, dt); placeWalker(w, t, i); });
  spits.forEach((m) => { m.rotation.y = t * 0.8; });
  farmTick?.(t);
  cdWalkers.forEach((w, i) => { const c = cdAt(t + w.off), inBay = c.z > 13.5; const bob = animatePerson(w.p, t * 5.5 + i * 0.4, c.moving); w.p.g.position.set(c.x, (inBay || c.z > 9.05 ? 0.08 : 0.24) + bob, c.z); w.p.g.rotation.y = Math.atan2(c.dx, c.dz); w.p.g.visible = !walk || Math.hypot(c.x - walk.x, c.z - walk.z) > 1.6; });
  fireTrucks.forEach(([r, b], i) => { const on = Math.floor(t * 4 + i) % 2 === 0; r.color.setHex(on ? 0xff2b2b : 0x5a1212); b.color.setHex(on ? 0x16285a : 0x2f6bff); });
  polWalkers.forEach((w) => { let d = ((t * 1.05 + w.off) % w.len + w.len) % w.len; for (const g of w.segs) { if (d <= g.len) { const u = d / g.len, x = g.a[0] + (g.b[0] - g.a[0]) * u, z = g.a[1] + (g.b[1] - g.a[1]) * u; w.p.g.position.set(x, 0.07 + animatePerson(w.p, t * 5.5 + w.off), z); w.p.g.rotation.y = Math.atan2(g.b[0] - g.a[0], g.b[1] - g.a[1]); break; } d -= g.len; } });
  if (polFlag) { const pos = polFlag.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + 1.2; pos.setZ(i, Math.sin(x * 2.2 - t * 4) * 0.12 * x / 2.4); } pos.needsUpdate = true; }
  VEH.siren.forEach(([r, b], i) => { const on = Math.floor(t * 6 + i) % 2 === 0; r.color.setHex(on ? 0xff2b2b : 0x4a1010); b.color.setHex(on ? 0x142250 : 0x2f6bff); }); // patrol cars
  { const px = SHAR.item.b.x, pz = SHAR.item.b.z, py = SHAR.s.rotation.y; SHAR.tick(t);
    if (picked === SHAR.item) { ring.position.x = SHAR.item.b.x; ring.position.z = SHAR.item.b.z;
      if (!fly && !walk) { // the camera follows them and turns with them at the corners
        const dx = SHAR.item.b.x - px, dz = SHAR.item.b.z - pz; camera.position.x += dx; camera.position.z += dz; controls.target.x += dx; controls.target.z += dz;
        let dy = SHAR.s.rotation.y - py; if (dy > Math.PI) dy -= 2 * Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI;
        if (dy) { const ox = camera.position.x - controls.target.x, oz = camera.position.z - controls.target.z, c = Math.cos(dy), s = Math.sin(dy); camera.position.x = controls.target.x + ox * c + oz * s; camera.position.z = controls.target.z - ox * s + oz * c; } } } }
  incense.forEach((m) => { const k = (t * 0.25 + m.userData.k) % 1; m.position.set(m.userData.x + Math.sin(t * 2 + k * 6) * 0.06, m.userData.y + k * 1.1, m.userData.z); m.scale.setScalar(0.6 + k * 2.2); m.material.opacity = 0.45 * (1 - k); });
  chimSmoke.forEach((m) => { const k = (t * 0.35 + m.userData.k) % 1; m.position.set(m.userData.x + k * 1.5, 6.8 + k * 8, m.userData.z); m.scale.setScalar(0.5 + k * 1.4); m.material.opacity = 0.4 * (1 - k); });
  TR.tick(t, dt);
  { const c = busItem.bus.c, px = busItem.b.x, pz = busItem.b.z, py = busItem.yaw ?? c.rotation.y; // follow the picked bus
    busItem.b.x = c.position.x; busItem.b.z = c.position.z; busItem.yaw = c.rotation.y;
    if (picked === busItem && !fly && !walk) {
      const dx = busItem.b.x - px, dz = busItem.b.z - pz; camera.position.x += dx; camera.position.z += dz; controls.target.x += dx; controls.target.z += dz;
      let dy = c.rotation.y - py; if (dy > Math.PI) dy -= 2 * Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI;
      if (dy) { const ox = camera.position.x - controls.target.x, oz = camera.position.z - controls.target.z, k = Math.cos(dy), s = Math.sin(dy); camera.position.x = controls.target.x + ox * k + oz * s; camera.position.z = controls.target.z - ox * s + oz * k; } } }
  BUSV.led.color.set(Math.floor(t * 2) % 2 ? '#40c057' : BUSV.ledOff); // GPS light
  if (Math.floor(t * 2) !== Math.floor((t - dt) * 2)) drawBusScreens();
  if (fallTex) fallTex.offset.y = (t * 0.9) % 1;
  natureFx.mist.forEach((m) => { const k = (t * 0.12 + m.userData.k) % 1; m.position.set(m.userData.x + Math.sin(t + m.userData.k * 9) * 1.5, 1 + k * 16, m.userData.z + k * 4); m.scale.setScalar(6 + k * 14); m.material.opacity = 0.55 * (1 - k); });
  natureFx.ripples.forEach((m) => { const k = (t * 0.25 + m.userData.k) % 1; m.scale.setScalar(4 + k * 22); m.material.opacity = 0.5 * (1 - k); });
  if (flagGeo) { // cloth in the wind: ripples travel out from the pole and grow towards the free edge, which sags and flutters
    const p = flagGeo.attributes.position, b = flagGeo.userData.x, gust = 0.75 + 0.25 * Math.sin(t * 0.7) + 0.1 * Math.sin(t * 2.3);
    for (let i = 0; i < p.count; i++) {
      const x = b[i * 3], y = b[i * 3 + 1], k = x / 6, ph = x * 1.25 - t * 5.5 + y * 0.28;
      const z = (Math.sin(ph) * 0.42 + Math.sin(x * 2.7 - t * 8.3 + y * 0.6) * 0.1 + Math.sin(x * 5.1 - t * 12.5) * 0.035 * k) * Math.pow(k, 1.15) * gust;
      p.setXYZ(i, x - k * k * 0.25 * (1.1 - gust * 0.3) - Math.abs(z) * 0.18, y - k * k * 0.35 * (1.2 - gust) + Math.sin(ph * 0.8) * 0.06 * k, z);
    }
    p.needsUpdate = true; flagGeo.computeVertexNormals(); }
  const ph = Math.floor((t * 0.5) % 3); lights.forEach(([m, c], k) => m.material.color.set(2 - ph === k ? c : '#3b3f45'));
  if (ring.visible) { ring.rotation.z = t * 1.5; ring.material.opacity = 1; ring.position.y = (picked.up ? 0.3 : picked.b.f * FH + 0.4) + Math.sin(t * 4) * 0.15; }
  BAKE.tick(t); followSun();
  { // near plane follows the zoom: far out it moves forward so the depth buffer keeps its precision on the city (no flicker on phones)
    const dn = walk ? 0.3 : Math.min(30, Math.max(0.5, camera.position.distanceTo(controls.target) * 0.06));
    if (Math.abs(camera.near - dn) > 0.02) { camera.near = dn; camera.updateProjectionMatrix(); } }
  renderer.render(scene, camera);
  placeMktTag(); placeFarmTag();
  if (picked?.kind === 'دور') tag.style.display = 'none'; // their name tag in the scene already says who they are
  else if (picked) {
    P.set(picked.b.x, picked.b.f * FH + (picked.front ? 1.1 : 2.5), picked.b.z).project(camera);
    if (P.z < 1) { tag.style.display = 'block'; tag.style.left = `${(P.x * 0.5 + 0.5) * innerWidth}px`; tag.style.top = `${(-P.y * 0.5 + 0.5) * innerHeight - 10}px`; } else tag.style.display = 'none';
  }
});
const ld = document.getElementById('loading'); ld.style.opacity = 0; setTimeout(() => ld.remove(), 600);

// ---------- live mode (?live=1): the TikTok live page. Driven by the control page through sharhoot/live/live_server.mjs ----------
if (LIVE) {
  const $ = (id) => document.getElementById(id);
  const sfx = (f, v = 0.6) => { if (!soundOn) return; const a = new Audio('/sfx/' + f + '.mp3'); a.volume = v; a.play().catch(() => {}); };
  let soundOn = false, backT = null, sayT = null;
  const added = []; // houses added in this session (for undo): {r, plate, home}
  const startBtn = $('liveStart'); startBtn.hidden = false;
  // ?live=1&auto=1 : for TikTok LIVE Studio's link source (nobody can click «ابدأ البث» there), sound starts by itself
  const AUTO = new URLSearchParams(location.search).has('auto');
  startBtn.onclick = () => { soundOn = true; startBtn.hidden = true; sfx('pop/explainer-video-pops-whoosh-light-pop', 0.4); if (bgOn) bgPlay(); send({id: 'sound', state: status()}); };
  // background loop: birds + light traffic by day, crickets at night (switched by the control page)
  const BG = {day: 'birds/urban-park-and-traffic', night: 'ambience/summer-night-crickets-loop'};
  let bgOn = false, bgVol = 0.25; const bgA = new Audio(); bgA.loop = true;
  const isNightNow = () => $('nightBtn').textContent.includes('☀');
  const bgPlay = () => { if (!bgOn || !soundOn) { bgA.pause(); return; } const src = '/sfx/' + BG[isNightNow() ? 'night' : 'day'] + '.mp3';
    if (!bgA.src.endsWith(encodeURI(src))) bgA.src = src; bgA.volume = bgVol; bgA.play().catch(() => {}); };
  const bg = (on, v) => { if (on !== undefined) bgOn = !!on; if (v !== undefined) bgVol = Math.max(0, Math.min(1, v)); bgPlay(); return {ok: true, bg: bgOn, v: bgVol, sound: soundOn}; };
  const norm2 = (s) => (s || '').replace(/[\s@ـ]/g, '').toLowerCase();
  const free = () => ({normal: spareB().filter((b) => !vipB().includes(b)).length, vip: vipB().length});
  const showFree = () => { const f = free(); $('liveFree').textContent = f.normal + f.vip ? `🏠 باقي ${AR(f.normal)} بيت فاضي${f.vip ? ` • 🎁 ${AR(f.vip)} بيت مميز` : ''}` : '🏘️ الحي امتلى!'; return f; };
  const feed = () => { const last = homes.slice(-6).reverse(); $('liveFeed').innerHTML = '<b>آخر السكان:</b> ' + last.map((r) => `<span${r.vip ? ' class="vip"' : ''}>${r.vip ? '⭐ ' : ''}${r.n}</span>`).join(''); };
  const goHomeLater = (ms = 9000) => { clearTimeout(backT); backT = setTimeout(() => { picked = null; ring.visible = false; tag.style.display = 'none'; flyTo(HOME.pos.clone(), HOME.tgt.clone()); setTimeout(() => { if (!fly) controls.autoRotate = true; }, 1900); }, ms); };
  const confetti = () => { const box = $('liveConfetti'); box.innerHTML = ''; for (let i = 0; i < 70; i++) { const d = document.createElement('i'); d.style.left = Math.random() * 100 + '%'; d.style.background = ['#F5C343', '#F39A2B', '#2f9e44', '#1c7ed6', '#e03131', '#fff'][i % 6]; d.style.animationDelay = Math.random() * 0.6 + 's'; d.style.animationDuration = 2.2 + Math.random() * 1.6 + 's'; box.appendChild(d); } setTimeout(() => { box.innerHTML = ''; }, 4500); };
  const banner = (html, ms = 6000) => { const b = $('liveBanner'); b.innerHTML = html; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); clearTimeout(b.t); b.t = setTimeout(() => b.classList.remove('show'), ms); };
  const clearRoof = (b) => { const hide = (list, [i0, n]) => { for (let i = i0; i < i0 + n; i++) setI(list.mesh, i, [0, -50, 0], 0, [0.001, 0.001, 0.001]); list.mesh.instanceMatrix.needsUpdate = true; };
    if (b.tk) hide(tanks, b.tk); if (b.ac) hide(acs, b.ac); };
  const restoreRoof = (b) => { const put = (list, [i0, n], rot) => { for (let i = i0; i < i0 + n; i++) setI(list.mesh, i, list[i], rot ? list[i][3] : 0); list.mesh.instanceMatrix.needsUpdate = true; };
    if (b.tk) put(tanks, b.tk, false); if (b.ac) put(acs, b.ac, true); };
  const add = ({n, h, vip}) => {
    n = (n || '').trim(); h = (h || '').trim(); if (h && !h.startsWith('@')) h = '@' + h;
    if (!n) return {ok: false, why: 'empty'};
    const dup = homes.find((r) => norm2(r.n) === norm2(n) && (!h || !r.h || norm2(r.h) === norm2(h)));
    if (dup) { pick(dup); goHomeLater(); return {ok: false, why: 'dup', n: dup.n}; }
    const vips = vipB(), normal = spareB().filter((b) => !vips.includes(b));
    const b = vip ? vips[0] ?? normal[0] : normal[0];
    if (!b) { banner('🏘️ <b>الحي امتلى!</b><br><small>انتظروا افتتاح الحي الجديد 🚇</small>', 8000); sfx('bell/achievement-bell', 0.5); return {ok: false, why: 'full'}; }
    const r = {n, h, vip: !!vip, x: b.x, z: b.z};
    liveData.houses.push(r); liveB.push(b); clearRoof(b);
    const plate = roofPlate(r, b), home = {n, h, vip: r.vip, b, kind: 'بيت'};
    homes.push(home); everyone.push(home); added.push({r, plate, home, b});
    dayLine(); feed(); showFree();
    pick(home); goHomeLater();
    setTimeout(() => { confetti(); banner(`${r.vip ? '🎁 ' : '🎉 '}أهلًا <b>${n}</b>!<br><small>${r.vip ? 'بيتك المميز صار جاهز ⭐' : 'بيتك صار جاهز في مدينة شرحوت 🏠'}</small>`); sfx(r.vip ? 'magic/fairy-glitter' : 'bell/achievement-bell', 0.55); }, 1500);
    sfx('whoosh/air-woosh', 0.4);
    const f = free(); return {ok: true, house: r, free: f};
  };
  const undo = () => {
    const last = added.pop(); if (!last) return {ok: false, why: 'none'};
    city.remove(last.plate); last.plate.geometry.dispose(); last.plate.material.map.dispose(); last.plate.material.dispose();
    for (const arr of [liveData.houses, homes, everyone]) { const i = arr.indexOf(arr === liveData.houses ? last.r : last.home); if (i >= 0) arr.splice(i, 1); }
    const bi = liveB.indexOf(last.b); if (bi >= 0) liveB.splice(bi, 1); restoreRoof(last.b);
    dayLine(); feed(); showFree(); if (picked === last.home) { picked = null; ring.visible = false; tag.style.display = 'none'; }
    return {ok: true, removed: last.r};
  };
  // شرحوت's voice for the ready lines (sharhoot/live/voice/NN.mp3); the background dips while he talks
  let voiceA = null;
  const speak = (v) => { if (!soundOn || !v) return false; if (voiceA) voiceA.pause(); voiceA = new Audio('/voice/' + v + '.mp3'); voiceA.volume = 1;
    bgA.volume = bgVol * 0.35; voiceA.onended = voiceA.onerror = () => { bgA.volume = bgVol; }; voiceA.play().catch(() => { bgA.volume = bgVol; }); return true; };
  const say = (text) => { const b = $('liveSay'); clearTimeout(sayT); if (!text) { b.classList.remove('show'); return; } $('liveSayT').textContent = text; b.classList.add('show'); sayT = setTimeout(() => b.classList.remove('show'), Math.max(4000, text.length * 160)); };
  const go = (q) => { const v = norm2(q); const r = everyone.find((x) => norm2(x.n + x.h) === v) ?? everyone.find((x) => norm2(x.n + x.h).includes(v)); if (r) { pick(r); goHomeLater(10000); } return {ok: !!r, n: r?.n}; };
  const tour = () => { clearTimeout(backT); picked = null; ring.visible = false; tag.style.display = 'none'; flyTo(HOME.pos.clone(), HOME.tgt.clone()); setTimeout(() => { controls.autoRotate = true; }, 1900); return {ok: true}; };
  const night = (on) => { const btn = $('nightBtn'); const isNight = btn.textContent.includes('☀'); if (on === undefined || on !== isNight) btn.click(); setTimeout(bgPlay, 50); return {ok: true}; };
  feed(); showFree();
  if (AUTO) setTimeout(() => startBtn.onclick(), 300);
  // link to the control page (server-sent events in, results posted back)
  const send = (body) => fetch('/live/ack', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}).catch(() => {});
  const status = () => ({sound: soundOn, bg: bgOn, houses: homes.length, free: free(), last: homes.slice(-6).reverse().map((r) => ({n: r.n, h: r.h, vip: r.vip}))});
  const connect = () => {
    const es = new EventSource('/live/events?role=stage');
    es.onopen = () => { $('liveDot').className = 'on'; send({id: 'hello', res: status()}); };
    es.onerror = () => { $('liveDot').className = ''; };
    es.onmessage = (e) => { const c = JSON.parse(e.data); let res;
      try { res = c.type === 'add' ? add(c) : c.type === 'undo' ? undo() : c.type === 'say' ? (say(c.text), {ok: true, voice: c.voice ? speak(c.voice) : undefined}) : c.type === 'go' ? go(c.q) : c.type === 'tour' ? tour() : c.type === 'night' ? night(c.on) : c.type === 'sfx' ? (sfx(c.f, c.v ?? 0.6), {ok: soundOn, why: soundOn ? undefined : 'muted'}) : c.type === 'bg' ? bg(c.on, c.v) : {ok: true}; }
      catch (err) { res = {ok: false, why: String(err)}; }
      send({id: c.id, type: c.type, res, state: status()}); };
  };
  connect();
}
