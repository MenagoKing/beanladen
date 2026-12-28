// Mechanika strzelania przeniesiona z SIROCCO: rozrzut, odrzut z wzorem serii i powrotem celownika, kopnięcie kamery i broni, amunicja.
// Z tych samych liczb i wzorów korzysta gra (index.html) i serwer (serwer/mecz.mjs, serwer/dm.mjs), więc przewidywanie zgadza się z wynikiem.
// Obrażenia są osobno: WEAPON_STATS w weaponry.js, WEAPONS w mecz.mjs, DEFAULTS.weapons w dm.mjs.
//
// M4A1-S = karabin M4A1 z SIROCCO, Glock-18 = Glock z SIROCCO (liczby 1:1). AK-47 i USP-S w SIROCCO nie ma: mają te same zasady,
// a siłę odrzutu i celność przeliczoną tak, żeby różnica AK / M4A1-S i USP-S / Glock-18 została taka jak wcześniej w BEANLADEN.
//
// rpm; mag / reserve: magazynek i zapas; reload: przeładowanie [s], pusty: ile razy dłużej trwa z pustym magazynkiem (dochodzi zamek)
// spread [rad]: hip z biodra, ads celując, move dodatek w biegu, air w powietrzu, bloom za każdy strzał (najwyżej bloomMax), recover [rad/s] powrót
// recoil [rad]: up w górę i side w bok na strzał (razy wzór serii), punch kopnięcie kamery, kickZ [m] i kickRot kopnięcie broni, recover [1/s] powrót celownika

// wzór serii: [w bok (+ w lewo), w górę] dla kolejnych strzałów – najpierw prosto w górę, potem na boki
const wzorM4 = (i) => [i < 6 ? 0 : i < 15 ? -0.55 : i < 23 ? 0.65 : -0.4, i < 10 ? 1 : 0.45];
const wzorAK = (i) => [i < 5 ? 0 : i < 13 ? 0.6 : i < 23 ? -0.65 : 0.5, i < 10 ? 1 : 0.45];
const wzorPistolet = () => [(Math.random() - 0.5) * 1.4, 1];
export const WZORY = { ak47: wzorAK, m4a1s: wzorM4, glock: wzorPistolet, usps: wzorPistolet };

export const STRZAL = {
  ak47:  { rpm: 600, mag: 30, reserve: 120, reload: 2.15, pusty: 1.27,
           spread: { hip: 0.0138, ads: 0.002, move: 0.023, air: 0.05, bloom: 0.0045, bloomMax: 0.03, recover: 0.06 },
           recoil: { up: 0.0135, side: 0.0065, punch: 0.0085, kickZ: 0.029, kickRot: 0.066, recover: 5.5 } },
  m4a1s: { rpm: 660, mag: 30, reserve: 120, reload: 2.05, pusty: 1.27,
           spread: { hip: 0.012, ads: 0.0015, move: 0.02, air: 0.05, bloom: 0.0035, bloomMax: 0.025, recover: 0.06 },
           recoil: { up: 0.0095, side: 0.0045, punch: 0.006, kickZ: 0.022, kickRot: 0.05, recover: 6 } },
  glock: { rpm: 400, mag: 12, reserve: 60, reload: 1.45, pusty: 1.31,
           spread: { hip: 0.009, ads: 0.002, move: 0.012, air: 0.04, bloom: 0.008, bloomMax: 0.03, recover: 0.12 },
           recoil: { up: 0.02, side: 0.006, punch: 0.01, kickZ: 0.03, kickRot: 0.12, recover: 8 } },
  usps:  { rpm: 350, mag: 12, reserve: 60, reload: 1.55, pusty: 1.31,
           spread: { hip: 0.0075, ads: 0.0014, move: 0.012, air: 0.04, bloom: 0.0085, bloomMax: 0.03, recover: 0.12 },
           recoil: { up: 0.023, side: 0.0065, punch: 0.011, kickZ: 0.032, kickRot: 0.133, recover: 8 } },
};

// rozrzut strzału [rad] (połowa kąta stożka). s: { ads 0..1, bloom [rad], v [m/s], air, kuca 0..1 }
export function rozrzut(sp, s) {
  const ads = s.ads || 0, pol = 1 - ads * 0.5;
  let r = sp.hip + (sp.ads - sp.hip) * ads + (s.bloom || 0) * pol + Math.min(1.3, Math.max(0, (s.v || 0) / 7)) * sp.move * pol;
  if (s.air) r += sp.air;
  return r * (1 - 0.25 * (s.kuca || 0));
}
export const bloomPo = (sp, b) => Math.min(sp.bloomMax, b + sp.bloom);              // po strzale
export const bloomGasnie = (sp, b, dt) => Math.max(0, b - sp.recover * dt);         // z czasem

// ---------------- odrzut gracza (tylko gra) ----------------
export const PRZERWA_SERII = 0.32;       // s bez strzału: wzór serii zaczyna się od nowa
const POWROT_PO = 0.12;                  // s bez strzału: celownik zaczyna wracać
const ZOSTAJE = 0.3;                     // tyle odrzutu zostaje w celowniku na stałe, reszta wraca sama
const SILA = 38;                         // mnożnik kopnięcia broni (impuls sprężyny)

class Sprezyna {
  constructor(k, c) { this.k = k; this.c = c; this.x = 0; this.v = 0; }
  krok(dt) { this.v += (-this.k * this.x - this.c * this.v) * dt; this.x += this.v * dt; }
}
// Stan odrzutu: seria (który strzał), wraca (część odrzutu, która jeszcze zejdzie), sprężyny broni (z, rx, ry, rz) i kamery (kp góra-dół, kr przechył)
export function createOdrzut() {
  const S = { z: new Sprezyna(220, 22), rx: new Sprezyna(200, 20), ry: new Sprezyna(200, 20), rz: new Sprezyna(160, 16), kp: new Sprezyna(140, 14), kr: new Sprezyna(140, 14) };
  let swiezy = false;
  const O = {
    S, seria: 0, od: 9, wraca: { p: 0, y: 0 },
    // strzał: zwraca, o ile od razu przesunąć celownik [góra, w lewo]
    strzal(id, rc, ads, los = Math.random) {
      const [bok, gora] = (WZORY[id] || wzorPistolet)(O.seria), k = 1 - ads * 0.3;
      const dp = gora * rc.up * k * (0.9 + los() * 0.2), dy = (bok * rc.side + (los() - 0.5) * rc.side * 0.6) * k;
      O.seria++; O.od = 0; swiezy = true; O.wraca.p += dp * (1 - ZOSTAJE); O.wraca.y += dy * (1 - ZOSTAJE);
      S.kp.v += rc.punch * 40; S.kr.v += (los() - 0.5) * rc.punch * 50;
      S.z.v += rc.kickZ * SILA * (1 - ads * 0.4); S.rx.v += rc.kickRot * SILA * (1 - ads * 0.55);
      S.ry.v += (los() - 0.5) * rc.kickRot * SILA * 0.5; S.rz.v += (los() - 0.5) * rc.kickRot * SILA * 0.8;
      return [dp, dy];
    },
    // klatka: sprężyny i powrót celownika; zwraca, o ile przesunąć celownik [góra, w lewo]
    krok(dt, rc) {
      if (swiezy) swiezy = false; else O.od += dt;                // w klatce strzału czas od strzału = 0
      if (O.od > PRZERWA_SERII) O.seria = 0;
      const n = Math.max(1, Math.ceil(dt / 0.004)); for (let i = 0; i < n; i++) for (const q in S) S[q].krok(dt / n);
      if (O.od <= POWROT_PO || (!O.wraca.p && !O.wraca.y)) return ZERO;
      const k = Math.exp(-rc.recover * dt), p = O.wraca.p * (k - 1), y = O.wraca.y * (k - 1);
      O.wraca.p += p; O.wraca.y += y; if (Math.abs(O.wraca.p) + Math.abs(O.wraca.y) < 1e-5) O.wraca.p = O.wraca.y = 0;
      return [p, y];
    },
    nowaBron() { O.seria = 0; },
    zeruj() { O.seria = 0; O.od = 9; O.wraca.p = O.wraca.y = 0; for (const q in S) S[q].x = S[q].v = 0; },
  };
  return O;
}
const ZERO = [0, 0];
