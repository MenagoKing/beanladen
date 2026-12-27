// Droga bota z trybu „Z botem” na mapach, które mają nav: true (dziś: Sakura). Bot domyślnie idzie wprost na gracza i ślizga się po ścianach;
// na mapie pełnej skał to nie wystarcza. Tu jest siatka co 0,5 m z tych samych brył kolizji i tą samą regułą, której bot używa przy chodzeniu,
// oraz mapa odległości liczona od gracza (BFS). Bot schodzi po niej, aż zobaczy gracza – wtedy wraca zwykłe zachowanie z index.html.
const CELL = 0.5, M = 0.45, SKIP = 0.5;                       // M: odstęp bota od brył, SKIP: bryły do tej wysokości są podłogą

export function makeBotNav(boxes, bx, bz) {
  const nx = Math.floor((bx * 2) / CELL) + 1, nz = Math.floor((bz * 2) / CELL) + 1, free = new Uint8Array(nx * nz).fill(1), dist = new Int32Array(nx * nz), queue = new Int32Array(nx * nz);
  const X = (i) => -bx + i * CELL, Z = (j) => -bz + j * CELL, I = (x) => Math.max(0, Math.min(nx - 1, Math.round((x + bx) / CELL))), J = (z) => Math.max(0, Math.min(nz - 1, Math.round((z + bz) / CELL)));
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X(i), z = Z(j); if (boxes.some((b) => b.top > SKIP && !(b.bottom > 1.6) && x > b.minX - M && x < b.maxX + M && z > b.minZ - M && z < b.maxZ + M)) free[j * nx + i] = 0; }
  // najbliższe wolne pole (gracz może stać na skarpie albo w misie, gdzie bot nie wchodzi)
  const near = (x, z) => { const i0 = I(x), j0 = J(z); for (let r = 0; r < 24; r++) { let best = -1, bd = 1e9; for (let j = Math.max(0, j0 - r); j <= Math.min(nz - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(nx - 1, i0 + r); i++) { if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) !== r || !free[j * nx + i]) continue; const d = Math.hypot(X(i) - x, Z(j) - z); if (d < bd) { bd = d; best = j * nx + i; } } if (best >= 0) return best; } return -1; };
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
  let goal = -2;
  const flood = (g) => { goal = g; dist.fill(-1); if (g < 0) return; let a = 0, b = 0; queue[b++] = g; dist[g] = 0; while (a < b) { const c = queue[a++], i = c % nx, j = (c / nx) | 0; for (const [u, v] of N4) { const p = i + u, q = j + v; if (p < 0 || q < 0 || p >= nx || q >= nz) continue; const k = q * nx + p; if (free[k] && dist[k] < 0) { dist[k] = dist[c] + 1; queue[b++] = k; } } } };
  const clear = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.25); for (let k = 1; k <= n; k++) if (!free[J(z0 + ((z1 - z0) * k) / n) * nx + I(x0 + ((x1 - x0) * k) / n)]) return false; return true; };
  // kierunek marszu z (x, z) do gracza (tx, tz): [dx, dz] o długości 1 albo null (brak drogi / już na miejscu)
  return function dir(x, z, tx, tz) {
    const g = near(tx, tz); if (g !== goal) flood(g);
    let c = near(x, z); if (c < 0 || dist[c] <= 0) return null;
    let ax = X(c % nx), az = Z((c / nx) | 0);
    for (let k = 0; k < 6; k++) {                             // patrzy kilka pól naprzód, żeby nie szedł „schodkami”
      const i = c % nx, j = (c / nx) | 0; let best = c;
      for (const [u, v] of N8) { const p = i + u, q = j + v; if (p < 0 || q < 0 || p >= nx || q >= nz) continue; const n = q * nx + p; if (dist[n] < 0 || dist[n] >= dist[best]) continue; if (u && v && !(free[j * nx + p] && free[q * nx + i])) continue; best = n; }
      if (best === c) break;
      const bxx = X(best % nx), bzz = Z((best / nx) | 0); if (k && !clear(x, z, bxx, bzz)) break; c = best; ax = bxx; az = bzz;
    }
    const dx = ax - x, dz = az - z, l = Math.hypot(dx, dz); return l < 0.05 ? null : [dx / l, dz / l];
  };
}
