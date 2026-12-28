// Lot wyrzuconej broni: sztywna bryła w kształcie broni (obrys z boku × grubość), która koziołkuje, odbija się od brył mapy, ślizga i kładzie
// tak, jak upadnie. Cały lot liczy serwer od razu (mapa stoi w miejscu) i rozsyła jako klatki [ms, x, y, z, qx, qy, qz, qw, (siła uderzenia)],
// więc u wszystkich broń leży tak samo. Układ broni: x = grubość, y = wysokość, z = długość (lufa w stronę −z), środek = środek obrysu modelu.
// Obrysy zmierzone na modelach gry w skali, w jakiej leżą na ziemi (narzędzie: ziarek-qa/ksztalty-broni.js) – po zmianie modelu trzeba zmierzyć od nowa.
export const KSZTALT = {
  ak47: { h: 0.026, o: [[-0.346, 0.066], [-0.055, -0.12], [0.332, -0.024], [0.344, 0.058], [0.14, 0.095], [-0.045, 0.12], [-0.317, 0.12]] },
  m4a1s: { h: 0.021, o: [[-0.389, 0.052], [0.067, -0.125], [0.385, -0.022], [0.392, -0.017], [0.386, 0.082], [0.205, 0.125], [-0.209, 0.12], [-0.389, 0.082]] },
  glock: { h: 0.0145, o: [[-0.085, 0.05], [-0.083, 0.027], [0.034, -0.062], [0.08, -0.062], [0.085, -0.056], [0.079, 0.066], [0.075, 0.075], [-0.078, 0.074]] },
  usps: { h: 0.0145, o: [[-0.177, 0.038], [0.122, -0.064], [0.17, -0.064], [0.181, -0.058], [0.181, 0.062], [0.171, 0.077], [0.005, 0.077], [-0.17, 0.066]] },
};
const G = 18, DT = 1 / 240, KLATKA = 8;              // grawitacja jak w grze; krok fizyki; co 8 kroków klatka dla przeglądarek (30/s)
const PRZEWROT = 220, PRZEWROT_W = 3.5, PRZEWROT_S = 0.8;   // rad/s², rad/s: popychanie na bok broni, która stanęła na sztorc (do tej prędkości obrotu); najwyżej tyle sekund na jeden lot
const ODBICIE = 0.25, TARCIE = 0.8, PROG = 1.1;      // sprężystość i tarcie (metal i drewno o ziemię; było 0,32 i 0,55 – broń toczyła się za daleko); poniżej PROG m/s uderzenie już nie odbija
const NAJDLUZEJ = 7;                                  // s: po tylu lot kończy się tak czy inaczej

const BRYLY = {};
function bryla(id) {
  if (BRYLY[id]) return BRYLY[id];
  const K = KSZTALT[id] || KSZTALT.ak47, o = K.o, pk = [];
  // punkty styku: obrys po obu stronach, zagęszczony co ~9 cm, i kilka punktów na płaskim boku (żeby róg skrzyni nie wchodził w środek broni)
  for (let i = 0; i < o.length; i++) {
    const a = o[i], b = o[(i + 1) % o.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.09));
    for (let k = 0; k < n; k++) { const z = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; pk.push([K.h, y, z], [-K.h, y, z]); }
  }
  const zs = o.map((p) => p[0]), ys = o.map((p) => p[1]), z0 = Math.min(...zs), z1 = Math.max(...zs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (let k = 1; k < 4; k++) { const z = z0 + (z1 - z0) * k / 4; pk.push([K.h, (y0 + y1) / 2 * 0.3, z], [-K.h, (y0 + y1) / 2 * 0.3, z]); }
  const a = Math.max(0.05, K.h * 2), b = y1 - y0, c = z1 - z0;                 // bezwładność prostopadłościanu (masa 1)
  return (BRYLY[id] = { pk, R: Math.hypot(K.h, Math.max(-y0, y1), Math.max(-z0, z1)), dl: (z1 - z0) / 2, h: K.h,
    iI: [12 / (b * b + c * c), 12 / (a * a + c * c), 12 / (a * a + b * b)] });
}
export const polDlugosci = (id) => bryla(id).dl;

// ---- drobna matematyka (tablice zamiast obiektów: bez śmieci w pamięci) ----
const cross = (a, b, o) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; o[0] = x; o[1] = y; o[2] = z; return o; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function macierz(q, m) {                               // kwaternion [x, y, z, w] → macierz obrotu (wierszami)
  const [x, y, z, w] = q, xx = x * x, yy = y * y, zz = z * z, xy = x * y, xz = x * z, yz = y * z, wx = w * x, wy = w * y, wz = w * z;
  m[0] = 1 - 2 * (yy + zz); m[1] = 2 * (xy - wz); m[2] = 2 * (xz + wy);
  m[3] = 2 * (xy + wz); m[4] = 1 - 2 * (xx + zz); m[5] = 2 * (yz - wx);
  m[6] = 2 * (xz - wy); m[7] = 2 * (yz + wx); m[8] = 1 - 2 * (xx + yy);
  return m;
}
export function zKatow(yaw, pitch, roll = 0) {         // obrót broni trzymanej przez gracza: Ry(yaw) · Rx(pitch) · Rz(roll)
  const q = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
  return mnoz(mnoz(q, [Math.sin(pitch / 2), 0, 0, Math.cos(pitch / 2)]), [0, 0, Math.sin(roll / 2), Math.cos(roll / 2)]);
}
function mnoz(a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; }

// bryły mapy w pobliżu (siatka 2 m z mecz.mjs)
function wPoblizu(map, p, r, out) {
  out.length = 0; const { g, C } = map.grid;
  for (let gx = Math.floor((p[0] - r) / C); gx <= Math.floor((p[0] + r) / C); gx++) for (let gz = Math.floor((p[2] - r) / C); gz <= Math.floor((p[2] + r) / C); gz++) {
    const l = g.get(gx * 4096 + gz); if (!l) continue;
    for (const i of l) { const b = map.boxes[i]; if (b.y1 < p[1] - r || b.y0 > p[1] + r || out.includes(b)) continue; out.push(b); }
  }
  return out;
}
const LO = ['x0', 'y0', 'z0'], HI = ['x1', 'y1', 'z1'];
// punkt przesunął się z a do c: czy wszedł w bryłę b? Zwraca głębokość, a w N oś i zwrot ściany, przez którą wszedł.
function wejscie(a, c, b, N) {
  if (c[0] <= b.x0 || c[0] >= b.x1 || c[1] <= b.y0 || c[1] >= b.y1 || c[2] <= b.z0 || c[2] >= b.z1) {
    // koniec ruchu poza bryłą: liczy się tylko przelot przez cienką bryłę
    let t0 = 0, t1 = 1, os = -1, zn = 0;
    for (let k = 0; k < 3; k++) {
      const d = c[k] - a[k], lo = b[LO[k]], hi = b[HI[k]];
      if (Math.abs(d) < 1e-9) { if (a[k] <= lo || a[k] >= hi) return 0; continue; }
      let u = (lo - a[k]) / d, w = (hi - a[k]) / d, z = -1; if (u > w) { const s = u; u = w; w = s; z = 1; }
      if (u > t0) { t0 = u; os = k; zn = z; } if (w < t1) t1 = w; if (t0 > t1) return 0;
    }
    if (os < 0) return 0;
    N[0] = os; N[1] = zn; return Math.max(0, zn > 0 ? b[HI[os]] - c[os] : c[os] - b[LO[os]]);
  }
  let os = -1, zn = 0, naj = Infinity;
  for (let k = 0; k < 3; k++) {                         // ściana, przez którą punkt wszedł (był przed nią krok wcześniej); gdy już siedział w środku – najbliższa
    const lo = b[LO[k]], hi = b[HI[k]];
    if (a[k] <= lo) { const d = c[k] - lo; if (d < naj) { naj = d; os = k; zn = -1; } } else if (a[k] >= hi) { const d = hi - c[k]; if (d < naj) { naj = d; os = k; zn = 1; } }
  }
  if (os < 0) for (let k = 0; k < 3; k++) { const d0 = c[k] - b[LO[k]], d1 = b[HI[k]] - c[k]; if (d0 < naj) { naj = d0; os = k; zn = -1; } if (d1 < naj) { naj = d1; os = k; zn = 1; } }
  N[0] = os; N[1] = zn; return naj;
}

// start: środek broni, prędkość, obrót [x,y,z,w], prędkość kątowa (rad/s, układ świata). Zwraca klatki lotu.
export function lot(map, id, start, v0, q0, w0) {
  const B = bryla(id), np = B.pk.length, p = [...start], v = [...v0], q = [...q0], w = [...w0], m = new Array(9), blisko = [], N = [0, 0];
  const pop = new Float64Array(np * 3), akt = new Float64Array(np * 3), a3 = [0, 0, 0], c3 = [0, 0, 0], t1 = [0, 0, 0], t2 = [0, 0, 0], t3 = [0, 0, 0];
  for (let i = 0; i < np * 3; i++) pop[i] = p[i % 3];   // „poprzednie” położenie punktów = środek: broń wyrzucona tuż przy ścianie odbija się od niej, zamiast w niej utknąć
  const out = [], klatka = (t, sila) => { const k = [Math.round(t * 1000), ...p.map((x) => Math.round(x * 1000) / 1000), ...q.map((x) => Math.round(x * 1e4) / 1e4)]; if (sila) k.push(Math.round(sila * 10) / 10); out.push(k); };
  const iI = (x, o) => {                                // I⁻¹ w układzie świata
    const lx = (m[0] * x[0] + m[3] * x[1] + m[6] * x[2]) * B.iI[0], ly = (m[1] * x[0] + m[4] * x[1] + m[7] * x[2]) * B.iI[1], lz = (m[2] * x[0] + m[5] * x[1] + m[8] * x[2]) * B.iI[2];
    o[0] = m[0] * lx + m[1] * ly + m[2] * lz; o[1] = m[3] * lx + m[4] * ly + m[5] * lz; o[2] = m[6] * lx + m[7] * ly + m[8] * lz; return o;
  };
  const kon = [];                                       // styki: [r(3), n(3), głębokość, cel, jn, t1(3), jt1, t2(3), jt2]
  const granX = map.bx - 0.3, granZ = map.bz - 0.3;
  let spokoj = 0, t = 0, przewrot = 0, cicho = 0; const stP = [...p], stQ = [...q]; klatka(0, 0);
  for (let krok = 1; t < NAJDLUZEJ; krok++) {
    t = krok * DT; v[1] -= G * DT;
    p[0] += v[0] * DT; p[1] += v[1] * DT; p[2] += v[2] * DT;
    const hq = [0.5 * DT * (w[0] * q[3] + w[1] * q[2] - w[2] * q[1]), 0.5 * DT * (w[1] * q[3] + w[2] * q[0] - w[0] * q[2]), 0.5 * DT * (w[2] * q[3] + w[0] * q[1] - w[1] * q[0]), -0.5 * DT * (w[0] * q[0] + w[1] * q[1] + w[2] * q[2])];
    q[0] += hq[0]; q[1] += hq[1]; q[2] += hq[2]; q[3] += hq[3]; const ql = Math.hypot(q[0], q[1], q[2], q[3]); q[0] /= ql; q[1] /= ql; q[2] /= ql; q[3] /= ql;
    macierz(q, m); wPoblizu(map, p, B.R + 0.1, blisko); kon.length = 0;
    for (let i = 0; i < np; i++) {
      const l = B.pk[i], rx = m[0] * l[0] + m[1] * l[1] + m[2] * l[2], ry = m[3] * l[0] + m[4] * l[1] + m[5] * l[2], rz = m[6] * l[0] + m[7] * l[1] + m[8] * l[2];
      c3[0] = akt[i * 3] = p[0] + rx; c3[1] = akt[i * 3 + 1] = p[1] + ry; c3[2] = akt[i * 3 + 2] = p[2] + rz; a3[0] = pop[i * 3]; a3[1] = pop[i * 3 + 1]; a3[2] = pop[i * 3 + 2];
      let gl = 0, os = 1, zn = 1;
      if (c3[1] < 0) gl = -c3[1];                                                                        // podłoga świata (y = 0)
      for (const b of blisko) { const d = wejscie(a3, c3, b, N); if (d > gl) { gl = d; os = N[0]; zn = N[1]; } }
      if (Math.abs(c3[0]) > granX && Math.abs(c3[0]) - granX > gl) { gl = Math.abs(c3[0]) - granX; os = 0; zn = -Math.sign(c3[0]); }   // granica mapy
      if (Math.abs(c3[2]) > granZ && Math.abs(c3[2]) - granZ > gl) { gl = Math.abs(c3[2]) - granZ; os = 2; zn = -Math.sign(c3[2]); }
      if (gl > 0) { const n = [0, 0, 0]; n[os] = zn; const s1 = [0, 0, 0], s2 = [0, 0, 0]; s1[(os + 1) % 3] = 1; s2[(os + 2) % 3] = 1; kon.push({ r: [rx, ry, rz], n, gl, cel: 0, jn: 0, s1, j1: 0, s2, j2: 0 }); }
    }
    let uderzenie = 0;
    if (kon.length) {
      const masa = (k, n) => 1 + dot(n, cross(iI(cross(k.r, n, t1), t2), k.r, t3));
      const pchnij = (k, n, j) => { v[0] += n[0] * j; v[1] += n[1] * j; v[2] += n[2] * j; iI(cross(k.r, n, t1), t2); w[0] += t2[0] * j; w[1] += t2[1] * j; w[2] += t2[2] * j; };
      const wzdluz = (k, n) => { cross(w, k.r, t1); return (v[0] + t1[0]) * n[0] + (v[1] + t1[1]) * n[1] + (v[2] + t1[2]) * n[2]; };
      for (const k of kon) { const un = wzdluz(k, k.n); k.cel = un < -PROG ? -ODBICIE * un : 0; if (-un > uderzenie) uderzenie = -un; k.mn = masa(k, k.n); k.m1 = masa(k, k.s1); k.m2 = masa(k, k.s2); }
      for (let it = 0; it < 8; it++) for (const k of kon) {
        let dj = (k.cel - wzdluz(k, k.n)) / k.mn; const jn = Math.max(0, k.jn + dj); dj = jn - k.jn; k.jn = jn; if (dj) pchnij(k, k.n, dj);
        const lim = TARCIE * k.jn;
        let d1 = -wzdluz(k, k.s1) / k.m1; const j1 = Math.max(-lim, Math.min(lim, k.j1 + d1)); d1 = j1 - k.j1; k.j1 = j1; if (d1) pchnij(k, k.s1, d1);
        let d2 = -wzdluz(k, k.s2) / k.m2; const j2 = Math.max(-lim, Math.min(lim, k.j2 + d2)); d2 = j2 - k.j2; k.j2 = j2; if (d2) pchnij(k, k.s2, d2);
      }
      // wypchnięcie z brył: największa głębokość w każdym z 6 kierunków
      const wyp = [0, 0, 0, 0, 0, 0]; for (const k of kon) { const os = k.n[0] ? 0 : k.n[1] ? 1 : 2, i = os * 2 + (k.n[os] > 0 ? 0 : 1); if (k.gl > wyp[i]) wyp[i] = k.gl; }
      for (let os = 0; os < 3; os++) { const d = (Math.max(0, wyp[os * 2] - 0.001) - Math.max(0, wyp[os * 2 + 1] - 0.001)) * 0.5; if (d) { p[os] += d; for (let i = 0; i < np; i++) akt[i * 3 + os] += d; } }
      const tl = 1 - 2.2 * DT; w[0] *= tl; w[1] *= tl; w[2] *= tl;                                       // toczenie i tarcie wygaszają obrót na ziemi
      // broń, która zwalnia oparta na magazynku albo chwycie, przewraca się na bok (jak w CS: zawsze leży płasko)
      if (Math.abs(m[3]) < 0.88 && przewrot < PRZEWROT_S && Math.hypot(v[0], v[1], v[2]) < 1.4) {
        const z = m[3] < 0 ? -1 : 1, ax = z * -m[6], az = z * m[0], al = Math.hypot(ax, az) || 1;        // oś: (oś grubości) × (pion)
        if ((w[0] * ax + w[2] * az) / al < PRZEWROT_W) { w[0] += ax / al * PRZEWROT * DT; w[2] += az / al * PRZEWROT * DT; } przewrot += DT;
      }
    }
    const pw = 1 - 0.25 * DT; w[0] *= pw; w[1] *= pw; w[2] *= pw;                                        // opór powietrza na obrocie
    pop.set(akt);
    const szyb = Math.hypot(v[0], v[1], v[2]), obr = Math.hypot(w[0], w[1], w[2]);
    spokoj = kon.length && szyb < 0.09 && obr < 0.6 ? spokoj + 1 : 0;
    if (krok % 60 === 0) {                                                                                // pełzanie na krawędzi: przez pół sekundy prawie bez ruchu = leży
      const d = Math.hypot(p[0] - stP[0], p[1] - stP[1], p[2] - stP[2]), qd = Math.abs(q[0] * stQ[0] + q[1] * stQ[1] + q[2] * stQ[2] + q[3] * stQ[3]);
      cicho = kon.length && d < 0.004 && qd > 0.9998 ? cicho + 1 : 0; stP[0] = p[0]; stP[1] = p[1]; stP[2] = p[2]; stQ[0] = q[0]; stQ[1] = q[1]; stQ[2] = q[2]; stQ[3] = q[3];
    }
    const koniec = spokoj > 50 || cicho >= 2 || p[1] < -3;
    if (uderzenie > PROG || krok % KLATKA === 0 || koniec) klatka(t, uderzenie > PROG ? uderzenie : 0);
    if (koniec) break;
  }
  if (out.at(-1)[0] !== Math.round(t * 1000)) klatka(t, 0);
  return out;
}
// broń położona na mapie: upuszczona płasko z kilku centymetrów, zostaje sama ostatnia klatka
export function lezy(map, id, x, y, z, yaw) {
  const B = bryla(id), k = lot(map, id, [x, y + B.h + 0.03, z], [0, 0, 0], zKatow(yaw, 0, Math.PI / 2), [0, 0, 0]).at(-1); k[0] = 0; return [k];
}
// położenie środka w chwili ms od wyrzutu
export function gdzie(k, ms) {
  if (ms >= k[k.length - 1][0]) return k[k.length - 1].slice(1, 4);
  let i = 1; while (k[i][0] < ms) i++;
  const a = k[i - 1], b = k[i], f = (ms - a[0]) / Math.max(1, b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f];
}
