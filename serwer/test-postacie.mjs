// Postacie otwartego serwera Test: jedna stoi, druga chodzi w losowe strony. Steruje nimi serwer, więc wszyscy gracze widzą
// to samo i mogą do nich strzelać. To zwykli gracze w pokoju dm.mjs z polem npc ('stoi' albo 'chodzi'): nie zajmują miejsca,
// nie ma ich w rankingu, a po śmierci same wracają. Zachowanie chodzika jest takie samo jak w solo (stepChodzik w zrodla/index.html).
import * as MECZ from './mecz.mjs';
import * as DM from './dm.mjs';
import * as BRON from './bron.mjs';

const BIEG = 4.3, SPRINT = 5.8, KUC = 1.46, WRACA = 5;             // m/s (te same co gracza na mapie Test); po tylu s od śmierci postać wraca
const rnd = Math.random, spacer = () => 1.95 + rnd() * 0.75;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));

// strefa: [x0, z0, x1, z1]; stoi: [x, z, yaw]. Punkty podłogi pochodzą z tej samej siatki co miejsca odrodzenia (co 0,5 m, z zapasem od ścian)
export function wstawPostacie(room, { strefa, stoi }, now, out) {
  const S = strefa, pola = DM.navPoints(room.map).filter(([x, z]) => x >= S[0] && x <= S[2] && z >= S[1] && z <= S[3]);
  const klucz = (x, z) => Math.round(x * 2) * 4096 + Math.round(z * 2), wolne = new Map(pola.map((p) => [klucz(p[0], p[1]), p]));
  const daj = (info) => room.p.get(DM.addPlayer(room, { uid: 0, bot: true, guns: null, ...info }, now, out));
  const A = daj({ nick: 'Ziarek', skin: 'ziarek', npc: 'stoi' }), B = daj({ nick: 'Miętek', skin: 'mietek', npc: 'chodzi' });
  const C = { cel: [0, 0], vx: 0, vz: 0, tempo: 2, szyb: 1.8, obrot: 0, skret: 0, czeka: 0.6, kuca: false, zmiana: 0 };
  const poziom = (x, z) => MECZ.supportTop(room.map, x, z, 1);

  function wolnaDroga(x0, z0, x1, z1) {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.25) || 1;
    // kto już stoi za blisko kogoś, może się od niego odsunąć
    const ludzie = [...room.p.values()].filter((q) => q !== B && q.alive).map((q) => [q, Math.min(q === A ? 0.9 : 1.1, Math.hypot(q.x - x0, q.z - z0) || 9)]);
    for (let i = 1; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n;
      if (!wolne.has(klucz(x, z)) || ludzie.some(([q, o]) => Math.hypot(q.x - x, q.z - z) < o)) return false;
    }
    return true;
  }
  function nowyCel() {
    for (let i = 0; i < 40; i++) {
      const c = pola[(rnd() * pola.length) | 0], d = Math.hypot(c[0] - B.x, c[1] - B.z);
      if (!(d > 2.5 && d < 15) || !wolnaDroga(B.x, B.z, c[0], c[1])) continue;
      // kierunek ciała względem drogi (w ósmych obrotu): 0 = przodem, 1 = skos w przód, 2 = bokiem, 3 = skos w tył, 4 = tyłem
      const k = rnd(), osme = k < 0.4 ? 0 : k < 0.68 ? 1 : k < 0.8 ? 2 : k < 0.92 ? 3 : 4;
      C.cel = [c[0], c[1]]; C.obrot = osme * (rnd() < 0.5 ? 1 : -1) * Math.PI / 4;
      C.kuca = rnd() < 0.25; C.zmiana = osme < 2 && !C.kuca ? 0.5 + rnd() * 1.2 : 1e9;
      C.tempo = C.kuca ? KUC : osme < 2 && rnd() < 0.25 ? BIEG : spacer(); return true;
    }
    return false;
  }
  function rozpedz() { C.tempo = C.tempo < 3 ? (rnd() < 0.7 ? BIEG : SPRINT) : C.tempo < 5 ? (rnd() < 0.6 ? SPRINT : spacer()) : spacer(); C.zmiana = 0.9 + rnd() * 1.5; }

  // postać od nowa na miejscu: pełne zdrowie i nowe „życie” (przeglądarki po tym poznają, że wstała)
  function postaw(p, now) {
    p.life++; Object.assign(p, { hp: 100, alive: true, dead: false, protUntil: 0, hist: [], cr: 0, pitch: 0, killer: null });
    if (p === A) Object.assign(p, { x: stoi[0], z: stoi[1], yaw: stoi[2] });
    else {
      for (let i = 0; i < 60; i++) { const c = pola[(rnd() * pola.length) | 0]; p.x = c[0]; p.z = c[1]; if (wolnaDroga(p.x, p.z, p.x, p.z)) break; }
      p.yaw = rnd() * 6.28; Object.assign(C, { vx: 0, vz: 0, skret: 0, czeka: 0.6, szyb: 1.8, kuca: false });
    }
    p.owned = new Set(p === B ? ['m4a1s'] : []); p.ammo = {}; p.w = p === B ? DM.WIDS.indexOf('m4a1s') : -1;   // chodzik nosi M4A1-S i po śmierci ją upuszcza
    p.y = poziom(p.x, p.z); MECZ.pushHist(p, now); p.ts = now;
  }
  function idz(dt) {
    let dx = C.cel[0] - B.x, dz = C.cel[1] - B.z, d = Math.hypot(dx, dz);
    if (C.czeka > 0) { C.czeka -= dt; if (C.czeka <= 0 && !nowyCel()) C.czeka = 0.4; }
    else {
      // u celu od razu rusza dalej albo na chwilę staje; gdy ktoś wejdzie mu w drogę, wybiera inny kierunek
      C.zmiana -= dt; if (C.zmiana <= 0) rozpedz();
      const krok = Math.min(d, 1.1), stop = d < 0.35, zajete = !stop && !wolnaDroga(B.x, B.z, B.x + dx / d * krok, B.z + dz / d * krok);
      if (stop ? rnd() < 0.35 : zajete && !nowyCel()) { C.czeka = 0.7 + rnd() * 1.6; C.kuca = rnd() < 0.3; } else if (stop && !nowyCel()) C.czeka = 0.5;
    }
    dx = C.cel[0] - B.x; dz = C.cel[1] - B.z; d = Math.hypot(dx, dz) || 1;
    // obrót z rozpędem (najwyżej ok. 260 stopni na sekundę), a na ostrym zakręcie i przed celem krótszy krok
    const kat = Math.atan2(-dx, -dz) + C.obrot - B.yaw, a = C.czeka > 0 ? 0 : Math.atan2(Math.sin(kat), Math.cos(kat)), v = C.czeka > 0 ? 0 : Math.min(C.szyb, 1.4 + 2.4 * d) * (0.3 + 0.7 * Math.max(0, Math.cos(a)));
    C.szyb = damp(C.szyb, C.czeka > 0 ? 1.8 : C.tempo, C.tempo > C.szyb ? 3.2 : 6, dt); B.cr = damp(B.cr, C.kuca ? 1 : 0, 8, dt);
    C.skret = damp(C.skret, clamp(a * 5, -4.5, 4.5), 12, dt); B.yaw += C.skret * dt;
    C.vx = damp(C.vx, dx / d * v, 7, dt); C.vz = damp(C.vz, dz / d * v, 7, dt);
    // siatka ma zapas od ścian, więc lekkie ścięcie zakrętu nie wprowadza w przeszkodę; krok poza ląd jest pomijany
    const nx = B.x + C.vx * dt, nz = B.z + C.vz * dt;
    if (Math.abs(poziom(nx, nz) - B.y) < 0.05 && !MECZ.bodyHits(room.map, nx, B.y, nz).length) { B.x = nx; B.z = nz; } else { C.vx = C.vz = 0; if (!(C.czeka > 0)) C.czeka = 0.3; }
  }
  postaw(A, now); postaw(B, now);
  BRON.rozloz(room, [['m4a1s', -7, -12.5, 0.6], ['usps', -5.6, -13.5, -0.5]], now, out);   // reszta broni leży na mapie
  return (now, dt) => {
    for (const p of [A, B]) {
      if (!p.alive) { if (now - p.deadAt >= WRACA) postaw(p, now); continue; }
      if (p === B) idz(dt);
      MECZ.pushHist(p, now); p.ts = now;
    }
  };
}
