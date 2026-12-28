// Mapa WIOSKA (1v1, nazwa w kodzie: „Wioska”): bajkowa wioska w zielonej dolinie – chaty z muru pruskiego, stawy, głazy i ogrody.
// Środek to dwór z wieżą na wysepce: na dole sień z czterema wejściami dookoła wieży, na górze poddasze 3,2 m z balkonami.
// Każdy gracz ma po lewej chatę z drewnianą galerią (schody i kładka na poddasze, dołem podcień i izba z przejściem), a po prawej ogród
// z głazami, po których wskakuje się na balkon. Przed dworem jest płytki staw z mostkiem prosto do drzwi.
// Ten plik ma TYLKO dane rozgrywki (spawny, kolizje AABB, drabiny, układ) – czyta go też serwer meczów (Node, bez three.js).
// Wygląd buduje zrodla/wioska-scena.js z tych samych liczb, więc kolizje i grafika zawsze się zgadzają.
// Mapa jest obrócona, nie odbita: strona B to strona A obrócona o 180° wokół środka ((x, z) → (−x, −z)), jak w „Porcie” i „Kanionie”.
// Obaj gracze mają więc to samo po tej samej ręce: te same narożniki, odległości i linie strzału.

export const HX = 16, HZ = 27;                 // pół szerokości (X) i pół długości (Z) pola gry; grunt na wysokości 0
export const SLONCE = [-27, 22, 0];            // słońce z boku dla obu stron: nikt nie ma go w oczy (światło: themeWioska)
export const TOP = 3.2, STROP = 2.95;          // piętro: poddasze, galerie, balkony i kładki na jednej wysokości; STROP to spód
export const GR = 0.3, MUREK = 0.95;           // grubość ścian domów i wysokość balustrad (osłona w kucki)

// ---------------- dwór z wieżą (środek mapy) ----------------
// otwory: [od, do, dół, góra]; strona A to ściana północna (z = z0) i wschodnia (x = x1), reszta to obrót
export const DWOR = {
  x0: -5.2, x1: 5.2, z0: -3.8, z1: 3.8, h: 5.6,
  dolN: [[-4.0, -2.4, 0, 2.3], [1.5, 3.3, 1.05, 2.15]], dolE: [[-2.9, -1.3, 0, 2.3]],
  goraN: [[-4.7, -3.1, TOP, 5.35], [1.2, 3.4, TOP + 1.0, 5.25]], goraE: [[-2.75, -1.15, TOP, 5.35], [0.5, 2.3, TOP + 1.0, 5.25]],
  dach: { okap: 0.75, y0: 5.2, y1: 9.3 },
};
export const WIEZA = { r: 1.5, h: 11.2, stozek: 16.2 };                        // okrągła wieża przez środek dworu: zasłania przestrzał na obu piętrach
export const LUK_W = [[1.5, 0.62], [1.1, 1.1], [0.62, 1.5]];                    // przybliżenie koła trzema prostopadłościanami (pół szerokości X i Z)
export const WLAZ = { x0: 3.7, x1: 4.9, z0: 0.1, z1: 1.35 };                    // otwór w podłodze poddasza: drabina i zeskok (strona A)
export const BALKON = { x0: -5.2, x1: -2.3, z0: -5.3, z1: -3.8 };               // balkon nad drzwiami; wskakuje się na niego z głazów
export const GLAZY = [[-9.7, -7.5, -7.5, -5.2, 1.05], [-7.6, -6.5, -5.2, -4.2, 2.1]];   // x0, z0, x1, z1, wysokość: skoki 1,05 + 1,05 + 1,1 m

// ---------------- chata z galerią strony A (po lewej ręce) ----------------
export const CHATA = {
  x0: 10.6, x1: 16, z0: -13.2, z1: -4.6, h: 5.6,
  n: [[13.9, 15.4, 0, 2.3]], s: [[11.3, 12.9, 0, 2.3], [13.9, 15.3, 1.05, 2.15]], w: [[-8.5, -6.9, 0, 2.3], [-11.9, -10.5, 1.05, 2.15]],
  scianka: [13.3, -9.3, 15.7, -9.0],                                           // ścianka w izbie: nie widać od drzwi do okna
  dach: { okap: 0.7, y0: 5.2, y1: 8.7 },
};
export const GALERIA = { x0: 7.8, x1: 10.6, z0: -11.2, z1: -4.6 };             // podcień: dołem przejście, górą galeria
export const POMOST = { x0: 7.8, x1: 10.0, z0: -4.6, z1: -0.9 };
export const KLADKA = { x0: 5.2, x1: 7.8, z0: -2.75, z1: -1.15 };              // z galerii prosto na poddasze dworu
export const SCHODY = { x0: 8.1, x1: 9.9, z1: -11.2, n: 8, run: 0.56, rise: TOP / 8 };
// balustrady i murki: x0, z0, x1, z1, y0, y1
export const BALUSTRADY = [
  [7.8, -11.2, 7.95, -7.6, TOP, TOP + MUREK], [7.8, -6.1, 7.95, -2.9, TOP, TOP + MUREK], [7.8, -1.05, 10.0, -0.9, TOP, TOP + MUREK], [9.85, -2.9, 10.0, -1.05, TOP, TOP + MUREK],
  [9.9, -11.2, 10.6, -11.05, TOP, TOP + MUREK], [-5.2, -5.3, -2.3, -5.15, TOP, TOP + MUREK], [-2.45, -5.15, -2.3, -3.8, TOP, TOP + MUREK],
];
export const SLUPY = [[7.91, -11.05], [7.91, -8.9], [7.91, -6.75], [7.91, -4.6], [7.91, -1.02], [9.88, -1.02], [-5.08, -5.18], [-2.42, -5.18]];   // słupy pod galerią i balkonem (0,22 m)

// ---------------- zasłona przed spawnem ----------------
export const STODOLA = { x0: -3.8, x1: 2.6, z0: -19.4, z1: -15.6, h: 2.8, dach: { okap: 0.55, y0: 2.5, y1: 5.4 } };
export const WIATA = { x0: 2.6, x1: 5.5, z0: -19.2, z1: -15.8, y: 2.45, tyl: 4.5 };   // otwarta szopa z sianem; tylna ściana z desek do x = tyl

// ---------------- mostek i staw ----------------
export const MOSTEK = { x0: -4.0, x1: -2.4, stopnie: [[-9.6, -9.05, 0.18], [-9.05, -5.95, 0.34], [-5.95, -5.4, 0.18]] };
// brzeg stawu strony A (gładka krzywa przez punkty); woda jest po kostki, chodzi się po niej normalnie
export const STAW = [[-5.0, -7.9], [-3.2, -8.5], [-1.2, -9.3], [0.0, -11.2], [2.2, -12.1], [4.6, -11.3], [6.1, -9.2], [5.8, -6.9], [4.2, -5.6], [1.6, -5.4], [-0.6, -5.9], [-2.6, -6.2], [-4.6, -6.5]];

// ścieżki strony A: [połowa szerokości, [x, z], …] (rysunek ziemi; B = obrót)
export const SCIEZKI = [
  [1.25, [2.5, -40], [1.2, -33], [0.6, -28], [-0.6, -24.6], [-3.6, -21.9], [-5.0, -19.6], [-5.2, -16.4], [-3.9, -13.2], [-3.2, -10.6], [-3.2, -9.2]],
  [0.95, [-0.2, -24.4], [3.2, -22.6], [6.6, -21.4], [9.0, -19.2], [9.2, -15.9]], [0.8, [8.2, -20.2], [11.6, -17.6], [14.2, -15.6], [14.6, -13.0]],
  [0.85, [-5.1, -17.6], [-7.4, -15.6], [-10.6, -14.6], [-12.0, -12.2], [-10.4, -9.4], [-11.0, -6.4], [-11.2, -3.2], [-9.9, 0.4], [-10.9, 3.2], [-12.1, 4.7]],
  [0.8, [5.1, -2.1], [7.4, -2.0], [9.9, -0.4]], [0.75, [-3.2, -5.6], [-3.2, -3.8]], [0.7, [9.2, -12.0], [9.2, -8.0], [8.8, -4.0], [9.6, -0.6]],
];
export const KOMINY = [[3.5, 1.5, 6.6, 10.9], [12.2, -11.0, 6.4, 10.3], [-2.2, -16.6, 3.6, 6.9]];   // kominy strony A: x, z, od, do (dym: themeWioska)

// ---------------- osłony w ogrodzie, na podwórzu i przy stawie ----------------
// głazy: x0, z0, x1, z1, y0, y1 (kilka warstw = jeden głaz węższy u góry)
export const SKALY = [
  [[-15.9, -13.5, -13.1, -10.5, 0, 1.75], [-15.5, -13.0, -13.6, -11.0, 1.75, 2.55]],
  [[1.6, -10.6, 3.8, -8.8, 0, 1.2]], [[3.7, -9.7, 4.9, -8.5, 0, 0.7]],
  [[-15.9, -20.6, -14.2, -18.8, 0, 1.3]],
];
export const MURY = [[-16, -5.25, -12.9, -4.65, 0, 1.1]];                      // kamienny murek ogrodu
export const DAB = { x: -11.7, z: -9.6, r: 0.62, h: 4.4 };                     // stary dąb w ogrodzie (pień)
export const ZYWOPLOT = [[-9.0, -18.1, -6.1, -17.0, 0, 2.0]];
export const STUDNIA = { x: 12.6, z: -0.5, r: 0.92, h: 0.95, dach: [2.2, 3.3] };
// t: typ, x/z: środek, w/d: wymiary X/Z, h: wysokość, y: podstawa
export const PROPS = [
  { t: 'woz', x: -0.5, z: -13.4, w: 2.5, d: 1.4, h: 1.4 },
  { t: 'siano', x: 4.0, z: -18.0, w: 1.7, d: 1.1, h: 1.15 },
  { t: 'grzadka', x: -9.0, z: -13.0, w: 2.8, d: 1.2, h: 1.05 },
  { t: 'ule', x: -12.3, z: -16.4, w: 2.2, d: 0.75, h: 1.15 },
  { t: 'siano', x: 6.4, z: -12.7, w: 1.7, d: 1.1, h: 1.15 },
  { t: 'beczki', x: 7.0, z: -15.6, w: 1.7, d: 0.85, h: 1.05 },
  { t: 'drewno', x: 12.2, z: -13.75, w: 2.3, d: 0.9, h: 1.25 },
  { t: 'skrzynie', x: 15.2, z: -3.9, w: 1.3, d: 1.2, h: 1.15 },
  { t: 'stol', x: 12.0, z: -11.3, w: 1.1, d: 1.7, h: 0.85 },
  { t: 'beczki', x: -7.6, z: -23.4, w: 1.7, d: 0.85, h: 1.05 },
  { t: 'pien', x: 10.8, z: -19.4, w: 2.6, d: 0.95, h: 0.95 },
  { t: 'skrzynie', x: -2.2, z: -2.75, w: 1.2, d: 1.1, h: 1.0, y: TOP },
  { t: 'donica', x: 10.2, z: -8.6, w: 0.75, d: 1.5, h: 0.95, y: TOP },
  { t: 'komoda', x: 2.1, z: -2.0, w: 0.75, d: 1.2, h: 1.0 },
];

const r3 = (v) => Math.round(v * 1000) / 1000;
const C = [], CLIPS = [];
const push = (L, x0, y0, z0, x1, y1, z1) => { L.push([r3(x0), r3(y0), r3(z0), r3(x1), r3(y1), r3(z1)]); };
const box = (...a) => push(C, ...a);
// bryła strony A i jej obrót o 180° na stronę B
const both = (x0, y0, z0, x1, y1, z1, L = C) => { push(L, x0, y0, z0, x1, y1, z1); push(L, -x1, y0, -z1, -x0, y1, -z0); };
// obła bryła (głaz, pień, żywopłot): krzyż z podciętymi narożnikami i węższy wierzch, żeby kula nie zatrzymywała się w powietrzu przy zaokrągleniu
const obly = (x0, y0, z0, x1, y1, z1, r = 0.3, g = r * 0.85) => { const y = y1 - g; both(x0 + r, y0, z0, x1 - r, y, z1); both(x0, y0, z0 + r, x0 + r, y, z1 - r); both(x1 - r, y0, z0 + r, x1, y, z1 - r); if (g > 0) { const q = r * 0.75; both(x0 + q, y, z0 + q, x1 - q, y1, z1 - q); } };
const bryly = (L) => { for (const [x0, z0, x1, z1, y0, y1] of L) both(x0, y0, z0, x1, y1, z1); };
// ściana z otworami: os 'x' = ściana wzdłuż X (stałe z0..z1), 'z' = wzdłuż Z; a..b zakres, otwory [od, do, dół, góra]
export function odcinki(a, b, y0, y1, otwory) {
  const O = [...otwory].sort((p, q) => p[0] - q[0]), out = []; let u = a;
  for (const [p, q, d, g] of O) { if (p > u) out.push([u, p, y0, y1]); if (d > y0 + 0.01) out.push([p, q, y0, d]); if (g < y1 - 0.01) out.push([p, q, g, y1]); u = q; }
  if (u < b) out.push([u, b, y0, y1]); return out;
}
const scianaX = (z0, z1, a, b, y0, y1, O) => { for (const [p, q, d, g] of odcinki(a, b, y0, y1, O)) both(p, d, z0, q, g, z1); };
const scianaZ = (x0, x1, a, b, y0, y1, O) => { for (const [p, q, d, g] of odcinki(a, b, y0, y1, O)) both(x0, d, p, x1, g, q); };
// dach dwuspadowy: stos coraz węższych brył schowanych pod połacią; os 'x' = kalenica wzdłuż X
export const DACHY = [];
function dach(b, os, warstw = 4) {
  const { okap, y0, y1 } = b.dach, mid = os === 'x' ? (b.z0 + b.z1) / 2 : (b.x0 + b.x1) / 2, pol = (os === 'x' ? b.z1 - b.z0 : b.x1 - b.x0) / 2 + okap;
  const od = b.h ?? y0; for (let i = 0; i < warstw; i++) { const a = od + ((y1 - 0.35 - od) * i) / warstw, c = od + ((y1 - 0.35 - od) * (i + 1)) / warstw, w = Math.min(pol - okap, pol * (1 - (c - y0) / (y1 - y0))); if (os === 'x') both(b.x0, a, mid - w, b.x1, c, mid + w); else both(mid - w, a, b.z0, mid + w, c, b.z1); }
  if (os === 'x') both(b.x0 - 0.3, b.h, b.z0 - okap, b.x1 + 0.3, 12, b.z1 + okap, CLIPS); else both(b.x0 - okap, b.h, b.z0 - 0.3, b.x1 + okap, 12, b.z1 + 0.3, CLIPS);
}

// ---------------- dwór ----------------
{
  const D = DWOR, i0 = D.x0 + GR, i1 = D.x1 - GR;
  scianaX(D.z0, D.z0 + GR, D.x0, D.x1, 0, STROP, D.dolN); scianaZ(D.x1 - GR, D.x1, D.z0 + GR, D.z1 - GR, 0, STROP, D.dolE);
  scianaX(D.z0, D.z0 + GR, D.x0, D.x1, TOP, D.h, D.goraN); scianaZ(D.x1 - GR, D.x1, D.z0 + GR, D.z1 - GR, TOP, D.h, D.goraE);
  // strop z dwoma włazami: pas środkowy i kawałki dookoła włazu (strona B = obrót)
  const W = WLAZ; box(-W.x0, STROP, D.z0, W.x0, TOP, D.z1); both(W.x0, STROP, D.z0, D.x1, TOP, W.z0); both(W.x0, STROP, W.z1, D.x1, TOP, D.z1); both(W.x1, STROP, W.z0, D.x1, TOP, W.z1);
  box(D.x0, D.h, D.z0, D.x1, D.h + 0.2, D.z1);                                                   // sufit poddasza
  for (const [a, b] of LUK_W) box(-a, 0, -b, a, WIEZA.h, b);
  const { okap, y0, y1 } = D.dach, pol = D.z1 + okap; for (let i = 0; i < 4; i++) { const a = D.h + ((y1 - 0.4 - D.h) * i) / 4, c = D.h + ((y1 - 0.4 - D.h) * (i + 1)) / 4, w = Math.min(D.z1, pol * (1 - (c - y0) / (y1 - y0))); box(D.x0, a, -w, D.x1, c, w); }
  push(CLIPS, D.x0 - 0.4, D.h, D.z0 - okap, D.x1 + 0.4, 20, D.z1 + okap);
}
both(BALKON.x0, STROP, BALKON.z0, BALKON.x1, TOP, BALKON.z1);
for (const [x0, z0, x1, z1, h] of GLAZY) obly(x0, 0, z0, x1, h, z1, 0.32, 0.22);
// ---------------- chata, galeria, schody, kładka ----------------
{
  const D = CHATA; scianaX(D.z0, D.z0 + GR, D.x0, D.x1, 0, STROP, D.n); scianaX(D.z1 - GR, D.z1, D.x0, D.x1, 0, STROP, D.s); scianaZ(D.x0, D.x0 + GR, D.z0 + GR, D.z1 - GR, 0, STROP, D.w);
  both(D.x1 - GR, 0, D.z0 + GR, D.x1, STROP, D.z1 - GR); both(D.scianka[0], 0, D.scianka[1], D.scianka[2], STROP, D.scianka[3]);
  both(D.x0, STROP, D.z0, D.x1, D.h, D.z1); dach(D, 'z');                                       // piętro chaty jest pełne
}
for (const g of [GALERIA, POMOST]) both(g.x0, STROP, g.z0, g.x1, TOP, g.z1);
both(KLADKA.x0, TOP - 0.22, KLADKA.z0, KLADKA.x1, TOP, KLADKA.z1);
for (let k = 0; k < SCHODY.n; k++) both(SCHODY.x0, 0, SCHODY.z1 - (SCHODY.n - k) * SCHODY.run, SCHODY.x1, SCHODY.rise * (k + 1), SCHODY.z1 - (SCHODY.n - k - 1) * SCHODY.run);
bryly(BALUSTRADY); for (const [x, z] of SLUPY) both(x - 0.11, 0, z - 0.11, x + 0.11, STROP, z + 0.11);
// ---------------- zasłona, wiata ----------------
both(STODOLA.x0, 0, STODOLA.z0, STODOLA.x1, STODOLA.h, STODOLA.z1); dach(STODOLA, 'x', 3);
both(WIATA.x0, WIATA.y, WIATA.z0, WIATA.x1, WIATA.y + 0.2, WIATA.z1); for (const z of [WIATA.z0 + 0.1, WIATA.z1 - 0.1]) both(WIATA.x1 - 0.2, 0, z - 0.1, WIATA.x1, WIATA.y, z + 0.1);
both(WIATA.x0, 0, WIATA.z1 - 0.15, WIATA.tyl, WIATA.y, WIATA.z1); both(WIATA.x0, WIATA.y + 0.2, WIATA.z0 - 0.2, WIATA.x1 + 0.2, 12, WIATA.z1 + 0.2, CLIPS);
// ---------------- mostek ----------------
for (const [z0, z1, h] of MOSTEK.stopnie) both(MOSTEK.x0, 0, z0, MOSTEK.x1, h, z1);
// poręcze: blokada zatrzymuje gracza na całej wysokości, a kule tylko sama górna żerdź albo lina (na niej da się też stanąć)
for (const x of [MOSTEK.x0, MOSTEK.x1]) for (const [z0, z1, y] of [[-9.3, -8.6, 1.12], [-8.6, -6.4, 1.27], [-6.4, -5.7, 1.12]]) { both(x - 0.05, 0, z0, x + 0.05, y, z1, CLIPS); both(x - 0.05, y - 0.12, z0, x + 0.05, y, z1); }
for (const z of [KLADKA.z0, KLADKA.z1]) { both(KLADKA.x0, TOP - 0.2, z - 0.05, KLADKA.x1, TOP + 0.88, z + 0.05, CLIPS); both(KLADKA.x0, TOP + 0.8, z - 0.05, KLADKA.x1, TOP + 0.88, z + 0.05); }
// ---------------- osłony ----------------
for (const s of SKALY) { for (const [x0, z0, x1, z1, y0, y1] of s) obly(x0, y0, z0, x1, y1, z1, Math.min(0.36, (x1 - x0) * 0.17), 0.24); const g = s[s.length - 1]; if (g[5] > 1.6) both(s[0][0], g[5], s[0][1], s[0][2], 9, s[0][3], CLIPS); }
bryly(MURY); for (const [x0, z0, x1, z1, y0, y1] of ZYWOPLOT) obly(x0, y0, z0, x1, y1, z1, 0.18, 0.12); for (const [x0, z0, x1, z1, , y1] of ZYWOPLOT) both(x0, y1, z0, x1, 9, z1, CLIPS);
obly(DAB.x - DAB.r, 0, DAB.z - DAB.r, DAB.x + DAB.r, DAB.h, DAB.z + DAB.r, 0.28, 0);
{ const { x, z, r, h, dach: [a, b] } = STUDNIA; obly(x - r, 0, z - r, x + r, h, z + r, 0.3, 0); for (const k of [-1, 1]) both(x - 0.09, h, z + k * (r - 0.12) - 0.09, x + 0.09, a, z + k * (r - 0.12) + 0.09); both(x - r, a, z - r, x + r, (a + b) / 2, z + r); both(x - r - 0.2, a, z - r - 0.2, x + r + 0.2, 9, z + r + 0.2, CLIPS); }
for (const p of PROPS) {
  const y = p.y || 0, x0 = p.x - p.w / 2, x1 = p.x + p.w / 2, z0 = p.z - p.d / 2, z1 = p.z + p.d / 2, h = y + p.h;
  if (p.t === 'woz') { both(x0, y, z0, x1, y + 1.0, z1); both(x0 + 0.4, y + 1.0, z0 + 0.2, x1 - 0.4, h, z1 - 0.2); }                    // skrzynia wozu i kopka siana
  else if (p.t === 'pien') { both(x0, y, z0 + 0.15, x1, h, z1 - 0.15); both(x0, y, z0, x1, h - 0.2, z0 + 0.15); both(x0, y, z1 - 0.15, x1, h - 0.2, z1); }
  else if (p.t === 'beczki') for (const k of [-1, 1]) { const r = p.d / 2, x = p.x + (k * p.w) / 4; obly(x - r, y, z0, x + r, h, z1, 0.13, 0); }
  else if (p.t === 'grzadka') { both(x0, y, z0, x1, y + 0.45, z1); both(x0 + 0.12, y + 0.45, z0 + 0.12, x1 - 0.12, h, z1 - 0.12); }                    // murek i kwiaty (wchodzi się skokiem, nie z marszu)
  else both(x0, y, z0, x1, h, z1);
}

// drabiny z sieni przez właz na poddasze: [x0, y0, z0, x1, y1, z1, nx, nz] – w tej bryle gracz się wspina
export const LADDERS = [
  [WLAZ.x0 + 0.2, 0, WLAZ.z0, WLAZ.x1 - 0.2, TOP + 0.35, WLAZ.z0 + 0.45, 0, 1],
  [-WLAZ.x1 + 0.2, 0, -WLAZ.z0 - 0.45, -WLAZ.x0 - 0.2, TOP + 0.35, -WLAZ.z0, 0, -1],
];
both(WLAZ.x0 + 0.15, 0, WLAZ.z0 - 0.05, WLAZ.x1 - 0.15, TOP - 0.02, WLAZ.z0, CLIPS);           // drabina stoi w wolnej przestrzeni: ta blokada trzyma gracza na szczeblach

// ---------------- granice: skarpa lasu ----------------
box(HX, 0, -HZ - 0.5, HX + 0.5, 9, HZ + 0.5); box(-HX - 0.5, 0, -HZ - 0.5, -HX, 9, HZ + 0.5);
box(-HX - 0.5, 0, HZ, HX + 0.5, 9, HZ + 0.5); box(-HX - 0.5, 0, -HZ - 0.5, HX + 0.5, 9, -HZ);

C.sort((a, b) => a[4] - b[4]);                                                // od najniższej do najwyższej (jak w pozostałych mapach)

export const MAP = {
  name: 'Wioska',
  spawns: [{ name: 'Spawn_A', x: 0, y: 0, z: -24, yaw: Math.PI }, { name: 'Spawn_B', x: 0, y: 0, z: 24, yaw: 0 }],
  colliders: C,
  clips: CLIPS,
  ladders: LADDERS,
};

// wygląd (three.js) wczytuje się dopiero w przeglądarce – serwer meczów potrzebuje tylko danych powyżej
export async function build() { const { buildWioska } = await import('./wioska-scena.js'); return buildWioska(); }
