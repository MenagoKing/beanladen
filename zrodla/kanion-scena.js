// Wygląd mapy KANION (1v1): piaskowcowy kanion o zachodzie słońca, w środku skała ze starą kopalnią, z boków kamienne miasteczko i pustynia.
// Miękkie low poly jak w „Porcie”: duże, spokojne facety skał, obłe krawędzie i malowana tekstura (gladkie.js, skaly.js). Układ i kolizje
// z zrodla/kanion-data.js – grafika siedzi w tych samych bryłach. Strona B to strona A obrócona o 180°; strony różnią się tylko barwą
// tynków, markiz i drzwi (A: terakota, B: turkus). Na mapie nie ma napisów.
// Światło kopalni jest wypalone w kolorach wierzchołków (swiatlo): chłodny mrok, ciepłe plamy przy latarniach i jasność pod szybem.
// Poza kopalnią świecą latarnie, okna, girlandy i ognisko: ciepła plama na otoczeniu (swiatlo) i poświata (aury), bez świateł liczonych na żywo.
// Siatki z userData.deco (drobiazgi i tło) nie biorą udziału w trafieniach. Niebo, dalekie góry, światło i ruch: themeKanion w zrodla/klimaty.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { zacieki, brud, plakat, strzep, pekniecie, plama } from './nadruki.js';
import { sciana, pnacze, zwoj, proporce } from './ozdoby.js';
import { KitG as Kit, lisciaste, gladkie, ziemia, zTypem, wygladz, DREWNO, BETON, TKANINA, deska, worek, kolo2, trawa, liscie, wolneOd } from './gladkie.js';
import { kostka, glaz, kamyk, plyta, bruk, luk, beczkaD, profilB, sciankaZ, dachowka, kaktusG, agawa, podziel } from './skaly.js';
import { M4, V3, between, rng, mats } from './klimaty.js';
import { HX, HZ, TOP, SLONCE, GORA, KOMORA, KORYTARZ, BOK, SZYB, SCHODY, GLAZY, LUK, DOM, BIEG1, PODEST, BIEG2, TARAS, MUREK, MG, MURKI, ZASLONA, STOS, SKALY, RANT, PROPS, SLUPKI, LADDERS, MAP } from './kanion-data.js';

const PI = Math.PI, H2 = PI / 2, YAW = { 'z+': 0, 'z-': PI, 'x+': H2, 'x-': -H2 }, RY = new THREE.Matrix4().makeRotationY(PI);
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const szum = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const _k = new THREE.Color(), _q = new THREE.Color();
const shade = (c, f) => '#' + _k.set(c).multiplyScalar(f).getHexString(), mix = (a, b, t) => '#' + _k.set(a).lerp(_q.set(b), t).getHexString();

// ---------------- kolory ----------------
const SKALA = ['#d59a66', '#cb8c58', '#dea876', '#c5834f', '#d8a070'], CZERWONA = ['#bd7450', '#c98060', '#b26a48', '#cf8a62'], GROTA = ['#8a9aa0', '#7c8d95', '#97a5a6', '#718590', '#8d9893'];
const PIASEK = '#ebcf9f', SZALWIA = '#b7bb84';
const DREW = ['#b9783f', '#a96a34', '#c5864b', '#9c5f2e'], DREW_C = '#6d4425', ZELAZO = '#4b4f58', STAL = '#8b919b', LINA = '#d9b985', KREM = '#f4e6cc';
const LISC = ['#6d9a3c', '#7fae48', '#5c8a38', '#93b957', '#527a34'], KAKTUS = ['#5f9a4a', '#4f8b46', '#6ea852'];
const PAL = {
  1: { tynk: '#f0cf9b', tynk2: '#e8b987', dom: '#efc48e', rama: '#8a5230', okno: '#4a3f4a', drzwi: '#b5532f', akc: '#d9603a', mark: ['#dd6a3e', '#f7ead2'], dach: '#c8653f', kwiat: '#f08a3a', tla: ['#f2d3a2', '#e6b384', '#f5dfba', '#dfa274'] },
  [-1]: { tynk: '#efdcb9', tynk2: '#e3c7a0', dom: '#ecd9bd', rama: '#6a5a4e', okno: '#3f4a55', drzwi: '#2b8286', akc: '#2f9a9c', mark: ['#35a0a0', '#f7f0de'], dach: '#b7684a', kwiat: '#e85f86', tla: ['#efe0c4', '#e4cba8', '#f4ead4', '#d9b48c'] },
};

// ---------------- atlas naklejek: zacieki, brud, pęknięcia, plakaty z rysunkami (bez napisów) ----------------
const CELLS = {}; let ATLAS = null;
function atlas() {
  if (ATLAS) return ATLAS; const W = 1024, H = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); let cx = 0, cy = 0, row = 0;
  const cell = (name, w, h, draw) => { if (cx + w > W) { cx = 0; cy += row + 4; row = 0; } if (cy + h > H) console.warn('Kanion: atlas pełny –', name); g.save(); g.beginPath(); g.rect(cx, cy, w, h); g.clip(); g.translate(cx, cy); draw(g, w, h); g.restore(); CELLS[name] = [(cx + 1) / W, 1 - (cy + h - 1) / H, (cx + w - 1) / W, 1 - (cy + 1) / H, h / w]; cx += w + 4; row = Math.max(row, h); };
  for (const k of [1, 2]) cell('zac' + k, 508, 150, (x, w, h) => zacieki(x, w, h, k)); for (const k of [2, 5]) cell('brud' + k, 508, 90, (x, w, h) => brud(x, w, h, k));
  for (const k of [1, 2, 3]) cell('pek' + k, 200, 200, (x, w, h) => pekniecie(x, w, h, k)); for (const k of [1, 2]) cell('plama' + k, 150, 150, (x, w, h) => plama(x, w, h, k));
  ['kawa', 'latarnia', 'ryba', 'statek'].forEach((n, i) => cell('p_' + n, 168, 232, (x, w, h) => plakat(x, w, h, n, i + 1))); cell('strzep', 168, 176, strzep);
  // odpadnięty tynk: jaśniejszy brzeg i cegły pod spodem
  for (const k of [1, 2]) cell('ubytek' + k, 220, 180, (x, w, h) => { const r = rng(900 + k * 37), P = []; for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283, q = 0.62 + r() * 0.34; P.push([w / 2 + Math.cos(a) * w * 0.46 * q, h / 2 + Math.sin(a) * h * 0.46 * q]); } const sc = () => { x.beginPath(); P.forEach((p, i) => { const n = P[(i + 1) % P.length]; if (!i) x.moveTo((p[0] + n[0]) / 2, (p[1] + n[1]) / 2); else x.quadraticCurveTo(p[0], p[1], (p[0] + n[0]) / 2, (p[1] + n[1]) / 2); }); x.closePath(); }; sc(); x.save(); x.clip(); x.fillStyle = '#a8684a'; x.fillRect(0, 0, w, h); for (let j = 0; j < 9; j++) for (let i = -1; i < 6; i++) { x.fillStyle = ['#bd7550', '#b36b48', '#c5805a', '#a9603f'][Math.floor(r() * 4)]; x.beginPath(); x.roundRect(i * 44 + (j % 2) * 22 + 2, j * 21 + 2, 40, 17, 4); x.fill(); } x.strokeStyle = 'rgba(70,35,20,.45)'; x.lineWidth = 12; sc(); x.stroke(); x.restore(); x.strokeStyle = 'rgba(255,240,214,.75)'; x.lineWidth = 3; sc(); x.stroke(); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return (ATLAS = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -16 }));
}

// ---------------- strona mapy: wszystko, co dodaje, przechodzi przez obrót strony ----------------
// H: trafiane przez kule, D: ozdoby z cieniem, R: ozdoby bez cienia, F: tło poza polem gry, L/LF: liście
const K = { H: null, D: null, R: null, F: null, L: null, LF: null };
let DEC = [], FAR = false, LAMPY = [], AURY = [];
class Side {
  constructor(s) { this.s = s; this.T = s > 0 ? new THREE.Matrix4() : RY; this.P = PAL[s]; }
  add(k, g, c, m, kind) { const o = this.T.clone(); if (m) o.multiply(m); return K[FAR ? 'F' : k].add(g, c, o, kind); }
  box(k, w, h, d, c, m, kind) { const q = Math.min(w, h, d); return this.add(k, !FAR && k !== 'R' && !kind && q > 0.045 ? kostka(w, h, d, Math.min(0.03, q * 0.22)) : new THREE.BoxGeometry(w, h, d), c, m, kind); }
  cham(k, w, h, d, c, m, b) { return this.add(k, FAR && b < 0.045 ? new THREE.BoxGeometry(w, h, d) : kostka(w, h, d, b), c, m); }
  span(k, x0, y0, z0, x1, y1, z1, c, b = 0.03) { return this.add(k, kostka(x1 - x0, y1 - y0, z1 - z0, b), c, M4((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); }
  lisc(g, c, m) { K[FAR ? 'LF' : 'L'].add(g, c, this.T.clone().multiply(m)); }
  rod(k, a, b, r, c, seg = 6, r1 = r) { const [m, l] = between(a, b); return this.add(k, new THREE.CylinderGeometry(r1, r, l, seg, 1), c, m); }
  decal(name, w, h, m, kol = 1) { const g = new THREE.PlaneGeometry(w, h).toNonIndexed(), uv = g.attributes.uv, [u0, v0, u1, v1] = CELLS[name]; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(uv.count * 3).fill(kol), 3)); g.applyMatrix4(this.T.clone().multiply(m)); DEC.push(g); }
  // naklejka na ścianie: face, płaszczyzna at, środek wzdłuż ściany i wysokość
  nasc(name, w, h, face, at, mid, y, rz = 0) { const o = 0.008 * (face[1] === '+' ? 1 : -1); this.decal(name, w, h, face[0] === 'z' ? M4(mid, y, at + o, 0, YAW[face], rz) : M4(at + o, y, mid, 0, YAW[face], rz)); }
  // skała w bryle kolizji: warstwy piaskowca i jaśniejszy, zapiaszczony wierzch
  skala(k, x0, z0, x1, z1, y0, y1, c, rand, o = {}) { return warstwy(zTypem(BETON, () => this.add(k, glaz(x1 - x0, y1 - y0, z1 - z0, rand, { spod: y0 < 0.05, ...o }), c, M4((x0 + x1) / 2, y0, (z0 + z1) / 2))), o.piach); }
}
// barwa skały: łagodny pionowy gradient (liniowy, więc bez smug na dużych ścianach), odcień zależny od kierunku ściany i zapiaszczony wierzch
const _p = new THREE.Color(PIASEK);
function warstwy(g, piach = 0.5) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color; let y0 = 1e9, y1 = -1e9; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; } const d = Math.max(0.3, y1 - y0), o = hash(p.getX(0) * 0.31, p.getZ(0) * 0.17) - 0.5;
  for (let i = 0; i < p.count; i++) { const q = (p.getY(i) - y0) / d, f = 0.87 + 0.17 * q + 0.05 * Math.sin(n.getX(i) * 3 + n.getZ(i) * 5 + o * 6), t = piach * smooth(0.72, 0.97, n.getY(i)), r = 0.96 + q * 0.05; c.setXYZ(i, c.getX(i) * f * (1 - t) + _p.r * t, c.getY(i) * f * r * (1 - t) + _p.g * t, c.getZ(i) * f * (r - 0.03) * (1 - t) + _p.b * t); }
  return g;
}

// ---------------- światło kopalni i podcieni ----------------
const S0 = V3(...SLONCE).normalize();
const pod = (x, y, z, m = 0) => { const wn = (Y) => { const t = (Y - y) / S0.y; return t < 0 || (x + S0.x * t > SZYB.x0 - m && x + S0.x * t < SZYB.x1 + m && z + S0.z * t > SZYB.z0 - m && z + S0.z * t < SZYB.z1 + m); }; return wn(TOP) && wn(KOMORA.suf); };   // punkt w słońcu wpadającym przez szyb
// jak głęboko w kopalni leży punkt: 0 = na zewnątrz, 1 = w komorze
function kopalnia(x, y, z) {
  if (y > 3.3 || Math.abs(x) > 6.05 || Math.abs(z) > 7.05) return 0; const a = Math.abs(x), b = Math.abs(z); if (y > 2.95) return a < 2.3 && b < 2.3 ? 1 - smooth(2.95, 3.16, y) : 0;
  let w = a < KOMORA.x1 + 0.4 && b < KOMORA.z1 + 0.4 ? 1 : 0; for (const s of [1, -1]) { const X = s * x, Z = s * z; if (X > KORYTARZ.x0 - 0.45 && X < KORYTARZ.x1 + 0.45 && Z < -2.9) w = Math.max(w, smooth(-7.2, -4.4, Z)); if (X > 4.1 && Z > -3.45 && Z < -1.05 && y < 2.7) w = Math.max(w, smooth(6.2, 4.7, X)); } return w;
}
const podcien = (x, y, z) => { let a = 0; if (y < 3) for (const s of [1, -1]) if (s * x > TARAS.x0 + 0.1 && s * z > TARAS.z0 - 0.02 && s * z < TARAS.z1 + 0.02) a = smooth(TARAS.x0, TARAS.x0 + 1.3, s * x); return a; };
// ciepła plama na zewnątrz: okrągła, szybko gaśnie z odległością (z: zasięg w metrach)
const przyLampie = (x, y, z, R = 1.5) => { for (const l of LAMPY) { if (l.ok) continue; const q = R * l.z2; if (Math.abs(l.x - x) < q && Math.abs(l.z - z) < q && Math.abs(l.y - y) < q) return true; } return false; };
function swiatlo(x, y, z) {
  const w = kopalnia(x, y, z), ark = w ? 0 : podcien(x, y, z); let r = 1, g = 1, b = 1;
  if (w > 0) { const d = Math.hypot(x, z), k = 0.66 + 0.88 * Math.exp(-((d / 2.5) ** 2)), sn = pod(x, y, z, 0.25) ? 0.8 : 0, t = (q) => 1 - w * (1 - (k * q * (1 - sn) + sn)); r = t(0.56); g = t(0.92); b = t(1.02); }
  if (ark > 0 && w === 0) { r *= 1 - ark * 0.34; g *= 1 - ark * 0.4; b *= 1 - ark * 0.42; }
  if (w > 0 || ark > 0) for (const l of LAMPY) { const dx = l.x - x, dy = (l.y - y) * 0.8, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz, a = l.i * Math.max(w, ark) * (1.25 * Math.exp(-d2 / 1.5) + 0.07 / (1 + d2 * 0.5)); if (a < 0.004) continue; r += a * 5.0; g += a * 2.45; b += a * 0.5; }
  if (w < 1 && ark < 1) { let a = 0; const k = 1 - Math.max(w, ark); for (const l of LAMPY) { const q = 3.2 * l.z2, dx = l.x - x; if (dx > q || dx < -q) continue; const dz = l.z - z; if (dz > q || dz < -q) continue; const dy = l.y - y; a += l.i * Math.exp(-(dx * dx + dy * dy * 0.7 + dz * dz) / (1.35 * l.z2 * l.z2)); } a = k * Math.min(1.5, a); r += a * 3.7; g += a * 1.75; b += a * 0.2; }
  return [r, g, b];
}

// ---------------- skała: ściany z bloków ----------------
// face: kierunek na zewnątrz, at: płaszczyzna kolizji (żaden blok jej nie przekracza), a..b wzdłuż ściany, y0..y1
function mur(S, k, face, at, a, b, y0, y1, pal, rand, { gl = 0.55, szer = 1.45, scina = 0.15, cof = 0.13, piach = 0.4, n = 1, bz = 0.07, gora = 0.1, dol = 0.08, rzedy = 0, zak = 0.14 } = {}) {
  const N = Math.max(1, Math.round((b - a) / szer)), W = Array.from({ length: N }, () => 0.7 + rand() * 0.6), sum = W.reduce((p, q) => p + q, 0), dir = face[1] === '+' ? 1 : -1; let u = a;
  for (let i = 0; i < N; i++) {
    const w = (W[i] / sum) * (b - a), hh = y1 - y0, L = rzedy || (hh < 0.95 ? 1 : hh < 2 ? 2 : rand() < 0.45 ? 3 : 2), Y = [y0]; for (let j = 1; j < L; j++) Y.push(y0 + (hh * (j + (rand() - 0.5) * 0.5)) / L); Y.push(y1);
    for (let j = 0; j < L; j++) {
      const r = rand() * cof, h = Y[j + 1] - Y[j] + (j + 1 < L ? 0.05 : 0), g = glaz(w + zak, h, gl, rand, { scina, gora, dol, n, b: bz, spod: Y[j] < 0.05, dwa: 0.3, tyl: false }), mid = u + w / 2, p = at - dir * (gl / 2 + r), m = face[0] === 'z' ? M4(mid, Y[j], p, 0, YAW[face]) : M4(p, Y[j], mid, 0, YAW[face]);
      warstwy(zTypem(BETON, () => S.add(k, g, pick(rand, pal), m)), j === L - 1 ? piach : 0.15);
    } u += w;
  }
}

// ---------------- rośliny ----------------
let PLYTY = [];                                                                // płaskie płyty położone na ziemi [x, z, promień, y]: nie przerasta ich trawa
function kepa(S, x, z, rand, n = 9, y = 0, sucha = rand() < 0.5) { zTypem(TKANINA, () => S.add('R', trawa(rand, n, 0.1 + n * 0.012, wolneOd(y > 1 ? NAD : SOLIDS, x, y, z, PLYTY.filter((p) => Math.abs(p[3] - y) < 0.1))), sucha ? pick(rand, ['#c9b060', '#b9a552', '#d6bd72']) : pick(rand, LISC), M4(x, y, z))); }
function krzew(S, x, y, z, rand, { n = 4, r = 0.24, roz = 0.25, kwiat = null } = {}) { for (let i = 0; i < n; i++) { const q = r * (0.8 + rand() * 0.6), m = M4(x + (rand() - 0.5) * 2 * roz, y + q * 0.35, z + (rand() - 0.5) * 2 * roz, 0, rand() * 6, 0, 1, 0.85, 1); S.lisc(liscie(rand, q, 16, 0.13 + q * 0.25), pick(rand, LISC), m); if (kwiat) for (let j = 0; j < 4; j++) { const a = rand() * 6.28; S.add('R', new THREE.IcosahedronGeometry(0.035 + rand() * 0.02, 0), kwiat, m.clone().multiply(M4(Math.cos(a) * q * 0.8, q * (0.3 + rand() * 0.6), Math.sin(a) * q * 0.8))); } } }
function kaktus(S, x, z, h, rand, { y = 0, r = 0.21, ram = 2, k = 'H' } = {}) {
  const c = pick(rand, KAKTUS), a0 = rand() * 6.28; S.add(k, kaktusG([V3(0, -0.03, 0), V3(0.02, h * 0.5, 0), V3(0, h - r * 0.92, 0.01)], r, 8, 7), c, M4(x, y, z, 0, a0));
  for (let i = 0; i < ram; i++) { const a = a0 + i * PI + (rand() - 0.5) * 0.6, dx = Math.cos(a), dz = Math.sin(a), y0 = h * (0.32 + rand() * 0.2), d = r + 0.2 + rand() * 0.06, q = r * 0.62; S.add('D', kaktusG([V3(dx * r * 0.4, y0, dz * r * 0.4), V3(dx * d * 0.85, y0 + 0.03, dz * d * 0.85), V3(dx * (d + 0.04), y0 + 0.22, dz * (d + 0.04)), V3(dx * d, y0 + 0.4 + rand() * h * 0.2, dz * d)], q, 6, 8), shade(c, 1.08), M4(x, y, z)); }
  for (let i = 0; i < 3; i++) { const a = i * 2.1; S.add('R', new THREE.IcosahedronGeometry(0.055, 0), S.P.kwiat, M4(x + Math.cos(a) * r * 0.4, y + h + 0.0, z + Math.sin(a) * r * 0.4)); }
}
function kula(S, x, z, r, rand, y = 0) { const c = pick(rand, KAKTUS); S.add('R', kaktusG([V3(0, 0, 0), V3(0, r * 0.5, 0), V3(0, r * 0.95, 0)], r, 9, 3), c, M4(x, y - r * 0.2, z, 0, rand() * 6)); S.add('R', new THREE.IcosahedronGeometry(r * 0.24, 0), S.P.kwiat, M4(x, y + r * 1.62, z)); }
function agawy(S, x, z, l, rand, y = 0, kwiat = true) { S.add('D', agawa(rand, 13, l), pick(rand, ['#5f8f55', '#6b9a5c', '#568650']), M4(x, y + 0.02, z, 0, rand() * 6)); if (kwiat) { for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28; S.add('R', new THREE.ConeGeometry(0.045, 0.17, 4), S.P.kwiat, M4(x + Math.cos(a) * 0.06, y + 0.2, z + Math.sin(a) * 0.06, Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7)); } S.add('R', new THREE.IcosahedronGeometry(0.05, 0), '#ffd45a', M4(x, y + 0.24, z)); } }
// drobne kamyki i płaskie płyty na piasku (niższe niż próg, bez kolizji)
function kamyki(S, x, z, n, rand, roz = 0.7, pal = SKALA, y = 0) { for (let i = 0; i < n; i++) { const a = rand() * 6.28, d = Math.sqrt(rand()) * roz, w = 0.12 + rand() * 0.24; warstwy(zTypem(BETON, () => S.add('R', kamyk(w, w * (0.4 + rand() * 0.28), w * (0.7 + rand() * 0.5), rand), pick(rand, pal), M4(x + Math.cos(a) * d, y - 0.01, z + Math.sin(a) * d, 0, rand() * 6))), 0.25); } }
function plytaP(S, x, z, r, rand, kol = pick(rand, SKALA), h = 0.05) { PLYTY.push([x, z, r * 1.05, 0]); const n = 5 + Math.floor(rand() * 3), a0 = rand() * 6, p = Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * 6.283, q = r * (0.75 + rand() * 0.4); return [Math.cos(a) * q, Math.sin(a) * q * 0.8]; }); warstwy(zTypem(BETON, () => S.add('R', plyta(p, h, 0.04), mix(kol, PIASEK, 0.25), M4(x, 0, z)))); }

// ---------------- drewno, metal, rekwizyty ----------------
const bal = (S, k, a, b, g, c, w = g) => { const [m, l] = between(a, b); return zTypem(DREWNO, () => S.add(k, kostka(w, l, g, Math.min(0.035, g * 0.2)), c, m)); };   // belka między punktami
function skrzynia(S, k, x, y, z, w, h, d, rand, yaw = 0) {                    // deski w ramie z belek, okute rogi
  const M = (...a) => M4(x, y, z, 0, yaw).multiply(M4(...a)), b = Math.min(0.12, h * 0.15), c = pick(rand, DREW), e = shade(c, 1.12);
  zTypem(DREWNO, () => {
    S.add(k, new THREE.BoxGeometry(w - 0.09, h - 0.06, d - 0.09), DREW_C, M(0, h / 2, 0));
    for (const [len, gl, ry] of [[w, d, 0], [d, w, H2]]) for (const s of [0, PI]) { const n = Math.max(3, Math.round((h - 2 * b) / 0.2)), q = (h - 2 * b + 0.02) / n; for (let i = 0; i < n; i++) S.add('R', deska(len - 2 * b + 0.02, q - 0.012), shade(c, 0.84 + rand() * 0.22), M(0, 0, 0, 0, ry + s).multiply(M4(0, b - 0.01 + (i + 0.5) * q, gl / 2 - 0.03 - rand() * 0.006))); }
    for (const s of [-1, 1]) for (const yy of [b / 2, h - b / 2]) { S.cham(k, w, b, b, e, M(0, yy, s * (d / 2 - b / 2)), 0.02); S.cham(k, b, b, d - 2 * b, e, M(s * (w / 2 - b / 2), yy, 0), 0.02); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.cham(k, b, h - 2 * b, b, shade(c, 1.05), M(sx * (w / 2 - b / 2), h / 2, sz * (d / 2 - b / 2)), 0.02);
    const n = Math.max(3, Math.round((d - 2 * b) / 0.23)), q = (d - 2 * b + 0.02) / n; for (let i = 0; i < n; i++) S.add('R', deska(w - 2 * b + 0.02, q - 0.012), shade(c, 0.88 + rand() * 0.22), M(0, h - 0.016, -d / 2 + b - 0.01 + (i + 0.5) * q, -H2));
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const yy of [0.07, h - 0.07]) S.add('D', new THREE.BoxGeometry(0.16, 0.13, 0.16), ZELAZO, M(sx * (w / 2 - 0.07), yy, sz * (d / 2 - 0.07)));
}
function beczka(S, k, x, y, z, r, h, rand, c = pick(rand, DREW)) {
  const f = profilB(r, h); zTypem(DREWNO, () => S.add(k, beczkaD(r, h), c, M4(x, y, z, 0, rand() * 6)));
  for (const t of [0.09, 0.3, 0.7, 0.91]) { const q = f(h * t) + 0.008; S.add('D', new THREE.CylinderGeometry(q, q, 0.055, 18, 1, true), ZELAZO, M4(x, y + h * t, z)); } S.add('R', new THREE.CylinderGeometry(0.05, 0.05, 0.03, 8), DREW_C, M4(x + r * 0.3, y + h - 0.035, z));
}
function latarnia(S, x, y, z, { i = 1, haczyk = 0, kotwa = null } = {}) {     // y: środek szkła; haczyk: długość łańcucha w górę; kotwa: punkt na ścianie albo belce, od którego idzie ramię
  S.cham('D', 0.2, 0.035, 0.2, ZELAZO, M4(x, y - 0.15, z), 0.012); S.cham('D', 0.22, 0.035, 0.22, ZELAZO, M4(x, y + 0.14, z), 0.012); S.add('D', new THREE.ConeGeometry(0.13, 0.1, 4), ZELAZO, M4(x, y + 0.2, z, 0, PI / 4)); S.add('D', new THREE.TorusGeometry(0.045, 0.01, 4, 8), ZELAZO, M4(x, y + 0.28, z));
  for (const a of [-1, 1]) for (const b of [-1, 1]) S.box('R', 0.018, 0.27, 0.018, ZELAZO, M4(x + a * 0.08, y, z + b * 0.08)); S.add('R', new THREE.CylinderGeometry(0.055, 0.06, 0.22, 8), '#ffcf7a', M4(x, y - 0.01, z), 'glow'); S.add('R', new THREE.CylinderGeometry(0.03, 0.034, 0.17, 6), '#fff4cf', M4(x, y - 0.02, z), 'glow'); for (const f of [0, 1, 2, 3]) S.add('R', new THREE.PlaneGeometry(0.11, 0.22), '#ffb551', M4(x + [0.062, 0, -0.062, 0][f], y, z + [0, 0.062, 0, -0.062][f], 0, [H2, 0, H2, 0][f]), 'glow');
  if (haczyk) S.rod('R', V3(x, y + 0.3, z), V3(x, y + 0.3 + haczyk, z), 0.012, ZELAZO, 4); if (kotwa) { const h = y + 0.3 + haczyk; bal(S, 'R', V3(x, h, z), kotwa, 0.03, ZELAZO); S.box('R', 0.05, 0.16, 0.05, ZELAZO, M4(kotwa.x, kotwa.y, kotwa.z)); } lampa(S, x, y, z, i, { h: 1.35, m: 0.85 });
}
// punkt światła: i – siła plamy na otoczeniu, zas – jej zasięg, h – średnica poświaty, m – jasność poświaty, mig – migotanie
function lampa(S, x, y, z, i, { zas = 1, h = 0.9, m = 0.5, mig = 0.08, kol = '#ff9b3d', okno: ok = false } = {}) { const v = V3(x, y, z).applyMatrix4(S.T); if (i > 0) LAMPY.push({ x: v.x, y: v.y, z: v.z, i, z2: zas, ok }); if (m > 0) AURY.push({ v, h, m, mig, kol }); }
// girlanda: żarówki na tym samym zwisie co sznur chorągiewek (proporce)
function girlanda(S, a, b, zwis, n) { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y = a.y + (b.y - a.y) * t - zwis * 4 * t * (1 - t) - 0.07; S.add('R', new THREE.CylinderGeometry(0.022, 0.026, 0.05, 5), '#3b322e', M4(x, y + 0.055, z)); S.add('R', new THREE.OctahedronGeometry(0.06, 0), i % 2 ? '#ffe2a0' : '#ffd07a', M4(x, y, z), 'glow'); lampa(S, x, y, z, 0, { h: 0.8, m: 0.8, mig: 0.03 }); } }
// ognisko: krąg kamieni, polana i płomień (migocze: aury i 'kanion-ogien' w themeKanion)
let OGNIE = [];
function ognisko(S, x, z, rand) {
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; warstwy(zTypem(BETON, () => S.add('D', kamyk(0.2, 0.15, 0.16, rand), pick(rand, KRUSZEC), M4(x + Math.cos(a) * 0.4, 0, z + Math.sin(a) * 0.4, 0, a)))); }
  zTypem(DREWNO, () => { for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; S.rod('D', V3(x + Math.cos(a) * 0.3, 0.05, z + Math.sin(a) * 0.3), V3(x + Math.cos(a) * 0.03, 0.26, z + Math.sin(a) * 0.03), 0.045, shade(DREW[2], 0.7), 6); } });
  S.add('R', new THREE.CircleGeometry(0.27, 10), '#ff7a2a', M4(x, 0.03, z, -H2), 'glow'); const v = V3(x, 0, z).applyMatrix4(S.T); OGNIE.push(v); lampa(S, x, 0.55, z, 1.5, { zas: 1.7, h: 2.6, m: 0.62, mig: 0.3, kol: '#ff8126' });
}
function plomienie(root) {
  for (const v of OGNIE) { const P = [], C = [], c = new THREE.Color(); for (const [r, h, kol, k] of [[0.2, 0.62, '#ff6a1c', 0], [0.145, 0.46, '#ffa02e', 1], [0.085, 0.3, '#ffe08a', 2]]) for (let j = 0; j < 3 - (k > 1 ? 2 : 0); j++) { const g = new THREE.ConeGeometry(r * (j ? 0.6 : 1), h * (j ? 0.7 : 1), 6, 2, true).toNonIndexed(), p = g.attributes.position; c.set(kol); for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h + 0.5; P.push(p.getX(i) * (1 + 0.5 * Math.sin(t * 3.1)) + (j ? (j - 1.5) * 0.2 : 0) + t * t * 0.04, p.getY(i) + h * (j ? 0.35 : 0.5) + 0.03, p.getZ(i) * (1 + 0.5 * Math.sin(t * 3.1)) + (j ? (k - 0.5) * 0.12 : 0)); C.push(c.r, c.g, c.b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false })); m.name = 'kanion-ogien'; m.position.copy(v); m.userData.deco = true; m.renderOrder = 3; root.add(m); }
  OGNIE = [];
}
// poświaty wszystkich świateł w jednym rysowaniu: kwadraty zawsze przodem do kamery, dodawane do obrazu; czas podaje themeKanion
function aury() {
  const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); const n = AURY.length, A = new Float32Array(n * 3), B = new Float32Array(n * 4), C = new Float32Array(n * 3), c = new THREE.Color(); AURY.forEach((l, i) => { A.set([l.v.x, l.v.y, l.v.z], i * 3); B.set([l.h, l.m, l.mig, hash(l.v.x, l.v.z) * 6.28], i * 4); c.set(l.kol); C.set([c.r, c.g, c.b], i * 3); });
  g.setAttribute('gdzie', new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute('par', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('kol', new THREE.InstancedBufferAttribute(C, 3)); g.instanceCount = n; const u = { uT: { value: 0 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uT; attribute vec3 gdzie; attribute vec4 par; attribute vec3 kol; varying vec2 vU; varying vec3 vK;
      void main(){ vec4 p = viewMatrix * vec4(gdzie, 1.0); float d = length(p.xyz), f = 1.0 + par.z * (sin(uT * 7.3 + par.w) * 0.5 + sin(uT * 12.7 + par.w * 2.3) * 0.3 + sin(uT * 3.1 + par.w * 1.7) * 0.4);
        p.xyz *= max(0.2, 1.0 - 0.16 / max(d, 0.2)); p.xy += position.xy * par.x * (0.92 + 0.08 * f) * (1.0 + d * 0.012); vU = position.xy * 2.0; vK = kol * par.y * f * smoothstep(0.35, 1.6, d); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying vec2 vU; varying vec3 vK; void main(){ float r = length(vU); if (r > 1.0) discard; float s = 1.0 - r; gl_FragColor = vec4(vK * (s * s * 0.55 + exp(-r * r * 26.0) * 0.6), 1.0);
      }` }));
  m.name = 'kanion-aury'; m.frustumCulled = false; m.raycast = () => {}; m.userData.deco = true; m.userData.uT = u.uT; m.renderOrder = 4; return m;
}
const KRUSZEC = ['#8a7f86', '#9b8d8c', '#7c7480', '#a5988f'];
function ruda(S, k, x, y, z, w, d, h, rand, n = 9) {                          // pryzma urobku z grudkami złota
  for (let i = 0; i < n; i++) { const a = rand() * 6.28, q = Math.sqrt(rand()), g = 0.3 + rand() * 0.28, px = Math.cos(a) * q * (w / 2 - g * 0.45), pz = Math.sin(a) * q * (d / 2 - g * 0.42), hh = Math.max(0.16, h * (1 - q * 0.62) * (0.8 + rand() * 0.2)); zTypem(BETON, () => S.add(k, kamyk(g * 1.15, hh, g * 1.05, rand), pick(rand, KRUSZEC), M4(x + px, y, z + pz, 0, rand() * 6))); if (rand() < 0.5) S.add('R', new THREE.IcosahedronGeometry(0.05 + rand() * 0.04, 0), pick(rand, ['#ffc94a', '#ffb52e', '#ffe08a']), M4(x + px, y + hh, z + pz, rand() * 3, rand() * 3)); }
}
function wozek(S, k, x, z, w, d, h, rand, yaw = 0) {                          // wagonik: długość wzdłuż Z (lokalnie), w × d × h razem z urobkiem
  const M = (...a) => M4(x, 0, z, 0, yaw).multiply(M4(...a)), y0 = 0.36, y1 = h - 0.24, c = '#5d646f', P = [], X = w / 2, Z = d / 2, D = 0.16, q = (a, b, e, f) => P.push(...a, ...b, ...e, ...a, ...e, ...f), A = (y, s) => [[-X + s, y, -Z + s * 1.3], [X - s, y, -Z + s * 1.3], [X - s, y, Z - s * 1.3], [-X + s, y, Z - s * 1.3]], a = A(y0, D), b = A(y1, 0.05);
  for (let i = 0; i < 4; i++) q(a[i], b[i], b[(i + 1) % 4], a[(i + 1) % 4]); q(a[0], a[1], a[2], a[3]); q(...A(y1 - 0.1, 0.07)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); S.add(k, wygladz(g, 0.4), c, M(0, 0, 0));
  for (const s of [-1, 1]) { S.cham(k, w, 0.09, 0.09, shade(c, 1.25), M(0, y1, s * (Z - 0.045)), 0.02); S.cham(k, 0.09, 0.09, d - 0.1, shade(c, 1.25), M(s * (X - 0.045), y1, 0), 0.02); for (const t of [-0.3, 0.3]) S.cham('D', 0.05, y1 - y0 - 0.02, 0.08, shade(c, 0.8), M(s * (X - 0.1), (y0 + y1) / 2, t * d, 0, 0, s * -0.17), 0.012); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const K2 = kolo2(0.2, 0.09, 14), m = M(s * (X - 0.27), 0.22, t * d * 0.28, 0, 0, H2); S.add(k, K2.guma, ZELAZO, m); S.add('D', K2.felga, STAL, m); } S.cham(k, w - 0.5, 0.14, d - 0.2, DREW_C, M(0, 0.29, 0), 0.03);
  ruda(S, k, x, y1 - 0.12, z, yaw ? d - 0.24 : w - 0.2, yaw ? w - 0.2 : d - 0.24, 0.36, rand, Math.round(w * d * 5));
}
function worki(S, x, z, w, d, h, rand) { const C = ['#d8c39a', '#cdb489', '#e0cfa9', '#c7ae84'], lh = h / 3; zTypem(TKANINA, () => { S.box('H', w - 0.34, h - 0.2, d - 0.34, '#a08a63', M4(x, h / 2 - 0.05, z)); for (let l = 0; l < 3; l++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const u = (l % 2 ? 0.94 : 1); S.add('H', worek((w / 2 - 0.01) * u, lh + 0.09, (d / 2 - 0.005) * u, rand), pick(rand, C), M4(x + (i - 0.5) * (w / 2) * u, lh * (l + 0.5) - 0.005, z + (j - 0.5) * (d / 2) * u, 0, (rand() - 0.5) * 0.07)); } }); }
// kilof oparty o ścianę / skrzynię: a – koniec trzonka na ziemi, b – głowica
function kilof(S, a, b, yaw = 0) { zTypem(DREWNO, () => S.rod('D', a, b, 0.022, '#c08a4e', 6)); for (const s of [-1, 1]) { S.add('D', kostka(0.3, 0.05, 0.045, 0.012), STAL, M4(b.x, b.y, b.z, 0, yaw).multiply(M4(s * 0.14, -0.03, 0, 0, 0, -s * 0.24))); } S.cham('D', 0.09, 0.08, 0.075, ZELAZO, M4(b.x, b.y, b.z, 0, yaw), 0.015); }
function studnia(S, x, z, w, h, rand) {                                      // kamienna cembrowina z wodą i wiadrem na drewnianym kołowrocie z boku
  const R = w / 2, n = 11; for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const a = ((i + j * 0.5) / n) * 6.283, q = R - 0.17; warstwy(zTypem(BETON, () => S.add('H', glaz((6.283 * (R - 0.03)) / n - 0.0, (h - 0.1) / 2 + 0.02, 0.34, rand, { scina: 0.05, gora: 0.03, dol: 0.03, n: 0, b: 0.04, dwa: 0, tyl: false }), pick(rand, SKALA), M4(x + Math.sin(a) * q, (j * (h - 0.1)) / 2, z + Math.cos(a) * q, 0, a))), 0.1); }
  const g = new THREE.LatheGeometry([[R - 0.36, h - 0.12], [R - 0.36, h - 0.02], [R - 0.32, h], [R - 0.03, h], [R, h - 0.03], [R, h - 0.09], [R - 0.05, h - 0.13]].map((p) => new THREE.Vector2(...p)), 22).toNonIndexed(); g.deleteAttribute('normal'); g.deleteAttribute('uv'); zTypem(BETON, () => S.add('H', wygladz(g, 0.8), '#ead0a4', M4(x, 0, z)));
  S.add('H', new THREE.CylinderGeometry(R - 0.33, R - 0.33, h - 0.16, 14), '#3f949a', M4(x, (h - 0.16) / 2, z)); const wx = x + R * 0.62, wz = z - R * 0.45; zTypem(DREWNO, () => S.add('D', new THREE.CylinderGeometry(0.15, 0.12, 0.26, 12, 1, false), '#b9783f', M4(wx, h + 0.13, wz))); for (const y of [0.05, 0.2]) S.add('R', new THREE.CylinderGeometry(0.15 + (y - 0.2) * 0.1, 0.143 + (y - 0.2) * 0.1, 0.03, 12, 1, true), ZELAZO, M4(wx, h + y, wz)); S.add('R', new THREE.TorusGeometry(0.14, 0.01, 4, 10, PI), ZELAZO, M4(wx, h + 0.25, wz, 0.5)); S.add('R', new THREE.CylinderGeometry(0.135, 0.135, 0.01, 12), '#4fa3a8', M4(wx, h + 0.262, wz));
}
function donica(S, x, y, z, w, d, h, rand) { zTypem(BETON, () => { S.cham('H', w, h - 0.12, d, S.P.tynk2, M4(x, y + (h - 0.12) / 2, z), 0.06); S.cham('H', w + 0.0, 0.14, d + 0.0, shade(S.P.tynk2, 1.1), M4(x, y + h - 0.13, z), 0.045); }); S.box('R', w - 0.2, 0.02, d - 0.2, '#6d4a34', M4(x, y + h - 0.05, z)); agawy(S, x - w * 0.22, z, 0.42, rand, y + h - 0.08); krzew(S, x + w * 0.24, y + h - 0.06, z, rand, { n: 3, r: 0.17, roz: 0.13, kwiat: S.P.kwiat }); }
function dzban(S, x, y, z, r, h, c, k = 'D') { const g = new THREE.LatheGeometry([[0.001, 0], [r * 0.55, 0], [r * 0.95, h * 0.32], [r, h * 0.5], [r * 0.8, h * 0.72], [r * 0.46, h * 0.86], [r * 0.6, h], [r * 0.5, h], [r * 0.38, h * 0.88], [0.001, h * 0.86]].map((p) => new THREE.Vector2(...p)), 10).toNonIndexed(); g.deleteAttribute('normal'); g.deleteAttribute('uv'); S.add(r < 0.1 ? 'R' : k, wygladz(g, 0.9), c, M4(x, y, z)); }
function markiza(S, face, at, a, b, y, wys, dl) {                             // pasiasta markiza z falbaną: od ściany (y) w dół i na zewnątrz
  const n = Math.max(4, Math.round((b - a) / 0.26)), w = (b - a) / n, sc = sciana(face, at, (a + b) / 2, 0), P = [[], []], L = (b - a) / 2, q = (l, p, r, s, t) => l.push(...p, ...r, ...s, ...p, ...s, ...t);
  for (let i = 0; i < n; i++) { const u0 = -L + i * w, u1 = u0 + w, l = P[i % 2], y1 = y - wys, z1 = dl; for (let j = 0; j < 4; j++) { const t0 = j / 4, t1 = (j + 1) / 4, f = (t) => [y - wys * t - Math.sin(t * PI) * 0.05, 0.02 + z1 * t]; const [ya, za] = f(t0), [yb, zb] = f(t1); q(l, [u0, ya, za], [u0, yb, zb], [u1, yb, zb], [u1, ya, za]); } const um = (u0 + u1) / 2; for (const [p0, p1, d0, d1] of [[u0, u0 + w * 0.25, 0.1, 0.155], [u0 + w * 0.25, um, 0.155, 0.175], [um, u1 - w * 0.25, 0.175, 0.155], [u1 - w * 0.25, u1, 0.155, 0.1]]) q(l, [p0, y1, z1 + 0.02], [p0, y1 - d0, z1 + 0.03], [p1, y1 - d1, z1 + 0.03], [p1, y1, z1 + 0.02]); }
  zTypem(TKANINA, () => P.forEach((p, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); S.add('D', g, S.P.mark[i], sc.m); })); S.rod('D', sc.v(-L, y - wys, dl + 0.01), sc.v(L, y - wys, dl + 0.01), 0.02, KREM, 5); for (const s of [-1, 1]) S.rod('D', sc.v(s * (L - 0.05), y - wys, dl), sc.v(s * (L - 0.05), y - wys - 0.12, 0.02), 0.015, ZELAZO, 4);
}
// okno z ramą, szprosami i okiennicami; u: środek wzdłuż ściany, y: środek
function okno(S, face, at, u, y, w, h, { okn = true, skrz = false, k = 'R', kol = null, swieci = null } = {}) {
  const sc = sciana(face, at, u, 0), R = S.P.rama, B = (ww, hh, dd, c, x, yy, z, ry = 0) => S.cham(k, ww, hh, dd, c, sc.M(x, yy, z, 0, ry), 0.012);
  if (swieci ?? hash(u * 1.7 + 3, y * 2.9 + Math.abs(at)) < 0.7) { const g = S.add('R', new THREE.PlaneGeometry(w, h, 4, 4), '#ffffff', sc.M(0, y, 0.016), 'glow'), p = g.attributes.position, m = sc.v(0, y - h * 0.12, 0.016).applyMatrix4(S.T), c = g.attributes.color, a = _k.set('#ffd672').clone(), b = new THREE.Color('#ff8420'); for (let i = 0; i < p.count; i++) { const d = Math.min(1, Math.hypot((p.getX(i) - m.x) / w, (p.getZ(i) - m.z) / w, (p.getY(i) - m.y) / h) * 1.7), t = d * d * (3 - 2 * d); c.setXYZ(i, a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t); } const v = sc.v(0, y - h * 0.15, 0.3); lampa(S, v.x, v.y, v.z, Math.abs(at) > 17 ? 0 : 0.5, { zas: 1.15, okno: true, h: Math.max(w, h) * 2.1, m: 0.34, mig: 0.03 }); }
  else { S.box('R', w, h, 0.03, S.P.okno, sc.M(0, y, 0.0)); S.box('R', w * 0.42, h * 0.3, 0.01, '#8fa3b0', sc.M(-w * 0.22, y + h * 0.27, 0.018)); S.box('R', w * 0.42, h * 0.16, 0.01, '#6f8594', sc.M(w * 0.24, y - h * 0.1, 0.018)); }
  
  zTypem(DREWNO, () => { for (const s of [-1, 1]) { B(0.08, h + 0.16, 0.09, R, s * (w / 2 + 0.03), y, 0.025); B(w + 0.22, 0.09, 0.1, R, 0, y + s * (h / 2 + 0.04), 0.03); } B(0.05, h, 0.05, R, 0, y, 0.02); for (const t of h > 1.2 ? [-0.17, 0.17] : [0]) B(w, 0.04, 0.05, R, 0, y + h * t, 0.02); if (okn) for (const s of [-1, 1]) { const x = s * (w * 0.75 + 0.1); B(w / 2, h + 0.04, 0.045, kol || S.P.drzwi, x, y, 0.045, 0); for (let i = 0; i < Math.round(h / 0.14); i++) S.box('R', w / 2 - 0.12, 0.035, 0.016, shade(kol || S.P.drzwi, 0.8), sc.M(x, y - h / 2 + 0.1 + i * 0.14, 0.07)); } });
  if (skrz) { zTypem(DREWNO, () => B(w + 0.2, 0.17, 0.2, DREW[1], 0, y - h / 2 - 0.16, 0.12)); const v = sc.v(0, y - h / 2 - 0.08, 0.13), dx = face[0] === 'z' ? 1 : 0; for (const t of [-0.3, 0, 0.3]) krzew(S, v.x + dx * t * w, v.y, v.z + (1 - dx) * t * w, SR, { n: 2, r: 0.12, roz: 0.06, kwiat: S.P.kwiat }); }
}
let SR = rng(5);
function drzwi(S, face, at, u, y0, w, h, { kol = null, k = 'R', luk: L = true } = {}) {   // drzwi z desek w kamiennej ramie
  const sc = sciana(face, at, u, y0), c = kol || S.P.drzwi; zTypem(DREWNO, () => { const n = 5, q = w / n; for (let i = 0; i < n; i++) S.add(k, deska(q - 0.012, h, 0.014), shade(c, 0.86 + ((i * 37) % 10) * 0.025), sc.M(-w / 2 + (i + 0.5) * q, h / 2, 0.045)); for (const y of [0.35, h - 0.4]) S.cham(k, w - 0.06, 0.07, 0.03, ZELAZO, sc.M(0, y, 0.055), 0.01); }); S.add(k, new THREE.TorusGeometry(0.06, 0.013, 5, 12), STAL, sc.M(w * 0.32, h * 0.47, 0.075));
  zTypem(BETON, () => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) S.cham(k, 0.2 + (i % 2) * 0.05, h / 4 - 0.015, 0.1, i % 2 ? '#e7c493' : '#dbb27f', sc.M(s * (w / 2 + 0.1), (i + 0.5) * (h / 4), 0.04), 0.025); if (L) { const n = 5; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5; S.cham(k, (w + 0.5) / n - 0.012, 0.24 + (i === 2 ? 0.05 : 0), 0.11, i % 2 ? '#e7c493' : '#dbb27f', sc.M(t * (w + 0.5), h + 0.12, 0.045, 0, 0, -t * 0.12), 0.025); } } });
}

// ---------------- środek: skała, komora, szyb ----------------
function rdzen(S, x0, y0, z0, x1, y1, z1, c = '#a5714b') { zTypem(BETON, () => S.add('H', new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), c, M4((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))); }
function skala(S, rand) {
  const G = GORA, Q = KOMORA, T = KORYTARZ, B = BOK, Y = SZYB, i = 0.2, t = TOP - 0.16;
  // rdzeń: pełne bryły cofnięte za bloki (szczeliny między blokami są ciemne, światło nie przecieka)
  rdzen(S, G.x0 + i, 0, G.z0 + i, T.x0 - i, t, T.z1 - i); rdzen(S, T.x1 + i, 0, G.z0 + i, G.x1 - i, t, T.z1 - i); rdzen(S, B.x0 + i, 0, B.z1 + i, G.x1 - i, t, Q.z1 - i); rdzen(S, B.x0 + i, B.h + 0.12, B.z0 - 0.4, B.x1 - i, t, B.z1 + 0.4);
  rdzen(S, T.x0 - 0.4, Q.suf + 0.1, T.z0 + i, T.x1 + 0.4, t, T.z1 + 0.3); rdzen(S, Q.x0 - 0.3, Q.suf + 0.1, Q.z0 - 0.3, Q.x1 + 0.3, t, Y.z0 - i); rdzen(S, Y.x1 + i, Q.suf + 0.1, Y.z0 - 0.3, Q.x1 + 0.3, t, Y.z1 + 0.3);
  // ściany zewnętrzne
  const m = (f, at, a, b, y0, y1, pal, o) => mur(S, 'H', f, at, a, b, y0, y1, pal, rand, o), Z = { scina: 0.2, gora: 0.13 };
  m('z-', G.z0, G.x0, T.x0, 0, TOP, SKALA, Z); m('z-', G.z0, T.x1, G.x1, 0, TOP, SKALA, Z); m('z-', G.z0, T.x0 - 0.1, T.x1 + 0.1, Q.suf - 0.02, TOP, SKALA, { rzedy: 1, scina: 0.08 });
  m('x+', G.x1, G.z0, B.z0, 0, TOP, SKALA, Z); m('x+', G.x1, B.z0 - 0.05, B.z1 + 0.05, B.h - 0.02, TOP, SKALA, { rzedy: 1, scina: 0.1 }); m('x-', G.x0, G.z0, -LUK.z1 + 0.35, 0, TOP, SKALA, Z);
  // wnętrze: chłodna skała
  const C = { cof: 0.1, piach: 0, scina: 0.12, zak: 0.2, szer: 1.6 };
  m('x+', T.x0, T.z0 + 0.42, T.z1, 0, Q.suf, GROTA, C); m('x-', T.x1, T.z0 + 0.42, T.z1, 0, Q.suf, GROTA, C); m('z+', Q.z0, Q.x0, T.x0, 0, Q.suf, GROTA, C); m('z+', Q.z0, T.x1, B.x1 - 0.1, 0, B.h, GROTA, C); m('z-', B.z1, B.x0, B.x1 - 0.1, 0, B.h, GROTA, C); m('x-', Q.x1, B.z1, Q.z1, 0, Q.suf, GROTA, C); m('x-', Q.x1, Q.z0, B.z1, B.h - 0.02, Q.suf, GROTA, { ...C, rzedy: 1 });
  // brzeg szybu
  m('z+', Y.z0, Y.x0 - 0.27, Y.x1 + 0.27, Q.suf - 0.02, TOP, SKALA, { rzedy: 1, cof: 0.06, scina: 0.1, szer: 0.85, piach: 0.3 }); m('x-', Y.x1, Y.z0, Y.z1, Q.suf - 0.02, TOP, SKALA, { rzedy: 1, cof: 0.06, scina: 0.1, szer: 0.85, piach: 0.3 });
  // strop: pofałdowana skała
  const strop = (x0, z0, x1, z1, y, kr = 0.7, dz = null) => { const nx = Math.max(1, Math.round((x1 - x0) / kr)), nz = Math.max(1, Math.round((z1 - z0) / kr)), P = [], V = (a, b) => { const e = a === 0 || b === 0 || a === nx || b === nz; return [x0 + ((x1 - x0) * (a + (e ? 0 : (hash(a * 3 + x0, b) - 0.5) * 0.5))) / nx, y + (hash(a + x0, b * 5 + z0) - 0.35) * 0.16, z0 + ((z1 - z0) * (b + (e ? 0 : (hash(a, b * 3 + z0) - 0.5) * 0.5))) / nz]; }; for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { if (dz && dz(x0 + ((x1 - x0) * (a + 0.5)) / nx, z0 + ((z1 - z0) * (b + 0.5)) / nz)) continue; const p = V(a, b), q = V(a + 1, b), r = V(a + 1, b + 1), s = V(a, b + 1); if (hash(a, b) < 0.5) P.push(...p, ...q, ...r, ...p, ...r, ...s); else P.push(...p, ...q, ...s, ...q, ...r, ...s); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); zTypem(BETON, () => S.add('H', wygladz(g, 0.3), pick(rand, GROTA), M4(0, 0, 0))); };
  strop(T.x0 - 0.2, T.z0 + 0.1, T.x1 + 0.2, T.z1, Q.suf); if (S.s > 0) strop(Q.x0 - 0.2, Q.z0 - 0.2, Q.x1 + 0.2, Q.z1 + 0.2, Q.suf, 0.6, (x, z) => Math.abs(x) < Y.x1 && Math.abs(z) < Y.z1); strop(B.x0 - 0.1, B.z0 - 0.2, B.x1 - 0.05, B.z1 + 0.2, B.h);
  // rampa: drewniana obudowa wejść i korytarza (stoją przy samej ścianie)
  const rama = (z, o = 0) => { const c = pick(rand, DREW), x0 = T.x0 + 0.11, x1 = T.x1 - 0.11; bal(S, 'D', V3(x0, 0, z), V3(x0 + 0.03, Q.suf - 0.2, z), 0.2, c); bal(S, 'D', V3(x1, 0, z), V3(x1 - 0.03, Q.suf - 0.2, z), 0.2, shade(c, 0.93)); bal(S, 'D', V3(T.x0 - 0.12 - o, Q.suf - 0.14, z), V3(T.x1 + 0.12 + o, Q.suf - 0.14, z), 0.22, shade(c, 1.06)); for (const [x, s] of [[x0, 1], [x1, -1]]) bal(S, 'D', V3(x, Q.suf - 0.62, z), V3(x + s * 0.42, Q.suf - 0.24, z), 0.1, c); };
  rama(T.z0 + 0.02, 0.28); rama(-5.0); rama(T.z1 + 0.1); for (const x of [T.x0 + 0.5, T.x0 + 1.3, T.x1 - 0.5]) zTypem(DREWNO, () => S.cham('D', 0.24, 0.05, 3.9, pick(rand, DREW), M4(x, Q.suf - 0.03, -5), 0.014));
  { const c = DREW[1]; for (const z of [B.z0 + 0.1, B.z1 - 0.1]) bal(S, 'D', V3(B.x1 - 0.05, 0, z), V3(B.x1 - 0.05, B.h - 0.1, z), 0.18, c); bal(S, 'D', V3(B.x1 - 0.05, B.h - 0.08, B.z0 - 0.22), V3(B.x1 - 0.05, B.h - 0.08, B.z1 + 0.22), 0.2, DREW[0]); }
  latarnia(S, T.x1 - 0.36, 1.98, -5.0, { i: 0.95, haczyk: 0.3 }); latarnia(S, Q.x0 + 0.5, 2.05, Q.z0 + 0.5, { i: 1.15, haczyk: 0.52 }); latarnia(S, Q.x1 - 0.3, 1.95, 1.5, { i: 1.05, haczyk: 0.62 }); latarnia(S, B.x1 + 0.13, 1.75, B.z1 + 0.28, { i: 0.7, haczyk: 0.78 }); latarnia(S, T.x0 - 0.2, 2.1, T.z0 - 0.16, { i: 0.6, haczyk: 0.2, kotwa: V3(T.x0 - 0.2, 2.63, T.z0 - 0.02) });
  // sprzęt pod ścianami komory (płytko, przy samej skale)
  kilof(S, V3(-3.3, 0.02, -2.6), V3(-3.55, 0.92, -2.84), 0.2); kilof(S, V3(-2.9, 0.02, -2.62), V3(-2.75, 0.94, -2.84), -0.3); zwoj(S, sciana('x-', Q.x1 - 0.1, 0.6), 0, 1.75, 0.17); kamyki(S, 3.8, 2.4, 6, rand, 0.4, GROTA); kamyki(S, -1.9, -2.6, 5, rand, 0.5, GROTA); kamyki(S, 3.4, -6.6, 5, rand, 0.4, SKALA);
}
function drabina(S, l) { const [x0, , z0, x1, y1, z1, , nz] = l, z = (z0 + z1) / 2 - nz * 0.1, h = y1 + 0.55; for (const x of [x0 + 0.05, x1 - 0.05]) bal(S, 'D', V3(x, 0, z + nz * 0.08), V3(x, h, z), 0.075, DREW[0]); zTypem(DREWNO, () => { for (let y = 0.3; y < h - 0.1; y += 0.3) S.rod('D', V3(x0 + 0.02, y, z + nz * 0.08 * (1 - y / h)), V3(x1 - 0.02, y, z + nz * 0.08 * (1 - y / h)), 0.026, DREW[2], 6); }); for (const x of [x0 + 0.05, x1 - 0.05]) S.cham('R', 0.11, 0.06, 0.11, LINA, M4(x, y1 - 0.25, z), 0.02); }
// tory: podkłady i dwie szyny wzdłuż krzywej (leżą płasko, poniżej progu)
function tory(S, pts, rand) { const c = new THREE.CatmullRomCurve3(pts), l = c.getLength(), n = Math.round(l / 0.55); for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPointAt(t), d = c.getTangentAt(t), a = Math.atan2(d.x, d.z); zTypem(DREWNO, () => S.cham('R', 1.05 + rand() * 0.12, 0.05, 0.17, pick(rand, DREW), M4(p.x, 0.022, p.z, 0, a + (rand() - 0.5) * 0.08), 0.014)); } for (const s of [-1, 1]) { const q = c.getSpacedPoints(Math.round(l * 2.2)).map((p, i, A) => { const d = c.getTangentAt(i / (A.length - 1)); return V3(p.x + d.z * s * 0.33, 0.067, p.z - d.x * s * 0.33); }); for (let i = 0; i + 1 < q.length; i++) { const [m, L] = between(q[i], q[i + 1]); S.add('R', new THREE.BoxGeometry(0.05, L + 0.02, 0.045), '#8f7f78', m); } } }
function kolowrot(S) {                                                       // kołowrót nad szybem: cztery słupy (kolizje) i belki, bęben z korbą
  for (const [x, z] of SLUPKI) for (const s of [1, -1]) { zTypem(DREWNO, () => S.span('H', s * x - 0.12, TOP, s * z - 0.12, s * x + 0.12, TOP + 2.5, s * z + 0.12, DREW[(s > 0 ? 0 : 2)], 0.035)); S.cham('D', 0.32, 0.12, 0.32, ZELAZO, M4(s * x, TOP + 0.06, s * z), 0.03); }
  const Q = SLUPKI[1][0], y = TOP + 2.45; for (const s of [-1, 1]) { bal(S, 'D', V3(-Q - 0.4, y, s * Q), V3(Q + 0.4, y, s * Q), 0.22, DREW[1]); bal(S, 'D', V3(s * Q, y - 0.2, -Q - 0.25), V3(s * Q, y - 0.2, Q + 0.25), 0.18, DREW[0]); for (const q of [-1, 1]) { bal(S, 'D', V3(q * Q, y - 0.75, s * Q), V3(q * (Q - 0.6), y - 0.08, s * Q), 0.1, DREW[2]); } }
  bal(S, 'D', V3(0, y + 0.2, -Q - 0.2), V3(0, y + 0.2, Q + 0.2), 0.2, DREW[2]); S.rod('D', V3(0, y - 0.12, -0.16), V3(0, y - 0.12, 0.16), 0.24, ZELAZO, 14); for (const s of [-1, 1]) S.rod('D', V3(0, y - 0.12, s * 0.12), V3(0, y - 0.12, s * 0.17), 0.31, '#5d646f', 14); S.cham('D', 0.1, 0.5, 0.05, ZELAZO, M4(0, y, 0.2), 0.015); S.cham('D', 0.1, 0.5, 0.05, ZELAZO, M4(0, y, -0.2), 0.015);
  { const h = TOP + 1.05, r = (a, b, g, c, n) => S.rod('D', V3(-Q, h, -Q + a), V3(-Q, h, -Q + b), g, c, n); r(-0.3, 0.58, 0.035, ZELAZO, 8); r(0.2, 0.52, 0.11, DREW[1], 10); for (const a of [0.16, 0.52]) r(a, a + 0.04, 0.19, ZELAZO, 12); r(0.25, 0.47, 0.128, LINA, 10); S.cham('D', 0.05, 0.34, 0.03, ZELAZO, M4(-Q, h + 0.15, -Q - 0.28), 0.01); S.rod('D', V3(-Q, h + 0.29, -Q - 0.28), V3(-Q, h + 0.29, -Q - 0.44), 0.028, DREW[2], 8); S.rod('R', V3(-Q + 0.05, h + 0.11, -Q + 0.36), V3(-0.22, y - 0.05, 0), 0.016, LINA, 4); }   // bęben z liną obok słupa, oś przechodzi przez słup, korba na zewnątrz
  proporce(S, V3(Q, y + 0.05, -Q), V3(Q, y + 0.05, Q), 0.18, ['#dd6a3e', KREM, '#35a0a0', '#efb340'], 7); proporce(S, V3(-Q, y + 0.05, Q), V3(-Q, y + 0.05, -Q), 0.18, ['#35a0a0', KREM, '#dd6a3e', '#efb340'], 7);
  for (const s of [1, -1]) latarnia(S, s * Q, y - 0.72, -s * 0.55, { i: 0.6, haczyk: 0.16 });
}
// wiadro na linie – kołysze je themeKanion
function wiadro(root) { const keep = [K.D, K.R]; K.D = K.R = new Kit(); const S = new Side(1), g = new THREE.Group(); g.name = 'kanion-wiadro'; S.rod('D', V3(0, 0, 0), V3(0, -1.0, 0), 0.016, LINA, 5); S.cham('D', 0.09, 0.1, 0.09, ZELAZO, M4(0, -1.03, 0), 0.02); zTypem(DREWNO, () => S.add('D', beczkaD(0.27, 0.46, 14), DREW[2], M4(0, -1.72, 0))); for (const y of [0.07, 0.38]) S.add('D', new THREE.CylinderGeometry(0.262, 0.255, 0.045, 14, 1, true), ZELAZO, M4(0, -1.72 + y, 0)); for (const s of [-1, 1]) S.rod('D', V3(s * 0.24, -1.32, 0), V3(0, -1.05, 0), 0.012, ZELAZO, 4); ruda(S, 'D', 0, -1.36, 0, 0.42, 0.42, 0.16, rng(77), 4); const m = new THREE.Mesh(K.D.geometry('solid'), gladkie()); m.castShadow = true; m.receiveShadow = true; m.userData.deco = true; g.add(m); g.position.set(0, TOP + 2.25, 0); root.add(g);[K.D, K.R] = keep; }

// ---------------- łuk skalny ----------------
function lukSkalny(S, rand) {
  const { x0, x1, z0, z1, spod: h, noga: n } = LUK, L = x1 - x0, W = [[n, 0], [n + 0.02, 0.85], [n + 0.08, 1.45], [n + 0.36, 1.98], [n + 0.95, 2.36], [n + 1.7, h + 0.03], [L / 2, h + 0.06]], O = [[0, 0], [0, 1.2], [0, 2.2], [0, TOP], [L * 0.18, TOP], [L * 0.34, TOP], [L / 2, TOP]], M = (l) => l.slice(0, -1).reverse().map(([x, y]) => [L - x, y]);
  warstwy(zTypem(BETON, () => S.add('H', luk([...W, ...M(W)], [...O, ...M(O)], TOP, z1 - z0, rand), '#dba26c', M4(x0, 0, 0))), 0.62);
  // kamienie wtopione w nogi i kępy na wierzchu
  for (const [x, z, w, hh] of [[x0 + 0.35, z0 + 0.18, 0.7, 0.5], [x0 + 0.4, z1 - 0.2, 0.75, 0.38], [x1 - 0.35, z0 + 0.2, 0.7, 0.42], [x1 - 0.4, z1 - 0.18, 0.75, 0.55]]) warstwy(zTypem(BETON, () => S.add('D', glaz(w, hh, 0.45, rand, { scina: 0.2, gora: 0.14, dol: 0.02, n: 3 }), pick(rand, CZERWONA), M4(x, 0, z, 0, rand() * 0.4))));
  for (const [x, z] of [[x0 + 1.2, z0 + 0.14], [x0 + 3.6, z1 - 0.14], [x1 - 1.5, z0 + 0.13]]) kepa(S, x, z, rand, 9, TOP);
  pnacze(S, sciana('z-', z0 + 0.06, (x0 + x1) / 2), 1.5, 2.6, TOP - 0.02, 1.0, rand, { bok: 1, n: 8 });
  // kamienne progi na obu końcach łuku: zakrywają szczelinę między łukiem a płaskowyżem i tarasem
  zTypem(BETON, () => { for (const [a, b, p] of [[x0 - 0.38, x0 + 0.12, [0, 0.27, 0.55, 0.76, 1]], [x1 - 0.12, x1 + 0.2, [0, 0.22, 0.48, 0.77, 1]]]) for (let i = 0; i < 4; i++) { const q = (t) => z0 + 0.05 + (z1 - z0 - 0.1) * t; S.span('H', a + (i % 2) * 0.03, TOP - 0.55, q(p[i]) + 0.006, b - (i % 3) * 0.02, TOP + 0.014 - (i % 2) * 0.004, q(p[i + 1]) - 0.006, ['#e2ab72', '#d99f68', '#e8b57f', '#dca56c'][i], 0.03); } });
}

// ---------------- miasteczko ----------------
function schodyK(S, b, rand) {                                                // kamienne stopnie między murkami
  const d = (b.z1 - b.z0) / b.n; zTypem(BETON, () => { for (let k = 0; k < b.n; k++) { const top = b.od + ((b.do - b.od) * (k + 1)) / b.n, z0 = b.z0 + d * k; S.span('H', b.x0, 0, z0 + 0.03, b.x1, top - 0.07, z0 + d, '#dcb888', 0.02); const n = 3; let x = b.x0; for (let i = 0; i < n; i++) { const w = i === n - 1 ? b.x1 - x : (b.x1 - b.x0) * (0.27 + rand() * 0.12); S.span('H', x + 0.008, top - 0.09, z0 - 0.01, x + w - 0.008, top, z0 + d + 0.02, pick(rand, ['#f0d5a8', '#ead0a2', '#f4ddb4']), 0.028); x += w; } } });
}
// murek z wierzchem po łamanej [[z, y], …]; stoi w płaszczyźnie x0..x0+MG
function murekZ(S, x0, linia, kol, y0 = 0) { const s = new THREE.Shape(); s.moveTo(linia[0][0], y0); for (const [z, y] of linia) s.lineTo(z, y); s.lineTo(linia[linia.length - 1][0], y0); s.closePath(); zTypem(BETON, () => S.add('H', sciankaZ(s, MG, 'x', 0.075), kol, M4(x0, 0, 0))); }
function murekX(S, x0, x1, z0, z1, y0, y1, kol) { zTypem(BETON, () => S.span('H', x0, y0, z0, x1, y1, z1, kol, 0.085)); }
function polac(S, k, x, y, z, w, l, kat, yaw, c, rz = 6) { const m = M4(x, y, z, 0, yaw).multiply(M4(0, 0, 0, kat)); S.add(k === 'D' ? 'R' : k, dachowka(w, l, rz, FAR ? 0.46 : 0.32, 0.055, FAR), c, m); }
function dach(S, k, x0, x1, z0, z1, y, h, c, { rz = 6, ok = 0.35, tynk } = {}) {   // dwuspadowy, kalenica wzdłuż Z
  const cx = (x0 + x1) / 2, w = (x1 - x0) / 2 + ok, a = Math.atan2(h, (x1 - x0) / 2), l = w / Math.cos(a), len = z1 - z0 + 0.5, zc = (z0 + z1) / 2; for (const s of [-1, 1]) { polac(S, k, cx, y + h, zc, len, l, a, s * H2, c, rz); zTypem(DREWNO, () => S.add(k, new THREE.BoxGeometry(l, 0.05, len - 0.06), DREW_C, M4(cx + (s * w) / 2, y + h - (Math.tan(a) * w) / 2 - 0.05, zc, 0, 0, -s * a))); }
  const n = Math.round(len / 0.42); for (let i = 0; i < n; i++) S.add(k, new THREE.CylinderGeometry(0.11, 0.125, len / n + 0.04, FAR ? 5 : 8, 1, true), shade(c, i % 2 ? 1.06 : 0.96), M4(cx, y + h + 0.03, zc - len / 2 + ((i + 0.5) * len) / n, H2));
  zTypem(BETON, () => { for (const z of [z0 + 0.12, z1 - 0.12]) { const s = new THREE.Shape(); s.moveTo(x0, y - 0.06); s.lineTo(x1, y - 0.06); s.lineTo(cx, y + h - 0.065); s.closePath();   /* szczyt chowa się w grubości deski, nie wychodzi na dachówki */ S.add(k, sciankaZ(s, 0.2, 'z', 0.02), tynk, M4(0, 0, z - 0.1)); } });
}
function dom(S, rand) {
  const { x0, x1, z0, z1, h } = DOM, P = S.P, zc = (z0 + z1) / 2; zTypem(BETON, () => { S.span('H', x0, 0, z0, x1, 2.95, z1, P.dom, 0.09); S.span('H', x0 + 0.02, 2.9, z0 + 0.02, x1, h, z1 - 0.02, shade(P.dom, 1.05), 0.09); });
  // cokół i narożniki z kamienia, belka między piętrami
  mur(S, 'D', 'x-', x0 - 0.05, z0 - 0.04, z1, 0, 0.55, SKALA, rand, { gl: 0.2, szer: 0.75, cof: 0.03, scina: 0.05, gora: 0.03, dol: 0.02, rzedy: 1, bz: 0.04, piach: 0.1, n: 1 }); mur(S, 'D', 'z-', z0 - 0.05, x0 - 0.04, x1, 0, 0.55, SKALA, rand, { gl: 0.2, szer: 0.75, cof: 0.03, scina: 0.05, gora: 0.03, dol: 0.02, rzedy: 1, bz: 0.04, piach: 0.1, n: 1 });
  zTypem(BETON, () => { for (let y = 0.58, i = 0; y < h - 0.3; y += 0.36, i++) for (const z of [z0, z1]) { if (z === z1 && y < 1.5) continue; const a = i % 2 ? 0.42 : 0.28, b = i % 2 ? 0.28 : 0.42; S.cham('D', a, 0.34, b, pick(rand, ['#e2b981', '#d9ab74', '#ebc792']), M4(x0 - 0.035 + a / 2, y + 0.17, z === z0 ? z0 - 0.035 + b / 2 : z1 + 0.035 - b / 2), 0.03); } });
  bal(S, 'D', V3(x0 - 0.02, 2.93, z0 - 0.1), V3(x0 - 0.02, 2.93, z1 + 0.1), 0.17, DREW[1]); for (let z = z0 + 0.35; z < z1; z += 0.62) zTypem(DREWNO, () => S.cham('D', 0.42, 0.13, 0.13, DREW[(Math.round(z * 10) & 3)], M4(x0 - 0.12, h - 0.16, z), 0.025));
  drzwi(S, 'x-', x0, -18.95, 0, 0.98, 2.05); markiza(S, 'x-', x0, -18.0, -16.75, 2.62, 0.42, 0.8); okno(S, 'x-', x0, -17.37, 1.5, 0.75, 1.05, { okn: false }); okno(S, 'x-', x0, -15.3, 4.35, 0.78, 1.25, { skrz: true }); okno(S, 'z-', z0, 14.3, 1.55, 0.8, 1.1); okno(S, 'z-', z0, 14.3, 4.3, 0.8, 1.2, { skrz: true }); okno(S, 'z+', z1, 14.6, 3.05, 0.85, 1.25);
  // balkon nad drzwiami: deski, tralki, wyjście
  { const b0 = -19.95, b1 = -17.75, y = 3.32, w = 0.85; zTypem(DREWNO, () => { S.span('D', x0 - w, y - 0.09, b0, x0, y, b1, DREW[2], 0.02); for (const z of [b0 + 0.12, (b0 + b1) / 2, b1 - 0.12]) bal(S, 'D', V3(x0, y - 0.62, z), V3(x0 - w + 0.12, y - 0.1, z), 0.09, DREW[1]); }); bal(S, 'D', V3(x0 - w + 0.05, y + 0.88, b0), V3(x0 - w + 0.05, y + 0.88, b1), 0.085, DREW[0]); for (const z of [b0 + 0.03, b1 - 0.03]) { bal(S, 'D', V3(x0 - w + 0.05, y, z), V3(x0 - w + 0.05, y + 0.95, z), 0.09, DREW[1]); bal(S, 'D', V3(x0 - w + 0.05, y + 0.88, z), V3(x0, y + 0.88, z), 0.07, DREW[0]); } zTypem(DREWNO, () => { for (let z = b0 + 0.18; z < b1 - 0.1; z += 0.19) S.box('D', 0.05, 0.86, 0.05, DREW[2], M4(x0 - w + 0.05, y + 0.44, z)); }); drzwi(S, 'x-', x0, -18.85, y, 0.85, 1.75, { luk: false }); for (const z of [b0 + 0.3, b1 - 0.35]) { dzban(S, x0 - w + 0.24, y, z, 0.14, 0.26, P.akc); krzew(S, x0 - w + 0.24, y + 0.24, z, rand, { n: 2, r: 0.16, roz: 0.05, kwiat: P.kwiat }); } }
  latarnia(S, x0 - 0.2, 2.35, -19.75, { i: 0.4, haczyk: 0.1, kotwa: V3(x0 - 0.01, 2.78, -19.75) }); S.rod('D', V3(x0 - 0.07, 0.3, z0 + 0.45), V3(x0 - 0.07, h - 0.2, z0 + 0.45), 0.045, '#b98a5a', 8); S.rod('D', V3(x0 - 0.68, h - 0.42, z0 - 0.2), V3(x0 - 0.68, h - 0.42, z1 + 0.2), 0.065, '#b98a5a', 8); S.rod('D', V3(x0 - 0.68, h - 0.44, z0 + 0.45), V3(x0 - 0.07, h - 0.8, z0 + 0.45), 0.045, '#b98a5a', 8);   // rynna pod okapem i kolanko do rury spustowej
  dach(S, 'D', x0, x1 + 0.6, z0, z1, h, 1.55, P.dach, { tynk: shade(P.dom, 1.05) }); { zTypem(BETON, () => S.span('D', 14.9, h + 0.5, -16.4, 15.5, h + 2.1, -15.8, P.tynk2, 0.05)); S.cham('D', 0.75, 0.12, 0.75, '#c8a274', M4(15.2, h + 2.1, -16.1), 0.03); }
  // zużycie tynku
  const D = (n, w, hh, f, at, u, y) => S.nasc(n, w, hh, f, at, u, y); D('zac1', 3.0, 0.85, 'x-', x0, -15.8, 2.42); D('zac2', 3.0, 0.8, 'x-', x0 + 0.02, -15.8, 5.1); D('zac1', 3.2, 0.9, 'z-', z0, 14.3, 2.45); D('ubytek2', 0.9, 0.7, 'z-', z0, 15.45, 0.95); D('p_kawa', 0.5, 0.69, 'z-', z0, 13.2, 1.55); D('pek1', 0.9, 0.9, 'z+', z1 - 0.02, 13.4, 3.6); D('zac2', 3.2, 0.8, 'z+', z1 - 0.02, 14.4, 5.1);
}
function miasteczko(S, rand) {
  const P = S.P, T = TARAS, A = P.tynk, B = P.tynk2; dom(S, rand);
  schodyK(S, BIEG1, rand); schodyK(S, BIEG2, rand);
  zTypem(BETON, () => S.span('H', PODEST.x0, 0, PODEST.z0, PODEST.x1, PODEST.top - 0.05, PODEST.z1, '#dcb888', 0.02)); posadzka(S, PODEST.x0, PODEST.z0, PODEST.x1, PODEST.z1, PODEST.top, rand);
  // murki schodów: miękko łamane, jak w miasteczku na wzgórzu
  murekZ(S, BIEG1.x0 - MG, [[BIEG1.z0, 1.28], [BIEG1.z0 + 0.35, 1.36], [BIEG1.z1 - 0.25, 2.2], [BIEG1.z1, 2.3]], A); murekZ(S, PODEST.x0 - MG, [[PODEST.z0, 2.3], [PODEST.z0 + 0.3, PODEST.top + MUREK], [PODEST.z1, PODEST.top + MUREK]], A);
  murekX(S, PODEST.x0 - MG + 0.02, BIEG2.x0 - MG + 0.1, PODEST.z1 - MG, PODEST.z1, 0, PODEST.top + MUREK, shade(A, 0.98)); murekZ(S, BIEG2.x0 - MG, [[PODEST.z1 - MG, PODEST.top + MUREK], [PODEST.z1, 2.72], [BIEG2.z1 - 0.3, 3.95], [BIEG2.z1, TOP + MUREK - 0.05]], A);
  // taras: strop, ściana z arkadami, murek, drzwi na pustynię
  zTypem(BETON, () => S.span('H', T.x0 + 0.04, T.suf, T.z0 + 0.04, T.x1, TOP - 0.05, T.z1 - 0.04, '#d9b384', 0.02)); posadzka(S, T.x0 + MG - 0.05, T.z0 + 0.02, T.x1, T.z1 - MG, TOP, rand, 0.72);
  { const s = new THREE.Shape(); s.moveTo(T.z0, 0); s.lineTo(T.z0, T.suf + 0.02); s.lineTo(T.z1, T.suf + 0.02); s.lineTo(T.z1, 0); for (const [a, b] of [...T.luki].reverse()) { const r = 0.62; s.lineTo(b, 0); s.lineTo(b, T.lukY - r); s.bezierCurveTo(b, T.lukY - r * 0.3, b - (b - a) * 0.22, T.lukY + 0.04, (a + b) / 2, T.lukY + 0.04); s.bezierCurveTo(a + (b - a) * 0.22, T.lukY + 0.04, a, T.lukY - r * 0.3, a, T.lukY - r); s.lineTo(a, 0); } s.closePath(); zTypem(BETON, () => S.add('H', sciankaZ(s, T.mur, 'x', 0.06, 8), A, M4(T.x0, 0, 0)));
    // kamienne podstawy filarów i zworniki
    zTypem(BETON, () => { const F = [[T.z0, T.luki[0][0]], [T.luki[0][1], T.luki[1][0]], [T.luki[1][1], T.luki[2][0]]]; for (const [a, b] of F) { S.span('D', T.x0 - 0.05, 0, a - 0.04, T.x0 + T.mur + 0.05, 0.4, b + 0.04, '#d3a570', 0.045); S.span('D', T.x0 - 0.04, 1.6, a - 0.03, T.x0 + T.mur + 0.04, 1.72, b + 0.03, '#e6c08c', 0.03); } for (const [a, b] of T.luki) S.cham('D', 0.1, 0.36, 0.26, '#e6c08c', M4(T.x0 - 0.01, T.lukY + 0.2, (a + b) / 2), 0.03); });
    for (let z = T.z0 + 0.5; z < T.z1; z += 1.05) zTypem(DREWNO, () => S.cham('D', T.x1 - T.x0 - T.mur, 0.17, 0.16, pick(rand, DREW), M4((T.x0 + T.mur + T.x1) / 2, T.suf - 0.085, z), 0.03)); }
  murekX(S, T.x0, T.x0 + MG, T.z0, LUK.z0 + 0.04, T.suf - 0.02, TOP + MUREK, shade(A, 1.03)); murekX(S, T.x0 + 0.1, BIEG2.x0, T.z0, T.z0 + MG, 0, TOP + MUREK, A); murekX(S, T.x0, T.x1, T.z1 - MG, T.z1, T.suf - 0.02, TOP + MUREK, shade(A, 1.03));
  { const [d0, d1] = T.drzwi, s = new THREE.Shape(), a = T.x0 + T.mur - 0.05, b = T.x1; s.moveTo(a, 0); s.lineTo(a, T.suf + 0.02); s.lineTo(b, T.suf + 0.02); s.lineTo(b, 0); s.lineTo(d1, 0); s.lineTo(d1, T.drzwiY - 0.5); s.bezierCurveTo(d1, T.drzwiY - 0.15, d1 - 0.35, T.drzwiY + 0.03, (d0 + d1) / 2, T.drzwiY + 0.03); s.bezierCurveTo(d0 + 0.35, T.drzwiY + 0.03, d0, T.drzwiY - 0.15, d0, T.drzwiY - 0.5); s.lineTo(d0, 0); s.closePath(); zTypem(BETON, () => S.add('H', sciankaZ(s, MG, 'z', 0.06, 8), A, M4(0, 0, T.z1 - MG))); }
  // zwieńczenie murków: jasne, obłe płyty (tylko wygląd, na wierzchu kolizji)
  zTypem(BETON, () => { const cz = (x0, z0, x1, z1, y) => S.span('D', x0 - 0.04, y - 0.075, z0 - 0.04, x1 + 0.04, y + 0.012, z1 + 0.04, '#f6e2ba', 0.035); for (let z = T.z0; z < LUK.z0 - 0.3; z += 1.19) cz(T.x0, z + 0.05, T.x0 + MG, Math.min(LUK.z0, z + 1.23), TOP + MUREK); for (let x = T.x0; x < T.x1 - 0.3; x += 1.27) cz(x + 0.05, T.z1 - MG, Math.min(T.x1, x + 1.27), T.z1, TOP + MUREK); cz(PODEST.x0 - MG, PODEST.z0 + 0.35, PODEST.x0, PODEST.z1 - 0.4, PODEST.top + MUREK); cz(PODEST.x0 - MG, PODEST.z1 - MG, BIEG2.x0 - MG, PODEST.z1, PODEST.top + MUREK); });
  // tylna ściana podcieni i tarasu: fasady miasteczka (poza polem gry, lico na granicy)
  zTypem(BETON, () => S.span('H', T.x1, 0, T.z0 - 2.4, T.x1 + 0.4, TOP + 0.2, T.z1 + 0.1, B, 0.03)); drzwi(S, 'x-', T.x1, -7.6, 0, 0.95, 2.0); drzwi(S, 'x-', T.x1, -1.1, 0, 0.95, 2.0, { kol: shade(P.drzwi, 0.8) });
  zTypem(DREWNO, () => { for (const y of [0.95, 1.5]) S.cham('D', 0.2, 0.05, 2.0, DREW[2], M4(T.x1 - 0.1, y, -4.5), 0.012); }); for (let i = 0; i < 5; i++) dzban(S, T.x1 - 0.11, i < 3 ? 0.975 : 1.525, -5.2 + (i % 3) * 0.62 + (i > 2 ? 0.3 : 0), 0.085, 0.24 + (i % 2) * 0.06, [P.akc, KREM, '#c98a52'][i % 3]);
  for (const z of [-6.2, -2.35]) latarnia(S, T.x1 - 0.17, 1.9, z, { i: 0.85, haczyk: 0.12, kotwa: V3(T.x1 - 0.02, 2.35, z) }); latarnia(S, T.x0 - 0.18, 1.95, -6.2, { i: 0.5, haczyk: 0.1, kotwa: V3(T.x0 - 0.01, 2.38, -6.2) }); S.nasc('zac2', 5.6, 1.1, 'x-', T.x1, -3.5, 2.2); S.nasc('brud2', 5.6, 0.8, 'x-', T.x1, -3.5, 0.4); S.nasc('p_latarnia', 0.5, 0.69, 'x-', T.x1, -6.75, 1.5, 0.03); S.nasc('p_ryba', 0.5, 0.69, 'x-', T.x1, -2.95, 1.45, -0.04);
  // zużycie i pnącza na ścianie arkad
  const D = (n, w, h, f, at, u, y, r = 0) => S.nasc(n, w, h, f, at, u, y, r); D('zac1', 4.4, 0.95, 'x-', T.x0, -7.3, 3.55); D('zac2', 3.9, 0.95, 'x-', T.x0, -3.3, 3.55); D('brud2', 2.1, 0.5, 'x-', PODEST.x0 - MG, -13.1, 0.3); D('zac1', 2.1, 0.75, 'x-', PODEST.x0 - MG, -13.1, 2.1); D('ubytek1', 0.9, 0.7, 'x-', PODEST.x0 - MG, -13.3, 1.05); D('brud5', 2.3, 0.5, 'x-', BIEG1.x0 - MG, -15.4, 0.3); D('pek2', 0.8, 0.8, 'x-', BIEG1.x0 - MG, -15.0, 1.1); D('zac2', 2.9, 0.8, 'z+', PODEST.z1, 11.4, 2.1); D('p_statek', 0.46, 0.64, 'z+', PODEST.z1, 10.75, 1.35, 0.04); D('strzep', 0.46, 0.48, 'z+', PODEST.z1, 11.35, 1.3); D('zac1', 3.6, 1.0, 'z+', T.z1, 14.1, 3.6); D('ubytek2', 0.8, 0.65, 'z+', T.z1, 13.05, 1.2); D('pek3', 0.9, 0.9, 'x-', T.x0, -8.95, 3.2);
  pnacze(S, sciana('x-', T.x0, -6.2), -1.5, -0.15, TOP + MUREK, 2.2, rand, { bok: 1, n: 12 }); pnacze(S, sciana('x-', PODEST.x0 - MG, -13.1), -1.05, -0.35, 0.02, 1.7, rand, { gora: true, bok: -1 }); pnacze(S, sciana('z+', T.z1, 14.1), 0.9, 1.85, TOP + MUREK, 1.9, rand, { bok: 1 }); pnacze(S, sciana('z-', T.z0, 12.7), -0.5, 0.45, TOP + MUREK, 2.4, rand, { bok: -1, n: 7 });
  // miasteczko na zboczu za tarasem
  FAR = true; const kam = (x0, x1, z0, z1, y0, h, i, dh = 1.3) => { const c = P.tla[i % 4]; zTypem(BETON, () => S.span('F', x0, y0, z0, x1, y0 + h, z1, c, 0.05)); dach(S, 'F', x0, x1, z0, z1, y0 + h, dh, P.dach, { rz: 4, tynk: c }); return c; };
  kam(16.02, 20.4, -13.9, -9.7, 0, 7.0, 1); kam(16.02, 20.8, -9.5, -5.6, 0, 6.3, 0); kam(16.4, 21, -2.4, 1.2, 0, 7.4, 2); FAR = false;
  okno(S, 'x-', 16.02, -12.9, 4.6, 0.8, 1.3, { skrz: true }); okno(S, 'x-', 16.02, -10.9, 4.6, 0.8, 1.3); okno(S, 'x-', 16.02, -8.9, 5.1, 0.7, 1.0, { skrz: true }); drzwi(S, 'x-', 16.02, -7.3, TOP, 0.95, 2.0); okno(S, 'x-', 16.02, -7.3, 6.1 - 0.42, 0.5, 0.45, { okn: false }); okno(S, 'x-', 16.4, -0.6, 5.0, 0.8, 1.25, { skrz: true }); okno(S, 'x-', 16.4, -0.6, 6.75, 0.55, 0.5, { okn: false }); markiza(S, 'x-', 16.02, -8.0, -6.6, 5.62, 0.36, 0.7);
  zTypem(BETON, () => S.span('D', 16.0, TOP, -9.5, 16.06, TOP + 0.4, -5.6, '#d3a570', 0.02)); S.nasc('zac1', 3.6, 0.9, 'x-', 16.02, -7.5, 5.85); S.nasc('zac2', 3.8, 0.9, 'x-', 16.02, -11.8, 6.5); S.nasc('ubytek1', 1.0, 0.8, 'x-', 16.02, -5.95, 4.3);
  // schody w górę zbocza między domami (tło)
  FAR = true; zTypem(BETON, () => { for (let k = 0; k < 15; k++) { const w = k * 0.52, y = TOP + 0.14 + k * 0.27; S.box('F', 0.56, 0.27, 2.3, k % 2 ? '#f0d5a8' : '#e8cb9c', M4(16.3 + w, y, -4.0 - Math.max(0, k - 7) * 0.12)); S.box('F', 0.56, 8, 2.3, '#cfa673', M4(16.3 + w, y - 4.13, -4.0 - Math.max(0, k - 7) * 0.12)); for (const s of [-1, 1]) S.box('F', 0.6, 1.05, 0.3, A, M4(16.3 + w, y + 0.3, -4.0 - Math.max(0, k - 7) * 0.12 + s * 1.3)); } });
  kam(23.2, 28, -8.8, -4.6, 3, 7.6, 2); kam(22.4, 27, -1.8, 2.8, 3, 6.4, 3, 1.5); kam(21.6, 27, -14.8, -10.2, 2, 8.4, 0, 1.6); kam(20.2, 25, -21, -16.4, 0, 9.0, 1, 1.5); kam(27.5, 33, -13, -8, 6, 8.5, 1, 1.7); kam(28, 33, -3, 2, 7, 7.2, 0, 1.6);
  for (const [x, z, y] of [[23.2, -7.6, 8.4], [23.2, -5.8, 8.4], [22.4, -0.8, 7.4], [22.4, 1.6, 7.4], [21.6, -13.4, 8.3], [21.6, -11.6, 8.3], [20.2, -19.8, 7.2], [20.2, -17.6, 7.2], [27.5, -11.8, 12.4], [27.5, -9.4, 12.4], [28, -1.6, 12.2], [28, 0.8, 12.2]]) okno(S, 'x-', x, z, y, 0.8, 1.3, { okn: true }); FAR = false;
}
// kamienna posadzka z nieregularnych płyt, zlicowana z wysokością y
function posadzka(S, x0, z0, x1, z1, y, rand, oczko = 0.78) { zTypem(BETON, () => { for (const p of bruk(x0, z0, x1, z1, oczko, 0.035, rand, 0.07)) S.add('R', plyta(p, 0.05, 0.022), pick(rand, ['#efd3a4', '#e6c592', '#f3dcb3', '#e2bd8a', '#ecc99b']), M4(0, y - 0.05, 0)); }); }

// ---------------- pustynia, zasłona, drobne osłony ----------------
function pustynia(S, rand) {
  const w = (L, k, pal, o) => L.forEach(([x0, z0, x1, z1, y0, y1], i) => S.skala(k, x0, z0, x1, z1, y0, y1, pal[i % pal.length], rand, o));
  ZASLONA.forEach(([x0, z0, x1, z1, y0, y1], i) => { const t = i === 2 ? [0, 1] : i ? [0, 0.42 + rand() * 0.14, 1] : [0, 0.3 + rand() * 0.06, 0.68 + rand() * 0.06, 1]; for (let j = 0; j + 1 < t.length; j++) { const a = x0 + (x1 - x0) * t[j] - (j ? 0.16 : 0), b = x0 + (x1 - x0) * t[j + 1] + (j + 2 < t.length ? 0.16 : 0), q = j % 2 ? 0.0 : 0.06; S.skala('H', a, z0 + q, b, z1 - (j % 2 ? 0.07 : 0), y0, y1 + (i === 0 && j === 1 ? 0.4 : i === 1 && j === 0 ? 0.25 : 0) - (i === 0 && j === 2 ? 0.12 : 0), [SKALA[0], CZERWONA[1], SKALA[2], CZERWONA[3], SKALA[1]][(i * 2 + j) % 5], rand, { scina: 0.32, gora: 0.2, dol: 0.12, n: 4, b: 0.09 }); } }); w(STOS, 'H', [CZERWONA[0], SKALA[1], CZERWONA[3]], { scina: 0.34, gora: 0.18, dol: 0.14, n: 5, b: 0.08 }); w(SKALY, 'H', SKALA, { scina: 0.32, gora: 0.18, dol: 0.08, n: 5, b: 0.08 }); w(RANT, 'H', CZERWONA, { scina: 0.3, gora: 0.16, dol: 0.05, n: 4, b: 0.07 }); w(GLAZY.map(([a, b, c, d, h]) => [a, b, c, d, 0, h]), 'H', [SKALA[2], CZERWONA[3], SKALA[0]], { scina: 0.38, gora: 0.12, dol: 0.12, n: 3, b: 0.08 });
  // zasłona od strony spawnu: kilof, lina, kępy
  kilof(S, V3(-1.8, 0.02, -21.0), V3(-1.95, 0.95, -20.72), 0.1); for (const [x, z, n] of [[-2.85, -20.3, 10], [2.8, -19.3, 11], [2.0, -20.95, 9], [-1.1, -18.65, 10], [1.3, -18.6, 8]]) kepa(S, x, z, rand, n); agawy(S, 3.1, -20.7, 0.55, rand); kula(S, -3.05, -19.1, 0.2, rand); kamyki(S, 2.2, -18.5, 6, rand, 0.7); kamyki(S, -2.3, -21.2, 5, rand, 0.6);
  // kaktusy, agawy, kamyki i płaskie płyty między głazami
  for (const [x, z, r] of [[-11.9, -8.4, 0.75], [-9.9, -10.9, 0.95], [-12.6, -13.2, 0.8], [-8.3, -8.6, 0.7], [-14.6, -5.0, 0.9], [-11.8, -2.6, 1.0], [-9.4, 1.9, 0.8], [-13.7, -18.3, 0.9], [-6.6, -19.8, 0.75], [-5.0, -12.6, 0.7], [-13.9, -0.4, 0.7]]) plytaP(S, x, z, r, rand);
  for (const [x, z] of [[-14.2, -9.0], [-10.8, -9.3], [-12.0, -3.8], [-9.2, -13.9], [-14.4, -14.2], [-8.0, -16.5], [-6.6, -7.6], [-15.4, -2.2]]) kamyki(S, x, z, 4 + Math.floor(rand() * 4), rand, 0.75, [...SKALA, ...CZERWONA]);
  agawy(S, -10.7, -11.9, 0.6, rand); agawy(S, -13.1, -9.2, 0.5, rand, 0, false); agawy(S, -6.8, -13.9, 0.52, rand); agawy(S, -15.3, -13.9, 0.62, rand); kula(S, -10.8, -8.9, 0.2, rand); kula(S, -10.35, -9.05, 0.14, rand); kula(S, -7.6, -16.2, 0.19, rand); kula(S, -14.9, -4.6, 0.22, rand); kula(S, -14.45, -4.75, 0.15, rand);
  for (let i = 0; i < 30; i++) { const x = -15.4 + rand() * 9.6, z = -25.5 + rand() * 26; if (SOLIDS.some((c) => x * S.s > c[0] - 0.15 && x * S.s < c[3] + 0.15 && z * S.s > c[2] - 0.15 && z * S.s < c[5] + 0.15) || (Math.abs(x) < 4.5 && z > -7)) continue; kepa(S, x, z, rand, 6 + Math.floor(rand() * 6)); }
  for (const p of PROPS) {
    const y = p.y || 0; if (p.t === 'kaktus') kaktus(S, p.x, p.z, p.h, rand, { r: p.w * 0.45 }); else if (p.t === 'wozek') wozek(S, 'H', p.x, p.z, p.w, p.d, p.h, rand); else if (p.t === 'skrzynia') { skrzynia(S, 'H', p.x, y, p.z, p.w, p.h, p.d, rand); } else if (p.t === 'worki') worki(S, p.x, p.z, p.w, p.d, p.h, rand); else if (p.t === 'studnia') studnia(S, p.x, p.z, p.w, p.h, rand); else if (p.t === 'donice') donica(S, p.x, y, p.z, p.w, p.d, p.h, rand);
    else if (p.t === 'skrzynie') { skrzynia(S, 'H', p.x - p.w / 4, 0, p.z, p.w / 2, p.h, p.d, rand); skrzynia(S, 'H', p.x + p.w / 4, 0, p.z, p.w / 2, p.h, p.d, rand); }
    else if (p.t === 'beczki') { beczka(S, 'H', p.x - p.w / 4, 0, p.z, p.w / 4, p.h, rand); beczka(S, 'H', p.x + p.w / 4, 0, p.z, p.w / 4, p.h * 0.98, rand); }
    else if (p.t === 'stragan') stragan(S, p, rand);
  }
  // przy rusztowaniu, wejściu i skrzyniach
  kilof(S, V3(-0.05, 0.02, -11.65), V3(-0.2, 0.9, -11.8), 0.4); kamyki(S, 3.6, -11.2, 7, rand, 0.6, KRUSZEC); kamyki(S, 1.5, -13.4, 4, rand, 0.4, KRUSZEC); krzew(S, 6.0, 0, -9.2, rand, { n: 2, r: 0.2 }); agawy(S, 6.45, -5.2, 0.5, rand); kepa(S, 6.3, -3.8, rand, 9); kepa(S, -1.3, -7.25, rand, 8); kepa(S, -2.9, -7.3, rand, 10);
}
function stragan(S, p, rand) {                                                // lada z owocami i tkaniną; nad nią mała markiza na cienkich drążkach
  const { x, z, w, d, h } = p, P = S.P; zTypem(DREWNO, () => { S.span('H', x - w / 2 + 0.05, 0.02, z - d / 2 + 0.05, x + w / 2 - 0.05, h - 0.1, z + d / 2 - 0.05, DREW_C, 0.02); for (const s of [-1, 1]) { const n = 9, q = (w - 0.04) / n; for (let i = 0; i < n; i++) S.add('H', deska(q - 0.014, h - 0.14, 0.016), shade(DREW[(i * 5 + (s > 0 ? 1 : 0)) % 4], 0.95 + rand() * 0.1), M4(x - w / 2 + 0.02 + (i + 0.5) * q, h / 2 - 0.05, z + s * (d / 2 - 0.02), 0, s > 0 ? 0 : PI)); S.add('H', deska(d - 0.08, h - 0.14, 0.016), DREW[1], M4(x + s * (w / 2 - 0.015), h / 2 - 0.05, z, 0, s * H2)); } S.span('H', x - w / 2, h - 0.12, z - d / 2, x + w / 2, h - 0.04, z + d / 2, DREW[2], 0.025); });
  for (let i = 0; i < 3; i++) { const bx = x - w / 2 + 0.42 + i * 0.78, c = [['#e8792e', '#f09a3a'], ['#b7c24a', '#9fb23e'], ['#c9402f', '#d9553a']][i]; zTypem(DREWNO, () => S.cham('D', 0.66, 0.1, 0.62, DREW[1], M4(bx, h + 0.0, z), 0.02)); for (let k = 0; k < 13; k++) S.add('D', new THREE.IcosahedronGeometry(0.075, 1), c[k % 2], M4(bx - 0.23 + (k % 4) * 0.15 + (k > 7 ? 0.05 : 0), h + 0.09 + (k > 11 ? 0.06 : 0), z - 0.2 + Math.floor(k / 4) * 0.13)); }
  for (const s of [-1, 1]) for (const q of [-1, 1]) zTypem(DREWNO, () => S.rod('D', V3(x + s * (w / 2 - 0.05), h - 0.05, z + q * (d / 2 - 0.05)), V3(x + s * (w / 2 - 0.05), q > 0 ? 2.62 : 2.42, z + q * (d / 2 - 0.05)), 0.028, DREW[0], 6)); markiza(S, 'z-', z + d / 2 + 0.05, x - w / 2 - 0.1, x + w / 2 + 0.1, 2.68, 0.3, d + 0.2);
  dzban(S, x + w / 2 + 0.25, 0, z + 0.2, 0.19, 0.5, P.akc); dzban(S, x + w / 2 + 0.3, 0, z - 0.2, 0.15, 0.38, KREM);
}
function rusztowanie(S, rand) {                                               // drewniane schody na płaskowyż: pełne boki z desek, stopnie, poręcz i latarnia
  const { x0, x1, z1, n, run, rise } = SCHODY, z0 = z1 - n * run; zTypem(DREWNO, () => {
    for (let k = 0; k < n; k++) { const za = z0 + k * run, top = rise * (k + 1), c = pick(rand, DREW); S.add('H', new THREE.BoxGeometry(x1 - x0 - 0.16, top - 0.08, run), DREW_C, M4((x0 + x1) / 2, (top - 0.08) / 2, za + run / 2)); for (let i = 0; i < 2; i++) S.cham('H', x1 - x0, 0.075, run / 2 + 0.012, shade(c, i ? 1.06 : 0.97), M4((x0 + x1) / 2, top - 0.037, za + (i + 0.5) * (run / 2) - 0.004), 0.02); S.add('H', deska(x1 - x0 - 0.1, rise - 0.08, 0.012), shade(c, 0.86), M4((x0 + x1) / 2, top - rise / 2 - 0.035, za + 0.02, 0, PI)); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) S.add('H', deska(run / 2 - 0.012, top - 0.09, 0.014), shade(DREW[(k * 3 + i) % 4], 0.92 + rand() * 0.12), M4(s > 0 ? x1 - 0.015 : x0 + 0.015, (top - 0.09) / 2, za + (i + 0.5) * (run / 2), 0, s * H2)); }
  });
  const hs = (z) => ((z - z0) / run) * rise; for (const x of [x0 + 0.02, x1 - 0.02]) { for (const z of [z0 + 0.12, z0 + 2.1, z1 - 0.12]) bal(S, 'D', V3(x, 0, z), V3(x, hs(z) + 1.05 + (z < z0 + 1 ? 0.12 : 0), z), 0.12, DREW[1]); bal(S, 'D', V3(x, hs(z0 + 0.05) + 1.0, z0 + 0.05), V3(x, TOP + 1.0, z1 - 0.05), 0.075, DREW[2]); bal(S, 'D', V3(x, 0.12, z0 + 0.35), V3(x, 1.75, z1 - 0.1), 0.09, DREW[0]); }
  { const x = x0 + 0.02, z = z0 + 0.12; bal(S, 'D', V3(x, 0, z), V3(x, 2.75, z), 0.13, DREW[1]); bal(S, 'D', V3(x - 0.05, 2.62, z), V3(x - 0.62, 2.62, z), 0.09, DREW[0]); bal(S, 'D', V3(x, 2.2, z), V3(x - 0.42, 2.58, z), 0.06, DREW[2]); latarnia(S, x - 0.52, 2.12, z, { i: 0.4, haczyk: 0.18 }); }
}

// ---------------- otoczenie: ściany kanionu ----------------
function kanion(S, rand) {
  FAR = true; const P1 = [SKALA[0], CZERWONA[1], SKALA[2], SKALA[1], CZERWONA[3], SKALA[4]];
  // kolumna: warstwy o różnej grubości, coraz bardziej cofnięte; sąsiednie kolumny zachodzą na siebie, więc układ nie jest równy jak mur
  const klif = (face, at, a, b, H, dh, sz = 4.6, faza = 0.13) => { const N = Math.max(1, Math.round((b - a) / sz)), W = Array.from({ length: N }, () => 0.62 + rand() * 0.76), sum = W.reduce((p, q) => p + q, 0), dir = face[1] === '+' ? 1 : -1; let u = a;
    for (let i = 0; i < N; i++) { const w = (W[i] / sum) * (b - a), h = H + (rand() - 0.5) * 2 * dh, mid = u + w / 2; let y = 0, c = rand() * 0.25, j = 0; const o = Math.floor(rand() * 6); while (y < h - 0.6) { const g = Math.min(h - y + 0.02, [1.5 + rand() * 1.3, 0.8 + rand() * 0.9, 2.2 + rand() * 1.8][(j + o) % 3]), q = w * (1.16 - j * 0.02 + rand() * 0.1), d = 5 + rand(), p = at - dir * (d / 2 + c), s = (rand() - 0.5) * w * 0.12, m = face[0] === 'z' ? M4(mid + s, y - 0.1, p, 0, YAW[face]) : M4(p, y - 0.1, mid + s, 0, YAW[face]); warstwy(zTypem(BETON, () => S.add('F', glaz(q, g + 0.12, d, rand, { scina: 0.95, gora: 0.42, dol: 0.3, n: 1, b: faza, dwa: 0.35, tyl: false, spod: j === 0 }), P1[(j + o) % 6], m)), 0.6); y += g; c += (j % 2 ? 0.55 : 0.15) + rand() * 0.5; j++; } u += w; } };
  klif('x+', -16.02, -27.6, -1.0, 9.0, 2.2); klif('x+', -21.5, -32, 3, 13.5, 2.2, 6.5, 0); klif('x-', 16.02, -27.6, -20.0, 7.0, 1.6, 3.8); klif('x-', 20.5, -32, -20.8, 11.5, 2, 5.6, 0); klif('z+', -27.02, -16.6, -2.6, 7.6, 2, 4.6); klif('z+', -27.02, 2.6, 16.6, 7.6, 2, 4.6); klif('z+', -27.6, -3.4, 3.4, 6.4, 0.4, 7); klif('z+', -32, -21, 21, 12.5, 2.4, 6.5, 0);
  // głazy osypane pod ścianami (stoją na granicy pola gry, płytko)
  for (const [x, z, w, h] of [[-12.6, -26.95, 1.9, 0.8], [-6.4, -26.95, 1.5, 0.6], [9.6, -26.95, 1.7, 0.75], [13.6, -26.95, 1.3, 0.55]]) S.skala('F', x - w / 2, z - 0.5, x + w / 2, z + 0.36, 0, h, pick(rand, CZERWONA), rand, { scina: 0.4, gora: 0.2, n: 3 });
  // stara brama kopalni za plecami gracza: belki, zamknięte wrota, latarnie
  zTypem(DREWNO, () => { for (const s of [-1, 1]) { S.add('F', kostka(0.42, 3.5, 0.4, 0.05), DREW[1], M4(s * 2.28, 1.75, -27.05)); S.add('F', kostka(0.2, 1.2, 0.2, 0.03), DREW[0], M4(s * 1.85, 2.85, -27.0, 0, 0, s * 0.75)); for (let i = 0; i < 6; i++) S.add('F', deska(0.32, 2.95, 0.02), shade(pick(rand, DREW), 0.85), M4(s * (0.2 + i * 0.335), 1.48, -27.1 - (i % 2) * 0.015)); for (const y of [0.5, 2.3]) S.add('F', kostka(1.95, 0.2, 0.07, 0.02), DREW[2], M4(s * 1.04, y, -27.05)); S.add('F', kostka(2.2, 0.16, 0.06, 0.02), DREW[0], M4(s * 1.04, 1.4, -27.04, 0, 0, s * 0.72)); } S.add('F', kostka(5.6, 0.46, 0.46, 0.05), DREW[0], M4(0, 3.42, -27.05)); S.add('F', kostka(5.0, 0.22, 0.3, 0.04), DREW[2], M4(0, 3.0, -27.02)); });
  FAR = false; for (const s of [-1, 1]) { latarnia(S, s * 2.28, 2.5, -26.7, { i: 0.4, haczyk: 0.2 }); S.rod('D', V3(s * 2.28, 3.0, -27), V3(s * 2.28, 3.0, -26.66), 0.02, ZELAZO, 5); }
  beczka(S, 'D', -3.3, 0, -26.62, 0.33, 0.86, rand); beczka(S, 'D', -4.05, 0, -26.65, 0.3, 0.78, rand); skrzynia(S, 'D', 3.5, 0, -26.6, 0.8, 0.7, 0.7, rand, 0.06); skrzynia(S, 'D', 3.45, 0.7, -26.62, 0.52, 0.46, 0.5, rand, -0.2); kaktus(S, -9.6, -26.6, 2.3, rand, { k: 'D' }); kaktus(S, 8.4, -26.62, 1.7, rand, { k: 'D' }); kaktus(S, -15.62, -21.5, 2.2, rand, { k: 'D', r: 0.19 }); agawy(S, -12.2, -26.4, 0.6, rand); agawy(S, 11.6, -26.45, 0.6, rand); kula(S, 6.6, -26.5, 0.24, rand); for (const [x, z] of [[-7.4, -26.5], [5.4, -26.4], [14.2, -26.3], [-15.4, -25.6], [15.3, -22.6], [-15.5, -10.6]]) { kamyki(S, x, z, 6, rand, 0.7, P1); kepa(S, x + 0.4, z + 0.2, rand, 9); }
}

// ---------------- podłoże ----------------
const SOLIDS = MAP.colliders.filter((c) => c[1] < 0.05 && c[4] > 0.5 && c[3] - c[0] < 20 && c[5] - c[2] < 20), NAD = MAP.colliders.filter((c) => Math.abs(c[1] - TOP) < 0.02 && c[4] > TOP + 0.3);
const kontakt = (x, z, L = SOLIDS, y0 = 0) => { let f = 1; for (const c of L) { const dx = Math.max(c[0] - x, 0, x - c[3]), dz = Math.max(c[2] - z, 0, z - c[5]); if (dx > 1.3 || dz > 1.3) continue; const d = Math.hypot(dx, dz), r = Math.min(1.15, 0.45 + (c[4] - y0) * 0.25); f = Math.min(f, 0.58 + 0.42 * smooth(0, r, d)); } return f; };
const wMiescie = (x, z) => { for (const s of [1, -1]) { const X = x * s, Z = z * s, n = (szum(x * 0.6 + 9, z * 0.6) - 0.5) * 2.4; if (X > 7.4 + n && Z < -1.2 + n * 0.5 && Z > -22.4 + n * 0.6) return true; } return false; };
function kolorZ(x, z, c) {                                                    // piasek z miękkimi plamami szałwii, jaśniejsze ścieżki, chłodne dno kopalni
  const a = szum(x * 0.22 + 31, z * 0.22 + 7), b = szum(x * 0.6 + 3, z * 0.6 + 19), d = szum(x * 1.9, z * 1.9), t = smooth(0.56, 0.74, a * 0.72 + b * 0.28) * 0.62; c.set(PIASEK).lerp(_q.set(SZALWIA), t).lerp(_q.set('#d9ac78'), smooth(0.6, 0.85, b * 0.6 + d * 0.4) * 0.35).multiplyScalar(0.95 + d * 0.08);
  if (Math.abs(x) < 4.4 && Math.abs(z) < 3.2) c.lerp(_q.set('#7f8b86'), 0.85); for (const s of [1, -1]) { const X = x * s, Z = z * s; if (X > KORYTARZ.x0 - 0.2 && X < KORYTARZ.x1 + 0.2 && Z < -2.9 && Z > -9) c.lerp(_q.set('#7f8b86'), 0.85 * smooth(-8.4, -5, Z)); if (X > 4 && X < 7 && Z > -3.4 && Z < -1.1) c.lerp(_q.set('#7f8b86'), 0.85 * smooth(6.8, 4.6, X)); } return c;
}
function siatkaZ(x0, z0, x1, z1, kr, y, kol, dziura = null) {                 // pozioma siatka z kolorem w wierzchołkach
  const nx = Math.max(1, Math.round((x1 - x0) / kr)), nz = Math.max(1, Math.round((z1 - z0) / kr)), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz, C = [], P = [], K3 = []; for (let i = 0; i <= nx; i++) { C.push([]); for (let j = 0; j <= nz; j++) C[i].push(kol(x0 + i * dx, z0 + j * dz)); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x0 + i * dx, b = z0 + j * dz; if (dziura && dziura(a + dx / 2, b + dz / 2)) continue; for (const [p, q] of (i + j) % 2 ? [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]] : [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) { P.push(x0 + (i + p) * dx, y, z0 + (j + q) * dz); K3.push(...C[i + p][j + q]); } }
  const n = P.length / 3, uv = new Float32Array(n * 2), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) { uv[i * 2] = P[i * 3] / 2.6; uv[i * 2 + 1] = P[i * 3 + 2] / 2.6; N[i * 3 + 1] = 1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K3, 3)); g.setAttribute('typ', new THREE.BufferAttribute(new Float32Array(n).fill(BETON), 1)); g.computeBoundingSphere(); return g;
}
function podloze(rand) {
  const c = new THREE.Color(), out = [], w = (x, z) => { kolorZ(x, z, c); const k = kontakt(x, z), l = swiatlo(x, 0, z); return [c.r * k * l[0], c.g * k * l[1], c.b * (k * 0.96 + 0.04) * l[2]]; };
  const m = new THREE.Mesh(siatkaZ(-HX - 0.6, -HZ - 0.6, HX + 0.6, HZ + 0.6, 0.5, 0, w), ziemia()); m.name = 'Teren_Kanion'; m.receiveShadow = true; m.castShadow = false; out.push(m);
  // wierzch skały (płaskowyż): piasek, płyty i dziura szybu
  const t = (x, z) => { kolorZ(x + 40, z - 17, c); c.lerp(_q.set('#dba36c'), 0.3); const k = kontakt(x, z, NAD, TOP) * (0.82 + 0.18 * smooth(0, 0.7, Math.min(HXG - Math.abs(x), HZG - Math.abs(z)))), l = swiatlo(x, TOP + 0.02, z); return [c.r * k * l[0], c.g * k * l[1], c.b * k * l[2]]; };
  const g = new THREE.Mesh(siatkaZ(GORA.x0 + 0.24, GORA.z0 + 0.24, GORA.x1 - 0.24, GORA.z1 - 0.24, 0.48, TOP - 0.012, t, (x, z) => x > SZYB.x0 - 0.25 && x < SZYB.x1 + 0.25 && z > SZYB.z0 - 0.25 && z < SZYB.z1 + 0.25), ziemia()); g.name = 'Wierzch_Kanion'; g.receiveShadow = true; g.castShadow = false; out.push(g);
  // bruk miasteczka: nieregularne płyty rzedniejące ku pustyni
  for (const s of [1, -1]) { const S = new Side(s), r = rng(4100); zTypem(BETON, () => { for (const p of bruk(6.2, -22.6, 16, 0.4, 0.86, 0.05, r, 0.09)) { let x = 0, z = 0; for (const q of p) { x += q[0] / p.length; z += q[1] / p.length; } if (!wMiescie(x * s, z * s)) { r(); continue; } if (SOLIDS.some((q) => q[4] > 0.5 && x * s > q[0] + 0.3 && x * s < q[3] - 0.3 && z * s > q[2] + 0.3 && z * s < q[5] - 0.3)) continue; S.add('R', plyta(p, 0.032, 0.026), pick(r, ['#e2bd8c', '#d9b07e', '#eccb9c', '#d3a878', '#e6c496']), M4(0, 0, 0)); } }); }
  return out;
}
const HXG = GORA.x1, HZG = GORA.z1;

// płytka woda na dnie komory: odbija latarnie i otwarty szyb (liczone w shaderze); czas podaje themeKanion
function woda() {
  const P = [], n = 40; for (let i = 0; i < n; i++) { const f = (k) => { const a = (k / n) * 6.28318, r = 1 + 0.13 * Math.sin(a * 3 + 0.6) + 0.07 * Math.sin(a * 5 + 2) + 0.05 * Math.cos(a * 2); return [Math.cos(a) * 2.95 * r, 0.028, Math.sin(a) * 1.95 * r]; }; P.push(0, 0.028, 0, ...f(i + 1), ...f(i)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const L = LAMPY.filter((l) => Math.abs(l.x) < 6 && Math.abs(l.z) < 3 && l.y < 3).slice(0, 6), u = { uT: { value: 0 }, uL: { value: Array.from({ length: 6 }, (_, i) => L[i] ? V3(L[i].x, L[i].y, L[i].z) : V3(0, -50, 0)) }, uS: { value: S0 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
    fragmentShader: `uniform float uT; uniform vec3 uL[6]; uniform vec3 uS; varying vec3 vP;
      float okno(vec2 p, float m){ vec2 q = abs(p) - vec2(${SZYB.x1.toFixed(2)}, ${SZYB.z1.toFixed(2)}); return 1.0 - smoothstep(-m, m, max(q.x, q.y)); }
      void main(){
        vec2 p = vP.xz; float t = uT; vec2 w = vec2(sin(p.y * 5.0 + t * 1.3 + sin(p.x * 3.0 - t * 0.7)), cos(p.x * 4.3 - t * 1.1 + sin(p.y * 2.6 + t * 0.5))) * 0.045 + vec2(sin(p.x * 11.0 + p.y * 7.0 + t * 2.1), cos(p.y * 12.0 - p.x * 6.0 - t * 1.8)) * 0.012;
        vec3 N = normalize(vec3(w.x, 1.0, w.y)), V = normalize(vP - cameraPosition), R = reflect(V, N); R.y = abs(R.y);
        float f = 0.16 + 0.84 * pow(1.0 - clamp(dot(-V, N), 0.0, 1.0), 3.0);
        vec3 c = vec3(0.008, 0.040, 0.060); vec2 h = vP.xz + R.xz / max(R.y, 0.02) * 3.0; vec2 s = vP.xz + uS.xz / uS.y * 3.0;
        c += vec3(0.20, 0.20, 0.16) * okno(s, 0.18);
        vec3 o = vec3(0.012, 0.035, 0.040) + vec3(0.80, 0.72, 0.62) * okno(h, 0.45);
        for (int i = 0; i < 6; i++) { vec3 d = uL[i] - vP; float a = max(dot(R, normalize(d)), 0.0); o += vec3(1.0, 0.60, 0.22) * (pow(a, 700.0) * 6.0 + pow(a, 60.0) * 0.55); c += vec3(0.30, 0.16, 0.05) / (1.0 + dot(d, d) * 0.9); }
        c = mix(c, o, f); float brzeg = length(vP.xz / vec2(3.0, 2.0)); gl_FragColor = vec4(c, 0.86 * (1.0 - smoothstep(0.82, 1.02, brzeg) * 0.55));
        #include <colorspace_fragment>
      }` }));
  m.name = 'kanion-woda'; m.userData.deco = true; m.renderOrder = 2; m.userData.uT = u.uT; return m;
}
// snop światła wpadający przez szyb: cztery ściany równoległe do słońca, dodawane do obrazu
function snop() {
  const P = [], A = [], d = S0.clone().multiplyScalar(-1 / S0.y), y0 = TOP + 0.4, y1 = 0.02, X = SZYB.x1 - 0.12, Z = SZYB.z1 - 0.12, w = (x, z, y) => [x + d.x * (TOP - y), y, z + d.z * (TOP - y)], q = (a, b) => { const T = [[...a, y0], [...b, y0], [...b, y1], [...a, y0], [...b, y1], [...a, y1]]; for (const [x, z, y] of T) { P.push(...w(x, z, y)); A.push(y > 1 ? 1 : 0.12); } };
  q([-X, -Z], [X, -Z]); q([X, Z], [-X, Z]); q([X, -Z], [X, Z]); q([-X, Z], [-X, -Z]); 
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('moc', new THREE.Float32BufferAttribute(A, 1));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute float moc; varying float vM; varying vec3 vP; void main(){ vM = moc; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying float vM; varying vec3 vP; void main(){ vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); float k = abs(dot(n, normalize(cameraPosition - vP))); float g = smoothstep(${(TOP + 0.35).toFixed(2)}, ${(TOP - 0.5).toFixed(2)}, vP.y); gl_FragColor = vec4(vec3(1.0, 0.72, 0.42) * vM * 0.15 * g * smoothstep(0.0, 0.55, k), 1.0); }` }));
  m.name = 'kanion-snop'; m.userData.deco = true; m.renderOrder = 3; return m;
}

// ======================================================================================================
export function buildKanion() {
  const root = new THREE.Group(); root.name = 'Kanion'; atlas(); for (const k of ['H', 'D', 'R', 'F']) K[k] = new Kit(); K.L = new Kit(true); K.LF = new Kit(true); DEC = []; FAR = false; LAMPY = []; AURY = [];
  for (const s of [1, -1]) {                                                   // ten sam ciąg losowy po obu stronach: mapa jest naprawdę symetryczna
    const S = new Side(s), r = (n) => rng(20261228 + n * 101); SR = r(9); skala(S, r(1)); lukSkalny(S, r(2)); miasteczko(S, r(3)); pustynia(S, r(4)); rusztowanie(S, r(5)); kanion(S, r(6));
    tory(S, [V3(2.5, 0, -15.6), V3(2.5, 0, -11), V3(2.5, 0, -6), V3(2.42, 0, -3.4), V3(1.95, 0, -1.5), V3(0.9, 0, -0.35), V3(0, 0, 0)], r(7)); kanionDrobne(S, r(8));
  }
  const C = new Side(1), rand = rng(515); for (const l of LADDERS) drabina(C, l); kolowrot(C); wiadro(root);
  for (const m of podloze(rand)) root.add(m);
  // wypalone światło: mrok i latarnie kopalni, podcienia, miękkie ściemnienie przy ziemi
  const ciemno = (x, y, z) => kopalnia(x, y, z) > 0.02 || podcien(x, y, z) > 0.02;
  const wypal = (g, ao = true) => { if (!g) return g; if (ao) g = podziel(podziel(g, 0.7, ciemno, 3), 1.0, przyLampie, 2); const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = swiatlo(x, y, z), f = ao && y < 1 && y > -0.05 ? 0.76 + 0.24 * smooth(0, 0.9, y) : 1; c.setXYZ(i, c.getX(i) * l[0] * f, c.getY(i) * l[1] * f, c.getZ(i) * l[2] * f); } return g; };
  const wypalR = (g) => { if (!g) return g; const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = swiatlo(x, y, z), f = y < 0.12 ? kontakt(x, z) : 1; c.setXYZ(i, c.getX(i) * l[0] * f, c.getY(i) * l[1] * f, c.getZ(i) * l[2] * f); } return g; };
  const SOLID = gladkie(), { GLOW } = mats(), add = (geo, mat, deco, shadow) => { if (!geo) return null; const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = true; m.userData.deco = deco; root.add(m); return m; };
  // ozdoby i tło pocięte na sektory – karta pomija te, które są poza kadrem
  const sektory = (g) => {
    if (!g) return []; const p = g.attributes.position.array, B = new Map(); for (let t = 0; t < p.length / 9; t++) { const i = t * 9, x = (p[i] + p[i + 3] + p[i + 6]) / 3, z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3, q = Math.abs(x) > HX ? (x > 0 ? 'e' : 'w') + (z < -9 ? 1 : z < 9 ? 2 : 3) : z < -HZ + 0.2 ? 'n' : z > HZ - 0.2 ? 's' : Math.abs(z) < 7.2 && Math.abs(x) < 6.2 ? 'c' : (x < 0 ? 'a' : 'b') + (z < 0 ? 1 : 2); let l = B.get(q); if (!l) B.set(q, (l = [])); l.push(t); }
    return [...B.values()].map((l) => { const o = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) { const a = g.attributes[n], s = a.itemSize * 3, q = new Float32Array(l.length * s); l.forEach((t, k) => q.set(a.array.subarray(t * s, (t + 1) * s), k * s)); o.setAttribute(n, new THREE.BufferAttribute(q, a.itemSize)); } o.computeBoundingSphere(); return o; });
  };
  for (const g of sektory(wypal(K.H.geometry('solid')))) add(g, SOLID, false, true).name = 'Skaly_Kanion'; for (const g of sektory(wypal(K.D.geometry('solid')))) add(g, SOLID, true, true); for (const g of sektory(wypalR(K.R.geometry('solid')))) add(g, SOLID, true, false); for (const g of sektory(wypal(K.F.geometry('solid')))) add(g, SOLID, true, false);
  for (const g of [...sektory(K.L.geometry('solid')), ...sektory(K.LF.geometry('solid'))]) add(g, lisciaste(), true, false);
  for (const k of ['H', 'D', 'R', 'F']) { const m = add(K[k].geometry('glow'), GLOW, true, false); if (m) m.receiveShadow = false; }
  for (const g of sektory(wypal(mergeGeometries(DEC, false), false))) { const d = new THREE.Mesh(g, ATLAS); d.receiveShadow = true; d.castShadow = false; d.userData.deco = true; d.renderOrder = 1; root.add(d); }
  root.add(woda()); root.add(snop()); plomienie(root); root.add(aury());
  for (const k of Object.keys(K)) K[k] = null; DEC = []; AURY = []; PLYTY = []; return root;
}
// drobiazgi na płaskowyżu i sznury chorągiewek nad placem miasteczka
function kanionDrobne(S, rand) {
  for (const [x, z] of [[-4.8, -4.3], [-1.2, -4.9], [2.2, -2.7], [4.9, -1.9], [-3.6, -6.2]]) kepa(S, x, z, rand, 8, TOP - 0.012); kamyki(S, -4.9, -3.1, 5, rand, 0.5, SKALA, TOP); kamyki(S, 1.6, -5.7, 5, rand, 0.5, CZERWONA, TOP); agawy(S, 5.35, -5.55, 0.42, rand, TOP - 0.02); kula(S, -5.4, -1.9, 0.17, rand, TOP);
  warstwy(zTypem(BETON, () => { let g; for (const [x, z, r] of [[-3.7, -4.9, 0.7], [0.6, -3.6, 0.6], [3.4, -2.4, 0.55], [-5.0, -5.4, 0.5]]) { const n = 6, p = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 + x, q = r * (0.75 + rand() * 0.4); return [Math.cos(a) * q, Math.sin(a) * q * 0.8]; }); g = S.add('R', plyta(p, 0.035, 0.03), mix(pick(rand, SKALA), PIASEK, 0.3), M4(x, TOP - 0.012, z)); } return g; }));
  const mx = 5.6, mz = -6.62; bal(S, 'D', V3(mx, TOP + 0.85, mz), V3(mx + 0.02, TOP + 2.7, mz), 0.12, DREW[1]); const F = [S.P.akc, KREM, '#efb340', S.s > 0 ? '#35a0a0' : '#dd6a3e']; proporce(S, V3(mx, TOP + 2.6, mz), V3(DOM.x0, 5.35, DOM.z1 - 0.05), 0.55, F, 14); proporce(S, V3(mx, TOP + 2.6, mz), V3(TARAS.x1, 6.4, -9.3), 0.6, F, 14);
  girlanda(S, V3(mx, TOP + 2.6, mz), V3(DOM.x0, 5.35, DOM.z1 - 0.05), 0.55, 9); girlanda(S, V3(mx, TOP + 2.6, mz), V3(TARAS.x1, 6.4, -9.3), 0.6, 9);
  // stojące i wiszące latarnie w miejscach, które prowadzą gracza; ognisko pod ścianą pustyni
  latarnia(S, mx - 0.24, TOP + 2.05, mz, { i: 0.55, haczyk: 0.1, kotwa: V3(mx, TOP + 2.48, mz) }); latarnia(S, 9.15, 0.17, -10.5, { i: 0.5 }); latarnia(S, 11.75, 0.17, -1.62, { i: 0.5 }); latarnia(S, 6.45, 0.17, -1.62, { i: 0.5 }); latarnia(S, -3.3, 0.17, -20.0, { i: 0.45 }); latarnia(S, 10.2, 2.12, -18.3, { i: 0.7, haczyk: 0.16 }); latarnia(S, 15.55, TOP + 0.17, -9.0, { i: 0.5 }); latarnia(S, 15.5, TOP + 0.17, 0.6, { i: 0.5 });
  ognisko(S, -14.9, -12.9, rand);
}
