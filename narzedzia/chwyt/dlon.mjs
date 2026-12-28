// Dłoń Ziarka do liczenia chwytu: prawdziwa siatka i stawy z zrodla/ziarek-glb.js.
// Układ: początek = nadgarstek, osie = osie modelu w spoczynku (wszystkie kości mają obrót zerowy), jednostki modelu (przed skalą).
// Liczymy tylko prawą dłoń; lewa to ta sama dłoń na broni odbitej w lustrze.
import fs from 'node:fs';

export const PALCE = ['index', 'middle', 'ring', 'pinky'];
export const KOSCI = ['hand_r', ...[...PALCE, 'thumb'].flatMap((f) => [1, 2, 3].map((i) => `${f}_0${i}_r`))];   // 0 = dłoń, 1..12 palce, 13..15 kciuk
const n3 = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const F0 = n3([0.72, -0.694, 0]), P0 = n3([-0.694, -0.72, 0]);   // kierunek palców i wnętrze dłoni w spoczynku

export function wczytajDlon(zrodla) {
  const s = fs.readFileSync(zrodla + '/ziarek-glb.js', 'utf8').match(/'([A-Za-z0-9+/=]+)'/)[1], b = Buffer.from(s, 'base64'), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
  const acc = (i) => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], N = { SCALAR: 1, VEC3: 3, VEC4: 4, VEC2: 2, MAT4: 16 }[a.type], T = { 5126: Float32Array, 5123: Uint16Array, 5121: Uint8Array, 5125: Uint32Array, 5122: Int16Array, 5120: Int8Array }[a.componentType];
    const od = (v.byteOffset || 0) + (a.byteOffset || 0), st = v.byteStride || N * T.BYTES_PER_ELEMENT, o = new Float64Array(a.count * N), dz = a.normalized ? { 5123: 65535, 5121: 255, 5122: 32767, 5120: 127 }[a.componentType] : 1;
    for (let k = 0; k < a.count; k++) { const p = bin.byteOffset + od + k * st, t = new T(bin.buffer.slice(p, p + N * T.BYTES_PER_ELEMENT)); for (let c = 0; c < N; c++) o[k * N + c] = t[c] / dz; }
    return o;
  };
  const m = j.meshes.find((x) => x.primitives[0].attributes.JOINTS_0 != null).primitives[0], pos = acc(m.attributes.POSITION), jt = acc(m.attributes.JOINTS_0), wg = acc(m.attributes.WEIGHTS_0), idx = acc(m.indices), nz = j.skins[0].joints.map((i) => j.nodes[i].name);
  const par = {}; j.nodes.forEach((x, i) => (x.children || []).forEach((c) => { par[c] = i; }));
  const swiat = {}; j.nodes.forEach((x, i) => { let p = [0, 0, 0]; for (let k = i; k != null; k = par[k]) { const t = j.nodes[k].translation || [0, 0, 0]; p = p.map((v, c) => v + t[c]); } swiat[x.name] = p; });
  const O = swiat.hand_r, staw = KOSCI.map((k) => swiat[k].map((v, c) => v - O[c]));
  // wierzchołki dłoni: ważniejsza waga należy do dłoni albo palca; skóra nadgarstka (przedramię) nie bierze udziału
  const nr = (nm) => (nm === 'hand_pol_r' ? 0 : KOSCI.indexOf(nm)), mapa = new Map(), W = [];
  for (let i = 0; i < pos.length / 3; i++) {
    const w = new Float64Array(16); let suma = 0; for (let k = 0; k < 4; k++) { const q = nr(nz[jt[i * 4 + k]]); if (q >= 0 && wg[i * 4 + k] > 0) { w[q] += wg[i * 4 + k]; suma += wg[i * 4 + k]; } }
    if (suma < 0.55) continue; const kosc = w.indexOf(Math.max(...w)); mapa.set(i, W.length); W.push({ p: [0, 1, 2].map((c) => pos[i * 3 + c] - O[c]), kosc, w: [...w].map((x, k) => [k, x / suma]).filter((x) => x[1] > 0.004), n: [0, 0, 0] });
  }
  const tri = []; for (let t = 0; t < idx.length; t += 3) { const q = [0, 1, 2].map((k) => mapa.get(idx[t + k])); if (q.every((x) => x != null)) tri.push(q); }
  for (const [a, b2, c] of tri) { const A = W[a].p, u = W[b2].p.map((v, k) => v - A[k]), v = W[c].p.map((x, k) => x - A[k]), nn = cross(u, v); for (const i of [a, b2, c]) W[i].n = W[i].n.map((x, k) => x + nn[k]); }
  for (const v of W) v.n = n3(v.n);
  // oś zginania kciuka: jego własne wygięcie w spoczynku
  const d1 = staw[14].map((v, c) => v - staw[13][c]), d2 = staw[15].map((v, c) => v - staw[14][c]), osK = n3(cross(d1, d2));
  // opuszki: strona wewnętrzna każdego członu; dla kciuka strona, w którą się zgina
  const opuszki = KOSCI.map((_, k) => { const wn = k < 13 ? P0 : n3(cross(osK, n3(k === 13 ? d1 : d2))); return W.map((v, i) => [v, i]).filter(([v]) => v.kosc === k && dot(v.n, wn) > 0.55).map(([, i]) => i); });
  // koniec palca w układzie kości
  const konce = [3, 6, 9, 12, 15].map((k) => { const kier = n3(staw[k].map((v, c) => v - staw[k - 1][c])); let mx = 0; for (const v of W) if (v.kosc === k) mx = Math.max(mx, dot(v.p.map((x, c) => x - staw[k][c]), kier)); return kier.map((x) => x * mx); });
  return { staw, W, tri, osK, opuszki, konce };
}
