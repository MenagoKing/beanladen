// Mapa KANION (1v1, nazwa w kodzie: „Kanion”): pustynny kanion z kamiennym miasteczkiem i starą kopalnią w skale na środku.
// Środek to skała z kopalnią: w środku komora z szybem w suficie (cztery wejścia i dwie drabiny), na górze płaskowyż 3,2 m.
// Każdy gracz ma po lewej miasteczko (schody łamane na taras, pod tarasem arkady), a po prawej pustynię z głazami, po których
// wskakuje się na górę. Nad środkiem obu boków stoi skalny łuk: dołem się przechodzi, a górą łączy on taras z płaskowyżem.
// Ten plik ma TYLKO dane rozgrywki (spawny, kolizje AABB, drabiny, układ) – czyta go też serwer meczów (Node, bez three.js).
// Wygląd buduje zrodla/kanion-scena.js z tych samych liczb, więc kolizje i grafika zawsze się zgadzają.
// Mapa jest obrócona, nie odbita: strona B to strona A obrócona o 180° wokół środka ((x, z) → (−x, −z)), jak w „Porcie”.
// Obaj gracze mają więc to samo po tej samej ręce: te same narożniki, odległości i linie strzału.

export const HX = 16, HZ = 27;                 // pół szerokości (X) i pół długości (Z) pola gry; grunt na wysokości 0
export const SLONCE = [-27, 22, 0];           // niskie, późne słońce z boku dla obu stron; wpada przez szyb do komory (światło: themeKanion, snop: kanion-scena.js)
export const TOP = 3.2;                        // płaskowyż, łuki i tarasy: jedna wysokość, więc górą chodzi się bez progów

// ---------------- skała z kopalnią (środek mapy) ----------------
export const GORA = { x0: -6, x1: 6, z0: -7, z1: 7 };
export const KOMORA = { x0: -4.2, x1: 4.2, z0: -3, z1: 3, suf: 2.75 };
export const KORYTARZ = { x0: -0.6, x1: 3.8, z0: -7, z1: -3 };                // szerokie wejście strony A (B = obrót); środkiem widać kopalnię na wylot, nad wózkiem
export const BOK = { x0: 4.2, x1: 6, z0: -3, z1: -1.5, h: 2.25 };             // boczne wyjście do miasteczka strony A
export const SZYB = { x0: -2.2, x1: 2.2, z0: -2.2, z1: 2.2 };                 // dziura w suficie: światło, drabiny, zeskok
export const UROBEK = { w: 2.6, d: 1.3, h: 1.05 };                            // niski wózek z urobkiem pod szybem: osłona w kucki, strzela się ponad nim
export const SCHODY = { x0: -5.4, x1: -3.4, z1: -7, n: 8, run: 0.52, rise: TOP / 8 };   // drewniane rusztowanie na płaskowyż (strona A)
// głazy, po których wskakuje się z pustyni na płaskowyż: x0, z0, x1, z1, wysokość (skoki po 0,75–0,85 m)
export const GLAZY = [[-10.4, -5.2, -8.9, -3.5, 0.85], [-8.9, -5.4, -7.4, -3.5, 1.65], [-7.4, -5.4, -6, -3.4, 2.45]];
// łuk skalny strony wschodniej (x > 0; zachodni = obrót): przęsło, przyczółki i ramiona
export const LUK = { x0: 6, x1: 12.2, z0: -1.3, z1: 1.3, spod: 2.45, noga: 0.6, ramie: 0.6, ramieY: 1.7 };

// ---------------- miasteczko strony A (po lewej ręce) ----------------
export const DOM = { x0: 12.6, x1: 16, z0: -20.4, z1: -14.2, h: 5.6 };
export const BIEG1 = { x0: 10.2, x1: 12.6, z0: -16.6, z1: -14.2, n: 4, od: 0, do: 1.6 };
export const PODEST = { x0: 10.2, x1: 16, z0: -14.2, z1: -12, top: 1.6 };
export const BIEG2 = { x0: 13.4, x1: 16, z0: -12, z1: -9.6, n: 4, od: 1.6, do: TOP };
export const TARAS = { x0: 12.2, x1: 16, z0: -9.6, z1: 1.3, suf: 2.8, mur: 0.7, luki: [[-8.9, -6.55], [-5.85, -3.5], [-2.8, -1.3]], lukY: 2.3, drzwi: [13.3, 15.7], drzwiY: 2.2 };
export const MUREK = 0.95, MG = 0.35;                                         // wysokość i grubość murków (osłona w kucki)
// murki strony A: x0, z0, x1, z1, podstawa, wierzch
export const MURKI = [
  [BIEG1.x0 - MG, BIEG1.z0, BIEG1.x0, -15.4, 0, 1.5], [BIEG1.x0 - MG, -15.4, BIEG1.x0, BIEG1.z1, 0, 2.05],
  [PODEST.x0 - MG, PODEST.z0, PODEST.x0, PODEST.z1, 0, PODEST.top + MUREK], [PODEST.x0, PODEST.z1 - MG, BIEG2.x0 - MG, PODEST.z1, PODEST.top, PODEST.top + MUREK],
  [BIEG2.x0 - MG, PODEST.z1 - MG, BIEG2.x0, -10.8, 0, 3.05], [BIEG2.x0 - MG, -10.8, BIEG2.x0, BIEG2.z1, 0, 3.7],
  [TARAS.x0, TARAS.z0, TARAS.x0 + MG, LUK.z0, TOP, TOP + MUREK], [TARAS.x0 + MG, TARAS.z0, BIEG2.x0, TARAS.z0 + MG, TOP, TOP + MUREK],
  [TARAS.x0, TARAS.z1 - MG, TARAS.x1, TARAS.z1, TOP, TOP + MUREK],
];

// ---------------- zasłona przed spawnem i mniejsze osłony strony A ----------------
// bryły skał: x0, z0, x1, z1, y0, y1
export const ZASLONA = [[-2.7, -20.8, 2.7, -18.8, 0, 1.7], [-2.3, -20.6, 2.2, -19, 1.7, 2.9], [-1.5, -20.4, 1.3, -19.2, 2.9, 3.9]];
export const STOS = [[-15.9, -11.6, -13.5, -9.4, 0, 1.1], [-15.7, -11.4, -13.8, -9.6, 1.1, 1.95], [-15.4, -11.2, -14.1, -9.9, 1.95, 2.7]];
export const SKALY = [                         // pojedyncze głazy: x0, z0, x1, z1, y0, y1
  [-9.5, -13.6, -7.2, -12, 0, 0.95], [-15.9, -16.5, -14.1, -14.8, 0, 1.15], [-11.4, -19, -9.7, -17.4, 0, 1.3], [-6.2, -16, -4.6, -14.5, 0, 1.15],
];
export const RANT = [                          // kamienie na płaskowyżu: osłony od strony A i przy szybie
  [-2.6, -7, -0.9, -6.3, TOP, TOP + 0.9], [4.5, -7, 6, -6.2, TOP, TOP + 0.9], [3.2, -4.9, 4.9, -3.5, TOP, TOP + 1.15],
];
// t: typ, x/z: środek, w/d: wymiary X/Z, h: wysokość, y: podstawa, top: druga warstwa [dx, dz, w, d, h]
export const PROPS = [
  { t: 'wozek', x: 2.5, z: -12.4, w: 1.2, d: 1.9, h: 1.3 },
  { t: 'skrzynie', x: -1.5, z: -12.6, w: 2.2, d: 1.6, h: 1.0 },
  { t: 'worki', x: -1.3, z: -8.5, w: 1.7, d: 1.2, h: 1.15 },
  { t: 'beczki', x: 5.1, z: -8.1, w: 1.7, d: 0.85, h: 1.05 },
  { t: 'studnia', x: 7.9, z: -11.4, w: 1.7, d: 1.7, h: 0.95 },
  { t: 'stragan', x: 10.2, z: -18.4, w: 2.4, d: 1.0, h: 1.05 },
  { t: 'skrzynia', x: 9.6, z: -4.6, w: 1.25, d: 1.25, h: 1.25 },
  { t: 'donice', x: 11.4, z: -10.9, w: 1.3, d: 0.9, h: 0.95 },
  { t: 'donice', x: 15.2, z: -5, w: 1.5, d: 0.9, h: 1.0, y: TOP },
  { t: 'skrzynia', x: -3.9, z: -3.7, w: 1.15, d: 1.15, h: 1.0, y: TOP },
  { t: 'beczki', x: -7.2, z: -22.9, w: 1.7, d: 0.85, h: 1.05 },
  { t: 'kaktus', x: -15.1, z: -7.8, w: 0.5, d: 0.5, h: 2.7 },
  { t: 'kaktus', x: -11.3, z: -15.3, w: 0.45, d: 0.45, h: 2.2 },
];
export const SLUPKI = [[-2.42, -2.42], [2.42, -2.42]];                        // słupy kołowrotu na brzegu szybu (strona A)

const r3 = (v) => Math.round(v * 1000) / 1000;
const C = [], CLIPS = [];
const push = (L, x0, y0, z0, x1, y1, z1) => { L.push([r3(x0), r3(y0), r3(z0), r3(x1), r3(y1), r3(z1)]); };
const box = (...a) => push(C, ...a);
// bryła strony A i jej obrót o 180° na stronę B
const both = (x0, y0, z0, x1, y1, z1, L = C) => { push(L, x0, y0, z0, x1, y1, z1); push(L, -x1, y0, -z1, -x0, y1, -z0); };
const bryly = (L) => { for (const [x0, z0, x1, z1, y0, y1] of L) both(x0, y0, z0, x1, y1, z1); };

// ---------------- skała: ściany, sufit z dziurą ----------------
{
  const G = GORA, K = KOMORA, T = KORYTARZ, B = BOK, S = SZYB;
  both(G.x0, 0, G.z0, T.x0, TOP, T.z1); both(T.x1, 0, G.z0, G.x1, TOP, T.z1);                    // front po obu stronach korytarza
  both(B.x0, 0, B.z1, G.x1, TOP, K.z1); both(B.x0, B.h, B.z0, B.x1, TOP, B.z1);                  // ściana boczna z wyjściem
  both(T.x0, K.suf, T.z0, T.x1, TOP, T.z1);                                                      // sufit korytarza
  both(K.x0, K.suf, K.z0, K.x1, TOP, S.z0); both(S.x1, K.suf, S.z0, K.x1, TOP, S.z1);            // sufit komory dookoła szybu
}
box(-UROBEK.w / 2, 0, -UROBEK.d / 2, UROBEK.w / 2, UROBEK.h, UROBEK.d / 2);
for (const [x, z] of SLUPKI) both(x - 0.12, TOP, z - 0.12, x + 0.12, TOP + 2.5, z + 0.12);
for (let k = 0; k < SCHODY.n; k++) both(SCHODY.x0, 0, SCHODY.z1 - (SCHODY.n - k) * SCHODY.run, SCHODY.x1, SCHODY.rise * (k + 1), SCHODY.z1 - (SCHODY.n - k - 1) * SCHODY.run);
for (const [x0, z0, x1, z1, h] of GLAZY) both(x0, 0, z0, x1, h, z1);
// ---------------- łuki ----------------
{
  const { x0, x1, z0, z1, spod, noga, ramie, ramieY } = LUK;
  both(x0, spod, z0, x1, TOP, z1); both(x0, 0, z0, x0 + noga, spod, z1); both(x1 - noga, 0, z0, x1, spod, z1);
  both(x0 + noga, ramieY, z0, x0 + noga + ramie, spod, z1); both(x1 - noga - ramie, ramieY, z0, x1 - noga, spod, z1);
}
// ---------------- miasteczko: dom, schody, podest, taras z arkadami ----------------
both(DOM.x0, 0, DOM.z0, DOM.x1, DOM.h, DOM.z1);
for (const b of [BIEG1, BIEG2]) for (let k = 0; k < b.n; k++) { const d = (b.z1 - b.z0) / b.n; both(b.x0, 0, b.z0 + d * k, b.x1, b.od + ((b.do - b.od) * (k + 1)) / b.n, b.z0 + d * (k + 1)); }
both(PODEST.x0, 0, PODEST.z0, PODEST.x1, PODEST.top, PODEST.z1);
{
  const { x0, x1, z0, z1, suf, mur, luki, lukY, drzwi: [d0, d1], drzwiY } = TARAS;
  both(x0, suf, z0, x1, TOP, z1);                                                               // strop
  let z = z0; for (const [a, b] of luki) { both(x0, 0, z, x0 + mur, suf, a); both(x0, lukY, a, x0 + mur, suf, b); z = b; } both(x0, 0, z, x0 + mur, suf, z1);
  both(x0 + mur, 0, z0, BIEG2.x0, suf, z0 + MG);                                                // zamknięty koniec przy schodach
  both(x0 + mur, 0, z1 - MG, d0, suf, z1); both(d1, 0, z1 - MG, x1, suf, z1); both(d0, drzwiY, z1 - MG, d1, suf, z1);   // drzwi na pustynię przeciwnika
}
bryly(MURKI); bryly(ZASLONA); bryly(STOS); bryly(SKALY); bryly(RANT);
for (const p of PROPS) {
  const y = p.y || 0; both(p.x - p.w / 2, y, p.z - p.d / 2, p.x + p.w / 2, y + p.h, p.z + p.d / 2);
  if (p.top) { const [dx, dz, w, d, h] = p.top; both(p.x + dx - w / 2, y + p.h, p.z + dz - d / 2, p.x + dx + w / 2, y + p.h + h, p.z + dz + d / 2); }
}

// drabiny z komory przez szyb na płaskowyż
// [x0, y0, z0, x1, y1, z1, nx, nz] – w tej bryle gracz się wspina; y1 trochę nad krawędzią, żeby dało się na nią zejść
export const LADDERS = [
  // na wprost korytarza swojej strony i obok wózka: z wejścia biegnie się prosto na drabinę
  [1.3, 0, SZYB.z1 - 0.5, 2.0, TOP + 0.35, SZYB.z1 - 0.05, 0, -1],
  [-2.0, 0, SZYB.z0 + 0.05, -1.3, TOP + 0.35, SZYB.z0 + 0.5, 0, 1],
];
// drabina stoi w wolnej przestrzeni: ta blokada zatrzymuje gracza na szczeblach (kul nie zatrzymuje)
for (const [x0, , , x1, , , , nz] of LADDERS) push(CLIPS, x0 - 0.05, 0, nz < 0 ? SZYB.z1 - 0.05 : SZYB.z0, x1 + 0.05, TOP - 0.02, nz < 0 ? SZYB.z1 : SZYB.z0 + 0.05);

// ---------------- granice: ściany kanionu ----------------
box(HX, 0, -HZ - 0.5, HX + 0.5, 9, HZ + 0.5); box(-HX - 0.5, 0, -HZ - 0.5, -HX, 9, HZ + 0.5);
box(-HX - 0.5, 0, HZ, HX + 0.5, 9, HZ + 0.5); box(-HX - 0.5, 0, -HZ - 0.5, HX + 0.5, 9, -HZ);

C.sort((a, b) => a[4] - b[4]);                                                // od najniższej do najwyższej (jak w pozostałych mapach)

// clipy (blokują tylko ruch): nad skałami i skrzyniami, żeby nikt nie wszedł wyżej niż płaskowyż
for (const L of [ZASLONA, STOS]) { const [x0, z0, x1, z1] = L[0]; both(x0, L[0][5], z0, x1, 9, z1, CLIPS); }
for (const [x0, z0, x1, z1, , y1] of RANT) both(x0, y1, z0, x1, 9, z1, CLIPS);
both(DOM.x0, DOM.h, DOM.z0, DOM.x1, 9, DOM.z1, CLIPS);

export const MAP = {
  name: 'Kanion',
  spawns: [{ name: 'Spawn_A', x: 0, y: 0, z: -24, yaw: Math.PI }, { name: 'Spawn_B', x: 0, y: 0, z: 24, yaw: 0 }],
  colliders: C,
  clips: CLIPS,
  ladders: LADDERS,
};

// wygląd (three.js) wczytuje się dopiero w przeglądarce – serwer meczów potrzebuje tylko danych powyżej
export async function build() {
  const { buildKanion } = await import('./kanion-scena.js');
  return buildKanion();
}
