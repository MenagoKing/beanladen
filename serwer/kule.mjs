// Strzały i widoczność po dokładnym kształcie mapy (trójkąty z zrodla/<mapa>-kule.js) zamiast po bryłach AABB, które służą do ruchu.
// Siatka sześcianów 1 m; promień przechodzi tylko przez sześciany na swojej drodze (DDA) i w każdym sprawdza leżące tam trójkąty.
import { inflateSync } from 'node:zlib';

const C = 1;
export function wczytajKule({ two, one }) {
  const L = [], add = (s, rot) => { const b = inflateSync(Buffer.from(s, 'base64')), q = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), n = q.length / 9;     // zapis kolumnami: punkt A, krawędzie AB i AC
    for (let t = 0; t < n; t++) for (let c = 0; c < 9; c++) L.push((q[c * n + t] / 1000) * (rot && c % 3 !== 1 ? -1 : 1)); };
  add(two, false); add(two, true); add(one, false);
  const T = Float64Array.from(L), n = T.length / 9, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], ext = (t, c) => { const o = t * 9 + c, a = T[o], b = a + T[o + 3], d = a + T[o + 6]; return [Math.min(a, b, d), Math.max(a, b, d)]; };
  for (let t = 0; t < n; t++) for (let c = 0; c < 3; c++) { const [a, b] = ext(t, c); lo[c] = Math.min(lo[c], a); hi[c] = Math.max(hi[c], b); }
  const N = [0, 1, 2].map((c) => Math.floor((hi[c] - lo[c]) / C) + 1), cells = Array.from({ length: N[0] * N[1] * N[2] }, () => []), at = (v, c) => Math.max(0, Math.min(N[c] - 1, Math.floor((v - lo[c]) / C)));
  for (let t = 0; t < n; t++) { const o = t * 9, R = [0, 1, 2].map((c) => ext(t, c).map((v) => at(v, c))), nx = T[o + 4] * T[o + 8] - T[o + 5] * T[o + 7], ny = T[o + 5] * T[o + 6] - T[o + 3] * T[o + 8], nz = T[o + 3] * T[o + 7] - T[o + 4] * T[o + 6], d = nx * T[o] + ny * T[o + 1] + nz * T[o + 2], h = C * 0.5001 * (Math.abs(nx) + Math.abs(ny) + Math.abs(nz));
    for (let i = R[0][0]; i <= R[0][1]; i++) for (let j = R[1][0]; j <= R[1][1]; j++) for (let k = R[2][0]; k <= R[2][1]; k++) { if (Math.abs(nx * (lo[0] + (i + 0.5) * C) + ny * (lo[1] + (j + 0.5) * C) + nz * (lo[2] + (k + 0.5) * C) - d) > h) continue; cells[(k * N[1] + j) * N[0] + i].push(t); } }      // tylko sześciany, które płaszczyzna trójkąta naprawdę przecina
  return { T, cells: cells.map((l) => Uint32Array.from(l)), N, lo, tag: new Uint32Array(n), stamp: 0 };
}
// promień o + d·t (d długości 1): odległość do pierwszego trójkąta albo tMax
export function promienKul(k, o, d, tMax) {
  const { T, cells, N, lo, tag } = k, dx = d[0], dy = d[1], dz = d[2], ox = o[0], oy = o[1], oz = o[2]; if (++k.stamp > 4e9) { k.stamp = 1; tag.fill(0); } const st = k.stamp;
  let t0 = 0, t1 = tMax; for (let c = 0; c < 3; c++) { const a = lo[c], b = a + N[c] * C; if (Math.abs(d[c]) < 1e-12) { if (o[c] < a || o[c] > b) return tMax; continue; } const u = (a - o[c]) / d[c], w = (b - o[c]) / d[c]; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } if (t0 > t1) return tMax;     // część promienia w siatce
  const start = (c) => Math.max(0, Math.min(N[c] - 1, Math.floor((o[c] + d[c] * t0 - lo[c]) / C))), next = (c, i) => (Math.abs(d[c]) < 1e-12 ? Infinity : (lo[c] + (i + (d[c] > 0 ? 1 : 0)) * C - o[c]) / d[c]), step = (c) => (Math.abs(d[c]) < 1e-12 ? Infinity : C / Math.abs(d[c]));
  let i = start(0), j = start(1), l = start(2), tx = next(0, i), ty = next(1, j), tz = next(2, l), best = tMax; const ax = step(0), ay = step(1), az = step(2), si = dx > 0 ? 1 : -1, sj = dy > 0 ? 1 : -1, sl = dz > 0 ? 1 : -1;
  for (;;) {
    const L = cells[(l * N[1] + j) * N[0] + i];
    for (let q = 0; q < L.length; q++) { const n = L[q]; if (tag[n] === st) continue; tag[n] = st; const a = n * 9;      // Möller–Trumbore, obie strony ścianki
      const e1x = T[a + 3], e1y = T[a + 4], e1z = T[a + 5], e2x = T[a + 6], e2y = T[a + 7], e2z = T[a + 8], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det < 1e-10 && det > -1e-10) continue;
      const f = 1 / det, sx = ox - T[a], sy = oy - T[a + 1], sz = oz - T[a + 2], u = (sx * px + sy * py + sz * pz) * f; if (u < -1e-6 || u > 1.000001) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) * f; if (v < -1e-6 || u + v > 1.000001) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) * f; if (t > 1e-4 && t < best) best = t; }
    const ex = Math.min(tx, ty, tz); if (best <= ex || ex >= t1) return best;
    if (ex === tx) { i += si; tx += ax; if (i < 0 || i >= N[0]) return best; } else if (ex === ty) { j += sj; ty += ay; if (j < 0 || j >= N[1]) return best; } else { l += sl; tz += az; if (l < 0 || l >= N[2]) return best; }
  }
}
