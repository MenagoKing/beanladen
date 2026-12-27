// Mapa SAKURA (1v1, nazwa w kodzie: „Sakura”): nocna diorama low poly ze świecącymi źródłami i wielkim drzewem o świecących liściach.
// Ten plik ma TYLKO dane rozgrywki (spawny, kolizje AABB, układ) – czyta go też serwer meczów (Node, bez three.js).
// Wygląd buduje zrodla/sakura-scena.js z tych samych liczb, więc kolizje i grafika zawsze się zgadzają.
// Mapa ma symetrię OBROTOWĄ: strona B to strona A obrócona o 180° (x → −x, z → −z). Obaj gracze widzą ze swojego spawnu
// dokładnie ten sam układ (to samo po lewej i po prawej), więc żadna strona nie ma przewagi.
// Układ (strona A u dołu, z < 0):
//   środek – skalna misa z górnym źródłem (1 m nad ziemią), na środku wielkie drzewo; cztery wejścia i dwa okna z wodospadem,
//   przed misą – dolne źródło strony (brodzi się po kostki), kamienie do przejścia i wysepka ze świecącym krzewem,
//   boki – skarpa (2 m nad ziemią, schody od obu stron i skrót po głazach) i dolny szlak między skarpą a misą.

export const HX = 17, HZ = 26;                                // pół szerokości (X) i pół długości (Z) pola gry
export const LAND = 0.5;                                      // grunt; dolne źródła mają dno na 0 (wyjście = jeden stopień)
export const WATER = 0.32;                                    // lustro dolnych źródeł (tylko grafika)
export const BASIN = { x0: -5.6, x1: 5.6, z0: -4.3, z1: 4.3, top: 1.5, water: 1.59 };   // skalna misa z górnym źródłem
export const POOL = { x0: -7.2, x1: 1.4, z0: -10.2, z1: -4.3 };                          // dolne źródło strony A (B = obrót)
export const FALL = { x0: -3.4, x1: -1.2, z: -4.3 };                                     // wodospad z misy do dolnego źródła (strona A)
export const RIDGE = { x0: -HX, x1: -12.2, z0: -6.5, z1: 5.0, top: 2.5 };                // zachodnia skarpa (wschodnia = obrót)
export const TREE = { r: 0.8, h: 6.4, root: [1.7, 1.3], rootTop: 2.35 };                 // wielkie drzewo na środku misy: pień i kopiec z korzeniami

const r3 = (v) => Math.round(v * 1000) / 1000 + 0;            // „+ 0” zamienia −0 na 0
const C = [];
const box = (x0, y0, z0, x1, y1, z1) => { C.push([r3(x0), r3(y0), r3(z0), r3(x1), r3(y1), r3(z1)]); };
// bryła i jej obrót o 180° (druga strona mapy)
export const turn = ([x0, y0, z0, x1, y1, z1]) => [-x1, y0, -z1, -x0, y1, -z0];
const both = (...b) => { box(...b); box(...turn(b)); };

// ---------------- grunt (z wycięciami na dolne źródła), misa, skarpy ----------------
both(-HX, 0, -HZ, HX, LAND, POOL.z0);
both(-HX, 0, POOL.z0, POOL.x0, LAND, POOL.z1);
both(POOL.x1, 0, POOL.z0, HX, LAND, POOL.z1);
box(-HX, 0, POOL.z1, HX, LAND, -POOL.z1);
box(BASIN.x0, 0, BASIN.z0, BASIN.x1, BASIN.top, BASIN.z1);
both(RIDGE.x0, 0, RIDGE.z0, RIDGE.x1, RIDGE.top, RIDGE.z1);

// ---------------- stopnie (każdy najwyżej 0,5 m): [x0, z0, x1, z1, wierzch] ----------------
export const STEPS = [
  [1.9, -5.4, 4.7, BASIN.z0, 1.0],                             // szerokie wejście do misy od strony A
  [-6.8, -1.5, BASIN.x0, 2.3, 1.0],                            // szerokie boczne wejście do misy (od zachodniego szlaku)
];
for (const [x0, z0, x1, z1, t] of STEPS) both(x0, 0, z0, x1, t, z1);
// ---------------- kamienne schody na skarpę: 7 niskich stopni (ok. 29 cm), po bokach obniżające się głazy ----------------
// foot: początek schodów, dir: w którą stronę (z) się wspinają; siódmy stopień to już wierzch skarpy
export const STAIR = { n: 6, tread: 0.6, rise: (RIDGE.top - LAND) / 7 };
export const STAIRS = [{ x0: -15.4, x1: -13.2, foot: -10.1, dir: 1 }, { x0: -16.3, x1: -14.1, foot: 8.6, dir: -1 }];   // od strony A i od strony B
const zb = (s, a, b) => (s.dir > 0 ? [s.foot + a, s.foot + b] : [s.foot - b, s.foot - a]);        // odcinek a..b w głąb schodów → z0, z1
export const CHEEKS = [];                                     // głazy przy schodach: [x0, y0, z0, x1, y1, z1]
for (const s of STAIRS) {
  for (let i = 0; i < STAIR.n; i++) { const [z0, z1] = zb(s, i * STAIR.tread, STAIR.n * STAIR.tread); both(s.x0, 0, z0, s.x1, LAND + STAIR.rise * (i + 1), z1); }
  for (const [side, w, a, b, top] of [[0, 0.52, 2.0, 3.62, 2.36], [0, 0.5, 0.95, 2.15, 1.74], [0, 0.46, -0.15, 1.05, 1.12], [1, 0.6, 1.85, 3.62, 2.3], [1, 0.52, 0.6, 2.0, 1.55]]) {
    const [z0, z1] = zb(s, a, b), b6 = [side ? s.x1 : s.x0 - w, LAND, z0, side ? s.x1 + w : s.x0, top, z1]; CHEEKS.push(b6); both(...b6);
  }
}
// kamienie do przejścia przez dolne źródło (równo z gruntem)
export const STONES = [[-1.25, -9.0, 0.5], [-1.0, -7.75, 0.46], [-0.3, -6.65, 0.5], [0.55, -5.55, 0.52]];   // x, z, pół boku
for (const [x, z, s] of STONES) both(x - s, 0, z - s, x + s, LAND, z + s);

// ---------------- skały = osłony: [x0, z0, x1, z1, podstawa, wierzch] ----------------
// Gracz ma 1,75 m (oko 1,3 m). Dwa rodzaje osłon: „do pasa” (ok. 1,1–1,2 m: strzela się nad nią, kucnięcie chowa całego)
// i „pełne” (od 2 m: chowa stojącego, wychyla się z boku).
const B = BASIN.top, R = RIDGE.top, L = LAND;
export const ROCKS = [
  // obrzeże misy: wysokie skały tylko w narożnikach, dalej niski próg – staw i drzewo widać z daleka (strona A i zachód; reszta = obrót)
  [-5.8, -4.5, -3.4, -3.2, 0, 3.5], [-1.2, -4.4, 1.9, -3.4, 0, 2.55],
  [-5.9, -3.3, -4.8, -1.5, 0, 2.55], [-5.9, 2.3, -4.7, 4.4, 0, 3.4],
  // wokół dolnego źródła: tylko niskie, środek otwarty na wodospad
  [-7.3, -11.2, -5.2, -9.9, L, 1.65], [-0.4, -11.1, 1.6, -9.8, L, 1.62], [1.7, -8.4, 3.7, -7.1, L, 1.66],
  [-4.7, -8.1, -3.1, -6.7, 0, 1.35],                            // wysepka ze świecącym krzewem
  // skarpa: osłony nad krawędzią i jedna duża skała w połowie
  [-13.3, -6.4, -12.2, -3.9, R, 3.62], [-15.3, -2.0, -13.3, -0.5, R, 4.7], [-13.3, 0.6, -12.2, 2.6, R, 3.6],
  [-12.2, 2.7, -10.9, 4.5, L, 1.5],                             // głaz-skrót na skarpę (skok + skok)
  // dolny szlak: osłony na zmianę przy skarpie i przy misie, środek wolny
  [-9.7, -9.0, -7.8, -7.6, L, 1.65], [-12.2, -3.3, -10.3, -1.3, L, 3.75], [-9.4, 4.4, -5.9, 5.8, L, 3.0], [-11.0, 8.7, -9.0, 10.0, L, 1.66],
  // przedpole: po jednej dużej skale z każdej strony i niska osłona pośrodku
  [-9.9, -16.2, -7.7, -14.3, L, 2.9], [-3.6, -15.4, -1.4, -14.1, L, 1.66], [8.6, -13.0, 10.8, -11.2, L, 2.9],
  // zasłona spawnu
  [-3.5, -19.9, 0.2, -18.5, L, 2.9], [0.2, -19.7, 3.2, -18.4, L, 3.3],
].map(([x0, z0, x1, z1, y0, y1]) => [x0, y0, z0, x1, y1, z1]);
// Skały mają ścięte rogi, więc zamiast pełnego prostokąta dostają dwie skrzyżowane bryły (rogi puste): strzał obok ściętego rogu nie
// zatrzymuje się w powietrzu, a gracz ślizga się po rogu. Skały na krawędzi misy są pełne do wysokości brzegu (uszczelniają ją), wyżej też mają ścięte rogi.
const cross = ([x0, y0, z0, x1, y1, z1]) => {
  const m = Math.min(x1 - x0, z1 - z0), c = m * 0.2; if (m < 1) return [[x0, y0, z0, x1, y1, z1]];
  if (y0 === 0 && y1 > 2) return [[x0, y0, z0, x1, BASIN.top, z1], [x0 + c, BASIN.top, z0, x1 - c, y1, z1], [x0, BASIN.top, z0 + c, x1, y1, z1 - c]];
  return [[x0 + c, y0, z0, x1 - c, y1, z1], [x0, y0, z0 + c, x1, y1, z1 - c]];
};
const n0 = C.length;
for (const b of ROCKS) for (const q of cross(b)) both(...q);
const n1 = C.length;

// ---------------- wielkie drzewo na środku (samo w sobie symetryczne) ----------------
box(-TREE.root[0], 0, -TREE.root[1], TREE.root[0], TREE.rootTop, TREE.root[1]);
box(-TREE.r, TREE.rootTop, -TREE.r, TREE.r, TREE.h, TREE.r);

// ---------------- obiekty strony A (strona B = obrót) ----------------
// t: typ, x/z: środek, y: podstawa (domyślnie grunt); kolizje względem środka liczy localBoxes()
export const OBJECTS = [
  { t: 'tree', x: -14.4, z: -15.6, s: 1.0 },                   // mniejsze drzewa (pień + głaz z korzeniami)
  { t: 'tree', x: 11.2, z: -17.4, s: 1.0 },
  { t: 'tree', x: -15.9, z: -4.6, y: R, s: 0.8 },
  { t: 'log', x: 6.0, z: -14.6 },                                // zwalone pnie (niska osłona, strzela się znad niej)
  { t: 'log', x: -11.2, z: -19.4 },
  { t: 'stump', x: 13.8, z: -12.0 },                             // pniak
  { t: 'lantern', x: 3.4, z: -16.9 },                           // kamienne latarnie stoją przy rozwidleniach dróg
  { t: 'lantern', x: -11.9, z: -11.0 },
  { t: 'lantern', x: 5.5, z: -7.6 },
  { t: 'torii', x: 6.0, z: -18.9 },                             // czerwona brama: droga na wprost do misy
  { t: 'shrine', x: -14.2, z: -22.2 },                          // kapliczka
];
export const baseY = (o) => (o.y != null ? o.y : LAND);
export function localBoxes(o) {
  const s = o.s || 1;
  switch (o.t) {
    case 'tree': return [[-1.05 * s, 0, -0.95 * s, 1.05 * s, 0.85, 0.95 * s], [-0.36, 0.85, -0.36, 0.36, 3.6 * s, 0.36]];
    case 'log': return [[-1.9, 0, -0.44, 1.9, 0.85, 0.44]];
    case 'stump': return [[-0.62, 0, -0.62, 0.62, 0.95, 0.62]];
    case 'lantern': return [[-0.45, 0, -0.45, 0.45, 0.4, 0.45], [-0.24, 0.4, -0.24, 0.24, 1.15, 0.24], [-0.36, 1.15, -0.36, 0.36, 1.68, 0.36], [-0.46, 1.68, -0.46, 0.46, 1.84, 0.46], [-0.24, 1.84, -0.24, 0.24, 2.05, 0.24]];
    case 'torii': return [[-1.65, 0, -0.22, -1.2, 3.3, 0.22], [1.2, 0, -0.22, 1.65, 3.3, 0.22], [-2.1, 2.75, -0.16, 2.1, 3.6, 0.16]];
    case 'shrine': return [[-0.95, 0, -0.8, 0.95, 2.1, 0.8]];
    default: return [];
  }
}
for (const o of OBJECTS) for (const [x0, y0, z0, x1, y1, z1] of localBoxes(o)) both(o.x + x0, baseY(o) + y0, o.z + z0, o.x + x1, baseY(o) + y1, o.z + z1);

// ---------------- granice: niewidzialne ściany (za nimi brzeg dioramy) ----------------
both(HX, 0, -HZ - 0.5, HX + 0.5, 9, HZ + 0.5);
both(-HX - 0.5, 0, HZ, HX + 0.5, 9, HZ + 0.5);

// uproszczone bryły (skały jako jeden prostokąt) do wypieku światła w sakura-scena.js; przed sortowaniem, bo n0 i n1 to miejsca w C
export const SOLIDS = [...C.slice(0, n0), ...ROCKS, ...ROCKS.map(turn), ...C.slice(n1)];

C.sort((a, b) => a[4] - b[4]);                                // od najniższej do najwyższej (jak w pozostałych mapach)

export const MAP = {
  name: 'Sakura',
  spawns: [{ name: 'Spawn_A', x: 0, y: LAND, z: -23.2, yaw: Math.PI }, { name: 'Spawn_B', x: 0, y: LAND, z: 23.2, yaw: 0 }],
  colliders: C,
  kule: true,                                                 // strzały i widoczność liczą się po dokładnym kształcie skał (sakura-kule.js, generuje narzedzia/kule.mjs), nie po bryłach powyżej
  clips: [],
  nav: true,                                                  // bot („Z botem”) szuka drogi między skałami (zrodla/bot-droga.js)
  ladders: [],
};

// wygląd (three.js) wczytuje się dopiero w przeglądarce – serwer meczów potrzebuje tylko danych powyżej
export async function build() {
  const { buildSakura } = await import('./sakura-scena.js');
  return buildSakura(typeof document === 'undefined' ? null : () => new Promise((r) => setTimeout(r, 0)));      // w grze z przerwami na klatki
}
