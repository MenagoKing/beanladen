// Upadek po śmierci dla postaci ze szkieletem (Ziarek i jego skiny, stojące postacie z mapy Test): pełna fizyka ciała zamiast gotowej animacji.
// Ciało to 18 punktów (głowa, barki, pas, biodra, łokcie, nadgarstki, dłonie, kolana, kostki, palce stóp) połączonych odcinkami stałej długości.
// Tułów zgina się w pasie (w przód mocno, w tył i na boki trochę, skręt do ok. 35°), szyja jest luźna, więc ciało osuwa się i składa, a nie pada jak deska.
// Start: dokładnie ta poza i ten pęd, które postać miała w chwili śmierci, plus uderzenie kuli w miejsce trafienia. Dlatego każdy upadek jest inny:
// w biegu postać przewraca się przez własne nogi, po strzale w głowę głowa leci pierwsza, a nogi od razu miękną; po strzale w tułów nogi trzymają
// jeszcze ułamek sekundy (każda inaczej), potem kolana puszczają.
// Stawy mają zakresy (kolano zgina się tylko do przodu, biodro, kostka, nadgarstek i szyja nie wykręcają się), ręce i nogi nie wchodzą w tułów ani w siebie,
// całość zderza się z podłożem i bryłami mapy (te same co w ragdoll.js). Gdy ciało się uspokoi, fizyka staje.
// Ciało nie gaśnie: gdy postać wraca do gry, zostaje po niej leżąca kopia (zwloki), która w razie potrzeby dokańcza upadek.
// Ruch jest w całości liczony tym kodem; nie ma tu animacji z innych gier.
import * as THREE from 'three';
import { clone as klonuj } from 'three/addons/utils/SkeletonUtils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
// numery punktów
const HD = 0, SL = 1, SR = 2, EL = 3, ER = 4, WL = 5, WR = 6, HL = 7, HR = 8, KL = 9, KR = 10, FL = 11, FR = 12, TL = 13, TR = 14, ML = 15, MR = 16, BR = 17, N = 18;
// masa (kg, umownie), promień zderzenia (metry modelu), tarcie spoczynkowe o podłoże (w ruchu 0,8 tego)
const MASA = [4.5, 6.5, 6.5, 2, 2, 1.2, 1.2, 7.5, 7.5, 4, 4, 2.2, 2.2, 1.2, 1.2, 0.6, 0.6, 11];
const PROM = [0.135, 0.085, 0.085, 0.045, 0.045, 0.042, 0.042, 0.095, 0.095, 0.055, 0.055, 0.062, 0.062, 0.04, 0.04, 0.034, 0.034, 0.105];
const MI = [0.45, 0.55, 0.55, 0.5, 0.5, 0.5, 0.5, 0.55, 0.55, 0.35, 0.35, 0.6, 0.6, 0.5, 0.5, 0.5, 0.5, 0.55], MI_STOI = 1.1, ODBICIE = 0.06;
const KOSCI = ['head', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r', 'middle_01_l', 'middle_01_r'];
// kończyny: kość, jej punkt, punkt następnego stawu (kolejność: od tułowia na zewnątrz)
const KONCZYNY = [['upperarm_l', SL, EL], ['lowerarm_l', EL, WL], ['hand_l', WL, ML], ['upperarm_r', SR, ER], ['lowerarm_r', ER, WR], ['hand_r', WR, MR],
  ['thigh_l', HL, KL], ['calf_l', KL, FL], ['foot_l', FL, TL], ['thigh_r', HR, KR], ['calf_r', KR, FR], ['foot_r', FR, TR]];
// te kości zostają tak, jak były w chwili śmierci
const SZTYWNE = ['clavicle_l', 'clavicle_r'];
// kości lędźwi: biorą po części wygięcia między miednicą a klatką (0 = jak miednica, 1 = jak klatka)
const LEDZWIE = [['spine_01', 0.34], ['spine_02', 0.68]];
// luźna dłoń: zgięcie trzech stawów każdego palca (radiany, jak w pozie lobby)
const PALCE = { index: [-0.2, -0.32, -0.2], middle: [-0.3, -0.42, -0.25], ring: [-0.4, -0.5, -0.3], pinky: [-0.46, -0.54, -0.32] };
const PED = 0.78;                                               // tyle pędu z biegu zostaje w ciele (z pełnym pędem postać robiła przewrót przez głowę)
const MAX_ZWLOK = 10, MAX_JEDNEJ = 3;                             // tyle ciał leży naraz na mapie; tyle po jednej postaci
const ZNIKA = 3.5, GASNIE = 0.45;                                    // ciało leży tyle sekund od śmierci, potem gaśnie przez GASNIE sekund
const CIAZENIE = 0.64;                                             // część ciążenia gry działająca na padające ciało (pełne dawało upadek w 0,35 s, jak kamień)
const TONUS = 3.2;                                                 // opór stawów: tyle na sekundę wygasa ruch kończyny względem reszty ciała
const STAWY = [[1, 3], [3, 5], [5, 15], [2, 4], [4, 6], [6, 16], [7, 9], [9, 11], [11, 13], [8, 10], [10, 12], [12, 14]];   // bark-łokieć-nadgarstek-dłoń, biodro-kolano-kostka-palce
const KREG = [[1, 7], [2, 8], [1, 8], [2, 7], [0, 1], [0, 2]];     // to samo dla kręgosłupa (barki względem bioder) i szyi, dwa razy mocniej
const PRZEWROT = 4.5;                                              // przyspieszenie (m/s²), z jakim przewraca się tułów, który został w siadzie
const SER_L = 0.62, SER_A = 14;                                    // prostowanie podkurczonej nogi: poniżej jakiej części długości i z jakim największym przyspieszeniem (m/s²)
const TON_UDA = 0.4;                                               // opór biodro-kolano jako część TONUS
const NAP_KREG = 0.25;                                             // jaka część napięcia po trafieniu dotyczy kręgosłupa
const TRZ_PELNA = 0.35;                                            // przez taką część czasu trzymania noga nie ugina się wcale
const NA_BOK_KOL = 5;                                              // przyspieszenie (m/s²), z jakim zgięte kolano leżącego opada na zewnątrz
const STOPA_K = 0.01, STOPA_MAX = 0.0015;                          // luźna kostka: jaka część odchylenia stopy wraca na raz i najwyżej ile (m)
const MAXK_L = 0.0004;                                             // najmniejsze ugięcie kolana do przodu: największa poprawka na raz (m)
const STAW_WRACA = 0.00015;                                        // tyle na raz (m) staw nogi zmniejsza stare przekroczenie zakresu
const KOL_NA = 1.75, KOL_DO = 1.75, KOL_MAX = 0.003;                 // kolano: odchylenie na zewnątrz, do środka (rad) i największa poprawka na raz (m)
const SPREZ = 38;                                                  // sprężystość kręgosłupa (1/s²): przyspieszenie prostowania na metr ugięcia pasa
const ZGIECIE = 0.46, WYPROST = 0.15, NA_BOK = 0.19, SKRET = 0.6;   // zakres pasa: ugięcie w przód (ok. 55°), w tył (ok. 17°), na bok (ok. 22°) jako część odległości pas-barki; skręt barków względem bioder w radianach

export function nowyUpadek({ scene, collide, friction, G, STEP, P }) {
  const a = V(), b = V(), c = V(), d = V(), u = V(), x = V(), f = V(), z = V(), sm = V(), hm = V(), t1 = V(), t2 = V(), t3 = V();
  const q1 = Q(), q2 = Q(), q3 = Q(), QL = Q(), QU = Q(), Wp = Q(), m4 = new THREE.Matrix4(), eu = new THREE.Euler();
  let zegar = 0;                                                 // czas tego modułu (sekundy), do liczenia wieku ciał
  const lezace = [];                                             // kopie ciał zostawione na mapie, od najstarszej

  // układy tułowia: u = w górę ciała, x = w prawo, f = przód; out = obrót tego układu w świecie. Miednica: biodra -> pas. Klatka: pas -> barki.
  function rama(S, lewy, prawy, dol, out) {
    sm.copy(S[SL].p).add(S[SR].p).multiplyScalar(0.5); hm.copy(S[HL].p).add(S[HR].p).multiplyScalar(0.5);
    if (dol) u.copy(S[BR].p).sub(hm); else u.copy(sm).sub(S[BR].p); if (u.lengthSq() < 1e-8) u.set(0, 1, 0); u.normalize();
    x.copy(S[prawy].p).sub(S[lewy].p); x.addScaledVector(u, -x.dot(u)); if (x.lengthSq() < 1e-8) x.set(1, 0, 0).addScaledVector(u, -u.x); x.normalize();
    z.crossVectors(x, u); f.copy(z).negate();
    if (out) out.setFromRotationMatrix(m4.makeBasis(x, u, z));
  }
  const ramaM = (S, out) => rama(S, HL, HR, true, out), ramaK = (S, out) => rama(S, SL, SR, false, out);
  // kości między miednicą a daną kością (bez obu końców)
  function sciezka(U, kosc) {
    const l = []; let o = kosc.parent, odM = false;
    while (o && o !== U.par) { if (o === U.B.pelvis) { odM = true; break; } l.unshift(o); o = o.parent; }
    return { l, odM };
  }
  // obrót rodzica kości w świecie, z aktualnych obrotów kości na ścieżce
  function swiatRodzica(U, sc, out) { out.copy(sc.odM ? U.Wm : U.parQ); for (const o of sc.l) out.multiply(o.quaternion); return out; }

  // H: postać (H.root, H.bones, H.czesci, H.rest); o: dir (kierunek kuli, poziomo, długość 1), head, force, vel (prędkość postaci), near (bryły), punkt (miejsce trafienia)
  function start(H, o) {
    const B = H.bones;
    for (const n of ['pelvis', 'spine_03', 'neck_01', ...KOSCI]) if (!B[n]) return null;
    H.root.updateWorldMatrix(true, true);
    const U = { H, B, t: 0, h: STEP, sen: false, cisza: 0, S: [], W: [], near: o.near || [], par: B.pelvis.parent, parQ: Q(), parM: new THREE.Matrix4(), Wm: Q(), kon: [], inne: [], kreg: [], pel0: B.pelvis.position.clone(), kadr: [],
      trz: [[HL, FL, 0, 1], [HR, FR, 0, 1]] };
    const sk = B.pelvis.getWorldScale(a).x || 1; U.sk = sk; U.ur = zegar;
    // punkty z pozy
    for (let i = 0; i < N; i++) { const pt = P(); if (i < BR) B[KOSCI[i]].getWorldPosition(pt.p); pt.r = PROM[i] * sk; pt.w = 1 / MASA[i]; pt.dn = 0; pt.byl = false; U.S.push(pt); }
    // pas: tam, gdzie zgina się kręgosłup (kość lędźwi), a gdy jej nie ma, trochę poniżej połowy tułowia
    if (B.spine_02) B.spine_02.getWorldPosition(U.S[BR].p); else U.S[BR].p.copy(U.S[HL].p).add(U.S[HR].p).multiplyScalar(0.5).lerp(a.copy(U.S[SL].p).add(U.S[SR].p).multiplyScalar(0.5), 0.45);
    U.S[HD].p.set(0, 0.06, 0); B.head.localToWorld(U.S[HD].p);                     // środek głowy, nie nasada szyi
    const S = U.S;
    // poza żywej postaci jest poprawna: punkt, który lekko „wchodzi” w podłoże albo ścianę (podeszwa, dłoń przy murku), dostaje mniejszy promień zamiast podskoku
    for (let i = 0; i < N; i++) { const pt = S[i]; a.copy(pt.p); if (collide(pt, pt.r, U.near)) { const g = a.distanceTo(pt.p); if (g < 0.075 * sk) { pt.r = Math.max(0.012 * sk, pt.r - g - 0.002 * sk); pt.p.copy(a); } } pt.hit = false; }
    // układy tułowia w chwili startu i to, jak kości siedzą w tych układach
    U.par.getWorldQuaternion(U.parQ);
    ramaM(S, QL); q1.copy(QL).invert();
    U.relP = B.pelvis.getWorldQuaternion(Q()).premultiply(q1); U.offP = B.pelvis.getWorldPosition(V()).sub(hm).applyQuaternion(q1);
    ramaK(S, QU); q2.copy(QU).invert();
    U.relK = B.spine_03.getWorldQuaternion(Q()).premultiply(q2); U.relN = B.neck_01.getWorldQuaternion(Q()).premultiply(q2); U.relG = B.head.getWorldQuaternion(Q()).premultiply(q2);
    U.offN = B.neck_01.getWorldPosition(V()).sub(sm); U.osG = S[HD].p.clone().sub(a.copy(U.offN).add(sm)).normalize().applyQuaternion(q2); U.offN.applyQuaternion(q2);
    const prowadzone = new Set([B.pelvis, B.spine_03, B.neck_01, B.head, ...SZTYWNE.map((n) => B[n])]);
    for (const [n, k] of LEDZWIE) if (B[n]) { prowadzone.add(B[n]); const w = B[n].getWorldQuaternion(Q()); U.kreg.push({ b: B[n], k, rM: w.clone().premultiply(q1), rK: w.clone().premultiply(q2), sc: sciezka(U, B[n]) }); }
    U.scK = sciezka(U, B.spine_03); U.scN = sciezka(U, B.neck_01); U.scG = sciezka(U, B.head);
    // pas w spoczynku: jak daleko jest od linii biodra-barki (w przód i w bok), od tego liczy się zakres wygięcia
    { a.copy(sm).sub(hm).normalize(); b.copy(S[BR].p).sub(hm); b.addScaledVector(a, -b.dot(a)); c.copy(S[SR].p).sub(S[SL].p).add(S[HR].p).sub(S[HL].p); c.addScaledVector(a, -c.dot(a)).normalize(); d.crossVectors(a, c);
      U.ug0f = b.dot(d); U.ug0x = b.dot(c); U.ugA = Math.min(S[BR].p.distanceTo(sm), S[BR].p.distanceTo(hm)); U.szyja = S[HD].p.distanceTo(sm); }
    for (const [n, i, j] of KONCZYNY) {
      const k = B[n]; prowadzone.add(k);
      U.kon.push({ k, i, j, L0: k.quaternion.clone(), os: a.copy(S[j].p).sub(S[i].p).normalize().applyQuaternion(k.getWorldQuaternion(q3).invert()).clone(), sc: sciezka(U, k) });
    }
    // pozostałe kości rozluźniają się: palce lekko się zginają, reszta (kciuki, skręty przedramion) wraca do pozy spoczynkowej
    for (const n in B) if (!prowadzone.has(B[n])) {
      const m = /^(index|middle|ring|pinky)_0([123])_([rl])$/.exec(n), cel = Q();
      if (m) cel.setFromEuler(eu.set(0, 0, PALCE[m[1]][m[2] - 1] * (m[3] === 'r' ? 1 : -1)));
      U.inne.push({ k: B[n], L0: B[n].quaternion.clone(), cel });
    }
    // odcinki: [i, j, długość, rodzaj, największa] (0 = stała długość, 1 = nie krócej niż, 2 = między długością a największą)
    const dl = (i, j) => S[i].p.distanceTo(S[j].p), W = U.W, st = (i, j) => W.push([i, j, dl(i, j), 0]), mn = (i, j, m) => W.push([i, j, Math.min(dl(i, j), m), 1]);
    const kat = (i, j, k, od, doK) => { const p = dl(i, j), r = dl(j, k), l = dl(i, k), od2 = Math.sqrt(p * p + r * r - 2 * p * r * Math.cos(od)), do2 = Math.sqrt(p * p + r * r - 2 * p * r * Math.cos(doK)); W.push([i, k, Math.min(l, od2), 2, Math.max(l, do2)]); };
    st(SL, SR); st(HL, HR); st(BR, SL); st(BR, SR); st(BR, HL); st(BR, HR);          // dwa sztywne trójkąty (klatka, miednica) złączone w pasie
    for (const i of [SL, SR]) W.push([HD, i, dl(HD, i) * 0.72, 2, dl(HD, i) * 1.22]);   // głowa: przechyla się na boki do ok. 30°
    mn(HD, BR, dl(HD, BR) * 0.87);                                                  // i do ok. 60° w przód albo w tył
    st(SL, EL); st(EL, WL); st(WL, ML); st(SR, ER); st(ER, WR); st(WR, MR); st(HL, KL); st(KL, FL); st(FL, TL); st(HR, KR); st(KR, FR); st(FR, TR);
    kat(KL, FL, TL, 1.3, 2.9); kat(KR, FR, TR, 1.3, 2.9);                          // kostka: od zadartej stopy do obciągniętych palców
    kat(EL, WL, ML, 1.9, Math.PI); kat(ER, WR, MR, 1.9, Math.PI);                    // nadgarstek: do ok. 70°
    U.noga = [dl(HL, KL) + dl(KL, FL), dl(HR, KR) + dl(KR, FR)];
    W.push([HL, FL, Math.min(dl(HL, FL), U.noga[0] * 0.4), 2, Math.max(dl(HL, FL), U.noga[0] * 0.997)], [HR, FR, Math.min(dl(HR, FR), U.noga[1] * 0.4), 2, Math.max(dl(HR, FR), U.noga[1] * 0.997)]); mn(SL, WL, (dl(SL, EL) + dl(EL, WL)) * 0.35); mn(SR, WR, (dl(SR, ER) + dl(ER, WR)) * 0.35);
    mn(KL, KR, 0.12 * sk); mn(FL, FR, 0.11 * sk); mn(KL, FR, 0.1 * sk); mn(KR, FL, 0.1 * sk); mn(TL, TR, 0.085 * sk); mn(TL, FR, 0.09 * sk); mn(TR, FL, 0.09 * sk);
    for (const i of [EL, ER, WL, WR, ML, MR]) mn(HD, i, (PROM[HD] + PROM[i] + 0.01) * sk);
    mn(HD, KL, 0.2 * sk); mn(HD, KR, 0.2 * sk); mn(SL, KL, 0.16 * sk); mn(SR, KR, 0.16 * sk); mn(SL, KR, 0.16 * sk); mn(SR, KL, 0.16 * sk); mn(WL, WR, 0.07 * sk); mn(ML, MR, 0.06 * sk);
    mn(BR, KL, 0.2 * sk); mn(BR, KR, 0.2 * sk); mn(BR, FL, 0.17 * sk); mn(BR, FR, 0.17 * sk); mn(HD, FL, 0.2 * sk); mn(HD, FR, 0.2 * sk);
    // nogi puszczają jedna po drugiej: słabsza prawie od razu, mocniejsza trzyma jeszcze ułamek sekundy i dopiero potem się ugina. Ciało przechyla się
    // przez to na stronę słabszej nogi i pada bokiem, zamiast równo siadać na obu nogach jak na krzesło. Strzał w głowę: obie prawie od razu.
    const los = Math.random;
    { const kr = 0.07 + los() * 0.07, dlu = 0.3 + los() * 0.14, sl = los() < 0.5;
      U.trzyma = o.head ? [0.05 + los() * 0.06, 0.05 + los() * 0.07] : sl ? [dlu, kr] : [kr, dlu];
      const dol = Math.min(S[FL].p.y, S[FR].p.y); for (let n = 0; n < 2; n++) if (S[n ? FR : FL].p.y > dol + 0.07 * sk) U.trzyma[n] = Math.min(U.trzyma[n], 0.05);
      // w biegu nogi nie hamują ciała: puszczają prawie od razu, a pęd niesie ciało do przodu (inaczej postać gasła w miejscu i zwijała się nad stopą)
      const pr = o.vel ? Math.hypot(o.vel.x, o.vel.z) : 0, kb = clamp((pr - 1.6) / 1.2, 0, 1); for (let n = 0; n < 2; n++) U.trzyma[n] = lerp(U.trzyma[n], Math.min(U.trzyma[n], 0.05 + los() * 0.06), kb); }     // noga w powietrzu (w wykroku) niczego nie trzyma
    U.stoi = [dl(HL, FL), dl(HR, FR)]; U.nadB = [0, 0]; U.nadK = [0, 0]; U.napiecie = o.head ? 0.8 : 3.5;
    U.przew = V(-o.dir.z, 0, o.dir.x).multiplyScalar(los() < 0.5 ? -1 : 1).addScaledVector(o.dir, 0.35).normalize();   // w tę stronę przewróci się tułów, który został w siadzie
    // prędkości: pęd postaci + uderzenie kuli. Kula nie odrzuca całego ciała (to wyglądało jak kopnięcie), tylko szarpie miejsce trafienia: reszta
    // zostaje w tyle, więc ciało zgina się wokół trafienia, a potem osuwa, bo nogi puszczają. Ręce nie dostają własnego ruchu poza drobnym rozrzutem.
    const dir = o.dir, sila = o.force || 1, bok = V(-dir.z, 0, dir.x), skret = (los() - 0.5) * 1.4, pv = o.vel || a.set(0, 0, 0), vel = S.map(() => V(pv.x * PED, clamp(pv.y || 0, -3, 3), pv.z * PED));
    const pchnij = (i, kx, ky, kb) => { vel[i].addScaledVector(dir, kx * sila).addScaledVector(bok, kb || 0); vel[i].y += ky || 0; };
    sm.copy(S[SL].p).add(S[SR].p).multiplyScalar(0.5); hm.copy(S[HL].p).add(S[HR].p).multiplyScalar(0.5);
    if (o.head) { pchnij(HD, 3.0, 0.3, skret * 0.6); pchnij(SL, 0.8, 0, skret * 0.5); pchnij(SR, 0.8, 0, -skret * 0.5); pchnij(BR, 0.3); }
    else {
      // w tułów: mocniej dostaje ta strona, która jest bliżej miejsca trafienia (ciało się obraca); wysoko - barki, w środek - pas, nisko - biodra
      let wl = 0.5, nisko = 0.3;
      if (o.punkt) { wl = clamp(0.5 + (o.punkt.distanceTo(S[SR].p) - o.punkt.distanceTo(S[SL].p)) * 2.2, 0.15, 0.85); nisko = clamp((sm.y - o.punkt.y) / Math.max(0.05, sm.y - hm.y), 0, 1.3); }
      const n1 = Math.min(1, nisko), kG = 1 - n1, kB = 1 - Math.abs(n1 - 0.5) * 2, kH = n1, s0 = 1.5, gora = s0 * (0.4 + 1.0 * kG);
      pchnij(SL, gora * wl * 2, 0.1, skret * 0.5); pchnij(SR, gora * (1 - wl) * 2, 0.1, -skret * 0.5);
      pchnij(BR, s0 * (0.55 + 0.95 * kB + 0.3 * kH)); pchnij(HL, s0 * (0.2 + 0.95 * kH)); pchnij(HR, s0 * (0.2 + 0.95 * kH)); pchnij(HD, s0 * (0.25 * kG - 0.2 * kB));
      if (nisko > 1) { const n = wl > 0.5 ? KL : KR; pchnij(n, 2.2, 0.3); }                 // w nogę: kolano ucieka
    }
    // ręce puszczają broń i opadają: tułów leci w dół prawie swobodnie, więc bez własnego ruchu w dół ręce zostawałyby wyciągnięte przed siebie aż do ziemi
    for (const i of [WL, WR]) pchnij(i, (los() - 0.3) * 0.6, -(1.0 + los() * 0.9), (los() - 0.5) * 1.4);
    for (const i of [EL, ER]) pchnij(i, (los() - 0.3) * 0.4, -(0.4 + los() * 0.5), (los() - 0.5) * 0.7);
    // kolana uginają się do przodu od pierwszej chwili: wyprostowana noga bez mięśni nie jest podporą. Bez tego prosta noga w wykroku hamowała ciało jak tyczka
    // (postać w biegu kończyła w szpagacie) albo ciało padało do przodu sztywno jak deska.
    ramaM(S, null); for (const i of [KL, KR]) vel[i].addScaledVector(f, 0.9 + los() * 0.8);
    vel[ML].copy(vel[WL]); vel[MR].copy(vel[WR]); vel[TL].copy(vel[FL]); vel[TR].copy(vel[FR]);
    for (let i = 0; i < N; i++) S[i].o.copy(S[i].p).addScaledVector(vel[i], -STEP);
    // poza kadrem ciało też ma być rysowane (odjeżdża od miejsca, w którym stała postać)
    for (const n of ['skin', 'obrys']) { const m = H.czesci && H.czesci[n]; if (m) { U.kadr.push([m, m.frustumCulled]); m.frustumCulled = false; } }
    pozuj(U);
    return U;
  }

  function odcinek(S, w, szt) {
    const A = S[w[0]], Bp = S[w[1]]; d.copy(Bp.p).sub(A.p); const l = d.length() || 1e-6; let cel = w[2];
    if (w[3] === 1) { if (l >= cel) return; } else if (w[3] === 2) { if (l > w[4]) cel = w[4]; else if (l >= cel) return; }
    const k = (l - cel) / l * szt / (A.w + Bp.w); A.p.addScaledVector(d, k * A.w); Bp.p.addScaledVector(d, -k * Bp.w);
  }
  const z0 = V(), z1 = V(), z2 = V(), z3 = V(), z4 = V();
  const srodek = P(), MAXK = 0.012, GR_K = [SL, SR, BR], GR_B = [BR], GR_M = [HL, HR, BR], WT_K = 1 / (MASA[SL] + MASA[SR] + MASA[BR]), WT_B = 1 / MASA[BR], WT_M = 1 / (MASA[HL] + MASA[HR] + MASA[BR]);
  // kręgosłup i szyja: głowa w stałej odległości od środka barków, pas w zakresie wygięcia, barki nie skręcają się względem bioder za daleko
  function kregoslup(U, S, pierwsza) {
    const A = S[SL], Bq = S[SR], C = S[HL], D = S[HR], Pb = S[BR], Hd = S[HD], sk = U.sk;
    sm.copy(A.p).add(Bq.p).multiplyScalar(0.5); hm.copy(C.p).add(D.p).multiplyScalar(0.5);
    d.copy(Hd.p).sub(sm); const lg = d.length() || 1e-6, lam = (lg - U.szyja) / lg / (Hd.w + 0.25 * (A.w + Bq.w));
    Hd.p.addScaledVector(d, -lam * Hd.w); A.p.addScaledVector(d, 0.5 * lam * A.w); Bq.p.addScaledVector(d, 0.5 * lam * Bq.w);
    a.copy(sm).sub(hm); const lc = a.length(); if (lc < 1e-6) return; a.multiplyScalar(1 / lc);
    x.copy(Bq.p).sub(A.p).add(D.p).sub(C.p); x.addScaledVector(a, -x.dot(a)); if (x.lengthSq() < 1e-8) return; x.normalize(); f.crossVectors(a, x);
    b.copy(Pb.p).sub(hm); b.addScaledVector(a, -b.dot(a));
    if (pierwsza && U.t > 0.25) {                                  // bierna sprężystość: zgięty tułów powoli wraca do prostego (raz na krok, słabo; barki i biodra w jedną stronę, pas w drugą)
      const kS = SPREZ * U.h * U.h * clamp((U.t - 0.25) / 0.4, 0, 1), ex = (U.ug0f - b.dot(f)) * kS, ey = (U.ug0x - b.dot(x)) * kS, M4 = 1 / A.w + 1 / Bq.w + 1 / C.w + 1 / D.w, mB = 1 / Pb.w, kB = M4 / (M4 + mB), kc = mB / (M4 + mB);
      c.set(0, 0, 0).addScaledVector(f, ex).addScaledVector(x, ey); Pb.p.addScaledVector(c, kB); A.p.addScaledVector(c, -kc); Bq.p.addScaledVector(c, -kc); C.p.addScaledVector(c, -kc); D.p.addScaledVector(c, -kc); b.addScaledVector(c, 1);
    }
    const sf = b.dot(f), sx = b.dot(x), R = U.ugA, sf2 = clamp(sf, U.ug0f - ZGIECIE * R, U.ug0f + WYPROST * R), sx2 = clamp(sx, U.ug0x - NA_BOK * R, U.ug0x + NA_BOK * R);
    if (sf2 !== sf || sx2 !== sx) {
      c.set(0, 0, 0).addScaledVector(f, sf2 - sf).addScaledVector(x, sx2 - sx); const l = c.length(), k = Math.min(l * 0.7, MAXK * 1.5 * sk) / l, M4 = 1 / A.w + 1 / Bq.w + 1 / C.w + 1 / D.w, mB = 1 / Pb.w, kB = k * M4 / (M4 + mB), kc = k * mB / (M4 + mB);
      Pb.p.addScaledVector(c, kB); A.p.addScaledVector(c, -kc); Bq.p.addScaledVector(c, -kc); C.p.addScaledVector(c, -kc); D.p.addScaledVector(c, -kc);
    }
    t1.copy(Bq.p).sub(A.p); t1.addScaledVector(a, -t1.dot(a)); t2.copy(D.p).sub(C.p); t2.addScaledVector(a, -t2.dot(a)); const ls = t1.length(), lh = t2.length(); if (ls < 1e-5 || lh < 1e-5) return;
    t3.crossVectors(t2, t1); const fi = Math.atan2(t3.dot(a), t2.dot(t1)), nad = fi > SKRET ? fi - SKRET : fi < -SKRET ? fi + SKRET : 0; if (!nad) return;
    const e = clamp(nad * 0.5, -0.05, 0.05), Is = (1 / A.w + 1 / Bq.w) * ls * ls, Ih = (1 / C.w + 1 / D.w) * lh * lh, es = -e * Ih / (Is + Ih), eh = e * Is / (Is + Ih);
    for (const q of [A, Bq]) { t3.copy(q.p).sub(sm); t1.crossVectors(a, t3); q.p.addScaledVector(t1, es); }
    for (const q of [C, D]) { t3.copy(q.p).sub(hm); t1.crossVectors(a, t3); q.p.addScaledVector(t1, eh); }
  }
  // kierunek Hp -> X w układzie miednicy (u, f, x) jako wychylenie od „w dół ciała”: największe wychylenie zależy od strony (w przód afMax, w tył -afMin,
  // na zewnątrz asMax, do środka -asMin, pomiędzy nimi płynnie). Dwa osobne kąty (zgięcie i odwiedzenie) myliły się przy nodze odchylonej mocno w bok:
  // kolano opadające na ziemię liczyło się jako „zgięcie 180°” i poprawka trzymała je w górze. Poprawka najwyżej `maks` metrów.
  function zakres(S, Hp, X, bokN, afMin, afMax, asMin, asMax, maks, pam, nr, ost) {
    a.copy(X.p).sub(Hp.p); const L = a.length() || 1e-6; a.multiplyScalar(1 / L);
    const pf = a.dot(f), ps = a.dot(x) * bokN, r = Math.hypot(pf, ps); if (r < 1e-4) { if (ost) pam[nr] = 0; return false; }
    const kat = Math.atan2(r, -a.dot(u)), cf = pf / r, cs = ps / r, gf = pf >= 0 ? afMax : -afMin, gs = ps >= 0 ? asMax : -asMin, gr = 1 / Math.sqrt((cf / gf) ** 2 + (cs / gs) ** 2);
    if (kat <= gr) { if (ost) pam[nr] = 0; return kat > gr - 0.05; }
    // Staw jest ogranicznikiem, nie sprężyną: w jednym kroku cofa tylko to, o co noga przekroczyła zakres od poprzedniego kroku (zatrzymuje ruch), a stare
    // przekroczenie zmniejsza bardzo powoli (STAW_WRACA). Poprawka „do końca” w każdym kroku dodawała ruchu: gdy podłoże trzymało kolano, cała szła
    // w miednicę, miednica się unosiła, a nogi leciały za głowę.
    const nad = kat - gr, stop = Math.min(maks, L * Math.max(0, nad - pam[nr]));
    const sn = Math.sin(gr); b.set(0, 0, 0).addScaledVector(u, -Math.cos(gr)).addScaledVector(f, cf * sn).addScaledVector(x, cs * sn * bokN).multiplyScalar(L).add(Hp.p).sub(X.p);
    const lb = b.length(); if (lb < 1e-7) return true; const ile = Math.min(lb * 0.7, stop + STAW_WRACA), bezV = (ile - Math.min(stop, ile)) / ile; if (ost) pam[nr] = Math.max(0, nad - ile / L); b.multiplyScalar(ile / lb / (X.w + Hp.w));
    z0.copy(X.p); z1.copy(S[BR].p); z2.copy(S[HL].p); z3.copy(S[HR].p);          // b = popęd: tyle dostaje punkt X, tyle oddaje biodro
    t1.copy(X.p).sub(Hp.p); X.p.addScaledVector(b, X.w); Hp.p.addScaledVector(b, -Hp.w);
    // ta para sił kręciłaby całym ciałem, więc przeciwny moment bierze miednica (pas w jedną stronę, biodra w drugą): staw tylko hamuje ruch nogi względem tułowia
    t2.crossVectors(t1, b); t1.copy(S[BR].p).sub(hm); t3.crossVectors(t2, t1).multiplyScalar(-1 / Math.max(1e-6, t1.lengthSq()));
    S[BR].p.addScaledVector(t3, S[BR].w); S[HL].p.addScaledVector(t3, -0.5 * S[HL].w); S[HR].p.addScaledVector(t3, -0.5 * S[HR].w);
    // powolny powrót nie dodaje prędkości (przesuwa też poprzednie położenie): inaczej stała poprawka rozpędzałaby nogę jak siła
    if (bezV > 0) { X.o.addScaledVector(z4.subVectors(X.p, z0), bezV); S[BR].o.addScaledVector(z4.subVectors(S[BR].p, z1), bezV); S[HL].o.addScaledVector(z4.subVectors(S[HL].p, z2), bezV); S[HR].o.addScaledVector(z4.subVectors(S[HR].p, z3), bezV); }
    return true;
  }
  function krok(U, h) {
    const S = U.S, ratio = h / U.h, t = U.t, sk = U.sk; U.h = h;
    let styk = 0; for (let i = 0; i < N; i++) if (S[i].hit) styk++;
    // opór stawów (resztka napięcia mięśni): ruch kończyny względem części ciała, do której jest przyczepiona, wygasa z czasem. Pęd całości zostaje,
    // więc ciało pada tak samo, ale ręce i nogi nie machają jak sznurki i nie podskakują po uderzeniu o ziemię (na ziemi opór jest ponad dwa razy większy).
    // Zaraz po trafieniu napięcie nóg jest kilka razy większe i szybko gaśnie (po strzale w głowę prawie go nie ma): ciało najpierw się osuwa, potem dopiero leci bezwładnie.
    // Uda mają słabszy opór i bez dodatku za leżenie: udo klęczącego dźwiga tułów, a mocny opór trzymał go w klęku jak w smole (prawie pół sekundy bez ruchu).
    // Ręce tego napięcia nie mają (opadają od razu, inaczej zostawały wyciągnięte przed siebie jak u manekina), a kręgosłup ma go tylko część.
    { const zyje = 1 + U.napiecie * Math.exp(-t / 0.22), c1 = 1 - Math.exp(-(styk >= 3 ? TONUS * 2.2 : TONUS) * zyje * h), c2 = 1 - Math.exp(-TONUS * 2 * (1 + (zyje - 1) * NAP_KREG) * h);
      const c0 = 1 - Math.exp(-(styk >= 3 ? TONUS * 2.2 : TONUS) * h), cu = 1 - Math.exp(-TONUS * TON_UDA * zyje * h);
      for (let n = 0; n < STAWY.length + KREG.length; n++) { const [i, j] = n < STAWY.length ? STAWY[n] : KREG[n - STAWY.length], A = S[i], B = S[j], w = (n < 6 ? c0 : n === 6 || n === 9 ? cu : n < STAWY.length ? c1 : c2) / (A.w + B.w);
        const dx = ((B.p.x - B.o.x) - (A.p.x - A.o.x)) * w, dy = ((B.p.y - B.o.y) - (A.p.y - A.o.y)) * w, dz = ((B.p.z - B.o.z) - (A.p.z - A.o.z)) * w;
        B.o.x += dx * B.w; B.o.y += dy * B.w; B.o.z += dz * B.w; A.o.x -= dx * A.w; A.o.y -= dy * A.w; A.o.z -= dz * A.w; } }
    const tl0 = styk >= 4 && t > 0.8 ? lerp(0.9985, 0.975, clamp((t - 0.8) / 1.5, 0, 1)) : 0.9985;
    for (let i = 0; i < N; i++) {
      const pt = S[i], p = pt.p, o = pt.o, tl = pt.hit ? Math.min(0.985, tl0) : tl0; let vx = (p.x - o.x) * ratio * tl, vy = (p.y - o.y) * ratio * tl, vz = (p.z - o.z) * ratio * tl;
      const v2 = vx * vx + vy * vy + vz * vz, vm = 9.5 * h; if (v2 > vm * vm) { const k = vm / Math.sqrt(v2); vx *= k; vy *= k; vz *= k; }
      o.copy(p); p.x += vx; p.y += vy + G * CIAZENIE * h * h; p.z += vz; pt.byl = pt.hit; pt.hit = false; pt.dn = 0;
    }
    // bezwładne ciało nie utrzyma równowagi. Gdy biodra już opadły, a barki dalej są wyraźnie nad nimi (siad, klęk), tułów przewraca się na bok;
    // gdy biodra zostały w górze nad kolanami i głową (klęk z twarzą przy ziemi), biodra zjeżdżają w stronę głowy i trochę w bok, aż ciało położy się płasko.
    if (t > 0.3) {
      let dol = 1e9; for (let i = 0; i < N; i++) dol = Math.min(dol, S[i].p.y - S[i].r);
      const bio = (S[HL].p.y + S[HR].p.y) * 0.5 - dol, wys = (S[SL].p.y + S[SR].p.y) * 0.5 - dol - bio, czas = clamp((t - 0.3) / 0.25, 0, 1) * PRZEWROT * h * h;
      const k = clamp((wys / sk - 0.14) / 0.1, 0, 1) * clamp((0.36 - bio / sk) / 0.08, 0, 1) * czas, kb = clamp((bio / sk - 0.2) / 0.08, 0, 1) * clamp((0.1 - wys / sk) / 0.1, 0, 1) * clamp((t - 0.7) / 0.3, 0, 1) * PRZEWROT * h * h;
      if (k > 0) for (const i of [SL, SR, HD]) { S[i].p.x += U.przew.x * k; S[i].p.z += U.przew.z * k; }
      if (kb > 0) { a.copy(S[SL].p).add(S[SR].p).sub(S[HL].p).sub(S[HR].p); a.y = 0; if (a.lengthSq() > 1e-6) a.normalize(); a.addScaledVector(U.przew, 0.5); for (const i of [HL, HR, BR]) { S[i].p.x += a.x * kb; S[i].p.z += a.z * kb; } }
    }
    for (let it = 0; it < 5; it++) {
      for (const w of U.W) odcinek(S, w, 1);
      kregoslup(U, S, it === 0);
      // nogi jeszcze trzymają: biodro nie zbliża się do stopy bardziej, niż pozwala słabnąca noga
      for (let n = 0; n < 2; n++) if (t < U.trzyma[n]) { const k = clamp((t / U.trzyma[n] - TRZ_PELNA) / (1 - TRZ_PELNA), 0, 1), w = U.trz[n]; w[2] = U.stoi[n] * lerp(1, 0.5, k * k); odcinek(S, w, 0.9); }
      ramaM(S, null);
      for (let n = 0; n < 2; n++) {
        const Hp = S[n ? HR : HL], K = S[n ? KR : KL], F = S[n ? FR : FL], T = S[n ? TR : TL], bokN = n ? 1 : -1;
        const mkK = MAXK_L * sk;
        // biodro: udo do przodu ok. 77° przy prostej nodze i do 120° przy zgiętym kolanie (dlatego ciało nie zostaje w siadzie: z prostymi nogami tułów
        // nie dochodzi do pionu i opada na plecy), do tyłu ok. 29°, na zewnątrz ok. 54°, do środka ok. 14°.
        // Co dostaje kolano, to oddaje miednica: staw zatrzymuje ruch nogi względem tułowia, zamiast ją przestawiać (patrz `zakres`).
        const przyGr = zakres(S, Hp, K, bokN, -0.5, lerp(1.35, 2.1, clamp((0.97 - Hp.p.distanceTo(F.p) / U.noga[n]) / 0.25, 0, 1)), -0.25, 0.95, MAXK * sk, U.nadB, n, it === 4);
        // kolano: zgina się do przodu ciała (gdy noga jest wyciągnięta do przodu, kolano idzie w górę ciała). Pilnujemy tylko, żeby nie zgięło się w złą stronę
        // (ponad ok. 100° od tego kierunku): na boki noga obraca się swobodnie w biodrze, a kierunek uda trzyma `zakres`. Poprawka obraca kolano wokół osi
        // biodro-stopa, zatrzymuje tylko to, o co przekroczenie urosło w tym kroku, a reakcję bierze ciężka miednica. Ciasny zawias (72° na zewnątrz, 34° do środka)
        // pchany „do końca” w każdym kroku odpychał się od miednicy: biodra odbijały od ziemi nawet 3 m/s, a nogi leciały w górę i za głowę.
        a.copy(F.p).sub(Hp.p).normalize(); b.copy(K.p).sub(Hp.p); b.addScaledVector(a, -b.dot(a));
        c.copy(f).addScaledVector(u, 0.7); c.addScaledVector(a, -c.dot(a)); if (c.lengthSq() < 1e-6) continue; c.normalize();
        {
          t1.crossVectors(a, c); if (t1.dot(x) * bokN < 0) t1.negate();                  // t1: w bok od kierunku zgięcia, na zewnątrz ciała
          const bc = b.dot(c), bs = b.dot(t1), fi = Math.atan2(bs, bc), fi2 = clamp(fi, -KOL_DO, KOL_NA), r = Math.hypot(bc, bs), mb = 0.01 * sk;
          d.set(0, 0, 0); if (fi2 !== fi) d.addScaledVector(c, Math.cos(fi2) * r - bc).addScaledVector(t1, Math.sin(fi2) * r - bs);
          const prosta = t < 0.6 && !K.byl && r < mb;                               // prawie prosta noga w trakcie upadku: kolano ma się ugiąć do przodu, nie do tyłu
          if (prosta) d.addScaledVector(c, (mb - bc) * 0.5);
          const nadK = Math.abs(fi - fi2), ld = d.length();
          if (ld > 1e-7) {
            const stop = Math.min(ld, r * Math.max(0, nadK - U.nadK[n]), KOL_MAX * sk), ile = Math.min(ld, stop + (prosta ? mkK : t < 1.2 ? STAW_WRACA : 0)), bezV = ile > 1e-9 ? (ile - stop) / ile : 0, sK = K.w / (K.w + WT_M);
            if (it === 4) U.nadK[n] = r > 1e-5 ? Math.max(0, nadK - ile / r) : 0;
            if (ile > 1e-9) { d.multiplyScalar(ile / ld * sK); K.p.add(d); K.o.addScaledVector(d, bezV); b.add(d); d.multiplyScalar(1 - 1 / sK); for (const q of GR_M) { S[q].p.add(d); S[q].o.addScaledVector(d, bezV); } }
          } else if (it === 4) U.nadK[n] = 0;
          // leżącemu zgięte kolano nie stoi w górze jak namiot, tylko opada na zewnątrz (noga obraca się w biodrze); im bliżej szczytu, tym mocniej je popychamy; gdy biodro doszło do granicy zakresu, kolano zostaje, gdzie jest
          if (it === 0 && t > 0.35 && t < 2.6 && !K.byl && !przyGr && r > 0.05 * sk && (S[HL].byl || S[HR].byl || S[BR].byl)) K.p.addScaledVector(t1, NA_BOK_KOL * h * h * clamp(bc / r, 0, 1) * clamp((2.6 - t) / 0.6, 0, 1));
        }
        // stopa: luźna kostka ciągnie palce lekko do pozy spoczynkowej (przód nogi, palce trochę obciągnięte). To miękka sprężyna, więc podłoże
        // zawsze z nią wygrywa (leżąc twarzą do ziemi stopa kładzie się płasko), a zakres kostki pilnują odcinki kolano-palce.
        t1.copy(F.p).sub(K.p).normalize(); const bl = b.length(); t2.copy(c); if (bl > 1e-5) t2.addScaledVector(b, 0.6 * clamp(bl / (0.12 * sk), 0, 1) / bl);
        t2.addScaledVector(t1, -t2.dot(t1)); if (t2.lengthSq() < 1e-6) continue; t2.normalize().addScaledVector(t1, 0.5).normalize();
        a.copy(T.p).sub(F.p); const lt = a.length(); t3.copy(t2).multiplyScalar(lt).sub(a); const l3 = t3.length();
        if (l3 > 1e-6 && !T.byl && !F.byl) {                          // stopa albo palce na podłożu: sprężyna puszcza i stopę układa podłoże (inaczej podnosiła goleń leżącemu na brzuchu i trzymała kolano w górze leżącemu na plecach); przeciwny moment bierze goleń (kolano w jedną stronę, kostka w drugą), inaczej sprężyna machałaby nogą
          t3.multiplyScalar(Math.min(l3 * STOPA_K, STOPA_MAX * sk) / l3 / (T.w + F.w)); t2.crossVectors(a, t3); t1.copy(K.p).sub(F.p); a.crossVectors(t2, t1).multiplyScalar(-1 / Math.max(1e-6, t1.lengthSq()));
          T.p.addScaledVector(t3, T.w); F.p.addScaledVector(t3, -F.w).addScaledVector(a, -F.w); K.p.addScaledVector(a, K.w);
        }
        // mocno podkurczona noga powoli się prostuje (bierny opór kolana): słabe przyspieszenie raz na krok, rzędu ciążenia i tylko dopóki noga prostuje się wolniej niż 0,9 m/s (mocniejsze wykopywało nogę spod ciała)
        if (it === 0 && t > 0.5 && t < 3.4) { a.copy(F.p).sub(Hp.p); const l = a.length() || 1e-6, brakN = SER_L * U.noga[n] - l; if (brakN > 0 && ((F.p.x - F.o.x - Hp.p.x + Hp.o.x) * a.x + (F.p.y - F.o.y - Hp.p.y + Hp.o.y) * a.y + (F.p.z - F.o.z - Hp.p.z + Hp.o.z) * a.z) / l < 0.9 * h) { const g = Math.min(brakN * 100, SER_A) * h * h * clamp((t - 0.5) / 0.5, 0, 1) * clamp((3.4 - t) / 0.6, 0, 1) / l / (F.w + Hp.w); F.p.addScaledVector(a, g * F.w); T.p.addScaledVector(a, g * F.w); Hp.p.addScaledVector(a, -g * Hp.w); } }
      }
      // ręce nie wchodzą w tułów: kule klatki, brzucha i miednicy; co dostaje ręka, to oddają punkty tułowia pod tą kulą
      sm.copy(S[SL].p).add(S[SR].p).multiplyScalar(0.5); hm.copy(S[HL].p).add(S[HR].p).multiplyScalar(0.5);
      for (let j = 0; j < 3; j++) {
        const gr = j === 0 ? GR_K : j === 1 ? GR_B : GR_M, wt = j === 0 ? WT_K : j === 1 ? WT_B : WT_M, rr = (j === 1 ? 0.12 : 0.11) * sk;
        if (j === 0) c.copy(sm).lerp(S[BR].p, 0.3); else if (j === 1) c.copy(S[BR].p); else c.copy(hm).lerp(S[BR].p, 0.35);
        for (let i = EL; i <= MR; i += i === WR ? ML - WR : 1) {
          const p = S[i].p; d.copy(p).sub(c); const l = d.length(), m = rr + S[i].r; if (l >= m || l < 1e-6) continue;
          const k = (m - l) / l, wa = S[i].w / (S[i].w + wt); p.addScaledVector(d, k * wa); d.multiplyScalar(-k * (1 - wa)); for (const q of gr) S[q].p.add(d);
        }
      }
      // podłoże i bryły mapy; dn = jak głęboko punkt został wypchnięty w tym kroku (nacisk na podłoże, od niego zależy tarcie); największa wartość z iteracji, nie suma
      if (it >= 2) {
        for (let i = 0; i < N; i++) { const pt = S[i]; a.copy(pt.p); if (collide(pt, pt.r, U.near)) pt.dn = Math.max(pt.dn, a.sub(pt.p).dot(pt.n) * -1); }
        sm.copy(S[SL].p).add(S[SR].p).multiplyScalar(0.5); srodek.p.copy(sm).lerp(S[BR].p, 0.3); a.copy(srodek.p); srodek.hit = false;      // mostek: klatka nie zapada się między barkami
        if (collide(srodek, 0.1 * sk, U.near)) { a.subVectors(srodek.p, a); const g = Math.max(0, a.dot(srodek.n)); for (const i of GR_K) { S[i].p.add(a); S[i].dn = Math.max(S[i].dn, g * 0.5); if (!S[i].hit) { S[i].hit = true; S[i].n.copy(srodek.n); } } }
      }
    }
    // tarcie o podłoże jak w prawdziwym świecie (Coulomb): punkt dociśnięty do podłoża stoi w miejscu, dopóki nie pcha go coś mocniejszego niż tarcie,
    // a gdy się ślizga, hamuje z siłą zależną od nacisku. Dzięki temu leżące ciało nie pełznie, a podparte pozy (kolano w górze, biodra w górze) same się rozjeżdżają.
    // Stopy trzymają mocniej, dopóki nogi niosą ciało.
    for (let i = 0; i < N; i++) {
      const pt = S[i]; if (!pt.hit) continue;
      const ms = ((i === FL || i === TL) && t < U.trzyma[0]) || ((i === FR || i === TR) && t < U.trzyma[1]) ? MI_STOI : MI[i], n = pt.n;
      d.copy(pt.p).sub(pt.o); const vn = d.dot(n); d.addScaledVector(n, -vn); const dl = d.length(), nacisk = pt.dn;
      if (dl <= ms * nacisk || dl < 1e-9) { pt.p.sub(d); d.set(0, 0, 0); } else { const k = Math.min(1, ms * 0.8 * nacisk / dl); pt.p.addScaledVector(d, -k); d.multiplyScalar(1 - k); }
      pt.o.copy(pt.p).sub(d).addScaledVector(n, vn < 0 ? vn * ODBICIE : -vn);
    }
    U.t += h;
  }
  // kroki fizyki na jedną klatkę; zwraca true, gdy ciało już leży spokojnie
  function klatka(U, dt) {
    if (U.sen) return true;
    const n = Math.min(6, Math.max(1, Math.ceil(dt / STEP))), h = dt / n; for (let i = 0; i < n; i++) krok(U, h);
    pozuj(U);
    let mx = 0; for (let i = 0; i < N; i++) mx = Math.max(mx, U.S[i].p.distanceToSquared(U.S[i].o));
    if (mx / (U.h * U.h) < 0.012 && U.t > 0.9) U.cisza += dt; else U.cisza = 0;
    if (U.cisza > 0.45 || U.t > 4.5) U.sen = true;
    return U.sen;
  }

  // ustawia kości według punktów
  function pozuj(U) {
    const S = U.S, B = U.B, e0 = clamp(U.t / 0.45, 0, 1), e = e0 * e0 * (3 - 2 * e0);
    U.par.updateWorldMatrix(true, false); U.par.getWorldQuaternion(U.parQ); U.parM.copy(U.par.matrixWorld).invert();
    for (const o of U.inne) o.k.quaternion.copy(o.L0).slerp(o.cel, e);
    // miednica
    ramaM(S, QL); U.Wm.copy(QL).multiply(U.relP); B.pelvis.quaternion.copy(q1.copy(U.parQ).invert()).multiply(U.Wm);
    B.pelvis.position.copy(U.offP).applyQuaternion(QL).add(hm).applyMatrix4(U.parM);
    // lędźwie: każda kość bierze część wygięcia między miednicą a klatką, więc tułów zgina się łukiem, a nie w jednym miejscu
    ramaK(S, QU);
    for (const o of U.kreg) { q1.copy(QL).multiply(o.rM); q2.copy(QU).multiply(o.rK); q1.slerp(q2, o.k); swiatRodzica(U, o.sc, Wp); o.b.quaternion.copy(Wp.invert()).multiply(q1); }
    // klatka
    q2.copy(QU).multiply(U.relK); swiatRodzica(U, U.scK, Wp); B.spine_03.quaternion.copy(Wp.invert()).multiply(q2);
    // szyja i głowa: głowa patrzy tam, gdzie jest jej punkt; szyja bierze połowę wygięcia
    a.copy(U.offN).applyQuaternion(QU).add(sm); b.copy(S[HD].p).sub(a).normalize(); c.copy(U.osG).applyQuaternion(QU); q3.setFromUnitVectors(c, b);
    q2.copy(QU).multiply(U.relN); q1.copy(q3).multiply(q2); q2.slerp(q1, 0.5); swiatRodzica(U, U.scN, Wp); B.neck_01.quaternion.copy(Wp.invert()).multiply(q2);
    q1.copy(q3).multiply(QU).multiply(U.relG); swiatRodzica(U, U.scG, Wp); B.head.quaternion.copy(Wp.invert()).multiply(q1);
    // ręce i nogi: każda kość celuje w następny staw
    for (const o of U.kon) {
      swiatRodzica(U, o.sc, Wp); q1.copy(Wp).multiply(o.L0); a.copy(o.os).applyQuaternion(q1); b.copy(S[o.j].p).sub(S[o.i].p).normalize();
      q2.setFromUnitVectors(a, b).multiply(q1); o.k.quaternion.copy(Wp.invert()).multiply(q2);
    }
  }

  // koniec upadku (postać wraca do gry): kości do pozy spoczynkowej
  function koniec(U) {
    const H = U.H; if (H.rest) H.rest(); else for (const n in U.B) U.B[n].quaternion.identity();
    U.B.pelvis.position.copy(U.pel0); for (const [m, k] of U.kadr) m.frustumCulled = k;
  }

  // leżąca kopia ciała (i broni) w miejscu upadku; jeśli ciało jeszcze pada, kopia dokańcza upadek. Najstarsze kopie znikają, gdy jest ich za dużo.
  function zwloki(U, bron, czyje) {
    const H = U.H; H.root.updateWorldMatrix(true, true);
    // kopiowanie obiektu three.js kopiuje też userData przez JSON, a tam są odwołania w kółko (bryły trafień wskazują na postać): na czas kopii userData jest puste
    const dane = []; H.root.traverse((o) => { dane.push(o, o.userData); o.userData = {}; });
    let k = null; try { k = klonuj(H.root); } catch (err) { console.warn('zwloki: kopia ciala nieudana', err); }
    for (let i = 0; i < dane.length; i += 2) dane[i].userData = dane[i + 1];
    if (!k) return null;
    const para = new Map(); (function idz(p, r) { para.set(p, r); for (let i = 0; i < p.children.length; i++) if (r.children[i]) idz(p.children[i], r.children[i]); })(H.root, k);
    const zbedne = [], maty = [], siatki = [];
    k.traverse((o) => {
      if (o.isSkinnedMesh) {
        o.frustumCulled = false; siatki.push(o);
        if (o.material && o.material.emissive) { const m = o.material, ud = m.userData; m.userData = {}; const m2 = m.clone(); m.userData = ud; m2.onBeforeCompile = m.onBeforeCompile; if (Object.hasOwn(m, 'customProgramCacheKey')) m2.customProgramCacheKey = m.customProgramCacheKey; m2.opacity = 1; o.material = m2; maty.push(m2); }
      } else if ((o.isMesh || o.isLine || o.isLineSegments) && (!o.visible || !o.material || o.material.visible === false)) zbedne.push(o);
    });
    for (const o of zbedne) if (o.parent) o.parent.remove(o);
    H.root.matrixWorld.decompose(k.position, k.quaternion, k.scale); scene.add(k); k.updateWorldMatrix(true, true);
    const Z = { k, maty, siatki, bron: null, czyje, U: null, S: U.S, ur: U.ur, gas: null };
    if (bron && bron.visible) { const dg = []; bron.traverse((o) => { dg.push(o, o.userData); o.userData = {}; }); const g = bron.clone(); for (let i = 0; i < dg.length; i += 2) dg[i].userData = dg[i + 1]; bron.updateWorldMatrix(true, false); bron.matrixWorld.decompose(g.position, g.quaternion, g.scale); scene.add(g); Z.bron = g; }
    if (U.sen) kula(Z);
    else {                                                        // upadek trwa: te same punkty, kości kopii
      const m = (o) => para.get(o), sc = (s) => ({ l: s.l.map(m), odM: s.odM }), B2 = {}; for (const n in U.B) B2[n] = m(U.B[n]);
      Z.U = { ...U, H: { root: k, bones: B2 }, B: B2, par: m(U.par), parQ: Q(), parM: new THREE.Matrix4(), Wm: Q(), kadr: [], scK: sc(U.scK), scN: sc(U.scN), scG: sc(U.scG),
        kreg: U.kreg.map((o) => ({ ...o, b: m(o.b), sc: sc(o.sc) })), kon: U.kon.map((o) => ({ ...o, k: m(o.k), sc: sc(o.sc) })), inne: U.inne.map((o) => ({ ...o, k: m(o.k) })) };
      if (!Z.U.par || !B2.pelvis) { Z.U = null; kula(Z); }
    }
    lezace.push(Z);
    let moje = 0; for (let i = lezace.length - 1; i >= 0; i--) if (lezace[i].czyje === czyje && ++moje > MAX_JEDNEJ) usun(lezace.splice(i, 1)[0]);
    while (lezace.length > MAX_ZWLOK) usun(lezace.shift());
    return Z;
  }
  // ciało leży: odtąd rysowane tylko wtedy, gdy jest w kadrze
  function kula(Z) {
    c.set(0, 0, 0); for (const pt of Z.S) c.add(pt.p); c.multiplyScalar(1 / Z.S.length);
    for (const o of Z.siatki) { o.updateWorldMatrix(true, false); o.boundingSphere = new THREE.Sphere(o.worldToLocal(a.copy(c)).clone(), 1.3 / (o.getWorldScale(b).x || 1)); o.frustumCulled = true; }
  }
  function usun(Z) { scene.remove(Z.k); if (Z.bron) scene.remove(Z.bron); for (const m of Z.maty) m.dispose(); }
  function sprzataj() { while (lezace.length) usun(lezace.pop()); }
  // co klatkę: kopie, które jeszcze padają, i znikanie ciał po czasie ZNIKA od śmierci
  function update(dt) {
    zegar += dt;
    for (let i = lezace.length - 1; i >= 0; i--) {
      const Z = lezace[i]; if (Z.U && klatka(Z.U, dt)) { Z.U = null; kula(Z); }
      const w = zegar - Z.ur - ZNIKA; if (w <= 0) continue;
      if (w >= GASNIE) { usun(Z); lezace.splice(i, 1); } else gasnij(Z, 1 - w / GASNIE);
    }
  }
  // ciało gaśnie: przy pierwszym wywołaniu dostaje własne, przezroczyste materiały (także broń i kontur), potem tylko krycie. Kontur znika pierwszy,
  // żeby nie prześwitywał przez ciało.
  function gasnij(Z, k) {
    if (!Z.gas) {
      Z.gas = [];
      const kop = (m) => { if (Z.maty.includes(m)) return m; const ud = m.userData; m.userData = {}; const m2 = m.clone(); m.userData = ud; m2.onBeforeCompile = m.onBeforeCompile; if (Object.hasOwn(m, 'customProgramCacheKey')) m2.customProgramCacheKey = m.customProgramCacheKey; Z.maty.push(m2); return m2; };
      for (const g of [Z.k, Z.bron]) if (g) g.traverse((o) => {
        if (!o.material) return; const wiele = Array.isArray(o.material), obr = o.isSkinnedMesh && !wiele && !Z.maty.includes(o.material), lista = (wiele ? o.material : [o.material]).map(kop);
        o.material = wiele ? lista : lista[0];
        for (const m of lista) { m.transparent = true; if (o.isSkinnedMesh && !obr) m.forceSinglePass = true; m.needsUpdate = true; Z.gas.push({ o, m, o0: m.opacity, obr }); }
      });
    }
    for (const g of Z.gas) { const kk = g.obr ? Math.max(0, 1 - (1 - k) * 4) : k; g.m.opacity = g.o0 * kk; if (g.obr) g.o.visible = kk > 0; }
  }

  return { start, klatka, koniec, zwloki, sprzataj, update, lezace };
}
