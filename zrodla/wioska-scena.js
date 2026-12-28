// Wygląd mapy WIOSKA (1v1): bajkowa wioska w zielonej dolinie – chaty z muru pruskiego pod dachami z czerwonych gontów, dwór z wieżą
// na wysepce, szmaragdowe stawy w otoczakach, obłe głazy z mchem, ogrody i las dookoła. Miękkie low poly (gladkie.js, bajka.js).
// Układ i kolizje z zrodla/wioska-data.js – grafika siedzi w tych samych bryłach. Strona B to strona A obrócona o 180°; strony różnią się
// tylko barwą okiennic, drzwi i kwiatów (A: błękit i fiolet, B: zieleń i czerwień). Na mapie nie ma napisów.
// Półmrok izb i ciepłe plamy przy latarniach są wypalone w kolorach wierzchołków (swiatlo), bez świateł liczonych na żywo.
// Siatki z userData.deco (drobiazgi i tło) nie biorą udziału w trafieniach. Niebo, góry, dym i ruch wody: themeWioska w zrodla/klimaty.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sciana, pnacze } from './ozdoby.js';
import { lisciaste, gladkie, zTypem, wygladz, DREWNO, BETON, TKANINA, trawa, liscie } from './gladkie.js';
import { kostka, kamyk, plyta, bruk, beczkaD, profilB, sciankaZ, podziel } from './skaly.js';
import { KitB as Kit, lin, otoczak, barwaGlazu, kamien, gonty, podklad, belkaK, kalenica, pienG, klab, swierk, kwiatki, krzywa, belkaS, kepki, pekLisci, miekkie } from './bajka.js';
import { M4, V3, between, rng, mats } from './klimaty.js';
import * as W from './wioska-data.js';

const { HX, HZ, TOP, STROP, GR, MUREK, DWOR, WIEZA, WLAZ, BALKON, CHATA, GALERIA, POMOST, KLADKA, SCHODY, STODOLA, WIATA, MOSTEK, STUDNIA, DAB, odcinki } = W;
const PI = Math.PI, H2 = PI / 2, YAW = { 'z+': 0, 'z-': PI, 'x+': H2, 'x-': -H2 }, ZN = { 'z+': 1, 'z-': -1, 'x+': -1, 'x-': 1 }, RY = new THREE.Matrix4().makeRotationY(PI);
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const szum = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const _k = new THREE.Color(), _q = new THREE.Color();
const shade = (c, f) => '#' + _k.set(c).multiplyScalar(f).getHexString(), mix = (a, b, t) => '#' + _k.set(a).lerp(_q.set(b), t).getHexString();

// ---------------- kolory ----------------
const GONT = ['#e2835a', '#dc7a52', '#e88f66', '#d67249', '#e08058'], GONT2 = ['#dd7159', '#d66850', '#e47e66', '#cf6049', '#da6d55'];
const KAM = ['#cbbfb2', '#d3c7b8', '#c0b4aa', '#dacebe', '#c6baae'], MECH = '#a3bd62', BELKA = ['#9c7050', '#92674a', '#a47856'], DESKA = ['#c08c5c', '#b88455', '#c89566', '#b27e52'], DESKA_J = ['#dcb07c', '#d5a872', '#e3ba88', '#cfa06a'];
const TYNK = ['#fbeed6', '#f7e6cb', '#fcf1dd'], LISC = ['#5d9a35', '#6fae3e', '#4d8a2e', '#82bd49', '#437c2a'], ZEL = '#5f5653', SIANO = ['#f0cf7c', '#e9c46e', '#f4d88e'], KREM = '#fbf3e0';
const PAL = {
  1: { okien: '#79b3c9', drzwi: '#6aa6bf', kwiat: ['#b06fd8', '#e88fc8', '#8f7ae6', '#f3c3e6'], kwiat2: ['#f6f0ff', '#d9b8f5'], dach: GONT, tkan: '#5f9cc0' },
  [-1]: { okien: '#9fc07a', drzwi: '#8db26a', kwiat: ['#f05a4a', '#ff9a4a', '#f7c93e', '#ff7f7a'], kwiat2: ['#fff6e0', '#ffd98a'], dach: GONT2, tkan: '#d8694a' },
};

// ---------------- strona mapy: wszystko, co dodaje, przechodzi przez obrót strony ----------------
// H: trafiane przez kule, D: ozdoby z cieniem, R: ozdoby bez cienia, F: tło poza polem gry, L/LF: liście
const K = { H: null, D: null, R: null, F: null, L: null, LF: null };
let PEKI = [], PEKI_F = [];                                                     // kępki liści i kwiatów (pekLisci): mapa i tło
let FAR = false, LAMPY = [], OKNA = [];                                         // światła do wypalenia i poświaty; OKNA: rozświetlone szyby
class Side {
  constructor(s) { this.s = s; this.T = s > 0 ? new THREE.Matrix4() : RY; this.P = PAL[s]; }
  add(k, g, c, m, kind) { const o = this.T.clone(); if (m) o.multiply(m); return K[FAR ? 'F' : k].add(g, c, o, kind); }
  box(k, w, h, d, c, m, b = 0.022) { const q = Math.min(w, h, d); return this.add(k, !FAR && q > 0.105 ? kostka(w, h, d, Math.min(b, q * 0.3)) : new THREE.BoxGeometry(w, h, d), c, m); }
  span(k, x0, y0, z0, x1, y1, z1, c, b = 0.03) { return this.box(k, x1 - x0, y1 - y0, z1 - z0, c, M4((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), b); }
  peki(g, m) { const o = this.T.clone().multiply(m); g.applyMatrix4(o); (FAR ? PEKI_F : PEKI).push(g); }
  lisc(g, c, m) { K[FAR ? 'LF' : 'L'].add(g, c, this.T.clone().multiply(m)); }
  rod(k, a, b, r, c, seg = 6, r1 = r) { const [m, l] = between(a, b); return this.add(k, new THREE.CylinderGeometry(r1, r, l, seg, 1), c, m); }
  // głaz w bryle kolizji (trochę szerszy, żeby obłe boki nie zostawiały szpar)
  glaz(k, x0, z0, x1, z1, h, rand, o = {}) { const { y = 0, mech = 0.75, kol = pick(rand, KAM), zap = 0.05 } = o; return zTypem(BETON, () => this.add(k, barwaGlazu(otoczak(x1 - x0 + zap * 2, h + 0.015, z1 - z0 + zap * 2, rand, o), kol, MECH, rand, mech), '#fff', M4((x0 + x1) / 2, y, (z0 + z1) / 2))); }
}
const drewno = (fn) => zTypem(DREWNO, fn), beton = (fn) => zTypem(BETON, fn), tkan = (fn) => zTypem(TKANINA, fn);
// układ ściany: u wzdłuż osi świata (x albo z), y w górę, o: na zewnątrz od płaszczyzny; kat: obrót w płaszczyźnie ściany
const na = (face, at) => { const s = face[1] === '+' ? 1 : -1, z = face[0] === 'z'; const f = (u, y, o = 0, kat = 0, ry = 0) => (z ? M4(u, y, at + s * o, 0, YAW[face] + ry, ZN[face] * kat) : M4(at + s * o, y, u, 0, YAW[face] + ry, ZN[face] * kat)); f.v = (u, y, o = 0) => (z ? V3(u, y, at + s * o) : V3(at + s * o, y, u)); f.zn = ZN[face]; f.face = face; f.at = at; return f; };

// ---------------- wypalone światło: półmrok izb, ciepło latarni ----------------
const IZBY = [                                                                 // x0, y0, z0, x1, y1, z1, ile zostaje światła
  [DWOR.x0 + GR - 0.02, 0, DWOR.z0 + GR - 0.02, DWOR.x1 - GR + 0.02, STROP + 0.02, DWOR.z1 - GR + 0.02, 0.64], [DWOR.x0 + GR - 0.02, TOP - 0.02, DWOR.z0 + GR - 0.02, DWOR.x1 - GR + 0.02, DWOR.h + 0.02, DWOR.z1 - GR + 0.02, 0.68],
  [CHATA.x0 + GR - 0.02, 0, CHATA.z0 + GR - 0.02, CHATA.x1 - GR + 0.02, STROP + 0.02, CHATA.z1 - GR + 0.02, 0.62], [GALERIA.x0 + 0.1, 0, GALERIA.z0, GALERIA.x1 + 0.02, STROP + 0.02, GALERIA.z1, 0.78], [WIATA.x0 - 0.02, 0, WIATA.z0 + 0.1, WIATA.x1 - 0.1, WIATA.y + 0.02, WIATA.z1 + 0.02, 0.72], [BALKON.x0 + 0.1, 0, BALKON.z0 + 0.1, BALKON.x1 - 0.1, STROP + 0.02, BALKON.z1 + 0.02, 0.8], [KLADKA.x0, 1.6, KLADKA.z0, POMOST.x1, STROP + 0.1, POMOST.z1, 0.8],
];
function wIzbie(x, y, z) { for (const q of IZBY) for (const s of [1, -1]) { const X = x * s, Z = z * s; if (X >= q[0] && X <= q[3] && y >= q[1] && y <= q[4] && Z >= q[2] && Z <= q[5]) return q[6]; } return 1; }
function swiatlo(x, y, z) {
  const w = wIzbie(x, y, z); let r = w, g = w * 0.96, b = w * 1.0; if (w < 0.99) r *= 1.03;
  const k = w < 0.7 ? 1.05 : w < 0.9 ? 0.7 : 0.4; for (const l of LAMPY) { const dx = l.x - x, dz = l.z - z; if (Math.abs(dx) > 3.4 || Math.abs(dz) > 3.4) continue; const dy = l.y - y, a = l.i * k * Math.exp(-(dx * dx + dy * dy * 0.8 + dz * dz) / (2.7 * l.zas)); r += a * 1.3; g += a * 0.84; b += a * 0.42; } return [r, g, b];
}

// ---------------- rośliny ----------------
const wSrodku = (x, z) => wIzbie(x, 1, z) < 0.7;
function kepa(S, x, z, rand, n = 9, y = 0) { if (y < 1 && wSrodku(x, z)) return; const g = trawa(rand, n, 0.1 + n * 0.012), q = g.attributes.normal.array; for (let i = 0; i < q.length; i += 3) { q[i] *= 0.2; q[i + 1] = 1; q[i + 2] *= 0.2; } tkan(() => S.add('R', g, pick(rand, ['#94c25a', '#a2cc66', '#aed272', '#8aba54', '#b8d87e']), M4(x, y, z, 0, 0, 0, 1.15, 1.2, 1.15))); }
function kwiaty(S, x, z, rand, n, r, wys = 0.28, pal = S.P.kwiat, y = 0, o = {}) { if (y < 0.1 && wSrodku(x, z)) return; S.add('R', kwiatki(rand, n, r, wys, pal, o.srodek, '#8aba5c', o), '#fff', M4(x, y, z)); }
// obły krzew: ciemny kłąb w środku, na nim kępki liści i kwiaty; k: 'H' = zatrzymuje kule
function krzew(S, k, x, y, z, r, rand, { ciemno = '#5c9e46', jasno = '#c4e46e', n = 22, kwiat = null, ile = 9, det = 2, sp = 0.86, lisc = 0.95, sr = 0.13 } = {}) {
  const m = M4(x, y, z); tkan(() => S.add(k, klab(r * 0.9, rand, det, shade(ciemno, 0.94), mix(ciemno, jasno, 0.8), sp), '#fff', m)); if (n) S.peki(kepki(rand, [r, r * sp, r], n, r * lisc, ciemno, jasno), m); if (kwiat) S.peki(kepki(rand, [r * 1.03, r * sp * 1.03, r * 1.03], ile, sr, ciemno, jasno, { kwiat, odY: -0.3 }), m);
}
function korona(S, k, x, y, z, R, rand, { n = 8, jasno = '#cbe66e', ciemno = '#5a9c48', det = 1, li = 20, roz = 0.85, wys = 0.55 } = {}) {      // korona drzewa: kłęby dookoła środka, największy na górze
  krzew(S, k, x, y + R * 0.35, z, R * 0.78, rand, { ciemno, jasno, n: li + 10, det, lisc: 0.8, sp: 0.9 });
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + rand() * 0.5, q = R * roz * (0.75 + rand() * 0.3), r = R * (0.42 + rand() * 0.16); krzew(S, k, x + Math.cos(a) * q, y + (rand() - 0.35) * R * wys, z + Math.sin(a) * q, r, rand, { ciemno: shade(ciemno, 0.95 + rand() * 0.12), jasno: mix(jasno, rand() < 0.5 ? '#d8e88c' : '#a5d070', rand() * 0.5), n: li, det, lisc: 1.0, sp: 0.88 }); }
}
// żywopłot: pudełkowata, ulistniona bryła w granicach kolizji
function zywoplot(S, [x0, z0, x1, z1, , h], rand) { const w = x1 - x0, d = z1 - z0, m = M4((x0 + x1) / 2, h / 2, (z0 + z1) / 2), c = '#5a9650', j = '#b4d874'; tkan(() => S.add('H', otoczak(w - 0.08, h - 0.06, d - 0.08, rand, { det: 3, e: 6, zapad: 0.05, ciecia: 0, garb: 0.06 }), '#74ac58', M4((x0 + x1) / 2, 0, (z0 + z1) / 2))); S.peki(kepki(rand, [w / 2 + 0.02, h / 2 + 0.04, d / 2 + 0.02], 230, 0.56, c, j, { e: 5, odY: -0.95 }), m); S.peki(kepki(rand, [w / 2 + 0.04, h / 2 + 0.06, d / 2 + 0.04], 30, 0.15, c, j, { e: 5, kwiat: S.P.kwiat2, odY: -0.3 }), m); }
function drzewo(S, k, x, z, h, R, rand, o = {}) {
  const y0 = o.y || 0, lx = (rand() - 0.5) * 0.7, lz = (rand() - 0.5) * 0.7, r = o.r || h * 0.055 + 0.06, kora = o.kora || '#ad805e';
  drewno(() => { S.add(k, pienG([V3(0, -0.15, 0), V3(lx * 0.1, h * 0.3, lz * 0.1), V3(lx * 0.5, h * 0.65, lz * 0.5), V3(lx, h, lz)], [r * 1.5, r, r * 0.85, r * 0.6], o.seg || 8, o.zebra ?? 0.1), kora, M4(x, y0, z)); for (let i = 0; i < (o.gal ?? 3); i++) { const a = rand() * 6.283, q = R * 0.55, yy = h * (0.55 + i * 0.13); S.add('D', pienG([V3(lx * 0.5, yy, lz * 0.5), V3(lx * 0.5 + Math.cos(a) * q * 0.5, yy + R * 0.25, lz * 0.5 + Math.sin(a) * q * 0.5), V3(lx + Math.cos(a) * q, yy + R * 0.6, lz + Math.sin(a) * q)], [r * 0.5, r * 0.36, r * 0.2], 6), kora, M4(x, y0, z)); } });
  korona(S, 'D', x + lx, y0 + h, z + lz, R, rand, o);
}
function kamyki(S, x, z, n, rand, roz = 0.7, y = 0) { for (let i = 0; i < n; i++) { const a = rand() * 6.28, d = Math.sqrt(rand()) * roz, w = 0.08 + rand() * 0.16; beton(() => S.add('R', kamyk(w, w * 0.5, w * (0.8 + rand() * 0.4), rand), pick(rand, KAM), M4(x + Math.cos(a) * d, y - 0.01, z + Math.sin(a) * d, 0, rand() * 6))); } }

// ---------------- ściany ----------------
// belka muru pruskiego od (u0, y0) do (u1, y1) na ścianie sc
function belka(S, sc, u0, y0, u1, y1, w, rand, o = 0.045, k = 'D') { const l = Math.hypot(u1 - u0, y1 - y0), a = Math.atan2(y1 - y0, u1 - u0); drewno(() => S.add(k, belkaS(l, w, o + 0.03), pick(rand, BELKA), sc((u0 + u1) / 2, (y0 + y1) / 2, -0.03, a))); }
// tynkowana ściana z otworami; at: zewnętrzna płaszczyzna, grubość GR do środka
function tynk(S, face, at, a, b, y0, y1, otw, kol, gr = GR) { const s = face[1] === '+' ? -1 : 1; for (const [p, q, d, g] of odcinki(a, b, y0, y1, otw)) beton(() => (face[0] === 'z' ? S.span('H', p, d, Math.min(at, at + s * gr), q, g, Math.max(at, at + s * gr), kol, 0.012) : S.span('H', Math.min(at, at + s * gr), d, p, Math.max(at, at + s * gr), g, q, kol, 0.012))); }
// szkielet: słupy na końcach, przy otworach i co ok. 1,3 m, rygle i zastrzały na przemian
function szkielet(S, sc, a, b, y0, y1, otw, rand, { w = 0.17, rygiel = true, zast = true, slup = 1.35 } = {}) {
  belka(S, sc, a, y0 + w / 2, b, y0 + w / 2, w * 1.05, rand); belka(S, sc, a, y1 - w / 2, b, y1 - w / 2, w * 1.1, rand); const U = [a + w / 2, b - w / 2]; for (const [p, q] of otw) U.push(p - w / 2, q + w / 2); U.sort((p, q) => p - q);
  const L = []; for (let i = 0; i < U.length; i++) { if (L.length && U[i] - L[L.length - 1] < w * 0.9) continue; const p = L[L.length - 1]; if (L.length && U[i] - p > slup * 1.5 && !otw.some(([c, d]) => c > p - 0.01 && d < U[i] + 0.01)) { const n = Math.round((U[i] - p) / slup); for (let k = 1; k < n; k++) L.push(p + ((U[i] - p) * k) / n); } L.push(U[i]); }
  for (const u of L) belka(S, sc, u, y0 + w * 0.5, u, y1 - w * 0.5, w, rand); let z = 0;
  for (let i = 0; i + 1 < L.length; i++) {
    const p = L[i] + w / 2, q = L[i + 1] - w / 2, o = otw.find(([c, d]) => c > p - w && d < q + w); if (q - p < 0.25) continue;
    if (o) { if (o[2] > y0 + 0.2) belka(S, sc, p, o[2] - w * 0.4, q, o[2] - w * 0.4, w * 0.8, rand, 0.075); if (o[3] < y1 - 0.15) belka(S, sc, p, o[3] + w * 0.4, q, o[3] + w * 0.4, w * 0.9, rand); continue; }
    const m = y0 + (y1 - y0) * 0.52; if (rygiel) belka(S, sc, p, m, q, m, w * 0.8, rand); if (zast && q - p > 0.5) { const d = z++ % 2; const [c, e] = d ? [q, p] : [p, q]; belka(S, sc, c, y0 + w, e, m - w * 0.4, w * 0.72, rand, 0.035); if (y1 - y0 > 2) belka(S, sc, e, m + w * 0.4, c, y1 - w, w * 0.72, rand, 0.035); }
  }
}
// cokół z obłych kamieni przy ziemi (omija otwory)
function cokol(S, sc, a, b, h, otw, rand, { y0 = 0, rzedy = 1, gr = 0.2 } = {}) {
  const wolne = odcinki(a, b, 0, 1, otw.filter((o) => o[2] < 0.3).map(([p, q]) => [p - 0.1, q + 0.1, 0, 1])); for (const [p, q] of wolne) for (let r = 0; r < rzedy; r++) { let u = p; while (u < q - 0.12) { const w = Math.min(q - u, 0.34 + rand() * 0.34), hh = (h / rzedy) * (0.86 + rand() * 0.3); beton(() => S.add('D', barwaGlazu(kamien(w * 1.06, hh * 1.1, gr, rand), pick(rand, KAM), MECH, rand, r ? 0.1 : 0.35), '#fff', sc(u + w / 2, y0 + (h * (r + 0.5)) / rzedy, -0.02))); u += w; } }
}
// drzwi z desek zamknięte łukiem: w × h, pol: wysokość łuku
function skrzydlo(S, sc, u, y0, w, h, kol, rand, { o = 0.03, luk = 0.42, k = 'D', ry = 0 } = {}) {
  const n = Math.max(3, Math.round(w / 0.24)), f = (x) => h - luk + luk * Math.sqrt(Math.max(0, 1 - (x / (w / 2)) ** 2)); drewno(() => { for (let i = 0; i < n; i++) { const a = -w / 2 + (w * i) / n, b = a + w / n - 0.012, hh = Math.min(f(a + 0.03), f(b - 0.03)); S.box(k, b - a, hh, 0.06, shade(kol, 0.88 + rand() * 0.24), sc(u + (a + b) / 2, y0 + hh / 2, o), 0.012); } });
  for (const y of [0.24, 0.66]) S.box(k, w * 0.86, 0.075, 0.03, ZEL, sc(u, y0 + h * y, o + 0.04), 0.008); S.add(k, new THREE.TorusGeometry(0.06, 0.014, 5, 10), '#c9a24a', sc(u + w * 0.32, y0 + h * 0.46, o + 0.07));
}
// kamienne obramowanie łukowego otworu (węgary i klińce); na: bok ściany
const obly = (w, h, d, rand) => otoczak(w, h, d, rand, { det: 1, e: 3.2, zapad: 0, ciecia: 0 }).translate(0, -h / 2, 0);
function obramowanie(S, sc0, u, y0, w, h, luk, rand, { g = 0.2, d = 0.18, zgiecie = 0 } = {}) {
  const kamien0 = zgiecie ? obly : kamien, sc = zgiecie ? (x, y, o, k = 0) => sc0(x, y, o - zgiecie + Math.sqrt(zgiecie ** 2 - x * x), k, Math.asin(x / zgiecie)) : sc0; // zgiecie: promień okrągłej ściany
  const st = h - luk, n = Math.max(2, Math.round(st / 0.42)); beton(() => { for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const hh = st / n, gw = g * (1.15 + rand() * 0.35); S.add('D', barwaGlazu(kamien0(gw, hh * 1.12, d, rand), pick(rand, KAM), MECH, rand, 0.15), '#fff', sc(u + s * (w / 2 + gw * 0.5 + 0.02), y0 + hh * (i + 0.5), 0.0)); }
    const m = Math.max(5, Math.round((PI * (w / 2 + luk) * 0.5) / 0.26)), sr = (m - 1) / 2; for (let i = 0; i < m; i++) { const a = PI * ((i + 0.5) / m), gh = g * (i === sr ? 1.6 : 1.3), x = Math.cos(a) * (w / 2 + gh * 0.5 + 0.025), y = Math.sin(a) * (luk + gh * 0.5 + 0.025); S.add('D', barwaGlazu(kamien0((PI * (w / 2 + luk) * 0.5) / m * 1.32, g * (i === sr ? 1.6 : 1.3), d * (i === sr ? 1.2 : 1), rand), pick(rand, KAM), MECH, rand, 0.15), '#fff', sc(u + x, y0 + st + y, 0.0, Math.atan2(Math.cos(a) * (w / 2), Math.sin(a) * luk) * -1)); } });
}
// wnętrze paleniska: ciemny łuk przyklejony do okrągłej ściany, od dołu rozgrzany ogniem
function palenisko(S, r, pol, y0, bok, luk) {
  const n = 12, P = [], B = [], zar = lin('#c8602c'), sadza = lin('#3a221a'), kol = (t) => [0, 1, 2].map((k) => zar[k] + (sadza[k] - zar[k]) * Math.min(1, t * 1.5)), W = Array.from({ length: n + 1 }, (_, i) => { const u = -pol + (2 * pol * i) / n; return [u, Math.sqrt(r * r - u * u), bok + luk * Math.sqrt(Math.max(0, 1 - (u / pol) ** 2))]; });
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const [a, b] = [W[i], W[i + 1]], q = k / 4, v = (k + 1) / 4, A = [a[1], y0 + a[2] * q, a[0]], C = [b[1], y0 + b[2] * q, b[0]], D = [b[1], y0 + b[2] * v, b[0]], E = [a[1], y0 + a[2] * v, a[0]]; for (const [p, t] of [[A, q], [D, v], [C, q], [A, q], [E, v], [D, v]]) { P.push(...p); B.push(...kol(t)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.setAttribute('barwa', new THREE.Float32BufferAttribute(B, 3)); S.add('D', g, '#fff', M4(0, 0, 0));
}
// płomień: miękka kropla, w środku jaśniejsza
function plomien(S, x, y, z, r, h, rand) {
  const kropla = (q, w) => new THREE.LatheGeometry([[0.02, 0], [0.8, 0.12], [1, 0.3], [0.78, 0.52], [0.4, 0.76], [0.02, 1]].map(([a, b]) => new THREE.Vector2(a * q, b * w)), 9), p = (rand() - 0.5) * 0.25;
  S.add('D', kropla(r, h), pick(rand, ['#ff9a34', '#ff8a2a', '#ffab42']), M4(x, y, z, p, rand() * 3), 'glow'); S.add('D', kropla(r * 0.6, h * 0.62), '#ffdc7a', M4(x + r * 0.55, y + 0.01, z, p), 'glow');
}
// tynkowe narożniki, które zamieniają prostokątny otwór w łuk (kule je mijają: są małe)
function lukOtworu(S, sc, u, h, w, luk, kol, gr = GR) { const st = h - luk; for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(s * w / 2, st); for (let i = 0; i <= 8; i++) { const a = (i / 8) * H2; sh.lineTo(s * Math.cos(a) * (w / 2), st + Math.sin(a) * luk); } sh.lineTo(s * w / 2, h); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: gr - 0.02, bevelEnabled: false }); g.deleteAttribute('uv'); g.deleteAttribute('normal'); beton(() => S.add('D', wygladz(g.index ? g.toNonIndexed() : g, 0.7), kol, sc(u, 0, -gr + 0.01))); } }
// okno: szyba, rama, szprosy, okiennice i skrzynka z kwiatami; przelot = prawdziwy otwór (bez szyby)
function okno(S, sc, u, y, w, h, rand, { przelot = false, okien = true, skrz = true, szy = '#8fb4c4', szp = 2, zlote = false } = {}) {
  if (zlote && !FAR) { const v = sc.v(u, y, 0.16).applyMatrix4(S.T); OKNA.push([v.x, v.y, v.z, 1.5]); }
  if (!przelot) { S.add('D', new THREE.PlaneGeometry(w, h), zlote ? '#ffcf86' : szy, sc(u, y, 0.012), zlote ? 'glow' : 'solid'); if (!zlote) { S.add('R', new THREE.PlaneGeometry(w * 0.24, h * 0.92), '#c4dbe0', sc(u - w * 0.18, y, 0.016, -0.22)); } drewno(() => { S.box('D', 0.045, h, 0.05, '#efe0c0', sc(u, y, 0.03), 0.01); for (let i = 1; i < szp; i++) S.box('D', w, 0.045, 0.05, '#efe0c0', sc(u, y - h / 2 + (h * i) / szp, 0.03), 0.01); }); }
  drewno(() => { const c = '#7c5030', r = 0.1; for (const s of [-1, 1]) { S.box('D', r, h + r * 2, 0.13, c, sc(u + s * (w / 2 + r / 2), y, 0.03)); } S.box('D', w + r * 2.6, r, 0.15, c, sc(u, y + h / 2 + r / 2, 0.035)); S.box('D', w + r * 3.2, r * 0.9, 0.2, c, sc(u, y - h / 2 - r / 2, 0.06)); });
  if (okien) for (const s of [-1, 1]) { const ww = Math.min(0.52, w * 0.46), x = u + s * (w / 2 + 0.12 + ww / 2); drewno(() => { for (let i = 0; i < 3; i++) S.box('D', ww / 3 - 0.008, h * 1.02, 0.045, shade(S.P.okien, 0.92 + rand() * 0.18), sc(x + ((i - 1) * ww) / 3, y, 0.075), 0.012); for (const q of [-0.3, 0.3]) S.box('D', ww, 0.09, 0.03, shade(S.P.okien, 0.8), sc(x, y + q * h, 0.11), 0.01); }); const r = 0.055; S.add('R', new THREE.CircleGeometry(r, 10), shade(S.P.okien, 0.45), sc(x, y + h * 0.02, 0.1)); }
  if (skrz) { const yy = y - h / 2 - 0.2; drewno(() => S.box('D', w + 0.24, 0.2, 0.24, pick(rand, DESKA), sc(u, yy, 0.2), 0.02)); const n = Math.max(3, Math.round(w / 0.24)); for (let i = 0; i < n; i++) { const v = sc.v(u - w / 2 + (w * (i + 0.5)) / n, yy + 0.14, 0.2 + rand() * 0.05); krzew(S, 'D', v.x, v.y, v.z, 0.14 + rand() * 0.05, rand, { n: 9, det: 0, kwiat: S.P.kwiat, ile: 5 }); } }
}
function latarnia(S, x, y, z, { i = 0.5, zas = 1, hak = null, lan = 0 } = {}) {
  LAMPY.push({ x: x * S.s, y, z: z * S.s, i, zas });
  S.add('D', new THREE.CylinderGeometry(0.075, 0.09, 0.2, 6), '#ffd27a', M4(x, y, z), 'glow'); S.add('D', new THREE.ConeGeometry(0.14, 0.12, 6), ZEL, M4(x, y + 0.16, z)); S.add('D', new THREE.CylinderGeometry(0.11, 0.1, 0.035, 6), ZEL, M4(x, y - 0.115, z)); for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; S.rod('R', V3(x + Math.cos(a) * 0.09, y - 0.11, z + Math.sin(a) * 0.09), V3(x + Math.cos(a) * 0.09, y + 0.11, z + Math.sin(a) * 0.09), 0.008, ZEL, 3); }
  if (lan) S.rod('R', V3(x, y + 0.2, z), V3(x, y + 0.2 + lan, z), 0.012, ZEL, 4); if (hak) { drewno(() => S.rod('D', V3(x, y + 0.3, z), V3(...hak), 0.03, BELKA[1], 5)); S.rod('R', V3(x, y + 0.2, z), V3(x, y + 0.31, z), 0.012, ZEL, 4); }
}

// ---------------- dachy ----------------
// połać: os 'x' = kalenica wzdłuż X; kier −1/+1: w którą stronę spada; pol: szerokość w rzucie, y1: kalenica, y0: okap; lekko wklęsła, z uniesionymi końcami
function polac({ os, a0, a1, mid, pol, y0, y1, zwis = 0.3 }, kier) {
  const R = y1 - y0, W2 = (a1 - a0) / 2, am = (a0 + a1) / 2, dl = Math.hypot(pol, R) * 1.01; const f = (u, s) => { const t = s / dl, q = (u - am) / W2, h = mid + kier * pol * t, y = y1 - R * (1.26 * t - 0.26 * t * t) + zwis * q * q * (1 - 0.45 * t), m = (R * (1.26 - 0.52 * t)) / pol, l = Math.hypot(m, 1); return os === 'x' ? [u, y, h, 0, 1 / l, (kier * m) / l] : [h, y, u, (kier * m) / l, 1 / l, 0]; }; f.dl = dl; return f;
}
function dachG(S, d, { strony = [-1, 1], rand, rzad = 0.54, szer = 0.5, k = 'D', gas = true, wiatr = [1, 1], paleta = S.P.dach, nalot = 0.05, proste = false } = {}) {
  for (const s of strony) { const f = polac(d, s); beton(() => { S.add(k, gonty({ pow: f, dl: f.dl, rzedow: Math.round(f.dl / rzad), szer: () => [Math.round((d.a1 - d.a0) / szer), d.a0, d.a1], rand, paleta, nalot, proste }), '#fff', null); }); drewno(() => S.add('H', podklad(f, d.a0 + 0.03, d.a1 - 0.03, f.dl - 0.02, 0.13), '#8a5a38', null));
    drewno(() => { [d.a0, d.a1].forEach((u, i) => { if (!wiatr[i]) return; const pts = Array.from({ length: 8 }, (_, j) => { const q = f(u + (i ? -0.03 : 0.03), (f.dl * j) / 7 + 0.02); return V3(q[0] - q[3] * 0.05, q[1] - q[4] * 0.05, q[2] - q[5] * 0.05); }); S.add('D', belkaK(pts, 0.09, 0.24), BELKA[2], null); }); }); }
  if (gas) { const f = polac(d, 1), n = 9; S.add('D', kalenica(Array.from({ length: n + 1 }, (_, i) => { const q = f(d.a0 - 0.04 + ((d.a1 - d.a0 + 0.08) * i) / n, 0); return V3(q[0], q[1] + 0.05, q[2]); }), 0.17, paleta, rand), '#fff', null); }
}
// szczyt: tynkowany trójkąt pod dachem z belkami; at: zewnętrzna płaszczyzna, w: połowa szerokości ściany
function szczyt(S, d, face, at, w, y0, rand, { gr = GR, kol = TYNK[0], okienko = true } = {}) {
  const f = polac(d, 1), kon = face[1] === '+' ? d.a1 : d.a0, gor = (h) => { const t = Math.abs(h) / d.pol, q = f(at, t * f.dl); return q[1] - 0.14; }, sh = new THREE.Shape(), n = 10; sh.moveTo(d.mid - w, y0); sh.lineTo(d.mid + w, y0); for (let i = 0; i <= n; i++) { const h = w - (2 * w * i) / n; sh.lineTo(d.mid + h, Math.max(y0 + 0.01, gor(h))); } sh.closePath();
  beton(() => S.add('H', sciankaZ(sh, gr, d.os === 'x' ? 'x' : 'z', 0.012, 4), kol, d.os === 'x' ? M4(face[1] === '+' ? at - gr : at, 0, 0) : M4(0, 0, face[1] === '+' ? at - gr : at))); const sc = na(face, at), y1 = gor(0), yy = (h) => gor(h) - 0.06;
  belka(S, sc, d.mid, y0, d.mid, y1 - 0.1, 0.17, rand); const m = y0 + (y1 - y0) * 0.42; let b = w; for (let h = 0; h < w; h += 0.05) if (gor(h) > m + 0.1) b = h; belka(S, sc, d.mid - b, m, d.mid + b, m, 0.15, rand);
  for (const s of [-1, 1]) { belka(S, sc, d.mid + s * w * 0.95, y0 + 0.05, d.mid + s * 0.12, y1 - 0.25, 0.15, rand, 0.05); const e = w * 0.5; belka(S, sc, d.mid + s * e, y0, d.mid + s * e, Math.min(m, yy(e)), 0.14, rand); belka(S, sc, d.mid + s * 0.1, m - 0.05, d.mid + s * e, y0 + 0.1, 0.12, rand, 0.035); }
  if (okienko) okno(S, sc, d.mid, y0 + (y1 - y0) * 0.3, 0.55, 0.62, rand, { okien: false, skrz: false, zlote: true });
}
function komin(S, [x, z, y0, y1], rand, k = 'D') {
  const w = 0.82, h = y1 - y0; beton(() => { S.box(k, w, h, w, '#a9583c', M4(x, y0 + h / 2, z), 0.02); const n = Math.round(h / 0.17); for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const a = i * H2, dx = Math.cos(a), dz = Math.sin(a), o = (j % 2 ? 0.2 : -0.2) + (rand() - 0.5) * 0.06; for (const q of [o, o - Math.sign(o) * 0.42]) if (rand() < (FAR ? 0 : 0.42)) S.add('D', belkaS(0.36, 0.14, 0.03, 0.012), pick(rand, ['#b9654a', '#a85238', '#c47455', '#9c4a34', '#b05c42', '#c98a6c']), M4(x + dx * w * 0.5 - dz * q, y0 + (j + 0.5) * 0.17, z + dz * w * 0.5 + dx * q, 0, H2 - a)); }
    S.box(k, w + 0.24, 0.16, w + 0.24, '#b3aca0', M4(x, y1 + 0.05, z), 0.04); S.box(k, w + 0.06, 0.14, w + 0.06, '#a9583c', M4(x, y1 + 0.2, z), 0.03); S.add('D', new THREE.CylinderGeometry(0.17, 0.21, 0.36, 10), '#c8694a', M4(x, y1 + 0.42, z)); S.add('D', new THREE.CylinderGeometry(0.13, 0.13, 0.02, 8), '#2c2420', M4(x, y1 + 0.6, z)); });
}

// ---------------- dwór z wieżą ----------------
const roz = (d) => ({ okap: d.okap, y0: d.y0, y1: d.y1 + 0.5 });
const DACH_D = { os: 'x', a0: DWOR.x0 - 0.65, a1: DWOR.x1 + 0.65, mid: 0, pol: DWOR.z1 + DWOR.dach.okap, y0: DWOR.dach.y0, y1: DWOR.dach.y1 + 0.5, zwis: 0.42 };
function dwor(S, rand) {
  const D = DWOR, t0 = TYNK[1], t1 = TYNK[0], bn = na('z-', D.z0), be = na('x+', D.x1);
  // dół: tynk z kamiennym cokołem, góra: mur pruski; ściana północna i wschodnia (reszta to obrót)
  tynk(S, 'z-', D.z0, D.x0, D.x1, 0, TOP, D.dolN, t0); tynk(S, 'x+', D.x1, D.z0 + GR, D.z1 - GR, 0, TOP, D.dolE, t0);
  tynk(S, 'z-', D.z0, D.x0, D.x1, TOP, D.h, D.goraN, t1); tynk(S, 'x+', D.x1, D.z0 + GR, D.z1 - GR, TOP, D.h, D.goraE, t1);
  szkielet(S, bn, D.x0, D.x1, STROP, D.h, D.goraN, rand); szkielet(S, be, D.z0, D.z1, STROP, D.h, D.goraE, rand);
  cokol(S, bn, D.x0, D.x1, 0.62, D.dolN, rand, { rzedy: 2 }); cokol(S, be, D.z0, D.z1, 0.62, D.dolE, rand, { rzedy: 2 });
  for (const [x, z] of [[D.x1, D.z0]]) for (let j = 0; j < 5; j++) S.glaz('D', x - 0.2, z - 0.09, x + 0.09, z + 0.2, 0.5, rand, { y: 0.52 + j * 0.46, det: 2, mech: 0.1, zapad: 0, e: 4.5 });
  // wejścia: łuki z kamienia, otwarte skrzydła drzwi
  { const [p, q, , h] = D.dolN[0], u = (p + q) / 2; lukOtworu(S, bn, u, h, q - p, 0.5, t0); obramowanie(S, bn, u, 0, q - p, h, 0.5, rand); } { const [p, q, , h] = D.dolE[0], u = (p + q) / 2; lukOtworu(S, be, u, h, q - p, 0.5, t0); obramowanie(S, be, u, 0, q - p, h, 0.5, rand); }
  skrzydlo(S, bn, -1.76, 0.02, 0.8, 2.2, S.P.drzwi, rand, { o: 0.09, luk: 0.3 });
  { const [p, q, d, g] = D.dolN[1]; okno(S, bn, (p + q) / 2, (d + g) / 2, q - p, g - d, rand, { przelot: true }); } { const [p, q, d, g] = D.goraN[1]; okno(S, bn, (p + q) / 2, (d + g) / 2, q - p, g - d, rand, { przelot: true, okien: true }); } { const [p, q, d, g] = D.goraE[1]; okno(S, be, (p + q) / 2, (d + g) / 2, q - p, g - d, rand, { przelot: true }); }
  okno(S, bn, -1.0, 4.35, 0.72, 0.95, rand, { okien: false }); okno(S, be, 1.1, 1.55, 0.9, 0.95, rand);
  // strop, podłoga poddasza, sufit
  drewno(() => {
    const w = WLAZ, P = (x0, z0, x1, z1) => S.span('H', x0, STROP, z0, x1, TOP - 0.03, z1, '#8a5f3a', 0.01), i0 = D.z0 + GR, i1 = D.z1 - GR; P(0, i0, w.x0, i1); P(w.x0, i0, D.x1 - GR, w.z0); P(w.x0, w.z1, D.x1 - GR, i1);
    for (let x = 0; x < D.x1 - GR; x += 0.31) { const b = Math.min(0.3, D.x1 - GR - x), x1 = x + b; for (const [z0, z1] of x1 > w.x0 ? [[i0, w.z0], [w.z1, i1]] : [[i0, i1]]) S.span('D', x, TOP - 0.05, z0, x1, TOP, z1, pick(rand, DESKA), 0.012); }
    for (const z of [-3.1, -1.9, -0.7, 0.5, 1.7, 2.9]) if (z < w.z0 - 0.1 || z > w.z1) S.span('D', 0, STROP - 0.2, z - 0.09, D.x1 - GR, STROP, z + 0.09, BELKA[1]); else S.span('D', 0, STROP - 0.2, z - 0.09, w.x0, STROP, z + 0.09, BELKA[1]);
    for (const [x0, z0, x1, z1] of [[w.x0 - 0.1, w.z0 - 0.1, w.x0, w.z1 + 0.1], [w.x0, w.z1, w.x1, w.z1 + 0.1], [w.x0, w.z0 - 0.1, w.x1, w.z0]]) S.span('D', x0, STROP - 0.04, z0, x1, TOP + 0.02, z1, BELKA[0]);
    S.span('H', 0, D.h, D.z0, D.x1, D.h + 0.15, D.z1, '#a87a4c', 0.01); for (const x of [0.2, 1.9, 3.6]) S.span('D', x - 0.1, D.h - 0.2, i0, x + 0.1, D.h, i1, BELKA[0]);
    S.add('R', new THREE.PlaneGeometry(D.x1 - GR, i1 - i0), '#4a2f1d', M4((D.x1 - GR) / 2, 0.02, 0, -H2)); for (let x = 0; x < D.x1 - GR; x += 0.36) S.span('R', x, 0, i0, Math.min(D.x1 - GR, x + 0.35), 0.03, i1, pick(rand, DESKA), 0.008);
  });
  szkielet(S, na('z+', D.z0 + GR), D.x0 + GR, D.x1 - GR, TOP, D.h - 0.02, D.goraN, rand, { zast: false, w: 0.14 }); szkielet(S, na('x-', D.x1 - GR), D.z0 + GR, D.z1 - GR, TOP, D.h - 0.02, D.goraE, rand, { zast: false, w: 0.14 });
  // dach, szczyt, kominy
  dachG(S, DACH_D, { strony: [-1], rand, wiatr: [1, 1], gas: S.s > 0 }); szczyt(S, DACH_D, 'x+', D.x1, D.z1, D.h, rand); komin(S, W.KOMINY[0], rand);
  // balkon nad drzwiami: deski, balustrada, zastrzały
  const B = BALKON; drewno(() => { S.span('H', B.x0, STROP + 0.12, B.z0, B.x1, TOP - 0.05, B.z1, '#8a5f3a'); for (let x = B.x0; x < B.x1 - 0.05; x += 0.29) S.span('D', x, TOP - 0.06, B.z0 - 0.04, Math.min(B.x1, x + 0.28), TOP, B.z1, pick(rand, DESKA), 0.012); });
  balustrada(S, 'x', B.x0, B.x1, B.z0 + 0.075, rand); balustrada(S, 'z', B.z0 + 0.15, B.z1, B.x1 - 0.075, rand);
  // wnętrze: palenisko w wieży, stół z ławą, półki, dywan
  const wr = WIEZA.r; { const sc = na('x+', wr - 0.02); obramowanie(S, sc, 0, 0.12, 0.8, 1.0, 0.4, rand, { g: 0.2, d: 0.3, zgiecie: wr + 0.05 }); palenisko(S, wr + 0.075, 0.42, 0.1, 0.62, 0.42); beton(() => S.box('D', 0.5, 0.12, 1.3, '#9d978b', M4(wr + 0.2, 0.06, 0), 0.03)); for (const [u, a] of [[-0.14, 0.2], [0.12, -0.25], [0, 0.05]]) drewno(() => S.add('D', new THREE.CylinderGeometry(0.055, 0.06, 0.5, 7), '#6b4327', M4(wr + 0.12, 0.2 + (u === 0 ? 0.09 : 0), u, H2, 0, a))); for (let i = 0; i < 5; i++) { const q = 1 - Math.abs(i - 2) * 0.24; plomien(S, wr + 0.13, 0.2, (i - 2) * 0.12, 0.1 * (0.8 + q * 0.3), (0.42 + rand() * 0.1) * q, rand); } LAMPY.push({ x: (wr + 0.5) * S.s, y: 0.6, z: 0, i: 1.0, zas: 1.5 }); }
  latarnia(S, 3.0, 2.2, 0.4, { i: 0.75, lan: 0.4, zas: 1.5 }); latarnia(S, 2.6, 5.0, -0.2, { i: 0.4, lan: 0.35, zas: 1.6 }); latarnia(S, -4.55, 2.0, D.z0 - 0.3, { i: 0.35, hak: [-4.55, 2.42, D.z0] });
  tkan(() => S.add('R', new THREE.CylinderGeometry(1.0, 1.0, 0.02, 24), S.P.tkan, M4(3.4, 0.045, 2.2))); tkan(() => S.add('R', new THREE.CylinderGeometry(0.72, 0.72, 0.024, 24), KREM, M4(3.4, 0.046, 2.2))); tkan(() => S.add('R', new THREE.CylinderGeometry(0.5, 0.5, 0.028, 24), S.P.tkan, M4(3.4, 0.047, 2.2)));
  drewno(() => { for (const y of [1.55, 1.95]) S.box('D', 1.3, 0.05, 0.24, DESKA[0], M4(-0.1, y, D.z0 + GR + 0.13)); for (let i = 0; i < 6; i++) S.add('D', new THREE.CylinderGeometry(0.05, 0.06, 0.16, 8), pick(rand, ['#4f8fae', '#d87a4a', '#e9d9b0', '#7da24a']), M4(-0.6 + i * 0.2, i % 2 ? 1.66 : 2.06, D.z0 + GR + 0.14)); });
}
function balustrada(S, os, a, b, at, rand, { y = TOP, h = MUREK } = {}) {            // pełna balustrada z desek z wyciętymi otworkami
  const n = Math.max(2, Math.round((b - a) / 0.19)); drewno(() => { for (let i = 0; i < n; i++) { const u = a + ((b - a) * (i + 0.5)) / n, w = (b - a) / n - 0.012, hh = h - 0.09, c = pick(rand, DESKA_J); if (os === 'x') S.box('H', w, hh, 0.07, c, M4(u, y + hh / 2, at), 0.014); else S.box('H', 0.07, hh, w, c, M4(at, y + hh / 2, u), 0.014); }
    for (const [yy, t, g] of [[h - 0.045, 0.09, 0.17], [0.13, 0.08, 0.12]]) { if (os === 'x') S.box(yy > 0.5 ? 'H' : 'D', b - a + 0.06, t, g, BELKA[2], M4((a + b) / 2, y + yy, at)); else S.box(yy > 0.5 ? 'H' : 'D', g, t, b - a + 0.06, BELKA[2], M4(at, y + yy, (a + b) / 2)); }
    for (const u of [a + 0.05, b - 0.05]) { const p = os === 'x' ? [u, at] : [at, u]; S.box('D', 0.16, h + 0.1, 0.16, BELKA[0], M4(p[0], y + (h + 0.1) / 2, p[1])); S.add('D', new THREE.SphereGeometry(0.085, 8, 6), BELKA[2], M4(p[0], y + h + 0.15, p[1])); } });
}
function wieza(S, rand) {                                                      // okrągła wieża: raz na całą mapę
  const { r, h, stozek } = WIEZA, R = r + 0.02; beton(() => { const g = new THREE.CylinderGeometry(R - 0.03, R + 0.04, h, 28, 8, true).toNonIndexed(); g.deleteAttribute('uv'); g.deleteAttribute('normal'); S.add('H', wygladz(g, 0.9), '#e9dcc0', M4(0, h / 2, 0)); });
  for (const s of [1, -1]) { const Z = new Side(s), q = rng(919); // te same kamienie po obu stronach
    for (let i = 0; i < 84; i++) { const nisko = i < 34, a = (q() * PI), y = nisko ? q() * STROP * 0.98 : i < 58 ? TOP + q() * 2.3 : 8.6 + q() * (h - 9.2), w = 0.24 + q() * 0.3, hh = 0.16 + q() * 0.14; if (nisko && Math.abs(Math.cos(a)) > 0.86 && y < 1.7) continue; beton(() => Z.add('D', barwaGlazu((i < 58 ? obly : kamien)(w * 1.15, hh * 1.2, 0.13, q), mix(pick(q, KAM), '#e9dcc0', 0.3), MECH, q, 0.12), '#fff', M4(Math.sin(a) * (R - 0.025), y, Math.cos(a) * (R - 0.025), 0, a))); }
    for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * PI; beton(() => Z.add('D', barwaGlazu(kamien(0.58, 0.34, 0.34, q), pick(q, KAM), MECH, q, 0.1), '#fff', M4(Math.sin(a) * (R + 0.02), h - 0.25, Math.cos(a) * (R + 0.02), 0, a))); drewno(() => Z.box('D', 0.16, 0.42, 0.34, BELKA[0], M4(Math.sin(a) * (R + 0.16), h + 0.02, Math.cos(a) * (R + 0.16), 0, a))); }
    for (const a of [0.0, H2]) { const m = M4(Math.sin(a) * (R + 0.005), 0, Math.cos(a) * (R + 0.005), 0, a), sc = (u, y, o = 0, k = 0, ry = 0) => m.clone().multiply(M4(u, y, o, 0, ry, k)); sc.v = (u, y, o) => V3(u, y, o).applyMatrix4(m); skrzydlo(Z, sc, 0, 9.2, 0.56, 1.1, '#33495a', q, { o: 0.0, luk: 0.28 }); obramowanie(Z, sc, 0, 9.2, 0.56, 1.1, 0.28, q, { g: 0.16, d: 0.14 }); }
  }
  // stożek z gontów: rozkloszowany okap, wysmukły czubek z kulą
  const Rs = r + 0.72, H = stozek - h, dl = Math.hypot(Rs, H) * 1.02, pow = (u, s) => { const t = s / dl, q = Rs * (0.2 * t + 0.8 * t ** 1.5) + 0.02, y = stozek - H * t, dq = (Rs * (0.2 + 1.2 * Math.sqrt(t))) / H, l = Math.hypot(1, dq), c = Math.cos(u), z = Math.sin(u); return [c * q, y, z * q, c / l, dq / l, z / l]; };
  beton(() => S.add('D', gonty({ pow, dl, rzedow: 14, szer: (s) => { const t = s / dl, q = Rs * (0.2 * t + 0.8 * t ** 1.5); return [Math.max(6, Math.round((q * 6.283) / 0.42)), 0, PI * 2]; }, rand, paleta: GONT, nalot: 0.04 }), '#fff', null)); drewno(() => S.add('H', podklad(pow, 0, PI * 2, dl, 0.1, 24, 6, 0.3), '#7a4e30', null));
  S.add('D', new THREE.SphereGeometry(0.16, 10, 8), '#e2b04a', M4(0, stozek + 0.1, 0)); S.rod('D', V3(0, stozek, 0), V3(0, stozek + 1.15, 0), 0.03, '#b98a35', 6, 0.012); S.add('D', new THREE.SphereGeometry(0.075, 8, 6), '#e2b04a', M4(0, stozek + 0.55, 0));
}

// ---------------- chata z galerią ----------------
const DACH_C = { os: 'z', a0: CHATA.z0 - 0.6, a1: CHATA.z1 + 0.6, mid: (CHATA.x0 + CHATA.x1) / 2, pol: (CHATA.x1 - CHATA.x0) / 2 + CHATA.dach.okap, y0: CHATA.dach.y0, y1: CHATA.dach.y1 + 0.5, zwis: 0.36 };
function chata(S, rand) {
  const D = CHATA, bn = na('z-', D.z0), bs = na('z+', D.z1), bw = na('x-', D.x0), t = TYNK[S.s > 0 ? 0 : 2];
  tynk(S, 'z-', D.z0, D.x0, D.x1, 0, D.h, D.n, t); tynk(S, 'z+', D.z1, D.x0, D.x1, 0, D.h, D.s, t); tynk(S, 'x-', D.x0, D.z0 + GR, D.z1 - GR, 0, D.h, D.w, t); beton(() => S.span('H', D.x1 - GR, 0, D.z0 + GR, D.x1, D.h, D.z1 - GR, t, 0.012));
  szkielet(S, bn, D.x0, D.x1, STROP - 0.1, D.h, [], rand); szkielet(S, bs, D.x0, D.x1, STROP - 0.1, D.h, [], rand); szkielet(S, bw, D.z0, D.z1, STROP - 0.1, D.h, [], rand, { slup: 1.5 });
  for (const [sc, a, b] of [[bn, D.x0, D.x1], [bs, D.x0, D.x1], [bw, D.z0, D.z1]]) for (const u of [a + 0.09, b - 0.09]) belka(S, sc, u, 0, u, STROP, 0.18, rand);
  cokol(S, bn, D.x0, D.x1, 0.5, D.n, rand); cokol(S, bs, D.x0, D.x1, 0.5, D.s, rand); cokol(S, bw, D.z0, D.z1, 0.5, D.w, rand);
  for (const [sc, L] of [[bn, D.n], [bs, D.s], [bw, D.w]]) for (const [p, q, d, g] of L) { const u = (p + q) / 2; if (d < 0.1) { lukOtworu(S, sc, u, g, q - p, 0.45, t); obramowanie(S, sc, u, 0, q - p, g, 0.45, rand); } else okno(S, sc, u, (d + g) / 2, q - p, g - d, rand, { przelot: true, okien: sc !== bs }); }
  skrzydlo(S, bn, 13.28, 0.02, 0.78, 2.2, S.P.drzwi, rand, { o: 0.09, luk: 0.3 }); skrzydlo(S, bs, 13.4, 0.02, 0.62, 2.1, S.P.drzwi, rand, { o: 0.09, luk: 0.25 });
  // piętro: okna z okiennicami, drzwi na galerię (zamknięte)
  okno(S, bn, 12.0, 4.35, 0.8, 1.0, rand, { zlote: true }); okno(S, bn, 14.6, 4.35, 0.8, 1.0, rand); okno(S, bs, 13.3, 4.35, 0.95, 1.05, rand, { zlote: true }); okno(S, bw, -11.6, 4.45, 0.75, 0.95, rand, { skrz: false }); okno(S, bw, -6.6, 4.45, 0.85, 0.95, rand, { skrz: false }); skrzydlo(S, bw, -9.3, TOP, 1.0, 2.05, S.P.drzwi, rand, { o: 0.04, luk: 0.45 }); obramowanie(S, bw, -9.3, TOP, 1.0, 2.05, 0.45, rand, { g: 0.15, d: 0.14 });
  // wnętrze izby
  drewno(() => { S.add('R', new THREE.PlaneGeometry(D.x1 - D.x0 - GR * 2, D.z1 - D.z0 - GR * 2), '#4a2f1d', M4((D.x0 + D.x1) / 2, 0.02, (D.z0 + D.z1) / 2, -H2)); for (let x = D.x0 + GR; x < D.x1 - GR - 0.01; x += 0.36) S.span('R', x, 0, D.z0 + GR, Math.min(D.x1 - GR, x + 0.35), 0.03, D.z1 - GR, pick(rand, DESKA), 0.008); S.span('H', D.x0 + GR, STROP, D.z0 + GR, D.x1 - GR, STROP + 0.1, D.z1 - GR, '#8a5f3a', 0.01); for (let z = D.z0 + 0.9; z < D.z1 - 0.4; z += 1.25) S.span('D', D.x0 + GR, STROP - 0.2, z - 0.09, D.x1 - GR, STROP, z + 0.09, BELKA[1]); });
  { const [x0, z0, x1, z1] = D.scianka; beton(() => S.span('H', x0, 0, z0, x1, STROP, z1, t, 0.012)); drewno(() => { for (const x of [x0 + 0.02, x1 - 0.1]) S.span('D', x - 0.05, 0, z0 - 0.035, x + 0.13, STROP, z1 + 0.035, BELKA[0]); for (const y of [1.05, 2.0]) { S.box('D', 1.7, 0.05, 0.26, DESKA[1], M4(14.6, y + 0.3, z1 + 0.14)); for (let i = 0; i < 6; i++) S.add('D', rand() < 0.5 ? new THREE.CylinderGeometry(0.06, 0.07, 0.18, 8) : new THREE.SphereGeometry(0.075, 8, 6), pick(rand, ['#4f8fae', '#d87a4a', '#e9d9b0', '#7da24a', '#c9a24a']), M4(13.95 + i * 0.26, y + 0.41, z1 + 0.14)); } }); }
  latarnia(S, 12.0, 2.15, -8.6, { i: 0.85, lan: 0.45, zas: 1.5 }); latarnia(S, 14.6, 2.15, -11.2, { i: 0.5, lan: 0.45, zas: 1.3 });
  tkan(() => { S.box('R', 1.9, 0.02, 1.2, S.P.tkan, M4(12.1, 0.045, -7.0)); S.box('R', 1.6, 0.022, 0.9, KREM, M4(12.1, 0.046, -7.0)); S.box('R', 1.3, 0.024, 0.6, S.P.tkan, M4(12.1, 0.047, -7.0)); });
  dachG(S, DACH_C, { rand }); szczyt(S, DACH_C, 'z-', D.z0, (D.x1 - D.x0) / 2, D.h, rand); szczyt(S, DACH_C, 'z+', D.z1, (D.x1 - D.x0) / 2, D.h, rand); komin(S, W.KOMINY[1], rand);
  galeria(S, rand);
  pnacze(S, sciana('z+', D.z1 + 0.05, 10.95), -0.4, 0.5, 0, 3.6, rand, { gora: true, n: 9, lisc: 0.19 }); pnacze(S, sciana('z-', D.z0 - 0.05, 11.1), -0.5, 0.9, 0, 4.4, rand, { gora: true, n: 11, lisc: 0.2, bok: -1 });
}
function podest(S, g, os, rand) {                                                // deski, legary i belka czołowa galerii
  drewno(() => { S.span('H', g.x0, STROP + 0.14, g.z0, g.x1, TOP - 0.05, g.z1, '#855a36', 0.012); if (os === 'x') for (let z = g.z0; z < g.z1 - 0.04; z += 0.27) S.span('D', g.x0 - 0.04, TOP - 0.06, z, g.x1, TOP, Math.min(g.z1, z + 0.26), pick(rand, DESKA), 0.012); else for (let x = g.x0; x < g.x1 - 0.04; x += 0.27) S.span('D', x, TOP - 0.06, g.z0, Math.min(g.x1, x + 0.26), TOP, g.z1, pick(rand, DESKA), 0.012);
    for (let z = g.z0 + 0.2; z < g.z1; z += 1.05) S.span('D', g.x0 + 0.02, STROP - 0.02, z - 0.07, g.x1, STROP + 0.15, z + 0.07, BELKA[1]); S.span('D', g.x0 - 0.02, STROP - 0.04, g.z0, g.x0 + 0.17, TOP - 0.06, g.z1, BELKA[2]); });
}
function galeria(S, rand) {
  podest(S, GALERIA, 'x', rand); podest(S, POMOST, 'x', rand); drewno(() => { S.span('D', POMOST.x0, STROP - 0.04, POMOST.z1 - 0.16, POMOST.x1, TOP - 0.06, POMOST.z1 + 0.02, BELKA[2]); S.span('D', POMOST.x1 - 0.16, STROP - 0.04, POMOST.z0, POMOST.x1 + 0.02, TOP - 0.06, POMOST.z1, BELKA[2]); });
  for (const [x0, z0, x1, z1] of W.BALUSTRADY.slice(0, 5)) if (x1 - x0 > z1 - z0) balustrada(S, 'x', x0, x1, (z0 + z1) / 2, rand); else balustrada(S, 'z', z0, z1, (x0 + x1) / 2, rand);
  for (const [x, z] of W.SLUPY) { drewno(() => { S.box('H', 0.22, STROP - 0.12, 0.22, pick(rand, BELKA), M4(x, STROP / 2 + 0.06, z), 0.03); for (const [dx, dz] of x < 0 ? [[x < -4 ? 1 : -1, 0]] : x > 9 ? [[-1, 0]] : [[0, 1], [0, -1]]) { if (z + dz < -11.3 || z + dz * 0.7 > -0.9 || (x > 0 && z < -1.1 && z > -4.7 && dz)) continue; const [m, l] = between(V3(x, STROP - 0.75, z), V3(x + dx * 0.62, STROP - 0.05, z + dz * 0.62)); S.add('D', kostka(0.12, l, 0.12, 0.018), BELKA[2], m); } }); S.glaz('D', x - 0.24, z - 0.24, x + 0.24, z + 0.24, 0.22, rand, { det: 2, mech: 0.3 }); }
  // schody z kamienia: każdy stopień to płyta na podmurówce
  for (let k = 0; k < SCHODY.n; k++) { const z0 = SCHODY.z1 - (SCHODY.n - k) * SCHODY.run, z1 = z0 + SCHODY.run, y = SCHODY.rise * (k + 1); beton(() => { S.span('H', SCHODY.x0 + 0.06, 0, z0 + 0.05, SCHODY.x1 - 0.06, y - 0.1, z1 + 0.02, '#a39d90', 0.03); S.span('H', SCHODY.x0, y - 0.13, z0, SCHODY.x1, y, z1 + 0.05, pick(rand, ['#c6bfaf', '#bab3a5', '#d0c9b8']), 0.045); }); }
  for (const s of [-1, 1]) { const x = s < 0 ? SCHODY.x0 : SCHODY.x1; for (let k = 0; k < SCHODY.n; k++) { const z = SCHODY.z1 - (SCHODY.n - k - 0.5) * SCHODY.run, h = SCHODY.rise * (k + 1) - 0.14; for (let y = 0; y < h - 0.1; ) { const hh = Math.min(h - y, 0.24 + rand() * 0.16); beton(() => S.add('D', barwaGlazu(kamien(SCHODY.run * (0.96 + rand() * 0.14), hh * 1.05, 0.14, rand), pick(rand, KAM), MECH, rand, 0.3), '#fff', M4(x - s * 0.06, y + hh / 2, z, 0, s * H2))); y += hh; } } }
  { const sc = na('z+', SCHODY.z1 + 0.05), h = SCHODY.rise * SCHODY.n - 0.16; cokol(S, sc, SCHODY.x0, SCHODY.x1, h, [], rand, { rzedy: 8, gr: 0.12 }); }          // tył schodów w przejściu pod galerią
  // kładka na poddasze: deski w poprzek, belki i linowe poręcze
  const L = KLADKA, zm = (L.z0 + L.z1) / 2; drewno(() => { for (let x = L.x0 + 0.02; x < L.x1 - 0.03; x += 0.235) S.box('H', 0.22, 0.07, L.z1 - L.z0 - 0.04 + rand() * 0.12, pick(rand, DESKA_J), M4(x + 0.11, TOP - 0.035, zm + (rand() - 0.5) * 0.05, (rand() - 0.5) * 0.01, (rand() - 0.5) * 0.03), 0.014); for (const z of [L.z0 + 0.2, L.z1 - 0.2]) S.span('H', L.x0 - 0.1, TOP - 0.24, z - 0.08, L.x1 + 0.15, TOP - 0.07, z + 0.08, BELKA[0]); for (const z of [L.z0, L.z1]) for (const x of [L.x0 + 0.1, (L.x0 + L.x1) / 2, L.x1 - 0.1]) S.box('D', 0.1, 1.05, 0.1, BELKA[2], M4(x, TOP + 0.42, z)); });
  for (const z of [L.z0, L.z1]) for (const y of [0.86, 0.45]) for (const [a, b] of [[L.x0 + 0.1, (L.x0 + L.x1) / 2], [(L.x0 + L.x1) / 2, L.x1 - 0.1]]) tkan(() => S.add(y > 0.6 ? 'H' : 'D', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(a, TOP + y, z), V3((a + b) / 2, TOP + y - 0.06, z), V3(b, TOP + y, z)]), 6, 0.026, 5), '#d9b985', null));
  latarnia(S, 7.7, 2.2, -7.85, { i: 0.3, lan: 0.45 }); latarnia(S, 10.42, TOP + 1.75, -10.0, { i: 0.3, hak: [10.6, TOP + 2.1, -10.0] });
  // doniczki na balustradzie i pnącze na słupach
  for (const z of [-10.4, -9.2, -4.9, -3.9]) { drewno(() => S.box('D', 0.22, 0.2, 0.62, pick(rand, DESKA), M4(GALERIA.x0 - 0.12, TOP + MUREK - 0.12, z))); for (let i = 0; i < 3; i++) krzew(S, 'D', GALERIA.x0 - 0.13, TOP + MUREK + 0.02, z + (i - 1) * 0.19, 0.13 + rand() * 0.04, rand, { n: 9, det: 0, kwiat: S.P.kwiat, ile: 5 }); }
  pnacze(S, sciana('x-', GALERIA.x0 - 0.05, -11.0), -0.3, 0.35, STROP + 0.2, 1.7, rand, { n: 6, lisc: 0.17 }); pnacze(S, sciana('x-', GALERIA.x0 - 0.05, -5.4), -0.6, 0.8, STROP + 0.2, 1.3, rand, { n: 9, lisc: 0.17 });
}

// ---------------- zasłona przed spawnem: stodółka z wiatą ----------------
const DACH_S = { os: 'x', a0: STODOLA.x0 - 0.5, a1: STODOLA.x1 + 0.35, mid: (STODOLA.z0 + STODOLA.z1) / 2, pol: (STODOLA.z1 - STODOLA.z0) / 2 + STODOLA.dach.okap, y0: STODOLA.dach.y0, y1: STODOLA.dach.y1 + 0.45, zwis: 0.3 };
function stodola(S, rand) {
  const D = STODOLA, t = TYNK[S.s > 0 ? 2 : 0], bn = na('z-', D.z0), bs = na('z+', D.z1), bw = na('x-', D.x0), be = na('x+', D.x1); beton(() => S.span('H', D.x0, 0, D.z0, D.x1, D.h, D.z1, t, 0.02));
  for (const [sc, a, b] of [[bn, D.x0, D.x1], [bs, D.x0, D.x1], [bw, D.z0, D.z1], [be, D.z0, D.z1]]) { szkielet(S, sc, a, b, 0.42, D.h, sc === bn ? [[-1.5, -0.1, 0, 2.2]] : sc === bs ? [[0.2, 1.6, 0, 2.2]] : [], rand, { slup: 1.5 }); cokol(S, sc, a, b, 0.5, [], rand); }
  skrzydlo(S, bn, -0.8, 0, 1.3, 2.15, S.P.drzwi, rand, { luk: 0.55, o: 0.06 }); obramowanie(S, bn, -0.8, 0, 1.3, 2.15, 0.55, rand); skrzydlo(S, bs, 0.9, 0, 1.3, 2.15, S.P.drzwi, rand, { luk: 0.55, o: 0.06 }); obramowanie(S, bs, 0.9, 0, 1.3, 2.15, 0.55, rand);
  okno(S, bn, 1.3, 1.5, 0.75, 0.8, rand); okno(S, bn, -2.75, 1.5, 0.7, 0.8, rand); okno(S, bs, -1.6, 1.5, 0.85, 0.85, rand); okno(S, bw, -17.5, 1.5, 0.8, 0.8, rand);
  dachG(S, DACH_S, { rand }); szczyt(S, DACH_S, 'x-', D.x0, (D.z1 - D.z0) / 2, D.h, rand); szczyt(S, DACH_S, 'x+', D.x1, (D.z1 - D.z0) / 2, D.h, rand, { okienko: false }); komin(S, W.KOMINY[2], rand);
  // wiata: daszek na słupach, ściana z desek od strony stawu
  const Q = WIATA, zm = (Q.z0 + Q.z1) / 2, d = { os: 'z', a0: Q.z0 - 0.25, a1: Q.z1 + 0.25, mid: Q.x0 - 0.1, pol: Q.x1 - Q.x0 + 0.45, y0: Q.y + 0.02, y1: Q.y + 0.95, zwis: 0.1 }; const f = polac(d, 1); beton(() => S.add('D', gonty({ pow: f, dl: f.dl, rzedow: 8, szer: () => [Math.round((d.a1 - d.a0) / 0.36), d.a0, d.a1], rand, paleta: S.P.dach, nalot: 0.25 }), '#fff', null)); drewno(() => { S.add('H', podklad(f, d.a0 + 0.03, d.a1 - 0.03, f.dl - 0.02, 0.1), '#8a5a38', null);
    for (const z of [Q.z0 + 0.1, Q.z1 - 0.1]) { S.box('H', 0.2, Q.y, 0.2, BELKA[0], M4(Q.x1 - 0.1, Q.y / 2, z), 0.03); const [m, l] = between(V3(Q.x1 - 0.1, Q.y - 0.7, z), V3(Q.x1 - 0.1, Q.y - 0.05, z + (z < zm ? 0.6 : -0.6))); S.add('D', kostka(0.11, l, 0.11, 0.018), BELKA[2], m); } S.span('D', Q.x1 - 0.2, Q.y - 0.16, Q.z0, Q.x1, Q.y + 0.02, Q.z1, BELKA[2]);
    for (let x = Q.x0; x < Q.tyl - 0.05; x += 0.24) S.span('H', x, 0, Q.z1 - 0.13, Math.min(Q.tyl, x + 0.232), Q.y + 0.1 + (Q.tyl - x) * 0.15, Q.z1 - 0.03, pick(rand, DESKA), 0.014); for (const y of [0.5, 1.8]) S.span('D', Q.x0, y, Q.z1 - 0.03, Q.tyl, y + 0.12, Q.z1 + 0.03, BELKA[1]); });
  latarnia(S, 4.9, 1.95, Q.z0 + 0.3, { i: 0.35, lan: 0.35 });
  pnacze(S, sciana('x-', D.x0 - 0.05, -16.2), -0.4, 0.5, 0, 2.6, rand, { gora: true, n: 8, lisc: 0.18 });
}

// ---------------- osłony i drobiazgi ----------------
const bela = (S, k, x, y, z, w, h, d, rand, ry = 0) => { tkan(() => { S.add(k, otoczak(w, h, d, rand, { det: 3, e: 7, zapad: 0, ciecia: 0, garb: 0.05 }), pick(rand, SIANO), M4(x, y, z, 0, ry)); for (const o of [-0.27, 0.27]) S.box('R', 0.035, h * 1.01, d * 1.01, '#b98a4a', M4(x, y + h / 2, z, 0, ry).multiply(M4(o * w, 0, 0)), 0.01); S.add('R', trawa(rand, 14, w * 0.42), SIANO[2], M4(x, y + h - 0.05, z, 0, 0, 0, 1, 0.6, 1)); S.add('R', trawa(rand, 12, w * 0.6), SIANO[0], M4(x, y - 0.02, z, 0, 0, 0, 1, 0.5, 1)); }); };
const kolo = (S, x, y, z, r, ry, rx = 0) => { const m = M4(x, y, z, rx, ry); drewno(() => { S.add('D', new THREE.TorusGeometry(r, 0.055, 6, 18), BELKA[2], m); for (let i = 0; i < 8; i++) S.add('D', new THREE.BoxGeometry(0.045, r * 0.98, 0.05), DESKA[0], m.clone().multiply(M4(0, 0, 0, 0, 0, (i / 8) * 6.283)).multiply(M4(0, r * 0.5, 0))); S.add('D', new THREE.CylinderGeometry(0.1, 0.1, 0.16, 10), BELKA[0], m.clone().multiply(M4(0, 0, 0, H2))); }); };
const PROP = {
  woz(S, { x, z, w, d, h }, rand) {                                            // wóz z sianem
    drewno(() => { for (let i = 0; i < 4; i++) S.box('H', w - 0.1, 0.09, d / 4 - 0.02, pick(rand, DESKA), M4(x, 0.56, z - d / 2 + (d * (i + 0.5)) / 4)); for (const s of [-1, 1]) { for (const y of [0.72, 0.92]) S.box('H', w, 0.17, 0.06, pick(rand, DESKA_J), M4(x, y, z + s * (d / 2 - 0.05))); for (const u of [-0.45, 0, 0.45]) S.box('D', 0.09, 0.62, 0.09, BELKA[2], M4(x + u * w, 0.8, z + s * (d / 2 - 0.01))); S.box('H', 0.06, 0.36, d - 0.12, pick(rand, DESKA_J), M4(x + s * (w / 2 - 0.05), 0.82, z)); S.rod('D', V3(x + w / 2 - 0.1, 0.55, z + s * 0.35), V3(x + w / 2 + 0.95, 0.1, z + s * 0.28), 0.045, BELKA[2], 6); } S.box('H', w * 0.5, 0.4, 0.3, BELKA[1], M4(x - 0.2, 0.32, z)); });
    for (const s of [-1, 1]) kolo(S, x - 0.35, 0.5, z + s * (d / 2 + 0.08), 0.48, 0); tkan(() => S.add('H', otoczak(w - 0.25, h - 0.6, d - 0.2, rand, { det: 4, e: 2.8, zapad: 0.3, ciecia: 3, garb: 0.12 }), SIANO[0], M4(x, 0.6, z))); tkan(() => { for (let i = 0; i < 6; i++) S.add('R', trawa(rand, 14, 0.4), pick(rand, SIANO), M4(x + (rand() - 0.5) * w * 0.7, h - 0.22 - rand() * 0.15, z + (rand() - 0.5) * d * 0.6)); });
    drewno(() => S.rod('D', V3(x - 0.5, h - 0.35, z + 0.2), V3(x - 0.95, h + 0.65, z + 0.35), 0.022, DESKA_J[0], 5));
  },
  siano(S, { x, z, w, d, h, y = 0 }, rand) { const a = h * 0.52; bela(S, 'H', x - w * 0.25, y, z, w * 0.5, a, d, rand); bela(S, 'H', x + w * 0.25, y, z, w * 0.5, a, d, rand); bela(S, 'H', x + 0.02, y + a, z, w * 0.94, h - a, d * 0.86, rand); },
  grzadka(S, { x, z, w, d, h }, rand) {                                         // kamienna rabata pełna kwiatów
    beton(() => S.span('H', x - w / 2 + 0.14, 0, z - d / 2 + 0.14, x + w / 2 - 0.14, 0.42, z + d / 2 - 0.14, '#6a5138')); const P = []; for (let u = -w / 2; u < w / 2 - 0.1; u += 0.44) P.push([u + 0.22, -d / 2 + 0.12, 0], [u + 0.22, d / 2 - 0.12, 0]); for (let v = -d / 2 + 0.36; v < d / 2 - 0.2; v += 0.42) P.push([-w / 2 + 0.12, v + 0.1, 1], [w / 2 - 0.12, v + 0.1, 1]);
    for (const [u, v, q] of P) { const l = 0.5 + rand() * 0.08; S.glaz('H', x + u - (q ? 0.15 : l / 2), z + v - (q ? l / 2 : 0.15), x + u + (q ? 0.15 : l / 2), z + v + (q ? l / 2 : 0.15), 0.44 + rand() * 0.12, rand, { det: 2, mech: 0.5, ciecia: 3 }); }
    for (let i = 0; i < 5; i++) { const u = -w / 2 + (w * (i + 0.5)) / 5, r = 0.36 + rand() * 0.06; krzew(S, 'H', x + u, h - 0.42, z + (rand() - 0.5) * 0.24, r, rand, { n: 22, kwiat: i % 2 ? S.P.kwiat : S.P.kwiat2, ile: 16, sp: 1.05 }); } kwiaty(S, x, z, rand, 26, 0.95, 0.35, [...S.P.kwiat, ...S.P.kwiat2], 0.42);
  },
  ule(S, { x, z, w, d, h }, rand) {                                             // trzy plecione ule na ławie
    drewno(() => { S.box('H', w, 0.09, d, DESKA[0], M4(x, 0.38, z)); for (const u of [-0.4, 0.4]) S.box('H', 0.12, 0.36, d * 0.8, BELKA[2], M4(x + u * w, 0.18, z)); });
    for (let i = 0; i < 3; i++) { const u = x + (i - 1) * w * 0.32, r = 0.31, H = h - 0.42, pr = []; for (let k = 0; k <= 18; k++) { const t = k / 18; pr.push(new THREE.Vector2(Math.max(0.001, r * Math.sqrt(Math.max(0, 1 - t ** 2.6)) * (1 + 0.045 * Math.sin(t * 46))), H * t)); } const g = new THREE.LatheGeometry(pr, 16).toNonIndexed(); g.deleteAttribute('uv'); g.deleteAttribute('normal'); tkan(() => S.add('H', wygladz(g, 1.2), pick(rand, SIANO), M4(u, 0.42, z))); S.add('D', new THREE.CircleGeometry(0.065, 10), '#3a2a1c', M4(u, 0.52, z + S.s * 0 + 0.315)); S.box('D', 0.2, 0.03, 0.1, DESKA[1], M4(u, 0.45, z + 0.34)); }
  },
  beczki(S, { x, z, w, d, h, y = 0 }, rand) { for (const s of [-1, 1]) { const r = Math.min(w / 4, d / 2) * 1.04, m = M4(x + s * w * 0.25, y, z, 0, rand() * 6), f = profilB(r, h), c = pick(rand, DESKA); drewno(() => S.add('H', beczkaD(r, h, 16), c, m)); for (const q of [0.1, 0.32, 0.68, 0.9]) S.add('D', new THREE.CylinderGeometry(f(h * (q + 0.025)) + 0.008, f(h * (q - 0.025)) + 0.008, 0.05, 16, 1, true), '#5b5f63', m.clone().multiply(M4(0, h * q, 0))); if (s > 0) for (let i = 0; i < 8; i++) { const a = rand() * 6.28, q = Math.sqrt(rand()) * r * 0.6; S.add('D', new THREE.SphereGeometry(0.075, 7, 5), pick(rand, ['#d8483a', '#e0603a', '#c93b34', '#8fbf4a']), m.clone().multiply(M4(Math.cos(a) * q, h - 0.02 + rand() * 0.05, Math.sin(a) * q))); } } },
  drewno(S, { x, z, w, d, h }, rand) {                                          // sąg drewna
    drewno(() => { for (const s of [-1, 1]) for (const v of [-0.3, 0.3]) S.rod('D', V3(x + s * (w / 2 - 0.05), 0, z + v * d), V3(x + s * (w / 2 - 0.05), h + 0.12, z + v * d), 0.05, BELKA[2], 6); }); const r = 0.125; let j = 0; for (let y = r; y < h - 0.03; y += r * 1.76, j++) for (let u = -w / 2 + 0.2 + (j % 2) * r; u < w / 2 - 0.16; u += r * 2.02) { const q = r * (0.88 + rand() * 0.16), l = d * (0.94 + rand() * 0.1), m = M4(x + u, y, z + (rand() - 0.5) * 0.05, H2, 0, rand() * 6); drewno(() => S.add('H', new THREE.CylinderGeometry(q, q, l, 8, 1, true), pick(rand, ['#7b5636', '#8a6340', '#6d4b30', '#94704a']), m)); for (const e of [-1, 1]) { S.add('H', new THREE.CircleGeometry(q, 8), pick(rand, ['#e0b983', '#d6ab72', '#e8c694']), M4(x + u, y, z + e * l * 0.5 + m.elements[14] - z, 0, e > 0 ? 0 : PI)); S.add('R', new THREE.RingGeometry(q * 0.45, q * 0.58, 8), '#c4955c', M4(x + u, y, z + e * (l * 0.5 + 0.004) + m.elements[14] - z, 0, e > 0 ? 0 : PI)); } }
  },
  skrzynie(S, { x, z, w, d, h, y = 0 }, rand) {                                 // skrzynie z plonami
    const sk = (cx, cy, cz, a, b, c, ry, pel) => { const m = M4(cx, cy, cz, 0, ry); drewno(() => { S.add('H', kostka(a - 0.07, b - 0.05, c - 0.07, 0.02), '#7b5232', m.clone().multiply(M4(0, b / 2 - 0.02, 0))); const n = 3; for (let i = 0; i < n; i++) { const yy = (b * (i + 0.5)) / n, t = b / n - 0.025; for (const s of [-1, 1]) { S.add('H', kostka(a, t, 0.05, 0.014), pick(rand, DESKA_J), m.clone().multiply(M4(0, yy, s * (c / 2 - 0.025)))); S.add('H', kostka(0.05, t, c - 0.06, 0.014), pick(rand, DESKA_J), m.clone().multiply(M4(s * (a / 2 - 0.025), yy, 0))); } } for (const s of [-1, 1]) for (const q of [-1, 1]) S.add('D', kostka(0.09, b, 0.09, 0.014), DESKA[1], m.clone().multiply(M4(s * (a / 2 - 0.03), b / 2, q * (c / 2 - 0.03)))); });
      if (pel) for (let i = 0; i < 12; i++) S.add('D', new THREE.SphereGeometry(0.085 + rand() * 0.03, 9, 6), pick(rand, pel), m.clone().multiply(M4((rand() - 0.5) * (a - 0.25), b + rand() * 0.03, (rand() - 0.5) * (c - 0.25)))); };
    const a = h * 0.54; sk(x - w * 0.24, y, z, w * 0.5, a, d * 0.96, 0); sk(x + w * 0.25, y, z, w * 0.5, a, d * 0.96, 0); sk(x, y + a, z, w * 0.84, h - a - 0.06, d * 0.84, 0.06, rand() < 0.5 ? ['#f08a2e', '#e9782a', '#f6a03c'] : ['#8fbf4a', '#a9cc56', '#d8483a']);
  },
  stol(S, { x, z, w, d, h }, rand) { drewno(() => { for (let i = 0; i < 4; i++) S.box('H', w / 4 - 0.01, 0.08, d, pick(rand, DESKA), M4(x - w / 2 + (w * (i + 0.5)) / 4, h - 0.04, z)); for (const s of [-1, 1]) { S.box('H', w * 0.7, h - 0.08, 0.1, BELKA[2], M4(x, (h - 0.08) / 2, z + s * d * 0.34)); } S.box('H', 0.1, 0.1, d * 0.7, BELKA[1], M4(x, 0.3, z)); S.box('H', w * 0.62, h * 0.75, d * 0.58, '#5c3d26', M4(x, h * 0.4, z)); }); S.add('D', new THREE.SphereGeometry(0.17, 10, 7), '#d89a52', M4(x - 0.15, h + 0.05, z + 0.3, 0, 0, 0, 1.3, 0.7, 1)); S.add('D', new THREE.CylinderGeometry(0.09, 0.11, 0.24, 9), S.P.okien, M4(x + 0.2, h + 0.12, z - 0.35)); S.add('D', new THREE.CylinderGeometry(0.16, 0.1, 0.08, 10), KREM, M4(x - 0.05, h + 0.04, z - 0.1)); },
  pien(S, { x, z, w, d, h }, rand) {                                            // powalony, omszały pień
    drewno(() => { const g = pienG([V3(-w / 2, h * 0.48, 0), V3(0, h * 0.5, 0.03), V3(w / 2, h * 0.47, -0.02)], [h * 0.5, h * 0.52, h * 0.46], 18, 0), p = g.attributes.position, n = g.attributes.normal, B = new Float32Array(p.count * 3), a = lin('#8a6242'), m = lin(MECH); for (let i = 0; i < p.count; i++) { const t = smooth(0.35, 0.85, n.getY(i) + 0.3 * Math.sin(p.getX(i) * 4)) * 0.85, f = 0.75 + 0.3 * n.getY(i); for (let k = 0; k < 3; k++) B[i * 3 + k] = a[k] * f * (1 - t) + m[k] * t; } g.setAttribute('barwa', new THREE.BufferAttribute(B, 3)); S.add('H', g, '#fff', M4(x, 0, z)); for (const s of [-1, 1]) { S.add('H', new THREE.CircleGeometry(h * 0.49, 20), '#e0b983', M4(x + s * (w / 2 + 0.002), h * 0.48, z, 0, s * H2)); for (const q of [0.35, 0.65]) S.add('R', new THREE.RingGeometry(h * 0.48 * q, h * 0.48 * q + 0.02, 20), '#bf9058', M4(x + s * (w / 2 + 0.007), h * 0.48, z, 0, s * H2)); } });
    for (let i = 0; i < 5; i++) { const u = x - w * 0.35 + rand() * w * 0.7, q = 0.07 + rand() * 0.05; S.add('D', new THREE.CylinderGeometry(0.025, 0.035, 0.12, 6), '#f3e6cc', M4(u, 0.1, z + d * 0.5 + 0.06 + rand() * 0.1)); S.add('D', new THREE.SphereGeometry(q, 9, 5, 0, 6.3, 0, H2), '#d8483a', M4(u, 0.14, z + d * 0.5 + 0.1)); } tkan(() => { for (let i = 0; i < 4; i++) kepa(S, x + (rand() - 0.5) * w, z + (rand() < 0.5 ? -1 : 1) * d * 0.52, rand, 12); });
  },
  donica(S, { x, z, w, d, h, y = 0 }, rand) { drewno(() => { for (let i = 0; i < 5; i++) for (const s of [-1, 1]) S.box('H', 0.06, 0.52, d / 5 - 0.012, pick(rand, DESKA_J), M4(x + s * (w / 2 - 0.03), y + 0.26, z - d / 2 + (d * (i + 0.5)) / 5)); for (const s of [-1, 1]) S.box('H', w, 0.52, 0.06, pick(rand, DESKA_J), M4(x, y + 0.26, z + s * (d / 2 - 0.03))); S.box('H', w - 0.1, 0.46, d - 0.1, '#5c4530', M4(x, y + 0.24, z)); }); for (let i = 0; i < 3; i++) krzew(S, 'H', x, y + h - 0.32, z + (i - 1) * d * 0.29, 0.31, rand, { n: 18, kwiat: S.P.kwiat, ile: 14, sp: 1.0 }); },
  komoda(S, { x, z, w, d, h }, rand) { drewno(() => { S.box('H', w - 0.04, h - 0.08, d - 0.04, DESKA[1], M4(x, h / 2 - 0.02, z), 0.03); S.box('H', w, 0.07, d, DESKA_J[0], M4(x, h - 0.035, z), 0.02); for (const y of [0.28, 0.62]) for (const v of [-0.25, 0.25]) { S.box('D', 0.04, 0.26, d * 0.42, DESKA_J[2], M4(x + w / 2, y, z + v * d), 0.012); S.add('D', new THREE.SphereGeometry(0.025, 6, 5), '#c9a24a', M4(x + w / 2 + 0.03, y, z + v * d)); } }); S.add('D', new THREE.CylinderGeometry(0.1, 0.07, 0.2, 9), '#4f8fae', M4(x, h + 0.1, z + 0.3)); kwiaty(S, x, z + 0.3, rand, 9, 0.12, 0.2, S.P.kwiat, h + 0.16); S.add('D', new THREE.CylinderGeometry(0.03, 0.03, 0.16, 7), KREM, M4(x, h + 0.08, z - 0.3)); S.add('D', new THREE.ConeGeometry(0.022, 0.07, 5), '#ffd27a', M4(x, h + 0.2, z - 0.3), 'glow'); LAMPY.push({ x: x * S.s, y: h + 0.3, z: (z - 0.3) * S.s, i: 0.35, zas: 0.8 }); },
};
function mur(S, [x0, z0, x1, z1, , h], rand) {                                  // suchy mur z obłych kamieni
  const dl = x1 - x0; beton(() => S.span('H', x0, 0, z0 + 0.1, x1 - 0.1, h - 0.14, z1 - 0.1, '#8d887c')); let y = 0; for (let r = 0; r < 3; r++) { const hh = h / 3; let u = x0; while (u < x1 - 0.1) { const w = Math.min(x1 - u, 0.46 + rand() * 0.34); S.glaz('H', u, z0, u + w, z1, hh * (r === 2 ? 0.99 : 1.12), rand, { y, det: 2, e: 4.2, zapad: r ? 0 : 0.2, ciecia: 4, mech: r === 2 ? 0.9 : 0.3, zap: 0.02 }); u += w; } y += hh; }
}
function studnia(S, rand) {
  const { x, z, r, h, dach: [a, b] } = STUDNIA; beton(() => { const g = new THREE.LatheGeometry([[r * 0.72, 0.3], [r * 0.72, h - 0.1], [r * 0.9, h - 0.1], [r * 0.9, 0]].map(([p, q]) => new THREE.Vector2(p, q)), 20).toNonIndexed(); g.deleteAttribute('uv'); g.deleteAttribute('normal'); S.add('H', wygladz(g, 0.6), '#8d887c', M4(x, 0, z)); });
  for (let j = 0; j < 4; j++) { const n = 13, hh = h / 4; for (let i = 0; i < n; i++) { const w = ((i + (j % 2) * 0.5) / n) * 6.283; const gora = j === 3; beton(() => S.add('H', barwaGlazu(gora ? otoczak(0.46, hh * 1.05, 0.36, rand, { det: 1, e: 4.5, zapad: 0, ciecia: 3 }) : otoczak(0.47, hh * 1.16, 0.32, rand, { det: 1, e: 3.4, zapad: 0, ciecia: 0 }), pick(rand, KAM), MECH, rand, gora ? 0.6 : 0.25), '#fff', M4(x + Math.sin(w) * r * (gora ? 0.86 : 0.89), hh * j - (gora ? 0 : 0.02), z + Math.cos(w) * r * (gora ? 0.86 : 0.93), 0, w))); } }
  S.add('D', new THREE.CircleGeometry(r * 0.74, 18), '#2f8f8a', M4(x, 0.42, z, -H2)); drewno(() => { for (const k of [-1, 1]) S.box('H', 0.17, a + 0.35 - h + 0.3, 0.17, BELKA[0], M4(x, (h - 0.3 + a + 0.35) / 2, z + k * (r - 0.12)), 0.025); S.rod('D', V3(x, 1.7, z - r + 0.1), V3(x, 1.7, z + r - 0.1), 0.075, DESKA[0], 8); });
  for (let i = 0; i < 7; i++) tkan(() => S.add('D', new THREE.TorusGeometry(0.095, 0.02, 5, 10), '#d9b985', M4(x, 1.7, z - 0.18 + i * 0.05))); S.rod('D', V3(x + 0.1, 1.7, z), V3(x + 0.1, 1.22, z), 0.013, '#d9b985', 4); drewno(() => S.add('D', beczkaD(0.15, 0.24, 10), DESKA[0], M4(x + 0.1, 0.96, z)));
  const d = { os: 'z', a0: z - r - 0.22, a1: z + r + 0.22, mid: x, pol: r + 0.3, y0: a - 0.05, y1: b + 0.12, zwis: 0.1 }; dachG(S, d, { rand, rzad: 0.36, szer: 0.36 });
}
function mostek(S, rand) {
  const M = MOSTEK, xm = (M.x0 + M.x1) / 2, z0 = M.stopnie[0][0], z1 = M.stopnie[2][1], zm = (z0 + z1) / 2, L = z1 - z0, yy = (z) => 0.4 - 0.27 * Math.abs((z - zm) / (L / 2)) ** 2.6;
  drewno(() => { const n = 17; for (let i = 0; i < n; i++) { const z = z0 + (L * (i + 0.5)) / n; S.box('H', M.x1 - M.x0 + 0.02 + rand() * 0.06, 0.08, L / n - 0.018, pick(rand, DESKA_J), M4(xm + (rand() - 0.5) * 0.03, yy(z) - 0.04, z, Math.atan2(yy(z - 0.1) - yy(z + 0.1), 0.2), 0, (rand() - 0.5) * 0.015), 0.018); }
    for (const x of [M.x0, M.x1]) { const pts = (o, k = 0) => Array.from({ length: 9 }, (_, i) => { const z = z0 + (L * i) / 8; return V3(x, yy(z) + o + k * (1 - ((z - zm) / (L / 2)) ** 2), z); }); S.add('D', belkaK(pts(-0.12), 0.12, 0.2), BELKA[2], null); S.add('H', belkaK(pts(0.72, 0.14), 0.11, 0.1), BELKA[0], null); S.add('D', belkaK(pts(0.4, 0.08), 0.06, 0.07), BELKA[2], null); for (let i = 0; i < 5; i++) { const z = z0 + 0.1 + ((L - 0.2) * i) / 4; S.box('D', 0.13, 0.98, 0.13, pick(rand, BELKA), M4(x, yy(z) + 0.36, z), 0.02); S.add('D', new THREE.SphereGeometry(0.08, 8, 6), BELKA[2], M4(x, yy(z) + 0.9, z)); } } });
  latarnia(S, M.x0 - 0.02, 1.62, z0 + 0.1, { i: 0.25, hak: null, lan: 0 }); drewno(() => S.box('D', 0.1, 1.5, 0.1, BELKA[1], M4(M.x0, 0.75, z0 + 0.1)));
}
function ogrod(S, rand) {
  W.SKALY.forEach((s, i) => s.forEach(([x0, z0, x1, z1, y0, y1], k) => S.glaz('H', x0, z0, x1, z1, y1 - (k ? s[k - 1][5] - 0.25 : 0), rand, { y: k ? s[k - 1][5] - 0.25 : 0, det: 5, e: i === 1 || i === 2 ? 2.9 : 3.4, ciecia: 7, kol: KAM[(i + k) % KAM.length], zapad: k ? 0 : 0.2, zap: 0.08, mech: i === 1 || i === 2 ? 0.55 : 0.85 })));
  W.GLAZY.forEach(([x0, z0, x1, z1, h], i) => S.glaz('H', x0, z0, x1, z1, h, rand, { det: 6, e: 4.4, ciecia: 6, kol: KAM[i * 2], zap: 0.07, garb: 0.035 }));
  for (const m of W.MURY) mur(S, m, rand); for (const p of W.PROPS) PROP[p.t](S, p, rand); studnia(S, rand); mostek(S, rand);
  // żywopłot: gęste kłęby w bryle kolizji
  for (const q of W.ZYWOPLOT) zywoplot(S, q, rand);
  // stary dąb: żebrowany pień, korzenie, konary i wielka korona
  { const { x, z, r, h } = DAB; drzewo(S, 'H', x, z, h + 0.4, 3.0, rand, { r: r * 0.86, zebra: 0.16, seg: 14, gal: 5, n: 10, li: 26, det: 2 }); drewno(() => { for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + rand() * 0.4, q = 1.0 + rand() * 0.5; const K = [[0.2, 0.95, 0], [0.75, 0.52, 0.03], [1.22, 0.2, 0.1], [1.7, 0.05, 0.2], [2.1, -0.06, 0.32]].map(([k, y, sk]) => V3(Math.cos(a + sk) * r * k * (k > 1.5 ? q : 1), y, Math.sin(a + sk) * r * k * (k > 1.5 ? q : 1))); S.add('D', pienG(K, [0.16, 0.25, 0.19, 0.11, 0.05], 10), '#ad805e', M4(x, 0, z)); } }); for (let i = 0; i < 6; i++) kwiaty(S, x + Math.cos(i * 1.05) * 1.35, z + Math.sin(i * 1.05) * 1.35, rand, 7, 0.4, 0.22, ['#ffffff', '#f7f2ff', '#ffe9a8']);
    // huśtawka na konarze
    const hx = x + 1.75, hz = z + 0.9; for (const k of [-0.28, 0.28]) S.rod('D', V3(hx, 0.55, hz + k), V3(hx + 0.05, 4.9, hz + k), 0.016, '#d9b985', 4); drewno(() => S.box('D', 0.28, 0.05, 0.72, DESKA_J[0], M4(hx, 0.55, hz))); }
  // rabatki, kępy i kamyki przy ścianach i osłonach (poza ścieżkami)
  const KW = [[-13.6, -8.4], [-15.2, -7.4], [-14.6, -14.8], [-9.9, -16.6], [-7.2, -20.4], [-12.6, -20.6], [-5.3, -14.2], [3.4, -13.6], [6.9, -10.4], [4.3, -4.9], [0.2, -4.7], [15.2, -1.6], [14.4, 1.6], [6.6, -17.9], [12.9, -20.8], [15.2, -17.4], [5.6, -24.8], [-4.6, -25.6], [14.4, -24.6], [-13.8, -24.4], [6.6, 0.6], [11.2, 2.4], [-14.9, -2.6], [-7.9, -10.2]];
  for (const [x, z] of KW) { const t = rand(); if (t < 0.72) kwiaty(S, x, z, rand, 10 + Math.floor(rand() * 9), 0.55 + rand() * 0.35, 0.26, t < 0.24 ? ['#ffffff', '#fff3d0'] : t < 0.5 ? S.P.kwiat : ['#ffd84a', '#ffe58a', '#ffb83e']); for (let i = 0; i < 3; i++) kepa(S, x + (rand() - 0.5) * 1.5, z + (rand() - 0.5) * 1.5, rand, 8 + Math.floor(rand() * 7)); }
  for (let i = 0; i < 90; i++) { const x = (rand() - 0.5) * 31, z = -26.6 + rand() * 26.4; if (naSciezce(x * S.s, z * S.s) > -0.35 || wBryle(x * S.s, z * S.s, 0.1) || brzeg(x, z) > -0.5) continue; kepa(S, x, z, rand, 6 + Math.floor(rand() * 8)); }
  // krzewy przy ścianach domów
  for (const [x, z, r, k] of [[4.45, -4.25, 0.34, 0], [0.75, -4.2, 0.4, 1], [15.4, -13.6, 0.36, 1], [-4.2, -16.1, 0.38, 1], [-4.15, -19.2, 0.42, 0], [2.0, -19.85, 0.34, 1], [-3.2, -19.8, 0.36, 1], [-2.9, -15.2, 0.4, 0], [5.6, 0.2, 0.36, 1], [5.65, 1.1, 0.4, 0]]) krzew(S, 'D', x, r * 0.6, z, r, rand, { n: 24, kwiat: k ? S.P.kwiat : S.P.kwiat2, ile: 12 });
}

// ---------------- ziemia: ścieżki, trawa, brzegi (mapa masek + rysunek w shaderze) ----------------
const STAWY = [1, -1].map((s) => krzywa(W.STAW.map(([x, z]) => [x * s, z * s]), 90));
const odc = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const SC = []; for (const [w, ...p] of W.SCIEZKI) { const n = p.length * 5, c = new THREE.CatmullRomCurve3(p.map(([x, z]) => V3(x, 0, z))).getPoints(n).map((q) => [q.x, q.z]); for (const s of [1, -1]) for (let i = 0; i < n; i++) SC.push([[c[i][0] * s, c[i][1] * s], [c[i + 1][0] * s, c[i + 1][1] * s], w]); }
function naSciezce(x, z) { let d = -9; for (const [a, b, w] of SC) { if (Math.min(a[0], b[0]) - 3 > x || Math.max(a[0], b[0]) + 3 < x || Math.min(a[1], b[1]) - 3 > z || Math.max(a[1], b[1]) + 3 < z) continue; d = Math.max(d, w - odc(x, z, a, b)); } return d; }   // metry w głąb ścieżki (ujemne: poza nią)
function brzeg(x, z) { let best = -9; for (const P of STAWY) { let m = 9, wn = false; if (Math.abs(x - P[0][0]) > 15) continue; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) wn = !wn; m = Math.min(m, odc(x, z, a, b)); } best = Math.max(best, wn ? m : -m); } return best; }   // metry w głąb stawu
const NISKIE = W.MAP.colliders.filter((b) => b[1] < 0.4 && b[4] < 8.9 && b[4] > 0.5 || (b[4] === W.WIEZA.h)); const wBryle = (x, z, m = 0) => NISKIE.some((b) => x > b[0] - m && x < b[3] + m && z > b[2] - m && z < b[5] + m);
const OB = { x: 24, z: 36, nx: 384, nz: 576 };
function maski() {
  const { nx, nz } = OB, d = new Uint8Array(nx * nz * 4), ao = new Float32Array(nx * nz).fill(1), ix = (x) => Math.floor(((x + OB.x) / (2 * OB.x)) * nx), iz = (z) => Math.floor(((z + OB.z) / (2 * OB.z)) * nz), B = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (const b of NISKIE) { const m = Math.min(0.9, 0.25 + b[4] * 0.3), i0 = Math.max(0, ix(b[0] - m)), i1 = Math.min(nx - 1, ix(b[3] + m)), j0 = Math.max(0, iz(b[2] - m)), j1 = Math.min(nz - 1, iz(b[5] + m)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = ((i + 0.5) / nx) * 2 * OB.x - OB.x, z = ((j + 0.5) / nz) * 2 * OB.z - OB.z, q = Math.hypot(Math.max(b[0] - x, 0, x - b[3]), Math.max(b[2] - z, 0, z - b[5])); ao[j * nx + i] = Math.min(ao[j * nx + i], 1 - 0.48 * (1 - smooth(0, m, q))); } }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = ((i + 0.5) / nx) * 2 * OB.x - OB.x, z = ((j + 0.5) / nz) * 2 * OB.z - OB.z, k = (j * nx + i) * 4, l = wIzbie(x, 0.5, z); d[k] = B(0.5 + naSciezce(x, z) / 4); d[k + 1] = B(ao[j * nx + i] * (l < 1 ? 0.45 + l * 0.55 : 1)); d[k + 2] = B(0.5 + brzeg(x, z) / 5); d[k + 3] = B(szum(x * 0.16 + 7, z * 0.16 + 3) * 0.65 + szum(x * 0.45, z * 0.45 + 20) * 0.35); }
  const t = new THREE.DataTexture(d, nx, nz, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const GLSL_UV = `vec2 uvm = vec2((vWP.x + ${OB.x.toFixed(1)}) / ${(2 * OB.x).toFixed(1)}, (vWP.z + ${OB.z.toFixed(1)}) / ${(2 * OB.z).toFixed(1)}); vec4 ms = texture2D(uMaski, uvm);`;
const swiatP = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;'); };
function matZiemi(mk) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0 }), fak = gladkie().map; m.onBeforeCompile = (sh) => {
    sh.uniforms.uMaski = { value: mk }; sh.uniforms.uFak = { value: fak }; swiatP(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform sampler2D uMaski, uFak;').replace('#include <map_fragment>', `{
      ${GLSL_UV} vec2 p = vWP.xz; vec4 a = texture2D(uFak, p * 0.11, 1.5), b = texture2D(uFak, p * 0.33 + 0.3, 2.0), t = texture2D(uFak, vec2(p.x + p.y * 0.3, p.y - p.x * 0.3) * 0.42, 1.6);
      float sz = (b.b - 0.5) * 0.7;
      vec3 tr = mix(vec3(0.285, 0.480, 0.085), vec3(0.480, 0.660, 0.140), smoothstep(0.2, 0.8, ms.a + (a.r - 0.5) * 0.9)); tr = mix(tr, vec3(0.680, 0.740, 0.220), smoothstep(0.5, 0.85, a.b + (b.r - 0.5) * 0.4) * 0.45);
      tr *= 1.0 + (t.g - 0.5) * 0.26 + (b.r - 0.5) * 0.18;
      float ds = (ms.r - 0.5) * 4.0 + sz * 0.5, sc = smoothstep(-0.12, 0.2, ds); vec3 pi = mix(vec3(0.800, 0.610, 0.370), vec3(0.930, 0.760, 0.530), smoothstep(0.0, 0.8, ds) * 0.75 + (a.g - 0.5) * 0.5); pi *= 1.0 + (b.b - 0.5) * 0.24;
      tr *= mix(0.88, 1.0, smoothstep(0.02, 0.8, -ds));
      float br = (ms.b - 0.5) * 5.0 + sz * 0.3, mo = smoothstep(-0.62, -0.3, br); vec3 mu = mix(vec3(0.62, 0.52, 0.32), vec3(0.34, 0.42, 0.28), smoothstep(-0.35, 0.1, br)); mu *= 1.0 + (b.b - 0.5) * 0.4;
      vec3 k = mix(mix(tr, pi, sc), mu, mo); float od = smoothstep(17.0, 22.0, max(abs(p.x), abs(p.y) - 11.0)); k = mix(k, tr * vec3(0.86, 0.95, 0.88), od * (1.0 - sc) * 0.8); diffuseColor.rgb = k * ms.g; }`);
  }; m.customProgramCacheKey = () => 'wioska-ziemia'; return m;
}
function matWody(mk, uT) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0, envMapIntensity: 0.55 }), fak = gladkie().map; m.onBeforeCompile = (sh) => {
    sh.uniforms.uMaski = { value: mk }; sh.uniforms.uFak = { value: fak }; sh.uniforms.uT = uT; swiatP(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform sampler2D uMaski, uFak; uniform float uT;').replace('#include <map_fragment>', `{
      ${GLSL_UV} vec2 p = vWP.xz; float d = (ms.b - 0.5) * 5.0; vec4 a = texture2D(uFak, p * 0.22 + vec2(uT * 0.006, 0.0)), b = texture2D(uFak, p * 0.6 - vec2(0.0, uT * 0.013)), c = texture2D(uFak, p * 0.55 + vec2(uT * 0.017, uT * 0.009));
      float g = smoothstep(0.05, 1.9, d + (a.r - 0.5) * 0.9); vec3 k = mix(vec3(0.340, 0.740, 0.600), vec3(0.060, 0.400, 0.420), g); k = mix(k, vec3(0.62, 0.74, 0.50), (1.0 - smoothstep(0.0, 0.6, d)) * 0.45);
      float pr = 1.0 - abs(sin(p.x * 3.1 + b.r * 5.0 + uT * 0.5) + sin(p.y * 3.4 + c.b * 5.0 - uT * 0.42)) * 0.8; k += vec3(0.12, 0.20, 0.16) * smoothstep(0.0, 1.0, pr) * (1.0 - g * 0.6) * 0.4;
      float f = d + (b.b - 0.5) * 0.16 + sin(uT * 0.9 + p.x * 1.3 + p.y) * 0.02, pi = 1.0 - smoothstep(0.05, 0.10, f), kr = smoothstep(0.035, 0.0, abs(f - 0.24 - 0.05 * sin(uT * 0.7))) * 0.55; k = mix(k, vec3(0.80, 0.93, 0.86), max(pi * 0.75, kr)); diffuseColor.rgb = k * (0.45 + 0.55 * ms.g); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 p = vWP.xz; float t = uT; vec2 w = vec2(sin(p.y * 4.6 + t * 1.2 + sin(p.x * 2.9 - t * 0.6)), cos(p.x * 4.1 - t * 1.0 + sin(p.y * 2.4 + t * 0.5))) * 0.022 + vec2(sin(p.x * 10.0 + p.y * 6.6 + t * 2.0), cos(p.y * 11.0 - p.x * 5.6 - t * 1.7)) * 0.005; normal = normalize((viewMatrix * vec4(w.x, 1.0, w.y, 0.0)).xyz); }`);
  }; m.customProgramCacheKey = () => 'wioska-woda'; return m;
}
// wysokość terenu: płasko na mapie, dalej skarpa i pagórki; przy drodze za spawnem łagodniej
const PROG = [[0, 0], [0.5, 0.2], [1.4, 0.8], [3, 1.5], [5, 2.0], [8, 2.6], [12, 3.4], [18, 4.8], [26, 6.6], [38, 8.6], [55, 10]];
function wys(x, z) { const d = Math.hypot(Math.max(Math.abs(x) - HX - 0.3, 0), Math.max(Math.abs(z) - HZ - 0.3, 0)); if (d <= 0) return 0; let h = 10; for (let i = 0; i + 1 < PROG.length; i++) if (d < PROG[i + 1][0]) { const [a, p] = PROG[i], [b, q] = PROG[i + 1]; h = p + ((q - p) * (d - a)) / (b - a); break; } const s = z < 0 ? 1 : -1, r = Math.abs(z) > HZ ? Math.exp(-(((x * s - 1.6) / 2.6) ** 2)) * (1 - smooth(9, 24, d)) : 0; return h * (0.78 + 0.5 * szum(x * 0.13 + 5, z * 0.13 + 9)) * (1 - 0.93 * r); }
function teren(mk) {
  const P = [], PR = PROG.map((p) => p[0]), O = []; const X = HX + 0.3, Z = HZ + 0.3; for (let i = 0; i < 14; i++) O.push([-X + (2 * X * i) / 14, -Z, 0, -1]); for (let i = 0; i < 22; i++) O.push([X, -Z + (2 * Z * i) / 22, 1, 0]); for (let i = 0; i < 14; i++) O.push([X - (2 * X * i) / 14, Z, 0, 1]); for (let i = 0; i < 22; i++) O.push([-X, Z - (2 * Z * i) / 22, -1, 0]);
  const Q = []; O.forEach((o, i) => { const pop = O[(i + O.length - 1) % O.length]; if (pop[2] !== o[2] || pop[3] !== o[3]) for (const t of [0, 0.25, 0.5, 0.75]) { const nx = pop[2] * (1 - t) + o[2] * t, nz = pop[3] * (1 - t) + o[3] * t, l = Math.hypot(nx, nz); Q.push([o[0], o[1], nx / l, nz / l]); } Q.push(o); });
  const R = Q.map(([x, z, nx, nz]) => PR.map((d) => { const a = x + nx * d, b = z + nz * d; return [a, wys(a, b), b]; })), q = (a, b, c, d) => P.push(...a, ...c, ...b, ...a, ...d, ...c); for (let i = 0; i < R.length; i++) { const n = R[(i + 1) % R.length]; for (let j = 0; j + 1 < PR.length; j++) q(R[i][j], R[i][j + 1], n[j + 1], n[j]); }
  q([-X, 0, -Z], [-X, 0, Z], [X, 0, Z], [X, 0, -Z]); for (let i = 0; i < P.length; i += 9) { const ux = P[i + 3] - P[i], uz = P[i + 5] - P[i + 2], vx = P[i + 6] - P[i], vz = P[i + 8] - P[i + 2]; if (uz * vx - ux * vz < 0) for (let k = 0; k < 3; k++) { const t = P[i + 3 + k]; P[i + 3 + k] = P[i + 6 + k]; P[i + 6 + k] = t; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.Mesh(wygladz(g, 1.1), matZiemi(mk)); m.name = 'Teren_Wioska'; m.receiveShadow = true; m.castShadow = false; return m;
}
function stawy(root, mk, S, rand) {                                             // tafla (raz na całą mapę: S.s > 0), otoczaki, lilie i trzciny
  if (S.s > 0) { const P = []; for (const c of STAWY) { const sh = new THREE.Shape(c.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ShapeGeometry(sh).toNonIndexed().attributes.position; for (let i = 0; i < g.count; i++) P.push(g.getX(i), 0.05, -g.getY(i)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const uT = { value: 0 }, m = new THREE.Mesh(g, matWody(mk, uT)); m.name = 'wioska-woda'; m.userData.uT = uT; m.userData.deco = true; m.receiveShadow = true; root.add(m); }
  const c = krzywa(W.STAW, 54), M = MOSTEK; c.forEach(([x, z], i) => { const [a, b] = c[(i + 1) % c.length], dx = a - x, dz = b - z, l = Math.hypot(dx, dz) || 1, o = 0.12 + rand() * 0.14, znak = brzeg(x + (dz / l) * 0.2, z - (dx / l) * 0.2) > 0 ? -1 : 1, X = x + (dz / l) * o * znak, Z = z - (dx / l) * o * znak, w = 0.5 + rand() * 0.44, d = 0.34 + rand() * 0.26, h = 0.17 + rand() * 0.2; if (X > M.x0 - 0.2 && X < M.x1 + 0.2 && Z > -10 && Z < -5) return; if (wBryle(X, Z, 0)) return; beton(() => S.add('D', barwaGlazu(otoczak(w, h, d, rand, { det: 2, e: 2.7, zapad: 0.6, ciecia: 3 }), pick(rand, KAM), MECH, rand, 0.35), '#fff', M4(X, 0, Z, 0, Math.atan2(-dz, dx)))); if (rand() < 0.35) beton(() => S.add('R', barwaGlazu(otoczak(w * 0.5, h * 0.6, d * 0.55, rand, { det: 1, e: 2.5, zapad: 0.5, ciecia: 2 }), pick(rand, KAM), MECH, rand, 0.2), '#fff', M4(X + (rand() - 0.5) * 0.6, 0, Z + (rand() - 0.5) * 0.6, 0, rand() * 6))); });
  for (const [x, z, r] of [[0.6, -9.6, 0.3], [1.1, -9.2, 0.22], [4.9, -7.4, 0.32], [4.4, -7.0, 0.24], [5.1, -6.9, 0.2], [2.6, -6.6, 0.28], [0.3, -7.4, 0.24], [-0.3, -7.0, 0.3], [3.0, -11.3, 0.26]]) { const cut = 0.5; S.add('R', new THREE.CircleGeometry(r, 14, cut / 2, PI * 2 - cut), pick(rand, ['#5fa83e', '#73b84a', '#4f9436']), M4(x, 0.062, z, -H2, rand() * 6)); if (rand() < 0.5) for (let j = 0; j < 2; j++) for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.283 + j * 0.4, q = j ? 0.045 : 0.085; S.add('R', new THREE.SphereGeometry(0.05, 5, 4), j ? '#fff0f6' : pick(rand, ['#f7a8cc', '#f3c3e6']), M4(x + Math.cos(a) * q, 0.09 + j * 0.035, z + Math.sin(a) * q, 0, -a, 0.5, 1.3, 0.35, 0.65)); } }
  for (const [x, z] of [[5.6, -8.0], [5.2, -10.4], [0.4, -10.9], [2.9, -5.75]]) { tkan(() => { for (let i = 0; i < 3; i++) S.add('R', trawa(rand, 16, 0.26), pick(rand, ['#5f9430', '#6da337', '#7fb544']), M4(x + (rand() - 0.5) * 0.6, 0, z + (rand() - 0.5) * 0.5, 0, 0, 0, 1.5, 3.2, 1.5)); }); for (let i = 0; i < 4; i++) { const a = x + (rand() - 0.5) * 0.7, b = z + (rand() - 0.5) * 0.6, h = 0.9 + rand() * 0.35; S.rod('R', V3(a, 0, b), V3(a + 0.04, h, b), 0.012, '#6da337', 4); S.add('R', new THREE.CylinderGeometry(0.035, 0.035, 0.2, 6), '#7a4a28', M4(a + 0.035, h - 0.05, b)); } }
}

// ---------------- skraj mapy i las ----------------
function skraj(S, rand) {
  const wol = (x, z, r) => !wBryle(x, z, r - 0.4) && Math.hypot(x - 1.4, z + 27) > 2.6;
  // głazy, krzewy i płot wzdłuż granic: wschód (x = 16) i północ (z = −27)
  const L = []; for (let z = -26.4; z < 27; z += 2.15) if (!(z > -13.9 && z < -4.2)) L.push([HX + 0.75, z + (rand() - 0.5) * 0.5, 0]); for (let x = -15.6; x < 15.8; x += 2.15) L.push([x + (rand() - 0.5) * 0.5, -HZ - 0.75, 1]);
  L.forEach(([x, z, n], i) => { if (!wol(x, z, 0.6)) return; const t = (i * 7 + (S.s > 0 ? 0 : 0)) % 5, a = 1.7 + rand() * 1.1, h = t < 2 ? 1.5 + rand() * 1.3 : 0.7 + rand() * 0.5, d = 1.7 + rand() * 0.5; if (t < 3) S.glaz('H', x - (n ? a : d) / 2 + (n ? 0 : 0.25), z - (n ? d : a) / 2 - (n ? 0.25 : 0), x + (n ? a : d) / 2 + (n ? 0 : 0.25), z + (n ? d : a) / 2 - (n ? 0.25 : 0), h, rand, { det: 2, mech: 0.9, ciecia: 7, zapad: 0.3, e: 3 });
    if (t >= 2) for (let k = 0; k < 3; k++) { const r = 0.5 + rand() * 0.35; krzew(S, 'D', x + (n ? (k - 1) * 0.75 : rand() * 0.6), r * 0.7 + wys(x, z) * 0.5, z + (n ? -rand() * 0.6 : (k - 1) * 0.75), r, rand, { n: 24, det: 0, kwiat: rand() < 0.35 ? pick(rand, [S.P.kwiat, S.P.kwiat2, ['#ffffff', '#fff3d0']]) : null, ile: 12, ciemno: pick(rand, ['#5a9650', '#629c4e', '#6aa258']), jasno: pick(rand, ['#bce07a', '#aad46e', '#c8e486']) }); } });
  // brama ze ścieżką za spawnem: słupy z belką, furtka i płot
  { const x0 = -0.6, x1 = 3.0, z = -HZ - 0.15; drewno(() => { for (const x of [x0, x1]) { S.box('H', 0.28, 2.9, 0.28, BELKA[0], M4(x, 1.45, z), 0.04); S.glaz('D', x - 0.34, z - 0.34, x + 0.34, z + 0.34, 0.4, rand, { det: 2, mech: 0.4 }); } S.add('D', belkaK([V3(x0 - 0.5, 2.85, z), V3(x0 + 0.6, 3.05, z), V3((x0 + x1) / 2, 3.15, z), V3(x1 - 0.6, 3.05, z), V3(x1 + 0.5, 2.85, z)], 0.3, 0.22), BELKA[2], null); for (const s of [0, 1]) { const m = s ? x1 - 0.95 : x0 + 0.95; for (let i = 0; i < 7; i++) { const u = m + (i - 3) * 0.23, h = 1.25 + 0.22 * Math.cos((i - 3) * 0.4) + (s ? i : 6 - i) * -0.03; S.box('H', 0.17, h, 0.05, pick(rand, DESKA_J), M4(u, h / 2 + 0.08, z - 0.02), 0.02); } for (const y of [0.35, 1.05]) S.box('D', 1.66, 0.11, 0.05, DESKA[1], M4(m, y, z + 0.04)); } });
    latarnia(S, x0 + 0.45, 2.45, z, { i: 0.3, lan: 0.35 }); latarnia(S, x1 - 0.45, 2.45, z, { i: 0.3, lan: 0.35 }); pnacze(S, sciana('z+', z + 0.16, x1), -0.35, 0.35, 2.9, 1.5, rand, { n: 6 }); }
  const plot = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 1.3); drewno(() => { for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n; S.box('D', 0.13, 1.1, 0.13, pick(rand, BELKA), M4(x, 0.5 + wys(x, z) * 0.6, z, 0, 0, (rand() - 0.5) * 0.08), 0.02); } }); for (const y of [0.45, 0.82]) for (let i = 0; i < n; i++) { const p = [0, 1].map((k) => { const t = (i + k) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return V3(x, y + wys(x, z) * 0.6 + (rand() - 0.5) * 0.06, z); }); drewno(() => S.rod('D', p[0], p[1], 0.045, pick(rand, DESKA), 5)); } }; plot([3.2, -27.2], [15.6, -27.2]); plot([-0.8, -27.2], [-15.6, -27.2]); plot([16.2, -26.6], [16.2, -14.4]); plot([16.2, -4.0], [16.2, 26.6]);
}
function las(root, rand) {                                                       // drzewa: bliższe pełne, dalsze powielane (InstancedMesh)
  FAR = true; const S1 = new Side(1), S2 = new Side(-1); for (const S of [S1, S2]) { const r = rng(8123); for (const [x, z, h, R] of [[18.6, -24.0, 4.2, 2.3], [20.6, -16.6, 5.0, 2.7], [19.6, -1.6, 4.4, 2.3], [18.9, 5.6, 3.8, 2.0], [20.4, 12.4, 4.8, 2.6], [18.8, 20.6, 4.2, 2.2], [11.6, -30.2, 4.4, 2.4], [5.4, -30.8, 3.8, 1.9], [-4.6, -30.4, 4.2, 2.2], [-11.4, -30.6, 4.8, 2.6]]) drzewo(S, 'F', x, z, h, R, r, { y: wys(x * S.s, z * S.s) - 0.1, n: 6, li: 20, det: 0, gal: 2 }); }
  FAR = false; const KL = [[0, 0.72, 0, 0.27], [0.2, 0.56, 0.06, 0.2], [-0.18, 0.58, 0.1, 0.19], [0.02, 0.55, -0.2, 0.2]], kart = mergeGeometries(KL.map(([x, y, z, q], i) => kepki(rng(40 + i), [q, q * 0.88, q], 11, q * 1.05, '#5c984e', '#c0e07c').applyMatrix4(M4(x, y, z))), false), zest = (fn) => { const k = new Kit(); fn(k); return k.geometry('solid'); }, G = [
    zest((k) => tkan(() => k.add(swierk(1, 0.27, rng(31), { pieter: 4, m: 7, spod: false, ciemno: '#4f8f7a', jasno: '#9fd0a4' }), '#fff', null))), zest((k) => tkan(() => k.add(swierk(1, 0.24, rng(77), { pieter: 5, m: 6, spod: false, ciemno: '#5a9a76', jasno: '#b0d898' }), '#fff', null))),
    zest((k) => { const r = rng(5); drewno(() => k.add(new THREE.CylinderGeometry(0.03, 0.05, 0.5, 6), '#7d5a3c', M4(0, 0.25, 0))); tkan(() => { KL.forEach(([x, y, z, q], i) => k.add(klab(q * (i ? 0.95 : 0.92), r, i ? 0 : 1, '#5a9450', '#a8d070'), '#fff', M4(x, y, z))); }); }),
  ], L = [[], [], []], kol = ['#ffffff', '#eef4e2', '#d9ecd6', '#fff6dc', '#cfe6d8'];
  for (let i = 0, p = 0; i < 1500 && L[0].length + L[1].length + L[2].length < 240; i++) { const a = rand() * 6.283, q = 22 + rand() * 52, x = Math.cos(a) * q * 0.95, z = Math.sin(a) * q * 1.2, d = Math.hypot(Math.max(Math.abs(x) - HX, 0), Math.max(Math.abs(z) - HZ, 0)); if (d < 5.2 || (Math.abs(x) < 7 && Math.abs(z) > HZ && d < 26 && Math.abs(x - 1.5 * Math.sign(-z)) < 3.4)) continue; const t = rand() < 0.62 ? (rand() < 0.5 ? 0 : 1) : 2, h = (t === 2 ? 6.5 : 8.5) * (0.75 + rand() * 0.6) * (d < 9 ? 0.8 : 1); if ([...L[0], ...L[1], ...L[2]].some((o) => Math.hypot(o[0] - x, o[1] - z) < 1.9)) continue; L[t].push([x, z, h]); }
  G.forEach((g, t) => { const m = new THREE.InstancedMesh(g, miekkie(), L[t].length), c = new THREE.Color(); L[t].forEach(([x, z, h], i) => { m.setMatrixAt(i, M4(x, wys(x, z) - 0.15, z, 0, rand() * 6, 0, h, h * (0.92 + rand() * 0.2), h)); m.setColorAt(i, c.set(pick(rand, kol)).multiplyScalar(0.82 + rand() * 0.26)); }); m.castShadow = false; m.receiveShadow = false; m.userData.deco = true; m.name = 'Las_Wioska'; m.computeBoundingSphere(); root.add(m);
    if (t === 2) { const q = new THREE.InstancedMesh(kart, pekLisci(), m.count); q.instanceMatrix = m.instanceMatrix; q.instanceColor = m.instanceColor; q.userData.deco = true; q.name = 'Las_Wioska'; q.computeBoundingSphere(); root.add(q); } });
}
// chatki w oddali, przy drodze i na polanach
function tlo(S, rand) {
  FAR = true; for (const [x, z, a, w, d, h] of [[-6.4, -37.5, 0.35, 5.4, 4.2, 2.9], [24.5, -7.4, -1.3, 5.2, 4.2, 2.8], [23.8, 17.8, -1.9, 4.8, 4.0, 2.7]]) { const y = wys(x * S.s, z * S.s) + 0.1, T0 = S.T.clone(); S.T = T0.clone().multiply(M4(x, y, z, 0, a)); const D = { os: 'x', a0: -w / 2 - 0.5, a1: w / 2 + 0.5, mid: 0, pol: d / 2 + 0.55, y0: h - 0.3, y1: h + 2.7, zwis: 0.3 }, t = pick(rand, TYNK); beton(() => S.span('D', -w / 2, -1.2, -d / 2, w / 2, h, d / 2, t)); for (const [sc, p, q] of [[na('z+', d / 2), -w / 2, w / 2], [na('x-', -w / 2), -d / 2, d / 2], [na('x+', w / 2), -d / 2, d / 2]]) szkielet(S, sc, p, q, 0.2, h, [], rand, { slup: 1.6 }); okno(S, na('z+', d / 2), -1.2, 1.5, 0.8, 0.8, rand, { skrz: false }); skrzydlo(S, na('z+', d / 2), 0.9, 0, 1.0, 2.0, S.P.drzwi, rand, { luk: 0.4 }); dachG(S, D, { rand, proste: true, rzad: 0.62, szer: 0.56 }); szczyt(S, D, 'x+', w / 2, d / 2, h, rand); szczyt(S, D, 'x-', -w / 2, d / 2, h, rand); komin(S, [w * 0.28, -0.7, h + 0.8, h + 3.3], rand); S.T = T0; }
  FAR = false;
}

// ---------------- miękkie światło: poświata latarni i okien, smugi słońca ----------------
// obie warstwy tylko dodają trochę ciepła do obrazu (bez świateł liczonych na żywo), nie zasłaniają gracza i nie łapią kul
const POBOCZE = (m) => { m.userData.deco = true; m.raycast = () => {}; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; return m; };
function poswiata() {
  const L = [...LAMPY.map((l) => [l.x, l.y, l.z, 1.1 + l.i * 1.1]), ...OKNA], g = new THREE.BufferGeometry(), P = [], C = [], R = []; for (const [x, y, z, r] of L) { const g0 = y > TOP ? TOP : 0, g1 = wIzbie(x, y, z) < 0.75 ? (y > TOP ? DWOR.h : STROP) : 99; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(x, y, z); C.push(a, b); R.push(r, g0, g1); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('rog', new THREE.Float32BufferAttribute(C, 2)); g.setAttribute('pr', new THREE.Float32BufferAttribute(R, 3));
  const m = POBOCZE(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec2 rog; attribute vec3 pr; varying vec2 vR; varying vec3 vY; void main() { vR = rog; vec4 q = modelViewMatrix * vec4(position, 1.0); q.xy += rog * pr.x; vY = vec3((inverse(viewMatrix) * q).y, pr.yz); q.xyz *= 1.0 - 0.12 / max(1.0, -q.z); gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec2 vR; varying vec3 vY; void main() { float d = 1.0 - length(vR); if (d <= 0.0) discard; d *= smoothstep(vY.y, vY.y + 0.9, vY.x) * smoothstep(vY.z, vY.z - 0.5, vY.x); gl_FragColor = vec4(vec3(1.0, 0.70, 0.36) * d * d * (0.17 + 0.15 * d), 1.0); }' }))); m.name = 'Poswiata_Wioska'; return m;
}
// smugi: szerokie, rozmyte wstęgi wzdłuż promieni słońca; zawsze obrócone do kamery wokół własnej osi, gasną tuż przed oczami
function smugi() {
  const r = rng(515), d = V3(...W.SLONCE).normalize(), P = [], C = [], S = [], g = new THREE.BufferGeometry();
  for (const [x, z, n, sz] of [[-8.2, -9.8, 3, 1.5], [-13.6, -14.2, 2, 1.7], [-3.4, -12.4, 2, 1.3], [6.6, -8.4, 2, 1.4], [5.9, -20.4, 2, 1.6], [12.0, -17.4, 2, 1.5], [8.8, 1.6, 2, 1.3], [-7.4, -21.6, 2, 1.7]]) for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = x * s + (r() - 0.5) * 2.6, b = z * s + (r() - 0.5) * 2.6, w = sz * (0.6 + r() * 0.7), l = 8 + r() * 4, q = 0.6 + r() * 0.4; for (const [u, t] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { P.push(a + d.x * l * t, d.y * l * t - 0.2, b + d.z * l * t); C.push(u, t); S.push(w, q); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('rog', new THREE.Float32BufferAttribute(C, 2)); g.setAttribute('sz', new THREE.Float32BufferAttribute(S, 2));
  const m = POBOCZE(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uD: { value: d } }, vertexShader: 'attribute vec2 rog, sz; uniform vec3 uD; varying vec3 vR; void main() { vec3 k = cameraPosition - position; float o = length(cross(k, uD)); vec3 b = normalize(cross(uD, k)); vR = vec3(rog, sz.y * smoothstep(1.2, 5.0, o) * (1.0 - 0.8 * smoothstep(9.0, 22.0, o))); gl_Position = projectionMatrix * viewMatrix * vec4(position + b * rog.x * sz.x, 1.0); }', fragmentShader: 'varying vec3 vR; void main() { float a = 1.0 - vR.x * vR.x; a *= a * smoothstep(0.0, 0.18, vR.y) * (1.0 - smoothstep(0.35, 1.0, vR.y)); gl_FragColor = vec4(vec3(1.0, 0.80, 0.50) * a * vR.z * 0.17, 1.0); }' }))); m.name = 'Smugi_Wioska'; return m;
}

// ======================================================================================================
export function buildWioska() {
  const root = new THREE.Group(); root.name = 'Wioska'; for (const k of ['H', 'D', 'R', 'F']) K[k] = new Kit(); K.L = new Kit(true); K.LF = new Kit(true); FAR = false; LAMPY = []; OKNA = []; PEKI = []; PEKI_F = [];
  const mk = maski();
  for (const s of [1, -1]) {                                                   // ten sam ciąg losowy po obu stronach: mapa jest naprawdę symetryczna
    const S = new Side(s), r = (n) => rng(20261229 + n * 101); dwor(S, r(1)); chata(S, r(2)); stodola(S, r(3)); ogrod(S, r(4)); stawy(root, mk, S, r(5)); skraj(S, r(6)); tlo(S, r(7));
    // płyty przed drzwiami
    beton(() => { const q = r(8); for (const [x0, z0, x1, z1] of [[-4.2, -5.3, -2.2, -3.9], [5.35, -3.1, 7.3, -1.1], [13.7, -14.7, 15.6, -13.35], [11.1, -4.45, 13.1, -3.0], [8.0, -17.0, 10.0, -15.8], [7.9, -11.1, 10.5, -4.7], [-1.7, -20.8, 0.1, -19.6]]) for (const p of bruk(x0, z0, x1, z1, 0.74, 0.08, q, 0.12)) { if (q() < 0.08) continue; S.add('R', plyta(p, 0.035 + q() * 0.015, 0.025), pick(q, ['#c4bdad', '#b5afa2', '#d0c9b9', '#a9a598', '#bfb6a2']), null); } });
  }
  const C = new Side(1); wieza(C, rng(404)); for (const l of W.LADDERS) drabina(C, l); las(root, rng(606)); root.add(teren(mk));
  const wTle = (x, y, z) => wIzbie(x, y, z) < 0.7 && LAMPY.some((l) => Math.abs(l.x - x) < 2.2 && Math.abs(l.z - z) < 2.2 && Math.abs(l.y - y) < 2.2); const wypal = (g, ao = true) => { if (!g) return g; if (ao) g = podziel(g, 1.15, wTle, 2); const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = swiatlo(x, y, z), f = ao && y < 0.9 && y > -0.05 ? 0.78 + 0.22 * smooth(0, 0.8, y) : 1; c.setXYZ(i, c.getX(i) * l[0] * f, c.getY(i) * l[1] * f, c.getZ(i) * l[2] * f); } return g; };
  const SOLID = miekkie(), { GLOW } = mats(), add = (geo, mat, deco, shadow) => { if (!geo) return null; const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = true; m.userData.deco = deco; root.add(m); return m; };
  // ozdoby i tło pocięte na sektory – karta pomija te, które są poza kadrem
  const sektory = (g, grubo = 0) => {
    if (!g) return []; const p = g.attributes.position.array, B = new Map(); for (let t = 0; t < p.length / 9; t++) { const i = t * 9, x = (p[i] + p[i + 3] + p[i + 6]) / 3, z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3, q = grubo ? (grubo > 1 ? (x < 0 ? 'w' : 'e') : '') + (z < 0 ? 1 : 2) : Math.abs(x) > HX ? (x > 0 ? 'e' : 'w') + (z < 0 ? 1 : 2) : z < -HZ + 0.2 ? 'n' : z > HZ - 0.2 ? 's' : Math.abs(z) < 5.4 && Math.abs(x) < 5.3 ? 'c' : (x < 0 ? 'a' : 'b') + (z < 0 ? 1 : 2); let l = B.get(q); if (!l) B.set(q, (l = [])); l.push(t); }
    return [...B.values()].map((l) => { const o = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) { const a = g.attributes[n], s = a.itemSize * 3, q = new Float32Array(l.length * s); l.forEach((t, k) => q.set(a.array.subarray(t * s, (t + 1) * s), k * s)); o.setAttribute(n, new THREE.BufferAttribute(q, a.itemSize)); } o.computeBoundingSphere(); return o; });
  };
  for (const g of sektory(wypal(K.H.geometry('solid')))) add(g, SOLID, false, true).name = 'Bryly_Wioska'; for (const g of sektory(wypal(K.D.geometry('solid')))) add(g, SOLID, true, true); for (const g of sektory(wypal(K.R.geometry('solid'), false), 2)) add(g, SOLID, true, false); for (const g of sektory(K.F.geometry('solid'), 2)) add(g, SOLID, true, false);
  for (const g of [...sektory(K.L.geometry('solid'), 1), ...sektory(K.LF.geometry('solid'), 1)]) add(g, lisciaste(), true, false);
  for (const [L, c] of [[PEKI, true], [PEKI_F, false]]) for (const g of sektory(mergeGeometries(L, false), 2)) add(g, pekLisci(), true, c);
  for (const k of ['H', 'D', 'R', 'F']) { const m = add(K[k].geometry('glow'), GLOW, true, false); if (m) m.receiveShadow = false; }
  root.add(poswiata(), smugi());
  for (const k of Object.keys(K)) K[k] = null; PEKI = []; PEKI_F = []; return root;
}
function drabina(S, [x0, y0, z0, x1, y1, z1, , nz], rand = rng(61)) {
  const z = nz > 0 ? z0 - 0.04 : z1 + 0.04; drewno(() => { for (const x of [x0 + 0.03, x1 - 0.03]) S.box('D', 0.085, y1 - y0 + 0.55, 0.085, BELKA[2], M4(x, (y1 + 0.55) / 2, z), 0.02); for (let y = 0.28; y < y1 + 0.2; y += 0.31) S.rod('D', V3(x0, y, z), V3(x1, y, z), 0.032, pick(rand, DESKA_J), 7); });
}
