// Wygląd i teksty sklepu w lobby (logika: arsenal.js). Niebieskie tło, prostokątne karty z dużym zdjęciem przedmiotu, pod nim czarny pasek z nazwą i ceną;
// ukośna kreska nad nazwą = rzadkość, żółty = główny przycisk. Klik w kartę otwiera podgląd 3D na cały ekran.
// Animacje ruszają tylko transform i opacity; przy „ogranicz ruch” w systemie wszystkie stają.

export const STXT = {
  pl: { title: 'Sklep', sh_feat: 'Polecane', sh_guns: 'Bronie', sh_skins: 'Skiny broni', sh_chars: 'Postacie', sh_mine: 'Moje',
    sh_left: 'Brakuje {n}',
    sh_hold: 'Trzymaj', sh_free: 'Za darmo', sh_own: 'Masz', sh_eq: 'Założone', sh_equip: 'Załóż', sh_off: 'Zdejmij', sh_top: 'Dopłać {n}', sh_ready: 'Gotowa do gry', sh_unl: 'Odblokowano: {n}', sh_unlMany: 'Odblokowano nowe przedmioty: {n}', sh_new: 'Nowe',
    sh_keep: 'Środki zostają na Twoim koncie. Gdy saldo spadnie poniżej progu, przedmiot znów się zablokuje.', sh_gun: 'Pokaż na broni', sh_how: 'Jak to działa?',
    sh_dAnim: 'Wzór świeci i porusza się w trakcie gry.', sh_dMetal: 'Lustrzany metal, który łapie światło.', sh_dMid: 'Ozdobny wzór z delikatnym błyskiem.', sh_dFree: 'Klasyczny kamuflaż. Dla każdego.', sh_dGun: 'Działa w 1v1 i w Deathmatch.', sh_dChar: 'Taką postać widzą wszyscy w meczu.', sh_dAcc: 'Dodatek pasuje do każdej postaci.',
    sh_char: 'Postać', sh_acc: 'Dodatek', sh_helm: 'Hełm wojskowy', sh_cape: 'Peleryna', sh_of: '{a} z {b}', sh_kit: 'Twój zestaw', sh_change: 'Zmień', sh_mySkins: 'Twoje skiny', sh_bDmg: 'Najmocniejszy strzał', sh_bSup: 'Z tłumikiem', sh_keys: 'Strzałki: wybór · Q / E: zakładki · Esc: zamknij' },
  en: { title: 'Shop', sh_feat: 'Featured', sh_guns: 'Weapons', sh_skins: 'Weapon skins', sh_chars: 'Characters', sh_mine: 'My items',
    sh_left: '{n} to go',
    sh_hold: 'Hold', sh_free: 'Free', sh_own: 'Owned', sh_eq: 'Equipped', sh_equip: 'Equip', sh_off: 'Take off', sh_top: 'Add {n}', sh_ready: 'Ready to play', sh_unl: 'Unlocked: {n}', sh_unlMany: 'New items unlocked: {n}', sh_new: 'New',
    sh_keep: 'The funds stay in your account. If the balance drops below the threshold, the item locks again.', sh_gun: 'Show on weapon', sh_how: 'How does it work?',
    sh_dAnim: 'The pattern glows and moves while you play.', sh_dMetal: 'Mirror metal that catches the light.', sh_dMid: 'A detailed pattern with a subtle shine.', sh_dFree: 'Classic camo. For everyone.', sh_dGun: 'Works in 1v1 and Deathmatch.', sh_dChar: 'Everyone in the match sees this character.', sh_dAcc: 'Fits every character.',
    sh_char: 'Character', sh_acc: 'Accessory', sh_helm: 'Army helmet', sh_cape: 'Cape', sh_of: '{a} of {b}', sh_kit: 'Your loadout', sh_change: 'Change', sh_mySkins: 'Your skins', sh_bDmg: 'Hardest hit', sh_bSup: 'Suppressed', sh_keys: 'Arrows: select · Q / E: tabs · Esc: close' },
  ru: { title: 'Магазин', sh_feat: 'Лучшее', sh_guns: 'Оружие', sh_skins: 'Скины оружия', sh_chars: 'Персонажи', sh_mine: 'Моё',
    sh_left: 'Не хватает {n}',
    sh_hold: 'Держи', sh_free: 'Бесплатно', sh_own: 'Есть', sh_eq: 'Надето', sh_equip: 'Надеть', sh_off: 'Снять', sh_top: 'Добавить {n}', sh_ready: 'Готово к игре', sh_unl: 'Открыто: {n}', sh_unlMany: 'Открыто новых предметов: {n}', sh_new: 'Новое',
    sh_keep: 'Средства остаются на твоём счёте. Если баланс упадёт ниже порога, предмет снова закроется.', sh_gun: 'Показать на оружии', sh_how: 'Как это работает?',
    sh_dAnim: 'Узор светится и движется во время игры.', sh_dMetal: 'Зеркальный металл ловит свет.', sh_dMid: 'Детальный узор с лёгким блеском.', sh_dFree: 'Классический камуфляж. Для всех.', sh_dGun: 'Работает в 1v1 и Deathmatch.', sh_dChar: 'Этого персонажа видят все в матче.', sh_dAcc: 'Подходит любому персонажу.',
    sh_char: 'Персонаж', sh_acc: 'Аксессуар', sh_helm: 'Военный шлем', sh_cape: 'Плащ', sh_of: '{a} из {b}', sh_kit: 'Твой набор', sh_change: 'Сменить', sh_mySkins: 'Твои скины', sh_bDmg: 'Самый мощный выстрел', sh_bSup: 'С глушителем', sh_keys: 'Стрелки: выбор · Q / E: вкладки · Esc: закрыть' },
  es: { title: 'Tienda', sh_feat: 'Destacado', sh_guns: 'Armas', sh_skins: 'Skins de armas', sh_chars: 'Personajes', sh_mine: 'Lo mío',
    sh_left: 'Faltan {n}',
    sh_hold: 'Mantén', sh_free: 'Gratis', sh_own: 'Lo tienes', sh_eq: 'Equipado', sh_equip: 'Equipar', sh_off: 'Quitar', sh_top: 'Añadir {n}', sh_ready: 'Lista para jugar', sh_unl: 'Desbloqueado: {n}', sh_unlMany: 'Objetos nuevos desbloqueados: {n}', sh_new: 'Nuevo',
    sh_keep: 'Los fondos se quedan en tu cuenta. Si el saldo baja del umbral, el objeto se vuelve a bloquear.', sh_gun: 'Ver en el arma', sh_how: '¿Cómo funciona?',
    sh_dAnim: 'El patrón brilla y se mueve mientras juegas.', sh_dMetal: 'Metal de espejo que atrapa la luz.', sh_dMid: 'Un patrón detallado con un brillo sutil.', sh_dFree: 'Camuflaje clásico. Para todos.', sh_dGun: 'Funciona en 1v1 y Deathmatch.', sh_dChar: 'Todos en la partida ven este personaje.', sh_dAcc: 'Combina con cualquier personaje.',
    sh_char: 'Personaje', sh_acc: 'Accesorio', sh_helm: 'Casco militar', sh_cape: 'Capa', sh_of: '{a} de {b}', sh_kit: 'Tu equipo', sh_change: 'Cambiar', sh_mySkins: 'Tus skins', sh_bDmg: 'El disparo más fuerte', sh_bSup: 'Con silenciador', sh_keys: 'Flechas: elegir · Q / E: pestañas · Esc: cerrar' },
};

const NOWE = {
  pl: { sh_packL: 'Pakiet legendarny', sh_packM: 'Pakiet rzadki', sh_n: '{a} skinów na {b} bronie', sh_nIt: 'Pakiet: {n} skinów', sh_dPack: 'Jeden próg odblokowuje wszystkie te skiny na każdą broń.', sh_next: 'Dalej', sh_in: 'W pakiecie', sh_back: 'Wróć', sh_animT: 'Animowany wzór!', sh_guest: 'Zaloguj się, żeby odblokować', sh_skin: 'Skin broni', sh_looks: 'Postacie i dodatki' },
  en: { sh_packL: 'Legendary pack', sh_packM: 'Rare pack', sh_n: '{a} skins on {b} guns', sh_nIt: '{n} skin pack', sh_dPack: 'One threshold unlocks all of these skins on every gun.', sh_next: 'Next', sh_in: 'In this pack', sh_back: 'Back', sh_animT: 'Animated pattern!', sh_guest: 'Log in to unlock', sh_skin: 'Weapon skin', sh_looks: 'Characters & accessories' },
  ru: { sh_packL: 'Легендарный набор', sh_packM: 'Редкий набор', sh_n: 'Скинов: {a}, оружия: {b}', sh_nIt: 'Набор: {n} скинов', sh_dPack: 'Один порог открывает все эти скины на любое оружие.', sh_next: 'Дальше', sh_in: 'В наборе', sh_back: 'Назад', sh_animT: 'Живой узор!', sh_guest: 'Войди, чтобы открыть', sh_skin: 'Скин оружия', sh_looks: 'Персонажи и аксессуары' },
  es: { sh_packL: 'Pack legendario', sh_packM: 'Pack raro', sh_n: '{a} skins en {b} armas', sh_nIt: 'Pack de {n} skins', sh_dPack: 'Un solo umbral desbloquea todos estos skins en cada arma.', sh_next: 'Siguiente', sh_in: 'En este pack', sh_back: 'Volver', sh_animT: '¡Patrón animado!', sh_guest: 'Inicia sesión para desbloquear', sh_skin: 'Skin de arma', sh_looks: 'Personajes y accesorios' },
};
for (const l in NOWE) Object.assign(STXT[l], NOWE[l]);

// ikony zakładek i znaczków
export const SIC = {
  arr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="square"><path d="M4 12h15M13 5.5l6.5 6.5-6.5 6.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 7a5 5 0 0 1 10 0h2.2c.7 0 1.2.5 1.3 1.2l1 11.5c.1 1.2-.8 2.3-2 2.3h-15c-1.2 0-2.1-1.1-2-2.3l1-11.5C3.6 7.5 4.1 7 4.8 7zm2.3 0h5.4a2.7 2.7 0 0 0-5.4 0zM8.2 11.5a3.8 3.8 0 0 0 7.6 0h-2a1.8 1.8 0 0 1-3.6 0z" fill-rule="evenodd"/></svg>',
};

const F = "'Fira Sans Extra Condensed',Oswald,Impact,'Arial Narrow',sans-serif";
export const SFONT = 'https://fonts.googleapis.com/css2?family=Fira+Sans+Extra+Condensed:ital,wght@0,800;1,800;1,900&display=swap';
export const SCSS = `
#lb-ui .lb-ars{--pad:clamp(20px,5vw,110px);--gap:clamp(10px,1.25vw,26px);--cw:max(190px,calc((100vw - 2*var(--pad) - 4*var(--gap))/5));--rh:clamp(330px,calc(100vh - 332px),660px);--cy:#8df0ff;--nv:#071a63;--ye:#fdf11d;
  position:absolute;inset:0;z-index:40;pointer-events:auto;overflow:hidden;color:#fff;font-family:${F};background:radial-gradient(75% 65% at 50% 42%,#1690f5,rgba(22,144,245,0) 75%),linear-gradient(180deg,#0a49cf,#0b63e0 45%,#0838b4)}
#lb-ui .lb-ars[hidden]{display:none}
#lb-ui .lb-ars svg{display:block;flex:none}
#lb-ui .lb-ars button{cursor:pointer;border:0;padding:0;background:none;color:inherit;font-family:inherit;-webkit-tap-highlight-color:transparent}
#lb-ui .lb-ars button:focus{outline:none}#lb-ui .lb-ars button:focus-visible{outline:3px solid #fff;outline-offset:2px}
/* góra: nazwa, zakładki na środku, saldo */
#lb-ui .ars-hd{position:absolute;left:0;right:0;top:0;height:92px;z-index:6;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:18px;padding:0 max(22px,env(safe-area-inset-right)) 0 max(22px,env(safe-area-inset-left))}
#lb-ui .ars-hd h2{margin:0;font:italic 900 40px/1 ${F};text-transform:uppercase;letter-spacing:.01em}
#lb-ui .ars-tabs{display:flex;align-items:center;gap:clamp(2px,.7vw,14px)}
#lb-ui .ars-tab{position:relative;height:42px;padding:0 13px!important;font:800 23px/1 ${F};letter-spacing:.02em;text-transform:uppercase;white-space:nowrap;isolation:isolate;transition:color .1s}
#lb-ui .ars-tab::before{content:'';position:absolute;inset:0;z-index:-1;background:#fff;clip-path:polygon(0 4%,100% 0,99% 100%,1% 96%);transform:scaleX(.6);opacity:0;transition:transform .14s,opacity .1s}
#lb-ui .ars-tab:hover{color:var(--cy)}#lb-ui .ars-tab.on{color:var(--nv)}#lb-ui .ars-tab.on::before{opacity:1;transform:none}
#lb-ui .ars-tab b{position:absolute;right:-7px;top:-9px;min-width:20px;height:24px;padding:0 5px;display:grid;place-items:center;background:var(--ye);color:var(--nv);font:italic 900 18px/1 ${F};transform:rotate(7deg)}
#lb-ui .ars-rt{display:flex;justify-content:flex-end;gap:9px}
#lb-ui .ars-box{height:48px;text-transform:uppercase;display:flex;align-items:center;gap:9px;background:var(--nv);box-shadow:inset 0 0 0 3px #1672ff;font:800 25px/1 ${F};color:var(--cy);white-space:nowrap}
#lb-ui .ars-bal{padding:0 0 0 13px}#lb-ui .ars-bal svg{width:23px;height:23px}#lb-ui .ars-bal small{font:800 15px/1 ${F};color:#7fa8ff}
#lb-ui .ars-bal button{width:42px;height:48px;display:grid;place-items:center;color:var(--cy)}#lb-ui .ars-bal .add{background:#1672ff!important;color:#fff}#lb-ui .ars-bal button:hover{background:#fff!important;color:var(--nv)}#lb-ui .ars-bal button svg{width:19px;height:19px}
#lb-ui .ars-bal .sp{width:5px}#lb-ui .ars-bal .busy svg{animation:ars-rot 1s linear infinite}
#lb-ui button.ars-box{width:48px;justify-content:center;background:var(--nv)}#lb-ui button.ars-box:hover{background:#fff;color:var(--nv)}#lb-ui button.ars-box svg{width:25px;height:25px}
#lb-ui .ars-note{position:absolute;left:50%;top:90px;z-index:7;transform:translateX(-50%);padding:8px 16px;background:var(--ye);color:var(--nv);font:800 18px/1.15 ${F};max-width:80vw}#lb-ui .ars-note.err{background:#ff2d6b;color:#fff}#lb-ui .ars-note[hidden]{display:none}
/* działy jeden pod drugim; ten poza środkiem ekranu jest przygaszony */
#lb-ui .ars-main{position:absolute;inset:92px 0 0;overflow-y:auto;overflow-x:hidden;scroll-snap-type:y proximity;scrollbar-width:none;padding-bottom:calc(100vh - 92px - 118px - var(--rh))}#lb-ui .ars-main::-webkit-scrollbar{display:none}
#lb-ui .ars-sec{scroll-snap-align:start;padding-top:8px;transition:opacity .25s}#lb-ui .ars-sec.dim{opacity:.36}
#lb-ui .ars-ti{display:flex;align-items:center;gap:14px;height:52px;padding:0 calc(var(--pad) + 14px)}
#lb-ui .ars-ti h3{margin:0;font:italic 900 45px/1 ${F};text-transform:uppercase;letter-spacing:.005em}
#lb-ui .ars-ti p{margin:7px 0 0;display:flex;align-items:center;gap:7px;font:italic 900 27px/1 ${F};text-transform:uppercase;color:var(--cy)}
#lb-ui .ars-guns{margin-left:auto;display:flex;gap:4px}#lb-ui .ars-guns button{height:38px;padding:0 15px;background:rgba(7,26,99,.55);font:800 20px/1 ${F};text-transform:uppercase;white-space:nowrap}#lb-ui .ars-guns button:hover{background:#1672ff}#lb-ui .ars-guns button.on{background:#fff;color:var(--nv)}
#lb-ui .ars-rw{position:relative}
#lb-ui .ars-row{display:grid;grid-auto-flow:column;grid-template-rows:repeat(2,minmax(0,1fr));grid-auto-columns:var(--cw);gap:var(--gap);height:calc(var(--rh) + 34px);box-sizing:border-box;padding:16px var(--pad) 18px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;scroll-padding:0 var(--pad)}#lb-ui .ars-row::-webkit-scrollbar{display:none}
#lb-ui .ars-arr{position:absolute;right:calc(var(--pad)*.35);top:50%;width:74px;height:74px;margin-top:-37px;z-index:4;border-radius:50%;display:grid;place-items:center;background:#0b6bff!important;color:var(--cy);box-shadow:0 8px 22px rgba(2,14,70,.4);transition:transform .12s}#lb-ui .ars-arr.l{right:auto;left:calc(var(--pad)*.35);transform:scaleX(-1)}
#lb-ui .ars-arr svg{width:42px;height:42px}#lb-ui .ars-arr:hover{background:#fff!important;color:#0b6bff}#lb-ui .ars-arr[hidden]{display:none}
#lb-ui .ars-pb{height:7px;width:62%;margin:0 auto;background:#0636a8}#lb-ui .ars-pb i{display:block;height:100%;width:40%;background:#18a0ff}#lb-ui .ars-pb.off{visibility:hidden}
#lb-ui .ars-rail{position:absolute;left:0;top:50%;transform:translateY(-50%);z-index:5;display:flex;flex-direction:column;gap:5px}#lb-ui .ars-rail button{width:26px;height:74px}#lb-ui .ars-rail button::before{content:'';display:block;width:7px;height:100%;background:#0b7dff;transition:width .12s}#lb-ui .ars-rail button.on::before{background:#c8fbff;width:9px}#lb-ui .ars-rail button:hover::before{width:15px}
#lb-ui .ars-next{position:absolute;left:50%;bottom:20px;z-index:5;height:54px;padding:0 24px 0 9px!important;margin-left:-74px;display:flex;align-items:center;gap:10px;border-radius:27px;background:#0b8bff!important;font:800 27px/1 ${F};text-transform:uppercase;box-shadow:0 8px 24px rgba(2,14,70,.4);transition:transform .12s}#lb-ui .ars-next[hidden]{display:none}
#lb-ui .ars-next i{width:37px;height:37px;border-radius:50%;display:grid;place-items:center;background:var(--nv);color:#35b4ff}#lb-ui .ars-next svg{width:24px;height:24px;transform:rotate(90deg)}#lb-ui .ars-next:hover{background:#fff!important;color:var(--nv);transform:translateY(-3px)}
/* karta */
#lb-ui .ars-it{--r:#cfd8e6;position:relative;grid-row:span 2;display:flex;flex-direction:column;text-align:center;background:radial-gradient(90% 62% at 50% 40%,var(--a),var(--b) 100%)!important;transition:transform .13s ease-out,box-shadow .13s;min-width:0}
#lb-ui .ars-it.wd{grid-column:span 2}#lb-ui .ars-it.sm{grid-row:span 1}
#lb-ui .r-legend{--r:#ffb01f}#lb-ui .r-mid{--r:#28d7ff}#lb-ui .r-free{--r:#9cf01c}#lb-ui .r-gun{--r:#ff3d4d}#lb-ui .r-char{--r:#f04bff}
#lb-ui .ars-it .art{position:relative;flex:1;min-height:0;overflow:hidden;display:block}
#lb-ui .ars-it.st .art::before{content:'';position:absolute;inset:-20%;background:linear-gradient(118deg,transparent 22%,rgba(255,255,255,.2) 22.3%,rgba(255,255,255,.05) 25%,transparent 25.3%,transparent 58%,rgba(255,255,255,.22) 58.2%,rgba(255,255,255,.04) 64%,transparent 64.2%,transparent 70%,rgba(255,255,255,.12) 70.2%,transparent 72%)}
#lb-ui .ars-it img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0;transition:transform .22s ease-out,opacity .18s;filter:drop-shadow(0 10px 9px rgba(0,8,50,.34))}#lb-ui .ars-it.ch img{object-fit:cover;object-position:50% 0;filter:none}#lb-ui .ars-it img.ready{opacity:1}
#lb-ui .ars-it .pl{position:relative;flex:none;display:flex;align-items:center;justify-content:center;height:58px;padding:2px 10px 0;background:#1c1d21;font:italic 900 27px/1 ${F};text-transform:uppercase;letter-spacing:.005em}
#lb-ui .ars-it .pl span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:3px 4px}
#lb-ui .ars-it .pl::before{content:'';position:absolute;left:0;right:0;top:-9px;height:15px;background:var(--r);clip-path:polygon(0 42%,100% 0,100% 100%,0 100%)}#lb-ui .ars-it .pl::after{content:'';position:absolute;left:0;right:0;top:-3px;height:13px;background:#1c1d21;clip-path:polygon(0 42%,100% 0,100% 100%,0 100%)}#lb-ui .ars-it .pl span{z-index:1}
#lb-ui .ars-it.sm .pl{height:44px;font-size:23px}
#lb-ui .ars-it .pr{position:relative;flex:none;display:flex;align-items:center;justify-content:flex-end;gap:6px;height:32px;padding:0 9px;background:#101114;font:italic 800 20px/1 ${F};text-transform:uppercase;color:#d5d9e2;white-space:nowrap;overflow:hidden}
#lb-ui .ars-it .pr i{position:absolute;left:0;top:0;bottom:0;background:#0d4fd0}#lb-ui .ars-it .pr small{font:italic 800 16px/1 ${F};color:#9aa3b6;margin-right:1px}#lb-ui .ars-it .pr>*{position:relative}#lb-ui .ars-it .pr>i{position:absolute}#lb-ui .ars-it .pr svg{width:19px;height:19px}
#lb-ui .ars-it .pr.ok{background:#0c5134;color:#35e08c}#lb-ui .ars-it .pr.eq{background:#0b6bff;color:#fff}
#lb-ui .ars-it .tg{position:absolute;left:-7px;top:-13px;z-index:3;height:28px;padding:0 11px;display:flex;align-items:center;font:italic 900 19px/1 ${F};text-transform:uppercase;white-space:nowrap;background:var(--ye);color:#10131c;box-shadow:inset 0 0 0 2px #fff;transform:rotate(-1.2deg) skewX(-9deg)}#lb-ui .ars-it .tg.pk{background:#e3127c;color:#fff;box-shadow:inset 0 0 0 2px #ff6fb4}
#lb-ui .ars-it:hover,#lb-ui .ars-it:focus-visible{transform:scale(1.035);z-index:3;outline:none!important;box-shadow:0 0 0 4px #fff,0 18px 34px rgba(2,12,70,.45)}#lb-ui .ars-it:hover img,#lb-ui .ars-it:focus-visible img{transform:scale(1.07)}
#lb-ui .ars-it:hover .pl,#lb-ui .ars-it:focus-visible .pl,#lb-ui .ars-it:hover .pl::after,#lb-ui .ars-it:focus-visible .pl::after{background:#fff;color:#14161c}#lb-ui .ars-it:hover .pr,#lb-ui .ars-it:focus-visible .pr{background:#b9fbf6;color:#0d4a63}#lb-ui .ars-it:hover .pr small,#lb-ui .ars-it:focus-visible .pr small{color:#2f7487}#lb-ui .ars-it:hover .pr i,#lb-ui .ars-it:focus-visible .pr i{background:#5fe6ee}
#lb-ui .ars-it:active{transform:scale(.99)}
#lb-ui .ars-main.in .ars-it{animation:ars-in .3s cubic-bezier(.2,.9,.3,1) backwards;animation-delay:calc(var(--i,0)*26ms)}
/* podgląd przedmiotu na cały ekran */
#lb-ui .ars-insp{position:absolute;inset:0;z-index:8;overflow:hidden;background:radial-gradient(60% 75% at 36% 48%,var(--a),var(--b) 100%)}#lb-ui .ars-insp[hidden]{display:none}
#lb-ui .ars-insp::before{content:'';position:absolute;inset:-10%;background:linear-gradient(118deg,transparent 18%,rgba(255,255,255,.12) 18.1%,rgba(255,255,255,.02) 23%,transparent 23.1%,transparent 47%,rgba(255,255,255,.13) 47.1%,rgba(255,255,255,.02) 56%,transparent 56.1%)}
#lb-ui .ars-view{position:absolute;left:0;top:0;bottom:0;right:clamp(330px,33vw,560px)}#lb-ui .ars-view[hidden]{display:none}#lb-ui .ars-3d{display:block;width:100%!important;height:100%!important;cursor:grab;touch-action:none;filter:drop-shadow(0 26px 20px rgba(0,8,50,.36))}#lb-ui .ars-3d.drag{cursor:grabbing}
#lb-ui .ars-pic{position:absolute;left:3%;top:9%;bottom:0;right:clamp(330px,33vw,560px);display:block}#lb-ui .ars-pic[hidden]{display:none}#lb-ui .ars-pic img{width:100%;height:100%;object-fit:contain;object-position:50% 100%;opacity:0;transition:opacity .2s}#lb-ui .ars-pic img.ready{opacity:1}
#lb-ui .ars-hint{position:absolute;left:26px;bottom:26px;display:flex;align-items:center;gap:9px;font:800 19px/1 ${F};color:#fff;opacity:.8;pointer-events:none;transition:opacity .4s}#lb-ui .ars-hint svg{width:24px;height:24px}#lb-ui .ars-hint.off{opacity:0}#lb-ui .ars-hint[hidden]{display:none}
#lb-ui .ars-back{position:absolute;left:24px;top:22px;z-index:2;height:48px;padding:0 20px 0 12px!important;display:flex;align-items:center;gap:10px;background:var(--nv)!important;box-shadow:inset 0 0 0 3px #1672ff;font:800 24px/1 ${F};text-transform:uppercase}#lb-ui .ars-back svg{width:25px;height:25px;transform:scaleX(-1);color:var(--cy)}#lb-ui .ars-back:hover{background:#fff!important;color:var(--nv)}
#lb-ui .ars-pan{position:absolute;right:clamp(20px,3vw,60px);top:0;bottom:0;width:clamp(310px,29vw,480px);display:flex;flex-direction:column;justify-content:center;gap:0;padding:88px 0 26px;overflow-y:auto;scrollbar-width:none;box-sizing:border-box}#lb-ui .ars-pan::-webkit-scrollbar{display:none}#lb-ui .ars-pan>*{flex:none}
#lb-ui .ars-pan>:first-child{margin-top:auto}#lb-ui .ars-pan>:last-child{margin-bottom:auto}
#lb-ui .ars-rar{align-self:flex-start;padding:5px 14px;background:var(--r);color:#0c1020;font:italic 900 21px/1.1 ${F};text-transform:uppercase;clip-path:polygon(2% 6%,100% 0,98% 100%,0 94%)}
#lb-ui .ars-pan h3{margin:7px 0 0;font:italic 900 clamp(46px,5.2vw,84px)/.94 ${F};text-transform:uppercase;letter-spacing:-.005em}
#lb-ui .ars-pan .k{margin:7px 0 0;font:italic 800 23px/1.1 ${F};text-transform:uppercase;color:#fff;opacity:.86}#lb-ui .ars-pan .d{margin:9px 0 0;font:500 16px/1.4 Inter,sans-serif}
#lb-ui .ars-pan .h{margin:17px 0 7px;font:italic 900 20px/1 ${F};text-transform:uppercase;opacity:.9}
#lb-ui .ars-th{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}#lb-ui .ars-th.g4{grid-template-columns:repeat(4,1fr)}
#lb-ui .ars-th button{position:relative;height:64px;background:rgba(3,10,48,.44);box-shadow:inset 0 -4px 0 var(--r);overflow:hidden;transition:transform .12s}#lb-ui .ars-th button img{position:absolute;inset:4px 4px 7px;width:calc(100% - 8px);height:calc(100% - 11px);object-fit:contain;opacity:0}#lb-ui .ars-th button img.ready{opacity:1}
#lb-ui .ars-th.g4 button{--r:rgba(255,255,255,.5)}#lb-ui .ars-th button:hover{transform:translateY(-3px);background:rgba(255,255,255,.28)}#lb-ui .ars-th button.on{background:rgba(255,255,255,.26);box-shadow:inset 0 0 0 3px #fff}
#lb-ui .ars-sts{display:grid;gap:9px;margin-top:16px}#lb-ui .ars-sts span{display:flex;justify-content:space-between;font:800 20px/1 ${F};text-transform:uppercase}#lb-ui .ars-sts i{display:block;height:11px;margin-top:5px;background:rgba(3,10,48,.5);transform:skewX(-14deg)}#lb-ui .ars-sts u{display:block;height:100%;background:#fff}
#lb-ui .ars-pz{display:flex;flex-wrap:wrap;align-items:center;gap:9px;margin-top:20px;font:italic 900 42px/1 ${F};text-transform:uppercase}#lb-ui .ars-pz svg{width:34px;height:34px}#lb-ui .ars-pz small{font:italic 800 22px/1 ${F};opacity:.85}#lb-ui .ars-pz span{white-space:nowrap}#lb-ui .ars-pz em{font-style:normal;margin-left:auto;font:800 18px/1.1 ${F};opacity:.8;text-align:right}
#lb-ui .ars-bar{position:relative;height:30px;margin-top:9px;background:rgba(3,10,48,.62)}#lb-ui .ars-bar i{position:absolute;left:0;top:0;bottom:0;background:#18a0ff}#lb-ui .ars-bar b{position:absolute;inset:0;display:flex;align-items:center;padding:0 11px;font:italic 800 19px/1 ${F};text-transform:uppercase}
#lb-ui .ars-cta{width:100%;min-height:66px;margin-top:12px;padding:6px 16px!important;display:flex;align-items:center;justify-content:center;gap:11px;background:var(--ye)!important;color:#0c1136!important;font:italic 900 34px/1 ${F}!important;text-transform:uppercase;clip-path:polygon(0 3%,100% 0,99.3% 100%,.7% 97%);transition:transform .1s}
#lb-ui .ars-cta svg{width:28px;height:28px}#lb-ui .ars-cta:hover{background:#fff!important;transform:scale(1.02)}#lb-ui .ars-cta:active{transform:scale(.98)}#lb-ui .ars-cta:focus-visible{outline-offset:-6px!important;outline-color:#0c1136!important}
#lb-ui .ars-cta.dn{background:rgba(3,10,48,.5)!important;color:#fff!important;cursor:default!important}#lb-ui .ars-cta.dn:hover{transform:none}#lb-ui .ars-cta.sc{min-height:50px;background:#0b6bff!important;color:#fff!important;font-size:25px!important}#lb-ui .ars-cta.sc:hover{background:#fff!important;color:var(--nv)!important}#lb-ui .ars-cta[disabled]{opacity:.6;pointer-events:none}
#lb-ui .ars-nt{margin:11px 0 0;font:500 13px/1.4 Inter,sans-serif;opacity:.9}
#lb-ui .ars-how{margin-top:10px;font:500 13.5px/1.45 Inter,sans-serif}#lb-ui .ars-how summary{cursor:pointer;font:800 19px/1.2 ${F};text-transform:uppercase}#lb-ui .ars-how p{margin:7px 0 0}#lb-ui .ars-how code{font:600 12.5px/1.4 ui-monospace,Menlo,Consolas,monospace;word-break:break-all;-webkit-user-select:text;user-select:text}
#lb-ui .ars-mini{display:inline-flex;align-items:center;gap:7px;height:36px;margin:7px 7px 0 0;padding:0 13px!important;background:rgba(3,10,48,.5)!important;font:800 18px/1 ${F}!important;text-transform:uppercase}#lb-ui .ars-mini:hover{background:#fff!important;color:var(--nv)}#lb-ui .ars-mini svg{width:16px;height:16px}
#lb-ui .ars-insp.go .ars-pan{animation:ars-pan .26s cubic-bezier(.2,.9,.3,1)}#lb-ui .ars-insp.go .ars-pic{animation:ars-pop .3s cubic-bezier(.2,1.2,.4,1)}
#lb-ui .ars-fx{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:60}#lb-ui .ars-fx i{position:absolute;width:12px;height:12px;animation:ars-conf var(--d,1.3s) cubic-bezier(.12,.75,.4,1) forwards}
@keyframes ars-conf{0%{transform:translate(0,0) rotate(0) scale(.4);opacity:1}70%{opacity:1}100%{transform:translate(var(--x),var(--yy)) rotate(var(--r)) scale(1);opacity:0}}
@keyframes ars-rot{to{transform:rotate(360deg)}}@keyframes ars-in{from{transform:translateX(46px);opacity:0}}@keyframes ars-pan{from{transform:translateX(60px);opacity:0}}@keyframes ars-pop{from{transform:scale(.9);opacity:0}}
/* przycisk sklepu w lobby */
#lb-ui .lb-shop{pointer-events:auto;position:relative;height:48px;margin-left:clamp(6px,1.4vw,22px);display:flex;align-items:center;gap:8px;padding:0 20px 0 14px;border:0;background:none;cursor:pointer;color:#0c1136;font:italic 900 27px/1 ${F};text-transform:uppercase;isolation:isolate;transition:transform .12s}
#lb-ui .lb-shop::before{content:'';position:absolute;inset:0;z-index:-1;background:#fdf11d;clip-path:polygon(0 5%,100% 0,98.5% 100%,1.5% 96%)}#lb-ui .lb-shop svg{width:25px;height:25px;display:block}#lb-ui .lb-shop:hover{transform:scale(1.06)}#lb-ui .lb-shop:hover::before{background:#fff}#lb-ui .lb-shop:focus-visible{outline:2px solid #fff;outline-offset:3px}
#lb-ui .lb-shop b{position:absolute;right:-8px;top:-8px;min-width:24px;height:25px;padding:0 6px;display:grid;place-items:center;background:#e3127c;color:#fff;font:italic 900 18px/1 ${F};transform:rotate(6deg)}#lb-ui .lb-shop b[hidden]{display:none}
@media (max-width:1180px){#lb-ui .ars-hd h2{display:none}#lb-ui .ars-hd{grid-template-columns:auto 1fr}#lb-ui .ars-tab{font-size:20px;padding:0 9px!important}#lb-ui .ars-it .pl{font-size:23px}#lb-ui .ars-bal small{display:none}}
@media (max-width:820px){#lb-ui .lb-ars{--cw:44vw;--rh:clamp(330px,calc(100vh - 300px),560px)}#lb-ui .ars-hd{display:flex;flex-wrap:wrap;height:108px;gap:4px;padding:8px 12px 0;align-content:flex-start}#lb-ui .ars-rt{order:-1;width:100%}#lb-ui .ars-tabs{overflow-x:auto;width:100%;scrollbar-width:none}#lb-ui .ars-main{top:112px}#lb-ui .ars-ti{padding:0 var(--pad);gap:9px}#lb-ui .ars-ti h3{font-size:34px}#lb-ui .ars-ti p{font-size:20px}#lb-ui .ars-guns{overflow-x:auto;scrollbar-width:none}#lb-ui .ars-arr{display:none}
  #lb-ui .ars-insp{overflow-y:auto}#lb-ui .ars-view,#lb-ui .ars-pic{position:relative;left:0;right:0;top:0;height:42vh;padding-top:70px;box-sizing:border-box}#lb-ui .ars-pan{position:relative;right:0;width:auto;padding:8px 20px 30px;overflow:visible}#lb-ui .ars-hint{display:none}}
@media (max-width:640px){#lb-ui .lb-shop span{display:none}#lb-ui .lb-shop{padding:0 12px}}
@media (max-height:720px) and (min-width:821px){#lb-ui .lb-ars{--rh:clamp(280px,calc(100vh - 262px),460px)}#lb-ui .ars-hd{height:74px}#lb-ui .ars-main{top:74px}#lb-ui .ars-next{bottom:10px}#lb-ui .ars-pan{padding-top:70px}#lb-ui .ars-pan h3{font-size:46px}#lb-ui .ars-th button{height:50px}#lb-ui .ars-cta{min-height:54px;font-size:28px!important}}
@media (prefers-reduced-motion:reduce){#lb-ui .lb-ars *,#lb-ui .lb-ars *::before{animation:none!important;transition:none!important}}
`;
