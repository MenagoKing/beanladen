// Krótkie przejście postaci w lobby z miejsca na miejsce (lobby.js): obrót w stronę celu, dwa kroki i ustawienie się przodem do kamery.
// Plan powstaje z góry: gdzie i kiedy staje każda stopa. Stopa na ziemi się nie rusza, a biodra jadą tak, żeby zawsze były nad nogą podporową.
// Wynik dla każdej chwili: gdzie stoi postać (x, z, yaw) i poza dla stoi() w postac.js (ud.krok). Na początku i na końcu poza jest równa zwykłemu staniu.
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const s5 = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); }, kat = (a) => a - TAU * Math.round(a / TAU);

// gładka krzywa przez punkty [czas, wartość]: ciągła prędkość i przyspieszenie, na obu końcach stoi w miejscu
function krzywa(p) {
  const n = p.length, a = [], b = [], c = [], d = [], h = (i) => p[i + 1][0] - p[i][0], r = (i) => (p[i + 1][1] - p[i][1]) / h(i);
  a[0] = 0; b[0] = 1; c[0] = 0; d[0] = 0;
  for (let i = 1; i < n - 1; i++) { a[i] = h(i); b[i] = 2 * (h(i - 1) + h(i)); c[i] = h(i - 1); d[i] = 3 * (h(i) * r(i - 1) + h(i - 1) * r(i)); }
  a[n - 1] = 0; b[n - 1] = 1; c[n - 1] = 0; d[n - 1] = 0;
  for (let i = 1; i < n; i++) { const m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; d[i] -= m * d[i - 1]; }
  const v = []; v[n - 1] = d[n - 1] / b[n - 1]; for (let i = n - 2; i >= 0; i--) v[i] = (d[i] - c[i] * v[i + 1]) / b[i];
  return (t) => { if (t <= p[0][0]) return p[0][1]; if (t >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (t > p[i + 1][0]) i++;
    const H = h(i), u = (t - p[i][0]) / H, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p[i][1] + (u3 - 2 * u2 + u) * H * v[i] + (3 * u2 - 2 * u3) * p[i + 1][1] + (u3 - u2) * H * v[i + 1]; };
}

// od, dokad: {x, z, yaw} (yaw 0 = przodem do +z). stopy: {_r: [x, z, fi], _l: ...} ze stania i skala: ile metrów ma jednostka kości (postac.js, ud.stopy)
// przes: [x, z] postaci w jej grupie (lobby cofa ją tak, żeby kółko było pod stopami)
export function zaplanujSpacer(od, dokad, stopy, skala, przes = [0, 0]) {
  // plan prowadzi ciało, a grupa (kółko) jest z niego wyliczana: inaczej przy obrocie biodra uciekałyby na bok
  const cialo = (m, z = 1) => { const c = Math.cos(m.yaw), n = Math.sin(m.yaw); return { x: m.x + z * (c * przes[0] + n * przes[1]), z: m.z + z * (c * przes[1] - n * przes[0]), yaw: m.yaw }; };
  od = cialo(od); dokad = cialo(dokad);
  const dx = dokad.x - od.x, dz = dokad.z - od.z, D = Math.hypot(dx, dz), ux = dx / D, uz = dz / D, st = Math.min(1, D / 1.05);
  const pr = dx > 0 ? '_l' : '_r', za = dx > 0 ? '_r' : '_l', bok = { _l: 1, _r: -1 };             // pr: noga od strony celu, rusza pierwsza
  const wSwiat = (m, s) => { const [lx, lz, fi] = stopy[s], gx = -lx * skala, gz = -lz * skala, c = Math.cos(m.yaw), n = Math.sin(m.yaw); return { x: m.x + c * gx + n * gz, z: m.z - n * gx + c * gz, yaw: m.yaw + fi }; };
  const A = { _r: wSwiat(od, '_r'), _l: wSwiat(od, '_l') }, Z = { _r: wSwiat(dokad, '_r'), _l: wSwiat(dokad, '_l') };
  const kurs = kat(Math.atan2(ux, uz) - od.yaw), skret = clamp(kurs, -1.2, 1.2) * 0.9;               // ciało nie obraca się całkiem bokiem: krok po skosie, twarzą wciąż trochę do kamery
  const wzdluz = (p) => (p.x - od.x) * ux + (p.z - od.z) * uz;
  // bok: lewa stopa po lewej stronie kierunku marszu
  const naDrodze = (s, l, y) => ({ x: od.x + ux * l + uz * 0.07 * bok[s], z: od.z + uz * l - ux * 0.07 * bok[s], yaw: od.yaw + y });
  const a1 = wzdluz(A[pr]) + 0.31 * D, a2 = 0.80 * D;
  // kroki: stopa, początek i koniec lotu, skąd, dokąd, wysokość, siła wybicia
  const K = [
    { s: pr, t0: 0.26, t1: 0.70, a: A[pr], b: naDrodze(pr, a1, kurs * 0.80 + 0.10 * bok[pr]), h: 0.055, m: 0.75 },
    { s: za, t0: 0.77, t1: 1.25, a: A[za], b: naDrodze(za, a2, kurs * 0.42), h: 0.060, m: 1 },
    { s: pr, t0: 1.32, t1: 1.80, a: null, b: Z[pr], h: 0.050, m: 1 },
    { s: za, t0: 1.90, t1: 2.24, a: null, b: Z[za], h: 0.035, m: 0.45 },
  ];
  K[2].a = K[0].b; K[3].a = K[1].b;
  // pochylenie stopy przez cały krok, jedną gładką krzywą: pięta odrywa się (palce jeszcze na ziemi), lot, lądowanie na pięcie i opadnięcie palców
  for (const k of K) { const a = -0.50 * k.m, b = 0.17 * k.m, L = k.t1 - k.t0; k.pit = krzywa([[k.t0 - 0.26, 0], [k.t0, a], [k.t0 + 0.14 * L, a * 1.12], [k.t0 + 0.62 * L, b * 0.3], [k.t1 - 0.03, b], [k.t1 + 0.13, 0]]); }
  const T = 2.75, l0 = wzdluz(A[za]), l1 = wzdluz(K[0].b), l2 = wzdluz(K[1].b), l3 = wzdluz(Z[pr]);
  const droga = krzywa([[0, 0], [0.26, -0.004 * st], [0.72, lerp(l0, l1, 0.52)], [1.03, lerp(l1, l2, 0.02)], [1.30, lerp(l1, l2, 0.56)], [1.58, lerp(l2, D, 0.15)], [1.86, D - 0.012 * st], [2.12, D + 0.004 * st], [T, D]]);
  const obrot = krzywa([[0, 0], [0.24, 0.10], [0.60, 0.66], [0.98, 1], [1.30, 0.82], [1.62, 0.40], [1.96, 0.08], [2.30, 0], [T, 0]]);
  const patrzy = krzywa([[0, 0], [0.24, 0.42], [0.55, 0.80], [0.95, 0.72], [1.28, 0.36], [1.65, 0.06], [2.0, 0], [T, 0]]);
  const w = pr === '_l' ? 1 : -1;                                                                  // w: 1 = ciężar na prawej nodze
  const ciezar = krzywa([[0, 0.7 * w], [0.30, 0.8 * w], [0.50, 0.7 * w], [0.76, 0], [1.04, -0.65 * w], [1.32, 0], [1.58, 0.6 * w], [1.86, 0], [2.08, -0.5 * w], [2.4, -0.3 * w], [T, -0.3 * w]]);
  const wykrok = krzywa([[0, 0], [0.26, 0.05 * w], [0.72, -0.75 * w], [1.28, 1 * w], [1.82, -0.65 * w], [2.26, 0.12 * w], [T, 0]]);   // 1 = prawa noga z przodu: biodra za nią, barki i ręce odwrotnie
  const rece = krzywa([[0, 0], [0.30, 0.05 * w], [0.74, 0.12 * w], [1.26, 0.85 * w], [1.80, -0.40 * w], [2.28, 0.08 * w], [T, 0]]);          // wymach rąk: pierwszy krok z miejsca prawie bez rąk, inaczej dłoń ląduje przed kroczem
  const sila = (t) => s5(t / 0.5) * (1 - s5((t - 1.75) / (T - 1.75)));

  function stopa(s, t, y) {
    const moje = K.filter((k) => k.s === s); let p = A[s], pit = 0, h = 0, lot = 0;
    for (const k of moje) {
      if (t >= k.t1) p = k.b;
      pit += k.pit(t);
      if (t >= k.t0 && t < k.t1) { const u = (t - k.t0) / (k.t1 - k.t0), e = s5(0.06 + u * 0.94) , e0 = s5(0.06), g = (e - e0) / (1 - e0); lot = 1;
        p = { x: lerp(k.a.x, k.b.x, g), z: lerp(k.a.z, k.b.z, g), yaw: k.a.yaw + kat(k.b.yaw - k.a.yaw) * s5(u * 1.1) }; h = k.h * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 2); }
    }
    return { x: p.x, z: p.z, yaw: p.yaw, pit, h, lot };
  }

  return { T, wChwili(t) {
    const l = droga(t), yaw = od.yaw + skret * obrot(t) + kat(dokad.yaw - od.yaw) * s5((t - 0.3) / 1.9), x = od.x + ux * l, z = od.z + uz * l, c = Math.cos(yaw), n = Math.sin(yaw), wy = {};
    for (const s of ['_r', '_l']) { const f = stopa(s, t), ax = f.x - x, az = f.z - z; wy[s] = { x: -(c * ax - n * az) / skala, z: -(n * ax + c * az) / skala, h: f.h / skala, fi: kat(f.yaw - yaw), pit: f.pit, lot: f.lot }; }
    return { ...cialo({ x, z, yaw }, -1), krok: { k: sila(t), w: ciezar(t), g: wykrok(t), r: rece(t), glowa: skret * (patrzy(t) - obrot(t)), stopy: wy } };
  } };
}
