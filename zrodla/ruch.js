// Ruch gracza: jedna fizyka dla gry (index.html), bota (bot.js), serwera (mecz.mjs: limity) i testów (narzedzia/test-ruchu.mjs).
// Bieg jest domyślny, Shift = ciche chodzenie, Ctrl / C = kucanie, a kucnięcie w biegu = ślizg (zużywa staminę).
// Skok tylko po nowym wciśnięciu i tylko z ziemi; w powietrzu można lekko skręcać, ale nie da się rozpędzić.
// Moduł nie zna three.js: pozycja i prędkość to zwykłe {x, y, z}, bryły mapy to {minX, maxX, minZ, maxZ, bottom, top}.
export const RUCH = {
  R: 0.34, STOPIEN: 0.55, G: 20,                        // połowa szerokości gracza (kwadrat; przy 0,38 nie mieścił się na schody Magazynu BL), najwyższy stopień, grawitacja
  BIEG: 7.2, CHOD: 0.52, KUC: 0.36,                     // m/s; mnożniki chodzenia i kucania
  SKOK: 8.0,                                            // prędkość wybicia: ok. 1,6 m w górę
  TARCIE: 7, TARCIE_SLIZG: 0.6, PRZYSP: 12, PRZYSP_POW: 11, POW_MAX: 0.95, V_LIMIT: 24,
  SLIZG_T: 0.85, SLIZG_V: 2.6, SLIZG_CD: 0.3, SLIZG_BUF: 0.35, SLIZG_MIN: 4.2, SLIZG_PROG: 0.75,
  STAM_KOSZT: 0.34, STAM_WZROST: 0.22, STAM_PRZERWA: 0.8,   // pełny pasek = trzy ślizgi (ostatni ledwo), wraca po chwili
  WYS: 1.75, WYS_KUC: 1.35,                             // wysokość kolizji: Ziarek ma 1,62 m, w przysiadzie głowa jest na ok. 1,35 m
  WROG_R: 0.42, WROG_H: 1.78,                           // przeciwnik jest pełną bryłą: nie da się przez niego przejść
  PUSTE: 1.06,                                          // puste ręce (serwer Test po wyrzuceniu broni): jak z pistoletem
  WSPIN: 8,                                             // m/s: najszybsze wchodzenie po stopniach (jeden stopień od razu, następny po chwili); serwer przyjmuje niewiele więcej (UP_V w mecz.mjs)
  DRABINA: 4, KROK: 1 / 120,                          // m/s; fizyka liczona krokami najwyżej 1/120 s
};
const EPS = 1e-4;
// postać w meczu jest szersza i wyższa niż model z lobby (1,62 m → 1,78 m), żeby było ją widać z daleka; wysokość oczu zostaje.
// Te same mnożniki biorą: wygląd (postac.js), strefy trafień bota (bot.js) i serwera (mecz.mjs).
export const CIALO = { szer: 1.22, wys: 1.1 };
// prędkość z bronią w ręku: bieg i mnożnik przy celowaniu (karabin / pistolet / snajperka / strzelba)
const KLASY = { karabin: [1, 0.72], pistolet: [1.06, 0.85], snajperka: [0.92, 0.55], strzelba: [0.97, 0.75] };
const KLASA_BRONI = { ak47: 'karabin', m4a1s: 'karabin', glock: 'pistolet', usps: 'pistolet' };
export function tempoBroni(id, st) {                      // [mnożnik biegu, mnożnik przy celowaniu]
  const k = KLASA_BRONI[id] || (st && st.bolt ? 'snajperka' : st && st.pellets > 1 ? 'strzelba' : 'karabin');
  return KLASY[k];
}
export const NAJSZYBSZA = Math.max(...Object.values(KLASY).map((k) => k[0]));

// ---------- bryły w siatce ----------
// zwraca funkcję blisko(x0, z0, x1, z1) -> bryły, które mogą zachodzić na prostokąt
export function siatkaBryl(lista) {
  const C = 3, komorki = new Map(), znak = new Int32Array(lista.length); let nr = 0;
  const klucz = (i, j) => (i + 2048) * 4096 + (j + 2048), og = (v) => Math.max(-2000, Math.min(2000, Math.floor(v / C)));
  lista.forEach((b, n) => { for (let i = og(b.minX); i <= og(b.maxX); i++) for (let j = og(b.minZ); j <= og(b.maxZ); j++) { const k = klucz(i, j), l = komorki.get(k); if (l) l.push(n); else komorki.set(k, [n]); } });
  return (x0, z0, x1, z1) => {
    const out = []; nr++;
    for (let i = og(x0); i <= og(x1); i++) for (let j = og(z0); j <= og(z1); j++) { const l = komorki.get(klucz(i, j)); if (l) for (const n of l) if (znak[n] !== nr) { znak[n] = nr; out.push(lista[n]); } }
    return out;
  };
}
const spod = (b) => (b.bottom == null ? -1e9 : b.bottom);
// dr: drabina, po której idzie gracz – wystająca nad nią krawędź podestu go nie zatrzymuje
function zajete(S, x, y, z, h, dr) {
  const R = RUCH.R, out = [];
  for (const b of S.blisko(x - R, z - R, x + R, z + R)) {
    if (x + R > b.minX + EPS && x - R < b.maxX - EPS && z + R > b.minZ + EPS && z - R < b.maxZ - EPS && y + h > spod(b) + EPS && y < b.top - EPS && !(dr && spod(b) > dr.y0 + 1.2 && b.top < dr.y1 + 0.2)) out.push(b);
  }
  return out;
}
export const wolne = (S, x, y, z, h = RUCH.WYS) => zajete(S, x, y, z, h).length === 0;
// najwyższa podłoga pod stopami, najwyżej max niżej; null = dalej jest tylko spadek
export function podloga(S, x, y, z, max) {
  const R = RUCH.R; let top = y <= max + EPS ? 0 : null;
  for (const b of S.blisko(x - R, z - R, x + R, z + R)) {
    if (x + R > b.minX + EPS && x - R < b.maxX - EPS && z + R > b.minZ + EPS && z - R < b.maxZ - EPS && b.top <= y + EPS && b.top >= y - max && (top === null || b.top > top)) top = b.top;
  }
  return top;
}

// ---------- stan ----------
export const nowyRuch = () => ({ kuca: false, wys: RUCH.WYS, slizgT: 0, slizgCD: 0, slizgBuf: 0, airT: 0, stamina: 1, stamPrzerwa: 0, stamBrak: 0, skokTrzym: false, bylaZiemia: false, dip: 0, upadek: 0, drabina: false, skoczyl: false, przeszedl: 0, wspial: 0 });
export function zerujRuch(p) { Object.assign(p.ruch, nowyRuch()); p.onGround = true; }

function przesun(p, S, os, d, dr) {
  if (d === 0) return;
  const r = p.ruch, P = p.pos, R = RUCH.R, H = r.wys, od = P[os]; P[os] += d;
  const hits = zajete(S, P.x, P.y, P.z, H, dr);
  // na raz najwyżej jeden stopień: bez tego w narożniku dwóch stopni albo na stromych schodach gracz wskakiwał o metr i więcej w jednej klatce
  let czeka = false; const wejdz = (top) => { const w = top - P.y; if (r.wspial + w > RUCH.STOPIEN + 2 * EPS) { czeka = true; return false; } r.wspial += w; P.y = top + EPS; return true; };
  if (os !== 'y' && r.bylaZiemia && hits.length) {      // wejście na stopień: liczy się najwyższa z brył, w które wchodzimy
    const top = Math.max(...hits.map((b) => b.top)), w = top - P.y;
    if (w > 0 && w <= RUCH.STOPIEN && wolne(S, P.x, top + EPS, P.z, H) && wejdz(top)) return;
  }
  const sciana = os !== 'y' && hits.some((b) => b.top - P.y > RUCH.STOPIEN);
  let lim = null; const bierz = (t) => { lim = lim === null ? t : d > 0 ? Math.min(lim, t) : Math.max(lim, t); };
  for (const b of hits) {
    if (os === 'y') bierz(d < 0 ? b.top : spod(b) - H - EPS);
    else {
      const w = b.top - P.y;
      if (!sciana && r.bylaZiemia && w > 0 && w <= RUCH.STOPIEN && wolne(S, P.x, b.top + EPS, P.z, H) && wejdz(b.top)) continue;
      const lo = os === 'x' ? b.minX : b.minZ, hi = os === 'x' ? b.maxX : b.maxZ;
      bierz(d > 0 ? lo - R - 2 * EPS : hi + R + 2 * EPS);
    }
  }
  if (lim !== null) {                                    // odepchnięcie nigdy nie cofa za miejsce sprzed ruchu
    P[os] = d > 0 ? Math.max(lim, od) : Math.min(lim, od); if (!czeka) p.vel[os] = 0;     // czekanie na następny stopień nie zabiera rozpędu
    if (os === 'y' && d < 0) p.onGround = true;
  }
  if (os === 'y' && P.y < 0) { P.y = 0; if (p.vel.y < 0) p.vel.y = 0; p.onGround = true; }
}
function tarcie(v, f, dt) {
  const sp = Math.hypot(v.x, v.z);
  if (sp < 0.05) { v.x = v.z = 0; return; }
  const k = Math.max(sp - Math.max(sp, 3) * f * dt, 0) / sp; v.x *= k; v.z *= k;
}
function rozpedz(v, wx, wz, cel, a, dt) {
  const add = cel - (v.x * wx + v.z * wz); if (add <= 0) return;
  const k = Math.min(a * dt * cel, add); v.x += k * wx; v.z += k * wz;
}
function wPowietrzu(v, wx, wz, cel, dt) {
  const przed = Math.hypot(v.x, v.z), add = Math.min(cel, RUCH.POW_MAX) - (v.x * wx + v.z * wz); if (add <= 0) return;
  const k = Math.min(RUCH.PRZYSP_POW * cel * dt, add); v.x += k * wx; v.z += k * wz;
  const po = Math.hypot(v.x, v.z), lim = Math.max(przed, RUCH.POW_MAX); if (po > lim) { v.x *= lim / po; v.z *= lim / po; }
}
function odepchnij(p, S, wrogowie) {
  const need = RUCH.R + RUCH.WROG_R, P = p.pos, H = p.ruch.wys;
  for (const w of wrogowie) {
    if (P.y >= w.y + RUCH.WROG_H - 0.05 || P.y + H <= w.y + 0.05) continue;
    let dx = P.x - w.x, dz = P.z - w.z, d = Math.hypot(dx, dz); if (d >= need) continue;
    const zaw = d < 1e-4; if (zaw) { dx = Math.sin(p.yaw); dz = Math.cos(p.yaw); d = 1; }   // dokładnie w sobie: wypchnij za siebie
    const nx = dx / d, nz = dz / d, push = need - Math.min(d, need);
    if (wolne(S, P.x + nx * push, P.y, P.z + nz * push, H)) { P.x += nx * push; P.z += nz * push; }
    else if (wolne(S, P.x + nx * push, P.y, P.z, H)) P.x += nx * push;
    else if (wolne(S, P.x, P.y, P.z + nz * push, H)) P.z += nz * push;
    const vn = p.vel.x * nx + p.vel.z * nz; if (vn < 0) { p.vel.x -= vn * nx; p.vel.z -= vn * nz; }
  }
}

const przyDrabinie = (l, P, R = RUCH.R + 0.08) => P.x > l.x0 - R && P.x < l.x1 + R && P.z > l.z0 - R && P.z < l.z1 + R && P.y >= l.y0 - 0.1 && P.y < l.y1 - 0.05;

// Jeden krok fizyki. p: {pos, vel, yaw, onGround, ruch: nowyRuch()}
// we: {przod, bok (-1..1), skok, kuc, chod, tempo (mnożnik broni), cel (mnożnik broni i celowania razem)}
// S: {blisko: siatkaBryl(...), drabiny: [{x0,y0,z0,x1,y1,z1,nx,nz}] (n = w stronę, z której się wchodzi), wrogowie: [{x,y,z}]}
export function krokRuchu(p, we, dt, S) {
  const r = p.ruch, v = p.vel, P = p.pos;
  const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
  let wx = -sy * we.przod + cy * we.bok, wz = -cy * we.przod - sy * we.bok; let wl = Math.hypot(wx, wz); if (wl > 0) { wx /= wl; wz /= wl; }
  const hs = Math.hypot(v.x, v.z), tempo = we.tempo || 1;
  r.airT = p.onGround ? 0 : r.airT + dt; r.wspial = Math.max(0, r.wspial - RUCH.WSPIN * dt);
  if (we.kuc && !r.kuca) { r.kuca = true; r.wys = RUCH.WYS_KUC; r.slizgBuf = RUCH.SLIZG_BUF; }
  else if (!we.kuc && r.kuca && wolne(S, P.x, P.y, P.z, RUCH.WYS)) {
    r.kuca = false; r.wys = RUCH.WYS; if (r.slizgT > 0) r.slizgCD = RUCH.SLIZG_CD; r.slizgT = 0; r.slizgBuf = 0;
  }
  const bieg = RUCH.BIEG * tempo, ziemia = p.onGround || (r.airT < 0.12 && v.y <= 0.5);
  if (r.slizgT <= 0) { r.stamPrzerwa += dt; if (r.stamPrzerwa > RUCH.STAM_PRZERWA) r.stamina = Math.min(1, r.stamina + RUCH.STAM_WZROST * dt); }
  // ślizg: kucnięcie w biegu; wciśnięte w powietrzu czeka na lądowanie
  if (r.kuca && r.slizgBuf > 0 && r.slizgT <= 0 && ziemia && hs > Math.max(RUCH.SLIZG_MIN, bieg * RUCH.SLIZG_PROG)) {
    if (r.stamina < RUCH.STAM_KOSZT) { r.stamBrak = 0.5; r.slizgBuf = 0; }
    else if (r.slizgCD <= 0) { r.slizgT = RUCH.SLIZG_T; r.slizgBuf = 0; const k = (hs + RUCH.SLIZG_V) / hs; v.x *= k; v.z *= k; r.stamina -= RUCH.STAM_KOSZT; r.stamPrzerwa = 0; }
  }
  if (r.stamBrak > 0) r.stamBrak -= dt;
  if (ziemia) r.slizgBuf -= dt;
  if (r.slizgT > 0) { r.slizgT -= dt; if (r.slizgT <= 0) r.slizgCD = RUCH.SLIZG_CD; } else r.slizgCD -= dt;

  const cel = RUCH.BIEG * (we.cel || tempo) * (r.kuca && r.slizgT <= 0 ? RUCH.KUC : we.chod && !we.kuc ? RUCH.CHOD : 1);
  let skoczyl = false; const skok = we.skok && !r.skokTrzym; r.skokTrzym = !!we.skok;
  if (skok && p.onGround && !r.kuca) {
    if (hs > bieg) { v.x *= bieg / hs; v.z *= bieg / hs; }   // z rozpędu (np. po ślizgu) skok idzie najwyżej z prędkością biegu
    v.y = RUCH.SKOK; p.onGround = false; skoczyl = true;
  }
  r.skoczyl = skoczyl;
  // drabina (mapy BEANLADEN): wystarczy na nią wejść. Gracz łapie ją, gdy idzie w jej stronę (z ziemi albo w skoku) lub cofa się na nią z góry;
  // potem przód albo skok = w górę, tył = w dół, a ciało samo trzyma się środka szczebli. Puszcza: bok, odejście tyłem do drabiny, ziemia.
  r.drabina = false; let D = (S.drabiny || []).find((l) => przyDrabinie(l, P)) || null, pion = 0;
  if (D) {
    const nx = D.nx || 0, nz = D.nz || 0, idzie = -(wx * nx + wz * nz), patrzy = sy * nx + cy * nz;   // 1 = prosto w drabinę, -1 = od niej
    if (p.onGround) r.trzyma = false;
    if (idzie > 0.5 || (!p.onGround && we.przod < 0 && patrzy > 0.5)) r.trzyma = true;
    if (r.trzyma && we.przod > 0 && patrzy < -0.26) r.trzyma = false;
    if (!r.trzyma) D = null;
    else {
      pion = we.przod > 0 || we.skok || idzie > 0.5 ? 1 : we.przod < 0 ? -1 : 0;
      if (pion) {
        const s0 = ((D.x0 + D.x1) / 2 - P.x) * nz * nz + ((D.z0 + D.z1) / 2 - P.z) * nx * nx, luz = Math.max(0, (nz ? D.x1 - D.x0 : D.z1 - D.z0) / 2 - RUCH.R), sr = Math.sign(s0) * Math.max(0, Math.abs(s0) - luz), vb = Math.max(-2.5, Math.min(2.5, sr * 8));   // do środka szczebli
        if (pion > 0) { wx = -nx; wz = -nz; wl = 1; } else { wx = wz = 0; wl = 0; }
        if (nz) v.x = vb; else v.z = vb; if (pion < 0) { if (nz) v.z = 0; else v.x = 0; }   // w dół: bez rozpędu, z którym zszedł z krawędzi
      }
    }
  } else r.trzyma = false;
  if ((p.onGround && !skoczyl) || D) { tarcie(v, r.slizgT > 0 ? RUCH.TARCIE_SLIZG : RUCH.TARCIE, dt); if (r.slizgT <= 0 && wl > 0) rozpedz(v, wx, wz, cel, RUCH.PRZYSP, dt); }
  else if (wl > 0) wPowietrzu(v, wx, wz, cel, dt);
  const hs2 = Math.hypot(v.x, v.z); if (hs2 > RUCH.V_LIMIT) { v.x *= RUCH.V_LIMIT / hs2; v.z *= RUCH.V_LIMIT / hs2; }
  v.y -= RUCH.G * dt;
  if (D && !(p.onGround && pion <= 0)) { r.drabina = true; v.y = pion * RUCH.DRABINA; }

  const vy = v.y, px = P.x, pz = P.z; r.bylaZiemia = p.onGround;
  const dr = r.drabina ? D : null; przesun(p, S, 'x', v.x * dt, dr); przesun(p, S, 'z', v.z * dt, dr);
  if (dr && !przyDrabinie(dr, P) && !wolne(S, P.x, P.y, P.z, r.wys)) { P.x = px; P.z = pz; v.x = v.z = 0; }   // z głową w podeście nie da się zejść z drabiny w bok
  if (S.wrogowie && S.wrogowie.length) odepchnij(p, S, S.wrogowie);
  p.onGround = false;
  przesun(p, S, 'y', v.y * dt, dr);
  if (!p.onGround && r.bylaZiemia && !skoczyl && !r.drabina && v.y <= 0) {   // zejście ze stopnia: zostań na ziemi
    const top = podloga(S, P.x, P.y, P.z, RUCH.STOPIEN); if (top !== null) { P.y = top; v.y = 0; p.onGround = true; }
  }
  if (p.onGround && !r.bylaZiemia && !r.drabina) {
    if (vy < -4 && !r.kuca) { v.x *= 0.7; v.z *= 0.7; }     // lądowanie wyhamowuje (poza lądowaniem w ślizg)
    if (vy < -6) { r.dip = Math.min(0.22, -vy * 0.018) * (r.kuca && r.slizgBuf > 0 ? 0.35 : 1); r.upadek = Math.max(r.upadek, -vy); }
  }
  r.przeszedl = Math.hypot(P.x - px, P.z - pz);
}
// cała klatka: kroki najwyżej 1/120 s
export function ruszaj(p, we, dt, S) {
  const n = Math.max(1, Math.ceil(dt / RUCH.KROK - 1e-9)); for (let i = 0; i < n; i++) krokRuchu(p, we, dt / n, S);
}
// jak szybko wygasa prędkość po puszczeniu klawiszy (dla animacji nóg: droga hamowania = prędkość / wynik)
export function hamowanie(v) { const m = RUCH.TARCIE; return v < 0.05 ? 25 : Math.min(25, v / (v > 3 ? (v - 3) / m + 1.5 / m : v * v / (6 * m))); }
