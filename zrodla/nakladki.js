// Naprawa nakładających się powierzchni (z-fighting) na mapach budowanych w kodzie.
//
// Problem: dwie powierzchnie leżą w tej samej płaszczyźnie albo prawie w niej (błoto na terenie, panel na ścianie,
// blacha na dachu, pasy na posadzce, zdublowane ściany). Karta graficzna nie umie rozstrzygnąć, która jest bliżej,
// więc przy ruchu kamery piksele migoczą i obie przenikają się w paski.
//
// Rozwiązanie (tylko grafika – kolizje, trafienia na serwerze i dane map się nie zmieniają):
//  1. zbieramy trójkąty nieprzezroczystych siatek w układzie świata,
//  2. szukamy par zwróconych w tę samą stronę, równoległych, oddalonych o mniej niż `gap`, które się na siebie nakładają,
//     oraz par we wspólnej płaszczyźnie zwróconych przeciwnie, gdy obie widać z tej samej strony (materiał dwustronny: płótno, daszek,
//     blat bez spodu), i szkła albo wody leżących równo z nieprzezroczystą ścianą (wygrywa ściana, tafla się w niej chowa); dla każdej ustalamy,
//     z której strony ją widać,
//  3. w każdej parze wybieramy powierzchnię wierzchnią (ta bardziej z przodu; przy idealnie wspólnej płaszczyźnie – mniejsza,
//     bo to zwykle naklejka/pas/łata), a idealne duplikaty usuwamy,
//  4. wierzchnie trójkąty przenosimy do osobnej siatki z tym samym materiałem i przesunięciem głębi (polygonOffset),
//     więc zawsze wygrywają – z bliska i z daleka – bez przesuwania geometrii i bez szczelin.
// Liczy się w tle (z przerwami na klatki), raz po zbudowaniu mapy.

const EPS_COPLANAR = 0.0003;   // poniżej tego odstępu płaszczyzny traktujemy jako wspólne
const EPS_PRZECIWNE = 0.001;   // to samo dla powierzchni zwróconych przeciwnie i dla szkła (większy odstęp głębia rozróżnia sama)
// ?nakladki=0 w adresie wyłącza naprawę (porównanie przed/po)
export const NAKLADKI = !/[?&]nakladki=0\b/.test(globalThis.location?.search || '');

// ---------- kroki 2–3 jako samodzielna funkcja: bez odwołań do reszty modułu, więc może działać w Web Workerze ----------
// (tablice N, D, P, A są liczbami podwójnej precyzji – w Workerze jako Float64Array – więc wynik jest identyczny jak w wątku głównym)
async function solve(N, D, P, A, FIX, SD, KO, GR, n, gap, minA, maxLevel, EPS, EPS2, pause) {
  // ---------- 2. kubełki płaszczyzn i przegląd przedziałami ----------
  const S = new Int8Array(n), CN = new Float32Array(n * 3), CD = new Float64Array(n), B = new Map(), q = (x) => Math.round(x * 40);
  for (let i = 0; i < n; i++) {
    let x = N[i * 3], y = N[i * 3 + 1], z = N[i * 3 + 2], d = D[i], s = 1;
    if (x < -1e-6 || (Math.abs(x) <= 1e-6 && (y < -1e-6 || (Math.abs(y) <= 1e-6 && z < 0)))) { x = -x; y = -y; z = -z; d = -d; s = -1; }
    S[i] = s; CN[i * 3] = x; CN[i * 3 + 1] = y; CN[i * 3 + 2] = z; CD[i] = d;
    const nk = ((q(x) + 40) * 81 + q(y) + 40) * 81 + q(z) + 40, dk = Math.floor(d / 0.05);   // kierunek normalnej jako liczba (szybciej niż napis)
    let m = B.get(nk); if (!m) B.set(nk, (m = new Map())); let l = m.get(dk); if (!l) m.set(dk, (l = [])); l.push(i);
  }
  const PP = new Float64Array(n * 6), BB = new Float64Array(n * 4);
  const polyArea = (poly) => { let s = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; s += a[0] * b[1] - a[1] * b[0]; } return Math.abs(s) / 2; };
  const overlap = (i, j) => {          // pole części wspólnej dwóch trójkątów w płaszczyźnie (obcinanie Sutherland–Hodgman)
    let out = [[PP[i * 6], PP[i * 6 + 1]], [PP[i * 6 + 2], PP[i * 6 + 3]], [PP[i * 6 + 4], PP[i * 6 + 5]]];
    const c = [[PP[j * 6], PP[j * 6 + 1]], [PP[j * 6 + 2], PP[j * 6 + 3]], [PP[j * 6 + 4], PP[j * 6 + 5]]];
    const cw = ((c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[1][1] - c[0][1]) * (c[2][0] - c[0][0])) < 0;
    for (let e = 0; e < 3 && out.length; e++) {
      const ea = c[e], eb = c[(e + 1) % 3], inp = out; out = [];
      const side = (p) => { const v = (eb[0] - ea[0]) * (p[1] - ea[1]) - (eb[1] - ea[1]) * (p[0] - ea[0]); return cw ? -v : v; };
      for (let k = 0; k < inp.length; k++) {
        const pc = inp[k], pp = inp[(k + inp.length - 1) % inp.length], sc = side(pc), sp = side(pp);
        if (sc >= 0) { if (sp < 0) { const t = sp / (sp - sc); out.push([pp[0] + (pc[0] - pp[0]) * t, pp[1] + (pc[1] - pp[1]) * t]); } out.push(pc); }
        else if (sp >= 0) { const t = sp / (sp - sc); out.push([pp[0] + (pc[0] - pp[0]) * t, pp[1] + (pc[1] - pp[1]) * t]); }
      }
    }
    return out.length > 2 ? polyArea(out) : 0;
  };
  // Zamknięta bryła (każda krawędź ma parę biegnącą w drugą stronę) jest widoczna tylko z zewnątrz, choćby materiał był dwustronny – styki brył nie są więc konfliktem.
  // Liczone dopiero, gdy trafi się para zwrócona przeciwnie. W = strony, z których trójkąt widać: 1 = od frontu, 2 = od tyłu, 3 = obie.
  let W = null; const CA = new Float64Array(n);                          // CA: pole całej bryły, do której należy trójkąt
  const strony = () => {
    W = Uint8Array.from(SD); const V = new Map(), id = new Int32Array(n * 3), E = new Map(), KT = [], KS = [], up = new Int32Array(n), f = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let i = 0; i < n; i++) up[i] = i;
    for (let k = 0; k < n * 3; k++) { const h = ((Math.round(P[k * 3] * 5000) + 1048576) * 2097152 + Math.round(P[k * 3 + 2] * 5000) + 1048576) + (Math.round(P[k * 3 + 1] * 5000) & 0xffff) / 65536 * 0.9; let v = V.get(h); if (v === undefined) V.set(h, (v = V.size)); id[k] = v; }
    for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) { const a = id[i * 3 + e], b = id[i * 3 + (e + 1) % 3]; if (a === b) continue; const h = (a < b ? a * 67108864 + b : b * 67108864 + a), z = a < b ? 1 : -1; let o = E.get(h); if (o === undefined) { E.set(h, (o = KT.length)); KT.push(i); KS.push(z); } else { up[f(i)] = f(KT[o]); KS[o] += z; } }
    const otw = new Uint8Array(n), vol = new Float64Array(n); for (let e = 0; e < KT.length; e++) if (KS[e]) otw[f(KT[e])] = 1;
    for (let i = 0; i < n; i++) { const r = f(i), o = i * 9; CA[r] += A[i]; vol[r] += P[o] * (P[o + 4] * P[o + 8] - P[o + 5] * P[o + 7]) + P[o + 1] * (P[o + 5] * P[o + 6] - P[o + 3] * P[o + 8]) + P[o + 2] * (P[o + 3] * P[o + 7] - P[o + 4] * P[o + 6]); }
    for (let i = 0; i < n; i++) { const r = f(i); if (r !== i) CA[i] = CA[r]; if (SD[i] === 3 && FIX[i] !== 2 && !otw[r]) W[i] = vol[r] >= 0 ? 1 : 2; }
  };
  const drugie = (w) => ((w & 1) << 1) | (w >> 1), tenSamKolor = (i, j) => GR[i] === GR[j] && Math.abs((KO[i] >> 16) - (KO[j] >> 16)) < 13 && Math.abs(((KO[i] >> 8) & 255) - ((KO[j] >> 8) & 255)) < 13 && Math.abs((KO[i] & 255) - (KO[j] & 255)) < 13;
  const edges = [], kand = [], removed = new Uint8Array(n);
  let steps = 0, pairs = 0;
  for (const [nk, m] of B) {
    const x = (Math.floor(nk / 6561) - 40) / 40, y = (Math.floor(nk / 81) % 81 - 40) / 40, z = (nk % 81 - 40) / 40, nl = Math.hypot(x, y, z) || 1, nn = [x / nl, y / nl, z / nl];
    const u = Math.abs(nn[0]) < 0.9 ? [0, nn[2], -nn[1]] : [-nn[2], 0, nn[0]], ul = Math.hypot(...u); u[0] /= ul; u[1] /= ul; u[2] /= ul;
    const w = [nn[1] * u[2] - nn[2] * u[1], nn[2] * u[0] - nn[0] * u[2], nn[0] * u[1] - nn[1] * u[0]];
    const project = (i) => {
      for (let j = 0; j < 3; j++) {
        const px = P[i * 9 + j * 3], py = P[i * 9 + j * 3 + 1], pz = P[i * 9 + j * 3 + 2];
        PP[i * 6 + j * 2] = px * u[0] + py * u[1] + pz * u[2]; PP[i * 6 + j * 2 + 1] = px * w[0] + py * w[1] + pz * w[2];
      }
      BB[i * 4] = Math.min(PP[i * 6], PP[i * 6 + 2], PP[i * 6 + 4]); BB[i * 4 + 1] = Math.max(PP[i * 6], PP[i * 6 + 2], PP[i * 6 + 4]);
      BB[i * 4 + 2] = Math.min(PP[i * 6 + 1], PP[i * 6 + 3], PP[i * 6 + 5]); BB[i * 4 + 3] = Math.max(PP[i * 6 + 1], PP[i * 6 + 3], PP[i * 6 + 5]);
    };
    for (const [dk, l] of m) {
      const all = l.concat(m.get(dk + 1) || []), na = all.length, nl0 = l.length; for (const i of all) project(i);
      // prostokąty w układzie płaszczyzny w tablicach lokalnych (indeks w all), bez podwójnego odwołania all[k] -> BB
      const X0 = new Float64Array(na), X1 = new Float64Array(na), Y0 = new Float64Array(na), Y1 = new Float64Array(na);
      for (let k = 0; k < na; k++) { const b = all[k] * 4; X0[k] = BB[b]; X1[k] = BB[b + 1]; Y0[k] = BB[b + 2]; Y1[k] = BB[b + 3]; }
      const order = all.map((_, k) => k).sort((a, b) => X0[a] - X0[b]);
      const active = [];
      for (const ka of order) {
        const i = all[ka], xa = X0[ka], ya0 = Y0[ka], ya1 = Y1[ka], nextA = ka >= nl0, si = S[i];
        // jedno przejście po aktywnych: wygasłe (koniec w X przed początkiem i) wypadają, kolejność pozostałych bez zmian
        // (te same pary w tej samej kolejności co dawniej, tylko bez splice w pętli)
        let w = 0;
        for (let r = 0; r < active.length; r++) {
          const kb = active[r]; if (X1[kb] < xa) continue;
          active[w++] = kb;
          if (nextA && kb >= nl0) continue;                              // ta para zostanie sprawdzona w następnym kubełku
          const j = all[kb];
          if (Y0[kb] > ya1 || Y1[kb] < ya0) continue;
          const dd = (CD[i] - CD[j]) * S[i];                             // > 0: i leży przed j (patrząc od strony frontu)
          if (Math.abs(dd) > gap) continue;
          const szklo = FIX[i] === 2 ? (FIX[j] === 2 ? 3 : 1) : FIX[j] === 2 ? 2 : 0;   // FIX 2 = przezroczysty: sam zostaje na miejscu
          if (szklo === 3) continue;
          const prz = szklo || si !== S[j]; if (prz && (Math.abs(dd) > EPS2 && szklo || !szklo && tenSamKolor(i, j) || !(SD[i] & (si === S[j] ? SD[j] : drugie(SD[j]))))) continue;
          if (Math.abs(CN[i * 3] * CN[j * 3] + CN[i * 3 + 1] * CN[j * 3 + 1] + CN[i * 3 + 2] * CN[j * 3 + 2]) < 0.9995) continue;
          const ov = overlap(i, j); if (ov < minA) continue;
          if (!prz && Math.abs(dd) <= EPS && ov > 0.98 * Math.max(A[i], A[j])) {   // ten sam trójkąt dwa razy: zostaje jeden
            const r = FIX[j] ? j : FIX[i] ? i : -1; if (r >= 0) removed[r] = 1; pairs++; continue;
          }
          kand.push(i, j);
        }
        active.length = w; active.push(ka);
        if (++steps % 25000 === 0 && pause) await pause();
      }
    }
  }

  // Z której strony naprawdę widać trójkąt (w układzie wspólnej normalnej kubełka: 1 = od niej, 2 = od tyłu, 3 = nie wiadomo)?
  // Bryła i materiał jednostronny mówią to same. Otwarty płat dwustronny (pasek na ścianie, neon, płótno) bierze stronę od największej powierzchni,
  // przy której leży, o ile jest większa od niego (podłoga nie bierze jej od spodu mebla, który na niej stoi); sam z siebie jest widoczny od przodu. Bez tego paski zbudowane „tyłem” wychodziły przed to, co na nich wisi.
  if (kand.length) {
    strony(); const C = new Uint8Array(n); for (let i = 0; i < n; i++) C[i] = S[i] > 0 ? W[i] : drugie(W[i]); const C0 = Uint8Array.from(C);
    const przod = (i) => (S[i] > 0 ? 1 : 2), DUZE = (i) => (C[i] === 3 ? CA[i] : 2 * A[i]), F = new Float64Array(n), naj = new Int32Array(n).fill(-1), L = []; for (const i of kand) F[i] = DUZE(i);
    for (let e = 0; e < kand.length; e += 2) { const a = kand[e], b = kand[e + 1]; if (FIX[a] === 2 || FIX[b] === 2) continue; const m = F[a] < F[b] || (F[a] === F[b] && a > b) ? a : b, d = m === a ? b : a; if (C[m] !== 3) continue; if (naj[m] < 0) L.push(m); if (naj[m] < 0 || F[d] > F[naj[m]]) naj[m] = d; }
    L.sort((a, b) => F[b] - F[a] || a - b); for (const i of L) C[i] = C[naj[i]] === 3 ? przod(naj[i]) : C[naj[i]];   // od największych: ściana, pasek na niej, neon na pasku
    for (let e = 0; e < kand.length; e += 2) {
      const i = kand[e], j = kand[e + 1], szklo = FIX[i] === 2 || FIX[j] === 2, ta = S[i] === S[j], dd = CD[i] - CD[j], razem = Math.abs(dd) <= (ta ? EPS : EPS2);
      const wsp = razem ? C0[i] & C0[j] : (C[i] === 3 ? przod(i) : C[i]) & (C[j] === 3 ? przod(j) : C[j]); if (!wsp) continue;
      let t; if (szklo) t = FIX[i] === 2 ? j : i;                                                   // szkło chowa się w ścianie
      else if (!razem) t = (dd > 0) === (wsp === 1) ? i : j;              // na wierzchu ta, która jest bliżej patrzącego
      else if (ta) t = A[i] < A[j] || (A[i] === A[j] && i > j) ? i : j;                              // wspólna płaszczyzna: mniejszy trójkąt (naklejka, pas, łata)
      else t = !FIX[i] ? j : !FIX[j] ? i : CA[i] < CA[j] || (CA[i] === CA[j] && i > j) ? i : j;      // styk przeciwnych: mniejsza bryła
      pairs++; edges.push(t, t === i ? j : i);
    }
  }

  // ---------- 3. poziomy (warstwa na warstwie: każda wyższa dostaje mocniejsze przesunięcie) ----------
  const level = new Uint8Array(n);
  for (let pass = 0; pass < maxLevel; pass++) {
    let changed = false;
    for (let e = 0; e < edges.length; e += 2) {
      const t = edges[e], b = edges[e + 1], want = Math.min(maxLevel, level[b] + 1);
      if (!removed[b] && level[t] < want) { level[t] = want; changed = true; }
    }
    if (!changed) break;
  }
  return { removed, level, pairs };
}
// Liczenie w tle: pula Web Workerów (kod z funkcji solve, bez osobnego pliku). Główny wątek w tym czasie wczytuje kolejne mapy,
// a ekran wczytywania się nie zacina. Gdy Workera nie da się uruchomić, liczy się jak dawniej – w wątku głównym z przerwami.
const POOL = { list: [], free: [], queue: [], url: null, off: false, idleT: 0 };
function poolRun(job, transfer) {
  return new Promise((ok, no) => {
    POOL.queue.push({ job, transfer, ok, no }); clearTimeout(POOL.idleT);
    const max = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 1));
    while (POOL.queue.length) {
      let w = POOL.free.pop();
      if (!w && POOL.list.length < max) {
        POOL.url = POOL.url || URL.createObjectURL(new Blob([`const solve=(${solve.toString()});onmessage=async e=>{const j=e.data;try{const r=await solve(j.N,j.D,j.P,j.A,j.FIX,j.SD,j.KO,j.GR,j.n,j.gap,j.minA,j.maxLevel,j.EPS,j.EPS2,null);postMessage({r},[r.removed.buffer,r.level.buffer])}catch(err){postMessage({err:String(err)})}}`], { type: 'text/javascript' }));
        w = new Worker(POOL.url); POOL.list.push(w);
      }
      if (!w) break;                                  // wszystkie zajęte: zadanie czeka w kolejce
      poolNext(w);
    }
  });
}
function poolNext(w) {
  const t = POOL.queue.shift(); if (!t) return false;
  w.onmessage = (e) => { if (e.data.err) t.no(new Error(e.data.err)); else t.ok(e.data.r); if (!poolNext(w)) { POOL.free.push(w); poolIdle(); } };
  w.onerror = (e) => { e.preventDefault(); t.no(new Error(e.message || 'Worker')); POOL.list = POOL.list.filter((x) => x !== w); w.terminate();
    if (!POOL.list.length) for (const q of POOL.queue.splice(0)) q.no(new Error('Worker')); };   // bez Workerów: czekające zadania liczą się w wątku głównym
  w.postMessage(t.job, t.transfer); return true;
}
function poolIdle() {                 // po wczytaniu map Workery nie są już potrzebne
  clearTimeout(POOL.idleT);
  POOL.idleT = setTimeout(() => { if (POOL.queue.length || POOL.free.length < POOL.list.length) return; for (const w of POOL.list) w.terminate(); POOL.list = []; POOL.free = []; }, 4000);
}
async function solveBg(N, D, P, A, FIX, SD, KO, GR, n, gap, minA, maxLevel) {
  if (!POOL.off && typeof Worker === 'function' && typeof Blob === 'function') {
    try {
      const job = { N: Float64Array.from(N), D: Float64Array.from(D), P: Float64Array.from(P), A: Float64Array.from(A), FIX: Uint8Array.from(FIX), SD: Uint8Array.from(SD), KO: Int32Array.from(KO), GR: Uint16Array.from(GR), n, gap, minA, maxLevel, EPS: EPS_COPLANAR, EPS2: EPS_PRZECIWNE };
      return await poolRun(job, [job.N.buffer, job.D.buffer, job.P.buffer, job.A.buffer, job.FIX.buffer, job.SD.buffer, job.KO.buffer, job.GR.buffer]);
    } catch (e) { POOL.off = true; console.warn('Nakładki: liczę w wątku głównym', e && e.message); }
  }
  return solve(N, D, P, A, FIX, SD, KO, GR, n, gap, minA, maxLevel, EPS_COPLANAR, EPS_PRZECIWNE, () => new Promise((r) => setTimeout(r, 0)));
}

// skip: obiekty (np. postać w lobby), których siatek nie ruszamy
export async function naprawNakladki(THREE, root, { gap = 0.02, minA = 0.0004, minTri = 0.00005, maxLevel = 6, skip = [], merge = true } = {}) {
  const t0 = performance.now();
  root.updateMatrixWorld(true);
  const skipSet = new Set(skip);
  const visible = (o) => { for (let p = o; p && p !== root; p = p.parent) if (!p.visible || skipSet.has(p)) return false; return true; };
  const geoUse = new Map();
  root.traverse((o) => { if (o.isMesh && o.geometry) geoUse.set(o.geometry, (geoUse.get(o.geometry) || 0) + 1); });

  // ---------- 1. trójkąty ----------
  const meshes = [], mats = [], matIx = new Map();
  const N = [], D = [], P = [], A = [], MI = [], MAT = [], TI = [], FIX = [], SD = [], KO = [];   // SD: strony, z których widać trójkąt, KO: jego kolor
  const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), M = new THREE.Matrix4(), IM = new THREE.Matrix4();
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.userData.nakladka || !visible(o)) return;
    const g = o.geometry; if (!g || !g.attributes.position || (g.morphAttributes && Object.keys(g.morphAttributes).length)) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    const pos = g.attributes.position, idx = g.index, mi = meshes.length; meshes.push(o);
    const inst = o.isInstancedMesh ? o.count : 1, fixable = !o.isInstancedMesh;
    const total = idx ? idx.count : pos.count;
    const groups = g.groups && g.groups.length ? g.groups : [{ start: 0, count: total, materialIndex: 0 }];
    for (let k = 0; k < inst; k++) {
      if (o.isInstancedMesh) { o.getMatrixAt(k, IM); M.multiplyMatrices(o.matrixWorld, IM); } else M.copy(o.matrixWorld);
      for (const gr of groups) {
        const mat = ms[gr.materialIndex] || ms[0];
        if (!mat || mat.visible === false || mat.depthTest === false) continue;
        const szklo = mat.transparent || mat.depthWrite === false; if (szklo && (mat.polygonOffset || o.isInstancedMesh)) continue;   // naklejki z własnym przesunięciem są już rozdzielone
        const strona = mat.side === THREE.DoubleSide ? 3 : mat.side === THREE.BackSide ? 2 : 1, kv = g.attributes.color, mk = mat.color;
        let mx = matIx.get(mat); if (mx === undefined) { mx = mats.length; mats.push(mat); matIx.set(mat, mx); }
        const end = Math.min(gr.start + gr.count, total);
        for (let t = gr.start; t + 2 < end; t += 3) {
          v0.fromBufferAttribute(pos, idx ? idx.getX(t) : t).applyMatrix4(M);
          v1.fromBufferAttribute(pos, idx ? idx.getX(t + 1) : t + 1).applyMatrix4(M);
          v2.fromBufferAttribute(pos, idx ? idx.getX(t + 2) : t + 2).applyMatrix4(M);
          const ax = v1.x - v0.x, ay = v1.y - v0.y, az = v1.z - v0.z, bx = v2.x - v0.x, by = v2.y - v0.y, bz = v2.z - v0.z;
          let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz);
          if (l / 2 < minTri) continue; nx /= l; ny /= l; nz /= l;
          N.push(nx, ny, nz); D.push(nx * v0.x + ny * v0.y + nz * v0.z);
          P.push(v0.x, v0.y, v0.z, v1.x, v1.y, v1.z, v2.x, v2.y, v2.z); A.push(l / 2); MI.push(mi); MAT.push(mx); TI.push(t); FIX.push(szklo ? 2 : fixable ? 1 : 0); SD.push(strona);
          const kol = (e) => { let c = mk ? mk[e] : 1; if (kv) { const f = e === 'r' ? 'getX' : e === 'g' ? 'getY' : 'getZ'; c *= (kv[f](idx ? idx.getX(t) : t) + kv[f](idx ? idx.getX(t + 1) : t + 1) + kv[f](idx ? idx.getX(t + 2) : t + 2)) / 3; } return Math.round(Math.sqrt(Math.min(1, Math.max(0, c))) * 255); };
          KO.push(kol('r') << 16 | kol('g') << 8 | kol('b'));
        }
      }
    }
  });
  const n = D.length; if (!n) return { pairs: 0, moved: 0, removed: 0, ms: 0 };

  const { removed, level, pairs } = await solveBg(N, D, P, A, FIX, SD, KO, MAT, n, gap, minA, maxLevel);

  // ---------- 4. przeniesienie wierzchnich trójkątów do siatek z polygonOffset ----------
  const perMesh = new Map();
  for (let i = 0; i < n; i++) {
    if (FIX[i] !== 1 || (!removed[i] && !level[i])) continue;
    let e = perMesh.get(MI[i]); if (!e) perMesh.set(MI[i], (e = { lift: new Map(), drop: new Set() }));
    if (removed[i]) { e.drop.add(TI[i]); continue; }
    const key = MAT[i] * 16 + level[i]; let arr = e.lift.get(key); if (!arr) e.lift.set(key, (arr = []));
    if (!arr.includes(TI[i])) arr.push(TI[i]);
  }
  const matCache = new Map(), added = [];
  const offsetMat = (mat, lv) => {
    const key = mat.uuid + ':' + lv; let m = matCache.get(key); if (m) return m;
    m = mat.clone(); m.onBeforeCompile = mat.onBeforeCompile; if (mat.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) m.customProgramCacheKey = mat.customProgramCacheKey;
    // mały mnożnik pochylenia: przy pełnym (1 na poziom) nakładka z daleka i pod kątem wyprzedzała naklejki leżące kilka mm przed nią (plakaty, zacieki, taśmy) i te znikały albo migotały
    m.polygonOffset = true; m.polygonOffsetFactor = (mat.polygonOffset ? mat.polygonOffsetFactor : 0) - 0.1 * lv; m.polygonOffsetUnits = (mat.polygonOffset ? mat.polygonOffsetUnits : 0) - 3 * lv;
    matCache.set(key, m); return m;
  };
  // merge: wierzchnie trójkąty siatek o wspólnym rodzicu i materiale idą do jednej siatki (mniej wywołań rysowania).
  // Tylko dla scen statycznych (mapy gry); w lobby część obiektów się rusza, więc tam każda siatka dostaje własną nakładkę.
  let lifted = 0, dropped = 0;
  const buckets = new Map(), nrmM = new THREE.Matrix3(), tv = new THREE.Vector3();
  for (const [mi, e] of perMesh) {
    const o = meshes[mi]; let g = o.geometry;
    if (geoUse.get(g) > 1) { g = g.clone(); o.geometry = g; }      // geometria współdzielona z innymi siatkami: zmiany tylko w tej
    const idx = g.index, pos = g.attributes.position, names = Object.keys(g.attributes).sort();
    const collapse = (t) => {                                          // trójkąt znika z oryginalnej siatki (zdegenerowany)
      if (idx) { const a = idx.getX(t); idx.setX(t + 1, a); idx.setX(t + 2, a); }
      else for (const k of [1, 2]) pos.setXYZ(t + k, pos.getX(t), pos.getY(t), pos.getZ(t));
    };
    for (const t of e.drop) { collapse(t); dropped++; }
    const toParent = merge && o.parent ? o.matrix : null;              // wierzchołki w układ rodzica (siatka łączona)
    if (toParent) { o.updateMatrix(); nrmM.getNormalMatrix(o.matrix); }
    for (const [key, list] of e.lift) {
      const mx = Math.floor(key / 16), lv = key % 16, sig = names.map((nm) => nm + g.attributes[nm].itemSize + g.attributes[nm].array.constructor.name).join('|');
      const bk = merge ? (o.parent ? o.parent.uuid : '') + ':' + key + ':' + sig + ':' + o.castShadow + o.receiveShadow + ':' + !!o.userData.deco + !!o.userData.noHit + ':' + o.renderOrder
        : o.uuid + ':' + key;
      let b = buckets.get(bk);
      if (!b) buckets.set(bk, (b = { o, mx, lv, names, data: Object.fromEntries(names.map((nm) => [nm, []])) }));
      for (const nm of names) {
        const src = g.attributes[nm], isz = src.itemSize, out = b.data[nm];
        for (const t of list) for (let k = 0; k < 3; k++) {
          const vi = idx ? idx.getX(t + k) : t + k;
          if (toParent && (nm === 'position' || nm === 'normal') && isz === 3) {
            tv.set(src.array[vi * 3], src.array[vi * 3 + 1], src.array[vi * 3 + 2]);
            if (nm === 'position') tv.applyMatrix4(toParent); else tv.applyMatrix3(nrmM).normalize();
            out.push(tv.x, tv.y, tv.z);
          } else for (let c = 0; c < isz; c++) out.push(src.array[vi * isz + c]);
        }
      }
      for (const t of list) collapse(t);
      lifted += list.length;
    }
    if (idx) idx.needsUpdate = true; else pos.needsUpdate = true;
    g.computeBoundingSphere(); g.computeBoundingBox();
  }
  for (const b of buckets.values()) {
    const o = b.o, ng = new THREE.BufferGeometry(), g = o.geometry;
    for (const nm of b.names) { const src = g.attributes[nm]; ng.setAttribute(nm, new THREE.BufferAttribute(new (src.array.constructor)(b.data[nm]), src.itemSize, src.normalized)); }
    const nm = new THREE.Mesh(ng, offsetMat(mats[b.mx], b.lv));
    nm.name = (o.name || 'siatka') + '_nakladka'; nm.userData = { ...o.userData, nakladka: true };
    nm.castShadow = o.castShadow; nm.receiveShadow = o.receiveShadow; nm.renderOrder = o.renderOrder; nm.frustumCulled = o.frustumCulled;
    if (merge && o.parent) o.parent.add(nm); else o.add(nm);
    added.push({ src: o, mesh: nm });
  }
  return { tris: n, pairs, lifted, dropped, added, ms: Math.round(performance.now() - t0) };
}
