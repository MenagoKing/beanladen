// Test strzelania (zrodla/strzelanie.js) i serwera (serwer/mecz.mjs, serwer/dm.mjs): ten sam rozrzut i amunicja w grze i na serwerze,
// cały magazynek przechodzi przez serwer, przeładowanie oddaje naboje, odrzut wraca po serii.
//
// Użycie: node test-strzelania.mjs     (kończy się kodem 1, gdy coś nie działa)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STRZAL, rozrzut, bloomPo, bloomGasnie, createOdrzut } from '../zrodla/strzelanie.js';
import * as MECZ from '../serwer/mecz.mjs';
import * as DM from '../serwer/dm.mjs';

const tu = path.dirname(fileURLToPath(import.meta.url)); let zle = 0;
const sprawdz = (ok, co) => { console.log((ok ? 'ok   ' : 'BŁĄD ') + co); if (!ok) zle++; };
const st = (r) => (r * 180 / Math.PI).toFixed(2) + '°';
await MECZ.loadMaps(path.join(tu, '..'), ['Port']);

for (const id of MECZ.WEAPON_IDS) {
  const S = STRZAL[id], W = MECZ.WEAPONS[id], D = DM.sanitizeConfig({}).weapons[id], pola = ['rpm', 'mag', 'reserve', 'reload'];
  sprawdz(pola.every((k) => S[k] === W[k] && S[k] === D[k]) && JSON.stringify(S.spread) === JSON.stringify(D.spread), `${id}: gra, 1v1 i Deathmatch mają te same liczby`);

  // seria gracza w grze przy 40, 60 i 144 klatkach: czas pełnego magazynka i odrzut
  const czasy = [];
  for (const fps of [40, 60, 144]) {
    const O = createOdrzut(), dt = 1 / fps; let cd = 0, t = 0, n = 0, pitch = 0, yaw = 0, szczyt = 0, t0 = null, tN = 0;
    while (n < S.mag && t < 20) {
      t += dt; cd = Math.max(-dt, cd - dt);
      if (cd <= 0) { cd += 60 / S.rpm; const [p, y] = O.strzal(id, S.recoil, 0, () => 0.5); pitch += p; yaw += y; n++; if (t0 === null) t0 = t; tN = t; }
      const [p, y] = O.krok(dt, S.recoil); pitch += p; yaw += y; szczyt = Math.max(szczyt, pitch);
    }
    czasy.push((n - 1) / (tN - t0) * 60);
    for (let i = 0; i < fps * 2; i++) { const [p, y] = O.krok(dt, S.recoil); pitch += p; yaw += y; }
    if (fps === 60) sprawdz(pitch > 0 && pitch < szczyt * 0.75, `${id}: odrzut serii ${st(szczyt)} w górę, po serii zostaje ${st(pitch)}`);
  }
  sprawdz(czasy.every((v) => Math.abs(v / S.rpm - 1) < 0.04), `${id}: ${S.rpm} strz./min, zmierzone przy 40/60/144 kl./s: ${czasy.map((v) => v.toFixed(0)).join(' / ')}`);

  // serwer 1v1: magazynek co 60/rpm, z drganiami sieci ±20 ms, potem przeładowanie
  const room = MECZ.createRoom('Port', 0), out = () => {}; let t = 0, q = 0;
  room.phase = 'live'; const me = room.p[0]; me.live = room.p[1].live = true; me.w = MECZ.WEAPON_IDS.indexOf(id); me.hp = room.p[1].hp = 100; me.ground = true;
  const strzel = (n, od) => { for (let i = 0; i < n; i++) { t = od + i * 60 / S.rpm + Math.random() * 0.02; me.lastStT = t; room.phase = 'live'; me.live = true; room.p[1].hp = 1e6;
    MECZ.handleMessage(room, 0, { t: 'sh', q: ++q, o: [me.x, MECZ.EYE(me), me.z], d: [0, 1, 0] }, t, out); } };
  strzel(S.mag + 3, 1); const a = me.ammo[id];
  sprawdz(a.mag === 0 && room.rec.sh.length === S.mag, `${id}: serwer przyjął ${room.rec.sh.length} z ${S.mag} strzałów i odrzucił strzały z pustego magazynka`);
  MECZ.handleMessage(room, 0, { t: 'rl' }, t, out); me.lastStT = t + S.reload; MECZ.tick(room, t + S.reload, out);
  sprawdz(a.mag === S.mag && a.res === S.reserve - S.mag, `${id}: po przeładowaniu ${a.mag} / ${a.res}`);
  const sp = S.spread; let b = 0; for (let i = 0; i < 10; i++) b = bloomGasnie(sp, bloomPo(sp, b), 60 / S.rpm);
  console.log(`     rozrzut: stoi ${st(rozrzut(sp, { bloom: b }))}, kuca ${st(rozrzut(sp, { bloom: b, kuca: 1 }))}, biegnie ${st(rozrzut(sp, { bloom: b, v: 7.2 }))}, skacze ${st(rozrzut(sp, { bloom: b, v: 7.2, air: true }))}, celuje ${st(rozrzut(sp, { bloom: b, ads: 1 }))}`);
}
// ustawienia Deathmatcha zapisane w starej wersji (inne jednostki rozrzutu) nie mogą zepsuć celności
const stare = DM.sanitizeConfig({ weapons: { ak47: { name: 'AK-47', price: 1234, dmg: 40, rpm: 600, mag: 30, reserve: 90, reload: 2.45, recoil: { pitch: 0.0125, yaw: 0.0045 }, spread: { hip: 0.0075, ads: 0.0016, move: 1.15, bloom: 0.14 } } } }).weapons.ak47;
sprawdz(stare.spread.move === STRZAL.ak47.spread.move && stare.reserve === STRZAL.ak47.reserve && stare.dmg === 40 && stare.price === 1234, 'stare ustawienia z panelu admina: strzelanie nowe, cena i obrażenia zostają');
sprawdz(JSON.stringify(DM.sanitizeConfig(DM.sanitizeConfig({}))) === JSON.stringify(DM.sanitizeConfig({})), 'nowe ustawienia zapisują się bez zmian');
console.log(zle ? `\nBłędy: ${zle}` : '\nWszystko działa.'); process.exit(zle ? 1 : 0);
