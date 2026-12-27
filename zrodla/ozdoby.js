// Ozdoby na kontenerach „Portu”: pnącza, liny, opony, koła ratunkowe, sieci, plandeki, pasy i proporczyki.
// Wszystko jest czystą dekoracją (bez kolizji, kule przelatują) i odstaje od blachy najwyżej o ok. 20 cm.
// Pierwszy parametr to strona mapy (Side z port-scena.js), drugi – układ ściany sc = sciana(...): u w prawo od środka (od strony patrzącego), y w górę, z od blachy.
import * as THREE from 'three';
import { M4, V3 } from './klimaty.js';

const PI = Math.PI, H2 = PI / 2, YAW = { 'z+': 0, 'z-': PI, 'x+': H2, 'x-': -H2 };
const LISC = ['#3f8433', '#4a9436', '#5aa83c', '#6dbb45', '#86cc52'], LODYGA = '#6b5636', LINA = '#d9b985', LINA_C = '#b08f5c', GUMA = '#2d3039', STAL = '#8d96a5', CZERW = '#e0503c', BIEL = '#f6efe2';
const pick = (r, a) => a[Math.floor(r() * a.length)];

// at: płaszczyzna blachy (grzbiety), mid: środek ściany wzdłuż jej osi, y0: podstawa
export function sciana(face, at, mid, y0 = 0) {
  const m = face[0] === 'z' ? M4(mid, y0, at, 0, YAW[face]) : M4(at, y0, mid, 0, YAW[face]);
  return { M: (u, y, z = 0, ...r) => m.clone().multiply(M4(u, y, z, ...r)), v: (u, y, z = 0) => V3(u, y, z).applyMatrix4(m), m };
}
const trojkaty = (S, k, sc, P, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); S.add(k, g, col, sc.m); };

// ---------------- pnącza ----------------
// n pędów na odcinku u0..u1; y: skąd rosną, dl: długość najdłuższego; gora = true: pną się od ziemi, inaczej zwisają z dachu
// bok: −1 / 1 – najdłuższe z lewej / z prawej, 0 – w środku
export function pnacze(S, sc, u0, u1, y, dl, rand, { n = Math.round((u1 - u0) * 7), gora = false, bok = 0, lisc = 0.16, krok = 0.1 } = {}) {
  const P = LISC.map(() => []), L = [], dir = gora ? 1 : -1, V = new THREE.Vector3(), E = new THREE.Euler(), Q = new THREE.Quaternion();
  const listek = (u, yy, z, s, a, kol) => {                                    // liść z dwóch trójkątów zgiętych wzdłuż nerwu
    Q.setFromEuler(E.set((rand() - 0.5) * 0.9, (rand() - 0.5) * 0.9, a)); const pt = (p, q, w) => { V.set(p * s, q * s, w * s).applyQuaternion(Q); return [u + V.x, yy + V.y, Math.max(0.012, z + V.z)]; };
    const A = pt(0, -0.1, 0.12), B = pt(0.68, 0.45, -0.08), C = pt(0, 1.18, 0.05), D = pt(-0.68, 0.45, -0.08); P[Math.max(0, Math.min(4, kol))].push(...A, ...B, ...C, ...A, ...C, ...D);
  };
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, w = bok === 0 ? 1 - Math.abs(t * 2 - 1) ** 1.5 : bok > 0 ? t ** 1.3 : (1 - t) ** 1.3, l = dl * (0.16 + 0.84 * w) * (0.7 + rand() * 0.42); let u = u0 + (u1 - u0) * (t + (rand() - 0.5) * 0.7 / n), du = (rand() - 0.5) * 0.02, px = u, py = y;
    const ile = Math.max(2, Math.round(l / krok));
    for (let k = 0; k <= ile; k++) {
      const q = k / ile, yy = y + dir * q * l, z = (gora ? 0.03 : 0.035 + 0.075 * Math.max(0, 1 - (q * l) / 0.3)) + rand() * 0.035; du = du * 0.8 + (rand() - 0.5) * 0.022; u += du;
      if (k && k % 2 === 0) { L.push(px - 0.008, py, 0.03, px + 0.008, py, 0.03, u + 0.008, yy, 0.03, px - 0.008, py, 0.03, u + 0.008, yy, 0.03, u - 0.008, yy, 0.03); px = u; py = yy; }
      const s = lisc * (1.12 - q * 0.5) * (0.75 + rand() * 0.55), st = (k + i) % 2 ? 1 : -1, a = (gora ? 0 : PI) + st * (0.45 + rand() * 0.75); listek(u + st * 0.02, yy, z, s, a, Math.floor(q * 2.4 + rand() * 2.6));
      if (rand() < 0.3) listek(u - st * 0.05, yy, z * 0.7, s * 0.8, a + PI * 0.4 * st, Math.floor(rand() * 2));
    }
  }
  // gęsta kępa u nasady: na krawędzi dachu albo przy ziemi
  for (let i = 0, m = Math.round((u1 - u0) * 26); i < m; i++) { const u = u0 + rand() * (u1 - u0), a = (gora ? 0 : PI) + (rand() - 0.5) * 2.6; listek(u, y + (gora ? rand() * 0.16 : 0.04 - rand() * 0.14), 0.06 + rand() * 0.08, lisc * (0.9 + rand() * 0.6), a, Math.floor(rand() * 4)); }
  P.forEach((p, i) => { if (!p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); S.lisc(g, LISC[i], sc.m); }); if (L.length) trojkaty(S, 'R', sc, L, LODYGA);
}

// ---------------- liny ----------------
const rura = (S, pts, r, col, seg, k = 'D', bok = 4) => S.add(k, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, bok), col, M4(0, 0, 0));
export function hak(S, sc, u, y) { S.box('R', 0.09, 0.12, 0.02, '#454d5e', sc.M(u, y + 0.02, 0.022)); S.box('R', 0.024, 0.024, 0.12, STAL, sc.M(u, y, 0.08)); S.box('R', 0.024, 0.07, 0.024, STAL, sc.M(u, y + 0.03, 0.135)); }
// lina zwisająca łukiem między kolejnymi hakami [[u, y], …]; ogon: długość wolnego końca
export function lina(S, sc, H, zwis = 0.35, { r = 0.024, ogon = 0.5, col = LINA } = {}) {
  for (let i = 0; i + 1 < H.length; i++) { const [a, b] = H[i], [c, d] = H[i + 1], p = []; for (let k = 0; k <= 8; k++) { const t = k / 8; p.push(sc.v(a + (c - a) * t, b + (d - b) * t - zwis * 4 * t * (1 - t), 0.1 - 0.03 * Math.sin(t * PI))); } rura(S, p, r, col, 9); }
  for (const [u, y] of H) { hak(S, sc, u, y); S.add('R', new THREE.IcosahedronGeometry(r * 2, 0), LINA_C, sc.M(u, y - 0.01, 0.1)); }
  if (ogon) { const [u, y] = H[H.length - 1]; rura(S, [sc.v(u, y, 0.1), sc.v(u + 0.05, y - ogon * 0.4, 0.09), sc.v(u + 0.02, y - ogon * 0.75, 0.07), sc.v(u + 0.06, y - ogon, 0.07)], r, col, 6); S.add('R', new THREE.IcosahedronGeometry(r * 2.1, 0), LINA_C, sc.M(u + 0.06, y - ogon, 0.07)); }
}
export function zwoj(S, sc, u, y, R = 0.2) {                                  // zwój liny na haku
  hak(S, sc, u, y); for (let i = 0; i < 3; i++) S.add('D', new THREE.TorusGeometry(R + (i % 2) * 0.026, 0.026, 5, 14), i % 2 ? LINA_C : LINA, sc.M(u + (i - 1) * 0.014, y - R * 1.15 - i * 0.012, 0.04 + i * 0.036, 0, 0, i * 0.2, 1, 1.25, 1)); S.box('R', 0.1, 0.1, 0.15, LINA_C, sc.M(u, y - R * 2.2, 0.08));
}
export function opona(S, sc, u, y, R = 0.34, yHak = y + R + 0.42) {           // odbijacz ze starej opony na linie
  S.add('D', new THREE.TorusGeometry(R - 0.1, 0.105, 6, 12), GUMA, sc.M(u, y, 0.115)); for (const s of [-1, 1]) S.rod('D', sc.v(u + s * 0.05, y + R - 0.12, 0.115), sc.v(u, yHak, 0.09), 0.018, LINA, 4); S.add('R', new THREE.TorusGeometry(0.115, 0.02, 3, 6), LINA, sc.M(u, y + R - 0.1, 0.115, 0, H2)); hak(S, sc, u, yHak);
}
export function kolo(S, sc, u, y, R = 0.36) {                                 // koło ratunkowe
  for (let i = 0; i < 8; i++) S.add('D', new THREE.TorusGeometry(R - 0.08, 0.078, 6, 2, PI / 4), i % 2 ? BIEL : CZERW, sc.M(u, y, 0.085, 0, 0, (i * PI) / 4 + PI / 8));
  for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + PI / 4, b = a + H2, q = [0, 0.25, 0.5, 0.75, 1].map((t) => { const w = a + (b - a) * t, k = R + 0.015 + Math.sin(t * PI) * 0.045; return sc.v(u + Math.cos(w) * k, y + Math.sin(w) * k, 0.085); }); rura(S, q, 0.012, LINA, 5, 'R', 3); }
  hak(S, sc, u, y + R - 0.13);
}
// sieć z pływakami: przewieszona przez krawędź, romby coraz ciaśniejsze ku dołowi
export function siec(S, sc, u0, u1, y, h, rand, col = '#c9b48a') {
  const nx = Math.round((u1 - u0) / 0.2), ny = Math.round(h / 0.2), pt = (i, j) => { const t = i / nx, q = j / ny, zw = Math.sin(t * PI * 2.5) * 0.09 * q; return [u0 + (u1 - u0) * (0.5 + (t - 0.5) * (1 - 0.16 * Math.sin(q * PI))), y - q * h * (0.82 + 0.22 * Math.sin(t * PI)) + zw, j === 0 ? 0.1 : 0.05 + 0.02 * Math.sin(i * 2.1 + j)]; }, P = [];
  const nic = (a, b, w = 0.009) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nxx = (-dy / l) * w, nyy = (dx / l) * w; P.push(a[0] - nxx, a[1] - nyy, a[2], a[0] + nxx, a[1] + nyy, a[2], b[0] + nxx, b[1] + nyy, b[2], a[0] - nxx, a[1] - nyy, a[2], b[0] + nxx, b[1] + nyy, b[2], b[0] - nxx, b[1] - nyy, b[2]); };
  for (let j = 0; j < ny; j++) for (let i = 0; i <= nx; i++) if ((i + j) % 2 === 0) { if (i < nx) nic(pt(i, j), pt(i + 1, j + 1)); if (i > 0) nic(pt(i, j), pt(i - 1, j + 1)); }
  trojkaty(S, 'D', sc, P, col); rura(S, Array.from({ length: nx + 1 }, (_, i) => sc.v(...pt(i, 0))), 0.02, LINA, nx, 'D', 3); rura(S, Array.from({ length: nx + 1 }, (_, i) => sc.v(...pt(i, ny))), 0.016, LINA_C, nx, 'D', 3);
  for (let i = 0; i <= nx; i += 2) S.add('D', new THREE.IcosahedronGeometry(0.06, 0), ['#f0862f', BIEL, CZERW][(i / 2) % 3], sc.M(pt(i, ny)[0], pt(i, ny)[1], 0.075, rand() * 3)); for (const i of [0, nx]) hak(S, sc, pt(i, 0)[0], pt(i, 0)[1]);
}
// plandeka zarzucona na krawędź dachu: fałdy, oczka i sznurki
export function plandeka(S, sc, u0, u1, y, dl, col, rand) {
  const nx = Math.max(6, Math.round((u1 - u0) / 0.16)), R = Array.from({ length: nx + 1 }, () => rand()), rz = [[y + 0.045, -0.55], [y + 0.05, 0.02], [y - 0.02, 0.105]]; for (let k = 1; k <= 4; k++) rz.push([y - (dl * k) / 4, 0.1]);
  const pt = (i, j) => { const f = (i % 2 ? 1 : -1), q = Math.max(0, j - 2) / 4, z = rz[j][1] + (j > 1 ? f * (0.012 + 0.05 * q) * (0.55 + R[i] * 0.7) - q * 0.02 : 0), yy = rz[j][0] - (j > 2 ? q * q * ((R[i] - 0.4) * 0.16 - f * 0.05 + Math.abs(Math.sin((i / nx) * PI * 2)) * 0.24) : 0); return [u0 + ((u1 - u0) * i) / nx + (j > 2 ? (R[i] - 0.5) * 0.07 + (0.5 - i / nx) * 0.22 * q : 0), yy, z]; };
  for (const cz of [0, 1]) { const P = []; for (let i = cz; i < nx; i += 2) for (let j = 0; j < 6; j++) { const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1); P.push(...a, ...d, ...c, ...a, ...c, ...b); } trojkaty(S, 'D', sc, P, cz ? '#' + new THREE.Color(col).multiplyScalar(0.78).getHexString() : col); }
  for (let i = 1; i < nx; i += 3) { const p = pt(i, 6); S.box('R', 0.05, 0.05, 0.012, '#e9e4d8', sc.M(p[0], p[1] + 0.07, p[2] + 0.015, 0, 0, PI / 4)); S.rod('R', sc.v(p[0], p[1] + 0.06, p[2] + 0.02), sc.v(p[0] + (R[i] - 0.5) * 0.12, p[1] - 0.16 - R[i] * 0.22, 0.03), 0.009, LINA, 3); }
}
export function pas(S, sc, u, y0, y1, col = '#f0a02c') {                       // pas transportowy z napinaczem
  S.box('R', 0.075, y1 - y0, 0.012, col, sc.M(u, (y0 + y1) / 2, 0.05)); S.box('D', 0.12, 0.2, 0.06, STAL, sc.M(u, y0 + 0.95, 0.075)); S.box('D', 0.16, 0.035, 0.045, CZERW, sc.M(u, y0 + 1.03, 0.115)); S.box('R', 0.075, 0.3, 0.012, col, sc.M(u + 0.05, y0 + 0.72, 0.065, 0, 0, 0.22));
}
// proporczyki na sznurku między punktami a i b (układ strony)
export function proporce(S, a, b, zwis, kol, n = 9) {
  const p = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return a.clone().lerp(b, t).setY(a.y + (b.y - a.y) * t - zwis * 4 * t * (1 - t)); }); rura(S, p, 0.011, LINA_C, n * 2, 'R', 3);
  for (let i = 0; i < n; i++) { const c = p[i], d = p[i + 1], q = (t) => c.clone().lerp(d, t), A = q(0.16), B = q(0.84), C = q(0.5).add(V3(0, -0.3, 0)), g = new THREE.BufferGeometry().setFromPoints([A, C, B]); S.add('R', g, kol[i % kol.length], M4(0, 0, 0)); }
}
