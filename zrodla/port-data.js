// Mapa PORT (1v1, nazwa w kodzie: „Port”): terminal kontenerowy nad turkusową zatoką o zachodzie słońca.
// Na środku most z kontenera nad dwoma barami w kontenerach (DOCK BURGER i HARBOR COFFEE): na górę prowadzą schody (każdy gracz ma
// swoje po lewej) i drabiny od boków, a pod mostem stoi stół z palet. Każda strona ma z prawej otwarte boisko do kosza na nabrzeżu,
// a z lewej ciasny labirynt z kontenerów z przejściem na wylot; na środku boków stoją ciężarówki.
// Ten plik ma TYLKO dane rozgrywki (spawny, kolizje AABB, drabiny, układ) – czyta go też serwer meczów (Node, bez three.js).
// Wygląd buduje zrodla/port-scena.js z tych samych liczb, więc kolizje i grafika zawsze się zgadzają.
// Mapa jest obrócona, nie odbita: strona B to strona A obrócona o 180° wokół środka ((x, z) → (−x, −z)). Obaj gracze mają więc
// dokładnie to samo po tej samej ręce: takie same narożniki, odległości i linie strzału (też w widoku zza ramienia).

export const HX = 16, HZ = 27;                 // pół szerokości (X) i pół długości (Z) pola gry; grunt na wysokości 0
export const CW = 2.6, CH = 2.6, CL = 6;       // kontener: szerokość, wysokość, długość
export const WALL = 0.14;                      // grubość ścian kontenerów, do których się wchodzi

// ---------------- kontenery strony A ----------------
// x0, z0, x1, z1: obrys; y: podstawa; n: ile sztuk w stosie; open: przechodni na wylot (wzdłuż Z)
export const CONT = [
  { id: 'tarcza', x0: -3, z0: -20.4, x1: 3, z1: -17.8, n: 2 },                 // zasłona przed spawnem
  { id: 'prawy', x0: -12.6, z0: -20.4, x1: -6.6, z1: -17.8, n: 1 },            // ściana placu od strony boiska
  { id: 'srodek', x0: 5.2, z0: -14.8, x1: 7.8, z1: -8.8, n: 1 },               // między środkiem a labiryntem
  { id: 'tunel', x0: 9.8, z0: -16.4, x1: 12.4, z1: -10.4, n: 2, open: true },  // tunel na wylot, na nim drugi kontener
];
// ---------------- środek: bary w kontenerach i most ----------------
// bar strony A (x > 0): wejście od końca +Z, drzwi na środek mapy przy końcu −Z i okienko z ladą; na dachu taras mostu
export const BAR = { x0: 4, x1: 6.6, z0: -3, z1: 3, h: CH, door: [-2.45, -1.15], doorTop: 2.15, win: [-0.5, 2.1], winY: [1.0, 2.1] };
export const BRIDGE = { x0: -4, x1: 4, z0: -1.3, z1: 1.3, y: CH, h: CH, floor: 0.12, win: [[-2.9, -1.0], [1.0, 2.9]], winY: [0.95, 1.95] };
// schody strony A na taras (stopnie po 0,43 m, bez skakania)
export const STAIRS = { x0: 4.9, x1: 6.6, z1: -3, n: 5, run: 0.56, rise: CH / 6 };
// ciężarówka strony A: na środku wschodniego boku, przód w stronę B
export const TRUCK = { x0: 10.2, x1: 12.6, z0: -3.1, z1: 3.1, h: 2.7, cab: 1.75, cabH: 2.3 };
// boisko strony A: malowana nawierzchnia (płaska), kosz stoi już za barierką
export const COURT = { x0: -15.6, x1: -6.2, z0: -16.6, z1: -6.4, hoopZ: -11.5 };

// ---------------- mniejsze osłony strony A ----------------
// t: typ, x/z: środek, w/d: wymiary X/Z, h: wysokość
export const PROPS = [
  // plac przy spawnie
  { t: 'crates', x: 7.6, z: -19.3, w: 2.2, d: 1.6, h: 1.0, top: [-0.45, 0, 1.1, 1.1, 1.0] },
  { t: 'barrels', x: -14.9, z: -19.4, w: 1.7, d: 0.85, h: 1.05 },
  // środek: stos skrzyń ze stopniem i worki na palecie
  { t: 'crates', x: -1.7, z: -10.6, w: 2.2, d: 1.7, h: 1.0, top: [0, 0, 2.2, 1.7, 1.0] },
  { t: 'crate', x: 0.0, z: -10.9, w: 1.1, d: 1.1, h: 1.0 },
  { t: 'sacks', x: 2.5, z: -6.9, w: 1.7, d: 1.3, h: 1.15 },
  // boisko
  { t: 'metal', x: -5.7, z: -13.4, w: 1.5, d: 1.5, h: 1.5, top: [0, 0, 1.2, 1.2, 0.9] },
  { t: 'sacks', x: -9.6, z: -12.2, w: 1.7, d: 1.3, h: 1.15 },
  { t: 'barrels', x: -13.4, z: -8.6, w: 1.7, d: 0.85, h: 1.05 },
  { t: 'barrier', x: -9.0, z: -6.0, w: 2.6, d: 0.55, h: 0.95 },
  // labirynt
  { t: 'metal', x: 15.1, z: -13.2, w: 1.5, d: 1.5, h: 1.5 },
  { t: 'crate', x: 8.8, z: -7.4, w: 1.1, d: 1.1, h: 1.0 },
  { t: 'barrels', x: 14.9, z: -6.6, w: 1.7, d: 0.85, h: 1.05 },
];
// taras: klimatyzator – osłona od strony B
export const AC = { x: 5.3, z: 2.35, w: 1.2, d: 0.9, h: 0.95 };
// stół z palet pod mostem i taborety (środek mapy, symetryczne względem obrotu)
export const TABLE = { w: 2.3, d: 1.2, h: 0.95 };
export const STOOLS = [[-1.62, 0.25, 0], [-0.55, -1.0, 1], [1.62, -0.25, 2], [0.55, 1.0, 1]];   // x, z, kolor

const r3 = (v) => Math.round(v * 1000) / 1000;
const C = [], CLIPS = [];
const push = (L, x0, y0, z0, x1, y1, z1) => { L.push([r3(x0), r3(y0), r3(z0), r3(x1), r3(y1), r3(z1)]); };
const box = (...a) => push(C, ...a);
// bryła strony A i jej obrót o 180° na stronę B
const both = (x0, y0, z0, x1, y1, z1, L = C) => { push(L, x0, y0, z0, x1, y1, z1); push(L, -x1, y0, -z1, -x0, y1, -z0); };

// ---------------- kontenery ----------------
for (const c of CONT) {
  if (c.open) {                                                               // ściany boczne, podłoga i dach; końce otwarte
    both(c.x0, 0, c.z0, c.x0 + WALL, CH, c.z1); both(c.x1 - WALL, 0, c.z0, c.x1, CH, c.z1);
    both(c.x0, 0, c.z0, c.x1, 0.1, c.z1);
    both(c.x0, CH - 0.14, c.z0, c.x1, CH * c.n, c.z1);
  } else both(c.x0, 0, c.z0, c.x1, CH * c.n, c.z1);
}
// ---------------- bary (strona A i obrót) ----------------
{
  const { x0, x1, z0, z1, h, door: [d0, d1], doorTop: DT, win: [w0, w1], winY: [y0, y1] } = BAR, t = WALL;
  both(x1 - t, 0, z0, x1, h, z1);                                             // ściana zewnętrzna
  both(x0, 0, z0, x1, h, z0 + t);                                             // koniec od schodów (zamknięty)
  both(x0, 0, z0 + t, x0 + t, h, d0); both(x0, DT, d0, x0 + t, h, d1);        // ściana od środka mapy: drzwi
  both(x0, 0, d1, x0 + t, h, w0);
  both(x0, 0, w0, x0 + t, y0, w1); both(x0, y1, w0, x0 + t, h, w1);           // okienko z ladą
  both(x0, 0, w1, x0 + t, h, z1);
  both(x0, 0, z0, x1, 0.1, z1);                                               // podłoga
  both(x0, h - 0.14, z0, x1, h, z1);                                          // dach = taras
  both(x1 - t - 0.6, 0.1, -1.0, x1 - t, 1.0, 1.4);                            // blat kuchenny pod ścianą
}
// ---------------- most ----------------
{
  const { x0, x1, z0, z1, y, h, floor: f, win, winY: [a, b] } = BRIDGE, t = WALL;
  box(x0, y - 0.14, z0, x1, y + f, z1);                                       // podłoga
  box(x0, y + h - 0.14, z0, x1, y + h, z1);                                   // dach
  for (const [za, zb] of [[z0, z0 + t], [z1 - t, z1]]) {                      // ściany z oknami na obie strony
    let x = x0;
    for (const [w0, w1] of win) { box(x, y + f, za, w0, y + h - 0.14, zb); box(w0, y + f, za, w1, y + a, zb); box(w0, y + b, za, w1, y + h - 0.14, zb); x = w1; }
    box(x, y + f, za, x1, y + h - 0.14, zb);
  }
}
// schody na taras
for (let k = 0; k < STAIRS.n; k++) both(STAIRS.x0, 0, STAIRS.z1 - (STAIRS.n - k) * STAIRS.run, STAIRS.x1, STAIRS.rise * (k + 1), STAIRS.z1 - (STAIRS.n - k - 1) * STAIRS.run);
both(AC.x - AC.w / 2, CH, AC.z - AC.d / 2, AC.x + AC.w / 2, CH + AC.h, AC.z + AC.d / 2);
// ciężarówka: skrzynia i kabina
both(TRUCK.x0, 0, TRUCK.z0, TRUCK.x1, TRUCK.h, TRUCK.z1 - TRUCK.cab);
both(TRUCK.x0 + 0.1, 0, TRUCK.z1 - TRUCK.cab, TRUCK.x1 - 0.1, TRUCK.cabH, TRUCK.z1);
// mniejsze osłony
for (const p of PROPS) {
  both(p.x - p.w / 2, 0, p.z - p.d / 2, p.x + p.w / 2, p.h, p.z + p.d / 2);
  if (p.top) { const [dx, dz, w, d, h] = p.top; both(p.x + dx - w / 2, p.h, p.z + dz - d / 2, p.x + dx + w / 2, p.h + h, p.z + dz + d / 2); }
}
box(-TABLE.w / 2, 0, -TABLE.d / 2, TABLE.w / 2, TABLE.h, TABLE.d / 2);
for (const [x, z] of STOOLS) box(x - 0.2, 0, z - 0.2, x + 0.2, 0.72, z + 0.2);

// drabiny na tarasy: na zewnętrznej ścianie barów
// [x0, y0, z0, x1, y1, z1, nx, nz] – w tej bryle gracz się wspina; y1 trochę nad tarasem, żeby dało się na niego zejść
export const LADDERS = [
  [BAR.x1 + 0.05, 0, 0.65, BAR.x1 + 0.5, CH + 0.35, 1.35, 1, 0],
  [-BAR.x1 - 0.5, 0, -1.35, -BAR.x1 - 0.05, CH + 0.35, -0.65, -1, 0],
];

// ---------------- granice: niewidzialne ściany na krawędzi placu ----------------
box(HX, 0, -HZ - 0.5, HX + 0.5, 9, HZ + 0.5); box(-HX - 0.5, 0, -HZ - 0.5, -HX, 9, HZ + 0.5);
box(-HX - 0.5, 0, HZ, HX + 0.5, 9, HZ + 0.5); box(-HX - 0.5, 0, -HZ - 0.5, HX + 0.5, 9, -HZ);

C.sort((a, b) => a[4] - b[4]);                                                // od najniższej do najwyższej (jak w pozostałych mapach)

// clipy (blokują tylko ruch): nad dachem mostu, kontenerów i ciężarówek, żeby nikt nie wszedł wyżej niż taras
push(CLIPS, BRIDGE.x0, CH * 2, BRIDGE.z0, BRIDGE.x1, 9, BRIDGE.z1);
for (const c of CONT) both(c.x0, CH * c.n, c.z0, c.x1, 9, c.z1, CLIPS);
both(TRUCK.x0, TRUCK.cabH, TRUCK.z0, TRUCK.x1, 9, TRUCK.z1, CLIPS);

export const MAP = {
  name: 'Port',
  spawns: [{ name: 'Spawn_A', x: 0, y: 0, z: -24, yaw: Math.PI }, { name: 'Spawn_B', x: 0, y: 0, z: 24, yaw: 0 }],
  colliders: C,
  clips: CLIPS,
  ladders: LADDERS,
};

// wygląd (three.js) wczytuje się dopiero w przeglądarce – serwer meczów potrzebuje tylko danych powyżej
export async function build() {
  const { buildPort } = await import('./port-scena.js');
  return buildPort();
}
