// Rzeźba bohatera (smukły niebieski ludek): ciało z gładko łączonych brył (SDF) -> jedna spójna siatka -> szkielet -> GLB.
// Uruchomienie: node narzedzia/rzezba-bohatera.mjs   (zapisuje zrodla/bohater-glb.js; potem npm run build)
// Układ: metry, wzrost 1,80, y w górę, przód postaci w stronę -Z, prawa ręka po stronie +X. Poza spoczynkowa: A.
// Nazwy kości jak w Unreal/Fortnite (pelvis, spine_01, clavicle_r, upperarm_r …), więc animacje z tego świata łatwo dopasować.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MeshoptSimplifier } from 'meshoptimizer';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'zrodla', 'bohater-glb.js');
const TRIS = 14000, SZYBKO = process.argv.includes('--szybko'), H = SZYBKO ? 0.00625 : 0.004;   // --szybko: rzadsza siatka do podglądu

// ---------------- wektory i bryły ----------------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), nrm = (a) => mul(a, 1 / (len(a) || 1)), mix = (a, b, t) => add(a, mul(sub(b, a), t));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
// elipsoida; X, Y, Z: osie (domyślnie świata)
const ell = (c, r, ax) => { const [rx, ry, rz] = r; return (p) => { let q = sub(p, c); if (ax) q = [dot(q, ax[0]), dot(q, ax[1]), dot(q, ax[2])];
  const k0 = Math.hypot(q[0] / rx, q[1] / ry, q[2] / rz), k1 = Math.hypot(q[0] / (rx * rx), q[1] / (ry * ry), q[2] / (rz * rz)); return k1 < 1e-9 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; }; };
// stożek z zaokrąglonymi końcami: od a (promień ra) do b (promień rb)
const cone = (a, b, ra, rb) => { const ba = sub(b, a), L = dot(ba, ba); return (p) => { const pa = sub(p, a), t = Math.max(0, Math.min(1, dot(pa, ba) / L)); return len(sub(pa, mul(ba, t))) - (ra + (rb - ra) * t); }; };
const rbox = (c, h, r, ax) => (p) => { const d = sub(p, c), q = [Math.abs(dot(d, ax[0])) - h[0], Math.abs(dot(d, ax[1])) - h[1], Math.abs(dot(d, ax[2])) - h[2]];
  return len(q.map((v) => Math.max(v, 0))) + Math.min(Math.max(...q), 0) - r; };

// ---------------- szkielet (prawa strona; lewa = odbicie x) ----------------
const D = nrm([0.72, -0.694, 0]), N = [D[1], -D[0], 0], Zf = [0, 0, -1];            // D: wzdłuż ręki, N: w stronę wnętrza dłoni, Zf: przód
const SH = [0.112, 1.345, 0.004], EL = add(SH, mul(D, 0.255)), WR = add(add(EL, mul(D, 0.235)), [0, 0, -0.010]);
const HS = 0.78;                                                                     // wielkość dłoni
const hp = (a, b, c) => ((a *= HS), (b *= HS), (c *= HS), 0) || add(WR, add(add(mul(D, a), mul(N, b)), mul(Zf, c)));       // punkt dłoni: wzdłuż, do wnętrza, do przodu
const FING = [];
for (const [name, a, c, ls, r, spl] of [['index', 0.092, 0.0385, [0.040, 0.026, 0.021], 0.0112, 0.07], ['middle', 0.097, 0.013, [0.044, 0.029, 0.022], 0.0116, 0.02], ['ring', 0.093, -0.0125, [0.041, 0.027, 0.021], 0.0111, -0.035], ['pinky', 0.084, -0.0365, [0.033, 0.021, 0.018], 0.0100, -0.10]]) {
  let p = hp(a, 0.001, c); const J = [p]; let ang = 0.12;
  for (const l of ls) { const d = nrm(add(add(mul(D, Math.cos(ang)), mul(N, Math.sin(ang))), mul(Zf, spl))); p = add(p, mul(d, l * HS)); J.push(p); ang += 0.24; }
  FING.push({ name, J, r: r * HS });
}
{ const d1 = nrm(add(add(mul(D, 0.62), mul(N, 0.34)), mul(Zf, 0.68))), d2 = nrm(add(add(mul(D, 0.82), mul(N, 0.34)), mul(Zf, 0.42))), d3 = nrm(add(add(mul(D, 0.92), mul(N, 0.36)), mul(Zf, 0.2)));
  const J = [hp(0.022, 0.008, 0.032)]; for (const [d, l] of [[d1, 0.046], [d2, 0.034], [d3, 0.026]]) J.push(add(J[J.length - 1], mul(d, l * HS)));
  FING.push({ name: 'thumb', J, r: 0.0136 * HS }); }
const HIP = [0.070, 0.815, 0.002], KN = [0.080, 0.445, -0.006], AN = [0.086, 0.080, 0.018], BALL = [0.096, 0.024, -0.095];
const BONES = [['pelvis', null, [0, 0.89, 0]], ['spine_01', 'pelvis', [0, 0.98, 0]], ['spine_02', 'spine_01', [0, 1.09, 0]], ['spine_03', 'spine_02', [0, 1.21, 0]], ['neck_01', 'spine_03', [0, 1.385, 0]], ['head', 'neck_01', [0, 1.465, 0]]];
for (const [s, k] of [['_r', 1], ['_l', -1]]) {
  const m = (p) => [p[0] * k, p[1], p[2]], B = (n, par, p) => BONES.push([n + s, par, m(p)]);
  B('clavicle', 'spine_03', [0.025, 1.36, 0]); B('upperarm', 'clavicle' + s, SH); B('lowerarm', 'upperarm' + s, EL); B('hand', 'lowerarm' + s, WR);
  for (const f of FING) for (let i = 0; i < 3; i++) B(`${f.name}_0${i + 1}`, i ? `${f.name}_0${i}${s}` : 'hand' + s, f.J[i]);
  B('thigh', 'pelvis', HIP); B('calf', 'thigh' + s, KN); B('foot', 'calf' + s, AN); B('ball', 'foot' + s, BALL);
}
const BI = new Map(BONES.map((b, i) => [b[0], i])), nB = BONES.length;

// ---------------- ciało: grupy brył [funkcja, gładkość łączenia, kość] (liczone dla |x|) ----------------
const armAx = [D, N, [0, 0, 1]], FA = mix(EL, WR, 0.3);
// Proporcje: wielka okrągła głowa (1/5 wzrostu), wąski tułów w kształcie gruszki, cienkie kończyny, małe dłonie.
const TORSO = [
  [ell([0, 1.225, 0.0], [0.103, 0.175, 0.082]), 0, 'spine_03'],
  [cone([0.0, 1.375, 0.0], [0.098, 1.343, 0.004], 0.046, 0.038), 0.07, 'clavicle'],
  [ell([0, 1.090, 0.0], [0.112, 0.160, 0.092]), 0.08, 'spine_02'],
  [ell([0, 0.990, 0.0], [0.124, 0.130, 0.102]), 0.08, 'spine_01'],
  [ell([0, 0.915, 0.0], [0.131, 0.130, 0.108]), 0.06, 'pelvis'],
];
// Kończyny to ciągłe, równo zwężane rury: kolejne odcinki mają w stawie ten sam promień i prawie zerowe łączenie, więc nic nie puchnie.
const LEG = [[cone([0.070, 0.83, 0.002], KN, 0.040, 0.034), 0, 'thigh'], [cone(KN, AN, 0.034, 0.0275), 0.002, 'calf']];
const FOOT = [
  [cone(AN, [0.087, 0.034, 0.020], 0.0275, 0.031), 0, 'foot'],
  [cone([0.087, 0.032, 0.016], [0.096, 0.027, -0.100], 0.031, 0.027), 0.018, 'foot'],
  [ell([0.098, 0.026, -0.125], [0.039, 0.026, 0.062]), 0.03, 'ball'],
];
const ARM = [
  [cone(SH, EL, 0.037, 0.030), 0, 'upperarm'], [cone(EL, WR, 0.030, 0.0225), 0.002, 'lowerarm'],
];
const HAND = [
  [cone(WR, hp(0.03, 0, 0), 0.0225, 0.0195), 0, 'hand'],
  [rbox(hp(0.055, 0.001, 0.001), [0.0225, 0.0036, 0.0265], 0.0125, armAx), 0.018, 'hand'],
];
const FINGERS = FING.map((f) => [0, 1, 2].map((i) => [cone(f.J[i], f.J[i + 1], f.r * (1.26 - i * 0.05), f.r * (1.21 - i * 0.05)), i ? 0.004 : 0, `${f.name}_0${i + 1}`]));
const HEAD = [[ell([0, 1.637, 0.0], [0.180, 0.163, 0.168]), 0, 'head'], [ell([0, 1.545, -0.010], [0.128, 0.110, 0.124]), 0.10, 'head']];
const NECK = [[cone([0, 1.350, 0.0], [0, 1.490, 0.0], 0.050, 0.075), 0, 'neck_01']];
const fold = (g, p) => { let d = 1e9; for (const [f, k] of g) d = d > 1e8 ? f(p) : smin(d, f(p), k); return d; };
function sdf(P) {
  const p = [Math.abs(P[0]), P[1], P[2]]; let d = fold(TORSO, p);
  if (p[1] < 1.12) { d = smin(d, fold(LEG, p), 0.03); if (p[1] < 0.25) d = smax(smin(d, fold(FOOT, p), 0.002), 0.001 - p[1], 0.008); }
  if (p[0] > 0.05) { d = smin(d, fold(ARM, p), 0.03); if (p[0] > 0.38) { let h = fold(HAND, p), f = 1e9; for (const g of FINGERS) { const q = fold(g, p); f = Math.min(f, q); } d = smin(d, smin(h, f, 0.018), 0.002); } }
  if (p[1] > 1.20) d = smin(d, smin(fold(HEAD, p), fold(NECK, p), 0.05), 0.04);
  return d;
}
const grad = (p, e = 0.0015) => nrm([sdf([p[0] + e, p[1], p[2]]) - sdf([p[0] - e, p[1], p[2]]), sdf([p[0], p[1] + e, p[2]]) - sdf([p[0], p[1] - e, p[2]]), sdf([p[0], p[1], p[2] + e]) - sdf([p[0], p[1], p[2] - e])]);

// ---------------- siatka: surface nets, tylko bloki przy powierzchni ----------------
const LO = [-0.80, -0.012, -0.25], NX = Math.round(1.6 / H) + 1, NY = Math.ceil(1.824 / H), NZ = Math.ceil(0.456 / H), id = (i, j, k) => (i * NY + j) * NZ + k, V = new Float32Array(NX * NY * NZ).fill(1), at = (i, j, k) => [LO[0] + i * H, LO[1] + j * H, LO[2] + k * H];
const BS = 8, MID = (NX - 1) / 2;                                                    // liczona jest prawa połowa (x >= 0), lewa to jej odbicie
for (let a = MID; a < NX; a += BS) for (let b = 0; b < NY; b += BS) for (let c = 0; c < NZ; c += BS) {
  const m = sdf(at(a + BS / 2, b + BS / 2, c + BS / 2)); if (Math.abs(m) > BS * H * 1.7) { if (m < 0) for (let i = a; i < Math.min(NX, a + BS); i++) for (let j = b; j < Math.min(NY, b + BS); j++) V.fill(-1, id(i, j, c), id(i, j, Math.min(NZ, c + BS) - 1) + 1); continue; }
  for (let i = a; i < Math.min(NX, a + BS); i++) for (let j = b; j < Math.min(NY, b + BS); j++) for (let k = c; k < Math.min(NZ, c + BS); k++) V[id(i, j, k)] = sdf(at(i, j, k));
}
for (let i = 0; i < MID; i++) V.copyWithin(id(i, 0, 0), id(NX - 1 - i, 0, 0), id(NX - i, 0, 0));
const cell = new Map(), pos = [], tri = [];
const E12 = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NY - 1; j++) for (let k = 0; k < NZ - 1; k++) {
  const v = []; let s = 0; for (let q = 0; q < 8; q++) { v.push(V[id(i + (q >> 2), j + ((q >> 1) & 1), k + (q & 1))]); if (v[q] < 0) s++; } if (!s || s === 8) continue;
  let c = [0, 0, 0], n = 0; for (const [a, b] of E12) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); c = add(c, mix([a >> 2, (a >> 1) & 1, a & 1], [b >> 2, (b >> 1) & 1, b & 1], t)); n++; }
  let p = add(at(i, j, k), mul(c, H / n)); for (let r = 0; r < 2; r++) p = sub(p, mul(grad(p), sdf(p) * 0.8));       // dociągnięcie do prawdziwej powierzchni
  cell.set(id(i, j, k), pos.length); pos.push(p);
}
for (const [key] of cell) { const k = key % NZ, j = ((key - k) / NZ) % NY, i = Math.floor(key / (NZ * NY));
  for (const ax of [0, 1, 2]) { const o = [0, 0, 0]; o[ax] = 1; const a = V[id(i, j, k)], b = V[id(i + o[0], j + o[1], k + o[2])]; if (a < 0 === b < 0) continue;
    const u = [0, 0, 0], w = [0, 0, 0]; u[(ax + 1) % 3] = 1; w[(ax + 2) % 3] = 1;
    const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => cell.get(id(i - u[0] * x - w[0] * y, j - u[1] * x - w[1] * y, k - u[2] * x - w[2] * y))); if (q.some((x) => x === undefined)) continue;
    if (a < 0) tri.push(q[0], q[1], q[2], q[0], q[2], q[3]); else tri.push(q[0], q[2], q[1], q[0], q[3], q[2]); } }
console.log('siatka:', pos.length, 'wierzchołków,', tri.length / 3, 'trójkątów');

// ---------------- wagi kości: z której bryły jest dany fragment ciała, potem wygładzone po siatce ----------------
const nV = pos.length, W = new Float32Array(nV * nB), hand = new Uint8Array(nV), ALL = [...TORSO, ...LEG, ...FOOT, ...ARM, ...HAND, ...FINGERS.flat(), ...HEAD, ...NECK];
pos.forEach((P, v) => {
  const p = [Math.abs(P[0]), P[1], P[2]], s = P[0] >= 0 ? '_r' : '_l', ds = ALL.map(([f]) => f(p)), mn = Math.min(...ds); let sum = 0;
  ALL.forEach(([, , bone], i) => { const w = Math.exp(-(ds[i] - mn) / 0.006); if (w < 1e-3) return; const b = BI.get(BI.has(bone) ? bone : bone + s); W[v * nB + b] += w; sum += w; });
  for (let b = 0; b < nB; b++) W[v * nB + b] /= sum; hand[v] = p[0] > WR[0] + 0.01 && p[1] > 0.7 ? 1 : 0;
});
const nb = Array.from({ length: nV }, () => new Set()); for (let i = 0; i < tri.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { nb[tri[i + a]].add(tri[i + b]); nb[tri[i + b]].add(tri[i + a]); }
let A = W, B2 = new Float32Array(W.length);
for (let it = 0; it < 70; it++) { for (let v = 0; v < nV; v++) { const o = v * nB; if (hand[v] && it >= 9) { for (let b = 0; b < nB; b++) B2[o + b] = A[o + b]; continue; }
  const L = nb[v], c = 0.5 / L.size; for (let b = 0; b < nB; b++) B2[o + b] = A[o + b] * 0.5; for (const n of L) { const q = n * nB; for (let b = 0; b < nB; b++) B2[o + b] += A[q + b] * c; } } [A, B2] = [B2, A]; }

// ---------------- normalne, cieniowanie zagłębień, uproszczenie ----------------
const Nn = pos.map((p) => grad(p)), AO = pos.map((p, v) => { let o = 0; for (const [h, w] of [[0.008, 0.9], [0.02, 0.7], [0.045, 0.5], [0.09, 0.3]]) o += Math.max(0, (h - sdf(add(p, mul(Nn[v], h)))) / h) * w; return Math.max(0.42, 1 - o * 0.42); });
await MeshoptSimplifier.ready;
const attr = new Float32Array(nV * 4); Nn.forEach((n, v) => { const p = pos[v], g = p[1] > 1.44 ? 1.6 : Math.abs(p[0]) > WR[0] && p[1] > 0.7 ? 1.6 : 1; attr.set(mul(n, g), v * 4); attr[v * 4 + 3] = AO[v] * g; });   // twarz i dłonie: gęstsza siatka
const P32 = new Float32Array(pos.flat());
let [idx] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(tri), P32, 3, attr, 4, [0.012, 0.012, 0.012, 0.004], null, TRIS * 3, 0.02, ['Regularize']);
const map = new Map(), order = []; idx = Uint32Array.from(idx, (i) => { if (!map.has(i)) { map.set(i, order.length); order.push(i); } return map.get(i); });
console.log('po uproszczeniu:', order.length, 'wierzchołków,', idx.length / 3, 'trójkątów');

// ---------------- twarz: cienki płatek dopasowany do przodu głowy (UV), na nim gra rysuje oczy, brwi i usta ----------------
const TW = { x: 0.150, y0: 1.470, y1: 1.745, n: 40 }, HB = [0, 1.465, 0], fp = [], fn = [], fu = [], fi = [];
for (let j = 0; j <= TW.n; j++) for (let i = 0; i <= TW.n; i++) {
  const u = i / TW.n, v = j / TW.n; let q = [(u - 0.5) * 2 * TW.x, TW.y0 + v * (TW.y1 - TW.y0), -0.24]; for (let t = 0; t < 90; t++) q = [q[0], q[1], q[2] + sdf(q) * 0.7];
  const m = grad(q); fp.push(...sub(add(q, mul(m, 0.0016)), HB)); fn.push(...m); fu.push(1 - u, 1 - v);                                       // przód patrzy w -Z, więc +x jest po lewej stronie obrazu
  if (i < TW.n && j < TW.n) { const a = j * (TW.n + 1) + i, b = a + 1, c = a + TW.n + 1, d = c + 1; fi.push(a, c, b, b, c, d); }
}

// ---------------- GLB ----------------
const n = order.length, bp = new Float32Array(n * 3), bn = new Float32Array(n * 3), bc = new Uint8Array(n * 4), bj = new Uint8Array(n * 4), bw = new Uint8Array(n * 4);
order.forEach((v, i) => { bp.set(pos[v], i * 3); bn.set(Nn[v], i * 3); const g = Math.round(AO[v] * 255); bc.set([g, g, g, 255], i * 4);
  const top = Array.from({ length: nB }, (_, b) => [A[v * nB + b], b]).sort((x, y) => y[0] - x[0]).slice(0, 4), s = top.reduce((q, x) => q + x[0], 0), w = top.map((x) => Math.round((x[0] / s) * 255)); w[0] += 255 - w.reduce((x, y) => x + y, 0);
  bj.set(top.map((x) => x[1]), i * 4); bw.set(w, i * 4); });
const ibm = new Float32Array(nB * 16); BONES.forEach(([, , p], b) => ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -p[0], -p[1], -p[2], 1], b * 16));
const parts = [], views = []; let off = 0; const view = (arr, target) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - (b.length % 4)) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: b.length, ...(target ? { target } : {}) }); parts.push(b, Buffer.alloc(pad)); off += b.length + pad; return views.length - 1; };
const mm = (k, f) => [0, 1, 2].map((a) => { let r = bp[a]; for (let i = 0; i < n; i++) r = f(r, bp[i * 3 + a]); return r; });
const acc = [{ bufferView: view(bp, 34962), componentType: 5126, count: n, type: 'VEC3', min: mm(0, Math.min), max: mm(0, Math.max) }, { bufferView: view(bn, 34962), componentType: 5126, count: n, type: 'VEC3' },
  { bufferView: view(bc, 34962), componentType: 5121, normalized: true, count: n, type: 'VEC4' }, { bufferView: view(bj, 34962), componentType: 5121, count: n, type: 'VEC4' }, { bufferView: view(bw, 34962), componentType: 5121, normalized: true, count: n, type: 'VEC4' },
  { bufferView: view(idx, 34963), componentType: 5125, count: idx.length, type: 'SCALAR' }, { bufferView: view(ibm), componentType: 5126, count: nB, type: 'MAT4' }];
const F = [new Float32Array(fp), new Float32Array(fn), new Float32Array(fu), new Uint16Array(fi)], fm = (f) => [0, 1, 2].map((a) => f(...fp.filter((_, i) => i % 3 === a)));
acc.push({ bufferView: view(F[0], 34962), componentType: 5126, count: fp.length / 3, type: 'VEC3', min: fm(Math.min), max: fm(Math.max) }, { bufferView: view(F[1], 34962), componentType: 5126, count: fp.length / 3, type: 'VEC3' }, { bufferView: view(F[2], 34962), componentType: 5126, count: fu.length / 2, type: 'VEC2' }, { bufferView: view(F[3], 34963), componentType: 5123, count: fi.length, type: 'SCALAR' });
const nodes = BONES.map(([name, par, p], i) => { const o = par ? BONES[BI.get(par)][2] : [0, 0, 0], ch = BONES.map((b, q) => (b[1] === name ? q : -1)).filter((q) => q >= 0); return { name, translation: sub(p, o), ...(ch.length ? { children: ch } : {}) }; });
nodes.push({ name: 'Cialo', mesh: 0, skin: 0 }, { name: 'Bohater', children: [0, nB] }, { name: 'Twarz', mesh: 1 });
(nodes[BI.get('head')].children ||= []).push(nB + 2);
const json = { asset: { version: '2.0', generator: 'rzezba-bohatera.mjs' }, scene: 0, scenes: [{ nodes: [nB + 1] }], nodes, skins: [{ joints: BONES.map((_, i) => i), inverseBindMatrices: 6, skeleton: 0 }],
  materials: [{ name: 'Blank', pbrMetallicRoughness: { baseColorFactor: [0.72, 0.75, 0.8, 1], metallicFactor: 0, roughnessFactor: 0.55 } }],
  meshes: [{ name: 'Cialo', primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2, JOINTS_0: 3, WEIGHTS_0: 4 }, indices: 5, material: 0 }] }, { name: 'Twarz', primitives: [{ attributes: { POSITION: 7, NORMAL: 8, TEXCOORD_0: 9 }, indices: 10, material: 0 }] }], accessors: acc, bufferViews: views, buffers: [{ byteLength: off }] };
let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 32)]); const bin = Buffer.concat(parts), head = Buffer.alloc(20), h2 = Buffer.alloc(8);
head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + bin.length, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4e4f534a, 16); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x004e4942, 4);
const glb = Buffer.concat([head, js, h2, bin]);
fs.writeFileSync(OUT, `// Neutralny bohater (siatka + szkielet, GLB w base64) – plik tworzy narzedzia/rzezba-bohatera.mjs\nexport default '${glb.toString('base64')}';\n`);
console.log('kości:', nB, ' GLB:', (glb.length / 1024).toFixed(0), 'KB');
