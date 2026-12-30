// Miękki, malowany styl mapy PORT: zaokrąglone krawędzie, gładkie cieniowanie i jedna wspólna tekstura powierzchni.
//
//  * KitG działa jak Kit z klimaty.js, ale każda bryła zachowuje wygładzone normalne: fazowane krawędzie i walce wyglądają na obłe,
//    a prawdziwe załamania (ponad ~48°) zostają ostre. Fazy są odrobinę jaśniejsze – jak przetarta, malowana krawędź.
//  * Tekstura ma cztery kanały (farba, drewno, beton, tkanina i liście). Kanał wybiera atrybut `typ`, więc cztery powierzchnie
//    kosztują jeden odczyt tekstury i ani jednej dodatkowej siatki.
//  * Kształty: deska, beczka, worek, zapora, opona, kępa trawy, liście.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V3 } from './klimaty.js';

const H2 = Math.PI / 2, KAFEL = 2.2;                                // KAFEL: ile metrów zajmuje jedno powtórzenie tekstury
export const FARBA = 0, DREWNO = 1, BETON = 2, TKANINA = 3;
let typ = FARBA;
export const zTypem = (t, fn) => { const p = typ; typ = t; try { return fn(); } finally { typ = p; } };   // wszystko dodane w fn dostaje ten rodzaj powierzchni

// ---------------- tekstura: cztery odcienie szarości w kanałach RGBA, powtarzalne w obu osiach ----------------
function tekstura() {
  const N = 512, out = new Uint8Array(N * N * 4);
  // szum wartości na siatce px × py, powtarzalny
  const szum = (px, py, seed) => {
    const G = new Float32Array(px * py); let s = seed * 7919 + 17; for (let i = 0; i < G.length; i++) { s = (s * 16807) % 2147483647; G[i] = s / 2147483647; }
    const ix = new Int32Array(N), ix1 = new Int32Array(N), fx = new Float32Array(N); for (let x = 0; x < N; x++) { const q = (x / N) * px, i = Math.floor(q), f = q - i; ix[x] = i % px; ix1[x] = (i + 1) % px; fx[x] = f * f * (3 - 2 * f); }
    return (x, y) => { const q = (y / N) * py, j = Math.floor(q), g = q - j, fy = g * g * (3 - 2 * g), a = (j % py) * px, b = ((j + 1) % py) * px, i = ix[x], k = ix1[x], f = fx[x]; return (G[a + i] * (1 - f) + G[a + k] * f) * (1 - fy) + (G[b + i] * (1 - f) + G[b + k] * f) * fy; };
  };
  const pl = szum(5, 5, 1), pl2 = szum(11, 11, 2), pas = szum(6, 60, 3), ziarno = szum(256, 256, 4), por = szum(64, 64, 5), sl = szum(4, 34, 6), sl2 = szum(9, 128, 7), fala = szum(3, 5, 8), met = szum(14, 200, 9);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, a = pl(x, y), b = pl2(x, y), z = ziarno(x, y), yy = (y + Math.round((fala(x, y) - 0.5) * 60) + N) % N;
    const farba = 0.5 + (a - 0.5) * 0.42 + (b - 0.5) * 0.2 + (pas(x, y) - 0.5) * 0.18 + (met(x, y) > 0.9 ? 0.09 : 0);
    const s1 = sl(x, yy), drewno = 0.52 + (s1 - 0.5) * 0.5 + (sl2(x, yy) - 0.5) * 0.42 + (a - 0.5) * 0.24 - (Math.abs(s1 - 0.42) < 0.018 ? 0.26 : 0);
    const p = por(x, y), beton = 0.52 + (a - 0.5) * 0.4 + (b - 0.5) * 0.26 + (z - 0.5) * 0.16 - (p > 0.88 ? (p - 0.88) * 2.4 : 0);
    const tkan = 0.5 + (a - 0.5) * 0.4 + (b - 0.5) * 0.3 + (((x >> 1) + (y >> 1)) % 2 ? 0.05 : -0.05) + (z - 0.5) * 0.12;
    out[i] = Math.max(0, Math.min(1, farba)) * 255; out[i + 1] = Math.max(0, Math.min(1, drewno)) * 255; out[i + 2] = Math.max(0, Math.min(1, beton)) * 255; out[i + 3] = Math.max(0, Math.min(1, tkan)) * 255;
  }
  const t = new THREE.DataTexture(out, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true;
  return t;
}
let TEX = null, MAT = null, ZIEMIA = null, FARBA_Z = null;
// siła rysunku i szorstkość osobno dla farby, drewna, betonu i tkaniny
function maluj(m, starta = false) {
  m.map = TEX || (TEX = tekstura());
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float typ;\nvarying vec4 vTyp;\nvarying float vTrawa;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTyp = vec4(typ < 0.5, typ > 0.5 && typ < 1.5, typ > 1.5 && typ < 2.5, typ > 2.5);\nvTrawa = step(3.5, typ);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vTyp;\nvarying float vTrawa;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (vTrawa > 0.5) normal = normalize(vNormal);')      // źdźbło świeci tak samo z obu stron
      .replace('#include <map_fragment>', 'vec4 dt = texture2D(map, vMapUv);\n' + (starta ? 'float ub = dt.r * 0.45 + dt.b * 0.55 + (texture2D(map, vMapUv * 3.1).b - 0.5) * 0.5; if (vTyp.w > 0.5 && ub > 0.62) discard;\nfloat rys = dt.b - 0.5;' : 'float rys = dot(dt, vTyp) - 0.5;') + '\ndiffuseColor.rgb *= 1.0 + rys * dot(vTyp, vec4(0.42, 0.95, 0.62, 0.5));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(dot(vTyp, vec4(0.6, 0.8, 0.95, 0.92)) - rys * 0.35, 0.3, 1.0);');
  };
  m.customProgramCacheKey = () => 'port-gladkie2' + starta;
  return m;
}
export const gladkie = () => MAT || (MAT = maluj(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, side: THREE.DoubleSide })));
export const farbaNaZiemi = () => FARBA_Z || (FARBA_Z = maluj(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0 }), true));
export const ziemia = () => ZIEMIA || (ZIEMIA = maluj(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0 })));   // jednostronna: dwustronna rzucałaby cień na samą siebie (prążki)
// liście: kształt z nerwami wycięty z tekstury (alphaTest), dwa trójkąty zgięte wzdłuż nerwu
let LISC = null;
export function lisciaste() {
  if (LISC) return LISC; const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d', { willReadFrequently: true });
  const P = (u, v) => [u * N, (1 - v) * N], ksztalt = () => { x.beginPath(); x.moveTo(...P(0.5, 0.03)); for (const s of [1, -1]) { const L = [[0.17, 0.12, 0.31, 0.16, 0.36, 0.29], [0.45, 0.36, 0.43, 0.5, 0.33, 0.56], [0.27, 0.68, 0.13, 0.8, 0, 0.98]]; if (s > 0) for (const [a, b, c, d, e, f] of L) x.bezierCurveTo(...P(0.5 + a, b), ...P(0.5 + c, d), ...P(0.5 + e, f)); else { x.bezierCurveTo(...P(0.37, 0.8), ...P(0.23, 0.68), ...P(0.17, 0.56)); x.bezierCurveTo(...P(0.07, 0.5), ...P(0.05, 0.36), ...P(0.14, 0.29)); x.bezierCurveTo(...P(0.19, 0.16), ...P(0.33, 0.12), ...P(0.5, 0.03)); } } x.closePath(); };
  // barwa: jaśniejszy środek i nerwy, ciemniejszy brzeg; przezroczystość osobno, żeby krawędź nie łapała obwódki
  const g = x.createRadialGradient(N / 2, N * 0.56, 4, N / 2, N * 0.56, N * 0.5); g.addColorStop(0, '#ffffff'); g.addColorStop(0.75, '#d8d8d8'); g.addColorStop(1, '#a4a4a4'); x.fillStyle = g; x.fillRect(0, 0, N, N);
  x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 3.5; x.beginPath(); x.moveTo(...P(0.5, 0.03)); x.lineTo(...P(0.5, 0.9)); x.stroke(); x.lineWidth = 2; for (const s of [-1, 1]) for (const [v, a] of [[0.16, 0.2], [0.32, 0.24], [0.5, 0.18]]) { x.beginPath(); x.moveTo(...P(0.5, v)); x.quadraticCurveTo(...P(0.5 + s * a * 0.6, v + 0.06), ...P(0.5 + s * a * 1.25, v + 0.17)); x.stroke(); }
  const kol = x.getImageData(0, 0, N, N).data; x.clearRect(0, 0, N, N); x.fillStyle = '#fff'; ksztalt(); x.fill(); const al = x.getImageData(0, 0, N, N).data, d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = (j * N + i) * 4, b = ((N - 1 - j) * N + i) * 4; d[b] = kol[a]; d[b + 1] = kol[a + 1]; d[b + 2] = kol[a + 2]; d[b + 3] = al[a + 3]; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true;
  return (LISC = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, alphaTest: 0.38, roughness: 0.72, metalness: 0, side: THREE.DoubleSide }));
}

// ---------------- normalne: średnia ważona polem ścian, tylko w obrębie kąta `kat` ----------------
export function wygladz(g, kat = 0.84) {
  if (g.index) g = g.toNonIndexed();
  const P = g.attributes.position.array, n = P.length / 9, F = new Float32Array(n * 3), U = new Float32Array(n * 3), out = new Float32Array(n * 9), c = Math.cos(kat), M = new Map(), q = (v) => (Math.round(v * 1000) + 65536) & 131071;
  for (let t = 0; t < n; t++) {
    const i = t * 9, ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1;
    F[t * 3] = x; F[t * 3 + 1] = y; F[t * 3 + 2] = z; U[t * 3] = x / l; U[t * 3 + 1] = y / l; U[t * 3 + 2] = z / l;
    for (let k = 0; k < 3; k++) { const key = (q(P[i + k * 3]) * 131072 + q(P[i + k * 3 + 1])) * 131072 + q(P[i + k * 3 + 2]); let a = M.get(key); if (!a) M.set(key, (a = [])); a.push(t * 3 + k); }
  }
  for (const a of M.values()) for (const v of a) {
    const t = Math.floor(v / 3) * 3; let x = 0, y = 0, z = 0; for (const w of a) { const u = Math.floor(w / 3) * 3; if (U[t] * U[u] + U[t + 1] * U[u + 1] + U[t + 2] * U[u + 2] < c) continue; x += F[u]; y += F[u + 1]; z += F[u + 2]; }
    const l = Math.hypot(x, y, z) || 1; out[v * 3] = x / l; out[v * 3 + 1] = y / l; out[v * 3 + 2] = z / l;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g;
}

const _c = new THREE.Color();
export class KitG {
  constructor(lisc = false) { this.L = { solid: [], glow: [] }; this.lisc = lisc; }   // lisc: siatka liści (każde 6 wierzchołków to nasada, prawy bok, czubek, nasada, czubek, lewy bok)
  add(geo, color, m, kind = 'solid') {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); if (!g.attributes.normal) g = wygladz(g);
    const p = g.attributes.position.array, n = p.length / 3, faza = g.attributes.faza, uv = new Float32Array(n * 2), col = new Float32Array(n * 3), tt = new Float32Array(n).fill(geo.userData.trawa ? 4 : typ);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.morphAttributes = {}; g.clearGroups();
    // współrzędne tekstury z położenia w bryle: słoje i pociągnięcia pędzla biegną wzdłuż dłuższego boku (na farbie: w pionie)
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < lo[k]) lo[k] = p[i]; if (p[i] > hi[k]) hi[k] = p[i]; }
    const roz = hi.map((v, k) => v - lo[k]); if (typ === FARBA) roz[1] += 1e4; const e = m ? m.elements : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ou = (Math.sin(e[12] * 12.9 + e[13] * 7.1 + e[14] * 78.2) * 437.5) % 1, ov = (Math.sin(e[12] * 39.3 + e[13] * 3.7 + e[14] * 11.1) * 951.1) % 1;
    const LU = [0.5, 0, 1, 0.45, 0.5, 1, 0.5, 0, 0.5, 1, 0, 0.45]; if (this.lisc) for (let i = 0; i < n * 2; i++) uv[i] = LU[i % 12];
    else for (let t = 0; t < n; t += 3) {
      const i = t * 3, ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2], x = Math.abs(ay * bz - az * by), y = Math.abs(az * bx - ax * bz), z = Math.abs(ax * by - ay * bx);
      let a = x >= y && x >= z ? 1 : 0, b = z > x && z >= y ? 1 : 2; if (roz[b] > roz[a]) [a, b] = [b, a];
      for (let k = 0; k < 3; k++) { uv[(t + k) * 2] = p[i + k * 3 + a] / KAFEL + ou; uv[(t + k) * 2 + 1] = p[i + k * 3 + b] / KAFEL + ov; }
    }
    _c.set(color); for (let i = 0; i < n; i++) { const f = faza ? 1 + faza.getX(i) * 0.16 : 1; col[i * 3] = Math.min(1, _c.r * f); col[i * 3 + 1] = Math.min(1, _c.g * f); col[i * 3 + 2] = Math.min(1, _c.b * f); }
    if (m) g.applyMatrix4(m);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (kind === 'solid') { g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('typ', new THREE.BufferAttribute(tt, 1)); }
    this.L[kind].push(g); return g;
  }
  geometry(kind) { const l = this.L[kind]; if (!l.length) return null; const g = mergeGeometries(l, false); g.computeBoundingSphere(); return g; }
}

// ---------------- kształty ----------------
const zPunktow = (P, kat, faza) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (faza) g.setAttribute('faza', new THREE.Float32BufferAttribute(faza, 1)); return wygladz(g, kat); };
const czworo = (P, a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
// deska licem do +Z (z = 0): lico i cztery fazy, bez tyłu (10 trójkątów)
export function deska(w, h, b = 0.012) {
  const x = w / 2, y = h / 2, P = [], i = x - b, j = y - b, L = [[-i, -j, 0], [i, -j, 0], [i, j, 0], [-i, j, 0]], O = [[-x, -y, -b], [x, -y, -b], [x, y, -b], [-x, y, -b]], F = [0, 0, 0, 0, 0, 0];
  czworo(P, ...L); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; czworo(P, O[k], O[n], L[n], L[k]); F.push(1, 1, 1, 1, 1, 1); } return zPunktow(P, 0.84, F);
}
// stalowa beczka z wywiniętymi obręczami i wpuszczonym wiekiem; stoi na y = 0
export function beczka(r, h, seg = 16) {
  const s = r * 0.95, o = (y) => [[s, y - 0.045], [r, y - 0.016], [r, y + 0.016], [s, y + 0.045]], pr = [[r * 0.93, 0], [r, 0.02], [r, 0.06], [s, 0.085], ...o(h * 0.35), ...o(h * 0.65), [s, h - 0.085], [r, h - 0.06], [r, h - 0.018], [r * 0.965, h], [r * 0.91, h], [r * 0.89, h - 0.035], [0.001, h - 0.035]];
  const g = new THREE.LatheGeometry(pr.map(([x, y]) => new THREE.Vector2(x, y)), seg).toNonIndexed(); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return wygladz(g, 0.8);
}
// wypchany worek: grubszy w środku, ściągnięte szwy i rogi
export function worek(w, h, d, rand, nx = 7, nz = 6) {
  const g = new THREE.BoxGeometry(2, 2, 2, nx, 2, nz), p = g.attributes.position, a = rand() * 6, b = rand() * 6;
  for (let i = 0; i < p.count; i++) {
    const x = Math.sin(p.getX(i) * H2), y = p.getY(i), z = Math.sin(p.getZ(i) * H2), e = Math.sqrt(Math.max(0, (1 - x ** 4) * (1 - z ** 4))), t = 0.2 + 0.8 * e, brzuch = Math.abs(y) < 0.1 ? 1 : 0.965, fa = 1 + 0.05 * Math.sin(x * 4 + a) * Math.cos(z * 3 + b);
    p.setXYZ(i, (x * brzuch * (1 - 0.07 * z * z) * w) / 2, (y * t * fa * h) / 2, (z * brzuch * (1 - 0.07 * x * x) * d) / 2);
  }
  const q = g.toNonIndexed(); q.deleteAttribute('normal'); q.deleteAttribute('uv'); return wygladz(q, 1.5);
}
// betonowa zapora drogowa (profil New Jersey) wzdłuż osi X; stoi na y = 0
export function zapora(w, h, d, b = 0.035) {
  const pol = [[d / 2, 0], [d / 2, h * 0.2], [d * 0.225, h * 0.48], [d * 0.205, h - b], [d * 0.205 - b, h]], PR = [...pol, ...[...pol].reverse().map(([z, y]) => [-z, y])], P = [];
  const R = (x, k) => PR.map(([z, y]) => [x, k ? Math.min(y, h - b) : y, z - Math.sign(z) * (k ? b : 0)]), Q = [R(-w / 2, 1), R(-w / 2 + b, 0), R(w / 2 - b, 0), R(w / 2, 1)], n = PR.length;
  for (let i = 0; i < 3; i++) for (let k = 0; k + 1 < n; k++) czworo(P, Q[i][k], Q[i + 1][k], Q[i + 1][k + 1], Q[i][k + 1]);
  for (let k = 1; k + 1 < n; k++) { P.push(...Q[0][0], ...Q[0][k], ...Q[0][k + 1]); P.push(...Q[3][0], ...Q[3][k + 1], ...Q[3][k]); } return zPunktow(P, 0.95);
}
// koło auta wokół osi Y: zaokrąglony bieżnik, bok i wgłębiona felga (od razu dwie części)
export function kolo2(r, sz, seg = 18) {
  const h = sz / 2, L = (pr) => { const g = new THREE.LatheGeometry(pr.map(([x, y]) => new THREE.Vector2(x, y)), seg).toNonIndexed(); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return wygladz(g, 0.8); };
  return { guma: L([[r * 0.56, -h * 0.9], [r * 0.82, -h], [r * 0.96, -h * 0.72], [r, -h * 0.35], [r, h * 0.35], [r * 0.96, h * 0.72], [r * 0.82, h], [r * 0.56, h * 0.9]]), felga: L([[0.001, -h * 0.8], [r * 0.2, -h * 0.82], [r * 0.24, -h * 0.55], [r * 0.46, -h * 0.5], [r * 0.58, -h * 0.92], [r * 0.58, h * 0.92], [r * 0.46, h * 0.5], [r * 0.24, h * 0.55], [r * 0.2, h * 0.82], [0.001, h * 0.8]]) };
}
// kępa trawy: wygięte, zwężające się źdźbła z jednej nasady. Normalne patrzą w górę jak grunt, więc kępa nie ma czarnych, oderwanych od ziemi ścianek.
// wolne(x, z): czy w tym miejscu (współrzędne kępy) może rosnąć źdźbło – patrz wolneOd
export function trawa(rand, n = 10, roz = 0.3, wolne = null) {
  const P = [], N = []; for (let i = 0; i < n; i++) {
    const a = rand() * 6.28, r = Math.sqrt(rand()) * roz * 0.62, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.13 + rand() * 0.24, k = a + (rand() - 0.5) * 1.6, dx = Math.cos(k), dz = Math.sin(k), w = 0.013 + rand() * 0.012, g = h * (0.25 + rand() * 0.55); if (wolne && !wolne(x, z)) continue;
    const R = [0, 0.45, 0.8].map((t) => { const q = w * (1 - t * 0.55), cx = x + dx * g * t * t, cz = z + dz * g * t * t, y = h * t * (1 - 0.18 * t) - (t ? 0 : 0.03); return [[cx - dz * q, y, cz + dx * q], [cx + dz * q, y, cz - dx * q]]; });
    czworo(P, R[0][0], R[0][1], R[1][1], R[1][0]); czworo(P, R[1][0], R[1][1], R[2][1], R[2][0]); P.push(...R[2][0], ...R[2][1], x + dx * g, h * 0.86, z + dz * g); const l = Math.hypot(0.3, 1); for (let e = 0; e < 15; e++) N.push((dx * 0.3) / l, 1 / l, (dz * 0.3) / l);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.userData.trawa = true; return g;
}
// test miejsca na trawę w punkcie (x, y, z) strony mapy: nic nie wyrasta z brył kolizji ani z płyt P = [[x, z, promień], …]; s: skala kępy; podpora: źdźbło musi mieć pod sobą wierzch bryły (nie wisi za krawędzią)
export function wolneOd(bryly, x, y, z, P = [], s = 1, podpora = false) {
  const pod = podpora && bryly.filter((b) => Math.abs(b[4] - y) < 0.06);
  const L = bryly.filter((b) => b[1] < y + 0.1 && b[4] > y + 0.05 && x > b[0] - 0.8 && x < b[3] + 0.8 && z > b[2] - 0.8 && z < b[5] + 0.8), Q = P.filter((p) => Math.hypot(p[0] - x, p[1] - z) < p[2] + 0.8); if (!L.length && !Q.length && !pod) return null;
  return (u, v) => { const p = x + u * s, q = z + v * s; return (!pod || pod.some((b) => p > b[0] + 0.07 && p < b[3] - 0.07 && q > b[2] + 0.07 && q < b[5] - 0.07)) && !L.some((b) => p > b[0] && p < b[3] && q > b[2] && q < b[5]) && !Q.some((b) => Math.hypot(p - b[0], q - b[1]) < b[2]); };
}
// krzak: n liści na półkuli o promieniu r, zgiętych wzdłuż nerwu (2 trójkąty na liść), normalne jak na kuli – światło układa się miękko
export function liscie(rand, r, n = 14, l = 0.17) {
  const P = [], N = [], V = V3(), Q = new THREE.Quaternion(), Z = V3(0, 0, 1), O = V3();
  for (let i = 0; i < n; i++) {
    const a = rand() * 6.28, y = -0.15 + rand() * 1.1, s = Math.sqrt(Math.max(0.05, 1 - Math.min(1, y) ** 2)), k = l * (0.75 + rand() * 0.6), sk = rand() * 6.28; O.set(Math.cos(a) * s, y * 0.8, Math.sin(a) * s).normalize(); Q.setFromUnitVectors(Z, V.set(O.x + (rand() - 0.5) * 0.9, O.y + 0.25 + (rand() - 0.5) * 0.7, O.z + (rand() - 0.5) * 0.9).normalize());
    const cs = Math.cos(sk), sn = Math.sin(sk), pt = (p, q, w) => { V.set((p * cs - q * sn) * k, (p * sn + q * cs) * k, w * k).applyQuaternion(Q); return [O.x * r * 0.82 + V.x, O.y * r * 0.82 + V.y, O.z * r * 0.82 + V.z]; };
    const A = pt(0, -0.5, 0), B = pt(0.62, 0.05, 0.2), C = pt(0, 0.8, -0.06), D = pt(-0.62, 0.05, 0.2); P.push(...A, ...B, ...C, ...A, ...C, ...D);
    for (let q = 0; q < 6; q++) N.push(O.x, O.y, O.z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
// korona drzewa: gładka, pofalowana kula
export function korona(r, rand, detal = 2) { const g = new THREE.IcosahedronGeometry(r, detal), p = g.attributes.position, a = rand() * 6, b = rand() * 6; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + 0.1 * Math.sin(x * 4.2 + a) * Math.cos(z * 3.7 + b) + 0.07 * Math.sin(y * 6 + a * 2 + x * 3); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.deleteAttribute('normal'); g.deleteAttribute('uv'); return wygladz(g, 1.2); }
