// Wygląd mapy ŚWIĄTYNIA (1v1): zatopiona świątynia w błękitnej jaskini. Różowoszary kamień, granatowe skały, płytka woda z jasnymi
// obwódkami przy każdym kamieniu, słupy ognia, turkusowe kryształy i złote wrota za plecami każdego gracza.
// Miękkie low poly jak w pozostałych nowych mapach (gladkie.js, skaly.js), światło z siatka-swiatla.js. Układ i kolizje
// z zrodla/swiatynia-data.js – grafika siedzi w tych samych bryłach. Strona B to strona A obrócona o 180°; strony różnią się tylko barwą
// chorągwi i klejnotów (A: szkarłat, B: turkus). Na mapie nie ma napisów.
// Mapa ma być lekka: cegły i płyty to same lica (10 trójkątów), woda jest nieprzezroczysta, a wszystkie płomienie, iskry i poświaty
// to jedna siatka. Niebo, mgłę i pyłki dodaje themeSwiatynia w zrodla/klimaty.js.
import * as THREE from 'three';
import { gladkie, ziemia, wygladz, BETON, deska, trawa, wolneOd } from './gladkie.js';
import { kostka, glaz, plyta, agawa } from './skaly.js';
import { M4, V3, rng, mats } from './klimaty.js';
import { X, zeruj, Strona, PI, H2, YAW, hash, pick, smooth, szum, shade, mix, kam, tkan, drew, farba, bal } from './wyspa-rzeczy.js';
import { policzSwiatlo, oswietl } from './siatka-swiatla.js';
import * as W from './swiatynia-data.js';

const { HX, HZ, PLAC, OLT, TOP, BRZEG } = W, SL = V3(...W.SLONCE).normalize();
// ---------------- kolory ----------------
const KAMIEN = ['#a18fa3', '#93829a', '#ae9ba8', '#86768f', '#9b8a9b'], JASNY = ['#bba6ae', '#ae99a6', '#c6b1b4', '#a794a3'], CIEMNY = '#54496a';
const SKALA = ['#6f87ad', '#627aa3', '#7c93b6', '#586f9a'], JASKINIA = ['#41668a', '#375a7e', '#4b7294', '#2e4e72'], KRYSZ = ['#8ff2ff', '#5fdcf2', '#c2fbff'];
const METAL = '#3d3a4c', ZLOTO = '#e0a83e', DREWNO = ['#a4654a', '#94583f', '#b57455'], PAPROC = ['#4fc4bb', '#6ad9cc', '#3aa9a6'], KORONA = ['#2f8582', '#28746f', '#3b9690'], PIEN = ['#b9a85a', '#a8974e'];
const PAL = { 1: { akc: '#b3304c', akc2: '#7d2140', klejnot: '#ff4a5e' }, [-1]: { akc: '#1f939b', akc2: '#176a7a', klejnot: '#4df0ff' } };
const CIEPLO = '#ff9a45', ZIMNO = '#4fd8ff', MAGENTA = '#ff5fb0';

// ---------------- barwa kamienia: ciemniej przy wodzie, ciepły, przetarty wierzch ----------------
const _c = new THREE.Color(), _q = new THREE.Color(), WIERZCH = new THREE.Color('#d8bcb6'), DOL = new THREE.Color('#4a5d8e');
function cieniuj(g, wierzch = 0.35, dol = 0.4) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), t = wierzch * smooth(0.7, 0.97, n.getY(i)), d = dol * smooth(1.1, -0.1, y) * (1 - t), f = 0.95 + 0.07 * Math.sin(n.getX(i) * 3 + n.getZ(i) * 5);
    c.setXYZ(i, (c.getX(i) * f * (1 - t) + WIERZCH.r * t) * (1 - d) + DOL.r * d * 0.8, (c.getY(i) * f * (1 - t) + WIERZCH.g * t) * (1 - d) + DOL.g * d * 0.8, (c.getZ(i) * f * (1 - t) + WIERZCH.b * t) * (1 - d) + DOL.b * d * 0.8);
  } return g;
}
const st = (S, k, g, c, m, w, d) => cieniuj(kam(() => S.add(k, g, c, m)), w, d);
const blok = (S, k, x0, y0, z0, x1, y1, z1, c, b = 0.05, w, d) => st(S, k, kostka(x1 - x0, y1 - y0, z1 - z0, b), c, M4((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), w, d);
const naSc = (face, at, u, y, o = 0) => { const d = face[1] === '+' ? 1 : -1; return face[0] === 'z' ? M4(u, y, at + o * d, 0, YAW[face]) : M4(at + o * d, y, u, 0, YAW[face]); };
// mur z cegieł: tło cofnięte o 5 cm i same lica cegieł; face: kierunek na zewnątrz, at: płaszczyzna kolizji (nic jej nie przekracza), a..b wzdłuż ściany
function cegly(S, face, at, a, b, y0, y1, rand, { h = 0.46, w = 0.95, pal = KAMIEN, k = 'H', w0 = 0.12 } = {}) {
  if (b - a < 0.05 || y1 - y0 < 0.05) return; st(S, k, new THREE.PlaneGeometry(b - a, y1 - y0), CIEMNY, naSc(face, at, (a + b) / 2, (y0 + y1) / 2, -0.055), 0);
  const n = Math.max(1, Math.round((y1 - y0) / h)), hh = (y1 - y0) / n;
  for (let j = 0; j < n; j++) { let u = a, i = j; while (u < b - 0.01) { let l = w * (0.7 + rand() * 0.6) * (u === a && i % 2 ? 0.55 : 1); if (b - u - l < w * 0.45) l = b - u; st(S, k, deska(l - 0.03, hh - 0.03, 0.03), shade(pick(rand, pal), 0.93 + rand() * 0.14), naSc(face, at, u + l / 2, y0 + hh * (j + 0.5), -rand() * 0.03), w0); u += l; } }
}
// posadzka z prostokątnych płyt (lica do góry) z pominiętymi miejscami
function posadzka(S, x0, z0, x1, z1, y, rand, { a = 1.25, pal = KAMIEN, brak = 0.05, gdzie = null, jasno = 1 } = {}) {
  const n = Math.max(1, Math.round((z1 - z0) / a)), d = (z1 - z0) / n; for (let j = 0; j < n; j++) { let x = x0; while (x < x1 - 0.01) { let l = a * (0.7 + rand() * 0.9); if (x1 - x - l < a * 0.5) l = x1 - x; const cx = x + l / 2, cz = z0 + d * (j + 0.5), p = rand(), t = rand(); if (p > brak && !(gdzie && !gdzie(cx, cz))) st(S, 'R', deska(l - 0.045, d - 0.045, 0.02), shade(pick(rand, pal), (0.94 + t * 0.12) * jasno), M4(cx, y + 0.012, cz, -H2), 0.2, 0); x += l; } }
}
// skalna ściana z dużych, płaskich faset, zawsze cofnięta za płaszczyznę kolizji
function fasety(S, face, at, a, b, y0, y1, rand, { kr = 0.95, gl = 0.3, pal = SKALA, k = 'H', w = 0.3 } = {}) {
  const n = Math.max(1, Math.round((b - a) / kr)), m = Math.max(1, Math.round((y1 - y0) / kr)), P = [], V = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const br = i === 0 || i === n, g = j === 0 || j === m; V.push([a + ((b - a) * (i + (br ? 0 : (rand() - 0.5) * 0.5))) / n - (a + b) / 2, y0 + ((y1 - y0) * (j + (g ? 0 : (rand() - 0.5) * 0.5))) / m, br || g ? (j === m ? 0 : -0.02) : -rand() * gl]); }
  const q = (i, j) => V[i * (m + 1) + j]; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const A = q(i, j), B = q(i + 1, j), C = q(i + 1, j + 1), D = q(i, j + 1); if (rand() < 0.5) P.push(...A, ...B, ...C, ...A, ...C, ...D); else P.push(...A, ...B, ...D, ...B, ...C, ...D); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const o = st(S, k, wygladz(g, 0.16), pick(rand, pal), naSc(face, at, (a + b) / 2, 0), w), c = o.attributes.color; for (let i = 0; i < c.count; i += 3) { const f = 0.8 + rand() * 0.36; for (let e = 0; e < 3; e++) c.setXYZ(i + e, c.getX(i + e) * f, c.getY(i + e) * f, c.getZ(i + e) * f); }
}
const naroza = (S, x0, z0, x1, z1, y1, c, d = 0.09) => { for (const [x, u] of [[x0, -1], [x1, 1]]) for (const [z, v] of [[z0, -1], [z1, 1]]) S.box('R', d, y1 + 0.05, d, c, M4(x + (u * d) / 2, y1 / 2, z + (v * d) / 2)); };   // zasłania szpary w wewnętrznych narożach
// graniasty stożek (obelisk, stalagmit): boki, promień dołu i góry, wysokość; stoi na y = 0
const ostro = (g, kat = 0.3) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.deleteAttribute('normal'); return wygladz(g, kat); };
const slupek = (w0, w1, h) => ostro(new THREE.CylinderGeometry(w1 * 0.7071, w0 * 0.7071, h, 4, 1).rotateY(PI / 4).translate(0, h / 2, 0));
function iglica(rand, r, h, { n = 6, p = 4, spl = 1, krzywo = 0.12, tepo = 0.85 } = {}) {   // nieregularna igła skalna w kole o promieniu r
  const a0 = rand() * 6, dx = (rand() - 0.5) * krzywo * 2, dz = (rand() - 0.5) * krzywo * 2, R = []; for (let j = 0; j < p; j++) { const t = j / (p - 0.25), q = (1 - t) ** tepo; R.push(Array.from({ length: n }, (_, i) => { const a = a0 + ((i + (rand() - 0.5) * 0.4) / n) * 6.283, k = r * q * (0.78 + rand() * 0.22); return [Math.cos(a) * k + dx * r * t, h * t * (j ? 1 + (rand() - 0.5) * 0.12 : 1), (Math.sin(a) * k + dz * r * t) * spl]; })); }
  const P = [], T = [dx * r, h, dz * r * spl]; for (let j = 0; j + 1 < p; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; P.push(...R[j][i], ...R[j + 1][i], ...R[j + 1][k], ...R[j][i], ...R[j + 1][k], ...R[j][k]); } for (let i = 0; i < n; i++) P.push(...R[p - 1][i], ...T, ...R[p - 1][(i + 1) % n]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return wygladz(g, 0.22);
}
const skalka = (S, k, x0, z0, x1, z1, y0, y1, rand, pal = SKALA, o = {}) => st(S, k, glaz(x1 - x0, y1 - y0, z1 - z0, rand, { spod: false, scina: 0.4, gora: 0.22, dol: 0.05, n: 3, b: 0.05, ...o }), pick(rand, pal), M4((x0 + x1) / 2, y0, (z0 + z1) / 2), 0.35);

// ---------------- światła: ogień, kryształy ----------------
let OGNIE = [];                                                                // {v, s} – płomień z iskrami (jedna siatka: swiatelka)
function ogien(S, x, y, z, s = 1, i = 0.9) { OGNIE.push({ v: V3(x, y, z).applyMatrix4(S.T), s }); S.lampa(x, y + 0.35 * s, z, i, { zas: 1.25, h: 2.1 * s, m: 0.2, mig: 0.2, kol: CIEPLO }); }
function misa(S, x, y, z, r, s = 1, i) {                                       // żelazny kosz z żarem
  farba(() => { S.add('D', ostro(new THREE.CylinderGeometry(r, r * 0.55, r * 0.75, 8, 1, true), 0.9), METAL, M4(x, y + r * 0.4, z)); S.add('D', new THREE.TorusGeometry(r, r * 0.12, 4, 8).rotateX(H2), shade(METAL, 1.35), M4(x, y + r * 0.76, z)); });
  S.glow(new THREE.CircleGeometry(r * 0.92, 8), '#ff7a3a', M4(x, y + r * 0.62, z, -H2)); ogien(S, x, y + r * 0.6, z, s, i);
}
function krysztal(S, x, y, z, s, rand, { n = 5, i = 0.9, dir = null, rozrzut = 0.5 } = {}) {
  for (let e = 0; e < n; e++) { const a = rand() * 6.28, h = s * (0.5 + rand() * 0.6) * (e ? 0.75 : 1.15), r = h * 0.15, l = e ? 0.2 + rand() * rozrzut : 0.05, d = s * 0.2 * (e ? 1 : 0), m = M4(x, y, z).multiply(dir || M4(0, 0, 0)).multiply(M4(Math.cos(a) * d, 0, Math.sin(a) * d, Math.sin(a) * l, 0, -Math.cos(a) * l)); S.glow(new THREE.CylinderGeometry(r, r * 0.72, h * 0.72, 5, 1, true), KRYSZ[e % 3], m.clone().multiply(M4(0, h * 0.36, 0))); S.glow(new THREE.ConeGeometry(r, h * 0.3, 5, 1, true), '#eaffff', m.clone().multiply(M4(0, h * 0.87, 0))); }
  const v = V3(0, s * 0.5, 0).applyMatrix4(M4(x, y, z).multiply(dir || M4(0, 0, 0))); S.lampa(v.x, v.y, v.z, i, { zas: 1.2, h: s * 3, m: 0.34, mig: 0.03, kol: ZIMNO });
}
// świecący znak: kwadratowa spirala z listew na ścianie; s: bok, m: środek, przód do +Z
function spirala(S, m, s, kol = '#a7ecff', zw = 9) {
  const g = s / zw, L = []; let x = -s / 2, y = -s / 2, l = zw - 1, d = 0; const D = [[1, 0], [0, 1], [-1, 0], [0, -1]]; for (let i = 0; i < zw - 1 && l > 0; i++) { const n = l; L.push([x + (D[d][0] * n * g) / 2, y + (D[d][1] * n * g) / 2, D[d][0] ? n * g + g * 0.5 : g * 0.5, D[d][1] ? n * g + g * 0.5 : g * 0.5]); x += D[d][0] * n * g; y += D[d][1] * n * g; d = (d + 1) % 4; if (i >= 1 && i % 2 === 0) l -= 2; else if (i === 1) l -= 0; }
  for (const [a, b, w, h] of L) S.glow(new THREE.PlaneGeometry(w, h), kol, m.clone().multiply(M4(a, b, 0.012)));
}

// ---------------- plac, grobla, zejścia ----------------
const stopnie = (S, x0, x1, z0, run, n, y0, y1, rand, pal = JASNY) => { for (let k = 0; k < n; k++) blok(S, 'H', x0, y0(k), z0 + run * k, x1, y1(k), z0 + run * (k + 1), pick(rand, pal), 0.035); };
function plac(S, rand) {
  const otw = [...W.ZEJSCIA, W.W_DRZWI, W.G_DRZWI], L = [[-9.6, -8.2], [-8.2, -5.8], [-5.8, -1.9], [1.9, 3.4], [3.4, 5.8], [5.8, 9.3]];
  for (const [a, b] of L) cegly(S, 'z+', BRZEG, a, b, -0.05, PLAC - 0.02, rand, { h: 0.45, w: 1.15 });
  for (const [a, b] of [[-9.6, -1.95], [1.95, 9.3]]) for (let x = a, n = Math.round((b - a) / 1.2), d = (b - a) / n, i = 0; i < n; i++, x += d) blok(S, 'R', x + 0.015, PLAC - 0.16, BRZEG - 0.45, x + d - 0.015, PLAC + 0.022, BRZEG + 0.0, pick(rand, JASNY), 0.03, 0.4, 0);
  for (const [a, b] of otw) stopnie(S, a, b, BRZEG, W.ZEJ.run, W.ZEJ.n, () => -0.1, (k) => PLAC * (1 - (k + 1) / (W.ZEJ.n + 1)), rand);
  // posadzka placu: płyty rzednące ku ścianom jaskini, na osi szeroki pas jaśniejszych
  posadzka(S, -2.4, -26.6, 2.4, BRZEG - 0.45, PLAC, rand, { a: 1.2, pal: JASNY, brak: 0 });
  for (const s of [-1, 1]) { const a = s < 0 ? -HX : 2.4, b = s < 0 ? -2.4 : HX; posadzka(S, a, -26.6, b, BRZEG - 0.45, PLAC, rand, { a: 1.35, brak: 0, gdzie: (x, z) => szum(x * 0.35 + 5, z * 0.35 + 9) > 0.36 || Math.abs(x) < 4.5 }); }
  // pas płyt pod samą fasadą i czoła progów nad schodkami (bez nich widać było pustkę pod placem)
  { const q = rng(4242); posadzka(S, -HX, -27.6, HX, -26.6, PLAC, q, { a: 1.2, brak: 0 }); for (const [a, b] of otw) { const d = a < -9.6 || a > 9.3; blok(S, 'H', a, -0.1, BRZEG - 0.4, b, d ? PLAC + 0.02 : PLAC - 0.15, BRZEG, pick(q, JASNY), 0.03); } }
  // grobla: cegły po bokach, krawężniki i płyty
  const G = W.GROBLA; for (const [f, x] of [['x-', -G.x], ['x+', G.x]]) { cegly(S, f, x, BRZEG, G.z1, -0.05, PLAC - 0.14, rand, { h: 0.4, w: 1.1 }); const n = 9, d = (G.z1 - BRZEG) / n, x0 = x < 0 ? x : x - 0.34; for (let i = 0; i < n; i++) blok(S, 'H', x0, PLAC - 0.16, BRZEG + d * i + 0.012, x0 + 0.34, PLAC + 0.02, BRZEG + d * (i + 1) - 0.012, pick(rand, JASNY), 0.035, 0.4, 0); }
  posadzka(S, -G.x + 0.34, BRZEG - 0.45, G.x - 0.34, G.z1, PLAC, rand, { a: 1.05, pal: JASNY, brak: 0.02 }); blok(S, 'H', -G.x, 0, G.z1, G.x, G.prog, -W.OLTARZ.z + 0.02, JASNY[2], 0.04);
  st(S, 'H', new THREE.PlaneGeometry(HX * 2 + 0.4, HZ + 0.75 + BRZEG).rotateX(-H2), '#6f6c8e', M4(0, PLAC - 0.01, (BRZEG - HZ - 0.75) / 2), 0.05, 0); st(S, 'H', new THREE.PlaneGeometry(G.x * 2, G.z1 - BRZEG).rotateX(-H2), CIEMNY, M4(0, PLAC - 0.01, (BRZEG + G.z1) / 2), 0, 0);
  for (const [x, z, h] of W.SLUPY) slupOgnia(S, x, z, h, rand); for (const [a, b, c, d, h] of W.MURKI) murek(S, a, b, c, d, PLAC, PLAC + h, rand);
}
function slupOgnia(S, x, z, h, rand) {                                         // słup ze ściętymi bokami i koszem ognia; niski jest złamany
  const w = W.SLUP * 2, c = pick(rand, KAMIEN), n = h > 2; blok(S, 'H', x - W.SLUP, -0.05, z - W.SLUP, x + W.SLUP, 0.42, z + W.SLUP, shade(c, 0.95), 0.05);
  if (n) { st(S, 'H', slupek(w * 0.9, w * 0.68, h - 0.62), c, M4(x, 0.42, z)); blok(S, 'H', x - W.SLUP * 0.94, h - 0.22, z - W.SLUP * 0.94, x + W.SLUP * 0.94, h, z + W.SLUP * 0.94, pick(rand, JASNY), 0.045); for (const [f, dx, dz] of [['z-', 0, -1], ['z+', 0, 1]]) znak(S, M4(x, 1.25, z + dz * (w * 0.395 + 0.018), dz > 0 ? -0.053 : 0.053, f === 'z+' ? 0 : PI), 0.3); misa(S, x, h - 0.02, z, 0.27, 0.95); }
  else { const g = slupek(w * 0.9, w * 0.76, h - 0.42), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) p.setY(i, p.getY(i) - 0.32 * smooth(-0.3, 0.3, p.getX(i) + p.getZ(i) * 0.4)); st(S, 'H', wygladz(g, 0.3), c, M4(x, 0.42, z)); skalka(S, 'D', x + 0.5, z + 0.25, x + 1.15, z + 0.8, -0.05, 0.3, rand, KAMIEN); }
}
const znak = (S, m, s, kol = '#8fdcf2') => { for (const [a, b, w, h] of [[0, 0.42, 1, 0.16], [0, -0.42, 1, 0.16], [0.42, 0, 0.16, 1], [-0.42, 0, 0.16, 0.7], [0, 0, 0.3, 0.3]]) S.glow(new THREE.PlaneGeometry(w * s, h * s), kol, m.clone().multiply(M4(a * s, b * s, 0.006))); };   // kwadratowy znak na kamieniach
// murek z ciosów z nakrywą i słupkami na końcach (blanki)
function murek(S, x0, z0, x1, z1, y0, y1, rand, pal = KAMIEN) {
  const wz = z1 - z0 > x1 - x0, L = wz ? z1 - z0 : x1 - x0, n = Math.max(1, Math.round(L / 0.85)), B = (a, b, p, q, c, o = 0) => (wz ? blok(S, 'H', x0 + o, p, z0 + a, x1 - o, q, z0 + b, c, 0.03) : blok(S, 'H', x0 + a, p, z0 + o, x0 + b, q, z1 - o, c, 0.03));
  for (let i = 0; i < n; i++) { const a = (L * i) / n, b = (L * (i + 1)) / n; B(a + 0.006, b - 0.006, y0 - 0.02, y1 - 0.15, shade(pick(rand, pal), 0.95), 0.03); if (i === 0 || i === n - 1 || i % 2 === 0) B(a + 0.004, b - 0.004, y1 - 0.15, y1, pick(rand, JASNY)); else B(a + 0.004, b - 0.004, y1 - 0.17, y1 - 0.06, pick(rand, JASNY)); }
}

// ---------------- ołtarz z okrągłą bramą ----------------
function oltarz(S, rand) {                                                     // połowa z < 0 (druga to obrót)
  const { x, z, sc, schody: K } = W.OLTARZ, O = [[-x, 0], [-x, -z + sc], [-x + sc, -z], [x - sc, -z], [x, -z + sc], [x, 0]];
  for (let i = 0; i + 1 < O.length; i++) { const [a, b] = O[i], [c, d] = O[i + 1], l = Math.hypot(c - a, d - b), m = M4((a + c) / 2, 0, (b + d) / 2, 0, Math.atan2(-(d - b), c - a) + PI), n = Math.max(1, Math.round(l / 1.05)); st(S, 'H', new THREE.PlaneGeometry(l, OLT), CIEMNY, m.clone().multiply(M4(0, OLT / 2, -0.06)), 0); for (let j = 0; j < 3; j++) for (let e = 0; e < n; e++) st(S, 'H', deska(l / n - 0.03, 0.37, 0.03), shade(pick(rand, KAMIEN), 0.93 + rand() * 0.14), m.clone().multiply(M4(-l / 2 + (l / n) * (e + 0.5), 0.17 + 0.385 * j, -rand() * 0.03))); for (let e = 0; e < n; e++) st(S, 'H', kostka(l / n - 0.02, 0.2, 0.42, 0.035), pick(rand, JASNY), m.clone().multiply(M4(-l / 2 + (l / n) * (e + 0.5), OLT - 0.085, -0.21)), 0.4, 0); }
  // wierzch: pierścienie płyt wokół bramy
  const T = [[0, 0], ...O.slice().reverse()]; { const P = []; for (let i = 1; i + 1 < T.length; i++) P.push(0, 0, 0, T[i][0], 0, T[i][1], T[i + 1][0], 0, T[i + 1][1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); st(S, 'H', wygladz(g), CIEMNY, M4(0, OLT - 0.006, 0), 0, 0); }
  const R = [0.0, 1.25, 2.5, 3.65, 4.55]; for (let j = 0; j + 1 < R.length; j++) { const n = [4, 7, 10, 13][j]; for (let i = 0; i < n; i++) { const a = PI + (PI * i) / n, b = PI + (PI * (i + 1)) / n, f = 0.018 / Math.max(0.6, R[j + 1]), q = (r, t) => [Math.cos(t) * r, Math.sin(t) * r], p = [q(R[j] + 0.02, a + f), q(R[j + 1] - 0.02, a + f), q(R[j + 1] - 0.02, b - f), q(R[j] + 0.02, b - f)]; st(S, 'R', plyta(p, 0.02, 0.02), shade(pick(rand, j % 2 ? KAMIEN : JASNY), 0.96 + rand() * 0.1), M4(0, OLT - 0.004, 0), 0.2, 0); } }
  for (let k = 0; k < K.n; k++) { const d = (K.x1 - x) / K.n; blok(S, 'H', x + d * k, -0.1, -K.z, x + d * (k + 1), OLT * (1 - (k + 1) / (K.n + 1)), K.z, pick(rand, JASNY), 0.035); }
  for (const [a, b, w, h] of W.OBELISK) obelisk(S, a, b, OLT, w, h, rand); for (const [a, b, c, d, h] of W.LAWA) murek(S, a, b, c, d, OLT, OLT + h, rand);
}
function obelisk(S, x, z, y, w, h, rand, zn = 0.36) { blok(S, 'H', x - w / 2, y - 0.02, z - w / 2, x + w / 2, y + 0.34, z + w / 2, pick(rand, KAMIEN), 0.05); const c = pick(rand, KAMIEN), hh = h - 0.34, t = hh * 0.82; st(S, 'H', slupek(w * 0.84, w * 0.62, t), c, M4(x, y + 0.34, z)); st(S, 'H', slupek(w * 0.62, 0.02, hh - t), pick(rand, JASNY), M4(x, y + 0.34 + t, z)); for (const d of [1, -1]) znak(S, M4(x, y + 1.35, z + d * (w * 0.37 + 0.012), -0.05 * d, d > 0 ? 0 : PI), zn); }
function brama(S, rand) {                                                      // pierścień z klinów, ze świecącymi znakami; ten sam z obu stron
  const B = W.BRAMA, y = OLT + B.y, a0 = Math.asin(-B.y / B.R), a1 = PI - a0, n = 13; for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / n + 0.003, b = a0 + ((a1 - a0) * (i + 1)) / n - 0.003, d = B.d - (i % 2 ? 0.05 : 0.0), ro = B.R - (i % 2 ? 0.05 : 0) - rand() * 0.02, q = (r, t) => [Math.cos(t) * r, Math.max(-B.y, Math.sin(t) * r)], st0 = (t) => [Math.cos(t) * B.r, -B.y - 0.03], s = new THREE.Shape([q(B.r, a), ...(i ? [] : [st0(a)]), q(ro, a), q(ro, (a + b) / 2), q(ro, b), ...(i === n - 1 ? [st0(b)] : []), q(B.r, b), q(B.r, (a + b) / 2)].map(([u, v]) => new THREE.Vector2(u, v))), g = new THREE.ExtrudeGeometry(s, { depth: 2 * d - 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.022, bevelOffset: -0.022, bevelSegments: 1 }).translate(0, 0, -d + 0.04); st(S, 'H', ostro(g, 0.5), pick(rand, i % 2 ? KAMIEN : JASNY), M4(0, y, 0), 0.3, 0);
    if (i % 2 === 0) for (const e of [1, -1]) { const t = (a + b) / 2, r = (B.r + B.R) / 2; znak(S, M4(0, y, 0, 0, e > 0 ? 0 : PI).multiply(M4(Math.cos(t) * r, Math.sin(t) * r, d + 0.004, 0, 0, t - H2)), 0.42, i === 6 ? '#ffd27a' : '#8fe6ff'); }
  }
  { const n = 26, q = (rr, i) => { const t = a0 + ((a1 - a0) * i) / n; return new THREE.Vector2(Math.cos(t) * rr, Math.max(-B.y, Math.sin(t) * rr)); }, L = []; for (let i = 0; i <= n; i++) L.push(q(B.R - 0.13, i)); for (let i = n; i >= 0; i--) L.push(q(B.r + 0.07, i)); st(S, 'D', ostro(new THREE.ExtrudeGeometry(new THREE.Shape(L), { depth: 2 * B.d - 0.24, bevelEnabled: false }).translate(0, 0, -B.d + 0.12), 0.5), CIEMNY, M4(0, y, 0), 0, 0); }     // rdzeń: przez szczeliny między klinami nie prześwituje tło
  S.glow(new THREE.TorusGeometry(B.r + 0.012, 0.022, 4, 30, a1 - a0).rotateZ(a0), '#8feaff', M4(0, y, 0)); S.lampa(0, y + B.r - 0.3, 0, 0.6, { zas: 1.2, h: 3.6, m: 0.09, mig: 0.03, kol: ZIMNO });
}

// ---------------- wieża ----------------
function kolumna(S, x, z, y0, y1, r, rand) { const c = pick(rand, KAMIEN); blok(S, 'H', x - r, y0 - 0.02, z - r, x + r, y0 + 0.3, z + r, c, 0.04); blok(S, 'H', x - r, y1 - 0.28, z - r, x + r, y1, z + r, pick(rand, JASNY), 0.04); st(S, 'H', kostka(r * 1.55, y1 - y0 - 0.5, r * 1.55, 0.09), shade(c, 1.04), M4(x, (y0 + y1) / 2, z), 0.3, 0); blok(S, 'D', x - r * 0.88, y1 - 0.42, z - r * 0.88, x + r * 0.88, y1 - 0.27, z + r * 0.88, c, 0.03); }
function wegar(S, face, at, a, b, y0, y1, rand, gr) {                          // ościeże: ciosy po bokach i zwornik, lekko cofnięte; w narożach skosy
  const zn = face === 'z+' || face === 'x-' ? 1 : -1; for (const [u, e] of [[a, zn], [b, -zn]]) st(S, 'D', wygladz(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [0.34 * e, 0], [0, -0.34]].map((p) => new THREE.Vector2(...p))), { depth: gr - 0.06, bevelEnabled: false }), 0.3), pick(rand, JASNY), naSc(face, at, u, y1, 0).multiply(M4(0, 0, -gr + 0.03)), 0.2, 0);
}
function wieza(S, rand) {
  const { x0, x1, z0, z1, mur: m, suf: s, luk } = W.WIEZA, [d0, d1] = W.W_DRZWI, [b0, b1] = W.W_BOK, P = (face, at, a, b, y0, y1, o) => cegly(S, face, at, a, b, y0, y1, rand, o), WN = { pal: KAMIEN.map((c) => shade(c, 0.92)), h: 0.57, w: 1.2 };
  // od placu
  P('z-', z0, x0, d0, PLAC, TOP); P('z-', z0, d1, x1, PLAC, TOP); P('z-', z0, d0, d1, s, TOP, { h: 0.45 }); P('z+', z0 + m, x0 + m, d0, -0.05, s, WN); P('z+', z0 + m, d1, x1 - m, -0.05, s, WN);
  for (const [f, x] of [['x+', d0], ['x-', d1]]) P(f, x, z0, z0 + m, 0, s, { w: 0.8 });
  // od kanału: arkady
  let z = z0; for (const [a, b] of [...W.W_LUKI, [z1, z1]]) { P('x+', x1, z, a, -0.05, TOP); P('x-', x1 - m, Math.max(z, z0 + m), Math.min(a, z1 - m), -0.05, s, WN); if (b > a) { P('x+', x1, a, b, luk, TOP, { h: 0.5 }); P('x-', x1 - m, a, b, luk, s, WN); P('z+', a, x1 - m, x1, -0.05, luk, { w: 0.8 }); P('z-', b, x1 - m, x1, -0.05, luk, { w: 0.8 }); blok(S, 'R', x1 - m, luk - 0.02, a, x1, luk + 0.03, b, KAMIEN[3], 0.01, 0, 0); wegar(S, 'x+', x1, a, b, 0, luk, rand, m); } z = b; }
  // od mostu
  P('z+', z1, x0, b0, -0.05, TOP); P('z+', z1, b1, x1, -0.05, TOP); P('z+', z1, b0, b1, luk, TOP, { h: 0.5 }); P('z-', z1 - m, x0 + m, b0, -0.05, s, WN); P('z-', z1 - m, b1, x1 - m, -0.05, s, WN); P('z-', z1 - m, b0, b1, luk, s, WN); for (const [f, x] of [['x+', b0], ['x-', b1]]) P(f, x, z1 - m, z1, -0.05, luk, { w: 0.8 }); blok(S, 'R', b0, luk - 0.02, z1 - m, b1, luk + 0.03, z1, KAMIEN[3], 0.01, 0, 0); wegar(S, 'z+', z1, b0, b1, 0, luk, rand, m);
  P('x+', x0 + m, z0 + m, z1 - m, -0.05, s, WN);
  st(S, 'H', new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(H2), shade(KAMIEN[3], 0.8), M4((x0 + x1) / 2, s, (z0 + z1) / 2), 0, 0); for (let i = 0; i < 5; i++) { const w = z0 + 1.5 + i * 1.45; drew(() => S.add('D', kostka(x1 - x0 - 2 * m, 0.16, 0.24, 0.03), DREWNO[i % 3], M4((x0 + x1) / 2, s - 0.07, w))); }   // belki stropu
  naroza(S, x0 + m, z0 + m, x1 - m, z1 - m, s, CIEMNY);
  // taras: gzyms i płyty
  st(S, 'H', new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-H2), CIEMNY, M4((x0 + x1) / 2, TOP - 0.008, (z0 + z1) / 2), 0, 0); posadzka(S, x0, z0, x1, z1, TOP - 0.004, rand, { a: 1.2, pal: JASNY, brak: 0.02 });
  for (const [a, b, c, d, y0, y1] of W.PORECZE) if (y0 < TOP) { for (const f of ['x+', 'x-']) cegly(S, f, f === 'x+' ? c : a, b, d, y0, y1 - 0.14, rand, { h: 0.42 }); for (const [f, w] of [['z-', b], ['z+', d]]) cegly(S, f, w, a, c, y0, y1 - 0.14, rand, { h: 0.42, w: 0.6 }); blok(S, 'H', a, y1 - 0.15, b, c, y1, d, pick(rand, JASNY), 0.04); } else murek(S, a, b, c, d, y0, y1, rand);
  const K = W.SCHODY; stopnie(S, K.x0, K.x1, K.z0, K.run, K.n, () => PLAC - 0.02, (k) => PLAC + ((TOP - PLAC) * (k + 1)) / K.n, rand);
  // baldachim: filary, strop, blanki i chorągwie
  for (const [x, w] of W.FILARY) kolumna(S, x, w, TOP, W.DACH.y0, W.FIL, rand); const D = W.DACH; blok(S, 'H', x0, D.y0, z0, x1, D.y1 - 0.2, z1, KAMIEN[0], 0.06, 0.1, 0); blok(S, 'H', x0, D.y1 - 0.22, z0, x1, D.y1, z1, JASNY[0], 0.05, 0.3, 0);
  for (const [a, b, c, d] of [[x0, z0, x1, z0 + 0.5], [x0, z1 - 0.5, x1, z1], [x1 - 0.5, z0, x1, z1]]) { const wz = d - b > 1, L = wz ? d - b : c - a, n = Math.round(L / 0.8); for (let i = 0; i < n; i += 2) { const u = (L * i) / n, v = (L * (i + 1)) / n; if (wz) blok(S, 'D', a, D.y1 - 0.02, b + u, c, D.y1 + 0.6, b + v, pick(rand, KAMIEN), 0.05, 0.3, 0); else blok(S, 'D', a + u, D.y1 - 0.02, b, a + v, D.y1 + 0.6, d, pick(rand, KAMIEN), 0.05, 0.3, 0); } }
  { const [a, b, c, d, h] = W.SARKOFAG; sarkofag(S, a, b, c, d, 0, h, rand); }
  choragiew(S, M4(x1 + 0.05, D.y0 - 0.02, -9.8, 0, H2), 1.5, 2.0, rand); choragiew(S, M4(-12.6, D.y0 - 0.02, z1 + 0.05), 1.7, 1.3, rand);
  // drabina
  const [lx0, , lz0, , , lz1] = W.LADDERS[0], lx = lx0 + 0.12; drew(() => { for (const w of [lz0 + 0.06, lz1 - 0.06]) S.add('D', kostka(0.08, TOP + 0.55, 0.09, 0.02), DREWNO[1], M4(lx, (TOP + 0.55) / 2, w)); for (let i = 0; i < 10; i++) S.add('D', kostka(0.05, 0.06, lz1 - lz0 - 0.1, 0.015), DREWNO[2], M4(lx, 0.3 + i * 0.33, (lz0 + lz1) / 2)); });
  // światło: latarnie w środku i na tarasie
  for (const [x, w, y] of [[-15.05, -9.5, 1.9], [-13.0, -6.35, 2.0]]) { const v = x < -15 ? M4(0, 0, 0) : null; kinkiet(S, x < -15 ? x0 + m : -10.9, y, x < -15 ? w : z1 - m, x < -15 ? 'x+' : 'z-', v ? 1.0 : 0.8); } kinkiet(S, x1 - m + 0.35, TOP + 1.7, -9.8, null, 0.0); S.lampa(-12.8, D.y0 - 0.6, -9.8, 0.9, { zas: 1.3, h: 0.1, m: 0 });
}
function kinkiet(S, x, y, z, face, i) { if (!face) return; const d = face[1] === '+' ? 1 : -1, [px, pz] = face[0] === 'x' ? [x + d * 0.24, z] : [x, z + d * 0.24]; S.box('D', 0.1, 0.34, 0.1, METAL, M4(face[0] === 'x' ? x + d * 0.06 : x, y - 0.12, face[0] === 'z' ? z + d * 0.06 : z)); farba(() => { const w = V3(face[0] === 'x' ? x + d * 0.05 : x, y - 0.14, face[0] === 'z' ? z + d * 0.05 : z); S.rod('D', w, V3(px, y - 0.1, pz), 0.028, METAL, 5); S.rod('D', V3(px, y - 0.12, pz), V3(px, y + 0.03, pz), 0.028, METAL, 6, 0.082); }); misa(S, px, y, pz, 0.15, 0.55, i); }
function sarkofag(S, a, b, c, d, y, h, rand) {                                 // kamienna skrzynia z odsuniętym wiekiem i postacią na wieku
  blok(S, 'H', a + 0.02, y - 0.05, b + 0.02, c - 0.02, y + 0.16, d - 0.02, KAMIEN[1], 0.04); blok(S, 'H', a + 0.08, y + 0.1, b + 0.08, c - 0.08, y + h - 0.26, d - 0.08, KAMIEN[0], 0.05); blok(S, 'H', a, y + h - 0.28, b, c, y + h - 0.08, d, JASNY[1], 0.05); const x = (a + c) / 2, z = (b + d) / 2, l = d - b; blok(S, 'H', x - 0.26, y + h - 0.1, z - l * 0.3, x + 0.26, y + h, z + l * 0.34, JASNY[2], 0.045); st(S, 'H', kostka(0.36, 0.12, 0.34, 0.05), JASNY[0], M4(x, y + h - 0.06, z - l * 0.4));
  for (const [f, u] of [['x+', c - 0.08], ['x-', a + 0.08]]) for (const t of [-0.27, 0, 0.27]) S.glow(new THREE.PlaneGeometry(0.2, 0.2).rotateZ(PI / 4), '#6fc9e2', naSc(f, u, z + t * l, y + h * 0.42, 0.006));
}
function choragiew(S, m, w, h, rand, k = 'D') {                                // chorągiew w barwie strony z wciętym dołem i znakiem
  const nx = 4, ny = 5, f = rand() * 6, pt = (i, j) => { const u = i / nx - 0.5, v = j / ny; return [u * w * (1 - 0.06 * v), -v * h + (j === ny ? (Math.abs(u) * 2 - 1) * -0.14 * h : 0), Math.sin(u * 8 + f + v * 2) * 0.05 * (0.3 + v)]; }, P = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1); P.push(...a, ...d, ...c, ...a, ...c, ...b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  tkan(() => { S.add(k, wygladz(g, 1.2), S.P.akc, m); for (const e of [1, -1]) for (const [s, c, o] of [[0.5, ZLOTO, 0.075], [0.34, S.P.akc2, 0.083], [0.16, ZLOTO, 0.091]]) S.add('R', new THREE.PlaneGeometry(w * s, w * s).rotateZ(PI / 4), c, m.clone().multiply(M4(0, -h * 0.42, o * e))); }); drew(() => S.add('R', new THREE.CylinderGeometry(0.035, 0.035, w + 0.2, 5).rotateZ(H2), DREWNO[1], m.clone().multiply(M4(0, 0.02, 0))));
}

// ---------------- zerwany most ----------------
function most(S, rand) {
  const M = W.MOST, G = (z0, z1, e) => {                                       // e: +1 = wyrwa od strony z1, −1 = od z0
    st(S, 'H', new THREE.PlaneGeometry(M.x1 - M.x0, z1 - z0).rotateX(-H2), CIEMNY, M4((M.x0 + M.x1) / 2, TOP - 0.01, (z0 + z1) / 2), 0, 0); st(S, 'H', new THREE.PlaneGeometry(M.x1 - M.x0, z1 - z0).rotateX(H2), KAMIEN[3], M4((M.x0 + M.x1) / 2, M.y0, (z0 + z1) / 2), 0, 0);
    for (const [f, x] of [['x+', M.x1], ['x-', M.x0]]) cegly(S, f, x, z0, z1, M.y0, TOP, rand, { h: 0.5, w: 0.8 }); posadzka(S, M.x0, z0, M.x1, z1, TOP - 0.004, rand, { a: 0.95, pal: JASNY, brak: 0.02 });
    const z = e > 0 ? z1 : z0; cegly(S, e > 0 ? 'z+' : 'z-', z, M.x0, M.x1, M.y0, TOP, rand, { h: 0.25, w: 0.5, pal: JASNY }); for (let i = 0; i < 4; i++) { const x = M.x0 + 0.1 + i * 0.56, l = 0.12 + rand() * 0.26; blok(S, 'D', x, M.y0 - 0.12 + rand() * 0.2, e > 0 ? z - 0.2 : z - l, x + 0.4, TOP - 0.12 - rand() * 0.14, e > 0 ? z + l : z + 0.2, pick(rand, KAMIEN), 0.05, 0.3, 0); }   // wyszczerbiony brzeg
  };
  G(W.WIEZA.z1, M.urw[0], 1); G(M.urw[1], -W.SKALA.z1, -1);
  for (const [a, b] of M.filary) { const x0 = M.x0 + 0.4, x1 = M.x1 - 0.4; for (const [f, z] of [['z-', a], ['z+', b]]) cegly(S, f, z, x0, x1, -0.05, M.y0, rand, { h: 0.47, w: 0.75 }); for (const [f, x] of [['x-', x0], ['x+', x1]]) cegly(S, f, x, a, b, -0.05, M.y0, rand, { h: 0.47, w: 0.6 }); for (const e of [1, -1]) st(S, 'D', wygladz(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [0.75, 0], [0, -0.85]].map((p) => new THREE.Vector2(...p))), { depth: x1 - x0 - 0.1, bevelEnabled: false }), 0.3), pick(rand, KAMIEN), M4((x0 + x1) / 2, M.y0, e > 0 ? b : a, 0, -H2 * e).multiply(M4(0, 0, -(x1 - x0 - 0.1) / 2)), 0, 0); }
  { const [a, b, c, d] = M.deska; for (const [p, q, r] of [[a, a + 0.29, 0], [a + 0.31, c, 0.12]]) drew(() => S.add('H', kostka(q - p, 0.09, d - b - r, 0.02), pick(rand, DREWNO), M4((p + q) / 2, TOP - 0.03, (b + d) / 2 + r / 2))); bal(S, 'D', V3(-12.6, TOP - 0.1, M.urw[0] - 0.5), V3(-12.75, TOP - 0.75, M.urw[0] + 1.15), 0.15, DREWNO[0], 0.2); bal(S, 'D', V3(-13.0, TOP - 0.08, M.urw[1] + 0.6), V3(-12.9, TOP - 0.55, M.urw[1] - 0.75), 0.14, DREWNO[1], 0.2); }
  for (const [a, b, c, d] of W.M_MURKI) murek(S, a, b, c, d, TOP, TOP + 0.95, rand); kinkiet(S, M.x1 - 0.4, 1.9, (M.filary[0][0] + M.filary[0][1]) / 2, 'x+', 0.8);
}

// ---------------- skała z grotą, kręcone schody, przewrócona kolumna ----------------
function skala(S, rand) {
  const { x0, x1, z0, z1, suf: s, luk } = W.SKALA, G = W.GROTA, [d0, d1] = W.G_DRZWI, [k0, k1] = W.G_KANAL, [b0, b1] = W.G_BOK, F = (f, at, a, b, y0, y1, o) => b - a > 0.05 && fasety(S, f, at, a, b, y0, y1, rand, o), WN = { pal: ['#5d7fae', '#5274a4', '#6a8bb6'], gl: 0.22, kr: 0.8 };
  F('x-', x0, z0, k0, -0.05, TOP); F('x-', x0, k1, z1, -0.05, TOP); F('x-', x0, k0, k1, luk, TOP); F('z+', z1, x0, b0, -0.05, TOP); F('z+', z1, b1, x1, -0.05, TOP); F('z+', z1, b0, b1, luk, TOP); F('z-', z0, x0, d0, PLAC, TOP); F('z-', z0, d1, x1, PLAC, TOP); F('z-', z0, d0, d1, s, TOP);
  F('x+', G.x0, G.z0, k0, -0.05, s, WN); F('x+', G.x0, k1, G.z1, -0.05, s, WN); F('x+', G.x0, k0, k1, luk, s, WN); F('x-', G.x1, G.z0, G.z1, -0.05, s, WN); F('z+', G.z0, d1, G.x1, -0.05, s, WN); F('z-', G.z1, G.x0, b0, -0.05, s, WN); F('z-', G.z1, b0, b1, luk, s, WN); F('z-', G.z1, b1, G.x1, -0.05, s, WN);
  F('x+', d0, z0, G.z0, 0, s, WN); F('x-', d1, z0, G.z0, 0, s, WN); F('z+', k0, x0, G.x0, -0.05, luk, WN); F('z-', k1, x0, G.x0, -0.05, luk, WN); F('x+', b0, G.z1, z1, -0.05, luk, WN); F('x-', b1, G.z1, z1, -0.05, luk, WN);
  st(S, 'H', new THREE.PlaneGeometry(x1 - x0, z1 - z0, 6, 8).rotateX(H2), '#46639a', M4((x0 + x1) / 2, s, (z0 + z1) / 2), 0, 0); st(S, 'R', new THREE.PlaneGeometry(G.x0 - x0, k1 - k0).rotateX(H2), SKALA[3], M4((x0 + G.x0) / 2, luk, (k0 + k1) / 2), 0, 0); st(S, 'R', new THREE.PlaneGeometry(b1 - b0, z1 - G.z1).rotateX(H2), SKALA[3], M4((b0 + b1) / 2, luk, (z1 + G.z1) / 2), 0, 0);
  naroza(S, G.x0, G.z0, G.x1, G.z1, s, WN.pal[1]);
  for (const [x, z, q] of [[x0, -13.7, 0.5], [x0, -11.0, 0.42], [x0, -8.0, 0.55], [x0, z1, 0.6], [10.6, z1, 0.4], [12.2, z1, 0.5], [15.0, z1, 0.55], [G.x0 + 0.15, G.z0 + 0.15, 0.5], [G.x1 - 0.1, G.z1 - 0.1, 0.55], [G.x1 - 0.1, G.z0 + 0.2, 0.6]]) for (let i = 0; i < 3; i++) st(S, 'D', iglica(rand, q * (0.55 - i * 0.12), q * (1.5 - i * 0.45), { n: 5, p: 3, krzywo: 0.2 }), pick(rand, SKALA), M4(x + (z === z1 ? (i - 0.6) * q * 0.7 : 0), -0.06, z + (z === z1 ? 0 : (i - 0.6) * q * 0.7)));     // igły skalne u podnóża ścian
  // wierzch: płaski, w fasety różniące się odcieniem, na krawędzi kamienie
  { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 6, 8).rotateX(-H2).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (Math.abs(x) < 3.3 && Math.abs(z) < 4.3) p.setXYZ(i, x + (hash(x, z) - 0.5) * 0.5, 0, z + (hash(z, x) - 0.5) * 0.5); } g.deleteAttribute('uv'); const o = st(S, 'H', g, SKALA[2], M4((x0 + x1) / 2, TOP, (z0 + z1) / 2), 0.18, 0), c = o.attributes.color; for (let i = 0; i < c.count; i += 3) { const f = 0.9 + rand() * 0.16; for (let e = 0; e < 3; e++) c.setXYZ(i + e, c.getX(i + e) * f, c.getY(i + e) * f, c.getZ(i + e) * f); } }
  for (const [a, b, c, d, h] of W.GLAZY_T) skalka(S, 'H', a, b, c, d, TOP - 0.03, TOP + h, rand); for (const [a, b, c, d, h] of W.GRAN) skalka(S, 'H', a, b, c + 0.4, d, b < BRZEG - 1 ? PLAC - 0.05 : TOP - 0.05, h, rand, SKALA, { scina: 0.3, gora: 0.35 });
  { const [a, b, c, d, h] = W.KRYSZTAL; skalka(S, 'H', a, b, c, d, -0.05, 0.4, rand, WN.pal); for (let i = 0; i < 6; i++) { const u = a + 0.24 + (i % 3) * 0.31, v = b + 0.3 + (i > 2 ? 0.55 : 0), k = i === 4 ? h : 0.8 + rand() * 0.38; const g = new THREE.CylinderGeometry(0.03, 0.2, k - 0.1, 5, 1, true); S.add('H', g, KRYSZ[i % 3], M4(u, k / 2 + 0.05, v, (rand() - 0.5) * 0.12, rand() * 3, (rand() - 0.5) * 0.12), 'glow'); } S.lampa((a + c) / 2, 1.0, (b + d) / 2, 1.9, { zas: 1.6, h: 3.6, m: 0.35, mig: 0.03, kol: ZIMNO }); }
  for (const [x, z, h] of [[10.7, -12.2, 0.5], [11.4, -7.6, 0.6], [14.2, -11.7, 0.65], [12.6, -11.9, 0.4], [14.0, -8.3, 0.45], [10.5, -9.9, 0.35]]) st(S, 'D', iglica(rand, 0.16 + h * 0.18, h, { n: 5, p: 3 }).rotateX(PI), pick(rand, WN.pal), M4(x, s + 0.02, z), 0, 0);
  krysztal(S, 14.6, 1.7, -9.6, 0.5, rand, { dir: M4(0, 0, 0, 0, 0, 1.2), i: 0.7 }); krysztal(S, 15.2, TOP + 0.02, -6.4, 0.75, rand, { i: 0.9 });
  // kręcone schody: stopnie w kształcie klina, pod nimi pełny kamień
  const K = W.KRETE, rs = rng(77); for (let k = 0; k < K.n; k++) { const q = (r, t) => [K.x + Math.cos(t) * r, K.z + Math.sin(t) * r], a = -H2 + (H2 * k) / K.n, b = -H2 + (H2 * (k + 1)) / K.n, h = ((TOP - PLAC) * (k + 1)) / K.n; st(S, 'H', plyta([q(K.r0, a), q(K.r1, a), q(K.r1, b), q(K.r0, b)], h + 0.02, 0.035), pick(rs, JASNY), M4(0, PLAC - 0.02, 0), 0.4); }
  const L = W.KOLUMNA, w = (L.x1 - L.x0) / L.n, k = TOP / (L.x1 - L.x0), kat = Math.atan(k), dl = Math.hypot(TOP, L.x1 - L.x0), n = 5; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, g = ostro(new THREE.CylinderGeometry(L.r * 0.97, L.r * 0.97, dl / n - 0.03, 12, 1), 0.7); st(S, 'H', g, KAMIEN[i % 5], M4(L.x0 + 0.42 + (L.x1 - L.x0 - 0.42) * t, TOP * t - 0.79, L.z, 0, 0, kat - H2), 0.3); }
  for (let i = 0; i < L.n; i++) blok(S, 'H', L.x0 + w * i, (TOP * (i + 1)) / L.n - 0.62, L.z - L.r, L.x0 + w * (i + 1) - 0.01, (TOP * (i + 1)) / L.n, L.z + L.r, pick(rand, JASNY), 0.045);   // wykute stopnie
}

// ---------------- osłony ----------------
function glowa(S, m, s, rand, k = 'H', oczy = ZIMNO) {                         // kamienna głowa: czaszka, czoło, oczodoły, zęby; szerokość 2·s, przód do +Z
  const A = (g, c, x, y, z, rx = 0) => st(S, k, g, c, m.clone().multiply(M4(x * s, y * s, z * s, rx)), 0.3); A(ostro(new THREE.IcosahedronGeometry(1, 2).scale(0.97 * s, 0.66 * s, 0.88 * s), 0.3), KAMIEN[2], 0, 1.12, -0.04); A(kostka(1.3 * s, 0.75 * s, 1.1 * s, 0.1 * s), KAMIEN[0], 0, 0.36, 0.3); A(kostka(1.76 * s, 1.0 * s, 1.42 * s, 0.22 * s), KAMIEN[1], 0, 0.5, -0.14); A(kostka(1.62 * s, 0.24 * s, 0.4 * s, 0.08 * s), JASNY[2], 0, 1.2, 0.66, 0.15); A(kostka(0.3 * s, 0.5 * s, 0.3 * s, 0.06 * s), JASNY[0], 0, 0.86, 0.76);
  for (const e of [-1, 1]) { A(kostka(0.42 * s, 0.36 * s, 0.3 * s, 0.05 * s), '#2a2440', e * 0.4, 0.9, 0.72); S.glow(new THREE.OctahedronGeometry(0.1 * s, 0), oczy, m.clone().multiply(M4(e * 0.4 * s, 0.9 * s, 0.88 * s))); A(kostka(0.3 * s, 0.6 * s, 0.5 * s, 0.08 * s), KAMIEN[1], e * 0.72, 0.62, 0.42); } A(new THREE.BoxGeometry(1.0 * s, 0.3 * s, 0.05 * s), '#2a2440', 0, 0.36, 0.84); for (let i = 0; i < 5; i++) A(kostka(0.17 * s, 0.26 * s, 0.1 * s, 0.03 * s), JASNY[1], (i - 2) * 0.2, 0.37, 0.87);
}
const urna = (S, x, y, z, h, rand, c) => { const r = h * 0.38, g = ostro(new THREE.LatheGeometry([[0.001, 0], [r * 0.55, 0], [r * 0.95, h * 0.32], [r, h * 0.52], [r * 0.5, h * 0.8], [r * 0.48, h * 0.9], [r * 0.66, h], [r * 0.4, h]].map(([a, b]) => new THREE.Vector2(a, b)), 9), 0.8); st(S, 'H', g, c, M4(x, y, z, 0, rand() * 6)); farba(() => S.add('R', new THREE.CylinderGeometry(r * 1.02, r * 1.0, h * 0.08, 9, 1, true), S.P.akc, M4(x, y + h * 0.48, z))); };
const trzon = (r, l) => { const g = new THREE.CylinderGeometry(r, r, l, 16, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.round((Math.atan2(p.getZ(i), p.getX(i)) / 6.283) * 16); if (a & 1 && Math.hypot(p.getX(i), p.getZ(i)) > 0.01) { p.setX(i, p.getX(i) * 0.9); p.setZ(i, p.getZ(i) * 0.9); } } return ostro(g, 0.3); };   // żłobkowany trzon kolumny
function oslony(S, rand) {
  for (const [a, b, c, d, h, t] of W.WODNE) {
    const x = (a + c) / 2, z = (b + d) / 2, w = c - a; if (t === 'gruz') { blok(S, 'H', a, -0.05, b, c - 0.2, h * 0.62, d - 0.1, KAMIEN[1], 0.06); st(S, 'H', kostka(w * 0.92, h * 0.42, (d - b) * 0.8, 0.06), JASNY[1], M4(x, h * 0.76, z, 0.0, 0.08), 0.4); skalka(S, 'H', c - 0.75, d - 0.7, c, d, -0.05, h * 0.55, rand, KAMIEN); } else if (t === 'glaz') { skalka(S, 'H', a, b, c, d, -0.05, h, rand); for (const [e, f, q] of [[c - 0.05, b + 0.3, 0.5], [a - 0.2, d - 0.3, 0.38]]) st(S, 'D', iglica(rand, q * 0.6, q * 1.3, { n: 5, p: 3 }), pick(rand, SKALA), M4(e, -0.05, f)); }
    else if (t === 'stalagmit') { st(S, 'H', iglica(rand, w * 0.62, h + 0.5, { n: 7, p: 5, krzywo: 0.05, tepo: 0.55 }), SKALA[1], M4(x, -0.05, z)); for (const [e, f, q, t] of [[-0.3, 0.24, 0.3, 0.55], [0.3, 0.2, 0.34, 0.68], [0.2, -0.3, 0.28, 0.45], [-0.26, -0.26, 0.32, 0.6]]) st(S, 'H', iglica(rand, w * q, h * t, { n: 6, p: 4, krzywo: 0.1 }), pick(rand, SKALA), M4(x + e * w, -0.05, z + f * (d - b))); krysztal(S, a + 0.1, 0.5, z + 0.35, 0.42, rand, { dir: M4(0, 0, 0, 0, 0, 0.9), n: 4, i: 0.8 }); } else if (t === 'znak') { st(S, 'H', slupek(w * 0.96, w * 0.66, h - 0.05), pick(rand, KAMIEN), M4(x, -0.05, z)); st(S, 'H', slupek(w * 0.66, w * 0.3, 0.14), JASNY[0], M4(x, h - 0.12, z)); for (const e of [0, PI]) znak(S, M4(x, 0, z, 0, e).multiply(M4(0, h * 0.62, w * 0.395, -0.09)), 0.38); }
    else glowa(S, M4(x, -0.05, z, 0, 0, 0), 1.0, rand);
  }
  // płyta ze spiralą przed startem: trzy bloki z wyszczerbioną górą
  { const [a, b, c, d, h] = W.TARCZA, y = PLAC; blok(S, 'H', a, y - 0.02, b, c, y + 0.42, d, KAMIEN[1], 0.06); const L = [[a + 0.1, -1.5, h - 0.5, KAMIEN[0]], [-1.48, 1.55, h, JASNY[1]], [1.57, c - 0.1, h - 0.85, KAMIEN[2]]]; for (const [p, q, t, k] of L) st(S, 'H', glaz(q - p, t - 0.4, d - b - 0.16, rand, { spod: false, scina: 0.1, gora: 0.06, dol: 0, n: 2, b: 0.06, dwa: 0 }), k, M4((p + q) / 2, y + 0.4, (b + d) / 2), 0.35, 0); for (const e of [1, -1]) spirala(S, M4(0.03, y + 1.85, (b + d) / 2, 0, e > 0 ? 0 : PI).multiply(M4(0, 0, (d - b) / 2 - 0.06)), 2.0); S.lampa(0, y + 1.8, d + 0.5, 0.6, { zas: 1.1, m: 0, kol: ZIMNO }); S.lampa(0, y + 1.8, b - 0.5, 0.6, { zas: 1.1, m: 0, kol: ZIMNO }); }
  for (const [a, b, c, d, h, t] of W.PLACOWE) {
    const x = (a + c) / 2, z = (b + d) / 2, y = PLAC; if (t === 'misa') { blok(S, 'H', a, y - 0.02, b, c, y + 0.2, d, KAMIEN[1], 0.05); st(S, 'H', slupek(0.72, 0.5, h - 0.45), KAMIEN[0], M4(x, y + 0.2, z)); blok(S, 'H', a + 0.06, y + h - 0.26, b + 0.06, c - 0.06, y + h, d - 0.06, JASNY[1], 0.05); misa(S, x, y + h - 0.02, z, 0.38, 1.25, 1.1); } else if (t === 'sarkofag') sarkofag(S, a, b, c, d, y, h, rand);
    else if (t === 'pien') { blok(S, 'H', a, y - 0.02, b, c, y + 0.22, d, KAMIEN[1], 0.05); st(S, 'H', trzon(0.44, h - 0.22), JASNY[1], M4(x, y + 0.22 + (h - 0.22) / 2, z)); st(S, 'D', trzon(0.4, 0.4), KAMIEN[2], M4(c + 0.5, y + 0.34, d + 0.2, H2 + 0.1, 0.7)); } else if (t === 'lezaca') { const l = c - a; for (let i = 0; i < 3; i++) st(S, 'H', trzon(0.46, l / 3 - 0.05), KAMIEN[i], M4(a + (l / 3) * (i + 0.5), y + 0.45, z, i * 0.4, 0, H2)); } else if (t === 'posag') posag(S, x, y, z, h, rand);
    else if (t === 'urny') { urna(S, a + 0.38, y, z, h, rand, '#a9718a'); urna(S, x + 0.32, y, z + 0.02, h * 0.82, rand, '#c0848f'); urna(S, c - 0.13, y, z - 0.18, h * 0.42, rand, '#8c6a8f'); } else kaplica(S, a, b, c, d, y, h, rand);
  }
  for (const [x, z] of W.DRZEWA) drzewo(S, x, PLAC, z, 4.3 + rand() * 0.6, rand);
}
function posag(S, x, y, z, h, rand) {                                          // strażnik z mieczem na cokole
  const B = (w, hh, d, yy, dx = 0, dz = 0, c = KAMIEN[2], b = 0.06) => st(S, 'H', kostka(w, hh, d, b), c, M4(x + dx, y + yy, z + dz), 0.3, 0); B(1.08, 0.5, 1.08, 0.25, 0, 0, KAMIEN[1]); B(0.9, 0.16, 0.9, 0.56, 0, 0, JASNY[0], 0.03); st(S, 'H', slupek(0.8, 0.52, 1.0), KAMIEN[0], M4(x, y + 0.62, z)); B(0.82, 0.5, 0.42, 1.8); for (const e of [-1, 1]) B(0.2, 0.7, 0.26, 1.6, e * 0.42, 0.06, KAMIEN[0]); B(0.36, 0.42, 0.36, 2.28, 0, 0.02, JASNY[1], 0.08); st(S, 'H', slupek(0.34, 0.04, 0.3), KAMIEN[0], M4(x, y + h - 0.3, z)); S.add('H', kostka(0.12, 1.5, 0.05, 0.02), '#8d93ad', M4(x, y + 1.25, z + 0.46)); S.add('H', kostka(0.42, 0.08, 0.09, 0.02), ZLOTO, M4(x, y + 1.95, z + 0.46)); for (const e of [-1, 1]) S.glow(new THREE.BoxGeometry(0.07, 0.04, 0.02), S.P.klejnot, M4(x + e * 0.08, y + 2.3, z + 0.21));
}
function kaplica(S, a, b, c, d, y, h, rand) { cegly(S, 'x-', a, b, d, y, y + h - 0.35, rand); cegly(S, 'z+', d, a, c, y, y + h - 0.35, rand); cegly(S, 'z-', b, a, c, y, y + h - 0.35, rand); blok(S, 'H', a, y + h - 0.36, b, c, y + h, d, JASNY[0], 0.06, 0.35, 0); const z = (b + d) / 2; S.glow(new THREE.PlaneGeometry(1.1, 1.7), '#ffb440', naSc('x-', a, z, y + 0.95, 0.012)); S.glow(new THREE.PlaneGeometry(0.62, 1.35), '#ffe08a', naSc('x-', a, z, y + 0.8, 0.02)); for (const e of [-0.28, 0, 0.28]) S.box('D', 0.05, 1.8, 0.05, METAL, M4(a - 0.05, y + 0.92, z + e)); S.box('D', 0.05, 0.05, 1.1, METAL, M4(a - 0.05, y + 1.1, z)); for (const e of [-1, 1]) blok(S, 'D', a - 0.1, y, z + e * 0.72 - 0.16, a + 0.02, y + 1.95, z + e * 0.72 + 0.16, JASNY[1], 0.03); blok(S, 'D', a - 0.12, y + 1.85, z - 1.0, a + 0.02, y + 2.12, z + 1.0, JASNY[2], 0.04); S.lampa(a - 0.5, y + 1.1, z, 1.3, { zas: 1.2, h: 2.6, m: 0.3, mig: 0.05, kol: '#ffb040' }); krysztal(S, a + 1.2, y + h, z, 0.9, rand, { i: 0.4 }); }
// pień: jedna rura przez kolejne punkty (osobne walce miały jasne denka na łączeniach)
const pienG = (V, R, n = 6) => { const P = [], q = (j, i) => { const a = (i / n) * 6.283 + j * 0.2; return [V[j].x + Math.cos(a) * R[j], V[j].y, V[j].z + Math.sin(a) * R[j]]; }; for (let j = 0; j + 1 < V.length; j++) for (let i = 0; i < n; i++) P.push(...q(j, i), ...q(j + 1, i), ...q(j + 1, i + 1), ...q(j, i), ...q(j + 1, i + 1), ...q(j, i + 1)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return wygladz(g, 0.5); };
function drzewo(S, x, y, z, h, rand) {                                         // żółty, poskręcany pień z korzeniami i graniasta, turkusowa korona
  const V = [V3(0, -0.1, 0), V3(0.1, h * 0.22, 0.05), V3(-0.1, h * 0.45, -0.08), V3(0.16, h * 0.72, 0.1)], c = pick(rand, PIEN); drew(() => { S.add('H', pienG(V, [0.22, 0.178, 0.133, 0.09]), c, M4(x, y, z)); for (let i = 0; i < 5; i++) { const a = i * 1.26 + rand(); S.rod('D', V3(x + Math.cos(a) * 0.1, y + 0.4, z + Math.sin(a) * 0.1), V3(x + Math.cos(a) * 0.62, y - 0.05, z + Math.sin(a) * 0.62), 0.05, c, 5, 0.1); } for (const [i, a] of [[2, 0.6], [2, 3.4], [3, 5]]) S.rod('D', V3(x + V[i].x, y + V[i].y, z + V[i].z), V3(x + Math.cos(a) * 0.9, y + h * 0.82, z + Math.sin(a) * 0.9), 0.07, c, 5, 0.05); });
  for (const [dx, dy, dz, r] of [[0, 0.95, 0, 1.25], [0.95, 0.82, 0.4, 0.85], [-0.85, 0.85, -0.35, 0.9], [-0.1, 0.8, 0.95, 0.75]]) { const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, a = rand() * 9; for (let i = 0; i < p.count; i++) { const f = 0.86 + 0.24 * hash(Math.round(p.getX(i) * 50) + a, Math.round(p.getY(i) * 50) + Math.round(p.getZ(i) * 50) * 3); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.72, p.getZ(i) * f); } st(S, 'D', ostro(g, 0.1), pick(rand, KORONA), M4(x + dx, y + h * dy, z + dz), 0.12, 0); }
}

// ---------------- otoczenie: fasada z wrotami, skały, kryształy ----------------
function fasada(S, rand) {
  const z = -HZ - 0.55, y = PLAC, C = { k: 'F', h: 0.8, w: 1.7 }; cegly(S, 'z+', z, -17, -2.5, y, 9.2, rand, C); cegly(S, 'z+', z, 2.5, 17, y, 9.2, rand, C); cegly(S, 'z+', z, -2.5, 2.5, 6.2, 9.2, rand, C); X.FAR = true;
  blok(S, 'F', -17, 9.1, z - 1.2, 17, 9.7, z + 0.3, JASNY[0], 0.08, 0.3, 0); blok(S, 'F', -17, y - 0.1, z - 0.5, -2.9, y + 0.55, z + 0.3, KAMIEN[1], 0.06); blok(S, 'F', 2.9, y - 0.1, z - 0.5, 17, y + 0.55, z + 0.3, KAMIEN[1], 0.06);
  for (const x of [-13.2, -8.6, -4.2, 4.2, 8.6, 13.2]) { blok(S, 'F', x - 0.6, y, z - 0.4, x + 0.6, 8.6, z + 0.38, pick(rand, KAMIEN), 0.08, 0.2, 0); blok(S, 'F', x - 0.75, y, z - 0.4, x + 0.75, y + 0.8, z + 0.5, pick(rand, KAMIEN), 0.06); blok(S, 'F', x - 0.78, 8.4, z - 0.4, x + 0.78, 9.1, z + 0.5, pick(rand, JASNY), 0.06, 0.3, 0); }
  // wrota: złoty blask w ościeżu o ściętych narożach, rama i klejnot, nad nimi kamienna głowa
  { const s = new THREE.Shape([[-1.9, 0], [1.9, 0], [1.9, 3.6], [1.0, 4.7], [-1.0, 4.7], [-1.9, 3.6]].map((p) => new THREE.Vector2(...p))); S.glow(new THREE.ShapeGeometry(s), '#ffc640', M4(0, y, z - 0.35)); S.glow(new THREE.PlaneGeometry(1.5, 3.6), '#fff0a8', M4(0, y + 1.9, z - 0.32)); for (const e of [-1, 1]) { blok(S, 'F', e * 2.2 - 0.36, y, z - 0.5, e * 2.2 + 0.36, y + 3.7, z + 0.34, JASNY[1], 0.08, 0.2, 0); st(S, 'F', kostka(0.6, 1.75, 0.8, 0.08), JASNY[2], M4(e * 1.6, y + 4.3, z - 0.05, 0, 0, e * 0.69), 0.2, 0); drew(() => S.add('F', kostka(0.9, 3.4, 0.14, 0.04), '#5a3c4e', M4(e * 1.42, y + 1.7, z - 0.1, 0, -e * 0.5))); } blok(S, 'F', -1.35, y + 4.6, z - 0.5, 1.35, y + 5.3, z + 0.36, JASNY[0], 0.08, 0.2, 0); S.glow(new THREE.OctahedronGeometry(0.36, 0), S.P.klejnot, M4(0, y + 4.6, z + 0.45)); glowa(S, M4(0, y + 5.0, z - 0.6), 1.75, rand, 'F', S.P.klejnot); }
  blok(S, 'F', -1.86, y - 0.1, z - 0.5, 1.86, y + 0.06, z + 0.26, JASNY[1], 0.05, 0.3, 0);     // próg wrót
  S.lampa(0, y + 2.0, z + 1.4, 0.8, { zas: 2.0, h: 9, m: 0.3, mig: 0.04, kol: '#ffb63e' }); S.lampa(0, y + 4.6, z + 0.7, 0, { h: 2.4, m: 0.4, kol: S.P.klejnot });
  for (const x of [-6.4, 6.4]) choragiew(S, M4(x, 7.9, z + 0.14), 1.8, 4.2, rand, 'F'); for (const x of [-15.0, -10.9, 10.9, 15.0]) okno(S, x, y + 2.3, z + 0.03, Math.abs(x) > 14 ? 0.62 : 0.85, 4.1, rand);
  for (let i = 0; i < 7; i++) st(S, 'F', glaz(7 + rand() * 3, 13 + rand() * 7, 5 + rand() * 2, rand, { spod: false, scina: 1.5, gora: 1.7, dol: 0.3, n: 4, b: 0 }), pick(rand, JASKINIA), M4(-20 + i * 6.7, 0, z - 4.6 - rand() * 2.5), 0.1, 0); for (const x of [-3.4, 3.4]) misa(S, x, y + 1.0, z + 0.9, 0.4, 1.2, 1.2); for (const x of [-3.4, 3.4]) blok(S, 'F', x - 0.35, y, z + 0.52, x + 0.35, y + 1.0, z + 1.25, KAMIEN[2], 0.06); X.FAR = false;
}
function okno(S, x, y, z, w, h, rand) {                                         // ostrołukowe okno z ciepłym światłem i kamiennym laskowaniem; w: pół szerokości
  const luk = (k, d) => { const P = [[-w * k, 0]], n = 5, r = 2 * w * k, y0 = h - 1.732 * w; for (let i = 0; i <= n; i++) { const a = PI - (PI / 3) * (i / n); P.push([w * k + Math.cos(a) * r, y0 + Math.sin(a) * r]); } for (let i = n - 1; i >= 0; i--) { const a = (PI / 3) * (i / n); P.push([-w * k + Math.cos(a) * r, y0 + Math.sin(a) * r]); } P.push([w * k, 0]); return P.map(([a, b]) => new THREE.Vector2(a, b + (b === 0 ? -d : 0))); };
  const s = new THREE.Shape(luk(1.24, 0.2)); s.holes.push(new THREE.Path(luk(0.98, 0))); st(S, 'F', ostro(new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false }), 0.5), pick(rand, JASNY), M4(x, y, z - 0.03), 0.3, 0); S.glow(new THREE.ShapeGeometry(new THREE.Shape(luk(1.0, 0))), '#ffac45', M4(x, y, z + 0.02)); S.glow(new THREE.ShapeGeometry(new THREE.Shape(luk(0.62, 0))), '#ffc868', M4(x, y + h * 0.05, z + 0.03));
  const B = (a, b, dx, dy, rz = 0) => S.box('F', a, b, 0.1, shade(KAMIEN[3], 0.75), M4(x + dx, y + dy, z + 0.08, 0, 0, rz)); B(0.1, h * 0.94, 0, h * 0.47); for (const t of [0.24, 0.48]) B(w * 1.96, 0.08, 0, h * t); for (const e of [-1, 1]) B(0.08, w * 1.25, e * w * 0.36, h * 0.72, e * 0.62); S.lampa(x, y + h * 0.45, z + 0.7, 0.5, { zas: 1.4, h: 4.2, m: 0.16, mig: 0.03, kol: '#ff9a3c' });
}
let SKALKI = [];                                                               // koła na wodzie poza polem gry (obwódki piany)
function jaskinia(S, rand) {
  X.FAR = true; const ig = (x, z, r, h, o) => { st(S, 'F', iglica(rand, r, h, o), pick(rand, JASKINIA), M4(x, -0.2, z), 0.12); SKALKI.push([x * S.s, z * S.s, r * 0.84]); };
  for (const e of [-1, 1]) {
    for (let z = -13.4; z < 0; z += 1.9 + rand() * 0.7) { const x = 17.0 + rand() * 0.5; if (rand() < 0.62) ig(x * e, z, 0.7 + rand() * 0.5, 1.2 + rand() * 2.6, { n: 6, p: 3 }); else { skalka(S, 'F', x * e - 0.8, z - 0.8, x * e + 0.8, z + 0.7, -0.1, 0.8 + rand() * 0.7, rand, JASKINIA); SKALKI.push([x * e * S.s, z * S.s, 0.75]); } }     // brzeg pola gry
    for (let i = 0; i < 7; i++) ig((21 + rand() * 6) * e, -1.2 - i * 2.1 + rand(), 1.4 + rand() * 1.3, 6 + rand() * 9, { n: 7, p: 5 });
    for (let i = 0; i < 6; i++) { const z = -27.4 + i * 2.45, w = 2.2 + rand() * 1.2; skalka(S, 'F', e > 0 ? 16.05 : -16.05 - w, z - 1.35, e > 0 ? 16.05 + w : -16.05, z + 1.35, 0, 3.2 + rand() * 3.4, rand, JASKINIA, { scina: 0.6, gora: 0.7, b: 0.06 }); if (i % 2) krysztal(S, e * 16.0, 2.3 + rand() * 1.6, z + 0.8, 0.95, rand, { dir: M4(0, 0, 0, 0.2, 0, e * 1.1), i: 1.0 }); }     // ściany przy placu
    for (let i = 0; i < 5; i++) st(S, 'F', glaz(5 + rand() * 3, 13 + rand() * 8, 5 + rand() * 3, rand, { spod: false, scina: 1.4, gora: 1.6, dol: 0.4, n: 4, b: 0 }), pick(rand, JASKINIA), M4(e * (21.5 + rand() * 4), -0.3, -29 + i * 3.6, 0, rand() * 6), 0.1);
    krysztal(S, 17.4 * e, 0.6, -3.4, 1.1, rand, { dir: M4(0, 0, 0, 0, 0, e * 0.35), i: 1.1 }); krysztal(S, 22 * e, 6.5, -8, 1.9, rand, { dir: M4(0, 0, 0, 0, 0, e * 1.3), i: 0 });
  }
  for (const [x, z, w] of [[-27, -15, 3.4], [28, -20, 3.8]]) { blok(S, 'F', x - w / 2, -0.3, z - w / 2, x + w / 2, 22, z + w / 2, KAMIEN[3], 0, 0, 0.5); blok(S, 'F', x - w * 0.75, -0.3, z - w * 0.75, x + w * 0.75, 3.0, z + w * 0.75, KAMIEN[1], 0.3); }     // olbrzymie filary w głębi
  for (let i = 0; i < 24; i++) { const x = (rand() * 2 - 1) * 24, z = -rand() * 32, h = 3 + rand() * 8, r = 0.5 + h * 0.11; st(S, 'F', iglica(rand, r, h, { n: 5, p: 4 }).rotateX(PI), shade(pick(rand, JASKINIA), 0.72), M4(x, 19.5 + rand() * 2.5, z), 0, 0); }     // stalaktyty
  X.FAR = false;
}
function strop(root, mat) {                                                    // nierówne sklepienie jaskini ze szczeliną, przez którą wpada światło
  const g = new THREE.PlaneGeometry(76, 92, 15, 18).rotateX(H2).toNonIndexed(), p = g.attributes.position, k = 20.5 / SL.y; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = (a, b) => hash(Math.round(a * 7) + 3, Math.round(b * 7) + 11), b = Math.max(Math.abs(x) / 38, Math.abs(z) / 46); p.setXYZ(i, x + (q(x, z) - 0.5) * 3, 21.5 + (q(z, x) - 0.5) * 4.5 - 17 * smooth(0.62, 1.02, b), z + (q(x + 1, z) - 0.5) * 3); }
  const c = new Float32Array(p.count * 3), a = new THREE.Color(), d = new THREE.Color('#9db8ff'); for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3; a.set(JASKINIA[Math.floor(hash(x, z) * 4)]).multiplyScalar(0.62 + hash(z, x) * 0.3).lerp(d, 0.75 * smooth(9, 1.5, Math.hypot(x - SL.x * k, z * 0.6))); for (let e = 0; e < 3; e++) a.toArray(c, (i + e) * 3); }
  g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.userData.deco = true; m.raycast = () => {}; m.name = 'Swiatynia_strop'; root.add(m);
}
function swiecznik(S, x, y, z, r) { farba(() => { S.add('F', new THREE.TorusGeometry(r, 0.07, 5, 16).rotateX(H2), METAL, M4(x, y, z)); for (const a of [0, PI / 2]) S.add('F', new THREE.BoxGeometry(r * 2, 0.06, 0.09), METAL, M4(x, y, z, 0, a)); for (let i = 0; i < 4; i++) { const a = (i * PI) / 2; S.rod('F', V3(x + Math.cos(a) * r, y, z + Math.sin(a) * r), V3(x, y + r * 1.3, z), 0.03, METAL, 4); } S.rod('F', V3(x, y + r * 1.3, z), V3(x, 20.5, z), 0.05, shade(METAL, 0.9), 4); }); for (let i = 0; i < 4; i++) { const a = (i * PI) / 2; X.FAR = true; misa(S, x + Math.cos(a) * r, y + 0.02, z + Math.sin(a) * r, 0.24, 0.8, i ? 0 : 0.7); X.FAR = false; } }
function lewituje(S, x, y, z, r, rand, kr) { X.FAR = true; st(S, 'F', iglica(rand, r, r * 1.7, { n: 6, p: 3 }).rotateX(PI), pick(rand, JASKINIA), M4(x, y, z), 0.1, 0); st(S, 'F', iglica(rand, r * 0.98, r * 0.5, { n: 6, p: 3 }), pick(rand, SKALA), M4(x, y - 0.04, z), 0.4, 0); if (kr) krysztal(S, x, y + r * 0.3, z, r * 0.9, rand, { i: 0 }); X.FAR = false; }
function bluszcz(S, face, at, u, y, l, rand) {                                  // zwisający pęd z turkusowymi liśćmi
  const P = [], n = Math.max(3, Math.round(l / 0.095)); let o = 0; P.push(-0.012, 0.05, 0.02, 0, -l * 0.92, 0.03, 0.014, 0.05, 0.02); for (let i = 0; i < n; i++) { o += (rand() - 0.5) * 0.05; const h = 0.04 - i * 0.095 - rand() * 0.04, w = (0.09 + rand() * 0.06) * (1 - (i / n) * 0.45), e = i % 2 ? 1 : -1, a = o + e * 0.02, b = o + e * (0.02 + w * 1.35), z = 0.025 + rand() * 0.05; P.push(a, h, 0.02, b - e * w * 0.7, h - w * 0.9, z, b, h - w * 0.25, z + 0.03, a, h, 0.02, b, h - w * 0.25, z + 0.03, b - e * w * 0.7, h + w * 0.55, z); if (e > 0) for (let k = P.length - 18; k < P.length; k += 9) for (let q = 0; q < 3; q++) [P[k + 3 + q], P[k + 6 + q]] = [P[k + 6 + q], P[k + 3 + q]]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tkan(() => S.add('R', wygladz(g, 0.5), pick(rand, KORONA.concat(PAPROC)), naSc(face, at, u, y, 0.005)));
}
function drobne(S, rand) {
  for (const [f, at, a, b, y, l, n] of [['x+', -9.6, -13.9, -12.2, TOP, 1.7, 8], ['x+', -9.6, -6.9, -5.6, TOP, 1.3, 6], ['z+', -5.4, -11.2, -9.7, TOP, 1.5, 7], ['x+', -12, -5.2, -1.2, TOP, 0.9, 12], ['x-', 9.3, -13.6, -11, TOP, 1.4, 8], ['z+', -5.4, 9.5, 12.2, TOP, 1.2, 9], ['z+', BRZEG, -5.4, -2.4, PLAC, 0.75, 9], ['z+', BRZEG, 6.2, 9, PLAC, 0.7, 8]]) for (let i = 0; i < n; i++) bluszcz(S, f, at, a + (b - a) * ((i + rand()) / n), y - 0.02, l * (0.4 + rand() * 0.7), rand);
  swiecznik(S, 0, 8.4, -16.2, 1.5); for (const [x, y, z, r, k] of [[-19.5, 6.2, -2.2, 0.9, 1], [-21.5, 8.6, -4.6, 0.55, 0], [18.8, 7.4, -3.4, 0.7, 0], [20.5, 5.2, -1.2, 0.95, 1], [-5.4, 11.5, -3.2, 0.6, 1], [6.8, 12.6, -6.4, 0.75, 0]]) lewituje(S, x, y, z, r, rand, k);
  const pap = (x, z, l, y) => tkan(() => S.add('D', agawa(rand, 11, l), pick(rand, PAPROC), M4(x, y, z, 0, rand() * 6))), kepa = (x, z, y, n = 9) => tkan(() => S.add('R', trawa(rand, n, 0.2, wolneOd(W.MAP.colliders, x, y, z, [], 1.3, y > 0.5)), pick(rand, PAPROC), M4(x, y, z, 0, 0, 0, 1.3, 1.5, 1.3)));
  for (const [x, z, l] of [[-9.2, -14.7, 0.7], [-4.3, -13.8, 0.55, 1], [6.5, -13.8, 0.6, 1], [8.8, -15.0, 0.65], [-14.9, -19.8, 0.7], [15.3, -19.8, 0.7], [-15.2, -25.6, 0.8], [3.9, -20.0, 0.6], [-4.2, -20.4, 0.55], [-5.9, -22.0, 0.6], [6.0, -23.0, 0.6], [11.9, -19.6, 0.5], [9.0, -4.7, 0.6, 1], [-9.0, -13.4, 0.5, 1], [12.0, -25.9, 0.7]]) { pap(x, z, l, z > BRZEG ? 0 : PLAC); kepa(x + 0.4, z - 0.25, z > BRZEG ? 0 : PLAC); }
  for (const [x, z] of [[10.9, -13.4], [11.4, -5.9], [15.1, -5.9], [9.7, -10.6], [14.6, -8.2]]) kepa(x, z, TOP, 10); for (const [x, z] of [[-14.6, -22.9], [-9.4, -24.6], [2.9, -22.4], [9.6, -17.0], [-3.7, -17.3], [13.9, -19.4]]) kepa(x, z, PLAC, 11);
  for (const [x, z] of [[-3.6, -7.4], [-8.6, -12.6], [4.0, -9.2], [7.9, -8.8], [-7.2, -3.6], [9.9, -2.2], [-15.2, -3.6], [14.9, -3.2], [6.6, -5.4]]) for (let i = 0; i < 3; i++) { const a = rand() * 6.28, r = 0.17 + rand() * 0.12, px = x + Math.cos(a) * 0.42, pz = z + Math.sin(a) * 0.42; tkan(() => S.add('R', new THREE.CircleGeometry(r, 8, 0.4, 5.6).rotateX(-H2), pick(rand, KORONA), M4(px, 0.062, pz, 0, rand() * 6))); if (!i) { S.glow(new THREE.ConeGeometry(0.075, 0.12, 5), '#ffa8dc', M4(px, 0.12, pz, PI)); S.lampa(px, 0.27, pz, 0, { h: 0.5, m: 0.35, mig: 0.05, kol: MAGENTA }); } }     // świecące lilie
  for (const [x, z, w] of [[-10.4, -15.6, 0.7], [7.0, -15.3, 0.6], [3.7, -21.7, 0.8], [-12.4, -23.4, 0.8], [-2.2, -21.2, 0.5]]) skalka(S, 'D', x - w / 2, z - w / 2, x + w / 2, z + w / 2, PLAC - 0.03, PLAC + w * 0.36, rand, KAMIEN, { b: 0.03 });
}

// ---------------- woda: nieprzezroczysta tafla; odległość od kamieni z małej tekstury daje jasne obwódki ----------------
const NOISE = 'float h2(vec2 p){ p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); } float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }';
function woda(root, swiatlo, CZAS) {
  const BX = 32, BZ = 14.4, N = 6, nx = BX * 2 * N, nz = Math.round(BZ * 2 * N), D = new Uint8Array(nx * nz), O = W.OLTARZ, L = W.MAP.colliders.filter((b) => b[1] < 0.05 && b[4] > 0.12 && b[4] < 8.9 && !(b[4] === OLT && b[3] > 3 && b[0] < -3)), k = Math.SQRT1_2;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) / N - BX, z = (j + 0.5) / N - BZ, ax = Math.abs(x), az = Math.abs(z); let d = Math.max(ax - O.x, az - O.z, (ax + az - O.x - O.z + O.sc) * k); if (ax < 17) for (const b of L) { const dx = Math.max(b[0] - x, x - b[3]), dz = Math.max(b[2] - z, z - b[5]); if (dx > 1.6 || dz > 1.6) continue; d = Math.min(d, dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz)); } if (ax > 14) for (const [u, v, r] of SKALKI) d = Math.min(d, Math.hypot(x - u, z - v) - r); D[j * nx + i] = Math.max(0, Math.min(255, (d + 0.2) * 150)); }
  const t = new THREE.DataTexture(D, nx, nz, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0, envMapIntensity: 0.8 }); m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = CZAS; sh.uniforms.uD = { value: t }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uT; uniform sampler2D uD; varying vec2 vW; ${NOISE}`)
      .replace('#include <color_fragment>', `float a = nz(vW * 0.7 + vec2(uT * 0.12, uT * 0.07)), b = nz(vW * 1.9 - vec2(uT * 0.17, uT * 0.12) + a), d = texture2D(uD, vW / vec2(${(BX * 2).toFixed(1)}, ${(BZ * 2).toFixed(1)}) + 0.5).r * 1.7 - 0.2 + (b - 0.5) * 0.07;
        vec3 w = mix(vec3(0.105, 0.20, 0.43), vec3(0.055, 0.115, 0.31), smoothstep(0.0, 1.2, d + (a - 0.5) * 0.5)); w += vec3(0.05, 0.10, 0.16) * smoothstep(0.78, 0.97, 1.0 - abs(a + b - 1.0)) * 0.7;
        float r = 0.27 + 0.05 * sin(uT * 0.8 + a * 6.0), p = smoothstep(0.075, 0.03, d) + smoothstep(0.035, 0.012, abs(d - r)) * 0.75 * smoothstep(0.3, 0.5, b); diffuseColor.rgb = mix(w, vec3(0.62, 0.76, 0.95), clamp(p, 0.0, 1.0) * 0.8);`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(vec3((b - 0.5) * 0.22, 1.0, (a - 0.5) * 0.22)), 0.0)).xyz);');
  }; m.customProgramCacheKey = () => 'swiatynia-woda';
  const o = new THREE.Mesh(new THREE.PlaneGeometry(BX * 2, BZ * 2).rotateX(-H2).translate(0, 0.035, 0), oswietl(m, swiatlo, { mrok: 0.42, silaPasa: 0, silaBoku: 0, silaRantu: 0, poza: POZA })); o.name = 'Teren_Swiatynia'; o.receiveShadow = true; o.castShadow = false; root.add(o);
}
const POZA = [0.03, 0.06, 0.12, 0.85];

// ---------------- płomienie, iskry i poświaty: jedna siatka plakatów zwróconych do kamery ----------------
function swiatelka(CZAS) {
  const L = [], c = new THREE.Color(); for (const { v, h, m, mig, kol } of X.AURY) { c.set(kol); L.push([v.x, v.y, v.z, 0, h, m, mig, hash(v.x, v.z), c.r, c.g, c.b]); }
  for (const { v, s } of OGNIE) { const f = hash(v.x * 3, v.z); L.push([v.x, v.y, v.z, 1, s, 1, 0, f, 1, 1, 1]); for (let i = 0; i < 6; i++) L.push([v.x, v.y, v.z, 2, 0.085 * s, i % 2, s, (f + i / 6) % 1, 1, 1, 1]); }
  const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), A = [4, 4, 3].map((n, k) => { const a = new Float32Array(L.length * n), o = [0, 4, 8][k]; L.forEach((l, i) => a.set(l.slice(o, o + n), i * n)); return new THREE.InstancedBufferAttribute(a, n); }); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('gdzie', A[0]); g.setAttribute('par', A[1]); g.setAttribute('kol', A[2]); g.instanceCount = L.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: CZAS }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uT; attribute vec4 gdzie, par; attribute vec3 kol; varying vec2 vU; varying vec4 vK; varying float vR, vF;
      void main(){ vU = position.xy * 2.0; vR = gdzie.w; vF = par.w * 6.283; vec3 c = gdzie.xyz; vec4 p;
        if (vR < 0.5) { p = viewMatrix * vec4(c, 1.0); p.xy += position.xy * par.x; p.z += min(0.5, par.x * 0.3); vK = vec4(kol, par.y * (1.0 + par.z * sin(uT * 7.0 + vF) * sin(uT * 3.1 + vF * 2.0))); }
        else if (vR < 1.5) { vec3 r = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])); vec2 s = vec2(0.72, 1.25) * par.x; p = viewMatrix * vec4(c + r * position.x * s.x + vec3(0.0, (position.y + 0.46) * s.y, 0.0), 1.0); vK = vec4(1.0); }
        else { float t = fract(par.w + uT * 0.42), a = par.w * 37.0; c += vec3(sin(a + t * 4.0) * 0.26 * t, 0.25 + t * 1.25, cos(a * 1.7 + t * 3.0) * 0.26 * t) * par.z; p = viewMatrix * vec4(c, 1.0); p.xy += position.xy * par.x * (1.2 - t); vK = vec4(mix(vec3(1.0, 0.42, 0.9), vec3(0.75, 0.55, 1.0), par.y), 1.0 - t * t); }
        gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform float uT; varying vec2 vU; varying vec4 vK; varying float vR, vF; ${NOISE}
      void main(){ vec3 k; if (vR < 0.5) { float d = 1.0 - length(vU); if (d <= 0.0) discard; k = vK.rgb * d * d * vK.a; }
        else if (vR < 1.5) { float y = vU.y * 0.5 + 0.5, n = nz(vec2(vU.x * 2.2 + vF, y * 3.0 - uT * 2.6)) - 0.5, x = abs(vU.x + n * 0.75 * y) / (0.08 + 0.86 * pow(1.0 - y, 0.75) * smoothstep(-0.12, 0.2, y)); float f = smoothstep(1.0, 0.45, x) * smoothstep(1.0, 0.7, y + n * 0.4); if (f <= 0.01) discard; k = mix(vec3(0.95, 0.07, 0.34), vec3(1.0, 0.52, 0.08), smoothstep(1.05, 0.4, x * 0.8 + y * 0.8)) * f + vec3(0.1, 0.42, 0.22) * smoothstep(0.75, 0.1, x + y * 0.75); }
        else { float d = max(abs(vU.x), abs(vU.y)); if (d > 0.8) discard; k = vK.rgb * vK.a; }
        gl_FragColor = vec4(k, 1.0);
        #include <colorspace_fragment>
      }` })); m.name = 'swiatynia-ognie'; m.frustumCulled = false; m.raycast = () => {}; m.userData.deco = true; m.renderOrder = 4; return m;
}
// snop światła ze szczeliny w stropie na ołtarz
function snop() { const g = new THREE.CylinderGeometry(1.5, 4.6, 19, 20, 1, true), d = SL.clone(); g.translate(0, 9.5, 0); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float vY; varying vec3 vN, vV; void main(){ vY = position.y / 19.0; vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vV = normalize(p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float vY; varying vec3 vN, vV; void main(){ float k = abs(dot(normalize(vN), vV)); gl_FragColor = vec4(vec3(0.62, 0.70, 1.0) * k * k * 0.06 * smoothstep(0.0, 0.35, vY), 1.0); }' })); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d); m.position.set(0, OLT, 0); m.userData.deco = true; m.raycast = () => {}; m.renderOrder = 3; return m; }
// siatka pocięta na sektory – karta pomija te, które są poza kadrem
function sektory(g, dal = false) {
  if (!g) return []; const p = g.attributes.position.array, B = new Map(); for (let t = 0; t < p.length / 9; t++) { const i = t * 9, x = (p[i] + p[i + 3] + p[i + 6]) / 3, z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3, q = dal ? (z < -HZ ? 'n' : z > HZ ? 's' : x < 0 ? 'w' : 'e') : z < BRZEG ? 'n' : z > -BRZEG ? 's' : Math.abs(x) < 7 ? 'c' : x < 0 ? 'w' : 'e'; let l = B.get(q); if (!l) B.set(q, (l = [])); l.push(t); }
  return [...B.values()].map((l) => { const o = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) { const a = g.attributes[n], s = a.itemSize * 3, q = new Float32Array(l.length * s); l.forEach((t, k) => q.set(a.array.subarray(t * s, (t + 1) * s), k * s)); o.setAttribute(n, new THREE.BufferAttribute(q, a.itemSize)); } o.computeBoundingSphere(); return o; });
}

// ======================================================================================================
export function buildSwiatynia() {
  const root = new THREE.Group(), CZAS = { value: 0 }; root.name = 'Swiatynia'; zeruj(); OGNIE = []; SKALKI = [];
  for (const s of [1, -1]) {                                                   // ten sam ciąg losowy po obu stronach: mapa jest naprawdę symetryczna
    const S = new Strona(s), r = (n) => rng(20270117 + n * 101); S.P = PAL[s]; plac(S, r(1)); oltarz(S, r(2)); wieza(S, r(3)); most(S, r(4)); skala(S, r(5)); oslony(S, r(6)); fasada(S, r(7)); jaskinia(S, r(8)); drobne(S, r(9));
  }
  const C = new Strona(1); C.P = PAL[1]; brama(C, rng(515));
  const swiatlo = policzSwiatlo({ bryly: W.MAP.colliders.filter((b) => b[4] !== 9), zakres: [-17.5, 0, -28.5, 17.5, 9, 28.5], lampy: X.LAMPY, slonce: SL, sciana: [0.26, 0.23, 0.32], grunt: (x, z) => (Math.abs(z) > -BRZEG ? [0.26, 0.23, 0.32] : [0.08, 0.16, 0.36]) });
  const O = { mrok: 0.34, pas: '#ff8f8a', silaPasa: 0.08, bok: '#7f9cff', silaBoku: 0.12, rant: '#bcd0ff', silaRantu: 0.12, poza: POZA }, SOLID = oswietl(gladkie(), swiatlo, O), { GLOW } = mats();
  const add = (g, mat, deco, cien, n) => { if (!g) return; const m = new THREE.Mesh(g, mat); m.castShadow = cien; m.receiveShadow = true; m.userData.deco = deco; m.name = n; root.add(m); return m; }, K = X.K;
  for (const [k, deco, cien] of [['H', false, true], ['D', true, true], ['R', true, false], ['F', true, false]]) for (const g of sektory(K[k].geometry('solid'), k === 'F')) add(g, SOLID, deco, cien, 'Swiatynia_' + k);
  for (const k of ['H', 'R', 'F']) { const m = add(K[k].geometry('glow'), GLOW, k !== 'H', false, 'Blask_' + k); if (m) m.receiveShadow = false; }
  strop(root, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#16264e' })); woda(root, swiatlo, CZAS); root.add(snop(), swiatelka(CZAS)); root.userData.tick = (t) => { CZAS.value = t % 3600; };
  zeruj(); X.K = null; OGNIE = []; SKALKI = []; return root;
}
