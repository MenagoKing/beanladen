// Sklep w lobby: bronie, skiny broni, postacie i dodatki (wygląd i teksty: sklep-styl.js; serwer: serwer/arsenal.mjs).
// Nic nie jest pobierane: broń i skiny mają próg – ile SOL (albo tokenów) musi leżeć na koncie gracza; postacie i dodatki są darmowe.
// Odblokowane bronie działają w 1v1 i w Deathmatch; Z botem i Strzelnica – wszystkie bronie.
// Użycie (lobby-ui.js): createArsenal({ root, getLang, toast, sfx, wallet: () => W, acct: () => konto, skiny, openAuth, openWallet, onNews })
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { WEAPON_STATS, createWeapon } from './weaponry.js';
import { WSKINS, WSKIN, TIER_RANK, applyWeaponSkin, chooseSkin, chosen, setWskinRank } from './weapon-skins.js';
import { srvText } from './wallet.js';
import { STXT, SIC, SCSS, SFONT } from './sklep-styl.js';

// ---- podgląd 3D broni: obracanie (przeciągnij), przybliżanie (kółko), reset (2× klik), płynne przejście przy zmianie broni ----
const PISTOLS = new Set(['glock', 'usps']);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeOutBack = (t) => { const c1 = 1.35, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t) => t * t * t;
const wrapPi = (a) => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
// people(skin) = fabryka postaci (lobby); identyfikator '@skin' pokazuje postać zamiast broni
function createViewer(host, onInput = () => {}, people = null) {
  let r;
  try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return null; }
  if (!r.getContext()) return null;
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.setClearColor(0x000000, 0);
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.3;
  const cv = r.domElement; cv.className = 'ars-3d'; host.appendChild(cv);
  const sc = new THREE.Scene();
  try { const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); sc.environmentIntensity = 1.25; } catch {}
  const amb = new THREE.HemisphereLight(0xfff4fb, 0x2a1430, 1.2); sc.add(amb);
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(4, 5, 2); sc.add(key);
  const rim = new THREE.DirectionalLight(0xffd0ff, 1.6); rim.position.set(-3, 2, -4); sc.add(rim);
  const cam = new THREE.PerspectiveCamera(26, 2.4, 0.05, 50);   // kamera z boku (+X): lufa w prawo
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // model: środek pudełka w (0,0,0), najdłuższy wymiar = 1 (pistolety 0,6); pivot = przechył, spin = obrót wokół pionu
  const models = new Map();
  function model(id) {
    let m = models.get(id); if (m) return m;
    if (id[0] === '@') return person(id);
    const g = createWeapon(id, { fx: false }).group; g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    g.position.sub(c);
    // skala jak w rzeczywistości (0,95 m = 1 jednostka kadru), ale krótka broń nie mniej niż 0,5–0,62 długości, a żadna nie za wysoka ani za długa
    const len = Math.max(size.z, size.x, 1e-3), h = Math.max(size.y, 1e-3);
    let k = 1 / 0.95; if (len * k < (PISTOLS.has(id) ? 0.5 : 0.62)) k = (PISTOLS.has(id) ? 0.5 : 0.62) / len; if (h * k > 0.42) k = 0.42 / h; if (len * k > 1) k = 1 / len;
    const inner = new THREE.Group(); inner.add(g); inner.scale.setScalar(k);
    const spin = new THREE.Group(); spin.add(inner);
    const pivot = new THREE.Group(); pivot.add(spin);
    m = { pivot, spin, g }; models.set(id, m); return m;
  }
  function person(id) {
    const g = people(id.slice(1)); g.updateMatrixWorld(true); g.rotation.y = -Math.PI / 2;   // twarzą do kamery (+X)
    const inner = new THREE.Group(); inner.add(g); g.position.y = -0.81; inner.scale.setScalar(0.6);
    const spin = new THREE.Group(); spin.add(inner); const pivot = new THREE.Group(); pivot.add(spin);
    const m = { pivot, spin, g, inner }; models.set(id, m); return m;
  }
  const DEF = { yaw: -0.3, pitch: 0.12 };
  const V = { yaw: DEF.yaw, pitch: DEF.pitch, vy: 0, vp: 0, zoom: 1, zoomT: 1, idle: 9, t: 0, drag: null, lastMove: 0 };
  let cur = null, curId = '', inT = 1, dir = 1; const outs = [];
  function show(id, d = 1, back = false) {   // back = postać tyłem (peleryna)
    if (id[0] === '@') model(id).inner.rotation.y = back ? Math.PI * 0.86 : 0;
    if (id === curId) return;
    if (cur) outs.push({ m: cur, t: 0, dir: d });
    cur = model(id); curId = id; inT = reduce ? 1 : 0; dir = d;
    for (let i = outs.length - 1; i >= 0; i--) if (outs[i].m === cur) outs.splice(i, 1);   // wraca broń, która jeszcze odjeżdżała
    sc.add(cur.pivot);
  }
  let fitD = 1, fitP = 1, fit = 0;   // odległość kamery: broń, postać, bieżąca
  function resize() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    fitD = Math.max(0.54 / (tan * cam.aspect), 0.34 / tan); fitP = 0.56 / tan;          // cała broń mieści się w kadrze (z małym zapasem na obrót)
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null; if (ro) ro.observe(host); else addEventListener('resize', resize);
  function step(dt) {
    V.t += dt; V.idle += dt;
    if (!V.drag) {
      V.yaw += V.vy * dt; V.pitch = clamp(V.pitch + V.vp * dt, -0.75, 0.75);
      const k = Math.exp(-3.2 * dt); V.vy *= k; V.vp *= k;
      // po chwili bez ruchu broń wraca do ustawienia sklepowego i lekko się kołysze
      if (V.idle > 2.6 && Math.abs(V.vy) < 0.3) {
        const ty = DEF.yaw + (reduce ? 0 : 0.26 * Math.sin(V.t * 0.55)), a = 1 - Math.exp(-1.6 * dt);
        V.yaw = ty + wrapPi(V.yaw - ty); V.yaw += (ty - V.yaw) * a; V.pitch += (DEF.pitch - V.pitch) * a;
      }
    }
    V.zoom += (V.zoomT - V.zoom) * (1 - Math.exp(-10 * dt));
    const f = curId[0] === '@' ? fitP : fitD; fit = fit ? fit + (f - fit) * (1 - Math.exp(-9 * dt)) : f; cam.position.set(fit / V.zoom, 0, 0); cam.lookAt(0, 0, 0);
    if (cur) {
      inT = Math.min(1, inT + dt / 0.55);
      const e = easeOutCubic(inT), s = 0.55 + 0.45 * easeOutBack(inT);
      cur.pivot.position.set(0, 0, -1.25 * dir * (1 - e)); cur.pivot.scale.setScalar(s);
      cur.pivot.rotation.z = -V.pitch; cur.spin.rotation.y = V.yaw + 1.15 * dir * (1 - e);
    }
    for (let i = outs.length - 1; i >= 0; i--) {
      const o = outs[i]; o.t = Math.min(1, o.t + dt / (reduce ? 0.01 : 0.32)); const e = easeInCubic(o.t);
      o.m.pivot.position.set(0, 0, 1.25 * o.dir * e); o.m.pivot.scale.setScalar(Math.max(0.01, 1 - 0.55 * e));
      o.m.pivot.rotation.z = -V.pitch; o.m.spin.rotation.y = V.yaw - 0.9 * o.dir * e;
      if (o.t >= 1) { sc.remove(o.m.pivot); outs.splice(i, 1); }
    }
  }
  // postacie mają gotowe, płaskie kolory: bez krzywej tonalnej i ze światłem z przodu (jak na kartach); stoją i oddychają (czas)
  let people3d = null;
  function light() {
    const p = curId[0] === '@'; if (p) cur.g.userData.czas = 2 + V.t; if (p === people3d) return; people3d = p;
    r.toneMapping = p ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; amb.intensity = p ? 1.9 : 1.2; amb.groundColor.set(p ? 0x8a8078 : 0x2a1430); key.intensity = p ? 2 : 2.4; key.position.set(5, 4, 2); rim.intensity = p ? 0 : 1.6;
  }
  let raf = 0, last = 0;
  const frame = (now) => { raf = requestAnimationFrame(frame); const dt = Math.min(0.1, last ? (now - last) / 1000 : 0); last = now; step(dt); light(); r.render(sc, cam); };
  // przeciąganie (mysz / palec), bezwładność po puszczeniu
  cv.addEventListener('pointerdown', (e) => { if (e.button > 0) return; V.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; V.vy = V.vp = 0; V.idle = 0;
    try { cv.setPointerCapture(e.pointerId); } catch {} cv.classList.add('drag'); onInput(); });
  cv.addEventListener('pointermove', (e) => {
    const d = V.drag; if (!d || d.id !== e.pointerId) return;
    const now = performance.now(), dt = Math.max(8, now - d.t) / 1000, dx = e.clientX - d.x, dy = e.clientY - d.y;
    V.yaw += dx * 0.011; V.pitch = clamp(V.pitch + dy * 0.007, -0.75, 0.75);
    V.vy = clamp(V.vy * 0.4 + (dx * 0.011 / dt) * 0.6, -14, 14); V.vp = clamp(V.vp * 0.4 + (dy * 0.007 / dt) * 0.6, -6, 6);
    d.x = e.clientX; d.y = e.clientY; d.t = now; V.lastMove = now; V.idle = 0;
  });
  const end = (e) => { const d = V.drag; if (!d || d.id !== e.pointerId) return; V.drag = null; cv.classList.remove('drag'); if (performance.now() - V.lastMove > 90) V.vy = V.vp = 0; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('lostpointercapture', end);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); V.zoomT = clamp(V.zoomT * Math.exp(-e.deltaY * 0.0012), 0.7, 1.9); V.idle = 0; onInput(); }, { passive: false });
  cv.addEventListener('dblclick', () => { V.zoomT = 1; V.vy = V.vp = 0; V.idle = 99; });
  return {
    show, resize, people: !!people,
    start() { if (!raf) { resize(); last = 0; raf = requestAnimationFrame(frame); } },
    stop() { if (raf) cancelAnimationFrame(raf); raf = 0; },
    setSkin(id, sk) { const m = model(id); if ((m.g.userData.wskin || '') !== (sk || '')) applyWeaponSkin(m.g, sk); },
  };
}

const TXT = {
  pl: { 
    howSol: 'Wpłać SOL na swoje saldo w grze i po prostu je trzymaj. Broń nic nie kosztuje – SOL zostaje na koncie. Gdy saldo spadnie poniżej progu, broń znów się zablokuje.', deposit: 'Wpłać SOL',
    balance: 'Twoje saldo', refresh: 'Sprawdź saldo', checking: 'Sprawdzam…',
    ago: 'sprawdzone {t} temu', now: 'sprawdzone przed chwilą', open: 'Odblokowane',
    free: 'Za darmo – dostępna dla każdego', modes: 'Działa w 1v1 i Deathmatch (drabinka broni za zabójstwa daje tylko odblokowane bronie). Z botem i w Strzelnicy masz wszystkie bronie.',
    howTxt: 'Wyślij {s} na swój adres w grze i trzymaj go tam. Serwer sprawdza saldo co kilka minut – gdy tokenów ubędzie, broń znów się zablokuje.',
    addr: 'Twój adres w grze (Solana)', copy: 'Kopiuj', copied: 'Skopiowano adres', login: 'Zaloguj się, żeby zobaczyć saldo i swój adres do wpłaty.', loginBtn: 'Zaloguj się',
    off: 'Sklep nie jest jeszcze włączony – na razie każdy ma wszystkie bronie.', offline: 'Sklep działa z serwerem gry – tu masz wszystkie bronie.', close: 'Zamknij', err: 'Nie udało się sprawdzić salda – spróbuj za chwilę',
    st_dmg: 'Obrażenia', st_rof: 'Szybkostrzelność', st_acc: 'Celność', st_mag: 'Magazynek', c_pistol: 'Pistolet', c_hand: 'Pistolet ciężki', c_smg: 'Pistolet maszynowy', c_shot: 'Strzelba', c_rifle: 'Karabin szturmowy',
    net: 'sieć', drag: 'Przeciągnij, żeby obrócić · kółko: przybliż · 2× klik: od nowa' },
  en: { 
    howSol: 'Deposit SOL to your in-game balance and simply keep it there. The guns cost nothing – the SOL stays in your account. If the balance drops below a threshold, that gun locks again.', deposit: 'Deposit SOL',
    balance: 'Your balance', refresh: 'Check balance', checking: 'Checking…',
    ago: 'checked {t} ago', now: 'checked just now', open: 'Unlocked',
    free: 'Free – available to everyone', modes: 'Works in 1v1 and Deathmatch (the kill ladder only gives you unlocked guns). Vs bot and on the Range you have every gun.',
    howTxt: 'Send {s} to your in-game address and keep it there. The server checks the balance every few minutes – if it drops, the gun locks again.',
    addr: 'Your in-game address (Solana)', copy: 'Copy', copied: 'Address copied', login: 'Log in to see your balance and deposit address.', loginBtn: 'Log in',
    off: 'The Shop is not switched on yet – for now everyone has every gun.', offline: 'The Shop works with the game server – here you have every gun.', close: 'Close', err: 'Could not check the balance – try again shortly',
    st_dmg: 'Damage', st_rof: 'Fire rate', st_acc: 'Accuracy', st_mag: 'Magazine', c_pistol: 'Pistol', c_hand: 'Heavy pistol', c_smg: 'Submachine gun', c_shot: 'Shotgun', c_rifle: 'Assault rifle',
    net: 'network', drag: 'Drag to rotate · wheel: zoom · double-click: reset' },
  ru: { 
    howSol: 'Пополни игровой баланс в SOL и просто держи его. Оружие ничего не стоит – SOL остаётся на счёте. Если баланс упадёт ниже порога, оружие снова закроется.', deposit: 'Пополнить SOL',
    balance: 'Твой баланс', refresh: 'Проверить баланс', checking: 'Проверяю…',
    ago: 'проверено {t} назад', now: 'проверено только что', open: 'Открыто',
    free: 'Бесплатно – доступно всем', modes: 'Работает в 1v1 и Deathmatch (лестница оружия за убийства даёт только открытое оружие). С ботом и в тире – всё оружие.',
    howTxt: 'Отправь {s} на свой игровой адрес и держи его там. Сервер проверяет баланс каждые несколько минут – если токенов станет меньше, оружие снова закроется.',
    addr: 'Твой игровой адрес (Solana)', copy: 'Копировать', copied: 'Адрес скопирован', login: 'Войди, чтобы увидеть баланс и адрес для пополнения.', loginBtn: 'Войти',
    off: 'Магазин ещё не включён – пока у всех всё оружие.', offline: 'Магазин работает с игровым сервером – здесь у тебя всё оружие.', close: 'Закрыть', err: 'Не удалось проверить баланс – попробуй чуть позже',
    st_dmg: 'Урон', st_rof: 'Скорострельность', st_acc: 'Точность', st_mag: 'Магазин', c_pistol: 'Пистолет', c_hand: 'Тяжёлый пистолет', c_smg: 'Пистолет-пулемёт', c_shot: 'Дробовик', c_rifle: 'Штурмовая винтовка',
    net: 'сеть', drag: 'Тяни, чтобы вращать · колесо: зум · двойной клик: сброс' },
  es: { 
    howSol: 'Deposita SOL en tu saldo del juego y simplemente mantenlo. Las armas no cuestan nada: el SOL se queda en tu cuenta. Si el saldo baja del umbral, el arma se vuelve a bloquear.', deposit: 'Depositar SOL',
    balance: 'Tu saldo', refresh: 'Comprobar saldo', checking: 'Comprobando…',
    ago: 'comprobado hace {t}', now: 'comprobado ahora mismo', open: 'Desbloqueada',
    free: 'Gratis – disponible para todos', modes: 'Funciona en 1v1 y Deathmatch (la escalera de armas por bajas solo da armas desbloqueadas). Contra el bot y en la galería tienes todas las armas.',
    howTxt: 'Envía {s} a tu dirección del juego y mantenlo allí. El servidor comprueba el saldo cada pocos minutos: si baja, el arma se vuelve a bloquear.',
    addr: 'Tu dirección del juego (Solana)', copy: 'Copiar', copied: 'Dirección copiada', login: 'Inicia sesión para ver tu saldo y tu dirección de depósito.', loginBtn: 'Iniciar sesión',
    off: 'La Tienda aún no está activada: por ahora todos tienen todas las armas.', offline: 'La Tienda funciona con el servidor del juego: aquí tienes todas las armas.', close: 'Cerrar', err: 'No se pudo comprobar el saldo, inténtalo en un momento',
    st_dmg: 'Daño', st_rof: 'Cadencia', st_acc: 'Precisión', st_mag: 'Cargador', c_pistol: 'Pistola', c_hand: 'Pistola pesada', c_smg: 'Subfusil', c_shot: 'Escopeta', c_rifle: 'Fusil de asalto',
    net: 'red', drag: 'Arrastra para girar · rueda: zoom · doble clic: restablecer' },
};
// skiny broni: progi i stany (nazwy skinów są własne – jak w CS – i się nie tłumaczą)
const WTXT = {
  pl: { w_title: 'Skiny broni', w_free: 'Zwykłe', w_mid: 'Rzadkie', w_legend: 'Legendarne', w_freeP: 'za darmo', w_from: 'od {n} {s}', w_mln: '{n} mln',
    w_on: 'Założony na tę broń', w_pick: 'Kliknij, żeby założyć', w_try: 'Podgląd – odblokujesz, trzymając {n} {s}', w_sol: '≈ {n} SOL' },
  en: { w_title: 'Weapon skins', w_free: 'Standard', w_mid: 'Rare', w_legend: 'Legendary', w_freeP: 'free', w_from: 'from {n} {s}', w_mln: '{n}M',
    w_on: 'Equipped on this gun', w_pick: 'Click to equip', w_try: 'Preview – hold {n} {s} to unlock', w_sol: '≈ {n} SOL' },
  ru: { w_title: 'Скины оружия', w_free: 'Обычные', w_mid: 'Редкие', w_legend: 'Легендарные', w_freeP: 'бесплатно', w_from: 'от {n} {s}', w_mln: '{n} млн',
    w_on: 'Надет на это оружие', w_pick: 'Нажми, чтобы надеть', w_try: 'Предпросмотр – откроется, если держать {n} {s}', w_sol: '≈ {n} SOL' },
  es: { w_title: 'Skins de armas', w_free: 'Comunes', w_mid: 'Raros', w_legend: 'Legendarios', w_freeP: 'gratis', w_from: 'desde {n} {s}', w_mln: '{n} M',
    w_on: 'Equipado en esta arma', w_pick: 'Haz clic para equipar', w_try: 'Vista previa – mantén {n} {s} para desbloquear', w_sol: '≈ {n} SOL' },
};
for (const l in WTXT) Object.assign(TXT[l], WTXT[l]);
const WTXT2 = {
  pl: { w_eq: 'Założony', w_ok: 'Odblokowane', w_need: 'Brakuje {n} {s}', w_login: 'Zaloguj się', w_tier_free: 'Zwykły', w_tier_mid: 'Rzadki', w_tier_legend: 'Legendarny' },
  en: { w_eq: 'Equipped', w_ok: 'Unlocked', w_need: '{n} {s} to go', w_login: 'Log in', w_tier_free: 'Standard', w_tier_mid: 'Rare', w_tier_legend: 'Legendary' },
  ru: { w_eq: 'Надет', w_ok: 'Открыто', w_need: 'Не хватает {n} {s}', w_login: 'Войди', w_tier_free: 'Обычный', w_tier_mid: 'Редкий', w_tier_legend: 'Легендарный' },
  es: { w_eq: 'Equipado', w_ok: 'Desbloqueado', w_need: 'Faltan {n} {s}', w_login: 'Inicia sesión', w_tier_free: 'Común', w_tier_mid: 'Raro', w_tier_legend: 'Legendario' },
};
for (const l in WTXT2) Object.assign(TXT[l], WTXT2[l]);
// tryb 'hold': token na podpiętym własnym portfelu albo SOL w grze o tej samej wartości (serwer: serwer/arsenal.mjs, /api/hold/*)
const HTXT = {
  pl: {
    howHold: 'Dwie drogi, liczy się lepsza: podepnij swój portfel (Phantom, Solflare) z tokenem {s} – tokeny zostają u Ciebie – albo bez portfela trzymaj SOL w grze o tej samej wartości (po bieżącym kursie {s}).',
    opt1: 'Portfel z {s}', link: 'Podepnij portfel', unlink: 'Odepnij', linking: 'Podpisz w portfelu…', linkOk: 'Portfel podpięty', unlinkOk: 'Portfel odpięty',
    noWallet: 'Nie wykryto portfela Solana (Phantom, Solflare) w tej przeglądarce', rejected: 'Anulowano w portfelu', orSol: 'albo {n} SOL w grze', fromWallet: 'portfel {a}', fromSol: 'z {n} SOL w grze',
    ca: 'CA tokenu', noPrice: 'Brak kursu {s} – SOL w grze chwilowo nie odblokowuje broni. Spróbuj za chwilę.', signFree: 'Podpis nic nie kosztuje i nie wysyła transakcji.' },
  en: {
    howHold: 'Two ways, the better one counts: link your own wallet (Phantom, Solflare) holding {s} – the tokens stay with you – or, without a wallet, keep SOL in the game worth the same (at the current {s} price).',
    opt1: 'Wallet with {s}', link: 'Link wallet', unlink: 'Unlink', linking: 'Sign in your wallet…', linkOk: 'Wallet linked', unlinkOk: 'Wallet unlinked',
    noWallet: 'No Solana wallet (Phantom, Solflare) found in this browser', rejected: 'Cancelled in the wallet', orSol: 'or {n} SOL in the game', fromWallet: 'wallet {a}', fromSol: 'from {n} SOL in the game',
    ca: 'Token CA', noPrice: 'No {s} price right now – SOL in the game does not unlock guns for the moment. Try again shortly.', signFree: 'Signing is free and sends no transaction.' },
  ru: {
    howHold: 'Два пути, считается лучший: подключи свой кошелёк (Phantom, Solflare) с токеном {s} – токены остаются у тебя – или без кошелька держи SOL в игре на ту же сумму (по текущему курсу {s}).',
    opt1: 'Кошелёк с {s}', link: 'Подключить кошелёк', unlink: 'Отключить', linking: 'Подпиши в кошельке…', linkOk: 'Кошелёк подключён', unlinkOk: 'Кошелёк отключён',
    noWallet: 'В этом браузере не найден кошелёк Solana (Phantom, Solflare)', rejected: 'Отменено в кошельке', orSol: 'или {n} SOL в игре', fromWallet: 'кошелёк {a}', fromSol: 'из {n} SOL в игре',
    ca: 'CA токена', noPrice: 'Нет курса {s} – SOL в игре пока не открывает оружие. Попробуй чуть позже.', signFree: 'Подпись бесплатна и не отправляет транзакцию.' },
  es: {
    howHold: 'Dos caminos, cuenta el mejor: conecta tu propia cartera (Phantom, Solflare) con el token {s} – los tokens se quedan contigo – o, sin cartera, guarda SOL en el juego por el mismo valor (al precio actual de {s}).',
    opt1: 'Cartera con {s}', link: 'Conectar cartera', unlink: 'Desconectar', linking: 'Firma en tu cartera…', linkOk: 'Cartera conectada', unlinkOk: 'Cartera desconectada',
    noWallet: 'No se encontró una cartera de Solana (Phantom, Solflare) en este navegador', rejected: 'Cancelado en la cartera', orSol: 'o {n} SOL en el juego', fromWallet: 'cartera {a}', fromSol: 'de {n} SOL en el juego',
    ca: 'CA del token', noPrice: 'Sin precio de {s} ahora mismo: el SOL del juego no desbloquea armas por el momento. Inténtalo en un rato.', signFree: 'Firmar es gratis y no envía ninguna transacción.' },
};
for (const l in HTXT) Object.assign(TXT[l], HTXT[l]);
for (const l in STXT) Object.assign(TXT[l], STXT[l]);
// portfel Solana w przeglądarce (Phantom, Solflare, Backpack) – musi umieć podpisać wiadomość
const solProvider = () => { const w = typeof window !== 'undefined' ? window : {}; return [w.phantom && w.phantom.solana, w.solflare, w.backpack, w.solana].find((p) => p && typeof p.connect === 'function' && typeof p.signMessage === 'function') || null; };
const short = (a) => (a ? a.slice(0, 4) + '…' + a.slice(-4) : '');
const CAT = { glock: 'c_pistol', usps: 'c_pistol', ak47: 'c_rifle', m4a1s: 'c_rifle' };
const ORDER = ['glock', 'usps', 'ak47', 'm4a1s'];   // jak na serwerze: pistolet + bronie z progiem
const IC = {
  gun: '<svg viewBox="0 0 64 32" fill="currentColor"><path d="M2 9h40l2-3h6v3h12v5H50l-2 3H36l-4 3v8h-9l2-11H2z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  ref: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="1"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  rot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12c0-2.2 4-4 9-4s9 1.8 9 4-4 4-9 4"/><path d="M8.5 13.5L12 16l-3.5 2.5"/></svg>',
  token: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffc629"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 8.5v7M9.5 12h5" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
  sol: '<svg viewBox="0 0 398 312"><defs><linearGradient id="arsol" x1="361" y1="-37" x2="141" y2="383" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#00ffa3"/><stop offset="1" stop-color="#dc1fff"/></linearGradient></defs><g fill="url(#arsol)"><path d="M64.6 237.9c2.4-2.4 5.7-3.8 9.2-3.8h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1z"/><path d="M64.6 3.8C67.1 1.4 70.4 0 73.8 0h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1z"/><path d="M333.1 120.1c-2.4-2.4-5.7-3.8-9.2-3.8H6.5c-5.8 0-8.7 7-4.6 11.1l62.7 62.7c2.4 2.4 5.7 3.8 9.2 3.8h317.4c5.8 0 8.7-7 4.6-11.1z"/></g></svg>',
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---- sklep ----
// Towar: 'g:<broń>', 'w:<skin broni>', 'p:<próg skinów>' (pakiet), 'c:<postać>', 'a:helm' / 'a:cape'. Nic nie jest pobierane: broń i skiny odblokowuje saldo (próg), postacie i dodatki są darmowe.
const TABS = ['feat', 'guns', 'skins', 'chars', 'mine'];
const TIERS = ['legend', 'mid', 'free'];
// tło karty [środek, brzeg]: dobrane do przedmiotu, żeby się od niego odcinał (kolor rzadkości jest na kresce nad nazwą)
const PAL = { gold: ['#b65cff', '#3f0d99'], damascus: ['#3fb6ff', '#0b3fae'], lava: ['#4b55c9', '#140f45'], galaxy: ['#ffb3dc', '#8a3fe6'], hologram: ['#5f5bd6', '#1a1257'],
  tiger: ['#35dccb', '#0a5a9c'], carbon: ['#ffc24a', '#e2560f'], miami: ['#8fe9ff', '#2f6df0'], vicecamo: ['#ffe985', '#f59a1f'], chrome: ['#ff5d6c', '#9c0c38'],
  '': ['#8fb3d9', '#33507a'], desert: ['#63c0ff', '#1b55c4'], woodland: ['#ffd27d', '#d1741c'], urban: ['#ff9a5c', '#b8341d'],
  glock: ['#ffb84d', '#d4500f'], usps: ['#4fd1ff', '#0f55c9'], ak47: ['#ff5148', '#8d0b1c'], m4a1s: ['#a678ff', '#3a149c'],
  ziarek: ['#69c8ff', '#1f49cf'], mietek: ['#ff9bd8', '#7e2be0'], malinek: ['#ffe36b', '#f0861a'], helm: ['#8be0c0', '#0f6b6b'], cape: ['#8d9cff', '#2b2aa8'], legend: ['#effdff', '#6cc6e6'], mid: ['#5fe0ff', '#1b46d8'] };
const GBADGE = { usps: 'sh_bSup', ak47: 'sh_bDmg' };
const CONF = ['#fdf11d', '#e3127c', '#28d7ff', '#ffffff', '#9cf01c', '#ffb01f'];
// kto z czym pozuje na zdjęciu: [postać, broń, skin, przesunięcie w bok, obrót, w głąb]
const PACKS = { legend: [['malinek', 'usps', 'hologram', -.41, -.3, .5], ['ziarek', 'm4a1s', 'galaxy', .43, .5, .5], ['mietek', 'ak47', 'gold', -.03, .5, -.4]], mid: [['ziarek', 'usps', 'chrome', -.41, -.3, .5], ['mietek', 'ak47', 'tiger', .43, .5, .5], ['malinek', 'm4a1s', 'miami', -.03, .5, -.4]] };

// skiny = { lista: [{id, nazwa}], get: () => ({id, helm, cape}), set: ({id?, helm?, cape?}), model: (skin, broń?, skinBroni?) => Object3D } – postacie z lobby.js
export function createArsenal({ root, getLang, toast = () => {}, sfx = {}, wallet = () => null, acct = () => null, skiny = null, openAuth = () => {}, openWallet = () => {}, onNews = () => {} }) {
  const T = (k, v) => { let s = (TXT[getLang()] || TXT.en)[k] ?? TXT.en[k] ?? k; if (v) for (const n in v) s = s.split('{' + n + '}').join(v[n]); return s; };
  const loc = () => ({ pl: 'pl-PL', en: 'en-US', ru: 'ru-RU', es: 'es-ES' })[getLang()] || 'en-US';
  const play = (k) => { if (sfx[k]) sfx[k](); };
  const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (!document.getElementById('lb-ars-css')) { const st = document.createElement('style'); st.id = 'lb-ars-css'; st.textContent = SCSS; document.head.appendChild(st); }

  const ft = 'lb-ars-font'; if (!document.getElementById(ft)) { const l = document.createElement('link'); l.id = ft; l.rel = 'stylesheet'; l.href = SFONT; document.head.appendChild(l); }

  const ov = document.createElement('div'); ov.className = 'lb-ars'; ov.id = 'lb-arsenal'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  ov.innerHTML = `<div class="ars-hd"><h2></h2><div class="ars-tabs" role="tablist"></div>
      <div class="ars-rt"><div class="ars-box ars-bal"><span class="v" style="display:flex;align-items:center;gap:8px"></span><span class="sp"></span><button type="button" class="ref">${IC.ref}</button><button type="button" class="add" data-a="deposit">${SIC.plus}</button></div><button type="button" class="ars-box x">${IC.x}</button></div></div>
    <div class="ars-note" hidden></div><div class="ars-main"></div><div class="ars-rail"></div><button type="button" class="ars-next" data-next="1"><i>${SIC.arr}</i><span></span></button>
    <div class="ars-insp" hidden><div class="ars-view" hidden></div><div class="ars-pic" hidden></div><button type="button" class="ars-back" data-back="1">${SIC.arr}<span></span></button><span class="ars-hint">${IC.rot}<span></span></span><div class="ars-pan"></div></div>
    <div class="ars-fx" aria-hidden="true"></div>`;
  root.appendChild(ov);
  const Q = (s) => ov.querySelector(s);

  // stan: s = odpowiedź serwera (GET /api/arsenal); null = jeszcze nie ma / brak serwera
  let s = null, busy = false, forUser = undefined, lastFetch = 0, err = '';
  let tab = 'feat', pick = '', gun = 'ak47', mainSig = '', howOpen = false, enter = true, sec = 0, from = null;   // pick = przedmiot w podglądzie ('' = lista), from = karta, z której go otwarto
  let viewer, hintDone = false;                             // podgląd 3D (undefined = jeszcze nie tworzony, null = brak WebGL – zdjęcia)
  const hideHint = () => { if (hintDone) return; hintDone = true; Q('.ars-hint').classList.add('off'); };
  const W = () => wallet();
  const online = () => !!(W() && W().api);
  const guns = () => [...(s && s.base ? [s.base, ...(s.guns || [])] : ORDER)].filter((id) => WEAPON_STATS[id]);
  const active = () => !!(s && s.enabled);
  const holdMode = () => !!(s && s.unit === 'hold');
  const solMode = () => !!(s && s.unit !== 'token' && s.unit !== 'hold');
  const sym = () => (solMode() ? 'SOL' : s && s.symbol ? s.symbol : 'TOKEN');
  const pSol = () => (holdMode() && s.priceSol > 0 ? s.priceSol : 0);   // ile SOL kosztuje 1 token
  // tryb 'hold': tokeny na podpiętym portfelu i SOL w grze (na żywo z portfela w grze) przeliczony na tokeny – liczy się większe
  const holdParts = () => { const a = acct(), sol = a && typeof a.sol === 'number' ? a.sol : (s.sol || 0), p = pSol();
    const solTok = p ? sol / p : (s.solTok || 0), wallet = s.wallet ? (s.walletBalance || 0) : 0;
    return { sol, solTok, wallet, linked: !!s.wallet, source: s.wallet && wallet >= solTok ? 'wallet' : 'sol', amount: Math.max(wallet, solTok) }; };
  // saldo: w trybie SOL – na żywo z portfela w grze (po wpłacie od razu), w trybie tokenu – z serwera
  const bal = () => { const a = acct(); if (!a) return 0; if (holdMode()) return holdParts().amount; if (solMode() && typeof a.sol === 'number') return a.sol; return (s && s.balance) || 0; };
  const numSol = (v) => (+v || 0).toLocaleString(loc(), { maximumFractionDigits: v >= 10 ? 2 : v >= 0.01 ? 4 : 6 });
  // kwota z jednostką: miliony tokenów skrótem; brakująca część zaokrąglona w górę, żeby po dopłacie próg na pewno był spełniony
  const amt = (v, up = false) => { v = +v || 0; if (solMode()) { if (up && v > 0) v = Math.ceil(v * 1e4 - 1e-6) / 1e4; return numSol(v) + ' SOL'; }
    if (v >= 1e6) { if (up) v = Math.ceil(v / 1e4 - 1e-6) * 1e4; return T('w_mln', { n: (v / 1e6).toLocaleString(loc(), { maximumFractionDigits: 2 }) }) + ' ' + sym(); }
    return (up ? Math.ceil(v) : Math.floor(v)).toLocaleString(loc()) + ' ' + sym(); };
  const usdOf = (v) => { const sol = holdMode() ? v * pSol() : solMode() ? v : 0, u = s && s.price ? sol * s.price : 0;
    return u > 0 ? '≈ $' + u.toLocaleString(loc(), { maximumFractionDigits: u >= 100 ? 0 : 2 }) : ''; };
  async function call(method, p, body) {
    const w = W(); if (!w || !w.api) throw new Error('offline');
    const r = await fetch(w.api + '/api' + p, { method, headers: { 'Content-Type': 'application/json', ...(w.token && w.token !== 'local' ? { Authorization: 'Bearer ' + w.token } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    let j = {}; try { j = await r.json(); } catch {}
    if (!r.ok) throw new Error(j.message ? srvText(j.message, getLang()) : 'HTTP ' + r.status);
    return j;
  }
  async function load(force) {
    if (!online()) { s = null; render(); return; }
    if (busy) return; busy = true; err = ''; renderBal();
    try { s = await call(force ? 'POST' : 'GET', force && acct() ? '/arsenal/refresh' : '/arsenal'); lastFetch = Date.now(); if (s.error) err = errText(s.error); }
    catch (e) { err = T('err'); }
    busy = false; render();
  }
  const errText = (m) => (/kursu tokenu/.test(m) ? T('noPrice', { s: s && s.symbol ? s.symbol : 'TOKEN' }) : T('err'));
  // podpięcie własnego portfela: kod od serwera -> podpis wiadomości w portfelu (bez transakcji) -> serwer sprawdza podpis
  let linking = false;
  async function linkWallet() {
    if (linking) return; const p = solProvider(); if (!p) { toast(T('noWallet'), 'err'); return; }
    linking = true; render();
    try {
      const c = await p.connect(), pk = (c && c.publicKey) || p.publicKey; const address = pk && pk.toString();
      if (!address) throw new Error(T('rejected'));
      const { message } = await call('POST', '/hold/nonce');
      let r; try { r = await p.signMessage(new TextEncoder().encode(message), 'utf8'); } catch { throw new Error(T('rejected')); }
      const sig = r && r.signature ? r.signature : r; if (!sig || !sig.length) throw new Error(T('rejected'));
      const j = await call('POST', '/hold/link', { address, message, signature: btoa(String.fromCharCode(...new Uint8Array(sig))) });
      s = j; err = s.error ? errText(s.error) : ''; lastFetch = Date.now(); const a = acct(); if (a) a.holdWallet = address; toast(T('linkOk'), 'ok');
    } catch (e) { toast(e && e.message ? e.message : T('err'), 'err'); }
    linking = false; render();
  }
  async function unlinkWallet() {
    try { s = await call('POST', '/hold/unlink'); err = s.error ? errText(s.error) : ''; const a = acct(); if (a) a.holdWallet = ''; toast(T('unlinkOk'), 'ok'); }
    catch (e) { toast(e && e.message ? e.message : T('err'), 'err'); }
    render();
  }

  // skiny broni: najwyższy dostępny próg z salda (jak serwer: Arsenał wyłączony = wszystkie)
  const wsNeed = () => (s && s.wskin) || { mid: 1e6, legend: 2e6 };
  const wsRank = () => { if (!s || !active()) return s ? 2 : 0; if (!acct()) return 0; const b = bal(), n = wsNeed(); return b + 1e-9 >= n.legend ? 2 : b + 1e-9 >= n.mid ? 1 : 0; };
  // skin założony na broń (zablokowany po spadku salda = fabryczny)
  const eqSkin = (g) => { const c = chosen(g); return TIER_RANK[(WSKIN[c] || WSKIN['']).tier] <= wsRank() ? c : ''; };

  // ---- towar: opis, próg, stan ----
  const chars = () => (skiny && skiny.lista) || [];
  const worn = () => (skiny ? skiny.get() : { id: '', helm: false, cape: false });
  const products = () => [...guns().map((g) => 'g:' + g), ...WSKINS.map((k) => 'w:' + k.id), ...chars().map((c) => 'c:' + c.id), ...(skiny ? ['a:helm', 'a:cape'] : [])];
  function item(p, g = gun) {
    const k = p[0], id = p.slice(2), b = bal();
    if (k === 'p') { const r = TIER_RANK[id], own = r <= wsRank(); return { p, k, id, name: T(id === 'legend' ? 'sh_packL' : 'sh_packM'), tier: id, kind: T('sh_n', { a: WSKINS.filter((x) => x.tier === id).length, b: guns().length }), need: active() ? wsNeed()[id] : 0, own, eq: false, off: !active() && !own }; }
    if (k === 'g') { const need = active() && id !== s.base ? s.need[id] ?? Infinity : 0;
      return { p, k, id, name: WEAPON_STATS[id].name, tier: 'gun', kind: T(CAT[id] || 'c_rifle'), need, own: b + 1e-9 >= need, eq: false }; }
    if (k === 'w') { const w = WSKIN[id], r = TIER_RANK[w.tier]; const own = r <= wsRank();
      return { p, k, id, name: w.name, tier: w.tier, kind: T('w_tier_' + w.tier), need: r && active() ? wsNeed()[w.tier] : 0, own, eq: own && !!acct() && eqSkin(g) === id, anim: !!w.anim, off: !!r && !active() && !own }; }
    const w = worn(); if (k === 'c') { const i = chars().findIndex((c) => c.id === id); return { p, k, id, name: chars()[i].nazwa, tier: 'char', kind: T('sh_char'), need: 0, own: true, eq: w.id === id }; }
    return { p, k, id, name: T('sh_' + id), tier: 'char', kind: T('sh_acc'), need: 0, own: true, eq: !!w[id] };
  }
  const left = (it) => Math.max(0, it.need - bal());

  // ---- nowo odblokowane (od ostatniego zamknięcia sklepu): plakietki „Nowe”, licznik na przycisku w lobby, konfetti ----
  let news = new Set(), cheered = '';
  const seenKey = () => 'bl-sklep-' + acct().username;
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  function checkNews() {
    if (!active() || !acct() || err || (solMode() && typeof acct().sol !== 'number' && !lastFetch)) { news = new Set(); onNews(0); return; }
    const own = products().filter((p) => /^[gw]:/.test(p) && item(p).own); let seen = null; try { seen = JSON.parse(store.get(seenKey())); } catch {}
    if (!Array.isArray(seen)) { store.set(seenKey(), JSON.stringify(own)); news = new Set(); }   // pierwsza wizyta: nic nie jest „nowe”
    else news = new Set(own.filter((p) => !seen.includes(p)));
    onNews(news.size);
  }
  function markSeen() { if (!news.size || !acct()) return; let seen = []; try { seen = JSON.parse(store.get(seenKey())) || []; } catch {} store.set(seenKey(), JSON.stringify([...new Set([...seen, ...news])])); news = new Set(); onNews(0); }
  function cheer() {
    const k = [...news].join(); if (!k || k === cheered || ov.hidden) { cheered = k; return; }
    cheered = k; const first = item([...news][0]); setTimeout(() => { if (ov.hidden) return; burst(110, true); play('reveal'); }, 350);
    toast(news.size > 1 ? T('sh_unlMany', { n: news.size }) : T('sh_unl', { n: first.name }), 'ok');
  }
  // konfetti: z podglądu (założenie) albo z całej góry ekranu (odblokowanie)
  function burst(n, wide) {
    if (calm()) return; const fx = Q('.ars-fx'), o = ov.getBoundingClientRect(), r = Q('.ars-insp').getBoundingClientRect(); let h = '';
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 140 + Math.random() * 380, x = wide ? Math.random() * o.width : r.left - o.left + r.width * .34, y = wide ? o.height * .28 : r.top - o.top + r.height / 2;
      h += `<i style="left:${x | 0}px;top:${y | 0}px;background:${CONF[i % CONF.length]};--x:${(Math.cos(a) * v) | 0}px;--yy:${(Math.sin(a) * v * .8 + (wide ? 260 : 130)) | 0}px;--r:${(Math.random() * 900 - 450) | 0}deg;--d:${(1 + Math.random() * .9).toFixed(2)}s"></i>`;
    }
    const d = document.createElement('div'); d.innerHTML = h; fx.appendChild(d); setTimeout(() => d.remove(), 2100);
  }

  // ---- zdjęcia na karty: broń w skinie, postać albo pakiet (osobny renderer, jedno na raz, zapamiętane) ----
  // klucz: kształt|broń:skin, kształt|@postać:broń:skin albo kształt|#próg; kształty: t = wysoka karta, s = mała, w = szeroka, i = miniatura
  const SHAPE = { t: [460, 700, 0.8], s: [460, 260, 0.36], w: [980, 700, 0.3], i: [200, 130, 0.3] };
  const ICONS = new Map(), iconQ = []; let iconR, iconBusy = false;
  function studio() {
    if (iconR !== undefined) return iconR;
    try {
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setClearColor(0x000000, 0); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMappingExposure = 1.12;
      const sc = new THREE.Scene(), pm = new THREE.PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
      const amb = new THREE.HemisphereLight(0xffffff, 0x605880, 1.5), key = new THREE.DirectionalLight(0xffffff, 2.8), rim = new THREE.DirectionalLight(0xffffff, 1.6); rim.position.set(-3, 2, -3); sc.add(amb, key, rim);
      iconR = { r, sc, env, amb, key, rim, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60), guns: new Map(), last: '' };
    } catch { iconR = null; }
    return iconR;
  }
  function shootGun(R, id, sk, W, H, roll) {
    let w = R.guns.get(id); if (!w) { w = createWeapon(id, { fx: false }); const c = new THREE.Box3().setFromObject(w.group).getCenter(new THREE.Vector3()); w.group.position.sub(c); w.box = new THREE.Group(); w.box.add(w.group); w.rol = new THREE.Group(); w.rol.add(w.box); R.guns.set(id, w); }
    if (PISTOLS.has(id)) roll *= 0.45;
    applyWeaponSkin(w, sk); w.box.rotation.set(0, -0.42, 0); w.rol.rotation.set(roll, 0, 0); R.sc.add(w.rol); w.rol.updateMatrixWorld(true);   // kamera z boku (+X), lufa w prawo i w górę
    const b = new THREE.Box3().setFromObject(w.rol, true), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = Math.max(s.z / W, s.y / H) * (PISTOLS.has(id) ? 0.62 : 0.55), C = R.cam;
    C.left = -k * W; C.right = k * W; C.top = k * H; C.bottom = -k * H; C.position.set(10, c.y, c.z); C.lookAt(0, c.y, c.z); C.updateProjectionMatrix();
    R.r.toneMapping = THREE.ACESFilmicToneMapping; R.sc.environment = R.env; R.amb.intensity = 1.5; R.key.intensity = 2.8; R.key.position.set(5, 5, 2); R.rim.intensity = 1.6;
    R.r.render(R.sc, C); R.sc.remove(w.rol);
  }
  // postacie: bez krzywej tonalnej (ich kolory są już gotowe), kamera daleko z przodu (-Z), kadr od kolan albo od pasa w górę
  function shootPeople(R, list, W, H, h, cy) {
    const g = new THREE.Group(), C = R.cam; for (const [who, gun, sk, x, yaw, z] of list) { const m = skiny.model(who, gun, sk); m.scale.setScalar(1.5 / 1.62); m.position.set(-x, 0, z); m.rotation.y = yaw; g.add(m); }
    R.sc.add(g); g.updateMatrixWorld(true); C.left = -h / 2 * W / H; C.right = h / 2 * W / H; C.top = h / 2; C.bottom = -h / 2; C.position.set(0, cy, -12); C.lookAt(0, cy, 0); C.updateProjectionMatrix();
    R.r.toneMapping = THREE.NoToneMapping; R.sc.environment = R.env; R.amb.intensity = 1.9; R.key.intensity = 2; R.key.position.set(2, 4, -5); R.rim.intensity = 0;
    R.r.render(R.sc, C); R.sc.remove(g);
  }
  function shoot(R, key) {
    const [sh, what] = key.split('|'), [W, H, roll] = SHAPE[sh]; if (R.last !== sh) { R.last = sh; R.r.setSize(W, H, false); }
    if (what[0] === '#') { shootPeople(R, PACKS[what.slice(1)], W, H, 1.06, 1.01); return; }
    const [a, b, c] = what.split(':'); if (a[0] !== '@') return shootGun(R, a, b, W, H, roll);
    const who = a.slice(1), back = /cape/.test(who) && !b, helm = /helm/.test(who) && !b;
    shootPeople(R, [[who, b || '', c || '', 0, back ? 2.62 : b ? 0.62 : -0.32, 0]], W, H, sh === 't' ? (helm ? 0.98 : back ? 1.42 : 1.26) : helm ? 0.62 : 0.8, sh === 't' ? (helm ? 1.13 : back ? 0.86 : 0.93) : helm ? 1.27 : 1.17);
  }
  // now = podgląd: jego zdjęcia przed kartami z listy; zdjęć kart, których już nie ma na ekranie, nie robimy
  function iconFor(key, img, now) { const cb = (url) => { if (url && img.isConnected) { img.src = url; img.classList.add('ready'); } }; if (ICONS.has(key)) return cb(ICONS.get(key)); const j = { key, cb, img }; if (now) { const i = iconQ.findIndex((x) => !x.now); j.now = 1; iconQ.splice(i < 0 ? iconQ.length : i, 0, j); } else iconQ.push(j); pumpIcons(); }
  function pumpIcons() {
    if (iconBusy || !iconQ.length) return; iconBusy = true;
    setTimeout(() => {   // timer, nie requestAnimationFrame: zdjęcia robią się też, gdy karta przeglądarki jest w tle
      const job = iconQ.shift(), done = (url) => { ICONS.set(job.key, url); job.cb(url); iconBusy = false; pumpIcons(); };
      if (!job.img.isConnected) { iconBusy = false; return pumpIcons(); }
      if (ICONS.has(job.key)) return done(ICONS.get(job.key)); const R = studio(); if (!R) return done('');
      try { shoot(R, job.key); R.r.domElement.toBlob((b) => done(b ? URL.createObjectURL(b) : ''), 'image/webp', 0.93); } catch (e) { console.warn('Sklep, zdjęcie', job.key, e); done(''); }
    }, 8);
  }
  const fillArt = (box, now) => box.querySelectorAll('img[data-icon]').forEach((img) => iconFor(img.dataset.icon, img, now));

  // ---- klocki ----
  const pic = (key) => `<img alt="" data-icon="${esc(key)}">`;
  const coin = () => (solMode() ? IC.sol : IC.token);
  const plain = (v, up) => amt(v, up).replace(/ [^ ]+$/, '');              // kwota bez symbolu (obok stoi moneta)
  const pal = (it) => { const c = PAL[it.id] || PAL.usps; return `--a:${c[0]};--b:${c[1]}`; };
  const artKey = (it, g, sh) => (it.k === 'g' ? `${sh}|${it.id}:${eqSkin(it.id)}` : it.k === 'w' ? `${sh}|${g}:${it.id}` : it.k === 'p' ? `${sh}|#${it.id}` : it.k === 'c' ? `${sh}|@${it.id}` : `${sh}|@${it.id === 'helm' ? 'mietek+helm' : 'malinek+cape'}`);
  function price(it) {
    if (it.eq) return `<span class="pr eq"><span>${esc(T('sh_eq'))}</span></span>`;
    if (it.off || (!s && online() && it.k === 'g')) return `<span class="pr"><span>${it.off ? '—' : '…'}</span></span>`;
    if (it.own) return `<span class="pr ok"><span>${esc(T(it.need > 0 ? 'sh_own' : 'sh_free'))}</span></span>`;
    const k = acct() ? Math.min(100, bal() / it.need * 100) : 0;            // pasek pod ceną = ile już masz
    return `<span class="pr">${k > 0 ? `<i style="width:${k.toFixed(1)}%"></i>` : ''}<small>${esc(T('sh_hold'))}</small><span>${esc(plain(it.need))}</span>${coin()}</span>`;
  }
  function flag(it, f) {
    if (news.has(it.p)) return ['', T('sh_new') + '!'];
    if (f === 'goal') return ['pk', T('sh_left', { n: amt(left(it), true) })];
    if (it.k === 'p') return ['', T('sh_nIt', { n: WSKINS.filter((x) => x.tier === it.id).length })];
    if (it.anim) return ['', T('sh_animT')]; if (it.k === 'g' && GBADGE[it.id]) return ['', T(GBADGE[it.id])]; return null;
  }
  let ci = 0;
  // size: '' wysoka, 'sm' połowa wysokości, 'wd' podwójna szerokość
  function card(p, size = '', { g = gun, f = '', key = '' } = {}) {
    const it = item(p, g), fl = size === 'sm' && f !== 'goal' && !news.has(p) ? null : flag(it, f), ppl = /^[cap]/.test(it.k);
    return `<button type="button" class="ars-it r-${it.tier}${size ? ' ' + size : ''}${ppl || key.includes('@') ? ' ch' : ''}${it.k === 'p' || it.tier === 'legend' || it.k === 'g' ? ' st' : ''}" style="--i:${ci++};${pal(it)}" data-p="${it.p}" data-g="${g}">
      ${fl ? `<span class="tg ${fl[0]}">${esc(fl[1])}</span>` : ''}<span class="art">${pic(key || artKey(it, g, size === 'sm' ? 's' : size === 'wd' ? 'w' : 't'))}</span><span class="pl"><span>${esc(it.name)}</span></span>${price(it)}</button>`;
  }
  const holdLabel = (tier) => { const it = item('p:' + tier); return it.off ? '' : it.own ? T('sh_own') : T('sh_hold') + ' ' + amt(it.need); };
  const section = (title, sub, cards, right = '') => `<section class="ars-sec"><div class="ars-ti"><h3>${esc(title)}</h3>${sub ? `<p>${esc(sub)}</p>` : ''}${right}</div><div class="ars-rw"><div class="ars-row">${cards.join('')}</div><button type="button" class="ars-arr l" data-arr="-1" tabindex="-1" hidden>${SIC.arr}</button><button type="button" class="ars-arr" data-arr="1" tabindex="-1" hidden>${SIC.arr}</button><div class="ars-pb off"><i></i></div></div></section>`;
  function statRows(id) {
    const w = WEAPON_STATS[id], pel = w.pellets || 1;
    const dmg = Math.min(10, (w.dmg * pel) / 2.6), rof = Math.min(10, w.rpm / 70), acc = Math.max(.5, Math.min(10, 10 - (w.spread.hip * 600 + (w.pelletSpread || 0) * 80))), mag = Math.min(10, w.mag / 3);
    return [[T('st_dmg'), dmg, pel > 1 ? w.dmg + '×' + pel : String(w.dmg)], [T('st_rof'), rof, String(w.rpm)], [T('st_acc'), acc, acc.toFixed(1)], [T('st_mag'), mag, w.mag + ' / ' + w.reserve]];
  }

  // ---- zakładki: każda to działy (tytuł i rząd kart) ----
  const ownOf = () => { const a = products(); return [a.filter((p) => item(p).own).length, a.length]; };
  function renderTabs() {
    Q('.ars-tabs').innerHTML = TABS.filter((t) => t !== 'chars' || skiny).map((t) => `<button type="button" role="tab" class="ars-tab${t === tab ? ' on' : ''}" aria-selected="${t === tab}" data-tab="${t}">${esc(T('sh_' + t))}${t === 'mine' && news.size ? `<b>${news.size}</b>` : ''}</button>`).join('');
  }
  // najbliższy próg powyżej salda i najciekawszy przedmiot, który odblokowuje
  function goal() {
    if (!acct() || !active()) return null; const lk = products().map((p) => item(p)).filter((it) => !it.own && !it.off && it.need < Infinity); if (!lk.length) return null;
    const m = Math.min(...lk.map((i) => i.need)), same = lk.filter((i) => i.need === m); return same.find((i) => i.k === 'g') || same.find((i) => i.id === 'gold') || same.find((i) => i.id === 'miami') || same[0];
  }
  const gunRow = () => { const l = guns(), big = l.filter((g) => !PISTOLS.has(g)).map((g) => card('g:' + g, 'wd')); return [...big, ...l.filter((g) => PISTOLS.has(g)).map((g) => card('g:' + g, l.length > 3 ? 'sm' : ''))]; };
  const charRow = () => [...chars().map((c) => card('c:' + c.id)), card('a:helm'), card('a:cape')];
  const picker = () => `<div class="ars-guns" role="group" aria-label="${esc(T('sh_gun'))}">${guns().map((g) => `<button type="button" data-gun="${g}" class="${g === gun ? 'on' : ''}">${esc(WEAPON_STATS[g].name)}</button>`).join('')}</div>`;
  const PAGE = {
    feat: () => { const G = goal(), gp = G ? G.p : '', no = (p, size, o) => (p === gp ? '' : card(p, size, o));
      return [section(T('sh_feat'), '', [G ? card(gp, '', { f: 'goal', g: 'ak47' }) : '', no('w:gold', '', { g: 'ak47' }), skiny ? card('p:legend', 'wd') : '', no('w:lava', 'sm', { g: 'm4a1s' }), no('w:hologram', 'sm', { g: 'glock' }), no('w:miami', '', { g: 'usps' }), no('w:galaxy', '', { g: 'm4a1s' }), skiny ? card('c:malinek') : '']),
        section(T('sh_guns'), '', gunRow()),
        section(T('w_mid'), holdLabel('mid'), [skiny ? card('p:mid', 'wd') : '', card('w:tiger', '', { g: 'ak47' }), card('w:chrome', 'sm', { g: 'm4a1s' }), card('w:vicecamo', 'sm', { g: 'ak47' }), card('w:carbon', '', { g: 'm4a1s' })]),
        skiny ? section(T('sh_chars'), T('sh_free'), charRow()) : '']; },
    guns: () => [section(T('sh_guns'), '', gunRow())],
    skins: () => TIERS.map((t) => section(T('w_' + t), t === 'free' ? T('sh_free') : holdLabel(t), WSKINS.filter((k) => k.tier === t).map((k) => card('w:' + k.id)), picker())),
    chars: () => [section(T('sh_looks'), T('sh_free'), charRow())],
    mine: () => { const [a, b] = ownOf(), w = worn(), own = WSKINS.filter((k) => item('w:' + k.id).own).reverse();
      const kit = guns().map((g) => { const k = WSKIN[eqSkin(g)] || WSKIN['']; return `<button type="button" class="ars-it r-${k.tier}" style="--i:${ci++};${pal({ id: k.id })}" data-p="w:${k.id}" data-g="${g}"><span class="tg">${esc(WEAPON_STATS[g].name)}</span><span class="art">${pic(`t|${g}:${k.id}`)}</span><span class="pl"><span>${esc(k.name)}</span></span><span class="pr eq"><span>${esc(T('sh_change'))}</span></span></button>`; });
      if (skiny && w.id) { const it = item('c:' + w.id); kit.push(`<button type="button" class="ars-it ch r-char" style="--i:${ci++};${pal(it)}" data-p="${it.p}" data-g="${gun}"><span class="art">${pic(`t|@${w.id}${w.helm ? '+helm' : ''}${w.cape ? '+cape' : ''}:ak47:${eqSkin('ak47')}`)}</span><span class="pl"><span>${esc(it.name)}</span></span><span class="pr eq"><span>${esc(T('sh_change'))}</span></span></button>`); }
      return [section(T('sh_kit'), T('sh_of', { a, b }), kit), section(T('sh_mySkins'), '', own.map((k) => card('w:' + k.id, own.length > 5 ? 'sm' : '')), picker())]; },
  };
  function renderMain() {
    const w = worn(), sig = [getLang(), tab, gun, s ? JSON.stringify([s.enabled, s.unit, s.symbol, s.need, s.wskin, s.priceSol]) : online(), acct() ? acct().username : '', bal(), wsRank(), guns().map(eqSkin), w.id, w.helm, w.cape, [...news]].join('|');
    const m = Q('.ars-main'); if (sig === mainSig) return; mainSig = sig;
    const top = m.scrollTop, xs = [...m.querySelectorAll('.ars-row')].map((r) => r.scrollLeft); ci = 0; m.innerHTML = PAGE[tab]().filter(Boolean).join(''); fillArt(m);
    m.querySelectorAll('.ars-row').forEach((r, i) => { if (!enter && xs[i]) r.scrollLeft = xs[i]; r.addEventListener('scroll', () => rowPos(r), { passive: true }); });
    if (enter) { enter = false; m.scrollTop = 0; m.classList.remove('in'); void m.offsetWidth; m.classList.add('in'); clearTimeout(m._t); m._t = setTimeout(() => m.classList.remove('in'), 900); } else m.scrollTop = top;
    layout();
  }
  // strzałki i pasek pod rzędem, znaczniki działów z lewej, przygaszenie działu poza środkiem ekranu
  function rowPos(r) {
    const b = r.parentElement, max = r.scrollWidth - r.clientWidth, bar = b.querySelector('.ars-pb'), i = bar.firstChild, over = max > 6; bar.classList.toggle('off', !over); if (!over) { b.querySelectorAll('.ars-arr').forEach((x) => { x.hidden = true; }); return; }
    const w = r.clientWidth / r.scrollWidth; i.style.width = w * 100 + '%'; i.style.transform = `translateX(${r.scrollLeft / max * (1 / w - 1) * 100}%)`; b.querySelector('.ars-arr.l').hidden = r.scrollLeft < 6; b.querySelector('.ars-arr:not(.l)').hidden = r.scrollLeft > max - 6;
  }
  function secPos() {
    const m = Q('.ars-main'), l = [...m.children]; sec = 0; l.forEach((x, i) => { if (x.offsetTop - m.scrollTop < m.clientHeight * 0.34) sec = i; });
    l.forEach((x, i) => x.classList.toggle('dim', i !== sec)); Q('.ars-next').hidden = sec >= l.length - 1;
    const r = Q('.ars-rail'); if (r.children.length !== l.length || r.dataset.t !== tab) { r.dataset.t = tab; r.innerHTML = l.length < 2 ? '' : l.map((x, i) => `<button type="button" data-sec="${i}" tabindex="-1" aria-label="${esc(x.querySelector('h3').textContent)}" title="${esc(x.querySelector('h3').textContent)}"></button>`).join(''); }
    [...r.children].forEach((x, i) => x.classList.toggle('on', i === sec));
  }
  const layout = () => { ov.querySelectorAll('.ars-row').forEach(rowPos); secPos(); };
  const goSec = (i) => { const m = Q('.ars-main'), x = m.children[clamp(i, 0, m.children.length - 1)]; if (x) m.scrollTo({ top: x.offsetTop, behavior: calm() ? 'auto' : 'smooth' }); };
  Q('.ars-main').addEventListener('scroll', secPos, { passive: true }); addEventListener('resize', () => { if (!ov.hidden) layout(); });

  function renderBal() {
    const on = active() && !!acct(), h = on && holdMode() ? holdParts() : null;
    const ago = s && s.checkedAt ? Math.max(0, Math.round((Date.now() - s.checkedAt) / 1000)) : -1;
    const agoTxt = ago < 0 ? '' : ago < 20 ? T('now') : T('ago', { t: ago < 120 ? ago + ' s' : Math.round(ago / 60) + ' min' });
    const extra = !on ? '' : h ? (h.source === 'wallet' ? T('fromWallet', { a: short(s.wallet) }) + ', ' + agoTxt : T('fromSol', { n: numSol(h.sol) })) : solMode() ? usdOf(bal()) : agoTxt;   // skąd saldo albo ile to dolarów
    Q('.ars-bal').title = T('balance') + (extra ? ': ' + extra : '');
    Q('.v').innerHTML = on ? `${coin()}<span>${esc(plain(bal()))}</span>${solMode() && usdOf(bal()) ? `<small>${esc(usdOf(bal()))}</small>` : holdMode() || !solMode() ? `<small>${esc(sym())}</small>` : ''}` : '<span>—</span>';
    const rb = Q('.ref'); rb.style.display = !on || solMode() || (holdMode() && !s.wallet) ? 'none' : ''; rb.disabled = busy; rb.classList.toggle('busy', busy); rb.setAttribute('aria-label', T(busy ? 'checking' : 'refresh')); rb.title = T('refresh');
    const add = Q('.add'); add.style.display = online() && s && s.unit !== 'token' ? '' : 'none'; add.setAttribute('aria-label', T('deposit')); add.title = T('deposit');
  }

  // ---- podgląd na cały ekran: przedmiot w 3D, opis, próg i jeden główny przycisk ----
  const DESC = (it) => (it.k === 'p' ? T('sh_dPack') : it.k === 'g' ? T('sh_dGun') : it.k === 'c' ? T('sh_dChar') : it.k === 'a' ? T('sh_dAcc') : it.anim ? T('sh_dAnim') : it.tier === 'legend' || it.id === 'chrome' ? T('sh_dMetal') : it.tier === 'mid' ? T('sh_dMid') : T('sh_dFree'));
  let inspKey = '';
  function renderInsp() {
    const box = Q('.ars-insp'); if (!pick) { if (!box.hidden) { box.hidden = true; if (viewer) viewer.stop(); inspKey = ''; } return; }
    const it = item(pick), ppl = it.k === 'c' || it.k === 'a', w = worn(), g = it.k === 'g' ? it.id : gun, pan = Q('.ars-pan'), fresh = box.hidden; box.hidden = false; box.className = 'ars-insp r-' + it.tier; box.setAttribute('style', it.p === 'p:legend' ? '--a:#46b9f2;--b:#0c3f9e' : pal(it));   // jasne tło karty pakietu byłoby za jasne pod białe napisy
    Q('.ars-back span').textContent = T('sh_back'); Q('.ars-hint span').textContent = T('drag');
    if (viewer === undefined) viewer = createViewer(Q('.ars-view'), hideHint, skiny && skiny.model);
    // model: broń w skinie albo postać z dodatkami (przymierzany dodatek od razu na postaci); pakiet = zdjęcie
    const use3d = !!viewer && it.k !== 'p' && (!ppl || viewer.people); Q('.ars-view').hidden = !use3d; Q('.ars-hint').hidden = !use3d; const pb = Q('.ars-pic'); pb.hidden = use3d;
    if (use3d) {
      const who = !ppl ? '' : (it.k === 'c' ? it.id : w.id || chars()[0].id) + (w.helm || it.id === 'helm' ? '+helm' : '') + (w.cape || it.id === 'cape' ? '+cape' : '');
      if (ppl) viewer.show('@' + who, 1, it.id === 'cape'); else { viewer.show(g, 1); viewer.setSkin(g, it.k === 'w' ? it.id : eqSkin(g)); } viewer.start();
    } else { if (viewer) viewer.stop(); const k = artKey(it, g, 'w'); if (pb.dataset.k !== k) { pb.dataset.k = k; pb.innerHTML = pic(k); fillArt(pb, true); } }
    const top = pan.scrollTop, thumbs = (l, f) => `<div class="ars-th">${l.map(f).join('')}</div>`, inTier = WSKINS.filter((k) => k.tier === it.tier);
    let h = `<span class="ars-rar">${esc(it.k === 'g' || ppl ? it.kind : T('w_tier_' + it.tier))}</span><h3>${esc(it.name)}</h3>${it.k === 'w' ? `<p class="k">${esc(T('sh_skin') + ' · ' + WEAPON_STATS[g].name)}</p>` : it.k === 'p' ? `<p class="k">${esc(it.kind)}</p>` : ''}<p class="d">${esc(DESC(it))}</p>`;
    if (it.k === 'g') h += `<div class="ars-sts">${statRows(it.id).map(([n, v, l]) => `<div><span>${esc(n)}<b>${esc(l)}</b></span><i><u style="width:${Math.max(4, v * 10)}%"></u></i></div>`).join('')}</div>`;
    if (it.k === 'w') h += `<p class="h">${esc(T('sh_gun'))}</p><div class="ars-th g4">${guns().map((x) => `<button type="button" data-gun="${x}" class="${x === g ? 'on' : ''}" aria-label="${esc(WEAPON_STATS[x].name)}" title="${esc(WEAPON_STATS[x].name)}">${pic(`i|${x}:${it.id}`)}</button>`).join('')}</div>`;
    if (it.k === 'w' || it.k === 'p') h += `<p class="h">${esc(it.tier === 'free' ? T('w_free') : T('sh_in'))}</p>` + thumbs(inTier, (k) => `<button type="button" data-p="w:${k.id}" data-g="${g}" class="${it.k === 'w' && k.id === it.id ? 'on' : ''}" aria-label="${esc(k.name)}" title="${esc(k.name)}">${pic(`i|${g}:${k.id}`)}</button>`);
    pan.innerHTML = h + buyBox(it) + (it.need > 0 && active() ? howBox() : ''); fillArt(pan, true); pan.scrollTop = fresh ? 0 : top;
    if (it.p !== inspKey) { inspKey = it.p; box.classList.remove('go'); void box.offsetWidth; box.classList.add('go'); }
    if (fresh) { const c = pan.querySelector('.ars-cta:not(.dn)') || Q('.ars-back'); c.focus({ preventScroll: true }); }
  }
  function buyBox(it) {
    const cta = (cls, a, txt, ic = '', dis = false) => `<button type="button" class="ars-cta ${cls}" data-a="${a}"${dis ? ' disabled' : ''}>${ic}<span>${esc(txt)}</span></button>`;
    if (it.off) return `<p class="ars-nt">${esc(online() ? '…' : T('offline'))}</p>`;
    if (!it.own) {
      const alt = [usdOf(it.need), holdMode() && pSol() ? T('orSol', { n: numSol(it.need * pSol()) }) : ''].filter(Boolean).map(esc).join(' · ');
      let b = `<div class="ars-pz"><small>${esc(T('sh_hold'))}</small>${coin()}<span>${esc(amt(it.need))}</span><em>${alt}</em></div>`;
      if (!acct()) return b + cta('', 'login', T('sh_guest'));
      b += `<div class="ars-bar"><i style="width:${Math.min(100, bal() / it.need * 100).toFixed(1)}%"></i><b>${esc(T('sh_left', { n: amt(left(it), true) }))}</b></div>`;
      if (s.unit === 'token') b += s.address ? cta('', 'copy', T('addr') + ': ' + T('copy').toLowerCase(), IC.copy) : '';
      else if (holdMode()) b += cta('', 'deposit', T('sh_top', { n: pSol() ? numSol(Math.ceil(Math.max(0, it.need * pSol() - holdParts().sol) * 1e4 - 1e-6) / 1e4) + ' SOL' : 'SOL' }), SIC.plus) + (s.wallet ? '' : cta('sc', 'link', T(linking ? 'linking' : 'link'), IC.token, linking));
      else b += cta('', 'deposit', T('sh_top', { n: amt(left(it), true) }), SIC.plus);
      return b + `<p class="ars-nt">${esc(T('sh_keep'))}</p>`;
    }
    if (!acct() && online()) return cta('', 'login', T('loginBtn'));
    if (it.k === 'g') return cta('dn', '', T('sh_ready'), IC.check) + cta('sc', 'dress', T('sh_skins'));
    if (it.k === 'p') return cta('dn', '', T('sh_own'), IC.check);
    if (it.k === 'a' && it.eq) return cta('dn', '', T('sh_eq'), IC.check) + cta('sc', 'equip', T('sh_off'));
    return it.eq ? cta('dn', '', T('sh_eq'), IC.check) : cta('', 'equip', T('sh_equip'));
  }
  function howBox() {
    const S = sym(); let h = '';
    if (holdMode()) h = `<p>${esc(T('howHold', { s: S }))}</p>` + (s.mint ? `<p>${esc(T('ca'))}: <code>${esc(s.mint)}</code></p><button type="button" class="ars-mini" data-a="copyca">${IC.copy}${esc(T('copy'))}</button>` : '')
      + (s.wallet ? `<p>${esc(T('opt1', { s: S }))}: <code>${esc(short(s.wallet))} · ${esc(amt(s.walletBalance || 0))}</code></p><button type="button" class="ars-mini" data-a="unlink">${esc(T('unlink'))}</button>` : `<p>${esc(T('signFree'))}</p>`);
    else if (solMode()) h = `<p>${esc(T('howSol'))}</p>`;
    else h = `<p>${esc(T('howTxt', { s: S }))}${s.network && s.network !== 'mainnet-beta' ? ' (' + esc(T('net')) + ': ' + esc(s.network) + ')' : ''}</p>` + (acct() ? `<p>${esc(T('addr'))}: <code>${esc(s.address || '—')}</code></p>` : '');
    return `<details class="ars-how"${howOpen ? ' open' : ''}><summary>${esc(T('sh_how'))}</summary><div>${h}<p>${esc(T('modes'))}</p></div></details>`;
  }

  // skiny z kreatora: próg (własny albo domyślny) – null = skin dostępny; lobby.js rysuje kłódki na kafelkach skinów
  function skinLock(id) {
    if (!active() || s.skinDefault === undefined) return null;
    const need = s.skinNeed && Object.prototype.hasOwnProperty.call(s.skinNeed, id) ? s.skinNeed[id] : s.skinDefault;
    if (!(need > 0) || bal() + 1e-9 >= need) return null;
    return { need, unit: solMode() ? 'SOL' : String(s.symbol || 'TOKEN') };
  }
  function render() {
    setWskinRank(wsRank());
    dispatchEvent(new CustomEvent('fasolka:arsenal', { detail: { lock: skinLock } }));
    checkNews(); if (ov.hidden) return;
    if (!guns().includes(gun)) gun = guns()[0]; if (pick && pick[0] !== 'p' && !products().includes(pick)) pick = '';
    Q('h2').textContent = T('title'); ov.setAttribute('aria-label', T('title')); Q('.ars-hd .x').setAttribute('aria-label', T('close')); Q('.ars-hd .x').title = T('sh_keys'); Q('.ars-next span').textContent = T('sh_next');
    const note = Q('.ars-note'), msg = !online() ? T('offline') : err ? err : s && !s.enabled ? T('off') : '';
    note.hidden = !msg; note.textContent = msg; note.classList.toggle('err', !!err);
    renderBal(); renderTabs(); renderMain(); renderInsp(); cheer();
  }

  const goTab = (t) => { if (!TABS.includes(t)) return; pick = ''; if (t !== tab) { tab = t; enter = true; mainSig = ''; } render(); };
  const back = () => { pick = ''; play('close'); render(); const b = from && ov.querySelector(`.ars-it[data-p="${from[0]}"][data-g="${from[1]}"]`); if (b) b.focus({ preventScroll: true }); };
  function equip() {
    const it = item(pick); if (!it.own) return; if (!acct() && online()) { close(); openAuth(); return; }
    if (it.k === 'w') chooseSkin(gun, it.id); else if (it.k === 'c') skiny.set({ id: it.id }); else if (it.k === 'a') skiny.set({ [it.id]: !it.eq }); else return;
    if (!(it.k === 'a' && it.eq)) { burst(46); play('ok'); }
    render(); const c = Q('.ars-pan .ars-cta:not(.dn)') || Q('.ars-back'); c.focus({ preventScroll: true });
  }
  function open(t) {
    ov.hidden = false; play('open'); enter = true; mainSig = ''; pick = ''; gun = 'ak47'; tab = TABS.includes(t) ? t : 'feat';
    const who = acct() ? acct().username : null;
    if (who !== forUser || Date.now() - lastFetch > 60e3) { forUser = who; load(false); }
    render();
  }
  const close = () => { if (!ov.hidden) { ov.hidden = true; play('close'); } };
  // każde zamknięcie (także z zewnątrz – lobby chowa okna samo): zatrzymaj 3D i zapamiętaj, co gracz już widział
  new MutationObserver(() => { if (ov.hidden) { if (viewer) viewer.stop(); markSeen(); } }).observe(ov, { attributes: true, attributeFilter: ['hidden'] });
  const copy = (t) => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(T('copied'), 'ok')).catch(() => {});
  ov.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, a = d.a;
    if (b.classList.contains('x')) return close(); if (b.classList.contains('ref')) return load(true);
    if (d.back) return back(); if (d.next) return goSec(sec + 1); if (d.sec) return goSec(+d.sec); if (d.tab) return goTab(d.tab);
    if (d.arr) { const r = b.parentElement.querySelector('.ars-row'); r.scrollBy({ left: +d.arr * r.clientWidth * 0.62, behavior: calm() ? 'auto' : 'smooth' }); return; }
    if (d.gun) { gun = d.gun; return render(); }
    if (d.p) { if (!pick) { from = [d.p, d.g]; play('open'); } pick = d.p; if (d.p[0] === 'g') gun = d.p.slice(2); else if (d.g) gun = d.g; return render(); }
    if (a === 'login') { close(); openAuth(); } else if (a === 'deposit') { close(); if (acct()) openWallet(); else openAuth(); }
    else if (a === 'copy' && s && s.address) copy(s.address); else if (a === 'copyca' && s && s.mint) copy(s.mint);
    else if (a === 'link') linkWallet(); else if (a === 'unlink') unlinkWallet(); else if (a === 'equip') equip();
    else if (a === 'dress') { gun = pick.slice(2); goTab('skins'); }
  });
  ov.addEventListener('toggle', (e) => { if (e.target.classList && e.target.classList.contains('ars-how')) howOpen = e.target.open; }, true);
  // strzałki / WSAD: sąsiednia karta (według położenia na ekranie), Q / E: zakładki, Enter: otwórz
  function step(dx, dy) {
    const all = [...ov.querySelectorAll('.ars-main .ars-it')]; if (!all.length) return; let cur = document.activeElement; if (!all.includes(cur)) cur = null;
    let to = null, bd = 1e9; if (!cur) to = Q(`.ars-main`).children[sec].querySelector('.ars-it'); else { const c = cur.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2;
      for (const b of all) { if (b === cur) continue; const r = b.getBoundingClientRect(), x = r.left + r.width / 2 - cx, y = r.top + r.height / 2 - cy; if (dx && b.parentElement !== cur.parentElement) continue; const m = dx ? x * dx : y * dy, o = Math.abs(dx ? y : x); if (m < 30) continue; const v = m + o * 1.6; if (v < bd) { bd = v; to = b; } } }
    if (!to) return; play('hover'); to.focus({ preventScroll: true }); const row = to.parentElement, r = to.getBoundingClientRect(), q = row.getBoundingClientRect(), pad = parseFloat(getComputedStyle(row).paddingLeft);
    if (r.left < q.left + pad) row.scrollBy({ left: r.left - q.left - pad, behavior: 'smooth' }); else if (r.right > q.right - pad) row.scrollBy({ left: r.right - q.right + pad, behavior: 'smooth' });
    const i = [...Q('.ars-main').children].indexOf(to.closest('.ars-sec')); if (i !== sec) goSec(i);
  }
  addEventListener('keydown', (e) => {
    if (ov.hidden || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code;
    const mv = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[k];
    if (k === 'Escape') { if (pick) back(); else close(); } else if (k === 'KeyQ' || k === 'KeyE') { const l = TABS.filter((t) => t !== 'chars' || skiny); play('click'); goTab(l[(l.indexOf(tab) + (k === 'KeyE' ? 1 : -1) + l.length) % l.length]); }
    else if (mv && !pick) step(...mv); else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  setInterval(() => { if (ov.hidden) return; renderBal(); if (s && active() && acct() && Date.now() - lastFetch > (s.refresh || 120) * 1000) load(false); }, 5000);   // saldo co kilka minut, gdy sklep jest otwarty

  // lobby woła przy zmianie konta / języka; konto się zmieniło = nowe saldo
  function sync() {
    const who = acct() ? acct().username : null;
    if (online() && (who !== forUser || !s)) { forUser = who; load(false); return; }
    render();
  }
  return { el: ov, open, close, render: sync, get isOpen() { return !ov.hidden; } };
}
