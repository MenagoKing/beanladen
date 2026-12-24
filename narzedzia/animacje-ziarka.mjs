// Animacje Ziarka: przenosi wybrane klipy z paczki „Universal Animation Library” (Quaternius, licencja CC0) na szkielet bohatera.
// Uruchomienie: node narzedzia/animacje-ziarka.mjs <ścieżka do UAL1_Standard.glb>   (zapisuje zrodla/ziarek-anim.js; potem npm run build)
// Paczka: https://quaternius.itch.io/universal-animation-library (plik Unreal-Godot/UAL1_Standard.glb, wersja bez ruchu korzenia).
// Każda kość dostaje obrót względem pozy spoczynkowej źródła, przeniesiony na pozę spoczynkową Ziarka; biodra dodatkowo przesunięcie w skali długości nóg.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const TU = path.dirname(fileURLToPath(import.meta.url)), SRC = process.argv[2], FPS = 30;
if (!SRC) { console.error('Podaj ścieżkę do UAL1_Standard.glb'); process.exit(1); }
const KLIPY = { stoi: 'Idle_Loop', bron: 'Pistol_Idle_Loop', chod: 'Walk_Loop', trucht: 'Jog_Fwd_Loop', sprint: 'Sprint_Loop', kuca: 'Crouch_Idle_Loop', skrada: 'Crouch_Fwd_Loop', skok: 'Jump_Loop', wybicie: 'Jump_Start', ladowanie: 'Jump_Land' };
const KOSCI = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'thigh_r', 'calf_r', 'foot_r', 'ball_r', 'thigh_l', 'calf_l', 'foot_l', 'ball_l'];
const RODZIC = { spine_01: 'pelvis', spine_02: 'spine_01', spine_03: 'spine_02', neck_01: 'spine_03', head: 'neck_01', thigh_r: 'pelvis', calf_r: 'thigh_r', foot_r: 'calf_r', ball_r: 'foot_r', thigh_l: 'pelvis', calf_l: 'thigh_l', foot_l: 'calf_l', ball_l: 'foot_l' };

const glb = (buf) => { const n = buf.readUInt32LE(12), j = JSON.parse(buf.subarray(20, 20 + n).toString()), bin = buf.subarray(20 + n + 8); return { j, bin }; };
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qi = (a) => [-a[0], -a[1], -a[2], a[3]], qn = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const qv = (q, v) => { const [x, y, z, w] = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2]; return [ix * w - iw * x - iy * z + iz * y, iy * w - iw * y - iz * x + ix * z, iz * w - iw * z - ix * y + iy * x]; };
const slerp = (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; if (d < 0) { b = b.map((v) => -v); d = -d; } if (d > 0.9995) return qn(a.map((v, i) => v + (b[i] - v) * t)); const th = Math.acos(d), s = Math.sin(th), p = Math.sin((1 - t) * th) / s, q = Math.sin(t * th) / s; return a.map((v, i) => v * p + b[i] * q); };

// ---- źródło ----
const S = glb(fs.readFileSync(SRC)), N = S.j.nodes, rodz = new Array(N.length).fill(-1); N.forEach((n, i) => (n.children || []).forEach((c) => (rodz[c] = i)));
const idx = (nazwa) => N.findIndex((n) => (n.name || '').toLowerCase() === nazwa);
const acc = (i) => { const a = S.j.accessors[i], v = S.j.bufferViews[a.bufferView], k = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type]; if (a.componentType !== 5126) throw new Error('typ ' + a.componentType); return { k, d: new Float32Array(S.bin.buffer, S.bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0), a.count * k) }; };
function probnik(anim) {                                          // zwraca funkcję (t) -> lokalne T/R/S każdego węzła
  const kan = anim.channels.map((c) => { const s = anim.samplers[c.sampler]; if ((s.interpolation || 'LINEAR') === 'CUBICSPLINE') throw new Error('CUBICSPLINE'); return { node: c.target.node, co: c.target.path, t: acc(s.input).d, v: acc(s.output), step: s.interpolation === 'STEP' }; });
  return (t) => { const L = N.map((n) => ({ t: n.translation || [0, 0, 0], r: n.rotation || [0, 0, 0, 1], s: n.scale || [1, 1, 1] }));
    for (const c of kan) { const T = c.t, k = c.v.k; let i = 0; while (i < T.length - 2 && T[i + 1] <= t) i++; const u = T.length < 2 || c.step ? 0 : Math.max(0, Math.min(1, (t - T[i]) / (T[i + 1] - T[i] || 1))), a = Array.from(c.v.d.subarray(i * k, i * k + k)), b = T.length < 2 ? a : Array.from(c.v.d.subarray((i + 1) * k, (i + 1) * k + k));
      const w = c.co === 'rotation' ? slerp(a, b, u) : a.map((v, j) => v + (b[j] - v) * u); if (c.co === 'rotation') L[c.node].r = w; else if (c.co === 'translation') L[c.node].t = w; else if (c.co === 'scale') L[c.node].s = w; }
    return L; };
}
function swiat(L) {                                               // obroty i pozycje w układzie modelu
  const W = new Array(N.length); const licz = (i) => { if (W[i]) return W[i]; const l = L[i]; if (rodz[i] < 0) return (W[i] = { r: qn(l.r), p: l.t, s: l.s[0] }); const p = licz(rodz[i]); return (W[i] = { r: qn(qm(p.r, l.r)), p: qv(p.r, l.t.map((v) => v * p.s)).map((v, k) => v + p.p[k]), s: p.s * l.s[0] }); };
  for (let i = 0; i < N.length; i++) licz(i); return W; }
const y180 = (q) => [-q[0], q[1], -q[2], q[3]], p180 = (p) => [-p[0], p[1], -p[2]];   // źródło patrzy w +Z, Ziarek w -Z
const SPO = swiat(N.map((n) => ({ t: n.translation || [0, 0, 0], r: n.rotation || [0, 0, 0, 1], s: n.scale || [1, 1, 1] }))), KI = KOSCI.map(idx);
if (KI.some((i) => i < 0)) throw new Error('brak kości: ' + KOSCI.filter((_, i) => KI[i] < 0));

// ---- Ziarek: długości kości z jego modelu ----
const Z = glb(Buffer.from(fs.readFileSync(path.join(TU, '..', 'zrodla', 'ziarek-glb.js'), 'utf8').match(/'([A-Za-z0-9+/=]+)'/)[1], 'base64')).j.nodes, zk = (n) => Z.find((x) => x.name === n).translation;
const mojaNoga = Math.hypot(...zk('calf_r')) + Math.hypot(...zk('foot_r')), ich = (a, b) => Math.hypot(...SPO[idx(a)].p.map((v, k) => v - SPO[idx(b)].p[k])), ichNoga = ich('thigh_r', 'calf_r') + ich('calf_r', 'foot_r'), SK = mojaNoga / ichNoga;
console.log('noga Ziarka', mojaNoga.toFixed(3), 'źródła', ichNoga.toFixed(3), 'skala', SK.toFixed(3));

// ---- klipy ----
const out = [], meta = {}; let poz = 0;
for (const [klucz, nazwa] of Object.entries(KLIPY)) {
  const anim = S.j.animations.find((a) => a.name === nazwa); if (!anim) { console.log('brak klipu', nazwa); continue; }
  const czas = Math.max(...anim.samplers.map((s) => S.j.accessors[s.input].max[0])), petla = /Loop/.test(nazwa), n = Math.round(czas * FPS) + (petla ? 0 : 1), pr = probnik(anim), kl = [], stopy = [];
  for (let f = 0; f < n; f++) {
    const W = swiat(pr(f / FPS)), sw = {}, lok = [];
    KOSCI.forEach((b, i) => { sw[b] = qn(y180(qm(W[KI[i]].r, qi(SPO[KI[i]].r)))); });
    KOSCI.forEach((b) => lok.push(...(RODZIC[b] ? qn(qm(qi(sw[RODZIC[b]]), sw[b])) : sw[b])));
    const dp = p180(W[KI[0]].p.map((v, k) => (v - SPO[KI[0]].p[k]) * SK)); kl.push([...lok, ...dp]);
    const st = {}; for (const s of ['_r', '_l']) { const bio = zk('pelvis').map((v, k) => v + dp[k]), ud = qv(sw.pelvis, zk('thigh' + s)).map((v, k) => v + bio[k]), ko = qv(sw['thigh' + s], zk('calf' + s)).map((v, k) => v + ud[k]); st[s] = qv(sw['calf' + s], zk('foot' + s)).map((v, k) => v + ko[k]); } stopy.push(st);
  }
  // prędkość kroku (stopa w podporze cofa się względem bioder), liczba cykli i chwila postawienia lewej stopy
  let v = 0, cykle = 0, sync = 0; const m = { n, czas: +czas.toFixed(4), petla };
  if (petla) { const vs = [];                                      // stopa nisko i cofa się = podpora; lewa stopa najdalej z przodu = początek kroku
    for (const st of ['_l', '_r']) { const ys = stopy.map((x) => x[st][1]), lo = Math.min(...ys), hi = Math.max(...ys); for (let f = 0; f < n; f++) { const g = (f + 1) % n, d = (stopy[g][st][2] - stopy[f][st][2]) * FPS; if (ys[f] < lo + 0.3 * (hi - lo) && ys[g] < lo + 0.3 * (hi - lo) && d > 0.05) vs.push(d); } }
    vs.sort((a, b) => a - b); v = (vs[vs.length >> 1] || 0) * 0.9; const zs = stopy.map((x) => x._l[2]), zmin = Math.min(...zs), zmax = Math.max(...zs); sync = zmax - zmin < 0.1 ? 0 : zs.indexOf(zmin) / n;
    for (let f = 0; f < n; f++) { const a = zs[(f + n - 1) % n], c = zs[(f + 1) % n]; if (zs[f] <= a && zs[f] < c && zs[f] < zmin + 0.3 * (zmax - zmin) && zmax - zmin > 0.1) cykle++; }
    Object.assign(m, { v: +v.toFixed(3), cykle, sync: +sync.toFixed(4), krok: +((zmax - zmin) * 0.9).toFixed(3) });
    // podpora lewej stopy: najdłuższy ciąg klatek, w których stopa jest przy ziemi. pod = jaka to część cyklu, uc = środek podpory (miejsce w klipie 0..1)
    const yl = stopy.map((x) => x._l[1]), ylo = Math.min(...yl), yhi = Math.max(...yl), nisko = yl.map((y) => yhi - ylo > 0.03 && y < ylo + 0.13 * (yhi - ylo)); let naj = 0, pocz = 0;
    for (let f = 0; f < n; f++) { if (!nisko[f] || nisko[(f + n - 1) % n]) continue; let d = 0; while (d < n && nisko[(f + d) % n]) d++; if (d > naj) { naj = d; pocz = f; } }
    // droga = ile stopa przesuwa się po ziemi w czasie podpory (skala gry); pod liczone z drogi i prędkości, bo sama wysokość stopy zawyża podporę o klatkę
    if (naj) { const droga = (zs[(pocz + naj - 1) % n] - zs[pocz]) * 0.9; Object.assign(m, { droga: +droga.toFixed(3), pod: +(v > 0.1 ? droga / (v * czas) : naj / n).toFixed(4), uc: +((((pocz + (naj - 1) / 2) / n) % 1).toFixed(4)) }); } }
  // średnia wysokość bioder w klipie: wokół niej gra zmniejsza podskok
  m.my = +(kl.reduce((a, k) => a + k[k.length - 2], 0) / kl.length).toFixed(4);
  m.od = poz; poz += n; meta[klucz] = m; out.push(...kl);
  console.log(klucz.padEnd(10), nazwa.padEnd(18), 'klatek', String(n).padStart(3), petla ? `prędkość ${v.toFixed(2)} m/s, cykli ${cykle}, lewa stopa w ${sync.toFixed(2)}, podpora ${m.pod ?? '-'} środek ${m.uc ?? '-'}` : '', 'biodra y', Math.min(...kl.map((k) => k[k.length - 2])).toFixed(3), '..', Math.max(...kl.map((k) => k[k.length - 2])).toFixed(3));
}
const R = KOSCI.length * 4 + 3, dane = new Int16Array(out.length * R);
out.forEach((k, f) => k.forEach((x, i) => (dane[f * R + i] = Math.round(Math.max(-1, Math.min(1, i < R - 3 ? x : x / 2)) * 32767))));   // obroty -1..1, przesunięcie bioder w zakresie ±2 m
fs.writeFileSync(path.join(TU, '..', 'zrodla', 'ziarek-anim.js'), `// Animacje Ziarka przeniesione z „Universal Animation Library” (Quaternius, CC0) – plik tworzy narzedzia/animacje-ziarka.mjs\nexport const META = ${JSON.stringify({ fps: FPS, kosci: KOSCI, rekord: R, klipy: meta })};\nexport const DANE = '${Buffer.from(dane.buffer).toString('base64')}';\n`);
console.log('zapisano', out.length, 'klatek,', Math.round(dane.byteLength / 1024), 'KB');
