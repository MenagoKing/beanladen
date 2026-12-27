// Dokładny kształt map do liczenia strzałów na serwerze. Serwer nie ma three.js, więc bierze gotowe trójkąty z pliku zrodla/<mapa>-kule.js –
// te same, które widzi gracz i po których leci kula w jego grze. Dzięki temu nic niewidzialnego nie zatrzymuje strzału.
// Uruchamia to `npm run build` (przed build_game.mjs); ręcznie: node kule.mjs. Dotyczy map z kule: true w <mapa>-data.js.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { deflateSync } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const here = path.dirname(fileURLToPath(import.meta.url)), src = path.join(here, '..', 'zrodla'), MAPS = ['sakura'];

for (const name of MAPS) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kule-')), tmp = path.join(dir, 'scena.mjs');
  try {
    await build({ entryPoints: [path.join(src, name + '-data.js')], bundle: true, format: 'esm', platform: 'node', outfile: tmp, nodePaths: [path.join(here, 'node_modules')], logLevel: 'error' });
    const root = await (await import(pathToFileURL(tmp).href)).build(), one = [], two = []; root.updateMatrixWorld(true);
    root.traverse((o) => {                                      // twarde siatki = te, których gra używa do trafień
      if (!o.isMesh || o.userData.deco) return;
      const g = o.geometry, p = g.attributes.position, n = g.index ? g.index.count : p.count, m = o.matrixWorld.elements, q = [];
      for (let i = 0; i < n; i++) { const k = g.index ? g.index.getX(i) : i, x = p.getX(k), y = p.getY(k), z = p.getZ(k); for (let c = 0; c < 3; c++) { const v = (m[c] * x + m[c + 4] * y + m[c + 8] * z + m[c + 12]) * 1000; q.push(Math.sign(v) * Math.round(Math.abs(v)) || 0); } }      // zaokrąglanie symetryczne względem zera
      const key = (t, s) => { const o = []; for (let c = 0; c < 9; c++) o.push(c % 3 === 1 ? q[t * 9 + c] : s * q[t * 9 + c] || 0); return o.join(); }, free = new Map(), N = q.length / 9, used = new Uint8Array(N);
      for (let t = 0; t < N; t++) { const k = key(t, 1), l = free.get(k); if (l) l.push(t); else free.set(k, [t]); }
      for (let t = 0; t < N; t++) { if (used[t]) continue; used[t] = 1; const l = free.get(key(t, -1)), j = l ? l.findIndex((x) => !used[x]) : -1, to = j >= 0 ? two : one; if (j >= 0) used[l[j]] = 1; for (let c = 0; c < 9; c++) to.push(q[t * 9 + c]); }     // ma parę po drugiej stronie mapy: wystarczy zapisać jedną
    });
    for (const l of [one, two]) for (const v of l) if (v < -32768 || v > 32767) throw new Error('Mapa ' + name + ' jest za duża na zapis w milimetrach');
    // kolumnami: punkt A, krawędzie AB i AC (tak lepiej się pakuje)
    const pack = (l) => { const a = new Int16Array(l.length), n = l.length / 9; for (let t = 0; t < n; t++) for (let c = 0; c < 9; c++) a[c * n + t] = c < 3 ? l[t * 9 + c] : l[t * 9 + c] - l[t * 9 + (c % 3)]; return deflateSync(Buffer.from(a.buffer), { level: 9 }).toString('base64'); };
    const f = path.join(src, name + '-kule.js');
    fs.writeFileSync(f, `// PLIK GENEROWANY przez narzedzia/kule.mjs – nie edytować. Trójkąty mapy w milimetrach (Int16, spakowane), czyta je serwer meczów (serwer/kule.mjs).\n// two: połowa mapy, druga to obrót o 180°; one: reszta\nexport default { two: '${pack(two)}', one: '${pack(one)}' };\n`);
    console.log('kule', name, (one.length + two.length * 2) / 9, 'trójkątów', Math.round(fs.statSync(f).size / 1024), 'KB');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
