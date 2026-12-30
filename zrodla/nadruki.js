// Nadruki na blachę i papier rysowane w kodzie (canvas 2D) – bez fontów i obrazków z zewnątrz, więc wyglądają wszędzie tak samo.
//  • szablon()  – napis z blaszanego szablonu jak na kontenerach: proste litery ze ściętymi rogami i przerwami na mostki,
//  • zacieki(), brud(), rdza(), odprysk() – zużycie blachy: smugi od górnej ramy, błoto przy ziemi, plamy rdzy, zdarta farba,
//  • plakat()   – podniszczone plakaty z rysunkami (bez napisów), strzep() – resztki zerwanego papieru.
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

export function gwiazdka(x, a, b, r, col) { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.26 : r, t = (i * PI) / 4 - PI / 2; x[i ? 'lineTo' : 'moveTo'](a + Math.cos(t) * q, b + Math.sin(t) * q); } x.fill(); }

// ---------------- zużycie blachy ----------------
const N = 64, SZUM = (() => { const r = los(4711), a = new Float32Array(N * N); for (let i = 0; i < a.length; i++) a[i] = r(); return a; })();
function szum(x, y) { let i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); i &= 63; j &= 63; const k = (i + 1) & 63, l = (j + 1) & 63, a = SZUM[j * N + i], b = SZUM[j * N + k], c = SZUM[l * N + i], d = SZUM[l * N + k]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const schodek = (a, b, v) => { const t = v <= a ? 0 : v >= b ? 1 : (v - a) / (b - a); return t * t * (3 - 2 * t); };
// maluje piksel po pikselu: f(x, y, ziarno) → [r, g, b, a] (a 0..1)
function piksele(x, w, h, seed, f) {
  const o = new ImageData(w, h), d = o.data, r = los(seed * 131 + 7); for (let y = 0, i = 0; y < h; y++) for (let q = 0; q < w; q++, i += 4) { const c = f(q, y, r()); if (!c || c[3] <= 0.004) continue; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3] * 255; }
  const t = plotno(w, h); t.getContext('2d').putImageData(o, 0, 0); x.drawImage(t, 0, 0);
}
// smugi rdzy i brudu spływające od górnej krawędzi; każda zwęża się i blednie ku dołowi
export function zacieki(x, w, h, seed = 1) {
  const r = los(seed * 7919 + 3), KOL = ['94,52,34', '122,70,42', '64,48,46', '78,58,50', '150,88,50'];
  const g0 = x.createLinearGradient(0, 0, 0, h * 0.45); g0.addColorStop(0, 'rgba(58,42,40,.6)'); g0.addColorStop(0.35, 'rgba(66,48,42,.26)'); g0.addColorStop(1, 'rgba(66,48,42,0)'); x.fillStyle = g0; x.fillRect(0, 0, w, h * 0.45);
  for (let k = 0; k < 9; k++) {                                              // smugi rosną w kępach, między nimi blacha zostaje czysta
    const sr = r() * w, roz = 30 + r() * 90, n = 5 + Math.floor(r() * 8), moc = 0.5 + r() * 0.5;
    for (let i = 0; i < n; i++) {
      const a = sr + (r() + r() - 1) * roz, l = h * (0.22 + r() * r() * 0.77) * (0.7 + moc * 0.3), sz = 2 + r() * r() * 15, c = KOL[Math.floor(r() * KOL.length)], al = (0.28 + r() * 0.42) * moc, g = x.createLinearGradient(0, 0, 0, l); g.addColorStop(0, `rgba(${c},${al})`); g.addColorStop(0.5, `rgba(${c},${al * 0.65})`); g.addColorStop(1, `rgba(${c},0)`);
      x.fillStyle = g; x.beginPath(); x.moveTo(a - sz, 0); x.lineTo(a + sz, 0); x.quadraticCurveTo(a + sz * 0.6, l * 0.4, a + sz * 0.25, l); x.lineTo(a - sz * 0.25, l); x.quadraticCurveTo(a - sz * 0.7, l * 0.5, a - sz, 0); x.fill();
    }
  }
}
// błoto i kurz przy ziemi: nierówna fala, ciemniejsza u dołu, z rozbryzgami
export function brud(x, w, h, seed = 2) {
  const S1 = seed * 5.3; piksele(x, w, h, seed, (q, y, z) => {
    const t = 1 - y / h, fala = 0.34 + szum(q / 74 + S1, 1.5) * 0.42 + szum(q / 19, 7 + S1) * 0.14, a = 1 - schodek(fala - 0.3, fala + 0.06, t + (z - 0.5) * 0.05), plamy = 0.6 + szum(q / 26 + S1, y / 15) * 0.55; let al = a * plamy * (0.3 + (1 - t) * 0.45);
    if (t < fala + 0.32 && szum(q / 3.4 + S1, y / 3.4) > 0.93 - (1 - t) * 0.08) al = Math.max(al, 0.42);                                   // krople błota
    const k = 0.9 + szum(q / 12, y / 12 + S1) * 0.2; return [86 * k, 66 * k, 54 * k, al];
  });
}
// plama rdzy: ciemny środek, pomarańczowa obwódka i łuszcząca się farba, pod spodem kilka zacieków
export function rdza(x, w, h, seed = 3) {
  const r = los(seed * 577 + 1), cx = w / 2, cy = h * 0.36, S1 = seed * 9.7, S2 = seed * 4.1;
  for (let i = 0; i < 9; i++) { const a = cx + (r() - 0.5) * w * 0.5, l = h * (0.25 + r() * 0.36), sz = 2 + r() * 6, g = x.createLinearGradient(0, cy, 0, cy + l); g.addColorStop(0, 'rgba(122,66,36,.6)'); g.addColorStop(1, 'rgba(122,66,36,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(a - sz, cy); x.lineTo(a + sz, cy); x.lineTo(a + sz * 0.3, cy + l); x.lineTo(a - sz * 0.3, cy + l); x.fill(); }
  piksele(x, w, h, seed, (q, y, z) => {
    const d = Math.hypot((q - cx) / (w * 0.46), (y - cy) / (h * 0.34)), f = 1 - d + (szum(q / 34 + S1, y / 26 + S2) - 0.5) * 0.95 + (szum(q / 11 + S2, y / 10 + S1) - 0.5) * 0.4 + (z - 0.5) * 0.05; if (d > 1.25 || f < 0.3) return null;
    if (f < 0.37) return [226, 208, 184, 0.75];                               // podważony brzeg farby
    const k = 0.88 + szum(q / 6 + S1, y / 6) * 0.26; return f < 0.55 ? [184 * k, 98 * k, 46 * k, 0.92] : f < 0.78 ? [142 * k, 72 * k, 40 * k, 0.95] : [92 * k, 50 * k, 38 * k, 0.96];
  });
}
// zdarta farba: poziome rysy od przeładunku, w środku goła blacha
export function odprysk(x, w, h, seed = 4) {
  const r = los(seed * 311 + 5); for (let i = 0; i < 7; i++) {
    const y = h * (0.12 + r() * 0.76), a = w * r() * 0.35, b = w * (0.6 + r() * 0.38), sz = 2 + r() * r() * 13, n = 14, gora = [], dol = []; for (let k = 0; k <= n; k++) { const t = k / n, q = a + (b - a) * t, s = sz * Math.sin(Math.PI * Math.min(1, t * 1.08)) * (0.45 + r() * 0.8); gora.push([q, y + t * 9 - s]); dol.unshift([q, y + t * 9 + s * 0.8]); }
    const rys = (e, col) => { x.fillStyle = col; x.beginPath(); [...gora.map(([p, q]) => [p, q - e]), ...dol.map(([p, q]) => [p, q + e])].forEach(([p, q], k) => x[k ? 'lineTo' : 'moveTo'](p, q)); x.fill(); };
    rys(1.6, 'rgba(236,222,200,.7)'); rys(0, 'rgba(142,142,150,.95)'); x.save(); x.translate(0, sz * 0.25); x.globalAlpha = 0.8; rys(-sz * 0.35, '#8a5638'); x.restore();
  }
}

// ---------------- plakaty ----------------
const RYS = {
  statek(x, w, h) {                                                            // statek o zachodzie słońca
    ['#f6b04e', '#f08a4a', '#e2604c', '#b84a5e'].forEach((c, i) => { x.fillStyle = c; x.fillRect(0, h * 0.17 * i, w, h * 0.18); }); x.fillStyle = '#ffe9b0'; x.beginPath(); x.arc(w * 0.64, h * 0.42, w * 0.2, 0, PI * 2); x.fill();
    x.fillStyle = '#2b3555'; x.beginPath(); x.moveTo(w * 0.08, h * 0.56); x.lineTo(w * 0.92, h * 0.56); x.lineTo(w * 0.8, h * 0.72); x.lineTo(w * 0.18, h * 0.72); x.fill(); [['#e8743a', 0.3], ['#3aa6a8', 0.44], ['#f3e3c0', 0.58]].forEach(([c, a], i) => { x.fillStyle = c; x.fillRect(w * a, h * 0.49, w * 0.13, h * 0.07); if (i < 2) { x.fillStyle = i ? '#e8743a' : '#f3e3c0'; x.fillRect(w * (a + 0.06), h * 0.42, w * 0.13, h * 0.07); } }); x.fillStyle = '#f3e3c0'; x.fillRect(w * 0.14, h * 0.4, w * 0.12, h * 0.16);
    x.fillStyle = '#27506e'; x.fillRect(0, h * 0.68, w, h); x.strokeStyle = '#7cc3c8'; x.lineWidth = 4; for (let k = 0; k < 4; k++) { x.beginPath(); for (let i = 0; i <= 12; i++) x[i ? 'lineTo' : 'moveTo']((i / 12) * w, h * (0.74 + k * 0.065) + (i % 2 ? 5 : -3)); x.stroke(); }
  },
  latarnia(x, w, h) {
    x.fillStyle = '#1f5f73'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,224,140,.85)'; x.beginPath(); x.moveTo(w * 0.52, h * 0.24); x.lineTo(w, h * 0.06); x.lineTo(w, h * 0.38); x.fill(); x.beginPath(); x.moveTo(w * 0.48, h * 0.24); x.lineTo(0, h * 0.14); x.lineTo(0, h * 0.32); x.fill();
    x.fillStyle = '#f4ead2'; x.beginPath(); x.moveTo(w * 0.39, h * 0.3); x.lineTo(w * 0.61, h * 0.3); x.lineTo(w * 0.7, h * 0.84); x.lineTo(w * 0.3, h * 0.84); x.fill(); x.save(); x.clip(); x.fillStyle = '#d8483a'; x.fillRect(0, h * 0.38, w, h * 0.12); x.fillRect(0, h * 0.62, w, h * 0.12); x.restore();
    x.fillStyle = '#23283a'; x.fillRect(w * 0.36, h * 0.28, w * 0.28, h * 0.03); x.fillRect(w * 0.41, h * 0.2, w * 0.18, h * 0.08); x.fillStyle = '#ffe08a'; x.fillRect(w * 0.45, h * 0.21, w * 0.1, h * 0.06); x.fillStyle = '#d8483a'; x.beginPath(); x.moveTo(w * 0.38, h * 0.2); x.lineTo(w * 0.5, h * 0.12); x.lineTo(w * 0.62, h * 0.2); x.fill(); x.fillStyle = '#16384a'; x.beginPath(); x.ellipse(w * 0.5, h * 0.98, w * 0.7, h * 0.17, 0, 0, PI * 2); x.fill();
  },
  zuraw(x, w, h) {
    x.fillStyle = '#efb63c'; x.fillRect(0, 0, w, h); x.fillStyle = '#e39a2c'; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(w * 0.3, h * 0.78); const a = (i / 9) * PI * 2; x.lineTo(w * 0.3 + Math.cos(a) * w * 2, h * 0.78 + Math.sin(a) * w * 2); x.lineTo(w * 0.3 + Math.cos(a + 0.35) * w * 2, h * 0.78 + Math.sin(a + 0.35) * w * 2); x.fill(); }
    x.strokeStyle = '#2b3352'; x.lineWidth = 9; x.beginPath(); x.moveTo(w * 0.3, h * 0.9); x.lineTo(w * 0.3, h * 0.16); x.lineTo(w * 0.92, h * 0.26); x.lineTo(w * 0.12, h * 0.26); x.stroke(); x.lineWidth = 4; x.beginPath(); for (let i = 0; i < 9; i++) x.lineTo(w * (i % 2 ? 0.36 : 0.24), h * (0.9 - i * 0.075)); x.moveTo(w * 0.78, h * 0.26); x.lineTo(w * 0.78, h * 0.46); x.stroke();
    x.fillStyle = '#d8483a'; x.fillRect(w * 0.56, h * 0.46, w * 0.4, h * 0.16); x.fillStyle = '#b23a30'; for (let i = 0; i < 5; i++) x.fillRect(w * (0.59 + i * 0.075), h * 0.48, w * 0.025, h * 0.12); x.fillStyle = '#2b3352'; x.fillRect(0, h * 0.9, w, h * 0.1);
  },
  ryba(x, w, h) {
    x.fillStyle = '#f1e2c2'; x.fillRect(0, 0, w, h); x.fillStyle = '#3c7fb0'; x.beginPath(); x.ellipse(w * 0.45, h * 0.44, w * 0.33, h * 0.15, 0, 0, PI * 2); x.fill(); x.beginPath(); x.moveTo(w * 0.72, h * 0.44); x.lineTo(w * 0.95, h * 0.31); x.lineTo(w * 0.9, h * 0.44); x.lineTo(w * 0.95, h * 0.57); x.fill(); x.beginPath(); x.moveTo(w * 0.34, h * 0.32); x.lineTo(w * 0.52, h * 0.21); x.lineTo(w * 0.6, h * 0.34); x.fill();
    x.strokeStyle = '#f1e2c2'; x.lineWidth = 5; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(w * (0.36 + i * 0.09), h * 0.44, w * 0.09, -1, 1); x.stroke(); } x.fillStyle = '#fff'; x.beginPath(); x.arc(w * 0.23, h * 0.41, 10, 0, PI * 2); x.fill(); x.fillStyle = '#1c2233'; x.beginPath(); x.arc(w * 0.22, h * 0.41, 5, 0, PI * 2); x.fill();
    x.strokeStyle = '#d8583c'; x.lineWidth = 8; for (let k = 0; k < 3; k++) { x.beginPath(); for (let i = 0; i <= 8; i++) x.quadraticCurveTo(w * (i / 8 - 0.06), h * (0.72 + k * 0.075) + (i % 2 ? 14 : -14), (i / 8) * w, h * (0.72 + k * 0.075)); x.stroke(); }
  },
  burger(x, w, h) {
    x.fillStyle = '#c93a2c'; x.fillRect(0, 0, w, h); x.fillStyle = '#dc5a34'; x.beginPath(); x.arc(w / 2, h * 0.47, w * 0.44, 0, PI * 2); x.fill(); const b = (y, hh, c, d = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(w / 2, h * y, w * (0.34 + d), h * hh, 0, 0, PI * 2); x.fill(); };
    b(0.62, 0.075, '#d98a3c'); b(0.565, 0.05, '#6b3322', 0.02); b(0.525, 0.036, '#ffc93c', 0.04); b(0.49, 0.036, '#6dbb45', 0.05); x.fillStyle = '#eaa24a'; x.beginPath(); x.ellipse(w / 2, h * 0.47, w * 0.35, h * 0.18, 0, PI, 0); x.fill(); x.fillStyle = '#fff0cc'; for (const [a, c] of [[0.36, 0.4], [0.5, 0.35], [0.63, 0.4], [0.44, 0.44], [0.57, 0.44]]) { x.beginPath(); x.ellipse(w * a, h * c, 6, 4, 0.4, 0, PI * 2); x.fill(); }
    x.fillStyle = '#ffe9c4'; x.fillRect(w * 0.2, h * 0.79, w * 0.6, 9); x.fillRect(w * 0.3, h * 0.85, w * 0.4, 7);
  },
  pilka(x, w, h) {
    x.fillStyle = '#3a4a86'; x.fillRect(0, 0, w, h); x.fillStyle = '#e0503c'; x.beginPath(); x.moveTo(0, h); x.lineTo(w, h * 0.5); x.lineTo(w, h); x.fill(); x.fillStyle = '#f08a34'; x.beginPath(); x.arc(w * 0.5, h * 0.44, w * 0.33, 0, PI * 2); x.fill(); x.save(); x.clip(); x.strokeStyle = '#3a241c'; x.lineWidth = 6; x.beginPath(); x.moveTo(w * 0.1, h * 0.5); x.lineTo(w * 0.9, h * 0.38); x.moveTo(w * 0.44, 0); x.lineTo(w * 0.56, h); x.stroke(); x.beginPath(); x.arc(w * 0.02, h * 0.36, w * 0.34, 0, PI * 2); x.stroke(); x.beginPath(); x.arc(w * 0.98, h * 0.52, w * 0.34, 0, PI * 2); x.stroke(); x.restore();
    gwiazdka(x, w * 0.2, h * 0.84, 24, '#ffe25a'); gwiazdka(x, w * 0.82, h * 0.13, 20, '#ffe25a');
  },
  mewa(x, w, h) {
    x.fillStyle = '#8fd0cf'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff4dc'; for (const [a, b, q] of [[0.2, 0.2, 26], [0.34, 0.17, 34], [0.5, 0.21, 24], [0.75, 0.62, 28], [0.88, 0.6, 34]]) { x.beginPath(); x.arc(w * a, h * b, q, 0, PI * 2); x.fill(); }
    x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(w * 0.05, h * 0.36); x.quadraticCurveTo(w * 0.34, h * 0.28, w * 0.5, h * 0.5); x.quadraticCurveTo(w * 0.66, h * 0.26, w * 0.96, h * 0.3); x.quadraticCurveTo(w * 0.72, h * 0.42, w * 0.58, h * 0.6); x.quadraticCurveTo(w * 0.5, h * 0.66, w * 0.42, h * 0.58); x.quadraticCurveTo(w * 0.3, h * 0.42, w * 0.05, h * 0.36); x.fill(); x.fillStyle = '#3a4458'; x.beginPath(); x.moveTo(w * 0.05, h * 0.36); x.lineTo(w * 0.22, h * 0.325); x.lineTo(w * 0.2, h * 0.39); x.fill(); x.beginPath(); x.moveTo(w * 0.96, h * 0.3); x.lineTo(w * 0.8, h * 0.305); x.lineTo(w * 0.82, h * 0.37); x.fill();
    x.fillStyle = '#f0a02c'; x.beginPath(); x.moveTo(w * 0.47, h * 0.61); x.lineTo(w * 0.53, h * 0.61); x.lineTo(w * 0.5, h * 0.68); x.fill(); x.fillStyle = '#2b6f86'; x.fillRect(0, h * 0.8, w, h * 0.2); x.fillStyle = '#57a9b4'; x.fillRect(0, h * 0.8, w, h * 0.035);
  },
  kawa(x, w, h) {
    x.fillStyle = '#17646a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e9b45a'; x.beginPath(); x.arc(w / 2, h * 0.46, w * 0.4, 0, PI * 2); x.fill(); x.fillStyle = '#fbf3e0'; x.beginPath(); x.moveTo(w * 0.29, h * 0.36); x.lineTo(w * 0.71, h * 0.36); x.lineTo(w * 0.64, h * 0.72); x.lineTo(w * 0.36, h * 0.72); x.fill(); x.fillStyle = '#8a4a2c'; x.beginPath(); x.moveTo(w * 0.31, h * 0.46); x.lineTo(w * 0.69, h * 0.46); x.lineTo(w * 0.665, h * 0.6); x.lineTo(w * 0.335, h * 0.6); x.fill(); x.fillStyle = '#23283a'; x.fillRect(w * 0.26, h * 0.32, w * 0.48, h * 0.05); x.fillRect(w * 0.32, h * 0.29, w * 0.36, h * 0.04);
    x.strokeStyle = '#fbf3e0'; x.lineWidth = 6; x.lineCap = 'round'; for (const a of [0.4, 0.5, 0.6]) { x.beginPath(); x.moveTo(w * a, h * 0.25); x.quadraticCurveTo(w * (a + 0.06), h * 0.2, w * a, h * 0.15); x.quadraticCurveTo(w * (a - 0.05), h * 0.1, w * a, h * 0.06); x.stroke(); } x.fillStyle = '#fbf3e0'; x.fillRect(w * 0.24, h * 0.83, w * 0.52, 8); x.fillRect(w * 0.34, h * 0.88, w * 0.32, 6);
  },
};
export const PLAKATY = Object.keys(RYS);
// papier z ramką, zagniecenia, naderwane rogi, wyblakły i ubrudzony
export function plakat(x, w, h, co, seed = 1) {
  const r = los(seed * 433 + 9), c = plotno(w, h), g = c.getContext('2d'), m = 5, b = 9; g.fillStyle = '#f3e8d0'; g.fillRect(m, m, w - 2 * m, h - 2 * m); g.save(); g.beginPath(); g.rect(m + b, m + b, w - 2 * (m + b), h - 2 * (m + b)); g.clip(); g.translate(m + b, m + b); RYS[co](g, w - 2 * (m + b), h - 2 * (m + b)); g.restore();
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(214,190,160,.2)'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3; i++) { const a = r() * w, e = r() * h, k = r() * PI, l = w * (0.4 + r() * 0.7), dx = Math.cos(k) * l, dy = Math.sin(k) * l; g.lineWidth = 2.4; g.strokeStyle = 'rgba(255,250,236,.32)'; g.beginPath(); g.moveTo(a - dx, e - dy); g.lineTo(a + dx, e + dy); g.stroke(); g.strokeStyle = 'rgba(50,34,30,.2)'; g.beginPath(); g.moveTo(a - dx + 2, e - dy + 2); g.lineTo(a + dx + 2, e + dy + 2); g.stroke(); }
  const q = g.createLinearGradient(0, h * 0.62, 0, h); q.addColorStop(0, 'rgba(80,58,46,0)'); q.addColorStop(1, 'rgba(80,58,46,.42)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  // naderwane krawędzie i jeden oderwany róg (pod spodem widać białą warstwę papieru)
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; const wyrwa = (a, e, R) => { g.beginPath(); for (let i = 0; i < 9; i++) { const t = (i / 9) * PI * 2, k = R * (0.65 + r() * 0.6); g.lineTo(a + Math.cos(t) * k, e + Math.sin(t) * k); } g.fill(); }; const rog = [[0, 0], [w, 0], [w, h], [0, h]][Math.floor(r() * 4)], R = w * (0.16 + r() * 0.16);
  g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#efe6d6'; wyrwa(rog[0], rog[1], R * 1.35); g.restore(); wyrwa(rog[0], rog[1], R); for (let i = 0; i < 5; i++) { const s = Math.floor(r() * 4), t = r(); wyrwa(s === 0 ? t * w : s === 1 ? w - 2 : s === 2 ? t * w : 2, s === 0 ? 2 : s === 2 ? h - 2 : t * h, 5 + r() * 9); }
  x.drawImage(c, 0, 0);
}
// strzępy po zerwanym plakacie: papier z klejem przy rogach
export function strzep(x, w, h) {
  for (const [a, b, R, c] of [[0.2, 0.2, 0.22, '#e9dcc2'], [0.78, 0.16, 0.18, '#d9c7a6'], [0.24, 0.8, 0.16, '#d06a4a'], [0.74, 0.76, 0.26, '#efe4cc'], [0.5, 0.45, 0.12, '#5c93a6']]) for (const [k, col] of [[1.12, '#cdb893'], [1, c]]) { const rr = los(Math.round(a * 1000 + b * 77)); x.fillStyle = col; x.beginPath(); for (let i = 0; i < 11; i++) { const t = (i / 11) * PI * 2, q = R * w * k * (0.55 + rr() * 0.65); x.lineTo(a * w + Math.cos(t) * q, b * h + Math.sin(t) * q * 0.8); } x.fill(); }
}

// ---------------- beton: pęknięcia i plamy (oglądane z góry) ----------------
const losuj = (s) => { s = s * 7919 + 13; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export function pekniecie(x, w, h, seed) {
  const r = losuj(seed); x.lineCap = x.lineJoin = 'round';
  const idz = (px, py, a, l, gr) => {                                          // cienka, łamana linia z odnogami i jasną krawędzią od strony światła
    const P = [[px, py]], n = Math.ceil(l / 9); for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.95; px += Math.cos(a) * 9; py += Math.sin(a) * 9; if (px < 10 || py < 10 || px > w - 10 || py > h - 10) break; P.push([px, py]); if (gr > 1 && r() < 0.13) idz(px, py, a + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.7), l * (0.2 + r() * 0.3), gr * 0.55); }
    for (const [d, c, k] of [[1.3, 'rgba(226,214,204,.35)', 1], [0, 'rgba(62,54,56,.8)', 1]]) for (let i = 1; i < P.length; i++) { const q = 1 - (i / P.length) * 0.85; x.strokeStyle = c; x.lineWidth = Math.max(0.5, gr * q * k); x.beginPath(); x.moveTo(P[i - 1][0] + d, P[i - 1][1] + d); x.lineTo(P[i][0] + d, P[i][1] + d); x.stroke(); }
  };
  const a = r() * 6.28; idz(w / 2, h / 2, a, w * 0.6, 3); idz(w / 2, h / 2, a + 2.5 + r() * 1.2, w * 0.55, 2.8);
}
// rozlany olej na betonie: płaska kałuża o falistym brzegu i kilka kropel (miękka plama wyglądała jak cień lewitującego przedmiotu)
export function olej(x, w, h, seed) {
  const r = losuj(seed + 60), c = ['52,46,54', '72,62,60', '58,52,56'][(seed - 1) % 3], kleks = (cx, cy, R, al, n = 11) => { const q = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283, d = R * (0.72 + r() * 0.4); return [cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8]; }), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; x.fillStyle = `rgba(${c},${al})`; x.beginPath(); x.moveTo(...m(q[n - 1], q[0])); q.forEach((p, i) => x.quadraticCurveTo(...p, ...m(p, q[(i + 1) % n]))); x.closePath(); x.fill(); };
  kleks(w * 0.47, h * 0.5, w * 0.27, 0.16); kleks(w * 0.45, h * 0.49, w * 0.2, 0.09); for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = w * (0.31 + r() * 0.12); kleks(w * 0.5 + Math.cos(a) * d, h * 0.5 + Math.sin(a) * d * 0.85, w * (0.012 + r() * 0.026), 0.17, 7); }
}
export function plama(x, w, h, seed) {
  const r = losuj(seed + 20), c = ['46,40,46', '70,60,58', '58,52,54'][(seed - 1) % 3]; for (let i = 0; i < 26; i++) {
    const a = r() * 6.28, q = r() ** 1.4 * w * 0.27, R = w * (0.06 + r() * 0.15), px = w / 2 + Math.cos(a) * q, py = h / 2 + Math.sin(a) * q, g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, `rgba(${c},.1)`); g.addColorStop(0.7, `rgba(${c},.06)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(px - R, py - R, R * 2, R * 2);
  }
}
