// Dźwięki broni z SIROCCO → zrodla/weapons/*-snd.js (MP3 w base64, bez ponownego kodowania, więc brzmią tak samo jak tam).
//
// Użycie: node dzwieki-broni.mjs <folder public/sfx z repo sirocco-gra>
//
// Bronie wspólne dla obu gier: M4A1 (tu M4A1-S) i Glock mają własne nagrania. AK-47 i USP-S w SIROCCO nie ma: strzały mają swoje (weaponSynth),
// a przeładowanie, suchy strzał i wyjęcie biorą z nagrań wspólnych dla karabinów / pistoletów.
// Skąd są nagrania: public/sfx/ZRODLA.txt w sirocco-gra. Pliki z folderu „weapons” (strzały M4A1 i Glocka oraz większość przeładowań)
// pochodzą z paczki właściciela gry bez pliku licencji; uderzenia o ścianę i część magazynków są na CC0.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sfx = process.argv[2]; if (!sfx || !fs.existsSync(path.join(sfx, 'index.json'))) { console.error('Podaj folder public/sfx z repo sirocco-gra'); process.exit(1); }
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'zrodla', 'weapons'), idx = JSON.parse(fs.readFileSync(path.join(sfx, 'index.json'), 'utf8'));
// głośność w SIROCCO: poziom dźwięku względem strzału (audio.js LEVEL) × głośność odtworzenia (demo.js)
const POZIOM = { rifle: 1, rifleFar: 1, pistol: 1, pistolFar: 1, dry: .315, magRelease: .27, magOut: .405, magIn: .495, slap: .405, chargePull: .405, chargeRelease: .54, slidePull: .36, slideRelease: .495,
  equip: .225, pouch: .162, adsIn: .064, magDrop: .27, impactHard: .1925 };
// nasz klucz ← dźwięk z SIROCCO
const PLIKI = {
  'm4a1s-snd.js': { rifleSup: { shot: 'rifle', far: 'rifleFar', magOut: 'magOut@sokol', magIn: 'magIn@sokol', draw: 'equip@sokol' } },
  'glock-snd.js': { pistol: { shot: 'pistol', far: 'pistolFar', magOut: 'magOut@zmija', magIn: 'magIn@zmija' } },
  '_wspolne-snd.js': {
    karabin: { dry: 'dry', bolt: 'chargePull', boltFwd: 'chargeRelease' },
    pistolet: { dry: 'dry@zmija', bolt: 'slidePull', boltFwd: 'slideRelease' },
    common: { magRel: 'magRelease', magOut: 'magOut', magIn: 'magIn', magHit: 'slap', pouch: 'pouch', draw: 'equip', ads: 'adsIn', magDrop: 'magDrop', impact: 'impactHard' },
  },
};
for (const plik in PLIKI) {
  const o = {}; let b = 0;
  for (const bank in PLIKI[plik]) { o[bank] = {};
    for (const [klucz, z] of Object.entries(PLIKI[plik][bank])) {
      const g = POZIOM[z.split('@')[0]] * idx.k[z], mp3 = idx.files[z].map((f) => { const d = fs.readFileSync(path.join(sfx, f)); b += d.length; return d.toString('base64'); });
      o[bank][klucz] = { g: +g.toFixed(3), mp3 };
    } }
  fs.writeFileSync(path.join(out, plik), `// Dźwięki broni (MP3) – plik generowany przez narzedzia/assety/dzwieki-broni.mjs (nie edytuj ręcznie)\nexport default ${JSON.stringify(o)};\n`);
  console.log(plik, (b / 1024).toFixed(0) + ' KB', JSON.stringify(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Object.keys(v).join(' ')]))));
}
