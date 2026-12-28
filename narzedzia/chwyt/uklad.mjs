// Układanie dłoni na broni: szuka miejsca nadgarstka, obrotu dłoni i zgięć wszystkich stawów tak, żeby skóra dotykała broni i w nią nie wchodziła.
// Ocena działa na całej siatce dłoni (skinning jak w grze), a stawy mają ludzkie granice i naturalne zależności między zgięciami.
import { KOSCI, F0, P0, cross, dot } from './dlon.mjs';

const n3 = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, st = Math.PI / 180;
export const mnoz = (A, B) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return o; };
export const raz = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
const os = (u, f) => { const [x, y, z] = u, c = Math.cos(f), s = Math.sin(f), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; };
const wekt = (v) => { const f = Math.hypot(...v); return f < 1e-9 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : os(v.map((x) => x / f), f); };
const baza = (F, P) => { F = n3(F); const k = dot(P, F); P = n3(P.map((v, i) => v - F[i] * k)); const Z = cross(F, P); return [F[0], P[0], Z[0], F[1], P[1], Z[1], F[2], P[2], Z[2]]; };
const trans = (A) => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
export const obrotDloni = (F, P) => mnoz(baza(F, P), trans(baza(F0, P0)));
export const doQ = (m) => {
  const [a, b, c, d, e, f, g, h, i] = m, t = a + e + i; let q;
  if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); q = [(h - f) * s, (c - g) * s, (d - b) * s, 0.25 / s]; } else if (a > e && a > i) { const s = 2 * Math.sqrt(1 + a - e - i); q = [0.25 * s, (b + d) / s, (c + g) / s, (h - f) / s]; }
  else if (e > i) { const s = 2 * Math.sqrt(1 + e - a - i); q = [(b + d) / s, 0.25 * s, (f + h) / s, (c - g) / s]; } else { const s = 2 * Math.sqrt(1 + i - a - e); q = [(c + g) / s, (f + h) / s, 0.25 * s, (d - b) / s]; }
  return q;
};

// ---- zmienne: 3 miejsce, 3 obrót, 4 palce x (nasada, środek, koniec, rozstaw), kciuk: 3 obroty nasady i 2 zgięcia ----
export const NZ = 27;
const Z = [0, 0, 1], SIGMA = [...Array(3).fill(0.012), ...Array(3).fill(0.16), ...Array(4).fill([0.3, 0.35, 0.25, 0.06]).flat(), 0.3, 0.3, 0.3, 0.25, 0.25];
// kierunek kciuka podany względem dłoni (palce, wnętrze, bok kciuka) -> obrót jego nasady
export function kciukW(D, kier) { const d = n3(D.staw[14].map((v, c) => v - D.staw[13][c])), T = cross(F0, P0), c = n3([0, 1, 2].map((i) => kier[0] * F0[i] + kier[1] * P0[i] + kier[2] * T[i])), o = cross(d, c), s = Math.hypot(...o); return s < 1e-6 ? [0, 0, 0] : o.map((v) => v / s * Math.atan2(s, dot(d, c))); }
export function luzna(k = [0, 0, 0], wsk = [-0.5, -0.7, -0.4, 0]) { return [0, 0, 0, 0, 0, 0, ...[wsk, [-0.6, -0.8, -0.45, 0], [-0.65, -0.8, -0.5, 0], [-0.7, -0.8, -0.5, 0]].flat(), ...k, 0.1, 0.1]; }

export function uklad(D, spec, sdf) {
  const { staw, W, osK, opuszki, konce } = D, sk = spec.skala, R0 = obrotDloni(spec.F, spec.P), nW = W.length, wy = new Float64Array(nW * 3), od = new Float64Array(nW), lustro = spec.lewa ? -1 : 1;
  const waga = W.map((v) => v.w), rest = W.map((v) => v.w.map(([k]) => v.p.map((x, c) => x - staw[k][c]))), G = new Array(16), J = new Array(16);
  // stawy i kości w układzie broni
  function stawy(x) {
    const R = mnoz(wekt([x[3], x[4], x[5]]), R0), T = [spec.p[0] + x[0], spec.p[1] + x[1], spec.p[2] + x[2]]; G[0] = R; J[0] = T;
    const dodaj = (k, r, lok) => { const d = raz(G[r], staw[k].map((v, c) => (v - staw[r][c]) * sk)); J[k] = [J[r][0] + d[0], J[r][1] + d[1], J[r][2] + d[2]]; G[k] = mnoz(G[r], lok); };
    for (let f = 0; f < 4; f++) { const o = 6 + f * 4, k = 1 + f * 3; dodaj(k, 0, mnoz(os(P0, x[o + 3]), os(Z, x[o]))); dodaj(k + 1, k, os(Z, x[o + 1])); dodaj(k + 2, k + 1, os(Z, x[o + 2])); }
    dodaj(13, 0, wekt([x[22], x[23], x[24]])); dodaj(14, 13, os(osK, x[25])); dodaj(15, 14, os(osK, x[26]));
  }
  const koniec = (i) => { const k = [3, 6, 9, 12, 15][i], d = raz(G[k], konce[i].map((v) => v * sk)); return [J[k][0] + d[0], J[k][1] + d[1], J[k][2] + d[2]]; };
  function skora(x) {
    stawy(x);
    for (let i = 0; i < nW; i++) {
      let a = 0, b = 0, c = 0; const w = waga[i], r = rest[i];
      for (let q = 0; q < w.length; q++) { const k = w[q][0], s = w[q][1], v = r[q], g = G[k], j = J[k], vx = v[0] * sk, vy = v[1] * sk, vz = v[2] * sk; a += s * (g[0] * vx + g[1] * vy + g[2] * vz + j[0]); b += s * (g[3] * vx + g[4] * vy + g[5] * vz + j[1]); c += s * (g[6] * vx + g[7] * vy + g[8] * vz + j[2]); }
      wy[i * 3] = a; wy[i * 3 + 1] = b; wy[i * 3 + 2] = c; od[i] = sdf(a * lustro, b, c);
    }
  }
  const minG = (lista) => { let m = 1; for (const i of lista) if (od[i] < m) m = od[i]; return m; };
  // strefy wnętrza dłoni: kłąb kciuka, kłąb małego palca, poduszki pod palcami, środek
  const Zs = cross(F0, P0), dl = opuszki[0].map((i) => [i, dot(W[i].p, F0), dot(W[i].p, Zs)]);
  const strefy = { klab: dl.filter(([, f, z]) => f > 0.012 && f < 0.05 && z > 0.006), maly: dl.filter(([, f, z]) => f > 0.012 && f < 0.05 && z < -0.006), poduszki: dl.filter(([, f]) => f > 0.056), srodek: dl.filter(([, f, z]) => f > 0.03 && f < 0.062 && Math.abs(z) < 0.02) };
  for (const k in strefy) strefy[k] = strefy[k].map((x) => x[0]);
  strefy.siodlo = W.map((v, i) => [v, i]).filter(([v]) => (v.kosc === 0 || v.kosc === 13) && dot(v.n, Zs) > 0.35 && dot(v.p, F0) > 0.03 && dot(v.p, F0) < 0.075).map(([, i]) => i);   // między kciukiem a palcem wskazującym
  const prz = spec.przedramie && n3(spec.przedramie);
  const cm = (v, c) => { const d = [0, 1, 2].map((k) => v[k] - c[k]); return Math.hypot(...d); };
  const luka = (g, s = 0.006) => { const v = Math.max(0, g - 0.0004) / s; return v < 1 ? v * v : 2 * v - 1; };
  const odc = (p1, q1, p2, q2) => {                                     // odległość dwóch odcinków
    const d1 = q1.map((v, i) => v - p1[i]), d2 = q2.map((v, i) => v - p2[i]), r = p1.map((v, i) => v - p2[i]), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), dn = a * e - b * b; let s = dn > 1e-12 ? Math.min(1, Math.max(0, (b * f - c * e) / dn)) : 0, t = (b * s + f) / e;
    if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); } return Math.hypot(...[0, 1, 2].map((i) => p1[i] + d1[i] * s - p2[i] - d2[i] * t));
  };
  const GR = [0.0108, 0.0098, 0.0092].map((v) => v * sk), GRK = [0.0125, 0.0122, 0.0112].map((v) => v * sk), wag = { wch: 1, palce: [1, 1, 1, 1], kciuk: 1, wyg: 1, rozs: 1, ...spec.wagi };
  function ocena(x, rozpisz) {
    skora(x); const S = {}; let s = 0; const dod = (n, v) => { s += v; if (rozpisz) S[n] = (S[n] || 0) + v; };
    let wch = 0, mx = 0; for (let i = 0; i < nW; i++) { const d = -od[i] - 0.0006; if (d > 0) { wch += Math.min(d, 0.012) ** 2 * 1e6 + d * 300; if (d > mx) mx = d; } } dod('wchodzi', (wch * 0.05 + (mx * 1000) ** 2 * 0.6) * wag.wch);
    if (spec.sufit) { let y = -1; for (let i = 0; i < nW; i++) if (wy[i * 3 + 1] > y) y = wy[i * 3 + 1]; const v = Math.max(0, y - spec.sufit) / 0.004; dod('celownik', 2 * v * v); }   // nic nie zasłania linii celowania
    for (const k in spec.styk || {}) dod('dłoń', spec.styk[k] * luka(minG(strefy[k])));
    for (let f = 0; f < 4; f++) { const wf = wag.palce[f], c = (spec.czlony && spec.czlony[f]) || [0.5, 0.8, 1.3]; for (let i = 0; i < 3; i++) if (c[i]) dod('palce', wf * c[i] * luka(minG(opuszki[1 + f * 3 + i]))); }
    const kc = spec.kciukCzlony || [0.1, 0.5, 1.2]; for (let i = 0; i < 3; i++) if (kc[i]) dod('kciuk', wag.kciuk * kc[i] * luka(minG(opuszki[13 + i])));
    // cele: czubki palców w wybranych miejscach, wymagana strona broni
    for (const c of spec.cele || []) { const p = c.opuszka ? srodekOp(c.opuszka) : c.staw ? J[c.staw] : koniec(c.palec); const v = cm(p, c.p) / (c.r || 0.01); dod('cele', c.w * (v < 1 ? v * v : 2 * v - 1)); }
    for (const c of spec.strona || []) { const p = c.staw ? J[c.staw] : koniec(c.palec), v = dot(p, c.n) - c.d; if (v < 0) dod('strona', c.w * (v / 0.01) ** 2); }
    // wygoda: granice stawów, koniec zgina się razem ze środkiem, sąsiednie palce podobnie
    const g = (v, a, b, k = 60) => (v < a ? (a - v) ** 2 * k : v > b ? (v - b) ** 2 * k : 0);
    for (let f = 0; f < 4; f++) {
      const o = 6 + f * 4, [a, b, c, r] = [x[o], x[o + 1], x[o + 2], x[o + 3]]; let w = g(a, -1.45, 0.2) + g(b, -1.75, -0.04) + g(c, -1.15, 0) + g(r, -0.2, 0.2, 200);
      w += (c - 0.62 * b) ** 2 * 0.35 + (a + 0.55) ** 2 * 0.03 + r * r * (spec.szpary ? 1.5 : 4); if (f) { const p = o - 4, k = f === 1 && spec.wskOsobno ? 0.05 : spec.razem ? 2.2 : 0.45; w += k * ((a - x[p]) ** 2 + 0.6 * (b - x[p + 1]) ** 2) + (spec.szpary ? 0.3 : 2) * (r - x[p + 3]) ** 2; } dod('wygoda', w * wag.wyg);
    }
    const kz = spec.kciuk0 || [0, 0, 0]; dod('wygoda', wag.wyg * (0.5 * ((x[22] - kz[0]) ** 2 + (x[23] - kz[1]) ** 2 + (x[24] - kz[2]) ** 2) + g(Math.hypot(x[22], x[23], x[24]), 0, 0.95, 30) + g(x[25], -0.35, 0.95) + g(x[26], -0.35, 1.1) + 0.25 * (x[26] - x[25]) ** 2 + 0.1 * x[25] ** 2));
    const wo = spec.wObrot || 3; dod('ułożenie', wo * (x[3] ** 2 + x[4] ** 2 + x[5] ** 2) + (spec.wMiejsce || 0.3) * (Math.hypot(x[0], x[1], x[2]) / 0.01) ** 2);
    // nadgarstek: dłoń w przedłużeniu przedramienia, zgięta najwyżej o tyle, ile jest wygodne
    if (spec.przedramie) { const kt = Math.acos(Math.max(-1, Math.min(1, dot(raz(G[0], F0), prz)))), v = Math.max(0, kt - (spec.nadg || 0.45)); dod('nadgarstek', (spec.wNadg || 9) * v * v);
      // zgięcie w bok (ku kciukowi lub małemu palcowi) wygląda jak złamanie, więc ma dużo ciaśniejszą granicę niż zgięcie dłoni w przód i w tył
      if (spec.bok != null) { const b = Math.max(0, Math.abs(Math.asin(dot(raz(G[0], Zs), prz))) - spec.bok), f = Math.max(0, Math.abs(Math.asin(dot(raz(G[0], P0), prz))) - (spec.wprzod ?? 0.35)); dod('nadgarstek', 120 * b * b + 60 * f * f); } }
    // palce nie przenikają się nawzajem
    const os4 = [0, 1, 2, 3].map((f) => [J[1 + f * 3], J[2 + f * 3], J[3 + f * 3], koniec(f)]), kk = [J[13], J[14], J[15], koniec(4)]; let ko = 0;
    for (let f = 0; f < 3; f++) for (let i = 0; i < 3; i++) for (let j = Math.max(0, i - 1); j <= Math.min(2, i + 1); j++) { const d = (GR[i] + GR[j]) * 0.86 - odc(os4[f][i], os4[f][i + 1], os4[f + 1][j], os4[f + 1][j + 1]); if (d > 0) ko += (d * 1000) ** 2; }
    for (let f = 0; f < 4; f++) for (let i = 0; i < 3; i++) for (let j = 1; j < 3; j++) { const d = (GR[i] + GRK[j]) * 0.88 - odc(os4[f][i], os4[f][i + 1], kk[j], kk[j + 1]); if (d > 0) ko += (d * 1000) ** 2 * 1.3; }
    dod('palce w palcach', ko * 0.12);
    // sąsiednie palce leżą przy sobie, bez szpar i wachlarza
    if (spec.szpary) { let sz = 0; for (let f = spec.wskOsobno ? 1 : 0; f < 3; f++) for (let i = 0; i < 3; i++) { const d = (odc(os4[f][i], os4[f][i + 1], os4[f + 1][i], os4[f + 1][i + 1]) - GR[i] * 1.8) * 1000; if (d > 0) sz += Math.min(d * d, 12 * d) * [0.3, 0.7, 1][i]; } dod('szpary', sz * 0.05 * spec.szpary); }
    return rozpisz ? { s, S, mx: mx + 0.0006 } : s;
  }
  function srodekOp(k) { let a = 0, b = 0, c = 0; const l = opuszki[k]; for (const i of l) { a += wy[i * 3]; b += wy[i * 3 + 1]; c += wy[i * 3 + 2]; } return [a / l.length, b / l.length, c / l.length]; }
  // wynik dla gry: miejsce i obrót dłoni w układzie broni, obroty 15 stawów; lewa dłoń odbita z powrotem
  function wynik(x) {
    stawy(x); const q = (m) => { const r = doQ(m); return (lustro < 0 ? [r[0], -r[1], -r[2], r[3]] : r).map((v) => +v.toFixed(4)); }, lok = [];
    for (let f = 0; f < 4; f++) { const o = 6 + f * 4; lok.push(q(mnoz(os(P0, x[o + 3]), os(Z, x[o]))), q(os(Z, x[o + 1])), q(os(Z, x[o + 2]))); } lok.push(q(wekt([x[22], x[23], x[24]])), q(os(osK, x[25])), q(os(osK, x[26])));
    return { p: [J[0][0] * lustro, J[0][1], J[0][2]].map((v) => +v.toFixed(5)), q: q(G[0]), k: lok };
  }
  // największe wejście w broń i luka przy każdym członie, w mm
  function raport(x) { skora(x); const mm = (v) => +(v * 1000).toFixed(1); let gl = 0, ile = 0, gdz = -1; for (let i = 0; i < nW; i++) { if (-od[i] > gl) { gl = -od[i]; gdz = i; } if (od[i] < -0.0015) ile++; } return { wejscie: mm(gl), gdzie: gdz < 0 ? '' : KOSCI[W[gdz].kosc], ponad15: ile, palce: [0, 1, 2, 3, 4].map((f) => [0, 1, 2].map((i) => mm(minG(opuszki[1 + f * 3 + i])))), strefy: Object.fromEntries(Object.entries(strefy).map(([k, l]) => [k, mm(minG(l))])) }; }
  return { ocena, wynik, raport, skora, wy, stawy, koniec, J };
}

// CMA-ES z pełną macierzą kowariancji: dobry w szukaniu bez pochodnych przy ~30 zmiennych
export function szukaj(f, x0, sig, ileGen, ziarno = 1, L = 22, sig0 = 1) {
  const N = x0.length; let s = ziarno * 7919 + 13; const los = () => (s = (s * 48271) % 2147483647) / 2147483647, gauss = () => Math.sqrt(-2 * Math.log(los() + 1e-12)) * Math.cos(2 * Math.PI * los());
  const mu = L >> 1, w = Array.from({ length: mu }, (_, i) => Math.log(mu + 0.5) - Math.log(i + 1)), sw = w.reduce((a, b) => a + b); for (let i = 0; i < mu; i++) w[i] /= sw; const me = 1 / w.reduce((a, b) => a + b * b, 0);
  const cc = (4 + me / N) / (N + 4 + 2 * me / N), cs = (me + 2) / (N + me + 5), c1 = 2 / ((N + 1.3) ** 2 + me), cm = Math.min(1 - c1, 2 * (me - 2 + 1 / me) / ((N + 2) ** 2 + me)), dm = 1 + 2 * Math.max(0, Math.sqrt((me - 1) / (N + 1)) - 1) + cs, chi = Math.sqrt(N) * (1 - 1 / (4 * N) + 1 / (21 * N * N));
  let m = x0.map((v, i) => v / sig[i]), sg = sig0, pc = new Float64Array(N), ps = new Float64Array(N), C = Array.from({ length: N }, (_, i) => { const r = new Float64Array(N); r[i] = 1; return r; }), A = C.map((r) => Float64Array.from(r)), naj = [Infinity, x0], prog = Infinity, ost = 0;
  const chol = () => { for (let i = 0; i < N; i++) for (let j = 0; j <= i; j++) { let q = C[i][j]; for (let k = 0; k < j; k++) q -= A[i][k] * A[j][k]; A[i][j] = i === j ? Math.sqrt(Math.max(q, 1e-14)) : q / A[j][j]; } };
  for (let g = 0; g < ileGen; g++) {
    if (g % 4 === 0) chol(); const pop = [];
    for (let l = 0; l < L; l++) { const z = Array.from({ length: N }, gauss), y = new Array(N); for (let i = 0; i < N; i++) { let q = 0; for (let k = 0; k <= i; k++) q += A[i][k] * z[k]; y[i] = q; } const x = m.map((v, i) => (v + sg * y[i]) * sig[i]), o = f(x); pop.push([o, y, z]); if (o < naj[0]) naj = [o, x]; }
    pop.sort((a, b) => a[0] - b[0]); const yw = new Float64Array(N), zw = new Float64Array(N); for (let i = 0; i < mu; i++) for (let k = 0; k < N; k++) { yw[k] += w[i] * pop[i][1][k]; zw[k] += w[i] * pop[i][2][k]; }
    m = m.map((v, i) => v + sg * yw[i]); let np = 0; const a = Math.sqrt(cs * (2 - cs) * me); for (let i = 0; i < N; i++) { ps[i] = (1 - cs) * ps[i] + a * zw[i]; np += ps[i] ** 2; } np = Math.sqrt(np);
    const h = np / Math.sqrt(1 - (1 - cs) ** (2 * (g + 1))) < (1.4 + 2 / (N + 1)) * chi ? 1 : 0, b = h * Math.sqrt(cc * (2 - cc) * me); for (let i = 0; i < N; i++) pc[i] = (1 - cc) * pc[i] + b * yw[i];
    for (let i = 0; i < N; i++) for (let j = 0; j <= i; j++) { let q = 0; for (let k = 0; k < mu; k++) q += w[k] * pop[k][1][i] * pop[k][1][j]; C[i][j] = C[j][i] = (1 - c1 - cm) * C[i][j] + c1 * pc[i] * pc[j] + cm * q; }
    sg *= Math.exp((cs / dm) * (np / chi - 1)); if (sg < 1e-4) break; if (naj[0] < prog * 0.997) { prog = naj[0]; ost = g; } else if (g - ost > 90) break;   // od 90 pokoleń bez poprawy
  }
  return naj;
}
export { SIGMA };
