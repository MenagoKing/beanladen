// Mapa WYSPA (1v1, nazwa w kodzie: „Wyspa”): złota wyspa na turkusowym morzu, z szarymi klifami, wielkimi kanciastymi rurami i ruiną z sześcianów.
// Dużo otwartej łąki, mało brył. Środek to ruina: na dole przejścia z czterech stron i źródło pod otworem w dachu, na górze dach 3,2 m z osłonami.
// Na dach prowadzą trzy drogi: schody na klif i rura-most (po prawej), kostki przy ruinie (po lewej) i klif przeciwnika. Pod klifem, za wodospadem,
// jest grota. Przed spawnem leży ogromna, pusta w środku rura – zasłania start i można przez nią przebiec.
// Ten plik ma TYLKO liczby (kolizje, spawny), żeby mógł go wczytać też serwer meczów (Node, bez three.js).
// Wygląd buduje zrodla/wyspa-scena.js z tych samych liczb, więc kolizje i grafika zawsze się zgadzają.
// Kolizja: [minX, dół, minZ, maxX, góra, maxZ]. Podane jest tylko to, co stoi po stronie A (z < 0); strona B to obrót o 180°.
export const HX = 16, HZ = 27, TOP = 3.2, STROP = 2.85, GR = 0.22;             // połowa pola, poziom dachu i klifów, spód dachu, grubość ściany rury
export const SLONCE = [-26, 21, 0];                                            // późne słońce z boku: żadna strona nie gra pod światło
export const MORZE = -4.6;                                                     // poziom wody dookoła wyspy

// ---------------- ruina pośrodku ----------------
export const RUINA = {
  x: 4.8, z: 3.6, otwor: [1.6, 1.4],                                           // połowa obrysu dachu i otworu nad źródłem
  filary: [[-4.8, -3.6, -2.7, -1.6], [2.7, -3.6, 4.8, -1.4]],                  // [x0, z0, x1, z1] – strona A; między nimi przejścia
  zrodlo: [0.6, 1.15],                                                         // promień i wysokość fontanny; z każdej strony zostaje 1,4 m przejścia
  skos: { x: 2.55, z: -0.05, b: 1.7, d: 1.9, h: 2.35 },                        // przechylony sześcian na dachu (osłona), na nim większy
  gora: { x: 2.75, z: -0.2, b: 3.0, y0: 5.55, y1: 8.6 },
  niskie: [[-1.0, -3.6, 0.3, -2.75, 1.0]],                                     // niska osłona na brzegu dachu: [x0, z0, x1, z1, wysokość]
};
export const KOSTKI = [                                                        // pomarańczowe kostki: [x0, z0, x1, z1, wysokość]
  [2.3, -7.0, 3.9, -5.4, 0.85], [3.7, -5.4, 5.3, -3.62, 1.65], [4.82, -3.6, 6.5, -1.9, 2.45],   // schody na dach ruiny
];
export const SKRZYNIE = [[8.4, -19.6, 10.5, -17.5, 2.7], [10.5, -19.0, 11.6, -17.9, 1.0]];   // drewniane skrzynie z boku, żeby łąka przed ruiną była otwarta
export const KLADKA = { x: 1.6, z: -10.45, kat: -0.593, szer: 1.7, dl: 3.3, h: 0.14 };   // mostek z desek nad strumieniem (środkowa droga): środek, obrót (prostopadle do nurtu), wymiary; oba końce stoją na suchym brzegu
// ---------------- klif z grotą, schody, rura-most ----------------
export const KLIF = { x0: -16, x1: -10, z0: -15, z1: -1.2 };
export const GROTA = { x0: -12.7, z0: -12.2, z1: -7.3, h: 2.55, filar: [-10.75, -10.65, -10, -8.85] };
export const SCHODY = { x0: -15.3, x1: -12.7, z1: -15, n: 8, run: 0.56, rise: TOP / 8 };
export const MOST = { x0: -10, x1: -4.8, z0: -3.5, z1: -1.2, h: 2.35, pek: [-8.5, -6.3], niski: 1.05 };   // w środku rura jest pęknięta: niskie ściany, bez dachu
export const RYNNA = { z0: -10.45, z1: -9.05, h: 1.05, x1: -9.55, stopnie: [-15.9, -14.2, 0.7, 0.52] };   // stopnie: [x0, x1, głębokość, wysokość] po obu stronach rury            // rura leżąca na klifie; z jej końca leci wodospad
export const KLIF_SKALY = [[-11.2, -14.2, -10.1, -12.6, 1.05], [-11.0, -6.9, -10.1, -5.3, 1.05]], KLIF_SKRZYNIA = [-15.9, -7.2, -14.2, -5.5, 1.9];   // na klifie: wysokość ponad TOP
// ---------------- wielka rura przed spawnem ----------------
export const RURA = { x0: -3.1, x1: 2.9, z0: -19.5, z1: -16.7, h: 2.75, wejscie: [-1.0, 0.8] };           // otwarte końce i wyrwa od strony spawnu
// ---------------- osłony na łące ----------------
export const KOLANO = [[11.9, -6.65, 13.95, -5.15, 1.5], [13.95, -6.75, 15.65, -5.05, 2.4]];                 // urwane kolano rury: leżący odcinek i komin
export const SKALY = [[13.3, -17.9, 15.7, -15.6, 1.95], [-6.9, -14.4, -4.7, -12.7, 1.2], [12.7, -11.0, 14.6, -9.4, 1.15]];
export const PNIE = [[-7.4, -18.6, 'k'], [10.9, -20.8, 'l'], [-7.6, -5.9, 'l'], [11.2, -9.6, 'k']];       // rośliny z grubym pniem: k = krążki, l = kostkowe liście
export const PIEN = 0.2;
// strumienie (tylko wygląd, brodzi się po kostki): [pół szerokości, punkty…]
export const STRUMIENIE = [
  [0.85, [-9.0, -9.75], [-7.4, -9.3], [-5.2, -8.2], [-2.7, -10.2], [0.6, -10.9], [3.6, -9.4], [6.2, -11.9], [9.4, -13.4], [12.6, -12.8], [16.2, -13.4]],
  [0.5, [0, -0.55], [-0.2, -3.2], [-1.4, -5.6], [-3.4, -7.4], [-4.8, -8.5]],
];
export const UJSCIE = [16, -13.4];                                             // tu strumień wpada do rury i spada do morza

const C = [], CLIPS = [], r3 = (v) => Math.round(v * 1000) / 1000;
const push = (L, x0, y0, z0, x1, y1, z1) => { if (x1 - x0 > 0.01 && y1 - y0 > 0.01 && z1 - z0 > 0.01) L.push([x0, y0, z0, x1, y1, z1].map(r3)); };
const box = (...b) => push(C, ...b);
const both = (x0, y0, z0, x1, y1, z1, L = C) => { push(L, x0, y0, z0, x1, y1, z1); push(L, -x1, y0, -z1, -x0, y1, -z0); };
// obła bryła (skała): ścięte narożniki i węższy czubek
const obly = (x0, y0, z0, x1, y1, z1, c = 0.3, czub = 0.22) => { const h = y1 - czub; both(x0 + c, y0, z0, x1 - c, h, z1); both(x0, y0, z0 + c, x1, h, z1 - c); if (czub) both(x0 + c * 0.8, h, z0 + c * 0.8, x1 - c * 0.8, y1, z1 - c * 0.8); };
// przechylony sześcian: poziome plastry przesunięte tak jak bryła na rysunku (kąt w radianach, oś Z), blokada nie pozwala się po nich wspinać
export const KAT = 0.17;

// ---------------- ruina ----------------
{
  const R = RUINA, [ox, oz] = R.otwor; for (const [x0, z0, x1, z1] of R.filary) both(x0, 0, z0, x1, STROP, z1);
  both(-R.x, STROP, -R.z, R.x, TOP, -oz); both(ox, STROP, -oz, R.x, TOP, oz);  // dach dookoła otworu
  const [q, h] = R.zrodlo; for (const [a, b] of [[q, q * 0.42], [q * 0.74, q * 0.74], [q * 0.42, q]]) box(-a, 0, -b, a, h, b);   // okrągła: trzy bryły na krzyż, nie zahacza się o rogi
  const S = R.skos, n = 4; for (let i = 0; i < n; i++) { const a = (S.h * i) / n, b = (S.h * (i + 1)) / n, d = Math.tan(KAT) * ((a + b) / 2 - S.h / 2); both(S.x - S.b / 2 - d, TOP + a, S.z - S.d / 2, S.x + S.b / 2 - d, TOP + b, S.z + S.d / 2); }
  const G = R.gora; both(G.x - G.b / 2, G.y0, G.z - G.b / 2, G.x + G.b / 2, G.y1, G.z + G.b / 2);
  for (const [x0, z0, x1, z1, k] of R.niskie) both(x0, TOP, z0, x1, TOP + k, z1);
}
for (const [x0, z0, x1, z1, h] of [...KOSTKI, ...SKRZYNIE]) both(x0, 0, z0, x1, h, z1);
{ // obrócona kładka: cienkie pasy wzdłuż X, każdy tak szeroki jak deski w tym miejscu
  const K = KLADKA, s = Math.sin(K.kat), c = Math.cos(K.kat), a = K.szer / 2, b = K.dl / 2, zz = Math.abs(s) * a + c * b, n = 12;
  for (let i = 0; i < n; i++) { const z0 = -zz + (2 * zz * i) / n, z1 = z0 + (2 * zz) / n, z = (z0 + z1) / 2, U = [(z * s - a) / c, (z * s + a) / c], V = [(b - z * c) / s, (-b - z * c) / s].sort((p, q) => p - q); both(K.x + Math.max(U[0], V[0]), 0, K.z + z0, K.x + Math.min(U[1], V[1]), K.h, K.z + z1); }
}
{ const [x0, z0, x1, z1, h] = SKRZYNIE[0]; both(x0, h, z0, x1, 9, z1, CLIPS); }
// ---------------- klif ----------------
{
  const K = KLIF, G = GROTA, [fx0, fz0, fx1, fz1] = G.filar;
  both(K.x0, 0, K.z0, G.x0, TOP, K.z1); both(G.x0, 0, K.z0, K.x1, TOP, G.z0); both(G.x0, 0, G.z1, K.x1, TOP, K.z1); both(G.x0, G.h, G.z0, K.x1, TOP, G.z1); both(fx0, 0, fz0, fx1, G.h, fz1);
  const S = SCHODY; for (let k = 0; k < S.n; k++) both(S.x0, 0, S.z1 - (S.n - k) * S.run, S.x1, S.rise * (k + 1), S.z1 - (S.n - k - 1) * S.run);
  both(K.x0, TOP, RYNNA.z0, RYNNA.x1, TOP + RYNNA.h, RYNNA.z1);
  { const [a, b, g, h] = RYNNA.stopnie; both(a, TOP, RYNNA.z0 - g, b, TOP + h, RYNNA.z0); both(a, TOP, RYNNA.z1, b, TOP + h, RYNNA.z1 + g); }
  for (const [x0, z0, x1, z1, h] of KLIF_SKALY) obly(x0, TOP, z0, x1, TOP + h, z1, 0.22, 0.18);
  { const [x0, z0, x1, z1, h] = KLIF_SKRZYNIA; both(x0, TOP, z0, x1, TOP + h, z1); }
}
// ---------------- rura-most: podłoga, ściany i dach, w środku pęknięta ----------------
{
  const M = MOST, [a, b] = M.pek; both(M.x0, TOP - 0.25, M.z0, M.x1, TOP, M.z1);
  for (const [z0, z1] of [[M.z0, M.z0 + GR], [M.z1 - GR, M.z1]]) { both(M.x0, TOP, z0, a, TOP + M.h, z1); both(b, TOP, z0, M.x1, TOP + M.h, z1); both(a, TOP, z0, b, TOP + M.niski, z1); }
  both(M.x0, TOP + M.h, M.z0, a, TOP + M.h + GR, M.z1); both(b, TOP + M.h, M.z0, M.x1, TOP + M.h + GR, M.z1);
  both(M.x0 - 0.1, TOP + M.h, M.z0, a + 0.1, 9, M.z1, CLIPS); both(b - 0.1, TOP + M.h, M.z0, M.x1, 9, M.z1, CLIPS);                    // na dach rury się nie wchodzi
}
// ---------------- wielka rura ----------------
{
  const R = RURA, [a, b] = R.wejscie; both(R.x0, 0, R.z1 - GR, R.x1, R.h, R.z1); both(R.x0, 0, R.z0, a, R.h, R.z0 + GR); both(b, 0, R.z0, R.x1, R.h, R.z0 + GR); both(a, 2.3, R.z0, b, R.h, R.z0 + GR);
  both(R.x0, R.h - GR, R.z0 + GR, R.x1, R.h, R.z1 - GR); both(R.x0, R.h, R.z0, R.x1, 9, R.z1, CLIPS);
}
// ---------------- osłony ----------------
for (const [x0, z0, x1, z1, h] of KOLANO) both(x0, 0, z0, x1, h, z1);
for (const [x0, z0, x1, z1, h] of SKALY) obly(x0, 0, z0, x1, h, z1, Math.min(0.36, (x1 - x0) * 0.17), 0.22);
for (const [x, z] of PNIE) both(x - PIEN, 0, z - PIEN, x + PIEN, 3.4, z + PIEN);

// ---------------- granice: brzeg wyspy ----------------
box(HX, 0, -HZ - 0.5, HX + 0.5, 9, HZ + 0.5); box(-HX - 0.5, 0, -HZ - 0.5, -HX, 9, HZ + 0.5);
box(-HX - 0.5, 0, HZ, HX + 0.5, 9, HZ + 0.5); box(-HX - 0.5, 0, -HZ - 0.5, HX + 0.5, 9, -HZ);

C.sort((a, b) => a[4] - b[4]);                                                // od najniższej do najwyższej (jak w pozostałych mapach)

export const MAP = {
  name: 'Wyspa',
  spawns: [{ name: 'Spawn_A', x: 0, y: 0, z: -24, yaw: Math.PI }, { name: 'Spawn_B', x: 0, y: 0, z: 24, yaw: 0 }],
  colliders: C,
  clips: CLIPS,
  ladders: [],
};

// wygląd (three.js) wczytuje się dopiero w przeglądarce – serwer meczów potrzebuje tylko danych powyżej
export async function build() { const { buildWyspa } = await import('./wyspa-scena.js'); return buildWyspa(); }
