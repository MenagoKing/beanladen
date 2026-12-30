// Rzeczy z mapy WYSPA: strona mapy (Strona), światła, rury o obłych rogach, kostki z terakoty, rośliny ze zdjęcia (krążkowce, kostkowce, żebra),
// latarnie, girlandy, chorągwie, skrzynie, beczki, dzbany, worki, łodzie, chatki i ognisko. Styl jak w Porcie i Kanionie: gladkie.js i skaly.js.
// Wszystko dodaje się przez Strona S, więc strona B to dokładnie strona A obrócona o 180° (inne są tylko barwy S.P).
import * as THREE from 'three';
import { KitG as Kit, zTypem, wygladz, DREWNO, BETON, TKANINA, FARBA, deska, worek, trawa, liscie, wolneOd } from './gladkie.js';
import { kostka, glaz, kamyk, plyta, beczkaD, profilB, agawa, dachowka } from './skaly.js';
import { M4, V3, between, rng } from './klimaty.js';

export const PI = Math.PI, H2 = PI / 2, YAW = { 'z+': 0, 'z-': PI, 'x+': H2, 'x-': -H2 }, RY = new THREE.Matrix4().makeRotationY(PI);
export const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export const pick = (r, a) => a[Math.floor(r() * a.length)];
export const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const szum = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const _k = new THREE.Color(), _q = new THREE.Color();
export const shade = (c, f) => '#' + _k.set(c).multiplyScalar(f).getHexString(), mix = (a, b, t) => '#' + _k.set(a).lerp(_q.set(b), t).getHexString();
export const drew = (fn) => zTypem(DREWNO, fn), kam = (fn) => zTypem(BETON, fn), tkan = (fn) => zTypem(TKANINA, fn), farba = (fn) => zTypem(FARBA, fn);

// ---------------- kolory ----------------
export const KAMIEN = ['#a99fb0', '#9b91a6', '#b7acb8', '#8f859d', '#a4989f'], RUINA = ['#cbbfbd', '#beb1b3', '#d6cbc4', '#b3a6ac', '#c8bab5'], MECH = ['#f0a43a', '#e8932f', '#f6b54c', '#dd8429'], TERAKOTA = ['#d58a63', '#c67753', '#e09c74', '#b96a4c', '#da9168'];
export const RURA = ['#c9563f', '#ba4a38', '#d3654a', '#c04f3b'], ZLOTA = ['#efb03c', '#e39a2e', '#f7c558', '#d98d2a', '#f4bb4a'], TURKUS = ['#2aa198', '#1f8b88', '#48bba9', '#177274', '#36b0a0'], CZERW = ['#dc4030', '#c93529', '#e9573e'];
export const DREW = ['#a87a52', '#98693f', '#b98b60', '#8b623d'], DREW_C = '#5f4030', ZELAZO = '#4b4f58', LINA = '#e2c48f', LINA_C = '#b8955e', KREM = '#f6ead2', KORA = ['#6a5563', '#5b4a5a', '#77616b'];
export const PAL = {                                                             // barwy stron: A turkus, B żółć i róż
  1: { obr: '#2b9c98', obr2: '#1f7f80', akc: '#2fa39c', plot: ['#2fa39c', '#f6ead2'], choragiew: '#1f8f8e', znak: '#f7e3b0', kwiat: '#ff7f9c', dach: '#c9583c', okiennica: '#2a8f8f', lodz: '#2b8f96' },
  [-1]: { obr: '#f0bb45', obr2: '#cf9530', akc: '#f0b43c', plot: ['#f2b840', '#f6ead2'], choragiew: '#e8a22e', znak: '#a8362b', kwiat: '#ff9a4a', dach: '#b9503c', okiennica: '#d99430', lodz: '#dba03a' },
};

// ---------------- strona mapy ----------------
// H: trafiane przez kule, D: ozdoby z cieniem, R: ozdoby bez cienia, F: tło poza polem gry, L/LF: liście
export const X = { K: null, DEC: [], LAMPY: [], AURY: [], OGNIE: [], SPADY: [], FAR: false, CELLS: {}, BRYLY: [] };     // BRYLY: kolizje, przez które nie przerasta trawa
export const zeruj = () => { X.K = {}; for (const k of ['H', 'D', 'R', 'F']) X.K[k] = new Kit(); X.K.L = new Kit(true); X.K.LF = new Kit(true); X.DEC = []; X.LAMPY = []; X.AURY = []; X.OGNIE = []; X.SPADY = []; X.FAR = false; };
const TURK = { '#3f8433': '#1b7a78', '#4a9436': '#22908a', '#5aa83c': '#2fa295', '#6dbb45': '#49b8a3', '#86cc52': '#74cdb2' };      // zieleń pnączy z ozdoby.js -> turkus wyspy
export class Strona {
  constructor(s) { this.s = s; this.T = s > 0 ? new THREE.Matrix4() : RY; this.P = PAL[s]; }
  add(k, g, c, m, kind) { const o = this.T.clone(); if (m) o.multiply(m); return X.K[X.FAR ? 'F' : k].add(g, c, o, kind); }
  box(k, w, h, d, c, m, kind) { const q = Math.min(w, h, d); return this.add(k, !X.FAR && k !== 'R' && !kind && q > 0.045 ? kostka(w, h, d, Math.min(0.03, q * 0.22)) : new THREE.BoxGeometry(w, h, d), c, m, kind); }
  cham(k, w, h, d, c, m, b) { return this.add(k, X.FAR && b < 0.045 ? new THREE.BoxGeometry(w, h, d) : kostka(w, h, d, b), c, m); }
  span(k, x0, y0, z0, x1, y1, z1, c, b = 0.03) { return this.add(k, kostka(x1 - x0, y1 - y0, z1 - z0, b), c, M4((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); }
  lisc(g, c, m) { X.K[X.FAR ? 'LF' : 'L'].add(g, TURK[c] || c, this.T.clone().multiply(m)); }
  rod(k, a, b, r, c, seg = 6, r1 = r) { const [m, l] = between(a, b); return this.add(k, new THREE.CylinderGeometry(r1, r, l, seg, 1), c, m); }
  glow(g, c, m) { return this.add('R', g, c, m, 'glow'); }
  decal(name, w, h, m, kol = 1) { const g = new THREE.PlaneGeometry(w, h).toNonIndexed(), uv = g.attributes.uv, [u0, v0, u1, v1] = X.CELLS[name]; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(uv.count * 3).fill(kol), 3)); g.applyMatrix4(this.T.clone().multiply(m)); X.DEC.push(g); }
  nasc(name, w, h, face, at, mid, y, rz = 0) { const o = 0.01 * (face[1] === '+' ? 1 : -1); this.decal(name, w, h, face[0] === 'z' ? M4(mid, y, at + o, 0, YAW[face], rz) : M4(at + o, y, mid, 0, YAW[face], rz)); }
  // i: siła światła rzucanego na otoczenie (siatka-swiatla.js), zas: zasięg, h: średnica poświaty, m: jej jasność, mig: migotanie
  lampa(x, y, z, i, { zas = 1, h = 0.9, m = 0.5, mig = 0.06, kol = '#ff9a3d' } = {}) { const v = V3(x, y, z).applyMatrix4(this.T); if (i > 0) X.LAMPY.push({ x: v.x, y: v.y, z: v.z, i, r: zas, kol }); if (m > 0) X.AURY.push({ v, h, m, mig, kol }); }
}
// barwa kamienia: łagodny pionowy gradient, odcień zależny od kierunku ściany i złoty nalot na wierzchu
const _p = new THREE.Color('#eeb04c');
export function warstwy(g, nalot = 0.4) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color; let y0 = 1e9, y1 = -1e9; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; } const d = Math.max(0.3, y1 - y0), o = hash(p.getX(0) * 0.31, p.getZ(0) * 0.17) - 0.5;
  for (let i = 0; i < p.count; i++) { const q = (p.getY(i) - y0) / d, f = 0.86 + 0.19 * q + 0.06 * Math.sin(n.getX(i) * 3 + n.getZ(i) * 5 + o * 6), t = nalot * smooth(0.7, 0.97, n.getY(i)), cie = 1.02 - 0.05 * q; c.setXYZ(i, c.getX(i) * f * (1 - t) + _p.r * t, c.getY(i) * f * (1 - t) + _p.g * t, c.getZ(i) * f * cie * (1 - t) + _p.b * t); }
  return g;
}

// ---------------- kształty ogólne ----------------
const geo = (P, kat = 0.84, F) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (F) g.setAttribute('faza', new THREE.Float32BufferAttribute(F, 1)); return wygladz(g, kat); };
// zwężająca się rurka wzdłuż krzywej
export function lodyga(pts, r0, r1, kr = 8, bok = 7) { const c = new THREE.CatmullRomCurve3(pts), F = c.computeFrenetFrames(kr), P = [], R = []; for (let i = 0; i <= kr; i++) { const t = i / kr, s = c.getPointAt(t), r = r0 + (r1 - r0) * t, a = []; for (let j = 0; j < bok; j++) { const w = (j / bok) * 6.28318, N = F.normals[i], B = F.binormals[i]; a.push([s.x + (N.x * Math.cos(w) + B.x * Math.sin(w)) * r, s.y + (N.y * Math.cos(w) + B.y * Math.sin(w)) * r, s.z + (N.z * Math.cos(w) + B.z * Math.sin(w)) * r]); } R.push(a); } for (let i = 0; i < kr; i++) for (let j = 0; j < bok; j++) { const k = (j + 1) % bok; P.push(...R[i][j], ...R[i][k], ...R[i + 1][k], ...R[i][j], ...R[i + 1][k], ...R[i + 1][j]); } return { g: geo(P, 1.2), c }; }
// obwód prostokąta o obłych rogach w płaszczyźnie (u, v): środek (0, 0), od punktu ya na prawym boku w górę, dookoła, do yb na tym samym boku
function obwod(w, h, R, ya, yb, n = 4) { const L = [[w / 2, ya]], rog = (cx, cy, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * H2; L.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } }; if (ya < h / 2 - R) rog(w / 2 - R, h / 2 - R, 0); rog(-w / 2 + R, h / 2 - R, H2); rog(-w / 2 + R, -h / 2 + R, PI); rog(w / 2 - R, -h / 2 + R, PI * 1.5); if (yb > -h / 2 + R) L.push([w / 2, yb]); return L; }
// rura o przekroju w × h, długość L wzdłuż osi os ('x', 'y', 'z'), środek w (0, 0, 0); gr: grubość ściany (0 = pełna)
// wyciecie: [ya, yb] – brak prawej ściany (przy os = 'x' to strona −Z) między ya i yb, liczone od środka
export function ruraG(L, w, h, gr, R, os = 'x', wyciecie = null, b = 0.035) {
  const nr = L < 0.12 ? 2 : L < 0.4 ? 3 : 4;
  let s; const q = Math.max(0.04, R - gr), pts = (P) => P.map(([u, v]) => new THREE.Vector2(u, v));
  if (wyciecie) { const [ya, yb] = wyciecie, z = obwod(w, h, R, yb, ya, nr), i = obwod(w - 2 * gr, h - 2 * gr, q, yb, ya, nr).reverse(); s = new THREE.Shape(pts([...z, ...i])); }
  else { s = new THREE.Shape(pts(obwod(w, h, R, 0, -0.001, nr))); if (gr) s.holes.push(new THREE.Path(pts(obwod(w - 2 * gr, h - 2 * gr, q, 0, -0.001, nr).reverse()))); }
  let g = new THREE.ExtrudeGeometry(s, { depth: L - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, steps: 1 }); if (g.index) g = g.toNonIndexed(); g.clearGroups(); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.translate(0, 0, b - L / 2);
  if (os === 'x') g.rotateY(H2); else if (os === 'y') g.rotateX(-H2); return wygladz(g, 0.7);
}
const SRUBA = new THREE.OctahedronGeometry(0.052, 0);
// odcinek rury z obręczami, śrubami i szwami; x: środek, y, z: środek przekroju
export function rura(S, k, m, L, w, h, gr, R, { os = 'x', obr = [], szwy = [], kol = RURA[0], ciecie = null, sruby = true, szer = 0.26, wys = 0.09, dziura = false, zebra = [], pas = false } = {}) {
  const M = (t) => (os === 'x' ? m.clone().multiply(M4(t, 0, 0)) : os === 'y' ? m.clone().multiply(M4(0, t, 0)) : m.clone().multiply(M4(0, 0, t)));
  farba(() => {
    const g0 = ruraG(L, w, h, gr, R, os, ciecie), g1 = S.add(k, g0, kol, m); if (gr) { const p = g0.attributes.position, c = g1.attributes.color, eu = w / 2 - gr + 0.012, ev = h / 2 - gr + 0.012; for (let i = 0; i < p.count; i++) { const u = os === 'x' ? p.getZ(i) : p.getX(i), v = os === 'y' ? p.getZ(i) : p.getY(i); if (Math.abs(u) < eu && Math.abs(v) < ev) c.setXYZ(i, c.getX(i) * 0.5, c.getY(i) * 0.62, c.getZ(i) * 0.86); } }   // w środku ciemniejsza, winna farba
    for (const t of zebra) S.add('R', ruraG(0.09, w - 2 * gr + 0.01, h - 2 * gr + 0.01, 0.055, Math.max(0.05, R - gr), os, ciecie, 0.015), shade(kol, 0.62), M(t));
    if (pas) for (const e of [-1, 1]) for (const [a, b] of ciecie ? [] : [[-L / 2 + 0.34, L / 2 - 0.34]]) { S.add('R', kostka(b - a, 0.2, 0.024, 0.008), KREM, m.clone().multiply(M4((a + b) / 2, h * 0.2, e * (w / 2 + 0.006)))); S.add('R', kostka(b - a, 0.07, 0.024, 0.008), S.P.obr, m.clone().multiply(M4((a + b) / 2, h * 0.2 - 0.18, e * (w / 2 + 0.006)))); }
    if (dziura) for (const e of [-1, 1]) S.add('R', os === 'x' ? new THREE.BoxGeometry(0.02, h * 0.72, w * 0.72) : os === 'y' ? new THREE.BoxGeometry(w * 0.72, 0.02, h * 0.72) : new THREE.BoxGeometry(w * 0.72, h * 0.72, 0.02), '#3a2430', M(e * (L / 2 - 0.12)));
    for (const [t, c] of obr) { S.add('D', ruraG(szer, w + wys * 2, h + wys * 2, wys + (gr || 0.12), R + wys * 0.8, os, ciecie ? [ciecie[0], ciecie[1]] : null), c ? S.P.obr : shade(kol, 0.82), M(t)); if (sruby) for (const e of [-1, 1]) for (const f of [-0.36, -0.12, 0.12, 0.36]) for (const pl of [0, 1]) { const u = pl ? f * w : e * (w / 2 + wys), v = pl ? e * (h / 2 + wys) : f * h; if (pl && e < 0) continue; S.add('R', SRUBA, KREM, os === 'x' ? M(t).multiply(M4(0, v, u)) : os === 'z' ? M(t).multiply(M4(u, v, 0)) : M(t).multiply(M4(u, 0, v))); } }
    for (const t of szwy) S.add('R', ruraG(0.06, w + 0.06, h + 0.06, 0.07, R + 0.03, os, ciecie, 0.012), shade(kol, 0.72), M(t));
  });
}

// ---------------- kamień: ściany z bloków, głazy z mchem ----------------
// face: kierunek na zewnątrz, at: płaszczyzna kolizji (żaden blok jej nie przekracza), a..b wzdłuż ściany, y0..y1
export function mur(S, k, face, at, a, b, y0, y1, pal, rand, { gl = 0.55, szer = 1.45, scina = 0.15, cof = 0.1, nalot = 0.35, n = 1, bz = 0.06, gora = 0.08, dol = 0.06, rzedy = 0, zak = 0.12 } = {}) {
  const N = Math.max(1, Math.round((b - a) / szer)), W = Array.from({ length: N }, () => 0.75 + rand() * 0.5), sum = W.reduce((p, q) => p + q, 0), dir = face[1] === '+' ? 1 : -1; let u = a;
  for (let i = 0; i < N; i++) {
    const w = (W[i] / sum) * (b - a), hh = y1 - y0, L = rzedy || (hh < 0.95 ? 1 : hh < 2 ? 2 : 3), Y = [y0]; for (let j = 1; j < L; j++) Y.push(y0 + (hh * (j + (rand() - 0.5) * 0.4)) / L); Y.push(y1);
    for (let j = 0; j < L; j++) {
      const r = rand() * cof, h = Y[j + 1] - Y[j] + (j + 1 < L ? 0.05 : 0), l0 = i ? zak / 2 : 0, l1 = i < N - 1 ? zak / 2 : 0, g = glaz(w + l0 + l1, h, gl, rand, { scina, gora, dol, n, b: bz, spod: Y[j] < 0.05, dwa: 0.3, tyl: false }), mid = u + (w + l1 - l0) / 2, p = at - dir * (gl / 2 + r), m = face[0] === 'z' ? M4(mid, Y[j], p, 0, YAW[face]) : M4(p, Y[j], mid, 0, YAW[face]);
      warstwy(kam(() => S.add(k, g, pick(rand, pal), m)), j === L - 1 ? nalot : 0.1);
    } u += w;
  }
}
export function skala(S, k, x0, z0, x1, z1, y0, y1, c, rand, o = {}) { return warstwy(kam(() => S.add(k, glaz(x1 - x0, y1 - y0, z1 - z0, rand, { spod: y0 < 0.05, ...o }), c, M4((x0 + x1) / 2, y0, (z0 + z1) / 2))), o.nalot ?? 0.45); }
// złoty mech: gruba, obła czapa zwisająca z krawędzi wzdłuż łamanej [[x, z], …]; ląd leży po prawej stronie kierunku marszu
export function nawis(S, k, pts, y1, rand, { gr = 0.42, kol = MECH, wys = 0.03, gesto = 0.55, luk = 0 } = {}) {   // luk: promień obłej krawędzi (rura) – darń leży na niej zamiast sterczeć jak deska
  const G = []; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / gesto)); for (let j = 0; j < n; j++) { const t = (j + (j ? (rand() - 0.5) * 0.3 : 0)) / n; G.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } G.push(pts[pts.length - 1]); const ile = G.length, kr = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(0.4, 0.16 / l); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }, konce = ile > 2 ? [kr(G[0], G[1]), kr(G[ile - 1], G[ile - 2])] : null;
  const P = [], F = [], R = G.map((p, i) => { const a = G[Math.max(0, i - 1)], b = G[Math.min(G.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l, h = gr * (0.55 + (i % 2 ? 0.75 : 0.25) + rand() * 0.35), o = 0.05 + rand() * 0.06, q = (d, y) => [p[0] + nx * d, y, p[1] + nz * d], kon = i === 0 || i === G.length - 1; if (luk) { const e = kon ? 0.012 : 0.05, k = (a) => q(-luk + Math.cos(a) * (luk + e), y1 - luk + Math.sin(a) * (luk + e)); return [q(-luk - (kon ? 0.12 : 0.42), y1 + 0.004), q(-luk - (kon ? 0.05 : 0.12), y1 + (kon ? 0.008 : e)), k(1.15), k(0.62), k(0.1), q(-0.02, y1 - luk - h * 0.55)]; }
    if (kon) return [q(-0.12, y1 + 0.002), q(-0.06, y1 + 0.004), q(0.005, y1 - 0.02), q(0.02, y1 - h * 0.22), q(0.01, y1 - h * 0.34), q(-0.06, y1 - h * 0.4)];     // koniec pasa schodzi do zera, bez prostego ucięcia
    return [q(-0.5, y1 + 0.004), q(-0.16, y1 + wys), q(o * 0.7, y1 - 0.05), q(o + 0.03, y1 - h * 0.55), q(o - 0.03, y1 - h * 0.92), q(-0.08, y1 - h)]; }), W = [0, 0.3, 0.5, -0.4, -1.4, -2.2];
  if (konce) { const mi = (e, w, p) => R[w].map((v, j) => { const [ex, ez] = [G[w][0], G[w][1]], y = R[e][j][1] + (v[1] - R[e][j][1]) * (j > 2 ? 0.72 : 0.85); return [p[0] + (v[0] - ex) * 0.88, y, p[1] + (v[2] - ez) * 0.88]; }), a = mi(0, 1, konce[0]), b = mi(ile - 1, ile - 2, konce[1]); R.splice(ile - 1, 0, b); R.splice(1, 0, a); }   // zaokrąglone końce pasa zamiast długiego klina
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < 5; j++) { const a = R[i], b = R[i + 1]; P.push(...a[j], ...b[j], ...b[j + 1], ...a[j], ...b[j + 1], ...a[j + 1]); F.push(W[j], W[j], W[j + 1], W[j], W[j + 1], W[j + 1]); } tkan(() => S.add(k, geo(P, 1.3, F), pick(rand, kol), M4(0, 0, 0)));
}
export const mech = (S, k, x0, z0, x1, z1, y, h, rand, c = pick(rand, MECH)) => tkan(() => S.add(k, kostka(x1 - x0, h * 2, z1 - z0, Math.min(h * 0.95, (x1 - x0) * 0.35, (z1 - z0) * 0.35)), c, M4((x0 + x1) / 2, y, (z0 + z1) / 2)));   // poduszka mchu na płaskim wierzchu
// kostka z terakoty: obły sześcian z ramką na bokach, jak płaskorzeźba; m: środek podstawy
export function kostkaT(S, k, w, h, d, m, rand, { kol = pick(rand, TERAKOTA), ramka = true, b = 0.07, wzor = Math.floor(rand() * 3), boki = [0, 1, 2, 3] } = {}) {
  kam(() => {
    warstwy(S.add(k, kostka(w, h, d, b), kol, m.clone().multiply(M4(0, h / 2, 0))), 0.18); if (!ramka) return;
    for (const f of boki) { const l = f % 2 ? d : w, g = f % 2 ? w : d, T = m.clone().multiply(M4(0, h / 2, 0, 0, f * H2)).multiply(M4(0, 0, g / 2)), r = 0.09, a = l - 0.26, c = h - 0.26, B = (ww, hh, x, y, kk = shade(kol, 1.12)) => S.add('R', deska(ww, hh, 0.014), kk, T.clone().multiply(M4(x, y, 0.024))); if (a < 0.35 || c < 0.3) continue;
      B(a, r, 0, c / 2 - r / 2); B(a, r, 0, -c / 2 + r / 2); B(r, c - 2 * r, -a / 2 + r / 2, 0); B(r, c - 2 * r, a / 2 - r / 2, 0); const s = Math.min(a, c) - 0.42; if (s > 0.18) { if (wzor === 0) B(s, s, 0, 0, shade(kol, 0.84)); else if (wzor === 1) { B(s, r * 0.8, 0, s / 2 - r * 0.4); B(r * 0.8, s - r * 0.8, s / 2 - r * 0.4, -r * 0.4); B(s * 0.62, r * 0.8, s * 0.19, -s / 2 + r * 0.4); B(r * 0.8, s * 0.45, -s * 0.12 + r * 0.1, -s * 0.2); } else S.add('R', deska(s * 0.72, s * 0.72, 0.014), shade(kol, 0.84), T.clone().multiply(M4(0, 0, 0.024, 0, 0, PI / 4))); } }
  });
}

// wielki sześcian z sześciennymi wycięciami, złożony z obłych bloków; s: bok, n: podział, m: środek podstawy; w dwóch wnękach tli się turkus
export function wyciety(S, k, s, n, m, rand, { kol = RUINA, wyc = n, mchu = 0.4, b = 0.05, swiatlo = 1 } = {}) {
  const c = s / n, id = (x, y, z) => (y * n + z) * n + x, V = new Uint8Array(n * n * n).fill(1), WN = []; for (let e = 0; e < wyc; e++) { const f = Math.floor(rand() * 8), d = [0, 1, 2].map(() => 1 + (rand() < (n > 3 ? 0.5 : 0.25) ? 1 : 0)), sr = Math.floor(rand() * 3), o = d.map((q, i) => (e % 2 && i === sr ? 1 : (f >> i) & 1 ? n - q : 0)); for (let y = 0; y < d[1]; y++) for (let z = 0; z < d[2]; z++) for (let x = 0; x < d[0]; x++) { const X1 = Math.min(n - 1, o[0] + x), Y1 = Math.min(n - 1, o[1] + y), Z1 = Math.min(n - 1, o[2] + z); if (Y1 || n > 3) V[id(X1, Y1, Z1)] = 0; } WN.push(o.map((q, i) => (q ? q : d[i]) * c - (i === 1 ? 0 : s / 2))); }
  const jest = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < n && y < n && z < n && V[id(x, y, z)] === 1, odkr = (x, y, z) => !jest(x + 1, y, z) || !jest(x - 1, y, z) || !jest(x, y + 1, z) || !jest(x, y - 1, z) || !jest(x, y, z + 1) || !jest(x, y, z - 1), U = new Uint8Array(V.length);
  kam(() => { for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) { if (!jest(x, y, z) || U[id(x, y, z)] || !odkr(x, y, z)) continue; const wz = rand() < 0.5, mx = 1 + Math.floor(rand() * 2.4); let a = 1, d = 1; const ok = (X1, Z1) => jest(X1, y, Z1) && !U[id(X1, y, Z1)] && odkr(X1, y, Z1); if (wz) while (d < mx && ok(x, z + d)) d++; else while (a < mx && ok(x + a, z)) a++; for (let i = 0; i < a; i++) for (let j = 0; j < d; j++) U[id(x + i, y, z + j)] = 1; const r = 0.012 + rand() * 0.03;
    warstwy(S.add(k, kostka(a * c - 0.02 - r, c - 0.015, d * c - 0.02 - r, b), shade(pick(rand, kol), 0.94 + rand() * 0.12), m.clone().multiply(M4((x + a / 2) * c - s / 2 + (rand() - 0.5) * r, (y + 0.5) * c, (z + d / 2) * c - s / 2 + (rand() - 0.5) * r))), 0.2); if (!jest(x, y + 1, z) && rand() < mchu) tkan(() => S.add(k === 'H' ? 'D' : k, kostka(a * c * 0.86, 0.12, d * c * 0.86, 0.055), pick(rand, MECH), m.clone().multiply(M4((x + a / 2) * c - s / 2, (y + 1) * c + 0.015, (z + d / 2) * c - s / 2)))); } });
  for (const p of WN.slice(0, 2 * swiatlo)) { const q = c * 0.3, w = m.clone().multiply(M4(p[0], p[1], p[2])); S.glow(new THREE.BoxGeometry(q, q, q), '#7dfff0', w); const v = V3().setFromMatrixPosition(w); S.lampa(v.x, v.y, v.z, 0, { h: c * 1.7, m: 0.42, mig: 0.05, kol: '#3fe6d6' }); }
}

// ---------------- rośliny ze zdjęcia ----------------
const KULA = (() => { const M = new Map(); return (r, g) => { const k = r.toFixed(2) + X.FAR; if (!M.has(k)) { const P = [[0.2, -1], [0.62, -0.92], [0.93, -0.5], [1, 0], [0.93, 0.5], [0.62, 0.92], [0.2, 1]], q = new THREE.LatheGeometry((X.FAR ? P.filter((_, i) => i !== 1 && i !== 5) : P).map(([x, y]) => new THREE.Vector2(x * r, y * g)), X.FAR ? 6 : 9).toNonIndexed(); q.deleteAttribute('normal'); q.deleteAttribute('uv'); M.set(k, wygladz(q, 1.0)); } return M.get(k); }; })();
// krążkowiec: ciemna łodyga z nanizanymi czerwonymi lampionami w pasy – im wyżej, tym mniejsze; najwyższy pąk świeci
export function krazkowiec(S, k, x, y, z, h, rand, { gr = 0.08, kH = k, start = 0.3, kolko = 0.4 } = {}) {
  const a = rand() * 6.28, od = h * (kH === 'H' ? 0.02 : 0.08), p = [V3(0, -0.05, 0), V3(Math.cos(a) * od * 0.2, h * 0.35, Math.sin(a) * od * 0.2), V3(Math.cos(a) * od, h * 0.72, Math.sin(a) * od), V3(Math.cos(a + 0.7) * od * 1.6, h, Math.sin(a + 0.7) * od * 1.6)], L = lodyga(p, gr, gr * 0.4, X.FAR ? 5 : 8, X.FAR ? 5 : 7), M = M4(x, y, z), U = V3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Quaternion(); drew(() => S.add(kH, L.g, pick(rand, KORA), M));
  let d = h * start; for (let i = 0; d < h * 0.97; i++) {
    const t = d / h, s = L.c.getPointAt(t), T = L.c.getTangentAt(t), r = kolko * (1.05 - 0.72 * ((t - start) / (1 - start))) * (0.9 + rand() * 0.2), g = r * 0.52, pak = d + r * 1.2 > h * 0.97; q.setFromUnitVectors(U, T); e.setFromEuler(new THREE.Euler((rand() - 0.5) * 0.24, i * 1.3, (rand() - 0.5) * 0.24)); const m = M.clone().multiply(new THREE.Matrix4().compose(s, q.clone().multiply(e), V3(1, 1, 1))), v = s.clone().applyMatrix4(M), kq = Math.max(0.1, Math.round(r * 16) / 16);
    if (pak) { S.glow(KULA(kq, kq * 0.75), '#ffb45c', m); S.lampa(v.x, v.y, v.z, 0, { h: 1.3, m: 0.5, kol: '#ff9440', mig: 0.08 }); break; }
    farba(() => { S.add(k, KULA(kq, kq * 0.52), i % 2 ? CZERW[1] : pick(rand, CZERW), m); S.add('R', new THREE.CylinderGeometry(kq * 1.015, kq * 1.015, g * 0.36, X.FAR ? 6 : 9, 1, true), i % 2 ? '#f3dcae' : '#255e68', m); }); if (!X.FAR) S.add('R', new THREE.CylinderGeometry(kq * 0.34, kq * 0.4, 0.07, 6, 1, true), KORA[1], m.clone().multiply(M4(0, g * 1.02, 0)));
    d += g * 2 + 0.05 + rand() * 0.1;
  }
  for (let i = 0; i < 3; i++) { const w = i * 2.1 + a; drew(() => S.add('R', lodyga([V3(Math.cos(w) * gr * 0.6, 0.3, Math.sin(w) * gr * 0.6), V3(Math.cos(w) * gr * 2.2, 0.1, Math.sin(w) * gr * 2.2), V3(Math.cos(w) * gr * 4.4, -0.05, Math.sin(w) * gr * 4.4)], gr * 0.6, gr * 0.25, 4, 5).g, KORA[1], M)); }
}
// tani, a miękki sześcian: normalne odchylone ku narożom, więc światło układa się obło
const MK = (() => { const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, v = V3(); for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize().multiplyScalar(0.75); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); v.normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; })();
// kostkowiec: drzewko, którego liście to kępy obłych turkusowych kostek
export function kostkowiec(S, k, x, y, z, h, rand, { gr = 0.09, kH = k, n = 9, male = 1, lekko = true } = {}) {
  const a = rand() * 6.28, od = h * 0.1, on = kH === 'H' ? od * 0.3 : od, p = [V3(0, -0.05, 0), V3(Math.cos(a) * on, h * 0.3, Math.sin(a) * on), V3(-Math.cos(a) * od * 0.4, h * 0.65, -Math.sin(a) * od * 0.4), V3(Math.cos(a) * od * 0.7, h * 0.97, Math.sin(a) * od * 0.7)], L = lodyga(p, gr, gr * 0.35, 8, 7), M = M4(x, y, z); drew(() => S.add(kH, L.g, pick(rand, KORA), M));
  const kepa = (c, r, m) => { for (let i = 0; i < m; i++) { const w = rand() * 6.28, d = r * (i ? 0.45 + rand() * 0.5 : 0), s = (0.17 + rand() * 0.15) * male * (i ? 1 : 1.35), q = M.clone().multiply(M4(c.x + Math.cos(w) * d, c.y + (rand() - 0.35) * r * 0.8, c.z + Math.sin(w) * d, rand() * 0.7, rand() * 3, rand() * 0.7)); tkan(() => S.add(k, lekko ? MK : kostka(s, s, s, s * 0.17), TURKUS[Math.min(4, Math.floor(rand() * 3 + (c.y / h) * 2))], lekko ? q.multiply(M4(0, 0, 0, 0, 0, 0, s, s, s)) : q)); } };
  for (let i = 0; i < n; i++) { const t = 0.36 + (0.6 * i) / n, s = L.c.getPointAt(t), w = a + i * 2.39, l = h * (0.2 - 0.1 * t) * (0.8 + rand() * 0.5), e = V3(s.x + Math.cos(w) * l, s.y + l * 0.55, s.z + Math.sin(w) * l); drew(() => S.add(k === 'H' ? 'D' : k, lodyga([s, V3((s.x + e.x) / 2, (s.y + e.y) / 2 - 0.03, (s.z + e.z) / 2), e], gr * 0.42, gr * 0.2, 3, 5).g, KORA[0], M)); kepa(e, 0.3 * male, X.FAR ? 3 : 4); } kepa(L.c.getPointAt(1), 0.34 * male, 6);
}
// żebro: zwinięty pióropusz z par pasiastych żeber
export function zebro(S, k, x, y, z, s, ry, rand) {
  const M = M4(x, y, z, 0, ry), p = [V3(0, -0.05, 0), V3(s * 0.1, s * 0.62, 0), V3(s * 0.55, s * 1.05, 0), V3(s * 1.08, s * 0.92, 0), V3(s * 1.2, s * 0.5, 0), V3(s * 0.95, s * 0.36, 0)], L = lodyga(p, s * 0.075, s * 0.03, 9, 5); drew(() => S.add(k, L.g, KORA[1], M)); const n = 11, q = new THREE.Quaternion(), Mx = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const t = 0.1 + (0.86 * i) / n, c = L.c.getPointAt(t), T = L.c.getTangentAt(t), l = s * 0.36 * Math.sin(PI * (0.2 + 0.72 * (i / n))), N = V3(-T.y, T.x, 0), B = V3(0, 0, 1); for (const e of [-1, 1]) { const d = N.clone().multiplyScalar(0.55).addScaledVector(B, e).normalize(); Mx.makeBasis(d, V3().crossVectors(B, d).normalize(), V3().crossVectors(d, V3().crossVectors(B, d).normalize()).normalize()); q.setFromRotationMatrix(Mx); const m = M.clone().multiply(new THREE.Matrix4().compose(c.clone().addScaledVector(d, l * 0.5), q, V3(1, 1, 1))); farba(() => S.add(k, new THREE.CylinderGeometry(s * 0.018, s * 0.05, l, 4, 1, true).rotateZ(-H2), i % 2 ? '#d8452f' : '#5a5066', m)); } }
}
export const agawy = (S, k, x, z, l, rand, y = 0, c = pick(rand, ['#e2532f', '#d8432b', '#ee6a3a'])) => tkan(() => S.add(k, agawa(rand, 13, l), c, M4(x, y + 0.02, z, 0, rand() * 6)));
export const kepa = (S, x, z, rand, n = 9, y = 0, c = pick(rand, ZLOTA)) => tkan(() => S.add('R', trawa(rand, n, 0.09 + n * 0.012, wolneOd(X.BRYLY, x, y, z, [], 1.1)), c, M4(x, y, z, 0, 0, 0, 1.1, 1.15, 1.1)));
export function krzew(S, x, y, z, rand, { n = 4, r = 0.24, roz = 0.25, kwiat = null, pal = TURKUS } = {}) { for (let i = 0; i < n; i++) { const q = r * (0.8 + rand() * 0.6), m = M4(x + (rand() - 0.5) * 2 * roz, y + q * 0.35, z + (rand() - 0.5) * 2 * roz, 0, rand() * 6, 0, 1, 0.85, 1); S.lisc(liscie(rand, q, 16, 0.13 + q * 0.25), pick(rand, pal), m); if (kwiat) for (let j = 0; j < 4; j++) { const a = rand() * 6.28; S.add('R', new THREE.OctahedronGeometry(0.05 + rand() * 0.025, 0), kwiat, m.clone().multiply(M4(Math.cos(a) * q * 0.8, q * (0.3 + rand() * 0.6), Math.sin(a) * q * 0.8))); } } }
export function kamyki(S, x, z, n, rand, roz = 0.7, pal = KAMIEN, y = 0) { for (let i = 0; i < n; i++) { const a = rand() * 6.28, d = Math.sqrt(rand()) * roz, w = 0.12 + rand() * 0.24; warstwy(kam(() => S.add('R', kamyk(w, w * (0.4 + rand() * 0.28), w * (0.7 + rand() * 0.5), rand), pick(rand, pal), M4(x + Math.cos(a) * d, y - 0.01, z + Math.sin(a) * d, 0, rand() * 6))), 0.25); } }
export function plytaP(S, x, z, r, rand, kol = pick(rand, RUINA), h = 0.05, y = 0) { const n = 6 + Math.floor(rand() * 3), a0 = rand() * 6, p = Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * 6.283, q = r * (0.8 + rand() * 0.3); return [Math.cos(a) * q, Math.sin(a) * q * 0.85]; }); warstwy(kam(() => S.add('R', plyta(p, h, 0.04), mix(kol, '#f0c98a', 0.3), M4(x, y, z))), 0.12); }
// świecące kryształy: kępa słupków
export function krysztaly(S, x, y, z, s, rand, { n = 5, kol = ['#7ff3e2', '#4fdccf', '#a8fff0'], sila = 0.7, kr = '#46e0d0' } = {}) { for (let i = 0; i < n; i++) { const a = rand() * 6.28, h = s * (0.45 + rand() * 0.75) * (i ? 0.75 : 1.25), r = h * 0.17, l = i ? 0.25 + rand() * 0.45 : 0.08, m = M4(x + Math.cos(a) * s * 0.24 * (i ? 1 : 0), y - 0.03, z + Math.sin(a) * s * 0.24 * (i ? 1 : 0), Math.sin(a) * l, 0, -Math.cos(a) * l); S.glow(new THREE.CylinderGeometry(r, r * 0.8, h * 0.72, 6), kol[i % 3], m.clone().multiply(M4(0, h * 0.36, 0))); S.glow(new THREE.ConeGeometry(r, h * 0.28, 6), '#d9fff6', m.clone().multiply(M4(0, h * 0.86, 0))); } S.lampa(x, y + s * 0.5, z, sila, { zas: 0.8, h: s * 3.4, m: 0.42, mig: 0.03, kol: kr }); }

// ---------------- drewno, płótno, światła ----------------
export const bal = (S, k, a, b, g, c, w = g) => { const [m, l] = between(a, b); return drew(() => S.add(k, X.FAR || g < 0.12 ? new THREE.BoxGeometry(w, l, g) : kostka(w, l, g, Math.min(0.035, g * 0.2)), c, m)); };   // belka między punktami
export function skrzynia(S, k, x, y, z, w, h, d, rand, yaw = 0, c = pick(rand, DREW)) {        // deski w ramie z belek, okute rogi
  const M = (...a) => M4(x, y, z, 0, yaw).multiply(M4(...a)), b = Math.min(0.13, h * 0.15), e = shade(c, 1.12);
  drew(() => {
    S.add(k, new THREE.BoxGeometry(w - 0.09, h - 0.06, d - 0.09), DREW_C, M(0, h / 2, 0));
    for (const [len, gl, ry] of [[w, d, 0], [d, w, H2]]) for (const s of [0, PI]) { const n = Math.max(3, Math.round((h - 2 * b) / 0.24)), q = (h - 2 * b + 0.02) / n; for (let i = 0; i < n; i++) S.add('R', deska(len - 2 * b + 0.02, q - 0.012), shade(c, 0.84 + rand() * 0.22), M(0, 0, 0, 0, ry + s).multiply(M4(0, b - 0.01 + (i + 0.5) * q, gl / 2 - 0.03 - rand() * 0.006))); }
    for (const s of [-1, 1]) for (const yy of [b / 2, h - b / 2]) { S.cham(k, w, b, b, e, M(0, yy, s * (d / 2 - b / 2)), 0.02); S.cham(k, b, b, d - 2 * b, e, M(s * (w / 2 - b / 2), yy, 0), 0.02); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.cham(k, b, h - 2 * b, b, shade(c, 1.05), M(sx * (w / 2 - b / 2), h / 2, sz * (d / 2 - b / 2)), 0.02);
    const n = Math.max(3, Math.round((d - 2 * b) / 0.26)), q = (d - 2 * b + 0.02) / n; for (let i = 0; i < n; i++) S.add('R', deska(w - 2 * b + 0.02, q - 0.012), shade(c, 0.88 + rand() * 0.22), M(0, h - 0.016, -d / 2 + b - 0.01 + (i + 0.5) * q, -H2));
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const yy of [0.07, h - 0.07]) S.add('D', new THREE.BoxGeometry(0.16, 0.13, 0.16), ZELAZO, M(sx * (w / 2 - 0.07), yy, sz * (d / 2 - 0.07)));
}
export function beczka(S, k, x, y, z, r, h, rand, c = pick(rand, DREW)) { const f = profilB(r, h); drew(() => S.add(k, beczkaD(r, h), c, M4(x, y, z, 0, rand() * 6))); for (const t of [0.09, 0.3, 0.7, 0.91]) { const q = f(h * t) + 0.008; S.add('D', new THREE.CylinderGeometry(q, q, 0.055, 18, 1, true), ZELAZO, M4(x, y + h * t, z)); } }
export function dzban(S, k, x, y, z, h, rand, c = pick(rand, ['#c8643c', '#d9794a', '#b9553a'])) { const r = h * 0.36, g = new THREE.LatheGeometry([[0.001, 0], [r * 0.6, 0], [r * 0.92, h * 0.24], [r, h * 0.45], [r * 0.86, h * 0.66], [r * 0.46, h * 0.82], [r * 0.44, h * 0.9], [r * 0.6, h], [r * 0.5, h], [r * 0.36, h * 0.9], [0.001, h * 0.88]].map(([a, b]) => new THREE.Vector2(a, b)), 11).toNonIndexed(); g.deleteAttribute('normal'); g.deleteAttribute('uv'); kam(() => S.add(k, wygladz(g, 0.8), c, M4(x, y, z))); const p = new THREE.CylinderGeometry(r * 1.005, r * 0.965, h * 0.07, 11, 1, true); farba(() => S.add('R', p, S.P.akc, M4(x, y + h * 0.42, z))); }
export function worki(S, k, x, y, z, rand, n = 3, ry = 0) { for (let i = 0; i < n; i++) tkan(() => S.add(k, worek(0.78, 0.26, 0.5, rand), pick(rand, ['#dcc79c', '#cfb688', '#e6d4ae']), M4(x, y, z, 0, ry).multiply(M4((i % 2 ? 0.36 : -0.36) * (i < 2 ? 1 : 0), 0.13 + (i > 1 ? 0.22 : 0), (rand() - 0.5) * 0.08, 0, (rand() - 0.5) * 0.3)))); }
export function latarnia(S, x, y, z, { i = 1, haczyk = 0, zas = 1, m = 0.7 } = {}) {   // y: środek szkła; haczyk: długość łańcucha w górę
  S.add('D', new THREE.BoxGeometry(0.22, 0.04, 0.22), ZELAZO, M4(x, y - 0.16, z)); S.add('D', new THREE.BoxGeometry(0.24, 0.04, 0.24), ZELAZO, M4(x, y + 0.15, z)); S.add('D', new THREE.ConeGeometry(0.15, 0.12, 4), ZELAZO, M4(x, y + 0.22, z, 0, PI / 4)); S.add('R', new THREE.TorusGeometry(0.045, 0.012, 3, 6), ZELAZO, M4(x, y + 0.31, z));
  for (const a of [-1, 1]) for (const b of [-1, 1]) S.box('R', 0.02, 0.29, 0.02, ZELAZO, M4(x + a * 0.09, y, z + b * 0.09)); S.glow(new THREE.CylinderGeometry(0.06, 0.065, 0.24, 8), '#ffd384', M4(x, y - 0.01, z)); S.glow(new THREE.CylinderGeometry(0.03, 0.035, 0.18, 6), '#fff6d8', M4(x, y - 0.02, z)); for (const f of [0, 1, 2, 3]) S.glow(new THREE.PlaneGeometry(0.13, 0.25), '#ffba58', M4(x + [0.07, 0, -0.07, 0][f], y, z + [0, 0.07, 0, -0.07][f], 0, [H2, 0, H2, 0][f]));
  if (haczyk) S.rod('R', V3(x, y + 0.33, z), V3(x, y + 0.33 + haczyk, z), 0.012, ZELAZO, 4); S.lampa(x, y, z, i, { h: 1.5, m, zas });
}
// drewniany słup z ramieniem i latarnią; dir: kąt ramienia
export function slup(S, x, z, h, dir, rand, { y = 0, i = 1, k = 'D', zas = 1.15 } = {}) {
  const c = pick(rand, DREW), dx = Math.cos(dir), dz = Math.sin(dir); bal(S, k, V3(x, y - 0.1, z), V3(x + (rand() - 0.5) * 0.06, y + h, z + (rand() - 0.5) * 0.06), 0.14, c); bal(S, k, V3(x - dx * 0.12, y + h - 0.2, z - dz * 0.12), V3(x + dx * 0.62, y + h - 0.12, z + dz * 0.62), 0.09, shade(c, 1.08)); bal(S, 'R', V3(x + dx * 0.06, y + h - 0.6, z + dz * 0.06), V3(x + dx * 0.4, y + h - 0.18, z + dz * 0.4), 0.07, shade(c, 0.9)); S.cham(k, 0.2, 0.07, 0.2, shade(c, 0.85), M4(x, y + h + 0.02, z), 0.02); for (const yy of [0.5, 0.56, 0.62]) S.add('R', new THREE.TorusGeometry(0.1, 0.022, 3, 7), LINA, M4(x, y + yy, z, H2)); latarnia(S, x + dx * 0.54, y + h - 0.56, z + dz * 0.54, { i, haczyk: 0.06, zas });
}
export function girlanda(S, a, b, zwis, n, { kol = null } = {}) {               // sznur żarówek (kol: na zmianę z barwnymi lampionami)
  const q = (t) => V3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - zwis * 4 * t * (1 - t), a.z + (b.z - a.z) * t); for (let i = 0; i < n; i++) S.rod('R', q(i / n), q((i + 1) / n), 0.012, '#4a3a3a', 3);
  for (let i = 0; i < n; i++) { const p = q(i / n).lerp(q((i + 1) / n), 0.5); if (kol && i % 2) { const c = kol[(i >> 1) % kol.length]; S.glow(new THREE.SphereGeometry(0.14, 8, 6), c, M4(p.x, p.y - 0.2, p.z, 0, 0, 0, 1, 0.82, 1)); S.add('R', new THREE.CylinderGeometry(0.06, 0.06, 0.03, 8), ZELAZO, M4(p.x, p.y - 0.09, p.z)); S.lampa(p.x, p.y - 0.2, p.z, 0, { h: 1.1, m: 0.5, mig: 0.03, kol: '#ff9a4a' }); } else { S.glow(new THREE.OctahedronGeometry(0.062, 0), i % 4 ? '#ffe2a0' : '#ffcf78', M4(p.x, p.y - 0.07, p.z)); S.lampa(p.x, p.y - 0.07, p.z, 0, { h: 0.8, m: 0.6, mig: 0.03 }); } }
}
// chorągiew zwisająca z poziomego drążka: fałdy, znak (kwadraty jak na kostkach) i wcięty dół; m: środek drążka, przód do +Z
export function choragiew(S, k, m, w, h, col, znak, rand) {
  const nx = 6, ny = 6, f = rand() * 6, pt = (i, j) => { const u = i / nx - 0.5, v = j / ny; return [u * w * (1 - 0.05 * v), -v * h + (j === ny ? Math.abs(u) * 2 * -0.16 * h + 0.08 * h : 0), Math.sin(u * 9 + f + v * 2) * 0.045 * (0.3 + v)]; }, P = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1); P.push(...a, ...d, ...c, ...a, ...c, ...b); }
  tkan(() => S.add(k, geo(P, 1.2), col, m)); const kw = (s, c, o) => { const Q = [], n = 4; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const g = (a, b) => { const u = (a / n - 0.5) * s, v = (b / n - 0.5) * s, U = (u - v) * 0.707, V = (u + v) * 0.707; return [U, -h * 0.42 + V, Math.sin((U / w) * 9 + f + ((h * 0.42 - V) / h) * 2) * 0.045 * (0.3 + (h * 0.42 - V) / h) + o]; }; Q.push(...g(i, j), ...g(i + 1, j), ...g(i + 1, j + 1), ...g(i, j), ...g(i + 1, j + 1), ...g(i, j + 1)); } tkan(() => S.add('R', geo(Q, 1.2), c, m)); }; for (const z of [1, -1]) { kw(w * 0.52, znak, 0.022 * z); kw(w * 0.32, col, 0.03 * z); kw(w * 0.15, znak, 0.038 * z); }
  drew(() => S.add('D', new THREE.CylinderGeometry(0.03, 0.03, w + 0.24, 6), DREW[1], m.clone().multiply(M4(0, 0.02, 0, 0, 0, H2)))); for (const e of [-1, 1]) S.add('R', new THREE.IcosahedronGeometry(0.05, 0), '#f2c25a', m.clone().multiply(M4(e * (w / 2 + 0.13), 0.02, 0)));
}
// płócienny daszek na czterech słupkach: fałdy i pasy; słupki stoją w głębi i kończą się pod płótnem, więc nigdzie nie dzielą z nim płaszczyzny
export function daszek(S, k, x, y, z, w, d, h0, h1, rand, kol) {
  const n = 8, m = 4, P = [[], []], y0 = (t) => h0 + (h1 - h0) * t, pt = (i, j) => { const u = i / n, v = j / m; return [x - w / 2 + u * w, y + y0(v) - Math.sin(u * PI) * 0.09 - Math.sin(v * PI) * 0.12, z - d / 2 + v * d]; }; for (let i = 0; i < n; i++) { for (let j = 0; j < m; j++) { const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), e = pt(i, j + 1); P[i % 2].push(...a, ...e, ...c, ...a, ...c, ...b); } for (const j of [0, m]) { const a = pt(i, j), b = pt(i + 1, j), l = 0.2 + (i % 2) * 0.04; P[i % 2].push(...a, ...b, b[0], b[1] - l, b[2], ...a, b[0], b[1] - l, b[2], a[0], a[1] - l, a[2]); } }
  P.forEach((p, i) => tkan(() => S.add(k, geo(p, 1.2), kol[i], M4(0, 0, 0)))); const wx = 0.15, wz = 0.16, pl = (u, v) => y0(v) - Math.sin(u * PI) * 0.09 - Math.sin(v * PI) * 0.12; for (const sx of [-1, 1]) for (const sz of [-1, 1]) bal(S, k, V3(x + sx * (w / 2 - wx), y - 0.05, z + sz * (d / 2 - wz)), V3(x + sx * (w / 2 - wx), y + Math.min(...[-0.06, 0.06].flatMap((a) => [-0.06, 0.06].map((b) => pl((wx + a) / w, sz < 0 ? (wz + b) / d : 1 - (wz + b) / d)))) - 0.004, z + sz * (d / 2 - wz)), 0.1, DREW[1]);
}
export function ognisko(S, x, y, z, rand) {
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; warstwy(kam(() => S.add('D', kamyk(0.24, 0.18, 0.2, rand), pick(rand, KAMIEN), M4(x + Math.cos(a) * 0.46, y, z + Math.sin(a) * 0.46, 0, a)))); } drew(() => { for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; S.rod('D', V3(x + Math.cos(a) * 0.34, y + 0.05, z + Math.sin(a) * 0.34), V3(x + Math.cos(a) * 0.03, y + 0.3, z + Math.sin(a) * 0.03), 0.05, shade(DREW[2], 0.7), 6); } });
  S.glow(new THREE.CircleGeometry(0.3, 10), '#ff7a2a', M4(x, y + 0.03, z, -H2)); X.OGNIE.push(V3(x, y, z).applyMatrix4(S.T)); S.lampa(x, y + 0.6, z, 1.7, { zas: 1.7, h: 3.0, m: 0.6, mig: 0.3, kol: '#ff8126' });
}
// płot z lin: słupki co ok. 2,4 m wzdłuż łamanej, dwie zwisające liny
export function plotL(S, pts, y, rand, { h = 0.95, k = 'D', krok = 2.3 } = {}) {
  const L = []; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / krok)); for (let j = 0; j < n; j++) L.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); } L.push(pts[pts.length - 1]); const Y = (p) => (typeof y === 'function' ? y(p[0], p[1]) : y);
  L.forEach((p, i) => { const c = pick(rand, DREW), y0 = Y(p), hh = h * (0.92 + rand() * 0.16); bal(S, k, V3(p[0], y0 - 0.15, p[1]), V3(p[0] + (rand() - 0.5) * 0.08, y0 + hh, p[1] + (rand() - 0.5) * 0.08), 0.13, c); S.add('R', new THREE.TorusGeometry(0.085, 0.024, 3, 6), LINA, M4(p[0], y0 + h * 0.8, p[1], H2)); if (i) { const q = L[i - 1], qy = Y(q); for (const [t, zw] of [[0.8, 0.16], [0.42, 0.12]]) S.add('R', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(q[0], qy + h * t, q[1]), V3((p[0] + q[0]) / 2, (y0 + qy) / 2 + h * t - zw, (p[1] + q[1]) / 2), V3(p[0], y0 + h * t, p[1])]), 4, 0.022, 3), LINA, M4(0, 0, 0)); } });
}
// łódź: kadłub z klepek, burta, ławki; zagiel: wysokość masztu (0 = bez)
export function lodz(S, k, m, L, W, H, rand, { zagiel = 0, kol = S.P.lodz } = {}) {
  const n = 9, q = 6, sz = (t) => W * 0.5 * Math.pow(Math.sin(PI * Math.min(0.985, 0.1 + 0.88 * t)), 0.62), pt = (i, j) => { const t = i / n, a = (j / q) * PI, w = sz(t), y = 0.1 * H + H * 0.42 * (2 * t - 1) ** 2; return [-Math.cos(a) * w, y + (H - H * Math.pow(Math.sin(a), 0.8)) * (1 - 0.1 * (2 * t - 1) ** 2), (t - 0.5) * L]; }, P = [], G = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) { const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1); (j === 0 || j === q - 1 ? G : P).push(...a, ...b, ...c, ...a, ...c, ...d); } drew(() => { S.add(k, geo(P, 0.9), mix(DREW[2], KREM, 0.25), m); }); farba(() => S.add(k, geo(G, 0.9), kol, m));
  drew(() => { for (const j of [0, q]) S.add(k, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => V3(...pt(i, j)))), 9, 0.045, 4), DREW[1], m); for (const t of [0.3, 0.55, 0.78]) S.add(k, kostka(sz(t) * 1.9, 0.05, 0.26, 0.012), DREW[0], m.clone().multiply(M4(0, H * 0.72 + H * 0.36 * (2 * t - 1) ** 2, (t - 0.5) * L))); });
  if (!zagiel) return; const Z = zagiel, w0 = V3(0, H * 0.3, L * 0.06), M = (...a) => m.clone().multiply(M4(...a)); drew(() => { S.add(k, new THREE.CylinderGeometry(0.05, 0.08, Z, 7), DREW[1], M(w0.x, w0.y + Z / 2, w0.z)); S.add(k, new THREE.CylinderGeometry(0.035, 0.045, L * 0.62, 6), DREW[1], M(0, H * 1.35, L * 0.06 - L * 0.29, H2)); });
  const T = [], F = 6, st = (i, j) => { const u = i / F, v = j / F, l = L * 0.58 * (1 - v * 0.94); return [Math.sin(u * PI) * Math.sin((0.15 + v * 0.75) * PI) * 0.34, H * 1.4 + (Z - H * 1.25) * v, L * 0.05 - u * l]; }; for (let i = 0; i < F; i++) for (let j = 0; j < F; j++) { const a = st(i, j), b = st(i + 1, j), c = st(i + 1, j + 1), d = st(i, j + 1); T.push(...a, ...b, ...c, ...a, ...c, ...d); } tkan(() => S.add(k, geo(T, 1.2), KREM, m)); farba(() => S.add(k, geo([0, H * 0.3 + Z, L * 0.06, 0, H * 0.3 + Z - 0.24, L * 0.06, 0.02, H * 0.3 + Z - 0.12, L * 0.06 - 0.6], 1), S.P.akc, m)); latarnia(S, ...V3(0, H * 0.9, -L * 0.42).applyMatrix4(m).toArray(), { i: 0, m: 0.6 });
}
// drewniana chatka rybaków: deski, falisty dach, świecące okna; x, z: środek, d wzdłuż Z; drzwi od strony +X
export function chatka(S, x, y, z, w, d, h, rand, { ry = 0, k = 'D', prosta = false } = {}) {
  const T = M4(x, y, z, 0, ry), M = (...a) => T.clone().multiply(M4(...a)), c = pick(rand, DREW); drew(() => { S.add(k, new THREE.BoxGeometry(w - 0.1, h, d - 0.1), DREW_C, M(0, h / 2, 0)); for (const [l, g, r] of [[w, d, 0], [d, w, H2]]) for (const s of [0, PI]) { const n = Math.round(l / (prosta ? 1.2 : 0.42)); for (let i = 0; i < n; i++) S.add('R', deska(l / n - 0.02, h), shade(mix(c, '#e7c79b', 0.25), 0.82 + rand() * 0.26), M(0, 0, 0, 0, r + s).multiply(M4(-l / 2 + ((i + 0.5) * l) / n, h / 2, g / 2))); } for (const a of [-1, 1]) for (const b of [-1, 1]) S.add(k, kostka(0.18, h + 0.05, 0.18, 0.03), DREW[1], M((a * w) / 2, h / 2, (b * d) / 2)); });
  const hd = w * 0.42, sp = Math.hypot(w / 2 + 0.35, hd + 0.16), kat = Math.atan2(hd, w / 2); for (const s of [1, -1]) kam(() => S.add(k, dachowka(d + 0.7, sp, prosta ? 3 : 5, prosta ? 0.6 : 0.3), S.P.dach, M(0, h + hd + 0.04, 0, 0, s * H2).multiply(M4(0, 0, 0, kat)))); drew(() => { for (const s of [1, -1]) { const t = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, hd]].map(([a, b]) => new THREE.Vector2(a, b))), g = new THREE.ShapeGeometry(t); S.add(k, g, shade(c, 0.95), M(0, h, s * (d / 2 - 0.02), 0, s > 0 ? 0 : PI)); } S.add(k, kostka(0.2, 0.16, d + 0.8, 0.04), DREW[1], M(0, h + hd + 0.08, 0)); });
  const okno = (f, u, v, ow, oh) => { const m = T.clone().multiply(M4(0, 0, 0, 0, f)).multiply(M4(u, v, (f % PI ? w : d) / 2 + 0.02)); S.glow(new THREE.PlaneGeometry(ow, oh), '#ffcf7e', m.clone().multiply(M4(0, 0, 0.02))); if (!prosta) drew(() => { for (const e of [-1, 1]) { S.add('R', kostka(ow + 0.2, 0.09, 0.09, 0.02), DREW[2], m.clone().multiply(M4(0, (e * (oh + 0.08)) / 2, 0.03))); S.add('R', kostka(0.09, oh, 0.09, 0.02), DREW[2], m.clone().multiply(M4((e * (ow + 0.08)) / 2, 0, 0.03))); } S.add('R', new THREE.BoxGeometry(0.04, oh, 0.04), DREW[2], m.clone().multiply(M4(0, 0, 0.03))); S.add('R', new THREE.BoxGeometry(ow, 0.04, 0.04), DREW[2], m.clone().multiply(M4(0, 0, 0.03))); }); if (!prosta) farba(() => { for (const e of [-1, 1]) S.add('R', kostka(ow * 0.46, oh + 0.1, 0.05, 0.015), S.P.okiennica, m.clone().multiply(M4(e * (ow * 0.76 + 0.06), 0, 0.04))); }); const v3 = V3(0, 0, 0.35).applyMatrix4(m); S.lampa(v3.x, v3.y, v3.z, 0.8, { zas: 1.1, h: 2.0, m: 0.34, mig: 0.02 }); };
  okno(H2, d * 0.24, h * 0.56, 0.62, 0.66); okno(0, 0, h * 0.58, 0.66, 0.6); okno(PI, 0, h * 0.58, 0.66, 0.6); drew(() => { S.add('R', kostka(0.08, h * 0.76, 0.82, 0.02), mix(S.P.okiennica, DREW[1], 0.35), M(w / 2 + 0.03, h * 0.38, d * 0.22)); }); const g = V3(w / 2 + 0.35, h * 0.86, -0.02).applyMatrix4(T); latarnia(S, g.x, g.y, g.z, { i: 0.9 });
}

// ---------------- światła rysowane jednym poleceniem i płomienie ----------------
export function aury(CZAS) {
  const A0 = X.AURY, q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); const n = A0.length, A = new Float32Array(n * 3), B = new Float32Array(n * 4), C = new Float32Array(n * 3), c = new THREE.Color(); A0.forEach((l, i) => { A.set([l.v.x, l.v.y, l.v.z], i * 3); B.set([l.h, l.m, l.mig, hash(l.v.x, l.v.z) * 6.28], i * 4); c.set(l.kol); C.set([c.r, c.g, c.b], i * 3); });
  g.setAttribute('gdzie', new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute('par', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('kol', new THREE.InstancedBufferAttribute(C, 3)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: CZAS }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uT; attribute vec3 gdzie; attribute vec4 par; attribute vec3 kol; varying vec2 vU; varying vec3 vK;
      void main(){ vec4 p = viewMatrix * vec4(gdzie, 1.0); float d = length(p.xyz), f = 1.0 + par.z * (sin(uT * 7.3 + par.w) * 0.5 + sin(uT * 12.7 + par.w * 2.3) * 0.3 + sin(uT * 3.1 + par.w * 1.7) * 0.4);
        p.xyz *= max(0.2, 1.0 - 0.16 / max(d, 0.2)); p.xy += position.xy * par.x * (0.92 + 0.08 * f) * (1.0 + d * 0.012); vU = position.xy * 2.0; vK = kol * par.y * f * smoothstep(0.35, 1.6, d); gl_Position = projectionMatrix * p; }`,
    fragmentShader: 'varying vec2 vU; varying vec3 vK; void main(){ float r = length(vU); if (r > 1.0) discard; float s = 1.0 - r; gl_FragColor = vec4(vK * (s * s * 0.5 + exp(-r * r * 26.0) * 0.6), 1.0); }' }));
  m.name = 'Aury_Wyspa'; m.frustumCulled = false; m.raycast = () => {}; m.userData.deco = true; m.renderOrder = 5; return m;
}
export function plomienie(root) {
  const L = []; for (const v of X.OGNIE) { const P = [], C = [], c = new THREE.Color(); for (const [r, h, kol, k] of [[0.23, 0.74, '#ff6a1c', 0], [0.165, 0.54, '#ffa02e', 1], [0.1, 0.36, '#ffe08a', 2]]) for (let j = 0; j < 3 - (k > 1 ? 2 : 0); j++) { const g = new THREE.ConeGeometry(r * (j ? 0.6 : 1), h * (j ? 0.7 : 1), 6, 2, true).toNonIndexed(), p = g.attributes.position; c.set(kol); for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h + 0.5; P.push(p.getX(i) * (1 + 0.5 * Math.sin(t * 3.1)) + (j ? (j - 1.5) * 0.22 : 0) + t * t * 0.04, p.getY(i) + h * (j ? 0.35 : 0.5) + 0.03, p.getZ(i) * (1 + 0.5 * Math.sin(t * 3.1)) + (j ? (k - 0.5) * 0.14 : 0)); C.push(c.r, c.g, c.b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); m.position.copy(v); m.userData.deco = true; m.raycast = () => {}; m.renderOrder = 4; root.add(m); L.push(m); }
  return (t) => L.forEach((o, i) => { const q = t * 9 + i * 2; o.scale.set(1 + Math.sin(q * 1.3) * 0.08, 1 + Math.sin(q) * 0.13 + Math.sin(q * 2.3) * 0.07, 1 + Math.cos(q * 1.1) * 0.08); o.rotation.y = Math.sin(t * 1.7 + i) * 0.4; });
}
export { M4, V3, between, rng, kostka, glaz, kamyk, deska, liscie, Kit, wygladz, geo };
