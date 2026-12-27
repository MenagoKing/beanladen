// Graffiti i szablonowe napisy „cargo” rysowane w kodzie (canvas 2D) – bez fontów i obrazków z zewnątrz, więc wyglądają wszędzie tak samo.
//  • szablon()  – napis z blaszanego szablonu jak na kontenerach: proste litery ze ściętymi rogami i przerwami na mostki,
//  • wrzuta()   – uliczny „throw-up”: szybkie wypełnienie jednym kolorem z prześwitami, kontur z ręki, zacieki,
//  • tag()      – podpis sprayem albo szerokim markerem,
//  • znak()     – korona, kotwica, piorun i gwiazda machnięte sprayem,
//  • zamalowane() – łata farby z wałka po starym graffiti,
//  • puszka()   – drukowany plakat z puszką sprayu.
// Kształty powstają jako maski, a potem przechodzą przez spray(): drżenie ręki, miękka ziarnista krawędź, mgiełka i kropki farby, nierówne krycie, starcia.
// Każda funkcja maluje w prostokącie 0..w × 0..h podanego kontekstu.
const PI = Math.PI;
const los = (s) => () => { s = (s * 16807) % 2147483647; return (s & 0xfffffff) / 0x10000000; };
const plotno = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

// ---------------- szablon ----------------
const T = 0.25, A = T / 2, E = 1 - A, C = 0.15, G = 0.05;                     // grubość kreski, oś kreski u góry / z lewej, oś u dołu, ścięcie rogu, mostek
const SZ = (() => {
  const W = 0.68, b = W - A, m = W / 2, stem = [[A, 0], [A, 1]], V = (x) => [x - G / 2, 0, G, 1], st = V(T + G / 2);
  const o = [[A + C, A], [b - C, A], [b, A + C], [b, E - C], [b - C, E], [A + C, E], [A, E - C], [A, A + C], [A + C, A], [b - C, A]];
  return {
    A: [W, [[[A, 1], [A, A + C], [A + C, A], [b - C, A], [b, A + C], [b, 1]], [[A, 0.63], [b, 0.63]]], [V(m)]],
    B: [W, [stem, [[0, A], [b - C, A], [b, A + C * 0.8], [b, 0.5 - C * 0.6], [b - C * 0.7, 0.5], [b, 0.5 + C * 0.6], [b, E - C * 0.8], [b - C, E], [0, E]], [[0, 0.5], [b - C * 0.7, 0.5]]], [st]],
    C: [W, [[[b, 0.35], [b, A + C], [b - C, A], [A + C, A], [A, A + C], [A, E - C], [A + C, E], [b - C, E], [b, E - C], [b, 0.65]]], [V(m)]],
    D: [W, [stem, [[0, A], [b - C, A], [b, A + C], [b, E - C], [b - C, E], [0, E]]], [st]],
    E: [W * 0.92, [stem, [[0, A], [W * 0.92, A]], [[0, 0.5], [W * 0.78, 0.5]], [[0, E], [W * 0.92, E]]], [st]],
    F: [W * 0.9, [stem, [[0, A], [W * 0.9, A]], [[0, 0.52], [W * 0.76, 0.52]]], [st]],
    G: [W, [[[b, 0.33], [b, A + C], [b - C, A], [A + C, A], [A, A + C], [A, E - C], [A + C, E], [b - C, E], [b, E - C], [b, 0.55], [m + 0.03, 0.55]]], [V(m - 0.02)]],
    H: [W, [stem, [[b, 0], [b, 1]], [[A, 0.5], [b, 0.5]]], [V(m)]],
    I: [T, [stem], []],
    L: [W * 0.88, [stem, [[0, E], [W * 0.88, E]]], [st]],
    O: [W, [o], [V(m)]], 0: [W, [o], [V(m)]],
    R: [W, [stem, [[0, A], [b - C, A], [b, A + C], [b, 0.6 - C], [b - C * 0.9, 0.6], [0, 0.6]], [[b - C * 1.1, 0.58], [b, 0.6 + C * 0.9], [b, 1]]], [st]],
    T: [W, [[[0, A], [W, A]], [[m, 0], [m, 1]]], [[0, T, W, G]]],
    U: [W, [[[A, 0], [A, E - C], [A + C, E], [b - C, E], [b, E - C], [b, 0]]], [V(m)]],
    1: [T + 0.12, [[[A + 0.12, 0], [A + 0.12, 1]], [[0, 0.2], [A + 0.12, 0.1]]], []],
    2: [W, [[[A, 0.33], [A, A + C], [A + C, A], [b - C, A], [b, A + C], [b, 0.42], [A, 0.8], [A, E], [W, E]]], [V(m)]],
    4: [W, [[[b - 0.06, 0], [b - 0.06, 1]], [[b - 0.06, 0.06], [A * 0.9, 0.58], [A * 0.9, 0.68], [W, 0.68]]], [[b - 0.06 - T / 2 - G, 0, G, 1]]],
    7: [W, [[[0, A], [b, A], [b, A + 0.12], [0.3, 0.62], [0.3, 1]]], [[0.2, 0, G, T + 0.02]]],
    ' ': [0.34, [], []],
  };
})();
const ODST = 0.1;                                                              // odstęp między literami
export const szerSzablonu = (txt) => [...txt].reduce((s, c) => s + SZ[c][0] + ODST, -ODST);
// napis wyśrodkowany w (cx, cy), wysokość liter h, najwyżej max szerokości
export function szablon(x, txt, cx, cy, h, max, col, starta = 0) {
  const w = szerSzablonu(txt), k = Math.min(h, max / w), c = plotno(w * k + 4, k + 4), g = c.getContext('2d'); g.translate(2, 2); g.scale(k, k);
  let px = 0; for (const ch of txt) {
    const [gw, kreski, mostki] = SZ[ch]; g.save(); g.translate(px, 0); g.beginPath(); g.rect(0, 0, gw, 1); g.clip(); g.strokeStyle = col; g.lineWidth = T; g.lineCap = 'butt'; g.lineJoin = 'bevel';
    for (const p of kreski) { g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); }
    for (const [a, b, d, e] of mostki) g.clearRect(a, b, d, e); g.restore(); px += gw + ODST;
  }
  if (starta) { const r = los(txt.length * 977 + 13); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 120 * starta; i++) { g.globalAlpha = 0.3 + r() * 0.7; g.beginPath(); g.ellipse(r() * w, r(), 0.006 + r() * 0.05, 0.004 + r() * 0.012, r() * 0.5, 0, PI * 2); g.fill(); } }
  x.drawImage(c, cx - c.width / 2, cy - c.height / 2);
}

// ---------------- szkielety liter do wrzut i tagów (0..1 × 0..1); 'c' = łuk przez punkty ----------------
const S = {
  A: [[[0.02, 1], [0.44, 0.02], [0.56, 0.02], [0.98, 1]], [[0.24, 0.66], [0.78, 0.66]]],
  D: [[[0.1, 0.02], [0.1, 0.98]], ['c', [0.1, 0.02], [0.72, 0.06], [0.98, 0.5], [0.72, 0.94], [0.1, 0.98]]],
  E: [[[0.92, 0.03], [0.12, 0.03], [0.12, 0.97], [0.94, 0.97]], [[0.12, 0.5], [0.76, 0.5]]],
  F: [[[0.12, 1], [0.12, 0.04], [0.94, 0.04]], [[0.12, 0.5], [0.78, 0.48]]],
  H: [[[0.1, 0], [0.1, 1]], [[0.9, 0], [0.9, 1]], [[0.1, 0.52], [0.9, 0.48]]],
  I: [[[0.5, 0], [0.5, 1]]],
  K: [[[0.1, 0], [0.1, 1]], [[0.92, 0.0], [0.2, 0.52], [0.96, 1]]],
  L: [[[0.12, 0], [0.12, 0.96], [0.9, 0.96]]],
  M: [[[0.02, 1], [0.12, 0.02], [0.5, 0.62], [0.88, 0.02], [0.98, 1]]],
  N: [[[0.08, 1], [0.08, 0.02], [0.92, 0.98], [0.92, 0]]],
  O: [['c', [0.5, 0.0], [0.94, 0.14], [0.98, 0.6], [0.72, 1.0], [0.26, 1.0], [0.02, 0.6], [0.06, 0.14], [0.5, 0.0]]],
  R: [[[0.1, 1], [0.1, 0.03]], ['c', [0.1, 0.03], [0.7, 0.0], [0.95, 0.27], [0.7, 0.54], [0.12, 0.55]], [[0.5, 0.56], [0.96, 1]]],
  S: [['c', [1.02, 0.08], [0.5, -0.06], [0.04, 0.08], [0.1, 0.42], [0.52, 0.5], [0.94, 0.6], [0.94, 0.95], [0.48, 1.06], [-0.04, 0.93]]],
  U: [['c', [0.08, 0], [0.06, 0.62], [0.22, 0.98], [0.72, 1.0], [0.94, 0.66], [0.92, 0]]],
  X: [[[0.04, 0], [0.96, 1]], [[0.94, 0], [0.04, 1]]],
  Z: [[[0.04, 0.04], [0.94, 0.04], [0.06, 0.96], [0.98, 0.96]]],
};
// ścieżka przez przekształcone punkty; łuki jako krzywe przez środki odcinków
function sciezka(g, kreski, f) {
  g.beginPath(); for (const k of kreski) {
    const c = k[0] === 'c', p = (c ? k.slice(1) : k).map(f); g.moveTo(...p[0]);
    if (!c) { for (let i = 1; i < p.length; i++) g.lineTo(...p[i]); continue; }
    for (let i = 0; i + 1 < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[i], d = p[i + 1], e = p[Math.min(p.length - 1, i + 2)]; g.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, ...d); }
  }
}
const maska = (w, h) => { const c = plotno(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#fff'; return g; };
export function gwiazdka(x, a, b, r, col) { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.26 : r, t = (i * PI) / 4 - PI / 2; x[i ? 'lineTo' : 'moveTo'](a + Math.cos(t) * q, b + Math.sin(t) * q); } x.fill(); }

// ---------------- spray: maska → farba na blasze ----------------
const N = 64, SZUM = (() => { const r = los(4711), a = new Float32Array(N * N); for (let i = 0; i < a.length; i++) a[i] = r(); return a; })();
function szum(x, y) { let i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); i &= 63; j &= 63; const k = (i + 1) & 63, l = (j + 1) & 63, a = SZUM[j * N + i], b = SZUM[j * N + k], c = SZUM[l * N + i], d = SZUM[l * N + k]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function rozmyj(a, w, h, r) {                                                 // rozmycie pudełkowe w obu osiach (suma krocząca)
  const t = new Float32Array(a.length), o = new Float32Array(a.length), k = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) { let s = 0; const q = y * w; for (let x = -r; x <= r; x++) s += a[q + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { t[q + x] = s * k; s += a[q + Math.min(w - 1, x + r + 1)] - a[q + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = s * k; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
  return o;
}
const schodek = (a, b, v) => { const t = v <= a ? 0 : v >= b ? 1 : (v - a) / (b - a); return t * t * (3 - 2 * t); };
// o: drzenie (px), miek (px krawędzi), mgla (px zasięgu), gestosc mgły, pasy (gęstość machnięć wypełnienia, 0 = pełne krycie), kat pasów, luki (0..1), alfa, starte (0..1), seed
function spray(x, g, col, o = {}) {
  const c = g.canvas, w = c.width, h = c.height, src = g.getImageData(0, 0, w, h).data, { drzenie = 2.5, miek = 2, mgla = 12, gestosc = 0.5, pasy = 0, kat = 1.1, luki = 0.5, alfa = 0.93, starte = 0.25, seed = 1 } = o, S1 = seed * 7.31, S2 = seed * 3.77;
  const A = new Float32Array(w * h), fr = 1 / 46;
  const gw = (w >> 2) + 1, DX = new Float32Array(gw * ((h >> 2) + 1)), DY = new Float32Array(DX.length);   // drżenie ręki liczone co 4 px – taniej, a różnicy nie widać
  for (let y = 0, i = 0; y <= h >> 2; y++) for (let q = 0; q < gw; q++, i++) { const a = q * 4 * fr, b = y * 4 * fr; DX[i] = (szum(a + S1, b + S2) - 0.5) * 2 * drzenie + (szum(a * 3 + S2, b * 3) - 0.5) * drzenie * 0.7; DY[i] = (szum(a + S2 + 9, b + S1 + 5) - 0.5) * 2 * drzenie; }
  for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const e = (y >> 2) * gw + (q >> 2), i = Math.round(q + DX[e]), j = Math.round(y + DY[e]); if (i >= 0 && j >= 0 && i < w && j < h) A[y * w + q] = src[(j * w + i) * 4 + 3] / 255; }
  const B = rozmyj(A, w, h, Math.max(1, Math.round(miek))), M = rozmyj(rozmyj(A, w, h, mgla), w, h, Math.round(mgla * 0.6)), out = new ImageData(w, h), d = out.data, r = los(seed * 131 + 7), n = parseInt(col.slice(1), 16), R = n >> 16, Gg = (n >> 8) & 255, Bb = n & 255, ck = Math.cos(kat), sk = Math.sin(kat);
  for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) {
    const i = y * w + q, b = B[i], z = r(); let a = b <= 0 ? 0 : schodek(0.3, 0.68, b + (z - 0.5) * 1.5 * b * (1 - b) * 2);
    if (a > 0) {
      if (pasy) {                                                             // szybkie machanie tam i z powrotem: między pasami prześwituje blacha
        const e = q * ck + y * sk, f = -q * sk + y * ck, t = e / pasy + (szum(f / 130 + S1, e / 150) - 0.5) * 1.5 + (szum(e / 34 + S2, 3) - 0.5) * 0.9, p = Math.abs((t - Math.floor(t)) * 2 - 1), dziury = luki * schodek(0.36, 0.78, szum(q / 85 + S2, y / 60 + S1)) * 1.7;
        a *= 1 - schodek(1 - dziury * 0.7, 1.12 - dziury * 0.3, p + (z - 0.5) * 0.4) * 0.82;
      }
      a *= 0.86 + szum(q / 9 + S2, y / 14) * 0.2;                             // nierówne krycie
      const luska = szum(q / 5 + S1, y / 7 + S2) * 0.6 + szum(q / 23, y / 40 + S1) * 0.55; if (starte) a *= 1 - schodek(1.02 - starte * 0.42, 1.08 - starte * 0.36, luska) * 0.95;   // odpryski
    }
    const m = M[i] * (1 - b); let ex = m * 0.2 * gestosc; if (r() < m * 0.2 * gestosc) ex = 0.35 + r() * 0.5;   // mgiełka i kropki
    a = Math.min(1, Math.max(a, ex)) * alfa; if (a <= 0.004) continue;
    const t = 0.93 + szum(q / 30 + S1, y / 26 + S2) * 0.14, k = i * 4; d[k] = Math.min(255, R * t); d[k + 1] = Math.min(255, Gg * t); d[k + 2] = Math.min(255, Bb * t); d[k + 3] = a * 255;
  }
  const t = plotno(w, h); t.getContext('2d').putImageData(out, 0, 0); x.drawImage(t, 0, 0);
}
const zaciek = (g, a, b, l, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(a, b + l); g.stroke(); g.beginPath(); g.ellipse(a, b + l, w * 0.75, w * 1.15, 0, 0, PI * 2); g.fill(); };

// ---------------- wrzuta: { fill, kontur, pasy, luki, cien, blik } ; fill = null → sam kontur ----------------
export function wrzuta(x, w, h, slowo, o = {}) {
  const r = los(o.seed || 7), n = slowo.length, H = h * 0.63, gruby = H * 0.33, zak = 0.8, lw = Math.min((w * 0.86) / (n * zak + 1 - zak), H * 1.05), X0 = w / 2 - (lw * (n * zak + 1 - zak)) / 2, ol = h * 0.017;
  const L = [...slowo].map((ch, i) => {                                      // litery różnej wielkości, każda inaczej przechylona, zachodzą na siebie
    const kat = (i % 2 ? 1 : -1) * (0.05 + r() * 0.1) - 0.02, sk = (i === 0 ? 1.12 : 0.92 + r() * 0.2), cx = X0 + lw * (0.5 + i * zak), cy = h * 0.47 + (i % 2 ? 0.05 : -0.03) * H + (r() - 0.5) * H * 0.07, gr = ch === 'S' ? gruby * 0.8 : gruby * (0.94 + r() * 0.12), iw = lw * 1.02 - gr * 0.8, ih = H * sk - gr, c = Math.cos(kat), s = Math.sin(kat);
    const f = ([a, b]) => { const u = (a - 0.5) * iw * (1 + (b - 0.5) * 0.18) - (b - 0.5) * ih * 0.08, v = (b - 0.5) * ih; return [cx + u * c - v * s, cy + u * s + v * c]; };
    return { cx, cy, gr, dno: cy + (ih + gr) / 2, gora: cy - (ih + gr) / 2, rysuj: (g, e) => { g.lineWidth = gr + e * 2; sciezka(g, S[ch], f); g.stroke(); } };
  });
  const seed = o.seed || 7;
  if (o.cien) { const g = maska(w, h); g.translate(h * 0.03, h * 0.035); for (const l of L) l.rysuj(g, ol * 0.6); spray(x, g, o.cien, { seed: seed + 3, drzenie: 3, alfa: 0.8, mgla: 14, starte: 0.3 }); }
  if (o.fill) { const g = maska(w, h); g.translate(h * 0.006, -h * 0.004); for (const l of L) l.rysuj(g, -ol * 0.1); spray(x, g, o.fill, { seed, drzenie: 4, miek: 4, mgla: 16, gestosc: 0.7, pasy: o.pasy || h * 0.085, luki: o.luki ?? 0.5, kat: o.kat ?? 1.05, alfa: 0.94, starte: o.starte ?? 0.3 }); }
  // kontur: każda następna litera zasłania linie poprzedniej
  const k = maska(w, h); for (const l of L) { k.globalCompositeOperation = 'destination-out'; l.rysuj(k, 0); const p = maska(w, h); l.rysuj(p, ol); p.globalCompositeOperation = 'destination-out'; l.rysuj(p, -ol); k.globalCompositeOperation = 'source-over'; k.drawImage(p.canvas, 0, 0); }
  for (const l of L) for (let i = 0; i < 2; i++) if (r() < 0.62) zaciek(k, l.cx + (r() - 0.5) * lw * 0.62, l.dno - h * 0.02, h * (0.04 + r() * r() * 0.2), h * (0.006 + r() * 0.005));
  spray(x, k, o.kontur || '#17181f', { seed: seed + 1, drzenie: 3.2, miek: 2, mgla: 11, gestosc: 0.8, alfa: 0.96, starte: (o.starte ?? 0.3) * 0.8 });
  if (o.blik) { const b = maska(w, h); for (const l of L) { b.lineWidth = h * 0.02; b.beginPath(); b.arc(l.cx - l.gr * 0.2, l.gora + l.gr * 0.95, l.gr * 0.55, PI * (1.05 + r() * 0.1), PI * (1.4 + r() * 0.12)); b.stroke(); } spray(x, b, o.blik, { seed: seed + 2, mgla: 6, gestosc: 0.5, alfa: 0.9 }); }
}

// ---------------- tag ----------------
export function tag(x, w, h, slowo, col, o = {}) {
  const r = los(o.seed || 3), n = slowo.length, g = maska(w, h), nib = o.marker ? h * 0.034 : 0, kr = 6, H = h * 0.42, lw = (w * 0.68) / n, X0 = w * 0.12, Y0 = h * 0.28; g.lineWidth = o.marker ? h * 0.018 : h * 0.042;
  const pisz = (kreski, f) => { for (let k = -kr; k <= kr; k++) { const q = (k / kr) * nib; sciezka(g, kreski, (p) => { const [a, b] = f(p); return [a + q * 0.8, b - q * 0.55]; }); g.stroke(); if (!nib) break; } };
  [...slowo].forEach((ch, i) => { const sk = i === 0 ? 1.34 : i === n - 1 ? 1.2 : 0.86 + r() * 0.2, dy = (r() - 0.5) * H * 0.2 + (n / 2 - i) * H * 0.07; pisz(S[ch], ([a, b]) => [X0 + i * lw + a * lw * 1.04 + (1 - b) * H * 0.28, Y0 + dy + H * (1 - sk) * 0.6 + b * H * sk]); });
  pisz([['c', [0.9, 0.79], [0.46, 0.8], [0.12, 0.87], [0.34, 0.91], [0.64, 0.86], [0.95, 0.84]]], ([a, b]) => [a * w, b * h]);      // zamaszyste podkreślenie
  if (o.korona) pisz([[[0, 1], [-0.08, 0.1], [0.28, 0.62], [0.5, -0.1], [0.72, 0.62], [1.08, 0.1], [1, 1], [0, 1]]], ([a, b]) => [w * 0.58 + a * w * 0.12 + (1 - b) * 5, h * 0.06 + b * h * 0.1]);
  if (o.strzalka) pisz([[[0.88, 0.76], [0.955, 0.84], [0.87, 0.92]]], ([a, b]) => [a * w, b * h]);
  for (let i = 0; i < 5; i++) if (r() < 0.8) zaciek(g, w * (0.18 + r() * 0.6), h * 0.64, h * (0.05 + r() * r() * 0.3), h * 0.009);
  spray(x, g, col, { seed: o.seed || 3, drzenie: 2, miek: o.marker ? 1 : 2, mgla: o.marker ? 5 : 9, gestosc: o.marker ? 0.25 : 0.9, alfa: 0.94, starte: 0.3 });
}

// ---------------- znaki machnięte sprayem ----------------
export function znak(x, w, h, rodzaj, o = {}) {
  const s = Math.min(w, h), ox = w / 2, oy = h * 0.46, k = s * 0.36, f = ([a, b]) => [ox + a * k, oy + b * k], seed = o.seed || 11, r = los(seed), K = {
    korona: [[[-0.8, 0.62], [-1.02, -0.56], [-0.44, 0.06], [0.02, -0.9], [0.46, 0.04], [1.04, -0.5], [0.84, 0.64], [-0.86, 0.6]], [[-0.72, 0.34], [0.8, 0.36]]],
    piorun: [[[0.32, -1.05], [-0.62, 0.14], [-0.06, 0.12], [-0.36, 1.04], [0.66, -0.24], [0.1, -0.22], [0.34, -1.08]]],
    gwiazda: [[[-0.62, 0.92], [0.02, -1.02], [0.6, 0.94], [-0.98, -0.28], [1.0, -0.32], [-0.68, 0.96]]],
    kotwica: [[[0, -0.55], [0.02, 0.9]], [[-0.46, -0.3], [0.46, -0.34]], ['c', [-0.9, 0.16], [-0.72, 0.64], [0, 0.94], [0.74, 0.62], [0.9, 0.12]], [[-1.06, 0.42], [-0.9, 0.12], [-0.62, 0.36]], [[1.08, 0.38], [0.9, 0.08], [0.62, 0.34]], ['c', [0, -1.04], [0.24, -0.8], [0, -0.56], [-0.24, -0.8], [0.03, -1.05]]] }[rodzaj];
  if (o.fill) { const g = maska(w, h); sciezka(g, [K[0]], f); g.fill(); spray(x, g, o.fill, { seed, drzenie: 5, miek: 5, mgla: 14, pasy: s * 0.1, luki: 0.6, kat: 0.9 }); }
  const g = maska(w, h); g.lineWidth = s * (o.grub || 0.055); sciezka(g, K, f); g.stroke();
  for (const a of [-0.6, 0.1, 0.5]) if (r() < 0.85) zaciek(g, ox + a * k, oy + k * (rodzaj === 'kotwica' ? 0.86 - a * a * 0.6 : 0.62), s * (0.05 + r() * 0.16), s * 0.012);
  spray(x, g, o.kontur || '#17181f', { seed: seed + 1, drzenie: 3, miek: 2, mgla: 10, gestosc: 0.9, starte: 0.25 });
}
// łata po zamalowanym graffiti: prostokąt z wałka z postrzępionymi brzegami
export function zamalowane(x, w, h, col, seed = 5) {
  const r = los(seed), g = maska(w, h), n = 9; g.lineCap = 'butt'; g.lineWidth = (h * 0.84) / n * 1.25; for (let i = 0; i < n; i++) { const y = h * 0.08 + ((i + 0.5) * h * 0.84) / n; g.beginPath(); g.moveTo(w * (0.03 + r() * 0.08), y); g.lineTo(w * (0.97 - r() * 0.09), y + (r() - 0.5) * 6); g.stroke(); }
  spray(x, g, col, { seed, drzenie: 2, miek: 2, mgla: 4, gestosc: 0.15, pasy: h * 0.13, luki: 0.22, kat: PI / 2, alfa: 0.8, starte: 0.35 });
}
// plakat: puszka sprayu (druk, więc równe krawędzie)
export function puszka(x, w, h) {
  const c = '#2b2a38', B = (a, b, d, e, q, col) => { x.fillStyle = col; x.beginPath(); x.roundRect ? x.roundRect(a * w, b * h, d * w, e * h, q) : x.rect(a * w, b * h, d * w, e * h); x.fill(); };
  B(0.3, 0.26, 0.4, 0.68, 8, c); B(0.33, 0.29, 0.34, 0.62, 6, '#2fa6a8'); B(0.33, 0.44, 0.34, 0.3, 0, '#f6ecd4'); B(0.36, 0.16, 0.28, 0.12, 5, c); B(0.43, 0.06, 0.14, 0.11, 3, c); gwiazdka(x, w * 0.5, h * 0.59, w * 0.13, '#e0503c'); x.fillStyle = 'rgba(224,80,60,.75)'; const r = los(77); for (let i = 0; i < 40; i++) { const t = r(); x.beginPath(); x.arc(w * (0.6 + t * 0.34), h * (0.1 + (r() - 0.5) * t * 0.22), w * (0.006 + r() * 0.014), 0, PI * 2); x.fill(); }
}
