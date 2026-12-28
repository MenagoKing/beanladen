// Bot do trybu „Z botem” (1 na 1). Na każdą rundę wybiera drogę przez mapę i przystaje na niej, żeby pilnować przejścia,
// widzi w stożku przed sobą, słyszy strzały i bieg, szuka przeciwnika tam, gdzie go ostatnio widział albo słyszał,
// a ranny lub przy przeładowaniu chowa się za osłoną. Chodzi tą samą fizyką co gracz (ruch.js) po siatce mapy (siatka.js).
// Moduł nie zna three.js ani dźwięku: gra podaje haki i rysuje postać z pól bota.
import { RUCH, CIALO, krokRuchu, nowyRuch } from './ruch.js';
import { siatkaMapy, drogiMapy, najblizszy, droga, prosto, widac } from './siatka.js';

const rnd = (a = 0, b = 1) => a + Math.random() * (b - a), los = (l) => l[(Math.random() * l.length) | 0];
const obrot = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// trudność: mnożniki czasu reakcji, rozrzutu, szansy na głowę i przerw między seriami
export const TRUDNOSC = { easy: { react: 1.7, err: 1.7, head: 0.5, gap: 1.35 }, normal: { react: 1, err: 1, head: 1, gap: 1 }, hard: { react: 0.62, err: 0.6, head: 1.6, gap: 0.75 } };
// sposób strzelania: długość serii, przerwa między seriami, dodatkowa chwila na wycelowanie
const STRZELA = { auto: { seria: [4, 8], przerwa: [0.14, 0.3], celuje: 0 }, pojedynczo: { seria: [1, 1], przerwa: [0.28, 0.48], celuje: 0.05 } };
const OKO = 1.4, GLOWA = 1.56, TULOW = 1.03;                 // oczy bota oraz głowa i tułów celu (Ziarek w meczu: 1,78 m)
const plask = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Ile z przeciwnika trafia promień: { t, glowa } albo null. u: {pos, kuca (0..1)}
function wPostac(o, d, u) {
  const w = 1.62 * CIALO.wys - 0.3 * (u.kuca || 0), P = u.pos;
  const box = (r, y0, y1) => { let a = 0, b = Infinity;
    for (const [oo, dd, lo, hi] of [[o.x, d.x, P.x - r, P.x + r], [o.y, d.y, P.y + y0, P.y + y1], [o.z, d.z, P.z - r, P.z + r]]) {
      if (Math.abs(dd) < 1e-12) { if (oo < lo || oo > hi) return Infinity; continue; } let u0 = (lo - oo) / dd, u1 = (hi - oo) / dd; if (u0 > u1) [u0, u1] = [u1, u0]; if (u0 > a) a = u0; if (u1 < b) b = u1; if (a > b) return Infinity; }
    return a; };
  const g = box(0.24, w - 0.44, w), t = box(0.38, 0, w - 0.42);
  return g === Infinity && t === Infinity ? null : { t: Math.min(g, t), glowa: g <= t };
}

/**
 * haki: strzal({ skad, dokad, obrazenia, glowa }) – strzał bota (obrażenia 0 = pudło), krok(pos), przeladowanie(pos)
 * bron: { id, auto, rpm, dmg, head, mag, reload }
 */
export function createBot(haki) {
  const B = { pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, hp: 100, onGround: true, ruch: nowyRuch(), tryb: 'idle', kick: 0, przeladowuje: 0 };
  const cialo = { pos: B.pos, vel: B.vel, yaw: 0, onGround: true, ruch: B.ruch }, sw = { blisko: null, drabiny: [], wrogowie: [] };
  let G = null, drogi = [], dom = 0, W = null, S = STRZELA.auto, T = TRUDNOSC.normal, ai = null, ostatniaWygrana = -1, faza = 0;

  // początek rundy: mapa, start (0 / 1), broń, trudność; wszystko od nowa
  B.runda = ({ mapa, start, bron, trudnosc }) => {
    G = siatkaMapy(mapa); drogi = drogiMapy(G); dom = start; W = bron; S = bron.auto ? STRZELA.auto : STRZELA.pojedynczo; T = TRUDNOSC[trudnosc] || TRUDNOSC.normal;
    const s = mapa.spawns[start] || mapa.spawns[0]; Object.assign(B.pos, { x: s.x, y: s.y || 0, z: s.z }); Object.assign(B.vel, { x: 0, y: 0, z: 0 }); Object.assign(B.ruch, nowyRuch());
    cialo.onGround = true; sw.blisko = G.T.blisko; B.yaw = s.yaw || 0; B.pitch = 0; B.tryb = 'idle'; B.kick = 0; B.przeladowuje = 0;
    ai = { droga: null, etap: -1, cel: null, sciezka: [], postoj: 0, look: null, potem: 'etap', powt: 0, widzi: 0, zgubiony: 99, ostatnio: null, slyszal: null, nowyDzwiek: false, alarm: 0,
      cd: 0, mag: W.mag, przel: 0, seria: 0, dlSerii: ile(), react: (rnd(0.55, 0.85) + S.celuje) * T.react, unikT: 0, unik: 1, stoi: false, utknal: 0, bestD: Infinity, brakPost: 0, wob: [0, 0], wobTo: [0, 0], wobT: 0, skrot: 0, wDrodze: 0 };
  };
  const ile = () => S.seria[0] + Math.floor(Math.random() * (S.seria[1] - S.seria[0] + 1));
  // gracz wygrał rundę w tym miejscu: bot częściej wraca na tę drogę
  B.przegralTu = (p) => { ostatniaWygrana = drogi.length ? naKtorej(p) : -1; };
  const naKtorej = (p) => { let b = 0, bd = Infinity; drogi.forEach((d, i) => { const k = Math.min(...d.punkty.concat(d.srodek).map((q) => plask(q, p) + Math.abs(q.y - (p.y || 0)))); if (k < bd) { bd = k; b = i; } }); return b; };
  // głośny dźwięk gracza w zasięgu (m): bot idzie to sprawdzić
  B.slyszy = (p, zasieg) => { if (!ai || B.tryb === 'idle' || plask(p, B.pos) > zasieg) return; ai.slyszal = { x: p.x, y: p.y, z: p.z }; ai.nowyDzwiek = true; };
  // trafiony: odwraca się w stronę strzelca
  B.trafiony = (skad) => { if (!ai) return; ai.alarm = 3; ai.ostatnio = { x: skad.x, y: skad.y, z: skad.z }; ai.zgubiony = 0; ai.look = ai.ostatnio; };

  // ---------- drogi ----------
  const etapP = (d, e) => { const l = drogi[d].punkty, i = Math.min(e, l.length - 1); return l[dom === 0 ? i : l.length - 1 - i]; };
  function idz(p, tryb, kara) {
    const a = najblizszy(G, B.pos), b = najblizszy(G, p); ai.sciezka = a < 0 || b < 0 ? [] : [G.P[a], ...droga(G, a, b, kara).map((n) => G.P[n])];
    ai.cel = b >= 0 ? G.P[b] : null; B.tryb = tryb; ai.utknal = 0; ai.bestD = Infinity; ai.brakPost = 0; ai.skrot = 0; ai.wDrodze = 0;
  }
  function poSciezce(dt) {                                  // kierunek do następnego punktu; skraca drogę, gdy dalej da się przejść po prostej
    ai.skrot -= dt;
    if (ai.skrot <= 0) { ai.skrot = 0.12; let n = 0; while (ai.sciezka.length > 1 && n++ < 6 && prosto(G, B.pos, ai.sciezka[1])) ai.sciezka.shift(); }
    while (ai.sciezka.length) { const w = ai.sciezka[0], x = w.x - B.pos.x, z = w.z - B.pos.z, L = Math.hypot(x, z); if (L > 0.3) return { x: x / L, z: z / L }; ai.sciezka.shift(); ai.skrot = 0; }
    return null;
  }
  function wybierzDroge() {
    if (!drogi.length) return -1; const w = drogi.map((_, i) => 1 + (i === ostatniaWygrana ? 0.55 : 0)); let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; } return 0;
  }
  function nastepnyEtap() {
    if (!drogi.length) { const p = los(G.P); if (p) idz(p, 'idzie'); return; }
    if (ai.droga == null) ai.droga = wybierzDroge();
    const ost = drogi[0].punkty.length;
    if (ai.etap >= 1 && ai.etap < ost - 2 && drogi.length > 1 && Math.random() < 0.22) ai.droga = (ai.droga + 1 + ((Math.random() * (drogi.length - 1)) | 0)) % drogi.length;   // czasem w połowie zmienia drogę
    if (++ai.etap >= ost) {                                 // koniec drogi: przeszukuje stronę przeciwnika
      const d = dom === 0 ? [G.dB, G.dA] : [G.dA, G.dB]; let n = -1; for (let i = 0; i < 30 && n < 0; i++) { const k = (Math.random() * G.P.length) | 0; if (d[0][k] < d[1][k] - 3) n = k; }
      if (n >= 0) { ai.droga = naKtorej(G.P[n]); ai.etap = 2; idz(G.P[n], 'idzie'); return; } ai.etap = 1;
    }
    idz(etapP(ai.droga, ai.etap), 'idzie');
  }
  // najbliższe miejsce, którego przeciwnik nie widzi (najlepiej z dala od niego)
  function zaOslone(u) {
    const th = u && !u.martwy ? u.pos : ai.ostatnio; if (!th) return false;
    const oko = { x: th.x, y: th.y + OKO, z: th.z }, i0 = Math.round(B.pos.x * 2), j0 = Math.round(B.pos.z * 2), kand = [];
    for (let a = -18; a <= 18; a += 2) for (let b = -18; b <= 18; b += 2) for (const n of G.komorki.get(G.klucz(i0 + a, j0 + b)) || []) { const p = G.P[n], d = plask(p, B.pos); if (d >= 1.5 && d <= 9 && Math.abs(p.y - B.pos.y) < 2) kand.push([d - plask(p, th) * 0.35, p]); }
    kand.sort((a, b) => a[0] - b[0]);
    for (const [, p] of kand.slice(0, 90)) if (!widac(G, oko, { x: p.x, y: p.y + 1.3, z: p.z })) {
      const mem = new Map(); idz(p, 'kryje', (n) => { let v = mem.get(n); if (v == null) { const q = G.P[n]; v = plask(q, B.pos) < 14 && widac(G, oko, { x: q.x, y: q.y + 1.3, z: q.z }) ? 8 : 0; mem.set(n, v); } return v; }); return true; }
    return false;
  }
  function naMiejscu() {
    const byl = B.tryb; B.tryb = 'pilnuje';
    if (byl === 'kryje') { ai.postoj = Math.max(ai.przel + 0.2, rnd(0.8, 1.5)); ai.potem = 'goni'; ai.look = ai.ostatnio; }
    else if (byl === 'goni') { ai.postoj = rnd(0.8, 1.8); ai.potem = 'szuka'; ai.look = drogi.length ? etapP(ai.droga == null ? naKtorej(B.pos) : ai.droga, 9) : null; }
    else { ai.postoj = ai.etap <= 1 ? rnd(1.4, 3.4) : rnd(0.6, 1.8); ai.potem = 'etap'; ai.look = drogi.length ? patrzDalej() : null; }
  }
  // pilnuje najdalszego miejsca na dalszej drodze, które stąd widać (a nie ściany przed sobą)
  function patrzDalej() {
    const cel = etapP(ai.droga, ai.etap + 1), a = najblizszy(G, B.pos), b = najblizszy(G, cel), tr = droga(G, a, b), oko = { x: B.pos.x, y: B.pos.y + OKO, z: B.pos.z };
    for (let i = tr.length - 1; i > 2; i -= 3) { const p = G.P[tr[i]]; if (widac(G, oko, { x: p.x, y: p.y + 1.1, z: p.z })) return p; } return cel;
  }
  function dalej() {
    if (ai.potem === 'goni' && ai.ostatnio && ai.zgubiony < 12) { idz(ai.ostatnio, 'goni'); return; }
    if (ai.potem === 'szuka') {                             // rozgląda się po okolicy, raczej bliżej startu przeciwnika
      const wr = dom === 0 ? G.dB : G.dA, pula = []; for (let i = 0; i < 60; i++) { const n = (Math.random() * G.P.length) | 0, d = plask(G.P[n], B.pos); if (d > 3 && d < 11 && Math.abs(G.P[n].y - B.pos.y) < 3) pula.push(n); }
      ai.potem = 'etap'; if (drogi.length) ai.droga = naKtorej(B.pos); ai.etap = Math.max(ai.etap, 2); if (wr) pula.sort((a, b) => wr[a] - wr[b]);
      if (pula.length) { idz(G.P[pula[(Math.random() * Math.min(4, pula.length)) | 0]], 'idzie'); return; }
    }
    nastepnyEtap();
  }

  // ---------- klatka: u = przeciwnik {pos, vel, kuca, martwy}, gra = trwa runda ----------
  B.krok = (dt, u, gra) => {
    if (!ai) return; const oko = { x: B.pos.x, y: B.pos.y + OKO, z: B.pos.z }, czynny = gra && !u.martwy;
    ai.alarm = Math.max(0, ai.alarm - dt); B.kick = Math.max(0, B.kick - dt * 8);
    if (czynny && ai.przel > 0) { ai.przel -= dt; if (ai.przel <= 0) ai.mag = W.mag; } B.przeladowuje = ai.przel > 0 ? 1 : 0;
    const dx = u.pos.x - B.pos.x, dz = u.pos.z - B.pos.z, dist = Math.hypot(dx, dz) || 1, przod = (-Math.sin(B.yaw) * dx - Math.cos(B.yaw) * dz) / dist;
    const kuca = u.kuca || 0, gl = { x: u.pos.x, y: u.pos.y + GLOWA - 0.27 * kuca, z: u.pos.z }, tu = { x: u.pos.x, y: u.pos.y + TULOW - 0.2 * kuca, z: u.pos.z };
    const widzi = czynny && (przod > 0.2 || dist < 5 || ai.alarm > 0 || ai.widzi > 0) && (widac(G, oko, gl) || widac(G, oko, tu));
    if (widzi) { if (ai.widzi === 0) ai.react = (rnd(0.15, 0.27) + (przod < 0.42 ? 0.1 : 0)) * T.react; ai.widzi += dt; ai.zgubiony = 0; ai.ostatnio = { x: u.pos.x, y: u.pos.y, z: u.pos.z }; }
    else if (czynny) { ai.widzi = 0; ai.zgubiony += dt; }

    let v = 0, kier = null, look = null;
    if (!czynny) { if (!gra) B.tryb = 'idle'; }
    else {
      if (B.tryb === 'idle') nastepnyEtap();
      if (ai.nowyDzwiek) {                                   // z bliska idzie sprawdzić, z daleka czasem tylko się odwraca
        ai.nowyDzwiek = false;
        if (!widzi && B.tryb !== 'kryje') { ai.ostatnio = ai.slyszal; ai.zgubiony = Math.min(ai.zgubiony, 1); if (B.tryb === 'goni' && ai.cel && plask(ai.cel, ai.slyszal) < 2) { /* już tam idzie */ } else if (plask(ai.slyszal, B.pos) < 22 || Math.random() < 0.5) idz(ai.slyszal, 'goni'); else ai.look = ai.slyszal; }
      }
      if (widzi && ai.widzi > 0.08) {
        if (B.tryb !== 'kryje' && (ai.przel > 0 || (B.hp < 35 && dist > 6 && Math.random() < dt * 1.5))) zaOslone(u);
        if (B.tryb === 'kryje' && ai.sciezka.length) { kier = poSciezce(dt); v = 5.0; if (!kier) naMiejscu(); }
        else {
          B.tryb = 'walczy'; ai.unikT -= dt; if (ai.unikT <= 0) { ai.unik = Math.random() < 0.5 ? -1 : 1; ai.unikT = rnd(0.35, 1); ai.stoi = Math.random() < 0.4; }
          if (!ai.stoi) { kier = { x: (-dz / dist) * ai.unik, z: (dx / dist) * ai.unik }; v = 2.8; if (!bezpiecznie(kier)) { ai.unik *= -1; v = 0; } }
        }
        look = u.pos;
      } else {
        if (B.tryb === 'walczy') { B.tryb = 'pilnuje'; ai.postoj = rnd(0.5, 1.3); ai.potem = 'goni'; ai.look = ai.ostatnio; }
        if (B.tryb === 'pilnuje') { ai.postoj -= dt; look = ai.look; if (ai.mag < W.mag * 0.5 && ai.przel <= 0) przeladuj(0.3); if (ai.postoj <= 0) dalej(); }
        else { kier = poSciezce(dt); if (!kier) naMiejscu(); else v = B.tryb === 'kryje' ? 5.0 : B.tryb === 'goni' ? (ai.ostatnio && plask(ai.ostatnio, B.pos) < 6 ? 2.6 : 4.3) : 4.6; }
        if (ai.alarm > 0 && ai.ostatnio) look = ai.ostatnio;
      }
    }
    // ruch tą samą fizyką co gracz: przyspieszanie, stopnie, zeskoki, ściany, gracz jako przeszkoda
    cialo.yaw = kier ? Math.atan2(-kier.x, -kier.z) : B.yaw; sw.wrogowie = u.martwy ? [] : [u.pos];
    const we = { przod: kier && v ? 1 : 0, bok: 0, skok: false, kuc: false, chod: false, tempo: 1, cel: v / RUCH.BIEG }, n = Math.max(1, Math.ceil(dt * 60 - 1e-6)), x0 = B.pos.x, z0 = B.pos.z;
    for (let i = 0; i < n; i++) krokRuchu(cialo, we, dt / n, sw); B.onGround = cialo.onGround;
    const droga_ = Math.hypot(B.pos.x - x0, B.pos.z - z0);
    if (v && kier && B.tryb !== 'walczy') {
      ai.wDrodze += dt; if (droga_ < v * dt * 0.2 && ai.wDrodze > 0.3) ai.utknal += dt; else ai.utknal = Math.max(0, ai.utknal - dt * 0.5);
      const left = ai.cel ? plask(ai.cel, B.pos) + ai.sciezka.length * 0.05 : 0; if (left < ai.bestD - 0.25) { ai.bestD = left; ai.brakPost = 0; } else ai.brakPost += dt;
      if (ai.utknal > 0.7 || ai.brakPost > 6) {              // nowa droga, a w końcu rezygnacja z tego celu
        if (++ai.powt > 2 || !ai.cel) { ai.powt = 0; B.tryb = 'pilnuje'; ai.postoj = 0.3; ai.potem = 'etap'; } else idz(ai.cel, B.tryb);
      }
    } else if (v && droga_ < v * dt * 0.2) ai.unik *= -1;
    faza += droga_ * 1.25; if (faza > Math.PI) { faza -= Math.PI; if (v > 3) haki.krok(B.pos); }
    // obrót: na cel, na pilnowany kierunek albo w stronę marszu
    const lp = look || (kier && v ? { x: B.pos.x + kier.x, z: B.pos.z + kier.z } : null);
    if (lp) B.yaw += obrot(Math.atan2(-(lp.x - B.pos.x), -(lp.z - B.pos.z)) - B.yaw) * Math.min(1, dt * (widzi ? 18 : 7));
    const wp = widzi ? Math.atan2(tu.y + 0.15 - oko.y, dist) : look && look.y != null ? clamp(Math.atan2(look.y + 1 - oko.y, Math.max(2, plask(look, B.pos))), -0.6, 0.6) : 0; B.pitch += (wp - B.pitch) * Math.min(1, dt * 12);
    // celownik powoli pływa wokół celu, więc kolejne strzały nie lecą w to samo miejsce
    ai.wobT -= dt; if (ai.wobT <= 0) { const a = Math.random() * Math.PI * 2, r = rnd(0.004, 0.016); ai.wobTo = [Math.cos(a) * r, Math.sin(a) * r]; ai.wobT = rnd(0.35, 0.8); }
    for (const i of [0, 1]) ai.wob[i] += (ai.wobTo[i] - ai.wob[i]) * Math.min(1, dt * 5);
    ai.cd -= dt;
    if (widzi && ai.widzi > ai.react && ai.cd <= 0 && ai.przel <= 0 && Math.abs(obrot(Math.atan2(-dx, -dz) - B.yaw)) < 0.35) {
      strzel(u, gl, tu, oko, dist, v); ai.mag--; ai.seria++;
      if (ai.seria >= ai.dlSerii) { ai.seria = 0; ai.dlSerii = ile(); ai.cd = rnd(S.przerwa[0], S.przerwa[1]) * T.gap; } else ai.cd = 60 / W.rpm;
      if (ai.mag <= 0) przeladuj(0);
    }
  };
  // unik w bok tylko tam, gdzie jest podłoga (nie z dachu ani z pomostu)
  function bezpiecznie(k) { const y = G.krok(B.pos.y, B.pos.x + k.x * 0.6, B.pos.z + k.z * 0.6); return y !== null && B.pos.y - y < 0.7; }
  function przeladuj(plus) { ai.przel = W.reload + plus; ai.seria = 0; haki.przeladowanie(B.pos); }
  function strzel(u, gl, tu, oko, dist, v) {
    const c = Math.random() < 0.14 * T.head ? gl : tu, n = (x, y, z) => { const L = Math.hypot(x, y, z) || 1; return { x: x / L, y: y / L, z: z / L }; }, a = n(c.x - oko.x, c.y - oko.y, c.z - oko.z);
    const p = n(-a.z, 0, a.x), g = { x: p.y * a.z - p.z * a.y, y: p.z * a.x - p.x * a.z, z: p.x * a.y - p.y * a.x };
    // gorzej w ruchu (swoim i celu), w serii, zaraz po zauważeniu celu i do kucającego
    const swiezy = Math.max(0, 1 - (ai.widzi - ai.react) / 0.5), pv = Math.hypot(u.vel.x, u.vel.z);
    const err = (0.025 + 0.156 / Math.max(dist, 2) + ai.seria * 0.004 + (v > 0 ? 0.008 : 0) + Math.min(pv, 9) * 0.0016 + swiezy * 0.02 + ((u.kuca || 0) > 0.5 ? 0.003 : 0)) * T.err;
    const k = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * err * 1.6, X = ai.wob[0] + Math.cos(k) * r, Y = ai.wob[1] + Math.sin(k) * r;
    const d = n(a.x + p.x * X + g.x * Y, a.y + p.y * X + g.y * Y, a.z + p.z * X + g.z * Y), sciana = G.promien(oko, d, 120), h = wPostac(oko, d, u), traf = h && h.t < sciana, t = traf ? h.t : sciana;
    B.kick = 1; B.strzaly = (B.strzaly || 0) + 1; if (traf) B.trafienia = (B.trafienia || 0) + 1;
    haki.strzal({ skad: oko, dokad: { x: oko.x + d.x * t, y: oko.y + d.y * t, z: oko.z + d.z * t }, obrazenia: traf ? Math.round(W.dmg * (h.glowa ? W.head : 1)) : 0, glowa: !!(traf && h.glowa) });
  }
  B.stan = () => ({ ...ai, tryb: B.tryb });
  return B;
}
