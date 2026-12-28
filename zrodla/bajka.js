// Kształty bajkowej wioski (mapa WIOSKA): obłe głazy z mchem, dachy z gontów, kalenice, belki po krzywej, drzewa, świerki, kwiaty.
// Wszystko w miękkim low poly jak w „Porcie” i „Kanionie” (gladkie.js). Kształty niosą własne barwy w atrybucie `barwa`
// (liniowe RGB, mnożone przez kolor podany w add), więc jeden dach z setek gontów w różnych odcieniach to nadal jedna siatka.
import * as THREE from 'three';
import { KitG, wygladz, gladkie } from './gladkie.js';
import { V3 } from './klimaty.js';

const PI = Math.PI, _c = new THREE.Color(), _d = new THREE.Color();
export const lin = (c) => { _c.set(c); return [_c.r, _c.g, _c.b]; };                                     // barwa w przestrzeni liniowej (jak w wierzchołkach)
export const lin2 = (a, b, t) => { _c.set(a).lerp(_d.set(b), t); return [_c.r, _c.g, _c.b]; };
const gl = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const zP = (P, N, B) => {
  if (N) for (let i = 0; i < P.length; i += 9) {                               // nawijanie trójkątów zgodne z normalną (materiał jest dwustronny i odwraca światło na odwrocie)
    const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2]; if ((ay * bz - az * by) * N[i] + (az * bx - ax * bz) * N[i + 1] + (ax * by - ay * bx) * N[i + 2] >= 0) continue;
    for (const A of B ? [P, N, B] : [P, N]) for (let k = 0; k < 3; k++) { const t = A[i + 3 + k]; A[i + 3 + k] = A[i + 6 + k]; A[i + 6 + k] = t; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (B) g.setAttribute('barwa', new THREE.Float32BufferAttribute(B, 3)); return g;
};

// zestaw siatek, który rozumie atrybut `barwa`
export class KitB extends KitG {
  add(geo, color, m, kind = 'solid') {
    const b = geo.attributes.barwa, g = super.add(geo, color, m, kind); if (!b) return g;
    const c = g.attributes.color.array, a = b.array; if (a.length === c.length) for (let i = 0; i < c.length; i++) c[i] = Math.min(1.6, c[i] * a[i]); return g;
  }
}

// ---------------- głazy i kamienie ----------------
// obły głaz mieszczący się w pudełku w × h × d (stoi na y = 0, trochę wpuszczony w ziemię); e: im więcej, tym bardziej pudełkowaty,
// ciecia: ile miękko ściętych boków, garb: siła nierówności. Wierzch zostaje prawie płaski na wysokości h, bo się na nim staje.
export function otoczak(w, h, d, rand, { det = 4, e = 3.6, zapad = 0.22, ciecia = 6, garb = 0.05, tyl = true, plaski = 0 } = {}) {
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position.array, H = h * (1 + zapad), cy = h - H / 2, a = rand() * 6, b = rand() * 6, C = [];
  for (let i = 0; i < ciecia; i++) { const f = rand() * 6.283, y = -0.25 + rand() * 0.95, s = Math.sqrt(1 - y * y), n = [Math.cos(f) * s, y, Math.sin(f) * s]; C.push([...n, (Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2])) * (0.64 + rand() * 0.14)]); }
  const Q = []; for (let i = 0; i < p.length; i += 3) {
    let x = p[i], y = p[i + 1], z = p[i + 2]; const s = (Math.abs(x) ** e + Math.abs(y) ** e + Math.abs(z) ** e) ** (-1 / e); x *= s; y *= s; z *= s;
    for (const [n, m, k, o] of C) { const t = x * n + y * m + z * k - o; if (t > 0) { const q = t * 0.86; x -= n * q; y -= m * q; z -= k * q; } }
    const f = 1 - garb * (0.5 + 0.28 * Math.sin(x * 3.3 + a) * Math.cos(z * 2.9 + b) + 0.22 * Math.sin(y * 4.4 + x * 2.2 + b)); if (plaski) y = y > plaski ? plaski + (y - plaski) * 0.4 : y;
    Q.push((x * f * w) / 2, (y * f * H) / 2 + cy, (z * f * d) / 2);
  }
  const P = []; for (let i = 0; i < Q.length; i += 9) if (!(Q[i + 1] < -0.02 && Q[i + 4] < -0.02 && Q[i + 7] < -0.02) && (tyl || !(Q[i + 2] < -d * 0.2 && Q[i + 5] < -d * 0.2 && Q[i + 8] < -d * 0.2))) for (let k = 0; k < 9; k++) P.push(Q[i + k]);
  return wygladz(zP(P), 1.1);
}
// barwa głazu: ciemniejszy dół, jasne grzbiety, mech na wierzchu i smugi wilgoci; zwraca tę samą bryłę
export function barwaGlazu(g, kol, mech, rand, ile = 0.75) {
  const p = g.attributes.position, n = g.attributes.normal, B = new Float32Array(p.count * 3), k = lin(kol), m = lin(mech), a = rand() * 6, b = rand() * 6; let y1 = 0; for (let i = 0; i < p.count; i++) y1 = Math.max(y1, p.getY(i));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = n.getY(i), q = Math.max(0, y / y1), f = 0.7 + 0.24 * q + 0.16 * Math.max(0, ny) + 0.07 * Math.sin(x * 2.1 + z * 1.7 + y * 2.6 + a), sz = 0.5 * Math.sin(x * 2.7 + a) * Math.cos(z * 2.3 + b) + 0.35 * Math.sin(x * 5.3 + z * 4.1 + b), t = ile * gl(0.42, 0.86, ny + sz * 0.42) * gl(0.25, 0.6, q), u = ile * 0.45 * gl(0.3, 0, q) * gl(0, 0.6, sz + 0.35);
    const w = Math.max(t, u), r = 0.9 + 0.2 * Math.max(0, ny) + sz * 0.1; for (let c = 0; c < 3; c++) B[i * 3 + c] = k[c] * f * (1 - w) + m[c] * r * w;
  }
  g.setAttribute('barwa', new THREE.BufferAttribute(B, 3)); return g;
}
// kamień w murze: wypukła „poduszka” w × h × d licem do +Z (bez tyłu, 18 trójkątów), środek w (0, 0)
export function kamien(w, h, d, rand) {
  const A = [-1, -0.62, 0.62, 1], j = () => 1 - rand() * 0.16, V = A.map((a, i) => A.map((b, k) => { const br = i % 3 === 0 || k % 3 === 0, r = i % 3 === 0 && k % 3 === 0 ? 0.8 : 1; return [(a * r * j() * w) / 2, (b * r * j() * h) / 2, br ? -d * (r < 1 ? 0.62 : 0.4) : d * (0.3 + rand() * 0.2)]; })), P = [];
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { const p = V[i][k], q = V[i + 1][k], r = V[i + 1][k + 1], t = V[i][k + 1]; P.push(...p, ...q, ...r, ...p, ...r, ...t); } return wygladz(zP(P), 1.4);
}
// belka muru pruskiego przy ścianie: lico, fazy i boki, bez tyłu (18 trójkątów); g: grubość, lico na z = g
export function belkaS(w, h, g, b = 0.016) {
  const R = (x, y, z) => [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]], L = [R(w / 2 - b, h / 2 - b, g), R(w / 2, h / 2, g - b), R(w / 2, h / 2, 0)], P = [], F = []; P.push(...L[0][0], ...L[0][1], ...L[0][2], ...L[0][0], ...L[0][2], ...L[0][3]); for (let i = 0; i < 6; i++) F.push(0);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; P.push(...L[r + 1][k], ...L[r + 1][n], ...L[r][n], ...L[r + 1][k], ...L[r][n], ...L[r][k]); for (let i = 0; i < 6; i++) F.push(r ? 0 : 1); } const q = zP(P); q.setAttribute('faza', new THREE.Float32BufferAttribute(F, 1)); return wygladz(q, 0.7);
}

// ---------------- miękka, malowana powierzchnia ----------------
// ta sama tekstura co w Porcie (cztery kanały), ale próbkowana z rozmyciem i w większej skali: zamiast słojów i ziarna zostają łagodne
// pociągnięcia pędzla. Do tego delikatne, ciepłe światło na krawędziach bryły (jak odbite od nieba), które zdejmuje twardy kontur.
let MIEK = null;
export function miekkie() {
  if (MIEK) return MIEK; MIEK = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, side: THREE.DoubleSide, map: gladkie().map });
  MIEK.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float typ;\nvarying vec4 vTyp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTyp = vec4(typ < 0.5, typ > 0.5 && typ < 1.5, typ > 1.5 && typ < 2.5, typ > 2.5);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vTyp;')
      .replace('#include <map_fragment>', `vec4 d1 = texture2D(map, vMapUv * 0.55, 2.0), d2 = texture2D(map, vMapUv * 0.21 + 0.37, 1.5); float rys = dot(d1, vTyp) * 0.55 + d2.r * 0.45 - 0.5;
        diffuseColor.rgb *= 1.0 + rys * dot(vTyp, vec4(0.42, 0.62, 0.46, 0.4)); diffuseColor.rgb *= mix(vec3(0.985, 0.97, 1.03), vec3(1.025, 1.01, 0.965), smoothstep(-0.12, 0.12, d2.b - 0.5));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(dot(vTyp, vec4(0.72, 0.86, 0.95, 0.95)), 0.3, 1.0);').replace('#include <opaque_fragment>', KRAWEDZ + '\n#include <opaque_fragment>');
  }; MIEK.customProgramCacheKey = () => 'wioska-miekkie'; return MIEK;
}
const KRAWEDZ = '{ float kr = 1.0 - saturate(abs(dot(normal, normalize(vViewPosition)))); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.88, 0.74) * kr * kr * kr * 0.34; }';

// ---------------- gonty ----------------
// powierzchnia dachu: pow(u, s) → [x, y, z, nx, ny, nz]; u wzdłuż kalenicy, s w dół połaci od 0 do dl (metry)
// szer(s) → [ile gontów w rzędzie, u początku, u końca]; paleta: barwy gontów, mech: barwa zielonego nalotu przy okapie
export function gonty({ pow, dl, rzedow, szer, rand, paleta, mech = '#7f8f45', gr = 0.05, proste = false, nalot = 0.12 }) {
  const P = [], N = [], B = [], pal = paleta.map(lin), me = lin(mech), r = dl / rzedow, pt = (u, s, h, i) => { const q = pow(u, s); P.push(q[0] + q[3] * h, q[1] + q[4] * h, q[2] + q[5] * h); return q; };
  const faza = rand() * 6;
  for (let j = 0; j < rzedow; j++) {
    const s0 = Math.max(0, j * r - 0.05), [n, a, b] = szer((j + 0.6) * r), d = (b - a) / n, prz = (j % 2) * 0.5; let k0 = 0;
    const L = [a]; for (let i = 1; i <= n + (prz ? 1 : 0); i++) { const u = a + (i - prz) * d; L.push(i === n + (prz ? 1 : 0) ? b : u + (rand() - 0.5) * d * 0.26); }
    for (let i = 0; i + 1 < L.length; i++) {
      const ul = L[i] + 0.008, ur = L[i + 1] - 0.008, w = ur - ul; if (w < 0.03) continue; const s1 = Math.min(dl + 0.04, (j + 1) * r + (rand() - 0.5) * r * 0.16), h = gr * (0.75 + rand() * 0.6), h2 = gr * (0.75 + rand() * 0.6), c = proste ? 0 : Math.min(w * 0.3, r * 0.3), um = (ul + ur) / 2;
      const kol = pal[Math.floor(rand() * pal.length)], jas = 0.94 + rand() * 0.12, zi = nalot * gl(0.25, 1, Math.sin(um * 0.9 + faza) * 0.5 + 0.5) * gl(0.2, 1, s1 / dl) * (0.4 + rand() * 1.4), K = [0, 1, 2].map((q) => kol[q] * jas * (1 - zi) + me[q] * zi), q0 = pow(um, (s0 + s1) / 2), q1 = pow(um, s1), q2 = pow(um, s1 - 0.1), L1 = Math.hypot(q1[0] - q2[0], q1[1] - q2[1], q1[2] - q2[2]) || 1, D = [(q1[0] - q2[0]) / L1, (q1[1] - q2[1]) / L1, (q1[2] - q2[2]) / L1], tn = 0.1 + (rand() - 0.5) * 0.05, bx = (rand() - 0.5) * 0.05;
      let nx = q0[3] - D[0] * tn, ny = q0[4] - D[1] * tn, nz = q0[5] - D[2] * tn; const T = pow(ur, s1), U = pow(ul, s1), tl = Math.hypot(T[0] - U[0], T[1] - U[1], T[2] - U[2]) || 1; nx += ((T[0] - U[0]) / tl) * bx; ny += ((T[1] - U[1]) / tl) * bx; nz += ((T[2] - U[2]) / tl) * bx; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const wierz = c ? [[ul, s0, 0.006], [ul, s1 - c, h * 0.8], [ul + c, s1, h], [ur - c, s1, h2], [ur, s1 - c, h2 * 0.8], [ur, s0, 0.006]] : [[ul, s0, 0.006], [ul, s1, h], [ur, s1, h2], [ur, s0, 0.006]], m = wierz.length;
      for (let i2 = 1; i2 + 1 < m; i2++) for (const q of [0, i2, i2 + 1]) { pt(...wierz[q]); N.push(nx, ny, nz); const f = q === 0 || q === m - 1 ? 0.84 : 1.05; B.push(K[0] * f, K[1] * f, K[2] * f); }
      for (let i2 = c ? 2 : 1; i2 + 2 < m - (c ? 1 : 0); i2++) { const x = wierz[i2], y = wierz[i2 + 1]; for (const [q, hh, f] of [[x, 1, 1.02], [x, 0, 0.68], [y, 0, 0.68], [x, 1, 1.02], [y, 0, 0.68], [y, 1, 1.02]]) { pt(q[0], q[1], hh ? q[2] : -0.01); N.push(D[0] * 0.8 + nx * 0.5, D[1] * 0.8 + ny * 0.5, D[2] * 0.8 + nz * 0.5); B.push(K[0] * f, K[1] * f, K[2] * f); } }
    }
  }
  return zP(P, N, B);
}
// płyta pod gontami (grubość gr w dół od połaci) z siatki nu × ns: zatrzymuje kule i zamyka dach od spodu
export function podklad(pow, u0, u1, dl, gr, nu = 6, ns = 5, odU = 0) {
  const G = (h) => Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: ns + 1 }, (_, j) => { const q = pow(u0 + ((u1 - u0) * i) / nu, odU + ((dl - odU) * j) / ns); return [q[0] + q[3] * h, q[1] + q[4] * h, q[2] + q[5] * h]; })), A = G(0), D = G(-gr), P = [], q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < nu; i++) for (let j = 0; j < ns; j++) { q(A[i][j], A[i][j + 1], A[i + 1][j + 1], A[i + 1][j]); q(D[i][j], D[i + 1][j], D[i + 1][j + 1], D[i][j + 1]); }
  for (let j = 0; j < ns; j++) { q(A[0][j], D[0][j], D[0][j + 1], A[0][j + 1]); q(A[nu][j], A[nu][j + 1], D[nu][j + 1], D[nu][j]); } for (let i = 0; i < nu; i++) q(A[i][ns], D[i][ns], D[i + 1][ns], A[i + 1][ns]);
  return wygladz(zP(P), 0.7);
}
// belka o przekroju w × h prowadzona po punktach (wiatrownica, płoza, poręcz łukowa); gora: kierunek „w górę” przekroju
export function belkaK(pts, w, h, gora = V3(0, 1, 0), b = 0.18) {
  const P = [], R = pts.map((p, i) => { const t = V3().subVectors(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(), s = V3().crossVectors(t, gora).normalize(), g = V3().crossVectors(s, t), x = w / 2, y = h / 2, c = Math.min(w, h) * b; return [[-x, -y + c], [-x + c, -y], [x - c, -y], [x, -y + c], [x, y - c], [x - c, y], [-x + c, y], [-x, y - c]].map(([u, v]) => { const q = p.clone().addScaledVector(s, u).addScaledVector(g, v); return [q.x, q.y, q.z]; }); });
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < 8; j++) { const k = (j + 1) % 8; P.push(...R[i][j], ...R[i][k], ...R[i + 1][k], ...R[i][j], ...R[i + 1][k], ...R[i + 1][j]); }
  for (let j = 1; j + 1 < 8; j++) { P.push(...R[0][0], ...R[0][j + 1], ...R[0][j]); const e = R[R.length - 1]; P.push(...e[0], ...e[j], ...e[j + 1]); }
  return wygladz(zP(P), 0.7);
}
// gąsiory: obłe dachówki na kalenicy wzdłuż punktów
export function kalenica(pts, r, paleta, rand, dl = 0.42) {
  const P = [], N = [], B = [], pal = paleta.map(lin), cu = new THREE.CatmullRomCurve3(pts), L = cu.getLength(), n = Math.max(2, Math.round(L / dl)), S = 6;
  for (let i = 0; i < n; i++) {
    const a = cu.getPointAt(i / n), b = cu.getPointAt(Math.min(1, (i + 1.12) / n)), t = V3().subVectors(b, a).normalize(), s = V3().crossVectors(t, V3(0, 1, 0)).normalize(), g = V3().crossVectors(s, t), k = pal[Math.floor(rand() * pal.length)], f = 0.88 + rand() * 0.26, ring = (c, q) => Array.from({ length: S + 1 }, (_, j) => { const w = (j / S) * PI, x = Math.cos(w), y = Math.sin(w); return { p: [c.x + (s.x * x + g.x * y) * q, c.y + (s.y * x + g.y * y) * q - r * 0.25, c.z + (s.z * x + g.z * y) * q], n: [s.x * x + g.x * y, s.y * x + g.y * y, s.z * x + g.z * y] }; }), A = ring(a, r * 0.9), C = ring(b, r * 1.08), D = ring(b, r * 0.86);
    const q = (u, v, w, z, nn, ff) => { for (const o of [u, v, w, u, w, z]) { P.push(...o.p); N.push(...(nn || o.n)); B.push(k[0] * ff, k[1] * ff, k[2] * ff); } };
    for (let j = 0; j < S; j++) { q(A[j], C[j], C[j + 1], A[j + 1], null, f); q(C[j], D[j], D[j + 1], C[j + 1], [t.x, t.y, t.z], f * 0.6); }
  } return zP(P, N, B);
}

// ---------------- drzewa ----------------
// pień albo gałąź: rura o zmiennym promieniu po punktach, z żebrami kory u dołu
export function pienG(pts, R, seg = 9, zebra = 0) {
  const cu = new THREE.CatmullRomCurve3(pts), n = (pts.length - 1) * 3, F = cu.computeFrenetFrames(n), Q = [], P = [];
  for (let i = 0; i <= n; i++) { const t = i / n, c = cu.getPointAt(t), k = t * (R.length - 1), a = Math.floor(Math.min(k, R.length - 1.001)), r = R[a] + (R[a + 1] - R[a]) * (k - a); Q.push(Array.from({ length: seg }, (_, j) => { const w = (j / seg) * 6.28318, q = r * (1 + zebra * Math.max(0, 1 - t * 1.6) * Math.cos(w * 5 + 0.6)); return [c.x + (F.normals[i].x * Math.cos(w) + F.binormals[i].x * Math.sin(w)) * q, c.y + (F.normals[i].y * Math.cos(w) + F.binormals[i].y * Math.sin(w)) * q, c.z + (F.normals[i].z * Math.cos(w) + F.binormals[i].z * Math.sin(w)) * q]; })); }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; P.push(...Q[i][j], ...Q[i][k], ...Q[i + 1][k], ...Q[i][j], ...Q[i + 1][k], ...Q[i + 1][j]); }
  return wygladz(zP(P), 1.1);
}
// kłąb liści: pofalowana kula, na dole ciemna, na wierzchu słoneczna; jasno/ciemno: barwy krańcowe
export function klab(r, rand, det, ciemno, jasno, sp = 0.86) {
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position.array, a = rand() * 6, b = rand() * 6, P = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], k = r * (1 + 0.09 * Math.sin(x * 4.6 + a) * Math.cos(z * 4.1 + b) + 0.07 * Math.sin(y * 5.6 + a * 2 + x * 3.1) + 0.05 * Math.sin(z * 8.3 + x * 6.1 + b)); P[i] = x * k; P[i + 1] = y * k * sp; P[i + 2] = z * k; }
  const q = wygladz(zP(P), 1.2), n = q.attributes.normal, B = new Float32Array(P.length), c = lin(ciemno), j = lin(jasno); for (let i = 0; i < n.count; i++) { const t = gl(-0.7, 0.95, n.getY(i) * 0.8 + n.getX(i) * -0.28 + (P[i * 3 + 1] / r) * 0.25); for (let k = 0; k < 3; k++) B[i * 3 + k] = c[k] + (j[k] - c[k]) * t; } q.setAttribute('barwa', new THREE.BufferAttribute(B, 3)); return q;
}
// kępki liści: kwadratowe kartki z pękiem liści (tekstura pekLisci) na elipsoidzie R = [rx, ry, rz]; normalne jak na kuli, więc światło
// układa się miękko, a korona ma postrzępiony, liściasty brzeg. e > 2: bryła bardziej pudełkowata (żywopłot); kwiaty: druga połowa tekstury
export function kepki(rand, R, n, s, ciemno, jasno, { e = 2, kwiat = null, odY = -0.75, wys = 0.93 } = {}) {
  const P = [], N = [], B = [], U = [], c = lin(ciemno), j = lin(jasno), K = kwiat && kwiat.map(lin), O = V3(), V = V3(), Q = new THREE.Quaternion(), Z = V3(0, 0, 1);
  for (let i = 0; i < n; i++) {
    const y = odY + (1 - odY) * ((i + rand()) / n), a = i * 2.39996 + rand() * 0.9, q = Math.sqrt(Math.max(0, 1 - y * y)); O.set(Math.cos(a) * q, y, Math.sin(a) * q); const w = K ? 1.03 : wys + rand() * 0.1, o = K ? 0.5 : e > 2 ? 0.75 : 1.1; let C = [O.x * R[0] * w, O.y * R[1] * w, O.z * R[2] * w];
    if (e > 2) {                                                               // pudełko: boki i wierzch losowane według pola, normalna zaokrąglona przy krawędziach
      const S = [R[1] * R[2], R[1] * R[2], R[0] * R[1], R[0] * R[1], R[0] * R[2]], sum = S.reduce((p, v) => p + v, 0); let t = ((i + rand()) / n) * sum, k = 0; while (k < 4 && t > S[k]) t -= S[k++]; const u = ((i * 0.75488 + 0.31) % 1) * 2 - 1, v = ((i * 0.56984 + 0.17) % 1) * 2 - 1, p = k < 2 ? [k ? 1 : -1, v, u] : k < 4 ? [u, v, k === 3 ? 1 : -1] : [u, 1, v]; C = [p[0] * R[0] * w, p[1] * R[1] * w, p[2] * R[2] * w]; O.set(p[0] ** 5, Math.max(-0.4, p[1] ** 5), p[2] ** 5).normalize();
    }
    Q.setFromUnitVectors(Z, V.set(O.x + (rand() - 0.5) * o, O.y + (rand() - 0.5) * o + (K ? 0.2 : 0.1), O.z + (rand() - 0.5) * o).normalize()); const k = s * (0.75 + rand() * 0.55), r = rand() * 6.283, cs = Math.cos(r) * k, sn = Math.sin(r) * k, pt = (x, z) => { V.set(x * cs - z * sn, x * sn + z * cs, 0).applyQuaternion(Q); return [C[0] + V.x, C[1] + V.y, C[2] + V.z]; };
    const A = [pt(-0.5, -0.5), pt(0.5, -0.5), pt(0.5, 0.5), pt(-0.5, 0.5)], u0 = K ? 0.5 : 0, W = [[u0, 0], [u0 + 0.5, 0], [u0 + 0.5, 1], [u0, 1]], t = gl(-0.75, 0.95, O.y * 0.82 - O.x * 0.28) * 0.95 + rand() * 0.07, kol = K ? K[Math.floor(rand() * K.length)] : [0, 1, 2].map((m) => c[m] + (j[m] - c[m]) * t);
    for (const m of [0, 1, 2, 0, 2, 3]) { P.push(...A[m]); U.push(...W[m]); N.push(O.x, O.y * 0.85 + 0.15, O.z); B.push(...kol); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(B, 3)); return g;
}
let PEK = null;
// materiał kępek: lewa połowa tekstury to pęk liści, prawa – pojedynczy kwiat; normalna nie odwraca się na odwrocie kartki
export function pekLisci() {
  if (PEK) return PEK; const N = 256, r = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(4711), mk = () => { const c = document.createElement('canvas'); c.width = N * 2; c.height = N; return c.getContext('2d', { willReadFrequently: true }); }, A = mk(), C = mk(); C.fillStyle = '#d2d2d2'; C.fillRect(0, 0, N, N); C.fillStyle = '#ffffff'; C.fillRect(N, 0, N, N);
  const lisc = (x, y, d, w, k, jas) => { for (const [g, al] of [[A, 1], [C, 0]]) { g.save(); g.translate(x, y); g.rotate(k); g.beginPath(); g.moveTo(0, -d * 0.5); g.bezierCurveTo(w * 0.72, -d * 0.3, w * 0.62, d * 0.22, 0, d * 0.5); g.bezierCurveTo(-w * 0.62, d * 0.22, -w * 0.72, -d * 0.3, 0, -d * 0.5); g.fillStyle = al ? '#fff' : `rgb(${jas},${jas},${jas})`; g.fill(); if (!al) { const q = Math.max(0, jas - 14); g.fillStyle = `rgba(${q},${q},${q},.5)`; g.beginPath(); g.moveTo(0, -d * 0.5); g.bezierCurveTo(w * 0.72, -d * 0.3, w * 0.62, d * 0.22, 0, d * 0.5); g.closePath(); g.fill(); g.strokeStyle = `rgba(255,255,255,.12)`; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -d * 0.42); g.lineTo(0, d * 0.4); g.stroke(); } g.restore(); } };
  for (let i = 0; i < 30; i++) { const t = i / 30, a = i * 2.39996 + r() * 0.5, q = N * 0.4 * Math.sqrt(1 - t) * (0.86 + r() * 0.2), d = N * (0.27 + r() * 0.07); lisc(N / 2 + Math.cos(a) * q, N / 2 + Math.sin(a) * q, d, d * 0.86, a + Math.PI / 2 + (r() - 0.5) * 1.2, 208 + t * 34 + r() * 12); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; for (const [g, al] of [[A, 1], [C, 0]]) { g.save(); g.translate(N * 1.5, N / 2); g.rotate(a); g.beginPath(); g.ellipse(N * 0.24, 0, N * 0.2, N * 0.135, 0, 0, 6.3); if (al) g.fillStyle = '#fff'; else { const q = g.createRadialGradient(0, 0, 8, 0, 0, N * 0.44); q.addColorStop(0, '#b9b9b9'); q.addColorStop(0.55, '#ececec'); q.addColorStop(1, '#ffffff'); g.fillStyle = q; } g.fill(); if (!al) { g.strokeStyle = 'rgba(120,120,120,.35)'; g.lineWidth = 3; g.stroke(); } g.restore(); } } C.fillStyle = '#ffe07a'; C.beginPath(); C.arc(N * 1.5, N / 2, N * 0.09, 0, 6.3); C.fill();
  const a = A.getImageData(0, 0, N * 2, N).data, c = C.getImageData(0, 0, N * 2, N).data, d = new Uint8Array(N * N * 8); for (let y = 0; y < N; y++) for (let x = 0; x < N * 2; x++) { const i = (y * N * 2 + x) * 4, k = ((N - 1 - y) * N * 2 + x) * 4; d[k] = c[i]; d[k + 1] = c[i + 1]; d[k + 2] = c[i + 2]; d[k + 3] = a[i + 3]; }
  const t = new THREE.DataTexture(d, N * 2, N, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true;
  PEK = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, alphaTest: 0.4, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }); PEK.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', KRAWEDZ + '\n#include <opaque_fragment>').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.0;').replace('#include <alphatest_fragment>', 'vec3 gn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); if (abs(dot(gn, normalize(vViewPosition))) < 0.24 || diffuseColor.a < alphaTest * clamp(1.0 - fwidth(vMapUv.y) * 26.0, 0.35, 1.0)) discard;'); }; PEK.customProgramCacheKey = () => 'wioska-liscie'; return PEK;
}
// świerk: piętra gałęzi z falistym brzegiem; stoi na y = 0, wysokość h, promień r
export function swierk(h, r, rand, { pieter = 5, m = 11, spod = true, ciemno = '#1f5a4a', jasno = '#5fa877', pien = '#6b4a30' } = {}) {
  const P = [], B = [], c = lin(ciemno), j = lin(jasno), k = lin(pien), t0 = 0.13, a0 = rand() * 6;
  for (let i = 0; i < 6; i++) { const f = (w, y, q) => [Math.cos((w / 6) * 6.283) * q, y, Math.sin((w / 6) * 6.283) * q], A = f(i, 0, r * 0.13), C = f(i + 1, 0, r * 0.13), D = f(i + 1, h * 0.22, r * 0.09), E = f(i, h * 0.22, r * 0.09); P.push(...A, ...D, ...C, ...A, ...E, ...D); for (let q = 0; q < 6; q++) B.push(...k); }
  for (let i = 0; i < pieter; i++) {
    const q = i / pieter, y0 = h * (t0 + (1 - t0) * q * 0.94), y1 = Math.min(h, y0 + (h * (1 - t0)) / pieter * 1.75), R = r * (1 - q) ** 0.85 * (0.94 + rand() * 0.12) + r * 0.05, a = a0 + i * 1.7, n = Math.max(7, Math.round(m * (1 - q * 0.35))), W = Array.from({ length: n * 2 }, (_, w) => { const e = w % 2 ? 0.8 : 1 + (rand() - 0.5) * 0.12, u = a + (w / (n * 2)) * 6.28318; return [Math.cos(u) * R * e, y0 - (w % 2 ? 0 : h * 0.028), Math.sin(u) * R * e]; }), S = W.map(([x, , z]) => [x * 0.42, y0 + (y1 - y0) * 0.45, z * 0.42]), T = [0, y1, 0], O = [0, y0 + (y1 - y0) * 0.16, 0];
    const kol = (s, e) => { const u = s * (0.75 + 0.25 * q); return [0, 1, 2].map((z) => (c[z] + (j[z] - c[z]) * u) * e); };
    for (let w = 0; w < W.length; w++) { const v = (w + 1) % W.length, d1 = w % 2 ? 0.45 : 0.95, d2 = v % 2 ? 0.45 : 0.95; P.push(...W[w], ...S[v], ...W[v], ...W[w], ...S[w], ...S[v], ...S[w], ...T, ...S[v]); if (spod) P.push(...W[w], ...W[v], ...O); B.push(...kol(d1, 1), ...kol(0.32, 1), ...kol(d2, 1), ...kol(d1, 1), ...kol(0.32, 1), ...kol(0.32, 1), ...kol(0.32, 1), ...kol(0.16, 0.9), ...kol(0.32, 1)); if (spod) B.push(...kol(0.1, 0.8), ...kol(0.1, 0.8), ...kol(0, 0.6)); }
  } const g = wygladz(zP(P, null, B), 1.0); return g;
}

// ---------------- kwiaty i zioła ----------------
// kwiatek: łodyżka i płatki dookoła środka; płasko zwrócony ku górze z lekkim pochyleniem (od razu wiele sztuk w promieniu r)
export function kwiatki(rand, n, r, wys, plat, srodek = '#ffd648', lodyga = '#4f8a34', { sr = 0.055, y0 = 0 } = {}) {
  const P = [], N = [], B = [], S = lin(srodek), G = lin(lodyga);
  for (let i = 0; i < n; i++) {
    const a = rand() * 6.283, q = Math.sqrt(rand()) * r, x = Math.cos(a) * q, z = Math.sin(a) * q, h = y0 + wys * (0.65 + rand() * 0.5), px = (rand() - 0.5) * 0.5, pz = (rand() - 0.5) * 0.5, tx = x + px * h * 0.3, tz = z + pz * h * 0.3, R = sr * (0.8 + rand() * 0.5), K = lin(plat[Math.floor(rand() * plat.length)]), nn = V3(px, 1, pz).normalize(), m = 5, w0 = rand() * 6;
    P.push(x - 0.007, y0, z, x + 0.007, y0, z, tx, h, tz); for (let k = 0; k < 3; k++) { N.push(0, 1, 0); B.push(...G); }
    const pt = (w, s, dy) => { const u = Math.cos(w) * s, v = Math.sin(w) * s; return [tx + u, h + dy - (px * u + pz * v), tz + v]; };
    for (let k = 0; k < m; k++) { const w = w0 + (k / m) * 6.283, A = pt(w - 0.55, R * 0.75, 0.012), C = pt(w, R * 1.15, 0.0), D = pt(w + 0.55, R * 0.75, 0.012), O = pt(0, 0, 0.004); P.push(...O, ...C, ...A, ...O, ...D, ...C); for (let j = 0; j < 6; j++) { N.push(nn.x, nn.y, nn.z); const f = j === 0 || j === 3 ? 0.82 : 1.05; B.push(K[0] * f, K[1] * f, K[2] * f); } }
    for (let k = 0; k < 4; k++) { P.push(...pt((k / 4) * 6.283, R * 0.32, 0.016), ...pt(0, 0, 0.03), ...pt(((k + 1) / 4) * 6.283, R * 0.32, 0.016)); for (let j = 0; j < 3; j++) { N.push(nn.x, nn.y, nn.z); B.push(...S); } }
  } return zP(P, N, B);
}
// gładka zamknięta krzywa przez punkty [[x, z], …] → n punktów
export const krzywa = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => V3(x, 0, z)), true, 'centripetal').getSpacedPoints(n).slice(0, n).map((p) => [p.x, p.z]);
