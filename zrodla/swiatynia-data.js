// Mapa ŚWIĄTYNIA (1v1, nazwa w kodzie: „Swiatynia”): zatopiona świątynia w wielkiej, błękitnej jaskini.
// Dno to płytka woda (brodzi się), a z niej wyrastają kamienie. Środek: ośmiokątny ołtarz z okrągłą bramą, do którego każdy gracz
// ma własną groblę ze słupami ognia. Każdy gracz ma po prawej wieżę (dołem arkady, górą taras pod baldachimem), a po lewej skałę
// z kryształową grotą i kręconymi schodami. Wieżę z cudzą skałą łączy wysoki most: w środku jest zerwany, więc trzeba przeskoczyć
// albo przejść po desce. Na górę prowadzą też drabina na wieżę i przewrócona kolumna oparta o skałę.
// Ten plik ma TYLKO dane rozgrywki (spawny, kolizje AABB, drabiny, układ) – czyta go też serwer meczów (Node, bez three.js).
// Wygląd buduje zrodla/swiatynia-scena.js z tych samych liczb, więc kolizje i grafika zawsze się zgadzają.
// Mapa jest obrócona, nie odbita: strona B to strona A obrócona o 180° wokół środka ((x, z) → (−x, −z)), jak w „Porcie” i „Kanionie”.

export const HX = 16, HZ = 27;                 // pół szerokości (X) i pół długości (Z) pola gry; woda na wysokości 0
export const SLONCE = [-17, 25, 0];            // snop światła przez szczelinę w stropie, z boku dla obu stron (światło: themeSwiatynia)
export const PLAC = 0.9;                        // plac startowy i grobla: niżej niż skok, więc z wody da się wskoczyć wszędzie
export const OLT = 1.3;                         // ołtarz na środku
export const TOP = 3.3;                         // wieża, skała i most: jedna wysokość
export const BRZEG = -14.2;                     // krawędź placu, wieży i skały

// ---------------- środek: ołtarz z okrągłą bramą ----------------
export const OLTARZ = { x: 5.2, z: 4.6, sc: 1.6, schody: { x1: 6.4, z: 1.3, n: 3 } };             // ośmiokąt; sc: ścięcie narożnika
export const BRAMA = { d: 0.45, R: 2.7, r: 1.6, y: 1.0, n: 10 };               // pierścień: połowa grubości, promienie, wysokość środka nad ołtarzem, plastry kolizji
export const OBELISK = [[-3.75, -2.45, 0.9, 2.7]];                             // na ołtarzu: x, z, bok, wysokość
export const LAWA = [[2.5, -3.6, 4.1, -3.1, 0.95]];                            // niski murek na ołtarzu: x0, z0, x1, z1, wysokość
// ---------------- grobla ----------------
export const GROBLA = { x: 1.9, z1: -5.1, prog: 1.1 };                         // prog: stopień na ołtarz
export const SLUPY = [[-2.5, -12.3, 2.35], [2.5, -12.3, 2.35], [-2.5, -9.0, 2.35], [2.5, -9.0, 1.5], [-2.5, -5.7, 2.35], [2.5, -5.7, 2.35]], SLUP = 0.42;   // x, z, wysokość (od wody); połowa boku; niski = złamany
export const MURKI = [[-1.9, -11.5, -1.6, -9.9, 0.95], [1.6, -8.3, 1.9, -6.7, 0.95]];             // na grobli: x0, z0, x1, z1, wysokość
export const ZEJSCIA = [[-8.2, -5.8], [3.4, 5.8]], ZEJ = { n: 3, run: 0.4 };   // schodki z placu do wody: x0, x1

// ---------------- wieża (prawa ręka strony A) ----------------
export const WIEZA = { x0: -16, x1: -9.6, z0: BRZEG, z1: -5.4, mur: 0.7, suf: 2.85, luk: 2.3 };
export const W_DRZWI = [-12.8, -11.0];                                         // z placu, w środku trzy stopnie w dół
export const W_LUKI = [[-12.3, -10.4], [-8.2, -6.3]];                          // arkady do kanału (z)
export const W_BOK = [-13.4, -11.5];                                           // arkada pod most (x)
export const SARKOFAG = [-13.6, -10.7, -12.5, -8.4, 1.05];
export const FILARY = [[-9.95, -13.85], [-9.95, -5.75], [-15.65, -12.8], [-15.65, -5.75]], FIL = 0.35;    // filary baldachimu
export const DACH = { y0: 5.9, y1: 6.5 };
export const SCHODY = { x0: -16, x1: -13.6, z0: -19.0, n: 8, run: 0.6 };       // z placu na wieżę
export const PORECZE = [                       // murki: x0, z0, x1, z1, dół, góra
  [-13.6, -19.0, -13.3, -16.6, PLAC, 2.65], [-13.6, -16.6, -13.3, BRZEG, PLAC, 4.05],
  [-9.9, -12.9, -9.6, -10.3, TOP, 4.25], [-9.9, -8.5, -9.6, -6.9, TOP, 4.25],
  [-13.3, BRZEG, -10.7, -13.9, TOP, 4.25], [-12.0, -5.7, -10.8, -5.4, TOP, 4.25],
];
// ---------------- zerwany most: od wieży A do skały B ----------------
export const MOST = { x0: -14.2, x1: -12.0, y0: 2.8, urw: [-0.9, 1.5], filary: [[-2.7, -1.8], [2.6, 3.5]], deska: [-13.95, -1.1, -13.35, 1.7] };
export const M_MURKI = [[-14.2, -5.4, -13.92, -1.5], [-14.2, 2.2, -13.92, 5.4], [-12.28, -5.4, -12.0, -3.3], [-12.28, 3.9, -12.0, 5.4]];   // x0, z0, x1, z1

// ---------------- skała z grotą (lewa ręka strony A) ----------------
export const SKALA = { x0: 9.3, x1: 16, z0: BRZEG, z1: -5.4, suf: 2.85, luk: 2.3 };
export const GROTA = { x0: 10.0, x1: 14.7, z0: -12.9, z1: -7.0 };
export const G_DRZWI = [10.0, 11.7], G_KANAL = [-10.4, -8.5], G_BOK = [12.6, 14.3];               // wejścia: z placu (x), od kanału (z), spod mostu (x)
export const KRYSZTAL = [12.2, -10.6, 13.3, -9.4, 1.3];
export const KRETE = { x: 9.7, z: BRZEG, r0: 2.3, r1: 4.5, n: 8 };             // kręcone schody: ćwierć koła wokół (x, z)
export const GLAZY_T = [[9.5, -12.7, 10.8, -11.3, 1.1], [12.5, -10.0, 14.2, -8.7, 1.25], [9.5, -9.5, 10.7, -8.2, 1.0]];    // osłony na skale (wysokość nad TOP)
export const GRAN = [[14.85, -13.3, 16, -10.4, 5.6], [14.95, -10.4, 16, -7.1, 5.0], [14.3, -17.4, 16, BRZEG, 4.9]];         // skały przy ścianie jaskini: x0, z0, x1, z1, góra
export const KOLUMNA = { x0: 5.0, x1: 9.3, z: -6.8, r: 0.6, n: 8 };            // przewrócona kolumna oparta o skałę

// ---------------- osłony w wodzie: x0, z0, x1, z1, wysokość, rodzaj ----------------
export const WODNE = [
  [-14.0, -0.5, -12.2, 1.0, 1.0, 'gruz'],                                      // kawał mostu pod wyrwą
  [-10.0, -2.9, -8.6, -1.6, 2.4, 'stalagmit'], [5.0, -11.9, 6.5, -10.5, 1.4, 'glaz'],
  [-8.3, 2.1, -7.4, 3.0, 1.7, 'znak'], [7.4, -4.4, 8.3, -3.5, 1.6, 'znak'],
  [-7.2, -10.4, -5.2, -8.4, 1.8, 'glowa'],                                     // zatopiona kamienna głowa
];
// ---------------- plac startowy ----------------
export const TARCZA = [-3.2, -19.6, 3.2, -18.5, 3.5];                          // płyta ze spiralą: zasłania start
export const PLACOWE = [                       // x0, z0, x1, z1, wysokość nad placem, rodzaj
  [-0.45, -15.8, 0.45, -14.9, 1.1, 'misa'], [-8.1, -18.3, -6.9, -15.9, 1.0, 'sarkofag'], [5.1, -17.8, 6.1, -16.8, 1.3, 'pien'],
  [-10.6, -21.9, -7.2, -20.95, 0.95, 'lezaca'], [7.5, -21.3, 8.6, -20.2, 2.7, 'posag'], [-5.7, -15.7, -4.2, -14.95, 0.95, 'urny'],
  [12.6, -24.8, 16, -20.8, 3.0, 'kaplica'],
];
export const DRZEWA = [[-5.0, -22.6], [5.0, -23.4], [11.2, -20.2]], PIEN = 0.25;

const r3 = (v) => (Math.sign(v) * Math.round(Math.abs(v) * 1000)) / 1000 || 0;   // zaokrąglenie takie samo po obu stronach zera (mapa zostaje symetryczna)
const C = [], CLIPS = [];
const push = (L, x0, y0, z0, x1, y1, z1) => { L.push([r3(x0), r3(y0), r3(z0), r3(x1), r3(y1), r3(z1)]); };
const box = (...a) => push(C, ...a);
// bryła strony A i jej obrót o 180° na stronę B
const both = (x0, y0, z0, x1, y1, z1, L = C) => { push(L, x0, y0, z0, x1, y1, z1); push(L, -x1, y0, -z1, -x0, y1, -z0); };
const nad = (x0, z0, x1, z1, y) => both(x0, y, z0, x1, 9, z1, CLIPS);          // blokada ruchu nad bryłą: nikt na nią nie wejdzie

// ---------------- plac, zejścia, grobla ----------------
both(-HX, 0, -HZ, HX, PLAC, BRZEG);
const wDol = (x0, x1) => { for (let k = 0; k < ZEJ.n; k++) both(x0, 0, BRZEG + ZEJ.run * k, x1, PLAC * (1 - (k + 1) / (ZEJ.n + 1)), BRZEG + ZEJ.run * (k + 1)); };
for (const [a, b] of [...ZEJSCIA, W_DRZWI, G_DRZWI]) wDol(a, b);
both(-GROBLA.x, 0, BRZEG, GROBLA.x, PLAC, GROBLA.z1); both(-GROBLA.x, 0, GROBLA.z1, GROBLA.x, GROBLA.prog, -OLTARZ.z);
for (const [x, z, h] of SLUPY) { both(x - SLUP, 0, z - SLUP, x + SLUP, h, z + SLUP); nad(x - SLUP, z - SLUP, x + SLUP, z + SLUP, h); }
for (const [x0, z0, x1, z1, h] of MURKI) both(x0, PLAC, z0, x1, PLAC + h, z1);

// ---------------- ołtarz i brama ----------------
{
  const { x, z, sc, schody: S } = OLTARZ, B = BRAMA; for (const q of [0, 0.5, 1]) box(-x + sc * q, 0, -z + sc * (1 - q), x - sc * q, OLT, z - sc * (1 - q));
  for (let k = 0; k < S.n; k++) { const d = (S.x1 - x) / S.n; both(x + d * k, 0, -S.z, x + d * (k + 1), OLT * (1 - (k + 1) / (S.n + 1)), S.z); }
  const H = B.y + B.R, h = H / B.n; for (let k = 0; k < B.n; k++) {            // plastry pierścienia: po dwa słupki, u góry jeden
    const m = h * (k + 0.5) - B.y, o = Math.sqrt(B.R ** 2 - m * m), i = Math.abs(m) < B.r ? Math.sqrt(B.r ** 2 - m * m) : 0; if (i) both(i, OLT + h * k, -B.d, o, OLT + h * (k + 1), B.d); else box(-o, OLT + h * k, -B.d, o, OLT + h * (k + 1), B.d);
  }
  both(1.35, OLT + 1.0, -B.d, B.R, 9, B.d, CLIPS); push(CLIPS, -1.35, OLT + 2.4, -B.d, 1.35, 9, B.d);
  for (const [a, b, w, k] of OBELISK) both(a - w / 2, OLT, b - w / 2, a + w / 2, OLT + k, b + w / 2);
  for (const [x0, z0, x1, z1, k] of LAWA) both(x0, OLT, z0, x1, OLT + k, z1);
}
// ---------------- wieża ----------------
{
  const { x0, x1, z0, z1, mur: m, suf: s, luk } = WIEZA, [d0, d1] = W_DRZWI, [b0, b1] = W_BOK;
  both(x0, 0, z0, x0 + m, s, z1); both(x0 + m, 0, z0, d0, s, z0 + m); both(d1, 0, z0, x1, s, z0 + m);
  let z = z0 + m; for (const [a, b] of W_LUKI) { both(x1 - m, 0, z, x1, s, a); both(x1 - m, luk, a, x1, s, b); z = b; } both(x1 - m, 0, z, x1, s, z1);
  both(x0 + m, 0, z1 - m, b0, s, z1); both(b0, luk, z1 - m, b1, s, z1); both(b1, 0, z1 - m, x1 - m, s, z1);
  both(x0, s, z0, x1, TOP, z1);                                                // strop = taras
  { const [a, b, c, d, h] = SARKOFAG; both(a, 0, b, c, h, d); }
  for (const [x, w] of FILARY) both(x - FIL, TOP, w - FIL, x + FIL, DACH.y0, w + FIL); both(x0, DACH.y0, z0, x1, DACH.y1, z1);
  const S = SCHODY, k1 = (TOP - PLAC) / S.n; for (let k = 0; k < S.n; k++) both(S.x0, PLAC, S.z0 + S.run * k, S.x1, PLAC + k1 * (k + 1), S.z0 + S.run * (k + 1));
  for (const [a, b, c, d, y0, y1] of PORECZE) both(a, y0, b, c, y1, d);
}
// ---------------- most ----------------
{
  const M = MOST; both(M.x0, M.y0, WIEZA.z1, M.x1, TOP, M.urw[0]); both(M.x0, M.y0, M.urw[1], M.x1, TOP, -SKALA.z1);
  for (const [a, b] of M.filary) both(M.x0 + 0.4, 0, a, M.x1 - 0.4, M.y0, b);
  { const [a, b, c, d] = M.deska; both(a, TOP - 0.12, b, c, TOP, M.urw[0]); both(a, TOP - 0.12, M.urw[0], c, TOP, M.urw[1]); }
  for (const [a, b, c, d] of M_MURKI) both(a, TOP, b, c, TOP + 0.95, d);
}
// ---------------- skała z grotą ----------------
{
  const { x0, x1, z0, z1, suf: s, luk } = SKALA, G = GROTA, [d0, d1] = G_DRZWI, [k0, k1] = G_KANAL, [b0, b1] = G_BOK;
  both(G.x1, 0, z0, x1, s, z1); both(x0, 0, z0, d0, s, k0); both(d1, 0, z0, G.x1, s, G.z0);
  both(x0, luk, k0, G.x0, s, k1); both(x0, 0, k1, G.x0, s, z1); both(G.x0, 0, G.z1, b0, s, z1); both(b0, luk, G.z1, b1, s, z1); both(b1, 0, G.z1, G.x1, s, z1);
  both(x0, s, z0, x1, TOP, z1);
  { const [a, b, c, d, h] = KRYSZTAL; both(a, 0, b, c, h, d); }
  for (const [a, b, c, d, h] of GLAZY_T) { both(a, TOP, b, c, TOP + h, d); nad(a, b, c, d, TOP + h); }
  for (const [a, b, c, d, h] of GRAN) { both(a, b < BRZEG - 1 ? PLAC : TOP, b, c, h, d); nad(a, b, c, d, h); }
  // kręcone schody: każdy stopień to pasy wzdłuż X wpisane w wycinek pierścienia (od jego krawędzi aż do końca schodów)
  const K = KRETE, n = 8, d = K.r1 / n; for (let k = 0; k < K.n; k++) for (let i = 0; i < n; i++) {
    const m = d * (i + 0.5), a = ((90 - (90 * k) / K.n) * Math.PI) / 180, xo = Math.sqrt(K.r1 ** 2 - m * m), xi = m < K.r0 ? Math.sqrt(K.r0 ** 2 - m * m) : 0, xl = k ? m / Math.tan(a) : 0, l = Math.max(xi, xl); if (xo - l < 0.08) continue;
    both(K.x + l, PLAC, K.z - d * (i + 1), K.x + xo, PLAC + ((TOP - PLAC) * (k + 1)) / K.n, K.z - d * i);
  }
  const L = KOLUMNA, w = (L.x1 - L.x0) / L.n; for (let k = 0; k < L.n; k++) { const y = (TOP * (k + 1)) / L.n; both(L.x0 + w * k, Math.max(0, y - 1.3), L.z - L.r, L.x0 + w * (k + 1), y, L.z + L.r); }
}
// ---------------- osłony ----------------
for (const [x0, z0, x1, z1, h, t] of WODNE) { both(x0, 0, z0, x1, h, z1); if (t !== 'gruz' && t !== 'glaz') nad(x0, z0, x1, z1, h); }
{ const [x0, z0, x1, z1, h] = TARCZA; both(x0, PLAC, z0, x1, PLAC + h, z1); nad(x0, z0, x1, z1, PLAC + h); }
for (const [x0, z0, x1, z1, h, t] of PLACOWE) { both(x0, PLAC, z0, x1, PLAC + h, z1); if (t === 'posag' || t === 'kaplica' || t === 'misa') nad(x0, z0, x1, z1, PLAC + h); }
for (const [x, z] of DRZEWA) both(x - PIEN, PLAC, z - PIEN, x + PIEN, 6, z + PIEN);

// drabina na wieżę: na ścianie od strony kanału, między arkadami
// [x0, y0, z0, x1, y1, z1, nx, nz] – w tej bryle gracz się wspina; y1 trochę nad tarasem, żeby dało się na niego zejść
export const LADDERS = [[WIEZA.x1 + 0.05, 0, -9.65, WIEZA.x1 + 0.5, TOP + 0.35, -8.95, 1, 0], [-WIEZA.x1 - 0.5, 0, 8.95, -WIEZA.x1 - 0.05, TOP + 0.35, 9.65, -1, 0]];

// ---------------- granice: ściany jaskini ----------------
box(HX, 0, -HZ - 0.5, HX + 0.5, 9, HZ + 0.5); box(-HX - 0.5, 0, -HZ - 0.5, -HX, 9, HZ + 0.5);
box(-HX - 0.5, 0, HZ, HX + 0.5, 9, HZ + 0.5); box(-HX - 0.5, 0, -HZ - 0.5, HX + 0.5, 9, -HZ);

C.sort((a, b) => a[4] - b[4]);                                                // od najniższej do najwyższej (jak w pozostałych mapach)

export const MAP = {
  name: 'Swiatynia',
  spawns: [{ name: 'Spawn_A', x: 0, y: PLAC, z: -24, yaw: Math.PI }, { name: 'Spawn_B', x: 0, y: PLAC, z: 24, yaw: 0 }],
  colliders: C,
  clips: CLIPS,
  ladders: LADDERS,
};

// wygląd (three.js) wczytuje się dopiero w przeglądarce – serwer meczów potrzebuje tylko danych powyżej
export async function build() {
  const { buildSwiatynia } = await import('./swiatynia-scena.js');
  return buildSwiatynia();
}
