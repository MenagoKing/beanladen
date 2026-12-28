// Mapa LODOSPAD (1v1, nazwa w kodzie: „Lodospad”): leśna dolina o różowym zmierzchu, przecięta zamarzniętą rzeką.
// Rzeka leży metr niżej niż brzegi i skręca w literę S, więc biegnie się nią jak rowem: brzeg osłania, a z góry widać tylko głowę.
// Środek to most z bali (górą wóz z drewnem, dołem przejście po lodzie dookoła filara). Każdy gracz ma po lewej chatę z pomostem nad
// rzeką, a po prawej śnieżną górę z lodową jaskinią (trzy wejścia i dziura w stropie). Pomost i szczyt góry są na tej samej wysokości.
// Ten plik ma TYLKO dane rozgrywki (spawny, kolizje AABB, układ) – czyta go też serwer meczów (Node, bez three.js).
// Wygląd buduje zrodla/lodospad-scena.js z tych samych liczb, więc kolizje i grafika zawsze się zgadzają.
// Mapa jest obrócona, nie odbita: strona B to strona A obrócona o 180° wokół środka ((x, z) → (−x, −z)), jak w „Porcie” i „Kanionie”.

export const HX = 16, HZ = 27;                 // pół szerokości (X) i pół długości (Z) pola gry; lód na wysokości 0
export const SLONCE = [29, 18, 0];             // niskie słońce nad jeziorem, z boku dla obu stron (światło: themeLodospad)
export const LAND = 1.0;                        // brzegi: niżej niż wysokość skoku, więc z lodu da się wskoczyć wszędzie
export const GORA_Y = 3.4;                      // szczyt śnieżnej góry i pomost chaty: ta sama wysokość, równy pojedynek przez rzekę
export const MOST_Y = 2.4;

// ---------------- brzeg strony A ----------------
// trzy odcinki brzegu: przy górze, przy moście i przy chacie (z krawędzi lądu; dalej jest lód)
export const BRZEG = { gora: -6.1, most: -3.2, chata: -0.5, xg: -4.6, xc: 5.8 };
// zejścia na lód: wachlarz śniegu w narożniku brzegu (x, z – narożnik, sx – kierunek w stronę lodu wzdłuż X); w kolizjach stopnie po 12,5 cm
export const PLAZE = [{ x: BRZEG.xc, z: BRZEG.most, sx: -1, r: 2.2 }, { x: BRZEG.xg, z: BRZEG.gora, sx: -1, r: 2.2 }];
export const ZJAZD = { x0: 13.3, x1: 15.4, z0: -2.3, z1: BRZEG.chata, n: 8 };                 // rampa przy końcu rzeki, wcięta w brzeg

// ---------------- most ----------------
export const MOST = { x: 2.2, z: 3.2, spod: 2.1, por: 0.18, porH: 0.95, przerwa: [0.7, 1.9] };       // x, z: połowy wymiarów; przerwa w poręczy x > 0 (druga = obrót)
export const WJAZD = { z0: -5.4, z1: -3.2, n: 5 };                             // stopnie z brzegu na most (po 0,28 m)
export const FILAR = 0.8;                                                      // pół boku filara z bali pod środkiem mostu
export const WOZ = { w: 1.5, d: 2.3, h: 1.25 };                                // wóz z drewnem na środku mostu

// ---------------- śnieżna góra z lodową jaskinią (prawa ręka strony A) ----------------
export const GORA = { x0: -16, x1: -5.4, z0: -15.5, z1: BRZEG.gora };
export const JASKINIA = { x0: -14.6, x1: -7.6, z0: -12.5, z1: -8.3, suf: 2.95 };
export const WEJ_BAZA = { x0: -14.6, x1: -12.4, z0: -15.5, z1: -12.5, run: 0.6 };              // od strony bazy: trzy stopnie w dół na lód
export const WEJ_PLAC = { x0: -7.6, x1: -5.4, z0: -12.3, z1: -10.4, run: 0.55 };               // od strony placu
export const WEJ_RZEKA = { x0: -10, x1: -7.8, z0: -8.3, z1: -6.1, h: 2.3 };                    // na lód rzeki
export const DZIURA = { x0: -12.9, x1: -11.3, z0: -11.1, z1: -9.5 };                          // dziura w stropie: światło i zeskok do środka
export const KRYSZTAL = [-10.6, -11.2, -9.3, -9.9, 1.35];                                     // lodowe kryształy na środku jaskini: x0, z0, x1, z1, wysokość
export const PODEJSCIE = { x0: -10.5, x1: -6.5, z0: -17.3, z1: -15.5, n: 8, xp: -12 };         // stopnie w śniegu wzdłuż góry (rosną ku −x), dalej półka do xp
export const GLAZY_G = [[-5.4, -8.1, -3.9, -6.6, 1.85], [-5.4, -9.7, -4.1, -8.1, 2.65]];       // głazy od strony mostu: skoki po 0,8 m na szczyt
export const SZCZYT = [                         // osłony na szczycie: x0, z0, x1, z1, wysokość nad szczytem
  [-13.8, -7.3, -11.5, -6.35, 1.0], [-8.3, -7.5, -6.4, -6.5, 0.9], [-9.7, -13.6, -7.7, -12.5, 1.1],
];

export const SKARPA = [[-14.9, -11.5, 2.1], [-11.5, -8.4, 1.5], [-8.4, -6.3, 2.4]];             // skały na stromym końcu góry (x −16…SKARPA_X): od z, do z, wysokość nad szczytem
export const SKARPA_X = -14.75;

// ---------------- chata z pomostem (lewa ręka strony A) ----------------
export const CHATA = { x0: 7.2, x1: 14.8, z0: -12.4, z1: -6.2, t: 0.3, suf: 3.2, okap: 5.3, kalenica: 7.6 };
// otwory w ścianach: ściana, od, do (wzdłuż ściany), dół i góra nad podłogą
export const OTWORY = [
  ['z0', 12.1, 13.6, 0, 2.0], ['z0', 8.5, 10.1, 0.95, 1.8],                    // od bazy: drzwi i okno
  ['x0', -9.7, -8.2, 0, 2.0],                                                  // od placu: drzwi
  ['z1', 8.4, 9.9, 0, 2.0], ['z1', 11.2, 13.4, 0.95, 1.8],                     // na rzekę: drzwi i szerokie okno
];
export const POMOST = { x0: 5.0, x1: 14.8, z0: -10.4, z1: -3.4, gr: 0.22, por: 0.16, porH: 0.95 };     // taras w kształcie L: wzdłuż chaty i od rzeki
export const SCHODY = { x0: 5.0, x1: 7.2, z0: -14.4, z1: -10.4, n: 8 };        // drewniane schody na pomost od strony bazy
// pełne poręcze pomostu: x0, z0, x1, z1 (przerwy: nad skrzyniami i od placu)
export const PORECZE = [
  [5.0, -3.56, 8.6, -3.4], [9.8, -3.56, 11.3, -3.4], [12.6, -3.56, 14.8, -3.4],
  [5.0, -10.4, 5.16, -7.6], [5.0, -6.3, 5.16, -3.56], [14.64, -6.2, 14.8, -3.56],
];
export const SLUPY = [[5.12, -3.52], [5.12, -6.9], [5.12, -10.2], [8.7, -3.52], [14.66, -3.52]];     // słupy pod pomostem (0,24 × 0,24)
export const SKRZYNKI = [[9.9, -3.4, 11.2, -2.1, 0.8], [11.2, -3.4, 12.6, -2.1, 1.6]];          // skrzynie przed gankiem: druga droga na pomost (skoki po 0,8 m)
export const WNETRZE = [                        // stół, kominek i komoda: x0, z0, x1, z1, wysokość
  [10.0, -10.0, 11.9, -8.9, 0.85], [13.7, -10.1, 14.5, -8.3, 2.2], [7.5, -12.1, 8.2, -10.6, 1.1],
];
export const KOMIN = { x0: 13.75, x1: 14.65, z0: -9.75, z1: -8.65, y: 8.5 };        // komin nad kominkiem (dym: themeLodospad)
export const ZASPA = [14.8, -12.4, 16, -6.2, 3.0];                             // zaspa między chatą a skałą (bez przejścia)

// ---------------- zasłona przed spawnem i osłony strony A (y od brzegu) ----------------
export const STOS = { x: 3.6, z: -19.3, r: 0.46 };                             // sterta wielkich bali: 3 + 2 + 1 (x: połowa długości)
export const STODOLA = { x0: -16, x1: -11.2, z0: -25.6, z1: -21.4, h: 3.0, kal: 5.4 };
export const GLAZY = [                          // ośnieżone głazy: x0, z0, x1, z1, wysokość
  [-9.4, -20.7, -7.5, -19.2, 1.35], [6.6, -22.6, 8.6, -21.0, 1.5], [13.7, -17.6, 15.9, -15.9, 1.7], [-3.7, -15.6, -2.2, -14.2, 1.15],
];
export const LODY = [                           // na lodzie: głaz i dwie spiętrzone kry (y od 0): x0, z0, x1, z1, wysokość, rodzaj
  [9.3, 2.1, 11.1, 3.8, 1.6, 'glaz'], [13.0, 3.7, 14.7, 4.7, 1.15, 'kra'], [5.4, 2.6, 6.9, 3.5, 1.1, 'kra'],
];
// t: typ, x/z: środek, w/d: wymiary X/Z, h: wysokość nad brzegiem
export const PROPS = [
  { t: 'bale', x: -1.9, z: -9.3, w: 2.9, d: 1.3, h: 1.5 },                     // ułożone bale przy wjeździe na most
  { t: 'woz', x: 2.6, z: -13.3, w: 1.5, d: 2.5, h: 1.25 },
  { t: 'balwan', x: 3.85, z: -8.0, w: 0.95, d: 0.95, h: 1.65 },
  { t: 'sanie', x: 10.7, z: -15.6, w: 2.2, d: 1.1, h: 1.0 },
  { t: 'drewno', x: 7.0, z: -1.6, w: 2.0, d: 0.7, h: 1.15 },                   // drewno na opał nad brzegiem
  { t: 'pien', x: -6.9, z: -23.3, w: 0.9, d: 0.9, h: 0.6 },
  { t: 'pien', x: -1.3, z: -12.4, w: 0.8, d: 0.8, h: 0.55 },
  { t: 'pien', x: 5.6, z: -18.9, w: 0.85, d: 0.85, h: 0.6 },
  { t: 'beczki', x: 8.2, z: -5.7, w: 1.5, d: 0.8, h: 1.05 },
];
// świerki na polu gry: x, z (pień 0,5 m; gałęzie zaczynają się nad głową)
export const SWIERKI = [[-4.9, -18.2], [9.4, -18.9], [-10.2, -23.6], [4.6, -24.6]];
export const PLOTY = [[3.4, -16.5, 7.4, 'x'], [-7.4, -17.9, -20.6, 'z']];       // ażurowe płoty: kule lecą między żerdziami: [x, z, koniec, oś]

const r3 = (v) => (Math.sign(v) * Math.round(Math.abs(v) * 1000)) / 1000 || 0;   // zaokrąglenie takie samo po obu stronach zera (mapa zostaje symetryczna)
const C = [], CLIPS = [];
const push = (L, x0, y0, z0, x1, y1, z1) => { L.push([r3(x0), r3(y0), r3(z0), r3(x1), r3(y1), r3(z1)]); };
const box = (...a) => push(C, ...a);
// bryła strony A i jej obrót o 180° na stronę B
const both = (x0, y0, z0, x1, y1, z1, L = C) => { push(L, x0, y0, z0, x1, y1, z1); push(L, -x1, y0, -z1, -x0, y1, -z0); };
const Y = LAND, T = GORA_Y;

// ---------------- brzegi ----------------
both(-HX, 0, -HZ, BRZEG.xg, Y, GORA.z0); both(GORA.x1, 0, GORA.z0, BRZEG.xg, Y, BRZEG.gora);
both(BRZEG.xg, 0, -HZ, BRZEG.xc, Y, BRZEG.most);
both(BRZEG.xc, 0, -HZ, ZJAZD.x0, Y, BRZEG.chata); both(ZJAZD.x1, 0, -HZ, HX, Y, BRZEG.chata); both(ZJAZD.x0, 0, -HZ, ZJAZD.x1, Y, ZJAZD.z0);
for (const p of PLAZE) for (let k = 1; k < 8; k++) { const q = p.r * (1 - (k - 0.5) / 8); both(p.x - q, 0, p.z, p.x, (Y * k) / 8, p.z + q); }
for (let k = 0; k < ZJAZD.n - 1; k++) { const d = (ZJAZD.z1 - ZJAZD.z0) / (ZJAZD.n - 1); both(ZJAZD.x0, 0, ZJAZD.z0 + d * k, ZJAZD.x1, Y * (1 - (k + 1) / ZJAZD.n), ZJAZD.z0 + d * (k + 1)); }

// ---------------- most ----------------
box(-MOST.x, MOST.spod, -MOST.z, MOST.x, MOST_Y, MOST.z); box(-FILAR, 0, -FILAR, FILAR, MOST.spod, FILAR);
for (let k = 0; k < WJAZD.n; k++) { const d = (WJAZD.z1 - WJAZD.z0) / WJAZD.n; both(-MOST.x, Y, WJAZD.z0 + d * k, MOST.x, Y + ((MOST_Y - Y) * (k + 1)) / WJAZD.n, WJAZD.z0 + d * (k + 1)); }
{ const a = MOST.x - MOST.por, [p, q] = MOST.przerwa, h = MOST_Y + MOST.porH; both(a, MOST_Y, -MOST.z, MOST.x, h, p); both(a, MOST_Y, q, MOST.x, h, MOST.z); }
for (const s of [1, -1]) both(s * (MOST.x - 0.3) - 0.18, 0, -2.18, s * (MOST.x - 0.3) + 0.18, MOST.spod, -1.82);          // pale mostu
box(-WOZ.w / 2, MOST_Y, -WOZ.d / 2, WOZ.w / 2, MOST_Y + WOZ.h, WOZ.d / 2);

// ---------------- góra z jaskinią ----------------
{
  const G = GORA, J = JASKINIA, A = WEJ_BAZA, P = WEJ_PLAC, R = WEJ_RZEKA, D = DZIURA;
  both(G.x0, 0, G.z0, J.x0, T, G.z1); both(A.x1, 0, G.z0, G.x1, T, J.z0);                        // ściany: skrajna i od bazy
  both(J.x1, 0, J.z0, G.x1, T, P.z0); both(J.x1, 0, P.z1, G.x1, T, J.z1);                        // od placu, po obu stronach wejścia
  both(J.x0, 0, J.z1, R.x0, T, G.z1); both(R.x1, 0, J.z1, G.x1, T, G.z1);                        // od rzeki
  both(R.x0, R.h, R.z0, R.x1, T, R.z1); both(P.x0, J.suf, P.z0, P.x1, T, P.z1); both(A.x0, J.suf, A.z0, A.x1, T, A.z1);   // stropy przejść
  both(J.x0, J.suf, J.z0, J.x1, T, D.z0); both(J.x0, J.suf, D.z1, J.x1, T, J.z1); both(J.x0, J.suf, D.z0, D.x0, T, D.z1); both(D.x1, J.suf, D.z0, J.x1, T, D.z1);   // strop z dziurą
  for (let k = 0; k < 3; k++) { both(A.x0, 0, A.z0 + A.run * k, A.x1, Y * (0.75 - k * 0.25), A.z0 + A.run * (k + 1)); both(P.x1 - P.run * (k + 1), 0, P.z0, P.x1 - P.run * k, Y * (0.75 - k * 0.25), P.z1); }
  { const [x0, z0, x1, z1, h] = KRYSZTAL; both(x0, 0, z0, x1, h, z1); }
  const Q = PODEJSCIE, d = (Q.x1 - Q.x0) / Q.n; for (let k = 0; k < Q.n; k++) both(Q.x1 - d * (k + 1), Y, Q.z0, Q.x1 - d * k, Y + ((T - Y) * (k + 1)) / Q.n, Q.z1); both(Q.xp, Y, Q.z0, Q.x0, T, Q.z1);
  for (const [x0, z0, x1, z1, y1] of GLAZY_G) both(x0, z1 > G.z1 ? 0 : Y, z0, x1, y1, z1);
  for (const [x0, z0, x1, z1, h] of SZCZYT) both(x0, T, z0, x1, T + h, z1);
  for (const [z0, z1, h] of SKARPA) both(G.x0, T, z0, SKARPA_X, T + h, z1);
}

// ---------------- chata: ściany z otworami, piętro, dach, pomost ----------------
{
  const H = CHATA, sciana = (k, a, b) => {                                     // ściana od a do b z otworami: filary, nadproża i parapety
    const O = OTWORY.filter((o) => o[0] === k).sort((p, q) => p[1] - q[1]), w = k[0] === 'z', at = H[k], n0 = k[1] === '0' ? at : at - H.t, B = (u0, u1, y0, y1) => { if (u1 - u0 > 0.01 && y1 - y0 > 0.01) { if (w) both(u0, y0, n0, u1, y1, n0 + H.t); else both(n0, y0, u0, n0 + H.t, y1, u1); } };
    let u = a; for (const [, p, q, y0, y1] of O) { B(u, p, Y, H.suf); B(p, q, Y, Y + y0); B(p, q, Y + y1, H.suf); u = q; } B(u, b, Y, H.suf);
  };
  sciana('z0', H.x0, H.x1); sciana('z1', H.x0, H.x1); sciana('x0', H.z0 + H.t, H.z1 - H.t); sciana('x1', H.z0 + H.t, H.z1 - H.t);
  both(H.x0, H.suf, H.z0, H.x1, H.okap, H.z1);                                 // piętro (zamknięte)
  const zc = (H.z0 + H.z1) / 2, hz = (H.z1 - H.z0) / 2; for (let k = 0; k < 4; k++) { const q = hz * (1 - (k + 0.5) / 4), dy = (H.kalenica - H.okap) / 4; both(H.x0, H.okap + dy * k, r3(zc - q), H.x1, H.okap + dy * (k + 1), r3(zc + q)); }
  const P = POMOST; both(P.x0, T - P.gr, P.z0, H.x0, T, P.z1); both(H.x0, T - P.gr, H.z1, P.x1, T, P.z1);
  const S = SCHODY, d = (S.z1 - S.z0) / S.n; for (let k = 0; k < S.n; k++) both(S.x0, Y, S.z0 + d * k, S.x1, Y + ((T - Y) * (k + 1)) / S.n, S.z0 + d * (k + 1));
  for (const [x0, z0, x1, z1] of PORECZE) both(x0, T, z0, x1, T + P.porH, z1);
  for (const [x, z] of SLUPY) both(x - 0.12, Y, z - 0.12, x + 0.12, T - P.gr, z + 0.12);
  for (const L of [SKRZYNKI, WNETRZE]) for (const [x0, z0, x1, z1, h] of L) both(x0, Y, z0, x1, Y + h, z1);
  { const [x0, z0, x1, z1, h] = ZASPA; both(x0, Y, z0, x1, Y + h, z1); both(x0, Y + h, z0, x1, 9, z1, CLIPS); }
}

// ---------------- osłony ----------------
{ const { x, z, r } = STOS, h = r * Math.sqrt(3); for (let k = 0; k < 3; k++) both(-x, Y + (k ? r * 2 + h * (k - 1) : 0), z - r * (3 - k), x, Y + r * 2 + h * k, z + r * (3 - k)); both(-x, Y + r * 2 + h * 2, z - r * 3, x, 9, z + r * 3, CLIPS); }
both(STODOLA.x0, Y, STODOLA.z0, STODOLA.x1, Y + STODOLA.h, STODOLA.z1);
{ const S = STODOLA, zc = (S.z0 + S.z1) / 2, hz = (S.z1 - S.z0) / 2, dy = (S.kal - S.h) / 3; for (let k = 0; k < 3; k++) { const q = hz * (1 - (k + 0.5) / 3); both(S.x0, Y + S.h + dy * k, r3(zc - q), S.x1, Y + S.h + dy * (k + 1), r3(zc + q)); } }
for (const [x0, z0, x1, z1, h] of GLAZY) both(x0, Y, z0, x1, Y + h, z1);
for (const [x0, z0, x1, z1, h] of LODY) both(x0, 0, z0, x1, h, z1);
for (const p of PROPS) for (const [q, y0, y1] of p.t === 'balwan' ? [[1, 0, 0.8], [0.8, 0.8, 1.2], [0.56, 1.2, p.h]] : [[1, 0, p.h]]) both(p.x - (p.w * q) / 2, Y + y0, p.z - (p.d * q) / 2, p.x + (p.w * q) / 2, Y + y1, p.z + (p.d * q) / 2);   // bałwan: trzy coraz węższe bryły
for (const [x, z] of SWIERKI) both(x - 0.25, Y, z - 0.25, x + 0.25, 8, z + 0.25);
export const ZERDZIE = [[0.36, 0.52], [0.74, 0.9]], SLUPEK = 0.16;
for (const [x, z, k, os] of PLOTY) {
  const w = os === 'x', a = Math.min(w ? x : z, k), b = Math.max(w ? x : z, k), n = Math.round((b - a) / 1.35), g = SLUPEK / 2; for (const [y0, y1] of ZERDZIE) { if (w) both(a, Y + y0, z - 0.05, b, Y + y1, z + 0.05); else both(x - 0.05, Y + y0, a, x + 0.05, Y + y1, b); }
  for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; if (w) both(u - g, Y, z - g, u + g, Y + 1.05, z + g); else both(x - g, Y, u - g, x + g, Y + 1.05, u + g); }
}

// ---------------- granice: ośnieżone skały, lodospad i kry jeziora ----------------
box(HX, 0, -HZ - 0.5, HX + 0.5, 9, HZ + 0.5); box(-HX - 0.5, 0, -HZ - 0.5, -HX, 9, HZ + 0.5);
box(-HX - 0.5, 0, HZ, HX + 0.5, 9, HZ + 0.5); box(-HX - 0.5, 0, -HZ - 0.5, HX + 0.5, 9, -HZ);

C.sort((a, b) => a[4] - b[4]);                                                // od najniższej do najwyższej (jak w pozostałych mapach)

// clipy (blokują tylko ruch): nikt nie wchodzi wyżej niż pomost i szczyt
both(GORA.x0, T, GORA.z0, JASKINIA.x0, 9, GORA.z1, CLIPS);                     // stromy koniec góry pod skałą
for (const [x0, z0, x1, z1, h] of SZCZYT) both(x0, T + h, z0, x1, 9, z1, CLIPS);
both(CHATA.x0, CHATA.okap, CHATA.z0, CHATA.x1, 9, CHATA.z1, CLIPS); both(STODOLA.x0, Y + STODOLA.h, STODOLA.z0, STODOLA.x1, 9, STODOLA.z1, CLIPS);
for (const [x0, z0, x1, z1, h] of GLAZY) both(x0, Y + h, z0, x1, 9, z1, CLIPS);

export const MAP = {
  name: 'Lodospad',
  spawns: [{ name: 'Spawn_A', x: 0, y: LAND, z: -24, yaw: Math.PI }, { name: 'Spawn_B', x: 0, y: LAND, z: 24, yaw: 0 }],
  colliders: C,
  clips: CLIPS,
  ladders: [],
};

// wygląd (three.js) wczytuje się dopiero w przeglądarce – serwer meczów potrzebuje tylko danych powyżej
export async function build() {
  const { buildLodospad } = await import('./lodospad-scena.js');
  return buildLodospad();
}
