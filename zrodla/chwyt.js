// Dłonie Ziarka na broni, wspólne dla widoku zza pleców (gracz-ziarek.js) i z oczu (rece-ziarek.js).
// Układy dłoni liczy narzedzia/chwyt-dloni.mjs: każdy człon każdego palca opiera się o powierzchnię danej broni. Tu są odtwarzane i płynnie mieszane:
// chwyt -> magazynek -> chwyt przy przeładowaniu, luźna dłoń przy oglądaniu broni, ściągnięcie spustu przy strzale.
import * as THREE from 'three';
import { DANE } from './chwyt-dane.js';
export { DANE };

const NAZWY = ['index', 'middle', 'ring', 'pinky', 'thumb'].flatMap((f) => [1, 2, 3].map((i) => `${f}_0${i}`)), V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const zgiecie = (z, k) => Q().setFromAxisAngle(new THREE.Vector3(0, 0, 1), z * k);
// dłoń luźna i otwarta (do puszczania i łapania); k = 1 prawa, -1 lewa
const poza = (t) => [1, -1].map((k) => [...t.flat().map((z) => zgiecie(z, k)), Q(), Q(), Q()]);
const LUZNA = poza([[-0.30, -0.45, -0.28], [-0.38, -0.55, -0.32], [-0.46, -0.60, -0.35], [-0.52, -0.62, -0.36]]), OTWARTA = poza([[-0.10, -0.22, -0.14], [-0.12, -0.26, -0.16], [-0.16, -0.28, -0.18], [-0.20, -0.30, -0.20]]);
// dłoń zwisająca przy udzie (ręka opuszczona przy oglądaniu broni, postać widziana z zewnątrz): palce tylko lekko ugięte
const ZWIS = poza([[-0.13, -0.25, -0.15], [-0.16, -0.29, -0.17], [-0.20, -0.31, -0.19], [-0.25, -0.33, -0.21]]);
const F0 = [1, -1].map((k) => new THREE.Vector3(0.72 * k, -0.694, 0).normalize()), P0 = [1, -1].map((k) => new THREE.Vector3(-0.694 * k, -0.72, 0).normalize());
const M = new THREE.Matrix4(), M0 = new THREE.Matrix4(), zt = V(), a = V(), b = V(), q = Q(), q1 = Q(), baza = (m, F, P) => m.makeBasis(F, P, zt.crossVectors(F, P));
const dekoduj = (d) => ({ p: V().fromArray(d.p), q: Q().fromArray(d.q), k: d.k.map((x) => Q().fromArray(x)) }), pam = new Map();
const dane = (id) => { const z = DANE[id] || DANE.ak47; let w = pam.get(z); if (!w) { w = {}; for (const n of ['R', 'L', 'Lo', 'M']) if (z[n]) w[n] = dekoduj(z[n]); for (const n in z.O || {}) w[n] = dekoduj(z.O[n]); pam.set(z, w); } return w; };
const gladko = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, OX = new THREE.Vector3(1, 0, 0), SPUST = [1, 2].map((i) => zgiecie(-0.13 * i, 1));
// miejsce chwytania włożonego magazynka (jak magGrabPoint w weaponry.js)
const magPunkt = (inst, out) => out.copy(inst.anchors.magWell).addScaledVector(inst.magDir, inst.pistol ? 0.085 : 0.1);
const uklad = () => ({ o: V(), q: Q(), k: Array.from({ length: 15 }, Q) }), A = uklad(), B1 = uklad(), C = uklad();
// Jeden układ lewej dłoni: o = nadgarstek względem punktu, w który celuje ręka. nazwa: L chwyt, M magazynek, rest = ręka opuszczona, inne = kotwice oglądania (inspect.js)
function wczytaj(out, D, inst, nazwa, cel, st) {
  const d = D[nazwa === 'grip' || nazwa === 'L' ? (OCZY && D.Lo ? 'Lo' : 'L') : nazwa];
  if (nazwa === 'rest' || !d) {                                         // luźna dłoń w kierunku podanym przez choreografię: n = od dłoni na zewnątrz, w = ku łokciowi
    a.fromArray(cel.w).negate().normalize(); b.fromArray(cel.n).negate(); b.addScaledVector(a, -b.dot(a)).normalize(); const j = 0.9 / (inst.pistol ? 0.816 : 0.75);
    out.q.setFromRotationMatrix(baza(M, a, b).multiply(baza(M0, F0[1], P0[1]).transpose())); if (cel.nadg) out.o.set(0, 0, 0); else out.o.copy(a).multiplyScalar(-0.045 * j).addScaledVector(b, -0.024 * j);   // nadg: cel jest już nadgarstkiem (ręka zwisająca u postaci)
    out.k.forEach((x, i) => x.copy((cel.nadg ? ZWIS : LUZNA)[1][i])); return;
  }
  out.o.copy(d.p); if (nazwa === 'M') out.o.sub(magPunkt(inst, a)); else if (nazwa === 'L' || nazwa === 'grip') out.o.sub(inst.gripL || out.o); else out.o.sub(a.fromArray(cel.p));
  out.q.copy(d.q); out.k.forEach((x, i) => x.copy(d.k[i])); if (nazwa === 'M' && st.rot) { q1.setFromAxisAngle(OX, st.rot); out.o.applyQuaternion(q1); out.q.premultiply(q1); }
}
// w połowie drogi między chwytami palce się otwierają, żeby nie przejść przez broń
// tq: osobne tempo obrotu dłoni (ręka opuszczana u postaci: dłoń od razu układa się wzdłuż przedramienia, a do chwytu obraca się dopiero pod koniec drogi)
function zmieszaj(x, y, t, tq = t) { x.o.lerp(y.o, t); x.q.slerp(y.q, tq); const otw = Math.sin(Math.PI * t) ** 2 * 0.9; for (let i = 0; i < 15; i++) { x.k[i].slerp(y.k[i], gladko(t)); if (otw > 0.001) x.k[i].slerp(OTWARTA[1][i], otw); } }

// inst = broń, punkt = cel dłoni w świecie, gq = obrót broni w świecie; wynik: wrist i hq = nadgarstek i obrót dłoni w świecie, palce ustawione.
// inst.dlonL (tylko lewa): {w: 0..1 ile dłoni jest na magazynku, rot: obrót magazynka, wo: 0..1 ile z choreografii oglądania, a, b, t: między którymi kotwicami, pa, pb: te kotwice}
// oczy = widok z oczu: tam lewa dłoń może mieć własny układ (Lo), bo przedramię idzie do broni z innej strony niż u postaci zza pleców
let OCZY = false;
export function ulozDlon(B, lewa, inst, punkt, gq, wrist, hq, oczy = false) {
  OCZY = oczy;
  const D = dane(inst.id), s = inst.group.scale.x, bok = lewa ? '_l' : '_r';
  if (!lewa) {
    wrist.copy(D.R.p).multiplyScalar(s).applyQuaternion(gq).add(punkt); hq.copy(gq).multiply(D.R.q); for (let j = 0; j < 15; j++) B[NAZWY[j] + bok].quaternion.copy(D.R.k[j]);
    // spust: palec ściąga go w chwili strzału i puszcza w 0,12 s
    const t = inst.strzal ? (performance.now() - inst.strzal) / 1000 : 1, c = t < 0.03 ? 1 : 1 - gladko((t - 0.03) / 0.12);
    // broń z ruchomym językiem spustu (model.parts.trigger): język cofa się razem z palcem, który na nim leży
    const jez = inst.model && inst.model.parts.trigger; if (jez) jez.rotation.x = -(jez.userData.kat || 0.17) * Math.max(0, c);
    if (c > 0) SPUST.forEach((z, i) => B[`index_0${i + 2}` + bok].quaternion.multiply(q.identity().slerp(z, c)));
    return;
  }
  const st = inst.dlonL || BRAK;
  // odciąganie rączki zamka: cała poza dłoni pochodzi z drogi po kluczach (rackUklad), cel ręki to już nadgarstek
  if (st.rack) { wrist.copy(punkt); hq.copy(gq).multiply(st.rack.q); for (let j = 0; j < 15; j++) B[NAZWY[j] + bok].quaternion.copy(st.rack.k[j]); return; }
  wczytaj(A, D, inst, 'L', null, st);
  if (st.w > 0) { wczytaj(B1, D, inst, 'M', null, st); zmieszaj(A, B1, st.w); }
  if (st.wo > 0) { wczytaj(B1, D, inst, st.a, st.pa, st); if (st.a !== st.b && st.t > 0) { wczytaj(C, D, inst, st.b, st.pb, st); zmieszaj(B1, C, st.t, st.b === 'rest' && st.pb.nadg ? gladko(st.t * 1.7) : st.a === 'rest' && st.pa.nadg ? gladko((st.t - 0.4) / 0.6) : st.t); } if (st.wo < 1) zmieszaj(A, B1, st.wo); else { A.o.copy(B1.o); A.q.copy(B1.q); B1.k.forEach((x, i) => A.k[i].copy(x)); } }
  wrist.copy(A.o).multiplyScalar(s).applyQuaternion(gq).add(punkt); hq.copy(gq).multiply(A.q); for (let j = 0; j < 15; j++) B[NAZWY[j] + bok].quaternion.copy(A.k[j]);
}
const BRAK = { w: 0, wo: 0 };

// ---- droga lewej dłoni przy odciąganiu rączki zamka (przeładowanie) ----
// Klucze z weaponry.js (RACK[id].droga) w układzie broni; między kluczami nadgarstek idzie krzywą Hermite'a (w kluczach `stop` staje), obrót dłoni i palce
// przechodzą płynnie z klucza do klucza. Wynik: o = nadgarstek w układzie broni, q = obrót dłoni, k = stawy palców (otw = ile dłoni otwartej, luz = ile luźnej, kc = jaka część tego dotyczy kciuka: przy samym łożu kciuk zostaje jak w chwycie, bo otwierany wchodził w łoże). cofMin: pusty pistolet (zamek czeka z tyłu).
const RT = [], RW = [], RU = uklad(), rq0 = Q(), rq1 = Q(), rp0 = V(), rp1 = V(), rpa = V(), rpb = V(), rk0 = Array.from({ length: 15 }, Q), rk1 = Array.from({ length: 15 }, Q);
export function rackUklad(inst, kl, t, skok, cofMin = 0, oczy = false) {
  const D = dane(inst.id); if (!kl) return null;
  const P = { M: D.M, R: D.rack, L: oczy && D.Lo ? D.Lo : D.L }, n = kl.length;
  const gdzie = (c, out) => { out.copy(P[c.od].p); if (c.d) { out.x += c.d[0]; out.y += c.d[1]; out.z += c.d[2]; } if (c.od === 'R') out.z += skok * Math.max(c.cof || 0, cofMin); return out; };
  const obrot = (c, out) => { const o = c.q || c.od; if (typeof o === 'string') return out.copy(P[o].q); return out.copy(P[o[0]].q).slerp(P[o[1]].q, o[2]); };
  const palce = (c, out) => { const p = P[typeof c.q === 'string' ? c.q : c.q ? (c.q[2] < 0.5 ? c.q[0] : c.q[1]) : c.od].k; const kc = c.kc == null ? 1 : c.kc; for (let j = 0; j < 15; j++) { const m = j < 12 ? 1 : kc; out[j].copy(p[j]); if (c.otw) out[j].slerp(OTWARTA[1][j], c.otw * m); if (c.luz) out[j].slerp(LUZNA[1][j], c.luz * m); } };
  // czasy kluczy pośrednich: rozłożone po długości drogi między kluczami `stop` (z dodatkiem 3 cm na odcinek, żeby krótkie odcinki przy chwycie nie były szarpnięciem);
  // wpisane w kluczach t punktów pośrednich są tylko orientacyjne. Bez tego długi odcinek obok broni wypadał na kilka klatek (ponad 4 m/s).
  const tt = RT; tt.length = n; for (let i = 0; i < n; i++) tt[i] = kl[i].t;
  for (let a = 0, b = 1; b < n; b++) if (kl[b].stop || b === n - 1) {
    if (b - a > 1) { let s = 0; for (let i = a; i < b; i++) s += RW[i] = gdzie(kl[i], rp0).distanceTo(gdzie(kl[i + 1], rp1)) + 0.03; let c = 0; for (let i = a; i < b - 1; i++) { c += RW[i]; tt[i + 1] = kl[a].t + (kl[b].t - kl[a].t) * c / s; } }
    a = b; }
  if (t <= kl[0].t) { gdzie(kl[0], RU.o); obrot(kl[0], RU.q); palce(kl[0], RU.k); return RU; }
  if (t >= kl[n - 1].t) { gdzie(kl[n - 1], RU.o); obrot(kl[n - 1], RU.q); palce(kl[n - 1], RU.k); return RU; }
  let i = 0; while (i < n - 2 && t > tt[i + 1]) i++;
  const a = kl[i], b = kl[i + 1], h = tt[i + 1] - tt[i], u = (t - tt[i]) / h, u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  gdzie(a, rp0); gdzie(b, rp1);
  // styczne Catmulla-Roma z sąsiednich kluczy; w kluczu `stop` prędkość zero
  if (a.stop || i === 0) rpa.set(0, 0, 0); else rpa.copy(rp1).sub(gdzie(kl[i - 1], RU.o)).multiplyScalar(h / (tt[i + 1] - tt[i - 1]));
  if (b.stop || i === n - 2) rpb.set(0, 0, 0); else gdzie(kl[i + 2], rpb).sub(rp0).multiplyScalar(h / (tt[i + 2] - tt[i]));
  RU.o.set(0, 0, 0).addScaledVector(rp0, h00).addScaledVector(rpa, h10).addScaledVector(rp1, h01).addScaledVector(rpb, h11);
  const s = h10 * (a.stop ? 0 : 1) + h01 + h11 * (b.stop ? 0 : 1);
  RU.q.copy(obrot(a, rq0)).slerp(obrot(b, rq1), s); palce(a, rk0); palce(b, rk1); for (let j = 0; j < 15; j++) RU.k[j].copy(rk0[j]).slerp(rk1[j], s);
  return RU;
}
