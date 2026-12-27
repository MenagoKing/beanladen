// Kamienne kształty mapy KANION: głazy, bloki, płyty chodnika i łuk skalny w miękkim, malowanym stylu gladkie.js.
//
//  * Każdy głaz to wypukła bryła wycięta płaszczyznami z prostopadłościanu, więc NIGDY nie wystaje poza swoją kolizję (AABB z kanion-data.js).
//  * Ściany zostają płaskie (duże, czytelne facety), a wszystkie krawędzie są sfazowane i wygładzone – kamień wygląda na obły, nie na wycięty z papieru.
//  * Atrybut `faza` rozjaśnia krawędzie (jak w gladkie.js): przetarty, malowany rant.
import * as THREE from 'three';
import { wygladz } from './gladkie.js';

const EPS = 1e-5;
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], iloczyn = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], skal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ---------------- wypukła bryła z płaszczyzn: pudełko przycięte półprzestrzeniami [nx, ny, nz, d] (n·p ≤ d) ----------------
function wielo(x0, y0, z0, x1, y1, z1, ciecia) {
  const P = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0];
  let F = [[[-1, 0, 0], [0, 4, 6, 2]], [[1, 0, 0], [1, 3, 7, 5]], [[0, -1, 0], [0, 1, 5, 4]], [[0, 1, 0], [2, 6, 7, 3]], [[0, 0, -1], [0, 2, 3, 1]], [[0, 0, 1], [4, 5, 7, 6]]].map(([n, l]) => ({ n, p: l.map(P) }));
  for (const [a, b, c, d0] of ciecia) {
    const l = Math.hypot(a, b, c), n = [a / l, b / l, c / l], d = d0 / l, nowe = []; let ruszone = false;
    const G = []; for (const f of F) {
      const q = [], k = f.p.length; for (let i = 0; i < k; i++) {
        const u = f.p[i], v = f.p[(i + 1) % k], s = skal(n, u) - d, t = skal(n, v) - d;
        if (s <= EPS) q.push(u); else ruszone = true;
        if ((s > EPS && t < -EPS) || (s < -EPS && t > EPS)) { const w = s / (s - t), r = [u[0] + (v[0] - u[0]) * w, u[1] + (v[1] - u[1]) * w, u[2] + (v[2] - u[2]) * w]; q.push(r); nowe.push(r); } else if (Math.abs(s) <= EPS) nowe.push(u);
      } if (q.length > 2) G.push({ n: f.n, p: q });
    }
    if (!ruszone) continue; F = G; const U = []; for (const r of nowe) if (!U.some((q) => Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2]) < 1e-3)) U.push(r); if (U.length < 3) continue;
    const s = U.reduce((a2, r) => [a2[0] + r[0] / U.length, a2[1] + r[1] / U.length, a2[2] + r[2] / U.length], [0, 0, 0]), e = norm(minus(U[0], s)), g = iloczyn(n, e);
    U.sort((p, q) => Math.atan2(skal(minus(p, s), g), skal(minus(p, s), e)) - Math.atan2(skal(minus(q, s), g), skal(minus(q, s), e))); F.push({ n, p: U });
  }
  return F;
}
// sfazowane krawędzie: każda ściana kurczy się o b, luki wypełniają pasy (krawędzie) i łaty (narożniki). Normalne są dokładne:
// ściana ma jedną, a na fazie przechodzą płynnie z jednej ściany w drugą – duże płaszczyzny są gładkie, krawędzie obłe
function fazuj(F, b, bezSpodu = true, bezTylu = false) {
  const key = (p) => p.map((v) => Math.round(v * 2000)).join(), W = new Map(), E = new Map(), P = [], N = [], Z = [];
  const tri = (a, na, c, nc, d, nd, f, n) => { if (skal(iloczyn(minus(c, a), minus(d, a)), n) < 0) { [c, d] = [d, c]; [nc, nd] = [nd, nc]; } P.push(...a, ...c, ...d); N.push(...na, ...nc, ...nd); Z.push(f, f, f); };
  F.forEach((f) => {
    const k = f.p.length; let r = 1e9; const s = f.p.reduce((a, p) => [a[0] + p[0] / k, a[1] + p[1] / k, a[2] + p[2] / k], [0, 0, 0]);
    const IN = f.p.map((p, i) => { const q = f.p[(i + 1) % k], e = norm(minus(q, p)); let m = norm(iloczyn(f.n, e)); if (skal(m, minus(s, p)) < 0) m = m.map((v) => -v); r = Math.min(r, Math.abs(skal(m, minus(s, p)))); return m; });
    const bf = Math.min(b, r * 0.45); if (b > 0) f.q = f.p.map((p, i) => { const m1 = IN[(i + k - 1) % k], m2 = IN[i], w = bf / Math.max(0.35, 1 + skal(m1, m2)); return [p[0] + (m1[0] + m2[0]) * w, p[1] + (m1[1] + m2[1]) * w, p[2] + (m1[2] + m2[2]) * w]; });
    f.dol = bezSpodu && f.n[1] < -0.95; f.tyl = bezTylu && f.n[2] < -0.9; if (b <= 0) f.q = f.p; if (!f.dol && !f.tyl) for (let i = 1; i + 1 < k; i++) tri(f.q[0], f.n, f.q[i], f.n, f.q[i + 1], f.n, 0, f.n);
    if (b > 0) f.p.forEach((p, i) => { const a = key(p), c = key(f.p[(i + 1) % k]); if (!W.has(a)) W.set(a, []); W.get(a).push([f.q[i], f.n, f.dol || f.tyl]); const e = a < c ? a + '|' + c : c + '|' + a; if (!E.has(e)) E.set(e, []); if (!f.tyl) E.get(e).push(a < c ? [f.q[i], f.q[(i + 1) % k], f.n, f.dol] : [f.q[(i + 1) % k], f.q[i], f.n, f.dol]); });
  });
  for (const l of E.values()) if (l.length === 2 && !l[0][3] && !l[1][3]) { const [[a, c, n], [d, e, m]] = l, k = [n[0] + m[0], n[1] + m[1], n[2] + m[2]], z = Math.min(1, (1 - skal(n, m)) * 3); tri(a, n, c, n, e, m, z, k); tri(a, n, e, m, d, m, z, k); } else if (l.length === 2) { const [[a, c, n], [d, e]] = l[0][3] ? [l[1], l[0]] : l; tri(a, n, c, n, [e[0], 0, e[2]], n, 0.3, n); tri(a, n, [e[0], 0, e[2]], n, [d[0], 0, d[2]], n, 0.3, n); }
  for (const l of W.values()) if (l.length > 2 && !l.some((q) => q[2])) {
    const n = norm(l.reduce((a, [, m]) => [a[0] + m[0], a[1] + m[1], a[2] + m[2]], [0, 0, 0])), s = l.reduce((a, [p]) => [a[0] + p[0] / l.length, a[1] + p[1] / l.length, a[2] + p[2] / l.length], [0, 0, 0]), e = norm(minus(l[0][0], s)), g = iloczyn(n, e), Q = l.map(([p, m]) => [Math.atan2(skal(minus(p, s), g), skal(minus(p, s), e)), p, m]).sort((a, c) => a[0] - c[0]);
    let mn = 1; for (const [, , a] of Q) for (const [, , c] of Q) mn = Math.min(mn, skal(a, c)); for (let i = 1; i + 1 < Q.length; i++) tri(Q[0][1], Q[0][2], Q[i][1], Q[i][2], Q[i + 1][1], Q[i + 1][2], Math.min(1, (1 - mn) * 1.2), n);
  }
  else { const d = l.find((q) => q[2]), L = l.filter((q) => !q[2]); if (d && L.length > 1 && d[1][1] < -0.95) for (let i = 0; i + 1 < L.length; i++) tri(L[i][0], L[i][1], L[i + 1][0], L[i + 1][1], [d[0][0], 0, d[0][2]], L[i][1], 0.3, norm([L[i][1][0] + L[i + 1][1][0], 0.001, L[i][1][2] + L[i + 1][1][2]])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('faza', new THREE.Float32BufferAttribute(Z, 1)); return g;
}

// prostopadłościan z fazowanymi krawędziami, środek w (0, 0, 0)
const KC = new Map();
export function kostka(w, h, d, b = 0.04) { const k = [w, h, d, b].map((v) => v.toFixed(3)).join(); if (!KC.has(k)) KC.set(k, fazuj(wielo(-w / 2, -h / 2, -d / 2, w / 2, h / 2, d / 2, []), Math.min(b, w * 0.4, h * 0.4, d * 0.4), false)); return KC.get(k); }
// głaz w pudełku w × h × d, stoi na y = 0. scina: ile metrów wolno ściąć z narożników w rzucie, gora/dol: podcięcie ścian u góry i u dołu,
// n: liczba dodatkowych skosów; wierzch zawsze zostaje płaski (chodzi się po nim)
export function glaz(w, h, d, rand, { scina = 0.32, gora = 0.16, dol = 0.1, n = 4, b = 0.06, spod = true, dwa = 0.5, tyl = true } = {}) {
  const C = [], X = w / 2, Z = d / 2, r = () => 0.55 + rand() * 0.45, tn = (g, y) => g / Math.max(0.2, y);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const c = Math.min(scina * r(), w * 0.32, d * 0.32), q = 0.7 + rand() * 0.6; C.push([sx * q, (rand() - 0.5) * 0.24, sz / q, X * q + Z / q - c * 0.7 * (q + 1 / q) + (rand() - 0.5) * 0.24 * h * 0.5]); }
  const pas = h * (0.3 + rand() * 0.3);                                       // brzuch: od niego ściany schodzą się w górę, a co druga także w dół
  for (const [a, c, m] of [[1, 0, X], [-1, 0, X], [0, 1, Z], [0, -1, Z]]) { const g = Math.min(gora * r(), m * 0.4), u = Math.min(dol * r(), m * 0.3), s = (rand() - 0.5) * 0.22, tg = tn(g, h - pas), td = tn(u, pas), e = Math.abs(s) * Math.min(X, Z) * 0.35; C.push([a + s * c, tg, c + s * a, m + tg * pas + e]); if (rand() < dwa) C.push([a - s * c, -td, c - s * a, m - td * pas + e]); }
  for (let i = 0; i < n; i++) { const a = rand() * 6.283, p = 0.25 + rand() * 0.9, c = Math.cos(a), s = Math.sin(a), k = Math.min(scina, 0.3) * (0.3 + rand() * 0.6); C.push([c, p, s, Math.abs(c) * X + Math.abs(s) * Z + p * h - k * (1 + p) - Math.min(X, Z) * 0.18 * Math.abs(c * s) * 2]); }
  return fazuj(wielo(-X, 0, -Z, X, h, Z, C), b, spod, !tyl);
}
// mały kamyk: spłaszczony, obły wielokąt (kilkanaście razy lżejszy od głazu)
export function kamyk(w, h, d, rand) {
  const n = 6, a0 = rand() * 6, P = [], R = [[0.92, 0], [1, 0.45], [0.62, 1]].map(([q, y]) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * 6.283, k = q * (0.8 + rand() * 0.22); return [(Math.cos(a) * k * w) / 2, y * h, (Math.sin(a) * k * d) / 2]; }));
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; P.push(...R[j][i], ...R[j + 1][i], ...R[j + 1][k], ...R[j][i], ...R[j + 1][k], ...R[j][k]); } for (let i = 1; i + 1 < n; i++) P.push(...R[2][0], ...R[2][i + 1], ...R[2][i]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return wygladz(g, 0.62);
}
// płaska płyta z wielokąta [[x, z], …] (wypukły): wierzch na y = h, sfazowany brzeg, bez spodu
export function plyta(pts, h, b = 0.03) {
  let s = [0, 0]; for (const p of pts) { s[0] += p[0] / pts.length; s[1] += p[1] / pts.length; } const k = pts.length, P = [], Z = []; let pole = 0; for (let i = 0; i < k; i++) { const a = pts[i], c = pts[(i + 1) % k]; pole += a[0] * c[1] - a[1] * c[0]; } if (pole > 0) pts = [...pts].reverse();
  const W = pts.map((p) => { const l = Math.hypot(p[0] - s[0], p[1] - s[1]) || 1, q = Math.max(0.3, 1 - b / l); return [s[0] + (p[0] - s[0]) * q, h, s[1] + (p[1] - s[1]) * q]; }), Q = pts.map((p) => [p[0], h - b * 0.8, p[1]]), D = pts.map((p) => [p[0], 0, p[1]]);
  for (let i = 0; i < k; i++) { const j = (i + 1) % k; P.push(s[0], h, s[1], ...W[i], ...W[j]); Z.push(0, 0, 0); P.push(...W[i], ...Q[i], ...Q[j], ...W[i], ...Q[j], ...W[j]); Z.push(1, 1, 1, 1, 1, 1); if (h > 0.035) { P.push(...Q[i], ...D[i], ...D[j], ...Q[i], ...D[j], ...Q[j]); Z.push(0, 0, 0, 0, 0, 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('faza', new THREE.Float32BufferAttribute(Z, 1)); return wygladz(g, 0.9);
}
// nieregularny bruk: komórki Woronoja na siatce, skurczone o fugę i z zaokrąglonymi rogami; zwraca listę wielokątów [[x, z], …]
export function bruk(x0, z0, x1, z1, oczko, fuga, rand, rog = 0.09) {
  const nx = Math.max(1, Math.round((x1 - x0) / oczko)), nz = Math.max(1, Math.round((z1 - z0) / oczko)), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz, S = [], out = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) S.push([x0 + (i + 0.5 + (rand() - 0.5) * 0.8) * dx, z0 + (j + 0.5 + (rand() - 0.5) * 0.8) * dz]);
  for (const s of S) {
    let p = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; const tnij = (a, b, d) => { const q = []; for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length], m = a * u[0] + b * u[1] - d, n = a * v[0] + b * v[1] - d; if (m <= 0) q.push(u); if (m * n < 0) { const t = m / (m - n); q.push([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]); } } p = q; };
    for (const o of S) { const a = o[0] - s[0], b = o[1] - s[1], l = Math.hypot(a, b); if (l < 1e-6 || l > oczko * 3.2) continue; tnij(a / l, b / l, (a * (o[0] + s[0]) + b * (o[1] + s[1])) / 2 / l - fuga / 2); }
    p = p.filter((q, i) => Math.hypot(q[0] - p[(i + 1) % p.length][0], q[1] - p[(i + 1) % p.length][1]) > 0.05); if (p.length < 3) continue;
    const r = []; for (let i = 0; i < p.length; i++) { const a = p[(i + p.length - 1) % p.length], c = p[i], e = p[(i + 1) % p.length], la = Math.hypot(a[0] - c[0], a[1] - c[1]), le = Math.hypot(e[0] - c[0], e[1] - c[1]), k = Math.min(rog, la * 0.4, le * 0.4), A = [c[0] + ((a[0] - c[0]) / la) * k, c[1] + ((a[1] - c[1]) / la) * k], B = [c[0] + ((e[0] - c[0]) / le) * k, c[1] + ((e[1] - c[1]) / le) * k]; r.push(A, B); }
    out.push(r);
  } return out;
}
// łuk skalny wzdłuż osi X: W – linia podniebienia [[x, y], …], O – linia zewnętrzna (tyle samo punktów; y = h to płaski wierzch), s: szerokość (Z od −s/2 do s/2)
export function luk(W, O, h, s, rand) {
  const n = W.length, P = [], R = [], k = s / 2;
  for (let i = 0; i < n; i++) {                                                // przekrój: podniebienie, bok z garbem, wierzch
    const [x, y] = W[i], [X, Y] = O[i], gora = Y >= h - 1e-6, m = 0.42 + rand() * 0.16, t = gora ? Math.min(0.3, 0.14 / Math.max(0.3, h - y)) : 0.1, L = (q) => [x + (X - x) * q, y + (Y - y) * q];
    const bok = (z) => { const a = L(0.14), b = L(m), c = L(1 - t); return [[x, y, z * (k - 0.22)], [...a, z * (k - 0.05 - rand() * 0.05)], [...b, z * (k - 0.01 - rand() * 0.13)], [...c, z * (k - 0.02 - rand() * 0.05)], [X, Y, z * (k - 0.13)]]; };
    R.push([...bok(1), ...bok(-1).reverse()]);
  }
  const q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d), m = R[0].length; for (let i = 0; i + 1 < n; i++) for (let j = 0; j < m; j++) q(R[i][j], R[i + 1][j], R[i + 1][(j + 1) % m], R[i][(j + 1) % m]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return wygladz(g, 0.42);
}

// ---------------- drewno, tynk, dachówka ----------------
// drewniana beczka z klepek: brzuch, wpuszczone wieko; stoi na y = 0 (obręcze osobno: obrecz)
export const profilB = (r, h) => (y) => r * (0.84 + 0.16 * Math.sin(Math.PI * (0.08 + 0.84 * (y / h))));
export function beczkaD(r, h, seg = 18) {
  const f = profilB(r, h), pr = [[f(0) * 0.96, 0]]; for (let i = 0; i <= 6; i++) pr.push([f((h * i) / 6), Math.min(h - 0.012, Math.max(0.012, (h * i) / 6))]); pr.push([f(h) * 0.97, h], [f(h) * 0.86, h], [f(h) * 0.84, h - 0.045], [0.001, h - 0.045]);
  const g = new THREE.LatheGeometry(pr.map(([x, y]) => new THREE.Vector2(x, y)), seg).toNonIndexed(); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return wygladz(g, 0.8);
}
// płaska ściana z otworami: kształt THREE.Shape w płaszczyźnie (u, y), grubość gr; oś 'x': u = z, ściana od x = 0 do gr; oś 'z': u = x, od z = 0 do gr
export function sciankaZ(shape, gr, os = 'x', b = 0.05, luki = 10) {
  let g = new THREE.ExtrudeGeometry(shape, { depth: gr - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: luki }); if (g.index) g = g.toNonIndexed(); g.clearGroups(); g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const c = p[i + 2] + b; if (os === 'x') { p[i + 2] = p[i]; p[i] = c; } else p[i + 2] = c; }
  if (os === 'x') for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; }
  return wygladz(g, 0.8);
}
// połać dachu z falistych dachówek: szerokość w (X), długość spadku l (−Z w dół do +Z), rzędy zachodzą na siebie; górna krawędź w z = 0
export function dachowka(w, l, rzedow, fala = 0.3, h = 0.055, prosta = false) {
  const n = Math.max(2, Math.round(w / fala)), p = w / n, P = [], PR = prosta ? [[0, 0], [0.34, 1], [0.66, 0.1], [1, 0]] : [[0, 0], [0.18, 0.7], [0.38, 1], [0.6, 0.15], [1, 0]], q = (a, b, c, d) => P.push(...a, ...d, ...c, ...a, ...c, ...b), r = l / rzedow;
  for (let j = 0; j < rzedow; j++) { const z0 = j * r - (j ? 0.03 : 0), z1 = (j + 1) * r, y0 = 0, y1 = 0.05; for (let i = 0; i < n; i++) for (let k = 0; k + 1 < PR.length; k++) { const xa = -w / 2 + (i + PR[k][0]) * p, xb = -w / 2 + (i + PR[k + 1][0]) * p, ha = PR[k][1] * h, hb = PR[k + 1][1] * h; q([xa, y0 + ha, z0], [xb, y0 + hb, z0], [xb, y1 + hb, z1], [xa, y1 + ha, z1]); if (!prosta) q([xa, y1 + ha, z1], [xb, y1 + hb, z1], [xb, y1 + hb - 0.05, z1], [xa, y1 + ha - 0.05, z1]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return wygladz(g, 0.9);
}

// ---------------- rośliny pustyni ----------------
// żebrowana łodyga kaktusa wzdłuż krzywej punktów V3; r: promień, zeber: ile żeber; atrybut faza rozjaśnia grzbiety
export function kaktusG(pts, r, zeber = 8, krokow = 8) {
  const c = new THREE.CatmullRomCurve3(pts), F = c.computeFrenetFrames(krokow), P = [], Z = [], m = zeber * 2, R = [];
  for (let i = 0; i <= krokow + 3; i++) { const t = Math.min(1, i / krokow), q = Math.min(krokow, i), s = c.getPointAt(t), e = Math.max(0, i - krokow), k = [1, 0.86, 0.55, 0.04][e] * (i === 0 ? 0.86 : 1), N = F.normals[q], B = F.binormals[q], T = F.tangents[q], a = []; for (let j = 0; j < m; j++) { const w = (j / m) * 6.28318, rr = r * k * (j % 2 ? 0.8 : 1); a.push([s.x + (N.x * Math.cos(w) + B.x * Math.sin(w)) * rr + T.x * r * [0, 0.42, 0.78, 0.92][e], s.y + (N.y * Math.cos(w) + B.y * Math.sin(w)) * rr + T.y * r * [0, 0.42, 0.78, 0.92][e], s.z + (N.z * Math.cos(w) + B.z * Math.sin(w)) * rr + T.z * r * [0, 0.42, 0.78, 0.92][e]]); } R.push(a); }
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % m, fa = j % 2 ? -0.9 : 1.1, fb = k % 2 ? -0.9 : 1.1; P.push(...R[i][j], ...R[i][k], ...R[i + 1][k], ...R[i][j], ...R[i + 1][k], ...R[i + 1][j]); Z.push(fa, fb, fb, fa, fb, fa); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('faza', new THREE.Float32BufferAttribute(Z, 1)); return wygladz(g, 0.9);
}
// agawa: mięsiste, wygięte liście z rowkiem
export function agawa(rand, n = 11, l = 0.6) {
  const P = [], Z = []; for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 * 2.4 + rand() * 0.3, w = i / n, L = l * (0.75 + rand() * 0.35), st = 0.35 + w * 0.75, dx = Math.cos(a), dz = Math.sin(a), sz = 0.055 + 0.02 * rand(), R = [0, 0.35, 0.7, 1].map((t) => { const d = L * t * Math.cos(st) * (1 + 0.15 * t), y = L * (t * Math.sin(st) - 0.18 * t * t * (1 - w)), q = sz * [0.75, 1.1, 0.8, 0.02][Math.round(t * 2.9)]; return [[dx * d - dz * q, y + q * 0.45, dz * d + dx * q], [dx * d, y - q * 0.25, dz * d], [dx * d + dz * q, y + q * 0.45, dz * d - dx * q]]; });
    for (let k = 0; k < 3; k++) for (const s of [0, 1]) { P.push(...R[k][s], ...R[k][s + 1], ...R[k + 1][s + 1], ...R[k][s], ...R[k + 1][s + 1], ...R[k + 1][s]); const e = s ? [-0.6, 0.9, 0.9, -0.6, 0.9, -0.6] : [0.9, -0.6, -0.6, 0.9, -0.6, 0.9]; Z.push(...e); }
  } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('faza', new THREE.Float32BufferAttribute(Z, 1)); return wygladz(g, 0.9);
}

// dzieli trójkąty o krawędziach dłuższych niż max tam, gdzie wStrefie(x, y, z) – sąsiednie trójkąty dzielą wspólną krawędź tak samo, więc bez szczelin
export function podziel(g, max, wStrefie, razy = 4) {
  const N = Object.keys(g.attributes), S = N.map((n) => g.attributes[n].itemSize), o = S.reduce((a, s) => (a.push(a[a.length - 1] + s), a), [0]), w = o[o.length - 1], pi = o[N.indexOf('position')], n = g.attributes.position.count; let V = []; 
  for (let i = 0; i < n; i++) { const v = new Float32Array(w); N.forEach((k, j) => { for (let c = 0; c < S[j]; c++) v[o[j] + c] = g.attributes[k].array[i * S[j] + c]; }); V.push(v); }
  const sr = (a, b) => { const m = new Float32Array(w); for (let i = 0; i < w; i++) m[i] = (a[i] + b[i]) / 2; return m; }, dl = (a, b) => Math.hypot(a[pi] - b[pi], a[pi + 1] - b[pi + 1], a[pi + 2] - b[pi + 2]) > max && wStrefie((a[pi] + b[pi]) / 2, (a[pi + 1] + b[pi + 1]) / 2, (a[pi + 2] + b[pi + 2]) / 2);
  for (let r = 0; r < razy; r++) { const Q = []; let zmiana = false; for (let i = 0; i < V.length; i += 3) { const a = V[i], b = V[i + 1], c = V[i + 2], x = dl(a, b), y = dl(b, c), z = dl(c, a), k = +x + y + z; if (!k) { Q.push(a, b, c); continue; } zmiana = true; const ab = x && sr(a, b), bc = y && sr(b, c), ca = z && sr(c, a);
    if (k === 3) Q.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca); else if (k === 1) { if (x) Q.push(a, ab, c, ab, b, c); else if (y) Q.push(a, b, bc, a, bc, c); else Q.push(a, b, ca, ca, b, c); } else if (!x) Q.push(c, ca, bc, ca, a, b, ca, b, bc); else if (!y) Q.push(a, ab, ca, ab, b, c, ab, c, ca); else Q.push(b, bc, ab, bc, c, a, bc, a, ab); } V = Q; if (!zmiana) break; }
  const G = new THREE.BufferGeometry(); N.forEach((k, j) => { const A = new Float32Array(V.length * S[j]); V.forEach((v, i) => { for (let c = 0; c < S[j]; c++) A[i * S[j] + c] = v[o[j] + c]; }); G.setAttribute(k, new THREE.BufferAttribute(A, S[j])); }); return G;
}
