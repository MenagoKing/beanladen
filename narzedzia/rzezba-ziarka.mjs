// Rzeźba Ziarka, maskotki BEANLADEN (ziarno kawy w butach): ciało z gładko łączonych brył (SDF) -> jedna spójna siatka -> szkielet -> GLB.
// Uruchomienie: node narzedzia/rzezba-ziarka.mjs   (zapisuje zrodla/ziarek-glb.js; potem npm run build)
// Układ: metry, wzrost 1,80, y w górę, przód postaci w stronę -Z, prawa ręka po stronie +X. Poza spoczynkowa: A.
// Nazwy kości jak w Unreal/Fortnite (pelvis, spine_01, clavicle_r, upperarm_r …), więc animacje z tego świata łatwo dopasować.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MeshoptSimplifier } from 'meshoptimizer';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'zrodla', 'ziarek-glb.js');
const TRIS = 14000, DLONIE = 7000, SZYBKO = process.argv.includes('--szybko'), H = SZYBKO ? 0.00625 : 0.004;   // --szybko: rzadsza siatka do podglądu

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
const SH = [0.140, 1.295, 0.004], EL = add(SH, mul(D, 0.235)), WR = add(add(EL, mul(D, 0.215)), [0, 0, -0.010]);
const HS = 0.78;                                                                     // wielkość dłoni
const hp = (a, b, c) => ((a *= HS), (b *= HS), (c *= HS), 0) || add(WR, add(add(mul(D, a), mul(N, b)), mul(Zf, c)));       // punkt dłoni: wzdłuż, do wnętrza, do przodu
const FING = [];
for (const [name, a, c, ls, r, spl] of [['index', 0.092, 0.0400, [0.040, 0.026, 0.021], 0.0095, 0.09], ['middle', 0.097, 0.0135, [0.044, 0.029, 0.022], 0.0098, 0.025], ['ring', 0.093, -0.0130, [0.041, 0.027, 0.021], 0.0094, -0.04], ['pinky', 0.084, -0.0385, [0.033, 0.021, 0.018], 0.0086, -0.11]]) {
  let p = hp(a, 0.001, c); const J = [p]; let ang = 0.10;
  for (const l of ls) { const d = nrm(add(add(mul(D, Math.cos(ang)), mul(N, Math.sin(ang))), mul(Zf, spl))); p = add(p, mul(d, l * HS)); J.push(p); ang += 0.18; }
  FING.push({ name, J, r: r * HS });
}
{ const d1 = nrm(add(add(mul(D, 0.62), mul(N, 0.34)), mul(Zf, 0.68))), d2 = nrm(add(add(mul(D, 0.82), mul(N, 0.34)), mul(Zf, 0.42))), d3 = nrm(add(add(mul(D, 0.92), mul(N, 0.36)), mul(Zf, 0.2)));
  const J = [hp(0.022, 0.008, 0.032)]; for (const [d, l] of [[d1, 0.046], [d2, 0.034], [d3, 0.026]]) J.push(add(J[J.length - 1], mul(d, l * HS)));
  FING.push({ name: 'thumb', J, r: 0.0136 * HS }); }
// staw biodrowy leży w połowie wysokości pośladka (nie w kroku): pośladek i pachwina idą wtedy za udem, zamiast wisieć pod miednicą
const HIP = [0.068, 0.870, 0.002], KN = [0.084, 0.460, -0.006], AN = [0.092, 0.115, 0.014], BALL = [0.104, 0.030, -0.090];
const BONES = [['pelvis', null, [0, 0.90, 0]], ['spine_01', 'pelvis', [0, 0.98, 0]], ['spine_02', 'spine_01', [0, 1.07, 0]], ['spine_03', 'spine_02', [0, 1.17, 0]], ['neck_01', 'spine_03', [0, 1.345, 0]], ['head', 'neck_01', [0, 1.42, 0]]];
for (const [s, k] of [['_r', 1], ['_l', -1]]) {
  const m = (p) => [p[0] * k, p[1], p[2]], B = (n, par, p) => BONES.push([n + s, par, m(p)]);
  B('clavicle', 'spine_03', [0.025, 1.315, 0]); B('upperarm', 'clavicle' + s, SH); B('lowerarm', 'upperarm' + s, EL); B('hand', 'lowerarm' + s, WR);
  for (const f of FING) for (let i = 0; i < 3; i++) B(`${f.name}_0${i + 1}`, i ? `${f.name}_0${i}${s}` : 'hand' + s, f.J[i]);
  B('thigh', 'pelvis', HIP); B('calf', 'thigh' + s, KN); B('foot', 'calf' + s, AN); B('ball', 'foot' + s, BALL);
}
// Kości pomocnicze (nazwa_pol): leżą w stawie i obracają się o połowę obrotu swojej kości (ustawia je gra, zrodla/bohater.js).
// Zgięcie rozkłada się wtedy na dwa mniejsze, więc biodro, bark, kolano i łokieć nie zapadają się i nie łamią przy mocnym zgięciu.
const POL = [['thigh', 'pelvis'], ['upperarm', 'clavicle'], ['calf', 'thigh'], ['lowerarm', 'upperarm'], ['hand', 'lowerarm']];
for (const s of ['_r', '_l']) for (const [c, par] of POL) BONES.push([c + '_pol' + s, par === 'pelvis' ? par : par + s, BONES.find((b) => b[0] === c + s)[2]]);
const BI = new Map(BONES.map((b, i) => [b[0], i])), nB = BONES.length;

// ---------------- ciało: grupy brył [funkcja, gładkość łączenia, kość] (liczone dla |x|) ----------------
const armAx = [D, N, [0, 0, 1]], FA = mix(EL, WR, 0.3);
// Proporcje: gładka, jajowata głowa, szersze barki, płaska klatka w jednej linii z brzuchem (bez wypukłości), wąska pod pachami, żeby ręka miała miejsce przy tułowiu; barki robi sam obojczyk, sprężyste nogi i duże buty.
const TORSO = [
  [ell([0, 1.205, 0.005], [0.108, 0.132, 0.079]), 0, 'spine_03'],
  [cone([0.0, 1.325, 0.0], [0.122, 1.295, 0.004], 0.048, 0.044), 0.06, 'clavicle'],
  // wypełnienie góry klatki i góry pleców: bez niego tułów pod szyją był płytszy niż brzuch (kształt butelki) i wyglądał chudo.
  // Bryła jest płaska z przodu i z tyłu (nie wybrzusza klatki) i kończy się przed pachą, więc miejsce pod ręką zostaje.
  [rbox([0, 1.272, 0.004], [0.052, 0.026, 0.030], 0.042, [[1, 0, 0], [0, 1, 0], [0, 0, 1]]), 0.025, 'spine_03'],
  [ell([0, 1.070, 0.002], [0.100, 0.150, 0.076]), 0.08, 'spine_02'],
  [ell([0, 0.970, 0.002], [0.097, 0.120, 0.075]), 0.08, 'spine_01'],
  [ell([0, 0.900, 0.002], [0.108, 0.100, 0.083]), 0.06, 'pelvis'],
];
// Kończyny to ciągłe, równo zwężane rury: kolejne odcinki mają w stawie ten sam promień i prawie zerowe łączenie, więc nic nie puchnie.
const LEG = [[cone([0.068, 0.84, 0.002], KN, 0.050, 0.041), 0, 'thigh'], [cone(KN, AN, 0.041, 0.036), 0.002, 'calf']];
const FOOT = [
  [cone(AN, [0.093, 0.050, 0.016], 0.036, 0.046), 0, 'foot'],
  [cone([0.093, 0.048, 0.012], [0.104, 0.043, -0.090], 0.046, 0.042), 0.018, 'foot'],
  [ell([0.106, 0.044, -0.112], [0.055, 0.045, 0.066]), 0.03, 'ball'],
];
// Ręka zwęża się równo aż do dłoni, bez zgrubienia w nadgarstku: przedramię przy dłoni robi się owalne (cieńsze w stronę wnętrza dłoni),
// nasada dłoni ma w nadgarstku ten sam przekrój, a dłoń rozszerza się dopiero ku palcom. t: odległość wzdłuż ręki od nadgarstka.
const owal = (f, s0, s1, t0, t1) => (p) => { const q = sub(p, WR), n = dot(q, N), k = s0 + (s1 - s0) * st(t0, t1, dot(q, D)); return f(add(p, mul(N, n / k - n))) * Math.min(s0, s1); };
const zwez = (f, s0, s1, t0, t1) => (p) => { const q = sub(p, WR), z = dot(q, Zf), k = s0 + (s1 - s0) * st(t0, t1, dot(q, D)); return f(add(p, mul(Zf, z / k - z))) * Math.min(s0, s1); };
const ARM = [
  [cone(SH, EL, 0.0405, 0.033), 0, 'upperarm'], [owal(cone(EL, WR, 0.033, 0.0252), 1, 0.85, -0.13, 0), 0.002, 'lowerarm'],
];
// Dłoń: przy nadgarstku węższa i grubsza, ku palcom szersza i cieńsza, aż do grubości palców. Bez tego palce wychodziły z grubego klocka i przy kostkach robił się próg.
const DLON0 = rbox(hp(0.055, 0.001, 0.001), [0.0225, 0.0052, 0.0265], 0.0125, armAx);
const DLON = (p) => { const q = sub(p, WR), t = dot(q, D), n = dot(q, N), z = dot(q, Zf), kn = 1 - 0.38 * st(0.015, 0.075, t), kz = 0.74 + 0.26 * st(0.008, 0.060, t); return DLON0(add(p, add(mul(N, n / kn - n), mul(Zf, z / kz - z)))) * 0.8; };
const HAND = [
  [owal(cone(WR, hp(0.04, 0, 0), 0.0252, 0.0285), 0.85, 0.57, 0, 0.031), 0, 'hand'],
  [DLON, 0.014, 'hand'],
];
// palce osobno: między sąsiednimi zostaje około 3 mm szczeliny, więc kontur rysuje między nimi równą, czystą kreskę (zlane palce dawały poszarpane linie)
const FINGERS = FING.map((f) => [0, 1, 2].map((i) => [cone(f.J[i], f.J[i + 1], f.r * (1.14 - i * 0.04), f.r * (1.10 - i * 0.04)), i ? 0.0015 : 0, `${f.name}_0${i + 1}`]));
const HEAD = [[ell([0, 1.655, 0.0], [0.148, 0.145, 0.140]), 0, 'head'], [ell([0, 1.530, -0.005], [0.138, 0.125, 0.132]), 0.10, 'head']];
const NECK = [[cone([0, 1.320, 0.0], [0, 1.450, 0.0], 0.052, 0.072), 0, 'neck_01']];
const st = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const fold = (g, p) => { let d = 1e9; for (const [f, k] of g) d = d > 1e8 ? f(p) : smin(d, f(p), k); return d; };
function sdf(P) {
  const p = [Math.abs(P[0]), P[1], P[2]]; let d = fold(TORSO, p);
  if (p[1] < 1.12) { d = smin(d, fold(LEG, p), 0.03); if (p[1] < 0.25) d = smax(smin(d, fold(FOOT, p), 0.002), 0.001 - p[1], 0.008); }
  // kciuk wyrasta z dłoni szerokim, miękkim przejściem (bez ostrej bruzdy u nasady, w której kontur zostawiał kreski); pozostałe palce łączą się wąsko
  if (p[0] > 0.05) { d = smin(d, fold(ARM, p), 0.016);
    if (p[0] > 0.38) { let h = fold(HAND, p), f = 1e9; FINGERS.forEach((g, i) => { const q = fold(g, p); if (FING[i].name === 'thumb') h = smin(h, q, 0.020); else f = Math.min(f, q); }); d = smin(d, smin(h, f, 0.006), 0.006); } }
  if (p[1] > 1.18) d = smin(d, smin(fold(HEAD, p), fold(NECK, p), 0.03), 0.03);
  return d;
}
const grad = (p, e = 0.0015) => nrm([sdf([p[0] + e, p[1], p[2]]) - sdf([p[0] - e, p[1], p[2]]), sdf([p[0], p[1] + e, p[2]]) - sdf([p[0], p[1] - e, p[2]]), sdf([p[0], p[1], p[2] + e]) - sdf([p[0], p[1], p[2] - e])]);

// ---------------- siatka: surface nets, tylko bloki przy powierzchni ----------------
const LO = [-0.80, -0.012, -0.25], NX = Math.round(1.6 / H) + 1, NY = Math.ceil(1.824 / H), NZ = Math.ceil(0.456 / H), id = (i, j, k) => (i * NY + j) * NZ + k, V = new Float32Array(NX * NY * NZ).fill(1), at = (i, j, k) => [LO[0] + i * H, LO[1] + j * H, LO[2] + k * H];
// Lupa na dłoni: siatka 4 mm jest za rzadka na palce (szczelina między nimi ma niecałe 4 mm), więc zlewały się nierówno i powierzchnia wychodziła pofałdowana.
// Wokół środka dłoni punkty siatki są ściągane do środka (oczko 1,8 mm), dalej płynnie wracają do zwykłego rozstawu; siatka zostaje jedna i ciągła, bez szwu.
const HC = add(WR, mul(D, 0.079)), LS = 0.45, LR0 = 0.088 / LS, LR1 = 0.33;
const lupa = (g) => { const q = sub([Math.abs(g[0]), g[1], g[2]], HC), r = len(q); if (r >= LR1 || r < 1e-9) return g; let f = LS * r;
  if (r > LR0) { const L = LR1 - LR0, u = (r - LR0) / L, u2 = u * u, u3 = u2 * u; f = (2 * u3 - 3 * u2 + 1) * LS * LR0 + (u3 - 2 * u2 + u) * L * LS + (3 * u2 - 2 * u3) * LR1 + (u3 - u2) * L; }
  const w = add(HC, mul(q, f / r)); return [g[0] < 0 ? -w[0] : w[0], w[1], w[2]]; };
const BS = 8, MID = (NX - 1) / 2;                                                    // liczona jest prawa połowa (x >= 0), lewa to jej odbicie
for (let a = MID; a < NX; a += BS) for (let b = 0; b < NY; b += BS) for (let c = 0; c < NZ; c += BS) {
  const sr = at(a + BS / 2, b + BS / 2, c + BS / 2), wLupie = len(sub(sr, HC)) < LR1 + BS * H, m = sdf(lupa(sr)); if (Math.abs(m) > BS * H * (wLupie ? 5 : 1.7)) { if (m < 0) for (let i = a; i < Math.min(NX, a + BS); i++) for (let j = b; j < Math.min(NY, b + BS); j++) V.fill(-1, id(i, j, c), id(i, j, Math.min(NZ, c + BS) - 1) + 1); continue; }
  for (let i = a; i < Math.min(NX, a + BS); i++) for (let j = b; j < Math.min(NY, b + BS); j++) for (let k = c; k < Math.min(NZ, c + BS); k++) V[id(i, j, k)] = sdf(lupa(at(i, j, k)));
}
for (let i = 0; i < MID; i++) V.copyWithin(id(i, 0, 0), id(NX - 1 - i, 0, 0), id(NX - i, 0, 0));
const cell = new Map(), pos = [], tri = [];
const E12 = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NY - 1; j++) for (let k = 0; k < NZ - 1; k++) {
  const v = []; let s = 0; for (let q = 0; q < 8; q++) { v.push(V[id(i + (q >> 2), j + ((q >> 1) & 1), k + (q & 1))]); if (v[q] < 0) s++; } if (!s || s === 8) continue;
  let c = [0, 0, 0], n = 0; for (const [a, b] of E12) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); c = add(c, mix([a >> 2, (a >> 1) & 1, a & 1], [b >> 2, (b >> 1) & 1, b & 1], t)); n++; }
  let p = lupa(add(at(i, j, k), mul(c, H / n))); for (let r = 0; r < 3; r++) p = sub(p, mul(grad(p), sdf(p) * 0.8));       // dociągnięcie do prawdziwej powierzchni
  cell.set(id(i, j, k), pos.length); pos.push(p);
}
for (const [key] of cell) { const k = key % NZ, j = ((key - k) / NZ) % NY, i = Math.floor(key / (NZ * NY));
  for (const ax of [0, 1, 2]) { const o = [0, 0, 0]; o[ax] = 1; const a = V[id(i, j, k)], b = V[id(i + o[0], j + o[1], k + o[2])]; if (a < 0 === b < 0) continue;
    const u = [0, 0, 0], w = [0, 0, 0]; u[(ax + 1) % 3] = 1; w[(ax + 2) % 3] = 1;
    const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => cell.get(id(i - u[0] * x - w[0] * y, j - u[1] * x - w[1] * y, k - u[2] * x - w[2] * y))); if (q.some((x) => x === undefined)) continue;
    if (a < 0) tri.push(q[0], q[1], q[2], q[0], q[2], q[3]); else tri.push(q[0], q[2], q[1], q[0], q[3], q[2]); } }
console.log('siatka:', pos.length, 'wierzchołków,', tri.length / 3, 'trójkątów');

// ---------------- wagi kości: z której bryły jest dany fragment ciała, potem wygładzone po siatce ----------------
const nV = pos.length, W = new Float32Array(nV * nB), hand = new Uint8Array(nV), ileW = new Uint8Array(nV), ALL = [...TORSO, ...LEG, ...FOOT, ...ARM, ...HAND, ...FINGERS.flat(), ...HEAD, ...NECK];
pos.forEach((P, v) => {
  const p = [Math.abs(P[0]), P[1], P[2]], s = P[0] >= 0 ? '_r' : '_l', ds = ALL.map(([f]) => f(p)), mn = Math.min(...ds); let sum = 0;
  ALL.forEach(([, , bone], i) => { const w = Math.exp(-(ds[i] - mn) / 0.006); if (w < 1e-3) return; const b = BI.get(BI.has(bone) ? bone : bone + s); W[v * nB + b] += w; sum += w; });
  for (let b = 0; b < nB; b++) W[v * nB + b] /= sum; hand[v] = p[0] > WR[0] + 0.01 && p[1] > 0.7 ? 1 : 0;
  // nadgarstek (pierwsze 3 cm dłoni) wygładzany dłużej niż palce: szersze przejście wag, więc przy zgięciu dłoni skóra się nie łamie i kontur nie zostawia kresek
  // w lupie oczka są 2,2 raza mniejsze, więc ta sama szerokość przejścia wymaga około 5 razy więcej kroków
  ileW[v] = !hand[v] ? (len(sub(p, HC)) < 0.10 ? 200 : 70) : dot(sub(p, WR), D) < 0.03 ? 200 : 45;
});
const nb = Array.from({ length: nV }, () => new Set()); for (let i = 0; i < tri.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { nb[tri[i + a]].add(tri[i + b]); nb[tri[i + b]].add(tri[i + a]); }
let A = W, B2 = new Float32Array(W.length);
for (let it = 0; it < 200; it++) { for (let v = 0; v < nV; v++) { const o = v * nB; if (it >= ileW[v]) { for (let b = 0; b < nB; b++) B2[o + b] = A[o + b]; continue; }
  const L = nb[v], c = 0.5 / L.size; for (let b = 0; b < nB; b++) B2[o + b] = A[o + b] * 0.5; for (const n of L) { const q = n * nB; for (let b = 0; b < nB; b++) B2[o + b] += A[q + b] * c; } } [A, B2] = [B2, A]; }

// biodra z pośladkami: szersze, łagodne przejście, żeby przy kucaniu skóra rozciągała się równo zamiast łamać w jednej linii
const szer = pos.map((P) => { const p = [Math.abs(P[0]), P[1], P[2]]; return p[0] < 0.2 && p[1] > 0.72 && p[1] < 1.0 ? 1 : 0; });
for (let it = 0; it < 70; it++) { for (let v = 0; v < nV; v++) { const o = v * nB; if (!szer[v]) { for (let b = 0; b < nB; b++) B2[o + b] = A[o + b]; continue; }
  const L = nb[v], c = 0.5 / L.size; for (let b = 0; b < nB; b++) B2[o + b] = A[o + b] * 0.5; for (const n of L) { const q = n * nB; for (let b = 0; b < nB; b++) B2[o + b] += A[q + b] * c; } } [A, B2] = [B2, A]; }

// każda połowa ciała słucha tylko swojej nogi (wygładzanie przenosiło wagi przez krok na drugie udo)
{ const tr = BI.get('thigh_r'), tl = BI.get('thigh_l'); for (let v = 0; v < nV; v++) { const o = v * nB, t = A[o + tr] + A[o + tl], r = st(-0.012, 0.012, pos[v][0]); A[o + tr] = t * r; A[o + tl] = t * (1 - r); } }

// klatka i plecy nie idą za ramionami: ręce wyciągnięte do broni wypychały skórę przy pachach w dwie wypukłości na piersi
{ const s3 = BI.get('spine_03'); for (let v = 0; v < nV; v++) { const o = v * nB, P = pos[v]; if (P[1] < 1.0 || P[1] > 1.36) continue; const zost = st(0.078, 0.110, Math.abs(P[0])); if (zost >= 1) continue;
  for (const n of ['upperarm', 'lowerarm']) { const b = BI.get(n + (P[0] >= 0 ? '_r' : '_l')), w = A[o + b] * (1 - zost); A[o + b] -= w; A[o + s3] += w; } } }

// przejście rodzic -> kość zamienione na rodzic -> kość pomocnicza -> kość (t: jak bardzo punkt należy już do kości)
const polowa = (rodzice, dzieci) => { const R = rodzice.map((x) => BI.get(x)), Dz = dzieci.map((x) => [BI.get(x), BI.get(x.replace(/(_[rl])$/, '_pol$1'))]);
  for (let v = 0; v < nV; v++) { const o = v * nB; let a = 0, C = 0; for (const b of R) a += A[o + b]; for (const [c] of Dz) C += A[o + c]; if (C < 1e-5 || a < 1e-5) continue;
    const S = a + C, t = C / S, kr = t < 0.5 ? ((1 - 2 * t) * S) / a : 0; for (const b of R) A[o + b] *= kr;
    for (const [c, h] of Dz) { const T = (S * A[o + c]) / C; A[o + h] += (t < 0.5 ? 2 * t : 2 - 2 * t) * T; A[o + c] = (t < 0.5 ? 0 : 2 * t - 1) * T; } } };
polowa(['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_r', 'clavicle_l'], ['thigh_r', 'thigh_l', 'upperarm_r', 'upperarm_l']);
for (const s of ['_r', '_l']) { polowa(['thigh' + s, 'thigh_pol' + s], ['calf' + s]); polowa(['upperarm' + s, 'upperarm_pol' + s], ['lowerarm' + s]); polowa(['lowerarm' + s, 'lowerarm_pol' + s], ['hand' + s]); }

// ---------------- normalne, cieniowanie zagłębień, uproszczenie ----------------
const Nn = pos.map((p) => grad(p)), AO = pos.map((p, v) => { let o = 0; for (const [h, w] of [[0.008, 0.9], [0.02, 0.7], [0.045, 0.5], [0.09, 0.3]]) o += Math.max(0, (h - sdf(add(p, mul(Nn[v], h)))) / h) * w; o = Math.max(0.42, 1 - o * 0.42);
  // przy barku i pasze bez wypalonego cienia: ręka się tam rusza, a stały ciemny pas na plecach wyglądał jak wklęsła łopatka
  // na rękach i dłoniach nic nie jest wypalane: ciemne plamy w nadgarstku i na grzbiecie dłoni wyglądały jak wklęśnięcia, a palce i tak rozdziela kontur
  // klatka i plecy też bez wypalonego cienia: ciemne plamy przy pachach i pas w poprzek pleców wyglądały jak fałdy
  return 1 - (1 - o) * st(0.09, 0.17, len(sub([Math.abs(p[0]), p[1], p[2]], SH))) * (p[1] > 0.7 ? 1 - st(0.17, 0.25, Math.abs(p[0])) : 1) * (1 - st(0.93, 1.0, p[1]) * (1 - st(1.33, 1.38, p[1]))); });
// Wygładzenie klatki i pleców: tułów składa się z kilku brył i na ich stykach zostawały płytkie fale (na sylwetce i w cieniowaniu).
// Powierzchnia tułowia jest uśredniana z sąsiadami (bryła prawie się nie kurczy, bo jest duża i łagodna), a normalne liczone z wygładzonej siatki i też uśredniane.
{ const m = pos.map((p) => st(0.90, 0.98, p[1]) * (1 - st(1.31, 1.36, p[1])) * (1 - st(0.085, 0.125, Math.abs(p[0])))), ids = []; m.forEach((w, v) => { if (w > 0) ids.push(v); });
  const sr = (T, v) => { let c = [0, 0, 0]; for (const n of nb[v]) c = add(c, T[n]); return mul(c, 1 / nb[v].size); };
  for (let it = 0; it < 40; it++) { const nx = ids.map((v) => mix(pos[v], sr(pos, v), 0.5 * m[v])); ids.forEach((v, i) => { pos[v] = nx[i]; }); }
  const acc = new Map(ids.map((v) => [v, [0, 0, 0]]));
  for (let i = 0; i < tri.length; i += 3) { const a = tri[i], b = tri[i + 1], c = tri[i + 2]; if (!acc.has(a) && !acc.has(b) && !acc.has(c)) continue; const n = cross(sub(pos[b], pos[a]), sub(pos[c], pos[a])); for (const v of [a, b, c]) if (acc.has(v)) acc.set(v, add(acc.get(v), n)); }
  for (const v of ids) { let n = nrm(acc.get(v)); if (dot(n, Nn[v]) < 0) n = mul(n, -1); Nn[v] = nrm(mix(Nn[v], n, m[v])); }
  for (let it = 0; it < 30; it++) { const nx = ids.map((v) => nrm(mix(Nn[v], sr(Nn, v), 0.5 * m[v]))); ids.forEach((v, i) => { Nn[v] = nx[i]; }); }
  // Cieniowanie klatki i pleców liczone jak dla gładkiej, owalnej bryły (normalne od osi tułowia), a nie z każdej drobnej nierówności i bruzdy przy pasze:
  // dzięki temu przy rękach wysuniętych do broni na plecach nie robią się ciemne smugi. Sama sylwetka zostaje bez zmian.
  pos.forEach((P, v) => { const prox = nrm([P[0] / 0.105 ** 2, 0, (P[2] - 0.004) / 0.078 ** 2]);
    const w = 0.8 * st(0.90, 0.98, P[1]) * (1 - st(1.29, 1.35, P[1])) * (1 - st(0.115, 0.165, Math.abs(P[0]))) * st(-0.2, 0.4, dot(Nn[v], prox)); if (w > 0) Nn[v] = nrm(mix(Nn[v], prox, w)); });
  console.log('wygładzony tułów:', ids.length, 'wierzchołków'); }
await MeshoptSimplifier.ready;
const attr = new Float32Array(nV * 4); Nn.forEach((n, v) => { const p = pos[v], g = p[1] > 1.44 ? 1.6 : Math.abs(p[0]) > WR[0] && p[1] > 0.7 ? 1.6 : 1; attr.set(mul(n, g), v * 4); attr[v * 4 + 3] = AO[v] * g; });   // twarz i dłonie: gęstsza siatka
// Jedno uproszczenie całej siatki (bez osobnego kawałka na dłonie, którego zablokowany brzeg zostawiał kreskę w poprzek nadgarstka).
// Żeby dłonie zachowały dużo więcej trójkątów niż reszta, upraszczacz dostaje pozycje z dłońmi powiększonymi 3 razy (płynnie, wokół środka dłoni).
const P32 = new Float32Array(pos.flatMap((p) => { const q = sub([Math.abs(p[0]), p[1], p[2]], HC), r = len(q) || 1e-9, w = add(HC, mul(q, (r + 2 * Math.min(r, 0.09)) / r)); return [p[0] < 0 ? -w[0] : w[0], w[1], w[2]]; }));
let [idx] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(tri), P32, 3, attr, 4, [0.012, 0.012, 0.012, 0.004], null, (TRIS + DLONIE) * 3, 0.02, ['Regularize']);
const map = new Map(), order = []; idx = Uint32Array.from(idx, (i) => { if (!map.has(i)) { map.set(i, order.length); order.push(i); } return map.get(i); });
console.log('po uproszczeniu:', order.length, 'wierzchołków,', idx.length / 3, 'trójkątów');
{ let d = 0; for (let i = 0; i < idx.length; i += 3) if (hand[order[idx[i]]] && hand[order[idx[i + 1]]] && hand[order[idx[i + 2]]]) d++; console.log('w tym dłonie:', d, 'trójkątów'); }

// ---------------- twarz: cienki płatek dopasowany do przodu głowy (UV), na nim gra rysuje oczy, brwi i usta ----------------
const TW = { x: 0.118, y0: 1.435, y1: 1.700, n: 40 }, HB = [0, 1.42, 0], fp = [], fn = [], fu = [], fi = [];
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
const json = { asset: { version: '2.0', generator: 'rzezba-ziarka.mjs' }, scene: 0, scenes: [{ nodes: [nB + 1] }], nodes, skins: [{ joints: BONES.map((_, i) => i), inverseBindMatrices: 6, skeleton: 0 }],
  materials: [{ name: 'Blank', pbrMetallicRoughness: { baseColorFactor: [0.72, 0.75, 0.8, 1], metallicFactor: 0, roughnessFactor: 0.55 } }],
  meshes: [{ name: 'Cialo', primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2, JOINTS_0: 3, WEIGHTS_0: 4 }, indices: 5, material: 0 }] }, { name: 'Twarz', primitives: [{ attributes: { POSITION: 7, NORMAL: 8, TEXCOORD_0: 9 }, indices: 10, material: 0 }] }], accessors: acc, bufferViews: views, buffers: [{ byteLength: off }] };
let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 32)]); const bin = Buffer.concat(parts), head = Buffer.alloc(20), h2 = Buffer.alloc(8);
head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + bin.length, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4e4f534a, 16); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x004e4942, 4);
const glb = Buffer.concat([head, js, h2, bin]);
fs.writeFileSync(OUT, `// Ziarek (siatka + szkielet, GLB w base64) – plik tworzy narzedzia/rzezba-ziarka.mjs\nexport default '${glb.toString('base64')}';\n`);
console.log('kości:', nB, ' GLB:', (glb.length / 1024).toFixed(0), 'KB');
