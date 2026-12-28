// Peleryna bohatera: dodatek, który można założyć na każdego skina (panel skinów w lobby), tak jak hełm.
// Kołnierz obejmuje szyję, brzegi schodzą przez barki na plecy, dół sięga nad kolana.
// Materiał rusza się sam: siatka punktów połączonych odcinkami stałej długości (ciężar, opór powietrza, odpychanie od ciała i podłogi),
// więc peleryna zostaje z tyłu w biegu, unosi się w skoku i układa na plecach przy pochyleniu. Żadnych nagranych animacji.
// Liczy się raz na klatkę tuż przed narysowaniem (onBeforeRender), więc działa wszędzie tam, gdzie postać: w lobby, w grze, u innych graczy i na leżącym ciele.
// Wymiary w jednostkach modelu Ziarka (plecy na z = +0,09, barki na y 1,35, szyja y 1,40 o promieniu 0,08, kolana y 0,46; przód postaci to -z).
import * as THREE from 'three';
import { kontur } from './bohater.js';

const KOLOR = '#b3262d', SPOD = '#7c1a24', KONTUR = '#3a0d12';
const KOL = 17, RZ = 14, N = KOL * RZ, GRUB = 0.004, BRZEG = 0.35;    // siatka 17 x 14 punktów; GRUB: połowa grubości materiału; BRZEG: ile zwykłej normalnej zostaje w konturze na brzegu
// kształt w spoczynku, wiersz po wierszu: [wysokość, promień w bok, promień do tyłu, ile stopni łuku w każdą stronę od środka pleców]
// 0: kołnierz wokół szyi (prawie zamknięty z przodu), 1: na barkach, 2: za barkami; niżej peleryna wisi i lekko się rozszerza
const GORA = [[1.397, 0.089, 0.085, 166], [1.357, 0.127, 0.084, 112], [1.290, 0.160, 0.114, 64]], DOL = 0.52;
const wiersz = (r) => { if (r < 3) return GORA[r]; const t = (r - 2) / (RZ - 3); return [GORA[2][0] - t * (GORA[2][0] - DOL), 0.160 + 0.034 * Math.pow(t, 0.7), 0.114 + 0.016 * Math.pow(t, 0.7), 64 - 8 * Math.sqrt(t)]; };
const SPO = new Float32Array(N * 3);                                  // kształt w spoczynku
for (let r = 0; r < RZ; r++) { const [y, rx, rz, kat] = wiersz(r); for (let c = 0; c < KOL; c++) { const a = (c / (KOL - 1) * 2 - 1) * kat * Math.PI / 180, i = (r * KOL + c) * 3; SPO[i] = rx * Math.sin(a); SPO[i + 1] = y; SPO[i + 2] = rz * Math.cos(a); } }
// odcinki stałej długości: [punkt, punkt, długość, sztywność]: sąsiedzi w wierszu i kolumnie, przekątne (materiał się nie ścina) i co drugi punkt (materiał nie łamie się w harmonijkę)
const ODC = [];
{ const dl = (a, b) => Math.hypot(SPO[a * 3] - SPO[b * 3], SPO[a * 3 + 1] - SPO[b * 3 + 1], SPO[a * 3 + 2] - SPO[b * 3 + 2]), dodaj = (a, b, k) => ODC.push([a, b, dl(a, b), k]);
  for (let r = 0; r < RZ; r++) for (let c = 0; c < KOL; c++) { const i = r * KOL + c;
    if (r + 1 < RZ && r >= 1) dodaj(i, i + KOL, 1); if (c + 1 < KOL && r >= 2) dodaj(i, i + 1, 1);
    if (r >= 2 && r + 1 < RZ && c + 1 < KOL) { dodaj(i, i + KOL + 1, 0.5); dodaj(i + 1, i + KOL, 0.5); }
    if (r >= 1 && r + 2 < RZ) dodaj(i, i + 2 * KOL, 0.25); if (r >= 2 && c + 2 < KOL) dodaj(i, i + 2, 0.25); } }
// ciało, od którego peleryna się odbija: walce z zaokrąglonymi końcami między kośćmi [kość, punkt, kość, punkt, promień, zapas]
const CIALO = [
  // tułów: po dwa walce obok siebie na każdy odcinek kręgosłupa, bo plecy wyginają się przy pochyleniu (jeden prosty walec od bioder do barków zostawiał garb na wierzchu)
  ...[1, -1].flatMap((s) => [['pelvis', [0.036 * s, 0.93, 0.004], 'spine_01', [0.036 * s, 1.00, 0.002], 0.090, 0.016], ['spine_01', [0.036 * s, 1.00, 0.002], 'spine_02', [0.036 * s, 1.09, 0], 0.090, 0.016],
    ['spine_02', [0.036 * s, 1.09, 0], 'spine_03', [0.036 * s, 1.18, 0], 0.090, 0.016], ['spine_03', [0.036 * s, 1.18, 0], 'spine_03', [0.036 * s, 1.27, 0], 0.090, 0.016]]),
  ['upperarm_r', [0.140, 1.295, 0.004], 'lowerarm_r', [0.309, 1.132, 0.004], 0.048, 0.012], ['lowerarm_r', [0.309, 1.132, 0.004], 'hand_r', [0.464, 0.983, -0.006], 0.040, 0.012],
  ['upperarm_l', [-0.140, 1.295, 0.004], 'lowerarm_l', [-0.309, 1.132, 0.004], 0.048, 0.012], ['lowerarm_l', [-0.309, 1.132, 0.004], 'hand_l', [-0.464, 0.983, -0.006], 0.040, 0.012],
  ['thigh_r', [0.068, 0.87, 0.002], 'calf_r', [0.084, 0.46, -0.006], 0.064, 0.028], ['calf_r', [0.084, 0.46, -0.006], 'foot_r', [0.092, 0.115, 0.014], 0.054, 0.028],
  ['thigh_l', [-0.068, 0.87, 0.002], 'calf_l', [-0.084, 0.46, -0.006], 0.064, 0.028], ['calf_l', [-0.084, 0.46, -0.006], 'foot_l', [-0.092, 0.115, 0.014], 0.054, 0.028],
  ['head', [0, 1.60, 0], 'head', [0, 1.62, 0], 0.156, 0.012],
];
// ruch: CIAZENIE m/s2, OPOR: ile prędkości zabiera powietrze w jednym kroku (1/60 s), CIAG: jak mocno punkt wraca do swobodnego zwisu (u góry mocniej, na dole prawie wcale),
// FALA: lekkie falowanie na wietrze, mocniejsze w ruchu; PED: o ile metrów na każdy m/s ruchu dół peleryny odchodzi w przeciwną stronę (powiewa za biegnącym, unosi się przy spadaniu),
// UNOS: o ile przy tym idzie w górę
// PRZOD: peleryna nie może przejść na przód ciała (raz przepchnięta przez tułów zostałaby tam uwięziona). W układzie bioder (dolna część) i klatki piersiowej (górna)
// punkt musi mieć z >= PRZOD[0] na szerokość ciała PRZOD[1], a dalej w bok może wychodzić do przodu coraz bardziej (PRZOD[2] na metr), żeby dało się ją zarzucić bokiem; PRZOD[3]: wysokość podziału
const PRZOD = [0.02, 0.11, 1.5, 1.05];
const CIAZENIE = 9.81, OPOR = 0.045, CIAG = [0.07, 0.022], FALA = [0.00010, 0.00026], PED = 0.078, UNOS = 0.024, POWT = 4, KROK = 1 / 60;

// siatka do rysowania: dwie warstwy (wierzch i spód) złączone po brzegu. Zamknięta bryła, żeby kontur rysował się tak samo jak na ciele
const INDEKS = [], KOLORY = new Float32Array(N * 2 * 3);
{ const kr = new Map(), tr = (a, b, c) => { INDEKS.push(a, b, c); for (const [u, v] of [[a, b], [b, c], [c, a]]) kr.set(u + '>' + v, [u, v]); };
  for (let r = 0; r + 1 < RZ; r++) for (let c = 0; c + 1 < KOL; c++) { const a = r * KOL + c, b = a + 1, d = a + KOL, e = d + 1; tr(a, d, b); tr(b, d, e); }
  const brzeg = [...kr.values()].filter(([u, v]) => !kr.has(v + '>' + u)), wierzch = INDEKS.length;
  for (let i = 0; i < wierzch; i += 3) INDEKS.push(INDEKS[i] + N, INDEKS[i + 2] + N, INDEKS[i + 1] + N);
  for (const [u, v] of brzeg) INDEKS.push(v, u, u + N, v, u + N, v + N);
  const k1 = new THREE.Color(KOLOR), k2 = new THREE.Color(SPOD); for (let i = 0; i < N * 2; i++) { const k = i < N ? k1 : k2; KOLORY[i * 3] = k.r; KOLORY[i * 3 + 1] = k.g; KOLORY[i * 3 + 2] = k.b; } }

// zakłada pelerynę postaci H (z zbudujBohatera); obrys = ustawienia konturu ciała. Zwraca { siatka, kontur } do pokazywania, chowania i wygaszania
export function nowaPeleryna(H, obrys) {
  // krępa sylwetka z meczu (ziarek.js): materiał leży na grubszych plecach, więc cały zwis i ciało, od którego się odbija, są o tyle dalej
  const grub = H.krepy || (() => 0), PKT = Float32Array.from(SPO, (x, i) => (i % 3 === 2 ? x + grub('spine') : x));
  const { skin, mat } = H.czesci, sk = skin.skeleton, nr = (n) => sk.bones.findIndex((b) => b.name === n), KL = nr('spine_03'), kosc = sk.bones[KL];
  const g = new THREE.BufferGeometry(), poz = new Float32Array(N * 2 * 3), si = new Uint16Array(N * 2 * 4), sw = new Float32Array(N * 2 * 4);
  for (let i = 0; i < N * 2; i++) { si[i * 4] = KL; sw[i * 4] = 1; }                                  // cała siatka trzyma się klatki piersiowej, a kształt przelicza się co klatkę
  const atr = new THREE.BufferAttribute(poz, 3); atr.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', atr);
  g.setAttribute('color', new THREE.Float32BufferAttribute(KOLORY, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(INDEKS); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.6);
  // kontur ma własne normalne: na brzegu materiału patrzą w bok, od brzegu na zewnątrz, żeby ciemna kreska wyszła poza pelerynę (zwykłe normalne cienkiej płachty dałyby kreskę tylko na grubość materiału).
  // Punkty i trójkąty są te same co w siatce, więc obie siatki dzielą jedną tablicę punktów
  const gk = new THREE.BufferGeometry(), norS = new Float32Array(N * 2 * 3), norK = new Float32Array(N * 2 * 3), atrS = new THREE.BufferAttribute(norS, 3), atrK = new THREE.BufferAttribute(norK, 3);
  atrS.setUsage(THREE.DynamicDrawUsage); atrK.setUsage(THREE.DynamicDrawUsage); g.setAttribute('normal', atrS); gk.setAttribute('normal', atrK);
  for (const n of ['position', 'color', 'skinIndex', 'skinWeight']) gk.setAttribute(n, g.attributes[n]); gk.setIndex(g.index); gk.boundingSphere = g.boundingSphere;
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: mat.gradientMap, transparent: mat.transparent }), mk = kontur(0.0045, KONTUR, obrys); mk.transparent = mat.transparent;
  const wy = {};
  for (const [nazwa, material] of [['siatka', m], ['kontur', mk]]) {
    const s = new THREE.SkinnedMesh(nazwa === 'siatka' ? g : gk, material); s.bind(sk, skin.bindMatrix); s.frustumCulled = skin.frustumCulled; s.castShadow = nazwa === 'siatka'; s.userData.beanPart = true; skin.parent.add(s); wy[nazwa] = s;
  }

  // stan materiału: punkty w świecie (teraz i krok wcześniej)
  const p = new Float32Array(N * 3), pp = new Float32Array(N * 3), cel = new Float32Array(N * 3), cel0 = new Float32Array(KOL * 3 * 3), lok = new Float32Array(N * 3), nor = new Float32Array(N * 3);
  const walce = CIALO.map(([ka, pa, kb, pb, r, zapas]) => ({ ka: nr(ka), kb: nr(kb), pa: new THREE.Vector3(...pa), pb: new THREE.Vector3(...pb), r: r + grub(ka), zapas, a: new THREE.Vector3(), b: new THREE.Vector3(), a0: new THREE.Vector3(), b0: new THREE.Vector3() }));
  const M = new THREE.Matrix4(), Mk = new THREE.Matrix4(), Mo = new THREE.Matrix4(), Mb = new THREE.Matrix4(), Mbo = new THREE.Matrix4(), BIO = nr('pelvis'), v = new THREE.Vector3(), tyl = new THREE.Vector3(0, 0, 1), bok = new THREE.Vector3(1, 0, 0), srodek = new THREE.Vector3(), srodek0 = new THREE.Vector3(), ruch = new THREE.Vector3();
  const doSwiata = (nrKosci, lokalny, wynik) => wynik.copy(lokalny).applyMatrix4(M.multiplyMatrices(sk.bones[nrKosci].matrixWorld, sk.boneInverses[nrKosci]));
  let kiedy = 0, gotowe = false, czas = 0;

  function krok() {
    const teraz = performance.now() / 1000, dt = teraz - kiedy; if (gotowe && dt < 0.004) return;                // drugie rysowanie tej samej klatki
    kiedy = teraz; Mk.multiplyMatrices(kosc.matrixWorld, sk.boneInverses[KL]); const skala = v.setFromMatrixScale(Mk).x;
    // kierunki zwisu: pion świata i "do tyłu" klatki piersiowej położone na poziomie (gdy postać leży, zostaje ostatni dobry kierunek)
    v.set(Mk.elements[8], 0, Mk.elements[10]); if (v.lengthSq() > 0.09 * skala * skala) { tyl.copy(v).normalize(); bok.set(tyl.z, 0, -tyl.x); }
    srodek.set(0, GORA[2][0], 0).applyMatrix4(Mk);
    const od = !gotowe || dt > 0.3 || srodek.distanceTo(srodek0) > 1.2 * skala, kroki = od ? 1 : Math.max(1, Math.min(3, Math.round(dt / KROK)));
    const predkosc = od ? 0 : Math.min(6, srodek.distanceTo(srodek0) / Math.max(dt, 0.008) / skala);
    // wygładzona prędkość postaci w m/s (bez szarpnięć od pojedynczych klatek), ograniczona, żeby peleryna nie stawała dęba
    if (od) ruch.set(0, 0, 0); else { v.copy(srodek).sub(srodek0).multiplyScalar(1 / Math.max(dt, 0.008) / skala).clampLength(0, 7); ruch.lerp(v, Math.min(1, dt * 7)); }
    srodek0.copy(srodek); const poziomo = Math.hypot(ruch.x, ruch.z);
    // cele: dwa górne wiersze przypięte do klatki, trzeci prawie; niższe wiszą pionowo spod trzeciego
    const e = Mk.elements; cel0.set(cel.subarray(0, KOL * 9));
    for (let i = 0; i < KOL * 3; i++) { const x = PKT[i * 3], y = PKT[i * 3 + 1], z = PKT[i * 3 + 2]; cel[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; cel[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; cel[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    for (let r = 3; r < RZ; r++) for (let c = 0; c < KOL; c++) { const i = (r * KOL + c) * 3, j = (2 * KOL + c) * 3, dx = (PKT[i] - PKT[j]) * skala, dy = (PKT[i + 1] - PKT[j + 1]) * skala, dz = (PKT[i + 2] - PKT[j + 2]) * skala;
      const t = (r - 2) / (RZ - 3), w = Math.pow(t, 1.25) * skala;
      cel[i] = cel[j] + bok.x * dx + tyl.x * dz - ruch.x * PED * w; cel[i + 1] = cel[j + 1] + dy - ruch.y * PED * w + poziomo * UNOS * t * w; cel[i + 2] = cel[j + 2] + bok.z * dx + tyl.z * dz - ruch.z * PED * w; }
    // ciało: końce walców. Rysunek peleryny jest o klatkę za ciałem i jedzie z klatką piersiową, więc do odpychania bierze się miejsce, w którym ciało będzie za klatkę
    // WZGLĘDEM KLATKI PIERSIOWEJ (ruch nóg i rąk), a nie względem świata: bieg całej postaci do przodu się tu nie liczy, inaczej plecy zostają bez osłony
    Mo.copy(Mk).invert();
    for (const w of walce) for (const [k, lokalny, wynik, dawny] of [[w.ka, w.pa, w.a, w.a0], [w.kb, w.pb, w.b, w.b0]]) { doSwiata(k, lokalny, wynik).applyMatrix4(Mo); if (od) dawny.copy(wynik);
      v.copy(wynik).sub(dawny).clampLength(0, 0.08); dawny.copy(wynik); wynik.add(v).applyMatrix4(Mk); }
    const podloga = skin.parent.matrixWorld.elements[13] + 0.02 * skala;
    if (od) { p.set(cel); pp.set(cel); cel0.set(cel.subarray(0, KOL * 9)); }
    Mb.multiplyMatrices(sk.bones[BIO].matrixWorld, sk.boneInverses[BIO]); Mbo.copy(Mb).invert();
    const strony = [[Mb.elements, Mbo.elements, false], [Mk.elements, Mo.elements, true]];
    for (let k = 0; k < kroki; k++) {
      czas += KROK; const ile = (k + 1) / kroki;                                                                     // przy wolniejszych klatkach przypięte wiersze dojeżdżają na miejsce po kawałku, bez szarpnięcia
      const fala = (FALA[0] + FALA[1] * Math.min(1, predkosc / 4)) * skala, g2 = CIAZENIE * KROK * KROK;
      for (let r = 0; r < RZ; r++) { const t = (r - 2) / (RZ - 3), ciag = r < 2 ? 1 : r === 2 ? 0.5 : CIAG[0] + (CIAG[1] - CIAG[0]) * t;
        for (let c = 0; c < KOL; c++) { const i = (r * KOL + c) * 3;
          if (r < 2) { pp[i] = p[i]; pp[i + 1] = p[i + 1]; pp[i + 2] = p[i + 2]; p[i] = cel0[i] + (cel[i] - cel0[i]) * ile; p[i + 1] = cel0[i + 1] + (cel[i + 1] - cel0[i + 1]) * ile; p[i + 2] = cel0[i + 2] + (cel[i + 2] - cel0[i + 2]) * ile; continue; }
          const f = r < 3 ? 0 : fala * t * Math.sin(czas * 7.3 - r * 0.85 + c * 0.55) * (0.6 + 0.4 * Math.sin(czas * 2.1 + c * 0.9));
          const vx = (p[i] - pp[i]) * (1 - OPOR) + tyl.x * f, vy = (p[i + 1] - pp[i + 1]) * (1 - OPOR) - g2, vz = (p[i + 2] - pp[i + 2]) * (1 - OPOR) + tyl.z * f;
          pp[i] = p[i]; pp[i + 1] = p[i + 1]; pp[i + 2] = p[i + 2];
          p[i] += vx + (cel[i] - p[i]) * ciag; p[i + 1] += vy + (cel[i + 1] - p[i + 1]) * ciag; p[i + 2] += vz + (cel[i + 2] - p[i + 2]) * ciag; } }
      for (let it = 0; it < POWT; it++) {
        for (const [a, b, dl, szt] of ODC) { const i = a * 3, j = b * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
          const staly = a < 2 * KOL, roz = (d - dl * skala) / d * szt * (staly ? 1 : 0.5);                         // przypięty koniec się nie rusza, całą poprawkę bierze drugi
          if (!staly) { p[i] += dx * roz; p[i + 1] += dy * roz; p[i + 2] += dz * roz; } p[j] -= dx * roz; p[j + 1] -= dy * roz; p[j + 2] -= dz * roz; }
        // nie na przód ciała: w układzie bioder dla dolnej części, klatki piersiowej dla górnej
        for (const [m, o, gora] of strony) for (let i = 2 * KOL * 3; i < N * 3; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], ly = o[1] * x + o[5] * y + o[9] * z + o[13]; if (gora ? ly < PRZOD[3] : ly >= PRZOD[3]) continue;
          const lx = o[0] * x + o[4] * y + o[8] * z + o[12], lz = o[2] * x + o[6] * y + o[10] * z + o[14], min = PRZOD[0] - Math.max(0, Math.abs(lx) - PRZOD[1]) * PRZOD[2];
          if (lz < min) { const d = min - lz; p[i] += m[8] * d; p[i + 1] += m[9] * d; p[i + 2] += m[10] * d; } }
        for (const w of walce) { const ax = w.a.x, ay = w.a.y, az = w.a.z, bx = w.b.x - ax, by = w.b.y - ay, bz = w.b.z - az, bb = bx * bx + by * by + bz * bz, R = (w.r + w.zapas) * skala;
          for (let i = 2 * KOL * 3; i < N * 3; i += 3) { const px = p[i] - ax, py = p[i + 1] - ay, pz = p[i + 2] - az, u = bb > 1e-9 ? Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / bb)) : 0, qx = px - bx * u, qy = py - by * u, qz = pz - bz * u, d2 = qx * qx + qy * qy + qz * qz;
            if (d2 < R * R && d2 > 1e-10) { const d = Math.sqrt(d2), o = (R - d) / d; p[i] += qx * o; p[i + 1] += qy * o; p[i + 2] += qz * o; } } }
        for (let i = 2 * KOL * 3; i < N * 3; i += 3) if (p[i + 1] < podloga) { p[i + 1] = podloga; p[i] += (pp[i] - p[i]) * 0.5; p[i + 2] += (pp[i + 2] - p[i + 2]) * 0.5; }   // podłoga, z tarciem
      }
    }
    gotowe = true;
    // z powrotem do układu klatki piersiowej, potem wierzch i spód materiału po obu stronach punktów
    const o = Mo.elements;
    for (let i = 0; i < N * 3; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; lok[i] = o[0] * x + o[4] * y + o[8] * z + o[12]; lok[i + 1] = o[1] * x + o[5] * y + o[9] * z + o[13]; lok[i + 2] = o[2] * x + o[6] * y + o[10] * z + o[14]; }
    for (let r = 0; r < RZ; r++) for (let c = 0; c < KOL; c++) { const i = (r * KOL + c) * 3, c0 = (r * KOL + Math.max(0, c - 1)) * 3, c1 = (r * KOL + Math.min(KOL - 1, c + 1)) * 3, r0 = (Math.max(0, r - 1) * KOL + c) * 3, r1 = (Math.min(RZ - 1, r + 1) * KOL + c) * 3;
      const ax = lok[r1] - lok[r0], ay = lok[r1 + 1] - lok[r0 + 1], az = lok[r1 + 2] - lok[r0 + 2], bx = lok[c1] - lok[c0], by = lok[c1 + 1] - lok[c0 + 1], bz = lok[c1 + 2] - lok[c0 + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const d = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= d; ny /= d; nz /= d; nor[i] = nx; nor[i + 1] = ny; nor[i + 2] = nz;
      const j = N * 3 + i; poz[i] = lok[i] + nx * GRUB; poz[i + 1] = lok[i + 1] + ny * GRUB; poz[i + 2] = lok[i + 2] + nz * GRUB; poz[j] = lok[i] - nx * GRUB; poz[j + 1] = lok[i + 1] - ny * GRUB; poz[j + 2] = lok[i + 2] - nz * GRUB;
      norS[i] = nx; norS[i + 1] = ny; norS[i + 2] = nz; norS[j] = -nx; norS[j + 1] = -ny; norS[j + 2] = -nz;
      // brzeg: kierunek od sąsiada z wnętrza na zewnątrz (w rogu oba naraz)
      let ex = 0, ey = 0, ez = 0;
      if (c === 0 || c === KOL - 1) { const s = c === 0 ? -1 : 1, d = Math.sqrt(bx * bx + by * by + bz * bz) || 1; ex += s * bx / d; ey += s * by / d; ez += s * bz / d; }
      if (r === 0 || r === RZ - 1) { const s = r === 0 ? -1 : 1, d = Math.sqrt(ax * ax + ay * ay + az * az) || 1; ex += s * ax / d; ey += s * ay / d; ez += s * az / d; }
      if (ex || ey || ez) { for (const [k, z] of [[i, BRZEG], [j, -BRZEG]]) { const x = ex + nx * z, y = ey + ny * z, w = ez + nz * z, d = Math.sqrt(x * x + y * y + w * w) || 1; norK[k] = x / d; norK[k + 1] = y / d; norK[k + 2] = w / d; } }
      else { norK[i] = nx; norK[i + 1] = ny; norK[i + 2] = nz; norK[j] = -nx; norK[j + 1] = -ny; norK[j + 2] = -nz; } }
    atr.needsUpdate = atrS.needsUpdate = atrK.needsUpdate = true;
  }
  // pierwszy kształt od razu (zanim cokolwiek się narysuje), potem krok przed każdym rysowaniem
  for (let i = 0; i < N * 3; i++) { poz[i] = PKT[i]; poz[N * 3 + i] = PKT[i]; norS[i] = norK[i] = i % 3 === 2 ? 1 : 0; norS[N * 3 + i] = norK[N * 3 + i] = i % 3 === 2 ? -1 : 0; }
  wy.siatka.onBeforeRender = krok;
  wy.siatka.userData.peleryna = { p, cel, walce, tyl, ruch, KOL, RZ };   // podgląd stanu dla narzędzi do sprawdzania (ziarek-qa)
  return wy;
}
