// Mapa odległości od powierzchni (SDF): ujemna w środku broni, dodatnia na zewnątrz. Siatka co `h` metrów, odczyt z interpolacją.
// Znak: liczba przecięć prostej z powierzchnią wzdłuż osi x (bryły mogą się przenikać). Odległość: najbliższy trójkąt, dalej przybliżenie po siatce.
function doTrojkata(px, py, pz, t, o) {                                 // kwadrat odległości punktu od trójkąta (Ericson)
  const ax = t[o], ay = t[o + 1], az = t[o + 2], bx = t[o + 3], by = t[o + 4], bz = t[o + 5], cx = t[o + 6], cy = t[o + 7], cz = t[o + 8];
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let qx, qy, qz;
  const kw = () => (px - qx) ** 2 + (py - qy) ** 2 + (pz - qz) ** 2;
  if (d1 <= 0 && d2 <= 0) { qx = ax; qy = ay; qz = az; return kw(); }
  const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) { qx = bx; qy = by; qz = bz; return kw(); }
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3 || 1e-30); qx = ax + v * abx; qy = ay + v * aby; qz = az + v * abz; return kw(); }
  const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) { qx = cx; qy = cy; qz = cz; return kw(); }
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6 || 1e-30); qx = ax + w * acx; qy = ay + w * acy; qz = az + w * acz; return kw(); }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6) || 1e-30); qx = bx + w * (cx - bx); qy = by + w * (cy - by); qz = bz + w * (cz - bz); return kw(); }
  const s = va + vb + vc; if (Math.abs(s) < 1e-30) { qx = ax; qy = ay; qz = az; return kw(); }
  const v = vb / s, w = vc / s; qx = ax + abx * v + acx * w; qy = ay + aby * v + acy * w; qz = az + abz * v + acz * w; return kw();
}
// kwadrat odległości do najbliższego zaznaczonego oczka (Felzenszwalb), w oczkach
function edt(maska, nx, ny, nz) {
  const D = new Float32Array(nx * ny * nz), INF = 1e9; for (let i = 0; i < D.length; i++) D[i] = maska[i] ? 0 : INF; const N = Math.max(nx, ny, nz), f = new Float64Array(N), v = new Int32Array(N), z = new Float64Array(N + 1);
  const linia = (o, st, n) => {
    for (let i = 0; i < n; i++) f[i] = D[o + i * st]; let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) { let s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); while (k > 0 && s <= z[k]) { k--; s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); } if (s <= z[k]) s = z[k]; k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; D[o + q * st] = (q - v[k]) ** 2 + f[v[k]]; }
  };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) linia((k * ny + j) * nx, 1, nx);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) linia(k * ny * nx + i, nx, ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) linia(j * nx + i, nx * ny, nz);
  return D;
}
// tri = Float64Array trójkątów (9 liczb), otwarte = zbiór pierwszych trójkątów należących do brył niedomkniętych (np. ucięta dłoń)
export function zrobSDF(tri, min, max, h = 0.002, pas = 0.008) {
  const nx = Math.ceil((max[0] - min[0]) / h) + 1, ny = Math.ceil((max[1] - min[1]) / h) + 1, nz = Math.ceil((max[2] - min[2]) / h) + 1, N = nx * ny * nz;
  // punkty siatki lekko przesunięte, żeby prosta nie trafiała dokładnie w krawędź trójkąta
  const o = [min[0] + h * 0.00137, min[1] + h * 0.0317, min[2] + h * 0.0231], prz = Array.from({ length: ny * nz }, () => null);
  for (let t = 0; t < tri.length; t += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = tri.subarray(t, t + 9), det = (by - ay) * (cz - az) - (cy - ay) * (bz - az); if (Math.abs(det) < 1e-14) continue;
    const j0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) - o[1]) / h)), j1 = Math.min(ny - 1, Math.floor((Math.max(ay, by, cy) - o[1]) / h)), k0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - o[2]) / h)), k1 = Math.min(nz - 1, Math.floor((Math.max(az, bz, cz) - o[2]) / h));
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) {
      const y = o[1] + j * h - ay, z = o[2] + k * h - az, u = (y * (cz - az) - (cy - ay) * z) / det, v = ((by - ay) * z - y * (bz - az)) / det; if (u < 0 || v < 0 || u + v > 1) continue;
      (prz[k * ny + j] ||= []).push([ax + u * (bx - ax) + v * (cx - ax), det > 0 ? 1 : -1]);
    }
  }
  const wn = new Uint8Array(N); let zle = 0;
  for (let l = 0; l < prz.length; l++) {
    const p = prz[l]; if (!p) continue; p.sort((a, b) => a[0] - b[0]); if (p.reduce((s, x) => s + x[1], 0) !== 0) { zle++; continue; }
    // normalna w stronę +x (det > 0) = wyjście z bryły
    let s = 0, q = 0; for (let i = 0; i < nx; i++) { const x = o[0] + i * h; while (q < p.length && p[q][0] <= x) s -= p[q++][1]; if (s > 0) wn[l * nx + i] = 1; }
  }
  // proste przez niedomknięte miejsca: znak z sąsiadów
  if (zle) for (let l = 0; l < prz.length; l++) { const p = prz[l]; if (!p || p.reduce((s, x) => s + x[1], 0) === 0) continue; const j = l % ny, k = (l / ny) | 0; for (let i = 0; i < nx; i++) { let s = 0, c = 0; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const J = j + a, K = k + b; if (J < 0 || K < 0 || J >= ny || K >= nz) continue; c++; s += wn[(K * ny + J) * nx + i]; } wn[l * nx + i] = s * 2 > c ? 1 : 0; } }
  const D = new Float32Array(N).fill(1e9), r = Math.ceil(pas / h);
  for (let t = 0; t < tri.length; t += 9) {
    const g = (c, f) => f(tri[t + c], tri[t + 3 + c], tri[t + 6 + c]), a = [0, 1, 2].map((c) => Math.max(0, Math.floor((g(c, Math.min) - o[c]) / h) - r)), b = [nx, ny, nz].map((n, c) => Math.min(n - 1, Math.ceil((g(c, Math.max) - o[c]) / h) + r));
    for (let k = a[2]; k <= b[2]; k++) for (let j = a[1]; j <= b[1]; j++) for (let i = a[0]; i <= b[0]; i++) { const q = (k * ny + j) * nx + i, d = doTrojkata(o[0] + i * h, o[1] + j * h, o[2] + k * h, tri, t); if (d < D[q]) D[q] = d; }
  }
  const neg = new Uint8Array(N); for (let i = 0; i < N; i++) neg[i] = wn[i] ? 0 : 1; const zew = edt(wn, nx, ny, nz), wew = edt(neg, nx, ny, nz), gr = pas * pas;
  // w środku liczy się droga do powietrza, a nie do ścianki schowanej w innej bryle
  for (let i = 0; i < N; i++) D[i] = wn[i] ? -Math.max(Math.min(Math.sqrt(D[i]), h * 0.9), (Math.sqrt(wew[i]) - 0.5) * h) : D[i] < gr ? Math.sqrt(D[i]) : Math.max(pas, (Math.sqrt(zew[i]) - 0.5) * h);
  const [ox, oy, oz] = o, ih = 1 / h, nxy = nx * ny;
  const czytaj = (x, y, z) => {
    let fx = (x - ox) * ih, fy = (y - oy) * ih, fz = (z - oz) * ih, poza = 0;
    const g = (f, n) => { if (f < 0) { poza += f * f; return 0; } if (f > n - 1.001) { poza += (f - n + 1) ** 2; return n - 1.001; } return f; };
    fx = g(fx, nx); fy = g(fy, ny); fz = g(fz, nz); const i = fx | 0, j = fy | 0, k = fz | 0, u = fx - i, v = fy - j, w = fz - k, q = k * nxy + j * nx + i;
    const a = D[q] * (1 - u) + D[q + 1] * u, b = D[q + nx] * (1 - u) + D[q + nx + 1] * u, c = D[q + nxy] * (1 - u) + D[q + nxy + 1] * u, d = D[q + nxy + nx] * (1 - u) + D[q + nxy + nx + 1] * u;
    return (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w + (poza ? Math.sqrt(poza) * h : 0);
  };
  czytaj.zle = zle; czytaj.linie = prz.filter(Boolean).length; return czytaj;
}
