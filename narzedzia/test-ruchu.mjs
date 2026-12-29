// Test fizyki ruchu (zrodla/ruch.js) i serwera meczów (serwer/mecz.mjs): sztuczni gracze biegają, skaczą, ślizgają się, kucają i wchodzą
// po drabinach na każdej mapie, a ich paczki sprawdza ten sam kod co w meczu. Serwer nie może cofnąć żadnego uczciwego ruchu.
//
// Użycie: node test-ruchu.mjs [mapa …]     (bez nazw: wszystkie mapy; kończy się kodem 1, gdy coś nie działa)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RUCH, siatkaBryl, nowyRuch, krokRuchu } from '../zrodla/ruch.js';
import { siatkaMapy, najblizszy, droga } from '../zrodla/siatka.js';
import * as MECZ from '../serwer/mecz.mjs';

const tu = path.dirname(fileURLToPath(import.meta.url)), WSZYSTKIE = ['OazaBL', 'MagazynBL', 'BazaBL', 'Oaza', 'Magazyn', 'Baza', 'Iglo', 'Kaskady', 'Mars', 'Port', 'Kanion', 'Wyspa', 'Lodospad', 'Swiatynia', 'Sakura'];
const MAPY = process.argv.slice(2).length ? process.argv.slice(2) : WSZYSTKIE, GRACZE = 6, SEK = 60, DT = 1 / 60;
let ziarno = +(process.env.ZIARNO || 7); const los = () => (ziarno = (ziarno * 16807) % 2147483647) / 2147483647, r = (a, b) => a + los() * (b - a);
let zle = 0; const sprawdz = (ok, co) => { console.log((ok ? 'ok   ' : 'BŁĄD ') + co); if (!ok) zle++; };
const gracz = (s) => ({ pos: { x: s.x, y: s.y || 0, z: s.z }, vel: { x: 0, y: 0, z: 0 }, yaw: s.yaw || 0, onGround: true, ruch: nowyRuch() });
const WE = { przod: 0, bok: 0, skok: false, kuc: false, chod: false, tempo: 1, cel: 1 };

// ---------- liczby na pustym polu ----------
{
  const S = { blisko: siatkaBryl([]), drabiny: [], wrogowie: [] }, p = gracz({ x: 0, z: 0 }), v = () => Math.hypot(p.vel.x, p.vel.z), idz = (we, n) => { let mx = 0, my = 0; for (let i = 0; i < n; i++) { krokRuchu(p, { ...WE, ...we }, DT, S); mx = Math.max(mx, v()); my = Math.max(my, p.pos.y); } return { mx, my }; };
  idz({ przod: 1 }, 90); sprawdz(Math.abs(v() - 7.2) < 0.05, `bieg ${v().toFixed(2)} m/s`);
  const sl = idz({ przod: 1, kuc: true }, 40); sprawdz(sl.mx > 8.5 && sl.mx < 10.3, `ślizg do ${sl.mx.toFixed(2)} m/s`);
  idz({ przod: 1, kuc: true }, 90); sprawdz(v() < 3, `kucanie ${v().toFixed(2)} m/s`);
  idz({ przod: 1, chod: true }, 90); sprawdz(Math.abs(v() - 7.2 * RUCH.CHOD) < 0.1, `ciche chodzenie ${v().toFixed(2)} m/s`);
  idz({}, 60); const sk = idz({ skok: true }, 40); sprawdz(sk.my > 1.45 && sk.my < 1.65, `skok ${sk.my.toFixed(2)} m`);
}

// ---------- narożnik dwóch stopni: fizyka nie wchodzi szybciej, niż pozwala serwer ----------
{
  const b = (minX, minZ, maxX, maxZ, top) => ({ minX, maxX, minZ, maxZ, bottom: 0, top }), S = { blisko: siatkaBryl([b(1, -9, 9, 9, 0.52), b(-9, 1, 9, 9, 1.05)]), drabiny: [], wrogowie: [] };
  let skok = 0, wszedl = 0, hamuje = 0; for (let k = 0; k < 40; k++) {
    const p = gracz({ x: 0.62 - k * 0.01, z: 0.655, yaw: Math.PI * 1.25 }), y = [0]; p.vel.x = p.vel.z = 5;
    for (let i = 0; i < 60; i++) { krokRuchu(p, { ...WE, przod: 1 }, 1 / 120, S); y.push(p.pos.y); if (y.length > 6) skok = Math.max(skok, p.pos.y - y.at(-7)); if (Math.hypot(p.vel.x, p.vel.z) < 5) hamuje++; }
    if (p.pos.y > 1) wszedl++;
  }
  sprawdz(skok <= RUCH.STOPIEN + 0.01 && wszedl === 40 && !hamuje, `narożnik stopni: najwyżej ${skok.toFixed(2)} m w 50 ms, na górze ${wszedl}/40, bez utraty rozpędu`);
}

// ---------- mapy: paczki ruchu przechodzą przez serwer meczu ----------
await MECZ.loadMaps(path.join(tu, '..'), MAPY);
for (const nazwa of MAPY) {
  const M = MECZ.mapByName(nazwa), bryly = [...M.boxes.map((b) => [b, false]), ...M.clips.map((b) => [b, true])].map(([b, clip]) => ({ minX: b.x0, maxX: b.x1, minZ: b.z0, maxZ: b.z1, bottom: b.y0, top: b.y1, clip }));
  const S = { blisko: siatkaBryl(bryly), drabiny: M.ladders, wrogowie: [] }, G = siatkaMapy({ boxes: bryly, spawns: M.spawns }), powody = {}; let droga_ = 0, najdalej = 0, wysoko = 0, paczki = 0;
  for (let g = 0; g < GRACZE; g++) {
    let now = 100; const room = MECZ.createRoom(nazwa, now), out = () => {}, seat = g % 2; MECZ.startRound(room, now, 0);
    MECZ.handleMessage(room, seat, { t: 'rs' }, now, out); MECZ.handleMessage(room, seat, { t: 'lv' }, now, out);
    const me = room.p[seat], p = gracz(M.spawns[seat]), we = { ...WE, przod: 1, tempo: RUCH.PUSTE }; let trasa = [], zmiana = 0, nast = now, cr = 0;
    for (let t = 0; t < SEK; t += DT) {
      now += DT; zmiana -= DT;
      if (!trasa.length) {                                   // nowy cel: punkt mapy albo dół drabiny (potem prosto w nią)
        const l = M.ladders.length && los() < 0.25 ? M.ladders[(los() * M.ladders.length) | 0] : null, c = l ? { x: (l.x0 + l.x1) / 2, y: l.y0, z: (l.z0 + l.z1) / 2 } : G.P[(los() * G.P.length) | 0];
        trasa = droga(G, najblizszy(G, p.pos), najblizszy(G, c)).map((n) => G.P[n]); if (l) trasa.push(c, { ...c, stoj: 2 });
      }
      const c = trasa[0]; if (c) { if (c.stoj > 0) c.stoj -= DT; if (Math.hypot(c.x - p.pos.x, c.z - p.pos.z) < 0.45 && !(c.stoj > 0)) trasa.shift(); else p.yaw = Math.atan2(-(c.x - p.pos.x), -(c.z - p.pos.z)); }
      if (zmiana <= 0) { zmiana = r(0.15, 0.9); we.bok = los() < 0.35 ? (los() < 0.5 ? -1 : 1) : 0; we.skok = los() < 0.35; we.kuc = los() < 0.25; we.chod = los() < 0.1; if (los() < 0.08) trasa = []; }
      const x0 = p.pos.x, z0 = p.pos.z; krokRuchu(p, we, DT, S); droga_ += Math.hypot(p.pos.x - x0, p.pos.z - z0); wysoko = Math.max(wysoko, p.pos.y);
      cr += ((p.ruch.kuca ? 1 : 0) - cr) * Math.min(1, DT * 14); najdalej = Math.max(najdalej, Math.abs(p.pos.x) - M.bx, Math.abs(p.pos.z) - M.bz);
      if (now < nast) continue; nast = now + r(0.03, 0.07); paczki++;                                  // paczka co 30–70 ms, jak w prawdziwej sieci
      const n0 = room.log.length; MECZ.handleMessage(room, seat, { t: 'st', s: [p.pos.x, p.pos.y, p.pos.z, p.yaw, 0, cr, 1, p.onGround ? 0 : 1, 0, 0, 0, 0].map((v) => +v.toFixed(3)), f: me.fixN }, now, out);
      if (room.log.length > n0) { const w = room.log.at(-1).slice(3); powody[w] = powody[w] || { ile: 0, gdzie: [p.pos.x, p.pos.y, p.pos.z].map((v) => +v.toFixed(2)).join('/') }; powody[w].ile++; Object.assign(p.pos, { x: me.x, y: me.y, z: me.z }); Object.assign(p.vel, { x: 0, y: 0, z: 0 }); trasa = []; }
    }
  }
  sprawdz(!Object.keys(powody).length && najdalej < 1, `${nazwa.padEnd(10)} ${paczki} paczek, ${(droga_ / 1000).toFixed(1)} km, najwyżej ${wysoko.toFixed(1)} m, cofnięcia: ${JSON.stringify(powody)}`);
}
process.exit(zle ? 1 : 0);
