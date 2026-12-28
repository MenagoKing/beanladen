// Arena treningowa: do 20 postaci-celów na wybranej mapie, a gracz chodzi po niej swobodnie. Ustawienia (liczba, odległość, strony, ruch, HP,
// czas powrotu…) są w lobby i w grze pod B, statystyki na górze ekranu. Miejsca celów to punkty, do których da się dojść
// (siatka.js), a na Strzelnicy – jej własne punkty (map.targets).
//
// Haki: player, enemies(ile) → lista celów (dorabia brakujące), pose(e, dt), stepDeath(e, dt), clear(e), flash(e, k), resetKills(), swiatlo(wl),
//       wznow(), pauza(). Strzał: onShot(trafił), onKill(głowa), obrazenia(ile, głowa).
import { t as tr } from './lobby-ui.js';
import { siatkaMapy, widac } from './siatka.js';

const rnd = (a = 0, b = 1) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), kat = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const DOMYSLNE = { count: 8, dist: 'mixed', sides: 'all', move: 'stand', hp: 'normal', respawn: 1, face: true, relocate: true, headOnly: false, infAmmo: true };
const WYBOR = { sides: ['front', 'fs', 'all'], dist: ['near', 'mid', 'far', 'mixed'], move: ['stand', 'strafe', 'adad'], hp: ['one', 'normal', 'tank'] };
const ODL = { near: [3, 18], mid: [18, 26], far: [26, 99], mixed: [3, 99] }, KLUCZ = 'fasolka-trening';

// ustawienia wspólne dla lobby i gry (localStorage); nieznane wartości wracają do domyślnych
export const TR = { ...DOMYSLNE };
try { const z = JSON.parse(localStorage.getItem(KLUCZ) || '{}'); for (const k in DOMYSLNE) if (typeof z[k] === typeof DOMYSLNE[k] && (!WYBOR[k] || WYBOR[k].includes(z[k]))) TR[k] = z[k]; } catch { /* domyślne */ }
TR.count = clamp(Math.round(TR.count) || 8, 1, 20); TR.respawn = clamp(+TR.respawn || 1, 0.3, 3);
export const zapiszTR = () => { try { localStorage.setItem(KLUCZ, JSON.stringify(TR)); } catch { /* bez zapisu */ } };

const CSS = `
#trp{position:fixed;right:24px;top:50%;transform:translateY(-50%);z-index:6;width:min(400px,calc(100vw - 32px));max-height:calc(100vh - 40px);overflow:auto;padding:20px 22px;background:rgba(8,18,40,.9);color:#f4f7ff;border-left:3px solid #ffd400;font-family:Rajdhani,Oswald,"Arial Narrow",sans-serif}
#trp[hidden],body.in-lobby #trp{display:none}
#trp h2{margin:0 0 2px;font:400 26px/1.1 Anton,Oswald,Impact,sans-serif;letter-spacing:.04em}
#trp p{margin:0 0 14px;font:600 13px/1.3 Rajdhani,sans-serif;color:rgba(207,224,255,.7)}
#trp .r{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:38px;border-top:1px solid rgba(207,224,255,.12)}
#trp .r>span{font:700 14px/1.1 Rajdhani,sans-serif;letter-spacing:.04em}
#trp .s{display:flex;gap:2px}
#trp button{font:700 13px/1 Rajdhani,sans-serif;letter-spacing:.03em;color:#f4f7ff;background:rgba(207,224,255,.1);border:0;padding:8px 9px;cursor:pointer}
#trp button:hover{background:rgba(207,224,255,.22)}
#trp button[aria-checked=true]{background:#ffd400;color:#1d1300}
#trp button:focus-visible,#trp input:focus-visible{outline:2px solid #fff;outline-offset:2px}
#trp .z{display:flex;align-items:center;gap:10px}
#trp input{width:130px;accent-color:#ffd400}
#trp output{min-width:42px;text-align:right;font:400 16px/1 Anton,Oswald,sans-serif}
#trp .a{display:flex;gap:8px;margin-top:14px}
#trp .a button{flex:1;padding:11px 8px}
body.trening #score{display:flex;gap:18px}
body.trening #score span{display:flex;flex-direction:column;gap:3px;text-align:center}
body.trening #score small{margin:0;font-size:11px}
`;

export function createTrening(g) {
  const { player } = g, api = { active: false, otwarty: false }, S = {};
  let mapa = null, G = null, cele = [], el = null, hudT = 0;

  // ---------- statystyki ----------
  function resetStat() { Object.assign(S, { strzaly: 0, trafione: 0, zabite: 0, glowy: 0, ost: 0, przerwy: [] }); g.resetKills(); hud(); }
  const proc = (a, b) => (b ? Math.round((a / b) * 100) : 0) + '%';
  function hud() {
    const o = document.getElementById('score'); if (!o || !api.active) return;
    const sr = S.przerwy.length ? (S.przerwy.reduce((a, b) => a + b, 0) / S.przerwy.length).toFixed(2) + ' s' : '—';
    o.innerHTML = [['tr.kills', `<b id="kills">${S.zabite}</b>`], ['tr.hs', `<b>${proc(S.glowy, S.zabite)}</b>`], ['tr.acc', `<b>${proc(S.trafione, S.strzaly)}</b>`], ['tr.ttk', `<b>${sr}</b>`]].map(([k, v]) => `<span><small>${tr(k)}</small>${v}</span>`).join('');
  }
  api.onShot = (trafil) => { if (!S.ost) S.ost = performance.now() / 1000; S.strzaly++; if (trafil) S.trafione++; hud(); };
  api.onKill = (glowa) => { const n = performance.now() / 1000; S.zabite++; if (glowa) S.glowy++; if (S.ost) S.przerwy.push(n - S.ost); if (S.przerwy.length > 30) S.przerwy.shift(); S.ost = n; hud(); };
  api.obrazenia = (ile, glowa) => (TR.headOnly && !glowa ? 0 : ile);
  api.powrot = () => Math.max(0.35, TR.respawn);
  api.stat = () => ({ ...S });

  // ---------- cele ----------
  const zycie = () => (TR.hp === 'one' ? 1 : TR.hp === 'tank' ? 200 : 100);
  // jak daleko od miejsca cel może iść w bok (m), żeby nie wejść w ścianę ani nie spaść
  function luz(p, yaw, max) {
    const x = Math.cos(yaw), z = -Math.sin(yaw); let l = 0;
    for (let d = 0.25; d <= max; d += 0.25) { for (const s of [-1, 1]) { const y = G.krok(p.y, p.x + x * d * s, p.z + z * d * s); if (y === null || Math.abs(y - p.y) > 0.1) return l; } l = d; } return l;
  }
  // wolne miejsce w wybranej odległości i po wybranej stronie gracza, najlepiej widoczne; gdy takich nie ma, warunki po kolei odpadają
  function miejsce(e) {
    const P = player.pos, [d0, d1] = ODL[TR.dist], zajete = cele.filter((q) => q !== e && q.tr).map((q) => q.tr.p), pula = mapa.targets && mapa.targets.length ? mapa.targets : G.P;
    const oko = { x: P.x, y: P.y + 1.4, z: P.z }; let zap = null, zapO = -1;
    const n = pula === G.P ? 160 : pula.length, od = (Math.random() * pula.length) | 0;
    for (let i = 0; i < n; i++) {
      const p = pula === G.P ? pula[(Math.random() * pula.length) | 0] : pula[(od + i) % pula.length], d = Math.hypot(p.x - P.x, p.z - P.z);
      if (d < 3 || zajete.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 1.5 && Math.abs(q.y - p.y) < 1.5)) continue;
      const b = Math.abs(kat(Math.atan2(-(p.x - P.x), -(p.z - P.z)) - player.yaw)), strona = TR.sides === 'all' || b < (TR.sides === 'fs' ? 1.75 : 0.8), dal = d >= d0 && d <= d1;
      const wid = widac(G, oko, { x: p.x, y: p.y + 1.3, z: p.z }), o = (dal ? 4 : 0) + (strona ? 2 : 0) + (wid ? 1.5 : 0);
      if (o > zapO) { zapO = o; zap = p; } if (o === 7.5) break;
    }
    return zap || G.P[0] || P;
  }
  function postaw(e, nowe) {
    const r = e.root, t = e.tr;
    if (nowe || !t) {
      const p = miejsce(e), yaw = Math.atan2(-(player.pos.x - p.x), -(player.pos.z - p.z));
      e.tr = { p, yaw: TR.face ? yaw : yaw + rnd(-1.4, 1.4), os: yaw, luz: Math.max(p.strafe || 0, luz(p, yaw, 2)), off: 0, kier: Math.random() < 0.5 ? -1 : 1, zmiana: rnd(0.3, 1.1), t: rnd(0, 6.28), tempo: rnd(0.5, 0.7), skala: 0 };
    } else { t.off = 0; t.skala = 0; }
    g.clear(e); Object.assign(e, { off: false, hp: zycie(), dead: 0, fall: 0, flash: 0 });
    r.visible = true; r.scale.setScalar(1); r.rotation.set(0, e.tr.yaw, 0); r.position.set(e.tr.p.x, e.tr.p.y, e.tr.p.z);
  }
  function odNowa() {                                        // wszystkie cele od nowa (zmiana ustawień, wejście w tryb)
    cele = g.enemies(TR.count); cele.forEach((e) => { e.tr = null; }); cele.forEach((e, i) => { if (i < TR.count) postaw(e, true); else { e.off = true; e.root.visible = false; e.dead = 0; g.clear(e); e.root.visible = false; } });
    cele = cele.slice(0, TR.count);
  }
  function krok(e, dt) {
    const r = e.root, t = e.tr; if (!t) return;
    if (e.flash > 0) { e.flash -= dt; g.flash(e, e.flash / 0.12); } else g.flash(e, 0);
    if (e.dead > 0) { e.dead -= dt; g.stepDeath(e, dt); if (e.dead <= 0) postaw(e, TR.relocate); return; }
    let v = 0; t.t += dt;
    if (TR.move === 'strafe') t.off = Math.sin(t.t * t.tempo) * Math.min(1.6, t.luz);
    else if (TR.move === 'adad') {
      t.zmiana -= dt; if (t.zmiana <= 0) { t.kier = -t.kier; t.zmiana = rnd(0.25, 0.9); } v = t.kier * 3.4;
      t.off += v * dt; if (t.off > t.luz) { t.off = t.luz; t.kier = -1; } if (t.off < -t.luz) { t.off = -t.luz; t.kier = 1; }
    } else t.off += (0 - t.off) * Math.min(1, dt * 6);
    r.position.set(t.p.x + Math.cos(t.os) * t.off, t.p.y, t.p.z - Math.sin(t.os) * t.off);
    if (TR.face) r.rotation.y += kat(Math.atan2(-(player.pos.x - r.position.x), -(player.pos.z - r.position.z)) - r.rotation.y) * Math.min(1, dt * 3); else r.rotation.y = t.yaw;
    if (t.skala < 1) { t.skala = Math.min(1, t.skala + dt * 5); r.scale.set(0.7 + 0.3 * t.skala, Math.max(0.05, t.skala), 0.7 + 0.3 * t.skala); }   // wyrasta w miejscu, a nie pojawia się nagle
    g.pose(e, dt);
  }

  // ---------- panel pod B ----------
  function rysuj() {
    const seg = (k) => `<div class="r"><span>${tr('tr.' + k)}</span><div class="s" role="radiogroup" aria-label="${tr('tr.' + k)}">${WYBOR[k].map((v) => `<button type="button" role="radio" data-k="${k}" data-v="${v}" aria-checked="${TR[k] === v}">${tr('tr.' + k + '.' + v)}</button>`).join('')}</div></div>`;
    const suw = (k, a, b, s, w) => `<div class="r"><span>${tr('tr.' + k)}</span><div class="z"><input type="range" data-r="${k}" min="${a}" max="${b}" step="${s}" value="${TR[k]}" aria-label="${tr('tr.' + k)}"><output>${w}</output></div></div>`;
    const wl = (k) => `<div class="r"><span>${tr('tr.' + k)}</span><button type="button" role="switch" data-t="${k}" aria-checked="${TR[k]}">${tr(TR[k] ? 'tr.on' : 'tr.off')}</button></div>`;
    el.innerHTML = `<h2>${tr('tr.title')}</h2><p>${tr('tr.hint')}</p>${suw('count', 1, 20, 1, TR.count)}${seg('sides')}${seg('dist')}${seg('move')}${seg('hp')}${suw('respawn', 0.3, 3, 0.1, TR.respawn.toFixed(1) + ' s')}${wl('face')}${wl('relocate')}${wl('headOnly')}${wl('infAmmo')}
      <div class="a"><button type="button" data-a="stat">${tr('tr.reset')}</button><button type="button" data-a="def">${tr('tr.defaults')}</button></div>`;
  }
  function zbuduj() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'trp'; el.hidden = true; el.setAttribute('role', 'dialog'); document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset, sel = d.k ? `[data-k="${d.k}"][data-v="${d.v}"]` : d.t ? `[data-t="${d.t}"]` : `[data-a="${d.a}"]`;
      if (d.k) TR[d.k] = d.v; else if (d.t) TR[d.t] = !TR[d.t]; else if (d.a === 'def') Object.assign(TR, DOMYSLNE);
      if (d.a === 'stat') resetStat(); else { zapiszTR(); if (d.k !== 'move' && !['relocate', 'headOnly', 'infAmmo'].includes(d.t)) odNowa(); }
      rysuj(); const n = el.querySelector(sel); if (n) n.focus({ preventScroll: true });
    });
    el.addEventListener('input', (e) => { const k = e.target.dataset.r; TR[k] = +e.target.value; e.target.nextElementSibling.textContent = k === 'respawn' ? TR[k].toFixed(1) + ' s' : TR[k]; });
    el.addEventListener('change', (e) => { zapiszTR(); if (e.target.dataset.r === 'count') odNowa(); });
    for (const z of ['mousedown', 'wheel']) el.addEventListener(z, (e) => e.stopPropagation());
  }
  api.panel = (on, wroc = true) => { if (on === api.otwarty || (on && !api.active)) return; api.otwarty = on; if (on) rysuj(); el.hidden = !on; if (on) g.pauza(); else if (wroc) g.wznow(); };

  // ---------- cykl życia ----------
  api.enter = (m) => { if (!el) zbuduj(); mapa = m; G = siatkaMapy(m); api.active = true; document.body.classList.add('trening'); g.swiatlo(!!m.range); resetStat(); };
  api.start = odNowa;                                        // po ustawieniu gracza na starcie: odległości liczą się od niego
  api.leave = () => {
    if (!api.active) return; api.panel(false, false); api.active = false; document.body.classList.remove('trening'); g.swiatlo(false);
    for (const e of g.enemies(0)) { e.tr = null; e.root.scale.setScalar(1); g.flash(e, 0); } cele = [];
  };
  api.update = (dt, gra) => {
    if (!api.active) return; if (gra || api.otwarty) for (const e of cele) krok(e, dt);
    hudT += dt; if (hudT > 1) { hudT = 0; const o = document.querySelector('#score small'); if (o && o.textContent !== tr('tr.kills')) hud(); }   // zmiana języka w ustawieniach
  };
  api.cele = () => cele;
  return api;
}
