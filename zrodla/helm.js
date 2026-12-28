// Hełm wojskowy: dodatek, który można założyć na każdego skina (panel skinów w lobby). Oliwkowa kopuła z lekko odstającym rondem i dwa rozpięte paski, które wiszą luźno po bokach twarzy (prośba z 2026-12-27: "rozpięty jak u Cupseya"), bez siatki.
// Hełm jest siatką na tym samym szkielecie co ciało, w całości przypiętą do kości głowy: rusza się z głową w każdej animacji i w upadku,
// a kontur rysuje ten sam materiał co kontur ciała (ta sama grubość kreski na ekranie).
// Wymiary w jednostkach modelu Ziarka (głowa: środek ok. y 1,61, promień 0,155, czubek 1,80, brwi do ok. 1,65; przód postaci to -z).
import * as THREE from 'three';
import { kontur } from './bohater.js';

const KOLOR = '#6d7a3e', PASEK = '#3d3a22', KONTUR = '#1e2510';
const SEG = 40, SZCZYT = 1.836, PAS = 1.692, R = 0.167, POT = 2.4;      // PAS: wysokość, na której kopuła jest najszersza; POT: jak pękata jest kopuła (2 = elipsoida)
const RONDO = 0.017, OPAD = 0.007, POD = 0.138;                        // rondo: ile odstaje i o ile opada; POD: promień spodu (chowa się w głowie, żeby pod hełmem nie było szpary)
const brzeg = (c) => 1.652 + 0.03 * c;                                 // wysokość brzegu: c = 1 z przodu (nad brwiami), -1 z tyłu (niżej, osłania potylicę)
const promien = (y) => (y >= PAS ? R * Math.pow(1 - Math.pow((y - PAS) / (SZCZYT - PAS), POT), 1 / POT) : R + (PAS - y) * 0.1);

// paski: rozpięte, wiszą luźno spod ronda po obu stronach twarzy i kończą się przy brodzie. Każdy to spłaszczona taśma; u góry idzie po głowie (promień głowy zmierzony z modelu:
// GLOWA: [wysokość, promień w bok]), niżej, gdzie głowa się zwęża, wisi już w powietrzu. PASEK_W: połowa szerokości, PASEK_G: połowa grubości, PASEK_ODST: odstęp od skóry
const GLOWA = [[1.438, 0.110], [1.453, 0.118], [1.483, 0.136], [1.513, 0.146], [1.543, 0.152], [1.574, 0.154], [1.604, 0.155], [1.634, 0.155], [1.664, 0.151], [1.694, 0.145]];
const PASEK_W = 0.0095, PASEK_G = 0.0035, PASEK_ODST = 0.005, PASEK_N = 16, PASEK_OBW = 8, PASEK_GORA = 1.684;
// [strona, dokąd sięga, gdzie zaczyna się pod rondem (z, minus = bliżej twarzy), o ile koniec odchodzi do przodu, o ile odstaje od twarzy]: paski celowo nierówne, bo wiszą swobodnie
const PASKI = [[1, 1.452, -0.034, -0.016, 0.010], [-1, 1.474, -0.030, 0.012, 0.015]];
const glowa = (y) => { let i = 0; while (i < GLOWA.length - 2 && y > GLOWA[i + 1][0]) i++; const a = GLOWA[i], b = GLOWA[i + 1], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
// środek taśmy w punkcie t (0 = pod rondem, 1 = koniec)
const naPasku = ([str, dol, z0, dz, odst], t) => { const y = PASEK_GORA + (dol - PASEK_GORA) * t; return new THREE.Vector3(str * (Math.max(glowa(y), 0.1535) + PASEK_ODST + PASEK_G + odst * t * t), y, z0 + dz * t * t); };

const geo = {};
function geometria(nrGlowy) {
  if (geo[nrGlowy]) return geo[nrGlowy];
  const p = [0, SZCZYT, 0], idx = [], pierscienie = [];
  const dodaj = (f) => { const od = p.length / 3; for (let i = 0; i < SEG; i++) { const a = i / SEG * Math.PI * 2, c = Math.cos(a), [r, y] = f(c); p.push(Math.sin(a) * r, y, -c * r); } pierscienie.push(od); };
  for (let k = 1; k <= 8; k++) { const y = PAS + (SZCZYT - PAS) * Math.cos(k / 8 * Math.PI / 2); dodaj(() => [promien(y), y]); }   // kopuła od czubka do pasa
  dodaj((c) => { const y = (PAS + brzeg(c)) / 2; return [promien(y), y]; });                                                  // ścianka pod pasem
  dodaj((c) => [promien(brzeg(c)) + 0.002, brzeg(c)]);
  dodaj((c) => [promien(brzeg(c)) + RONDO, brzeg(c) - OPAD]);                                                                // krawędź ronda
  dodaj((c) => [promien(brzeg(c)) + RONDO * 0.55, brzeg(c) - OPAD - 0.008]);                                                 // spód ronda
  dodaj((c) => [POD, brzeg(c) - OPAD - 0.004]);                                                                              // spód hełmu, już w głowie
  for (let i = 0; i < SEG; i++) idx.push(0, pierscienie[0] + i, pierscienie[0] + (i + 1) % SEG);
  for (let k = 0; k + 1 < pierscienie.length; k++) for (let i = 0; i < SEG; i++) { const a = pierscienie[k] + i, b = pierscienie[k] + (i + 1) % SEG, c = pierscienie[k + 1] + i, d = pierscienie[k + 1] + (i + 1) % SEG; idx.push(a, c, b, b, c, d); }
  // paski: spłaszczone taśmy wzdłuż ścieżek, górne końce chowają się pod hełmem, dolne są zamknięte
  const helmN = p.length / 3, helmI = idx.length, T = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
  const g = new THREE.BufferGeometry(), odwroc = (od, dokad) => { for (let i = od; i < dokad; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } }, paski = [];
  for (const pasek of PASKI) {
    const od = p.length / 3, odI = idx.length, srodki = [];
    for (let k = 0; k <= PASEK_N; k++) { const t = k / PASEK_N, sr = naPasku(pasek, t), w = k === PASEK_N ? 0.001 : 1; T.copy(naPasku(pasek, Math.min(1, t + 0.01))).sub(naPasku(pasek, Math.max(0, t - 0.01))).normalize();
      N.set(pasek[0], 0, 0).addScaledVector(T, -T.x * pasek[0]).normalize(); B.crossVectors(N, T).normalize(); srodki.push(sr);
      for (let j = 0; j < PASEK_OBW; j++) { const f = j / PASEK_OBW * Math.PI * 2, b = Math.cos(f) * PASEK_W * w, n = Math.sin(f) * PASEK_G * w; p.push(sr.x + B.x * b + N.x * n, sr.y + B.y * b + N.y * n, sr.z + B.z * b + N.z * n); } }
    for (let k = 0; k < PASEK_N; k++) for (let j = 0; j < PASEK_OBW; j++) { const a = od + k * PASEK_OBW + j, b = od + k * PASEK_OBW + (j + 1) % PASEK_OBW, c = a + PASEK_OBW, d = b + PASEK_OBW; idx.push(a, c, b, b, c, d); }
    paski.push([od, odI, idx.length, srodki]);
  }
  const n = p.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
  // ściany zawsze na zewnątrz: czubek hełmu ma patrzeć w górę, a ścianki paska od jego środka
  const nrm = g.attributes.normal; let zle = false; if (nrm.getY(0) < 0) { odwroc(0, helmI); zle = true; }
  for (const [od, odI, doI, srodki] of paski) { let suma = 0; for (let k = 0; k < PASEK_N; k++) for (let j = 0; j < PASEK_OBW; j++) { const i = od + k * PASEK_OBW + j; suma += nrm.getX(i) * (p[i * 3] - srodki[k].x) + nrm.getY(i) * (p[i * 3 + 1] - srodki[k].y) + nrm.getZ(i) * (p[i * 3 + 2] - srodki[k].z); }
    if (suma < 0) { odwroc(odI, doI); zle = true; } }
  if (zle) { g.setIndex(idx); g.computeVertexNormals(); }
  // kolory w wierzchołkach: jeden materiał na hełm i paski
  const kol = new Float32Array(n * 3), kh = new THREE.Color(KOLOR), kp = new THREE.Color(PASEK); for (let i = 0; i < n; i++) { const k = i < helmN ? kh : kp; kol[i * 3] = k.r; kol[i * 3 + 1] = k.g; kol[i * 3 + 2] = k.b; }
  g.setAttribute('color', new THREE.Float32BufferAttribute(kol, 3));
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = nrGlowy; sw[i * 4] = 1; }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2);
  return (geo[nrGlowy] = g);
}

// zakłada hełm postaci H (z zbudujBohatera); obrys = ustawienia konturu ciała. Zwraca { siatka, kontur } do pokazywania, chowania i wygaszania
export function nowyHelm(H, obrys) {
  const { skin, mat } = H.czesci, g = geometria(skin.skeleton.bones.findIndex((b) => b.name === 'head'));
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: mat.gradientMap, transparent: mat.transparent }), mk = kontur(0.0045, KONTUR, obrys); mk.transparent = mat.transparent;
  const wy = {};
  for (const [nazwa, material] of [['siatka', m], ['kontur', mk]]) {
    const s = new THREE.SkinnedMesh(g, material); s.bind(skin.skeleton, skin.bindMatrix); s.frustumCulled = skin.frustumCulled; s.castShadow = nazwa === 'siatka'; s.userData.beanPart = true; skin.parent.add(s); wy[nazwa] = s;
  }
  return wy;
}
