// Zimowe kształty mapy LODOSPAD: świerki pod śniegiem, głazy z czapami, bale, sople, kry, zaspy i oszronione krzewy.
//
//  * Styl jak w gladkie.js i skaly.js: duże, spokojne płaszczyzny, obłe krawędzie, bez drobnej siatki.
//  * Atrybut `faza` steruje jasnością wierzchołka (kolor × (1 + 0,16 · faza)): ujemna ściemnia (wnętrze gałęzi, spód czapy), dodatnia rozjaśnia brzeg.
//  * Śnieg nigdy nie wystaje ponad wierzch kolizji: czapa głazu kończy się dokładnie na wysokości h.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { wygladz } from './gladkie.js';
import { glaz } from './skaly.js';

const PI = Math.PI, TAU = PI * 2;
const siatka = (P, Z, kat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (Z) g.setAttribute('faza', new THREE.Float32BufferAttribute(Z, 1)); return wygladz(g, kat); };
// pas czworokątów między dwoma pierścieniami o tej samej liczbie punktów; a, b: jasność (faza) dolnego i górnego
const pas = (P, Z, A, B, a = 0, b = a) => { const n = A.length; for (let i = 0; i < n; i++) { const k = (i + 1) % n; P.push(...A[i], ...B[k], ...A[k], ...A[i], ...B[i], ...B[k]); Z.push(a, b, a, a, b, b); } };
const dach = (P, Z, R, y, f = 0) => { const s = R.reduce((q, p) => [q[0] + p[0] / R.length, 0, q[2] + p[2] / R.length], [0, 0, 0]); for (let i = 0; i < R.length; i++) { P.push(s[0], y, s[2], ...R[(i + 1) % R.length], ...R[i]); Z.push(f, f, f); } };

// ---------------- świerk: piętra zwisających gałęzi z ząbkowanym brzegiem, na każdym płat śniegu ----------------
// h: wysokość całego drzewa, r: promień dolnego piętra, y0: gdzie zaczynają się gałęzie; zwraca { pien, zielen, snieg }
export function swierk(rand, h, r, { pieter = 6, n = 9, y0 = 1.2, snieg = 1, pien = 0.17, spod = true } = {}) {
  const G = [], GF = [], S = [], SF = [], H = h - y0, a0 = rand() * TAU, prosty = n < 7;
  for (let t = 0; t < pieter; t++) {
    const q = t / pieter, w = r * (1 - q) ** 0.86 * (0.93 + rand() * 0.12) + r * 0.09, yb = y0 + H * q * 0.96, dl = (H / pieter) * (1.75 - q * 0.3), yt = Math.min(h, yb + dl), a = a0 + t * 1.3, m = n - (t > pieter * 0.6 ? 2 : 0), k = m * 2;
    const R = Array.from({ length: k }, (_, i) => { const u = a + (i / k) * TAU, z = i % 2, f = w * (z ? 0.7 + rand() * 0.08 : 0.95 + rand() * 0.12); return [u, f, yb + (z ? dl * 0.13 : -dl * 0.05 + (rand() - 0.5) * dl * 0.1)]; });
    const pt = (u, f, y) => [Math.cos(u) * f, y, Math.sin(u) * f], rt = w * 0.09, dol = R.map(([u, f, y]) => pt(u, f, y)), gora = R.map(([u]) => pt(u, rt, yt)), sr = R.map(([u, f, y], i) => pt(u, f * (i % 2 ? 0.52 : 0.6), y + (yt - y) * (i % 2 ? 0.34 : 0.4)));
    if (prosty) pas(G, GF, dol, gora, 0.6, -1.2); else { pas(G, GF, dol, sr, 1.1, -0.2); pas(G, GF, sr, gora, -0.2, -1.4); }
    if (spod) pas(G, GF, R.map(([u]) => pt(u, Math.min(w * 0.2, pien * 0.6), yb + dl * 0.2)), dol, -2.4, -1.4);
    if (snieg > 0) {                                                            // śnieg: odstaje od gałęzi, z brzegiem w duże zęby
      const l = R.map(([u, f, y], i) => { const z = i % 2 ? 0.5 + rand() * 0.16 : 0.82 + rand() * 0.14, e = 1 - z * snieg; return [u, f * (1 - e) + rt * e, y + (yt - y) * e * 0.93]; }), o = 0.035 + w * 0.03, brz = l.map(([u, f, y]) => pt(u, f + o * 0.5, y + o * 0.2)), wyp = l.map(([u, f, y]) => pt(u, f * 0.93 + o * 0.6, y + o * 1.5)), gg = R.map(([u]) => pt(u, rt + o * 0.7, yt + o * 0.8));
      if (prosty) pas(S, SF, brz, gg, -0.4, 0.4); else { pas(S, SF, brz, wyp, -1.1, 0.2); pas(S, SF, wyp, gg, 0.2, 0.5); }
    }
  }
  const c = new THREE.ConeGeometry(r * 0.1, H * 0.16, 5).toNonIndexed(); c.deleteAttribute('uv'); c.deleteAttribute('normal'); c.translate(0, h - H * 0.03, 0); const cp = c.attributes.position.array; for (let i = 0; i < cp.length; i++) S.push(cp[i]); for (let i = 0; i < cp.length / 3; i++) SF.push(0.4);
  const p = new THREE.CylinderGeometry(pien * 0.45, pien, y0 + H * 0.55, prosty ? 5 : 8, 1, true).toNonIndexed(); p.deleteAttribute('uv'); p.deleteAttribute('normal'); p.translate(0, (y0 + H * 0.55) / 2, 0);
  return { pien: wygladz(p, 1), zielen: siatka(G, GF, 0.75), snieg: siatka(S, SF, 0.95) };
}

// ---------------- czapa śniegu dopasowana do bryły ----------------
// otoczka wypukła przekroju siatki na wysokości y (układ XZ)
function przekroj(g, y) {
  const p = g.attributes.position, L = []; for (let t = 0; t < p.count; t += 3) for (let k = 0; k < 3; k++) { const a = t + k, b = t + ((k + 1) % 3), ya = p.getY(a) - y, yb = p.getY(b) - y; if (ya * yb < 0) { const q = ya / (ya - yb); L.push([p.getX(a) + (p.getX(b) - p.getX(a)) * q, p.getZ(a) + (p.getZ(b) - p.getZ(a)) * q]); } }
  L.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const kr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), pol = (Q) => { const s = []; for (const q of Q) { while (s.length > 1 && kr(s[s.length - 2], s[s.length - 1], q) <= 1e-5) s.pop(); s.push(q); } s.pop(); return s; };
  return [...pol(L), ...pol([...L].reverse())];
}
// punkty na obwodzie wielokąta w równych kątach od środka, odsunięte o d na zewnątrz
function naObwodzie(W, n, d, s) { return Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, c = Math.cos(a), e = Math.sin(a); let r = 0.02; for (let k = 0; k < W.length; k++) { const p = W[k], q = W[(k + 1) % W.length], ux = q[0] - p[0], uz = q[1] - p[1], D = c * uz - e * ux; if (Math.abs(D) < 1e-9) continue; const t = ((p[0] - s[0]) * uz - (p[1] - s[1]) * ux) / D, u = ((p[0] - s[0]) * e - (p[1] - s[1]) * c) / D; if (t > 0 && u >= -1e-4 && u <= 1.0001) r = Math.max(r, t); } r += d; return [s[0] + c * r, s[1] + e * r]; }); }
// głaz ze śniegiem: { skala, snieg }; czapa: grubość śniegu na bokach, wierzch śniegu równo na h
export function glazS(w, h, d, rand, o = {}) {
  const { czapa = Math.min(0.42, h * 0.3), gr = 0.07, punkty = 13, ...reszta } = o, g = glaz(w - 0.06, h - gr, d - 0.06, rand, { scina: 0.4, gora: 0.2, dol: 0.1, n: 4, b: 0.07, ...reszta });
  const c = h - gr - czapa, Q = 5, W = Array.from({ length: Q }, (_, k) => przekroj(g, c + ((h - gr - 0.03 - c) * k) / (Q - 1))); if (W.some((q) => q.length < 3)) return { skala: g, snieg: null };
  const B = W[Q - 1], s = B.reduce((q, p) => [q[0] + p[0] / B.length, q[1] + p[1] / B.length], [0, 0]), R = W.map((q) => naObwodzie(q, punkty, 0, s).map(([x, z]) => Math.hypot(x - s[0], z - s[1]))), fala = Array.from({ length: punkty }, () => rand()), P = [], Z = [];
  // promień skały na wysokości t (0: dół czapy, 1: wierzch) w kierunku i, z małym zapasem; pierścienie czapy leżą zawsze na skale
  const pr = (i, t) => { const q = Math.min(Q - 1.001, Math.max(0, t) * (Q - 1)), k = Math.floor(q); return R[k][i] + (R[k + 1][i] - R[k][i]) * (q - k); }, start = fala.map((f, i) => 0.05 + (f + fala[(i + 1) % punkty]) * 0.31), pt = (i, r, y) => { const a = (i / punkty) * TAU; return [s[0] + Math.cos(a) * r, y, s[1] + Math.sin(a) * r]; }, pier = (u, o2, dy) => start.map((t0, i) => { const t = t0 + (1 - t0) * u; return pt(i, pr(i, t) + o2, Math.min(h - 0.045, c + (h - gr - c) * t + dy)); });
  const L = [[pier(0, 0.02, -0.02), -1.4], [pier(0.02, 0.055, 0.06), 0], [pier(0.5, 0.055, 0.05), 0.2], [start.map((_, i) => pt(i, pr(i, 1) + 0.035, h - 0.04)), 0.3], [start.map((_, i) => pt(i, pr(i, 1) * 0.8, h)), 0.4]]; for (let k = 0; k < 4; k++) pas(P, Z, L[k][0], L[k + 1][0], L[k][1], L[k + 1][1]); dach(P, Z, L[4][0], h, 0.4); return { skala: g, snieg: siatka(P, Z, 1.0) };
}

// ---------------- zaspa: niski, miękki kopiec w · d, wysokość h; stoi na y = 0 ----------------
export function kopiec(w, h, d, rand, n = 11) {
  const a1 = rand() * TAU, a2 = rand() * TAU, f = Array.from({ length: n }, (_, i) => 0.95 + 0.07 * Math.sin((i / n) * TAU * 2 + a1) + 0.05 * Math.sin((i / n) * TAU * 3 + a2)), P = [], Z = [], R = [[1, 0, -0.5], [0.8, 0.3, -0.1], [0.5, 0.78, 0.2], [0.2, 0.98, 0.4]].map(([q, y, k]) => [Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [(Math.cos(a) * w * q * f[i]) / 2, y * h, (Math.sin(a) * d * q * f[i]) / 2]; }), k]);
  for (let j = 0; j < 3; j++) pas(P, Z, R[j][0], R[j + 1][0], R[j][1], R[j + 1][1]); dach(P, Z, R[3][0], h, 0.4); return siatka(P, Z, 1.3);
}

// ---------------- bal: kora i jasne czoła ze słojami; oś Y, środek w (0, 0, 0) ----------------
export function bal(r, l, rand, seg = 10) {
  const P = [], Z = [], C = [], CF = [], w = Array.from({ length: seg }, () => 0.95 + rand() * 0.07), R = (y, q) => Array.from({ length: seg }, (_, i) => { const a = (i / seg) * TAU; return [Math.cos(a) * r * w[i] * q, y, Math.sin(a) * r * w[i] * q]; }), h = l / 2, f = Math.min(0.03, r * 0.15);
  pas(P, Z, R(-h, 0.93), R(-h + f, 1), 0.6, 0); pas(P, Z, R(-h + f, 1), R(h - f, 1), 0); pas(P, Z, R(h - f, 1), R(h, 0.93), 0, 0.6);
  for (const s of [1, -1]) { const k = [0.93, 0.8, 0.5, 0.22].map((q) => R(s * h, q)), z = [-1.6, 0.4, -0.5, 0.3]; for (let j = 0; j < 3; j++) { if (s > 0) pas(C, CF, k[j], k[j + 1], z[j], z[j + 1]); else pas(C, CF, k[j + 1], k[j], z[j + 1], z[j]); } const m = C.length / 3; dach(C, CF, k[3], s * h, -0.6); if (s < 0) for (let i = m; i < C.length / 3; i += 3) for (let c = 0; c < 3; c++) { const t = C[(i + 1) * 3 + c]; C[(i + 1) * 3 + c] = C[(i + 2) * 3 + c]; C[(i + 2) * 3 + c] = t; } }
  return { kora: siatka(P, Z, 0.95), czola: siatka(C, CF, 0.6) };
}

// ---------------- sople wzdłuż osi X od −w/2 do w/2, zwisają z y = 0 ----------------
export function sople(w, dl, rand, gest = 7) {
  const L = [], n = Math.max(2, Math.round(w * gest)); for (let i = 0; i < n; i++) { const l = dl * (0.25 + rand() ** 1.6 * 0.95), g = new THREE.ConeGeometry(0.014 + l * 0.055, l, 5, 1, true).toNonIndexed(); g.deleteAttribute('uv'); g.rotateX(PI); g.translate(-w / 2 + ((i + 0.2 + rand() * 0.6) / n) * w, -l / 2 + 0.01, (rand() - 0.5) * 0.05); L.push(g); }
  return mergeGeometries(L, false);
}

// ---------------- lód ----------------
// tafla lodu: nieregularny wielokąt o promieniu r, grubość g; { wierzch, bok } (śnieg z wierzchu, lód z boku); y = 0 to spód
export function kra(r, g, rand, { n = 7, sp = 0.8 } = {}) {
  const a0 = rand() * TAU, p = Array.from({ length: n }, (_, i) => { const a = a0 + ((i + (rand() - 0.5) * 0.5) / n) * TAU, q = r * (0.78 + rand() * 0.3); return [Math.cos(a) * q, Math.sin(a) * q * sp]; }), R = (q, y) => p.map(([x, z]) => [x * q, y, z * q]), W = [], WF = [], B = [], BF = [];
  pas(B, BF, R(0.93, 0), R(1, g * 0.55), -1.8, -0.4); pas(B, BF, R(1, g * 0.55), R(0.985, g - 0.03), -0.4, 0.8); pas(W, WF, R(0.985, g - 0.035), R(0.93, g), -0.3, 0.3); dach(W, WF, R(0.93, g), g, 0.3); return { wierzch: siatka(W, WF, 0.9), bok: siatka(B, BF, 0.5) };
}
// kryształ lodu: graniasty słup z ukośnym czubem, stoi na y = 0
export function krysztal(r, h, rand, n = 6) {
  const a0 = rand() * TAU, P = [], Z = [], R = (q, y, kx = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * TAU; return [Math.cos(a) * r * q + kx, y, Math.sin(a) * r * q]; }), cx = (rand() - 0.5) * r * 0.5;
  pas(P, Z, R(0.82, 0), R(1, h * 0.35), -1.2, 0); pas(P, Z, R(1, h * 0.35), R(0.86, h * 0.76), 0, 0.8); pas(P, Z, R(0.86, h * 0.76), R(0.12, h, cx), 0.8, 2.2); dach(P, Z, R(0.12, h, cx), h, 2.4); return siatka(P, Z, 0.3);
}

// ---------------- oszroniony krzew: wachlarz cienkich, rozgałęzionych pędów ----------------
export function krzewZ(rand, h, n = 9, roz = 0.35) {
  const P = [], Z = [], ped = (x, y, z, dx, dy, dz, l, w, g) => { const k = Math.hypot(dx, dy, dz), e = [x + (dx / k) * l, y + (dy / k) * l, z + (dz / k) * l], a = rand() * TAU, c = Math.cos(a) * w, s = Math.sin(a) * w; for (const [u, v] of [[c, s], [-s, c]]) { P.push(x - u, y, z - v, x + u, y, z + v, e[0], e[1], e[2]); Z.push(-1, -1, 2.4); } if (g) for (const t of [0.45, 0.7]) ped(x + (e[0] - x) * t, y + (e[1] - y) * t, z + (e[2] - z) * t, dx + (rand() - 0.5) * 1.5, dy * (0.7 + rand() * 0.4), dz + (rand() - 0.5) * 1.5, l * (0.5 - t * 0.2), w * 0.6, 0); };
  for (let i = 0; i < n; i++) { const a = rand() * TAU, q = 0.25 + rand() * 0.75; ped(Math.cos(a) * roz * 0.3 * q, 0, Math.sin(a) * roz * 0.3 * q, Math.cos(a) * q * 0.75, 1, Math.sin(a) * q * 0.75, h * (0.65 + rand() * 0.4), 0.014, 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('faza', new THREE.Float32BufferAttribute(Z, 1)); const N = new Float32Array(P.length); for (let i = 1; i < N.length; i += 3) N[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}

// obła, lekko spłaszczona kula (bałwan, kule śniegu)
export function kulaS(r, rand, spl = 0.94) { const g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position, a = rand() * 6; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + 0.022 * Math.sin(x * 5 + a) * Math.cos(z * 4 + a * 2); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * spl, p.getZ(i) * k); } g.deleteAttribute('normal'); g.deleteAttribute('uv'); return wygladz(g, 1.4); }
