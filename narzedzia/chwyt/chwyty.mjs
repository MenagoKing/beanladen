// Opis chwytów: skąd zacząć szukanie i co dłoń ma zrobić. Układ i jednostki broni: początek = chwyt pistoletowy, lufa w -z, góra +y, prawa strona +x.
// F = kierunek palców, P = wnętrze dłoni, p = nadgarstek; styk = które strefy dłoni mają dotykać broni; cele = gdzie ma leżeć czubek (palec 4 = kciuk) albo opuszka członu.
// skala = wielkość dłoni względem broni: (skala modelu 0,9) / (skala broni w grze).
export const SK = { rifle: 0.9 / 0.75, pistol: 0.9 * 0.96 / 0.85 };   // pistolety w grze: skala 0,85 (z oczu) i 0,935 (zza pleców)
const r = SK.rifle, p = SK.pistol;
const prawaK = (o) => ({ skala: r, szpary: 1, F: [-0.12, -0.12, -1], P: [-1, 0, 0.05], p: [0.040, -0.018, 0.082], styk: { siodlo: 1.2, klab: 0.8, srodek: 1, poduszki: 0.6, maly: 0.5 }, wskOsobno: true, wsk0: [-0.05, -0.95, -0.5, 0], czlony: [[0, 0.1, 0.8]], strona: [{ palec: 4, n: [-1, 0, 0], d: 0.018, w: 6 }, { staw: 15, n: [-1, 0, 0], d: 0.012, w: 6 }], kciukDir: [0.55, 0.78, 0.25], ...o });
// bok, wprzod = największe zgięcie nadgarstka w bok i w przód/tył (rad) względem przedramienia zmierzonego w grze (przedramie)
const lewaK = (o) => ({ skala: r, szpary: 1, lewa: true, razem: true, przedramie: [0.65, 0.42, -0.63], nadg: 0.6, wObrot: 1.5, F: [0.58, -0.08, -0.81], P: [0.55, 0.83, 0.1], styk: { srodek: 1.4, poduszki: 1, klab: 0.8, maly: 0.5 }, strona: [{ palec: 4, n: [-1, 0, 0], d: 0.012, w: 2 }], ...o });
const magK = (o) => ({ skala: r, szpary: 1, lewa: true, F: [0.35, 0.40, -0.85], P: [0.95, 0, 0.3], styk: { srodek: 1.4, poduszki: 1, klab: 0.8, maly: 0.5 }, strona: [{ palec: 4, n: [-1, 0, 0], d: 0.010, w: 1 }], wMiejsce: 0.12, ...o });
// naSpuscie (karabiny): język spustu zostaje przeszkodą, więc palec układa się przed nim. Siatka odległości widzi cienki język o ok. 3 mm za płytko,
// dlatego po policzeniu prawej dłoni trzeba zmierzyć styk w grze (ziarek-qa/spust.js) i dosunąć język w modelu broni do opuszki.
// pistolety: palec jest za krótki, żeby objąć spust od przodu; czubek opiera się o przednią prawą krawędź języka, a język w modelu stoi tam, gdzie sięga palec.
// Spust jako przeszkoda (naSpuscie) tu nie działa: cienki język ginie w siatce odległości i palec przechodzi przez niego.
// pistolet: dłoń obrócona za rękojeść (F w prawo), więc od tyłu zakrywa ją kłąb kciuka, a nie sam kciuk
const prawaP = (o) => ({ skala: p, szpary: 1, F: [0.6, -0.10, -0.79], P: [-0.79, 0, -0.6], p: [-0.006, -0.022, 0.076], styk: { siodlo: 3, klab: 2, srodek: 1, poduszki: 0.3, maly: 1.5 }, wskOsobno: true, wsk0: [-0.05, -0.95, -0.5, 0], czlony: [[0, 0.1, 0.8], [0, 0.4, 1], [0, 0.4, 1], [0, 0.4, 1]], strona: [{ palec: 4, n: [-1, 0, 0], d: 0.016, w: 6 }, { staw: 15, n: [-1, 0, 0], d: 0.010, w: 6 }], kciukDir: [0.60, 0.72, 0.35], ...o });
const lewaP = (o) => ({ skala: p, szpary: 1, lewa: true, naPrawej: true, bok: 0.2, wprzod: 0.45, przedramie: [0.55, 0.52, -0.65], nadg: 0.5, wObrot: 1.5, F: [0.50, 0.40, -0.77], P: [0.88, -0.10, 0.45], p: [-0.048, -0.022, 0.052], styk: { klab: 1.2, srodek: 0.7, poduszki: 0.7, maly: 0.3 }, ...o });
const magP = (o) => ({ skala: p, szpary: 1, lewa: true, naPrawej: true, F: [0.55, 0.12, -0.82], P: [0.05, 1, 0.05], p: [-0.028, -0.098, 0.060], styk: { srodek: 1.6, poduszki: 0.8, klab: 0.5 }, czlony: [[0, 0.3, 0.6], [0, 0.3, 0.6], [0, 0.3, 0.6], [0, 0.3, 0.6]], ...o });

export const CHWYTY = {
  ak47: { spust: [[-0.006, -0.012, -0.056], [0.006, 0.038, -0.032]], R: prawaK({ przedramie: [-0.48, 0.35, -0.81], bok: 0.2, wprzod: 0.3, nadg: 0.7, wObrot: 0.8, styk: { siodlo: 1.6, klab: 1.2, srodek: 1.2, poduszki: 0.6, maly: 0.7 }, naSpuscie: true, cele: [{ palec: 0, p: [-0.013, 0.008, -0.061], w: 3, r: 0.006 }, { palec: 4, p: [-0.028, 0.006, -0.013], w: 0.5, r: 0.014 }] }),
    L: lewaK({ styk: { srodek: 3, poduszki: 1, klab: 5, maly: 3, siodlo: 1 }, sufit: 0.114, bok: 0.25, wprzod: 0.8, nadg: 0.9, wObrot: 0.8, wMiejsce: 0.2, przedramie: [0.60, 0.38, -0.70], F: [0.61, 0.52, -0.60], P: [-0.42, 0.79, 0.44], p: [-0.046, -0.016, -0.308], kciukCzlony: [0.3, 0.6, 0.8], kciukDir: [0.55, 0.10, 0.83], cele: [{ palec: 4, p: [-0.032, 0.062, -0.405], w: 2, r: 0.012 }] }),
    // z oczu jak w CS:GO: drewno leży na otwartej dłoni, palce wychodzą spodem na prawą stronę, kciuk do przodu wzdłuż lewego boku
    Lo: lewaK({ styk: { srodek: 3, poduszki: 1, klab: 5, maly: 3, siodlo: 1 }, sufit: 0.114, bok: 0.45, wprzod: 1.0, nadg: 1.2, wObrot: 1, wMiejsce: 0.2, F: [0.61, 0.69, -0.39], P: [-0.62, 0.66, 0.42], p: [-0.047, -0.020, -0.298], kciukCzlony: [0.3, 0.6, 0.8], kciukDir: [0.55, 0.10, 0.83], cele: [{ palec: 4, p: [-0.032, 0.064, -0.407], w: 2, r: 0.012 }] }),
    M: magK({ p: [-0.050, -0.105, -0.120] }) },
  m4a1s: { spust: [[-0.005, -0.021, -0.0485], [0.005, 0.009, -0.029]], R: prawaK({ naSpuscie: true, cele: [{ palec: 0, p: [-0.013, -0.009, -0.057], w: 3, r: 0.006 }, { palec: 4, p: [-0.028, 0.004, -0.018], w: 0.5, r: 0.014 }] }),
    L: lewaK({ styk: { srodek: 3, poduszki: 1, klab: 5, maly: 3, siodlo: 1 }, wObrot: 0.8, wMiejsce: 0.2, sufit: 0.108, bok: 0.15, wprzod: 0.35, przedramie: [0.65, 0.55, -0.52], F: [0.66, 0.45, -0.60], P: [0.25, 0.80, 0.55], p: [-0.056, 0.010, -0.225], cele: [] }), M: magK({ p: [-0.045, -0.105, -0.070] }) },
  glock: { spust: [[-0.004, -0.010, -0.0465], [0.004, 0.013, -0.032]], R: prawaP({ cele: [{ palec: 0, p: [0.007, 0.001, -0.062], w: 5, r: 0.006 }, { palec: 4, p: [-0.027, 0.014, -0.045], w: 0.8, r: 0.012 }] }),
    L: lewaP({ cele: [{ palec: 4, p: [-0.026, 0.012, -0.062], w: 0.7, r: 0.012 }] }), M: magP({}) },
  usps: { spust: [[-0.004, -0.011, -0.0475], [0.004, 0.014, -0.0335]], R: prawaP({ cele: [{ palec: 0, p: [0.007, 0.000, -0.064], w: 5, r: 0.006 }, { palec: 4, p: [-0.027, 0.014, -0.047], w: 0.8, r: 0.012 }] }),
    L: lewaP({ cele: [{ palec: 4, p: [-0.026, 0.012, -0.062], w: 0.7, r: 0.012 }] }), M: magP({}) },
};
// Kotwice oglądania broni (nazwy z inspect.js): przesun = ten sam chwyt co L, przesunięty wzdłuż lufy; reszta liczona jak zwykły chwyt
// rack = odciąganie rączki zamka przy przeładowaniu (weaponry.js RACK): dłoń leży w miejscu spoczynku rączki i jedzie z nią do tyłu
const rackK = (o) => ({ skala: r, szpary: 1, lewa: true, nadg: 0.5, bok: 0.3, wprzod: 0.6, wObrot: 1, wMiejsce: 0.15, proby: 4, ...o });
// pistolety: dłoń od góry na tylnej części zamka, palce na prawej ścianie, kciuk na lewej; prawa dłoń na chwycie jest przeszkodą
const rackP = (o) => ({ skala: p, szpary: 1, lewa: true, naPrawej: true, nadg: 0.5, bok: 0.3, wprzod: 0.6, wObrot: 1, wMiejsce: 0.15, proby: 4, F: [0.70, 0.60, -0.30], P: [0.62, -0.75, 0.2], przedramie: [0.8, 0.25, -0.55],
  styk: { srodek: 1, poduszki: 1.2, klab: 0.4, maly: 0.3 }, czlony: [[0.2, 0.8, 1.5], [0.2, 0.8, 1.5], [0.2, 0.6, 1.2], [0.1, 0.4, 0.8]], ...o });
export const OGLADANIE = {
  // AK: dłoń od góry na pokrywie, palec wskazujący schodzi po prawej ścianie tuż przed rączką i ciągnie ją do tyłu
  ak47: { rack: rackK({ F: [0.80, -0.25, -0.55], P: [0.15, -0.95, -0.2], p: [-0.055, 0.128, -0.070], przedramie: [0.80, -0.20, -0.56],
    styk: { srodek: 0.6, poduszki: 1.5, klab: 0.3, maly: 0.3 }, czlony: [[0.2, 0.8, 1.5], [0.2, 0.6, 1.2], [0.2, 0.5, 1], [0.1, 0.3, 0.6]], cele: [{ palec: 0, p: [0.029, 0.076, -0.141], w: 4, r: 0.007 }] }) },
  // M4: dłoń z lewej strony komory, grzbietem do przodu; palec wskazujący zahacza od przodu o lewe skrzydełko rączki i ciągnie ją do siebie
  m4a1s: { guard: { przesun: -0.015 }, rack: rackK({ F: [0.80, 0.45, -0.40], P: [0.30, 0.20, 0.93], p: [-0.125, 0.037, 0.12], przedramie: [0.85, 0.35, -0.4],
    styk: { srodek: 0.2, poduszki: 0.4, klab: 0.1, maly: 0.1 }, czlony: [[0.1, 0.4, 1.5], [0.1, 0.3, 0.8], [0.1, 0.2, 0.5], [0, 0.1, 0.3]], cele: [{ palec: 0, p: [-0.0215, 0.0955, 0.068], w: 4, r: 0.007 }, { palec: 4, p: [-0.025, 0.100, 0.099], w: 2, r: 0.008 }] }) },
  glock: { rack: rackP({ p: [-0.060, 0.020, 0.045], cele: [{ palec: 0, p: [0.0135, 0.040, 0.010], w: 3, r: 0.008 }, { palec: 1, p: [0.0135, 0.040, 0.028], w: 3, r: 0.008 }] }) },
  usps: { rack: rackP({ p: [-0.060, 0.021, 0.047], cele: [{ palec: 0, p: [0.0140, 0.041, 0.012], w: 3, r: 0.008 }, { palec: 1, p: [0.0140, 0.041, 0.030], w: 3, r: 0.008 }] }) },
};
