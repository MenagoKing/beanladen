// Dźwięki broni: nagrania MP3 w base64 → AudioBuffer, dekodowane raz na AudioContext.
// Pliki *-snd.js generuje narzedzia/assety/dzwieki-broni.mjs z nagrań SIROCCO. Każdy eksportuje banki { bank: { klucz: { g: głośność, mp3: [warianty] } } }.
// Banki: własne dźwięki broni (nazwa = WEAPON_STATS.snd), karabin / pistolet (wspólne dla rodzaju broni), common (wspólne dla wszystkich).
// Klucze: shot (strzał), far (strzał z daleka), dry (suchy strzał), draw (wyjęcie), ads (podniesienie do oka), magRel / magOut / magIn / magHit / magDrop
// (magazynek: zwolnienie, wyjęcie, włożenie, dobicie, upadek), pouch (ładownica), bolt / boltFwd (zamek do tyłu / do przodu), impact (kula w ścianę).
// Próbki doczytują się osobno w tle (nie są w głównym pliku gry): do czasu wczytania has() zwraca false i gra używa dźwięków zastępczych.
const DATA = {};
const DATA_READY = Promise.all([import('./_wspolne-snd.js'), import('./m4a1s-snd.js'), import('./glock-snd.js')]
  .map((p) => p.then((m) => { Object.assign(DATA, m.default); }, (e) => console.warn('Dźwięki broni', e && e.message))));
const banks = new WeakMap();
const bytes = (b64) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
// starsze Safari znają tylko wersję z callbackami
const decode = (AC, ab) => new Promise((res, rej) => { try { const p = AC.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); } });

// koder MP3 dokleja na początku kilkadziesiąt ms ciszy: ucinamy ją, żeby strzał i klik grały od razu
function bezCiszy(AC, b) {
  const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .002) i++;
  i = Math.max(0, i - 16); if (i < 8 || i > b.sampleRate * .08) return b;
  const o = AC.createBuffer(b.numberOfChannels, b.length - i, b.sampleRate);
  for (let c = 0; c < b.numberOfChannels; c++) o.getChannelData(c).set(b.getChannelData(c).subarray(i));
  return o;
}

export function weaponAudio(AC) {
  let B = banks.get(AC); if (B) return B;
  const buf = {}, last = {};
  const ready = DATA_READY.then(() => {
    const jobs = [];
    for (const id in DATA) {
      buf[id] = {};
      for (const key in DATA[id]) {
        const list = buf[id][key] = [];
        DATA[id][key].mp3.forEach((b64, i) => jobs.push(decode(AC, bytes(b64)).then((ab) => { list[i] = bezCiszy(AC, ab); }, () => {})));
      }
    }
    return Promise.all(jobs);
  });
  B = {
    ready,
    has: (id, key) => !!(buf[id] && buf[id][key] && buf[id][key].some(Boolean)),
    // losowy wariant (nie ten sam dwa razy z rzędu); lp = filtr dolnoprzepustowy [Hz], at = opóźnienie [s], zanik = po ilu s dźwięk ma ucichnąć (0 = całe nagranie)
    play(id, key, { out, vol = 1, rate = 1, lp = 0, at = 0, zanik = 0 } = {}) {
      const list = buf[id] && buf[id][key] && buf[id][key].filter(Boolean); if (!out || !list || !list.length) return false;
      let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === last[id + key]) i = (i + 1) % list.length; last[id + key] = i;
      const s = AC.createBufferSource(); s.buffer = list[i]; s.playbackRate.value = rate;
      let node = s;
      if (lp) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = .5; node.connect(f); node = f; }
      const g = AC.createGain(); const t = AC.currentTime + at, v = vol * DATA[id][key].g; node.connect(g); g.connect(out);
      if (zanik) { g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(Math.max(1e-5, v * .003), t + zanik); s.start(t); s.stop(t + zanik + .02); }
      else { g.gain.value = v; s.start(t); }
      return true;
    },
  };
  banks.set(AC, B); return B;
}
