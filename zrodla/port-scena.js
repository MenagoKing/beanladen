// Wygląd mapy PORT (1v1): terminal kontenerowy nad turkusową zatoką o zachodzie słońca.
// Miękkie low poly: obłe krawędzie i malowana tekstura (gladkie.js), falista blacha z prawdziwej geometrii; układ i kolizje z zrodla/port-data.js – grafika siedzi
// w tych samych bryłach. Strona B to strona A obrócona o 180° (nie odbita), więc napisy są czytelne po obu stronach; strony różnią się
// tylko kolorami i szyldami (A: pomarańcz i DOCK BURGER, B: błękit i HARBOR COFFEE).
// Siatki z userData.deco (drobiazgi, wszystko poza polem gry) nie biorą udziału w trafieniach.
// Niebo, morze, światło, statki, mewy, ruch na ulicy i kołyszący się ładunek suwnicy: themePort w zrodla/klimaty.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { szablon, gwiazdka, zacieki, brud, rdza, odprysk, plakat, strzep, pekniecie, olej, PLAKATY } from './nadruki.js';
import { sciana, pnacze, lina, zwoj, opona, kolo, siec, plandeka, pas, proporce } from './ozdoby.js';
import { KitG as Kit, lisciaste, gladkie, ziemia, farbaNaZiemi, wygladz, zTypem, DREWNO, BETON, TKANINA, deska, beczka, worek, zapora, kolo2, trawa, liscie, korona, wolneOd } from './gladkie.js';
import { M4, V3, between, rng, mats } from './klimaty.js';
import { HX, HZ, CW, CH, CL, WALL, CONT, BAR, BRIDGE, STAIRS, TRUCK, COURT, PROPS, AC, TABLE, STOOLS, LADDERS, MAP } from './port-data.js';

const PI = Math.PI, H2 = PI / 2;
const RY = new THREE.Matrix4().makeRotationY(PI);
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const _k = new THREE.Color();
const shade = (c, f) => '#' + _k.set(c).multiplyScalar(f).getHexString();   // jaśniej / ciemniej (f)

// ---------------- kolory ----------------
const ORANGE = '#e8743a', BLUE = '#4668b4', CREAM = '#e3d6ba', GREY = '#7b8090', TEAL = '#2f9a9c', RED = '#cf4b36', YELLOW = '#efb02f', NAVY = '#3a4468';
const FRAME = '#454d5e', DARK = '#2c313c', STEEL = '#8d96a5', WHITE = '#f3efe6';
const WOOD = ['#d59a55', '#c98a47', '#deaa66', '#bf7f40'], WOOD_D = '#96602f';
const LEAF = ['#5aa83c', '#6dbb45', '#4a9436', '#86cc52', '#3f8433'];
const SLAB = ['#a49a98', '#ada29d', '#9c9394', '#a79e9f', '#b2a69e', '#979094'];
// barwy stron: [kontener 1, kontener 2, kabina ciężarówki, boisko, pole trumny, taboret]
const PAL = {
  1: { main: ORANGE, alt: BLUE, cab: '#f08a34', court: '#c9503f', key: '#3f5fa8', stripe: '#e0503c', bar: RED },
  [-1]: { main: BLUE, alt: ORANGE, cab: '#3f86c9', court: '#3f6fb0', key: '#d9693c', stripe: '#2f9ab0', bar: TEAL },
};

// ---------------- atlas naklejek (brud, rdza, plakaty, szyldy, znaki) – jedna tekstura dla całej mapy ----------------
// Napisów jest celowo mało: „CARGO” z szablonu na kilku kontenerach, szyldy barów i sklepów. Blachę ożywiają zużycie i plakaty z rysunkami (nadruki.js) oraz pnącza, liny i sprzęt portowy (ozdoby.js).
const CELLS = {};
let ATLAS = null;
const F = (px, w = 900) => `${w} ${px}px Impact, "Arial Black", "Barlow Condensed", sans-serif`;
function atlas() {
  if (ATLAS) return ATLAS;
  const W = 2048, cv = document.createElement('canvas'); cv.width = cv.height = W; const g = cv.getContext('2d');
  let cx = 0, cy = 0, row = 0;
  const cell = (name, w, h, draw) => {
    if (cx + w > W) { cx = 0; cy += row + 4; row = 0; }
    if (cy + h > W) console.warn('Port: atlas naklejek pełny –', name);
    g.save(); g.beginPath(); g.rect(cx, cy, w, h); g.clip(); g.translate(cx, cy); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h); g.restore();
    CELLS[name] = [(cx + 1) / W, 1 - (cy + h - 1) / W, (cx + w - 1) / W, 1 - (cy + 1) / W, h / w]; cx += w + 4; row = Math.max(row, h);
  };
  const fit = (x, s, cx0, y, px, max, w = 900) => { x.font = F(px, w); const k = Math.min(1, max / x.measureText(s).width); x.save(); x.translate(cx0, y); x.scale(k, 1); x.fillText(s, 0, 0); x.restore(); };
  // --- zużycie blachy (szerokość całej ściany kontenera), wycinki K na węższe ściany ---
  const kadr = (name, z, q) => { const [u0, v0, u1, v1, asp] = CELLS[z]; CELLS[name] = [u0, v0, u0 + (u1 - u0) * q, v1, asp / q]; };
  for (const [n, k] of [['zacA', 1], ['zacB', 2]]) { cell(n, 1020, 210, (x, w, h) => zacieki(x, w, h, k)); kadr(n + 'K', n, 0.4); }
  for (const [n, k] of [['brudA', 2], ['brudB', 5]]) { cell(n, 1020, 120, (x, w, h) => brud(x, w, h, k)); kadr(n + 'K', n, 0.4); }
  for (const k of [1, 2, 3]) cell('rdza' + k, 256, 256, (x, w, h) => rdza(x, w, h, k)); for (const k of [1, 2]) cell('rysy' + k, 300, 180, (x, w, h) => odprysk(x, w, h, k)); cell('strzep', 210, 220, strzep);
  PLAKATY.forEach((n, i) => cell('p_' + n, 210, 290, (x, w, h) => plakat(x, w, h, n, i + 1)));
  const napis = (name, txt, w, h, px, col) => cell(name, w, h, (x) => { x.globalAlpha = 0.95; szablon(x, txt, w / 2, h / 2, px, w - 12, col, 1); });
  napis('cargo', 'CARGO', 540, 150, 140, '#fff3e2'); napis('cold', 'COLD 77', 540, 120, 110, '#eef6f4');
  // --- szyldy ---
  const sign = (name, txt, bg, col, w = 512, h = 112, px = 84) => cell(name, w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = col; fit(x, txt, w / 2, h * 0.54, px, w - 44); x.strokeStyle = col; x.lineWidth = 5; x.strokeRect(9, 9, w - 18, h - 18); });
  const blacha = (name, txt, bg, col) => cell(name, 540, 104, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); szablon(x, txt, w / 2, h / 2, 74, w - 50, col); });
  blacha('burger', 'BURGER', '#c93a2c', '#ffe9c4'); blacha('coffee', 'COFFEE', '#17646a', '#fff0d4');
  sign('hotel', 'HOTEL', '#e9dcc3', '#7a4a34', 384); sign('barber', 'BARBER SHOP', '#3a2b25', '#f6ead2'); sign('market', 'SUPERMARKET', '#e2493a', '#ffffff');
  sign('police', 'POLICE', '#2f7fd0', '#ffffff', 384); sign('bank', 'BANK', '#f3efe6', '#b98a24', 300); sign('burgers', 'BURGERS', '#d9402f', '#fff3dc', 420); sign('office', 'OFFICE', '#2c313c', '#d8dde6', 340);
  // tablica z menu: kreda, same kreski i rysunek
  for (const [n, c] of [['menuA', '#ffb347'], ['menuB', '#7fe0d6']]) cell(n, 200, 236, (x, w, h) => { x.fillStyle = '#26292f'; x.fillRect(0, 0, w, h); x.strokeStyle = '#a8753f'; x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14); gwiazdka(x, w / 2, 54, 26, c); x.fillStyle = '#e9e4d8'; for (let i = 0; i < 4; i++) { x.fillRect(30, 98 + i * 30, 80 + ((i * 29) % 36), 7); x.fillRect(w - 52, 98 + i * 30, 22, 7); } });
  // --- znaki ---
  cell('hazard', 128, 128, (x, w) => { x.fillStyle = '#f4b62b'; x.fillRect(0, 0, w, w); x.fillStyle = '#23262e'; for (const o of [-w, -w / 2, 0, w / 2, w]) { x.beginPath(); x.moveTo(o, w); x.lineTo(o + w / 4, w); x.lineTo(o + w * 1.25, 0); x.lineTo(o + w, 0); x.fill(); } });
  cell('warn', 128, 128, (x, w) => { x.lineJoin = 'round'; x.strokeStyle = '#23262e'; x.fillStyle = '#f4b62b'; x.lineWidth = 12; x.beginPath(); x.moveTo(w / 2, 14); x.lineTo(w - 12, w - 18); x.lineTo(12, w - 18); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#23262e'; x.fillRect(w / 2 - 6, 44, 12, 36); x.beginPath(); x.arc(w / 2, 94, 7, 0, PI * 2); x.fill(); });
  cell('two', 128, 128, (x, w) => { x.fillStyle = '#f6f3ea'; x.strokeStyle = '#2c313c'; x.lineWidth = 9; x.beginPath(); x.arc(w / 2, w / 2, 54, 0, PI * 2); x.fill(); x.stroke(); szablon(x, '2', w / 2, w / 2, 62, 80, '#2c313c'); });
  cell('code', 260, 48, (x, w, h) => szablon(x, 'CRGU 240771', w / 2, h / 2, 34, w - 8, '#f6efe2'));
  for (const k of [1, 2, 3]) { cell('pek' + k, 256, 256, (x, w, h) => pekniecie(x, w, h, k)); cell('plama' + k, 160, 160, (x, w, h) => olej(x, w, h, k)); }
  cell('strzalki', 160, 100, (x) => { x.fillStyle = '#6b3d1c'; x.globalAlpha = 0.85; for (const k of [44, 116]) { x.beginPath(); x.moveTo(k, 8); x.lineTo(k + 32, 44); x.lineTo(k + 11, 44); x.lineTo(k + 11, 84); x.lineTo(k - 11, 84); x.lineTo(k - 11, 44); x.lineTo(k - 32, 44); x.fill(); } });
  for (const s of ['A', 'B', '07']) cell('st' + s, 170, 170, (x, w) => { x.globalAlpha = 0.9; szablon(x, s, w / 2, w / 2, 150, w - 14, '#f4c03a', 1); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  ATLAS = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.8, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -16 });
  return ATLAS;
}

// ---------------- geometria ----------------
// prostopadłościan z fazowanymi krawędziami (miękki, „zabawkowy” kształt, 44 trójkąty)
const CHC = new Map();
function chamfer(w, h, d, b = 0.05) {
  const key = [w, h, d, b].map((v) => v.toFixed(3)).join(); if (CHC.has(key)) return CHC.get(key);
  const X = w / 2, Y = h / 2, Z = d / 2; b = Math.min(b, X * 0.8, Y * 0.8, Z * 0.8);
  const P = (sx, sy, sz, a) => V3(sx * (a === 0 ? X : X - b), sy * (a === 1 ? Y : Y - b), sz * (a === 2 ? Z : Z - b)), out = [];
  const tri = (p, q, r) => { const n = q.clone().sub(p).cross(r.clone().sub(p)); if (n.dot(p.clone().add(q).add(r)) < 0) out.push(p, r, q); else out.push(p, q, r); };
  const quad = (p, q, r, s) => { tri(p, q, r); tri(p, r, s); };
  for (const s of [-1, 1]) {
    quad(P(s, -1, -1, 0), P(s, 1, -1, 0), P(s, 1, 1, 0), P(s, -1, 1, 0)); quad(P(-1, s, -1, 1), P(1, s, -1, 1), P(1, s, 1, 1), P(-1, s, 1, 1)); quad(P(-1, -1, s, 2), P(1, -1, s, 2), P(1, 1, s, 2), P(-1, 1, s, 2));
    for (const t of [-1, 1]) { quad(P(s, t, -1, 0), P(s, t, 1, 0), P(s, t, 1, 1), P(s, t, -1, 1)); quad(P(s, -1, t, 0), P(s, 1, t, 0), P(s, 1, t, 2), P(s, -1, t, 2)); quad(P(-1, s, t, 1), P(1, s, t, 1), P(1, s, t, 2), P(-1, s, t, 2)); for (const u of [-1, 1]) tri(P(s, t, u, 0), P(s, t, u, 1), P(s, t, u, 2)); }
  }
  const g = new THREE.BufferGeometry().setFromPoints(out), f = new Float32Array(out.length).fill(1);
  for (let i = 0; i < out.length; i += 3) for (const [a, m] of [['x', X], ['y', Y], ['z', Z]]) if ([0, 1, 2].every((k) => Math.abs(Math.abs(out[i + k][a]) - m) < 1e-6 && out[i + k][a] * out[i][a] > 0)) f.fill(0, i, i + 3);
  g.setAttribute('faza', new THREE.BufferAttribute(f, 1)); CHC.set(key, wygladz(g)); return g;
}
// falista blacha w płaszczyźnie XY (przód +Z, grzbiety na z = 0, wgłębienia na −depth): [grzbiety, wgłębienia ze skosami]
const COC = new Map();
function corrugated(len, h, pitch = 0.36, depth = 0.055) {
  const key = [len, h, pitch, depth].map((v) => v.toFixed(3)).join(); if (COC.has(key)) return COC.get(key);
  const n = Math.max(1, Math.round(len / pitch)), p = len / n, A = [], B = [];
  const q = (L, x0, z0, x1, z1) => { L.push(V3(x0, 0, z0), V3(x1, 0, z1), V3(x1, h, z1), V3(x0, 0, z0), V3(x1, h, z1), V3(x0, h, z0)); };
  for (let i = 0; i < n; i++) { const x = -len / 2 + i * p; q(A, x, 0, x + p * 0.42, 0); q(B, x + p * 0.42, 0, x + p * 0.54, -depth); q(B, x + p * 0.54, -depth, x + p * 0.88, -depth); q(B, x + p * 0.88, -depth, x + p, 0); }
  const r = [new THREE.BufferGeometry().setFromPoints(A), new THREE.BufferGeometry().setFromPoints(B)]; COC.set(key, r); return r;
}
const YAW = { 'z+': 0, 'z-': PI, 'x+': H2, 'x-': -H2 };

// ---------------- strona mapy: wszystko, co dodaje, przechodzi przez obrót strony ----------------
const K = { H: null, D: null, R: null, F: null, L: null, LF: null };                            // H: trafiane przez kule, D: ozdoby z cieniem, R: ozdoby bez cienia, F: tło poza polem gry (bez rzucania cienia – mapa cieni sięga tylko 22 m od gracza)
let DEC = [], FAR = false;                                                    // FAR: ozdoby idą do tła F
class Side {
  constructor(s) { this.s = s; this.T = s > 0 ? new THREE.Matrix4() : RY; this.P = PAL[s]; }
  m(...a) { return this.T.clone().multiply(M4(...a)); }
  // blisko gracza każda grubsza bryła ma sfazowane krawędzie; cienkie listwy, światła i tło zostają zwykłymi pudełkami
  box(k, w, h, d, c, m, kind) { const q = Math.min(w, h, d); K[FAR ? 'F' : k].add(!FAR && k !== 'R' && !kind && q > 0.045 ? chamfer(w, h, d, Math.min(0.03, q * 0.22)) : new THREE.BoxGeometry(w, h, d), c, this.T.clone().multiply(m), kind); }
  cham(k, w, h, d, c, m, b) { K[FAR ? 'F' : k].add(FAR && b <= 0.04 ? new THREE.BoxGeometry(w, h, d) : chamfer(w, h, d, b), c, this.T.clone().multiply(m)); }
  add(k, g, c, m, kind) { K[FAR ? 'F' : k].add(g, c, this.T.clone().multiply(m), kind); }
  lisc(g, c, m) { K[FAR ? 'LF' : 'L'].add(g, c, this.T.clone().multiply(m)); }   // liście: osobna siatka z wyciętym kształtem
  rod(k, a, b, r, c, seg = 5, r1 = r) { const [m, l] = between(a, b); this.add(k, new THREE.CylinderGeometry(r1, r, l, seg, 1), c, m); }
  // bryła po rogach (jak kolizja)
  span(k, x0, y0, z0, x1, y1, z1, c, b) { const m = M4((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b ? this.cham(k, x1 - x0, y1 - y0, z1 - z0, c, m, b) : this.box(k, x1 - x0, y1 - y0, z1 - z0, c, m); }
  // falista ściana: a..b wzdłuż osi, y0..y1, face: kierunek na zewnątrz, at: położenie płaszczyzny
  wall(k, a, b, y0, y1, face, at, c, pitch, L = null) {
    const [g0, g1] = corrugated(b - a, y1 - y0, pitch), mid = (a + b) / 2, m = face[0] === 'z' ? M4(mid, y0, at, 0, YAW[face]) : M4(at, y0, mid, 0, YAW[face]), n = L ? L.clone().multiply(m) : m;
    this.add(k, g0, c, n); this.add(k, g1, shade(c, 0.8), n);
  }
  decal(name, w, h, m) {                                                       // płaska naklejka
    const g = new THREE.PlaneGeometry(w, h).toNonIndexed(), uv = g.attributes.uv, [u0, v0, u1, v1] = CELLS[name];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(uv.count * 3).fill(1), 3)); g.applyMatrix4(this.T.clone().multiply(m)); DEC.push(g);
  }
  // farba na ścianie z S.wall (te same a, b, face, at, pitch, L): idzie po grzbietach i wgłębieniach blachy; u: przesunięcie w prawo od środka ściany, y: wysokość środka
  // wew = true: ta sama blacha od środka (prawo i lewo liczone od strony patrzącego); kos: przechył krzywo przyklejonego plakatu
  mural(name, w, u, y, a, b, face, at, pitch = 0.36, L = null, wew = false, kos = 0) {
    let [u0, v0, u1, v1, asp] = CELLS[name]; if (wew) { u = -u; [u0, u1] = [u1, u0]; } const h = w * asp, len = b - a, n = Math.max(1, Math.round(len / pitch)), p = len / n, x0 = Math.max(-len / 2, u - w / 2), x1 = Math.min(len / 2, u + w / 2), D = 0.055, P = [], U = [], K2 = [];
    for (let i = 0; i < n; i++) for (const [q0, z0, q1, z1] of [[0, 0, 0.42, 0], [0.42, 0, 0.54, -D], [0.54, -D, 0.88, -D], [0.88, -D, 1, 0]]) {
      const xa = -len / 2 + (i + q0) * p, xb = -len / 2 + (i + q1) * p, s = Math.max(xa, x0), e = Math.min(xb, x1); if (e - s < 1e-4) continue;
      const Z = (x) => z0 + ((z1 - z0) * (x - xa)) / (xb - xa) + (wew ? -0.004 : 0.004), tx = (x) => u0 + ((u1 - u0) * (x - (u - w / 2))) / w, k = (q0 === 0) !== wew ? 1 : 0.84;
      for (const [x, t] of wew ? [[e, 0], [s, 0], [s, 1], [e, 0], [s, 1], [e, 1]] : [[s, 0], [e, 0], [e, 1], [s, 0], [e, 1], [s, 1]]) { P.push(x, y - h / 2 + t * h + (x - u) * kos, Z(x)); U.push(tx(x), t ? v1 : v0); K2.push(k, k, k); }
    }
    const g = new THREE.BufferGeometry(), mid = (a + b) / 2, m = face[0] === 'z' ? M4(mid, 0, at, 0, YAW[face]) : M4(at, 0, mid, 0, YAW[face]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K2, 3));
    g.applyMatrix4(this.T.clone().multiply(L ? L.clone().multiply(m) : m)); DEC.push(g);
  }
}

// ---------------- kontener: rama z narożnikami, falista blacha, drzwi z ryglami, dach ----------------
// lokalnie: długość wzdłuż X, środek w (0, 0) na wysokości y; drzwi na końcu +X
function container(S, k, x, y, z, yaw, col, o = {}) {
  const L = o.len || CL, W = CW, H = CH, fr = o.frame || FRAME, M = (...a) => M4(x, y, z, 0, yaw).multiply(M4(...a)), LM = M4(x, y, z, 0, yaw), pitch = o.pitch || 0.36, far = !!o.far, dt = o.detail !== false;
  if (far) {                                                                  // daleki stos: bryła, falisty front i rama z przodu
    const f = o.only || 1, face = f > 0 ? 'z+' : 'z-', zz = f * (W / 2 - 0.07); S.box(k, L - 0.16, H - 0.06, W - 0.2, shade(col, 0.95), M(0, H / 2, -f * 0.03)); S.wall(k, -L / 2 + 0.17, L / 2 - 0.17, 0.18, H - 0.14, face, f * (W / 2 - 0.03), col, 0.75, LM);
    for (const sx of [-1, 1]) S.box(k, 0.18, H, 0.18, fr, M(sx * (L / 2 - 0.09), H / 2, zz)); for (const y0 of [0.1, H - 0.08]) S.box(k, L - 0.3, 0.18, 0.14, fr, M(0, y0, zz)); return;
  }
  const B = (w, h, d, c, m) => S.cham(k, w, h, d, c, m, 0.035), only = o.only || 0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(0.18, H, 0.18, fr, M(sx * (L / 2 - 0.09), H / 2, sz * (W / 2 - 0.09)));
  for (const sz of [-1, 1]) { B(L - 0.3, 0.16, 0.14, fr, M(0, H - 0.08, sz * (W / 2 - 0.07))); B(L - 0.3, 0.2, 0.14, fr, M(0, 0.1, sz * (W / 2 - 0.07))); }
  if (!o.open) for (const sx of [-1, 1]) { B(0.14, 0.16, W - 0.3, fr, M(sx * (L / 2 - 0.07), H - 0.08, 0)); B(0.14, 0.2, W - 0.3, fr, M(sx * (L / 2 - 0.07), 0.1, 0)); }
  else for (const sx of [-1, 1]) B(0.14, 0.14, W - 0.3, fr, M(sx * (L / 2 - 0.07), H - 0.07, 0));
  for (const f of [1, -1]) if (!only || only === f) S.wall(k, -L / 2 + 0.17, L / 2 - 0.17, 0.18, H - 0.14, f > 0 ? 'z+' : 'z-', f * (W / 2 - 0.035), col, pitch, LM); else S.box(k, L - 0.3, H - 0.3, 0.05, shade(col, 0.9), M(0, H / 2, f * (W / 2 - 0.06)));
  // dach: płaska blacha z przetłoczeniami
  S.box(k, L - 0.2, 0.05, W - 0.2, shade(col, 0.94), M(0, H - 0.035, 0));
  for (let i = -2; i <= 2; i++) S.box('R', 0.32, 0.03, W - 0.4, shade(col, 1.06), M(i * L * 0.17, H, 0));
  if (!o.open) {
    S.wall(k, -W / 2 + 0.17, W / 2 - 0.17, 0.18, H - 0.14, 'x-', -L / 2 + 0.035, col, pitch, LM);
    S.box(k, 0.05, H - 0.34, W - 0.34, DARK, M(L / 2 - 0.09, H / 2 + 0.02, 0));
    for (const s of [-1, 1]) {                                                // skrzydła drzwi
      const zc = s * (W / 4 - 0.045); B(0.07, H - 0.36, W / 2 - 0.2, shade(col, 0.96), M(L / 2 - 0.05, H / 2 + 0.02, zc));
      if (!dt) continue;
      for (const yy of [0.62, 1.32, 2.0]) S.box('R', 0.02, 0.5, W / 2 - 0.42, shade(col, 0.84), M(L / 2 - 0.008, yy, zc));
      for (const dz of [0.14, 0.4]) { S.rod('D', V3(0, 0, 0).applyMatrix4(M(L / 2 + 0.02, 0.2, s * dz)), V3(0, 0, 0).applyMatrix4(M(L / 2 + 0.02, H - 0.2, s * dz)), 0.022, STEEL, 5); S.box('D', 0.05, 0.05, 0.24, STEEL, M(L / 2 + 0.035, 1.05, s * (dz + 0.08))); }
    }
  } else for (const sx of [-1, 1]) for (const s of [-1, 1]) {        // otwarte drzwi, złożone na boki
    S.cham('D', 1.14, H - 0.36, 0.05, shade(col, 0.96), M(sx * (L / 2 - 0.62), H / 2, s * (W / 2 + 0.045), 0, -sx * s * 0.03), 0.02);
    for (const dx of [0.2, 0.75]) S.box('D', 0.045, H - 0.4, 0.045, STEEL, M(sx * (L / 2 - 0.2 - dx), H / 2, s * (W / 2 + 0.09)));
  }
  if (dt) for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const yy of [0.09, H - 0.09]) S.cham(k, 0.22, 0.18, 0.22, DARK, M(sx * (L / 2 - 0.1), yy, sz * (W / 2 - 0.1)), 0.03);
  // naklejki: pasy ostrzegawcze na narożnikach, numer; farba na bokach (art)
  for (const s of only ? [only] : [1, -1]) {
    const zz = s * (W / 2 + 0.004), ry = s > 0 ? 0 : PI;
    for (const sx of [-1, 1]) S.decal('hazard', 0.15, 0.34, M(sx * (L / 2 - 0.09), H - 0.42, zz, 0, ry));
    const lz = s * (W / 2 - 0.03);
    if (o.code === s) S.decal('code', 0.95, 0.175, M(s * (L / 2 - 0.85), H - 0.38, lz, 0, ry));
  }
  for (const [name, w, u, yy, s, wew] of o.art || []) S.mural(name, w, u, yy, -L / 2 + 0.17, L / 2 - 0.17, s > 0 ? 'z+' : 'z-', s * (W / 2 - 0.035), pitch, LM, wew);   // [co, szerokość, w prawo od środka, wysokość, ściana ±1, od środka?]
  // zużycie: zacieki spod górnej ramy, błoto przy ziemi, rdza i rysy – układ zależy od miejsca, więc każdy kontener jest inny
  const a = L / 2 - 0.17, e = W / 2 - 0.17, hh = (i) => hash(x * 1.3 + i * 7.7, z * 2.1 + y * 3.3), szer = 2 * a;
  for (const s of only ? [only] : [1, -1]) {
    const f = s > 0 ? 'z+' : 'z-', at = s * (W / 2 - 0.035), n = (i) => hh(i + (s > 0 ? 0 : 20)), M1 = (nazwa, w, u, yy) => S.mural(nazwa, w, u, yy, -a, a, f, at, pitch, LM);
    M1(n(1) < 0.5 ? 'zacA' : 'zacB', szer, 0, H - 0.14 - (szer * CELLS.zacA[4]) / 2); if (y < 0.1) M1(n(2) < 0.5 ? 'brudA' : 'brudB', szer, 0, 0.17 + (szer * CELLS.brudA[4]) / 2);
    const w = 0.55 + n(3) * 0.6, u = (n(4) < 0.5 ? -1 : 1) * (1.2 + n(5) * 1.2); M1('rdza' + (1 + Math.floor(n(6) * 3)), w, u, n(7) < 0.5 ? H - 0.24 - w * 0.3 : 0.62 + w * 0.2); if (!o.art?.length && n(8) < 0.6) M1(n(8) < 0.3 ? 'rysy1' : 'rysy2', 1.1, -u * 0.6, 0.55 + n(9) * 0.5);
  }
  if (!o.open && dt) { S.mural(hh(10) < 0.5 ? 'zacAK' : 'zacBK', 2 * e, 0, H - 0.14 - 2 * e * CELLS.zacAK[4] / 2, -e, e, 'x-', -L / 2 + 0.035, pitch, LM); if (y < 0.1) S.mural('brudAK', 2 * e, 0, 0.17 + e * CELLS.brudAK[4], -e, e, 'x-', -L / 2 + 0.035, pitch, LM); }
}
const scianaK = (S, c, face, l = 0) => {                                       // c: obrys z CONT, l: który w stosie
  const wzdluz = face[0] === 'z', p = wzdluz ? 'x' : 'z', q = wzdluz ? 'z' : 'x', at = face[1] === '+' ? c[q + 1] - 0.035 : c[q + 0] + 0.035, a = c[p + 0] + 0.17, b = c[p + 1] - 0.17, y0 = l * CH;
  return { sc: sciana(face, at, (a + b) / 2, y0), plakaty: (L, wew) => { for (const [n, w, u, y, kos = 0] of L) S.mural(n === 'strzep' ? n : 'p_' + n, w, u, y0 + y, a, b, face, at, 0.36, null, wew, kos); } };
};
// zacieki i rdza na blasze: wąskie pionowe smugi od górnej ramy (osobne, płaskie, bez cienia)
function streaks(S, x0, x1, y1, face, at, rand, n = 6) {
  for (let i = 0; i < n; i++) { const a = x0 + rand() * (x1 - x0), l = 0.12 + rand() * 0.42, w = 0.018 + rand() * 0.03, m = face[0] === 'z' ? M4(a, y1 - l / 2, at, 0, YAW[face]) : M4(at, y1 - l / 2, a, 0, YAW[face]); S.add('R', new THREE.PlaneGeometry(w, l), pick(rand, ['#7d5648', '#6d5a5c', '#8a6552']), m); }
}

// ---------------- rośliny: pnącza na kontenerach i kępy przy ziemi ----------------
function ivy(S, x, y, z, rand, { n = 7, sx = 0.5, sz = 0.3, hang = 0, dx = 0, dz = 0, size = 0.2, brzeg = 0 } = {}) {   // brzeg: odległość kępy od krawędzi, za którą zwisają pędy
  zTypem(TKANINA, () => {
    for (let i = 0; i < n; i++) {                                             // kępa: ciemny środek i liście dookoła
      const r = size * (0.85 + rand() * 0.75), m = M4(x + (rand() - 0.5) * 2 * sx, y + r * 0.3, z + (rand() - 0.5) * 2 * sz, 0, rand() * 6, 0, 1, 0.8, 1);
      S.add('D', korona(r * 0.72, rand, 0), '#35702c', m); S.lisc(liscie(rand, r, 15, 0.15 + r * 0.25), pick(rand, LEAF), m); S.lisc(liscie(rand, r * 0.94, 8, 0.14 + r * 0.2), pick(rand, LEAF), m);
    }
    for (let i = 0; i < hang; i++) {                                          // zwisające pędy z listkami
      const hx = dx ? x : x + (rand() - 0.5) * 2 * sx, hz = dx ? z + (rand() - 0.5) * 2 * sz : z, l = 0.5 + rand() * 1.1;
      for (let t = 0; t < l; t += 0.16) { const q = [liscie(rand, 0.07, 3, 0.13), pick(rand, LEAF), M4(hx + dx * (0.07 + brzeg) + (dx ? 0 : (rand() - 0.5) * 0.1), y - t, hz + dz * (0.07 + brzeg) + (dx ? (rand() - 0.5) * 0.1 : 0), 0, rand() * 6)]; if (y - t > 0.06) S.lisc(...q); }
    }
  });
}
const naBoisku = (x, z, m = 0.3) => x > COURT.x0 - m && x < COURT.x1 + m && z > COURT.z0 - m && z < COURT.z1 + m;
function weeds(S, x, z, rand, n = 5) {
  const boisko = naBoisku(x, z);                                               // na boisku nic nie rośnie
  const T = CONT.find((c) => c.open), podloga = (c) => x > c.x0 - 0.35 && x < c.x1 + 0.35 && z > c.z0 - 0.35 && z < c.z1 + 0.35;   // ani przez podłogę tunelu i barów
  if (!boisko) zTypem(TKANINA, () => { for (const q of [0.6, 0.4]) { const g = trawa(rand, Math.round(n * 2.6 * q), 0.12 + n * 0.035, wolneOd(SOLIDS, x, 0, z)), c = pick(rand, LEAF); if (!podloga(T) && !podloga(BAR) && !podloga({ x0: -BAR.x1, x1: -BAR.x0, z0: BAR.z0, z1: BAR.z1 })) S.add('R', g, c, M4(x, 0, z)); } });
}

// ---------------- rekwizyty ----------------
function woodCrate(S, k, x, y, z, w, h, d, rand, mark = true, yaw = 0) {     // osobne deski w ramie z belek, skośny zastrzał, śruby
  const M = (...a) => M4(x, y, z, 0, yaw).multiply(M4(...a)), b = Math.min(0.13, h * 0.16), c = pick(rand, WOOD), e = shade(c, 1.1), ton = () => shade(c, 0.84 + rand() * 0.22), B = (q, hh, g, col, m) => S.cham(k, q, hh, g, col, m, 0.02);
  zTypem(DREWNO, () => {
    S.add(k, new THREE.BoxGeometry(w - 0.09, h - 0.06, d - 0.09), shade(WOOD_D, 0.6), M(0, h / 2, 0));
    for (const [len, gl, ry] of [[w, d, 0], [d, w, H2]]) for (const s of [0, PI]) {
      const n = Math.max(3, Math.round((len - 2 * b) / 0.23)), q = (len - 2 * b + 0.02) / n;
      for (let i = 0; i < n; i++) S.add('R', deska(q - 0.012, h - 2 * b + 0.03), ton(), M(0, 0, 0, 0, ry + s).multiply(M4(-len / 2 + b - 0.01 + (i + 0.5) * q, h / 2, gl / 2 - 0.03 - rand() * 0.006)));
    }
    for (const s of [-1, 1]) for (const yy of [b / 2, h - b / 2]) { B(w, b, b, e, M(0, yy, s * (d / 2 - b / 2))); B(b, b, d - 2 * b, e, M(s * (w / 2 - b / 2), yy, 0)); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(b, h - 2 * b, b, shade(c, 1.04), M(sx * (w / 2 - b / 2), h / 2, sz * (d / 2 - b / 2)));
    { const l = Math.hypot(w - 2 * b, h - 2 * b) - 0.05, a = Math.atan2(h - 2 * b, w - 2 * b); for (const s of [-1, 1]) S.cham(k, l, b * 0.95, 0.04, shade(c, 1.0), M(0, h / 2, s * (d / 2 - 0.026), 0, 0, s * a), 0.012); }
    const n = Math.max(3, Math.round((d - 2 * b) / 0.23)), q = (d - 2 * b + 0.02) / n; for (let i = 0; i < n; i++) S.add('R', deska(w - 2 * b + 0.02, q - 0.012), ton(), M(0, h - 0.018 - rand() * 0.005, -d / 2 + b - 0.01 + (i + 0.5) * q, -H2));
  });
  for (const s of [-1, 1]) for (const sx of [-1, 1]) for (const yy of [b / 2, h - b / 2]) S.add('R', new THREE.CircleGeometry(0.019, 7), '#6f7078', M(sx * (w / 2 - b / 2), yy, s * (d / 2 + 0.004), 0, s > 0 ? 0 : PI));
  if (mark) S.decal('strzalki', Math.min(0.5, w * 0.45), Math.min(0.5, w * 0.45) * 0.625, M(w * 0.16, h * 0.55, d / 2 + 0.002));
}
function metalCrate(S, x, y, z, w, h, d, col = '#6d7a99') {
  S.cham('H', w - 0.06, h - 0.04, d - 0.06, shade(col, 0.86), M4(x, y + h / 2, z), 0.05);
  for (const sy of [0.07, h - 0.07]) for (const s of [-1, 1]) { S.cham('H', w, 0.14, 0.12, col, M4(x, y + sy, z + s * (d / 2 - 0.06)), 0.042); S.cham('H', 0.12, 0.14, d - 0.2, col, M4(x + s * (w / 2 - 0.06), y + sy, z), 0.042); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.cham('H', 0.13, h, 0.13, shade(col, 1.12), M4(x + sx * (w / 2 - 0.065), y + h / 2, z + sz * (d / 2 - 0.065)), 0.042);
  const a = Math.atan2(h - 0.28, w - 0.26), l = Math.hypot(h - 0.28, w - 0.26), a2 = Math.atan2(h - 0.28, d - 0.26), l2 = Math.hypot(h - 0.28, d - 0.26);
  for (const s of [-1, 1]) { S.box('H', l, 0.09, 0.03, col, M4(x, y + h / 2, z + s * (d / 2 - 0.02), 0, 0, a)); S.box('H', 0.03, 0.09, l2, col, M4(x + s * (w / 2 - 0.02), y + h / 2, z, a2)); }
  S.box('R', w - 0.3, 0.02, d - 0.3, shade(col, 1.25), M4(x, y + h - 0.012, z)); S.decal('warn', 0.34, 0.34, M4(x + w * 0.22, y + h * 0.5, z - d / 2 - 0.01, 0, PI)); S.decal('warn', 0.34, 0.34, M4(x - w * 0.22, y + h * 0.5, z + d / 2 + 0.01));
}
function barrel(S, x, z, col, k = 'H', h = 1.05, r = 0.4, y = 0) {
  S.add(k, beczka(r, h), col, M4(x, y, z, 0, x * 3 + z));
  S.add('R', new THREE.CylinderGeometry(r * 0.957, r * 0.957, h * 0.17, 16, 1, true), col === WHITE ? '#d9d2c4' : WHITE, M4(x, y + h * 0.5, z, 0, x * 3 + z)); S.add('R', new THREE.CylinderGeometry(0.055, 0.06, 0.03, 10), '#8d96a5', M4(x + 0.17, y + h - 0.022, z + 0.1)); S.add('R', new THREE.CylinderGeometry(0.03, 0.034, 0.03, 8), '#8d96a5', M4(x - 0.2, y + h - 0.022, z - 0.08));
}
function pallet(S, k, w, d, m0, c = '#c98d4c') { zTypem(DREWNO, () => paleta(S, k, w, d, m0, c)); }
function paleta(S, k, w, d, m0, c) {                              // paleta: środek w (0, 0), wysokość 0,15
  for (let i = 0; i < 5; i++) S.box(k, w, 0.03, d / 5 - 0.05, shade(c, i % 2 ? 1 : 0.92), m0.clone().multiply(M4(0, 0.135, -d / 2 + ((i + 0.5) * d) / 5)));
  for (const s of [-1, 0, 1]) S.box(k, 0.12, 0.09, d - 0.04, shade(c, 0.82), m0.clone().multiply(M4(s * (w / 2 - 0.07), 0.075, 0)));
  for (const s of [-1, 0, 1]) S.box(k, w, 0.03, 0.13, shade(c, 0.9), m0.clone().multiply(M4(0, 0.015, s * (d / 2 - 0.08))));
}
function sacks(S, x, z, w, d, h, rand) {                                      // wypchane worki na palecie, żółte pasy i znaki
  pallet(S, 'H', w, d, M4(x, 0, z)); const lh = (h - 0.15) / 3, cw = w / 2, cd = d / 2, C = ['#d3d6d6', '#c8ccd0', '#dedfda', '#cfcfc8'];
  zTypem(TKANINA, () => {
    S.box('H', w - 0.3, h - 0.3, d - 0.3, '#9aa0a8', M4(x, h / 2, z));
    for (let l = 0; l < 3; l++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) S.add('H', worek(cw - 0.01, lh + 0.075, cd - 0.005, rand), pick(rand, C), M4(x + (i - 0.5) * (cw - 0.02), 0.15 + lh * (l + 0.5), z + (j - 0.5) * (cd - 0.01), 0, (rand() - 0.5) * 0.06));
    for (const sx of [-0.25, 0.27]) { for (const s of [-1, 1]) S.cham('D', 0.085, h - 0.06, 0.02, '#eab43a', M4(x + sx * w, h / 2 + 0.06, z + s * (d / 2 + 0.006)), 0.008); S.cham('D', 0.085, 0.02, d + 0.03, '#eab43a', M4(x + sx * w, h + 0.038, z), 0.008); }
  });
  S.decal('two', 0.32, 0.32, M4(x - w * 0.27, h * 0.68, z - d / 2 - 0.02, 0, PI)); S.decal('warn', 0.42, 0.42, M4(x + w * 0.2, h * 0.45, z - d / 2 - 0.02, 0, PI)); S.decal('warn', 0.42, 0.42, M4(x + w * 0.05, h * 0.5, z + d / 2 + 0.02));
}
function stool(S, x, z, col, k = 'H', m0 = null) {                            // metalowy taboret z zdjęcia: siedzisko i cztery skośne nogi
  const M = m0 || M4(x, 0, z); S.cham(k, 0.4, 0.07, 0.4, col, M.clone().multiply(M4(0, 0.685, 0)), 0.03); S.box(k, 0.36, 0.12, 0.36, shade(col, 0.9), M.clone().multiply(M4(0, 0.6, 0)));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.box(k, 0.085, 0.62, 0.085, col, M.clone().multiply(M4(sx * 0.19, 0.31, sz * 0.19, -sz * 0.07, 0, sx * 0.07)));
  for (const s of [-1, 1]) { S.box(k, 0.38, 0.03, 0.03, shade(col, 0.8), M.clone().multiply(M4(0, 0.24, s * 0.2))); S.box(k, 0.03, 0.03, 0.38, shade(col, 0.8), M.clone().multiply(M4(s * 0.2, 0.24, 0))); }
}
function acUnit(S, k, x, y, z, w, h, d, yaw = 0, low = false) {                            // klimatyzator z miasteczka low poly
  const M = (...a) => M4(x, y, z, 0, yaw).multiply(M4(...a)); S.cham(k, w, h - 0.06, d, '#f1ede4', M(0, h / 2 + 0.01, 0), 0.05); S.box(k, w * 0.9, 0.08, d * 0.9, STEEL, M(0, 0.04, 0)); if (low) { S.add('D', new THREE.CylinderGeometry(w * 0.3, w * 0.3, 0.05, 8), DARK, M(0, h, 0)); return; }
  for (const s of w > 1 ? [-0.25, 0.25] : [0]) { const r = Math.min(w * 0.21, d * 0.4); S.add('D', new THREE.CylinderGeometry(r, r, 0.05, 12), DARK, M(s * w, h, 0)); S.add('D', new THREE.CylinderGeometry(r * 0.3, r * 0.3, 0.07, 8), '#d8d3c8', M(s * w, h, 0)); for (let i = 0; i < 2; i++) S.box('D', r * 1.7, 0.03, 0.05, '#aab0ba', M(s * w, h + 0.025, 0, 0, i * H2 + 0.4)); }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) S.box('R', w * 0.7, 0.035, 0.012, '#b9bcc2', M(0, h * 0.3 + i * h * 0.13, s * (d / 2 + 0.003)));
}
function barrier(S, x, z, w, h, d) {                                          // betonowa zapora drogowa
  zTypem(BETON, () => S.add('H', zapora(w, h, d), '#d6cec4', M4(x, 0, z)));
  for (const s of [-1, 1]) for (const dx of [-0.75, 0, 0.75]) S.decal('hazard', 0.36, 0.26, M4(x + dx, h * 0.78, z + s * (d * 0.21 + 0.006), 0, s > 0 ? 0 : PI));
}

// ---------------- ciężarówka (pomarańczowa jak na zdjęciu; po stronie B błękitna) ----------------
function truck(S, rand) {
  const { x0, x1, z0, z1, h, cab, cabH } = TRUCK, cx = (x0 + x1) / 2, w = x1 - x0, zc = z1 - cab, c = S.P.cab;
  S.box('H', w - 0.3, 0.75, z1 - z0 - 0.25, '#2a2c33', M4(cx, 0.42, (z0 + z1) / 2));                                  // rama i spód (zasłania widok pod autem, jak kolizja)
  S.cham('H', w, h - 0.72, zc - z0 - 0.06, CREAM, M4(cx, 0.72 + (h - 0.72) / 2, (z0 + zc) / 2 - 0.02), 0.07);          // skrzynia
  for (const s of [-1, 1]) {
    const xx = cx + s * (w / 2 + 0.003), ry = s * H2; const lz = zc - z0 - 0.3, mz = (z0 + zc) / 2; if (s > 0) S.decal('cargo', 2.3, 0.64, M4(xx, 2.02, mz, 0, ry)); S.decal(s > 0 ? 'zacA' : 'zacB', lz, 1.05, M4(xx, h - 0.04 - 0.525, mz, 0, ry)); S.decal('brudA', lz, 0.5, M4(xx + s * 0.012, 1.0, mz, 0, ry));
    S.box('D', 0.02, 0.2, zc - z0 - 0.3, S.P.main, M4(xx, 1.28, (z0 + zc) / 2)); S.box('D', 0.02, 0.07, zc - z0 - 0.3, S.P.alt, M4(xx, 1.1, (z0 + zc) / 2));
    for (const zz of [z0 + 0.12, zc - 0.18]) S.box('D', 0.04, h - 0.9, 0.08, '#b9ae98', M4(xx, 0.72 + (h - 0.72) / 2, zz));
  }
  for (const s of [-1, 1]) { S.box('D', w / 2 - 0.14, h - 0.98, 0.03, shade(CREAM, 0.94), M4(cx + s * w / 4, 0.72 + (h - 0.72) / 2, z0 + 0.0)); S.box('D', 0.05, h - 0.95, 0.05, STEEL, M4(cx + s * 0.12, 0.72 + (h - 0.72) / 2, z0 - 0.03)); S.box('D', 0.22, 0.12, 0.05, '#ff5a3a', M4(cx + s * 0.95, 0.66, z0 + 0.08), 'glow'); }
  // kabina: dół, pochyła szyba, dach z osłoną
  S.cham('H', w - 0.2, 0.95, cab, c, M4(cx, 0.92, z1 - cab / 2), 0.12); S.cham('H', w - 0.3, cabH - 1.28, cab - 0.32, c, M4(cx, 1.3 + (cabH - 1.3) / 2, z1 - cab / 2 - 0.12), 0.14);
  S.box('D', w - 0.62, 0.56, 0.05, '#27384a', M4(cx, 1.72, z1 - 0.29, -0.06)); S.box('R', w - 0.7, 0.06, 0.055, '#8fc7dc', M4(cx, 1.86, z1 - 0.285, -0.06));
  for (const s of [-1, 1]) { S.box('D', 0.04, 0.5, 0.85, '#27384a', M4(cx + s * (w / 2 - 0.14), 1.72, z1 - cab / 2 - 0.05)); S.box('D', 0.03, 0.05, 0.22, DARK, M4(cx + s * (w / 2 - 0.09), 1.22, z1 - 0.95)); S.cham('D', 0.16, 0.34, 0.1, DARK, M4(cx + s * (w / 2 + 0.05), 1.75, z1 - 0.3), 0.03); }
  S.cham('D', w - 0.5, 0.4, 0.06, '#33363e', M4(cx, 0.98, z1 + 0.0), 0.02); for (let i = 0; i < 3; i++) S.box('R', w - 0.62, 0.035, 0.02, '#aab0ba', M4(cx, 0.86 + i * 0.11, z1 + 0.035));
  S.cham('H', w - 0.12, 0.26, 0.28, '#454b57', M4(cx, 0.46, z1 - 0.13), 0.06);
  for (const s of [-1, 1]) { S.cham('D', 0.34, 0.2, 0.05, '#fff2c8', M4(cx + s * 0.86, 0.92, z1 + 0.01), 0.03); S.box('D', 0.26, 0.12, 0.02, '#fffbe6', M4(cx + s * 0.86, 0.92, z1 + 0.04), 'glow'); S.box('D', 0.1, 0.06, 0.1, '#ffb13a', M4(cx + s * 0.7, cabH + 0.02, z1 - 0.6), 'glow'); }
  for (const zz of [z0 + 0.75, z0 + 1.75, z1 - 0.85]) for (const s of [-1, 1]) {
    const q = kolo2(0.47, 0.36); S.add('H', q.guma, '#2b2c31', M4(cx + s * (w / 2 - 0.19), 0.47, zz, 0, 0, H2)); S.add('D', q.felga, '#c9ccd2', M4(cx + s * (w / 2 - 0.19), 0.47, zz, 0, 0, H2)); S.add('D', new THREE.CylinderGeometry(0.075, 0.075, 0.37, 12), S.P.cab, M4(cx + s * (w / 2 - 0.19), 0.47, zz, 0, 0, H2));
    S.box('D', 0.36, 0.07, 1.06, '#33363e', M4(cx + s * (w / 2 - 0.18), 1.0 - (zz > zc ? 0.0 : 0.3), zz));
  }
  void rand;
}

// ---------------- bary w kontenerach pod mostem ----------------
const slab = (S, x0, z0, x1, z1, y, th, c, n, k = 'R') => zTypem(DREWNO, () => { for (let i = 0; i < n; i++) S.box(k, x1 - x0, th, (z1 - z0) / n - 0.014, shade(c, 0.88 + hash(i * 3.3, x0) * 0.2), M4((x0 + x1) / 2, y - th / 2, z0 + ((i + 0.5) * (z1 - z0)) / n)); });
function awning(S, x, y, z0, z1, out, drop, cols) {                          // markiza w pasy, wysunięta w stronę −X
  const n = Math.round((z1 - z0) / 0.3), a = Math.atan2(drop, out), l = Math.hypot(out, drop);
  for (let i = 0; i < n; i++) { const w = (z1 - z0) / n, zc = z0 + (i + 0.5) * w, c = cols[i % 2]; S.box('D', l, 0.035, w, c, M4(x - out / 2, y - drop / 2, zc, 0, 0, a)); S.add('D', new THREE.CylinderGeometry(w / 2, w / 2, 0.03, 8, 1, false, H2, PI), c, M4(x - out, y - drop - 0.04, zc, 0, 0, H2)); }
  for (const zz of [z0 + 0.05, z1 - 0.05]) S.rod('D', V3(x, y - drop - 0.15, zz), V3(x - out + 0.03, y - drop, zz), 0.018, STEEL, 4);
}
function bar(S, rand) {
  const { x0, x1, z0, z1, h, door: [d0, d1], doorTop: DT, win: [w0, w1], winY: [y0, y1] } = BAR, c = S.P.bar, t = WALL, coffee = S.s < 0, cx = (x0 + x1) / 2;
  const jamb = (za, zb, ya, yb) => { S.span('H', x0 - 0.02, ya, za, x0 + t, yb, zb, FRAME); };
  // narożniki, belki, dach (taras z blachy ryflowanej)
  for (const xx of [x0 + 0.09, x1 - 0.09]) for (const zz of [z0 + 0.09, z1 - 0.09]) S.cham('H', 0.2, h, 0.2, FRAME, M4(xx, h / 2, zz), 0.035);
  for (const xx of [x0 + 0.07, x1 - 0.07]) { S.cham('H', 0.15, 0.17, z1 - z0 - 0.3, FRAME, M4(xx, h - 0.085, 0), 0.03); }
  S.cham('H', 0.15, 0.2, z1 - z0 - 0.3, FRAME, M4(x1 - 0.07, 0.1, 0), 0.03);
  for (const zz of [z0 + 0.07, z1 - 0.07]) S.cham('H', x1 - x0 - 0.3, 0.17, 0.15, FRAME, M4(cx, h - 0.085, zz), 0.03);
  S.span('H', x0 + 0.06, h - 0.13, z0 + 0.06, x1 - 0.06, h, z1 - 0.06, '#8c93a3');
  for (let i = 0; i < 12; i++) S.box('R', x1 - x0 - 0.3, 0.012, 0.09, '#a3aab8', M4(cx, h + 0.004, z0 + 0.3 + i * 0.49));
  for (const zz of [z0 + 0.1, z1 - 0.1]) S.decal('hazard', 0.9, 0.16, M4(cx, h + 0.018, zz, -H2)); for (const zz of [-2.2, 2.2]) S.decal('hazard', 0.16, 0.9, M4(x0 + 0.1, h + 0.018, zz, -H2));
  // ściany
  S.wall('H', z0 + 0.17, z1 - 0.17, 0.18, h - 0.15, 'x+', x1 - 0.02, c); S.wall('H', x0 + 0.17, x1 - 0.17, 0.0, h - 0.15, 'z-', z0 + 0.02, c);
  S.wall('H', z0 + 0.17, d0 - 0.02, 0, h - 0.15, 'x-', x0 + 0.02, c); S.wall('H', d1 + 0.02, w0 - 0.02, 0, h - 0.15, 'x-', x0 + 0.02, c); S.wall('H', w1 + 0.02, z1 - 0.17, 0, h - 0.15, 'x-', x0 + 0.02, c);
  S.wall('H', d0 - 0.02, d1 + 0.02, DT, h - 0.15, 'x-', x0 + 0.02, c); S.wall('H', w0 - 0.02, w1 + 0.02, 0, y0, 'x-', x0 + 0.02, c); S.wall('H', w0 - 0.02, w1 + 0.02, y1, h - 0.15, 'x-', x0 + 0.02, c);
  jamb(d0 - 0.07, d0, 0, DT); jamb(d1, d1 + 0.07, 0, DT); jamb(d0 - 0.07, d1 + 0.07, DT, DT + 0.08); jamb(w0 - 0.07, w0, y0, y1); jamb(w1, w1 + 0.07, y0, y1); jamb(w0 - 0.07, w1 + 0.07, y1, y1 + 0.07);
  S.cham('H', 0.4, 0.07, w1 - w0 + 0.16, WOOD[2], M4(x0 - 0.04, y0 - 0.02, (w0 + w1) / 2), 0.02);                     // lada okienka
  // wnętrze: deski, blat z grillem / ekspresem, półki, lampki
  slab(S, x0 + 0.085, z0 + 0.1, x1 - 0.085, z1 - 0.02, 0.1, 0.09, '#b98a58', 14, 'H'); S.box('R', x1 - x0 - 0.3, 0.02, z1 - z0 - 0.3, '#a3a9ba', M4(cx, h - 0.15, 0));
  S.cham('H', 0.6, 0.86, 2.4, coffee ? '#7a5238' : '#b8bdc7', M4(x1 - t - 0.3, 0.5, 0.2), 0.03); S.cham('H', 0.66, 0.06, 2.42, '#e6e1d6', M4(x1 - t - 0.31, 0.97, 0.2), 0.02);
  if (coffee) { S.cham('D', 0.4, 0.42, 0.55, '#c9ccd2', M4(x1 - 0.45, 1.21, 0.75), 0.05); S.box('D', 0.05, 0.1, 0.4, RED, M4(x1 - 0.67, 1.3, 0.75)); for (let i = 0; i < 6; i++) S.add('D', new THREE.CylinderGeometry(0.05, 0.038, 0.12, 7), WHITE, M4(x1 - 0.5 + (i % 2) * 0.14, 1.06, -0.75 + Math.floor(i / 2) * 0.17)); }
  else { S.box('D', 0.46, 0.05, 0.9, '#33363e', M4(x1 - 0.45, 1.02, 0.7)); for (let i = 0; i < 4; i++) S.add('D', new THREE.CylinderGeometry(0.09, 0.09, 0.045, 8), '#6b3d26', M4(x1 - 0.54 + (i % 2) * 0.22, 1.065, 0.5 + Math.floor(i / 2) * 0.3)); for (let i = 0; i < 2; i++) burger(S, 'D', x1 - 0.42, 1.0, -0.75 + i * 0.32, 0.13); }
  for (const yy of [1.5, 1.9]) { S.box('D', 0.24, 0.035, 2.2, WOOD[0], M4(x1 - t - 0.13, yy, 0.2)); for (let i = 0; i < 8; i++) S.add('D', new THREE.CylinderGeometry(0.05, 0.055, 0.2 + hash(i, yy) * 0.08, 6), pick(rand, [RED, YELLOW, TEAL, WHITE, ORANGE, '#7a4a34']), M4(x1 - t - 0.13, yy + 0.13, -0.75 + i * 0.27)); }
  S.decal(coffee ? 'menuB' : 'menuA', 0.72, 0.85, M4(x0 + t + 0.012, 1.55, -0.83 + 0.0, 0, H2)); for (const [n, w, u, y, kos] of coffee ? [['kawa', 0.62, -0.5, 1.55, 0.03], ['mewa', 0.55, 0.28, 1.5, -0.05]] : [['burger', 0.62, -0.5, 1.55, -0.03], ['ryba', 0.55, 0.28, 1.5, 0.05]]) S.mural('p_' + n, w, u, y, x0 + 0.17, x1 - 0.17, 'z-', z0 + 0.02, 0.36, null, true, kos);
  for (const zz of [-1.7, 0.5, 2.2]) { S.box('R', 0.9, 0.05, 0.14, '#ffe2ae', M4(cx, h - 0.19, zz), 'glow'); }
  // markiza z szyldem nad okienkiem, tablica i szyld od strony boku
  awning(S, x0 + 0.02, 2.5, w0 - 0.1, w1 + 0.1, 0.85, 0.3, [S.P.stripe, WHITE]);
  S.cham('D', 0.07, 0.34, 2.0, coffee ? '#17646a' : '#c93a2c', M4(x0 - 0.86, 2.42, (w0 + w1) / 2), 0.03); for (const s of [-1, 1]) S.decal(coffee ? 'coffee' : 'burger', 1.75, 0.337, M4(x0 - 0.86 + s * 0.038, 2.42, (w0 + w1) / 2, 0, s * H2));
  { const a = z0 + 0.17, b = z1 - 0.17, at = x1 - 0.02, sc = sciana('x+', at, 0), m = (n, w, u, y, kos) => S.mural(n, w, u, y, a, b, 'x+', at, 0.36, null, false, kos);
    m(coffee ? 'zacB' : 'zacA', b - a, 0, h - 0.15 - ((b - a) * CELLS.zacA[4]) / 2); m('brudB', b - a, 0, 0.17 + ((b - a) * CELLS.brudB[4]) / 2); m('rdza2', 0.9, 2.2, 0.9); m('strzep', 0.6, 0.95, 1.1); m(coffee ? 'p_kawa' : 'p_burger', 0.68, 0.25, 1.45, 0.04); m(coffee ? 'p_ryba' : 'p_pilka', 0.62, 1.0, 1.52, -0.05);
    pnacze(S, sc, -2.8, -1.65, h, 1.9, rand, { bok: -1 }); opona(S, sc, 2.05, 0.95, 0.34, 1.95); }
  streaks(S, z0 + 0.4, z1 - 0.4, h - 0.16, 'x+', x1 - 0.008, rand, 5);
}
function burger(S, k, x, y, z, r) {                                          // burger: bułka, sałata, mięso, ser, bułka z sezamem
  const c = (rr, h, yy, col, seg = 20) => S.add(k, new THREE.CylinderGeometry(rr, rr * 0.96, h, seg), col, M4(x, y + yy * r, z));
  c(r, 0.36 * r, 0.18, '#d98a3a'); c(r * 1.1, 0.12 * r, 0.42, '#6dbb45', 14); c(r * 1.03, 0.26 * r, 0.6, '#6b3a24'); S.box(k, r * 1.75, 0.07 * r, r * 1.75, '#ffc93a', M4(x, y + 0.77 * r, z, 0, 0.5)); c(r * 1.02, 0.12 * r, 0.86, '#e0503c');
  S.add(k, new THREE.SphereGeometry(r * 1.02, 20, 8, 0, PI * 2, 0, H2), '#e59a45', M4(x, y + 0.92 * r, z, 0, 0, 0, 1, 0.72, 1));
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.25 + (i % 3) * 0.2; S.box(k, 0.09 * r, 0.05 * r, 0.05 * r, '#fff0cf', M4(x + Math.cos(a) * q * r, y + (0.94 + 0.72 * Math.sqrt(1 - q * q)) * r, z + Math.sin(a) * q * r, 0, a)); }
}
function cup(S, k, x, y, z, r) {                                             // kubek kawy z pokrywką
  S.add(k, new THREE.CylinderGeometry(r * 0.8, r * 0.6, r * 2, 20), WHITE, M4(x, y + r, z)); S.add(k, new THREE.CylinderGeometry(r * 0.79, r * 0.7, r * 0.85, 20), '#17848a', M4(x, y + r * 1.0, z)); S.add(k, new THREE.CylinderGeometry(r * 0.86, r * 0.88, r * 0.2, 20), '#5a3524', M4(x, y + r * 2.08, z)); S.add(k, new THREE.CylinderGeometry(r * 0.66, r * 0.8, r * 0.16, 20), '#6b4230', M4(x, y + r * 2.24, z));
  S.add(k, new THREE.SphereGeometry(r * 0.28, 12, 8), '#5a3524', M4(x, y + r * 1.02, z - r * 0.7, 0, 0, 0.4, 0.75, 1.15, 0.5));
}

// ---------------- most: kontener nad środkiem mapy ----------------
function bridge(S, rand) {
  const { x0, x1, z0, z1, y, h, floor: f, win, winY: [a, b] } = BRIDGE, c = '#efc25a', W = z1 - z0;
  for (const sz of [-1, 1]) {
    const zz = sz * (W / 2 - 0.07), face = sz > 0 ? 'z+' : 'z-', at = sz * (W / 2 - 0.02);
    S.cham('H', x1 - x0, 0.26, 0.16, FRAME, M4(0, y + 0.13, zz), 0.04); S.cham('H', x1 - x0, 0.17, 0.16, FRAME, M4(0, y + h - 0.085, zz), 0.04);
    let x = x0 + 0.1; for (const [w0, w1] of [...win, [x1 - 0.1, null]]) {
      S.wall('H', x, w0 - (w1 ? 0.02 : 0), y + f, y + h - 0.15, face, at, c); if (w1 == null) break;
      S.wall('H', w0 - 0.02, w1 + 0.02, y + f, y + a, face, at, c); S.wall('H', w0 - 0.02, w1 + 0.02, y + b, y + h - 0.15, face, at, c);
      for (const xx of [w0 - 0.03, w1 + 0.03]) S.cham('H', 0.08, b - a + 0.14, 0.2, FRAME, M4(xx, y + (a + b) / 2, zz), 0.02); S.cham('H', w1 - w0 + 0.14, 0.08, 0.24, FRAME, M4((w0 + w1) / 2, y + a - 0.01, zz), 0.02); S.cham('H', w1 - w0 + 0.14, 0.08, 0.2, FRAME, M4((w0 + w1) / 2, y + b + 0.01, zz), 0.02);
      x = w1 + 0.02;
    }
    for (const xx of [x0 + 0.1, x1 - 0.1]) S.cham('H', 0.2, h + 0.06, 0.2, FRAME, M4(xx, y + h / 2 + 0.02, sz * (W / 2 - 0.1)), 0.035);
    { const sc = sciana(face, at, 0, y); kolo(S, sc, 0, 1.45); pnacze(S, sc, -4.7, -3.75, h, 2.0, rand, { bok: -1, n: 7 }); lina(S, sc, [[-2.75, 0.72], [-0.95, 0.72], [0.95, 0.72], [2.75, 0.72]], 0.2, { ogon: 0.3 }); for (const [n, w, u, yy, kos] of sz > 0 ? [['zuraw', 0.6, -0.36, 1.42, 0.03], ['mewa', 0.56, 0.38, 1.5, -0.04]] : [['statek', 0.6, -0.36, 1.48, -0.03], ['latarnia', 0.56, 0.38, 1.4, 0.05]]) S.mural('p_' + n, w, u, y + yy, -0.98, 0.98, face, at, 0.36, null, true, kos); }
    for (const xx of [-4.2, 4.2]) S.decal('hazard', 0.7, 0.16, M4(xx, y + 0.13, sz * (W / 2 + 0.018), 0, sz > 0 ? 0 : PI));
    streaks(S, x0 + 0.4, x1 - 0.4, y + h - 0.16, face, sz * (W / 2 - 0.008), rand, 7);
    // kable z żarówkami pod mostem i nad tarasem
    for (let i = 0; i < 9; i++) { const xx = -3.5 + i * 0.875, sag = Math.sin((i / 8) * PI) * 0.12; S.add('R', new THREE.IcosahedronGeometry(0.05, 1), '#ffdf9a', M4(xx, y - 0.24 - sag, sz * (W / 2 + 0.03)), 'glow'); if (i) S.rod('R', V3(xx - 0.875, y - 0.19 - Math.sin(((i - 1) / 8) * PI) * 0.12, sz * (W / 2 + 0.03)), V3(xx, y - 0.19 - sag, sz * (W / 2 + 0.03)), 0.01, DARK, 3); }
  }
  slab(S, x0, z0 + 0.14, x1, z1 - 0.14, y + f, 0.08, '#b98a58', 9, 'H'); S.box('H', BAR.x0 * 2 - 0.04, 0.14, W - 0.3, '#98a0b4', M4(0, y - 0.06, 0));
  // kontener leży końcami na dachach obu barów: progi na dachu i dwa stalowe dźwigary pod spodem, od baru do baru
  for (const s of [-1, 1]) { S.cham('H', 0.16, 0.115, W - 0.34, FRAME, M4(s * (x1 - 0.08), y + 0.0575, 0), 0.02); for (const q of [0.085, 0.015]) S.box('H', BAR.x0 * 2 - 0.02, 0.022, 0.2, STEEL, M4(0, y - q - 0.011, s * (W / 2 - 0.08))); S.box('H', BAR.x0 * 2 - 0.02, 0.07, 0.05, STEEL, M4(0, y - 0.06, s * (W / 2 - 0.08))); } S.box('H', x1 - x0 - 0.1, 0.08, W - 0.12, shade(c, 0.95), M4(0, y + h - 0.05, 0));
  for (let i = -3; i <= 3; i++) S.box('D', 0.1, 0.1, W - 0.3, FRAME, M4(i * 1.2, y - 0.16, 0));
  for (const xx of [-2.2, 2.2]) { S.box('R', 0.14, 0.04, 1.2, '#ffe2ae', M4(xx, y + h - 0.17, 0), 'glow'); S.box('R', 0.5, 0.04, 0.16, '#ffe9c2', M4(xx, y - 0.23, 0), 'glow'); }
  ivy(S, -3.3, y + h, 1.05, rand, { n: 9, sx: 0.6, sz: 0.2 }); ivy(S, 3.3, y + h, -1.05, rand, { n: 9, sx: 0.6, sz: 0.2 });
}
function stairs(S) {
  const { x0, x1, z1, n, run, rise } = STAIRS, w = x1 - x0, cx = (x0 + x1) / 2, z0 = z1 - n * run;
  for (let k = 0; k < n; k++) {
    const za = z1 - (n - k) * run, top = rise * (k + 1);
    S.box('H', w - 0.12, top - 0.05, run, k % 2 ? '#5b6376' : '#636b7f', M4(cx, (top - 0.05) / 2, za + run / 2)); S.cham('H', w, 0.07, run + 0.02, '#a3aab8', M4(cx, top - 0.035, za + run / 2), 0.015);
    S.box('D', w, 0.075, 0.07, '#f2b832', M4(cx, top - 0.036, za + 0.03)); for (let i = 0; i < 4; i++) S.box('R', w - 0.2, 0.01, 0.03, '#c3c8d2', M4(cx, top + 0.003, za + 0.14 + i * 0.11));
  }
  const a = Math.atan2(rise * n, n * run), l = Math.hypot(rise * n, n * run) + 0.2;
  for (const xx of [x0 + 0.02, x1 - 0.02]) S.box('D', 0.05, 0.2, l, '#f2b832', M4(xx, (rise * n) / 2 + 0.13, (z0 + z1) / 2 - 0.02, -a));
}
function ladder(S, l) {
  const [x0, , z0, x1, y1, z1, nx] = l, x = (x0 + x1) / 2 - nx * 0.08, top = y1 + 0.55;
  for (const zz of [z0 + 0.06, z1 - 0.06]) { S.rod('D', V3(x, 0, zz), V3(x, top, zz), 0.035, YELLOW, 5); S.rod('D', V3(x, top, zz), V3(x - nx * 0.5, top, zz), 0.035, YELLOW, 5); S.rod('D', V3(x - nx * 0.5, top, zz), V3(x - nx * 0.5, CH, zz), 0.035, YELLOW, 5); }
  for (let y = 0.3; y < y1; y += 0.3) S.box('D', 0.05, 0.045, z1 - z0 - 0.12, '#d8dbe2', M4(x, y, (z0 + z1) / 2));
}
function table(S, rand) {                                                    // stół z palet i skrzynek, butelki, latarenka
  for (const s of [-1, 1]) woodCrate(S, 'H', s * 0.56, 0, 0, 1.0, 0.62, 0.95, rand, false);
  pallet(S, 'H', TABLE.w, TABLE.d, M4(0, 0.62, 0), '#e0943c'); pallet(S, 'H', TABLE.w - 0.06, TABLE.d - 0.04, M4(0, 0.78, 0, 0, 0.02), '#d98a34');
  const B = ['#d9812f', '#e59a3a', '#5b86b8', '#4a8a6a', '#efe9da'];
  for (let i = 0; i < 9; i++) { const x = -0.95 + i * 0.24 + (rand() - 0.5) * 0.08, z = (rand() - 0.5) * 0.7, c = pick(rand, B); S.add('D', new THREE.CylinderGeometry(0.05, 0.055, 0.2, 7), c, M4(x, 1.05, z)); S.add('D', new THREE.CylinderGeometry(0.018, 0.04, 0.12, 6), c, M4(x, 1.2, z)); }
  S.box('D', 0.16, 0.04, 0.16, DARK, M4(0.2, 0.97, 0.25)); S.box('D', 0.12, 0.18, 0.12, '#ffdf9a', M4(0.2, 1.08, 0.25), 'glow'); S.box('D', 0.16, 0.05, 0.16, DARK, M4(0.2, 1.19, 0.25)); burger(S, 'D', -0.35, 0.95, -0.3, 0.13);
  for (const [i, [x, z, c]] of STOOLS.entries()) stool(S, x, z, [YELLOW, '#4f9cc0', ORANGE][c], 'H'), void i;
}

// ---------------- podłoże: płyty betonowe ze szczelinami, pęknięcia, farba, boiska ----------------
// cień kontaktowy przy bryłach (wypalony w kolorach wierzchołków) – przedmioty „siedzą” na ziemi
const SOLIDS = MAP.colliders.filter((c) => c[1] < 0.05 && c[4] > 0.5 && c[3] - c[0] < 20 && c[5] - c[2] < 20);
function contact(x, z) {
  let f = 1; for (const c of SOLIDS) { const dx = Math.max(c[0] - x, 0, x - c[3]), dz = Math.max(c[2] - z, 0, z - c[5]); if (dx > 1.2 || dz > 1.2) continue; const d = Math.hypot(dx, dz), r = Math.min(1.2, 0.62 + c[4] * 0.23); f = Math.min(f, 0.54 + 0.46 * smooth(0, r, d)); }
  return f;
}
// płaska geometria na ziemi z teksturą betonu (współrzędne świata)
function plaska(pos, col, typ = null) {
  const g = new THREE.BufferGeometry(), n = pos.length / 3, uv = new Float32Array(n * 2), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) { uv[i * 2] = pos[i * 3] / 2.6; uv[i * 2 + 1] = pos[i * 3 + 2] / 2.6; N[i * 3 + 1] = 1; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('typ', new THREE.BufferAttribute(typ ? new Float32Array(typ) : new Float32Array(n).fill(BETON), 1)); g.computeBoundingSphere(); return g;
}
function ground() {
  const pos = [], col = [], c = new THREE.Color(), c2 = new THREE.Color('#a79e9b'), X = 20.4, Z = 45, SX = 3.4, SZ = 3, CELL = 0.5, gap = 0.028;
  const quad = (p) => { for (const [x, y, z, r, g, b] of [p[0], p[2], p[1], p[0], p[3], p[2]]) { pos.push(x, y, z); col.push(r, g, b); } };
  for (let x = -X; x < X - 0.01; x += SX) for (let z = -Z; z < Z - 0.01; z += SZ) {
    c.set(pickH(x, z, SLAB)).lerp(c2, 0.45).multiplyScalar(0.97 + hash(x * 2, z) * 0.06); const base = [c.r, c.g, c.b], dy = -hash(z, x) * 0.012;
    const far = Math.abs(x + SX / 2) > HX + 3 || Math.abs(z + SZ / 2) > HZ + 2, busy = !far && SOLIDS.some((q) => q[0] < x + SX + 1.2 && q[3] > x - 1.2 && q[2] < z + SZ + 1.2 && q[5] > z - 1.2);
    const nx = busy ? Math.ceil(SX / CELL) : far ? 1 : 2, nz = busy ? Math.ceil(SZ / CELL) : far ? 1 : 2, x0 = x + gap / 2, z0 = z + gap / 2, w = (SX - gap) / nx, d = (SZ - gap) / nz;
    const v = (i, j) => { const px = x0 + i * w, pz = z0 + j * d, e = (i === 0 || i === nx || j === 0 || j === nz ? 0.93 : 1), k = contact(px, pz) * e; return [px, dy, pz, base[0] * k, base[1] * k, base[2] * (k * 0.97 + 0.03)]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) quad([v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)]);
    for (const [a, b, e, f] of [[x - gap / 2, z - gap / 2, x + gap / 2, z + SZ - gap / 2], [x + gap / 2, z - gap / 2, x + SX - gap / 2, z + gap / 2]]) quad([[a, b], [e, b], [e, f], [a, f]].map(([p, q]) => [p, -0.014, q, 0.1, 0.09, 0.1]));
  }
  const m = new THREE.Mesh(plaska(pos, col), ziemia()); m.name = 'Teren_Port'; m.receiveShadow = true; m.castShadow = false;
  return [m];
}
const pickH = (x, z, a) => a[Math.floor(hash(x * 3.1, z * 2.7) * a.length)];
// farba na betonie: gładka plama koloru, cień kontaktowy liczony w wierzchołkach; starta = true: ubytki wycina wzór z tekstury (nieregularne, bez kantów)
class Paint {
  constructor() { this.p = []; this.c = []; this.t = []; this.k = new THREE.Color(); }
  poly(pts, y, col, starta = false) { this.k.set(col); const f = pts.map(([x, z]) => contact(x, z)); for (let i = 1; i + 1 < pts.length; i++) for (const q of [0, i + 1, i]) { this.p.push(pts[q][0], y, pts[q][1]); this.c.push(this.k.r * f[q], this.k.g * f[q], this.k.b * f[q]); this.t.push(starta ? 3 : BETON); } }
  rect(x0, z0, x1, z1, y, col, starta = false, cell = 0.5) {
    const nx = Math.max(1, Math.round((x1 - x0) / cell)), nz = Math.max(1, Math.round((z1 - z0) / cell)), w = (x1 - x0) / nx, d = (z1 - z0) / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x0 + i * w, b = z0 + j * d; this.poly([[a, b], [a + w, b], [a + w, b + d], [a, b + d]], y, col, starta); }
  }
  ring(x, z, r0, r1, a0, a1, y, col) { const n = Math.ceil((Math.abs(a1 - a0) * r1) / 0.1); for (let i = 0; i < n; i++) { const p = a0 + ((a1 - a0) * i) / n, q = a0 + ((a1 - a0) * (i + 1)) / n; this.poly([[x + Math.cos(p) * r0, z + Math.sin(p) * r0], [x + Math.cos(p) * r1, z + Math.sin(p) * r1], [x + Math.cos(q) * r1, z + Math.sin(q) * r1], [x + Math.cos(q) * r0, z + Math.sin(q) * r0]], y, col); } }
  mesh() { const m = new THREE.Mesh(plaska(this.p, this.c, this.t), farbaNaZiemi()); m.receiveShadow = true; m.userData.deco = true; return m; }
}
function paint(rand) {
  const P = new Paint();
  for (const s of [1, -1]) {
    const pal = PAL[s], R = (x0, z0, x1, z1, y, c, w, cell) => (s > 0 ? P.rect(x0, z0, x1, z1, y, c, w, cell) : P.rect(-x1, -z1, -x0, -z0, y, c, w, cell)), ring = (x, z, r0, r1, a0, a1, y, c) => P.ring(s * x, s * z, r0, r1, s > 0 ? a0 : a0 + PI, s > 0 ? a1 : a1 + PI, y, c);
    const { x0, x1, z0, z1, hoopZ: hz } = COURT, L = '#f3ead9', y1 = 0.008, y2 = 0.014, bx = x0 + 0.75;                 // kosz od strony barierki
    R(x0, z0, x1, z1, y1, pal.court); R(bx, hz - 1.85, bx + 4.6, hz + 1.85, 0.011, pal.key);   // gładka nawierzchnia, bez kafelków i ubytków
    const line = (a, b, c, d) => R(a, b, c, d, y2, L); line(x0, z0, x1, z0 + 0.09); line(x0, z1 - 0.09, x1, z1); line(x0, z0, x0 + 0.09, z1); line(x1 - 0.09, z0, x1, z1);
    line(bx, hz - 1.85, bx + 4.6, hz - 1.77); line(bx, hz + 1.77, bx + 4.6, hz + 1.85); line(bx + 4.52, hz - 1.85, bx + 4.6, hz + 1.85); line(bx, hz - 1.85, bx + 0.08, hz + 1.85);
    ring(bx + 4.6, hz, 1.24, 1.32, 0, PI * 2, y2, L); ring(bx + 0.9, hz, 4.55, 4.63, -H2, H2, y2 + 0.002, L); ring(bx + 0.9, hz, 0.82, 0.88, -H2, H2, y2, L);
    // żółte linie placu: droga dla ciężarówek, miejsce startu, przejście pod mostem
    const Y = '#efb93c', yl = (a, b, c, d) => R(a, b, c, d, 0.01, Y, true);
    yl(8.2, -7.2, 8.34, 6.1); yl(12.7, -7.2, 12.84, 6.1); yl(-3.9, -9, -3.76, -3.2); yl(3.76, -9, 3.9, -3.2); yl(-2.6, -26.2, 2.6, -26.06); yl(-2.6, -22.0, 2.6, -21.86); yl(-2.6, -26.2, -2.46, -21.86); yl(2.46, -26.2, 2.6, -21.86);
    for (let i = 0; i < 6; i++) { const a = -3.4 + i * 1.25, pts = [[a, -4.4], [a + 0.55, -4.4], [a + 0.15, -3.4], [a - 0.4, -3.4]].map(([p, q]) => [p * s, q * s]); if (a < 3.4) P.poly(pts, 0.01, Y, true); }
  }
  // pęknięcia, plamy oleju i zacieki malowane w atlasie, poza boiskami; druga połowa mapy dostaje ten sam układ obrócony o 180°
  const A = new Side(1), B = new Side(-1);
  for (let i = 0; i < 34; i++) {
    const x = (rand() * 2 - 1) * (HX - 0.8), z = -rand() * (HZ - 0.8), rys = i < 15, w = rys ? 1.5 + rand() * 1.8 : 0.9 + rand() * 1.5, a = rand() * 6.28, n = (rys ? 'pek' : 'plama') + (1 + (i % 3)); if (naBoisku(x, z, w * 0.5) || contact(x, z) < (rys ? 0.8 : 0.995)) continue;
    for (const S of [A, B]) S.decal(n, w, w, M4(x, 0.017 + i * 0.0001, z, -H2, 0, a));
  }
  return P.mesh();
}
function hoop(S) {                                                           // kosz: słup za barierką, tablica nad boiskiem
  const { x0, hoopZ: z } = COURT, x = x0 + 0.62; S.cham('D', 0.7, 0.35, 0.7, '#5b6376', M4(-17.0, 0.17, z), 0.05); S.rod('D', V3(-17.0, 0.3, z), V3(-17.0, 3.0, z), 0.09, '#e9e4d8', 8); S.rod('D', V3(-17.0, 2.95, z), V3(x - 0.05, 3.45, z), 0.07, '#e9e4d8', 6); S.rod('D', V3(-17.0, 2.3, z), V3(x - 0.4, 3.3, z), 0.04, '#e9e4d8', 5);
  S.cham('D', 0.07, 1.1, 1.75, WHITE, M4(x, 3.55, z), 0.02); const f = (h, w, y, dz) => S.box('D', 0.02, h, w, S.P.court, M4(x + 0.045, y, z + dz)); f(0.07, 1.7, 4.05, 0); f(0.07, 1.7, 3.05, 0); f(1.05, 0.07, 3.55, -0.83); f(1.05, 0.07, 3.55, 0.83); f(0.05, 0.62, 3.75, 0); f(0.05, 0.62, 3.3, 0); f(0.48, 0.05, 3.52, -0.29); f(0.48, 0.05, 3.52, 0.29);
  S.add('D', new THREE.TorusGeometry(0.24, 0.02, 8, 24), '#f0682e', M4(x + 0.34, 3.2, z, H2)); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2, b = a + 0.45; S.rod('R', V3(x + 0.34 + Math.cos(a) * 0.24, 3.2, z + Math.sin(a) * 0.24), V3(x + 0.34 + Math.cos(b) * 0.14, 2.8, z + Math.sin(b) * 0.14), 0.009, '#fffaf0', 3); }
}
function cable(S, pts, r = 0.032, c = '#3a3d47') { const cu = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V3(x, r * 0.8, z))); S.add('R', new THREE.TubeGeometry(cu, pts.length * 6, r, 4), c, M4(0, 0, 0)); }

// ---------------- strona mapy ----------------
function side(s, rand) {
  const S = new Side(s), P = S.P, byId = Object.fromEntries(CONT.map((c) => [c.id, c])), mid = (c) => [(c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2];
  // zasłona przed spawnem: dwa kontenery
  { const c = byId.tarcza, [x, z] = mid(c), W = (f, l) => scianaK(S, c, f, l); container(S, 'H', x, 0, z, 0, P.main); container(S, 'H', x, CH, z, PI, P.alt, { code: 1, art: [['cargo', 2.9, 0, 1.4, 1]] });
    // od spawnu: kurtyna pnączy przez oba kontenery, plakaty, zwój liny
    { const g = W('z-', 1), d = W('z-', 0); pnacze(S, g.sc, -2.85, -1.55, CH, 4.1, rand, { bok: -1, n: 12 }); ivy(S, 2.3, CH * 2, c.z0 + 0.2, rand, { n: 8, sx: 0.6, sz: 0.2 }); d.plakaty([['strzep', 0.7, 1.35, 1.1], ['statek', 0.72, -0.35, 1.4, 0.03], ['latarnia', 0.68, 0.45, 1.48, -0.04], ['zuraw', 0.68, 1.22, 1.38, 0.05]]); zwoj(S, d.sc, 2.2, 1.95); pas(S, g.sc, 2.1, 0.1, CH - 0.05); }
    // od placu: opony na linie, plandeka na górnym, pnącza od ziemi
    { const g = W('z+', 1), d = W('z+', 0); lina(S, d.sc, [[-2.45, 2.2], [-0.75, 2.25], [0.95, 2.2]], 0.3); opona(S, d.sc, -1.6, 0.95, 0.34, 1.86); opona(S, d.sc, 0.1, 0.9, 0.3, 1.86); pnacze(S, d.sc, 1.75, 2.8, 0.02, 2.0, rand, { gora: true, bok: 1 }); plandeka(S, g.sc, -0.3, 2.5, CH, 1.25, s > 0 ? '#d8cfae' : '#3f7f6a', rand); pnacze(S, g.sc, -2.85, -1.6, CH, 2.1, rand, { bok: -1 }); ivy(S, -2.3, CH * 2, c.z1 - 0.2, rand, { n: 8, sx: 0.5, sz: 0.2 }); }
    // proporczyki do sąsiednich kontenerów
    const F3 = [ORANGE, WHITE, TEAL, YELLOW, BLUE]; proporce(S, V3(c.x0 + 0.05, CH * 2 - 0.05, c.z1 - 0.05), V3(byId.prawy.x1 - 0.05, CH + 0.05, c.z1 - 0.05), 0.16, F3, 9); proporce(S, V3(c.x1 - 0.05, CH * 2 - 0.05, c.z1 - 0.05), V3(byId.srodek.x0 + 0.1, CH + 0.05, byId.srodek.z0 + 0.1), 0.16, F3, 9); }
  // ściana placu: jasny kontener z siecią, kołem ratunkowym i plakatami
  { const [x, z] = mid(byId.prawy); container(S, 'H', x, 0, z, PI, CREAM, { frame: '#6a7080' }); const t = scianaK(S, byId.prawy, 'z-'), f = scianaK(S, byId.prawy, 'z+');
    siec(S, t.sc, 0.2, 2.3, CH - 0.2, 1.25, rand); t.plakaty([['ryba', 0.7, -0.75, 1.45, -0.04], ['pilka', 0.66, -1.55, 1.38, 0.05]]); pnacze(S, f.sc, -2.85, -1.5, CH, 2.2, rand, { bok: -1 }); f.plakaty([['strzep', 0.6, 1.05, 1.0], ['pilka', 0.72, -0.4, 1.42, 0.03], ['burger', 0.68, 0.42, 1.5, -0.05]]); kolo(S, f.sc, 1.95, 1.5);
    pallet(S, 'D', 1.25, 1.1, M4(x + 2.0, 0.6, -20.62, H2 - 0.2)); ivy(S, x - 2.3, CH, -18.0, rand, { n: 8, sx: 0.6, sz: 0.2 });
    for (const [dx, dz, c] of [[-1.2, 0.3, 0], [-0.6, -0.4, 1]]) barrel(S, x + dx, z + dz, c ? BLUE : WHITE, 'D', 1.05, 0.4, CH); woodCrate(S, 'D', x + 1.2, CH, z, 1.3, 0.9, 1.1, rand); }
  // między środkiem a labiryntem
  { const [x, z] = mid(byId.srodek); container(S, 'H', x, 0, z, H2, s > 0 ? TEAL : '#b34a68', { code: 1, art: [['cold', 2.4, 0, 1.45, 1]] }); const c = byId.srodek, t = scianaK(S, c, 'x-'), f = scianaK(S, c, 'x+'), e = scianaK(S, c, 'z+');
    plandeka(S, t.sc, -2.6, -0.5, CH, 1.05, s > 0 ? '#e0a24a' : '#4f8fae', rand); t.plakaty([['mewa', 0.7, 0.15, 1.42, 0.04], ['kawa', 0.66, 0.92, 1.36, -0.04]]); pnacze(S, t.sc, 1.5, 2.85, CH, 2.2, rand, { bok: 1 });
    pnacze(S, f.sc, 1.7, 2.75, 0.02, 1.9, rand, { gora: true, bok: 1 }); zwoj(S, f.sc, -2.0, 1.95); kolo(S, e.sc, -0.45, 1.5); e.plakaty([['ryba', 0.62, 0.5, 1.42, 0.05]]);
    acUnit(S, 'D', x, CH, z - 1.6, 1.3, 0.85, 1.0, H2); ivy(S, x - 1.1, CH, z + 2.2, rand, { n: 9, sx: 0.2, sz: 0.65 }); }
  // tunel na wylot i kontener na nim
  { const c = byId.tunel, [x, z] = mid(c); container(S, 'H', x, 0, z, H2, P.alt, { open: true }); container(S, 'H', x, CH, z, -H2, P.main, { code: 1, art: [['cargo', 2.9, 0, 1.4, 1]] }); const W = (f, l) => scianaK(S, c, f, l), l = W('x-', 0), p = W('x+', 0), g = W('x+', 1), h = W('x-', 1);
    lina(S, l.sc, [[-1.5, 2.2], [0, 2.25], [1.45, 2.2]], 0.28, { ogon: 0.4 }); opona(S, l.sc, 0, 0.95, 0.32, 1.85); l.plakaty([['zuraw', 0.66, -1.05, 1.3, -0.04], ['statek', 0.66, 0.98, 1.26, 0.04]]); siec(S, p.sc, -1.5, 0.7, CH - 0.2, 1.3, rand); pnacze(S, g.sc, 0.9, 2.85, CH, 3.6, rand, { bok: 1, n: 12 }); pas(S, h.sc, -2.2, 0.1, CH - 0.05); pas(S, h.sc, 2.2, 0.1, CH - 0.05);
    l.plakaty([['latarnia', 0.66, 1.2, 1.4, 0.04], ['strzep', 0.6, 0.4, 1.2], ['ryba', 0.66, -1.5, 1.4, -0.03]], true); p.plakaty([['pilka', 0.66, 0.9, 1.42, -0.04], ['mewa', 0.62, -0.9, 1.36, 0.05]], true);
    slab(S, c.x0 + 0.12, c.z0 + 0.02, c.x1 - 0.12, c.z1 - 0.02, 0.1, 0.09, '#b98a58', 12, 'H'); S.box('R', CW - 0.3, 0.02, CL - 0.3, shade(P.alt, 1.5), M4(x, CH - 0.15, z)); for (const dz of [-1.8, 0, 1.8]) S.box('R', 0.9, 0.05, 0.12, '#ffe2ae', M4(x, CH - 0.18, z + dz), 'glow');
    ivy(S, c.x1 - 0.2, CH * 2, c.z0 + 1.1, rand, { n: 10, sx: 0.2, sz: 0.9 }); ivy(S, c.x0 + 0.1, 0.05, c.z1 + 0.15, rand, { n: 5, sx: 0.2, sz: 0.15, size: 0.16 }); }
  bar(S, rand); stairs(S); truck(S, rand); hoop(S);
  acUnit(S, 'H', AC.x, CH, AC.z, AC.w, AC.h, AC.d);
  // osłony
  for (const p of PROPS) {
    const [dx, dz, w, d, h] = p.top || [];
    if (p.t === 'crates') { const two = p.w > 2 && p.d > 1.5; if (two) for (const q of [-1, 1]) woodCrate(S, 'H', p.x + q * p.w / 4, 0, p.z, p.w / 2, p.h, p.d, rand, q > 0); else woodCrate(S, 'H', p.x, 0, p.z, p.w, p.h, p.d, rand); if (p.top) woodCrate(S, 'H', p.x + dx, p.h, p.z + dz, w, h, d, rand); ivy(S, p.x - p.w / 2 + 0.2, p.h + (p.top && w > 2 ? h : 0), p.z + p.d / 2 - 0.2, rand, { n: 5, sx: 0.3, sz: 0.15, hang: 3, dz: 1, size: 0.15, brzeg: 0.2 }); }
    else if (p.t === 'crate') woodCrate(S, 'H', p.x, 0, p.z, p.w, p.h, p.d, rand);
    else if (p.t === 'metal') { metalCrate(S, p.x, 0, p.z, p.w, p.h, p.d); if (p.top) woodCrate(S, 'H', p.x + dx, p.h, p.z + dz, w, h, d, rand); }
    else if (p.t === 'sacks') sacks(S, p.x, p.z, p.w, p.d, p.h, rand);
    else if (p.t === 'barrier') barrier(S, p.x, p.z, p.w, p.h, p.d);
    else if (p.t === 'barrels') { const C = [[ORANGE, BLUE], [WHITE, ORANGE], [BLUE, WHITE]][Math.floor(hash(p.x, p.z) * 3)]; barrel(S, p.x - 0.43, p.z, C[0]); barrel(S, p.x + 0.43, p.z, C[1]); }
    for (let i = 0; i < 2; i++) weeds(S, p.x + (rand() < 0.5 ? -1 : 1) * (p.w / 2 + 0.05), p.z + (rand() - 0.5) * p.d, rand, 3);
  }
  // drobiazgi: kable na betonie, worek, przewrócony taboret, piłka, puszki, zielsko w szczelinach
  cable(S, [[2.7, -7.2], [3.5, -8.1], [3.1, -9.1], [2.0, -9.2], [0.8, -8.2], [-1.4, -8.4], [-3.0, -6.6], [-3.6, -4.2], [-4.2, -3.3], [-4.07, -2.7]]); cable(S, [[-10.3, -18.2], [-9.5, -17.6], [-7.9, -16.9], [-5.2, -15.7], [-2.2, -16.4], [1.2, -15.4], [5.0, -15.6], [8.3, -13.6], [9.1, -12.9]], 0.028); cable(S, [[10.7, -8.8], [11.5, -9.3], [11.95, -10.4], [12.0, -12.2], [12.6, -13.3], [12.97, -13.7]], 0.026);
  zTypem(TKANINA, () => S.add('D', worek(0.9, 0.3, 0.55, rand), '#d3d6d6', M4(-10.9, 0.12, -11.6, 0.06, 0.7))); stool(S, 0, 0, '#5aa6c4', 'D', M4(3.35, 0.2, 2.75, 0, 0.5, H2)); S.add('D', new THREE.SphereGeometry(0.13, 20, 14), '#d9692c', M4(-12.3, 0.13, -13.6)); for (const [a, b] of [[0.3, 0.2], [H2 + 0.3, 0.2], [0.3, H2 + 0.2]]) S.add('R', new THREE.TorusGeometry(0.1295, 0.0032, 4, 28), '#3a2620', M4(-12.3, 0.13, -13.6, a, b));
  for (let i = 0; i < 12; i++) { const x = (rand() * 2 - 1) * 15.6, z = -rand() * 26.6, c = pick(rand, [RED, TEAL, YELLOW]), a = rand() * 6; if (contact(x, z) < 0.98 || naBoisku(x, z)) continue; S.add('R', new THREE.CylinderGeometry(0.033, 0.033, 0.12, 12), c, M4(x, 0.034, z, 0, a, H2)); S.add('R', new THREE.CylinderGeometry(0.029, 0.029, 0.124, 12), '#c9ccd2', M4(x, 0.034, z, 0, a, H2)); }   // puszki
  for (let i = 0; i < 34; i++) { const gx = rand() < 0.5, x = gx ? Math.round(((rand() * 2 - 1) * 15) / 3.4) * 3.4 : (rand() * 2 - 1) * 15.7, z = gx ? -rand() * 26.5 : -Math.round((rand() * 26) / 3) * 3; if (Math.abs(x) < 15.8 && !SOLIDS.some((c) => x * s > c[0] && x * s < c[3] && z * s > c[2] && z * s < c[5])) weeds(S, x, z, rand, 3 + Math.floor(rand() * 4)); }
  S.decal(s > 0 ? 'stA' : 'stB', 2.0, 2.0, M4(0, 0.022, -24, -H2, PI)); S.decal('st07', 1.5, 1.5, M4(10.5, 0.022, -5.2, -H2, PI));
}

// ---------------- otoczenie (poza polem gry): nabrzeże, uliczka, stosy kontenerów, magazyny, żurawie ----------------
function railing(S, z0, z1, x) {                                             // barierka nad wodą
  for (let z = z0; z <= z1 + 0.01; z += 3) { S.cham('D', 0.12, 1.1, 0.12, '#465273', M4(x, 0.55, z), 0.03); S.cham('D', 0.3, 0.08, 0.3, '#5b6789', M4(x, 0.04, z), 0.02); }
  for (const y of [0.42, 0.76, 1.08]) S.box('D', y > 1 ? 0.1 : 0.05, y > 1 ? 0.07 : 0.05, z1 - z0, y > 1 ? '#5b6789' : '#465273', M4(x, y, (z0 + z1) / 2));
}
function docker(S, x, y, z, yaw, col, helmet, pose = 'stand') {              // fasolka doker w kasku
  const M = (...a) => M4(x, y, z, 0, yaw).multiply(M4(...a)), sit = pose === 'sit', b = sit ? -0.28 : 0;
  S.add('D', new THREE.CapsuleGeometry(0.33, 0.72, 4, 10), col, M(0, 1.0 + b, 0)); S.add('D', new THREE.CylinderGeometry(0.345, 0.345, 0.36, 10), '#f2a02e', M(0, 0.98 + b, 0)); S.box('D', 0.7, 0.05, 0.7, '#fff3c9', M(0, 0.98 + b, 0, 0, 0.3));
  S.add('D', new THREE.SphereGeometry(0.345, 10, 4, 0, PI * 2, 0, H2), helmet, M(0, 1.5 + b, 0)); S.box('D', 0.5, 0.04, 0.3, helmet, M(0, 1.5 + b, -0.28)); for (const s of [-1, 1]) { S.add('D', new THREE.SphereGeometry(0.05, 6, 5), '#23262e', M(s * 0.11, 1.32 + b, -0.31)); S.add('D', new THREE.CapsuleGeometry(0.075, 0.4, 3, 6), col, pose === 'wave' && s > 0 ? M(0.42, 1.38, 0, 0, 0, 2.6) : M(s * 0.39, 0.92 + b, sit ? -0.2 : 0, sit ? -0.9 : 0.1, 0, s * 0.14)); S.add('D', new THREE.CapsuleGeometry(0.1, 0.3, 3, 6), col, sit ? M(s * 0.15, 0.42, -0.36, H2) : M(s * 0.15, 0.26, 0)); }
}
function quay(S, rand) {
  const E = -20.4; S.box('D', 0.7, 0.32, 92, '#8c8488', M4(E + 0.1, 0.08, 0)); S.box('D', 0.6, 5, 92, '#6d676f', M4(E - 0.05, -2.55, 0)); for (let z = -45; z < 45; z += 1.4) S.box('R', 0.72, 0.02, 0.7, '#f0b52f', M4(E + 0.1, 0.25, z));
  for (let z = -42; z <= 42; z += 6) { S.add('D', new THREE.TorusGeometry(0.55, 0.2, 6, 12), '#2c2d34', M4(E - 0.5, -0.75, z, 0, H2)); if (Math.abs(Math.abs(z) - 12) > 3) { S.add('D', new THREE.CylinderGeometry(0.2, 0.26, 0.5, 8), '#d98e2b', M4(E + 1.1, 0.25, z + 2)); S.add('D', new THREE.CylinderGeometry(0.33, 0.28, 0.16, 8), '#e8a236', M4(E + 1.1, 0.56, z + 2)); } }
  railing(S, -27, 27, -16.45);
  for (const [x, z, n] of [[-18.2, -20, 4], [-18.4, 16.5, 3], [-18.0, 2.5, 3]]) for (let i = 0; i < n; i++) S.add('D', new THREE.TorusGeometry(0.42 - i * 0.05, 0.07, 5, 12), i % 2 ? '#d9b27a' : '#c99c60', M4(x, 0.08 + i * 0.12, z, H2));
  docker(S, -19.7, 0, -4.2, -H2, '#efb440', '#f6f1e6', 'sit'); S.rod('D', V3(-19.9, 0.75, -4.2), V3(-22.6, 1.9, -4.4), 0.022, WOOD_D, 4, 0.01); S.rod('R', V3(-22.6, 1.9, -4.4), V3(-22.8, -2.3, -4.4), 0.006, WHITE, 3); S.add('D', new THREE.CylinderGeometry(0.16, 0.13, 0.3, 8), '#5aa6c4', M4(-19.3, 0.15, -5));
  docker(S, -18.3, 0, 22.4, 2.2, '#7fb069', '#efb02f'); docker(S, 18.0, 0, -4.0, H2 + 0.3, '#e08a5a', '#cf4b36', 'wave');
  for (const [x, z] of [[-18.5, -14.5], [-18.6, 9.5]]) { S.cham('D', 0.12, 1.5, 0.12, WHITE, M4(x, 0.75, z), 0.02); S.add('D', new THREE.TorusGeometry(0.32, 0.09, 6, 12), '#f0663a', M4(x + 0.12, 1.15, z, 0, H2)); }
  for (let i = 0; i < 5; i++) woodCrate(S, 'D', -18.4 + rand() * 0.5, 0, -25.5 + i * 12.4, 1.1, 0.8 + rand() * 0.3, 1.0, rand, true, rand());
}
// markiza sklepu w pasy: wysunięta w stronę −X, wzdłuż Z
function shop(S, x, z, o, rand) {                                            // sklepik z miasteczka low poly, front w stronę −X (do placu)
  const { w, d, h, wall, rim, name, sw, cols } = o, top = o.top || '#e8e4dc', fx = x - d / 2, B = (...a) => S.box('D', ...a);
  B(d, h, w, wall, M4(x, h / 2, z)); S.cham('D', d + 0.36, 0.62, w + 0.36, rim, M4(x, h + 0.1, z), 0.06); B(d - 0.3, 0.05, w - 0.3, top, M4(x, h + 0.41, z)); B(d + 0.1, 0.3, w + 0.1, shade(wall, 0.72), M4(x, 0.15, z));
  const n = Math.max(1, Math.round((w - 2.2) / 2.2)), dz = -w / 2 + 1.05; const win = (zc, ww, y0, y1) => { B(0.1, y1 - y0 + 0.2, ww + 0.2, shade(rim, 0.8), M4(fx - 0.02, (y0 + y1) / 2, zc)); B(0.1, y1 - y0, ww, '#3c4f66', M4(fx - 0.05, (y0 + y1) / 2, zc)); S.box('R', 0.02, (y1 - y0) * 0.9, ww * 0.16, '#86a7c4', M4(fx - 0.11, (y0 + y1) / 2, zc - ww * 0.18, 0.35)); };
  win(z + dz, 1.0, 0.25, 2.35); const span = (w - 2.3) / n; for (let i = 0; i < n; i++) win(z + dz + 0.85 + span * (i + 0.5), span - 0.35, 0.7, 2.3);
  for (let f = 1; f < (o.floors || 1); f++) for (let i = 0; i < Math.round(w / 2); i++) { const zc = z - w / 2 + (i + 0.5) * (w / Math.round(w / 2)); win(zc, 0.95, f * 3 + 0.8, f * 3 + 2.2); if (name === 'hotel') { B(0.6, 0.08, 1.3, WHITE, M4(fx - 0.35, f * 3 + 0.5, zc)); for (let k = 0; k < 5; k++) B(0.04, 0.5, 0.04, WHITE, M4(fx - 0.62, f * 3 + 0.78, zc - 0.55 + k * 0.275)); B(0.05, 0.06, 1.3, WHITE, M4(fx - 0.62, f * 3 + 1.03, zc)); } }
  if (cols) awning(S, fx, 3.05, z - w / 2 + 0.25, z + w / 2 - 0.25, 1.15, 0.5, cols);
  const sh = sw / (o.asp || 4.57), sy = h + (o.floors > 1 ? 0.1 : 0.32); S.cham('D', 0.16, sh + 0.16, sw + 0.16, shade(rim, 0.7), M4(fx - 0.22, sy, z), 0.04); S.decal(name, sw, sh, M4(fx - 0.31, sy, z, 0, -H2));
  for (let i = 0; i < (o.ac || 2); i++) acUnit(S, 'D', x + d * 0.15 - (i % 2) * 1.3, h + 0.42, z + w * 0.18 - Math.floor(i / 2) * 1.6, 1.1, 0.8, 1.0, i, true);
  void rand;
}
function lamp(S, x, z, side) { S.rod('D', V3(x, 0, z), V3(x, 5.2, z), 0.07, '#4a5266', 6, 0.05); S.rod('D', V3(x, 5.15, z), V3(x + side * 1.5, 5.35, z), 0.04, '#4a5266', 5); S.cham('D', 0.6, 0.12, 0.24, '#4a5266', M4(x + side * 1.6, 5.34, z), 0.03); S.box('R', 0.46, 0.03, 0.18, '#ffe9b8', M4(x + side * 1.6, 5.27, z), 'glow'); }
// auto low poly z miasteczka: typ 'car' | 'van' | 'bus' | 'taco' (przód w −Z)
function vehicle(add, type, col, M) {
  const B = (w, h, d, c, m, kind) => add(chamfer(w, h, d, kind ? 0.01 : 0.09), c, M.clone().multiply(m), kind), G = '#33475c', L = { car: 3.9, van: 5.2, bus: 9, taco: 5.4 }[type], w = type === 'bus' ? 2.5 : type === 'car' ? 1.8 : 2.1;
  if (type === 'car') { B(w, 0.62, L, col, M4(0, 0.66, 0)); B(w - 0.22, 0.6, 1.9, G, M4(0, 1.2, 0.25)); B(w - 0.2, 0.1, 1.6, col, M4(0, 1.52, 0.28)); for (const s of [-1, 1]) for (const z of [-0.65, 0.3, 1.15]) B(0.08, 0.62, 0.1, col, M4(s * (w / 2 - 0.12), 1.2, z)); }
  else { const h = type === 'bus' ? 2.5 : 2.1; B(w, h, type === 'bus' ? L : L - 1.3, type === 'bus' ? col : WHITE, M4(0, 0.5 + h / 2, type === 'bus' ? 0 : 0.65)); if (type !== 'bus') { B(w - 0.06, 1.55, 1.5, col, M4(0, 1.2, -L / 2 + 0.75)); B(w - 0.3, 0.55, 0.06, G, M4(0, 1.6, -L / 2 + 0.01)); for (const s of [-1, 1]) { B(0.05, 0.5, 0.8, G, M4(s * (w / 2 - 0.02), 1.6, -L / 2 + 0.7)); B(0.03, 0.22, L - 1.9, col, M4(s * (w / 2 + 0.005), 1.35, 0.65)); } }
    else { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) B(0.05, 0.85, 1.2, G, M4(s * (w / 2), 2.05, -3.6 + i * 1.42)); B(w - 0.3, 1.1, 0.06, G, M4(0, 2.0, -L / 2)); B(w + 0.03, 0.18, L + 0.02, WHITE, M4(0, 1.3, 0)); } }
  for (const s of [-1, 1]) { for (const z of [-L / 2 + 0.85, L / 2 - 0.85]) { add(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 10), '#26272c', M.clone().multiply(M4(s * (w / 2 - 0.1), 0.36, z, 0, 0, H2))); add(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 6), '#c9ccd2', M.clone().multiply(M4(s * (w / 2 - 0.1), 0.36, z, 0, 0, H2))); } B(0.3, 0.16, 0.05, '#fff2c8', M4(s * (w / 2 - 0.32), 0.78, -L / 2 - 0.01), 'glow'); B(0.28, 0.14, 0.05, '#ff5a4a', M4(s * (w / 2 - 0.3), 0.8, L / 2 + 0.01), 'glow'); }
}
function street(S, rand) {                                                   // wschód: murek z siatką, chodnik, jezdnia i sklepy
  const add = (g, c, m, kind) => S.add('D', g, c, m, kind);
  for (let z = -27; z < 27; z += 3) zTypem(BETON, () => S.cham('D', 0.42, 0.75, 2.94, '#c9c0ba', M4(16.55, 0.375, z + 1.5), 0.06));
  for (let z = -27; z <= 27; z += 3) S.rod('D', V3(16.55, 0.7, z), V3(16.55, 2.3, z), 0.045, '#5b6789', 6); for (const y of [1.0, 1.42, 1.84, 2.26]) S.box('R', 0.03, y > 2 ? 0.05 : 0.02, 54, '#6d7a9c', M4(16.55, y, 0));
  const flat = (x0, x1, y, c) => S.add('D', new THREE.PlaneGeometry(x1 - x0, 130), c, M4((x0 + x1) / 2, y, 0, -H2)); flat(17.5, 20.9, 0.12, '#aca2a4'); flat(20.9, 30.1, 0.03, '#5b5966'); flat(30.1, 52, 0.12, '#aca2a4');
  for (const [x, f] of [[17.5, -1], [20.9, 1], [30.1, -1]]) S.add('D', new THREE.PlaneGeometry(130, 0.14), '#948a8e', M4(x, 0.05, 0, 0, f * H2));
  for (let z = -62; z < 62; z += 2.6) for (const x of [19.2, 31.4]) S.add('D', new THREE.PlaneGeometry(x < 20 ? 3.4 : 2.6, 0.03), '#8a8086', M4(x, 0.128, z, -H2));
  for (let z = -63; z < 63; z += 3.4) S.add('R', new THREE.PlaneGeometry(0.16, 1.7), '#f3ead9', M4(25.5, 0.042, z, -H2)); for (const zz of [-15, 15]) for (let i = 0; i < 8; i++) S.add('R', new THREE.PlaneGeometry(0.62, 2.6), '#f3ead9', M4(21.6 + i * 1.12, 0.043, zz, -H2));
  const RW = [RED, WHITE], BW = ['#2f9ac0', WHITE], CW2 = ['#7a4a34', '#f3e2c6'];
  const L = [
    [-43, { w: 9, d: 7, h: 3.4, wall: '#efe6d6', rim: '#e2493a', name: 'market', sw: 5.2, ac: 4 }], [-33.2, { w: 7, d: 6, h: 9.3, floors: 3, wall: '#e6d3b4', rim: '#cfae84', name: 'hotel', sw: 3.6, asp: 3.43 }],
    [-24.6, { w: 6.4, d: 5.6, h: 3.4, wall: '#f0e7da', rim: '#3a2b25', name: 'barber', sw: 4.2 }], [-14.8, { w: 8.6, d: 6, h: 3.5, wall: '#f4efe6', rim: '#d9402f', name: 'burgers', sw: 4.0, asp: 3.75, cols: RW, ac: 3 }],
    [-4.8, { w: 6.6, d: 5.6, h: 3.5, wall: '#eadfce', rim: '#2f8fc0', name: 'coffee', sw: 4.4, asp: 5.19, cols: BW }], [4.2, { w: 5.4, d: 5.4, h: 6.3, floors: 2, wall: '#f3f0ea', rim: '#2f7fd0', name: 'police', sw: 3.6, asp: 3.43, cols: ['#2f7fd0', WHITE] }],
    [13.6, { w: 8.2, d: 6.4, h: 6.4, floors: 2, wall: '#f3efe6', rim: '#d8cfbf', name: 'bank', sw: 3.2, asp: 2.68, ac: 3 }], [23.6, { w: 7, d: 6, h: 3.4, wall: '#f2c690', rim: '#c9402f', name: 'market', sw: 4.6, cols: CW2 }],
    [33.2, { w: 8, d: 7, h: 9.4, floors: 3, wall: '#4a4f5e', rim: '#2c313c', name: 'office', sw: 3.4, asp: 3.03, ac: 4 }], [43, { w: 7.4, d: 6, h: 3.4, wall: '#efe6d6', rim: '#2f9a9c', name: 'barber', sw: 4.2, cols: ['#2f9a9c', WHITE] }],
  ];
  zTypem(BETON, () => { for (const [z, o] of L) shop(S, 32.4 + o.d / 2, z, o, rand); });
  S.rod('D', V3(31.2, 0, -19.8), V3(31.2, 5.4, -19.8), 0.13, WHITE, 8); burger(S, 'D', 31.2, 5.4, -19.8, 1.0); for (const z of [9.6, 17.6]) for (const k of [-1, 1]) S.add('D', new THREE.CylinderGeometry(0.2, 0.22, 5.4, 8), WHITE, M4(32.0, 2.7, 13.6 + k * 1.6 + (z - 13.6) * 0.0));
  for (const [z, t, c, x, f] of [[-37, 'car', '#e0503c', 21.7, 0], [-28, 'taco', '#f2a0b4', 21.8, 0], [-7.6, 'car', '#8ccb4a', 21.7, 0], [1.4, 'car', '#4a9fdc', 21.7, 0], [20.6, 'van', '#e8743a', 21.8, 0], [30, 'bus', '#5fb4dc', 21.9, 0], [-10, 'car', '#f0c84a', 29.4, 1], [7.4, 'car', '#3a4468', 29.4, 1], [27, 'car', '#e9e4d8', 29.4, 1]]) { vehicle(add, t, c, M4(x, 0.04, z, 0, f ? PI : 0)); const l = { car: 3.7, van: 5, bus: 8.8, taco: 5.2 }[t]; S.add('D', new THREE.PlaneGeometry(2.3, l + 0.5), '#403e4c', M4(x + 0.25, 0.045, z, -H2)); }
  for (const z of [-22, -6, 10, 26]) lamp(S, 20.4, z, 1); for (const z of [-30, -12, 6, 22]) lamp(S, 30.8, z, -1);
  // przystanek, kosze, hydrant, skrzynka, automaty
  { const z = 12.2; S.box('D', 1.5, 0.1, 3.6, '#2f7fd0', M4(19.4, 2.5, z)); for (const k of [-1.7, 1.7]) S.rod('D', V3(18.8, 0, z + k), V3(18.8, 2.5, z + k), 0.05, STEEL, 5); S.cham('D', 0.5, 0.08, 2.4, WOOD[1], M4(19.0, 0.5, z), 0.02); S.box('D', 0.05, 1.7, 3.3, '#a9c6d8', M4(18.72, 1.4, z)); }
  for (const [z, c] of [[-19, '#3f8f52'], [-18.2, '#5a6276']]) { S.cham('D', 0.6, 0.9, 0.6, c, M4(18.4, 0.55, z), 0.05); S.cham('D', 0.68, 0.12, 0.68, shade(c, 1.2), M4(18.4, 1.04, z), 0.03); }
  S.add('D', new THREE.CylinderGeometry(0.15, 0.18, 0.7, 8), '#d9402f', M4(20.3, 0.45, 3.4)); S.add('D', new THREE.SphereGeometry(0.17, 8, 4, 0, PI * 2, 0, H2), '#d9402f', M4(20.3, 0.8, 3.4)); S.box('D', 0.5, 0.12, 0.12, '#e9e4d8', M4(20.3, 0.6, 3.4));
  for (const [z, c] of [[-1.5, '#3f5fd0'], [-0.4, '#e0503c']]) { S.cham('D', 0.7, 1.8, 0.9, c, M4(31.6, 1.0, z), 0.05); S.box('D', 0.03, 1.0, 0.6, '#bfe6f2', M4(31.24, 1.25, z), 'glow'); }
  // drzewka miejskie i kwietniki
  for (const z of [-36, -29, -19, -9.6, 0, 8.6, 18.6, 28.2, 38]) { const x = 30.6, hh = 2 + rand(); S.rod('D', V3(x, 0, z), V3(x, hh, z), 0.13, '#7a5238', 6, 0.09); for (let i = 0; i < 3; i++) zTypem(TKANINA, () => S.add('D', korona(1.05 - i * 0.14, rand), pick(rand, [...LEAF, '#d99a3c']), M4(x + (rand() - 0.5) * 0.9, hh + 0.5 + i * 0.55, z + (rand() - 0.5) * 0.9, 0, rand() * 6))); }
  // druga linia zabudowy
  for (let i = 0; i < 12; i++) { const z = -62 + i * 11.2, h = 9 + rand() * 13, w = 8 + rand() * 3, c = ['#b9c0dc', '#d9c3c4', '#a3b4d0', '#cfcada', '#c2a9b8', '#aebfca'][i % 6]; zTypem(BETON, () => { S.box('D', 9, h, w, c, M4(48, h / 2, z)); S.box('D', 9.4, 0.5, w + 0.4, shade(c, 0.8), M4(48, h, z)); }); for (let f = 1; f < h / 3 - 0.4; f++) for (let k = 0; k < 3; k++) S.box('R', 0.05, 1.3, 1.2, rand() < 0.35 ? '#ffd58a' : '#5a6480', M4(43.47, f * 3 + 0.9, z + (k - 1) * w * 0.29), rand() < 0.3 ? 'glow' : undefined); }
}
// zaplecze za spawnem: rzędy kontenerów, hala i żuraw wieżowy (dla obu stron podobne, inne kolory)
function backyard(S, rand) {
  const cols = [ORANGE, BLUE, CREAM, GREY, TEAL, RED, NAVY, '#8f97a8', '#d9a441'], hs = [2, 3, 2, 3, 2];
  for (let i = 0; i < 5; i++) for (let l = 0; l < hs[i]; l++) { const c = pick(rand, cols), x = -12.9 + i * 6.45 + (l ? (rand() - 0.5) * 0.7 : 0); const f = rand() < 0.5; const q = f ? 1 : -1, v = (i * 3 + l * 5 + (S.s > 0 ? 0 : 2)) % 7, top = l === hs[i] - 1; container(S, 'D', x, l * CH, -28.75, f ? 0 : PI, c, { art: v === 0 && c !== CREAM ? [['cargo', 2.8, 0, 1.35, q]] : [], only: q, detail: i === 0 || i === 4 });
    const g = scianaK(S, { x0: x - CL / 2, x1: x + CL / 2, z0: -28.75 - CW / 2, z1: -28.75 + CW / 2 }, 'z+', l);
    if (top && i % 2) pnacze(S, g.sc, i === 1 ? -2.8 : 0.9, i === 1 ? -0.9 : 2.8, CH, 4.4, rand, { bok: i === 1 ? -1 : 1, n: 13, lisc: 0.17 }); else if (top) plandeka(S, g.sc, -1.6 + i * 0.2, 1.4 + i * 0.2, CH, 1.3, ['#5f8f6a', '#d8cfae', '#4f86b0'][i / 2], rand);
    if (l === 0) { if (i === 0 || i === 3) { lina(S, g.sc, [[-1.9, 2.2], [0, 2.25], [1.9, 2.2]], 0.3); opona(S, g.sc, -0.95, 0.95); opona(S, g.sc, 0.95, 0.95); } else if (i === 2) siec(S, g.sc, -2.3, 0.4, CH - 0.2, 1.4, rand); else g.plakaty([['zuraw', 0.75, i === 1 ? 0.5 : -0.6, 1.45, 0.04], ['ryba', 0.72, i === 1 ? 1.35 : 0.25, 1.38, -0.04]]); } else if (!top && v % 2) for (const u of [-1.7, 1.7]) pas(S, g.sc, u, 0.1, CH - 0.05); }
  for (const x of [-8.3, 8.3]) ivy(S, x, CH * 3, -27.6, rand, { n: 9, sx: 0.8, sz: 0.2 });
  for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { const n = 1 + Math.floor(rand() * 4) + (j > 0 ? 1 : 0); for (let l = 0; l < n; l++) if (j === 0 || l >= n - 2) container(S, 'D', -18 + i * 6.5 + (j % 2) * 2, l * CH, -34.5 - j * 3.4, 0, pick(rand, cols), { far: true }); }
  // hala z wielkimi płytami i bramą
  const hz = -56; S.box('D', 34, 11, 14, '#9fb2c8', M4(8, 5.5, hz)); for (let i = 0; i <= 6; i++) S.box('D', 0.5, 11.2, 0.5, '#6f86a8', M4(-9 + i * 5.67, 5.6, hz + 7)); S.box('D', 35, 0.8, 15, '#4f6a94', M4(8, 11.2, hz)); S.box('D', 34.2, 1.6, 0.2, '#e8d9bf', M4(8, 8.6, hz + 7.1)); for (const x of [-1, 13]) { S.box('D', 5, 5.4, 0.3, '#d9702f', M4(x, 2.7, hz + 7.1)); for (let k = 0; k < 7; k++) S.box('R', 5, 0.08, 0.05, '#b2561f', M4(x, 0.6 + k * 0.75, hz + 7.28)); }
}
function towerCrane(S, x, z, h, yaw, col, rand) {                            // żuraw wieżowy z kratownicy
  const w = 1.5, st = 2.2, T = (a, b, r = 0.1) => S.rod('D', a, b, r, col, 3), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * w / 2, b * w / 2]); S.box('D', 5, 1.2, 5, '#8c8488', M4(x, 0.4, z));
  for (const [a, b] of c) S.rod('D', V3(x + a, 0, z + b), V3(x + a, h, z + b), 0.14, col, 4); for (let y = 1; y < h - 1; y += st) for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; T(V3(x + p[0], y, z + p[1]), V3(x + q[0], y + st, z + q[1]), 0.07); }
  const D = V3(Math.cos(yaw), 0, Math.sin(yaw)), N = V3(-D.z, 0, D.x), P = (l, u, s) => V3(x, h + u, z).addScaledVector(D, l).addScaledVector(N, s), J = 26;
  for (const s of [-0.6, 0.6]) T(P(-9, 0.6, s), P(J, 0.6, s), 0.12); T(P(1, 2, 0), P(J, 1.7, 0), 0.12); for (let l = 1; l < J; l += 2) for (const s of [-0.6, 0.6]) { T(P(l, 0.6, s), P(l + 1, 1.95, 0), 0.05); T(P(l + 1, 1.95, 0), P(l + 2, 0.6, s), 0.05); }
  T(P(0, 0, 0), P(0, 6, 0), 0.25); T(P(0, 6, 0), P(J * 0.7, 1.9, 0), 0.05); T(P(0, 6, 0), P(-8, 0.7, 0), 0.05); S.box('D', 2.2, 2, 2.2, '#8f97a8', M4(P(-8, 0, 0).x, h, P(-8, 0, 0).z, 0, -yaw)); S.cham('D', 1.6, 1.8, 1.6, WHITE, M4(P(1.2, 0, 1.2).x, h - 0.4, P(1.2, 0, 1.2).z, 0, -yaw), 0.1);
  const hk = P(16 + rand() * 5, 0, 0); S.rod('D', V3(hk.x, h + 0.5, hk.z), V3(hk.x, h - 9, hk.z), 0.05, DARK, 3); S.add('D', new THREE.CylinderGeometry(1.0, 1.2, 1.2, 8), '#7b7f8c', M4(hk.x, h - 9.6, hk.z)); S.box('R', 0.5, 0.5, 0.5, '#ff5a4a', M4(x, h + 6.3, z), 'glow');
}
// suwnica nabrzeżowa nad środkiem mapy: nogi poza polem gry, belki rzucają cień na plac; ładunek kołysze się (themePort)
const GANTRY = { x0: -18.9, x1: 18.6, z: 5.2, h: 13.4 };
function gantry(S) {
  const { x0, x1, z, h } = GANTRY, Y = '#e8a236', B = '#465273', c = (w, hh, d, col, x, y, zz, rx = 0, rz = 0) => S.cham('D', w, hh, d, col, M4(x, y, zz, rx, 0, rz), 0.08);
  for (const x of [x0, x1]) { for (const s of [-1, 1]) { c(0.75, h - 1.2, 0.75, Y, x, (h - 1.2) / 2 + 1, s * z); c(1.1, 0.9, 2.6, B, x, 0.62, s * z); for (const k of [-0.8, 0.8]) S.add('D', new THREE.CylinderGeometry(0.36, 0.36, 0.4, 10), '#2c2d34', M4(x, 0.36, s * z + k, 0, 0, H2)); S.decal('hazard', 0.7, 1.5, M4(x + (x < 0 ? 0.38 : -0.38), 2.4, s * z, 0, x < 0 ? H2 : -H2)); } c(0.6, 0.7, 2 * z, Y, x, h * 0.45, 0); c(0.8, 0.9, 2 * z + 1.4, Y, x, h, 0); for (const s of [-1, 1]) S.rod('D', V3(x, h * 0.45, 0), V3(x, h - 0.3, s * (z - 0.3)), 0.13, Y, 5); }
  for (const s of [-1, 1]) { c(x1 - x0 + 18, 0.95, 0.6, Y, (x0 + x1) / 2 - 7, h + 0.9, s * 1.7); S.box('D', x1 - x0 + 18, 0.06, 0.8, '#6d7a9c', M4((x0 + x1) / 2 - 7, h + 1.42, s * 2.4)); for (const q of [0.5, 1]) S.box('D', x1 - x0 + 18, 0.04, 0.04, '#6d7a9c', M4((x0 + x1) / 2 - 7, h + 1.42 + q, s * 2.78)); }
  for (let x = x0 - 15; x < x1 + 2; x += 3) S.box('D', 0.3, 0.3, 3.4, shade(Y, 0.85), M4(x, h + 0.9, 0)); S.rod('D', V3(x0, h + 0.5, 0), V3(x0, h + 7, 0), 0.24, Y, 6); S.rod('D', V3(x0, h + 7, 0), V3(x0 - 15, h + 1.4, 0), 0.07, Y, 4); S.rod('D', V3(x0, h + 7, 0), V3(x1 - 4, h + 1.4, 0), 0.07, Y, 4); c(3, 2.3, 3, WHITE, x1 - 3.4, h + 2.5, 0); for (const q of [1, -1]) S.decal('cargo', 3.2, 0.89, M4(q * -6.5, h + 0.92, q * 2.01, 0, q > 0 ? 0 : PI));
}
// ruchome części dla themePort: ładunek suwnicy (wózek, liny, kontener), burger i kubek kręcące się nad mostem
function movingParts(root) {
  const SOLID = gladkie(), keep = K.D, make = (name, fn) => { K.D = new Kit(); const grp = new THREE.Group(); grp.name = name; fn(new Side(1)); const m = new THREE.Mesh(K.D.geometry('solid'), SOLID); m.castShadow = true; m.receiveShadow = true; m.userData.deco = true; grp.add(m); root.add(grp); return grp; };
  const saveR = K.R; K.R = K.D; 
  const load = make('port-ladunek', (S) => { K.R = K.D; S.cham('D', 5.2, 0.35, 2.3, '#e8a236', M4(0, -2.2, 0), 0.06); for (const a of [-1, 1]) for (const b of [-1, 1]) S.rod('D', V3(a * 1.1, 0, b * 1.2), V3(a * 2.2, -2.1, b * 0.95), 0.035, DARK, 4); container(S, 'D', 0, -2.38 - CH, 0, 0, '#d9553f', { code: false }); }); load.position.set(0, GANTRY.h + 0.5, 0);
  const trolley = make('port-wozek', (S) => { K.R = K.D; S.cham('D', 3.4, 0.8, 4.2, '#465273', M4(0, 0, 0), 0.08); }); trolley.position.set(0, GANTRY.h + 1.0, 0);
  const bg = make('port-obrot', (S) => { K.R = K.D; burger(S, 'D', 0, 0, 0, 0.75); }); bg.position.set(2.1, CH * 2 + 1.25, 0); const cp = make('port-obrot', (S) => { K.R = K.D; cup(S, 'D', 0, 0, 0, 0.52); }); cp.position.set(-2.1, CH * 2 + 1.2, 0);
  K.D = keep; K.R = saveR;
}

// ======================================================================================================
export function buildPort() {
  const rand = rng(20261227), root = new THREE.Group(); root.name = 'Port';
  atlas(); K.H = new Kit(); K.D = new Kit(); K.R = new Kit(); K.F = new Kit(); K.L = new Kit(true); K.LF = new Kit(true); DEC = []; FAR = false;
  for (const m of ground()) root.add(m);
  root.add(paint(rand));
  const C = new Side(1); bridge(C, rand); table(C, rand); for (const l of LADDERS) ladder(C, l);
  side(1, rand); side(-1, rand);
  quay(C, rand); gantry(C); FAR = true; street(C, rand); backyard(C, rand); backyard(new Side(-1), rand);
  for (const x of [-2.1, 2.1]) C.rod('D', V3(x, CH * 2, 0), V3(x, CH * 2 + 1.3, 0), 0.07, '#5b6376', 6);
  towerCrane(C, -9, -66, 34, 0.5, '#d98e2b', rand); towerCrane(C, 26, 74, 30, 3.6, '#d98e2b', rand); towerCrane(C, 62, -34, 38, 2.4, '#c9503f', rand); FAR = false;
  movingParts(root);
  // delikatne ściemnienie przy ziemi (wypalone w kolorach) – bryły nie „wiszą” na płaskim świetle
  const ao = (g) => { if (!g) return g; const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 1 || y < -0.05) continue; const f = 0.74 + 0.26 * smooth(0, 0.9, y); c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f); } return g; };
  // spody brył stojących na ziemi nigdy nie są widoczne (a przy dwustronnym materiale przebijałyby spod podłogi) – wypadają z siatki
  const cut = (g) => {
    if (!g) return g; const p = g.attributes.position.array, keep = []; for (let i = 0; i < p.length; i += 9) if (!(p[i + 1] < 0.07 && p[i + 4] < 0.07 && p[i + 7] < 0.07 && Math.abs(p[i + 1] - p[i + 4]) < 1e-3 && Math.abs(p[i + 1] - p[i + 7]) < 1e-3 && (p[i + 5] - p[i + 2]) * (p[i + 6] - p[i]) - (p[i + 3] - p[i]) * (p[i + 8] - p[i + 2]) < 0)) keep.push(i / 3);
    for (const n of Object.keys(g.attributes)) { const a = g.attributes[n], s = a.itemSize, o = new Float32Array(keep.length * 3 * s); keep.forEach((v, k) => o.set(a.array.subarray(v * s, (v + 3) * s), k * 3 * s)); g.setAttribute(n, new THREE.BufferAttribute(o, s)); } return g;
  };
  const SOLID = gladkie(), { GLOW } = mats();
  const add = (geo, mat, deco, shadow) => { if (!geo) return; const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = true; m.userData.deco = deco; root.add(m); };
  // ozdoby i tło pocięte na sektory – karta pomija te, które są poza kadrem (cała mapa w jednej siatce rysowałaby się także za plecami)
  const sektory = (g) => {
    if (!g) return []; const p = g.attributes.position.array, B = new Map(); for (let t = 0; t < p.length / 9; t++) { const i = t * 9, x = (p[i] + p[i + 3] + p[i + 6]) / 3, z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3, k = x > HX + 0.4 ? (z < -14 ? 'w1' : z < 14 ? 'w2' : 'w3') : z < -HZ ? 'n' : z > HZ ? 's' : (x < 0 ? 'a' : 'b') + (z < 0 ? 1 : 2); let l = B.get(k); if (!l) B.set(k, (l = [])); l.push(t); }
    return [...B.values()].map((l) => { const o = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) { const a = g.attributes[n], s = a.itemSize * 3, q = new Float32Array(l.length * s); l.forEach((t, k) => q.set(a.array.subarray(t * s, (t + 1) * s), k * s)); o.setAttribute(n, new THREE.BufferAttribute(q, a.itemSize)); } o.computeBoundingSphere(); return o; });
  };
  add(ao(cut(K.H.geometry('solid'))), SOLID, false, true); root.children[root.children.length - 1].renderOrder = -1; for (const g of sektory(ao(cut(K.D.geometry('solid'))))) add(g, SOLID, true, true); for (const g of sektory(cut(K.R.geometry('solid')))) add(g, SOLID, true, false); for (const g of sektory(ao(cut(K.F.geometry('solid'))))) add(g, SOLID, true, false);
  for (const g of [...sektory(K.L.geometry('solid')), ...sektory(K.LF.geometry('solid'))]) add(g, lisciaste(), true, false);
  for (const k of ['H', 'D', 'R', 'F']) add(K[k].geometry('glow'), GLOW, true, false);
  for (const g of sektory(mergeGeometries(DEC, false))) { const d = new THREE.Mesh(g, ATLAS); d.receiveShadow = true; d.castShadow = false; d.userData.deco = true; d.renderOrder = 1; root.add(d); }
  K.H = K.D = K.R = K.F = K.L = K.LF = null; DEC = []; CHC.clear(); COC.clear();
  return root;
}
