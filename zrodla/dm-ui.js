// Deathmatch – interfejs (HUD w meczu, ekran śmierci, sklep po śmierci, kolejka, podium, tabela wyników).
// HUD w układzie CS:GO: okrągły radar w lewym górnym rogu, awatary graczy i zegar u góry na środku, lista zabójstw u góry
// po prawej; życie, pancerz, amunicja i lista broni to wspólne elementy gry (#hp, #ammo, #slots w index.html). Po śmierci pasek z zabójcą na dole, sklep na ciemnym tle z kartami broni,
// panelem statystyk, zakładkami i listą kategorii (biały pasek wybranego wiersza), różowy akcent, zielona ikona kasy.
// Moduł nie zna silnika gry: dm.js podaje dane (setAmmo, setVitals, …) i dostaje zdarzenia (onBuy, onDeploy, …).
import { getLang } from './lobby-ui.js';

// ---------------- teksty (PL / EN / RU / ES) ----------------
const TX = {
  pl: { died: 'ZGINĄŁEŚ', nextGun: 'NASTĘPNA BROŃ: {n}/{m} KILL', topGun: 'NAJLEPSZA BROŃ', lockedGuns: 'ODBLOKUJ BRONIE W EKWIPUNKU', kills: 'ZABÓJSTWA', rank: 'MIEJSCE', wanted: 'POSZUKIWANY', youWanted: 'JESTEŚ POSZUKIWANY', youWantedSub: 'Za twoją głowę płacą ×{m}', wantedNow: '{n} jest POSZUKIWANY',
    swap: 'Zamień na {n}', pick: 'Podnieś {n}', wantedKill: 'ZABÓJSTWO POSZUKIWANEGO ×{m}', head: 'STRZAŁ W GŁOWĘ', kill: 'ZABÓJSTWO', protect: 'OCHRONA', killedBy: 'Zabity przez', weapon: 'Broń', dist: 'Odległość',
    headshot: 'w głowę', killerLeft: 'Zabójcy zostało', yourStats: 'Twój mecz', deaths: 'ŚMIERCI', damage: 'OBRAŻENIA', cash: 'KASA', toShop: 'Sklep za chwilę…',
    shopName: 'BEANLADEN ARMORY', sidearms: 'PISTOLETY', longarms: 'BROŃ DŁUGA', equipment: 'PANCERZ', pistols: 'Pistolety', shotguns: 'Strzelby', assault: 'Karabiny szturmowe',
    tactical: 'Karabiny taktyczne', smg: 'Pistolety maszynowe', sniper: 'Karabiny snajperskie', armorCat: 'Kamizelki', buyEquip: 'KUP I WYPOSAŻ', equipped: 'WYPOSAŻONE', owned: 'Masz', back: 'WRÓĆ DO WALKI',
    purchase: 'Kup {what} i wróć do walki', what_long: 'broń długą', what_side: 'pistolet', what_eq: 'pancerz', free: 'W ZESTAWIE', noFunds: 'Za mało kasy', locked: 'Odblokuj w Ekwipunku w lobby', lockedNeed: 'Odblokuj w Ekwipunku: miej {n} na saldzie (nic się nie pobiera)', lockedTag: 'EKWIPUNEK',
    loadout: 'Wyposażenie', st_dmg: 'OBRAŻENIA', st_acc: 'CELNOŚĆ', st_hand: 'PRĘDKOŚĆ', st_range: 'ZASIĘG', st_prot: 'OCHRONA', st_head: 'GŁOWA', st_mag: 'MAGAZYNEK',
    sub_glock: 'PISTOLET PÓŁAUTOMATYCZNY 9 MM', sub_usps: 'PISTOLET .45 Z TŁUMIKIEM', sub_ak47: 'KARABIN SZTURMOWY', sub_m4a1s: 'KARABINEK Z TŁUMIKIEM',
    sub_vest: '+{hp} PANCERZA · TUŁÓW', sub_helmet: '+{hp} PANCERZA · TUŁÓW I GŁOWA', lostOnDeath: 'Zakupy przepadają po śmierci. Kasa zostaje.', autoDeploy: 'Powrót za {s} s', autoBack: 'POWRÓT ZA', waited: 'CZEKASZ', startIn: 'START NAJPÓŹNIEJ ZA',
    searching: 'SZUKANIE GRACZY', players: 'graczy', startAt: 'Start przy {max} graczach albo po {t} s (najmniej {min})', cancel: 'Anuluj', waitMore: 'Czekamy na co najmniej {min} graczy…',
    entry: 'Wpisowe', prize: 'Pula dla top 3', countdown: 'MECZ ZA', fight: 'WALCZ!', timeUp: 'KONIEC CZASU', results: 'WYNIKI MECZU', you: 'Ty', toLobby: 'Wróć do lobby', backIn: 'Lobby za {s} s',
    place1: '1. MIEJSCE', place2: '2. MIEJSCE', place3: '3. MIEJSCE', reward: 'Nagroda', player: 'GRACZ', board: 'TABELA', left: 'wyszedł', joined: 'w meczu', tabHint: 'TAB – tabela',
    spawnProt: 'Ochrona po odrodzeniu', armorUp: 'PANCERZ', mapLbl: 'Mapa', bought: 'Kupiono: {n}', yourPlace: 'Twoje miejsce: {p}', leaveTitle: 'Wyjść z meczu?', deadHint: 'SPACJA – odrodzenie · ESC – wyjście do lobby', deadWait: 'Odrodzenie za chwilę…', upgrade: 'NOWA BROŃ', maxGun: 'NAJLEPSZA BROŃ', online: 'W LOBBY', lost: 'Utracono połączenie z serwerem meczu.' },
  en: { died: 'YOU DIED', nextGun: 'NEXT GUN: {n}/{m} KILLS', topGun: 'TOP GUN', lockedGuns: 'UNLOCK GUNS IN INVENTORY', kills: 'KILLS', rank: 'RANK', wanted: 'WANTED', youWanted: 'YOU ARE WANTED', youWantedSub: 'Your head is worth ×{m}', wantedNow: '{n} is WANTED',
    swap: 'Swap for {n}', pick: 'Pick up {n}', wantedKill: 'WANTED KILL ×{m}', head: 'HEADSHOT', kill: 'KILL', protect: 'PROTECTED', killedBy: 'Killed by', weapon: 'Weapon', dist: 'Distance',
    headshot: 'headshot', killerLeft: 'Killer left with', yourStats: 'Your match', deaths: 'DEATHS', damage: 'DAMAGE', cash: 'CASH', toShop: 'Opening the shop…',
    shopName: 'BEANLADEN ARMORY', sidearms: 'SIDEARMS', longarms: 'LONGARMS', equipment: 'AMMO & EQUIPMENT', pistols: 'Pistols', shotguns: 'Shotguns', assault: 'Assault Rifles',
    tactical: 'Tactical Rifles', smg: 'Submachine Guns', sniper: 'Sniper Rifles', armorCat: 'Body Armor', buyEquip: 'BUY & EQUIP', equipped: 'EQUIPPED', owned: 'Owned', back: 'BACK TO FIGHT',
    purchase: 'Purchase a {what} and get back in', what_long: 'longarm', what_side: 'sidearm', what_eq: 'vest', free: 'INCLUDED', noFunds: 'Not enough cash', locked: 'Unlock it in the Inventory in the lobby', lockedNeed: 'Unlock it in the Inventory: keep {n} in your balance (nothing is charged)', lockedTag: 'INVENTORY',
    loadout: 'Loadout', st_dmg: 'DAMAGE', st_acc: 'ACCURACY', st_hand: 'HANDLING', st_range: 'RANGE', st_prot: 'PROTECTION', st_head: 'HEAD', st_mag: 'MAGAZINE',
    sub_glock: 'SEMI-AUTO 9MM PISTOL', sub_usps: 'SUPPRESSED .45 PISTOL', sub_ak47: 'ASSAULT RIFLE', sub_m4a1s: 'SUPPRESSED CARBINE',
    sub_vest: '+{hp} ARMOR · BODY', sub_helmet: '+{hp} ARMOR · BODY & HEAD', lostOnDeath: 'Purchases are lost on death. Cash stays.', autoDeploy: 'Auto deploy in {s}s', autoBack: 'AUTO DEPLOY', waited: 'WAITING', startIn: 'STARTS AT THE LATEST IN',
    searching: 'FINDING PLAYERS', players: 'players', startAt: 'Starts at {max} players or after {t}s (min {min})', cancel: 'Cancel', waitMore: 'Waiting for at least {min} players…',
    entry: 'Entry', prize: 'Top 3 prize pool', countdown: 'MATCH IN', fight: 'FIGHT!', timeUp: 'TIME UP', results: 'MATCH RESULTS', you: 'You', toLobby: 'Back to lobby', backIn: 'Lobby in {s}s',
    place1: '1ST PLACE', place2: '2ND PLACE', place3: '3RD PLACE', reward: 'Reward', player: 'PLAYER', board: 'SCOREBOARD', left: 'left', joined: 'in match', tabHint: 'TAB – scoreboard',
    spawnProt: 'Spawn protection', armorUp: 'ARMOR', mapLbl: 'Map', bought: 'Bought: {n}', yourPlace: 'Your place: {p}', leaveTitle: 'Leave the match?', deadHint: 'SPACE – respawn · ESC – back to lobby', deadWait: 'Respawn in a moment…', upgrade: 'NEW WEAPON', maxGun: 'TOP WEAPON', online: 'IN LOBBY', lost: 'Lost connection to the match server.' },
  ru: { died: 'ТЫ ПОГИБ', nextGun: 'СЛЕД. ОРУЖИЕ: {n}/{m}', topGun: 'ЛУЧШЕЕ ОРУЖИЕ', lockedGuns: 'ОТКРОЙ ОРУЖИЕ В ИНВЕНТАРЕ', kills: 'УБИЙСТВА', rank: 'МЕСТО', wanted: 'В РОЗЫСКЕ', youWanted: 'ТЫ В РОЗЫСКЕ', youWantedSub: 'За твою голову платят ×{m}', wantedNow: '{n} В РОЗЫСКЕ',
    swap: 'Сменить на {n}', pick: 'Поднять {n}', wantedKill: 'УБИЙСТВО РАЗЫСКИВАЕМОГО ×{m}', head: 'В ГОЛОВУ', kill: 'УБИЙСТВО', protect: 'ЗАЩИТА', killedBy: 'Убит игроком', weapon: 'Оружие', dist: 'Дистанция',
    headshot: 'в голову', killerLeft: 'У убийцы осталось', yourStats: 'Твой матч', deaths: 'СМЕРТИ', damage: 'УРОН', cash: 'ДЕНЬГИ', toShop: 'Открываем магазин…',
    shopName: 'BEANLADEN ARMORY', sidearms: 'ПИСТОЛЕТЫ', longarms: 'ДЛИННОСТВОЛЬНОЕ', equipment: 'СНАРЯЖЕНИЕ', pistols: 'Пистолеты', shotguns: 'Дробовики', assault: 'Штурмовые винтовки',
    tactical: 'Тактические винтовки', smg: 'Пистолеты-пулемёты', sniper: 'Снайперские винтовки', armorCat: 'Бронежилеты', buyEquip: 'КУПИТЬ', equipped: 'ЭКИПИРОВАНО', owned: 'Есть', back: 'В БОЙ',
    purchase: 'Купи {what} и возвращайся', what_long: 'винтовку', what_side: 'пистолет', what_eq: 'броню', free: 'В КОМПЛЕКТЕ', noFunds: 'Мало денег', locked: 'Открой в инвентаре в лобби', lockedNeed: 'Открой в инвентаре: держи {n} на балансе (ничего не списывается)', lockedTag: 'ИНВЕНТАРЬ',
    loadout: 'Снаряжение', st_dmg: 'УРОН', st_acc: 'ТОЧНОСТЬ', st_hand: 'СКОРОСТЬ', st_range: 'ДАЛЬНОСТЬ', st_prot: 'ЗАЩИТА', st_head: 'ГОЛОВА', st_mag: 'МАГАЗИН',
    sub_glock: 'ПОЛУАВТОМАТИЧЕСКИЙ ПИСТОЛЕТ 9 ММ', sub_usps: 'ПИСТОЛЕТ .45 С ГЛУШИТЕЛЕМ', sub_ak47: 'ШТУРМОВАЯ ВИНТОВКА', sub_m4a1s: 'КАРАБИН С ГЛУШИТЕЛЕМ',
    sub_vest: '+{hp} БРОНИ · КОРПУС', sub_helmet: '+{hp} БРОНИ · КОРПУС И ГОЛОВА', lostOnDeath: 'Покупки пропадают после смерти. Деньги остаются.', autoDeploy: 'Возврат через {s} с', autoBack: 'ВОЗВРАТ ЧЕРЕЗ', waited: 'ЖДЁШЬ', startIn: 'СТАРТ НЕ ПОЗЖЕ ЧЕМ ЧЕРЕЗ',
    searching: 'ПОИСК ИГРОКОВ', players: 'игроков', startAt: 'Старт при {max} игроках или через {t} с (минимум {min})', cancel: 'Отмена', waitMore: 'Ждём минимум {min} игроков…',
    entry: 'Взнос', prize: 'Призовой фонд топ-3', countdown: 'МАТЧ ЧЕРЕЗ', fight: 'В БОЙ!', timeUp: 'ВРЕМЯ ВЫШЛО', results: 'ИТОГИ МАТЧА', you: 'Ты', toLobby: 'В лобби', backIn: 'Лобби через {s} с',
    place1: '1 МЕСТО', place2: '2 МЕСТО', place3: '3 МЕСТО', reward: 'Награда', player: 'ИГРОК', board: 'ТАБЛИЦА', left: 'вышел', joined: 'в матче', tabHint: 'TAB – таблица',
    spawnProt: 'Защита после возрождения', armorUp: 'БРОНЯ', mapLbl: 'Карта', bought: 'Куплено: {n}', yourPlace: 'Твоё место: {p}', leaveTitle: 'Выйти из матча?', deadHint: 'ПРОБЕЛ – возрождение · ESC – в лобби', deadWait: 'Возрождение через мгновение…', upgrade: 'НОВОЕ ОРУЖИЕ', maxGun: 'ЛУЧШЕЕ ОРУЖИЕ', online: 'В ЛОББИ', lost: 'Соединение с сервером матча потеряно.' },
  es: { died: 'HAS MUERTO', nextGun: 'SIGUIENTE ARMA: {n}/{m} BAJAS', topGun: 'MEJOR ARMA', lockedGuns: 'DESBLOQUEA ARMAS EN EL INVENTARIO', kills: 'BAJAS', rank: 'PUESTO', wanted: 'BUSCADO', youWanted: 'ESTÁS BUSCADO', youWantedSub: 'Tu cabeza vale ×{m}', wantedNow: '{n} está BUSCADO',
    swap: 'Cambiar por {n}', pick: 'Recoger {n}', wantedKill: 'BAJA DEL BUSCADO ×{m}', head: 'TIRO A LA CABEZA', kill: 'BAJA', protect: 'PROTEGIDO', killedBy: 'Te mató', weapon: 'Arma', dist: 'Distancia',
    headshot: 'a la cabeza', killerLeft: 'Al asesino le quedó', yourStats: 'Tu partida', deaths: 'MUERTES', damage: 'DAÑO', cash: 'DINERO', toShop: 'Abriendo la tienda…',
    shopName: 'BEANLADEN ARMORY', sidearms: 'PISTOLAS', longarms: 'ARMAS LARGAS', equipment: 'EQUIPO', pistols: 'Pistolas', shotguns: 'Escopetas', assault: 'Rifles de asalto',
    tactical: 'Rifles tácticos', smg: 'Subfusiles', sniper: 'Rifles de francotirador', armorCat: 'Chalecos', buyEquip: 'COMPRAR Y EQUIPAR', equipped: 'EQUIPADO', owned: 'Tienes', back: 'VOLVER A LUCHAR',
    purchase: 'Compra {what} y vuelve', what_long: 'un arma larga', what_side: 'una pistola', what_eq: 'un chaleco', free: 'INCLUIDO', noFunds: 'Dinero insuficiente', locked: 'Desbloquéala en el Inventario del lobby', lockedNeed: 'Desbloquéala en el Inventario: mantén {n} en tu saldo (no se cobra nada)', lockedTag: 'INVENTARIO',
    loadout: 'Equipo', st_dmg: 'DAÑO', st_acc: 'PRECISIÓN', st_hand: 'MANEJO', st_range: 'ALCANCE', st_prot: 'PROTECCIÓN', st_head: 'CABEZA', st_mag: 'CARGADOR',
    sub_glock: 'PISTOLA SEMIAUTOMÁTICA 9 MM', sub_usps: 'PISTOLA .45 CON SILENCIADOR', sub_ak47: 'RIFLE DE ASALTO', sub_m4a1s: 'CARABINA CON SILENCIADOR',
    sub_vest: '+{hp} BLINDAJE · TORSO', sub_helmet: '+{hp} BLINDAJE · TORSO Y CABEZA', lostOnDeath: 'Las compras se pierden al morir. El dinero se queda.', autoDeploy: 'Vuelves en {s} s', autoBack: 'VUELVES EN', waited: 'ESPERANDO', startIn: 'EMPIEZA COMO MUCHO EN',
    searching: 'BUSCANDO JUGADORES', players: 'jugadores', startAt: 'Empieza con {max} jugadores o tras {t} s (mín. {min})', cancel: 'Cancelar', waitMore: 'Esperando al menos {min} jugadores…',
    entry: 'Entrada', prize: 'Premio top 3', countdown: 'PARTIDA EN', fight: '¡LUCHA!', timeUp: 'TIEMPO', results: 'RESULTADOS', you: 'Tú', toLobby: 'Volver al lobby', backIn: 'Lobby en {s} s',
    place1: '1.er PUESTO', place2: '2.º PUESTO', place3: '3.er PUESTO', reward: 'Premio', player: 'JUGADOR', board: 'MARCADOR', left: 'salió', joined: 'en partida', tabHint: 'TAB – marcador',
    spawnProt: 'Protección al reaparecer', armorUp: 'BLINDAJE', mapLbl: 'Mapa', bought: 'Comprado: {n}', yourPlace: 'Tu puesto: {p}', leaveTitle: '¿Salir de la partida?', deadHint: 'ESPACIO – reaparecer · ESC – volver al lobby', deadWait: 'Reapareces en un momento…', upgrade: 'ARMA NUEVA', maxGun: 'MEJOR ARMA', online: 'EN EL LOBBY', lost: 'Se perdió la conexión con el servidor.' },
};
export function tx(k, vars) { const L = TX[getLang()] || TX.en; let s = L[k] ?? TX.en[k] ?? k; if (vars) for (const v in vars) s = s.split('{' + v + '}').join(vars[v]); return s; }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = v => '$' + Math.max(0, Math.round(v || 0)).toLocaleString('en-US');
const usd = v => '$' + (Math.round((v || 0) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const clock = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// ---------------- ikony (SVG) ----------------
export const SKULL_PATH = 'M12 1.6C6.9 1.6 3.2 5.3 3.2 10c0 2.8 1.3 4.8 3.1 6v3.1c0 .6.5 1.1 1.1 1.1h1.5v-2.1h1.6v2.1h3v-2.1h1.6v2.1h1.5c.6 0 1.1-.5 1.1-1.1V16c1.8-1.2 3.1-3.2 3.1-6 0-4.7-3.7-8.4-8.8-8.4zM8.5 14.3a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6zm7 0a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6zM12 15.1l-1.2 2.1h2.4z';
const IC = {
  skull: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${SKULL_PATH}"/></svg>`,
  cash: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="4" fill="#2fc46f"/><rect x="5" y="8" width="14" height="8" rx="1.4" fill="#fff"/><circle cx="12" cy="12" r="2.4" fill="#2fc46f"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 0 1 19.4 13z"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.6 2 5 13.4h5.6L9.4 22 19 9.8h-5.7z"/></svg>',
  vest: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.2 2.5 4 4.6l.9 5.2L4 20.6l4.8 1.4 3.2-2 3.2 2 4.8-1.4-.9-10.8.9-5.2-4.2-2.1L14.3 6h-4.6z"/></svg>',
  helmet: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C6.8 3 3 6.9 3 12v3.2h3.3l.8-2.4h9.8l.8 2.4H21V12c0-5.1-3.8-9-9-9zM2 16.7h20v2.4H2z"/></svg>',
  head: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="2.6"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5" stroke="currentColor" stroke-width="2.2"/></svg>',
  hs: '<svg viewBox="0 0 30 24" aria-hidden="true"><path fill-rule="evenodd" d="M10.500 1.500C5.400 1.500 2 5 2 9.600c0 3 1.200 4.800 2.200 6.300.6 1 .8 1.800.8 3V22.500h8.300v-2.600h2.200c1.300 0 2.100-.8 2.100-2.100v-2.500l1.700-.8c.5-.3.6-.7.4-1.200L18 9.700c0-4.700-3-8.200-7.500-8.200zM8.200 5.600l1.300 1.700 2.100-.7-.7 2.100 1.700 1.300-2.100.5-.2 2.200-1.600-1.600-2 .8.8-2-1.600-1.500 2.200-.3z"/><path d="M20.500 7.600h5.200v2.300h-5.200zM26.600 4.200l2.600-1.700.8 1.300-2.600 1.700zM26.900 8h3v1.500h-3zM26.600 13.200l.8-1.300 2.600 1.700-.8 1.300z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7.5a5 5 0 0 1 10 0V10h1.5v11h-13V10zm2.4 0h5.2V7.5a2.6 2.6 0 0 0-5.2 0z"/></svg>',
  shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v6.2c0 5 3.4 9.3 8 10.8 4.6-1.5 8-5.8 8-10.8V5z"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 16.6-4.6-4.6-1.8 1.8 6.4 6.4L21 8.7l-1.8-1.8z"/></svg>',
  crown: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 7 4.5 4L12 4l4.5 7L21 7l-2 12H5z"/></svg>',
};

// ---------------- style ----------------
const CSS = `
#dmh,#dm-wasted,#dm-podium,#dm-board,#dm-scope,#dm-count{
  --ink:#f4f7ff;--dim:rgba(207,224,255,.62);--mut:#6f7a90;--pink:#ffd400;--pink2:#ffe14a;--green:#2fc46f;--red:#ef5952;--panel:rgba(10,22,48,.82);--line:rgba(207,224,255,.2);
  --hp:#ffd400;--hpTrack:#5e4c12;--en:#5fe3c8;--enTrack:#2e6e63;--ar:#7fb2ff;--arTrack:#2f4a78;
  --tt:#eabe54;--ct:#7fa8ee;
  --head:Rajdhani,"Oswald","Arial Narrow",sans-serif;--body:Inter,"Segoe UI",system-ui,sans-serif;--num:Anton,"Oswald",Impact,sans-serif;
  --stroke:0 0 1px #000,0 0 2px #000,1px 1px 0 #000,-1px 1px 0 #000,1px -1px 0 #000,-1px -1px 0 #000,0 2px 3px rgba(0,0,0,.55);
  font-family:var(--body);color:var(--ink);-webkit-user-select:none;user-select:none}
#dmh{position:fixed;inset:0;z-index:4;pointer-events:none}
#dmh[hidden],#dm-wasted[hidden],#dm-podium[hidden],#dm-board[hidden],#dm-scope[hidden],#dm-count[hidden]{display:none!important}
body.dm-on #score,body.dm-on #vlabel,body.dm-on #muteHud{display:none!important}
/* otwarty serwer Test: wszystkie bronie od razu, więc bez postępu do następnej broni */
body.dm-test #dmh .nx{display:none}
body.dm-shop canvas{cursor:default}
/* sklep / podium: tylko ich interfejs; WASTED: bez HUD (jak w GTA); kolejka: bez interfejsu lobby pod spodem */
body.dm-shop #dmh,body.dm-shop .hud,body.dm-shop #dm-scope,body.dm-dead .hud,body.dm-dead #dm-scope{display:none!important}
/* --- prawy górny róg: lista zabójstw --- */
#dmh .feed{position:absolute;right:calc(18*var(--u));top:calc(76*var(--u));display:flex;flex-direction:column;align-items:flex-end;gap:calc(5*var(--u))}
#dmh .kf{display:flex;align-items:center;gap:calc(9*var(--u));height:calc(32*var(--u));padding:0 calc(11*var(--u));box-sizing:border-box;background:rgba(0,0,0,.62);border:calc(2*var(--u)) solid transparent;border-radius:calc(5*var(--u));
  font:700 calc(20*var(--u))/1 var(--head);white-space:nowrap}
#dmh .kf.me{border-color:#e02a1f}
#dmh .kf.my{background:rgba(150,18,14,.72)}
#dmh .kf b{color:var(--ct)}#dmh .kf b.self{color:var(--tt)}
#dmh .kf img{height:calc(25*var(--u));transform:scaleX(-1)}
#dmh .kf svg{width:calc(27*var(--u));height:calc(22*var(--u));fill:#fff}
#dmh .kf .sk svg{fill:var(--red);width:calc(20*var(--u))}
#dmh .kf span{display:flex}
/* --- środek góry: awatary graczy (od najlepszego), pośrodku zegar --- */
#dmh .tc{position:absolute;left:50%;top:0;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:calc(8*var(--u))}
#dmh .gora{display:grid;grid-template-columns:1fr auto 1fr;align-items:start;gap:calc(5*var(--u))}
#dmh .avs{display:flex;gap:calc(4*var(--u))}#dmh .avs.l{justify-content:flex-end}
#dmh .av{width:calc(54*var(--u));text-align:center}
#dmh .av div{height:calc(54*var(--u));box-sizing:border-box;background:#39424a center 9%/205% no-repeat;border-bottom:calc(4*var(--u)) solid var(--ct);box-shadow:0 0 calc(4*var(--u)) rgba(0,0,0,.5)}
#dmh .av.me div{border-bottom-color:var(--tt)}
#dmh .av span{display:block;font:700 calc(19*var(--u))/1.15 var(--head);text-shadow:var(--cs-sh)}
#dmh .av.me span{color:var(--tt)}
#dmh .clk{min-width:calc(84*var(--u));height:calc(54*var(--u));box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(0,0,0,.5);font:700 calc(28*var(--u))/1 var(--head);font-variant-numeric:tabular-nums}
#dmh .clk small{display:flex;width:100%;justify-content:center;gap:calc(9*var(--u));margin-top:calc(2*var(--u));font:700 calc(19*var(--u))/1 var(--head)}
#dmh .clk .kk{color:var(--tt)}#dmh .clk .ld{color:var(--ct)}#dmh .clk small i{width:1px;background:rgba(255,255,255,.35)}
#dmh .wantedme{display:flex;align-items:center;gap:8px;padding:5px 14px;background:linear-gradient(90deg,rgba(150,10,20,.0),rgba(170,12,24,.85) 20%,rgba(170,12,24,.85) 80%,rgba(150,10,20,0));
  font:700 16px/1 var(--head);letter-spacing:.22em;color:#fff;text-shadow:0 1px 2px #000}
#dmh .wantedme svg{width:20px;height:20px;fill:#fff;filter:drop-shadow(0 0 4px #ff3a3a)}
#dmh .wantedme[hidden]{display:none}
/* --- lewa góra: okrągły radar, postęp drabinki broni (Deathmatch) --- */
#dmh .tl{position:absolute;left:calc(8*var(--u));top:calc(8*var(--u))}
#dmh .mm canvas{display:block;width:calc(252*var(--u));height:calc(252*var(--u))}
#dmh .nx{margin-top:calc(16*var(--u));font:700 calc(20*var(--u))/1 var(--head);color:var(--ink);text-shadow:var(--cs-sh)}
#dmh .nx i{display:inline-block;width:calc(8*var(--u));height:calc(8*var(--u));margin:0 calc(2*var(--u));background:rgba(255,255,255,.3);vertical-align:calc(2*var(--u))}
#dmh .nx i.on{background:var(--tt)}
/* --- lewy dół nad życiem: komunikaty jak na czacie --- */
#dmh .chat{position:absolute;left:calc(40*var(--u));bottom:calc(96*var(--u));display:flex;flex-direction:column;gap:calc(5*var(--u));font:600 calc(20*var(--u))/1.1 var(--head);text-shadow:var(--cs-sh)}
#dmh .chat div{transition:opacity .6s}
/* --- środek: powiadomienia, ochrona, kierunek obrażeń --- */
#dmh .note{position:absolute;left:50%;top:18%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:calc(6*var(--u))}
#dmh .note .n{display:flex;align-items:center;justify-content:center;gap:calc(10*var(--u));min-width:calc(380*var(--u));box-sizing:border-box;padding:calc(10*var(--u)) calc(60*var(--u));background:linear-gradient(90deg,transparent,rgba(0,0,0,.62) 22%,rgba(0,0,0,.62) 78%,transparent);
  font:700 calc(24*var(--u))/1.1 var(--head);text-align:center;animation:dm-note 2.6s ease forwards;white-space:nowrap}
#dmh .note .n small{display:block;font:600 calc(18*var(--u))/1.2 var(--head);color:#d6d9d0}
#dmh .note .n.red{color:#ff6b5c}#dmh .note .n.gold,#dmh .note .n.pink{color:#e8dc7a}#dmh .note .n.green{color:#a5e08a}
#dmh .note .n svg{width:calc(26*var(--u));height:calc(26*var(--u));fill:currentColor}
@keyframes dm-note{0%{opacity:0}8%{opacity:1}82%{opacity:1}100%{opacity:0}}
#dmh .use{position:absolute;left:50%;top:64%;transform:translateX(-50%);font:700 calc(23*var(--u))/1 var(--head);color:var(--ink);text-shadow:var(--cs-sh);white-space:nowrap}
#dmh .use b{color:#e8dc7a}
#dmh .prot{position:absolute;left:50%;top:calc(50% + 46px);transform:translateX(-50%);display:flex;align-items:center;gap:6px;font:700 13px/1 var(--head);letter-spacing:.2em;color:#9fe6ff;text-shadow:var(--stroke)}
#dmh .prot svg{width:16px;height:16px;fill:#9fe6ff}
#dmh .prot[hidden]{display:none}
#dmh .ddir{position:absolute;left:50%;top:50%;width:0;height:0}
#dmh .ddir i{position:absolute;left:calc(-190*var(--u));top:calc(-190*var(--u));width:calc(380*var(--u));height:calc(380*var(--u));opacity:0;
  background:conic-gradient(from -26deg,transparent,rgba(230,30,20,.9) 14deg 38deg,transparent 52deg);-webkit-mask:radial-gradient(closest-side,transparent 87%,#000 88% 99%,transparent);mask:radial-gradient(closest-side,transparent 87%,#000 88% 99%,transparent)}
#dmh .ddir i.go{animation:dm-dd 1.1s ease-out forwards}
@keyframes dm-dd{0%{opacity:1}100%{opacity:0}}
#dmh .vign{position:absolute;inset:0;box-shadow:inset 0 0 160px rgba(200,0,0,0);transition:box-shadow .25s}
/* --- luneta AWP --- */
/* okular: czarne otoczenie, miękka winieta soczewki, siatka (duplex z kropkami miliradianowymi i podświetlonym środkiem);
   przy przyłożeniu oka krótkie zaciemnienie (::before), na szkle delikatny odblask i barwna obwódka (::after) */
#dm-scope{position:fixed;inset:0;z-index:3;pointer-events:none;--R:min(47vh,47vw);
  background:radial-gradient(circle at 50% 50%,transparent 0,transparent calc(var(--R)*.78),rgba(0,0,0,.28) calc(var(--R)*.9),rgba(0,0,0,.8) calc(var(--R)*.985),#000 calc(var(--R) + 1px))}
#dm-scope::before{content:"";position:absolute;inset:0;background:#000;opacity:0;animation:dmScopeIn .2s ease-out}
#dm-scope::after{content:"";position:absolute;left:50%;top:50%;width:calc(var(--R)*2);height:calc(var(--R)*2);transform:translate(-50%,-50%);border-radius:50%;
  background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.07),transparent 38%),radial-gradient(circle,transparent 96%,rgba(70,120,255,.18) 98.5%,rgba(255,150,60,.12) 99.6%,transparent 100%)}
#dm-scope svg{position:absolute;left:50%;top:50%;width:calc(var(--R)*2);height:calc(var(--R)*2);transform:translate(-50%,-50%);overflow:visible}
@keyframes dmScopeIn{0%{opacity:1}35%{opacity:.85}100%{opacity:0}}
/* --- odliczanie przed startem --- */
#dm-count{position:fixed;inset:0;z-index:6;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:radial-gradient(ellipse at center,rgba(0,0,0,.15),rgba(0,0,0,.55))}
#dm-count small{font:700 16px/1 var(--head);letter-spacing:.4em;color:#fff;text-shadow:var(--stroke)}
#dm-count b{font:700 130px/1 var(--num);color:#fff;text-shadow:var(--stroke),0 0 40px rgba(255,212,0,.5)}
#dm-count b.pop{animation:dm-pop .9s ease-out}
#dm-count b.go{color:var(--pink2);animation:dm-pop .9s ease-out}
#dm-count .map{margin-bottom:10px;padding:6px 14px;background:rgba(10,22,48,.6);font:700 14px/1 var(--head);letter-spacing:.24em;color:#fff}
@keyframes dm-pop{0%{transform:scale(1.6);opacity:0}25%{transform:scale(1);opacity:1}}
/* --- WASTED --- */
#dm-wasted{position:fixed;left:50%;bottom:calc(120*var(--u));transform:translateX(-50%);z-index:7;pointer-events:none;opacity:0}
#dm-wasted.on{animation:dm-fade .3s ease .35s forwards}
@keyframes dm-fade{to{opacity:1}}
#dm-wasted .by{display:flex;align-items:center;gap:calc(16*var(--u));min-width:calc(560*var(--u));padding-right:calc(22*var(--u));background:linear-gradient(90deg,rgba(122,18,14,.92),rgba(60,12,10,.86));border-radius:calc(4*var(--u));overflow:hidden}
#dm-wasted .by:empty{display:none}
#dm-wasted .by u{flex:none;width:calc(84*var(--u));height:calc(84*var(--u));background:#39424a center 9%/205% no-repeat}
#dm-wasted .by div{flex:1}
#dm-wasted .by small{display:block;font:600 calc(19*var(--u))/1.2 var(--head);color:#e2d3cf}
#dm-wasted .by b{display:block;font:700 calc(30*var(--u))/1.1 var(--head);color:var(--ct);white-space:nowrap}
#dm-wasted .by img{height:calc(44*var(--u));transform:scaleX(-1)}
#dm-wasted .by svg{width:calc(36*var(--u));height:calc(29*var(--u));fill:#fff}
#dm-wasted .hint{margin-top:calc(12*var(--u));text-align:center;font:600 calc(19*var(--u))/1 var(--head);color:var(--dim);text-shadow:var(--cs-sh)}
#dm-wasted .hint.ready{color:var(--ink)}
/* --- sklep po śmierci --- */
  clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%);display:flex;align-items:center;gap:7px;transition:background .12s}
  background:transparent;color:#e9e9ee;font:500 21px/1 var(--body);text-align:left;transition:background .12s,color .12s}
/* --- kolejka --- */
/* --- podium --- */
#dm-podium{position:fixed;inset:0;z-index:9;pointer-events:auto;cursor:default}
#dm-podium .ttl{position:absolute;left:28px;top:22px;text-align:left}
#dm-podium .ttl small{display:block;font:700 13px/1 var(--head);letter-spacing:.4em;color:var(--pink2);text-shadow:0 1px 3px #000}
#dm-podium .ttl b{display:block;margin-top:6px;font:700 46px/1 var(--head);letter-spacing:.08em;text-shadow:0 3px 10px rgba(0,0,0,.6)}
#dm-podium .plate{position:absolute;transform:translate(-50%,-100%);min-width:170px;text-align:center;padding:8px 12px 9px;background:rgba(10,22,48,.8);border-top:3px solid #fff;opacity:0;animation:dm-fade .5s ease forwards}
#dm-podium .plate.p1{border-top-color:#ffd55a}#dm-podium .plate.p2{border-top-color:#dfe3ea}#dm-podium .plate.p3{border-top-color:#e39a62}
#dm-podium .plate small{display:block;font:700 11px/1 var(--head);letter-spacing:.24em;color:var(--dim)}
#dm-podium .plate b{display:block;margin:4px 0 5px;font:700 24px/1 var(--head);letter-spacing:.04em;text-transform:uppercase;white-space:nowrap}
#dm-podium .plate.me b{color:var(--pink2)}
#dm-podium .plate span{display:block;font:600 13px/1.3 var(--body);color:#d2d2da;font-variant-numeric:tabular-nums}
#dm-podium .plate em{display:block;margin-top:4px;font:700 20px/1 var(--num);font-style:normal;color:#7dffb0}
#dm-podium .table{position:absolute;right:24px;top:22px;width:min(380px,34vw);max-height:calc(100% - 190px);overflow:auto;background:rgba(10,22,48,.72)}
#dm-podium .table .r{display:grid;grid-template-columns:30px 1fr 40px 40px 56px 64px;gap:4px;align-items:center;padding:7px 12px;font:600 14px/1 var(--head);letter-spacing:.03em;border-bottom:1px solid rgba(255,255,255,.06)}
#dm-podium .table .r.h{font-size:10px;letter-spacing:.2em;color:var(--dim)}
#dm-podium .table .r.me{background:rgba(255,212,0,.18)}
#dm-podium .table .r.lf{opacity:.45}
#dm-podium .table .r span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-transform:uppercase}
#dm-podium .table .r b,#dm-podium .table .r em{text-align:right;font-style:normal;font-variant-numeric:tabular-nums}
#dm-podium .table .r em{color:#7dffb0}
#dm-podium .foot{position:absolute;left:0;right:0;bottom:24px;display:flex;flex-direction:column;align-items:center;gap:10px}
#dm-podium .foot .mine{font:700 18px/1 var(--head);letter-spacing:.12em;text-shadow:0 1px 3px #000}
#dm-podium .foot button{height:48px;padding:0 34px;border:0;cursor:pointer;font:700 18px/1 var(--head);letter-spacing:.18em;text-transform:uppercase;color:#2a1c00;background:linear-gradient(180deg,#fff7a8,#ffd400 60%,#f5ad00)}
#dm-podium .foot small{font:600 12px/1 var(--head);letter-spacing:.2em;color:rgba(255,255,255,.6)}
/* --- tabela (Tab) --- */
#dm-board{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:5;width:min(calc(860*var(--u)),94vw);max-height:80vh;overflow:auto;background:rgba(18,20,22,.9);border-radius:4px;pointer-events:none}
#dm-board h3{margin:0;padding:calc(16*var(--u)) calc(20*var(--u));display:flex;justify-content:space-between;align-items:baseline;font:700 calc(25*var(--u))/1 var(--head);background:rgba(0,0,0,.35)}
#dm-board h3 small{font:600 calc(19*var(--u))/1 var(--head);color:var(--dim)}
#dm-board .r{display:grid;grid-template-columns:calc(34*var(--u)) calc(36*var(--u)) 1fr calc(80*var(--u)) calc(80*var(--u)) calc(110*var(--u));gap:calc(8*var(--u));align-items:center;height:calc(40*var(--u));padding:0 calc(20*var(--u));font:600 calc(21*var(--u))/1 var(--head);border-top:1px solid rgba(255,255,255,.05);color:var(--ct)}
#dm-board .r.h{height:calc(30*var(--u));font-size:calc(16*var(--u));color:var(--dim)}
#dm-board .r.me{background:rgba(255,255,255,.09);color:var(--tt)}#dm-board .r.lf{opacity:.4}
#dm-board .r i{font-style:normal;color:var(--dim);text-align:center}
#dm-board .r u{width:calc(32*var(--u));height:calc(32*var(--u));background:#39424a center 9%/205% no-repeat}#dm-board .r.h u{background:none;height:0}
#dm-board .r span{display:flex;align-items:center;gap:6px;overflow:hidden;white-space:nowrap}
#dm-board .r span svg{width:15px;height:15px;fill:var(--red);flex:none}
#dm-board .r b{text-align:center;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums}
#dm-board .r.h b{color:inherit}
@media (prefers-reduced-motion:reduce){#dmh .note .n,#dm-count b{animation:none!important;opacity:1}}
`;

// ---------------- budowa ----------------
export function createDmUi(opts = {}) {
  if (!document.getElementById('dm-font')) {
    const l = document.createElement('link'); l.id = 'dm-font'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600;700&family=Rajdhani:wght@500;600;700&display=swap';
    document.head.appendChild(l);
  }
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  let icons = opts.icons || {};
  const gunImg = (id) => icons[id] ? `<img alt="" src="${icons[id]}">` : '';

  // ===== HUD =====
  const hud = el(`<div id="dmh" hidden>
    <div class="tl"><div class="mm"><canvas width="504" height="504"></canvas></div><div class="nx"></div></div>
    <div class="feed"></div><div class="chat"></div>
    <div class="tc"><div class="gora"><div class="avs l"></div><div class="clk"><b class="tt">0:00</b><small><span class="kk">0</span><i></i><span class="ld">0</span></small></div><div class="avs p"></div></div>
      <div class="wantedme" hidden>${IC.skull}<span data-t="youWanted"></span>${IC.skull}</div></div>
    <div class="note"></div><div class="use" hidden><b>[E]</b> <span></span></div><div class="prot" hidden>${IC.shield}<span data-t="protect"></span></div>
    <div class="ddir"></div><div class="vign"></div>
  </div>`);
  document.body.appendChild(hud);
  const q = (s) => hud.querySelector(s);
  const H = { nx: q('.nx'), feed: q('.feed'), chat: q('.chat'), kk: q('.kk'), ld: q('.ld'), tt: q('.tt'), avL: q('.avs.l'), avP: q('.avs.p'), wme: q('.wantedme'), mm: q('.mm canvas'),
    note: q('.note'), prot: q('.prot'), ddir: q('.ddir'), vign: q('.vign') };
  const texts = () => document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = tx(n.dataset.t); });

  // zapis do DOM tylko gdy wartość się zmieniła (HUD jest odświeżany co klatkę – każdy zapis to przeliczenie stylów/układu strony)
  const LAST = Object.create(null);
  const txt = (k, el, v) => { if (LAST[k] !== v) { LAST[k] = v; el.textContent = v; } };
  // postęp drabinki broni: lk zabójstw z need do następnej broni (top = ma już najlepszą)
  function setNext(lk, need, top, locked) {
    if (top) { H.nx.textContent = tx(locked ? 'lockedGuns' : 'topGun'); return; }
    const n = Math.max(0, lk | 0), m = Math.max(1, need | 0);
    H.nx.innerHTML = esc(tx('nextGun', { n, m })) + (m <= 8 ? ' ' + Array.from({ length: m }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('') : '');
  }
  // zegar: ile trwa gra (stałe lobby nie ma końca meczu); pod nim moje zabójstwa i najlepszego z pozostałych
  function setTimer(sec, kills, best) { txt('tt', H.tt, clock(Math.floor(sec))); txt('kk', H.kk, String(kills)); txt('ld', H.ld, String(best)); }
  function setWantedMe(on) { H.wme.hidden = !on; }
  // awatary u góry: dziesięciu najlepszych (ja zawsze), po pięciu z każdej strony zegara; pod awatarem liczba zabójstw
  let faces = {}, face = () => '';
  const tlo = (id) => { const u = faces[face(id)]; return u ? ` style="background-image:url(${u})"` : ''; };
  function setBoard(rows, meId) {
    const act = rows.filter((r) => !r[4]), top = act.slice(0, 10), me = act.find((r) => r[0] === meId); if (me && !top.includes(me)) top[9] = me;
    const line = (r) => `<div class="av${r[0] === meId ? ' me' : ''}"><div${tlo(r[0])}></div><span>${r[1]}</span></div>`, pol = Math.ceil(top.length / 2);
    const l = top.slice(0, pol).map(line).join(''), p = top.slice(pol).map(line).join('');
    if (LAST.avL !== l) { LAST.avL = l; H.avL.innerHTML = l; } if (LAST.avP !== p) { LAST.avP = p; H.avP.innerHTML = p; }
  }
  function killFeed(k, v, wid, head, wanted, meId, nameOf) {
    const d = document.createElement('div'); d.className = 'kf' + (k === meId ? ' me' : v === meId ? ' my' : '');
    d.innerHTML = (k ? `<b class="k${k === meId ? ' self' : ''}">${esc(nameOf(k))}</b>` : '') + (gunImg(wid) || `<span>${esc(wid)}</span>`) + (head ? `<span class="hs">${IC.hs}</span>` : '')
      + (wanted ? `<span class="sk">${IC.skull}</span>` : '') + `<b class="v${v === meId ? ' self' : ''}">${esc(nameOf(v))}</b>`;
    H.feed.append(d); while (H.feed.children.length > 7) H.feed.firstChild.remove();
    setTimeout(() => { d.style.transition = 'opacity .5s'; d.style.opacity = '0'; setTimeout(() => d.remove(), 520); }, 6500);
  }
  function setUse(s) { if (LAST.use === s) return; LAST.use = s; const e = q('.use'); e.hidden = !s; e.querySelector('span').textContent = s; }   // podpowiedź klawisza E
  function chat(html) {
    const d = document.createElement('div'); d.innerHTML = html; H.chat.append(d); while (H.chat.children.length > 5) H.chat.firstChild.remove();
    setTimeout(() => { d.style.opacity = '0'; setTimeout(() => d.remove(), 620); }, 7000);
  }
  function notify(html, kind = '', big = false, icon = '') {
    const n = document.createElement('div'); n.className = 'n ' + kind + (big ? ' big' : ''); n.innerHTML = (icon ? IC[icon] || '' : '') + '<div>' + html + '</div>';
    H.note.appendChild(n); while (H.note.children.length > 3) H.note.firstChild.remove();
    setTimeout(() => n.remove(), 2650);
  }
  function damageDir(angle) {
    const i = document.createElement('i'); i.style.transform = `rotate(${angle}rad)`; H.ddir.appendChild(i); void i.offsetWidth; i.classList.add('go');
    setTimeout(() => i.remove(), 1200);
    H.vign.style.boxShadow = 'inset 0 0 120px rgba(200,0,0,.25)'; clearTimeout(H.vign._t); H.vign._t = setTimeout(() => { H.vign.style.boxShadow = ''; }, 180);
  }
  function setProt(sec) { const on = sec > 0; if (LAST.prot !== on) { LAST.prot = on; H.prot.hidden = !on; } if (on) { if (!H.protT) H.protT = H.prot.querySelector('span'); txt('protT', H.protT, tx('protect') + ' ' + sec.toFixed(1)); } }

  // ===== radar: okrągły, obraca się z graczem, gracz w środku =====
  const MM = { base: null, scale: 6, bx: 20, bz: 30 };
  function mapBase(boxes, bx, bz) {
    const S = MM.scale, W = Math.ceil(bx * 2 * S) + 40, Hh = Math.ceil(bz * 2 * S) + 40, c = document.createElement('canvas'); c.width = W; c.height = Hh;
    const x = c.getContext('2d'), pr = (b, o) => x.fillRect(20 + (b.minX + bx) * S - o, 20 + (b.minZ + bz) * S - o, Math.max(1, (b.maxX - b.minX) * S) + o * 2, Math.max(1, (b.maxZ - b.minZ) * S) + o * 2);
    x.fillStyle = '#59636a'; x.fillRect(20, 20, bx * 2 * S, bz * 2 * S);
    // na co można wejść – jaśniejsze, ściany i wysokie przeszkody – czarne z jasną krawędzią
    const niskie = boxes.filter((b) => b.top >= .35 && b.top < 1.3), wys = boxes.filter((b) => b.top >= 1.3);
    x.fillStyle = '#3c454b'; for (const b of niskie) pr(b, 1); x.fillStyle = '#7b868d'; for (const b of niskie) pr(b, 0);
    x.fillStyle = '#a3adb2'; for (const b of wys) pr(b, 1.2); x.fillStyle = '#14181b'; for (const b of wys) pr(b, 0);
    MM.base = c; MM.bx = bx; MM.bz = bz;
  }
  const skullP = new Path2D(SKULL_PATH);
  function drawMinimap(me, foes, wanted) {
    const tNow = performance.now(); if (tNow - (MM.t || 0) < 33) return; MM.t = tNow;   // 30 razy na sekundę wystarczy (rysowanie dużej mapy co klatkę kosztowało)
    const c = H.mm, x = c.getContext('2d'), W = c.width, cx = W / 2, cy = cx, R = cx - 3, S = R / 27;   // promień radaru: 27 m
    x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle = 'rgba(0,0,0,.86)'; x.fill(); x.clip();
    if (MM.base) {
      x.save(); x.translate(cx, cy); x.rotate(me.yaw); x.scale(S / MM.scale, S / MM.scale);
      x.drawImage(MM.base, -(20 + (me.x + MM.bx) * MM.scale), -(20 + (me.z + MM.bz) * MM.scale)); x.restore();
    }
    // pole widzenia
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, R * .75); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R * .75, -Math.PI / 2 - .65, -Math.PI / 2 + .65); x.closePath(); x.fill(); x.restore();
    x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
    const toScr = (px, pz) => { const dx = (px - me.x) * S, dz = (pz - me.z) * S, c0 = Math.cos(me.yaw), s0 = Math.sin(me.yaw); return [cx + dx * c0 - dz * s0, cy + dx * s0 + dz * c0]; };
    for (const f of foes) { const [sx, sy] = toScr(f.x, f.z); if (f.id === (wanted && wanted.id)) continue;
      if (Math.hypot(sx - cx, sy - cy) > R - 8) continue;
      x.fillStyle = '#f0342a'; x.strokeStyle = 'rgba(0,0,0,.75)'; x.lineWidth = 2.5; x.beginPath(); x.arc(sx, sy, 9, 0, 7); x.fill(); x.stroke(); }
    if (wanted) {
      let [sx, sy] = toScr(wanted.x, wanted.z); const d = Math.hypot(sx - cx, sy - cy), m = R - 16, out = d > m; if (out) { sx = cx + (sx - cx) * m / d; sy = cy + (sy - cy) * m / d; }
      x.save(); x.translate(sx - 14, sy - 14); x.scale(28 / 24, 28 / 24); x.fillStyle = '#000'; x.globalAlpha = .55; x.translate(.8, .8); x.fill(skullP, 'evenodd'); x.translate(-.8, -.8); x.globalAlpha = 1;
      x.fillStyle = out ? '#ff7a70' : '#ff2b2b'; x.fill(skullP, 'evenodd'); x.restore();
    }
    // ja: żółta kropka z dziobem w stronę patrzenia
    x.save(); x.translate(cx, cy); x.fillStyle = '#f2e24a'; x.strokeStyle = 'rgba(0,0,0,.75)'; x.lineWidth = 2.5;
    x.beginPath(); x.moveTo(0, -17); x.lineTo(7.5, -6); x.arc(0, 0, 9.6, -.67, Math.PI + .67); x.closePath(); x.fill(); x.stroke(); x.restore();
  }

  // ===== odliczanie =====
  const cnt = el(`<div id="dm-count" hidden><div class="map"></div><small data-t="countdown"></small><b></b></div>`); document.body.appendChild(cnt);
  let lastCnt = '';
  function countdown(sec, mapLabel) {
    if (sec === null) { cnt.hidden = true; lastCnt = ''; return; }
    cnt.hidden = false; const b = cnt.querySelector('b'), go = sec <= 0, v = go ? tx('fight') : String(Math.ceil(sec));
    cnt.querySelector('small').textContent = go ? '' : tx('countdown'); cnt.querySelector('.map').textContent = mapLabel || '';
    if (v !== lastCnt) { lastCnt = v; b.textContent = v; b.className = ''; void b.offsetWidth; b.className = go ? 'go' : 'pop'; }
  }

  // ===== luneta =====
  const dots = [9, 18, 27, 36].flatMap(k => [[k, 0], [-k, 0], [0, k], [0, -k]]).map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9"/>`).join('');
  const scope = el(`<div id="dm-scope" hidden><svg viewBox="-100 -100 200 200" aria-hidden="true">
    <g stroke="#050505" fill="none" vector-effect="non-scaling-stroke">
      <path d="M-100 0H100M0 -100V100" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
      <path d="M-100 0H-44M44 0H100M0 44V100M0 -100V-44" stroke-width="4.5" vector-effect="non-scaling-stroke"/>
    </g><g fill="#050505">${dots}</g><circle r="1.05" fill="#e0291c"/></svg></div>`); document.body.appendChild(scope);

  // ===== WASTED =====
  const wasted = el(`<div id="dm-wasted" hidden><div class="by"></div><div class="hint"></div></div>`);
  document.body.appendChild(wasted);
  function showWasted(o) {
    wasted.querySelector('.by').innerHTML = o.killer ? `<u${tlo(o.killerId)}></u><div><small>${esc(tx('killedBy'))}</small><b>${esc(o.killer)}</b><small>${esc(tx('killerLeft'))}: ${o.killerHp} HP · ${o.dist} m</small></div>${gunImg(o.weapon)}${o.head ? IC.hs : ''}` : '';
    wastedReady(false);
    wasted.hidden = false; wasted.classList.remove('on'); void wasted.offsetWidth; wasted.classList.add('on');
  }
  const hideWasted = () => { wasted.hidden = true; wasted.classList.remove('on'); };
  // mały druk pod statystykami: najpierw „za chwilę”, potem Spacja = odrodzenie, Esc = lobby
  function wastedReady(ready) { const h = wasted.querySelector('.hint'); h.textContent = tx(ready ? 'deadHint' : 'deadWait'); h.classList.toggle('ready', !!ready); }

  // ===== podium =====
  const pod = el(`<div id="dm-podium" hidden><div class="ttl"><small>DEATHMATCH</small><b data-t="results"></b></div><div class="plates"></div><div class="table"></div>
    <div class="foot"><div class="mine"></div><button type="button" class="back"></button><small class="cd"></small></div></div>`);
  document.body.appendChild(pod);
  function showPodium(end, meId, onBack) {
    pod.hidden = false; texts();
    const st = end.standings, top = end.podium.map((id) => st.find((s) => s.id === id));
    pod.querySelector('.plates').innerHTML = top.map((s, i) => s ? `<div class="plate p${i + 1}${s.id === meId ? ' me' : ''}" data-i="${i}" style="animation-delay:${0.6 + i * 0.35}s"><small>${esc(tx('place' + (i + 1)))}</small><b>${esc(s.nick)}</b>`
      + `<span>${s.kills} ${esc(tx('kills').toLowerCase())} · ${s.damage} ${esc(tx('damage').toLowerCase())}</span>${s.prize > 0 ? `<em>+${usd(s.prize)}</em>` : ''}</div>` : '').join('');
    pod.querySelector('.table').innerHTML = `<div class="r h"><i>#</i><span>${esc(tx('player'))}</span><b>K</b><b>D</b><b>DMG</b><em>${esc(tx('reward'))}</em></div>`
      + st.map((s) => `<div class="r${s.id === meId ? ' me' : ''}${s.left ? ' lf' : ''}"><i>${s.rank}</i><span>${esc(s.nick)}${s.left ? ' · ' + esc(tx('left')) : ''}</span><b>${s.kills}</b><b>${s.deaths}</b><b>${s.damage}</b><em>${s.prize > 0 ? usd(s.prize) : ''}</em></div>`).join('');
    const mine = st.find((s) => s.id === meId);
    pod.querySelector('.mine').textContent = mine ? tx('yourPlace', { p: mine.rank + ' / ' + st.length }) + (mine.prize > 0 ? ' · +' + usd(mine.prize) : '') : '';
    const b = pod.querySelector('.back'); b.textContent = tx('toLobby'); b.onclick = onBack;
  }
  function podiumPlates(pos) { pod.querySelectorAll('.plate').forEach((p) => { const v = pos[+p.dataset.i]; if (!v) return; p.style.left = v[0] + 'px'; p.style.top = v[1] + 'px'; }); }
  const podiumCd = (s) => { pod.querySelector('.cd').textContent = tx('backIn', { s: Math.max(0, Math.ceil(s)) }); };
  const hidePodium = () => { pod.hidden = true; };

  // ===== tabela (Tab) =====
  const board = el('<div id="dm-board" hidden></div>'); document.body.appendChild(board);
  function showBoard(on, rows, meId, wantedId, nameOf, mapLabel) {
    board.hidden = !on; if (!on) return;
    board.innerHTML = `<h3><span>${esc(tx('board'))}</span><small>${esc(mapLabel || '')}</small></h3><div class="r h"><i>#</i><u></u><span>${esc(tx('player'))}</span><b>K</b><b>D</b><b>DMG</b></div>`
      + rows.map((r, i) => `<div class="r${r[0] === meId ? ' me' : ''}${r[4] ? ' lf' : ''}"><i>${i + 1}</i><u${tlo(r[0])}></u><span>${r[0] === wantedId ? IC.skull : ''}${esc(nameOf(r[0]))}</span><b>${r[1]}</b><b>${r[2]}</b><b>${r[3]}</b></div>`).join('');
  }

  texts();
  return {
    hud, setIcons(ic) { icons = ic || {}; }, setFaces(f, kto) { faces = f || {}; face = kto; LAST.avL = LAST.avP = null; }, texts,
    show(on) { hud.hidden = !on; document.body.classList.toggle('dm-on', !!on); if (on) texts(); },
    setNext, setTimer, setWantedMe, setBoard, killFeed, chat, setUse, notify, damageDir, setProt, mapBase, drawMinimap,
    countdown, scope(on) { scope.hidden = !on; },
    showWasted, hideWasted, wastedReady,
    showPodium, podiumPlates, podiumCd, hidePodium, showBoard,
  };
}
