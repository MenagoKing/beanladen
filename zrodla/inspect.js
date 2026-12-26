// Bean FPS – oglądanie broni (klawisz F) w stylu CS: choreografia z klatek kluczowych + interpolacja Catmull-Rom.
//
// Klatka kluczowa (wszystkie kanały poza t są opcjonalne; brakujący kanał = wartość z poprzedniej klatki, na starcie 0):
//   t    czas [s]
//   p    [x,y,z]  przesunięcie broni w układzie kamery [m] (FPS); w 3. osobie to samo w układzie tułowia (×0.8)
//   r    [rx,ry,rz] obrót broni [rad]: rz = przechył wokół osi lufy (najpierw), potem rx = lufa w górę/dół
//        i ry = skręt lufy w lewo(+)/prawo(−) w układzie kamery
//   piv  0..1 punkt obrotu wzdłuż broni: 0 = nad chwytem, 1 = środek długości broni
//   pvy  0..1 wysokość punktu obrotu: 0 = dłoń na chwycie, 1 = linia lufy (przechył wokół lufy przy prawej dłoni)
//   L    kotwica lewej dłoni (nazwy w ANCHORS; 'grip' = zwykły chwyt, 'rest' = ręka poza kadrem)
//   lo   [x,y,z] przesunięcie celu lewej dłoni w układzie broni [m] (dla 'rest': w układzie kamery)
//   wk   0..1 ile przedramię prawej ręki podąża za skrętem/pochyleniem broni (przechył robi nadgarstek, nie przedramię)
//   rp   [x,y,z] kierunek łokcia prawej ręki (układ kamery); domyślnie z układu broni w FPS
//   lp   [x,y,z] kierunek łokcia lewej ręki (układ kamery); domyślnie z układu broni w FPS
//   lwk  0..1 jak mocno przedramię lewej ręki trzyma naturalny kierunek kotwicy (reszta: kierunek łokcia lp)
//   sl   0..1 zamek / rączka przeładowania (ułamek pełnego cofnięcia)
//   mg   wysunięcie magazynka wzdłuż jego osi [m]
//   sh   [x,y,z] przesunięcie barków (ruch tułowia) w układzie kamery [m]
// Zdarzenia dźwiękowe: events: [{t, s:'cloth'|'grab'|'tap'|'click'|'slide'|'ratchet'}]
// spring: {w, z} – sprężyna (częstość [rad/s], tłumienie) nałożona na p i r: bezwładność, lekkie przeregulowanie
// przy zatrzymaniach i dochodzenie do pozy (jak cięższa broń w dłoniach). Choreografia kończy się po dur + SETTLE.

// Kotwice lewej dłoni w układzie broni: p = punkt na powierzchni, n = normalna na zewnątrz (dłoń leży o promień
// rurki dalej), w = naturalny kierunek przedramienia (od dłoni do łokcia).
export const ANCHORS = {
  ak47: {
    guard:   { p: [0, .041, -.38],    n: [0, -1, 0],   w: [-.45, -.75, .5] },
    guardR:  { p: [0, .0232, -.275],  n: [0, -1, 0],   w: [-.45, -.75, .5] },
    guardL:  { p: [-.021, .055, -.34], n: [-1, -.25, 0], w: [-.8, -.45, .35] },
    magL:    { p: [-.014, -.045, -.152], n: [-1, 0, 0], w: [-.75, -.5, .45] },
    magBase: { p: [0, -.165, -.205],  n: [0, -.8, -.6], w: [-.35, -.9, .25] },
    magF:    { p: [0, -.115, -.222],  n: [0, -.3, -1],  w: [-.4, -.7, .6] },       // przód dolnego łuku magazynka
    guardS:  { p: [-.012, .03, -.33], n: [-.6, -.8, 0], w: [-.6, -.7, .4] },        // spód łoża od lewej
    chandle: { p: [.048, .092, -.075], n: [1, .2, 0],  w: [-.2, -.35, .9] },
  },
  m4a1s: {
    guard:   { p: [0, .054, -.31],    n: [0, -1, 0],   w: [-.45, -.75, .5] },
    guardF:  { p: [0, .054, -.36],    n: [0, -1, 0],   w: [-.45, -.75, .5] },
    guardFF: { p: [0, .054, -.395],   n: [0, -1, 0],   w: [-.45, -.75, .5] },
    guardR:  { p: [0, .054, -.2],     n: [0, -1, 0],   w: [-.45, -.75, .5] },
    guardL:  { p: [-.023, .08, -.3],  n: [-1, 0, 0],   w: [-.8, -.45, .35] },
    supp:    { p: [0, .0565, -.6],    n: [0, -1, 0],   w: [-.35, -.85, .4] },
    suppTop: { p: [0, .099, -.6],     n: [0, 1, 0],    w: [-.6, .35, .7] },
    suppL:   { p: [-.021, .0775, -.6], n: [-1, 0, 0],  w: [-.85, -.35, .4] },
    magL:    { p: [-.014, -.055, -.115], n: [-1, 0, 0], w: [-.75, -.5, .45] },
    magBase: { p: [0, -.158, -.122],  n: [0, -1, -.15], w: [-.35, -.9, .25] },
    chandle: { p: [0, .102, .118],    n: [0, 1, .3],   w: [-.4, .1, .9] },
  },
  glock: {
    slideTop: { p: [0, .057, -.075],  n: [0, 1, 0],    w: [-.75, .25, .6] },
    slideF:   { p: [0, .057, -.102],  n: [0, 1, 0],    w: [-.75, .25, .6] },
    slideL:   { p: [-.013, .042, -.08], n: [-1, 0, 0], w: [-.85, -.1, .5] },
    frameL:   { p: [-.012, .0, -.045], n: [-1, 0, 0],  w: [-.85, -.35, .4] },
    magBase:  { p: [0, -.087, .03],   n: [0, -1, .2],  w: [-.4, -.85, .3] },
  },
  usps: {
    slideTop: { p: [0, .0597, -.07],  n: [0, 1, 0],    w: [-.75, .25, .6] },
    slideF:   { p: [0, .0597, -.1],   n: [0, 1, 0],    w: [-.75, .25, .6] },
    slideL:   { p: [-.0138, .044, -.08], n: [-1, 0, 0], w: [-.85, -.1, .5] },
    frameL:   { p: [-.012, .0, -.045], n: [-1, 0, 0],  w: [-.85, -.35, .4] },
    supp:     { p: [0, .026, -.24],   n: [0, -1, 0],   w: [-.4, -.85, .35] },
    suppL:    { p: [-.0158, .0415, -.24], n: [-1, 0, 0], w: [-.85, -.35, .4] },
    suppTop:  { p: [0, .057, -.24],   n: [0, 1, 0],    w: [-.6, .35, .7] },
    magBase:  { p: [0, -.087, .03],   n: [0, -1, .2],  w: [-.4, -.85, .3] },
  },
};

// ---------------- choreografie ----------------
// Układ i tempo jak w CS:GO: pozy zmierzone na nagraniu z gry (gdzie na ekranie leży wylot, celownik, magazynek i kolba
// w danej chwili) i przeliczone na p i r narzędziem ziarek-qa/ogladanie.js. Czas klatek jest o 0,055 s wcześniejszy
// niż na nagraniu, bo tyle opóźnia sprężyna. Przedramiona same idą za dłońmi (rece-ziarek.js, nat).
// Konwencja r: rx + = lufa w górę, ry + = lufa w lewo, rz + = góra broni w lewo.
export const TIMELINES = {
  // AK-47: obie dłonie cały czas na broni. Lewy bok (lufa w lewo, kolba w prawy dół), przewrót przez górę,
  // lufa od siebie i magazynek w prawo, powrót z lekkim przeregulowaniem.
  ak47: {
    dur: 4.25,
    spring: { w: 26, z: 0.85 },
    keys: [
      { t: 0, p: [0, 0, 0], r: [0, 0, 0], piv: 0.15, L: 'grip' },
      { t: 0.295, p: [-0.041, -0.042, -0.062], r: [0.064, 1.176, 0.065] },
      { t: 0.645, p: [-0.074, 0.028, -0.011], r: [0.143, 1.196, 0.109] },
      { t: 2.145, p: [-0.062, 0.027, -0.015], r: [0.155, 1.194, 0.116] },
      { t: 2.51, p: [-0.045, -0.012, 0.1], r: [0.03, 0.93, 0.62] },
      { t: 2.945, p: [-0.058, 0.01, 0.176], r: [0.127, 0.527, 1.299] },
      { t: 3.245, p: [-0.061, 0.015, 0.192], r: [0.134, 0.548, 1.269] },
      { t: 3.64, p: [-0.012, 0.004, 0.02], r: [0.03, 0.12, 0.12] },
      { t: 3.84, p: [0.002, 0.003, 0], r: [0.012, 0.015, -0.05] },
      { t: 4.25, p: [0, 0, 0], r: [0, 0, 0] },
    ],
    events: [{ t: 0.12, s: 'cloth' }, { t: 2.35, s: 'cloth' }, { t: 2.85, s: 'grab' }, { t: 3.5, s: 'cloth' }, { t: 3.9, s: 'grab' }],
  },
  // M4A1-S: lewa dłoń puszcza i wychodzi z kadru, lewy bok na jednej ręce; przewrót na prawy bok z lewą dłonią
  // pod łożem, lewa puszcza, broń wraca przez uniesienie i lewa obejmuje łoże.
  m4a1s: {
    dur: 4.95,
    spring: { w: 26, z: 0.85 },
    keys: [
      { t: 0, p: [0, 0, 0], r: [0, 0, 0], piv: 0.15, L: 'grip' },
      { t: 0.345, p: [-0.052, 0.056, -0.004], r: [0.181, 0.563, 0.125], L: 'rest' },
      { t: 0.895, p: [-0.092, 0.049, -0.048], r: [0.048, 0.864, -0.126], L: 'rest' },
      { t: 2.795, p: [-0.091, 0.052, -0.049], r: [0.06, 0.892, -0.152], L: 'rest' },
      { t: 3.225, p: [-0.121, 0.035, 0.072], r: [0.147, 0.89, 1.002], L: 'guard' },
      { t: 3.365, p: [-0.128, 0.031, 0.102], r: [0.168, 0.889, 1.283], L: 'guard' },
      { t: 3.645, p: [-0.127, 0.052, 0.114], r: [0.236, 0.761, 1.283], L: 'guard' },
      { t: 3.975, p: [-0.114, 0.116, 0.117], r: [0.417, 0.486, 0.358], L: 'rest' },
      { t: 4.21, p: [-0.045, 0.035, 0.05], r: [0.17, 0.28, 0.1], L: 'rest', lo: [0.08, 0.09, -0.05] },   // dłoń już w drodze do łoża
      { t: 4.49, p: [0.002, -0.004, 0], r: [-0.02, 0.01, -0.03], L: 'grip' },
      { t: 4.95, p: [0, 0, 0], r: [0, 0, 0], L: 'grip' },
    ],
    events: [{ t: 0.12, s: 'cloth' }, { t: 2.95, s: 'cloth' }, { t: 3.25, s: 'grab' }, { t: 3.8, s: 'cloth' }, { t: 4.5, s: 'grab' }],
  },
  // Glock-18: lewa dłoń wychodzi z kadru; lewy bok, zamek w poziom, przewrót dłonią w dół i pistolet lufą w górę
  // prawym bokiem do oczu; powrót i ponowne objęcie chwytu.
  glock: {
    dur: 6.45,
    spring: { w: 26, z: 0.85 },
    keys: [
      { t: 0, p: [0, 0, 0], r: [0, 0, 0], piv: 0.05, pvy: 0.3, L: 'grip' },
      { t: 0.245, p: [0.046, 0.07, 0.039], r: [0.173, 0.796, -0.014], L: 'rest' },
      { t: 0.445, p: [0.071, 0.108, 0.06], r: [0.267, 1.229, -0.022], L: 'rest' },
      { t: 0.795, p: [0.092, 0.109, 0.05], r: [0.395, 1.319, -0.108], L: 'rest' },
      { t: 1.395, p: [0.075, 0.071, 0.047], r: [0.345, 1.273, -0.009], L: 'rest' },
      { t: 3.445, p: [0.078, 0.067, 0.041], r: [0.333, 1.253, 0.024], L: 'rest' },
      { t: 4.045, p: [0.025, 0.105, 0.093], r: [0.075, 1.428, -0.034], L: 'rest' },
      { t: 4.445, p: [-0.025, 0.11, 0.163], r: [0.002, 0.701, 1.117], L: 'rest' },
      { t: 4.845, p: [0.018, 0.131, 0.142], r: [0.595, 0.532, 1.688], L: 'rest' },
      { t: 5.245, p: [0.058, 0.136, 0.153], r: [0.865, 0.554, 1.797], L: 'rest' },
      { t: 5.565, p: [0.068, 0.146, 0.149], r: [0.939, 0.608, 1.831], L: 'rest' },
      { t: 5.79, p: [0.035, 0.07, 0.09], r: [0.55, 0.3, 0.9], L: 'rest' },
      { t: 6.08, p: [0.002, -0.006, 0], r: [-0.02, 0.01, 0.02], L: 'grip' },
      { t: 6.45, p: [0, 0, 0], r: [0, 0, 0], L: 'grip' },
    ],
    events: [{ t: 0.1, s: 'cloth' }, { t: 3.9, s: 'cloth' }, { t: 4.6, s: 'cloth' }, { t: 6.08, s: 'grab' }],
  },
  // USP-S: lewa dłoń wychodzi z kadru; lewy bok wysoko z prawej, tłumik w lewą górę; przewrót dłonią w dół
  // (tłumik do góry, prawy bok), powrót przez widok od tyłu i ponowne objęcie chwytu.
  usps: {
    dur: 6.6,
    spring: { w: 26, z: 0.85 },
    keys: [
      { t: 0, p: [0, 0, 0], r: [0, 0, 0], piv: 0.05, pvy: 0.35, L: 'grip' },
      { t: 0.295, p: [0.083, 0.093, -0.032], r: [0.321, 0.828, -0.182], L: 'rest' },
      { t: 0.695, p: [0.122, 0.141, 0.037], r: [0.468, 1.254, -0.434], L: 'rest' },
      { t: 1.295, p: [0.151, 0.111, -0.005], r: [0.498, 1.167, -0.445], L: 'rest' },
      { t: 3.045, p: [0.151, 0.11, -0.002], r: [0.496, 1.13, -0.477], L: 'rest' },
      { t: 3.895, p: [0.184, 0.13, -0.033], r: [0.357, 1.162, -0.525], L: 'rest' },
      { t: 4.295, p: [0.209, 0.14, -0.05], r: [0.287, 1.265, -0.632], L: 'rest' },
      { t: 4.695, p: [0.099, 0.077, 0.025], r: [0.56, 0.346, 1.704], L: 'rest' },
      { t: 5.095, p: [0.095, 0.066, 0.023], r: [0.896, 0.251, 1.592], L: 'rest' },
      { t: 5.495, p: [0.063, 0.081, 0.095], r: [0.497, -0.163, 0.136], L: 'rest' },
      { t: 5.84, p: [0.04, 0.07, 0.1], r: [0.38, 0.05, 0.05], L: 'rest' },
      { t: 6.19, p: [0.002, -0.006, 0], r: [-0.02, 0.01, 0.02], L: 'grip' },
      { t: 6.6, p: [0, 0, 0], r: [0, 0, 0], L: 'grip' },
    ],
    events: [{ t: 0.1, s: 'cloth' }, { t: 3.6, s: 'cloth' }, { t: 4.5, s: 'cloth' }, { t: 5.4, s: 'cloth' }, { t: 6.18, s: 'grab' }],
  },
};

// ---------------- interpolacja ----------------
const CH_VEC = ['p', 'r', 'sh'], CH_NUM = ['piv', 'pvy', 'sl', 'mg', 'wk', 'lwk'], CH_OPT = ['rp', 'lp'];
const DEF = { p: [0, 0, 0], r: [0, 0, 0], sh: [0, 0, 0], piv: .15, pvy: 1, sl: 0, mg: 0, wk: .45, lwk: .35 };
export const SETTLE = .35;                      // czas dojścia sprężyny po ostatniej klatce
const BAKE_HZ = 240;

// Uzupełnia brakujące kanały (wartość z poprzedniej klatki) – raz na choreografię.
export function prepareTimeline(tl) {
  if (tl._ready) return tl;
  let prev = { ...DEF, L: 'grip', lo: [0, 0, 0], rp: null, lp: null };
  for (const k of tl.keys) {
    for (const c of [...CH_VEC, ...CH_NUM, ...CH_OPT, 'L']) if (k[c] === undefined) k[c] = prev[c];
    if (k.lo === undefined) k.lo = (k.L === prev.L) ? prev.lo : [0, 0, 0];
    prev = k;
  }
  tl.events = (tl.events || []).slice().sort((a, b) => a.t - b.t);
  bake(tl);
  tl._ready = true;
  return tl;
}

// Mikro-dryf (oddech, drżenie rąk) – deterministyczny w czasie, z obwiednią: zero na początku i na końcu.
function drift(tl, t, out) {
  const e = Math.min(1, Math.max(0, t / .5)) * Math.min(1, Math.max(0, (tl.dur - t) / .6)), E = e * e * (3 - 2 * e), P2 = Math.PI * 2;
  out[0] = E * .0016 * Math.sin(P2 * .29 * t + .7);                        // p.y
  out[1] = E * (.006 * Math.sin(P2 * .43 * t + 1.1) + .003 * Math.sin(P2 * .71 * t + .2));   // rx
  out[2] = E * (.007 * Math.sin(P2 * .37 * t + 2.0) + .002 * Math.sin(P2 * .83 * t + 1.3));  // ry
  out[3] = E * (.009 * Math.sin(P2 * .53 * t + .5) + .003 * Math.sin(P2 * .97 * t + 2.4));   // rz
  return out;
}
// Wypiekanie p i r: krzywa z klatek + dryf → sprężyna 2. rzędu (semi-implicit Euler, 240 Hz).
function bake(tl) {
  const sp = tl.spring || { w: 15, z: .8 }, n = Math.ceil((tl.dur + SETTLE) * BAKE_HZ) + 2, dt = 1 / BAKE_HZ;
  const B = { n, p: [0, 1, 2].map(() => new Float32Array(n)), r: [0, 1, 2].map(() => new Float32Array(n)) };
  const x = new Float32Array(6), v = new Float32Array(6), tmp = newInspectState(), dr = [0, 0, 0, 0];
  const w2 = sp.w * sp.w, c = 2 * sp.z * sp.w;
  for (let k = 0; k < n; k++) {
    const t = k * dt; rawEval(tl, Math.min(t, tl.dur), tmp); drift(tl, Math.min(t, tl.dur), dr);
    const tg = [tmp.p[0], tmp.p[1] + dr[0], tmp.p[2], tmp.r[0] + dr[1], tmp.r[1] + dr[2], tmp.r[2] + dr[3]];
    for (let j = 0; j < 6; j++) { v[j] += (w2 * (tg[j] - x[j]) - c * v[j]) * dt; x[j] += v[j] * dt; }
    const f = t > tl.dur + SETTLE - .12 ? Math.max(0, (tl.dur + SETTLE - t) / .12) : 1;    // dokładnie zero na końcu
    for (let j = 0; j < 3; j++) { B.p[j][k] = x[j] * f; B.r[j][k] = x[3 + j] * f; }
  }
  tl._bake = B;
}

// Hermite z tangentami Catmulla-Roma dla nierównych odstępów czasu; końce choreografii z zerową prędkością.
function seg(tl, t) {
  const K = tl.keys, n = K.length;
  if (t <= K[0].t) return { i: 0, u: 0 };
  if (t >= K[n - 1].t) return { i: n - 2, u: 1 };
  let i = 0; while (i < n - 2 && t > K[i + 1].t) i++;
  return { i, u: (t - K[i].t) / Math.max(1e-6, K[i + 1].t - K[i].t) };
}
const TENSION = .85;
function tangent(K, i, get) {
  if (i <= 0 || i >= K.length - 1) return 0;
  const a = get(K[i - 1]), b = get(K[i + 1]), dt = K[i + 1].t - K[i - 1].t;
  return dt > 0 ? (b - a) / dt * TENSION : 0;
}
function herm(K, i, u, get) {
  const k0 = K[i], k1 = K[i + 1], h = k1.t - k0.t;
  const p0 = get(k0), p1 = get(k1), m0 = tangent(K, i, get) * h, m1 = tangent(K, i + 1, get) * h;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1;
}

export function newInspectState() {
  return { p: [0, 0, 0], r: [0, 0, 0], sh: [0, 0, 0], rp: [0, 0, 0], lp: [0, 0, 0], piv: .15, pvy: 1, sl: 0, mg: 0, wk: .45, lwk: .35, i: 0, u: 0 };
}
const _noDefs = { rp: [0, 0, 0], lp: [0, 0, 0] };
function rawEval(tl, t, out, defs = _noDefs) {
  const K = tl.keys, { i, u } = seg(tl, t);
  out.i = i; out.u = u;
  for (const c of CH_VEC) for (let j = 0; j < 3; j++) out[c][j] = herm(K, i, u, k => k[c][j]);
  for (const c of CH_NUM) out[c] = herm(K, i, u, k => k[c]);
  for (const c of CH_OPT) for (let j = 0; j < 3; j++) out[c][j] = herm(K, i, u, k => (k[c] || defs[c])[j]);
  return out;
}

// Kanały liczbowe w chwili t → out. defs = {rp:[..], lp:[..]}: kierunki łokci, gdy klatka ich nie podaje.
export function evalInspect(tl, t, out, defs) {
  rawEval(tl, Math.min(t, tl.dur), out, defs);
  const B = tl._bake;
  if (B) {                                         // p i r z wypieczonej sprężyny
    const f = Math.min(B.n - 1.001, Math.max(0, t * BAKE_HZ)), k = Math.floor(f), a = f - k;
    for (let j = 0; j < 3; j++) { out.p[j] = B.p[j][k] * (1 - a) + B.p[j][k + 1] * a; out.r[j] = B.r[j][k] * (1 - a) + B.r[j][k + 1] * a; }
  }
  out.sl = Math.min(1, Math.max(0, out.sl)); out.mg = Math.max(0, out.mg);
  out.wk = Math.min(1, Math.max(0, out.wk)); out.lwk = Math.min(1, Math.max(0, out.lwk));
  return out;
}

// Cel lewej dłoni i kierunek przedramienia (układ broni). resolve(key, i) zwraca {p:[...], n:[...], w:[...]}
// dla kotwicy klatki (już w układzie broni, z przesunięciem lo). Między różnymi kotwicami dłoń leci łukiem
// odsuniętym od broni (wzdłuż średniej normalnej), żeby nie przechodziła przez nią.
const _r = [null, null, null, null];
export function evalLeft(tl, t, resolve, outP, outW) {
  const K = tl.keys, { i, u } = seg(tl, t);
  const ia = Math.max(0, i - 1), ib = Math.min(K.length - 1, i + 2);
  const A = resolve(K[i], i), B = resolve(K[i + 1], i + 1);
  const Am = resolve(K[ia], ia), Bp = resolve(K[ib], ib);
  // Hermite po pozycjach rozwiązanych kotwic (tangenty z sąsiednich klatek)
  const h = K[i + 1].t - K[i].t;
  // dłoń, która przed klatką albo po niej leży na tej samej kotwicy, dochodzi do niej i rusza z niej z zerową prędkością –
  // inaczej tangens z dalekiej sąsiedniej kotwicy przeciągał ją kilka centymetrów po broni i dopiero cofał (np. po złapaniu łoża na końcu)
  const stoi = (x, y) => K[x].L === K[y].L && K[x].lo[0] === K[y].lo[0] && K[x].lo[1] === K[y].lo[1] && K[x].lo[2] === K[y].lo[2];
  const tan = (P, N, tP, tN, cur) => (cur <= 0 || cur >= K.length - 1 || stoi(cur - 1, cur) || stoi(cur, cur + 1)) ? 0 : (N - P) / Math.max(1e-6, tN - tP) * TENSION * h;
  const u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  for (let j = 0; j < 3; j++) {
    const m0 = tan(Am.p[j], B.p[j], K[ia].t, K[i + 1].t, i), m1 = tan(A.p[j], Bp.p[j], K[i].t, K[ib].t, i + 1);
    outP[j] = h00 * A.p[j] + h10 * m0 + h01 * B.p[j] + h11 * m1;
  }
  if (K[i].L !== K[i + 1].L) {                         // łuk przy zmianie chwytu
    const dx = B.p[0] - A.p[0], dy = B.p[1] - A.p[1], dz = B.p[2] - A.p[2], d = Math.hypot(dx, dy, dz);
    let nx = A.n[0] + B.n[0], ny = A.n[1] + B.n[1], nz = A.n[2] + B.n[2]; const nl = Math.hypot(nx, ny, nz) || 1;
    const bulge = Math.sin(Math.PI * u) * Math.min(.06, d * .45) / nl;
    outP[0] += nx * bulge; outP[1] += ny * bulge; outP[2] += nz * bulge;
  }
  const e = u * u * (3 - 2 * u);
  for (let j = 0; j < 3; j++) outW[j] = A.w[j] + (B.w[j] - A.w[j]) * e;
  const wl = Math.hypot(outW[0], outW[1], outW[2]) || 1; outW[0] /= wl; outW[1] /= wl; outW[2] /= wl;
  return { i, u, la: K[i].L, lb: K[i + 1].L };
}

export function inspectEvents(tl) { return tl.events || []; }
