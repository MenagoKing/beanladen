// Broń na ziemi na otwartym serwerze Test, zasady jak w CS:GO: gracz ma jedno miejsce na karabin i jedno na pistolet; G wyrzuca broń trzymaną
// w rękach w stronę patrzenia, broń zachowuje magazynek i skin; wejście na leżącą broń podnosi ją, gdy to miejsce jest wolne; E zamienia broń,
// na którą gracz patrzy, z tą, którą ma; po śmierci wypada najlepsza broń. O wszystkim decyduje serwer.
import * as MECZ from './mecz.mjs';
import { WIDS, rayGrid, navPoints } from './dm.mjs';
import * as FIZ from './bron-fizyka.mjs';   // lot, odbicia i układanie się broni

// Rzut jak w CS: wolniej w stronę patrzenia i z wyraźnym podbiciem w górę, więc broń leci łukiem i spada blisko.
// Patrząc poziomo: szczyt ok. 0,23 m nad rękami, pierwsze uderzenie ok. 3 m po 0,56 s, zatrzymuje się ok. 3,4 m (pomiar: ziarek-qa/rzut-tor.mjs).
// Wcześniej 9 m/s prosto w stronę patrzenia: płasko, 3,6 m do ziemi i jeszcze 2 m toczenia („jak worek ziemniaków”).
const RZUT = 4.8;                             // m/s w stronę patrzenia
const RZUT_GORA = 2.9;                        // m/s: dodatek prosto w górę (łuk rzutu)
// prędkość broni w chwili wyrzutu; f = kierunek patrzenia
export const rzutV = (f) => [f[0] * RZUT, f[1] * RZUT + RZUT_GORA, f[2] * RZUT];
const INNI = 0.1, WLASCICIEL = 0.8;           // po tylu s broń może podnieść ktoś inny / ten, kto ją wyrzucił
const ZASIEG = 0.8, SIEGA_E = 2.4;            // m: wejście na broń, klawisz E
const SPRZATANIE = 120, NAJWIECEJ = 40, WRACA = 12;        // s i sztuki: serwer Test nie ma końca rundy, więc stare bronie znikają; broń położona na mapie wraca

export const PIERWSZE = ['ak47', 'm4a1s'];
export const ZESTAW = ['ak47', 'glock'];      // z czym gracz się odradza
const miejsce = (id) => (PIERWSZE.includes(id) ? 0 : 1);
const wMiejscu = (p, m) => [...p.owned].find((id) => miejsce(id) === m) || null;
const kierunek = (p) => { const c = Math.cos(p.pitch); return [-Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c]; };

const gdzie = (b, now) => FIZ.gdzie(b.k, (now - b.t0) * 1000);
const wiersz = (b) => ({ n: b.n, w: WIDS.indexOf(b.id), sk: b.sk || '', k: b.k });
const los = (a, b) => a + Math.random() * (b - a), znak = () => (Math.random() < 0.5 ? -1 : 1);

function poloz(room, b, now, out) {
  b.n = room.bronN = (room.bronN || 0) + 1; b.t0 = now; room.bron.set(b.n, b);
  const luzem = [...room.bron.values()].filter((x) => !x.stala); if (luzem.length > NAJWIECEJ) { room.bron.delete(luzem[0].n); out(-1, { t: 'bx', n: luzem[0].n }); }
  out(-1, { t: 'bd', by: b.od, ...wiersz(b) });
  return b;
}
// broń wychodzi z ekwipunku gracza i leci (zwykle z oczu w stronę patrzenia, po śmierci tylko wypada)
function wyrzuc(room, p, id, now, out, smierc = false) {
  if (!p.owned.has(id)) return false;
  const W = room.cfg.weapons[id], a = p.ammo[id] || { mag: W.mag, res: W.reserve }, f = kierunek(p), oko = [p.x, (smierc ? p.y + 0.85 : MECZ.EYE(p) - 0.12), p.z];
  const przod = smierc ? 0 : Math.max(0, Math.min(0.35, rayGrid(room.map, oko, f, 1) - 0.1)), start = oko.map((v, k) => v + f[k] * przod);
  const v = smierc ? [-Math.sin(p.yaw) * 1.1 + los(-0.5, 0.5), 1.4, -Math.cos(p.yaw) * 1.1 + los(-0.5, 0.5)] : rzutV(f);
  // obrót w locie (układ broni: x = przez grubość, y = pion, z = wzdłuż lufy): koziołek lufą do góry, do tego wirowanie na płask i lekki przechył
  const q = FIZ.zKatow(p.yaw, smierc ? 0 : p.pitch, smierc ? 0 : -0.25), wl = smierc ? [los(-3, 3), los(-2, 2), los(-4, 4)] : [los(3.5, 7), znak() * los(1.5, 4.5), znak() * los(0.5, 2.5)];
  const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), w = [wl[0] * cy + wl[2] * sy, wl[1], -wl[0] * sy + wl[2] * cy];
  p.owned.delete(id); delete p.ammo[id];
  if (p.reloadW === WIDS.indexOf(id)) p.reloadW = -1;
  if (p.w === WIDS.indexOf(id)) p.w = -1;
  poloz(room, { id, mag: a.mag, res: a.res, sk: (p.wsk && (p.wsk[id] ?? p.wsk['*'])) || '', od: p.pid, k: FIZ.lot(room.map, id, start, v, q, w) }, now, out);
  return true;
}
// w = broń od razu w rękach: gdy ręce były puste, gdy zastępuje trzymaną albo gdy to karabin, a w rękach był pistolet („przełączaj na podniesioną broń”)
function daj(room, p, b, wReku, now, out) {
  const id = b.id, karabin = miejsce(id) === 0, trzyma = WIDS[p.w];
  const w = wReku || p.w < 0 || !p.owned.size || (karabin && !(trzyma && miejsce(trzyma) === 0));
  p.owned.add(id); p.ammo[id] = { mag: b.mag, res: b.res }; p.wsk = { ...(p.wsk || {}), [id]: b.sk || '' };
  if (w) { p.w = WIDS.indexOf(id); p.reloadW = -1; }
  room.bron.delete(b.n);
  out(-1, { t: 'bp', n: b.n, id: p.pid, w: WIDS.indexOf(id), sk: b.sk || '', m: b.mag, r: b.res, s: w ? 1 : 0 });
}

export const poSmierci = (room, p, now, out) => { const id = wMiejscu(p, 0) || wMiejscu(p, 1); if (id) wyrzuc(room, p, id, now, out, true); };
export const wiersze = (room) => [...room.bron.values()].map((b) => ({ ...wiersz(b), k: [[0, ...b.k[b.k.length - 1].slice(1, 8)]] }));

// broń położona na mapie (jak na mapach aim_): [id, x, z, yaw]; po zabraniu wraca po WRACA s
export function rozloz(room, lista, now, out) {
  room.bron = room.bron || new Map(); const pola = navPoints(room.map);
  room.stale = lista.map(([id, x, z, yaw]) => { const c = pola.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? b : a)); return { id, k: FIZ.lezy(room.map, id, c[0], MECZ.supportTop(room.map, c[0], c[1], 1), c[1], yaw), n: 0, brak: -99 }; });
  krok(room, now, out);
}
export function krok(room, now, out) {
  if (!room.bron) return;
  for (const s of room.stale || []) {
    if (s.n && room.bron.has(s.n)) continue;
    if (s.n) { s.n = 0; s.brak = now; }
    if (now - s.brak < WRACA) continue;
    const W = room.cfg.weapons[s.id]; s.n = poloz(room, { id: s.id, mag: W.mag, res: W.reserve, sk: '', od: 0, stala: true, k: s.k }, now, out).n;
  }
  for (const b of [...room.bron.values()]) {
    if (!b.stala && now - b.t0 > SPRZATANIE) { room.bron.delete(b.n); out(-1, { t: 'bx', n: b.n }); continue; }
    const q = gdzie(b, now), m = miejsce(b.id);
    for (const p of room.p.values()) {
      if (!p.alive || p.dead || p.npc || p.left || now - b.t0 < (b.od === p.pid ? WLASCICIEL : INNI)) continue;
      const dy = q[1] - p.y; if (dy < -0.6 || dy > 1.5 || Math.hypot(q[0] - p.x, q[2] - p.z) > ZASIEG || wMiejscu(p, m)) continue;
      daj(room, p, b, false, now, out); break;
    }
  }
}
export function klawisz(room, p, m, now, out) {
  if (!room.bron || !p.alive || p.dead) return;
  const masz = () => out(p.pid, { t: 'bi', owned: [...p.owned] });
  if (m.t === 'bg') { if (!wyrzuc(room, p, WIDS[m.w | 0], now, out)) masz(); return; }
  if (now - (p.eT || -9) < 0.15) return; p.eT = now;
  const b = room.bron.get(m.n | 0); if (!b || now - b.t0 < INNI) return;
  const q = gdzie(b, now), oko = [p.x, MECZ.EYE(p), p.z], d = [q[0] - oko[0], q[1] + 0.12 - oko[1], q[2] - oko[2]], L = Math.hypot(...d) || 1, f = kierunek(p);
  if (L > SIEGA_E + 0.3 || (d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / L < 0.75) return;          // za daleko albo gracz na nią nie patrzy
  if (rayGrid(room.map, oko, d.map((v) => v / L), L) < L - 0.12) return;                             // przez ścianę
  const stara = wMiejscu(p, miejsce(b.id)), wReku = !!stara && WIDS[p.w] === stara;
  if (stara) wyrzuc(room, p, stara, now, out);
  daj(room, p, b, wReku, now, out);
}
