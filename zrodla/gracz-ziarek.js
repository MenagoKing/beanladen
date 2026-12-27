// Ziarek w rękach gracza (mapa Test): chód, bieg, kucanie i skok z klipów animacji, trzymanie broni liczone w kodzie.
import * as THREE from 'three';
import { createZiarek } from './ziarek.js';
import { rozlozSkret } from './bohater.js';
import { META, DANE } from './ziarek-anim.js';
import { ulozDlon } from './chwyt.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { lerp, clamp } = THREE.MathUtils;
// miejsce chwytu broni względem środka barków (metry gry) i skala broni
const CHWYT = { rifle: { p: V(0.115, -0.085, -0.17), s: 0.75 }, pistol: { p: V(0.03, -0.06, -0.33), s: 1 / 0.96 } };   // skala pistoletu: ta sama wielkość dłoni względem broni co w widoku z oczu

const AN = new Int16Array(Uint8Array.from(atob(DANE), (ch) => ch.charCodeAt(0)).buffer);   // klatki klipów: wspólne dla wszystkich postaci
export const createPlayerHero = async (skin) => zbudujGracza(await createZiarek({ skin }));
// H = Ziarek z ziarek.js; dopisuje mu H.holder i H.pose
export function zbudujGracza(H) {
  const B = H.bones, tilt = H.root.children[0], holder = new THREE.Group(), pel0 = B.pelvis.position.y, pelx = B.pelvis.position.x, pelz = B.pelvis.position.z; tilt.add(holder);
  const ZASIEG = (B.lowerarm_r.position.length() + B.hand_r.position.length()) * 0.9 * 0.975;
  const L1 = B.calf_r.position.length(), L2 = B.foot_r.position.length();
  const q = new THREE.Quaternion(), qp = new THREE.Quaternion(), M = new THREE.Matrix4(), M0 = new THREE.Matrix4(), a = V(), b = V(), c = V(), d = V(), e = V(), n = V();
  H.rest(); for (const k in B) B[k].rotation.set(0, 0, 0); H.root.updateWorldMatrix(true, true);
  const rece = [['_r', 1], ['_l', -1]].map(([s, k]) => ({ s, k, cl: B['clavicle' + s], up: B['upperarm' + s], lo: B['lowerarm' + s], ha: B['hand' + s] }));
  const wrist = V(), bark = V(), hq = new THREE.Quaternion(), oś = V(), celD = V();
  const celuj = (bone, dir) => { bone.parent.getWorldQuaternion(qp).invert(); bone.quaternion.setFromUnitVectors(e.copy(bone.userData.oś), n.copy(dir).applyQuaternion(qp).normalize()); bone.updateWorldMatrix(false, true); };
  for (const r of rece) { r.up.userData.oś = r.lo.position.clone().normalize(); r.lo.userData.oś = r.ha.position.clone().normalize(); }
  for (const s of ['_r', '_l']) { B['thigh' + s].userData.oś = B['calf' + s].position.clone().normalize(); B['calf' + s].userData.oś = B['foot' + s].position.clone().normalize(); }
  // ręka: łokieć z trójkąta (bark, łokieć, nadgarstek); wrist i hq = nadgarstek i obrót dłoni z chwyt.js
  // zsuw: 0..1, czy za daleka dłoń może zsunąć się po łożu bliżej ciała (dokładnie wzdłuż lufy, oś)
  function reka(r, lok, zsuw) {
    // obojczyk: bark wysuwa się do przodu razem z ręką sięgającą do broni, więc plecy napinają się gładko, bez wklęsłego miejsca przy łopatce
    r.up.getWorldPosition(bark); d.copy(wrist).sub(bark).normalize(); r.cl.parent.getWorldQuaternion(qp).invert(); d.applyQuaternion(qp); // gdy do chwytu brakuje zasięgu, bark wysuwa się bardziej (najwyżej o kilka centymetrów)
    const br = (wrist.distanceTo(bark) - ZASIEG * 0.985) / 0.1, dod = zsuw == null ? 0 : Math.min(0.62, 0.5 * (br + Math.sqrt(br * br + 0.002))); r.cl.rotation.y = (0.28 + dod) * clamp(-d.z, 0, 1) * r.k; r.cl.updateWorldMatrix(false, true);
    if (zsuw > 0) { r.up.getWorldPosition(bark); a.copy(wrist).sub(bark); const zb = a.dot(oś), nad = a.lengthSq() - ZASIEG * ZASIEG; if (nad > 0 && zb < 0) wrist.addScaledVector(oś, (-zb - Math.sqrt(Math.max(0, zb * zb - nad))) * zsuw); }
    celD.copy(wrist);
    r.up.getWorldPosition(bark); const l1 = r.up.getWorldPosition(a).distanceTo(r.lo.getWorldPosition(b)), l2 = b.distanceTo(r.ha.getWorldPosition(c));
    d.copy(wrist).sub(bark); const L = clamp(d.length(), 0.08, (l1 + l2) * 0.995); d.normalize(); wrist.copy(bark).addScaledVector(d, L);
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), pol = lok.addScaledVector(d, -lok.dot(d)).normalize();
    const lokiec = bark.clone().addScaledVector(d, x).addScaledVector(pol, y);
    celuj(r.up, a.copy(lokiec).sub(bark)); celuj(r.lo, b.copy(wrist).sub(lokiec));
    r.ha.parent.getWorldQuaternion(qp).invert(); r.ha.quaternion.copy(qp).multiply(hq);
    rozlozSkret(r.lo, r.ha, r.s);
  }
  H.holder = holder;
  // ---- ruch: nogi, biodra i tułów odtwarzają klipy animacji (ziarek-anim.js), a kod dopasowuje je do prędkości, kierunku i broni ----
  const damp = THREE.MathUtils.damp, st = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, kat = (x) => Math.atan2(Math.sin(x), Math.cos(x)), TAU = Math.PI * 2, SK = 0.9, OY = V(0, 1, 0), OX = V(1, 0, 0), OZ = V(0, 0, 1);
  const NB = META.kosci.length, REC = META.rekord, K = META.klipy, PZ = NB * 4, Q = () => new THREE.Quaternion();
  const KOSTKA = B.foot_r.getWorldPosition(V()).y - H.root.position.y, PALEC = B.ball_r.getWorldPosition(V()).y - H.root.position.y, NOGA = (L1 + L2) * SK, naz = ['_r', '_l'];
  const oT = naz.map((s) => B['thigh' + s].position.clone()), oC = naz.map((s) => B['calf' + s].position.clone()), oF = naz.map((s) => B['foot' + s].position.clone()), oB = naz.map((s) => B['ball' + s].position.clone().multiplyScalar(SK));
  const R = { ph: 0, w: 0, vx: 0, vz: 0, ax: 0, az: 0, cr: 0, sy: null, tik: 0, czas: 0, ruch: false, hs: 0, yaw: null, yv: 0, sprint: 0, cel: 0, stop: null, bieg: 0, tyl: 0, stoj: 0, hw: 0, hk: 0, niz: 0, hc: 0, lot: false, tlot: 0, lead: 1, as: 0, bokF: 0, tor: 0, zw: 0, dz: 0, ka: 0, kn: 0, kier: 1, tylK: 0, aR: 0, sz: 0, thV: 0, phW: 0, yB: 0, hp: 0, tK: 9, jK: false, aKp: 0, kOK: false, prz: 0, bkk: 0 };
  // sprężyny: klatka i broń doganiają ciało z opóźnieniem
  const spr = () => ({ x: 0, v: 0 }), krokSpr = (o, c, hz, tl, dt, am, cv) => { const k = hz * TAU, n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let i = 0; i < n; i++) { let a = (c - o.x) * k * k + 2 * tl * k * ((cv || 0) - o.v); if (am > 0) a = Math.max(-am, Math.min(am, a)); o.v += a * h; o.x += o.v * h; } return o.x; };
  const S = { skret: spr(), bron: spr(), bok: spr(), przod: spr(), broX: spr(), lad: spr(), w: spr(), th: spr(), bwy: spr(), dip: spr(), yb: spr(), bk: spr(), yz: spr(), ty: spr() };
  const tmp = new Float32Array(REC), PL = new Float32Array(REC), PC = new Float32Array(REC), PF = new Float32Array(REC);
  // jedna klatka klipu (u = miejsce w klipie 0..1) i mieszanie kilku klipów z wagami
  function probka(k, u, out) {
    const n = k.n, f = k.petla ? (((u % 1) + 1) % 1) * n : clamp(u, 0, 1) * (n - 1), i0 = Math.min(Math.floor(f), n - 1), i1 = k.petla ? (i0 + 1) % n : Math.min(i0 + 1, n - 1), t = f - i0, a = (k.od + i0) * REC, b = (k.od + i1) * REC;
    for (let o = 0; o < PZ; o += 4) { const sg = AN[a + o] * AN[b + o] + AN[a + o + 1] * AN[b + o + 1] + AN[a + o + 2] * AN[b + o + 2] + AN[a + o + 3] * AN[b + o + 3] < 0 ? -t : t; for (let c = 0; c < 4; c++) out[o + c] = (AN[a + o + c] * (1 - t) + AN[b + o + c] * sg) / 32767; }
    for (let c = PZ; c < REC; c++) out[c] = (AN[a + c] * (1 - t) + AN[b + c] * t) * 2 / 32767; return out;
  }
  function mieszaj(lista, out) {
    out.fill(0); let suma = 0;
    for (const [k, u, w] of lista) { if (w < 1e-4) continue; probka(k, u, tmp); for (let o = 0; o < PZ; o += 4) { const sg = suma && out[o] * tmp[o] + out[o + 1] * tmp[o + 1] + out[o + 2] * tmp[o + 2] + out[o + 3] * tmp[o + 3] < 0 ? -w : w; for (let c = 0; c < 4; c++) out[o + c] += tmp[o + c] * sg; } for (let c = PZ; c < REC; c++) out[c] += tmp[c] * w; suma += w; }
    for (let o = 0; o < PZ; o += 4) { const l = Math.hypot(out[o], out[o + 1], out[o + 2], out[o + 3]) || 1; for (let c = 0; c < 4; c++) out[o + c] /= l; } for (let c = PZ; c < REC; c++) out[c] /= suma || 1; return out;
  }
  // gdzie przy danej pozie są biodra, kolana i kostki (jednostki modelu)
  const uklad = () => ({ bio: [V(), V()], kol: [V(), V()], kos: [V(), V()], qs: [Q(), Q()] }), FL = uklad(), FC = uklad(), q1 = Q(), q2 = Q(), q3 = Q(), pp = V();
  function nogi(P, U) {
    q1.set(P[0], P[1], P[2], P[3]); pp.set(pelx + P[PZ], pel0 + P[PZ + 1], pelz + P[PZ + 2]);
    for (let i = 0; i < 2; i++) { const o = (i ? 10 : 6) * 4; U.bio[i].copy(oT[i]).applyQuaternion(q1).add(pp); q2.set(P[o], P[o + 1], P[o + 2], P[o + 3]).premultiply(q1); U.kol[i].copy(oC[i]).applyQuaternion(q2).add(U.bio[i]);
      q3.set(P[o + 4], P[o + 5], P[o + 6], P[o + 7]).premultiply(q2); U.kos[i].copy(oF[i]).applyQuaternion(q3).add(U.kol[i]); U.qs[i].set(P[o + 8], P[o + 9], P[o + 10], P[o + 11]).premultiply(q3); }
  }
  const cel = [V(), V()], qst = [Q(), Q()], pol = [V(), V()], ost = [V(), V()], kPop = [V(0, 9, 0), V(0, 9, 0)], bio = [V(), V()], cN = V(), cC = V(), AT = V(), tw = V(), qTs = [Q(), Q()], qSs = [Q(), Q()], biodro = V(), kolano = V(), pole = V(), kq = Q(), qa = Q(), qy = Q(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), tv = V(), wslizg = [Q().setFromAxisAngle(OX, 0.65), Q().setFromAxisAngle(OX, 0.05)], tryb = [0, 0];
  // nastawy ruchu (czasy w sekundach, długości w metrach gry, kąty w radianach)
  // Wzorzec ruchu: własny pomiar z publicznego nagrania Fortnite (60 klatek/s, 24.12.2026), przeliczony na wzrost Ziarka (1,45 m; nogi mają 0,79 długości wzorca).
  // Tempo: bieg 30-31 klatek na dwa kroki (3,9-4,0 kroku/s), sprint 28 klatek (4,3 kroku/s), bieg po skosie 31-32 klatki. Prędkości: sprint = 1,35 x bieg. Ruch w kucaniu od 26.12.2026 jak w CS: 0,34 x bieg (1,46 m/s, KUC_V w index.html); wcześniej ok. 0,75 x bieg.
  // Tułów w biegu: podskok ok. 4-4,6% wzrostu na krok, kołysanie klatki w bok ok. 2% wzrostu. Skok: jedno kolano wysoko z przodu, druga noga wisi prawie prosto, po lądowaniu wyraźny przysiad.
  // Animacje są własne (paczka CC0 + kod) - z gry Epic nie jest tu skopiowana żadna animacja.
  const TU = { TrA: 0.803, TrB: 0.0674, TrMin: 0.50, TrMax: 0.72, TrS: 0.455, DgA: 0.39, DgB: 0.03, DgMin: 0.20, DgMax: 0.34, DgC: 0.62, limJ: 0.62, limS: 0.62,
    tor: 0.088, torJ: 0.074, torS: 0.066, zOff: 0.045, zOffT: 0.08, liftC: 0.09, liftJ: 0.30, liftS: 0.35, liftTyl: 0.5, sp: 0.32, vL: 1.25, q: 0.8, Lc: 0.978, psiB: 0.85, psiK: 0.5, psiMax: 1.15, zOffK: -0.10, liftK: 0.7, hipK: -0.21, fiL: 0.10, fiLT: -0.25, dMid: 0.25, hipJ: -0.047, hipS: -0.05, grav: 13, bMax: 0.045,
    pelYawA: 0.09, glowa: 0.92, leanJ: 0.26, leanS: 0.04, leanB: 0.08, pelLean: 0.4, leanBok: 0.17, yawA: 0.08, yawP: 0.6, rollA: 0.09, nodA: 0.015, nodP: 0.6, wX: 0.012, wYb: 0.006, wRx: 0.012, wYaw: 0.04, wRz: 0.03, zam: 1, zamMax: 0.46, krab: 0.384, thHz: 3.0, torZ: 0.055, torMax: 0.15, limB: 0.9, limBk: 0.72, nkS: 0.125, nkF: 0.24, nkH: 0.6, liftD: 0.8, pelTh: 0.72, klTh: 0.2, zwT: 0.6, dzTh: 0.85, dzK: 0.2, dzS: 0.5, dzL: 0.45, szA: 0.11, szB: 0.06, zwP: 0.35, nkT: 0.12, swoja: 0.03, celHz: 4.8, obrot: 0.62, obrotT: 0.42, obrotY: 0.05, oddT: 3.7, oddA: 1, kolT: 8.3, bwK: 0.07, thMax: 9,
    dipA: 0.035, dipHz: 3.0, ladA: 0.30, ladHz: 3.4, TrK: 1.12, limK: 1.0, DgK: 0.07, zamK: 0.2, skPz0: 0.22, skPz1: 0.14, skPy: 0.40, bokK: 0.5, bokA: 0.012, skPp: -0.15, skTz0: 0.04, skTz1: 0.08, skTy: 0.17, skTp: -0.7, bokT: 1.0, bokTk: 0.86, tylT: 0.9, tylL: 0.8,
    zwD: 0, zwD2: 0.28, dzKs: 0.12, ustT: 0.30, ustV: 7, kolO: 1, liftBok: 0.58, pelBok: 0.45, klThL: 0.40, bokTb: 1.10, zwHz: 3.5, zwA: 25, hamD: 0.05, ybHz: 2.8, bkHz: 1.9, bkHzG: 8.0, bkR: 8, bkA: 90, bkFf: 1, stT0: 0.14, stT1: 0.34, stTm: 0.30, stL: 0.25, stLm: 0.10, stA: 0.8, stR: 0.28, stZ: 0.11, stH: 3.2, stTh: 3.5, stRl: 0.18, stRf: 0.38, stOr: 0.10, stCz: 0.07, stCr: 0.16, stCb: 0.09, stN0: 1, stCg: 0.02, stHk: 1, stHp: 1, stPt: 0.22, stKy: 0.34, stZk: 0.12, kzA: 0.2, kzM: 0.3, wzT: 0.22,
    zTyl: -0.17, zTylK: -0.15, liftTylK: 1.0, fiLT2: -0.38, pelTyl: -0.05, klTyl: 0.10, klTylK: 0.04, hipT: -0.03, spT: 0.40, dMidT: -0.12, tylHz: 2.2, qB: 1.5, nkA: 40, nkAb: 40, bokY: 0.25, wyT: 0.10 };
  // skręt bioder do kierunku ruchu: po skosie prawie cały, w bok tylko częściowy (90° -> 68°)
  const skos = (x) => { x = clamp(x, -1.571, 1.571); return x - Math.sign(x) * TU.krab * (x / 1.571) ** 2; };
  // klipy chodu i biegu, raz przy starcie: w której części klipu która stopa stoi na ziemi (uc = środek podpory); do tego miejsca kod dopasowuje rytm kroków
  const FI0 = Math.atan2(-oB[0].y, -oB[0].z), FLd = Math.hypot(oB[0].y, oB[0].z), PN = new Float32Array(REC), PN2 = new Float32Array(REC), FN = uklad(), KT = {};
  for (const nz of ['chod', 'trucht', 'sprint']) {
    const k = K[nz], N = 120, n = [];
    for (let i = 0; i < 2; i++) {
      const ay = [], by = [], bz = [];
      for (let j = 0; j < N; j++) { nogi(probka(k, j / N, tmp), FN); tv.copy(oB[i]).applyQuaternion(FN.qs[i]); ay.push(FN.kos[i].y * SK); by.push(FN.kos[i].y * SK + tv.y); bz.push(FN.kos[i].z * SK + tv.z); }
      const na = ay.map((y, j) => by[j] < PALEC + 0.05 || y < KOSTKA + 0.012); let naj = 0, pocz = 0;
      for (let s = 0; s < N; s++) { if (!na[s] || na[(s + N - 1) % N]) continue; let d = 0; while (d < N && na[(s + d) % N]) d++; if (d > naj) { naj = d; pocz = s; } }
      n.push({ pod: naj / N, uc: (pocz + (naj - 1) / 2) / N, droga: bz[(pocz + naj - 1) % N] - bz[pocz] });
    }
    const r = n[0].uc - 0.5 - n[1].uc; KT[nz] = { n, pod: Math.min(0.45, (n[0].pod + n[1].pod) / 2), uc: n[1].uc + 0.5 * (r - Math.round(r)), droga: (n[0].droga + n[1].droga) / 2 };
  }
  // stan stóp: x,y,z,v* = tor wymachu na świecie; dx,dy,dz = gdzie stopa naprawdę była w poprzedniej klatce; pit, yawL = pochylenie i skręt stopy; zam = punkt, w którym stoi śródstopie
  const stopa = [0, 1].map(() => ({ x: 0, y: KOSTKA, z: 0, vx: 0, vy: 0, vz: 0, dx: 0, dy: KOSTKA, dz: 0, ax: 0, ay: KOSTKA, az: 0, pit: 0, yawL: 0, wyaw: 0, toe: 0, m: 0, u: 0, t: 0, k: 1, kd: 1, pch: 0, wcz: 0, x0: 0, z0: 0, vx0: 0, vz0: 0, ux: 0, uz: 0, zl: 0, tp: 0, dfp: null, pr: 0, pm: 0, qr: 0, tg: 0, cx: spr(), cz: spr(), px0: 0, pz0: 0, rx0: 0, rz0: 0 })), zam = [0, 1].map(() => ({ on: false, x: 0, z: 0, yaw: 0, t: 0, f0: 0, y0: 0, kt: 0, zl: 0, ty: 0.05, pg: 9 }));
  // jeden krok gładkiego łuku: z miejsca x i prędkości v do miejsca xt z prędkością vt za czas T
  const PW = { x: 0, z: 0, vx: 0, vz: 0 }, hr = { x: 0, v: 0 }, herm = (x, v, xt, vt, T, dt) => {
    if (T <= dt || T < 1e-4) { hr.x = xt; hr.v = vt; return; }
    const t = dt / T, t2 = t * t, t3 = t2 * t; hr.x = (2 * t3 - 3 * t2 + 1) * x + (t3 - 2 * t2 + t) * v * T + (3 * t2 - 2 * t3) * xt + (t3 - t2) * vt * T; hr.v = ((6 * t2 - 6 * t) * x + (3 * t2 - 4 * t + 1) * v * T + (6 * t - 6 * t2) * xt + (3 * t2 - 2 * t) * vt * T) / T;
  };
  // Czy dwie stopy mieszczą się obok siebie. Stopa to odcinek na ziemi: od 14 cm za punktem pod śródstopiem do 6 cm przed nim, w stronę, w którą stopa jest obrócona.
  // stopy2(...) = odstęp takich dwóch odcinków: stopy obok siebie mieszczą się już kilkanaście cm od siebie, a jedna za drugą dopiero ok. 30 cm.
  const pkt2 = (px, pz, qx, qz, rx, rz) => { const ux = rx - qx, uz = rz - qz, l = ux * ux + uz * uz, t = l > 1e-9 ? clamp(((px - qx) * ux + (pz - qz) * uz) / l, 0, 1) : 0; return Math.hypot(px - qx - ux * t, pz - qz - uz * t); };
  const odc2 = (ax, az, bx, bz, cx, cz, dx, dz) => {
    const d1 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax), d2 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax), d3 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx), d4 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
    return d1 * d2 < 0 && d3 * d4 < 0 ? 0 : Math.min(pkt2(ax, az, cx, cz, dx, dz), pkt2(bx, bz, cx, cz, dx, dz), pkt2(cx, cz, ax, az, bx, bz), pkt2(dx, dz, ax, az, bx, bz));
  };
  const stopy2 = (x1, z1, y1, x2, z2, y2) => { const ax = -Math.sin(y1), az = -Math.cos(y1), bx = -Math.sin(y2), bz = -Math.cos(y2); return odc2(x1 - ax * 0.14, z1 - az * 0.14, x1 + ax * 0.06, z1 + az * 0.06, x2 - bx * 0.14, z2 - bz * 0.14, x2 + bx * 0.06, z2 + bz * 0.06); };
  // Krok przy zatrzymaniu idzie łukiem razem z biodrami: droga stopy jest prosta względem bioder, a biodra w tym czasie wracają przodem. Po biegu w bok albo po skosie
  // nogi nie krzyżują się wtedy po drodze do postawy, bo obie stopy idą w tym samym, obracającym się układzie bioder (gdy każda liczyła obrót po swojemu, ich drogi
  // przecinały się, gdy jedna lądowała wcześniej). Cel w układzie bioder liczy się dla skrętu, jaki biodra będą miały w chwili lądowania tej stopy (fiK), więc stopa
  // ląduje dokładnie w postawie także wtedy, gdy krok jest krótki i kończy się, zanim biodra wrócą (bez dociągania na końcu, które szarpało).
  // luk(n, s, x1, z1, fi, fiK): o ile (LK.x, LK.z, w układzie postaci) stopa jest odsunięta od prostej drogi w części s kroku; n.ax, n.az = start, n.th = skręt bioder
  // na początku kroku, x1, z1 = cel (względem miejsca, w którym ciało się zatrzyma), fi = skręt układu stopy teraz. Na początku i na końcu kroku zero.
  const LK = { x: 0, z: 0 }, FK = uklad(), luk = (n, s2, x1, z1, fi, fiK) => {
    const th = n.th || 0; if (Math.abs(th) < 0.02 && Math.abs(fi) < 0.02 && Math.abs(fiK) < 0.02) { LK.x = LK.z = 0; return; }
    const c0 = Math.cos(th), s0 = Math.sin(th), qx = n.ax * c0 - n.az * s0, qz = n.ax * s0 + n.az * c0, cK = Math.cos(fiK), sK = Math.sin(fiK), ex = x1 * cK - z1 * sK, ez = x1 * sK + z1 * cK;
    const mx = qx + (ex - qx) * s2, mz = qz + (ez - qz) * s2, c1 = Math.cos(fi), s1 = Math.sin(fi);
    LK.x = mx * c1 + mz * s1 - (n.ax + (x1 - n.ax) * s2); LK.z = -mx * s1 + mz * c1 - (n.az + (z1 - n.az) * s2);
  };
  // p = gracz, bron = {inst, y, z, x, rx, rz}, lewa(tilt, wyjście) = cel lewej dłoni
  H.pose = (p, bron, lewa, dt = 1 / 60) => {
    H.rest(); R.czas += dt; H.root.position.copy(p.pos); H.root.position.y += p.stepOff || 0; H.root.rotation.y = p.yaw;
    // prędkość w układzie postaci (x w prawo, z do tyłu), przyspieszenie, stan
    const sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), vx = p.vel.x * cs - p.vel.z * sn, vz = p.vel.x * sn + p.vel.z * cs, hs = Math.hypot(vx, vz), sl = p.slideK, air = p.air;
    // Przewidywanie ruchu ciała: fizyka gry dogania prędkość docelową z klawiszy (p.tvx, p.tvz) ze znaną szybkością (p.tvr), więc wiadomo, gdzie ciało będzie za chwilę
    // i z jaką prędkością. Stopy lądują tam, dokąd ciało naprawdę zmierza, a nie tam, dokąd biegło przed chwilą (przy ostrym skręcie stopa stawała za daleko z boku).
    // pw(T): po czasie T na PW.x, PW.z przesunięcie ciała, a na PW.vx, PW.vz jego prędkość (na świecie).
    const tvr = p.tvr || 0, tvx = p.tvx || 0, tvz = p.tvz || 0, pw = (T) => { if (tvr > 0) { const e = Math.exp(-tvr * T), m = (1 - e) / tvr; PW.x = tvx * T + (p.vel.x - tvx) * m; PW.z = tvz * T + (p.vel.z - tvz) * m; PW.vx = tvx + (p.vel.x - tvx) * e; PW.vz = tvz + (p.vel.z - tvz) * e; } else { PW.x = p.vel.x * T; PW.z = p.vel.z * T; PW.vx = p.vel.x; PW.vz = p.vel.z; } };
    const px = R.vx, pz = R.vz; R.vx = damp(R.vx, vx, 14, dt); R.vz = damp(R.vz, vz, 14, dt); if (dt > 0) { R.ax = damp(R.ax, clamp((R.vx - px) / dt / 40, -1, 1), 9, dt); R.az = damp(R.az, clamp((R.vz - pz) / dt / 40, -1, 1), 9, dt); }
    // Ciało ma wagę: przy nagłej zmianie prędkości (start, hamowanie, zwrot) biodra na moment przysiadają i wracają na sprężynie
    // Hamowanie (klawisze puszczone): kolana uginają się tym mocniej, im szybciej ciało jeszcze jedzie; biodra przysiadają i wracają na tej samej sprężynie
    const dip = krokSpr(S.dip, p.onGround ? Math.min(1, Math.hypot(R.ax, R.az)) * TU.dipA + (tvx || tvz || p.slide ? 0 : TU.hamD * st(hs / 3) * (1 - 0.5 * (p.crouch || 0))) : 0, TU.dipHz, 0.6, dt);
    R.cr = damp(R.cr, p.crouch, 14, dt); const cr = R.cr * (1 - sl), w0 = R.w;
    // zatrzymanie liczy się dopiero, gdy prędkość spada przez chwilę: nagła zmiana kierunku to nie zatrzymanie
    let zmiana = false; const rusza = hs > 0.5 && hs > R.hs, staje = hs < 1.1 && hs < R.hs - 1e-4 || hs < 0.2; R.stoj = staje ? R.stoj + dt : 0; if (!R.ruch && rusza || R.ruch && R.stoj > 0.07) { R.ruch = !R.ruch; zmiana = true; } R.hs = hs;
    // Zwrot: kierunek ruchu odwrócił się nagle (o ponad 100°; R.ka to kierunek sprzed chwili, który za powolnym skrętem nadąża). Biodra zostają wtedy tak, jak były,
    // a nogi biegną dalej w drugą stronę: rytm kroków odbija się jak w lustrze (stopa, która właśnie stanęła z przodu, jest teraz z tyłu i zaraz się odbije;
    // ta, która się odbiła, zaraz stanie). Żadna stopa nie zmienia przy tym miejsca, więc nogi nie muszą się mijać. R.kier: 1 = nogi biegną przodem względem bioder, -1 = tyłem.
    // Zwrot jest wykrywany od tej samej prędkości (0.3), od której liczy się kierunek ruchu aR niżej: inaczej przez jedną klatkę po zawróceniu nowy kierunek ruchu
    // trafiał na stary kierunek nóg i biodra szarpały o kilkanaście stopni w złą stronę.
    const FA = 0.16; let zwrot = false; if (zmiana) R.kn = 0;
    if (hs > 0.3) { const wa = Math.atan2(p.vel.x, p.vel.z); if (!R.kn) { R.ka = wa; R.kn = 1; } const d = kat(wa - R.ka); if (Math.cos(d) < -0.17 && R.ruch && !zmiana) { zwrot = true; R.ka = wa; } else R.ka += clamp(d, -6 * dt, 6 * dt); }
    if (zwrot) { R.zw += 1; R.ph = (((2 * FA - R.ph) % 1) + 1) % 1; R.kier = -R.kier; R.tylK = 1 - R.tylK; R.vx = vx; R.vz = vz; for (let i = 0; i < 2; i++) { const g = stopa[i]; zam[i].zl = 0.1; if (g.m === 1) { g.vx = g.ux; g.vz = g.uz; g.m = 0; g.zl = 1; } } }
    // Dreptanie: każdy zwrot dolicza się do R.zw, które samo opada. Po jednym zwrocie nic więcej się nie zmienia, po kilku szybko po sobie (A-D-A-D) dz rośnie do 1:
    // biodra ustawiają się przodem, kroki są szybkie, krótkie i niskie, a stopy stoją szerzej.
    R.zw *= Math.exp(-dt / TU.zwT); if (!R.ruch && R.w < 0.05) { R.zw = 0; R.kn = 0; }
    const dz = (R.dz = damp(R.dz, st((R.zw - 1.05) / 0.7), 10, dt));
    // aR: kierunek ruchu względem postaci (0 = przód, w lewo dodatni). Nogi biegną przodem do 115° od przodu, dalej tyłem. Po zwrocie w bok biegną chwilę tyłem;
    // gdy ruch w tę samą stronę trwa dłużej, biodra obracają się na właściwą stronę.
    const aR = (R.aR = hs > 0.3 ? Math.atan2(-vx, -vz) : R.aR), aB = Math.abs(aR);
    // Kierunek z klawiszy (względem postaci). Gdy gracz skręca o mniej niż ok. 100° (np. z biegu tyłem w bok), nogi wybierają bieg przodem albo tyłem od razu
    // według kierunku, w który postać zaraz pobiegnie, a nie dopiero wtedy, gdy prędkość zdąży się tam obrócić: biodra skręcają prosto na właściwą stronę,
    // bez wychylenia w przeciwną. Zmiana o więcej niż 100° to zwrot (lustro wyżej) i liczy się dalej z prędkości. Dotyczy to skrętu po dłuższym biegu
    // w jedną stronę (R.kOK: poprzedni kierunek trzymany co najmniej 0,45 s); przy szybkim przełączaniu kierunków nogi zmieniają bieg przodem/tyłem
    // dopiero za prędkością, więc biodra nie latają z boku na bok przy każdym kliknięciu.
    const kwx = p.wx == null ? 0 : p.wx * cs - p.wz * sn, kwz = p.wx == null ? 0 : p.wx * sn + p.wz * cs, jestK = kwx * kwx + kwz * kwz > 0.25, aK = Math.atan2(-kwx, -kwz);
    // Zmiana kierunku w dwóch ruchach palców (W -> W+A -> A w ciągu 0,12 s) liczy się jako jeden skręt: ocena, czy poprzedni kierunek był trzymany długo, zostaje z pierwszego ruchu.
    const zmK = jestK !== R.jK || jestK && Math.abs(kat(aK - R.aKp)) > 0.2;
    if (zmK) { if (R.tK > 0.12) R.kOK = R.tK > 0.45; R.tK = 0; } R.tK += dt; R.jK = jestK; R.aKp = aK;
    // Zwrot lewo-prawo po dłuższym biegu: biodra przechodzą na nową stronę od razu (zwD), razem z odbiciem i pierwszym krokiem. Wcześniej postać biegła po zwrocie
    // 0,6 s tyłem, a dopiero potem obracała biodra, z krokami przyspieszonymi do 7 na sekundę. Przy szybkim A-D-A-D biodra czekają, aż kierunek utrzyma się chwilę (zwD2).
    const wK = jestK && R.kOK && Math.cos(aK - aR) > -0.17, aBK = wK ? Math.abs(aK) : aB;
    if (zmiana && R.ruch) R.kier = aB > 1.75 ? -1 : 1; else if (R.ruch && hs > 0.6 && (R.kier > 0 ? aBK > 2.0 : aBK < 1.14 || aBK < 1.75 && (hs > 3 || wK || R.kOK && cr < 0.3) && (R.zw < TU.zwP || R.tK > (cr > 0.3 ? 9 : R.kOK ? TU.zwD : TU.zwD2)))) R.kier = -R.kier;
    // hw: prędkość do doboru klipów i rytmu (rośnie od razu, opada powoli), hk: do długości kroku. Przy nagłej zmianie kierunku prędkość spada na chwilę do zera,
    // a nogi mają wtedy dalej biec, nie przeskakiwać na moment do chodu.
    const hw = (R.hw = damp(R.hw, hs, hs > R.hw ? 30 : 8, dt)), hk = (R.hk = damp(R.hk, hs, 14, dt)), hc = (R.hc = damp(R.hc, hs, hs > R.hc ? 12 : 8, dt));
    // R.w: ile w pozie jest ruchu (0 = stoi, 1 = idzie); narasta i opada łagodnie, bez szarpnięcia w pierwszej klatce
    R.w = S.w.x = clamp(krokSpr(S.w, R.ruch && !p.slide ? 1 : 0, R.ruch ? 2.6 : 1.9, 1, dt), 0, 1); const wf = R.ruch ? 1 : 0, w = R.w * (1 - sl);
    const dy = R.yaw == null ? 0 : clamp(kat(p.yaw - R.yaw), -0.6, 0.6); R.yaw = p.yaw; S.skret.x = clamp(S.skret.x - dy, -0.7, 0.7); const zal = krokSpr(S.skret, 0, 1.7, 0.72, dt); R.yv = damp(R.yv, dt > 0 ? clamp(dy / dt, -7, 7) : 0, 8, dt);
    const bieg = (R.bieg = damp(R.bieg, st((hs - 4.3) / 1.3) * (1 - cr), 7, dt));
    // rodzaj kroku z prędkości: chód -> bieg -> sprint. hp: prędkość z podtrzymaniem; przy nagłym zwrocie w kucaniu prędkość spada na moment do zera,
    // a postać ma wtedy dalej biec w kucaniu, nie przysiadać na chwilę do skradania (wSk).
    const tyl = (R.tyl = damp(R.tyl, R.kier < 0 && R.ruch ? 1 : 0, 9, dt)), tylK = (R.tylK = damp(R.tylK, R.kier < 0 && R.ruch ? 1 : 0, 9, dt)), a1 = clamp((hw - 0.3) / 0.5, 0, 1), b1 = clamp((hc - 4.5) / 1.1, 0, 1), wc = 1 - a1, wt = a1 * (1 - b1), ws = b1, hp = (R.hp = R.ruch ? Math.max(hs, R.hp - 6 * dt) : hs), wSk = (R.wSk = damp(R.wSk == null ? 1 : R.wSk, 1 - st((hp - 0.7) / 0.9), 9, dt)), sk = cr * wSk;
    // Tr: czas dwóch kroków w biegu. Dg: jaką część cyklu stopa stoi na ziemi. limit: najdłuższa droga stopy po ziemi w jednym kroku;
    // przy większej prędkości podpora się skraca, zamiast wydłużać krok.
    // W bok i po skosie tempo kroków jest takie samo jak do przodu (bokT = 1; tak wyszło z pomiaru nagrania Fortnite: ok. 3,8 kroku/s po skosie);
    // tylko w kucaniu kroki bokiem zostają krótsze i szybsze (bokTk, limBk), a w tył kroki są o 10% szybsze (tylT).
    // ust: jak długo postać biegnie już w jedną stronę (0 = dopiero ruszyła albo zmieniła kierunek, 1 = równy bieg). Niższe unoszenie stóp, wolniejsze kroki w bok i kołysanie
    // bioder w poprzek ruchu wchodzą dopiero w równym biegu. Przy szybkim stukaniu A, D stopy mijają się tuż obok siebie i te zmiany zbliżały nogi do siebie.
    const ust = (R.ust = damp(R.ust || 0, R.ruch && R.tK > TU.ustT ? 1 : 0, TU.ustV, dt));
    const bokiem = (R.bokF = damp(R.bokF, hs > 0.6 ? Math.abs(vx) / hs : R.bokF, 8, dt)) * R.w, us = ws / (wt + ws || 1e-6), tempoC = clamp(hk / K.chod.v, 0.75, 1.38), tylP = tyl * st((0.93 - R.bokF) / 0.18), tylS = clamp(krokSpr(S.ty, tylP, TU.tylHz, 1, dt), 0, 1);
    const Tr = lerp(clamp(TU.TrA - TU.TrB * hw, TU.TrMin, TU.TrMax), TU.TrS, us) * lerp(1, lerp(TU.bokT * lerp(1, TU.bokTb, ust * st((bokiem - 0.75) / 0.2)), TU.bokTk, cr), bokiem) * lerp(1, TU.tylT, tyl) * lerp(1, TU.TrK, cr), okresR = wc * K.chod.czas / tempoC + (1 - wc) * Tr;
    const limit = lerp(TU.limJ, TU.limS, us) * lerp(1, lerp(TU.limB, TU.limBk, cr), bokiem) * lerp(1, TU.limK, cr) * lerp(1, TU.tylL, tyl), Dg = wc * TU.DgC + (1 - wc) * clamp(limit / Math.max(hw * okresR, 0.01), 0.13, clamp(TU.DgA - TU.DgB * hw, TU.DgMin, TU.DgMax) + TU.DgK * cr);
    // Dreptanie także wtedy, gdy krok idzie w poprzek bioder (biodra obracają się na drugą stronę, nagły skręt): kroki szybkie i krótkie, żeby stopy nie musiały się mijać.
    const sz = (R.sz = damp(R.sz, R.ruch ? st((hs * Dg * okresR / 2 * Math.abs(Math.sin(aR - S.th.x)) - TU.szA) / TU.szB) : 0, 12, dt)), szd = Math.max(dz, sz);
    // Przy obrocie bioder kroki prawie nie przyspieszają (dzKs), a przy szybkim przełączaniu A-D tylko lekko (dzK): większe przyspieszenie wyglądało jak przebieranie nogami.
    const tempoK = clamp(hk / K.skrada.v, 0.75, 1.38), okres = lerp(okresR, K.skrada.czas / tempoK, sk) / (1 + Math.max(lerp(TU.dzK, 0.7, cr) * dz, lerp(TU.dzKs, 0.7, cr) * sz));
    // start: przy ruchu do przodu i do tyłu pierwsza rusza noga, która jest dalej z tyłu; przy ruchu w bok ta od strony ruchu (krok odstawny), żeby nogi się nie skrzyżowały
    if (zmiana && R.ruch && w0 < 0.25) R.phW = R.ph = (ost[1].z - ost[0].z) * vz - (ost[1].x - ost[0].x) * vx < 0 ? 0.55 : 0.05;
    if (hs > 0.2) { const dp = dt / okres * (p.onGround ? 1 : 0.3); R.ph = (R.ph + dp) % 1; R.phW = (R.phW + dp) % 1; }
    // skok: przy odbiciu zapamiętana noga prowadząca (ta bardziej z przodu); przy lądowaniu w biegu rytm ustawia się tak, że ta noga właśnie staje na ziemi, a druga robi krok.
    // W biegu tyłem pierwsza staje druga noga (ta wyprostowana, z tyłu), bo to ona jest wtedy z przodu w kierunku ruchu.
    const lot = !p.onGround, laduje = p.onGround && R.lot, cA = Math.cos(R.as || 0), sA = Math.sin(R.as || 0); if (lot && !R.lot) { R.tlot = 0; R.lead = ost[0].x * sA + ost[0].z * cA < ost[1].x * sA + ost[1].z * cA ? 0 : 1; } if (lot) R.tlot += dt; R.lot = lot;
    if (laduje && R.ruch) R.phW = R.ph = (FA + ((R.kier > 0 ? R.lead : 1 - R.lead) ? 0 : 0.5) - Dg / 2 + 1.012) % 1; p.walkPhase = R.phW * TAU;
    // Zatrzymanie nóg zaczyna się w chwili puszczenia klawiszy (ham), a nie dopiero wtedy, gdy ciało stanie: noga w powietrzu od razu leci tam, gdzie będzie stała,
    // a ta, która stoi, zostaje na ziemi i przyjmuje hamowanie. Klawisz wciśnięty w trakcie przerywa to i nogi wracają do biegu z miejsca, w którym są.
    // Zatrzymanie bez puszczenia klawiszy (np. o ścianę) i lądowanie w miejscu zaczynają je tak jak dawniej.
    // Wznowienie biegu w trakcie zatrzymania (klawisz wciśnięty, zanim nogi stanęły). Rytm kroków i ruch ciała biegną dalej bez zmiany (inaczej biodra i tułów szarpały),
    // a każda stopa wraca do biegu z tego, co właśnie robi (g.wzn): 1 = stała na ziemi, 2 = była w powietrzu. Dalszy ciąg jest przy krokach niżej.
    if (R.stop && (lot || (R.stop.ham ? (tvx || tvz) && R.ruch || sl >= 0.05 : R.ruch))) {
      if (!lot && sl < 0.05) for (let i = 0; i < 2; i++) { const n = R.stop.n[i], g = stopa[i]; if (!n) continue; const wPow = n.f === 1 && n.by > PALEC + 0.012; g.m = 0; g.wcz = 0; g.zl = wPow ? 1 : 0; g.wzn = wPow ? 2 : 1; g.wo = 1; g.wos = 0; g.pch = g.pr = g.pm = g.qr = g.tp = 0; }
      R.stop = null;
    }
    const hamuje = R.ruch && p.onGround && tvr > 0 && !tvx && !tvz && sl < 0.05;
    // Gdy przy puszczeniu klawiszy noga w locie właśnie mija stojącą (bieg w bok, stopy tuż obok siebie), a jej miejsce w postawie leży za tamtą stopą,
    // zatrzymanie zaczyna się kilka klatek później (najwyżej stCz sekundy): noga najpierw kończy mijanie tak jak w biegu. Od razu musiałaby zawrócić
    // w locie przez stojącą stopę, a na ominięcie jej bokiem nie ma już czasu.
    let czek = false;
    if (hamuje && !R.stop && !lot && !laduje && TU.stCz > 0 && (R.czk || 0) < TU.stCz) {
      for (let i = 0; i < 2 && !czek; i++) {
        const g = stopa[i], o = stopa[1 - i]; if (!(g.m === 1 || g.m === 3) || o.m === 1 || o.m === 3 || g.dx == null || o.dx == null) continue;
        // miejsce kostki w postawie (stojącej albo kucanej) tam, gdzie ciało się zatrzyma
        const lx = i ? -0.18 : lerp(0.14, 0.15, cr), lz = i ? lerp(-0.14, -0.20, cr) : 0.20, ex = p.pos.x + p.vel.x / tvr + lx * cs + lz * sn - g.dx, ez = p.pos.z + p.vel.z / tvr - lx * sn + lz * cs - g.dz;
        const el = Math.hypot(ex, ez), rx = o.dx - g.dx, rz = o.dz - g.dz; if (el < 0.05 || Math.hypot(rx, rz) > TU.stCr) continue;
        const al = (rx * ex + rz * ez) / el; czek = al > 0 && al < el && Math.abs(rx * ez - rz * ex) / el < TU.stCb;
      }
    }
    R.czk = hamuje && !R.stop ? (R.czk || 0) + (czek ? dt : 0) : 0;
    const tworz = !lot && (laduje ? !R.ruch || hamuje : !R.stop && (hamuje && !czek || zmiana && !R.ruch));
    // FA: miejsce w cyklu, w którym lewa stopa jest w połowie podpory (prawa pół cyklu dalej). Klipy dają ruch bioder i tułowia (w biegu do tyłu grają wstecz),
    // a postawę i skok także w nogach; kroki w chodzie i biegu liczy kod niżej.
    const wr = R.w * (1 - air), wn = 1 - wr, dF = R.ph - FA, T = R.czas, spocz = [K.bron, T / K.bron.czas, (1 - R.w) * (1 - air)], wPow = [K.skok, T / K.skok.czas, air], lista = [spocz, wPow];
    for (const [nz, wk] of [['chod', wc], ['trucht', wt], ['sprint', ws]]) lista.push([K[nz], 2 + KT[nz].uc + dF, wr * wk * (1 - tylK)], [K[nz], 2 + KT[nz].uc - dF, wr * wk * tylK]);
    mieszaj(lista, PL); if (wn > 1e-3) { mieszaj([spocz, wPow], PN); nogi(mieszaj([[K.bron, T / K.bron.czas, 1]], PN2), FL); } else if (R.stop || tworz) nogi(mieszaj([[K.bron, T / K.bron.czas, 1]], PN2), FL);
    // cel stóp przy zatrzymaniu w kucaniu: sama postawa kucana (FK); w FC jest jeszcze domieszka klipu skradania, która w trakcie zatrzymania się zmienia
    if ((R.stop || tworz) && R.cr > 0.002) nogi(mieszaj([[K.kuca, T / K.kuca.czas, 1]], PN2), FK);
    const crW = cr * (1 - R.w * (1 - wSk));
    if (cr > 0.002) { mieszaj([[K.kuca, T / K.kuca.czas, 1 - R.w * wSk], [K.skrada, 2 + FA + dF + K.skrada.sync, R.w * wSk * (1 - tylK)], [K.skrada, 2 + FA - dF + K.skrada.sync, R.w * wSk * tylK]], PC); nogi(PC, FC); for (let o = 0; o < REC; o++) PF[o] = PL[o] + (PC[o] - PL[o]) * cr; } else PF.set(PL);
    // Obrót w miejscu: stopy stoją na ziemi (każda pamięta swój kąt na świecie, R.sy), a po większym skręcie przestawiają się dwoma krokami, jedna po drugiej.
    // Pierwsza rusza stopa od strony skrętu. Stopa obraca się tylko wtedy, gdy jest uniesiona; ta, która stoi, nie ślizga się po ziemi.
    // ob: średni kąt stóp względem postaci (za nim idą biodra), oF: kąt każdej stopy.
    if (R.sy == null || w > 0.3 || air > 0.3 || sl > 0.3) { R.sy = [p.yaw, p.yaw]; R.tik = 0; }
    const oF = [kat(R.sy[0] - p.yaw), kat(R.sy[1] - p.yaw)];
    // Krok ma łagodny początek i koniec (stopa rusza i staje bez poślizgu) i kończy się dokładnie w kierunku, w który postać patrzy w chwili postawienia stopy.
    if (!R.tik && Math.abs(oF[0] + oF[1]) > 2 * TU.obrot) { R.tik = 1e-4; R.tikN = oF[0] + oF[1] > 0 ? 0 : 1; R.tikO = oF[R.tikN]; R.tikH = 0; }
    if (R.tik) {
      R.tik = Math.min(1, R.tik + dt / TU.obrotT); const dr = R.tik > 0.5; if (dr && !R.tikH) { R.tikH = 1; R.sy[R.tikN] = p.yaw; oF[R.tikN] = 0; R.tikO = oF[1 - R.tikN]; }
      const n = dr ? 1 - R.tikN : R.tikN, a = dr ? R.tik * 2 - 1 : R.tik * 2; R.sy[n] = p.yaw + R.tikO * (1 - a * a * (3 - 2 * a)); oF[n] = kat(R.sy[n] - p.yaw); if (R.tik >= 1) R.tik = 0;
    }
    for (let i = 0; i < 2; i++) if (Math.abs(oF[i]) > 1.1) { oF[i] = Math.sign(oF[i]) * 1.1; R.sy[i] = p.yaw + oF[i]; }
    const ob = (oF[0] + oF[1]) / 2;
    // Kierunek ruchu: biodra, kolana, stopy i tory stóp skręcają się razem, o jeden wspólny kąt th. Przy ruchu po skosie prawie w kierunku ruchu, przy ruchu w bok
    // tylko częściowo (tułów nie skręci się bardziej), a kroki i tak idą wzdłuż prawdziwej prędkości. Kąt dogania kierunek na sprężynie: szybkie zmiany A-D-A-D
    // nie przerzucają nóg z boku na bok, tylko lekko kołyszą biodrami.
    const AfC = skos(R.kier > 0 ? (wK ? aK + kat(aR - aK) : aR) : wK ? kat(aK + Math.PI) + kat(aR - aK) : kat(aR + Math.PI)) * (1 - TU.dzTh * dz), thP = S.th.x; let th0 = krokSpr(S.th, R.stop ? (TU.stHp > 0 ? ob + R.stop.thS * (1 - R.stop.pg) : ob) : R.ruch ? AfC : ob, R.stop ? TU.stTh : lerp(TU.thHz, 2, cr), 1, dt);
    // Przy zatrzymaniu biodra wracają przodem razem z krokami do postawy (stHp): skręt z biegu (R.stop.thS) znika w takim stopniu, w jakim stopy doszły już
    // na swoje miejsca (R.stop.pg = średni postęp obu kroków). Biodra są więc zawsze ustawione tak jak stopy. Gdy wracały same, za wolno, stopy stały już przodem,
    // a biodra były jeszcze skręcone w stronę biegu (po biegu w bok o 68°) i kolana schodziły się ze sobą; gdy wracały same, od razu, kończyły obrót, zanim nogi
    // się minęły, i kolano tylnej nogi wchodziło w łydkę przedniej. Sprężyna (stTh) tylko wygładza.
    // Biodra nie obracają się szybciej, niż nogi nadążają przestawiać kroki: przy zmianie strony biegu w bok (obrót o ponad 130°) trwa to dwa kroki zamiast jednego,
    // więc stopy lądują po kolei w zasięgu nogi i postać nie traci podparcia. Zwykły skręt o 90° jest wolniejszy od tej granicy i nic się w nim nie zmienia.
    const thM = lerp(TU.thMax, 5.5, cr);
    if (R.ruch && !R.stop && Math.abs(th0 - thP) > thM * dt) { th0 = S.th.x = thP + Math.sign(th0 - thP) * thM * dt; S.th.v = clamp(S.th.v, -thM, thM); }
    // Biodra idą za stopami: kąt nie obraca się dalej, jeśli przy nowym kącie stopy stałyby na krzyż (prawa po lewej stronie lewej, blisko siebie). Czeka, aż stopy
    // zrobią krok, więc obrót o duży kąt (zmiana strony biegu w bok) idzie etapami, razem z krokami.
    // Tak samo przy zatrzymaniu (stHk): biodra wracają przodem dopiero wtedy, gdy nogi już się minęły. Gdy wracały od razu, stopy, które jeszcze się mijały,
    // ustawiały się względem bioder jedna za drugą i kolano tylnej nogi wchodziło w łydkę przedniej.
    if ((R.stop ? TU.stHk > 0 : R.ruch && R.w > 0.5) && p.onGround) {
      const ex = ost[0].x - ost[1].x, ez = ost[0].z - ost[1].z, nar = (t) => { const c = Math.cos(t), s2 = Math.sin(t), f = (-ex * s2 - ez * c) / TU.nkF; return TU.nkS * (1 - f * f * f * f) - (ex * c - ez * s2); }, kk = clamp(1 - (nar(th0) - Math.max(nar(thP), 0)) / 0.03, 0, 1);
      if (kk < 1) { th0 = S.th.x = thP + (th0 - thP) * kk; S.th.v *= kk; }
    }
    const thV = (R.thV = damp(R.thV, th0, 25, dt)), As = wf ? th0 : ob, Ao = lerp(ob, th0, R.w), Ak = lerp(ob, th0 * 0.95, R.w), pelYaw = lerp(ob * 0.85, thV * TU.pelTh + zal * 0.3, R.w), ca = Math.cos(As), sa = Math.sin(As); R.as = As;
    // rytm kroków w tułowiu i broni: barki skręcają się przeciwnie do bioder, tułów lekko kiwa się przy każdym lądowaniu; celowanie i strzał to uspokajają.
    // W biegu tyłem (tylK) ten rytm idzie wstecz, tak jak klipy, więc przy zwrocie tułów nie przeskakuje.
    const th = TAU * dF, faz = (f, a) => (1 - tylK) * Math.cos(f * th + a) + tylK * Math.cos(a - f * th), spok = 1 - 0.7 * Math.max(p.ads || 0, R.cel > 0 ? 1 : 0), wO = wr * (1 - sl) * spok, oY = faz(1, TU.yawP) * wO, oR = Math.cos(th) * wO, oN = faz(2, -TU.nodP) * wO, oN2 = faz(2, -TU.nodP - 0.5) * wO;
    // Biodra w biegu idą torem z fizyki kroku: w podporze gładko w dół i w górę (noga ugina się i odbija), w locie łukiem jak rzucone ciało.
    // Na styku podpory i lotu prędkość jest ta sama, więc nic nie szarpie. W chodzie biodra są najwyżej nad stopą.
    // pochylenie idzie za prędkością płynnie także przy zwrocie (R.vx, R.vz przeskakują wtedy w jednej klatce, a z nimi szarpała głowa)
    const przod = (R.prz = damp(R.prz, clamp(-vz / 5.8, -1, 1), 14, dt)), bok = (R.bkk = damp(R.bkk, clamp(vx / 5.8, -1, 1), 14, dt)), pochyl = przod > 0 ? przod * (TU.leanJ * w + TU.leanS * bieg) : przod * TU.leanB * w * (1 - tylS);
    const u2 = dF - Math.round(dF * 2) / 2, aU = Math.abs(u2), Tst = Dg * okres, tf = Math.max(0, (0.5 - Dg) * okres), v0 = Math.min(TU.grav * tf / 2, Math.sqrt(2 * TU.grav * TU.bMax), TU.bMax * Math.PI / Tst) * (1 - TU.bokY * st((R.bokF - 0.75) / 0.2) * R.w * ust), tl = (aU - Dg / 2) * okres;
    const yB = (aU < Dg / 2 ? -v0 * Tst / Math.PI * Math.cos(Math.PI * u2 / Dg) : tf > 1e-4 ? tl * v0 * (1 - tl / tf) : 0) + wc * 0.012 * Math.cos(2 * th);
    // po zatrzymaniu kołysanie bioder z biegu wygasa płynnie (rytm kroków zmienia się wtedy z biegu na chód i samo kołysanie znikłoby w dwie klatki)
    // Gdy bieg rusza znowu, zanim poprzedni wygasł (krótkie stuknięcia klawisza), różnica między wygaszanym kołysaniem a nowym znika płynnie (yBo):
    // inaczej biodra przeskakiwały w jednej klatce o ok. 2 cm.
    R.yBo = zmiana && R.ruch ? R.yB - yB : damp(R.yBo || 0, 0, 12, dt);
    // Po zatrzymaniu kołysanie nie urywa się w pół ruchu: biodra jadą dalej z prędkością z ostatniej klatki biegu i wracają na sprężynie (ybHz).
    // Wcześniej ich prędkość zmieniała się w jednej klatce (np. z 1 cm w dół na 0,2 cm w górę) i ok. 0,15 s po puszczeniu klawiszy było widać szarpnięcie.
    if (R.yBr && !R.ruch) { S.yb.x = R.yB; S.yb.v = R.yBv || 0; }
    // Przy zwrocie rytm kroków staje na jedną klatkę (prędkość przechodzi przez zero) i rusza w drugą stronę, a przy ponownym starcie podskok włącza się nagle.
    // Biodra dostawały wtedy kopnięcie w pionie. Przyspieszenie podskoku ma więc granicę (zwA, tyle co w zwykłym kroku): nadmiar przejmuje sprężyna (S.yz) i oddaje go w kilku klatkach.
    const ySu = yB + R.yBo, yBu = dt > 0 && R.ySu != null ? (ySu - R.ySu) / dt : 0; R.ySu = ySu;
    if (R.ruch && !zmiana && R.yBr && dt > 0 && cr < 0.3) { const dV = yBu - R.yBu; S.yz.v = clamp(S.yz.v - (dV - clamp(dV, -TU.zwA * dt, TU.zwA * dt)), -2, 2); }
    R.yBu = yBu; const yZw = krokSpr(S.yz, 0, TU.zwHz, 1, dt);
    const yBp = R.yB, yBw = (R.yB = R.ruch ? yB + R.yBo + yZw : krokSpr(S.yb, yB, TU.ybHz, 1, dt));
    R.yBr = R.ruch; R.yBv = dt > 0 ? (yBw - yBp) / dt : 0;
    // Wysokość bioder w kucaniu: w biegu są o ok. 17 cm wyżej niż w staniu. Po puszczeniu klawiszy opadają razem z hamowaniem, od razu i na sprężynie (bkHz).
    // Wcześniej czekały, aż ruch uzna się za zakończony (ok. 0,13 s), i ruszały skokiem: 2,3 cm w jednej klatce.
    // Gdy klawisze wracają (bkF), cel rośnie płynnie, najwyżej bkR na sekundę albo tak szybko, jak przybywa prędkości: bez skoku w chwili naciśnięcia.
    // W górę biodra idą ciasno za celem (bkHzG) i z jego prędkością (bkV), razem z pierwszym krokiem: gdy zostawały nisko, stopa szarpała przy pierwszym odbiciu.
    // W dół idą wolniej (bkHz) i bez prędkości celu: cel spada w 0,07 s, biodra mają opadać łagodnie.
    // Przyspieszenie bioder ma granicę (bkA): gdy bieg wraca w trakcie opadania (krótkie puszczenie klawisza, zwrot), biodra zawracają łagodnie.
    // Bez tej granicy przeskakiwały z opadania na szybkie podnoszenie w jednej klatce (2 cm). Uwaga: krokSpr rozjeżdża się przy częstotliwości powyżej ok. 12 Hz.
    const fH = st((hs - 0.7) / 0.9); R.bkF = tvr > 0 && !tvx && !tvz ? fH : Math.max(fH, Math.min(1, (R.bkF == null ? 1 : R.bkF) + TU.bkR * dt));
    const bkC = R.w * Math.min(1 - wSk, R.bkF), bkG = bkC > S.bk.x, bkV = bkG && dt > 0 && R.bkCp != null ? TU.bkFf * (bkC - R.bkCp) / dt : 0; R.bkCp = bkC;
    const biegK = krokSpr(S.bk, bkC, bkG ? TU.bkHzG : TU.bkHz, 1, dt, TU.bkA, bkV);
    const ugiecie = krokSpr(S.lad, p.land, TU.ladHz, 0.55, dt), odch = wr * yBw / SK * (1 - 0.5 * szd), plY = (wn > 1e-3 ? wn * PN[PZ + 1] : 0) + wr * (wc * K.chod.my + (1 - wc) * (lerp(TU.hipJ, TU.hipS, us) + TU.hipT * tylS)) + odch, py0 = lerp(plY, lerp(PC[PZ + 1], TU.hipK + odch * 0.6, biegK), cr), opadM = lerp(-py0 + (TU.ladA * ugiecie + dip) / SK, 0.42 / SK, sl);
    // Kołysanie bioder w bok: w biegu biodra są nad nogą, która właśnie stoi na ziemi (liczone z rytmu kroków), a z klipu zostaje część
    // Kołysanie idzie w poprzek ruchu, a nie zawsze w bok postaci: osK = kierunek biegu nóg względem postaci (odwrócenie wzoru skos() z kąta bioder thV).
    // Wcześniej przy ruchu w bok (A, D) biodra i głowa kołysały się wzdłuż ruchu (3,5 i 7 cm do przodu i do tyłu co krok), jakby postać szarpała i utykała.
    const osA = TU.krab / 2.468, osK = TU.kolO * ust * R.w * Math.sign(thV) * (1 - Math.sqrt(Math.max(0.2, 1 - 4 * osA * Math.abs(thV)))) / (2 * osA), osC = Math.cos(osK), osS = Math.sin(osK);
    const bokM = PF[PZ] * lerp(1, TU.bokK, wr) - TU.bokA * oR / SK;
    // Postawa żyje: oddech (klatka i barki lekko w górę i w tył, broń idzie za nimi) i powolne przenoszenie ciężaru z nogi na nogę. Przy celowaniu i strzale słabnie.
    const wI = (1 - R.w) * (1 - air) * (1 - sl) * TU.oddA * (1 - 0.6 * Math.max(p.ads || 0, R.cel > 0 ? 1 : 0)), bt = TAU * T / TU.oddT, odd = (Math.sin(bt) + 0.22 * Math.sin(2 * bt + 0.7)) * wI, kol = (Math.sin(TAU * T / TU.kolT) + 0.3 * Math.sin(TAU * T / (TU.kolT * 0.37) + 1.3)) * wI;
    B.pelvis.position.set(pelx + bokM * osC + 0.007 * kol / SK, pel0 - opadM + 0.0022 * odd / SK, pelz + PF[PZ + 2] - bokM * osS + 0.10 * sl / SK); B.pelvis.quaternion.setFromAxisAngle(OY, pelYaw - TU.pelYawA * faz(1, 0.85) * wO).multiply(qy.setFromAxisAngle(OX, 0.55 * sl + (0.14 * tyl * (1 - tylS) + TU.pelTyl * tylS) * w - TU.pelLean * pochyl * (1 - sl))).multiply(qa.set(PF[0], PF[1], PF[2], PF[3]));
    // tułów: ruch z klipu, ale klatka i głowa trzymają się celownika
    // W biegu w bok ciało pochyla się w stronę ruchu całe, razem z biodrami (pelBok), a nie tylko od pasa w górę.
    B.pelvis.quaternion.premultiply(qy.setFromAxisAngle(OZ, -bok * TU.leanBok * TU.pelBok * ust * (1 - sl)));
    const sprP = krokSpr(S.przod, R.az * 0.20, 2.3, 0.5, dt), sprB = krokSpr(S.bok, -bok * TU.leanBok - R.ax * 0.14 + R.yv * hs * 0.0035, 2.1, 0.55, dt);
    R.cel = bron.celuje ? 0.55 : Math.max(0, R.cel - dt); R.sprint = damp(R.sprint, R.cel > 0 || air > 0.6 ? 0 : bieg * clamp(-vz / (hs || 1) * 1.6 - 0.4, 0, 1), R.cel > 0 ? 18 : 7, dt); const sp = R.sprint * (1 - sl);
    for (const [n2, o] of [['spine_01', 4], ['spine_02', 8]]) B[n2].quaternion.set(PF[o], PF[o + 1], PF[o + 2], PF[o + 3]).premultiply(qy.setFromAxisAngle(OY, -pelYaw * 0.5));
    B.spine_03.quaternion.set(PF[12], PF[13], PF[14], PF[15]); B.neck_01.quaternion.set(PF[16], PF[17], PF[18], PF[19]); B.head.quaternion.set(PF[20], PF[21], PF[22], PF[23]);
    H.root.updateWorldMatrix(true, true); tilt.getWorldQuaternion(kq);
    const skB = lerp(TU.klTh, TU.klThL, st(thV / 0.8)) * thV * R.w, skret = lerp(-0.50, -0.20, sp) + zal * 0.2 + skB, wEa = st((p.vel.y - 3) / 2.5), wLa = st((-p.vel.y - 1) / 3), lotP = (R.lotP = damp(R.lotP || 0, p.onGround ? 0 : 0.07 * wEa - 0.045 * (1 - wEa) * (1 - wLa) + 0.05 * wLa, 13, dt)), klatka = p.pitch * 0.36 - pochyl - lerp(TU.klTyl, TU.klTylK, cr) * tylS * w + sprP - 0.26 * cr - 0.14 * ugiecie - 0.011 * odd - lotP;
    // skręt klatki za biodrami: w lewo większy (klThL), bo z bronią klatka stoi obrócona w prawo i przy A plecy były skręcone o ponad 60°
    // Osie przechyłu i kiwania liczą się od klatki już obróconej (skB, skret), żeby kołysanie szło w poprzek ruchu, a pochylenie dokładnie w jego stronę.
    const rolK = TU.rollA * (1 - 0.45 * cr) * oR, kC = Math.cos(osK - skB), kS = Math.sin(osK - skB);
    // w klipach biegu klatka mocno się buja (skręt do 54°, przechył do 27°): z bronią w rękach zostaje z tego niewiele, reszta trzyma się celownika
    q.setFromEuler(eu.set(klatka - TU.nodA * oN * kC + rolK * kS - sprB * Math.sin(skret), skret + TU.yawA * oY + 0.008 * kol, sprB * Math.cos(skret) + rolK * kC + TU.nodA * oN * kS + 0.012 * kol)).premultiply(kq);
    B.spine_03.getWorldQuaternion(qa).slerp(q, lerp(lerp(0.62, 0.86, w), 0.70, sp));
    // skręt i pochylenie między biodrami a klatką rozłożone równo na trzy kręgi: plecy wyginają się łukiem, a nie łamią pod klatką
    B.pelvis.getWorldQuaternion(qp).invert(); qa.premultiply(qp); q.identity().slerp(qa, 1 / 3); B.spine_01.quaternion.copy(q); B.spine_02.quaternion.copy(q); B.spine_03.quaternion.copy(q); B.spine_01.updateWorldMatrix(false, true);
    q.setFromEuler(eu.set(p.pitch * 0.55 - 0.03 * bieg, -zal * 0.25, sprB * 0.3)).premultiply(kq); B.head.getWorldQuaternion(qa).slerp(q, TU.glowa); B.neck_01.getWorldQuaternion(qp).invert(); B.head.quaternion.copy(qp).multiply(qa);
    // ---- nogi ----
    // Podpora: śródstopie stoi w jednym punkcie na świecie; gdy biodro wyprzedza stopę, pięta unosi się tyle, ile trzeba, żeby kolano nie prostowało się na sztywno.
    // Wymach: kostka leci gładkim łukiem z miejsca odbicia do miejsca, w którym ciało będzie przy następnym lądowaniu, więc rusza i ląduje bez szarpnięcia.
    // Równy bieg w bok, po skosie i w tył (skK: 0 = bieg prosto do przodu, start, zwrot albo dreptanie; 1 = równy bieg w inną stronę). Dopracowane 26.12.2026:
    // 1) Stopa hamuje w poziomie wcześniej (qB zamiast q): wcześniej dolatywała do ziemi jeszcze w ruchu i w biegu tyłem sunęła 15-30 cm tuż nad ziemią przed postawieniem.
    // 2) Odsunięcie stopy od drugiej nogi przy mijaniu (pch) zmienia prędkość stopniowo (przyspieszenie nkA, hamowanie nkAb): wcześniej stopa w locie skręcała w jednej klatce.
    // 3) W biegu dokładnie w bok biodra podskakują o bokY mniej, tyle co w biegu do przodu (było 7,8 cm, do przodu 5,9 cm).
    // 4) Po skosie w tył stopa unosi się tak samo jak prosto w tył (wcześniej o 2 cm niżej).
    // Bieg do przodu, starty, zwroty, stukanie A-D i zatrzymanie liczą się jak dotąd.
    const skK = ust * Math.max(tyl, st(R.bokF / 0.6)) * (1 - szd);
    const lockOK = TU.zam && p.onGround && sl < 0.05 && R.ruch && !R.stop, chodzi = R.w > 0.02 && R.ruch, gate = R.w < 0.999 ? st(R.w / 0.3) : 1;
    // tor stóp rozszerza się, gdy krok idzie w bok względem bioder (ruch w bok, zwroty): stopy mają wtedy miejsce, żeby się minąć bez krzyżowania nóg
       const tx = R.vx * (1 - TU.dzS * szd), tz = R.vz * (1 - TU.dzS * szd), pol2 = Dg * okres / 2, tor0 = wc * TU.tor + (1 - wc) * lerp(TU.torJ, TU.torS, us), torT = clamp(Math.max(Math.abs(tx * ca - tz * sa) * pol2 + TU.torZ, lerp(tor0, TU.torMax, szd)), tor0, TU.torMax), tor = (R.tor = damp(R.tor || tor0, torT, torT > (R.tor || tor0) ? 18 : 4, dt));
    // Bieg do tyłu (tylP: prosto w tył i po skosie, nie w bok). Wcześniej był lustrem biegu do przodu: stopa lądowała daleko za biodrami na prawie prostej nodze
    // (noga nie sięgała ziemi, stopa zawisała 5 cm nad nią i dopiero opadała), a w kucaniu wychodził z tego szeroki wykrok. Teraz podpora jest przesunięta do przodu
    // (zTyl, w kucaniu zTylK): stopa staje na palcach tuż za biodrami (fiLT2, pięta w górze, potem opada) i odbija się z przodu, a kolana zostają ugięte.
    // Biodra są trochę niżej (hipT), tułów lekko pochylony do przodu zamiast odchylony w tył (pelTyl, klTyl), w kucaniu stopa unosi się tak jak w biegu do przodu (liftTylK).
    // Postawa wchodzi i znika łagodnie (tylS, sprężyna tylHz), żeby dłoń i głowa nie szarpały przy zatrzymaniu. Tempo kroków i prędkość bez zmian.
    const zc = lerp(TU.zOff * clamp(hk / 4.3, 0, 1), TU.zOffT, tyl) * (1 - 0.5 * cr) + TU.zOffK * cr * (1 - tyl) + tylP * lerp(TU.zTyl, TU.zTylK, cr), cAo = Math.cos(Ao), sAo = Math.sin(Ao);
    // W równym biegu w bok pięta nie leci tak wysoko do tyłu jak w biegu do przodu (liftBok). W tył i w kucaniu krok jest już niski, tam bez zmian.
    const lift = (wc * TU.liftC + (1 - wc) * lerp(TU.liftJ, TU.liftS, us) * (1 + (TU.liftTyl - 1) * (tyl - tylP) + (lerp(TU.liftTyl, TU.liftTylK, cr) - 1) * tylP) * lerp(1, lerp(lerp(0.8, 1, tylP), TU.liftBok, ust * (1 - tyl) * (1 - cr)), bokiem)) * (1 - TU.liftK * cr) * clamp(hk / 2.5, 0.35, 1) * (1 - TU.dzL * szd), spk = lerp(lerp(TU.sp, 0.42, wc), lerp(0.5, TU.spT, tylP), tyl), vL = lerp(TU.vL, 0.3, wc), fiL = lerp(TU.fiL, lerp(TU.fiLT, TU.fiLT2, tylP), tyl) * (1 - bokiem);
    for (let i = 0; i < 2; i++) tilt.worldToLocal(B['thigh' + naz[i]].getWorldPosition(bio[i]));
    const pcx = (bio[0].x + bio[1].x) / 2, pcz = (bio[0].z + bio[1].z) / 2, dI = [(oF[0] - ob) * (1 - gate), (oF[1] - ob) * (1 - gate)];
    for (let i = 0; i < 2; i++) {
      const c = cel[i], kd = pol[i], qf = qst[i], k = i ? -1 : 1, g = stopa[i], Z = zam[i], ob2 = oB[i], m0 = g.m, tp0 = tryb[i];
      // Wznowienie biegu w trakcie hamowania (g.wo: 1 -> 0 przez wzT sekundy). Bieg od pierwszej klatki dociąga stopę do swojej pozy (do klipu postawy przy małej
      // wadze kroków, w kucaniu do klipu kucania, obróconych o skręt bioder), a hamowanie tego nie robi, więc stopa przeskakiwała w jednej klatce nawet o 15 cm.
      // Dlatego w pierwszej klatce zapamiętuje się, gdzie stopa była i jak była ustawiona (tu: ustawienie i kierunek kolana, niżej: miejsce), a różnica względem
      // tego, co chce bieg, znika płynnie.
      // (prędkość stopy też trzeba zapamiętać tutaj: kroki biegu niżej nadpisują g.vx, g.vy, g.vz)
      if (g.wo === 1 && !g.wos) { (g.woq || (g.woq = Q())).copy(qf); (g.wok || (g.wok = V())).copy(kd); g.wvx = g.vx || 0; g.wvy = g.vy || 0; g.wvz = g.vz || 0; }
      // stopa z klipu postawy (w locie nogi liczy kod niżej)
      if (wn > 1e-3) {
        cN.copy(FL.kos[i]).multiplyScalar(SK); cN.y += 0.007; const x0 = cN.x, z0 = cN.z, cI = Math.cos(As + dI[i]), sI = Math.sin(As + dI[i]); cN.x = x0 * cI + z0 * sI; cN.z = -x0 * sI + z0 * cI; kd.copy(FL.kol[i]).sub(FL.bio[i]).applyAxisAngle(OY, Ak + dI[i]); qf.copy(FL.qs[i]).premultiply(qy.setFromAxisAngle(OY, Ao + dI[i]));
        if (R.tik && (R.tik <= 0.5) === (i === R.tikN)) cN.y += Math.sin(Math.PI * (R.tik <= 0.5 ? R.tik * 2 : R.tik * 2 - 1)) * TU.obrotY;
        tv.copy(ob2).applyQuaternion(qf).add(cN); if (tv.y < PALEC) cN.y += PALEC - tv.y; if (cN.y < KOSTKA * 0.55) cN.y = KOSTKA * 0.55;
      } else { kd.set(0, -1, 0); qf.identity(); }
      // ui: miejsce tej stopy w cyklu liczone od środka jej podpory; rem: ile cyklu zostało do jej lądowania; s: postęp wymachu
      const du = dF - (i ? 0 : 0.5), ui = du - Math.round(du), wSt = Math.abs(ui) < Dg / 2, rem = (((-Dg / 2 - ui) % 1) + 1) % 1; tryb[i] = 0; if (!wSt) g.wcz = 0; Z.zl = Math.max(0, Z.zl - dt); if (g.m !== 1 && g.m !== 3) g.dfp = null;
      // Po wznowieniu biegu (g.wzn). Stopa, która stała (1): gdy rytm każe jej wylądować już za chwilę (do 0,11 s), nie robi w tym czasie skoku przez kilkanaście cm,
      // tylko zostaje podporą aż do swojej pory podpory; gdy ma więcej czasu, robi zwykły krok. Stopa, która była w powietrzu (2): nie zatrzymuje się w miejscu
      // w powietrzu, tylko dolatuje do ziemi (w porze podpory miękko pod ciało, w porze wymachu zwykłym krokiem) i dopiero przy ziemi staje.
      if (g.wzn === 1 && (wSt || rem * okres > 0.11 || lot)) g.wzn = 0; if (g.wzn === 2 && (g.y < KOSTKA + 0.035 || lot)) g.wzn = 0;
      if (lot) {
        // lot: tuż po odbiciu nogi są wyprostowane, przy szczycie podkurczone (prowadząca kolanem w przód), przed lądowaniem prostują się w dół, palcami do ziemi
        // W szczycie skoku nogi układają się jak w zatrzymanym kroku biegu: prowadząca kolanem w przód i niżej, druga zgięta z tyłu i wyżej (w skoku z miejsca prawie równo).
        // Przy skoku z miejsca nogi przed lądowaniem rozstawiają się od razu tak, jak stoją w postawie (stM), więc po lądowaniu nie muszą się poprawiać.
        const pr = i === R.lead, vy = p.vel.y, wE = st((vy - 3) / 2.5), wL = st((-vy - 1) / 3), as = clamp(hs / 3, 0.3, 1), zT = pr ? -(TU.skPz0 + TU.skPz1 * as) : TU.skTz0 + TU.skTz1 * as, yT = pr ? TU.skPy : TU.skTy, pT = pr ? TU.skPp : TU.skTp, stM = wL * (1 - st(hs / 1.5)) * (1 - cr);
        const z1 = lerp(zT + ((pr ? -0.04 : 0.14) * as - zT) * wE + ((R.kier > 0 ? (pr ? -0.10 : 0.04) * as - 0.02 : (pr ? -0.04 : 0.10) * as + 0.02) - zT) * wL, FL.kos[i].z * SK, stM), y1 = yT + ((pr ? 0.15 : 0.17) - yT) * wE + ((pr ? 0.135 : 0.145) - yT) * wL, pt = pT + (-0.9 - pT) * wE + (-0.3 - pT) * wL;
        const x1 = lerp(k * tor * 1.3, FL.kos[i].x * SK, stM), f = 1 - Math.exp(-(6 + 10 * clamp(R.tlot / 0.12, 0, 1)) * dt); tv.set(x1 * ca + z1 * sa, y1, -x1 * sa + z1 * ca); c.copy(ost[i]).lerp(tv, f); g.pit += (pt - g.pit) * f; g.yawL += kat(Ao - g.yawL) * f; g.m = 0; Z.on = false; tryb[i] = 3;
      }
      else if (!chodzi || R.stop || tworz) { c.copy(cN); g.m = 0; g.zl = 0; Z.on = false; g.wzn = 0; }
      else if (lockOK && (wSt || g.wzn === 1) && !g.wcz && g.wzn !== 2) {
        if (!Z.on) { const cw = Math.cos(g.wyaw), sw = Math.sin(g.wyaw), z1 = ob2.y * Math.sin(g.pit) + ob2.z * Math.cos(g.pit); Z.x = g.ax + ob2.x * cw + z1 * sw; Z.z = g.az - ob2.x * sw + z1 * cw; Z.yaw = g.wyaw; Z.f0 = g.pit; Z.kt = g.pit; Z.y0 = g.ay; Z.ty = Math.max(0.05, (g.ay - KOSTKA) / 1.5); Z.t = 0; Z.on = true; g.zl = 0; Z.pg = 9; }
        Z.t += dt; const rx = Z.x - p.pos.x, rz = Z.z - p.pos.z; let bx = rx * cs - rz * sn, bz = rx * sn + rz * cs; const r0 = Math.hypot(bx - k * 0.06, bz);
        // stopa nie zostaje dalej, niż sięga noga: wtedy sunie za ciałem
        const zM = TU.zamMax * (1 + TU.zamK * cr); if (r0 > zM) { const m = zM / r0; bx = k * 0.06 + (bx - k * 0.06) * m; bz *= m; Z.x = p.pos.x + bx * cs + bz * sn; Z.z = p.pos.z - bx * sn + bz * cs; }
        // Stopa stoi po swojej stronie bioder. Gdy ciało rusza nagle w bok (ostry skręt z biegu) i miałoby przejechać nad stopą od strony skrętu, stopa sunie po ziemi
        // razem z nim, zamiast zostać po złej stronie: wtedy druga noga nie miała gdzie stanąć, odstawała sztywno w bok i postać wisiała ćwierć sekundy bez podparcia.
        // W zwykłym biegu stopa nigdy nie jest tak blisko środka bioder, więc stoi w miejscu jak dotąd.
        { const brakS = TU.swoja - k * ((bx - pcx) * ca - (bz - pcz) * sa); if (brakS > 0) { bx += k * brakS * ca; bz -= k * brakS * sa; Z.x = p.pos.x + bx * cs + bz * sn; Z.z = p.pos.z - bx * sn + bz * cs; } }
        const yawF = kat(Z.yaw - p.yaw), fx = -Math.sin(yawF), fz = -Math.cos(yawF), hx = (bio[i].x - bx) * fx + (bio[i].z - bz) * fz, hy = bio[i].y - PALEC, hl = (bio[i].x - bx) * fz - (bio[i].z - bz) * fx, Lc = NOGA * TU.Lc;
        const psiG = Math.max(0, Math.acos(clamp((Lc * Lc - hl * hl - hx * hx - hy * hy - FLd * FLd) / (2 * FLd * Math.hypot(hx, hy)), -1, 1)) - Math.atan2(hy, hx) - FI0) * st((hx + 0.14) / 0.10), psiB = (TU.psiB + TU.psiK * cr) * clamp(2 * ui / Dg, 0, 1) ** 1.5 * (1 - tyl) * (1 - 0.5 * wc);
        const psi = Math.min(TU.psiMax, 0.5 * (psiG + psiB + Math.sqrt((psiG - psiB) ** 2 + 0.0025)) - 0.025), kt0 = lerp(Z.f0, -psi, st(Z.t / 0.07)), kt = (Z.kt = Z.zl > 0 ? clamp(kt0, Z.kt - 12 * dt, Z.kt + 12 * dt) : Math.min(kt0, Z.kt + 8 * dt)), y1 = ob2.y * Math.cos(kt) - ob2.z * Math.sin(kt), z1 = ob2.y * Math.sin(kt) + ob2.z * Math.cos(kt), cy2 = Math.cos(yawF), sy2 = Math.sin(yawF);
        c.set(bx - (ob2.x * cy2 + z1 * sy2), lerp(Z.y0, Math.max(PALEC - y1, KOSTKA), st(Z.t / Z.ty)), bz - (-ob2.x * sy2 + z1 * cy2)); g.pit = kt; g.yawL = yawF; g.m = 2; tryb[i] = 2;
        // noga już nie sięga (nagły zwrot, hamowanie) albo pięta za chwilę nie uniesie się wyżej: stopa odrywa się wcześniej i robi krok
        const dn = c.distanceTo(bio[i]); if ((dn > NOGA * 0.995 || psiG + Math.max(0, psiG - Z.pg) > TU.psiMax) && Z.t > 0.05 || dn > NOGA) { g.wcz = 1; if (dn > NOGA) tryb[i] = 1; } Z.pg = psiG;
      } else {
        Z.on = false; let Tg, Tp, wx1, wz1, yt, vyt;
        if (wSt && !g.wcz) {
          // pora podpory, ale stopa nie stoi (lot po skoku, wślizg): idzie tam, gdzie stałaby teraz
          const a2 = -2 * ui / Dg * pol2, lx = pcx + k * tor * ca + zc * sAo + tx * a2 - (ob2.x * cAo + ob2.z * sAo), lz = pcz - k * tor * sa + zc * cAo + tz * a2 - (-ob2.x * sAo + ob2.z * cAo); Tg = Tp = 0.08; pw(Tg); wx1 = p.pos.x + PW.x + lx * cs + lz * sn; wz1 = p.pos.z + PW.z - lx * sn + lz * cs; yt = KOSTKA; vyt = 0; g.m = 3;
        } else {
          Tg = g.zl ? Math.max(rem * okres, 0.07) : rem * okres; pw(Tg); const kS = (1 - TU.dzS * szd) * pol2; let lx = pcx + k * tor * ca + zc * sAo + (PW.vx * cs - PW.vz * sn) * kS - (ob2.x * cAo + ob2.z * sAo), lz = pcz - k * tor * sa + zc * cAo + (PW.vx * sn + PW.vz * cs) * kS - (-ob2.x * sAo + ob2.z * cAo);
          wx1 = p.pos.x + PW.x + lx * cs + lz * sn; wz1 = p.pos.z + PW.z - lx * sn + lz * cs;
          // początek wymachu: zapamiętane miejsce i prędkość kostki w chwili odbicia. u = postęp wymachu liczony klatka po klatce z czasu, jaki został do lądowania,
          // więc zmiana rytmu w trakcie kroku (start, hamowanie, zwrot) nie szarpie stopą. Wymach wznowiony po zwrocie (g.zl) rusza z tego samego toru,
          // trwa co najmniej chwilę i zachowuje odsunięcie od drugiej stopy.
          if (g.m !== 1) { g.zS = g.m === 2 ? 1 : 0; const vm = Math.hypot(g.vx, g.vz), kv = Math.min(1, (1.2 * hs + 0.5) / (vm || 1)); g.m = 1; g.u = 0; g.t = 0; if (g.zl) { g.x0 = g.x; g.z0 = g.z; } else { g.x0 = g.ax; g.z0 = g.az; g.pch = 0; g.pr = 0; g.pm = 0; g.qr = 0; g.tp = 0; } g.vx0 = g.vx * kv; g.vz0 = g.vz * kv; g.k = clamp((Tg + dt) / ((1 - Dg) * okres), 0.45, 1); g.kd = 1; }
          g.t += dt; g.tp += dt; g.u = Math.min(1, g.u + (1 - g.u) * dt / (Tg + dt));
          // krótki krok (dreptanie w miejscu, szybkie zmiany kierunku) jest niski: stopa unosi się tym mniej, im bliżej ma do miejsca lądowania
          const kd = clamp(Math.hypot(wx1 - g.x0, wz1 - g.z0) / TU.liftD, 0.25, 1); g.kd = g.t <= dt ? kd : damp(g.kd, kd, 12, dt);
          // Wymach wznowiony wyżej, niż sięga zwykły krok (stopa wraca z zatrzymania albo ze zwrotu), nie spada najpierw na wysokość kroku, tylko schodzi do lądowania.
          if (g.u < spk && !(g.zl && g.y > KOSTKA + lift * g.k * g.kd + 0.02)) { Tp = (spk - g.u) * (g.t + Tg); yt = KOSTKA + lift * g.k * g.kd; vyt = 0; } else { Tp = Tg; yt = fiL < 0 ? Math.max(KOSTKA, PALEC - (ob2.y * Math.cos(fiL) - ob2.z * Math.sin(fiL))) : KOSTKA; vyt = -vL; }
        }
        if (R.w < 0.999) { wx1 = lerp(p.pos.x + PW.x + cN.x * cs + cN.z * sn, wx1, R.w); wz1 = lerp(p.pos.z + PW.z - cN.x * sn + cN.z * cs, wz1, R.w); yt = lerp(cN.y, yt, R.w); vyt *= R.w; }
        if (yt - g.y > 3.5 * Tp) yt = g.y + 3.5 * Tp;
        // Wymach liczy się względem ciała, nie względem ziemi: stopa idzie z miejsca, w którym była pod ciałem przy odbiciu (g.rx0, g.rz0), do miejsca, w którym ma stanąć
        // pod ciałem (g.cx, g.cz), a do tego wyprzedza ciało o tyle, ile w tym kroku już przebiegło (Sx, Sz). W równym biegu daje to ten sam tor co dawniej (prosta do miejsca
        // lądowania na ziemi). Gdy ciało nagle skręca, hamuje albo rusza, stopa zostaje przy nim: nie wybiega w bok przez drugą nogę i zawsze ląduje w zasięgu nogi.
        // Miejsce pod ciałem zmienia się płynnie (sprężyna), bo po zmianie klawiszy przeskakuje nawet o 30 cm; tuż przed lądowaniem zmienia się coraz wolniej.
        if (g.m === 1) {
          const rx1 = wx1 - p.pos.x - PW.x, rz1 = wz1 - p.pos.z - PW.z;
          if (g.t <= dt) { g.cx.x = rx1; g.cz.x = rz1; g.cx.v = g.cz.v = 0; g.px0 = p.pos.x - p.vel.x * dt; g.pz0 = p.pos.z - p.vel.z * dt; g.rx0 = g.x0 - g.px0; g.rz0 = g.z0 - g.pz0; }
          else { const hz = TU.celHz * clamp(Tg / 0.06, 0.3, 1); krokSpr(g.cx, rx1, hz, 1, dt); krokSpr(g.cz, rz1, hz, 1, dt); }
          wx1 = p.pos.x + g.cx.x; wz1 = p.pos.z + g.cz.x;
        }
        // Wymach po ziemi: stopa rozpędza się płynnie i hamuje dopiero tuż przed lądowaniem (q), więc nie wybiega daleko przed ciało i ląduje bez poślizgu.
        if (g.m === 1) { const u = g.u, o1 = 1 - u, qE = lerp(TU.q, TU.qB, skK), E = 1 - (qE + 2) * o1 ** (qE + 1) + (qE + 1) * o1 ** (qE + 2), hh = u * o1 * o1 * (g.t + Tg), w3 = u * u * u, ld = (E - u) / Math.max(u, 1e-3), Sx = (p.pos.x - g.px0) * (1 - w3) + p.vel.x * g.t * w3, Sz = (p.pos.z - g.pz0) * (1 - w3) + p.vel.z * g.t * w3; g.x = p.pos.x + g.rx0 * (1 - E) + g.cx.x * E + Sx * ld + g.vx0 * hh; g.z = p.pos.z + g.rz0 * (1 - E) + g.cz.x * E + Sz * ld + g.vz0 * hh; }
        else { herm(g.x, g.vx, wx1, 0, Tg, dt); g.x = hr.x; g.vx = hr.v; herm(g.z, g.vz, wz1, 0, Tg, dt); g.z = hr.x; g.vz = hr.v; }
        herm(g.y, g.vy, yt, vyt, Tp, dt); g.y = Math.max(hr.x, KOSTKA * 0.8, g.zl ? g.y - 2 * dt : 0); g.vy = g.zl ? Math.max(hr.v, -2) : hr.v;
        const rx = g.x - p.pos.x, rz = g.z - p.pos.z; c.set(rx * cs - rz * sn, g.y, rx * sn + rz * cs); if (gate < 1) c.lerp(cN, 1 - gate); tryb[i] = 1;
        // Stopa ląduje po swojej stronie bioder: gdy biodra obracają się albo ruch w bok odwraca się w trakcie kroku, miejsce lądowania wypadłoby po złej stronie
        // i ciało zaraz by nad nim przeszło. Tuż przed lądowaniem (ostatnie ~0,1 s) stopa odsuwa się więc płynnie na swoją stronę, a stopa od strony ruchu
        // tak daleko, żeby ciało, jadąc w bok z obecną prędkością, nie minęło jej przed końcem podpory.
        g.tg = Tg;
        { const brM = clamp(2 * pol2 * Math.max(0, k * (vx * ca - vz * sa)) * (1 - TU.dzS * szd), 0.03, 0.30) - k * ((c.x - pcx) * ca - (c.z - pcz) * sa), chM = Math.max(0, brM) * gate * st((0.13 - Tg) / 0.09), q0 = g.pm, pm = (g.pm = clamp(chM, q0 - Math.max(1.2, -g.qr + 60 * dt) * dt, q0 + Math.min(4, Math.max(g.qr, 0) + 90 * dt) * dt)); g.qr = dt > 1e-4 ? (pm - q0) / dt : 0; c.x += k * pm * ca; c.z -= k * pm * sa; }
        // Stopy się nie krzyżują: stopa w wymachu zostaje po swojej stronie drugiej stopy (dl = odstęp w bok), chyba że mija ją wyraźnie z przodu albo z tyłu (df).
        // Przy nagłym ruchu w bok wychodzi z tego krok dostawny, a gdy biodra zdążą się skręcić, zwykły bieg. Stopa uniesiona z tyłu ma kolano wysunięte do przodu,
        // więc trzyma odstęp w bok na dłuższym odcinku (nkH): kolana nie wchodzą na siebie. Odstęp liczy się od drugiej nogi na wysokości tej stopy (tw). Stopa zaczyna omijać drugą z wyprzedzeniem (nkT): liczy się też miejsce,
        // w którym będzie za chwilę, więc przy szybkim mijaniu zdąży się odsunąć. Odsunięcie, które nie jest już potrzebne, znika najpóźniej do lądowania,
        // żeby stopa nie stawała dalej w bok, niż sięga noga. Narasta i opada płynnie (bez skoku w jednej klatce).
        // Gdy obie stopy są w powietrzu, ustępuje głównie ta, która ma więcej czasu do lądowania (udz); ta, która zaraz stanie, ląduje tam, gdzie miała.
        // Razem zawsze dają cały potrzebny odstęp: jedna oddaje swoją część dopiero wtedy, gdy druga już ją przejęła.
        const o2 = stopa[1 - i], b2 = bio[1 - i], ox = o2.dx - p.pos.x, oz = o2.dz - p.pos.z, olx = ox * cs - oz * sn, olz = ox * sn + oz * cs, tw = clamp((c.y - o2.dy) / Math.max(0.2, b2.y - o2.dy), 0, 0.6), ex = c.x - (olx + (b2.x - olx) * tw), ez = c.z - (olz + (b2.z - olz) * tw), pO = o2.m === 1 ? (1 - tw) * o2.pch : 0, udz = o2.m === 1 ? clamp(Tg / (Tg + o2.tg + 1e-3), 0.1, 0.9) : 1, dl = k * (ex * ca - ez * sa) - pO, dfm = -ex * sa - ez * ca, nkW = TU.nkH * Math.max(0, c.y - KOSTKA), dfP = dfm + (g.dfp == null || dt < 1e-4 ? 0 : clamp((dfm - g.dfp) / dt, -9, 9)) * TU.nkT, dfA = dfm / (TU.nkF + (dfm < 0 ? nkW : 0)), dfB = dfP / (TU.nkF + (dfP < 0 ? nkW : 0)), df = dfA * dfB <= 0 ? 0 : Math.abs(dfA) < Math.abs(dfB) ? dfA : dfB; g.dfp = dfm;
        const brak = Math.min(TU.nkS, 1.8 * tor) * (1 - df * df * df * df) - dl, Np = 0.5 * (brak + Math.sqrt(brak * brak + 2.25e-4)), chce = Math.max(udz * Np, Np - pO) * gate * st(g.tp / 0.08), need = (g.pch - chce) / Math.max(Tg - 0.02, dt, 1e-3), on = TU.nkAb > 0 ? skK : 0, rw = Math.min(6, Math.max(g.pr, 0) + 120 * dt), rs = Math.min(clamp(need, 1.2, 5), Math.max(1.2, -g.pr + 60 * dt)), p0 = g.pch, pS = clamp(chce, p0 - rs * dt, p0 + rw * dt), gap = chce - p0, vT = Math.sign(gap) * Math.min(5, Math.max(Math.sqrt(2 * TU.nkAb * Math.abs(gap)) + 0.15, gap < 0 ? need : 0)), vN = clamp(vT, g.pr - TU.nkA * dt, g.pr + TU.nkA * dt), pN = gap * (gap - vN * dt) <= 0 ? chce : p0 + vN * dt, pch = (g.pch = on > 0 ? Math.max(0, lerp(pS, pN, on)) : pS); g.pr = dt > 1e-4 ? (pch - p0) / dt : 0; c.x += k * pch * ca; c.z -= k * pch * sa;      }
      // noga w wymachu i w locie nie ciągnie bioder w dół: za daleka stopa zostaje bliżej biodra
      const c0x = c.x, c0y = c.y, c0z = c.z;
      if (tryb[i] === 1 || tryb[i] === 3) { const hx = c.x - bio[i].x, hz = c.z - bio[i].z, hr2 = Math.hypot(hx, hz); if (hr2 > 0.36) { const m = (0.36 + 0.14 * (1 - Math.exp(-(hr2 - 0.36) / 0.14))) / hr2; c.x = bio[i].x + hx * m; c.z = bio[i].z + hz * m; } const dl = c.distanceTo(bio[i]) / NOGA; if (dl > 0.965) c.sub(bio[i]).multiplyScalar((0.965 + 0.03 * (1 - Math.exp(-(dl - 0.965) / 0.03))) / dl).add(bio[i]); }
      // W kucaniu stopa, która rusza do kroku daleko od biodra, nie jest przyciągana pod biodro w jednej klatce (przeskok do 5 cm przy ruszaniu w bok):
      // przyciąganie narasta przez pierwsze wyT sekundy wymachu (g.zS: wymach zaczęty prosto z podpory). Na stojąco bez zmian.
      { const kc = TU.wyT > 0 && g.m === 1 && g.zS && !g.zl ? lerp(1, st(g.t / TU.wyT), cr) : 1; if (kc < 1) { c.x = lerp(c0x, c.x, kc); c.y = lerp(c0y, c.y, kc); c.z = lerp(c0z, c.z, kc); } }
      const gt = tryb[i] === 3 ? 1 : gate; if (tryb[i]) { tv.set(k * 0.05, -0.5, -0.5).applyAxisAngle(OY, Ak); if (gt < 1) kd.lerp(tv, gt); else kd.copy(tv); }
      const suX = c.x, suY = c.y, suZ = c.z;
      if (crW > 0.002) { cC.copy(FC.kos[i]).multiplyScalar(SK); cC.y += 0.007; const x0 = cC.x, z0 = cC.z, cI = Math.cos(As + dI[i]), sI = Math.sin(As + dI[i]); cC.x = x0 * cI + z0 * sI; cC.z = -x0 * sI + z0 * cI; if (R.tik && (R.tik <= 0.5) === (i === R.tikN)) cC.y += Math.sin(Math.PI * (R.tik <= 0.5 ? R.tik * 2 : R.tik * 2 - 1)) * TU.obrotY; c.lerp(cC, crW); kd.lerp(tv.copy(FC.kol[i]).sub(FC.bio[i]).applyAxisAngle(OY, Ak + dI[i]), crW); }
      if (sl > 0) { c.lerp(tv.set(k * 0.075, i ? KOSTKA + 0.01 : KOSTKA + 0.05, i ? -0.24 : -0.56), sl); kd.lerp(tv.set(0, 0.2, -1), sl); }
      // ---- zatrzymanie ----
      // Stopy kończą bieg krokami, a nie przesunięciem. Stopa, która jest w powietrzu, dolatuje łukiem na swoje miejsce w postawie (z tą prędkością, którą miała,
      // więc nic nie szarpie). Stopa, która stoi, zostaje na ziemi tam, gdzie stała: pięta unosi się tyle, ile trzeba, gdy ciało jeszcze jedzie do przodu,
      // a gdy druga stopa już stanie, robi krok dostawny: pięta w górę, łuk, lądowanie płasko. Obrót stopy i kierunek kolana zmieniają się razem z krokiem.
      // Wszystko liczy się dla punktu pod śródstopiem (bx, by, bz na świecie): na ziemi stopa obraca się wokół niego, więc palce się nie ślizgają.
      // f: 0 = stoi i czeka, 1 = robi krok, 2 = stoi już na miejscu. e: ile ustawienia stopy i kolana jest już z postawy.
      if (tworz) {
        if (!i) R.stop = { t: 0, n: [], ham: hamuje, thS: th0 - ob, pg: 0 };
        // Start od ustawienia stopy, jakie było widać w poprzedniej klatce. W kucaniu do stopy z kroków domieszany jest klip kucania, więc samo ustawienie z kroków
        // (g.wyaw, g.pit) różni się od tego, co widać: stopa przeskakiwała wtedy w pierwszej klatce hamowania o kilkanaście stopni.
        let wy0 = g.wyaw, pt0 = g.pit; if (crW > 0.002) { tv.set(0, 0, -1).applyQuaternion(qst[i]); wy0 = p.yaw + Math.atan2(-tv.x, -tv.z); pt0 = Math.asin(clamp(tv.y, -1, 1)); }
        const cw = Math.cos(wy0), sw = Math.sin(wy0), y1 = ob2.y * Math.cos(pt0) - ob2.z * Math.sin(pt0), z1 = ob2.y * Math.sin(pt0) + ob2.z * Math.cos(pt0), wLot = !laduje && (m0 === 1 || m0 === 3);
        // Stopa w podporze, której noga już nie sięgała ziemi (ciało odjechało, np. przy krótkim stuknięciu klawisza w tył): wisi w powietrzu i jedzie za ciałem.
        // Liczy się jak stopa w locie, z prędkością ciała. Gdyby została stojącą, biodra opadały w jednej klatce o kilka cm, żeby noga dosięgła ziemi.
        // (tp0 === 1 przy m0 === 2: w poprzedniej klatce stopa była w podporze, ale noga już do niej nie sięgała)
        const wCiag = !laduje && !wLot && TU.stCg > 0 && m0 === 2 && tp0 === 1 && g.dy + y1 > PALEC + TU.stCg, wPow = wLot || wCiag;
        R.stop.n[i] = { f: wPow ? 1 : 0, pow: wPow, bx: g.dx + ob2.x * cw + z1 * sw, bz: g.dz - ob2.x * sw + z1 * cw, by: laduje ? Math.min(g.dy + y1, PALEC + 0.005) : g.dy + y1, vx: wLot ? g.ux : wCiag ? p.vel.x : 0, vz: wLot ? g.uz : wCiag ? p.vel.z : 0, vy: wLot ? g.vy : 0, yaw: wy0, pit: pt0, pc: pt0, t: 0, T: 0, L: 0, e: 0, need: 0, d: 0, ox: 0, oz: 0, ok: 0, lx: 0, lz: 0, th: 0, ax: 0, az: 0, nowy: 0, pd: 0, bn: null, ty: 0 };
      }
      const n0 = R.stop && R.stop.n[i];
      if (n0) {
        const o = R.stop.n[1 - i], qT = qTs[i], qS = qSs[i], aI = ob + dI[i], cI = Math.cos(aI), sI = Math.sin(aI);
        // Łydka nogi j jako przeszkoda na ziemi (odcinek od kostki do kolana), gdy kolano jest nisko. W kucaniu noga, która została z tyłu, leży prawie poziomo
        // tuż nad ziemią i druga stopa przechodziła przez nią, bo pilnowany był tylko odstęp stóp. lydka() = odstęp stopy ustawionej w (x, z, yaw) od tej łydki.
        // Wystarcza sama kolejność kroków (noga zwalnia miejsce, lądowanie czeka); odpychanie stopy od łydki w locie tylko szarpało i nic nie dawało.
        const lydka = (j, x, z, yaw) => { const kn = kPop[j], gj = stopa[j]; if (!(TU.stZk > 0) || kn.y > TU.stKy || gj.dx == null) return 9; const fx = -Math.sin(yaw), fz = -Math.cos(yaw); return odc2(x - fx * 0.14, z - fz * 0.14, x + fx * 0.06, z + fz * 0.06, gj.dx, gj.dz, p.pos.x + kn.x * cs + kn.z * sn, p.pos.z - kn.x * sn + kn.z * cs); };
        // cel: postawa stojąca (w kucaniu kucana), od razu w końcowym ustawieniu (bez skrętu bioder z biegu)
        AT.copy(FL.kos[i]).multiplyScalar(SK); AT.y += 0.007; { const x0 = AT.x, z0 = AT.z; AT.x = x0 * cI + z0 * sI; AT.z = -x0 * sI + z0 * cI; }
        qT.copy(FL.qs[i]).premultiply(qy.setFromAxisAngle(OY, aI)); tw.copy(FL.kol[i]).sub(FL.bio[i]).applyAxisAngle(OY, Ak + dI[i]);
        if (cr > 0.002) {
          cC.copy(FK.kos[i]).multiplyScalar(SK); cC.y += 0.007; const x0 = cC.x, z0 = cC.z; cC.x = x0 * cI + z0 * sI; cC.z = -x0 * sI + z0 * cI;
          AT.lerp(cC, cr); qT.slerp(qa.copy(FK.qs[i]).premultiply(qy), cr); tw.lerp(tv.copy(FK.kol[i]).sub(FK.bio[i]).applyAxisAngle(OY, Ak + dI[i]), cr);
        }
        // punkt pod śródstopiem dla tego ustawienia; miejsce liczone tam, gdzie ciało się zatrzyma (przejedzie jeszcze prędkość / tvr), więc stopa po lądowaniu nie jedzie za ciałem
        tv.copy(ob2).applyQuaternion(qT); const stoi = tvr > 0 && !tvx && !tvz, zx = stoi ? p.vel.x / tvr : 0, zz = stoi ? p.vel.z / tvr : 0, tlx = AT.x + tv.x, tlz = AT.z + tv.z, tby = Math.max(AT.y + tv.y, PALEC);
        tv.set(0, 0, -1).applyQuaternion(qT);
        const yawT = Math.atan2(-tv.x, -tv.z), pitT = Math.asin(clamp(tv.y, -1, 1)), twx = p.pos.x + zx + tlx * cs + tlz * sn, twz = p.pos.z + zz - tlx * sn + tlz * cs, ywT = p.yaw + yawT, dW = Math.hypot(twx - n0.bx, twz - n0.bz), dA = Math.abs(kat(ywT - n0.yaw));
        n0.tx = twx; n0.tz = twz; n0.ty = ywT; n0.q1x = tlx; n0.q1z = tlz;
        if (n0.f === 0) {
          n0.need = dW + 0.15 * dA; n0.by = Math.max(PALEC, n0.by - 1.5 * dt);
          // pięta unosi się tyle, ile trzeba, żeby noga sięgała do stopy, gdy biodro ją wyprzedza (tak samo jak w podporze w biegu)
          const yl0 = kat(n0.yaw - p.yaw), fx = -Math.sin(yl0), fz = -Math.cos(yl0), rx0 = n0.bx - p.pos.x, rz0 = n0.bz - p.pos.z, b0x = rx0 * cs - rz0 * sn, b0z = rx0 * sn + rz0 * cs;
          const hx = (bio[i].x - b0x) * fx + (bio[i].z - b0z) * fz, hy = bio[i].y - PALEC, hl = (bio[i].x - b0x) * fz - (bio[i].z - b0z) * fx, Lc = NOGA * TU.Lc;
          const psiG = Math.max(0, Math.acos(clamp((Lc * Lc - hl * hl - hx * hx - hy * hy - FLd * FLd) / (2 * FLd * Math.hypot(hx, hy)), -1, 1)) - Math.atan2(hy, hx) - FI0) * st((hx + 0.14) / 0.10);
          // Do ustawienia z postawy (w kucaniu pięta w górze) stopa dochodzi łagodnie, przez ok. 0,2 s od puszczenia klawiszy; od razu działa tylko to,
          // czego wymaga zasięg nogi. Inaczej stojąca stopa obracała się w pierwszej klatce o kilkanaście stopni.
          n0.pit = damp(n0.pit, Math.min(-Math.min(TU.psiMax, psiG), n0.pc + (pitT - n0.pc) * st(R.stop.t / TU.stPt)), 22, dt);
          // krok zaczyna się, gdy druga stopa już stoi albo właśnie ląduje; z dwóch stojących pierwsza idzie ta, która ma dalej. Gdy noga już nie sięga, stopa rusza od razu.
          // Rusza od razu także wtedy, gdy stoi tam, gdzie druga stopa ma zaraz wylądować (zatrzymanie z biegu w bok): najpierw zwalnia miejsce.
          // Miejsce jest zajęte dopiero wtedy, gdy stopy by się tam nie zmieściły (stopy2): gdy druga może wylądować obok, ta stoi i podpiera, aż tamta stanie.
          // Zajęte jest też wtedy, gdy nad tym miejscem leży nisko łydka tej nogi (lydka).
          const nieSiega = psiG > TU.psiMax || ost[i].distanceTo(bio[i]) > NOGA * 0.995, zajete = o && o.f === 1 && o.tx != null && (stopy2(n0.bx, n0.bz, n0.yaw, o.tx, o.tz, o.ty) < TU.stZ || lydka(i, o.tx, o.tz, o.ty) < TU.stZk);
          // Stojąca stopa, do której noga już nie sięga, rusza od razu w pierwszej klatce zatrzymania (stN0). Klatkę później biodra zdążyłyby opaść, żeby jej dosięgnąć.
          const moge = (R.stop.t > 0 || nieSiega && TU.stN0 > 0) && (nieSiega || zajete || !o || o.f === 2 || o.f === 1 && o.T > 0 && o.t > o.T * 0.8 || o.f === 0 && (n0.need > o.need + 1e-4 || Math.abs(n0.need - o.need) <= 1e-4 && !i));
          if (moge) { n0.f = 1; n0.t = 0; n0.T = clamp(TU.stT0 + TU.stT1 * dW + 0.05 * dA, TU.stT0, TU.stTm); n0.L = clamp(TU.stL * dW + 0.03 * dA, 0.006, TU.stLm); n0.yaw0 = n0.yaw; n0.pit0 = n0.pit; n0.by0 = n0.by; n0.d = dW; n0.vx = n0.vz = n0.vy = 0; n0.nowy = 1; }
        }
        if (n0.f === 1 && !n0.T) {
          // stopa w locie: czas dolotu z drogi, prędkości, wysokości i z tego, o ile ma się obrócić
          const h = Math.max(0, n0.by - PALEC), vr = dW > 1e-3 ? (n0.vx * (twx - n0.bx) + n0.vz * (twz - n0.bz)) / dW : 0, Td = clamp(0.12 + 0.3 * dW, 0.12, 0.28);
          n0.T = clamp(Math.max(vr > 0.5 ? Math.min(Td, 2 * dW / vr) : Td, 0.05 + h / TU.stH + Math.max(0, n0.vy) * 0.05, Math.abs(n0.pit - pitT) * 0.14), 0.08, 0.34); n0.L = clamp(0.2 * dW - 0.6 * h, 0, 0.05); n0.yaw0 = n0.yaw; n0.pit0 = n0.pit; n0.d = dW; n0.hy = n0.by; n0.yc = PALEC + clamp(0.5 * h, 0.04, 0.12); n0.nowy = 1;
        }
        if (n0.nowy) { const rcx = n0.bx - p.pos.x - zx, rcz = n0.bz - p.pos.z - zz; n0.nowy = 0; n0.th = th0 - ob; n0.ax = rcx * cs - rcz * sn; n0.az = rcx * sn + rcz * cs; }
        if (n0.f !== 1) { n0.ox = n0.oz = n0.ok = n0.lx = n0.lz = n0.pd = 0; n0.bn = n0.by; }
        if (n0.f === 1) {
          // lądowanie czeka, aż druga stopa zejdzie z miejsca, w którym ta ma stanąć
          if (o && o.f !== 2 && (stopy2(o.bx, o.bz, o.yaw, twx, twz, ywT) < TU.stZ || lydka(1 - i, twx, twz, ywT) < TU.stZk)) n0.T = Math.min(Math.max(n0.T, n0.t + 0.10), 0.5);
          const Tr = n0.T - n0.t; herm(n0.bx, n0.vx, twx, 0, Tr, dt); n0.bx = hr.x; n0.vx = hr.v; herm(n0.bz, n0.vz, twz, 0, Tr, dt); n0.bz = hr.x; n0.vz = hr.v;
          // Wysokość stopy, która była w locie: najpierw szybko schodzi nisko nad ziemię (noga nie kończy wysokiego wymachu z biegu), potem ląduje miękko.
          if (n0.pow) { const T1 = 0.45 * n0.T; if (n0.t < T1) herm(n0.hy, n0.vy, n0.yc, -1.2 * (n0.yc - tby) / (0.55 * n0.T), T1 - n0.t, dt); else herm(n0.hy, n0.vy, tby, -0.35, Tr, dt); n0.hy = hr.x; n0.vy = hr.v; }
          n0.t += dt; const u = clamp(n0.t / n0.T, 0, 1), garb = 0.5 - 0.5 * Math.cos(TAU * u ** 0.85);
          // prT(t): skręt bioder za czas t. Biodra idą za postępem kroków (eP = postęp kroku stopy za czas t), więc da się go przewidzieć; to, o ile są teraz
          // spóźnione względem postępu (sprężyna), znika po chwili.
          // fiS(n, ta): skręt układu stopy n za czas ta (najdalej do jej lądowania): idzie z postępem jej własnego kroku, od skrętu bioder na starcie kroku do skrętu,
          // jaki biodra będą miały, gdy stopa wyląduje. Start jest więc łagodny (stopa nie dostaje od razu pełnego obrotu bioder), a lądowanie dokładne.
          const thN = th0 - ob, wTh = TAU * TU.stTh, eP = (n, t) => (!n ? 0 : n.f === 2 ? 1 : n.f === 1 && n.T > 0 ? st(clamp((n.t + t) / n.T, 0, 1)) : 0);
          const prT = (t) => (TU.stHp > 0 ? R.stop.thS * (1 - Math.max(R.stop.pg, (eP(n0, t) + eP(o, t)) / 2)) + (thN - R.stop.thS * (1 - R.stop.pg)) * Math.exp(-t / 0.05) : (thN + (S.th.v + wTh * thN) * t) * Math.exp(-wTh * t));
          const fiS = (n, ta) => { const Tr = Math.max(n.T - n.t, 0), tt = Math.min(ta, Tr); return n.th + (prT(Tr) - n.th) * st(clamp((n.t + tt) / Math.max(n.T, 1e-3), 0, 1)); };
          if (n0.pow) { n0.by = Math.max(n0.hy + n0.L * garb, PALEC); n0.pit = lerp(n0.pit0, pitT, st(u / 0.9)) + 0.08 * clamp(n0.d / 0.15, 0, 1) * Math.sin(Math.PI * u) ** 2; }
          else { n0.by = lerp(n0.by0, tby, st(u)) + n0.L * garb; n0.pit = Math.max(-0.95, lerp(n0.pit0, pitT, st(u / 0.55)) - clamp(0.1 + TU.stA * n0.d, 0, 0.5) * clamp(n0.d / 0.06, 0, 1) * Math.sin(Math.PI * Math.min(u / 0.7, 1)) ** 2); }
          n0.yaw = n0.yaw0 + kat(ywT - n0.yaw0) * st((u - 0.08) / 0.8); n0.e = st((u - 0.5) / 0.5);
          if (u >= 1) { n0.f = 2; n0.bx = twx; n0.bz = twz; n0.by = tby; n0.pit = pitT; n0.yaw = ywT; n0.e = 1; }
          // Omijanie drugiej stopy. Liczy się, jak blisko stopy się miną, jeśli każda pójdzie prosto do swojego celu (druga może stać albo też robić krok).
          // Gdy za blisko, ta stopa odsuwa się w tę stronę, po której i tak mija drugą; gdy idą prosto na siebie (zamieniają się miejscami), w stronę swojego
          // miejsca w postawie, a gdy to nie rozstrzyga, na swoją stronę ciała. Odsunięcie narasta i znika płynnie, a przy lądowaniu jest zerowe.
          let chx = 0, chz = 0;
          if (o && u < 1) {
            const Tm = Math.max(n0.T - n0.t, 1e-3), ruchO = o.f === 1 && o.T > 0 && o.tx != null, To = ruchO ? Math.max(o.T - o.t, 1e-3) : 1, ex = twx - n0.bx, ez = twz - n0.bz, gx = ruchO ? o.tx - o.bx : 0, gz = ruchO ? o.tz - o.bz : 0;
            let dm = 9, rxm = 0, rzm = 0, tm = 0, bok = 0;
            for (let j = 0; j <= 8; j++) {
              const ta = Tm * j / 8, a1 = st(ta / Tm), a2 = ruchO ? st(ta / To) : 0; luk(n0, st((n0.t + ta) / n0.T), tlx, tlz, fiS(n0, ta), fiS(n0, 9)); let qx = n0.bx + ex * a1 + LK.x * cs + LK.z * sn - o.bx - gx * a2, qz = n0.bz + ez * a1 - LK.x * sn + LK.z * cs - o.bz - gz * a2;
              if (ruchO) { luk(o, st((o.t + ta) / o.T), o.q1x, o.q1z, fiS(o, ta), fiS(o, 9)); qx -= LK.x * cs + LK.z * sn; qz -= -LK.x * sn + LK.z * cs; }
              const dd = Math.hypot(qx, qz); if (dd < dm) { dm = dd; rxm = qx; rzm = qz; tm = ta; }
              // Odstęp w bok względem bioder. Sam odstęp stóp nie pilnuje kolan: gdy stopy mijają się jedna za drugą (w jednej linii względem bioder), kolana i łydki
              // schodzą się, choć stopy są daleko. Dopóki stopy zachodzą na siebie w przód-tył (bliżej niż stRf), każda trzyma się swojej strony drugiej
              // o co najmniej sR (najwięcej stRl, gdy są dokładnie obok siebie). sB = o ile ta stopa jest po swojej stronie drugiej, zB = o ile przed nią albo za nią.
              // Nie działa, gdy stopa jest wyraźnie po złej stronie (zamiana miejsc): wtedy mija drugą z przodu albo z tyłu i pilnuje tego odstęp stóp niżej.
              { const thJ = ob + prT(ta), cJ = Math.cos(thJ), sJ = Math.sin(thJ), lx = qx * cs - qz * sn, lz = qx * sn + qz * cs, sB = k * (lx * cJ - lz * sJ), zB = lx * sJ + lz * cJ, sR = TU.stRl * Math.sqrt(Math.max(0, 1 - (zB / TU.stRf) ** 2));
                if (sR > 0) bok = Math.max(bok, Math.min(sR - sB, 0.12) * st((sB + 0.06) / 0.06) * st(1 - ta / 0.3)); }
            }
            if (dm < TU.stR) {
              // prostopadle do tego, jak stopy się mijają
              let vx2 = ex / Tm - gx / To, vz2 = ez / Tm - gz / To; const vl = Math.hypot(vx2, vz2); let px2 = k * cs, pz2 = -k * sn;
              if (vl > 0.05) { px2 = -vz2 / vl; pz2 = vx2 / vl; const fxx = twx - (o.tx != null ? o.tx : o.bx), fzz = twz - (o.tz != null ? o.tz : o.bz), fl = Math.hypot(fxx, fzz) || 1, df = (px2 * fxx + pz2 * fzz) / fl, zn = Math.abs(df) > 0.3 ? Math.sign(df) : (px2 * k * cs - pz2 * k * sn >= 0 ? 1 : -1); px2 *= zn; pz2 *= zn; }
              const kx = rxm + px2 * 0.05, kz = rzm + pz2 * 0.05, kl = Math.hypot(kx, kz) || 1, chce = (TU.stR - dm) * st(1 - tm / 0.3) * (ruchO ? 0.75 : 1); chx = kx / kl * chce; chz = kz / kl * chce;
            }
            // odsunięcie na swoją stronę bioder; gdy obie stopy są w ruchu, dzielą je między siebie
            if (bok > 0) { const bx2 = k * Math.cos(th0), bz2 = -k * Math.sin(th0), udz = bok * (ruchO ? 0.6 : 1); chx += (bx2 * cs + bz2 * sn) * udz; chz += (-bx2 * sn + bz2 * cs) * udz; }
          }
          // Odsunięcie narasta od zera przez pierwsze stOr sekundy kroku: stopa, która leci z biegu, nie hamuje wtedy w jednej klatce.
          { const rmp = st(n0.t / TU.stOr); n0.ox = damp(n0.ox, chx * rmp, 18, dt); n0.oz = damp(n0.oz, chz * rmp, 18, dt); n0.ok = st((1 - u) / 0.25); }
          luk(n0, st(u), tlx, tlz, fiS(n0, 0), fiS(n0, 9)); n0.lx = LK.x * cs + LK.z * sn; n0.lz = -LK.x * sn + LK.z * cs;
          // Przejście nad drugą stopą: gdy ta stopa jest tuż nad drugą albo tuż przy niej, a jest z nich wyżej, trzyma się kilka cm nad nią i schodzi dopiero obok.
          // Podniesienie narasta i znika płynnie (najwyżej 1,5 m/s), a przy lądowaniu jest zerowe.
          n0.bn = n0.by; let pdC = 0;
          if (o && n0.f === 1 && n0.bn >= (o.bn != null ? o.bn : o.by) - 0.005) { const ds = stopy2(n0.bx + n0.lx + n0.ox * n0.ok, n0.bz + n0.lz + n0.oz * n0.ok, n0.yaw, o.bx + o.lx + o.ox * o.ok, o.bz + o.lz + o.oz * o.ok, o.yaw); pdC = Math.max(0, (o.bn != null ? o.bn : o.by) + 0.085 - n0.bn) * st((0.13 - ds) / 0.05) * st((1 - u) / 0.2); }
          n0.pd += clamp(pdC - n0.pd, -1.5 * dt, 1.5 * dt); n0.by = n0.bn + n0.pd * st((1 - u) / 0.2);
        } else if (n0.f === 2) {
          // stoi na miejscu; gdy cel jeszcze się przesunie (obrót kamery, kucnięcie), idzie za nim
          const f = 1 - Math.exp(-30 * dt); n0.bx += (twx - n0.bx) * f; n0.bz += (twz - n0.bz) * f; n0.by += (tby - n0.by) * f; n0.pit += (pitT - n0.pit) * f; n0.yaw += kat(ywT - n0.yaw) * f;
        }
        // ustawienie stopy (od biegu do postawy) i kostka z punktu pod śródstopiem
        qS.setFromAxisAngle(OY, kat(n0.yaw - p.yaw)).multiply(qy.setFromAxisAngle(OX, n0.pit)).slerp(qT, n0.e); tv.copy(ob2).applyQuaternion(qS);
        const rx = n0.bx + n0.lx + n0.ox * n0.ok - p.pos.x, rz = n0.bz + n0.lz + n0.oz * n0.ok - p.pos.z; c.set(rx * cs - rz * sn - tv.x, Math.max(n0.by - tv.y, KOSTKA * 0.8), rx * sn + rz * cs - tv.z);
        // kolano: od kierunku z biegu do kierunku z postawy
        kd.set(k * 0.05, -0.5, -0.5).applyAxisAngle(OY, Ak).lerp(tw, n0.e);
        if (sl > 0) { c.lerp(tv.set(k * 0.075, i ? KOSTKA + 0.01 : KOSTKA + 0.05, i ? -0.24 : -0.56), sl); kd.lerp(tv.set(0, 0.2, -1), sl); }
        tryb[i] = n0.f === 1 ? 5 : 4;
        if (i) { const eF = (n) => (!n ? 0 : n.f === 2 ? 1 : n.f === 1 && n.T > 0 ? st(clamp(n.t / n.T, 0, 1)) : 0); R.stop.pg = Math.max(R.stop.pg, (eF(n0) + eF(o)) / 2); }
        if (i) { R.stop.t += dt; if (o && o.f === 2 && n0.f === 2 && R.w < 0.05 * (1 - 0.6 * cr) || R.stop.t > 1.6) { R.stop = null; tryb[0] = tryb[1] = 0; } }
      }
      // Wznowienie biegu (ciąg dalszy): w pierwszej klatce różnica między miejscem, w którym stopa byłaby teraz, gdyby dalej szła tak jak przy hamowaniu,
      // a miejscem z biegu (wox, woy, woz, na świecie); potem ta różnica znika płynnie. Nowe hamowanie i skok startują z tego, co widać, więc ją kasują.
      if (g.wo > 0 && (R.stop || lot || sl > 0)) g.wo = 0;
      if (g.wo > 0) {
        if (!g.wos) { g.wox = g.dx + g.wvx * dt - (p.pos.x + c.x * cs + c.z * sn); g.woy = g.dy + g.wvy * dt - c.y; g.woz = g.dz + g.wvz * dt - (p.pos.z - c.x * sn + c.z * cs); g.wos = 1; }
        const sW = st(g.wo); c.x += (g.wox * cs - g.woz * sn) * sW; c.y = Math.max(c.y + g.woy * sW, KOSTKA * 0.8); c.z += (g.wox * sn + g.woz * cs) * sW; if (g.wok) kd.lerp(g.wok, sW);
        g.wow = sW; g.wo = Math.max(0, g.wo - dt / TU.wzT);
      } else g.wow = 0;
      // zapis: gdzie stopa jest na świecie i jak szybko się rusza (stąd wymach startuje bez przeskoku). ax, ay, az: miejsce stopy z kroków, sprzed domieszania
      // klipu kucania; od niego startuje wymach i podpora. Inaczej przy każdej zmianie podpora-wymach domieszka liczyła się drugi raz i stopa przeskakiwała o kilka cm.
      const wx = p.pos.x + c.x * cs + c.z * sn, wz = p.pos.z - c.x * sn + c.z * cs, sur = (tryb[i] === 1 || tryb[i] === 2) && !R.stop && sl <= 0;
      const ax = sur ? p.pos.x + suX * cs + suZ * sn : wx, az = sur ? p.pos.z - suX * sn + suZ * cs : wz, ay = sur ? suY : c.y;
      if (tryb[i] !== 1 || R.stop) { if (dt > 1e-4) { g.vx = clamp((ax - g.ax) / dt, -15, 15); g.vz = clamp((az - g.az) / dt, -15, 15); g.vy = clamp((ay - g.ay) / dt, -6, 6); } g.x = ax; g.z = az; g.y = ay; }
      if (dt > 1e-4) { g.ux = clamp((ax - g.ax) / dt, -15, 15); g.uz = clamp((az - g.az) / dt, -15, 15); } g.ax = ax; g.ay = ay; g.az = az; g.dx = wx; g.dy = c.y; g.dz = wz; ost[i].copy(c);
    }
    // nogi: cel stopy -> kolano z trójkąta udo-łydka; za daleki cel obniża biodra, zamiast prostować kolano na sztywno
    let niz = 0; for (let i = 0; i < 2; i++) { tilt.worldToLocal(B['thigh' + naz[i]].getWorldPosition(biodro)); const ho = Math.hypot(cel[i].x - biodro.x, cel[i].z - biodro.z), mx = NOGA * 0.99; if (ho > mx * 0.95) { const g = mx * 0.95 / ho; cel[i].x = biodro.x + (cel[i].x - biodro.x) * g; cel[i].z = biodro.z + (cel[i].z - biodro.z) * g; } if (tryb[i] !== 1 && tryb[i] !== 3 && tryb[i] !== 5) niz = Math.max(niz, biodro.y - cel[i].y - Math.sqrt(mx * mx - Math.min(ho, mx * 0.95) ** 2)); }
    R.niz = damp(R.niz, Math.max(0, niz), 30, dt); if (R.niz > 1e-4) { B.pelvis.position.y -= R.niz / SK; B.pelvis.updateWorldMatrix(false, true); }
    R.kzw = damp(R.kzw || 0, R.stop && TU.kzM > 0 ? 1 : 0, 10, dt);
    for (let i = 0; i < 2; i++) {
      const s = naz[i], ud = B['thigh' + s], ly = B['calf' + s], sto = B['foot' + s], g = stopa[i], qf = qst[i]; tilt.worldToLocal(ud.getWorldPosition(biodro));
      d.copy(cel[i]).sub(biodro); const l1 = L1 * SK, l2 = L2 * SK, L = clamp(d.length(), 0.12, NOGA * 0.998); d.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
      // kolano zawsze zgina się do przodu
      pole.copy(pol[i]).normalize(); pole.x -= Math.sin(Ak + dI[i]) * 0.9; pole.y += 0.15; pole.z -= Math.cos(Ak + dI[i]) * 0.9; const pfx = pole.x, pfz = pole.z; pole.addScaledVector(d, -pole.dot(d)); if (pole.lengthSq() < 1e-6) pole.set(0, 0, -1); pole.normalize();
      // Przy krokach hamujących kolano nie wpada do środka. Kierunek kolana liczy się z kierunku "do przodu"; gdy stopa jest uniesiona przed biodrem albo stoi
      // szerzej niż biodro, noga jest prawie równoległa do tego kierunku i mała różnica w bok skręca kolano do środka o kilkadziesiąt stopni (kolana się schodzą).
      // tv = kierunek kolana jak w zawiasie (dokładnie w płaszczyźnie przód-tył nogi), a = w bok. b0 = ile kolana jest do środka; powyżej kzA rośnie coraz wolniej
      // i nie przekracza kzM. Działa tylko przy zatrzymaniu (R.kzw narasta i znika płynnie), więc bieg i postawa zostają takie, jak były.
      if (R.kzw > 1e-3) {
        const fh = Math.hypot(pfx, pfz) || 1, sx = -pfz / fh, sz = pfx / fh; tv.set(-sz * d.y, sz * d.x - sx * d.z, sx * d.y);
        if (tv.lengthSq() > 1e-6) {
          tv.normalize(); a.crossVectors(d, tv); const zn = i ? -1 : 1, b0 = -zn * pole.dot(a);
          if (pole.dot(tv) > 0.2 && b0 > TU.kzA) { const b1 = TU.kzA + (TU.kzM - TU.kzA) * (1 - Math.exp(-(b0 - TU.kzA) / (TU.kzM - TU.kzA))), b2 = b0 + (b1 - b0) * R.kzw; pole.copy(tv).multiplyScalar(Math.sqrt(Math.max(0, 1 - b2 * b2))).addScaledVector(a, -zn * b2); }
        }
      }
      kolano.copy(biodro).addScaledVector(d, x).addScaledVector(pole, y); kPop[i].copy(kolano);
      celuj(ud, a.copy(kolano).sub(biodro).applyQuaternion(kq)); celuj(ly, b.copy(biodro).addScaledVector(d, L).sub(kolano).applyQuaternion(kq));
      // stopa: w podporze leży tak, jak wyliczono wyżej; w wymachu trzyma się goleni (po odbiciu palce w dół), a przed lądowaniem układa się do ziemi
      if (tryb[i] > 3) {
        // zatrzymanie: ustawienie stopy policzone wyżej razem z krokiem
        qf.copy(qSs[i]); tv.set(0, 0, -1).applyQuaternion(qf); g.yawL = Math.atan2(-tv.x, -tv.z); g.pit = Math.asin(clamp(tv.y, -1, 1));
      } else if (tryb[i]) {
        if (tryb[i] === 1) {
          const wSt = g.m !== 1, s2 = g.u; g.yawL += kat(Ao - g.yawL) * (1 - Math.exp(-14 * dt));
          tv.copy(biodro).addScaledVector(d, L).sub(kolano).normalize(); const beta = Math.atan2(tv.x * Math.sin(g.yawL) + tv.z * Math.cos(g.yawL), -tv.y), kt = wSt ? 0 : lerp(-clamp(beta, -0.6, 1.9) - lerp(TU.dMid, TU.dMidT, tylP) * (1 - st((s2 - 0.25) / 0.4)), fiL, st((s2 - 0.6) / 0.35));
          g.pit += (kt - g.pit) * (1 - Math.exp(-30 * dt));
          // palce nie wchodzą w ziemię
          const dno = PALEC + (wSt ? 0 : 0.03 * Math.sin(Math.PI * g.u)), by = cel[i].y + oB[i].y * Math.cos(g.pit) - oB[i].z * Math.sin(g.pit); if (by < dno) g.pit = Math.min(0.6, g.pit + (dno - by) / Math.max(0.05, -oB[i].y * Math.sin(g.pit) - oB[i].z * Math.cos(g.pit)));
        }
        const gt = tryb[i] === 3 ? 1 : gate; qa.setFromAxisAngle(OY, g.yawL).multiply(qy.setFromAxisAngle(OX, g.pit)); if (gt < 1) qf.slerp(qa, gt); else qf.copy(qa);
      } else { tv.set(0, 0, -1).applyQuaternion(qf); g.yawL = Math.atan2(-tv.x, -tv.z); g.pit = Math.asin(clamp(tv.y, -1, 1)); }
      if (crW > 0.002 && tryb[i] < 4) qf.slerp(qa.copy(FC.qs[i]).premultiply(qy.setFromAxisAngle(OY, Ao + dI[i])), crW);
      if (sl > 0) qf.slerp(wslizg[i], sl);
      // wznowienie biegu: ustawienie stopy przechodzi płynnie od tego z hamowania
      if (g.wow > 0 && tryb[i] < 4 && g.woq) qf.slerp(g.woq, g.wow);
      // palce: gdy pięta się unosi, zostają płasko na ziemi
      g.wyaw = p.yaw + g.yawL; g.toe = damp(g.toe, tryb[i] === 2 || tryb[i] === 4 ? clamp(-g.pit, 0, 0.9) : 0, 30, dt);
      q.copy(qf).premultiply(kq); ly.getWorldQuaternion(qp).invert(); sto.quaternion.copy(qp).multiply(q); const o = (i ? 13 : 9) * 4; B['ball' + s].quaternion.set(PF[o], PF[o + 1], PF[o + 2], PF[o + 3]).slerp(qy.setFromAxisAngle(OX, g.toe), tryb[i] === 3 ? 1 : tryb[i] > 3 ? 1 - R.stop.n[i].e : tryb[i] ? gate : 0);
    }
    H.root.updateWorldMatrix(true, true);
    // broń ma swoją wagę: goni ciało na sprężynie; w sprincie schodzi w dół w poprzek klatki
    const dvy = clamp(p.vel.y - (R.vyP == null ? p.vel.y : R.vyP), -8, 8); R.vyP = p.vel.y; S.bwy.v -= dvy * TU.bwK; const bwy = clamp(krokSpr(S.bwy, 0, 3.1, 0.5, dt), -0.03, 0.02);
    const opad = opadM * SK, boczny = bokM * osC * SK, c3 = faz(1, TAU * (FA - 0.1)), by = clamp(opad - krokSpr(S.bron, opad, 2.7, 0.45, dt), -0.05, 0.05) + bwy, bx0 = krokSpr(S.broX, boczny - R.ax * 0.05 - R.yv * 0.004, 2.4, 0.5, dt) - boczny;
    bron = { ...bron, x: bron.x + bx0 * 0.7 - sp * (0.045 + 0.022 * c3) - TU.wX * oY, y: bron.y + by * 0.5 - sp * 0.075 - TU.wYb * oN2, z: bron.z + sp * 0.045, rx: bron.rx - sp * 0.42 - by * 0.9 * (1 - p.ads * 0.6) - TU.wRx * oN2, ry: sp * (0.72 + 0.10 * c3) - zal * 0.10 + TU.wYaw * oY, rz: bron.rz + c3 * lerp(0.012, 0.05, sp) * w - R.yv * 0.012 + sp * 0.22 + TU.wRz * oR };
    const g = bron.inst.group, C = CHWYT[bron.inst.pistol ? 'pistol' : 'rifle'];
    B.upperarm_r.getWorldPosition(a); B.upperarm_l.getWorldPosition(b); holder.position.copy(tilt.worldToLocal(a.add(b).multiplyScalar(0.5))); holder.rotation.x = p.pitch * (1 - 0.6 * R.sprint);
    g.scale.setScalar(C.s); g.rotation.set(bron.rx, bron.ry, bron.rz, 'YXZ'); g.position.set(C.p.x + bron.x, C.p.y + bron.y, C.p.z + bron.z); holder.updateWorldMatrix(false, true);
    // oglądanie broni (F): dodatkowy ruch broni; gdy prawa dłoń by nie sięgnęła, broń wraca bliżej barku (dłoń nie odkleja się od chwytu)
    if (bron.po) {
      bron.po(g); g.updateWorldMatrix(false, true); ulozDlon(B, false, bron.inst, g.localToWorld(a.copy(bron.inst.gripR)), g.getWorldQuaternion(q), wrist, hq); B.upperarm_r.getWorldPosition(bark);
      const nad = wrist.distanceTo(bark) - ZASIEG * 0.97; if (nad > 0) { d.copy(bark).sub(wrist).normalize().multiplyScalar(nad); g.getWorldPosition(a).add(d); g.position.copy(holder.worldToLocal(a)); }
      g.updateWorldMatrix(false, true);
    }
    const gq = g.getWorldQuaternion(new THREE.Quaternion()), rq = tilt.getWorldQuaternion(new THREE.Quaternion()), prawy = g.localToWorld(bron.inst.gripR.clone()); const U = tilt.userData; tilt.worldToLocal(B.clavicle_l.getWorldPosition(U.obojL || (U.obojL = V())));
    // wahanie zwisającej lewej ręki w rytm kroków: naprzeciw lewej nogi (lewa stopa z przodu = ręka z tyłu), wygładzone
    U.mach = damp(U.mach || 0, clamp((cel[0].z - cel[1].z) * 0.13, -0.065, 0.065), 16, dt); const lewy = lewa(tilt, V()); tilt.localToWorld(lewy);
    ulozDlon(B, false, bron.inst, prawy, gq, wrist, hq); reka(rece[0], V(0.75, -1, 0.25).applyQuaternion(rq));
    ulozDlon(B, true, bron.inst, lewy, gq, wrist, hq);
    const dl = bron.inst.dlonL, naMag = dl ? dl.w : 0; oś.set(0, 0, 1).applyQuaternion(gq);
    // ręka opuszczona przy oglądaniu broni (kotwica „rest”): łokieć zgina się do tyłu, jak w luźno zwisającej ręce
    const wd = dl && dl.wo > 0 ? dl.wo * ((dl.a === 'rest' ? 1 - dl.t : 0) + (dl.b === 'rest' ? dl.t : 0)) : 0, lok = bron.inst.pistol ? V(-0.5, -0.8, 0.35) : V(-0.7, -1, 0); if (wd > 0) lok.lerp(a.set(-0.35, 0, 1), st(wd));
    reka(rece[1], lok.applyQuaternion(rq), 1 - Math.max(naMag, wd));   // pistolet: łokieć nisko i lekko z tyłu, więc nadgarstek jest prawie prosty
    // kierunek lewego przedramienia w układzie tułowia: po nim układa się zwisająca dłoń w następnej klatce (index.html inspLeft)
    B.lowerarm_l.getWorldPosition(a); B.hand_l.getWorldPosition(b).sub(a).normalize(); (U.przedL || (U.przedL = V())).copy(b).applyQuaternion(q.copy(rq).invert());
    // magazynek trzymany w dłoni idzie za nią, gdy ręka nie sięga tak daleko, jak chce animacja przeładowania
    if (dl && dl.mag && naMag > 0 && bron.inst.mag.parent) { B.hand_l.getWorldPosition(a).sub(celD).applyQuaternion(q.copy(gq).invert()).divideScalar(g.scale.x); bron.inst.mag.position.addScaledVector(a, st((naMag - 0.6) / 0.4)); }
  };
  return H;
}
