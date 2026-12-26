// Silnik układania dłoni na broni. Użycie: node chwyt-dloni.mjs [broń ...]   (bez nazw: wszystkie), wynik: zrodla/chwyt-dane.js
// Dla każdej broni bierze jej prawdziwy model i siatkę dłoni Ziarka, układa prawą dłoń na chwycie, potem lewą (na pistolecie także na prawej dłoni)
// i chwyt magazynka do przeładowania. Po zmianie modelu broni albo dłoni wystarczy uruchomić go ponownie.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import * as esbuild from 'esbuild';
import { wczytajDlon } from './chwyt/dlon.mjs'; import { zrobSDF } from './chwyt/sdf.mjs'; import { uklad, szukaj, luzna, kciukW, SIGMA } from './chwyt/uklad.mjs'; import { CHWYTY, OGLADANIE } from './chwyt/chwyty.mjs';

const TU = path.dirname(fileURLToPath(import.meta.url)), ZR = path.join(TU, '../zrodla'), WY = process.env.WYNIK || path.join(ZR, 'chwyt-dane.js'), IDS = ['ak47', 'm4a1s', 'glock', 'usps'];

export async function trojkaty(id) {
  const r = await esbuild.build({ entryPoints: [path.join(ZR, 'weapons', id + '.js')], bundle: true, format: 'esm', write: false, nodePaths: [path.join(TU, 'node_modules')], logLevel: 'error' });
  const nic = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : nic), apply: () => nic, set: () => true }); globalThis.document ||= { createElement: () => ({ getContext: () => nic, style: {} }) };
  const m = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64')), w = m.build({}); w.group.updateMatrixWorld(true); const out = { bron: [], mag: [] }, magi = new Set(); w.parts.mag.traverse((o) => magi.add(o));
  w.group.traverse((o) => { if (!o.isMesh || o.userData.kontur) return; const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, e = o.matrixWorld.elements, l = magi.has(o) ? out.mag : out.bron; for (let i = 0; i < n; i++) { const k = ix ? ix.getX(i) : i, x = p.getX(k), y = p.getY(k), z = p.getZ(k); l.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); } });
  return { bron: Float64Array.from(out.bron), mag: Float64Array.from(out.mag), A: w.anchors };
}
// spust nie jest przeszkodą: palec go zakrywa i ściąga. Usuwa osobne bryły, które całe mieszczą się w podanym pudełku
export function bezBryl(tri, [a, b]) {
  const id = new Map(), r = [], kl = (i) => [0, 1, 2].map((c) => Math.round(tri[i + c] * 2e6)).join(), zn = (i) => { while (r[i] !== i) i = r[i] = r[r[i]]; return i; }, nr = []; for (let i = 0; i < tri.length; i += 3) { const k = kl(i); if (!id.has(k)) { id.set(k, r.length); r.push(r.length); } nr.push(id.get(k)); }
  for (let t = 0; t < nr.length; t += 3) { r[zn(nr[t])] = zn(nr[t + 1]); r[zn(nr[t + 1])] = zn(nr[t + 2]); } const poza = new Set(); nr.forEach((n, i) => { for (let c = 0; c < 3; c++) if (tri[i * 3 + c] < a[c] || tri[i * 3 + c] > b[c]) poza.add(zn(n)); });
  const out = []; for (let t = 0; t < nr.length; t += 3) if (poza.has(zn(nr[t]))) for (let k = 0; k < 9; k++) out.push(tri[t * 3 + k]); return Float64Array.from(out);
}
const lacz = (...l) => { const o = new Float64Array(l.reduce((s, x) => s + x.length, 0)); let k = 0; for (const x of l) { o.set(x, k); k += x.length; } return o; };
const odbij = (s) => { if (!s.lewa) return s; const m = (v) => [-v[0], v[1], v[2]]; return { ...s, F: m(s.F), P: m(s.P), p: m(s.p), przedramie: s.przedramie && m(s.przedramie), cele: (s.cele || []).map((c) => ({ ...c, p: m(c.p) })), strona: (s.strona || []).map((c) => ({ ...c, n: m(c.n) })) }; };
const zakres = (s) => { const c = [0, 1, 2].map((i) => s.p[i] + s.F[i] / Math.hypot(...s.F) * 0.06 * s.skala), r = 0.115 * s.skala; return [c.map((v) => v - r), c.map((v) => v + r)]; };

async function bron(id) {
  const D = wczytajDlon(ZR), T = await trojkaty(id), dane = {}, log = [];
  const licz = (nazwa, spec, tri) => {
    const t0 = Date.now(), kc = spec.kciukDir ? kciukW(D, spec.kciukDir) : [0, 0, 0]; if (spec.kciukDir) spec = { ...spec, kciuk0: kc.map((v) => v * 0.7) }; const sdf = zrobSDF(tri, ...zakres(spec)), u = uklad(D, odbij(spec), sdf); let naj = [1e9];
    for (let z = 1; z <= (+process.env.PROBY || spec.proby || 6); z++) { const r = szukaj((x) => u.ocena(x), luzna(kc, spec.wsk0), SIGMA, 420, z, 22, z % 2 ? 0.6 : 1.1); if (r[0] < naj[0]) naj = r; }
    naj = szukaj((x) => u.ocena(x), naj[1], SIGMA, 500, 99, 26, 0.15); const o = u.ocena(naj[1], true), rp = u.raport(naj[1]);
    log.push(`${id} ${nazwa} ocena ${o.s.toFixed(2)} ${JSON.stringify(Object.fromEntries(Object.entries(o.S).map(([k, v]) => [k, +v.toFixed(2)])))} linie ${sdf.zle}/${sdf.linie} ${((Date.now() - t0) / 1000).toFixed(0)} s\n    ${JSON.stringify(rp)}\n    x ${naj[1].map((v) => v.toFixed(2)).join(' ')}`);
    return { w: u.wynik(naj[1]), u, x: naj[1] };
  };
  const zm = JSON.parse(process.env.ZMIANY || '{}'), C = Object.fromEntries(Object.entries(CHWYTY[id]).map(([k, v]) => [k, zm[k] ? { ...v, ...zm[k] } : v])), bez = bezBryl(T.bron, C.spust), cala = lacz(bez, T.mag), tylkoL = process.env.TYLKO === 'L'; if (tylkoL) { dane.L = licz('lewa', C.L, cala).w; if (C.Lo) dane.Lo = licz('lewa z oczu', C.Lo, cala).w; return { dane, log }; }   // próby samej lewej (tylko karabiny)
  const R = licz('prawa', C.R, C.R.naSpuscie ? lacz(T.bron, T.mag) : cala); dane.R = R.w;   // naSpuscie: język spustu zostaje przeszkodą, więc palec kładzie się na nim od przodu, a nie w nim
  // skóra ułożonej prawej dłoni jako przeszkoda dla lewej
  if (process.env.TYLKO === 'R') return { dane, log };
  const tylkoO = process.env.TYLKO === 'O'; if (tylkoO) delete dane.R;
  R.u.skora(R.x); const reka = new Float64Array(D.tri.length * 9); D.tri.forEach((t, i) => t.forEach((v, k) => { for (let c = 0; c < 3; c++) reka[i * 9 + k * 3 + c] = R.u.wy[v * 3 + c]; }));
  const zPrawa = lacz(cala, reka); if (!tylkoO) { dane.L = licz('lewa', C.L, C.L.naPrawej ? zPrawa : cala).w; if (C.Lo) dane.Lo = licz('lewa z oczu', C.Lo, cala).w; if (process.env.TYLKO === 'RL') return { dane, log }; dane.M = licz('magazynek', C.M, C.M.naPrawej ? zPrawa : cala).w; }
  const zmO = JSON.parse(process.env.ZMIANY_O || '{}');
  for (let [k, s] of Object.entries((OGLADANIE && OGLADANIE[id]) || {})) { if (tylkoO && (s.przesun != null || (process.env.KTORE && process.env.KTORE !== k))) continue; if (zmO[k]) s = { ...s, ...zmO[k] }; (dane.O ||= {})[k] = s.przesun != null ? { ...dane.L, p: [dane.L.p[0], dane.L.p[1], +(dane.L.p[2] + s.przesun).toFixed(5)] } : licz('oglądanie ' + k, s, s.naPrawej ? zPrawa : cala).w; }
  return { dane, log };
}

if (!isMainThread) parentPort.postMessage(await bron(workerData)); else {
  const l = process.argv.slice(2).filter((x) => IDS.includes(x)), ids = l.length ? l : IDS, stare = fs.existsSync(WY) ? JSON.parse(fs.readFileSync(WY, 'utf8').match(/DANE = (.*);/)[1]) : {};
  const w = await Promise.all(ids.map((id) => new Promise((ok, zle) => { const k = new Worker(fileURLToPath(import.meta.url), { workerData: id }); k.on('message', ok); k.on('error', zle); })));
  ids.forEach((id, i) => { stare[id] = { ...stare[id], ...w[i].dane, ...(w[i].dane.O || (stare[id] || {}).O ? { O: { ...(stare[id] || {}).O, ...w[i].dane.O } } : {}) }; console.log(w[i].log.join('\n')); });
  fs.writeFileSync(WY, `// Chwyty policzone przez narzedzia/chwyt-dloni.mjs (nie poprawiać ręcznie). R = prawa dłoń, L = lewa, Lo = lewa w widoku z oczu, M = lewa na magazynku, O = lewa przy oglądaniu broni.\n// p = nadgarstek, q = obrót dłoni w układzie broni, k = obroty stawów: palec wskazujący, środkowy, serdeczny, mały, kciuk (po 3).\nexport const DANE = ${JSON.stringify(stare)};\n`);
}
