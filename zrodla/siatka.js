// Siatka dróg po mapie dla bota (bot.js) i celów w arenie treningowej (trening.js): punkty co 0,5 m, do których da się dojść
// ze startu i z których da się wrócić, także na piętrach i schodach. Liczy się sama z brył mapy, więc działa na każdej mapie.
// Moduł nie zna three.js; mapa: {boxes: [{minX, maxX, minZ, maxZ, bottom, top, clip}], spawns: [{x, y, z, yaw}]}.
import { RUCH, siatkaBryl, wolne, podloga } from './ruch.js';

const S = 0.5, SPAD = 1.3, EPS = 1e-3;                      // krok siatki; z takiej wysokości bot zeskakuje
const pamiec = new WeakMap();

export function siatkaMapy(M) {
  const lista = M.boxes, jest = pamiec.get(lista); if (jest) return jest;
  const T = { blisko: siatkaBryl(lista) }, N = [], indeks = new Map(), sasiedzi = [];
  const klucz = (i, j) => (i + 1024) * 2048 + (j + 1024);
  // krok z (x, y, z) w miejsce (x2, z2): nowa wysokość stóp albo null (ściana, za wysoki stopień, za głęboko)
  const krok = (y, x2, z2) => {
    const t = podloga(T, x2, y + RUCH.STOPIEN, z2, RUCH.STOPIEN + SPAD); if (t === null) return null;
    return wolne(T, x2, t + EPS, z2, RUCH.WYS) ? t : null;
  };
  const punkt = (i, j, y) => {
    const k = klucz(i, j), l = indeks.get(k); if (l) for (const n of l) if (Math.abs(N[n].y - y) < 0.3) return n;
    const n = N.length; N.push({ x: i * S, y, z: j * S, i, j }); sasiedzi.push([]); if (l) l.push(n); else indeks.set(k, [n]); return n;
  };
  const starty = [];
  for (const s of M.spawns || []) {
    const i0 = Math.round(s.x / S), j0 = Math.round(s.z / S); let n = -1;
    for (let r = 0; r <= 3 && n < 0; r++) for (let a = -r; a <= r && n < 0; a++) for (let b = -r; b <= r; b++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const y = krok(s.y || 0, (i0 + a) * S, (j0 + b) * S); if (y !== null) { n = punkt(i0 + a, j0 + b, y); break; }
    }
    starty.push(n);
  }
  for (let h = 0; h < N.length; h++) {                       // rozlewanie od startów (N rośnie w trakcie)
    const p = N[h];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue;
      const y1 = krok(p.y, p.x + a * S / 2, p.z + b * S / 2); if (y1 === null) continue;
      const y2 = krok(y1, p.x + a * S, p.z + b * S); if (y2 === null) continue;
      sasiedzi[h].push(punkt(p.i + a, p.j + b, y2));
    }
  }
  // zostają tylko punkty, z których da się wrócić na start (bez studni bez wyjścia)
  const wstecz = N.map(() => []); sasiedzi.forEach((l, a) => l.forEach((b) => wstecz[b].push(a)));
  const dobry = new Uint8Array(N.length), q = []; const s0 = starty.find((n) => n >= 0); if (s0 != null) { dobry[s0] = 1; q.push(s0); }
  while (q.length) for (const a of wstecz[q.pop()]) if (!dobry[a]) { dobry[a] = 1; q.push(a); }
  const nowy = new Int32Array(N.length).fill(-1), P = []; N.forEach((p, n) => { if (dobry[n]) { nowy[n] = P.length; P.push(p); } });
  const A = P.map(() => []); sasiedzi.forEach((l, a) => { if (nowy[a] >= 0) for (const b of l) if (nowy[b] >= 0) A[nowy[a]].push({ j: nowy[b], d: Math.hypot(N[a].x - N[b].x, N[a].z - N[b].z) }); });
  const G = { T, P, A, starty: starty.map((n) => (n >= 0 ? nowy[n] : -1)), komorki: new Map(), promien: promienie(lista.filter((b) => !b.clip)), krok };
  P.forEach((p, n) => { const k = klucz(p.i, p.j), l = G.komorki.get(k); if (l) l.push(n); else G.komorki.set(k, [n]); });
  G.klucz = klucz; pamiec.set(lista, G); return G;
}

// ---------- wzrok i kule: promień w bryły mapy (bez niewidzialnych blokad) ----------
function promienie(lista) {
  const C = 3, kom = new Map(), znak = new Int32Array(lista.length); let nr = 0; const k = (i, j) => (i + 2048) * 4096 + (j + 2048);
  lista.forEach((b, n) => { for (let i = Math.floor(b.minX / C); i <= Math.floor(b.maxX / C); i++) for (let j = Math.floor(b.minZ / C); j <= Math.floor(b.maxZ / C); j++) { const q = kom.get(k(i, j)); if (q) q.push(n); else kom.set(k(i, j), [n]); } });
  // odległość od o w kierunku d (jednostkowy) do pierwszej bryły, najwyżej max
  return (o, d, max) => {
    let i = Math.floor(o.x / C), j = Math.floor(o.z / C), best = d.y < 0 ? Math.min(max, -o.y / d.y) : max; nr++;
    const si = d.x > 0 ? 1 : -1, sj = d.z > 0 ? 1 : -1, tx = Math.abs(d.x) < 1e-9 ? Infinity : C / Math.abs(d.x), tz = Math.abs(d.z) < 1e-9 ? Infinity : C / Math.abs(d.z);
    let nx = tx === Infinity ? Infinity : ((d.x > 0 ? (i + 1) * C - o.x : o.x - i * C)) / Math.abs(d.x), nz = tz === Infinity ? Infinity : ((d.z > 0 ? (j + 1) * C - o.z : o.z - j * C)) / Math.abs(d.z), t = 0;
    for (let n = 0; n < 200 && t <= best; n++) {
      const l = kom.get(k(i, j)); if (l) for (const m of l) {
        if (znak[m] === nr) continue; znak[m] = nr; const b = lista[m]; let t0 = 0, t1 = best;
        for (const [oo, dd, lo, hi] of [[o.x, d.x, b.minX, b.maxX], [o.y, d.y, b.bottom == null ? -1e9 : b.bottom, b.top], [o.z, d.z, b.minZ, b.maxZ]]) {
          if (Math.abs(dd) < 1e-12) { if (oo < lo || oo > hi) t0 = Infinity; continue; }
          let u = (lo - oo) / dd, v = (hi - oo) / dd; if (u > v) [u, v] = [v, u]; if (u > t0) t0 = u; if (v < t1) t1 = v;
        }
        if (t0 <= t1 && t0 < best) best = t0;
      }
      if (nx < nz) { t = nx; nx += tx; i += si; } else { t = nz; nz += tz; j += sj; }
    }
    return best;
  };
}
export function widac(G, a, b) {
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = Math.hypot(x, y, z); if (L < 0.01) return true;
  return G.promien(a, { x: x / L, y: y / L, z: z / L }, L) >= L - 0.05;
}

// ---------- drogi ----------
export function najblizszy(G, p) {
  const i0 = Math.round(p.x / S), j0 = Math.round(p.z / S); let best = -1, bd = Infinity;
  for (let r = 0; r <= 14; r++) {
    if (best >= 0 && r * S > bd) break;
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b += Math.abs(a) === r || r === 0 ? 1 : 2 * r) {
      const l = G.komorki.get(G.klucz(i0 + a, j0 + b)); if (l) for (const n of l) { const q = G.P[n], d = Math.hypot(q.x - p.x, q.z - p.z) + Math.abs(q.y - (p.y || 0)) * 2.5; if (d < bd) { bd = d; best = n; } }
    }
  }
  return best;
}
// najkrótsza droga po punktach (Dijkstra z kopcem); kara(n) = dodatkowy koszt punktu. Bez celu: odległości do wszystkich.
export function droga(G, od, cel, kara) {
  const n = G.P.length, g = new Float64Array(n).fill(Infinity), skad = new Int32Array(n).fill(-1), gotowe = new Uint8Array(n), kd = [], kn = [];
  const zam = (a, b) => { let t = kd[a]; kd[a] = kd[b]; kd[b] = t; t = kn[a]; kn[a] = kn[b]; kn[b] = t; };
  const dodaj = (d, i) => { kd.push(d); kn.push(i); for (let k = kd.length - 1; k > 0;) { const p = (k - 1) >> 1; if (kd[p] <= kd[k]) break; zam(p, k); k = p; } };
  const zdejmij = () => { const top = kn[0], ld = kd.pop(), ln = kn.pop(); if (kd.length) { kd[0] = ld; kn[0] = ln; for (let k = 0; ;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < kd.length && kd[l] < kd[m]) m = l; if (r < kd.length && kd[r] < kd[m]) m = r; if (m === k) break; zam(m, k); k = m; } } return top; };
  if (od < 0) return cel == null ? g : []; g[od] = 0; dodaj(0, od);
  while (kd.length) {
    const c = zdejmij(); if (gotowe[c]) continue; gotowe[c] = 1; if (c === cel) break;
    for (const { j, d } of G.A[c]) { if (gotowe[j]) continue; const w = g[c] + d + (kara ? kara(j) : 0); if (w < g[j]) { g[j] = w; skad[j] = c; dodaj(w, j); } }
  }
  if (cel == null) return g;
  if (cel < 0 || !Number.isFinite(g[cel])) return [];
  const out = []; for (let c = cel; c >= 0 && c !== od; c = skad[c]) out.push(c); return out.reverse();
}
// czy z a do b da się przejść po prostej (także po schodach); schodzenie z wysokości najwyżej jak na siatce
export function prosto(G, a, b) {
  const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(L / 0.25)); let y = a.y;
  for (let i = 1; i <= n; i++) { const t = G.krok(y, a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n); if (t === null) return false; y = t; }
  return Math.abs(y - b.y) < 0.6;
}

// Drogi między startami: kilka różnych przejść przez środek mapy, każda podzielona na etapy (miejsca, w których bot może przystanąć).
export function drogiMapy(G) {
  if (G.drogi) return G.drogi;
  const [a, b] = G.starty; if (!(a >= 0) || !(b >= 0)) return (G.drogi = []);
  const dA = droga(G, a), dB = droga(G, b), prosta = dA[b], srodek = [];
  G.P.forEach((p, n) => { if (Math.abs(dA[n] - dB[n]) < 1.2 && dA[n] + dB[n] < prosta * 1.75) srodek.push(n); });
  const kosz = (n) => dA[n] + dB[n], wyb = []; srodek.sort((x, y) => kosz(x) - kosz(y));
  if (srodek.length) wyb.push(srodek[0]);
  // kolejne przejścia: jak najdalej od już wybranych, ale nie za bardzo na około
  while (wyb.length < 4) {
    let best = -1, bs = 5.5;
    for (const n of srodek) { const p = G.P[n]; let m = Infinity; for (const w of wyb) { const q = G.P[w]; m = Math.min(m, Math.hypot(p.x - q.x, p.z - q.z) + Math.abs(p.y - q.y) * 2); } const s = m - (kosz(n) - prosta) * 0.25; if (s > bs) { bs = s; best = n; } }
    if (best < 0) break; wyb.push(best);
  }
  G.drogi = wyb.map((w) => { const tr = [a, ...droga(G, a, w), ...droga(G, w, b)]; return { srodek: G.P[w], punkty: [0.3, 0.44, 0.58, 0.74, 0.92].map((k) => G.P[tr[Math.round((tr.length - 1) * k)]]) }; });
  G.dA = dA; G.dB = dB; return G.drogi;
}
