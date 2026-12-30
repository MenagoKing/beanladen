// Wygląd mapy SAKURA (1v1): nocna diorama low poly – fioletowe, ciosane skały, świecące źródła i wielkie drzewo o świecących liściach.
// Układ, kolizje i spawny są w zrodla/sakura-data.js – grafika używa tych samych liczb, więc siedzi dokładnie w bryłach kolizji.
// Jak to działa:
//  • strona A jest budowana raz i obracana o 180° na stronę B (jak kolizje); środek (pień, kopiec) jest wspólny,
//  • światło wody, liści i latarni jest WYPIEKANE raz przy budowie w wierzchołkach (atrybut aGlow: kolor × spadek × kąt × cień od brył),
//    więc w grze nie ma dodatkowych świateł (shadery innych map zostają bez zmian, a kosztu na klatkę prawie nie ma),
//  • powierzchnie nie mają faktur: każda ścianka ma jeden kolor i prawie jednolite światło (flatten), a poświatę daje zrodla/blask.js i miękkie plamki.
// Siatki oznaczone userData.deco nie biorą udziału w trafieniach. Niebo, dalekie dioramy i płatki: themeSakura w zrodla/klimaty.js.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { HX, HZ, LAND, WATER, BASIN, POOL, FALL, RIDGE, TREE, STEPS, STAIR, STAIRS, CHEEKS, STONES, ROCKS, OBJECTS, SOLIDS, baseY } from './sakura-data.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rng = (s) => { const f = () => (s = (s * 16807) % 2147483647) / 2147483647; f.set = (v) => { s = v; }; f.get = () => s; return f; };
const sat = (x) => Math.max(0, Math.min(1, x)), sstep = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const _c = new THREE.Color();
const lin = (hex) => { _c.set(hex); return [_c.r, _c.g, _c.b]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const pal = (...l) => l.map(lin);
const pick = (rand, l) => l[Math.floor(rand() * l.length)];

// ---------------- kolory z obrazka: śliwkowe skały z różowymi wierzchami, brunatny grunt, kremowe liście, czerwone kwiaty ----------------
const ROCK_TOP = pal('#d9a0b0', '#cc92a8', '#e0adb6', '#c388a2'), ROCK_SIDE = pal('#a96c8b', '#9d6184', '#b47892', '#92577d'), ROCK_LOW = pal('#7c4a70', '#714268', '#875477');
const ROCK_ROSE = lin('#c9708c'), ROCK_VIOLET = lin('#74528f');
const MOSS = pal('#7b4a62', '#8b5468', '#6c4259'), SHORE = pal('#5f3f66', '#6c4a72', '#54375c');
const SOIL = pal('#ad7359', '#a16a52', '#b87e61', '#956048', '#a9745c'), SOIL_DARK = pal('#965c49', '#8a5344'), PATH = pal('#d8a07a', '#cf9670', '#e0ab85');
const SLAB = pal('#5b3b40', '#51343b', '#654347', '#4a2f38'), SLAB_LOW = pal('#3c2633', '#34212f');
const BARK = pal('#6a3440', '#5e2d3a', '#763d47', '#55283a'), WOOD_CUT = pal('#d39a78', '#c78c6c');
const STONE = pal('#9a86a6', '#8f7b9c', '#a693b0'), RED = pal('#c5323f', '#b52b3a', '#d13d47'), CAP = pal('#33203f', '#3b2648'), WOOD = pal('#8a4d44', '#7d443f', '#96564a');
const PINE = pal('#3b2a45', '#33243e', '#45304a', '#4c3444'), TUFT = pal('#6a4052', '#5c384c', '#7a4a55');
const PINE_TIP = lin('#7d5f86');
const EDGE_ROCK = pal('#6a4a72', '#5f4168', '#75527c', '#553a5f'), FLAG = pal('#b99aa6', '#ad8d9b', '#c5a7b0', '#a3838f');
const PETAL_W = pal('#8474d6', '#7565cc', '#9384de');

// ---------------- bufor trójkątów: jeden wpis = jedna widoczna ścianka (p: 9 liczb, n: normalna, c: kolor) ----------------
// Duże ścianki nie są dzielone: światło liczy się w kilku punktach ścianki i uśrednia (bake), więc karta rysuje najmniej, ile się da.
const EDGE = 1.05;                                            // odstęp próbek światła na dużych ściankach (m)
class Buf {
  constructor() { this.p = []; this.n = []; this.c = []; this.hulls = []; }      // hulls: otoczki skał (płaszczyzny), do wycinania ścianek schowanych w środku
  tri(a, b, c, col) {
    const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); if (l < 1e-9) return;
    this.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); this.n.push(nx / l, ny / l, nz / l); this.c.push(col[0], col[1], col[2]);
  }
  triOut(a, b, c, col, ref) {                 // ściana zwrócona od punktu ref
    const n = V().subVectors(b, a).cross(V().subVectors(c, a)), m = V().add(a).add(b).add(c).multiplyScalar(1 / 3).sub(ref); if (n.dot(m) < 0) this.tri(a, c, b, col); else this.tri(a, b, c, col);
  }
  out(T) { for (const [a, b, c, col, ref] of T) this.triOut(a, b, c, col, ref); }   // [[a, b, c, kolor, punkt w środku], …]
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  geo(g, col, m) {                            // geometria three.js; col: kolor albo funkcja (środek, normalna) -> kolor
    const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, T = []; if (m) { P.needsUpdate = true; q.applyMatrix4(m); }
    for (let i = 0; i < P.count; i += 3) {
      const a = V().fromBufferAttribute(P, i), b = V().fromBufferAttribute(P, i + 1), c = V().fromBufferAttribute(P, i + 2);
      if (typeof col === 'function') { const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); T.push([a, b, c, col((a.y + b.y + c.y) / 3, n)]); } else T.push([a, b, c, col]);
    }
    for (const t of T) this.tri(...t);
  }
  box(cx, cy, cz, w, h, d, col, ry = 0, rx = 0, rz = 0) { this.geo(new THREE.BoxGeometry(w, h, d), col, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(cx, cy, cz)); }
}
// Wyrzuca ścianki, których nie widać: całe wewnątrz innej skały albo pod gruntem. floor(x, z) = wysokość gruntu.
function cull(buf, hulls, floor) {
  const n = buf.p.length / 9, P = [], N = [], C = [], p = buf.p;
  for (let t = 0; t < n; t++) {
    const q = p.slice(t * 9, t * 9 + 9); const low = buf.n[t * 3 + 1] < -0.6 ? 0.02 : -0.14; let hid = true; for (let e = 0; e < 9 && hid; e += 3) hid = q[e + 1] < floor(q[e], q[e + 2]) + low;     // spody kamieni i wszystko, co zakopane
    if (!hid) { const x0 = Math.min(q[0], q[3], q[6]), x1 = Math.max(q[0], q[3], q[6]), z0 = Math.min(q[2], q[5], q[8]), z1 = Math.max(q[2], q[5], q[8]), y1 = Math.max(q[1], q[4], q[7]);
      for (const h of hulls) { if (x0 < h.b[0] || x1 > h.b[2] || z0 < h.b[1] || z1 > h.b[3] || y1 > h.b[4]) continue; if (h.pl.every(([a, b, c, d]) => a * q[0] + b * q[1] + c * q[2] < d && a * q[3] + b * q[4] + c * q[5] < d && a * q[6] + b * q[7] + c * q[8] < d)) { hid = true; break; } } }
    if (hid) continue; P.push(...q); N.push(buf.n[t * 3], buf.n[t * 3 + 1], buf.n[t * 3 + 2]); C.push(buf.c[t * 3], buf.c[t * 3 + 1], buf.c[t * 3 + 2]);
  }
  buf.p = P; buf.n = N; buf.c = C;
}
// punkt w środku skały (otoczki w Buf są zmniejszone o 2–12 cm); stronę B liczymy obrotem
const wSkale = (hulls, x, y, z) => hulls.some((h) => x > h.b[0] && x < h.b[2] && z > h.b[1] && z < h.b[3] && y < h.b[4] && h.pl.every(([a, b, c, d]) => a * x + b * y + c * z < d));
// od punktu o wewnątrz otoczki h, w kierunku d: punkt na powierzchni skały
const naSkale = (h, o, d) => { let t = 9; for (const [a, b, c, e] of h.pl) { const k = a * d.x + b * d.y + c * d.z; if (k > 1e-4) t = Math.min(t, (e + 0.12 - (a * o.x + b * o.y + c * o.z)) / k); } return o.clone().addScaledVector(d, Math.max(0, t)); };
const PUSTY = { out() {} };                                     // zużywa losowania starego kształtu, żeby reszta mapy się nie przesunęła
const tint = (rand, c, k = 0.07) => { const f = 1 + (rand() - 0.5) * 2 * k; return [c[0] * f, c[1] * f, c[2] * f]; };

// Łamie długie krawędzie otoczki i lekko przesuwa ich środki: do 4 cm na zewnątrz, do 8 cm w głąb bryły.
function facet(T, cx, cz, y0, S = 1.15) {
  const out = [], M = (p, q) => { const x = (p.x + q.x) / 2, y = (p.y + q.y) / 2, z = (p.z + q.z) / 2, L = Math.min(1, p.distanceTo(q) / 2), l = Math.hypot(x - cx, z - cz) || 1, k = (hash(x * 3.1 + y * 1.7, z * 2.3 - y) - 0.67) * 0.12 * L, h = y > y0 + 0.25 ? (hash(z * 1.9, x * 2.7 + y) - 0.75) * 0.1 * L : 0; return V(x + ((x - cx) / l) * k, y + h, z + ((z - cz) / l) * k); };
  const go = (a, b, c, k) => {
    const ab = a.distanceTo(b) > S, bc = b.distanceTo(c) > S, ca = c.distanceTo(a) > S; if (k > 1 || !(ab || bc || ca)) { out.push([a, b, c]); return; }
    const d = ab && M(a, b), e = bc && M(b, c), f = ca && M(c, a), r = (x, y, z) => go(x, y, z, k + 1);
    if (ab && bc && ca) { r(a, d, f); r(d, b, e); r(f, e, c); r(d, e, f); }
    else if (ab && bc) { r(d, b, e); r(a, d, e); r(a, e, c); } else if (bc && ca) { r(f, e, c); r(a, b, e); r(a, e, f); } else if (ca && ab) { r(a, d, f); r(d, b, c); r(d, c, f); }
    else if (ab) { r(a, d, c); r(d, b, c); } else if (bc) { r(a, b, e); r(a, e, c); } else { r(a, b, f); r(f, b, c); }
  };
  for (const [a, b, c] of T) go(a, b, c, 0); return out;
}
function hull(K, T, m) {                                        // zapamiętuje otoczkę zmniejszoną o m (fasetki mogą wchodzić w głąb bryły)
  const pl = new Map(), b = [99, 99, -99, -99, -99]; for (const [p, q, r] of T) { const n = q.clone().sub(p).cross(r.clone().sub(p)).normalize(), d = n.dot(p); pl.set([n.x, n.y, n.z, d].map((v) => Math.round(v * 200)).join(), [n.x, n.y, n.z, d - m]); for (const v of [p, q, r]) { b[0] = Math.min(b[0], v.x); b[1] = Math.min(b[1], v.z); b[2] = Math.max(b[2], v.x); b[3] = Math.max(b[3], v.z); b[4] = Math.max(b[4], v.y); } }
  K.hulls.push({ pl: [...pl.values()], b });
}
// ---------------- naturalna płyta stopnia: nieregularny obrys, załamana krawędź z przodu, tył schowany pod następnym stopniem ----------------
// P(u, v, y): u wzdłuż stopnia, v w głąb (0 = przód). Wierzch jest równo z kolizją, żeby stopy nie wisiały i nie tonęły.
const STEP_TOP = pal('#c595a6', '#b7869c', '#cda0ab', '#ab7c96'), STEP_EDGE = pal('#d8a9b2', '#cf9cac');
function slab(K, P, u0, u1, v0, v1, top, h, rand) {
  const w = u1 - u0, cl = Math.min(0.22, w * 0.2), a = () => cl * (0.35 + rand() * 0.9), n = w > 1.3 ? 3 : w > 0.7 ? 2 : 1, O = [[u0, v0 + a() * 0.8], [u0 + a(), v0 + rand() * 0.03]];
  for (let i = 1; i < n; i++) O.push([u0 + (w * (i + (rand() - 0.5) * 0.4)) / n, v0 - 0.02 - rand() * 0.05]);
  O.push([u1 - a(), v0 + rand() * 0.03], [u1, v0 + a() * 0.8], [u1 - rand() * 0.04, v1], [u0 + rand() * 0.04, v1]);
  const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, pts = [], ch = 0.05 + rand() * 0.03, ti = (rand() - 0.5) * 0.016;
  for (const [u, v] of O) { const back = v > cv, s = 0.055 + rand() * 0.03, du = Math.sign(cu - u) * s, dv = back ? 0 : s; pts.push(P(u + Math.sign(cu - u) * 0.02, v + (back ? 0 : 0.03 + rand() * 0.03), top - h), P(u, v, top - ch - rand() * 0.015), P(u + du, v + dv, top + (ti * (u - cu)) / w)); }
  const g = new ConvexGeometry(pts), Q = g.attributes.position, T = []; for (let i = 0; i < Q.count; i += 3) T.push([0, 1, 2].map((k) => V().fromBufferAttribute(Q, i + k)));
  hull(K, T, 0.015); const c0 = pick(rand, STEP_TOP);
  for (const [p, q, r] of T) { const ny = q.clone().sub(p).cross(r.clone().sub(p)).normalize().y; K.tri(p, q, r, ny > 0.93 ? tint(rand, c0, 0.035) : ny > 0.2 ? tint(rand, pick(rand, STEP_EDGE), 0.06) : tint(rand, mix(pick(rand, ROCK_SIDE), pick(rand, ROCK_LOW), 0.35), 0.1)); }
}
// ---------------- ciosana skała: otoczka wypukła punktów na ścianach bryły kolizji (ścięte krawędzie, duże fasetki) ----------------
function rock(K, [x0, y0, z0, x1, y1, z1], rand, { out = 0.05, flat = false, bury = 0.12, cols = null, plates = null, tight = false, corner = null } = {}) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, pts = [], cut = Math.min(w, d) * (corner ?? (flat ? 0.16 : 0.27)), ins = flat ? 0.05 : Math.min(tight ? 0.1 : 0.22, Math.min(w, d) * 0.14);
  const C4 = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a, b, flat ? 1 : 0.4 + rand() * 0.95]), tx = (rand() - 0.5) * 2, tz = (rand() - 0.5) * 2, warm = rand();   // każda skała ma własne ścięcia rogów, pochylenie wierzchu i odcień
  const ring = (y, grow, jy) => {              // obrys prostokąta ze ściętymi rogami
    const X = w / 2 + grow, Z = d / 2 + grow;
    for (const [sx, sz, q] of C4) { const a = cut * q * (0.75 + rand() * 0.5), b = cut * q * (0.75 + rand() * 0.5), dy = jy * (0.35 * rand() + 0.65 * sat(0.5 + (sx * tx + sz * tz) * 0.5));
      pts.push(V(cx + sx * X, y - dy, cz + sz * (Z - a)), V(cx + sx * (X - b), y - dy - rand() * jy * 0.2, cz + sz * Z)); }
    if (w > 1.6) for (const s of [1, -1]) pts.push(V(cx + (rand() - 0.5) * w * 0.4, y - rand() * jy, cz + s * (Z + rand() * 0.05)));
    if (d > 1.6) for (const s of [1, -1]) pts.push(V(cx + s * (X + rand() * 0.05), y - rand() * jy, cz + (rand() - 0.5) * d * 0.4));
  };
  ring(y0 - bury, out, 0);
  if (!flat) { ring(y0 + h * (0.3 + rand() * 0.12), out * 0.5 - rand() * 0.04, h * 0.12); ring(y0 + h * (0.74 + rand() * 0.08), -ins * 0.35, h * 0.14); }
  ring(y1, -ins, flat ? 0 : Math.min(0.34, h * 0.14)); if (!flat) pts.push(V(cx + (rand() - 0.5) * w * 0.3, y1, cz + (rand() - 0.5) * d * 0.3));
  if (!flat && Math.max(w, d) < 0.9) { const q = pts.length, k = Math.round((q - 1) / 4); pts.splice(0, q, ...pts.filter((_, i) => (i < k ? i % 2 === 0 : i < 2 * k ? false : i < 3 * k ? true : i % 2 === 1))); }     // małe kamienie: połowa ścianek wystarczy
  const g = new ConvexGeometry(pts), P = g.attributes.position, T = []; for (let i = 0; i < P.count; i += 3) T.push([0, 1, 2].map((k) => V().fromBufferAttribute(P, i + k)));
  hull(K, T, flat ? 0.02 : 0.12);
  for (const [a, b, c] of flat ? T : facet(T, cx, cz, y0)) {
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), y = (a.y + b.y + c.y) / 3; let q;
    if (cols) q = tint(rand, pick(rand, cols), 0.1);
    else { const t = sat((y - y0) / Math.max(0.3, h)); q = n.y > 0.62 ? pick(rand, ROCK_TOP) : mix(pick(rand, ROCK_LOW), pick(rand, ROCK_SIDE), sat(t * 1.5 + n.y * 0.5));
      const u = rand(); if (u < 0.16) q = mix(q, ROCK_ROSE, 0.42); else if (u > 0.84) q = mix(q, ROCK_VIOLET, 0.42);      // pojedyncze ścianki wpadają w róż albo fiolet
      q = tint(rand, [q[0] * (0.93 + warm * 0.13), q[1] * (0.95 + warm * 0.08), q[2] * (1.09 - warm * 0.2)], 0.1); }
    K.tri(a, b, c, q);
  }
  if (plates && h > 0.8) for (let i = 0, n = 1 + Math.floor(rand() * 2 + w * d * 0.12); i < n; i++) {   // odłupane płyty na ścianach (wystają do 13 cm)
    const ax = rand() < w / (w + d), s = rand() < 0.5 ? 1 : -1, L = ax ? w : d, l = L * (0.28 + rand() * 0.3), a = (rand() - 0.5) * (L - l) * 0.9, g = 0.05 + rand() * 0.08, t = y0 + h * (0.22 + rand() * 0.6);
    if (ax) rock(plates, [cx + a - l / 2, y0, cz + s * d / 2 - (s > 0 ? 0.45 : g), cx + a + l / 2, t, cz + s * d / 2 + (s > 0 ? g : 0.45)], rand, { bury: 0.05 });
    else rock(plates, [cx + s * w / 2 - (s > 0 ? 0.45 : g), y0, cz + a - l / 2, cx + s * w / 2 + (s > 0 ? g : 0.45), t, cz + a + l / 2], rand, { bury: 0.05 });
  }
}
// jak rock, ale zużywa losowania bryły o wymiarach stare: poprawka kształtu nie przesuwa reszty mapy
function rockJak(K, stare, nowe, rand, o) { const a = rand.get(); rock(new Buf(), stare, rand, o); const b = rand.get(); rand.set(a); rock(K, nowe, rand, o); rand.set(b); }
// głaz = zrośnięta grupa 2–4 brył wypełniających tę samą bryłę kolizji: nieregularna grań zamiast jednego „klocka”.
// Niższe szczyty są zawsze powyżej głowy stojącego gracza (wysokie skały) albo najwyżej 8 cm pod wierzchem (niskie osłony).
function crag(K, [x0, y0, z0, x1, y1, z1], y, rand, o = {}) {
  const w = x1 - x0, d = z1 - z0, ax = w >= d, L = ax ? w : d, S = ax ? d : w, vis = y1 - y, tall = vis > 1.9, n = L > 2.5 ? 3 : L > 1.15 ? 2 : 1, main = Math.floor(rand() * n);
  const part = (a0, a1, s0, s1, t) => rock(K, ax ? [x0 + a0, y0, z0 + s0, x0 + a1, t, z0 + s1] : [x0 + s0, y0, z0 + a0, x0 + s1, t, z0 + a1], rand, o);
  let p = 0, low = 99; for (let i = 0; i < n; i++) {
    const e = i === n - 1 ? L : (L * (i + 1)) / n + (rand() - 0.5) * L * 0.16, over = L * 0.13, off = i === main ? 0 : S * (0.02 + rand() * 0.06), side = rand() < 0.5;
    const t = i === main ? y1 : tall ? Math.max(y + 1.86, y1 - vis * (0.1 + rand() * 0.17)) : y1 - 0.02 - rand() * 0.06;
    part(Math.max(0, p - over), Math.min(L, e + over), side ? off : 0, side ? S : S - off, t); low = Math.min(low, t); p = e;
  }
  if (n > 1) { const i = Math.min(0.2, S * 0.14); rock(K, ax ? [x0 + i * 1.6, y0, z0 + i, x1 - i * 1.6, low - 0.12, z1 - i] : [x0 + i, y0, z0 + i * 1.6, x1 - i, low - 0.12, z1 - i * 1.6], rand, { ...o, plates: null, corner: 0.12 }); }   // rdzeń: zamyka szczeliny między zrośniętymi bryłami
}
// drobne odłamki u podstawy (ozdoba, najwyżej po kostki)
function chips(D, [x0, , z0, x1, , z1], y, rand, n, cols) {
  for (let i = 0; i < n; i++) {
    const a = rand() * 4, t = rand(), x = a < 1 ? x0 : a < 2 ? x1 : x0 + (x1 - x0) * t, z = a < 2 ? z0 + (z1 - z0) * t : a < 3 ? z0 : z1, r = 0.12 + rand() * 0.22, h = r * (0.7 + rand() * 0.7);
    rock(D, [x - r, y, z - r * (0.7 + rand() * 0.5), x + r, y + h, z + r], rand, { bury: 0.05, cols });
  }
}
// rurka po łamanej (pnie, gałęzie, korzenie)
function tube(K, pts, rad, sides, rand, cols, caps = null) {
  const rings = [], up = V(0.13, 1, 0.07).normalize(); let N = null;
  for (let i = 0; i < pts.length; i++) {
    const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
    if (!N) { N = V().crossVectors(t, Math.abs(t.dot(up)) > 0.9 ? V(1, 0, 0) : up).normalize(); } else N.sub(t.clone().multiplyScalar(N.dot(t))).normalize();
    const B = V().crossVectors(t, N), l = [];
    for (let k = 0; k < sides; k++) { const a = (k / sides) * PI * 2 + i * 0.22, r = rad[i] * (0.9 + rand() * 0.2); l.push(pts[i].clone().addScaledVector(N, Math.cos(a) * r).addScaledVector(B, Math.sin(a) * r)); }
    rings.push(l);
  }
  const F = [];
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % sides], c = rings[i + 1][(k + 1) % sides], d = rings[i + 1][k], col = tint(rand, mix(pick(rand, cols), cols[0], 0.3), 0.1);
    const ref = pts[i].clone().add(pts[i + 1]).multiplyScalar(0.5); F.push([a, b, c, col, ref], [a, c, d, tint(rand, col, 0.09), ref]);
  }
  K.out(F); const E = [];
  if (caps) for (const [i, s] of [[0, 1], [rings.length - 1, -1]]) for (let k = 0; k < sides; k++) { const a = rings[i][k], b = rings[i][(k + 1) % sides]; E.push([pts[i], a, b, tint(rand, pick(rand, caps)), pts[s > 0 ? 1 : pts.length - 2]]); }
  if (!caps && rad[rad.length - 1] > 0.06) { const l = rings[rings.length - 1], ref = pts[pts.length - 2]; for (let k = 1; k < sides - 1; k++) E.push([l[0], l[k], l[k + 1], cols[0], ref]); }      // grubszy koniec jest zamknięty: ścianki rysują się tylko od zewnątrz, więc otwarta rura byłaby dziurą
  if (E.length) K.out(E);
}

// ======================================================================================================
//                                            drzewa: gałęzie, świecące liście, kwiaty
// ======================================================================================================
class Leaves { constructor() { this.p = []; this.c = []; } v(p, c) { this.p.push(p.x, p.y, p.z); this.c.push(c[0], c[1], c[2]); } tri(a, b, c, ca, cb, cc) { this.v(a, ca); this.v(b, cb); this.v(c, cc); } }
const L_BASE = pal('#ff9a5a', '#ffa868', '#ff8c5c'), L_MID = pal('#ffcbb0', '#ffdac8', '#ffba98'), L_TIP = pal('#fff0e6', '#fff7f2', '#ffe4d6'), L_ORANGE = pal('#ff6a34', '#ff8450', '#ff5636');
const L_ORANGE_TIP = lin('#ffa274');
const F_RED = pal('#e23440', '#c92638', '#f04a50', '#b81f35'), F_MID = pal('#ffb45e', '#ffd08a');
function leaf(L, p, dir, side, size, rand, orange) {
  const w = size * 0.3, nrm = V().crossVectors(dir, side).normalize(), a = L_BASE[Math.floor(rand() * 3)], m = pick(rand, orange ? L_ORANGE : L_MID), t = orange ? L_ORANGE_TIP : pick(rand, L_TIP);
  const f = 0.9 + rand() * 0.12, C = (c) => [c[0] * f, c[1] * f, c[2] * f], cb = C(a), cm = C(m), ct = C(t), tip = p.clone().addScaledVector(dir, size).addScaledVector(nrm, -size * 0.08);
  for (const s of [1, -1]) {
    const e1 = p.clone().addScaledVector(dir, size * 0.36).addScaledVector(side, s * w).addScaledVector(nrm, size * 0.1), e2 = p.clone().addScaledVector(dir, size * 0.7).addScaledVector(side, s * w * 0.78).addScaledVector(nrm, size * 0.05), dk = s > 0 ? 1 : 0.9, q = (c) => [c[0] * dk, c[1] * dk, c[2] * dk];
    L.tri(p, e1, e2, q(cb), q(cm), q(mix(cm, ct, 0.5))); L.tri(p, e2, tip, q(cm), q(mix(cm, ct, 0.5)), q(ct));      // liść zgięty wzdłuż osi: pełny obrys z czterech ścianek
  }
}
function flower(L, p, n, r, rand, reds = F_RED, mid = F_MID, far = false) {      // far: kwiat wysoko w koronie, bez wcięć w płatkach
  const u = V().crossVectors(n, Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), w = V().crossVectors(n, u), a0 = rand() * 6.28, at = (a, d, h) => p.clone().addScaledVector(u, Math.cos(a) * d).addScaledVector(w, Math.sin(a) * d).addScaledVector(n, h);
  for (let i = 0; i < 5; i++) {
    const a = a0 + (i / 5) * PI * 2, c1 = pick(rand, reds), c2 = pick(rand, reds), dk = c1.map((v) => v * 0.55), b = at(a, r * 0.1, 0), l = at(a - 0.5, r * 0.72, r * 0.16), q = at(a + 0.5, r * 0.72, r * 0.16), t = at(a, r * 0.92, r * 0.1), tl = at(a - 0.2, r, r * 0.2), tr = at(a + 0.2, r, r * 0.2);
    L.tri(b, l, t, dk, c1, c1); L.tri(b, t, q, dk, c2, c2); if (far) continue; L.tri(l, tl, t, c1, c1, c1); L.tri(t, tr, q, c2, c2, c2);
  }
  if (mid) for (let i = 0; i < 5; i++) { const a = a0 + (i / 5) * PI * 2, c = mid[i % mid.length]; L.tri(at(a, 0, r * 0.16), at(a, r * 0.17, r * 0.1), at(a + 1.257, r * 0.17, r * 0.1), c, c, c); }
}
// gałąź: 3 odcinki z łagodnym łukiem, potem rozwidlenia; na cienkich gałązkach pary liści, na końcach czasem kwiat
function branch(T, p, d, len, r, depth, rand, o) {
  const pts = [p.clone()], rad = [r], dir = d.clone(), n = 3; let q = p.clone();
  for (let i = 1; i <= n; i++) {
    dir.add(V((rand() - 0.5) * 0.5, (rand() - 0.42) * 0.42, (rand() - 0.5) * 0.5)); if (q.y > o.top) dir.y -= 0.35; if (q.y < o.bottom) dir.y += 0.45; dir.normalize();
    q = q.clone().addScaledVector(dir, len / n); pts.push(q); rad.push(r * (1 - (i / n) * (depth ? 0.36 : 0.7)));
  }
  const sides = depth > 2 ? 6 : depth > 0 ? 5 : 3, st = rand.get();
  if (depth) tube(T.wood, pts, rad, sides - 1, rand, BARK); else tube(T.wood, [pts[0], pts[2], pts[3]], [rad[0], rad[2], rad[3]], 3, rand, BARK);
  rand.set(st); for (let i = sides * (4 * n + 1); i > 0; i--) rand();                      // stała liczba losowań na gałąź: kształt drzewa nie zależy od liczby jej boków
  const side = V().crossVectors(dir, V(0, 1, 0)); if (side.lengthSq() < 0.01) side.set(1, 0, 0); side.normalize();
  if (depth <= 1) {
    const N = Math.round((len / (0.2 * o.leaf)) * (depth ? 0.6 : 1.35));
    for (let i = 0; i < N; i++) {
      const t = (i + 0.6) / N, k = Math.min(n - 1, Math.floor(t * n)), s = i % 2 ? 1 : -1, at = pts[k].clone().lerp(pts[k + 1], t * n - k), sd = side.clone().applyAxisAngle(dir, (rand() - 0.5) * 1.8);
      const ld = dir.clone().multiplyScalar(0.62).addScaledVector(sd, s * 0.8).add(V(0, 0.1 - rand() * 0.22, 0)).normalize(), ls = V().crossVectors(ld, V((rand() - 0.5) * 0.9, 1, (rand() - 0.5) * 0.9)).normalize();
      leaf(T.leaves, at, ld, ls, (0.36 + rand() * 0.2) * o.leaf, rand, o.orange || rand() < 0.16);
    }
    if (!depth) {
      leaf(T.leaves, q, dir, side, 0.5 * o.leaf, rand, o.orange); T.tips.push(q);
      if (rand() < o.flowers) flower(T.leaves, q.clone().add(V(0, 0.05, 0)), dir.clone().add(V(rand() - 0.5, 0.7, rand() - 0.5)).normalize(), (0.26 + rand() * 0.16) * o.leaf, rand, F_RED, F_MID, true);
    }
  }
  if (!depth) return;
  const kids = depth > 1 && rand() < 0.55 ? 3 : 2, a0 = rand() * 6.28;
  for (let i = 0; i < kids; i++) {
    const ax = side.clone().applyAxisAngle(dir, a0 + (i / kids) * PI * 2), nd = dir.clone().applyAxisAngle(ax, 0.42 + rand() * 0.42); nd.y += 0.08;
    branch(T, q, nd.normalize(), len * (0.66 + rand() * 0.14), rad[n] * 0.86, depth - 1, rand, o);
  }
  if (depth > 1 && rand() < 0.75) { const nd = dir.clone().applyAxisAngle(side, 0.8).applyAxisAngle(dir, rand() * 6.28); branch(T, pts[2], nd.normalize(), len * 0.5, rad[2] * 0.5, Math.max(0, depth - 2), rand, o); }
}
const ROPE = pal('#d8ab78', '#c99a68', '#e2b98a');
const GRASS_LOW = pal('#4b2c47', '#432741', '#55314a'), GRASS = pal('#a8627f', '#94567c', '#b97486', '#7f4e7a'), GRASS_WARM = pal('#d8936f', '#e0a57c', '#c97f6c'), GRASS_WET = pal('#9a86d8', '#8775c8', '#b19be0', '#a072b4');
class Grass {                                                 // źdźbło = jeden płaski trójkąt; b: punkt u nasady (tam liczy się światło), w: podatność na wiatr
  constructor() { this.p = []; this.c = []; this.b = []; this.w = []; }
  blade(x, y, z, a, h, w, c) {
    const cx = Math.cos(a), sz = Math.sin(a), B = h * 0.42; for (const [q, k] of [[[x - sz * w, y, z + cx * w], 0], [[x + sz * w, y, z - cx * w], 0], [[x + cx * B, y + h, z + sz * B], 1]]) { this.p.push(q[0], q[1], q[2]); this.c.push(c[0], c[1], c[2]); this.b.push(x, y + 0.1, z); this.w.push(k * h * 3.2); }
  }
}
function smallTree(T, K, x, y, z, s, rand, seed) {
  const skala = K.hulls[K.hulls.length - 1], O = V(x, y + 0.12, z), r2 = rng(seed + 5);
  const r = rng(seed), lean = V(r() - 0.5, 0, r() - 0.5).multiplyScalar(0.35), H = 3.1 * s, pts = [V(x, y + 0.3, z), V(x + lean.x * 0.4, y + 1.3 * s, z + lean.z * 0.4), V(x + lean.x * 0.2, y + 2.3 * s, z + lean.z), V(x + lean.x, y + H, z + lean.z * 0.6)];
  tube(K, pts, [0.4, 0.33, 0.27, 0.2], 6, rand, BARK);
  for (let i = 0; i < 5; i++) {                                                       // korzenie na głazie
    const a = (i / 5) * 6.28 + r(), c = Math.cos(a), q = Math.sin(a);
    tube(PUSTY, [V(x + c * 0.2, y + 1.15, z + q * 0.2), V(x + c * 0.62 * s, y + 0.92, z + q * 0.58 * s), V(x + c * 1.08 * s, y + 0.35, z + q * 0.98 * s)], [0.15, 0.11, 0.05], 5, rand, BARK);
    const na = (e) => naSkale(skala, O, V(c * Math.cos(e), Math.sin(e), q * Math.cos(e))), k = na(0); tube(T.wood, [V(x + c * 0.2, y + 1.15, z + q * 0.2), na(0.95), na(0.55), na(0.22), k, V(k.x + c * 0.05, y - 0.12, k.z + q * 0.05)], [0.15, 0.13, 0.115, 0.095, 0.07, 0.045], 5, r2, BARK);
  }
  const o = { leaf: 0.86, flowers: 0.3, top: y + 5.3 * s, bottom: y + 3.0 * s };
  for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.28 + r() * 0.8; branch(T, pts[3], V(Math.cos(a) * 0.8, 0.62, Math.sin(a) * 0.8).normalize(), 1.35 * s, 0.13, 2, r, o); }
}

// ======================================================================================================
//                                                    teren
// ======================================================================================================
const OX = 19.8, OZ = 28.8, DEEP = -3.4;                     // brzeg dioramy i spód podstawy
const inR = (x, z, r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
const RIDGE_E = { x0: -RIDGE.x1, x1: OX, z0: -RIDGE.z1, z1: -RIDGE.z0 }, RIDGE_W = { x0: -OX, x1: RIDGE.x1, z0: RIDGE.z0, z1: RIDGE.z1 };
const zone = (x, z) => (inR(x, z, POOL) || inR(-x, -z, POOL) ? 'pool' : inR(x, z, BASIN) ? 'basin' : inR(x, z, RIDGE_W) || inR(x, z, RIDGE_E) ? 'ridge' : 'land');
const ZY = { pool: 0, basin: BASIN.top, ridge: RIDGE.top, land: LAND };
// ścieżki strony A: rozjaśniony, wydeptany grunt
const PATHS = [
  [[0, -23.6], [4.4, -21.6], [6, -19.6], [5.3, -17.2], [2.9, -14.8], [2.9, -11.6], [4.3, -9.4], [3.5, -5.8]],   // przez bramę wprost do misy
  [[0, -23.6], [-4.8, -21.4], [-6.0, -17.4], [-6.0, -13.4], [-9.4, -11.6], [-10.7, -8.2], [-9.0, -4.2], [-8.0, 0]],   // zachodni szlak pod skarpą
  [[-9.4, -11.6], [-14.3, -12.2], [-14.3, -10.3]],                                                                    // na zachodnią skarpę
  [[4.3, -9.4], [9.0, -9.4], [12.6, -9.9], [15.2, -8.9]], [[9.0, -9.4], [10.1, -6.6], [10.0, -4.2], [8.0, 0]]];     // wschodnia skarpa i szlak
const segD = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = sat(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const pathD = (x, z) => { let d = 9; const s = z > 0 ? -1 : 1; for (const P of PATHS) for (let i = 0; i < P.length - 1; i++) d = Math.min(d, segD(x * s, z * s, P[i], P[i + 1])); return d; };
const pathD2 = (x, z) => { let d = 9; const s = z > 0 ? 1 : -1; for (const P of PATHS) for (let i = 0; i < P.length - 1; i++) d = Math.min(d, segD(x * s, z * s, P[i], P[i + 1])); return d; };   // ścieżki drugiej strony (bez szwu na linii środka)
const PATH_W = 0.62, pathC = (x, z) => (Math.abs(z) < 2.2 ? Math.min(pathD(x, z), pathD2(x, z)) : pathD(x, z));             // połowa szerokości ścieżki i odległość od jej osi
const GROUND_BOXES = SOLIDS.filter((b) => b[4] < 8.5 && b[4] > LAND + 0.1), solidD = (x, z, y) => { let d = 9; for (const b of GROUND_BOXES) if (b[4] > y + 0.12 && b[1] < y + 1) d = Math.min(d, Math.hypot(Math.max(b[0] - x, 0, x - b[3]), Math.max(b[2] - z, 0, z - b[5]))); return d; };
const waterD = (x, z) => Math.min(...[1, -1].map((s) => Math.hypot(Math.max(POOL.x0 - x * s, 0, x * s - POOL.x1), Math.max(POOL.z0 - z * s, 0, z * s - POOL.z1))));
const rim = (x, z) => sstep(0, 1.3, Math.min(Math.abs(z - RIDGE.z0), Math.abs(z - RIDGE.z1), Math.abs(z + RIDGE.z0), Math.abs(z + RIDGE.z1))) * sstep(HX + 0.5, OX, Math.abs(x)) * (0.15 + 0.7 * hash(Math.round(z), 3)) * 0.8 + sstep(HZ + 0.5, OZ, Math.abs(z)) * (0.15 + 0.7 * hash(Math.round(x), 7)) * 0.8;
function gridLines(brk, step) { const l = [...new Set(brk)].sort((a, b) => a - b), out = []; for (let i = 0; i < l.length - 1; i++) { const n = Math.max(1, Math.round((l[i + 1] - l[i]) / step)); for (let k = 0; k < n; k++) out.push(l[i] + ((l[i + 1] - l[i]) * k) / n); } out.push(l[l.length - 1]); return out; }

function terrain(H, D, rand) {
  const sym = (l) => l.flatMap((v) => [v, -v]);
  const xs = gridLines(sym([OX, HX, 12.2, 7.2, 5.6, 1.4]), 0.72), zs = gridLines([-OZ, -HZ, POOL.z0, RIDGE.z0, -RIDGE.z1, BASIN.z0, 0], 0.72), GT = [];
  const zn = (i, j) => (i < 0 || j < 0 || i >= xs.length - 1 ? null : j >= zs.length - 1 ? zone(-(xs[i] + xs[i + 1]) / 2, -0.5) && zone((xs[i] + xs[i + 1]) / 2, 0.5) : zone((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2));
  const vert = (i, j, z) => {
    const x = xs[i], q = zs[j], same = [zn(i - 1, j - 1), zn(i, j - 1), zn(i - 1, j), zn(i, j)].every((k) => k === z), edge = i === 0 || i === xs.length - 1 || j === 0, y = ZY[z];
    if (z === 'pool') return V(x, y, q);
    if (!same || j === zs.length - 1) return V(x, y + (edge ? rim(x, q) : 0), q);          // krawędzie poziomów i środek mapy zostają na miejscu
    let px = x + (hash(i, j) - 0.5) * 0.32, pz = q + (hash(i + 5, j) - 0.5) * 0.32; const h = (hash(j, i + 9) - 0.6) * 0.09 + (vnoise(x * 0.55 + 9, q * 0.55) - 0.55) * 0.07;
    if (z === 'land') { const D0 = pathC(px, pz), k = PATH_W - D0; if (Math.abs(k) < 0.36) { const e = 0.04, gx = pathC(px + e, pz) - pathC(px - e, pz), gz = pathC(px, pz + e) - pathC(px, pz - e), l = Math.hypot(gx, gz) || 1; px += (gx / l) * k * 0.9; pz += (gz / l) * k * 0.9; } }     // wierzchołek przy ścieżce trafia na jej krawędź
    return V(px, y + h + rim(x, q), pz);
  };
  const col = (a, b, c, z) => {
    const x = (a.x + b.x + c.x) / 3, q = (a.z + b.z + c.z) / 3; if (z === 'pool' || z === 'basin') return lin('#b9b0f0');
    const out = sat(sstep(HX - 0.6, HX + 1.4, Math.abs(x)) + sstep(HZ - 0.6, HZ + 1.4, Math.abs(q))), dim = (c) => tint(rand, c, 0.085).map((v) => v * (1 - 0.4 * out));
    if (z === 'land' && pathC(x, q) < PATH_W) return dim(pick(rand, PATH));
    const n = vnoise(x * 0.42 + 3, q * 0.42 + 8), d = solidD(x, q, ZY[z]), w = waterD(x, q), soil = pick(rand, SOIL);
    if (z === 'land' && w < 0.75) return dim(mix(pick(rand, SHORE), soil, sat(w - 0.2)));
    return dim(mix(soil, pick(rand, MOSS), Math.max(0.75 * sstep(0.52, 0.7, n), d < 0.5 ? 0.62 : 0, out * 0.6)));
  };
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    const z = zn(i, j), a = vert(i, j, z), b = vert(i + 1, j, z), c = vert(i, j + 1, z), d = vert(i + 1, j + 1, z);
    if (hash(i * 3, j * 7) > 0.5) GT.push([a, c, b, col(a, c, b, z)], [b, c, d, col(b, c, d, z)]); else GT.push([a, c, d, col(a, c, d, z)], [a, d, b, col(a, d, b, z)]);
  }
  for (const t of GT) H.tri(...t);
  // ---- ściany między poziomami: ciosana skała; wierzch na krawędzi, niżej nieregularne wybrzuszenia ----
  const wall = (axis, pos, out, a0, a1, y0, y1, cols = null, bulge = 0.09, ends = [0, 0]) => {     // ends: kierunek sąsiedniej ściany na końcach; narożnik dostaje wspólne przesunięcie, więc obie ściany schodzą się bez szczeliny
    const n = Math.max(1, Math.round((a1 - a0) / 0.95)), m = Math.max(1, Math.round((y1 - y0) / 0.75)), P = [];
    for (let r = 0; r <= m; r++) { P.push([]); for (let i = 0; i <= n; i++) { const in0 = i > 0 && i < n, a = a0 + ((a1 - a0) * i) / n + (in0 && r < m ? (rand() - 0.5) * 0.4 : 0), y = y0 + ((y1 - y0) * r) / m + (r > 0 && r < m && in0 ? (rand() - 0.5) * 0.3 : 0), E = i === 0 ? ends[0] : i === n ? ends[1] : 0, o = r < m ? (in0 ? out * (0.02 + rand() * bulge) : E ? out * (0.05 + 0.05 * (m - r)) : 0) : 0, q = E ? a + E * (r < m ? 0.05 + 0.05 * (m - r) : 0) : a; P[r].push(axis === 'x' ? V(pos + o, y, q) : V(q, y, pos + o)); } }
    const ref = axis === 'x' ? V(pos - out * 60, y0, (a0 + a1) / 2) : V((a0 + a1) / 2, y0, pos - out * 60), W = [];
    for (let r = 0; r < m; r++) for (let i = 0; i < n; i++) {
      const a = P[r][i], b = P[r][i + 1], c = P[r + 1][i + 1], d = P[r + 1][i], k = () => tint(rand, cols ? pick(rand, cols) : mix(pick(rand, ROCK_LOW), pick(rand, ROCK_SIDE), (r + 0.6) / m)), T = (p, q, s) => W.push([p, q, s, k(), ref]);
      if (rand() < 0.5) { T(a, b, c); T(a, c, d); } else { T(a, b, d); T(b, c, d); }
    }
    H.out(W);
  };
  wall('x', RIDGE.x1, 1, RIDGE.z0, RIDGE.z1, LAND - 0.16, RIDGE.top, null, 0.08, [-1, 1]); wall('z', RIDGE.z0, -1, -OX, RIDGE.x1, LAND - 0.16, RIDGE.top, null, 0.08, [0, 1]); wall('z', RIDGE.z1, 1, -OX, RIDGE.x1, LAND - 0.16, RIDGE.top, null, 0.08, [0, 1]);
  wall('z', BASIN.z0, -1, BASIN.x0, BASIN.x1, -0.05, BASIN.top); wall('x', BASIN.x0, -1, BASIN.z0, BASIN.z1, -0.05, BASIN.top);
  wall('x', POOL.x0, 1, POOL.z0, POOL.z1, -0.05, LAND, SOIL_DARK, 0.1); wall('x', POOL.x1, -1, POOL.z0, POOL.z1, -0.05, LAND, SOIL_DARK, 0.1); wall('z', POOL.z0, 1, POOL.x0, POOL.x1, -0.05, LAND, SOIL_DARK, 0.1);
  // ---- bok podstawy dioramy: ciemne, warstwowe fasetki aż do „podłogi studia” ----
  const side = (axis, pos, L, y) => { for (let i = 0; i < L.length - 1; i++) {
    const p = (a, h, o) => (axis === 'x' ? V(pos + Math.sign(pos) * o, h, a) : V(a, h, pos + Math.sign(pos) * o)), a = L[i], b = L[i + 1], ys = [DEEP, DEEP * 0.45], ref = axis === 'x' ? V(0, -1, (a + b) / 2) : V((a + b) / 2, -1, 0), T = (q, r, s, c) => D.triOut(q, r, s, c, ref);
    const top = [p(a, y(a, i), 0), p(b, y(b, i), 0)], m0 = [p(a, ys[1] + hash(a, 1) * 0.5, 0.05 + hash(a, 2) * 0.16), p(b, ys[1] + hash(b, 1) * 0.5, 0.05 + hash(b, 2) * 0.16)], bt = [p(a, ys[0], 0.02), p(b, ys[0], 0.02)];
    T(m0[0], m0[1], top[1], tint(rand, pick(rand, SLAB))); T(m0[0], top[1], top[0], tint(rand, pick(rand, SLAB))); T(bt[0], bt[1], m0[1], tint(rand, pick(rand, SLAB_LOW))); T(bt[0], m0[1], m0[0], tint(rand, pick(rand, SLAB_LOW)));
  } };
  side('z', -OZ, xs, (a) => LAND + rim(a, -OZ));
  for (const s of [-1, 1]) for (const [z0, z1] of s < 0 ? [[RIDGE.z0, 0]] : [[-RIDGE.z1, 0]]) for (const z of [z0, z1]) if (z) D.triOut(V(s * OX, LAND - 0.3, z), V(s * OX, RIDGE.top + 0.7, z), V(s * (OX - 0.4), LAND - 0.3, z), SLAB[0], V(s * OX, 1, z + 1));
  for (const s of [-1, 1]) side('x', s * OX, zs, (a, i) => { const mid = (zs[i] + zs[i + 1]) / 2; return ZY[zone(s * (OX - 0.1), mid)] + rim(s * OX, a); });
}

// ======================================================================================================
//                                          obiekty: latarnie, brama, kapliczka, pnie
// ======================================================================================================
const cyl = (r0, r1, h, n, x, y, z, ry = 0) => { const g = new THREE.CylinderGeometry(r1, r0, h, n, 1); g.rotateY(ry); g.translate(x, y + h / 2, z); return g; };
// daszek z podwiniętymi narożnikami (latarnia): n boków, promień R, wysokość h
function roof(K, x, y, z, R, h, n, col, a0 = 0) {
  const F = [], ref = V(x, y - 0.4, z), ring = (r, yy, up) => Array.from({ length: n * 2 }, (_, i) => { const a = a0 + (i / (n * 2)) * PI * 2, c = i % 2 === 0; return V(x + Math.sin(a) * r * (c ? 1 : 0.88), y + yy + (c ? up : 0), z + Math.cos(a) * r * (c ? 1 : 0.88)); });
  const L = [ring(R * 0.62, -0.03, 0), ring(R, -0.035, 0.06), ring(R * 0.985, 0.035, 0.07), ring(R * 0.62, h * 0.42, 0.02), ring(R * 0.26, h * 0.86, 0), ring(R * 0.12, h, 0)], N = n * 2;
  for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < N; i++) { const e = (i + 1) % N, c = col(j); F.push([L[j][i], L[j][e], L[j + 1][e], c, j ? ref : V(x, y + 1, z)], [L[j][i], L[j + 1][e], L[j + 1][i], c, j ? ref : V(x, y + 1, z)]); }
  for (let i = 0; i < N; i++) { F.push([L[5][i], L[5][(i + 1) % N], V(x, y + h, z), col(4), ref], [L[0][i], L[0][(i + 1) % N], V(x, y - 0.03, z), col(0), V(x, y + 1, z)]); }
  K.out(F);
}
// świecące grzyby: trzonek i kapelusz jaśniejszy od spodu
function mushrooms(D, G, list, rand, lights) {
  let sx = 0, sy = 0, sz = 0; for (const [x, y, z, r] of list) { const h = r * 1.7; D.geo(cyl(r * 0.22, r * 0.16, h, 5, x, y - 0.02, z), lin('#c9b8d8')); const n = 7, a0 = rand() * 6, P = Array.from({ length: n }, (_, i) => V(x + Math.cos(a0 + (i / n) * 6.283) * r, y + h * 0.92, z + Math.sin(a0 + (i / n) * 6.283) * r)), Q = P.map((q) => V(x + (q.x - x) * 0.62, y + h * 1.32, z + (q.z - z) * 0.62)), top = V(x, y + h * 1.5, z), bot = V(x, y + h * 0.98, z), c0 = tint(rand, lin('#8f7bff')), c1 = tint(rand, lin('#c3b4ff')), c2 = lin('#f1ebff');
    for (let i = 0; i < n; i++) { const e = (i + 1) % n; G.triOut(P[i], P[e], Q[e], c0, bot); G.triOut(P[i], Q[e], Q[i], c0, bot); G.triOut(Q[i], Q[e], top, c1, bot); G.triOut(P[i], P[e], bot, c2, top); } sx += x; sy += y + h; sz += z; }
  const n = list.length; lights.push({ p: V(sx / n, sy / n + 0.12, sz / n), c: [0.62, 0.52, 1.0], i: 0.75, r: 0.55, max: 2.6, halo: 0.55 });
}
function object(o, H, D, T, G, rand, lights) {
  const { x, z } = o, y = baseY(o), st = () => tint(rand, pick(rand, STONE));
  if (o.t === 'tree') { rock(H, [x - 1.05 * o.s, y, z - 0.95 * o.s, x + 1.05 * o.s, y + 0.85, z + 0.95 * o.s], rand); smallTree(T, H, x, y, z, o.s, rand, Math.round(9000 + x * 71 + z * 37)); lights.push({ p: V(x, y + 4.2 * o.s, z), c: [1.0, 0.52, 0.26], i: 1.55, r: 2.9, max: 10 }); }
  if (o.t === 'log') {
    const pts = [V(x - 1.9, y + 0.4, z + 0.03), V(x - 0.7, y + 0.4, z - 0.03), V(x + 0.6, y + 0.39, z + 0.03), V(x + 1.9, y + 0.36, z)];
    tube(H, pts, [0.46, 0.44, 0.43, 0.4], 8, rand, BARK, WOOD_CUT);
    tube(T.wood, [V(x - 0.9, y + 0.75, z), V(x - 1.05, y + 1.05, z - 0.12), V(x - 1.0, y + 1.3, z - 0.2)], [0.12, 0.08, 0.05], 5, rand, BARK);
    const o2 = { leaf: 0.7, flowers: 0.9, top: y + 1.6, bottom: y + 0.9 }; branch(T, V(x + 0.8, y + 0.8, z), V(0.35, 0.8, 0.2).normalize(), 0.5, 0.05, 1, rand, o2);
    lights.push({ p: V(x + 0.95, y + 1.35, z + 0.1), c: [1.0, 0.6, 0.36], i: 0.7, r: 0.7, max: 3 });
    mushrooms(D, G, [[x - 1.35, y, z - 0.56, 0.1], [x - 1.15, y, z - 0.66, 0.07], [x - 1.52, y, z - 0.68, 0.06]], rand, lights);
    for (const [u, r] of [[-1.93, 0.3], [-1.935, 0.16]]) { const q = new THREE.RingGeometry(r, r + 0.03, 8); q.rotateY(-PI / 2); q.translate(x + u, y + 0.4, z + 0.03); D.geo(q, lin('#a06a58')); }
  }
  if (o.t === 'stump') {
    H.geo(cyl(0.7, 0.58, 0.95, 8, x, y - 0.02, z, 0.3), (h, n) => tint(rand, n.y > 0.6 ? pick(rand, WOOD_CUT) : pick(rand, BARK)));
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.4 + rand() * 0.3, c = Math.cos(a), s = Math.sin(a), l = 1 + rand() * 0.35; tube(D, [V(x + c * 0.42, y + 0.62, z + s * 0.42), V(x + c * 0.62, y + 0.26, z + s * 0.62), V(x + c * 0.84 * l, y + 0.06, z + s * 0.84 * l), V(x + c * 1.25 * l, y - 0.07, z + s * 1.25 * l)], [0.2, 0.18, 0.12, 0.05], 7, rand, BARK); }
    mushrooms(D, G, [[x - 0.52, y + 0.02, z + 0.62, 0.11], [x - 0.36, y, z + 0.78, 0.075], [x - 0.7, y, z + 0.5, 0.065], [x - 0.62, y, z + 0.82, 0.05]], rand, lights);
    for (const r of [0.4, 0.22]) { const g = new THREE.RingGeometry(r, r + 0.035, 8); g.rotateX(-PI / 2); g.translate(x, y + 0.945, z); D.geo(g, lin('#a06a58')); }
  }
  if (o.t === 'lantern') {
    H.geo(cyl(0.5, 0.44, 0.28, 6, x, y - 0.03, z), st); H.geo(cyl(0.36, 0.3, 0.16, 6, x, y + 0.24, z), st); H.geo(cyl(0.25, 0.21, 0.86, 6, x, y + 0.36, z, 0.2), st); H.geo(cyl(0.3, 0.48, 0.18, 6, x, y + 1.14, z), st);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; H.box(x + Math.sin(a) * 0.33, y + 1.5, z + Math.cos(a) * 0.33, 0.08, 0.38, 0.08, st(), a); }
    roof(H, x, y + 1.7, z, 0.66, 0.36, 6, (j) => tint(rand, pick(rand, j > 1 ? ROCK_TOP : ROCK_LOW), 0.05)); H.geo(cyl(0.1, 0.13, 0.08, 6, x, y + 2.02, z), st); H.geo(cyl(0.12, 0.015, 0.17, 6, x, y + 2.1, z), st);
    H.geo(cyl(0.238, 0.238, 0.42, 6, x, y + 1.29, z), lin('#8a5a4a'));      // twardy środek tuż za okienkami: latarnia zatrzymuje kulę tak, jak wygląda
    for (let i = 0; i < 6; i++) {                                // papierowe okienka: ciepły środek, ciemniejsze brzegi, cienka krata
      const a = (i / 6) * PI * 2 + PI / 6, r = 0.272 * Math.cos(PI / 6), c = Math.cos(a), q = Math.sin(a), w = 0.272 * Math.sin(PI / 6), at = (u, v, e = 0) => V(x + q * (r + e) + c * u * w, y + 1.5 + v * 0.19, z + c * (r + e) - q * u * w), M = 4;
      for (let j = 0; j < M; j++) for (let k = 0; k < M; k++) { const u0 = (j / M) * 2 - 1, u1 = ((j + 1) / M) * 2 - 1, v0 = (k / M) * 2 - 1, v1 = ((k + 1) / M) * 2 - 1, d = Math.hypot((u0 + u1) * 0.5, (v0 + v1) * 0.5 + 0.2), cc = mix(lin('#fff0cf'), lin('#ff9a46'), sstep(0.1, 1.15, d)); G.quad(at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1), cc); }
      for (const u of [-0.36, 0.36]) D.box(x + q * (r + 0.008) + c * u * w, y + 1.5, z + c * (r + 0.008) - q * u * w, 0.014, 0.38, 0.014, CAP[1], a); D.box(x + q * (r + 0.008), y + 1.52, z + c * (r + 0.008), w * 2, 0.014, 0.014, CAP[1], a);
    }
    lights.push({ p: V(x, y + 1.5, z), c: [1.0, 0.58, 0.28], i: 1.15, r: 1.15, max: 5, halo: 1.5 });
  }
  if (o.t === 'torii') {
    const red = () => tint(rand, pick(rand, RED)), TB = [[], []];
    for (const s of [-1, 1]) { tube(H, [V(x + s * 1.48, y, z), V(x + s * 1.44, y + 1.6, z), V(x + s * 1.4, y + 3.3, z)], [0.2, 0.185, 0.17], 8, rand, RED); H.geo(cyl(0.3, 0.25, 0.3, 8, x + s * 1.48, y - 0.02, z), () => tint(rand, pick(rand, CAP))); }
    H.box(x, y + 2.86, z, 3.7, 0.2, 0.2, red()); H.box(x, y + 3.08, z, 0.26, 0.36, 0.14, tint(rand, CAP[0]));
    for (let i = 0; i < 6; i++) { const a = -2.1 + i * 0.7, b = a + 0.7, h = (q) => 0.02 + Math.pow(Math.abs(q) / 2.1, 2.2) * 0.2, q = (u, v, w) => V(x + u, y + 3.24 + h(u) + v, z + w);   // belka z uniesionymi końcami
      for (const [v0, v1, w, cs] of [[0, 0.2, 0.15, RED], [0.2, 0.31, 0.22, CAP]]) { const c = () => tint(rand, pick(rand, cs)), A = [q(a, v0, -w), q(b, v0, -w), q(b, v1, -w), q(a, v1, -w)], B = [q(a, v0, w), q(b, v0, w), q(b, v1, w), q(a, v1, w)];
        const o = V(x + (a + b) / 2, (A[0].y + A[1].y + A[2].y + A[3].y) / 4, z), Q4 = (p, q2, r, s, k) => TB[k].push([p, q2, r, c(), o], [p, r, s, c(), o]), k = cs === RED ? 0 : 1; Q4(A[3], A[2], A[1], A[0], k); Q4(B[0], B[1], B[2], B[3], k); Q4(A[3], B[3], B[2], A[2], k); Q4(A[0], A[1], B[1], B[0], k); if (i === 0) Q4(A[0], B[0], B[3], A[3], k); if (i === 5) Q4(A[1], A[2], B[2], B[1], k); } }
    for (const t of TB) H.out(t);
    for (const s of [-1, 1]) for (const [u, v, w, h2, d] of [[2.1, 3.56, 0.05, 0.36, 0.47], [1.86, 2.86, 0.05, 0.24, 0.24]]) D.box(x + s * u, y + v, z, w, h2, d, tint(rand, lin('#d9a24e')));      // złote okucia końców belek
    // lina z papierowymi zygzakami między słupami
    for (const f of [0, PI]) { const L = [], R2 = []; for (let i = 0; i <= 22; i++) { const t = i / 22, u = -1.42 + 2.84 * t, k = 0.075 + 0.045 * Math.sin(PI * t), a = t * 26 + f; L.push(V(x + u, y + 2.62 - 0.26 * Math.sin(PI * t) + Math.sin(a) * k * 0.55, z + Math.cos(a) * k * 0.55)); R2.push(k * 0.72); } tube(D, L, R2, 6, rand, ROPE); }
    for (const u of [-0.95, -0.32, 0.32, 0.95]) { let px = x + u, py = y + 2.5 - 0.26 * Math.sin(PI * (u + 1.42) / 2.84); const w = 0.075; for (let k = 0; k < 4; k++) { const nx = px + (k % 2 ? -1 : 1) * 0.055, ny = py - 0.13; G.quad(V(px - w, py, z + 0.02), V(nx - w, ny, z - 0.02), V(nx + w, ny, z - 0.02), V(px + w, py, z + 0.02), lin(k % 2 ? '#d9c8e6' : '#c3aed8')); px = nx; py = ny; } }
    for (const u of [-0.64, 0, 0.64]) { const py = y + 2.52 - 0.26 * Math.sin(PI * (u + 1.42) / 2.84); D.geo(cyl(0.075, 0.03, 0.26, 6, x + u, py - 0.28, z), () => tint(rand, pick(rand, ROPE))); }
  }
  if (o.t === 'shrine') {
    const wood = () => tint(rand, pick(rand, WOOD), 0.1), cap = () => tint(rand, pick(rand, CAP)), gold = lin('#d9a24e'), zc = z - 0.04;
    rock(H, [x - 0.95, y, z - 0.8, x + 0.95, y + 0.34, z + 0.8], rand, { flat: true, cols: STONE });
    H.box(x, y + 0.86, zc, 1.6, 1.08, 1.28, tint(rand, WOOD[0]));
    for (const s of [-1, 1]) for (const q of [-1, 1]) { H.box(x + s * 0.8, y + 0.86, zc + q * 0.64, 0.14, 1.1, 0.14, tint(rand, CAP[0])); D.box(x + s * 0.8, y + 0.38, zc + q * 0.64, 0.18, 0.09, 0.18, gold); }
    for (let k = 0; k < 6; k++) { const v = y + 0.42 + k * 0.165; for (const s of [-1, 1]) D.box(x + s * 0.805, v, zc, 0.035, 0.145, 1.16, wood()); D.box(x, v, zc - 0.645, 1.48, 0.145, 0.035, wood()); }   // deski na ścianach
    D.box(x, y + 0.45, zc + 0.65, 1.48, 0.2, 0.05, wood()); D.box(x, y + 1.32, zc + 0.66, 1.62, 0.13, 0.07, tint(rand, RED[0]));
    for (const s of [-1, 1]) {                                     // przesuwne drzwi z papieru: jasny środek, cieplejsze brzegi, krata
      const cx = x + s * 0.36, M = 4; for (let a = 0; a < M; a++) for (let b = 0; b < M; b++) { const u0 = a / M - 0.5, u1 = (a + 1) / M - 0.5, v0 = b / M - 0.5, v1 = (b + 1) / M - 0.5, at = (u, v) => V(cx + u * 0.6, y + 0.9 + v * 0.7, z + 0.632); G.quad(at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1), mix(lin('#ffedc6'), lin('#ff9a46'), sstep(0.05, 0.72, Math.hypot(cx + (u0 + u1) * 0.3 - x, (v0 + v1) * 0.35 + 0.08)))); }
      for (let k = -2; k <= 2; k++) D.box(cx + k * 0.15, y + 0.9, z + 0.65, k % 2 ? 0.022 : 0.034, 0.72, 0.03, CAP[1]); for (const v of [-0.35, -0.12, 0.12, 0.35]) D.box(cx, y + 0.9 + v, z + 0.65, 0.63, 0.024, 0.03, CAP[1]);
    }
    // dach o wygiętym profilu: połacie, listwy, deski szczytowe, kalenica ze złotymi końcami
    const e = 1.02, prof = [[0.9, 1.4], [0.6, 1.56], [0.3, 1.8], [0, 2.1]], r0 = y + 1.32;
    for (const q of [-1, 1]) {
      const at = (u, k, up = 0) => V(x + u, y + prof[k][1] + up, z + q * prof[k][0]), quad = (K, a, b, c, d, col) => q > 0 ? K.quad(a, b, c, d, col) : K.quad(b, a, d, c, col);
      for (let k = 0; k < 3; k++) { quad(H, at(-e, k), at(e, k), at(e, k + 1), at(-e, k + 1), cap());
        for (let t = 0; t <= 8; t++) { const u = -e + 0.05 + (t / 8) * (2 * e - 0.1), w = 0.035, c = cap(); quad(D, at(u - w, k, 0.045), at(u + w, k, 0.045), at(u + w, k + 1, 0.045), at(u - w, k + 1, 0.045), c); quad(D, at(u - w * 1.5, k), at(u - w, k, 0.045), at(u - w, k + 1, 0.045), at(u - w * 1.5, k + 1), c); quad(D, at(u + w, k, 0.045), at(u + w * 1.5, k), at(u + w * 1.5, k + 1), at(u + w, k + 1, 0.045), c); }
        for (const s of [-1, 1]) { const g = [V(x + s * e, r0, z + q * prof[k][0]), at(s * e, k), at(s * e, k + 1), V(x + s * e, r0, z + q * prof[k + 1][0])], c = tint(rand, WOOD[1]), f = s * q > 0; f ? H.quad(g[3], g[2], g[1], g[0], c) : H.quad(g[0], g[1], g[2], g[3], c);
          const h = [at(s * (e + 0.03), k, -0.09), at(s * (e + 0.03), k, 0.05), at(s * (e + 0.03), k + 1, 0.05), at(s * (e + 0.03), k + 1, -0.09)], rc = tint(rand, RED[0]); const n = [at(s * (e - 0.02), k, -0.09), at(s * (e - 0.02), k, 0.05), at(s * (e - 0.02), k + 1, 0.05), at(s * (e - 0.02), k + 1, -0.09)], o = V(x + s * (e + 0.005), y + (prof[k][1] + prof[k + 1][1]) / 2 - 0.02, z + q * (prof[k][0] + prof[k + 1][0]) / 2), Q = (a, b, c, d) => { D.triOut(a, b, c, rc, o); D.triOut(a, c, d, rc, o); }; Q(h[0], h[1], h[2], h[3]); Q(n[0], n[1], n[2], n[3]); Q(h[1], n[1], n[2], h[2]); Q(h[0], n[0], n[3], h[3]); } }
      quad(H, V(x - e, r0, z + q * 0.9), V(x + e, r0, z + q * 0.9), at(e, 0), at(-e, 0), cap());
      D.box(x, y + 1.37, z + q * 0.9, e * 2.06, 0.09, 0.045, tint(rand, RED[1])); for (const s of [-1, 1]) D.box(x + s * (e + 0.02), y + 1.37, z + q * 0.9, 0.09, 0.12, 0.07, gold);
    }
    H.quad(V(x - e, r0, z - 0.9), V(x + e, r0, z - 0.9), V(x + e, r0, z + 0.9), V(x - e, r0, z + 0.9), cap());
    H.box(x, y + 2.09, z, e * 2.04, 0.13, 0.17, tint(rand, CAP[0])); for (const s of [-1, 1]) { D.box(x + s * (e + 0.03), y + 2.09, z, 0.06, 0.19, 0.23, gold); D.box(x + s * (e + 0.035), y + 1.62, z, 0.03, 0.3, 0.07, tint(rand, CAP[1])); }
    { const L = [], R2 = []; for (let k = 0; k <= 12; k++) { const t = k / 12; L.push(V(x - 0.76 + 1.52 * t, y + 1.3 - 0.13 * Math.sin(PI * t), z + 0.73)); R2.push(0.03 + 0.03 * Math.sin(PI * t)); } tube(D, L, R2, 6, rand, ROPE); }
    for (const u of [-0.42, 0, 0.42]) { let px = x + u, py = y + 1.26 - 0.13 * Math.sin(PI * (u + 0.76) / 1.52); const w = 0.045; for (let k = 0; k < 3; k++) { const nx = px + (k % 2 ? -1 : 1) * 0.035, ny = py - 0.085; G.quad(V(px - w, py, z + 0.745), V(nx - w, ny, z + 0.735), V(nx + w, ny, z + 0.735), V(px + w, py, z + 0.745), lin(k % 2 ? '#d9c8e6' : '#c3aed8')); px = nx; py = ny; } }
    lights.push({ p: V(x, y + 0.95, z + 0.95), c: [1.0, 0.58, 0.28], i: 1.2, r: 1.2, max: 5, halo: 1.9 });
  }
}

// ======================================================================================================
//                                       wypiek światła (raz przy budowie mapy)
// ======================================================================================================
const WALLS_OUT = (b) => b[4] < 8.5;                          // bez niewidzialnych ścian na granicy
function hitBox(ox, oy, oz, dx, dy, dz, b, tMax) {            // odcinek o + d·t (t ≤ tMax) trafia w bryłę; start w środku bryły się nie liczy
  if (ox > b[0] && ox < b[3] && oy > b[1] && oy < b[4] && oz > b[2] && oz < b[5]) return false;
  let t0 = 0, t1 = tMax, u, v;
  if (Math.abs(dx) < 1e-7) { if (ox < b[0] || ox > b[3]) return false; } else { u = (b[0] - ox) / dx; v = (b[3] - ox) / dx; if (u > v) { const s = u; u = v; v = s; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) return false; }
  if (Math.abs(dy) < 1e-7) { if (oy < b[1] || oy > b[4]) return false; } else { u = (b[1] - oy) / dy; v = (b[4] - oy) / dy; if (u > v) { const s = u; u = v; v = s; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) return false; }
  if (Math.abs(dz) < 1e-7) { if (oz < b[2] || oz > b[5]) return false; } else { u = (b[2] - oz) / dz; v = (b[5] - oz) / dz; if (u > v) { const s = u; u = v; v = s; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) return false; }
  return true;
}
function lightProbe(lights) {
  const LC = 3, lg = new Map(), near = (x, z) => { const i = Math.floor(x / LC), j = Math.floor(z / LC), k = i * 1000 + j; let l = lg.get(k); if (!l) lg.set(k, (l = lights.filter((L) => Math.hypot(Math.max(i * LC - L.p.x, 0, L.p.x - (i + 1) * LC), Math.max(j * LC - L.p.z, 0, L.p.z - (j + 1) * LC)) < L.max + 0.2))); return l; };
  const boxes = SOLIDS.filter(WALLS_OUT), AOR = 1.5, CELL = 2, grid = new Map();
  for (const b of boxes) for (let i = Math.floor((b[0] - AOR) / CELL); i <= Math.floor((b[3] + AOR) / CELL); i++) for (let j = Math.floor((b[2] - AOR) / CELL); j <= Math.floor((b[5] + AOR) / CELL); j++) { const k = i * 1000 + j; let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(b); }
  for (const L of lights) if (!L.boxes) L.boxes = boxes.filter((b) => { const dx = Math.max(b[0] - L.p.x, 0, L.p.x - b[3]), dy = Math.max(b[1] - L.p.y, 0, L.p.y - b[4]), dz = Math.max(b[2] - L.p.z, 0, L.p.z - b[5]), d = Math.hypot(dx, dy, dz); return d < L.max && d > 0; });
  const DIR = [[0, 0, 1]]; for (let i = 0; i < 6; i++) DIR.push([Math.cos(i * 1.047) * 0.78, Math.sin(i * 1.047) * 0.78, 0.62]);
  const r = [0, 0, 0, 1];                                      // wynik: światło R, G, B i zacienienie 0..1 (ta sama tablica za każdym razem)
  return (x, y, z, nx, ny, nz, ao) => {
    const ox = x + nx * 0.16, oy = y + ny * 0.16, oz = z + nz * 0.16; let R = 0, G = 0, B = 0, occ = 0;
    for (const L of near(x, z)) {
      const dx = L.p.x - ox, dy = L.p.y - oy, dz = L.p.z - oz, d2 = dx * dx + dy * dy + dz * dz; if (d2 > L.max * L.max) continue;
      const d = Math.sqrt(d2) || 1e-3, c = (dx * nx + dy * ny + dz * nz) / d, w = c * 0.72 + 0.28; if (w <= 0) continue;         // miękkie światło obszarowe
      let I = (L.i * w * (1 - sstep(0.55, 1, d / L.max))) / (1 + d2 / (L.r * L.r)); if (I < 0.004) continue;
      if (L.last && hitBox(ox, oy, oz, dx, dy, dz, L.last, 0.97)) I *= 0.12; else { L.last = null; for (const b of L.boxes) if (hitBox(ox, oy, oz, dx, dy, dz, b, 0.97)) { I *= 0.12; L.last = b; break; } }                              // w cieniu zostaje odrobina odbitego światła
      R += L.c[0] * I; G += L.c[1] * I; B += L.c[2] * I;
    }
    if (ao) {
      const l = grid.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL));
      if (l) { const ax = Math.abs(ny) > 0.9 ? 1 : 0, tx = ax ? 0 : nz, ty = ax ? -nz : 0, tz = ax ? ny : -nx, tl = Math.hypot(tx, ty, tz) || 1, Tx = tx / tl, Ty = ty / tl, Tz = tz / tl, Bx = ny * Tz - nz * Ty, By = nz * Tx - nx * Tz, Bz = nx * Ty - ny * Tx;
        for (const [a, b, c] of DIR) { const dx = Tx * a + Bx * b + nx * c, dy = Ty * a + By * b + ny * c, dz = Tz * a + Bz * b + nz * c; for (const q of l) if (hitBox(ox, oy, oz, dx, dy, dz, q, AOR)) { occ++; break; } } }
    }
    const k = 1 - (ny > 0.6 && y > RIDGE.top - 0.05 && y < RIDGE.top + 0.16 ? 0.26 : 0.62) * (occ / DIR.length), g = 0.6 + 0.4 / k;     // półki na krawędzi skarpy jaśniejsze, bo czarne wyglądają jak szpary; zagłębienia przy wodzie mają świecić, więc światło lokalne mniej gaśnie
    r[0] = R * g; r[1] = G * g; r[2] = B * g; r[3] = k; return r;
  };
}
// Płaskie ścianki: każda dostaje średni kolor i średnie światło z kilku punktów; na dużych zostaje ślad przejścia w stronę rogów (18%).
// Ton zależy od kierunku ściany. Wynik: kolor i światło każdego wierzchołka.
async function bake(b, probe, ao, skip, tick) {
  const n = b.p.length / 9, col = new Float32Array(n * 9), glow = new Float32Array(n * 9), p = b.p, C = new Float64Array(12);
  for (let t = 0; t < n; t++) {
    if (t % 64 === 0) await tick(); if (skip && skip[t]) continue;
    const o = t * 9, nx = b.n[t * 3], ny = b.n[t * 3 + 1], nz = b.n[t * 3 + 2], ax = p[o], ay = p[o + 1], az = p[o + 2], ux = p[o + 3] - ax, uy = p[o + 4] - ay, uz = p[o + 5] - az, vx = p[o + 6] - ax, vy = p[o + 7] - ay, vz = p[o + 8] - az;
    const L = Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz)), m = Math.min(5, Math.ceil(L / EDGE)); let R = 0, G = 0, B = 0, K = 0, w = 0;
    for (let i = 0; i < m; i++) for (let j = 0; j < 2 * (m - i) - 1; j++) {                 // środki m² trójkącików
      const h = j >> 1, u = (h + (j % 2 ? 2 : 1) / 3) / m, v = (i + (j % 2 ? 2 : 1) / 3) / m, r = probe(ax + ux * u + vx * v, ay + uy * u + vy * v, az + uz * u + vz * v, nx, ny, nz, ao); R += r[0]; G += r[1]; B += r[2]; K += r[3]; w++; }
    R /= w; G /= w; B /= w; K /= w; const tone = 0.98 + 0.24 * (nx * -0.62 + ny * 0.42 + nz * -0.66), big = L > 0.9;
    for (let e = 0; e < 3; e++) { let q = 0, k = K, r0 = R, g0 = G, b0 = B;
      if (big) { const r = probe(p[o + e * 3], p[o + e * 3 + 1], p[o + e * 3 + 2], nx, ny, nz, ao); q = 0.18; k += (r[3] - K) * q; r0 += (r[0] - R) * q; g0 += (r[1] - G) * q; b0 += (r[2] - B) * q; }
      const d = o + e * 3; col[d] = b.c[t * 3] * k * tone; col[d + 1] = b.c[t * 3 + 1] * k * tone; col[d + 2] = b.c[t * 3 + 2] * k * tone; glow[d] = r0; glow[d + 1] = g0; glow[d + 2] = b0; }
  }
  return { col, glow };
}

// ======================================================================================================
//                                                   materiały
// ======================================================================================================
// Orientacja: strona A świeci na pomarańczowo, strona B (obrót) na różowo. pink() zmienia tylko ciepłe barwy; wodę i skały zostawia.
const pinkK = (z) => sstep(3, 9, z);
const pink = (c, k) => { if (k <= 0 || c[0] <= c[2] * 1.02) return c; const g = c[1] * (0.52 + 0.46 * c[1]), b = c[2] * 0.25 + 0.75 * (c[0] * 0.62 + c[1] * 0.25); return [c[0], c[1] + (g - c[1]) * k, c[2] + (b - c[2]) * k]; };
const uT = { value: 0 };                                      // wspólny czas mapy (woda, liście, poświata)
// Jeden materiał całej mapy: czysty kolor ścianki + wypieczone światło, bez żadnych faktur. Jasne miejsca są łagodnie ściskane, żeby nie traciły koloru.
// Kolor i światło wierzchołka to po 4 bajty (pierwiastek, więc ciemne odcienie nie tracą dokładności); normalną liczy karta z samej ścianki.
const GLOW_MAX = 4, pack = (a, max) => { const n = a.length / 3, o = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let e = 0; e < 3; e++) o[i * 4 + e] = Math.round(255 * Math.sqrt(sat(a[i * 3 + e] / max))); o[i * 4 + 3] = 255; } return new THREE.BufferAttribute(o, 4, true); };
const SKY = [[0.0290, -0.0015, -0.0145], [0.0153, 0.0025, -0.0067], [0.0827, 0.0152, -0.0288]].map((q) => q.map((v) => v / 0.92));     // średnie światło nieba dla ściany o danym ny (a + b·ny + c·ny²), policzone z gradientu w themeSakura
// Ścianka zamkniętej bryły, której przodu nie widać z żadnego miejsca nad polem gry (zapas na kamerę z góry i miniatury), nie jest rysowana.
const EYE = { x: 18, y0: 0.3, y1: 18, z: 27 };
const SUN = [9, 27, 2];                          // skąd świeci księżyc (themeSakura): cień rzucają tylko ścianki odwrócone od światła
function bakedMaterial(side) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side, shadowSide: THREE.BackSide }); m.defaultAttributeValues = { normal: [0, 1, 0] };   // cień rzucają tylne ściany brył: bez pasków na oświetlonych fasetkach
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uT;
    sh.vertexShader = 'attribute vec4 aGlow;\nvarying vec3 vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow.rgb * aGlow.rgb * ' + GLOW_MAX.toFixed(1) + ';').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= vColor.rgb;');
    sh.fragmentShader = 'uniform float uT; varying vec3 vGlow;\n' + sh.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= smoothstep(0.02, 0.24, dot(geometryNormal, directLight.direction));'))      // ściany prawie równoległe do światła: bez prążków cienia
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 gl = vGlow * (1.14 + 0.05 * sin(uT * 0.8)); totalEmissiveRadiance += diffuseColor.rgb * gl + gl * gl * 0.028;`)
        .replace('#include <opaque_fragment>', `{ float mx = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); if (mx > 0.62) outgoingLight *= (0.62 + 0.38 * (1.0 - exp(-(mx - 0.62) / 0.52))) / mx; }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'sakura-lowpoly2';
  return m;
}
// Trawa i zioła przy bryłach: wygięte źdźbła, falują na wietrze, przyjmują cień i wypieczone światło. Bez kolizji i trafień.
function grassMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uT;
    sh.vertexShader = 'uniform float uT; attribute vec3 aGlow; attribute float aW; varying vec3 vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vGlow = aGlow; vec3 wq = (modelMatrix * vec4(position, 1.0)).xyz; float w1 = sin(uT * 1.5 + wq.x * 0.7 + wq.z * 0.5) + 0.5 * sin(uT * 3.1 + wq.x * 2.3 - wq.z * 1.9); transformed.xz += aW * w1 * vec2(0.05, 0.03);`);
    sh.fragmentShader = 'varying vec3 vGlow;\n' + sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * 1.15;');
  };
  m.customProgramCacheKey = () => 'sakura-trawa';
  return m;
}
function leafMaterial() {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uT;
    sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 wq = (modelMatrix * vec4(position, 1.0)).xyz;
      transformed += vec3(sin(uT * 1.1 + wq.x * 0.9 + wq.y * 1.7), 0.7 * sin(uT * 1.6 + wq.z * 1.3 + wq.x), cos(uT * 0.9 + wq.z * 1.1 + wq.y)) * 0.028;`);
  };
  m.customProgramCacheKey = () => 'sakura-liscie';
  return m;
}
// Woda: ruchome, duże fasetki. Kolor całej fasetki zależy od odległości jej środka od brzegu (mapa odległości liczona raz przy budowie) i od jej
// nachylenia. Do tego ostra piana przy brzegu i skałach, pierścień fali, odbicie nieba i korony drzewa oraz kręgi wokół idącego gracza
// (uCam: pozycja kamery i siła, ustawiane w onBeforeRender siatki). uR = [x0, z0, 1/szer., 1/dł.] w układzie siatki, aC = [środek x, z, los].
const DMAX = 2.5;
function waterMaterial(tex, rect) {
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true }), uD = { value: tex }, uR = { value: new THREE.Vector4(rect[0], rect[1], 1 / (rect[2] - rect[0]), 1 / (rect[3] - rect[1])) };
  m.userData.uCam = { value: new THREE.Vector4(0, -99, 0, 0) };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uT, uD, uR, uCam: m.userData.uCam });
    sh.vertexShader = 'uniform float uT;\nuniform sampler2D uD;\nuniform vec4 uR;\nattribute vec3 aC;\nvarying float vS;\nvarying vec2 vL;\nvarying vec2 vD;\nvarying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vS = aC.z; vL = (position.xz - uR.xy) * uR.zw; vD = texture2D(uD, (aC.xy - uR.xy) * uR.zw).rg * ${DMAX.toFixed(1)}; vec3 w0 = (modelMatrix * vec4(position, 1.0)).xyz; vec2 dt = texture2D(uD, vL).rg * ${DMAX.toFixed(1)};
      float am = 0.012 + 0.024 * smoothstep(0.0, 0.8, dt.x) + 0.03 * (1.0 - smoothstep(0.2, 1.6, dt.y));
      transformed.y += am * (sin(uT * 1.15 + w0.x * 1.7 + w0.z * 0.6) + sin(uT * 0.85 - w0.z * 2.1 + w0.x * 0.9) + 0.6 * sin(uT * 1.9 + w0.x * 3.7 - w0.z * 2.9));
      vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = 'uniform float uT; uniform sampler2D uD; uniform vec4 uCam; varying float vS; varying vec2 vL; varying vec2 vD; varying vec3 vWP;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 dd = texture2D(uD, vL).rg * ${DMAX.toFixed(1)}; float d = dd.x;
      vec3 N = normalize(cross(dFdx(vWP), dFdy(vWP))); if (N.y < 0.0) N = -N;
      vec3 Vv = normalize(cameraPosition - vWP); float tilt = clamp((N.x * 0.8 + N.z * 0.6) * 6.0, -1.0, 1.0), sd = vD.x + (vS - 0.5) * 0.62 + tilt * 0.34;
      vec3 wc = mix(vec3(0.120, 0.085, 0.500), vec3(0.240, 0.190, 0.830), smoothstep(0.0, 0.35, sd));
      wc = mix(wc, vec3(0.420, 0.365, 0.990), smoothstep(0.30, 0.90, sd)); wc = mix(wc, vec3(0.640, 0.595, 1.0), smoothstep(0.80, 1.75, sd)); wc *= 1.0 + tilt * 0.20 + (vS - 0.5) * 0.10;
      wc += vec3(0.20, 0.19, 0.22) * pow(0.5 + 0.5 * sin(uT * 0.9 + vS * 60.0), 14.0);          // pojedyncze fasetki rozbłyskują
      vec3 Nr = normalize(vec3(N.x * 1.2, 1.0, N.z * 1.2)), R = reflect(-Vv, Nr); float F = pow(1.0 - clamp(dot(Vv, Nr), 0.0, 1.0), 3.0);
      vec3 rc = mix(vec3(0.230, 0.130, 0.420), vec3(0.050, 0.046, 0.190), smoothstep(0.02, 0.65, R.y));
      vec3 oc = vec3(0.0, 8.3, 0.0) - vWP; float b = dot(oc, R), q = 27.0 - (dot(oc, oc) - b * b), can = b > 0.0 ? smoothstep(0.0, 14.0, q) : 0.0;
      wc = mix(wc, rc, F * 0.5); wc = mix(wc, vec3(1.0, 0.560, 0.330), can * (0.05 + 0.42 * F));
      float fw = clamp(fwidth(d), 0.004, 0.2), ed = d + (vS - 0.5) * 0.04, foam = 0.88 * (1.0 - smoothstep(0.066, 0.070 + fw * 1.5, ed)) / (1.0 + fw * 5.0), rr = fract(d * 1.35 - uT * 0.13), thin = 1.0 / (1.0 + fw * 22.0);
      foam += 0.42 * thin * smoothstep(0.0, 0.01 + fw * 2.0, rr) * (1.0 - smoothstep(0.055, 0.065 + fw * 2.0, rr)) * (1.0 - smoothstep(0.25, 0.75, d));          // pierścień odchodzący od brzegu
      foam += (1.0 - smoothstep(0.10, 0.75, vD.y)) * (0.34 + 0.26 * sin(uT * 6.0 + vS * 40.0));                                  // spienione fasetki pod wodospadem
      float cd = distance(vWP.xz, uCam.xz); foam += uCam.w * 0.8 * smoothstep(0.70, 0.78, sin(cd * 11.0 - uT * 9.0)) * smoothstep(0.12, 0.3, cd) * (1.0 - smoothstep(0.35, 1.5, cd));
      diffuseColor.rgb = mix(wc, vec3(0.860, 0.835, 1.0), clamp(foam, 0.0, 0.9));
      diffuseColor.a = smoothstep(-0.01, 0.05, d) * 0.12 + 0.88;`);
  };
  m.customProgramCacheKey = () => 'sakura-woda3';
  return m;
}
// mapa odległości: R = do brzegu i skał, G = do linii wodospadu (0..DMAX)
async function distTex(rect, shore, fall, tick) {
  const W = 160, H = Math.max(32, Math.round((W * (rect[3] - rect[1])) / (rect[2] - rect[0]))), a = new Uint8Array(W * H * 4), X = (i) => rect[0] + ((i + 0.5) / W) * (rect[2] - rect[0]), Z = (j) => rect[1] + ((j + 0.5) / H) * (rect[3] - rect[1]);
  const S = 5, cw = Math.ceil(W / S) + 1, ch = Math.ceil(H / S) + 1, C = new Float32Array(cw * ch), far = S * 1.5 * Math.max((rect[2] - rect[0]) / W, (rect[3] - rect[1]) / H) + 0.8; for (let j = 0; j < ch; j++) { await tick(); for (let i = 0; i < cw; i++) C[j * cw + i] = shore(X(i * S), Z(j * S)); }
  for (let j = 0; j < H; j++) { await tick(); for (let i = 0; i < W; i++) { const x = X(i), z = Z(j), k = (j * W + i) * 4, u = Math.floor(i / S), v = Math.floor(j / S), o = v * cw + u, fu = i / S - u, fv = j / S - v, q = [C[o], C[o + 1], C[o + cw], C[o + cw + 1]], d = Math.min(...q) > far ? (q[0] * (1 - fu) + q[1] * fu) * (1 - fv) + (q[2] * (1 - fu) + q[3] * fu) * fv : shore(x, z); a[k] = 255 * sat(d / DMAX); a[k + 1] = 255 * sat(fall(x, z) / DMAX); a[k + 3] = 255; } }
  const t = new THREE.DataTexture(a, W, H, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
// wodospad: duże fasetki, po których w dół biegną jasne pasy; aF = [w poprzek 0..1, wysokość 1..0], aR = [wysokość środka fasetki, los kolumny, los fasetki]
function fallMaterial(k) {
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, side: THREE.DoubleSide, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uT;
    sh.vertexShader = 'uniform float uT;\nattribute vec2 aF;\nattribute vec3 aR;\nvarying vec2 vF;\nvarying vec3 vR;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = aF; vR = aR; transformed.z += (1.0 - aF.y) * 0.03 * sin(uT * 5.0 + aF.x * 17.0 + aF.y * 5.0);');
    sh.fragmentShader = 'uniform float uT; varying vec2 vF; varying vec3 vR;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float a = 0.5 + 0.5 * sin(6.2831 * (vR.x * ${k ? '1.7' : '1.3'} + uT * ${k ? '1.25' : '0.85'} + vR.y)), st = smoothstep(0.30, 1.0, a * 0.72 + vR.z * 0.28), foot = smoothstep(0.80, 1.0, 1.0 - vR.x), lip = smoothstep(0.86, 0.97, vR.x);
      diffuseColor.rgb = mix(mix(vec3(0.190, 0.145, 0.760), vec3(0.380, 0.325, 0.980), vR.z), vec3(0.730, 0.695, 1.0), clamp(st * 0.80 + lip * 0.35 + foot * 0.45, 0.0, 1.0));
      diffuseColor.a = ${k ? 'step(0.62, vR.z * 0.62 + st * 0.5) * 0.55' : '0.94'};`);
  };
  m.customProgramCacheKey = () => 'sakura-wodospad3-' + k;
  return m;
}
// krople odbijające się pod wodospadem: małe punkty lecące łukiem
function splashMesh(fall, n, rand) {
  const p = new Float32Array(n * 3), v = new Float32Array(n * 4); for (let i = 0; i < n; i++) { p.set([fall.x0 + 0.1 + rand() * (fall.x1 - fall.x0 - 0.2), WATER + 0.03, fall.z - 0.5 - rand() * 0.12], i * 3); v.set([(rand() - 0.5) * 0.7, 0.7 + rand() * 0.9, -0.15 - rand() * 0.75, rand()], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aV', new THREE.BufferAttribute(v, 4)); g.boundingSphere = new THREE.Sphere(V(), 60);
  const m = new THREE.ShaderMaterial({ uniforms: { uT, uH: { value: 700 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform float uT; uniform float uH; attribute vec4 aV; varying float vA; void main() { float f = fract(uT * (0.9 + aV.w * 0.6) + aV.w * 7.0), t = f * 0.62; vec3 p = position + aV.xyz * t; p.y += -2.6 * t * t; vA = 1.0 - f; vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = clamp(uH * (0.022 + 0.02 * aV.w) / max(0.3, -v.z), 1.0, 26.0); }',
    fragmentShader: 'varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vec3(0.80, 0.76, 1.0) * (1.0 - r * r) * vA * 0.85, 1.0); }' });
  const q = new THREE.Points(g, m); q.renderOrder = 3; q.userData.deco = true; q.name = 'krople'; q.onBeforeRender = (r) => { m.uniforms.uH.value = r.getDrawingBufferSize(new THREE.Vector2()).y * 0.65; }; return q;
}
// miękkie plamki światła zwrócone do kamery: [środek, rozmiar, kolor, ziarno, unoszenie]. Zbliżona kamera wygasza plamkę (bez zalewania ekranu).
export function haloMesh(list, time = uT) {
  const n = list.length, Q = 8, R = 1 / Math.cos(PI / Q), pos = new Float32Array(n * Q * 3), cor = new Float32Array(n * Q * 2), col = new Float32Array(n * Q * 3), dat = new Float32Array(n * Q * 3), idx = [];      // ośmiokąt tuż za widocznym brzegiem plamki: o 40% mniej pikseli niż kwadrat
  list.forEach((h, i) => {
    for (let k = 0; k < Q; k++) { const a = i * Q + k, f = ((k + 0.5) / Q) * PI * 2; pos.set([h.p.x, h.p.y, h.p.z], a * 3); cor.set([Math.cos(f) * R, Math.sin(f) * R], a * 2); col.set(h.c, a * 3); dat.set([h.s, h.seed ?? hash(h.p.x, h.p.z), h.rise || 0], a * 3); }
    for (let k = 1; k < Q - 1; k++) idx.push(i * Q, i * Q + k, i * Q + k + 1);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('corner', new THREE.BufferAttribute(cor, 2)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aD', new THREE.BufferAttribute(dat, 3)); g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(V(), 400);
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: time }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uT; attribute vec2 corner; attribute vec3 aCol; attribute vec3 aD; varying vec2 vC; varying vec3 vCol;
      void main() {
        vec3 p = position; float k = 1.0, s = aD.x;
        if (aD.z > 0.0) { float f = fract(aD.y + uT * 0.055); p.y += f * aD.z; p.x += sin(uT * 0.4 + aD.y * 30.0) * 0.3 * f; k = sin(3.14159 * f); s *= 0.7 + 0.7 * f; }
        else k = 0.92 + 0.08 * sin(uT * 0.9 + aD.y * 40.0);
        vec4 v = modelViewMatrix * vec4(p, 1.0); float d = -v.z;
        k *= smoothstep(s * 0.35, s * 2.1, d);
        v.z += min(s * 0.55, max(0.0, d - 0.3) * 0.5);             // bliżej kamery: mniej ostrych przecięć ze skałami
        v.xy += corner * s; vC = corner; vCol = aCol * k; gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `varying vec2 vC; varying vec3 vCol;
      void main() { float a = max(0.0, 1.0 - dot(vC, vC)); gl_FragColor = vec4(vCol * (a * a * a), 1.0); }`,
  });
  const q = new THREE.Mesh(g, m); q.name = 'plamki'; q.frustumCulled = false; q.renderOrder = 4; q.userData.deco = true; return q;
}

// ---------------- tafla wody: nieregularna siatka fasetek na prostokącie; shore(x, z) = odległość od brzegu ----------------
function waterGeo(rects, y, seed) {
  const P = [], S = [];
  for (const [x0, z0, x1, z1] of rects) {
    const nx = Math.max(1, Math.round((x1 - x0) / 0.78)), nz = Math.max(1, Math.round((z1 - z0) / 0.78));
    const at = (i, j) => { const e = i === 0 || j === 0 || i === nx || j === nz; return [x0 + ((x1 - x0) * i) / nx + (e ? 0 : (hash(i + seed, j) - 0.5) * 0.5), z0 + ((z1 - z0) * j) / nz + (e ? 0 : (hash(i, j + seed) - 0.5) * 0.5)]; };
    const T = (a, b, c) => { const r = hash((a[0] + b[0] + c[0]) * 1.1, (a[1] + b[1] + c[1]) * 0.9); for (const q of [a, b, c]) { P.push(q[0], y, q[1]); S.push((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, r); } };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); if (hash(i + 2, j + seed) > 0.5) { T(a, c, b); T(b, c, d); } else { T(a, c, d); T(a, d, b); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(S, 3)); g.computeVertexNormals(); return g;
}
const rectIn = (x, z, r) => Math.min(x - r[0], r[2] - x, z - r[1], r[3] - z), rectOut = (x, z, b) => Math.hypot(Math.max(b[0] - x, 0, x - b[3]), Math.max(b[2] - z, 0, z - b[5]));

// ======================================================================================================
//                                                 składanie mapy
// ======================================================================================================
// pause: funkcja oddająca czas przeglądarce; budowa robi przerwę co ok. 10 ms, więc wczytywanie nie zacina gry
export async function buildSakura(pause) {
  let t0 = performance.now(); const tick = async () => { if (pause && performance.now() - t0 > 10) { await pause(); t0 = performance.now(); } };
  const rand = rng(20261227), root = new THREE.Group(); root.name = 'Sakura'; root.userData.sun = SUN;
  const ground = new Buf(), A = new Buf(), D = new Buf(), G = new Buf(), K = new Buf(), BR = new Buf(), lights = [], halos = [];    // A: twarde bryły strony A, D: ozdoby, G: świecące, K: środek mapy
  const petal = (x, y, z, q, r, c) => { const C2 = Math.cos(q), S2 = Math.sin(q), at = (u, v, h) => V(x + (C2 * u - S2 * v) * r, y + h * r, z + (S2 * u + C2 * v) * r), b = at(-1, 0, 0), l = [at(0.1, -0.68, 0.34), at(0.78, -0.42, 0.36), at(0.56, 0, 0.1), at(0.78, 0.42, 0.36), at(0.1, 0.68, 0.34)], dk = c.map((v) => v * 0.7); for (let k = 0; k < 4; k++) T.leaves.tri(b, l[k + 1], l[k], k < 2 ? c : dk, k < 2 ? c : dk, k < 2 ? c : dk); };   // opadły płatek: dwie jasne i dwie ciemne ścianki
  const T = { wood: new Buf(), leaves: new Leaves(), tips: [] };
  terrain(ground, D, rand); await tick();

  // ---- skały, stopnie, kamienie do przejścia ----
  for (const b of ROCKS) {
    await tick(); const y = b[1] > 1 ? b[1] : LAND, wet = b[1] === 0, rim0 = wet && b[4] > 2; crag(A, b, wet && b[4] > 2 ? BASIN.top : y, rand, { plates: A, out: rim0 ? 0.13 : 0.05, tight: rim0, bury: b[1] >= RIDGE.top ? RIDGE.top - LAND + 0.1 : 0.12 });     // głazy na skarpie sięgają do ziemi, więc nigdzie nie wiszą nad krawędzią
    if (!wet) chips(A, b, y, rand, 1 + Math.floor(rand() * 3));
  }
  // stopnie: naturalne płyty na ciemnym rdzeniu; schody na skarpę mają po bokach głazy. Własna losowość, żeby reszta mapy się nie przesuwała.
  { const rs = rng(90210), core = (x0, z0, x1, z1, t) => rock(A, [x0 + 0.05, 0.3, z0, x1 - 0.05, t, z1], rs, { flat: true, out: 0, bury: 0, corner: 0.03, cols: ROCK_LOW });
    const row = (P, L, v0, v1, top, h, n, o = 0) => { let p = -0.05 + o; const end = L + 0.05 + o; for (let i = 0; i < n; i++) { const e = i === n - 1 ? end : p + ((end - p) / (n - i)) * (0.78 + rs() * 0.44), dz = (rs() - 0.5) * 0.1; slab(A, P, p + 0.008, e - 0.008, v0 + dz, v1, top - (i % 2) * 0.006, h, rs); p = e; } };
    for (const [x0, z0, x1, z1, t] of STEPS) { const ax = x1 - x0 > z1 - z0; core(ax ? x0 : x0 + 0.12, ax ? z0 + 0.12 : z0 + 0.05, x1, ax ? z1 : z1 - 0.05, t - 0.06); row(ax ? (u, v, y) => V(x0 + u, y, z0 + v) : (u, v, y) => V(x0 + v, y, z1 - u), ax ? x1 - x0 : z1 - z0, 0, ax ? z1 - z0 : x1 - x0, t, 0.62, ax ? 2 : 3); }
    for (const s of STAIRS) {
      const P = (u, v, y) => (s.dir > 0 ? V(s.x0 + u, y, s.foot + v) : V(s.x1 - u, y, s.foot - v)), L = s.x1 - s.x0, D1 = STAIR.n * STAIR.tread;
      for (let i = 0; i < STAIR.n; i++) { const v = i * STAIR.tread, t = LAND + STAIR.rise * (i + 1), a = P(0, v + 0.14, 0), b = P(0, D1, 0); core(s.x0, Math.min(a.z, b.z), s.x1, Math.max(a.z, b.z), t - 0.05); row(P, L, v, v + STAIR.tread + 0.2, t, STAIR.rise + 0.12, i % 3 === 1 ? 1 : 2, (rs() - 0.5) * 0.2); }
    }
    for (const b of CHEEKS) { crag(A, b, LAND, rs, { out: 0.06 }); chips(A, b, LAND, rs, 1); }
  }
  rand.set(1412545963);                                        // stały punkt: dalsza część mapy wygląda tak samo niezależnie od schodów
  for (const [x, z, s] of STONES) rock(A, [x - s, 0, z - s, x + s, LAND, z + s], rand, { flat: true, out: 0.02 });
  // brzegi dolnego źródła i progi misy: niskie kamienie, które łamią proste krawędzie
  const shoreStones = (x0, z0, x1, z1, y, h, skip, bury = 0.1, rowno = false) => { const L = Math.hypot(x1 - x0, z1 - z0); for (let a = 0.1; a < L; a += 0.38 + rand() * 0.42) { const x = x0 + ((x1 - x0) * a) / L + (rand() - 0.5) * 0.16, z = z0 + ((z1 - z0) * a) / L + (rand() - 0.5) * 0.16, r = 0.17 + rand() * 0.24; if (skip && skip(x, z)) continue; const q = rand(), b = (t) => [x - r, y, z - r * 0.8, x + r, y + h * t, z + r * 0.8]; rockJak(A, b(0.6 + q * 0.8), b(rowno ? 1.15 + q * 0.35 : 0.6 + q * 0.8), rand, { bury }); } };
  const P = POOL; for (const e of [[P.x0, P.z0, P.x1, P.z0], [P.x0, P.z0, P.x0, P.z1], [P.x1, P.z0, P.x1, P.z1]]) shoreStones(...e, 0.18, 0.42);
  shoreStones(BASIN.x0, BASIN.z0 - 0.12, 1.4, BASIN.z0 - 0.12, 0.1, 0.4, (x) => x > FALL.x0 - 0.1 && x < FALL.x1 + 0.1);
  for (const e of [[2.0, -3.78, 4.65, -3.78], [-5.08, -1.4, -5.08, 2.2]]) shoreStones(...e, BASIN.top - 0.12, 0.17, null, 0.1, true);

  // kolumny i odłupane płyty wzdłuż ścian skarp: ściana przestaje być gładkim pudłem (wystaje najwyżej 21 cm)
  const slabs = (ax, pos, out, a0, a1) => { for (let a = a0 + 0.05; a < a1 - 0.3;) { const w = 0.55 + rand() * 0.95, e = Math.min(a1, a + w), g = 0.1 + rand() * 0.1, full = rand() < 0.58, t = full ? RIDGE.top + 0.03 + rand() * 0.07 : LAND + (RIDGE.top - LAND) * (0.3 + rand() * 0.5), lo = out > 0 ? pos - 0.5 : pos - g, hi = out > 0 ? pos + g : pos + 0.5; if (rand() < 0.9) { const b = (t) => (ax === 'x' ? [lo, LAND, a, hi, t, e] : [a, LAND, lo, e, t, hi]); rockJak(A, b(t), b(Math.min(t, RIDGE.top - 0.03)), rand, { bury: 0.1, corner: 0.16, tight: true }); } a = e - 0.08 + (rand() < 0.3 ? rand() * 0.5 : 0); } };
  slabs('x', RIDGE.x1, 1, RIDGE.z0 - 0.06, RIDGE.z1 + 0.06); slabs('z', RIDGE.z0, -1, -13.15, RIDGE.x1 + 0.06); slabs('z', RIDGE.z1, 1, -14.05, RIDGE.x1 + 0.06); slabs('z', RIDGE.z0, -1, -OX + 0.3, -15.5); slabs('z', RIDGE.z1, 1, -OX + 0.3, -16.4);

  // ---- wielkie drzewo: kopiec i pień wspólne, konary i korzenie strony A (B = obrót) ----
  rock(K, [-TREE.root[0], BASIN.top, -TREE.root[1], TREE.root[0], TREE.rootTop, TREE.root[1]], rand, { out: 0.12 });
  tube(K, [V(0, 1.9, 0), V(0, 2.9, 0), V(0, 4.1, 0), V(0, 5.3, 0), V(0, 6.1, 0)], [1.02, 0.86, 0.76, 0.7, 0.52], 8, rand, BARK);
  const kopiec = K.hulls[K.hulls.length - 1], rk = rng(6161); for (const a of [0.35, 1.25, 2.1, 2.85]) { const c = Math.cos(a), s = Math.sin(a); tube(PUSTY, [V(), V(1), V(2), V(3)], [1, 1, 1, 1], 6, rand, BARK); const na = (e) => naSkale(kopiec, V(0, BASIN.top, 0), V(c * Math.cos(e), Math.sin(e), s * Math.cos(e))), k = na(0); tube(T.wood, [V(c * 0.5, 3.1, s * 0.5), V(c * 0.86, 2.56, s * 0.8), na(0.42), na(0.12), V(k.x + c * 0.03, BASIN.top - 0.1, k.z + s * 0.03)], [0.32, 0.26, 0.2, 0.15, 0.1], 6, rk, BARK); }
  const big = { leaf: 1.12, flowers: 0.4, top: 11.4, bottom: 6.0 };
  for (const [a, y, up, len] of [[0.2, 5.1, 0.34, 3.3], [1.25, 5.6, 0.62, 2.9], [2.3, 4.8, 0.3, 3.5], [1.9, 6.0, 1.6, 2.6]]) branch(T, V(Math.cos(a) * 0.25, y, Math.sin(a) * 0.25), V(Math.cos(a), up, Math.sin(a)).normalize(), len, 0.4, 3, rng(Math.round(a * 1000 + 77)), big);
  for (const [x, y, z] of [[3.6, 7.6, 1.4], [0.4, 8.6, 2.6], [-3.2, 7.4, 2.8], [2.2, 9.2, -0.4]]) lights.push({ p: V(x, y, z), c: [1.0, 0.5, 0.27], i: 0.72, r: 5.0, max: 17 });
  // krzew o pomarańczowych liściach na wysepce
  { const x = -3.9, z = -7.4, y = 1.35, r = rng(515), o = { leaf: 0.72, flowers: 0.12, orange: true, top: 3.2, bottom: 1.7 };
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; branch(T, V(x, y - 0.1, z), V(Math.cos(a) * 0.55, 1, Math.sin(a) * 0.55).normalize(), 0.75, 0.075, 2, r, o); }
    lights.push({ p: V(x, y + 0.9, z), c: [1.0, 0.5, 0.2], i: 1.5, r: 1.1, max: 5, halo: 1.25 }); }

  for (const o of OBJECTS) { await tick(); object(o, A, D, T, G, rand, lights); }

  // ---- woda świeci: siatka punktowych świateł tuż nad lustrem ----
  const wc = [0.70, 0.64, 1.0], pool = (x, y, z, i, r) => { lights.push({ p: V(x, y, z), c: wc, i, r, max: 7 }); };
  for (const x of [-6.0, -4.6, -2.4, -0.6, 0.6]) for (const z of [-9.1, -5.6]) pool(x, WATER + 0.22, z, 0.66, 1.5);
  for (const x of [-6.1, -2.2, 0.4]) pool(x, WATER + 0.22, -7.4, 0.62, 1.5);
  for (const [x, z] of [[-3.9, -2.5], [-2.5, -2.6], [0, -2.5], [2.7, -2.5], [3.9, -1.4], [3.9, 0], [-3.9, -0.9]]) pool(x, BASIN.water + 0.22, z, 0.66, 1.5);

  await tick();
  // ---- brzeg dioramy za granicą pola: niskie skały, świerczki, kępki ----
  const outside = (x, z) => ZY[zone(x, z)] - 0.06 + rim(x, z) * 0.6;
  const coneIn = (D) => (x, y, z, h, r) => {                             // świerk: pień i 4–6 pięter z gwiaździstym, opadającym brzegiem
    if (h <= 0.6) y -= h * 0.14; const n = h > 1.1 ? 4 : h > 0.5 ? 3 : 2, m = h > 0.7 ? 6 : 5, lean = V((rand() - 0.5) * 0.08 * h, 0, (rand() - 0.5) * 0.08 * h), F = []; if (h > 0.6) D.geo(cyl(r * 0.16, r * 0.1, h * 0.3, 5, x, y - 0.05, z), () => tint(rand, BARK[1]));
    for (let k = 0; k < n; k++) { const t = k / n, R = r * (1 - t * 0.82) * (0.9 + rand() * 0.2), y0 = y + h * (0.14 + t * 0.72), y1 = y0 + h * (0.46 - t * 0.14), a0 = rand() * 6.28, top = V(x + lean.x * (t + 0.3), Math.min(y + h, y1), z + lean.z * (t + 0.3)), c0 = pick(rand, PINE), rim = [];
      for (let i = 0; i < m; i++) { const a = a0 + (i / m) * 6.283, q = R * (0.94 + rand() * 0.14); rim.push(V(x + lean.x * t + Math.cos(a) * q, y0, z + lean.z * t + Math.sin(a) * q)); }
      const mid = V(x + lean.x * t, y0 + h * 0.03, z + lean.z * t); for (let i = 0; i < m; i++) { const e = (i + 1) % m, c = tint(rand, mix(c0, PINE_TIP, 0.08 + t * 0.34), 0.16); F.push([rim[i], rim[e], top, c, mid]); D.triOut(rim[i], rim[e], mid, mix(c, [0, 0, 0], 0.5), top); } }
    D.out(F); };
  const D0 = D; { const D = BR, swierki = [], cone = (x, y, z, h, r) => { const K = new Buf(); coneIn(K)(x, y, z, h, r); swierki.push({ K, x, y, z, r }); };
  for (let z = -OZ + 0.8; z < 0; z += 1.0 + rand() * 0.9) for (const s of [-1, 1]) { const x = s * (HX + 0.55 + rand() * 0.9), r = 0.4 + rand() * 0.45, h = 0.35 + rand() * 0.55, y = outside(x, z); if (rand() < 0.7 && zone(x, z - 0.95) === zone(x, z + 0.95)) rock(D, [x - r, y, z - r * 0.9, x + r, y + h, z + r * 0.9], rand, { cols: EDGE_ROCK, bury: 0.3 }); for (let k = 0; k < 2; k++) if (rand() < 0.85) cone(s * (HX + 0.9 + k * 0.8 + rand() * 0.7), outside(s * 18.4, z + 0.5), z + rand() * 0.9, 0.8 + rand() * 1.5, 0.27 + rand() * 0.2); }
  for (let x = -HX; x < HX; x += 1.0 + rand() * 0.9) { const z = -HZ - 0.55 - rand() * 0.9, r = 0.4 + rand() * 0.45, h = 0.35 + rand() * 0.6, y = outside(x, z); if (rand() < 0.7) rock(D, [x - r, y, z - r * 0.9, x + r, y + h, z + r * 0.9], rand, { cols: EDGE_ROCK }); for (let k = 0; k < 2; k++) if (rand() < 0.85) cone(x + rand() * 0.9, outside(x, -27.5), -HZ - 0.9 - k * 0.8 - rand() * 0.6, 0.9 + rand() * 1.7, 0.28 + rand() * 0.22); }
  for (const [x, z, s] of [[-18.4, -24.6, 1.1], [18.5, -23.2, 1.0], [18.4, -9.6, 0.85], [-7.6, -27.7, 0.95]]) { const y = outside(x, z); rock(D, [x - 1.0, y, z - 0.8, x + 1.0, y + 0.8, z + 0.8], rand); smallTree(T, D, x, y, z, s, rand, Math.round(400 + x * 13 - z * 7)); lights.push({ p: V(x, y + 4.2 * s, z), c: [1.0, 0.52, 0.26], i: 1.55, r: 2.9, max: 10 }); }
  // świerk, który trafił w głaz, staje obok niego; gdy obok nie ma miejsca, znika
  const wolne = (x, z, r) => !BR.hulls.some((h) => x > h.b[0] - r && x < h.b[2] + r && z > h.b[1] - r && z < h.b[3] + r);
  const stoi = []; for (const { K, x, y, z, r } of swierki) { let dx = 0, dz = 0, ok = wolne(x, z, r * 0.62); for (let i = 0; i < 48 && !ok; i++) { const a = i * 2.4, d = 0.12 + i * 0.026; dx = Math.cos(a) * d; dz = Math.sin(a) * d; const u = x + dx, v = z + dz; ok = (Math.abs(u) > HX + r + 0.1 || v < -HZ - r - 0.1) && Math.abs(u) < OX - 0.25 && v > -OZ + 0.25 && v < 0.6 && zone(u, v) === zone(x, z) && wolne(u, v, r * 0.62) && !stoi.some((q) => Math.hypot(q[0] - u, q[1] - v) < (q[2] + r) * 0.6); }
    if (!ok) continue; stoi.push([x + dx, z + dz, r]); const dy = dx || dz ? outside(x + dx, z + dz) - outside(x, z) : 0; for (let i = 0; i < K.p.length; i += 3) BR.p.push(K.p[i] + dx, K.p[i + 1] + dy, K.p[i + 2] + dz); for (const v of K.n) BR.n.push(v); for (const v of K.c) BR.c.push(v); }
  } const cone = coneIn(D);
  const free = (x, z, m) => !SOLIDS.some((b) => b[4] > LAND + 0.05 && b[4] < 8.5 && x > b[0] - m && x < b[3] + m && z > b[2] - m && z < b[5] + m) && zone(x, z) === 'land';
  // płyty wzdłuż ścieżek: płaskie, lekko nad gruntem, prowadzą od spawnu do misy i na skarpy
  { const put = []; for (const Q of PATHS) for (let i = 0; i < Q.length - 1; i++) { const [a, b] = [Q[i], Q[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; for (let t = 0.2; t < L; t += 0.62 + rand() * 0.25) { const o = (rand() - 0.5) * 0.75, x = a[0] + ((b[0] - a[0]) * t) / L + nx * o, z = a[1] + ((b[1] - a[1]) * t) / L + nz * o, r = 0.26 + rand() * 0.16; if (z > -0.3 || !free(x, z, r * 0.7) || put.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + r + 0.03)) continue; put.push([x, z, r]); } }
    for (const [x, z, r] of put) { const n = 5 + Math.floor(rand() * 2), a0 = rand() * 6.28, c = tint(rand, pick(rand, FLAG)), y = LAND + 0.045 + rand() * 0.02, P1 = [], P0 = []; for (let k = 0; k < n; k++) { const a = a0 + (k / n) * 6.283, q = r * (0.82 + rand() * 0.3); P1.push(V(x + Math.cos(a) * q * 0.88, y, z + Math.sin(a) * q * 0.88)); P0.push(V(x + Math.cos(a) * q, LAND - 0.06, z + Math.sin(a) * q)); }
      const m = V(x, y, z), u = V(x, y - 1, z); for (let k = 0; k < n; k++) { const e = (k + 1) % n; D.triOut(m, P1[k], P1[e], c, u); D.triOut(P1[k], P0[k], P0[e], mix(c, SOIL_DARK[0], 0.5), V(x, y - 0.05, z)); D.triOut(P1[k], P0[e], P1[e], mix(c, SOIL_DARK[0], 0.5), V(x, y - 0.05, z)); } } }
  // świecące drzewka w szczelinach przy skałach (jak na obrazku): rozjaśniają ciemne ściany, pierwsze stoi na wprost spawnu
  for (const [x, z, h] of [[0.15, -20.22, 1.0], [-10.12, -15.0, 0.95], [11.0, -11.7, 0.9], [-10.2, -3.55, 0.8]]) {
    const r = rng(Math.round(600 + x * 31 - z * 17)), o = { leaf: 0.62, flowers: 0.22, orange: true, top: LAND + 1.7 * h, bottom: LAND + 0.6 };
    for (let i = 0; i < 3; i++) { const a = i * 2.09 + r(); branch(T, V(x, LAND - 0.06, z), V(Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4).normalize(), 0.52 * h, 0.05, 2, r, o); }
    lights.push({ p: V(x, LAND + 1.05 * h, z - 0.12), c: [1.0, 0.52, 0.24], i: 0.8, r: 1.15, max: 5, halo: 0.6 });
  }
  // świecące kwiatki przy skałach: kremowo-pomarańczowe płatki, ciepła plama światła na gruncie
  const blossom = (x, z) => { const n = 2 + Math.floor(rand() * 3); for (let i = 0; i < n; i++) { const a = rand() * 6.28, r = i ? 0.12 + rand() * 0.18 : 0, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = 0.12 + rand() * 0.16; D.tri(V(px - 0.012, LAND - 0.02, pz), V(px + 0.012, LAND - 0.02, pz), V(px, LAND + h, pz), TUFT[0]); flower(T.leaves, V(px, LAND + h, pz), V((rand() - 0.5) * 0.7, 1, (rand() - 0.5) * 0.7).normalize(), 0.07 + rand() * 0.05, rand, i % 2 ? L_ORANGE : L_MID, F_RED); }
    lights.push({ p: V(x, LAND + 0.34, z), c: [1.0, 0.52, 0.24], i: 0.8, r: 0.5, max: 2.4 }); halos.push({ p: V(x, LAND + 0.24, z), s: 0.4, c: [0.07, 0.035, 0.015] }); };
  // w polu gry: małe świerczki i trawa przy skałach (niskie, bez kolizji), opadłe płatki
  for (const b of ROCKS) { if (b[1] !== LAND) continue; for (let i = 0; i < 6; i++) { const a = rand() * 6.28, q0 = 0.25 + rand() * 0.4, x = (b[0] + b[3]) / 2 + Math.cos(a) * ((b[3] - b[0]) / 2 + q0), z = (b[2] + b[5]) / 2 + Math.sin(a) * ((b[5] - b[2]) / 2 + q0); if (!free(x, z, 0.12) || pathD(x, z) < 0.55) continue;
    if (i === 0) { blossom(x, z); continue; }
    if (rand() < 0.6) cone(x, LAND - 0.03, z, 0.26 + rand() * 0.3, 0.11 + rand() * 0.07); } }
  await tick();
  // kępy trawy i ziół: przy każdej bryle, na brzegu wody i za granicą pola; zasłaniają styk skał z gruntem
  const GR = new Grass(), OTO = [A, D, T.wood, K, BR].flatMap((q) => q.hulls || []), KLODY = OBJECTS.filter((o) => o.t === 'log'), tuft = (x, z, y, k, wet) => { const n = 3 + Math.floor(rand() * 2.5), pal = wet ? GRASS_WET : rand() < 0.2 ? GRASS_WARM : GRASS; for (let i = 0; i < n; i++) { const a = rand() * 6.28, r = rand() * 0.12 * k; const q = [x + Math.cos(a) * r, y, z + Math.sin(a) * r, a + (rand() - 0.5), (0.15 + rand() * 0.17) * k, (0.03 + rand() * 0.02) * k, tint(rand, mix(pick(rand, GRASS_LOW), pick(rand, pal), 0.35 + rand() * 0.6), 0.08)], u = q[0], v = q[2]; if (wSkale(OTO, u, y + 0.07, v) || wSkale(OTO, -u, y + 0.07, -v) || KLODY.some((o) => y < LAND + 0.5 && Math.abs(u - o.x) < 1.95 && Math.abs(v - o.z) < 0.42)) continue; GR.blade(...q); } };
  const hug = (b, y, step, chance, k) => { const per = 2 * (b[3] - b[0] + b[5] - b[2]); for (let t = rand() * step; t < per; t += step * (0.6 + rand() * 0.8)) { if (rand() > chance) continue; const w = b[3] - b[0], d = b[5] - b[2], o = 0.02 + rand() * rand() * 0.42; let x, z; if (t < w) { x = b[0] + t; z = b[2] - o; } else if (t < w + d) { x = b[3] + o; z = b[2] + t - w; } else if (t < 2 * w + d) { x = b[3] - (t - w - d); z = b[5] + o; } else { x = b[0] - o; z = b[5] - (t - 2 * w - d); }
    const zo = zone(x, z); if ((y === LAND ? zo !== 'land' : zo !== 'ridge') || Math.abs(x) > HX + 0.4 || z > 0.2 || (y === LAND && (pathD(x, z) < 0.42 || SOLIDS.some((q) => q[4] > y + 0.12 && q[4] < 8.5 && x > q[0] + 0.05 && x < q[3] - 0.05 && z > q[2] + 0.05 && z < q[5] - 0.05)))) continue; tuft(x, z, y - 0.05, k, false); } };
  for (const b of SOLIDS) { if (b[4] > 8.5 || b[2] > 0 || b[4] - Math.max(b[1], LAND) < 0.3) continue; const w = b[3] - b[0], d = b[5] - b[2]; if (b[1] >= RIDGE.top - 0.1) hug(b, RIDGE.top, 0.62, 0.75, 1); else if (b[1] <= LAND + 0.05) hug(b, LAND, 0.46, 0.8, 1.1); }
  for (const o of OBJECTS) if (o.t === 'log') for (let i = 0; i < 14; i++) tuft(o.x - 1.7 + rand() * 3.3, o.z + (rand() - 0.5) * 0.3, LAND + 0.8, 0.6, false);
  for (const [x0, z0, x1, z1] of [[P.x0, P.z0, P.x1, P.z0], [P.x0, P.z0, P.x0, P.z1], [P.x1, P.z0, P.x1, P.z1]]) { const L = Math.hypot(x1 - x0, z1 - z0); for (let t = 0; t < L; t += 0.36 + rand() * 0.3) { const o = 0.12 + rand() * 0.5, x = x0 + ((x1 - x0) * t) / L + (x0 === x1 ? (x0 < 0 && x0 === P.x0 ? -o : o) : 0), z = z0 + ((z1 - z0) * t) / L - (z0 === z1 ? o : 0); if (free(x, z, 0.02) && pathD(x, z) > 0.35) tuft(x, z, LAND - 0.05, 1.05, true); } }
  for (let i = 0; i < 170; i++) { const x = (rand() * 2 - 1) * (HX - 0.4), z = -rand() * (HZ - 0.4), n = vnoise(x * 0.42 + 7, z * 0.42); if (n < 0.42 || !free(x, z, 0.1) || pathD(x, z) < 0.8) continue; for (let k = 0; k < 2; k++) tuft(x + (rand() - 0.5) * 0.5, z + (rand() - 0.5) * 0.5, LAND - 0.05, 0.75, false); }
  for (let i = 0; i < 300; i++) { const e = rand() < 0.62, x = e ? (rand() < 0.5 ? -1 : 1) * (HX + 0.1 + rand() * 2.5) : (rand() * 2 - 1) * OX, z = e ? -rand() * OZ : -HZ - 0.1 - rand() * 2.5; tuft(x, z, ZY[zone(x, z)] - 0.06 + rim(x, z), 1.35 + rand() * 0.6, false); }
  { const st = rand.get(); rand.set(5150);                     // schody: kępki w szczelinach i przy głazach, kwiatki u podnóża
    for (const s of STAIRS) { const at = (u, v) => [s.dir > 0 ? s.x0 + u : s.x1 - u, s.dir > 0 ? s.foot + v : s.foot - v], L = s.x1 - s.x0;
      for (let i = 0; i < STAIR.n; i++) for (const u of [0.06 + rand() * 0.1, L - 0.06 - rand() * 0.1, i % 2 ? L * (0.35 + rand() * 0.3) : -1]) { if (u < 0 || rand() < 0.25) continue; const [x, z] = at(u, (i + 0.96) * STAIR.tread); tuft(x, z, LAND + STAIR.rise * (i + 1) - 0.03, 0.62, false); }
      for (const u of [-0.75, L + 0.85]) { const [x, z] = at(u, -0.28); if (Math.abs(x) < HX - 0.15 && free(x, z, 0.05)) blossom(x, z); } for (let i = 0; i < 9; i++) { const [x, z] = at(-0.7 + rand() * (L + 1.4), -0.12 - rand() * 0.25); if (free(x, z, 0.02) && pathD(x, z) > 0.4) tuft(x, z, LAND - 0.05, 0.9, false); } }
    rand.set(st); }
  const fallen = pal('#ff9c86', '#ffb79c', '#e8505a', '#ffd0b0');
  for (const o of OBJECTS) if (o.t === 'tree') for (let i = 0; i < 26; i++) { const a = rand() * 6.28, r = 0.9 + rand() * 2.6, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r, y = baseY(o) + 0.035; if (baseY(o) === LAND ? !free(x, z, 0.05) : !(x < RIDGE.x1 - 1.2 && z > RIDGE.z0 + 0.2)) continue; const q = rand() * 6.28, s = 0.05 + rand() * 0.05, c = pick(rand, fallen), k = 0.5; petal(x, y, z, q, s * 1.3, c.map((v) => v * k)); }

  for (let i = 0; i < 260; i++) { const x = (rand() * 2 - 1) * (HX - 0.3), z = -rand() * (HZ - 0.3); if (!free(x, z, 0.05) || vnoise(x * 0.5 + 3, z * 0.5 + 8) < 0.45) continue; const q = rand() * 6.28, r = 0.045 + rand() * 0.045, y = LAND + 0.04, c = pick(rand, fallen).map((v) => v * 0.42); petal(x, y, z, q, r * 1.25, c); }   // płatki zwiane po całej mapie

  // ---- kwiaty na wodzie (ciemnofioletowe, jak na obrazku) ----
  const inStone = (x, z, l) => l.some((b) => rectOut(x, z, b) < 0.3), wet = SOLIDS.filter((b) => b[4] > 0.3 && b[4] < 8.5 && b[3] - b[0] < 6);
  const float = (n, x0, z0, x1, z1, y, blk) => { for (let i = 0; i < n; i++) { const x = x0 + rand() * (x1 - x0), z = z0 + rand() * (z1 - z0); if (inStone(x, z, blk)) continue; flower(T.leaves, V(x, y + 0.05, z), V(0, 1, 0), 0.17 + rand() * 0.12, rand, PETAL_W, null); } };
  float(24, P.x0 + 0.3, P.z0 + 0.3, P.x1 - 0.3, P.z1 - 0.3, WATER, wet);
  float(15, -4.5, -3.1, 4.5, 0, BASIN.water, SOLIDS.filter((b) => b[4] > 1.6 && b[4] < 8.5 && b[3] - b[0] < 6));

  // ---- poświata: liście, woda, latarnie; para nad źródłami ----
  T.tips.forEach((p, i) => { if (i % 8 === 0) { const k = p.y < 2.4 ? 0.68 : 1; halos.push({ p: p.clone(), s: 0.85 + hash(i, 1) * 0.4, c: [0.13 * k, 0.056 * k, 0.023 * k] }); } });      // przy ziemi słabiej, żeby nie było widać, gdzie plamka w nią wchodzi
  halos.push({ p: V(0.6, 8.0, 2.2), s: 5.2, c: [0.16, 0.06, 0.056] });
  for (const L of lights) if (L.halo) halos.push({ p: L.p.clone(), s: L.halo * 0.72, c: L.c.map((v) => v * 0.082) });
  for (const [x, z] of [[-5.6, -8.6], [-2.0, -8.2], [0, -6.2], [-4.8, -5.4], [-2.5, -5.2]]) halos.push({ p: V(x, WATER + 0.35, z), s: 1.65, c: [0.03, 0.025, 0.075] });
  for (const [x, z] of [[-3.4, -2.2], [0, -2.3], [3.2, -2.2], [3.8, 0]]) halos.push({ p: V(x, BASIN.water + 0.35, z), s: 1.5, c: [0.03, 0.025, 0.075] });
  halos.push({ p: V((FALL.x0 + FALL.x1) / 2, 1.0, FALL.z - 0.5), s: 1.1, c: [0.06, 0.052, 0.12] });
  for (let i = 0; i < 26; i++) { const up = i % 3 === 0, x = up ? -4.2 + rand() * 8.4 : P.x0 + 0.6 + rand() * 7.4, z = up ? -2.9 + rand() * 1.3 : P.z0 + 0.6 + rand() * 4.8; halos.push({ p: V(x, up ? BASIN.water : WATER, z), s: (0.75 + rand() * 0.6) * 0.72, c: [0.05, 0.044, 0.09], seed: rand(), rise: 1.7 + rand() * 1.4 }); }

  // ======== wypiek i siatki: strona A + obrót o 180° ========
  const hulls = A.hulls.concat(A.hulls.map((h) => ({ pl: h.pl.map(([a, b, c, d]) => [-a, b, -c, d]), b: [-h.b[2], -h.b[3], -h.b[0], -h.b[1], h.b[4]] }))), floor = (x, z) => ZY[zone(x, z)];
  await tick(); cull(A, hulls, floor); await tick(); cull(ground, hulls.concat(K.hulls), () => -9);                  // ścianki wewnątrz skał i grunt pod nimi: nikt ich nie widzi
  const all = lights.concat(lights.map((L) => ({ ...L, p: V(-L.p.x, L.p.y, -L.p.z), boxes: null })));
  const MAT = bakedMaterial(THREE.FrontSide), MAT2 = bakedMaterial(THREE.DoubleSide), LEAF = leafMaterial();     // MAT: zamknięte bryły (tylko przód), MAT2: także płaskie listki, deski i sznury
  const rot = (a, k = 3) => { const o = new Float32Array(a.length * 2); o.set(a); for (let i = 0; i < a.length; i += k) { o[a.length + i] = -a[i]; o[a.length + i + 1] = a[i + 1]; o[a.length + i + 2] = -a[i + 2]; if (k === 4) o[a.length + i + 3] = a[i + 3]; } return o; };
  // kolory liści i lamp strony B; światło wypieczone: rozkład na część ciepłą i chłodną (woda), ciepła zmienia odcień
  const dblPink = (c, pos) => { const n = c.length, o = new Float32Array(n * 2); o.set(c); for (let i = 0; i < n; i += 3) o.set(pink([c[i], c[i + 1], c[i + 2]], pinkK(-pos[i + 2])), n + i); return o; };
  const dblGlow = (c, pos) => { const n = c.length, o = new Float32Array(n * 2); o.set(c); for (let i = 0; i < n; i += 3) { const R = c[i], G1 = c[i + 1], B = c[i + 2], w = Math.max(0, (R - 0.7 * B) / (1 - 0.7 * 0.25)), k = pinkK(-pos[i + 2]); o[n + i] = R; o[n + i + 1] = Math.max(0, G1 - w * 0.13 * k); o[n + i + 2] = B + w * 0.36 * k; } return o; };
  const dbl = (a) => { const o = new Float32Array(a.length * 2); o.set(a); o.set(a, a.length); return o; };
  const probe = lightProbe(all);
  const SL = Math.hypot(...SUN), mesh = async (bufs, { twice = true, deco = false, shadow = true, name = '', ao = true, mat = MAT, order = 0 } = {}) => {
    const b = {}; for (const k of ['p', 'n', 'c']) { const a = new Float32Array(bufs.reduce((n, q) => n + q[k].length, 0)); let o = 0; for (const q of bufs) { a.set(q[k], o); o += q[k].length; } b[k] = a; }
    const g = new THREE.BufferGeometry(), r = twice ? rot : (a) => a, d = twice ? dbl : (a) => a, N = b.p.length / 9, lit = mat === MAT || mat === MAT2; let pos = r(b.p), col, glow = null, kinds = null;
    if (lit) {
      const hid = new Uint8Array(N); if (mat === MAT) for (let t = 0; t < N; t++) { const nx = b.n[t * 3], ny = b.n[t * 3 + 1], nz = b.n[t * 3 + 2]; hid[t] = Math.abs(nx) * EYE.x + Math.max(ny * EYE.y0, ny * EYE.y1) + Math.abs(nz) * EYE.z - (nx * b.p[t * 9] + ny * b.p[t * 9 + 1] + nz * b.p[t * 9 + 2]) < 0.01 ? 1 : 0; }
      const B = await bake(b, probe, ao, hid, tick), G2 = twice ? dblGlow(B.glow, b.p) : B.glow; for (let i = 0; i < G2.length / 9; i++) { const y = b.n[(i % N) * 3 + 1]; for (let e = 0; e < 3; e++) for (let c = 0; c < 3; c++) G2[i * 9 + e * 3 + c] += SKY[c][0] + SKY[c][1] * y + SKY[c][2] * y * y; }
      col = pack(d(B.col), 1); glow = pack(G2, GLOW_MAX);
      const all2 = pos.length / 9, K3 = [[], [], []]; for (let t = 0; t < all2; t++) { const h = t % N, s = t < N ? 1 : -1, dark = shadow && s * b.n[h * 3] * SUN[0] + b.n[h * 3 + 1] * SUN[1] + s * b.n[h * 3 + 2] * SUN[2] < 0.02 * SL; if (hid[h] && !dark) continue; K3[hid[h] ? 2 : dark ? 1 : 0].push(t); }
      const L = [].concat(...K3), P2 = new Float32Array(L.length * 9), C2 = new Uint8Array(L.length * 12), W2 = new Uint8Array(L.length * 12); L.forEach((t, i) => { P2.set(pos.subarray(t * 9, t * 9 + 9), i * 9); C2.set(col.array.subarray(t * 12, t * 12 + 12), i * 12); W2.set(glow.array.subarray(t * 12, t * 12 + 12), i * 12); });
      pos = P2; col = new THREE.BufferAttribute(C2, 4, true); glow = new THREE.BufferAttribute(W2, 4, true); kinds = K3.map((l) => l.length * 3);
    } else { const c = new Float32Array(N * 9); for (let i = 0; i < N * 9; i++) c[i] = b.c[Math.floor(i / 9) * 3 + (i % 3)]; col = new THREE.BufferAttribute(twice ? dblPink(c, b.p) : c, 3); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', col); if (glow) g.setAttribute('aGlow', glow);
    const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = shadow; m.receiveShadow = lit; m.renderOrder = order; m.userData.deco = deco; root.add(m);
    if (kinds && shadow) { const [a, both, s] = kinds, full = () => g.setDrawRange(0, Infinity); m.onBeforeRender = () => g.setDrawRange(0, a + both); m.onBeforeShadow = () => g.setDrawRange(a, both + s); m.onAfterRender = m.onAfterShadow = full; }     // obraz i cień rysują tylko swoje ścianki; po rysowaniu zakres wraca, bo trafienia liczą się po całości
    return m;
  };
  await tick();
  { const n = GR.p.length / 3, up = new Float32Array(n * 3), g = new THREE.BufferGeometry(), c = new Float32Array(GR.c), gl = new Float32Array(n * 3), w = new Float32Array(n * 2); for (let i = 0; i < n; i += 3) { const r = probe(GR.b[i * 3], GR.b[i * 3 + 1], GR.b[i * 3 + 2], 0, 1, 0, true), k = 0.45 + 0.55 * r[3]; for (let e = 0; e < 9; e++) { c[i * 3 + e] *= k; gl[i * 3 + e] = r[e % 3]; } } for (let i = 0; i < n; i++) up[i * 3 + 1] = 1; w.set(GR.w); w.set(GR.w, n);
    g.setAttribute('position', new THREE.BufferAttribute(rot(GR.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(rot(up), 3)); g.setAttribute('color', new THREE.BufferAttribute(dbl(c), 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(dblGlow(gl, GR.b), 3)); g.setAttribute('aW', new THREE.BufferAttribute(w, 1)); const m = new THREE.Mesh(g, grassMaterial()); m.name = 'trawa'; m.userData.deco = true; m.receiveShadow = true; m.castShadow = false; root.add(m); }
  await mesh([ground], { name: 'teren', order: 1 });                 // grunt po skałach: zasłonięte piksele nie liczą światła
  await mesh([A], { name: 'skaly' }); await mesh([K], { name: 'drzewo', twice: false });
  await mesh([D], { name: 'ozdoby', deco: true, mat: MAT2 }); await mesh([BR], { name: 'brzeg', deco: true, ao: false }); await mesh([T.wood], { name: 'galezie', deco: true, ao: false });
  await mesh([G], { name: 'swiatla', deco: true, shadow: false, mat: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }) });
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(rot(T.leaves.p), 3)); g.setAttribute('color', new THREE.BufferAttribute(dblPink(T.leaves.c, T.leaves.p), 3)); const m = new THREE.Mesh(g, LEAF); m.name = 'liscie'; m.userData.deco = true; m.castShadow = m.receiveShadow = false; root.add(m); }

  // ---- woda: dolne źródła i misa ----
  const poolR = [P.x0, P.z0, P.x1, P.z1], inner = [-4.95, -3.65, 4.95, 3.65], F = FALL, topR = [-5.7, -4.4, 5.7, 4.4];
  // prawdziwy przekrój skał i korzeni na poziomie wody (odcinki), żeby piana szła dokładnie po ich krawędzi, a nie po prostokącie kolizji
  const cut = (y, R, list) => { const S = []; for (const [b, s] of list) { const p = b.p; for (let i = 0; i < p.length; i += 9) { const q = []; for (let e = 0; e < 3; e++) { const a = i + e * 3, c = i + ((e + 1) % 3) * 3, h = p[a + 1] - y, k = p[c + 1] - y; if (h < 0 !== k < 0) { const t = h / (h - k); q.push(s * (p[a] + (p[c] - p[a]) * t), s * (p[a + 2] + (p[c + 2] - p[a + 2]) * t)); } }
    if (q.length === 4 && Math.max(q[0], q[2]) > R[0] && Math.min(q[0], q[2]) < R[2] && Math.max(q[1], q[3]) > R[1] && Math.min(q[1], q[3]) < R[3]) S.push([q[0], q[1], q[2] - q[0], q[3] - q[1], 1 / Math.max(1e-9, (q[2] - q[0]) ** 2 + (q[3] - q[1]) ** 2)]); } } return S; };
  const near = (S) => (x, z) => { let m = 99; for (const q of S) { const u = x - q[0], v = z - q[1], t = sat((u * q[2] + v * q[3]) * q[4]), dx = u - q[2] * t, dz = v - q[3] * t, d = dx * dx + dz * dz; if (d < m) m = d; } return Math.sqrt(m); };
  const lowS = near(cut(WATER, poolR, [[A, 1], [D, 1]])), topS = near(cut(BASIN.water, topR, [[A, 1], [A, -1], [D, 1], [D, -1], [K, 1]])), fallD = (x, z, zf) => Math.hypot(Math.max(F.x0 + 0.1 - x, 0, x - F.x1 + 0.1), z - zf);
  const lowD = (x, z) => Math.max(0, Math.min(rectIn(x, z, poolR), lowS(x, z)));
  const overFall = (x, z) => x > F.x0 && x < F.x1 && z < -2.8, topD = (x, z) => { const o = overFall(x, z) || overFall(-x, -z); return Math.max(0, Math.min(o ? 0.75 : rectIn(x, z, inner), o ? Math.min(Math.abs(x) - 1.2, 3.4 - Math.abs(x)) : 9, topS(x, z))); };
  const low = waterGeo([poolR], WATER, 11), top = waterGeo([inner, [F.x0, -4.4, F.x1, -3.65], [-F.x1, 3.65, -F.x0, 4.4]], BASIN.water, 23);
  const lowT = await distTex(poolR, lowD, (x, z) => fallD(x, z, F.z - 0.42), tick), topT = await distTex(topR, topD, () => 9, tick), LM = waterMaterial(lowT, poolR), TM = waterMaterial(topT, topR);
  // kręgi wokół gracza: siła rośnie, gdy kamera idzie nad wodą, i gaśnie po zatrzymaniu
  const ripple = (mat, y) => { const last = V(), c = V(); let t0 = 0; return (r, sc, cam) => { const t = uT.value, u = mat.userData.uCam.value; c.setFromMatrixPosition(cam.matrixWorld); if (t !== t0) { const dt = Math.min(0.2, Math.max(0.001, t - t0)), v = Math.hypot(c.x - last.x, c.z - last.z) / dt, on = c.y - y > 0.7 && c.y - y < 2.1 && v > 0.7 && v < 14 ? 1 : 0; u.w += (on - u.w) * Math.min(1, dt * (on ? 7 : 2.4)); last.copy(c); t0 = t; } u.x = c.x; u.y = c.y; u.z = c.z; }; };
  const rl = ripple(LM, WATER), rt = ripple(TM, BASIN.water);
  for (const [g, b, mat, rp] of [[low, 0, LM, rl], [low, 1, LM, rl], [top, 0, TM, rt]]) { const m = new THREE.Mesh(g, mat); m.rotation.y = b ? PI : 0; m.userData.deco = true; m.renderOrder = 1; m.name = 'woda'; m.onBeforeRender = rp; root.add(m); }
  // ---- wodospady: dwie warstwy (gęsta i luźne pasma przed nią), krople ----
  for (const k of [0, 1]) { const pos = [], uv = [], rnd = [], N = 9, M = 5, o = k * 0.09, c = new THREE.CatmullRomCurve3([V(0, BASIN.water + 0.012 + k * 0.01, F.z + 0.16), V(0, BASIN.water - 0.025, F.z - 0.13 - o * 0.4), V(0, 1.16, F.z - 0.35 - o), V(0, WATER - 0.03, F.z - 0.47 - o * 1.3)]);
    const at = (i, j) => { const side = i === 0 || i === N, u = side ? i / N : (i + (j % 2 ? 0.5 : 0) + (hash(i + k * 7, j) - 0.5) * 0.5 - 0.25) / N, t = j === 0 || j === M ? j / M : (j + (hash(j + 3, i + k * 9) - 0.5) * 0.75) / M, q = c.getPoint(t); return [F.x0 + 0.04 + (F.x1 - F.x0 - 0.08) * u, q.y, q.z - (hash(i, j + 4 + k) * 0.17 - 0.06) * Math.min(1, t * 2.5), u, 1 - t]; };
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) for (const T3 of j % 2 ? [[[i, j], [i, j + 1], [i + 1, j + 1]], [[i, j], [i + 1, j + 1], [i + 1, j]]] : [[[i, j], [i, j + 1], [i + 1, j]], [[i + 1, j], [i, j + 1], [i + 1, j + 1]]]) { const Q = T3.map(([a, b]) => at(a, b)), my = (Q[0][4] + Q[1][4] + Q[2][4]) / 3, r3 = rand(), mx = (Q[0][3] + Q[1][3] + Q[2][3]) / 3; for (const q of Q) { pos.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); rnd.push(my, hash(Math.floor(mx * 6), 3 + k * 5), r3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aR', new THREE.Float32BufferAttribute(rnd, 3)); g.computeVertexNormals();
    const FM = fallMaterial(k); for (const b of [0, PI]) { const m = new THREE.Mesh(g, FM); m.rotation.y = b; m.userData.deco = true; m.renderOrder = 2; m.name = 'wodospad'; root.add(m); } }
  // ---- karpie koi: płaskie, wijące się sylwetki tuż pod lustrem, każda pływa po własnej pętli ----
  { const pos = [], col = [], path = [], ph = [], fish = (cx, cz, y, rx, rz, sp, len, cols) => { const sh = [[-0.5, 0.16], [-0.42, 0.02], [-0.3, 0.05], [-0.1, 0.115], [0.12, 0.135], [0.3, 0.1], [0.42, 0.055], [0.5, 0.0]], seed = rand() * 6.28, put = (u, v, c) => { pos.push(u * len, y, v * len); col.push(c[0], c[1], c[2]); path.push(cx, cz, rx, rz); ph.push(seed, sp); };
      for (let i = 0; i < sh.length - 1; i++) { const [u0, w0] = sh[i], [u1, w1] = sh[i + 1], c = cols[(i * 5 + cols.length * 3) % cols.length]; put(u0, w0, c); put(u1, w1, c); put(u0, -w0, c); put(u0, -w0, c); put(u1, w1, c); put(u1, -w1, c); }
      for (const s of [1, -1]) { const c = cols[1 % cols.length]; put(0.2, s * 0.1, c); put(0.02, s * 0.27, c); put(0.05, s * 0.1, c); } };
    const W1 = lin('#fff3ea'), O1 = lin('#ff7a3a'), R1 = lin('#e0394a'), K1 = lin('#5a3f86');
    for (const [cx, cz, rx, rz, sp, l, c] of [[-2.2, -7.6, 0.95, 1.7, 0.34, 0.5, [W1, O1]], [-5.9, -7.2, 0.7, 1.9, -0.3, 0.46, [O1, O1, W1]], [-2.0, -7.9, 0.75, 1.3, 0.41, 0.4, [W1, R1, W1]], [-5.6, -8.6, 0.95, 0.75, 0.38, 0.38, [R1, W1]], [-0.6, -6.0, 1.3, 0.8, -0.36, 0.44, [K1, O1]]]) fish(cx, cz, WATER + 0.085, rx, rz, sp, l, c);
    for (const [cx, cz, rx, rz, sp, l, c] of [[-3.2, -1.4, 0.8, 1.2, 0.33, 0.46, [W1, O1]], [3.2, -1.6, 0.9, 1.1, -0.36, 0.42, [R1, W1, W1]], [0.2, -2.5, 2.2, 0.5, 0.26, 0.44, [O1, W1]]]) fish(cx, cz, BASIN.water + 0.085, rx, rz, sp, l, c);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(path, 4)); g.setAttribute('aH', new THREE.Float32BufferAttribute(ph, 2)); g.boundingSphere = new THREE.Sphere(V(0, 1, -5), 14);
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.86, depthWrite: false, side: THREE.DoubleSide }); m.onBeforeCompile = (sh) => { sh.uniforms.uT = uT; sh.vertexShader = 'uniform float uT; attribute vec4 aP; attribute vec2 aH;\n' + sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed; { float t = uT * aH.y + aH.x, s = sign(aH.y); vec2 c = aP.xy + vec2(cos(t), sin(t)) * aP.zw, d = normalize(vec2(-sin(t) * aP.z, cos(t) * aP.w) * s); float k = position.x, w = sin(uT * 5.0 + aH.x * 3.0 + k * 7.0) * 0.16 * (0.28 - k * 0.6); vec2 q = vec2(k, position.z + w); transformed = vec3(c.x + d.x * q.x - d.y * q.y, position.y, c.y + d.y * q.x + d.x * q.y); }`); }; m.customProgramCacheKey = () => 'sakura-koi';
    for (const b of [0, PI]) { const q = new THREE.Mesh(g, m); q.rotation.y = b; q.renderOrder = 2; q.userData.deco = true; q.name = 'koi'; root.add(q); } }
  for (const b of [0, PI]) { const m = splashMesh(F, 90, rand); m.rotation.y = b; root.add(m); }
  root.add(haloMesh(halos.concat(halos.map((h) => ({ ...h, c: pink(h.c, pinkK(-h.p.z)), p: V(-h.p.x, h.p.y, -h.p.z) })))));

  root.userData.tick = (t) => { uT.value = t; };              // woda, liście i poświata (wywołuje klimat mapy co klatkę)
  return root;
}
