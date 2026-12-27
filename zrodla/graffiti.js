// Graffiti i szablonowe napisy „cargo” rysowane w kodzie (canvas 2D) – bez fontów i obrazków z zewnątrz, więc wyglądają wszędzie tak samo.
//  • szablon()  – napis z blaszanego szablonu jak na kontenerach: proste litery ze ściętymi rogami i przerwami na mostki,
//  • wrzuta()   – bąbelkowy „throw-up”: poświata, blok 3D, kontur, wypełnienie, połysk i zacieki,
//  • tag()      – podpis markerem ze ściętą końcówką: pochylone litery, podkreślenie, korona, strzałka,
//  • emblemat() – korona, kotwica, piorun, gwiazda i puszka sprayu w tym samym stylu co wrzuty.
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
const okragle = (g) => { g.lineCap = g.lineJoin = 'round'; };
function mgla(x, cx, cy, rx, ry, col, r, n = 26) {                            // miękki obłok sprayu i kropki dookoła
  x.save(); x.fillStyle = col; for (let i = 0; i < n; i++) { const a = r() * PI * 2, q = 0.55 + r() * 0.45, R = Math.min(rx, ry) * (0.25 + r() * 0.3); const g = x.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); x.save(); x.translate(cx + Math.cos(a) * rx * q * 0.8, cy + Math.sin(a) * ry * q * 0.7); x.fillStyle = g; x.fillRect(-R, -R, R * 2, R * 2); x.restore(); }
  x.restore();
}
function zaciek(x, a, b, l, w, col) { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.lineTo(a, b + l); x.stroke(); x.fillStyle = col; x.beginPath(); x.ellipse(a, b + l, w * 0.72, w * 0.95, 0, 0, PI * 2); x.fill(); }

// wspólne warstwy: maluj(g, grubość dodatkowa) rysuje kształt powiększony o podaną liczbę pikseli z każdej strony
function warstwy(x, w, h, ksztalty, o, r) {
  const { halo = '#ffffff', kontur = '#1d1c2b', blok = '#1d1c2b', fill = ['#ffd23e', '#ff7a3a'], ol = 6, out = 7, gl = [9, 12] } = o;
  okragle(x);
  for (const [dx, dy] of [[0, 0], [gl[0] / 2, gl[1] / 2], gl]) { x.save(); x.translate(dx, dy); x.strokeStyle = x.fillStyle = halo; for (const k of ksztalty) k.maluj(x, ol + out); x.restore(); }
  const n = Math.ceil(Math.max(...gl.map(Math.abs)) / 2); for (let i = n; i >= 0; i--) { x.save(); x.translate((gl[0] * i) / n, (gl[1] * i) / n); x.strokeStyle = x.fillStyle = blok; for (const k of ksztalty) k.maluj(x, ol); x.restore(); }
  for (const k of ksztalty) {
    x.strokeStyle = x.fillStyle = kontur; k.maluj(x, ol);
    const c = plotno(w, h), g = c.getContext('2d'); okragle(g); g.strokeStyle = g.fillStyle = '#fff'; k.maluj(g, 0);
    g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, h * 0.12, 0, h * 0.86); fill.forEach((q, i) => gr.addColorStop(i / Math.max(1, fill.length - 1), q)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (o.wzor) { g.fillStyle = o.wzor; for (let i = 0; i < 26; i++) { const q = r(); g.beginPath(); g.arc(r() * w, h * (0.45 + q * 0.5), (0.012 + q * 0.03) * h, 0, PI * 2); g.fill(); } }
    k.polysk(g); x.drawImage(c, 0, 0);
  }
}
// ---------------- wrzuta ----------------
export function wrzuta(x, w, h, slowo, o = {}) {
  const r = los(o.seed || 7), n = slowo.length, H = h * 0.56, gruby = H * 0.35, lw = Math.min((w * 0.84) / (n * 0.86 + 0.14), H * 1.15), X0 = w / 2 - (lw * (n * 0.86 + 0.14)) / 2, Y0 = h * 0.17, gl = [w * 0.014, h * 0.05];
  if (o.mgla) mgla(x, w / 2, h / 2, w * 0.46, h * 0.44, o.mgla, r);
  const L = [...slowo].map((ch, i) => {
    const kat = (i % 2 ? 1 : -1) * (0.05 + r() * 0.07), sk = 1 + (r() - 0.5) * 0.12, dy = (i % 2 ? 0.05 : -0.03) * H, cx = X0 + lw * (0.5 + i * 0.86), cy = Y0 + H / 2 + dy, iw = lw - gruby * 0.86, ih = H * sk - gruby * 0.7, c = Math.cos(kat), s = Math.sin(kat);
    const f = ([a, b]) => { const u = (a - 0.5) * iw * (1 + (b - 0.5) * 0.12), v = (b - 0.5) * ih; return [cx + u * c - v * s, cy + u * s + v * c]; };
    const gr = ch === 'S' ? gruby * 0.8 : gruby;                               // S cieńsze, żeby nie zlewało się w ósemkę
    return { cx, dno: cy + ih / 2 + gruby / 2, maluj: (g, e) => { g.lineWidth = gr + e * 2; sciezka(g, S[ch], f); g.stroke(); },
      polysk: (g) => { g.save(); g.translate(-gruby * 0.2, -gruby * 0.22); g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = gruby * 0.11; g.setLineDash([gruby * 0.9, gruby * 0.34, gruby * 0.12, gruby * 9]); sciezka(g, S[ch], f); g.stroke(); g.restore(); } };
  });
  warstwy(x, w, h, L, { ...o, gl, ol: h * 0.02, out: h * 0.022 }, r);
  const f1 = (o.fill || ['#ffd23e', '#ff7a3a']).at(-1); for (const l of L) if (r() < 0.75) { const a = l.cx + (r() - 0.5) * lw * 0.5, q = h * (0.05 + r() * 0.11); zaciek(x, a, l.dno - h * 0.04, q, h * 0.026, o.kontur || '#1d1c2b'); zaciek(x, a, l.dno - h * 0.06, q, h * 0.013, f1); }
  gwiazdka(x, w * 0.075, h * 0.24, h * 0.075, o.halo || '#fff'); gwiazdka(x, w * 0.925, h * 0.2, h * 0.05, o.halo || '#fff'); gwiazdka(x, w * 0.9, h * 0.86, h * 0.045, o.halo || '#fff');
}
export function gwiazdka(x, a, b, r, col) { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.26 : r, t = (i * PI) / 4 - PI / 2; x[i ? 'lineTo' : 'moveTo'](a + Math.cos(t) * q, b + Math.sin(t) * q); } x.fill(); }

// ---------------- tag ----------------
export function tag(x, w, h, slowo, col, o = {}) {
  const r = los(o.seed || 3), n = slowo.length, nib = h * 0.045, kr = 9, H = h * 0.43, lw = (w * 0.66) / n, X0 = w * 0.13, Y0 = h * 0.29; x.save(); x.strokeStyle = col; okragle(x); x.lineWidth = h * 0.017;
  const pisz = (kreski, f) => { for (let k = -kr; k <= kr; k++) { const q = (k / kr) * nib; sciezka(x, kreski, (p) => { const [a, b] = f(p); return [a + q * 0.8, b - q * 0.55]; }); x.stroke(); } };
  [...slowo].forEach((ch, i) => { const sk = i === 0 ? 1.28 : i === n - 1 ? 1.14 : 0.92 + r() * 0.14, dy = (r() - 0.5) * H * 0.14 + (n / 2 - i) * H * 0.045; pisz(S[ch], ([a, b]) => [X0 + i * lw + a * lw * 0.96 + (1 - b) * H * 0.26, Y0 + dy + H * (1 - sk) * 0.6 + b * H * sk]); });
  // zamaszyste podkreślenie ze strzałką
  pisz([['c', [0.88, 0.8], [0.5, 0.79], [0.14, 0.86], [0.3, 0.92], [0.6, 0.88], [0.94, 0.87]], [[0.885, 0.81], [0.95, 0.868], [0.88, 0.93]]], ([a, b]) => [a * w, b * h]);
  if (o.korona) pisz([[[0, 1], [-0.06, 0.1], [0.28, 0.62], [0.5, 0], [0.72, 0.62], [1.06, 0.1], [1, 1], [0, 1]]], ([a, b]) => [w * 0.6 + a * w * 0.12 + (1 - b) * 5, h * 0.05 + b * h * 0.1]);
  if (o.gwiazdy) for (const [a, b] of [[0.93, 0.2], [0.97, 0.42]]) gwiazdka(x, a * w, b * h, h * 0.065, col);
  for (let i = 0; i < 4; i++) { const a = w * (0.2 + r() * 0.6); zaciek(x, a, h * 0.62, h * (0.08 + r() * 0.22), h * 0.012, col); }
  x.fillStyle = col; for (let i = 0; i < 46; i++) { x.globalAlpha = 0.25 + r() * 0.5; x.beginPath(); x.arc(w * (0.06 + r() * 0.88), h * (0.1 + r() * 0.8), 0.6 + r() * h * 0.008, 0, PI * 2); x.fill(); } x.restore();
}

// ---------------- emblematy ----------------
const wielokat = (p, ox, oy, k, zaokr) => ({ dno: 0, maluj: (g, e) => { g.beginPath(); p.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](ox + a * k, oy + b * k)); g.closePath(); g.lineWidth = zaokr + e * 2; g.fill(); g.stroke(); } });
export function emblemat(x, w, h, rodzaj, o = {}) {
  const r = los(o.seed || 11), s = Math.min(w, h), ox = w / 2, oy = h * 0.46, k = s * 0.36, gl = [s * 0.03, s * 0.045], kontur = o.kontur || '#1d1c2b', fill = o.fill || ['#ffe25a', '#ff9a2e']; let L;
  if (o.mgla) mgla(x, ox, oy, w * 0.42, h * 0.42, o.mgla, r);
  const kreska = (a, g, lw, col = 'rgba(255,255,255,.92)') => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); a.forEach(([u, v], i) => g[i ? 'lineTo' : 'moveTo'](ox + u * k, oy + v * k)); g.stroke(); };
  if (rodzaj === 'korona') {
    const kr = wielokat([[-0.82, 0.62], [-1.0, -0.5], [-0.46, 0.02], [0, -0.86], [0.46, 0.02], [1.0, -0.5], [0.82, 0.62]], ox, oy, k, s * 0.04), kule = [[-1.0, -0.6], [0, -0.96], [1.0, -0.6]].map(([a, b]) => ({ maluj: (g, e) => { g.beginPath(); g.arc(ox + a * k, oy + b * k, s * 0.045 + e, 0, PI * 2); g.fill(); }, polysk: () => {} }));
    kr.polysk = (g) => { kreska([[-0.74, 0.34], [0.74, 0.34]], g, s * 0.022, kontur); kreska([[-0.82, -0.12], [-0.72, 0.16]], g, s * 0.028); kreska([[-0.08, -0.5], [-0.26, -0.12]], g, s * 0.028); for (const a of [-0.42, 0, 0.42]) { g.fillStyle = a ? '#35c3d6' : '#ff4f7b'; g.beginPath(); g.arc(ox + a * k, oy + 0.1 * k + Math.abs(a) * 0.12 * k, s * 0.034, 0, PI * 2); g.fill(); } };
    L = [kr, ...kule];
  } else if (rodzaj === 'piorun') { const p = wielokat([[0.3, -1.05], [-0.62, 0.14], [-0.08, 0.14], [-0.34, 1.02], [0.64, -0.22], [0.1, -0.22]], ox, oy, k, s * 0.03); p.polysk = (g) => kreska([[0.12, -0.72], [-0.36, -0.08]], g, s * 0.03); L = [p]; }
  else if (rodzaj === 'gwiazda') { const p = wielokat(Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? 0.44 : 1.02, t = (i * PI) / 5 - PI / 2 + 0.12; return [Math.cos(t) * q, Math.sin(t) * q]; }), ox, oy, k, s * 0.05); p.polysk = (g) => { kreska([[0.0, -0.66], [-0.22, -0.28], [-0.52, -0.24]], g, s * 0.03); }; L = [p]; }
  else if (rodzaj === 'kotwica') {
    const lw = s * 0.105, P = [[[0, -0.5], [0, 0.86]], [[-0.44, -0.3], [0.44, -0.3]], ['c', [-0.86, 0.18], [-0.72, 0.62], [0, 0.94], [0.72, 0.62], [0.86, 0.18]], [[-1.02, 0.42], [-0.86, 0.14], [-0.62, 0.36]], [[1.02, 0.42], [0.86, 0.14], [0.62, 0.36]], ['c', [0, -1.0], [0.22, -0.78], [0, -0.56], [-0.22, -0.78], [0, -1.0]]], f = ([a, b]) => [ox + a * k, oy + b * k];
    L = [{ maluj: (g, e) => { g.lineWidth = lw + e * 2; sciezka(g, P, f); g.stroke(); }, polysk: (g) => { g.save(); g.translate(-lw * 0.2, -lw * 0.2); kreska([[0, -0.34], [0, 0.3]], g, lw * 0.18); kreska([[-0.78, 0.44], [-0.5, 0.7]], g, lw * 0.18); g.restore(); } }];
  } else {                                                                     // puszka sprayu
    const p = wielokat([[-0.42, -0.36], [-0.3, -0.52], [0.3, -0.52], [0.42, -0.36], [0.42, 0.98], [-0.42, 0.98]], ox, oy, k, s * 0.05), gora = wielokat([[-0.17, -0.84], [0.17, -0.84], [0.2, -0.58], [-0.2, -0.58]], ox, oy, k, s * 0.03);
    p.polysk = (g) => { g.fillStyle = kontur; g.fillRect(ox - k, oy - 0.2 * k, k * 2, s * 0.02); g.fillRect(ox - k, oy + 0.72 * k, k * 2, s * 0.02); g.fillStyle = '#fff6df'; g.beginPath(); g.arc(ox, oy + 0.26 * k, 0.3 * k, 0, PI * 2); g.fill(); gwiazdka(g, ox, oy + 0.26 * k, 0.28 * k, '#ff4f7b'); kreska([[-0.32, -0.02], [-0.32, 0.56]], g, s * 0.025); }; gora.polysk = () => {};
    mgla(x, ox + k * 0.78, oy - k * 0.78, k * 0.62, k * 0.4, o.chmura || 'rgba(255,79,123,.5)', r, 16); L = [gora, p];
  }
  warstwy(x, w, h, L, { ...o, fill, gl, ol: s * 0.024, out: s * 0.024 }, r);
  if (rodzaj !== 'puszka') for (const a of [-0.5, 0.06, 0.44]) { const b = oy + k * (rodzaj === 'korona' ? 0.7 : rodzaj === 'kotwica' ? 0.84 - Math.abs(a) * 0.4 : 0.5); if (rodzaj === 'piorun' && a !== 0.06) continue; zaciek(x, ox + a * k, b, s * (0.07 + r() * 0.1), s * 0.03, kontur); zaciek(x, ox + a * k, b - s * 0.02, s * (0.05 + r() * 0.06), s * 0.014, fill.at(-1)); }
}
