// Lobby z fasolką: niebo, chmury, las i góry w tle, trawiasta ziemia, duży przycisk GRAJ.
// Użycie: createLobby({renderer, bean, animate, onPlay(modeId, {map, stake}), modes}) – bean to THREE.Object3D ~1,5 m, przodem do -Z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildVillage } from './village.js';
import { buildBattlefield } from './battlefield.js';
import { buildHangar } from './hangar.js';
import { initLobbyUI, t as tr } from './lobby-ui.js';
import CUSTOM_SKINS from './skins-data.js';
import { SKINY, skinO, HELM, PELERYNA } from './ziarek.js';
import { SIC } from './sklep-styl.js';
import { zaplanujSpacer } from './spacer.js';

const CSS = `
#lb-ui{--bg:rgba(10,14,24,.72);--bg2:rgba(14,19,32,.97);--line:rgba(255,255,255,.08);--line2:rgba(255,255,255,.15);--tx:#eef1f7;--mut:#8e9ab0;
  --acc:#ffc629;--acc2:#ff9f0a;--ok:#34d27f;--err:#ff5d5d;--r:12px;
  position:fixed;inset:0;z-index:20;pointer-events:none;font:500 14px/1.45 Inter,system-ui,-apple-system,'Segoe UI',sans-serif;color:var(--tx);
  transition:opacity .35s ease;-webkit-user-select:none;user-select:none;-webkit-font-smoothing:antialiased}
#lb-ui.lb-hidden{opacity:0;visibility:hidden;transition:opacity .25s ease,visibility 0s .25s}
#lb-ui *{box-sizing:border-box}
#lb-ui [hidden]{display:none!important}
#lb-ui button{font:inherit;color:inherit}
#lb-ui .lb-h{font-family:Rajdhani,Oswald,'Arial Narrow',sans-serif;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
#lb-ui .lb-shade{position:absolute;inset:0;background:
  linear-gradient(180deg,rgba(6,10,22,.55) 0%,rgba(6,10,22,0) 16%),
  linear-gradient(0deg,rgba(4,8,18,.6) 0%,rgba(4,8,18,0) 32%),
  linear-gradient(270deg,rgba(4,8,18,.35) 0%,rgba(4,8,18,0) 30%)}
/* ---- pasek górny ---- */
#lb-ui .lb-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;
  padding:max(14px,env(safe-area-inset-top)) max(18px,env(safe-area-inset-right)) 0 max(20px,env(safe-area-inset-left))}
#lb-ui .lb-logo{font:400 clamp(28px,3.4vw,40px)/1 Anton,Oswald,Impact,sans-serif;letter-spacing:.04em;transform:skewX(-6deg);
  text-shadow:0 2px 0 rgba(0,0,0,.35),0 8px 26px rgba(0,0,0,.35)}
#lb-ui .lb-logo b{color:var(--acc);font-weight:400}
#lb-ui .lb-beta{font:700 10px/1 Inter,sans-serif;font-style:normal;letter-spacing:.14em;color:var(--acc);border:1px solid rgba(255,198,41,.45);
  border-radius:5px;padding:4px 6px;margin-left:2px;align-self:center;background:rgba(10,14,24,.4)}
#lb-ui .lb-sp{flex:1}
/* wybór języka flagą w pasku */
#lb-ui .lb-lang{position:relative;pointer-events:auto}
#lb-ui .lb-chip.lb-lchip{padding:0 12px;gap:8px}
#lb-ui .lb-lchip .lb-flag{width:27px;height:18px}
#lb-ui .lb-lchip b{font:700 13px/1 Inter,sans-serif;letter-spacing:.08em}
#lb-ui .lb-caret{width:12px;height:12px;color:var(--mut);transition:transform .15s}
#lb-ui .lb-lchip[aria-expanded="true"] .lb-caret{transform:rotate(180deg)}
#lb-ui .lb-langmenu{position:absolute;top:calc(100% + 8px);right:0;width:190px;padding:6px;background:rgba(12,17,30,.96);border:1px solid var(--line2);border-radius:var(--r);
  box-shadow:0 18px 40px rgba(0,0,0,.45);z-index:5}
#lb-ui .lb-langmenu[hidden]{display:none}
#lb-ui .lb-langmenu button{display:flex;align-items:center;gap:12px;width:100%;padding:10px 10px;border:0;border-radius:9px;background:none;cursor:pointer;color:inherit;font:600 14px/1 Inter,sans-serif;text-align:left}
#lb-ui .lb-langmenu button:hover,#lb-ui .lb-langmenu button:focus-visible{background:rgba(255,255,255,.07);outline:none}
#lb-ui .lb-langmenu button span{flex:1}
#lb-ui .lb-langmenu button small{font:700 11px/1 Inter,sans-serif;letter-spacing:.1em;color:var(--mut)}
#lb-ui .lb-langmenu button.on{background:rgba(255,198,41,.12)}#lb-ui .lb-langmenu button.on small{color:var(--acc)}
#lb-ui .lb-chip{pointer-events:auto;height:44px;display:flex;align-items:center;gap:10px;padding:0 14px 0 6px;cursor:pointer;
  background:var(--bg);border:1px solid var(--line2);border-radius:var(--r);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);
  transition:border-color .15s,background .15s}
#lb-ui .lb-chip:hover{border-color:rgba(255,198,41,.55);background:rgba(16,22,38,.82)}
#lb-ui .lb-chip:focus-visible,#lb-ui .lb-burger:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
#lb-ui .lb-coin svg{width:15px;height:12px;display:block}
#lb-ui .lb-coin{width:30px;height:30px;border-radius:50%;flex:none;display:grid;place-items:center;background:radial-gradient(circle at 30% 25%,#252a3d,#0b0d16);border:1px solid rgba(255,255,255,.12);
  color:#fff;font:800 16px/1 Inter,sans-serif;box-shadow:inset 0 -2px 0 rgba(0,0,0,.2)}
#lb-ui .lb-wbal{display:flex;align-items:baseline;gap:5px}
#lb-ui .lb-wbal b{font:700 19px/1 Rajdhani,Oswald,sans-serif;letter-spacing:.02em}
#lb-ui .lb-wbal small{font:600 10px/1 Inter,sans-serif;letter-spacing:.1em;color:var(--mut)}
#lb-ui .lb-plus{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;background:var(--acc);color:#1a1200;font:800 18px/1 Inter,sans-serif;margin-right:-6px}
#lb-ui .lb-av{width:32px;height:32px;flex:none;border-radius:9px;display:grid;place-items:center;background:linear-gradient(150deg,#ffd76a,#f09a1a);
  color:#3a2200;font:700 16px/1 Rajdhani,Oswald,sans-serif}
#lb-ui .lb-av.lg{width:52px;height:52px;border-radius:14px;font-size:26px}
#lb-ui .lb-aname{font:600 14px/1 Inter,sans-serif;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#lb-ui .lb-burger{pointer-events:auto;width:44px;height:44px;flex:none;cursor:pointer;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:5px;
  background:var(--bg);border:1px solid var(--line2);border-radius:var(--r);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);transition:border-color .15s}
#lb-ui .lb-burger:hover{border-color:rgba(255,198,41,.55)}
#lb-ui .lb-burger span{display:block;width:18px;height:2px;border-radius:2px;background:#fff;transition:transform .2s,opacity .2s}
#lb-ui .lb-burger[aria-expanded=true] span:nth-child(1){transform:translateY(7px) rotate(45deg)}
#lb-ui .lb-burger[aria-expanded=true] span:nth-child(2){opacity:0}
#lb-ui .lb-burger[aria-expanded=true] span:nth-child(3){transform:translateY(-7px) rotate(-45deg)}
#lb-ui .lb-menu{position:absolute;top:calc(max(14px,env(safe-area-inset-top)) + 52px);right:max(18px,env(safe-area-inset-right));width:250px;pointer-events:auto;
  padding:6px;background:var(--bg2);border:1px solid var(--line2);border-radius:14px;box-shadow:0 24px 60px rgba(0,0,0,.5);animation:lb-drop .16s ease;z-index:3}
@keyframes lb-drop{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
#lb-ui .lb-menu button{display:flex;align-items:center;gap:12px;width:100%;padding:11px 12px;border:0;border-radius:9px;background:none;cursor:pointer;
  font:600 14px/1 Inter,sans-serif;text-align:left;color:var(--tx)}
#lb-ui .lb-menu button:hover,#lb-ui .lb-menu button:focus-visible{background:rgba(255,255,255,.07);outline:none}
#lb-ui .lb-menu svg{width:18px;height:18px;flex:none;color:var(--mut)}
#lb-ui .lb-menu button:hover svg{color:var(--acc)}
#lb-ui .lb-menu .lb-macct{padding:8px 10px;font:600 15px/1 Inter,sans-serif}#lb-ui .lb-menu .lb-macct .lb-aname{display:block;max-width:170px}   /* konto: tylko w menu pod hamburgerem */
#lb-ui .lb-menu hr{border:0;border-top:1px solid var(--line);margin:6px 4px}
#lb-ui .lb-menu .danger{color:#ff8a8a}
#lb-ui .lb-menu .danger svg{color:#ff8a8a}
/* ---- tabliczka nad postacią ---- */
/* wybór skina: panel po lewej, otwierany kliknięciem w postać */
#lb-ui .lb-skins{position:absolute;left:max(16px,env(safe-area-inset-left));top:calc(max(14px,env(safe-area-inset-top)) + 60px);max-height:calc(100% - 100px);width:min(340px,calc(100vw - 32px));
  pointer-events:auto;display:flex;flex-direction:column;gap:12px;padding:16px;background:var(--bg);border:1px solid var(--line2);border-radius:16px;
  backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);animation:lb-in .18s ease;z-index:2}
#lb-ui .lb-skins[hidden]{display:none}
#lb-ui .lb-skins h2{margin:0;font:700 24px/1 Rajdhani,Oswald,sans-serif;letter-spacing:.08em;text-transform:uppercase}
#lb-ui .lb-skins .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;overflow-y:auto;padding:3px}
#lb-ui .lb-skin{cursor:pointer;color:inherit;border:1px solid var(--line);border-radius:11px;padding:10px 4px 11px;background:rgba(255,255,255,.04);
  display:flex;flex-direction:column;align-items:center;gap:8px;transition:transform .12s,border-color .12s,background .12s}
#lb-ui .lb-skin:hover{transform:translateY(-2px);background:rgba(255,255,255,.09);border-color:var(--line2)}
#lb-ui .lb-skin[aria-pressed="true"]{border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc);background:rgba(255,198,41,.1)}
#lb-ui .lb-skin:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
#lb-ui .lb-skin img{width:84px;height:126px;display:block;object-fit:contain}
#lb-ui .lb-skin span{font:600 13px/1.1 Inter,sans-serif;text-align:center}
#lb-ui .lb-skins .lb-btn{align-self:flex-start;width:auto;min-width:180px;padding:0 28px}
/* dodatki do skina: hełm wojskowy i peleryna, przełączniki pod listą skinów */
#lb-ui .lb-dodatek{cursor:pointer;color:inherit;border:1px solid var(--line);border-radius:11px;padding:9px 12px;background:rgba(255,255,255,.04);display:flex;align-items:center;gap:12px;text-align:left;transition:border-color .12s,background .12s}
#lb-ui .lb-dodatek:hover{background:rgba(255,255,255,.09);border-color:var(--line2)}
#lb-ui .lb-dodatek:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
#lb-ui .lb-dodatek svg{width:38px;height:30px;flex:none}
#lb-ui .lb-dodatek span{flex:1;font:600 14px/1.2 Inter,sans-serif}
#lb-ui .lb-dodatek i{flex:none;width:38px;height:22px;border-radius:11px;background:rgba(255,255,255,.14);position:relative;transition:background .15s}
#lb-ui .lb-dodatek i::after{content:'';position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .15s}
#lb-ui .lb-dodatek[aria-pressed="true"]{border-color:var(--acc);background:rgba(255,198,41,.1)}
#lb-ui .lb-dodatek[aria-pressed="true"] i{background:var(--acc)}
#lb-ui .lb-dodatek[aria-pressed="true"] i::after{transform:translateX(16px)}
#lb-ui .lb-plate em{position:absolute;top:calc(100% + 5px);left:50%;font:700 9.5px/1 Inter,sans-serif;font-style:normal;letter-spacing:.14em;color:#1a1200;background:var(--acc);
  border-radius:4px;padding:4px 7px;opacity:0;transform:translate(-50%,4px);transition:opacity .15s,transform .15s}
#lb-ui .lb-plate.hov em{opacity:1;transform:translate(-50%,0)}
#lb-ui .lb-plate{position:absolute;left:0;top:0;transform:translate(-50%,-100%);white-space:nowrap;display:flex;flex-direction:column;align-items:center;gap:4px}
#lb-ui .lb-plate>span{font:700 22px/1 Rajdhani,Oswald,sans-serif;letter-spacing:.05em;text-shadow:0 2px 6px rgba(0,0,0,.6)}
#lb-ui .lb-plate small{font:700 9.5px/1 Inter,sans-serif;letter-spacing:.16em;color:#04220f;background:var(--ok);border-radius:4px;padding:3px 7px}
/* READY: tyle samo zieleni nad i pod napisem – ramka liczona od wysokości wielkich liter, niezależnie od czcionki (gdzie przeglądarka to obsługuje) */
@supports (text-box:trim-both cap alphabetic){#lb-ui .lb-plate small{text-box:trim-both cap alphabetic;padding:4px 7px 5px 7.5px}}
#lb-ui.bean-hover{cursor:pointer}
/* miejsca obok postaci (plus dodaje bota, klik w bota go usuwa): niewidoczny przycisk leży na kręgu z plusem narysowanym w scenie, napis pokazuje się po najechaniu (ten sam styl co podpowiedź o skinie) */
#lb-ui .lb-add{position:absolute;left:0;top:0;padding:0;background:none;border:0;border-radius:14px;pointer-events:auto;cursor:pointer}
#lb-ui .lb-add span{position:absolute;left:50%;bottom:calc(100% + 6px);font:700 9.5px/1 Inter,sans-serif;letter-spacing:.14em;color:#1a1200;background:var(--acc);white-space:nowrap;
  border-radius:4px;padding:4px 7px;opacity:0;transform:translate(-50%,4px);transition:opacity .15s,transform .15s;pointer-events:none}
#lb-ui .lb-add:hover span,#lb-ui .lb-add:focus-visible span{opacity:1;transform:translate(-50%,0)}
#lb-ui .lb-add:not(.zajete) span+span,#lb-ui .lb-add.zajete span:first-child{display:none}
/* nad plusem nie ma napisu po najechaniu (usunięty na prośbę z 2026-12-27); tekst zostaje w przycisku jako nazwa dla czytników ekranu. Napis nad botem zostaje */
#lb-ui .lb-add:not(.zajete) span{opacity:0!important}
#lb-ui .lb-add:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
/* ---- panel gry (prawy dół) ---- */
#lb-ui .lb-dock{position:absolute;right:max(24px,env(safe-area-inset-right));bottom:max(24px,env(safe-area-inset-bottom));
  display:flex;flex-direction:column;gap:10px;width:min(360px,calc(100vw - 32px))}
#lb-ui .lb-card{pointer-events:auto;background:var(--bg);border:1px solid var(--line2);border-radius:16px;padding:12px;
  backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 18px 50px rgba(0,0,0,.35)}
#lb-ui .lb-mode{width:100%;display:flex;align-items:center;gap:12px;padding:6px;border:1px solid transparent;border-radius:11px;background:rgba(255,255,255,.04);
  cursor:pointer;text-align:left;transition:background .15s,border-color .15s}
#lb-ui .lb-mode:hover{background:rgba(255,255,255,.08);border-color:rgba(255,198,41,.4)}
#lb-ui .lb-mode:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
#lb-ui .lb-thumb{width:76px;height:48px;flex:none;border-radius:8px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.25)}
#lb-ui .lb-thumb svg{display:block;width:100%;height:100%}
#lb-ui .lb-mtxt{min-width:0}
#lb-ui .lb-mtxt small{display:block;font:700 10px/1 Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin-bottom:4px}
#lb-ui .lb-mtxt span{display:block;font:700 22px/1 Rajdhani,Oswald,sans-serif;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#lb-ui .lb-mtxt em{display:block;font:500 11.5px/1.25 Inter,sans-serif;font-style:normal;color:var(--mut);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#lb-ui .lb-chev{margin-left:auto;font:700 11px/1 Inter,sans-serif;font-style:normal;letter-spacing:.06em;color:var(--acc);white-space:nowrap;padding-right:6px}
#lb-ui .lb-stakewrap{margin-top:12px}
#lb-ui .lb-lbl{display:flex;justify-content:space-between;align-items:center;font:700 10px/1 Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin:0 2px 8px}
#lb-ui .lb-usdt{display:inline-flex;align-items:center;gap:5px;color:#5fe0b8}
#lb-ui .lb-usdt::before{content:"";width:7px;height:7px;border-radius:50%;background:#2fd3a0;box-shadow:0 0 8px #2fd3a0}
/* stawka: kafelki z kwotą w $ i jej równowartością w SOL, kupon z prowizją i mnożnikiem wygranej */
#lb-ui .lb-solq{font:600 10.5px/1 Inter,sans-serif;letter-spacing:.02em;text-transform:none;color:var(--mut);font-variant-numeric:tabular-nums}
#lb-ui .lb-solq b{color:#d9def0;font-weight:700}
#lb-ui .lb-stake{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}
#lb-ui .lb-stake button{position:relative;height:56px;border-radius:12px;border:1px solid rgba(255,255,255,.1);overflow:hidden;cursor:pointer;color:#eef1f7;
  background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.02));box-shadow:inset 0 1px 0 rgba(255,255,255,.06);
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;transition:background .15s,border-color .15s,transform .15s,box-shadow .15s}
#lb-ui .lb-stake button:hover{border-color:rgba(255,255,255,.24);transform:translateY(-1px);background:linear-gradient(180deg,rgba(255,255,255,.11),rgba(255,255,255,.04))}
#lb-ui .lb-stake button:active{transform:translateY(0)}
#lb-ui .lb-stake button b{font:700 25px/1 Rajdhani,Oswald,sans-serif;letter-spacing:.01em;font-variant-numeric:tabular-nums}
#lb-ui .lb-stake button b i{font-style:normal;font-size:.6em;vertical-align:.42em;margin-right:1px;opacity:.75}
#lb-ui .lb-stake button small{font:600 9.5px/1 Inter,sans-serif;letter-spacing:.03em;color:var(--mut);font-variant-numeric:tabular-nums;white-space:nowrap}
#lb-ui .lb-stake button[data-stake=custom] b{font-size:15px;text-transform:uppercase;letter-spacing:.06em}
#lb-ui .lb-stake button.on{border-color:rgba(255,198,41,.95);background:linear-gradient(180deg,rgba(255,198,41,.26),rgba(255,198,41,.07));
  box-shadow:inset 0 0 0 1px rgba(255,198,41,.9),inset 0 1px 0 rgba(255,240,180,.35),0 8px 22px rgba(255,170,0,.22)}
#lb-ui .lb-stake button.on b{color:#ffe28a;text-shadow:0 0 18px rgba(255,198,41,.35)}
#lb-ui .lb-stake button.on small{color:rgba(255,226,138,.85)}
#lb-ui .lb-stake button.on::after{content:"";position:absolute;top:6px;right:6px;width:6px;height:6px;border-radius:50%;background:var(--acc);box-shadow:0 0 8px var(--acc)}
/* ustawienia trybów „Z botem” i arena treningowa (w miejscu stawki) */
#lb-ui .lb-op{display:grid;gap:7px}
#lb-ui .lb-op[hidden]{display:none}
#lb-ui .lb-op .r{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:32px}
#lb-ui .lb-op .r>span{font:600 12px/1.15 Inter,sans-serif;color:#cfd6ea}
#lb-ui .lb-op .s{display:flex;gap:3px;flex:none}
#lb-ui .lb-op button,#lb-ui .lb-op select{height:30px;padding:0 9px;border-radius:8px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.06);color:#eef1f7;font:600 11.5px/1 Inter,sans-serif;cursor:pointer}
#lb-ui .lb-op select{min-width:150px;background:#1a2138}
#lb-ui .lb-op button:hover,#lb-ui .lb-op select:hover{border-color:rgba(255,255,255,.28)}
#lb-ui .lb-op button[aria-pressed=true]{background:var(--acc);border-color:var(--acc);color:#1d1300}
#lb-ui .lb-op button:focus-visible,#lb-ui .lb-op select:focus-visible,#lb-ui .lb-op input:focus-visible{outline:2px solid #fff;outline-offset:2px}
#lb-ui .lb-op .z{display:flex;align-items:center;gap:10px}
#lb-ui .lb-op input{width:130px;accent-color:var(--acc)}
#lb-ui .lb-op output{min-width:20px;text-align:right;font:700 16px/1 Rajdhani,sans-serif;color:#eef1f7}
#lb-ui .lb-op small{font:500 11px/1.3 Inter,sans-serif;color:var(--mut)}
#lb-ui .lb-stakewrap.off .lb-stake button{opacity:.38;filter:grayscale(1);cursor:not-allowed;transform:none;box-shadow:none}
#lb-ui .lb-stakewrap.off .lb-slip{opacity:.55}
#lb-ui .lb-stakewrap.off .lb-slip b{text-shadow:none}
#lb-ui .lb-wv em:empty{display:none}
#lb-ui .lb-slip{margin-top:10px;padding:11px 13px;border-radius:12px;background:rgba(0,0,0,.24);border:1px solid rgba(255,255,255,.06)}
#lb-ui .lb-slip[hidden]{display:none}
#lb-ui .lb-slip .lb-win{margin:0}
#lb-ui .lb-slip .lb-fee+.lb-win{margin-top:9px;padding-top:9px;border-top:1px dashed rgba(255,255,255,.1)}
#lb-ui .lb-wv{display:inline-flex;align-items:center;gap:8px}
#lb-ui .lb-wv em{font:700 10px/1 Inter,sans-serif;font-style:normal;letter-spacing:.04em;padding:4px 7px;border-radius:999px;color:#7ff0b4;background:rgba(47,210,122,.13);border:1px solid rgba(47,210,122,.3)}
#lb-ui .lb-slip .lb-win:not(.lb-fee) span{color:#e6eaf4;font-weight:600}
#lb-ui .lb-slip .lb-win:not(.lb-fee) b{font-size:23px;text-shadow:0 0 18px rgba(47,210,122,.35)}
#lb-ui .lb-custom{display:flex;align-items:center;margin-top:8px;border:1px solid var(--line2);border-radius:10px;background:rgba(0,0,0,.25);transition:border-color .12s}
#lb-ui .lb-custom:focus-within{border-color:var(--acc)}
#lb-ui .lb-custom input{flex:1;min-width:0;height:42px;border:0;background:none;outline:none;padding:0 12px;color:#fff;font:700 18px/1 Rajdhani,Oswald,sans-serif;letter-spacing:.02em;
  -moz-appearance:textfield;-webkit-user-select:text;user-select:text}
#lb-ui .lb-custom input::-webkit-inner-spin-button,#lb-ui .lb-custom input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
#lb-ui .lb-custom input::placeholder{font:500 13px Inter,sans-serif;color:var(--mut)}
#lb-ui .lb-custom span{padding:0 12px;font:700 11px/1 Inter,sans-serif;letter-spacing:.1em;color:var(--mut)}
#lb-ui .lb-win{display:flex;justify-content:space-between;align-items:center;margin:10px 2px 0;font:500 12.5px/1 Inter,sans-serif;color:var(--mut)}
#lb-ui .lb-win b{font:700 17px/1 Rajdhani,Oswald,sans-serif;letter-spacing:.02em;color:var(--ok)}
#lb-ui .lb-fee{margin-top:10px}
#lb-ui .lb-fee+.lb-win{margin-top:7px}
#lb-ui .lb-fee b{font-size:14px;color:var(--mut)}
#lb-ui .lb-free{display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:10px;background:rgba(255,255,255,.04);border:1px dashed var(--line2);
  font:500 13px/1.3 Inter,sans-serif;color:var(--mut)}
#lb-ui .lb-free svg{width:18px;height:18px;flex:none;color:var(--acc)}
#lb-ui .lb-playwrap{pointer-events:auto}
#lb-ui .lb-play{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:82px;overflow:hidden;cursor:pointer;
  border:0;border-radius:16px;color:#1d1300;background:linear-gradient(180deg,#ffe066 0%,#ffc629 48%,#ffa90a 100%);
  box-shadow:0 1px 0 rgba(255,255,255,.7) inset,0 -3px 0 rgba(150,80,0,.35) inset,0 14px 34px rgba(255,160,0,.32),0 4px 12px rgba(0,0,0,.35);
  transition:transform .12s ease,filter .12s ease,box-shadow .12s}
#lb-ui .lb-play:hover{transform:translateY(-2px);filter:brightness(1.05);box-shadow:0 1px 0 rgba(255,255,255,.7) inset,0 -3px 0 rgba(150,80,0,.35) inset,0 18px 44px rgba(255,170,0,.5),0 4px 12px rgba(0,0,0,.35)}
#lb-ui .lb-play:active{transform:translateY(1px);filter:brightness(.97)}
#lb-ui .lb-play:disabled{filter:grayscale(.6) brightness(.8);cursor:progress}
#lb-ui .lb-play .lb-pl{font:400 46px/1 Anton,Oswald,Impact,sans-serif;letter-spacing:.08em;transform:skewX(-6deg);text-shadow:0 1px 0 rgba(255,255,255,.5)}
#lb-ui .lb-play small{font:700 11px/1 Inter,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:rgba(40,24,0,.72);margin-top:5px}
#lb-ui .lb-play::after{content:"";position:absolute;top:-30%;bottom:-30%;width:22%;left:-40%;transform:skewX(-20deg);
  background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.6),rgba(255,255,255,0));animation:lb-shine 4s ease-in-out infinite}
@keyframes lb-shine{0%,70%{left:-40%}100%{left:130%}}
#lb-ui .lb-play:focus-visible{outline:3px solid #fff;outline-offset:3px}
/* ---- okna ---- */
#lb-ui .lb-modal{position:absolute;inset:0;pointer-events:auto;display:grid;place-items:center;padding:16px;background:rgba(3,6,14,.62);
  backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);animation:lb-in .16s ease;z-index:4}
@keyframes lb-in{from{opacity:0}to{opacity:1}}
#lb-ui .lb-dlg{width:min(540px,100%);max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);overflow:auto;padding:20px;background:var(--bg2);
  border:1px solid var(--line2);border-radius:18px;box-shadow:0 30px 90px rgba(0,0,0,.6);animation:lb-pop .18s ease}
#lb-ui .lb-dlg.lb-sm{width:min(420px,100%)}
@keyframes lb-pop{from{transform:translateY(8px) scale(.985)}to{transform:none}}
#lb-ui .lb-dh{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}
#lb-ui .lb-dh h3{margin:0;font:700 24px/1 Rajdhani,Oswald,sans-serif;letter-spacing:.06em;text-transform:uppercase}
#lb-ui .lb-x{width:34px;height:34px;border-radius:10px;border:1px solid var(--line2);background:rgba(255,255,255,.04);cursor:pointer;display:grid;place-items:center;color:var(--mut)}
#lb-ui .lb-x:hover{color:#fff;background:rgba(255,255,255,.1)}
#lb-ui .lb-x svg{width:16px;height:16px}
#lb-ui .lb-tabs{display:flex;gap:4px;padding:4px;margin-bottom:16px;background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:12px}
#lb-ui .lb-tabs button{flex:1;height:36px;border:0;border-radius:9px;background:none;cursor:pointer;font:600 13px/1 Inter,sans-serif;color:var(--mut);transition:background .12s,color .12s}
#lb-ui .lb-tabs button:hover{color:#fff}
#lb-ui .lb-tabs button.on{background:rgba(255,198,41,.14);color:var(--acc);box-shadow:inset 0 0 0 1px rgba(255,198,41,.35)}
#lb-ui .lb-field{display:block;margin-bottom:14px}
#lb-ui .lb-field>span,#lb-ui .lb-row label{display:block;font:600 12px/1 Inter,sans-serif;color:var(--mut);margin-bottom:7px}
#lb-ui .lb-field input:not([type=range]){width:100%;height:46px;border-radius:11px;border:1px solid var(--line2);background:rgba(0,0,0,.28);color:#fff;
  padding:0 14px;font:500 15px Inter,sans-serif;outline:none;transition:border-color .12s,box-shadow .12s;-webkit-user-select:text;user-select:text}
#lb-ui .lb-field input:focus{border-color:var(--acc);box-shadow:0 0 0 3px rgba(255,198,41,.15)}
#lb-ui .lb-field i{display:block;font:500 11.5px/1.3 Inter,sans-serif;font-style:normal;color:var(--mut);margin-top:6px}
#lb-ui .lb-row{display:flex;justify-content:space-between;align-items:baseline}
#lb-ui .lb-row b{font:700 17px/1 Rajdhani,Oswald,sans-serif;color:var(--acc)}
#lb-ui input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:22px;margin:0;background:none;cursor:pointer;--p:50%}
#lb-ui input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:6px;background:linear-gradient(90deg,color-mix(in srgb,var(--c,var(--acc)) 55%,#000) 0,var(--c,var(--acc)) var(--p),rgba(255,255,255,.1) var(--p))}
#lb-ui input[type=range]::-moz-range-track{height:6px;border-radius:6px;background:rgba(255,255,255,.1)}
#lb-ui input[type=range]::-moz-range-progress{height:6px;border-radius:6px;background:var(--c,var(--acc))}
#lb-ui input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;margin-top:-6px;border-radius:50%;background:#fff;border:3px solid var(--c,var(--acc));
  box-shadow:0 0 0 4px color-mix(in srgb,var(--c,var(--acc)) 18%,transparent),0 2px 6px rgba(0,0,0,.5);transition:box-shadow .12s}
#lb-ui input[type=range]::-moz-range-thumb{width:12px;height:12px;border-radius:50%;background:#fff;border:3px solid var(--c,var(--acc))}
#lb-ui input[type=range]:hover::-webkit-slider-thumb,#lb-ui input[type=range]:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 7px color-mix(in srgb,var(--c,var(--acc)) 25%,transparent),0 2px 6px rgba(0,0,0,.5)}
#lb-ui input[type=range]:focus-visible{outline:none}
#lb-ui .lb-vrow{display:grid;grid-template-columns:48px minmax(0,1fr) auto;align-items:center;gap:10px 14px;padding:14px 16px;margin-bottom:10px;border-radius:16px;
  background:linear-gradient(180deg,rgba(255,255,255,.04),rgba(255,255,255,.015));border:1px solid var(--line)}
#lb-ui .lb-vrow:first-child{border-color:color-mix(in srgb,var(--c) 30%,transparent)}
#lb-ui .lb-vic{grid-row:span 2;width:48px;height:48px;border-radius:14px;border:1px solid color-mix(in srgb,var(--c) 35%,transparent);cursor:pointer;display:grid;place-items:center;
  background:color-mix(in srgb,var(--c) 12%,transparent);color:var(--c);box-shadow:0 0 18px color-mix(in srgb,var(--c) 14%,transparent);transition:background .12s}
#lb-ui .lb-vic:hover{background:color-mix(in srgb,var(--c) 22%,transparent)}
#lb-ui .lb-vic svg{width:22px;height:22px;grid-area:1/1}
#lb-ui .lb-vic svg:last-child,#lb-ui .lb-vrow.muted .lb-vic svg:first-child{display:none}
#lb-ui .lb-vrow.muted .lb-vic svg:last-child{display:block}
#lb-ui .lb-vrow.muted .lb-vic{color:var(--mut);background:rgba(255,255,255,.04);border-color:var(--line2);box-shadow:none}
#lb-ui .lb-vtt b{display:block;font:600 14.5px/1.2 Inter,sans-serif}
#lb-ui .lb-vtt small{display:block;font:500 12px/1.3 Inter,sans-serif;color:var(--mut);margin-top:2px}
#lb-ui .lb-vval{font:700 20px/1 Rajdhani,Oswald,sans-serif;color:var(--c);min-width:54px;text-align:right}
#lb-ui .lb-vrow.muted .lb-vval{color:var(--mut)}
#lb-ui .lb-vsl{grid-column:2/4;display:flex;align-items:center;gap:12px}
/* czułość myszy (zakładka Sterowanie) – ten sam wygląd co suwaki głośności */
#lb-ui .lb-srow{display:grid;grid-template-columns:48px minmax(0,1fr) auto;align-items:center;gap:10px 14px;padding:14px 16px;margin-bottom:10px;border-radius:16px;
  background:linear-gradient(180deg,rgba(255,255,255,.04),rgba(255,255,255,.015));border:1px solid var(--line)}
#lb-ui .lb-srow .lb-vic{cursor:default}#lb-ui .lb-srow .lb-vic svg{display:block!important}
#lb-ui .lb-vplay{width:32px;height:32px;flex:none;border-radius:50%;border:1px solid var(--line2);background:rgba(255,255,255,.05);color:#fff;cursor:pointer;display:grid;place-items:center}
#lb-ui .lb-vplay:hover{border-color:var(--c);color:var(--c)}
#lb-ui .lb-vplay svg{width:13px;height:13px;margin-left:2px}
/* logowanie / rejestracja: panel z grafiką gry + formularz (Google, pokaż hasło, siła hasła, zgoda 18+) */
#lb-ui .lb-dlg.lb-authdlg{width:min(880px,100%);padding:0;display:grid;grid-template-columns:minmax(0,.95fr) minmax(0,1.05fr);overflow:hidden;border-radius:22px;
  border:1px solid rgba(255,255,255,.12);box-shadow:0 40px 100px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.06)}
#lb-ui .lb-aart{position:relative;overflow:hidden;padding:30px 28px;display:flex;flex-direction:column;justify-content:space-between;min-height:0;
  background:#5a2a4a}
#lb-ui .lb-abg{position:absolute;inset:0;overflow:hidden;background:#140a10}   /* tło: zmieniające się ujęcia z map gry */
#lb-ui .lb-abg img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transform:scale(1.04);transition:opacity 1.1s ease}
#lb-ui .lb-abg img.on{opacity:1;animation:lb-kb 5.5s linear forwards}
@keyframes lb-kb{to{transform:scale(1.12)}}
@media (prefers-reduced-motion:reduce){#lb-ui .lb-abg img.on{animation:none}}
#lb-ui .lb-ashade{position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(180deg,rgba(14,6,10,.85) 0%,rgba(30,10,12,.25) 24%,rgba(0,0,0,0) 46%,rgba(24,8,10,.3) 64%,rgba(12,5,8,.9) 100%),repeating-linear-gradient(115deg,rgba(255,255,255,.035) 0 2px,transparent 2px 14px)}
#lb-ui .lb-aart::after{content:"";position:absolute;inset:0;background:radial-gradient(120% 80% at 50% 45%,transparent 55%,rgba(10,4,16,.45));pointer-events:none}
#lb-ui .lb-atop,#lb-ui .lb-afeat{position:relative;z-index:1}
#lb-ui .lb-alogo{font:400 40px/1 Anton,Oswald,Impact,sans-serif;letter-spacing:.04em;transform:skewX(-6deg);color:#fff;text-shadow:0 3px 0 rgba(60,0,30,.45),0 10px 30px rgba(0,0,0,.3)}
#lb-ui .lb-alogo b{color:#ffd23a;font-weight:400}
#lb-ui .lb-atop p{margin:8px 0 0;font:700 13.5px/1.3 Inter,sans-serif;letter-spacing:.01em;color:rgba(255,236,220,.92);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}   /* jedna linijka */
#lb-ui .lb-afeat{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
#lb-ui .lb-afeat li{display:flex;align-items:center;gap:10px;padding:7px 12px;border-radius:12px;background:rgba(20,6,24,.38);border:1px solid rgba(255,255,255,.14);
  font:600 13px/1.25 Inter,sans-serif;color:#fff;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
#lb-ui .lb-afeat i{flex:none;width:26px;height:26px;border-radius:8px;display:grid;place-items:center;background:rgba(255,255,255,.14);font-style:normal;font-size:14px}
#lb-ui .lb-aform{position:relative;padding:30px 30px 20px;background:linear-gradient(180deg,#121a2c,#0b111e);overflow:auto;display:flex;flex-direction:column;justify-content:center}   /* wysokość okna = formularz; odstęp na dole jak nad przyciskiem */
#lb-ui .lb-aform>.lb-x{position:absolute;top:16px;right:16px;z-index:2}
#lb-ui .lb-ah{margin:0;font:800 26px/1.15 Inter,sans-serif;letter-spacing:-.01em;color:#fff;padding-right:40px}
#lb-ui .lb-asub{margin:6px 0 18px;font:500 13.5px/1.4 Inter,sans-serif;color:var(--mut)}
#lb-ui .lb-atabs{margin-bottom:16px}
#lb-ui .lb-gbtn{width:100%;height:48px;display:flex;align-items:center;justify-content:center;gap:12px;border-radius:13px;border:1px solid rgba(255,255,255,.16);background:#fff;color:#1f2430;
  font:700 14.5px/1 Inter,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.25);transition:transform .15s,box-shadow .15s,filter .15s}
#lb-ui .lb-gbtn:hover{transform:translateY(-1px);box-shadow:0 10px 24px rgba(0,0,0,.32)}
#lb-ui .lb-gbtn:disabled{filter:grayscale(.4) brightness(.9);cursor:progress}
#lb-ui .lb-tbtn{margin-top:10px;background:transparent;color:#fff;border-style:dashed}
#lb-ui .lb-tbtn[hidden]{display:none}
#lb-ui .lb-gbtn svg{width:20px;height:20px}
#lb-ui .lb-or{display:flex;align-items:center;gap:12px;margin:16px 0;font:600 11px/1 Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mut)}
#lb-ui .lb-or::before,#lb-ui .lb-or::after{content:"";flex:1;height:1px;background:rgba(255,255,255,.1)}
#lb-ui label.lb-af{display:block;margin-bottom:13px}
#lb-ui label.lb-af>span{display:block;margin-bottom:6px;font:600 12px/1 Inter,sans-serif;color:#aeb8cc}
#lb-ui label.lb-af>i{display:block;margin-top:5px;font:500 11.5px/1.3 Inter,sans-serif;font-style:normal;color:#6f7a8f}
#lb-ui .lb-aiw{position:relative}
#lb-ui .lb-aiw>svg{position:absolute;left:14px;top:50%;width:17px;height:17px;transform:translateY(-50%);color:#7d889c;pointer-events:none}
#lb-ui .lb-aiw input{width:100%;height:48px;padding:0 44px 0 42px;border-radius:13px;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.12);color:#fff;
  font:600 15px/1 Inter,sans-serif;outline:none;transition:border-color .15s,box-shadow .15s;-webkit-user-select:text;user-select:text}
#lb-ui .lb-aiw input:focus{border-color:rgba(255,198,41,.65);box-shadow:0 0 0 3px rgba(255,198,41,.13)}
#lb-ui .lb-aiw:focus-within>svg{color:var(--acc)}
#lb-ui .lb-eye{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:36px;height:36px;border:0;border-radius:10px;background:none;color:#7d889c;cursor:pointer;display:grid;place-items:center}
#lb-ui .lb-eye:hover{color:#fff;background:rgba(255,255,255,.06)}
#lb-ui .lb-eye.on{color:var(--acc)}
#lb-ui .lb-eye svg{width:18px;height:18px}
#lb-ui .lb-pwm{display:grid;grid-template-columns:repeat(4,1fr) auto;gap:5px;align-items:center;margin-top:7px}
#lb-ui .lb-pwm b{height:4px;border-radius:2px;background:rgba(255,255,255,.1);transition:background .2s}
#lb-ui .lb-pwm em{min-width:56px;text-align:right;font:600 11px/1 Inter,sans-serif;font-style:normal;color:var(--mut)}
#lb-ui .lb-pwm[data-s="1"] b:nth-child(-n+1){background:#ff6b5e}#lb-ui .lb-pwm[data-s="2"] b:nth-child(-n+2){background:#ffb020}
#lb-ui .lb-pwm[data-s="3"] b:nth-child(-n+3){background:#c6e04a}#lb-ui .lb-pwm[data-s="4"] b{background:#2fd27a}
#lb-ui .lb-terms{display:flex;align-items:flex-start;gap:10px;margin:4px 0 14px;cursor:pointer;font:500 12.5px/1.45 Inter,sans-serif;color:#aeb8cc}
#lb-ui .lb-terms input{position:absolute;opacity:0;pointer-events:none}
#lb-ui .lb-terms>i{flex:none;width:20px;height:20px;margin-top:1px;border-radius:6px;border:1.5px solid rgba(255,255,255,.28);background:rgba(0,0,0,.25);display:grid;place-items:center;transition:background .15s,border-color .15s}
#lb-ui .lb-terms input:checked+i{background:var(--acc);border-color:var(--acc)}
#lb-ui .lb-terms input:checked+i::after{content:"";width:10px;height:5px;border:2.5px solid #1d1300;border-top:0;border-right:0;transform:translateY(-1px) rotate(-45deg)}
#lb-ui .lb-terms input:focus-visible+i{box-shadow:0 0 0 3px rgba(255,198,41,.35)}
#lb-ui .lb-terms a{color:#ffd36a;text-decoration:underline;text-underline-offset:2px;cursor:pointer}
#lb-ui .lb-abtn{width:100%;height:50px;margin-top:7px;border:0;border-radius:13px;cursor:pointer;font:800 15px/1 Inter,sans-serif;letter-spacing:.02em;color:#1d1300;
  background:linear-gradient(180deg,#ffe066,#ffc629 55%,#f5a90a);box-shadow:0 1px 0 rgba(255,255,255,.6) inset,0 10px 26px rgba(255,170,0,.3);transition:transform .15s,filter .15s}
#lb-ui .lb-abtn:hover{transform:translateY(-1px);filter:brightness(1.05)}
#lb-ui .lb-abtn:disabled{filter:grayscale(.5);cursor:progress;transform:none}
#lb-ui .lb-aswap{margin:14px 0 0;text-align:center;font:500 13px/1 Inter,sans-serif;color:var(--mut)}
#lb-ui .lb-aswap button{border:0;background:none;padding:0;color:#ffd36a;font:700 13px/1 Inter,sans-serif;cursor:pointer}
#lb-ui .lb-aswap button:hover{text-decoration:underline}
#lb-ui #lb-auth .lb-err{margin:-2px 0 12px;padding:10px 12px;border-radius:11px;background:rgba(255,107,94,.1);border:1px solid rgba(255,107,94,.35);color:#ffd2cc;font:600 13px/1.35 Inter,sans-serif}
#lb-ui #lb-auth-in{padding-top:30px}
@media (max-width:760px){#lb-ui .lb-dlg.lb-authdlg{grid-template-columns:1fr}#lb-ui .lb-aart{min-height:0;padding:22px 22px 18px}
  #lb-ui .lb-afeat{display:none}#lb-ui .lb-alogo{font-size:32px}#lb-ui .lb-aform{padding:22px 20px}}
/* zakładka Biznes: kontakt biznesowy (adres ustawia admin), regulamin, polityka prywatności */
#lb-ui .lb-bizcard{position:relative;overflow:hidden;padding:26px 24px 22px;border-radius:18px;text-align:center;border:1px solid rgba(255,198,41,.3);
  background:linear-gradient(180deg,rgba(255,198,41,.1),rgba(255,255,255,.02) 55%),#0f1524;box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}
#lb-ui .lb-bizglow{position:absolute;left:50%;top:-120px;width:420px;height:220px;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(255,198,41,.28),transparent);pointer-events:none}
#lb-ui .lb-bizic{position:relative;width:56px;height:56px;margin:0 auto 12px;border-radius:17px;display:grid;place-items:center;background:linear-gradient(150deg,#ffd76a,#f09a1a);color:#2a1c00;
  box-shadow:0 12px 28px rgba(240,154,26,.35),inset 0 -3px 0 rgba(0,0,0,.15)}
#lb-ui .lb-bizic svg{width:26px;height:26px}
#lb-ui .lb-bizcard h4{position:relative;margin:0;font:800 22px/1.2 Inter,sans-serif;letter-spacing:-.01em}
#lb-ui .lb-bizcard p{position:relative;max-width:440px;margin:6px auto 18px;font:500 13.5px/1.45 Inter,sans-serif;color:var(--mut)}
#lb-ui .lb-mailbox{position:relative;display:flex;align-items:center;gap:12px;padding:10px 10px 10px 14px;border-radius:14px;background:rgba(0,0,0,.32);border:1px solid var(--line2);text-align:left;flex-wrap:wrap}
#lb-ui .lb-mailbox>i{flex:none;width:38px;height:38px;border-radius:11px;display:grid;place-items:center;background:rgba(255,198,41,.12);color:var(--acc)}
#lb-ui .lb-mailbox>i svg{width:19px;height:19px}
#lb-ui .lb-mailbox>span{flex:1;min-width:160px}
#lb-ui .lb-mailbox small{display:block;font:600 10.5px/1 Inter,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--mut)}
#lb-ui .lb-mailbox b{display:block;margin-top:5px;font:700 16px/1.2 Inter,sans-serif;color:#fff;word-break:break-all;-webkit-user-select:text;user-select:text}
#lb-ui .lb-mailbox.none b{color:var(--mut);font-weight:600;font-size:14px}
#lb-ui .lb-bizbtn{height:40px;padding:0 14px;border-radius:11px;border:1px solid var(--line2);background:rgba(255,255,255,.06);color:#fff;font:700 13px/1 Inter,sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:7px;text-decoration:none}
#lb-ui .lb-bizbtn:hover{background:rgba(255,255,255,.12)}
#lb-ui .lb-bizbtn.pri{border:0;background:linear-gradient(180deg,#ffd84d,#ffb411);color:#1d1300;box-shadow:0 8px 20px rgba(255,180,17,.25)}
#lb-ui .lb-bizback{height:38px;padding:0 14px;border-radius:11px;border:1px solid var(--line2);background:rgba(255,255,255,.06);color:#fff;font:700 13px/1 Inter,sans-serif;cursor:pointer}
#lb-ui .lb-bizback:hover{background:rgba(255,255,255,.12)}
#lb-ui .lb-docsh{margin-top:20px!important}
#lb-ui .lb-docs{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#lb-ui .lb-docbtn{display:flex;align-items:center;gap:13px;padding:16px;border-radius:15px;border:1px solid var(--line2);background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.02));color:#fff;text-align:left;cursor:pointer;
  transition:background .15s,border-color .15s,transform .15s}
#lb-ui .lb-docbtn:hover{transform:translateY(-2px);background:linear-gradient(180deg,rgba(255,255,255,.1),rgba(255,255,255,.03))}
#lb-ui .lb-docbtn.t:hover{border-color:rgba(255,198,41,.5)}#lb-ui .lb-docbtn.p:hover{border-color:rgba(153,69,255,.6)}
#lb-ui .lb-docbtn>i{flex:none;width:42px;height:42px;border-radius:12px;display:grid;place-items:center}
#lb-ui .lb-docbtn.t>i{background:rgba(255,198,41,.13);color:var(--acc)}#lb-ui .lb-docbtn.p>i{background:rgba(153,69,255,.16);color:#c3a4ff}
#lb-ui .lb-docbtn>i svg{width:20px;height:20px}
#lb-ui .lb-docbtn b{display:block;font:700 14.5px/1.2 Inter,sans-serif}
#lb-ui .lb-docbtn small{display:block;margin-top:4px;font:500 12px/1.35 Inter,sans-serif;color:var(--mut)}
#lb-ui .lb-docbtn em{margin-left:auto;font-style:normal;color:var(--mut);font-size:20px}
#lb-ui .lb-doc{max-height:min(56vh,520px);overflow:auto;margin-top:10px;padding:4px 18px 18px;border-radius:14px;background:rgba(0,0,0,.2);border:1px solid var(--line);
  font:500 13.5px/1.6 Inter,sans-serif;color:#cfd6e4;-webkit-user-select:text;user-select:text}
#lb-ui .lb-doc h4{margin:16px 0 2px;font:800 20px/1.2 Inter,sans-serif;color:#fff}
#lb-ui .lb-doc .lg-upd{margin:0 0 6px;font-size:12px;color:var(--mut)}
#lb-ui .lb-doc h5{margin:18px 0 6px;font:700 14px/1.3 Inter,sans-serif;color:#fff}
#lb-ui .lb-doc p{margin:0 0 8px}#lb-ui .lb-doc ul{margin:0 0 8px;padding-left:20px}#lb-ui .lb-doc li{margin:3px 0}
#lb-ui .lb-doc a{color:#ffd36a}#lb-ui .lb-doc b{color:#fff}
#lb-ui .lb-doc .lg-todo{padding:1px 6px;border-radius:5px;background:rgba(255,198,41,.15);color:#ffd36a;font-weight:700;font-size:12px}
@media (max-width:640px){#lb-ui .lb-docs{grid-template-columns:1fr}}
#lb-ui .lb-sec{margin:0 0 10px;font:700 11px/1 Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mut)}
#lb-ui .lb-sec:not(:first-child){margin-top:18px}
#lb-ui .lb-sec+.lb-note{margin:-2px 0 10px}
#lb-ui .lb-fovcard{display:flex;align-items:center;gap:18px;padding:12px 16px;border-radius:16px;background:linear-gradient(180deg,rgba(255,255,255,.04),rgba(255,255,255,.015));border:1px solid var(--line)}
#lb-ui .lb-fovsvg{width:120px;height:64px;flex:none}
#lb-ui .lb-fovmain{flex:1;min-width:0}
#lb-ui .lb-fovmain small{display:block;font:500 12px/1.3 Inter,sans-serif;color:var(--mut);margin:3px 0 6px}
#lb-ui .lb-flag{width:30px;height:20px;flex:none;display:block;border-radius:4px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.2),0 2px 6px rgba(0,0,0,.45)}
#lb-ui .lb-flag svg{display:block;width:100%;height:100%}
#lb-ui .lb-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:46px;border-radius:11px;border:1px solid var(--line2);
  background:rgba(255,255,255,.05);cursor:pointer;font:700 14px/1 Inter,sans-serif;letter-spacing:.02em;transition:filter .12s,background .12s,transform .12s}
#lb-ui .lb-btn:hover{background:rgba(255,255,255,.1)}
#lb-ui .lb-btn.pri{border:0;color:#1d1300;background:linear-gradient(180deg,#ffd84d,#ffb411);box-shadow:0 8px 22px rgba(255,170,0,.25)}
#lb-ui .lb-btn.pri:hover{filter:brightness(1.06)}
#lb-ui .lb-btn.pri:active{transform:translateY(1px)}
#lb-ui .lb-btn:disabled{opacity:.6;cursor:progress}
#lb-ui .lb-btn.sm{width:auto;height:36px;padding:0 14px;font-size:13px}
#lb-ui .lb-err{margin:0 0 12px;padding:9px 12px;border-radius:9px;background:rgba(255,93,93,.1);border:1px solid rgba(255,93,93,.3);color:#ff9c9c;font:500 13px/1.3 Inter,sans-serif}
#lb-ui .lb-note{margin:14px 0 0;font:500 12px/1.45 Inter,sans-serif;color:var(--mut)}
#lb-ui .lb-note:first-child{margin-top:0;margin-bottom:12px}
#lb-ui .lb-langs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#lb-ui .lb-seg{display:flex;align-items:center;gap:12px;height:54px;padding:0 14px;border-radius:12px;border:1px solid var(--line2);background:rgba(255,255,255,.04);cursor:pointer;text-align:left}
#lb-ui .lb-seg:hover{background:rgba(255,255,255,.08)}
#lb-ui .lb-seg b{width:34px;height:26px;border-radius:6px;display:grid;place-items:center;background:rgba(255,255,255,.08);font:700 13px/1 Rajdhani,Oswald,sans-serif;letter-spacing:.06em}
#lb-ui .lb-seg span{flex:1;font:600 14px Inter,sans-serif}
#lb-ui .lb-seg.on{border-color:var(--acc);background:rgba(255,198,41,.1)}
#lb-ui .lb-seg.on b{background:var(--acc);color:#1d1300}
#lb-ui .c-move{--c:#ffc629}
#lb-ui .c-fight{--c:#ff6b57}
#lb-ui .c-sys{--c:#9d8cff}
#lb-ui .lb-dlg.lb-wide{width:min(740px,100%)}
#lb-ui .lb-binds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
#lb-ui .lb-bind{display:flex;align-items:center;gap:9px;height:42px;padding:0 6px 0 11px;border-radius:10px;border:1px solid var(--line);
  background:rgba(255,255,255,.03);cursor:pointer;text-align:left;font:500 13px/1.1 Inter,sans-serif;transition:border-color .12s,background .12s}
#lb-ui .lb-bind i{width:7px;height:7px;flex:none;border-radius:2px;background:var(--c);box-shadow:0 0 7px var(--c)}
#lb-ui .lb-bind span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#lb-ui .lb-bind:hover,#lb-ui .lb-bind.hl{border-color:color-mix(in srgb,var(--c) 55%,transparent);background:color-mix(in srgb,var(--c) 8%,transparent)}
#lb-ui .lb-bind kbd{min-width:56px;max-width:60%;overflow:hidden;text-overflow:ellipsis;height:30px;padding:0 8px;border-radius:7px;display:grid;place-items:center;background:rgba(255,255,255,.08);
  border:1px solid var(--line2);border-bottom-width:2px;font:700 14px/1 Rajdhani,Oswald,sans-serif;letter-spacing:.04em;white-space:nowrap}
#lb-ui .lb-bind.wait{border-color:var(--acc);background:rgba(255,198,41,.08)}
#lb-ui .lb-bind.wait kbd{color:var(--acc);font:600 11px Inter,sans-serif;animation:lb-blink 1s ease-in-out infinite}
/* klawiatura */
#lb-ui .lb-deck{position:relative;display:flex;gap:16px;align-items:center;margin-top:14px;padding:14px 16px 16px;border-radius:18px;
  background:radial-gradient(120% 90% at 50% 0%,rgba(255,255,255,.05),rgba(255,255,255,0) 60%),linear-gradient(180deg,#131927,#0a0e17);
  border:1px solid var(--line2);box-shadow:inset 0 1px 0 rgba(255,255,255,.06),inset 0 -12px 24px rgba(0,0,0,.35),0 14px 34px rgba(0,0,0,.4)}
#lb-ui .lb-deck::after{content:"";position:absolute;left:8%;right:8%;bottom:-1px;height:2px;border-radius:2px;
  background:linear-gradient(90deg,transparent,#ffc629 25%,#ff6b57 50%,#9d8cff 75%,transparent);box-shadow:0 0 14px rgba(255,160,80,.45);opacity:.85}
#lb-ui .lb-kb{flex:1;min-width:0;container-type:inline-size;padding:5px;border-radius:12px;background:#080b12;box-shadow:inset 0 2px 6px rgba(0,0,0,.7),0 1px 0 rgba(255,255,255,.05)}
#lb-ui .lb-kbrow{display:grid;grid-template-columns:repeat(60,1fr)}
#lb-ui .lb-key{position:relative;margin:2px;height:calc(6.667cqw - 4px);min-width:0;padding:0;border:0;border-radius:min(7px,1.3cqw);cursor:default;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.5cqw;overflow:hidden;
  background:linear-gradient(180deg,#252c3b 0%,#1b202c 100%);color:#5f6a80;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.07),inset 0 -2px 0 rgba(0,0,0,.35),0 2px 0 #05070c,0 3px 5px rgba(0,0,0,.4);
  transition:transform .07s ease,box-shadow .07s ease,filter .15s,background .15s}
#lb-ui .lb-key b{font:700 max(9px,2.15cqw)/1 Rajdhani,Oswald,sans-serif;letter-spacing:.03em}
#lb-ui .lb-key small{font:700 max(7px,1.25cqw)/1 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;opacity:.9;white-space:nowrap}
#lb-ui .lb-key small:empty{display:none}
@container (max-width:520px){#lb-ui .lb-key small{display:none}#lb-ui .lb-key.use:has(small:not(:empty))::after{display:block}}
#lb-ui .lb-key.use{color:#fff;background:linear-gradient(180deg,color-mix(in srgb,var(--c) 38%,#252c3b) 0%,color-mix(in srgb,var(--c) 16%,#1b202c) 100%);
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 75%,transparent),inset 0 1px 0 rgba(255,255,255,.22),inset 0 -2px 0 rgba(0,0,0,.3),0 2px 0 #05070c,0 0 16px color-mix(in srgb,var(--c) 38%,transparent)}
#lb-ui .lb-key.use b{text-shadow:0 0 10px color-mix(in srgb,var(--c) 80%,transparent)}
#lb-ui .lb-key.use::after{content:"";position:absolute;left:50%;bottom:9%;width:20%;height:2px;margin-left:-10%;border-radius:2px;background:var(--c);box-shadow:0 0 6px var(--c)}
#lb-ui .lb-key.use:has(small:not(:empty))::after{display:none}
#lb-ui .lb-key.alt{filter:saturate(.55) brightness(.85)}
#lb-ui .lb-key.hl{filter:brightness(1.3);transform:translateY(-2px);z-index:1;box-shadow:inset 0 0 0 2px #fff,0 4px 0 #05070c,0 0 22px color-mix(in srgb,var(--c,#fff) 60%,transparent)}
#lb-ui .lb-key.down{transform:translateY(2px);filter:brightness(1.45);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c,#8e9ab0) 85%,transparent),0 0 0 #05070c,0 0 18px color-mix(in srgb,var(--c,#8e9ab0) 55%,transparent)}
#lb-ui .lb-kb.pick .lb-key{cursor:pointer}
#lb-ui .lb-kb.pick .lb-key:hover{box-shadow:inset 0 0 0 2px var(--acc),0 2px 0 #05070c,0 0 14px rgba(255,198,41,.45)}
#lb-ui .lb-kb:not(.pick) .lb-key.use:not(.alt){cursor:pointer}
#lb-ui .lb-kbtip{position:absolute;z-index:5;transform:translate(-50%,-100%);display:flex;align-items:center;gap:8px;padding:6px 10px 6px 6px;border-radius:9px;
  background:#06080e;border:1px solid color-mix(in srgb,var(--c,#8e9ab0) 55%,transparent);box-shadow:0 10px 24px rgba(0,0,0,.55);
  font:600 12px/1 Inter,sans-serif;white-space:nowrap;pointer-events:none}
#lb-ui .lb-kbtip kbd{min-width:26px;height:22px;padding:0 6px;border-radius:5px;display:grid;place-items:center;background:color-mix(in srgb,var(--c,#8e9ab0) 25%,#1b202c);
  color:#fff;font:700 13px/1 Rajdhani,Oswald,sans-serif}
#lb-ui .lb-mouse{width:104px;flex:none;display:flex;flex-direction:column;align-items:center;gap:10px}
#lb-ui .lb-msvg{width:54px;height:84px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.5))}
#lb-ui .lb-msvg .mb{fill:rgba(255,107,87,.26);stroke:#ff6b57;stroke-width:1;filter:drop-shadow(0 0 4px rgba(255,107,87,.6))}
#lb-ui .lb-msvg .mw{fill:#ff6b57;filter:drop-shadow(0 0 4px rgba(255,107,87,.8))}
#lb-ui .lb-mleg{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px;width:100%}
#lb-ui .lb-mleg li{display:flex;align-items:center;gap:6px;font:500 11px/1.15 Inter,sans-serif;color:#c8cfdd}
#lb-ui .lb-mleg b{flex:none;min-width:34px;padding:3px 4px;border-radius:5px;text-align:center;background:rgba(255,107,87,.16);color:#ff9a88;font:700 10px/1 Inter,sans-serif;letter-spacing:.04em}
#lb-ui .lb-kbfoot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px}
#lb-ui .lb-legend{display:flex;flex-wrap:wrap;gap:14px;font:600 11.5px/1 Inter,sans-serif;color:var(--mut)}
#lb-ui .lb-legend span{display:inline-flex;align-items:center;gap:7px}
#lb-ui .lb-legend span::before{content:"";width:9px;height:9px;border-radius:3px;background:var(--c);box-shadow:0 0 8px var(--c)}
@keyframes lb-blink{50%{opacity:.4}}
#lb-ui .lb-me{display:flex;align-items:center;gap:14px;padding:14px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid var(--line);margin-bottom:14px}
#lb-ui .lb-me small{display:block;font:600 11px/1 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
#lb-ui .lb-me b{display:block;font:700 24px/1.1 Rajdhani,Oswald,sans-serif;letter-spacing:.03em;margin:3px 0}
#lb-ui .lb-me em{display:block;font:500 12px Inter,sans-serif;font-style:normal;color:var(--mut)}
#lb-ui .lb-balcard{position:relative;overflow:hidden;padding:18px;border-radius:16px;margin-bottom:12px;
  background:radial-gradient(120% 140% at 100% 0%,rgba(153,69,255,.35),rgba(153,69,255,0) 55%),radial-gradient(120% 140% at 0% 100%,rgba(20,241,149,.22),rgba(20,241,149,0) 55%),#121a2b;
  border:1px solid var(--line2)}
#lb-ui .lb-balcard small{font:600 11px/1 Inter,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--mut)}
#lb-ui .lb-big{display:flex;align-items:baseline;gap:8px;margin:6px 0 10px}
#lb-ui .lb-big b{font:700 42px/1 Rajdhani,Oswald,sans-serif;letter-spacing:.01em}
#lb-ui .lb-big span{font:700 14px/1 Inter,sans-serif;letter-spacing:.08em;color:#5fe0b8}
#lb-ui .lb-net{display:flex;align-items:center;gap:8px;font:500 12px/1 Inter,sans-serif;color:#c5cde0}
#lb-ui .lb-net svg{width:16px;height:13px}
#lb-ui .lb-phantom{position:absolute;top:14px;right:14px;display:flex;align-items:center;gap:7px;height:32px;padding:0 11px;border-radius:9px;cursor:pointer;
  border:1px solid rgba(171,159,242,.45);background:rgba(171,159,242,.12);font:600 12px/1 Inter,sans-serif;color:#d9d3ff}
#lb-ui .lb-phantom:hover{background:rgba(171,159,242,.22)}
#lb-ui .lb-phantom svg{width:15px;height:15px}
#lb-ui .lb-phantom code{font:600 12px ui-monospace,Menlo,monospace;color:#fff}
#lb-ui .lb-phantom.on [data-i18n]{display:none}
#lb-ui .lb-phantom:not(.on) code{display:none}
#lb-ui .lb-test{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:11px;margin-bottom:14px;background:rgba(255,176,32,.1);border:1px solid rgba(255,176,32,.35);
  font:500 12px/1.4 Inter,sans-serif;color:#ffd38a}
#lb-ui .lb-test svg{width:16px;height:16px;flex:none;margin-top:1px}
#lb-ui .lb-quick{display:flex;gap:6px;margin-bottom:12px}
#lb-ui .lb-quick button{flex:1;height:36px;border-radius:9px;border:1px solid var(--line2);background:rgba(255,255,255,.04);cursor:pointer;font:700 15px/1 Rajdhani,Oswald,sans-serif;letter-spacing:.02em}
#lb-ui .lb-quick button:hover{border-color:rgba(255,198,41,.5);background:rgba(255,198,41,.08)}
#lb-ui .lb-hist{list-style:none;margin:0;padding:0;max-height:300px;overflow:auto}
#lb-ui .lb-hist li{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:11px 2px;border-bottom:1px solid var(--line)}
#lb-ui .lb-hist li:last-child{border-bottom:0}
#lb-ui .lb-hist li b{display:block;font:600 13.5px/1.2 Inter,sans-serif}
#lb-ui .lb-hist li small{display:block;font:500 11.5px/1.2 Inter,sans-serif;color:var(--mut);margin-top:2px}
#lb-ui .lb-hist li>span{font:700 16px/1 Rajdhani,Oswald,sans-serif;white-space:nowrap}
#lb-ui .lb-hist .pos{color:var(--ok)}
#lb-ui .lb-hist .neg{color:#ff8a8a}
#lb-ui .lb-hist .empty{justify-content:center;color:var(--mut);padding:26px 0;font:500 13px Inter,sans-serif}
/* ---- losowanie mapy ---- */
#lb-ui .lb-draw{position:absolute;inset:0;pointer-events:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:16px;z-index:6;
  background:radial-gradient(80% 70% at 50% 50%,rgba(8,12,26,.78),rgba(2,4,10,.94));backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);animation:lb-in .25s ease}
#lb-ui .lb-dsub{font:700 12px/1 Inter,sans-serif;letter-spacing:.42em;text-transform:uppercase;color:var(--mut);padding-left:.42em}
#lb-ui .lb-dtitle{margin:-12px 0 0;font:400 clamp(34px,5vw,54px)/1 Anton,Oswald,Impact,sans-serif;letter-spacing:.06em;transform:skewX(-6deg)}
#lb-ui .lb-dtitle b{color:var(--acc);font-weight:400}
#lb-ui .lb-reelwin{position:relative;width:min(1240px,100%);height:360px;overflow:hidden;
  -webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)}
#lb-ui .lb-reelwin::before{content:"";position:absolute;left:50%;top:0;bottom:0;width:3px;margin-left:-1.5px;background:var(--acc);z-index:2;box-shadow:0 0 14px var(--acc),0 0 30px rgba(255,198,41,.6)}
#lb-ui .lb-reelwin::after{content:"";position:absolute;left:50%;top:0;margin-left:-11px;border:11px solid transparent;border-top-color:var(--acc);z-index:2;filter:drop-shadow(0 0 6px var(--acc))}
#lb-ui .lb-reel{display:flex;gap:16px;padding:60px 0;will-change:transform}
#lb-ui .lb-mcard{position:relative;flex:none;width:384px;height:240px;border-radius:16px;overflow:hidden;background:#1a2030;
  box-shadow:0 0 0 1px rgba(255,255,255,.2),0 16px 34px rgba(0,0,0,.5);transition:transform .3s ease,box-shadow .3s ease,opacity .3s ease,filter .3s ease}
#lb-ui .lb-mcard svg,#lb-ui .lb-mcard img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover}
#lb-ui .lb-mcard::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 50%,rgba(4,7,14,.82) 100%);pointer-events:none}
#lb-ui .lb-mcard span{position:absolute;left:16px;bottom:13px;z-index:1;display:flex;align-items:center;gap:10px;font:700 30px/1 Rajdhani,Oswald,sans-serif;letter-spacing:.08em;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.6)}
#lb-ui .lb-mcard span i{font:700 10px/1 Inter,sans-serif;font-style:normal;letter-spacing:.12em;color:#1d1300;background:var(--acc);padding:4px 6px;border-radius:5px;text-shadow:none}
#lb-ui .lb-draw.done .lb-mcard{opacity:.25;filter:grayscale(.75)}
#lb-ui .lb-draw.done .lb-mcard.win{opacity:1;filter:none;transform:scale(1.06);box-shadow:0 0 0 3px var(--acc),0 0 60px rgba(255,198,41,.5),0 18px 40px rgba(0,0,0,.55)}
#lb-ui .lb-draw.done .lb-mcard.win span{color:var(--acc)}
#lb-ui .lb-dres{min-height:44px;font:400 clamp(28px,4vw,40px)/1 Anton,Oswald,Impact,sans-serif;letter-spacing:.06em;color:var(--acc);text-shadow:0 0 28px rgba(255,198,41,.45);
  opacity:0;transform:translateY(8px) scale(.96);transition:opacity .3s,transform .3s}
#lb-ui .lb-draw.done .lb-dres{opacity:1;transform:none}
#lb-ui .lb-dstake{font:600 13px/1 Inter,sans-serif;color:var(--mut)}
#lb-ui .lb-dstake b{color:#fff;font:700 16px Rajdhani,Oswald,sans-serif;letter-spacing:.03em}
/* ---- powiadomienia ---- */
#lb-ui .lb-toast{position:absolute;left:50%;top:calc(max(14px,env(safe-area-inset-top)) + 58px);transform:translate(-50%,-8px);max-width:calc(100vw - 32px);
  padding:11px 16px 11px 14px;border-radius:11px;background:var(--bg2);border:1px solid var(--line2);border-left:3px solid var(--acc);box-shadow:0 16px 40px rgba(0,0,0,.45);
  font:600 13.5px/1.3 Inter,sans-serif;opacity:0;visibility:hidden;transition:opacity .2s,transform .2s,visibility 0s .2s;z-index:8}
#lb-ui .lb-toast.show{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .2s,transform .2s}
#lb-ui .lb-toast.ok{border-left-color:var(--ok)}
#lb-ui .lb-toast.err{border-left-color:var(--err)}
/* ---- wybór trybu ---- */
#lb-ui .lb-picker{position:absolute;inset:0;pointer-events:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;
  padding:24px 16px;background:rgba(3,6,14,.74);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);animation:lb-in .18s ease;z-index:4}
#lb-ui .lb-picker h2{margin:0;font:700 clamp(28px,3.4vw,40px)/1 Rajdhani,Oswald,sans-serif;letter-spacing:.12em;text-transform:uppercase}
#lb-ui .lb-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,280px));gap:18px;width:100%;justify-content:center}
#lb-ui .lb-tile{position:relative;display:block;aspect-ratio:16/10;padding:0;text-align:left;cursor:pointer;overflow:hidden;
  border:0;border-radius:14px;background:#0c1630;box-shadow:0 0 0 1px rgba(255,255,255,.18),0 12px 28px rgba(0,0,0,.45);
  transition:transform .14s ease,box-shadow .14s ease}
#lb-ui .lb-tile svg.art{position:absolute;inset:0;width:100%;height:100%;display:block;transition:transform .35s ease}
#lb-ui .lb-tile:hover{transform:translateY(-4px);box-shadow:0 0 0 1px rgba(255,255,255,.6),0 18px 34px rgba(0,0,0,.5)}
#lb-ui .lb-tile:hover svg.art{transform:scale(1.04)}
#lb-ui .lb-tile.sel{transform:translateY(-4px);box-shadow:0 0 0 3px var(--acc),0 0 40px rgba(255,198,41,.3),0 18px 34px rgba(0,0,0,.55)}
#lb-ui .lb-tile:focus-visible{outline:2px solid #fff;outline-offset:5px}
#lb-ui .lb-tile .tag{position:absolute;top:10px;left:10px;font:700 10px/1 Inter,sans-serif;font-style:normal;letter-spacing:.12em;color:#1d1300;background:var(--acc);
  padding:5px 8px;border-radius:5px}
#lb-ui .lb-tile .check{position:absolute;top:10px;right:10px;width:26px;height:26px;border-radius:50%;background:var(--acc);color:#1d1300;font-style:normal;
  display:none;place-items:center;font:800 14px/1 Inter,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.4)}
#lb-ui .lb-tile.sel .check{display:grid}
#lb-ui .lb-tile.soon{cursor:default}
#lb-ui .lb-tile.soon:hover{transform:none;box-shadow:0 0 0 1px rgba(255,255,255,.18),0 12px 28px rgba(0,0,0,.45)}
#lb-ui .lb-tile.soon:hover svg.art{transform:none}
#lb-ui .lb-tile.soon svg.art{filter:grayscale(.85) brightness(.55)}
#lb-ui .lb-tile.soon .tag{top:auto;left:0;right:0;bottom:0;padding:9px 0;text-align:center;border-radius:0;font-size:13px;background:#ffc629}
#lb-ui .lb-picker .lb-btn{width:auto;min-width:180px;padding:0 28px}
/* panel trybu, stawki i GRAJ – skala na komputerze (cały element w tej samej proporcji) */
@media (min-width:641px) and (min-height:640px){#lb-ui .lb-dock{zoom:1.012}}
@media (min-width:1500px) and (min-height:860px){#lb-ui .lb-dock{zoom:1.1}}
@media (max-width:1000px){#lb-ui .lb-tiles{grid-template-columns:repeat(2,minmax(0,280px))}#lb-ui .lb-picker{justify-content:flex-start;overflow-y:auto}}
@media (max-width:640px){
  #lb-ui .lb-dock{left:12px;right:12px;width:auto;bottom:max(12px,env(safe-area-inset-bottom))}
  #lb-ui .lb-card{padding:10px}
  #lb-ui .lb-play{height:66px}
  #lb-ui .lb-play .lb-pl{font-size:36px}
  #lb-ui .lb-aname,#lb-ui .lb-beta{display:none}
  #lb-ui .lb-achip{padding:0 6px}
  #lb-ui .lb-wchip{padding-right:12px}
  #lb-ui .lb-wbal small{display:none}
  #lb-ui .lb-top{gap:6px}
  #lb-ui .lb-logo{font-size:clamp(15px,4.2vw,27px)}
  #lb-ui .lb-plate>span{font-size:18px}
  #lb-ui .lb-tiles{grid-template-columns:minmax(0,1fr);max-width:340px;padding:0 6px}
  #lb-ui .lb-picker{justify-content:flex-start;overflow-y:auto;padding-top:max(20px,env(safe-area-inset-top))}
  #lb-ui .lb-tile.sel,#lb-ui .lb-tile:hover{transform:none}
  #lb-ui .lb-langs{grid-template-columns:1fr}
  #lb-ui .lb-binds{grid-template-columns:repeat(2,minmax(0,1fr))}
  #lb-ui .lb-deck{flex-direction:column;padding:10px}
  #lb-ui .lb-kb{width:100%}
  #lb-ui .lb-mouse{width:auto;flex-direction:row;gap:14px}
  #lb-ui .lb-msvg{width:40px;height:62px}
  #lb-ui .lb-kbfoot{flex-direction:column;align-items:stretch}
  #lb-ui .lb-dlg{padding:16px}
  #lb-ui .lb-reelwin{height:260px}
  #lb-ui .lb-reel{padding:50px 0}
  #lb-ui .lb-mcard{width:256px;height:160px;border-radius:12px}
  #lb-ui .lb-mcard span{font-size:22px;left:12px;bottom:10px}
  #lb-ui .lb-phantom{position:static;margin-top:12px}
}
@media (max-width:520px){#lb-ui .lb-binds{grid-template-columns:minmax(0,1fr)}}

#lb-ui .lb-chip.lb-xchip{width:44px;padding:0;justify-content:center;color:#fff;text-decoration:none}
#lb-ui .lb-chip.lb-xchip[hidden]{display:none}
#lb-ui .lb-xchip svg{width:18px;height:18px}
/* zmienne dla Ekwipunku i okna X: złoty gradient BEANLADEN, jasnoniebieski drugi akcent, zielona gotówka */
#lb-ui{--vc:linear-gradient(180deg,#fff7a8 0%,#ffd400 60%,#f5ad00 100%);--teal:#9fc2ff;--cash:#34d27f;--ink:#2a1c00}
`;


const IC = {
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7V5a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-4a2 2 0 0 0 0 4h4v2a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V6"/><circle cx="17" cy="15" r=".5" fill="currentColor"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
  logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>',
  vol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 12l5 9 1.5-3.5L22 16z" fill="currentColor"/></svg>',
  cross: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
  mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M16 9l5 6M21 9l-5 6"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
  sol: '<svg viewBox="0 0 32 26"><defs><linearGradient id="lbsol" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#9945ff"/><stop offset="1" stop-color="#14f195"/></linearGradient></defs><g fill="url(#lbsol)"><path d="M6 0h26l-6 6H0z"/><path d="M0 10h26l6 6H6z"/><path d="M6 20h26l-6 6H0z"/></g></svg>',
  ghost: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3C6.5 3 3 7.4 3 12.6V20c0 .9 1 1.3 1.6.7l1.4-1.4 1.6 1.6c.4.4 1 .4 1.4 0L12 18l3 2.9c.4.4 1 .4 1.4 0l1.6-1.6 1.4 1.4c.6.6 1.6.2 1.6-.7v-7.4C21 7.4 17.5 3 12 3zm-3 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm6 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>',
};
const VROW = (k, c, icon, l, d) => `<div class="lb-vrow ${c}" data-k="${k}"><button type="button" class="lb-vic">${IC[icon]}${IC.mute}</button>
  <div class="lb-vtt"><b data-i18n="${l}"></b><small data-i18n="${d}"></small></div><b class="lb-vval"></b>
  <div class="lb-vsl"><input type="range" min="0" max="100" step="1" data-i18n-title="${l}"><button type="button" class="lb-vplay" data-i18n-title="set.preview">${IC.play}</button></div></div>`;
const X_BTN = `<button class="lb-x" type="button" aria-label="Close" data-i18n-aria="close">${IC.x}</button>`;
const HTML = `
<div class="lb-shade"></div>
<header class="lb-top">
  <div class="lb-logo">CRYPTO<b>STRIKE</b></div>
  <button class="lb-shop" id="lb-shop" type="button" data-i18n-aria="menu.shop">${SIC.bag}<span data-i18n="menu.shop"></span><b hidden></b></button>
  <div class="lb-sp"></div>
  <a class="lb-chip lb-xchip" id="lb-xlink" href="#" target="_blank" rel="noopener noreferrer" aria-label="BEANLADEN · X" title="X" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.9 2H22l-7.6 8.7L23 22h-6.8l-5.3-6.9L4.8 22H1.7l8.1-9.3L1 2h7l4.8 6.3zm-1.2 18h1.7L7.4 3.9H5.6z"/></svg></a>
  <div class="lb-lang"><button class="lb-chip lb-lchip" id="lb-langbtn" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="Language"><i class="lb-flag" id="lb-langflag"></i><b id="lb-langcode">EN</b><svg class="lb-caret" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>
    <div class="lb-langmenu" id="lb-langmenu" role="menu" hidden></div></div>
  <button class="lb-chip lb-wchip" id="lb-walletchip" type="button" data-i18n-aria="menu.wallet"><span class="lb-coin"><svg viewBox="0 0 398 312" aria-hidden="true"><defs><linearGradient id="lbsol" x1="361" y1="-37" x2="141" y2="383" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#00ffa3"/><stop offset="1" stop-color="#dc1fff"/></linearGradient></defs><g fill="url(#lbsol)"><path d="M64.6 237.9c2.4-2.4 5.7-3.8 9.2-3.8h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1z"/><path d="M64.6 3.8C67.1 1.4 70.4 0 73.8 0h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1z"/><path d="M333.1 120.1c-2.4-2.4-5.7-3.8-9.2-3.8H6.5c-5.8 0-8.7 7-4.6 11.1l62.7 62.7c2.4 2.4 5.7 3.8 9.2 3.8h317.4c5.8 0 8.7-7 4.6-11.1z"/></g></svg></span><span class="lb-wbal"><b id="lb-bal">—</b><small data-i18n="cur.in">in SOL</small></span><span class="lb-plus">+</span></button>
    <button class="lb-burger" id="lb-burger" type="button" aria-label="Menu" aria-haspopup="menu" aria-expanded="false"><span></span><span></span><span></span></button>
</header>
<nav class="lb-menu" id="lb-menu" role="menu" hidden>
  <button class="lb-macct" id="lb-acct" type="button" role="menuitem"><span class="lb-av" id="lb-acct-av">?</span><span class="lb-aname" id="lb-acct-name"></span></button>
  <hr id="lb-acct-hr">
  <button type="button" role="menuitem" data-act="shop">${SIC.bag}<span data-i18n="menu.shop"></span></button>
  <button type="button" role="menuitem" data-act="settings">${IC.gear}<span data-i18n="menu.settings"></span></button>
  <button type="button" role="menuitem" data-act="wallet">${IC.wallet}<span data-i18n="menu.wallet"></span></button>
  <button type="button" role="menuitem" data-act="tutorial">${IC.info}<span data-i18n="menu.howto"></span></button>
  <button type="button" role="menuitem" data-act="auth">${IC.user}<span></span></button>
  <hr>
  <button type="button" role="menuitem" data-act="logout" class="danger">${IC.logout}<span data-i18n="menu.logout"></span></button>
</nav>
<div class="lb-plate" id="lb-plate"><span id="lb-plate-name"></span><small data-i18n="plate.ready"></small><em data-i18n="plate.skin"></em></div>
<button type="button" class="lb-add" hidden><span data-i18n="slot.add"></span><span data-i18n="slot.remove"></span></button>
<button type="button" class="lb-add" hidden><span data-i18n="slot.add"></span><span data-i18n="slot.remove"></span></button>
<button type="button" class="lb-add" hidden><span data-i18n="slot.add"></span><span data-i18n="slot.remove"></span></button>
<button type="button" class="lb-add" hidden><span data-i18n="slot.add"></span><span data-i18n="slot.remove"></span></button>
<div class="lb-dock">
  <div class="lb-card">
    <button class="lb-mode" id="lb-mode" type="button" aria-haspopup="dialog"><div class="lb-thumb" id="lb-mode-ic"></div>
      <div class="lb-mtxt"><small data-i18n="mode.label"></small><span id="lb-mode-name"></span><em id="lb-mode-desc"></em></div><i class="lb-chev"><span data-i18n="mode.change"></span> ›</i></button>
    <div class="lb-stakewrap" id="lb-stake-wrap">
      <div class="lb-lbl"><span data-i18n="stake.label"></span><span class="lb-solq" id="lb-stake-sol"></span></div>
      <div class="lb-stake" id="lb-stake">
        <button type="button" data-stake="1"><b><i>$</i>1</b><small data-sol="1">SOL</small></button><button type="button" data-stake="5"><b><i>$</i>5</b><small data-sol="5">SOL</small></button>
        <button type="button" data-stake="10"><b><i>$</i>10</b><small data-sol="10">SOL</small></button><button type="button" data-stake="custom"><b data-i18n="stake.custom"></b><small>$1–1000</small></button>
      </div>
      <div class="lb-custom" id="lb-stake-custom" hidden><input id="lb-stake-in" type="number" min="1" max="1000" step="1" inputmode="numeric" data-i18n-ph="stake.range" aria-label="USD"><span>USD</span></div>
      <div class="lb-free" id="lb-stake-free" hidden>${IC.info}<span data-i18n="stake.free"></span></div>
      <div class="lb-slip" id="lb-stake-slip"><div class="lb-win lb-fee" id="lb-stake-feerow"><span data-i18n="stake.fee"></span><b id="lb-stake-fee"></b></div>
      <div class="lb-win" id="lb-stake-winrow"><span data-i18n="stake.win"></span><span class="lb-wv"><em id="lb-stake-x"></em><b id="lb-stake-win"></b></span></div></div>
    </div>
  </div>
  <div class="lb-playwrap"><button class="lb-play" id="lb-play" type="button"><span class="lb-pl" data-i18n="play"></span><small id="lb-play-sub"></small></button></div>
</div>
<div class="lb-picker" id="lb-picker" role="dialog" data-i18n-aria="mode.label" hidden>
  <h2 data-i18n="picker.title"></h2>
  <div class="lb-tiles" id="lb-tiles"></div>
  <button class="lb-btn pri" id="lb-close" type="button" data-i18n="done"></button>
</div>
<div class="lb-skins" id="lb-skins" role="dialog" data-i18n-aria="skins.title" hidden>
  <h2 data-i18n="skins.title"></h2>
  <div class="grid" id="lb-skin-grid"></div>
  <button class="lb-dodatek" id="lb-helm" type="button" aria-pressed="false"><svg viewBox="0 0 38 30" aria-hidden="true"><path d="M6 20C6 10 11.5 4 19 4s13 6 13 16z" fill="#6d7a3e" stroke="#1e2510" stroke-width="2" stroke-linejoin="round"/><path d="M3 21.5c5-2.2 27-2.2 32 0 1.2.6.8 3-.6 3H3.600c-1.400 0-1.800-2.400-.6-3z" fill="#59652f" stroke="#1e2510" stroke-width="2" stroke-linejoin="round"/></svg><span data-i18n="skins.helm"></span><i></i></button>
  <button class="lb-dodatek" id="lb-cape" type="button" aria-pressed="false"><svg viewBox="0 0 38 30" aria-hidden="true"><path d="M13 4c3 1.800 9 1.800 12 0 1 7 4 14 8 21-4-1.600-6 .8-9.500-.8-2.500 1.600-6.500 1.600-9 0C11 25.800 9 23.400 5 25c4-7 7-14 8-21z" fill="#b3262d" stroke="#3a0d12" stroke-width="2" stroke-linejoin="round"/></svg><span data-i18n="skins.cape"></span><i></i></button>
  <button class="lb-btn pri" id="lb-skin-close" type="button" data-i18n="done"></button>
</div>
<div class="lb-modal" id="lb-set" hidden><div class="lb-dlg lb-wide" role="dialog" aria-modal="true">
  <div class="lb-dh"><h3 data-i18n="set.title"></h3>${X_BTN}</div>
  <div class="lb-tabs"><button type="button" data-tab="controls" class="on" data-i18n="set.controls"></button><button type="button" data-tab="audio" data-i18n="set.audio"></button><button type="button" data-tab="lang" data-i18n="set.lang"></button><button type="button" data-tab="biz" data-i18n="set.biz"></button></div>
  <div data-pane="audio" hidden>
    ${VROW('volume', 'c-move', 'vol', 'set.vMaster', 'set.vMasterD')}
    ${VROW('vMenu', 'c-sys', 'menu', 'set.vMenu', 'set.vMenuD')}
    ${VROW('vGame', 'c-fight', 'cross', 'set.vGame', 'set.vGameD')}
  </div>
  <div data-pane="biz" hidden><div class="lb-biz" id="lb-biz"></div></div>
  <div data-pane="controls">
    <h5 class="lb-sec" data-i18n="set.secMouse"></h5>
    <div class="lb-srow c-move" data-k="sens"><span class="lb-vic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4"/></svg></span><div class="lb-vtt"><b data-i18n="set.sens"></b><small data-i18n="set.sensD"></small></div><b class="lb-vval"></b>
      <div class="lb-vsl"><input type="range" min="0.2" max="3" step="0.05" data-i18n-title="set.sens"></div></div>
    <div class="lb-srow c-fight" data-k="sensAds"><span class="lb-vic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></span><div class="lb-vtt"><b data-i18n="set.sensAds"></b><small data-i18n="set.sensAdsD"></small></div><b class="lb-vval"></b>
      <div class="lb-vsl"><input type="range" min="0.2" max="2" step="0.05" data-i18n-title="set.sensAds"></div></div>
    <h5 class="lb-sec" data-i18n="set.secKeys"></h5>
    <p class="lb-note" data-i18n="set.bindHint"></p>
    <div class="lb-binds" id="lb-binds"></div>
    <div class="lb-deck">
      <div class="lb-kb" id="lb-kb"></div>
      <div class="lb-mouse">
        <svg class="lb-msvg" viewBox="0 0 64 100" aria-hidden="true"><defs><linearGradient id="lbmb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3244"/><stop offset="1" stop-color="#141925"/></linearGradient></defs>
          <path d="M32 4C14 4 6 18 6 36v28c0 20 12 32 26 32s26-12 26-32V36C58 18 50 4 32 4z" fill="url(#lbmb)" stroke="rgba(255,255,255,.16)"/>
          <path class="mb" d="M30.5 5.6C16 6.6 8 18.6 8 36v6h22.5z"/><path class="mb" d="M33.5 5.6C48 6.6 56 18.6 56 36v6H33.5z"/>
          <rect class="mw" x="29" y="13" width="6" height="15" rx="3"/><path d="M14 70h36" stroke="rgba(255,255,255,.06)"/><path d="M26 84h12" stroke="rgba(255,255,255,.08)" stroke-linecap="round"/></svg>
        <ul class="lb-mleg"><li><b data-i18n="kb.lmb"></b><span data-i18n="kb.fire"></span></li><li><b data-i18n="kb.rmb"></b><span data-i18n="kb.aim"></span></li><li><b data-i18n="kb.mmb"></b><span data-i18n="kb.wheel"></span></li></ul>
      </div>
      <div class="lb-kbtip" id="lb-kbtip" hidden></div>
    </div>
    <div class="lb-kbfoot"><div class="lb-legend"><span class="c-move" data-i18n="kb.move"></span><span class="c-fight" data-i18n="kb.fight"></span><span class="c-sys" data-i18n="kb.sys"></span></div>
      <button class="lb-btn sm" type="button" id="lb-bind-reset" data-i18n="set.reset"></button></div>
  </div>
  <div data-pane="lang" hidden><div class="lb-langs" id="lb-langs"></div></div>
</div></div>
<div class="lb-modal" id="lb-auth" hidden><div class="lb-dlg lb-authdlg" role="dialog" aria-modal="true" aria-labelledby="lb-auth-h">
  <aside class="lb-aart" id="lb-aart" aria-hidden="true">
    <div class="lb-abg" id="lb-abg"></div>
    <div class="lb-ashade"></div>
    <div class="lb-atop"><div class="lb-alogo">BEAN<b>LADEN</b></div><p data-i18n="auth.tag"></p></div>
    <ul class="lb-afeat"><li><i>🏆</i><span data-i18n="auth.f1"></span></li><li><i><svg viewBox="0 0 398 312" width="14" height="11"><defs><linearGradient id="lbasol" x1="361" y1="-37" x2="141" y2="383" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#00ffa3"/><stop offset="1" stop-color="#dc1fff"/></linearGradient></defs><g fill="url(#lbasol)"><path d="M64.6 237.9c2.4-2.4 5.7-3.8 9.2-3.8h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1z"/><path d="M64.6 3.8C67.1 1.4 70.4 0 73.8 0h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1z"/><path d="M333.1 120.1c-2.4-2.4-5.7-3.8-9.2-3.8H6.5c-5.8 0-8.7 7-4.6 11.1l62.7 62.7c2.4 2.4 5.7 3.8 9.2 3.8h317.4c5.8 0 8.7-7 4.6-11.1z"/></g></svg></i><span data-i18n="auth.f2"></span></li><li><i>⚡</i><span data-i18n="auth.f3"></span></li></ul>
  </aside>
  <div class="lb-aform">
    ${X_BTN}
    <div id="lb-auth-out">
      <h3 class="lb-ah" id="lb-auth-h"></h3><p class="lb-asub" id="lb-auth-sub"></p>
      <div class="lb-tabs lb-atabs"><button type="button" data-tab="login" class="on" data-i18n="auth.doLogin"></button><button type="button" data-tab="register" data-i18n="auth.doRegister"></button></div>
      <button type="button" class="lb-gbtn" id="lb-google"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg><span data-i18n="auth.google"></span></button>
      <button type="button" class="lb-gbtn lb-tbtn" id="lb-test" hidden><span data-i18n="auth.test"></span></button>
      <div class="lb-or"><span data-i18n="auth.or"></span></div>
      <form data-pane="login" id="lb-login-form" novalidate>
        <label class="lb-af"><span data-i18n="auth.user"></span><div class="lb-aiw"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg><input id="lb-l-user" autocomplete="username" maxlength="16" spellcheck="false" autocapitalize="off"></div></label>
        <label class="lb-af"><span data-i18n="auth.pass"></span><div class="lb-aiw"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg><input id="lb-l-pass" type="password" autocomplete="current-password" maxlength="128" spellcheck="false" autocapitalize="off"><button type="button" class="lb-eye" data-eye="lb-l-pass" data-i18n-title="auth.show"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button></div></label>
        <p class="lb-err" id="lb-login-err" hidden></p>
        <button class="lb-abtn" type="submit"><span data-i18n="auth.doLogin"></span> ›</button>
        <p class="lb-aswap"><span data-i18n="auth.noAcc"></span> <button type="button" data-goto="register" data-i18n="auth.doRegister"></button></p>
      </form>
      <form data-pane="register" id="lb-reg-form" novalidate hidden>
        <label class="lb-af"><span data-i18n="auth.user"></span><div class="lb-aiw"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg><input id="lb-r-user" autocomplete="username" maxlength="16" spellcheck="false" autocapitalize="off"></div><i data-i18n="auth.userRule"></i></label>
        <label class="lb-af"><span data-i18n="auth.pass"></span><div class="lb-aiw"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg><input id="lb-r-pass" type="password" autocomplete="new-password" maxlength="128" spellcheck="false" autocapitalize="off"><button type="button" class="lb-eye" data-eye="lb-r-pass" data-i18n-title="auth.show"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button></div><div class="lb-pwm" id="lb-pwm"><b></b><b></b><b></b><b></b><em></em></div></label>
        <label class="lb-af"><span data-i18n="auth.pass2"></span><div class="lb-aiw"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg><input id="lb-r-pass2" type="password" autocomplete="new-password" maxlength="128" spellcheck="false" autocapitalize="off"><button type="button" class="lb-eye" data-eye="lb-r-pass2" data-i18n-title="auth.show"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button></div></label>
        <label class="lb-terms"><input type="checkbox" id="lb-r-terms"><i></i><span id="lb-terms-txt"></span></label>
        <p class="lb-err" id="lb-reg-err" hidden></p>
        <button class="lb-abtn" type="submit"><span data-i18n="auth.doRegister"></span> ›</button>
        <p class="lb-aswap"><span data-i18n="auth.haveAcc"></span> <button type="button" data-goto="login" data-i18n="auth.doLogin"></button></p>
      </form>
    </div>
    <div id="lb-auth-in" hidden>
      <div class="lb-me"><span class="lb-av lg" id="lb-me-av"></span><div><small data-i18n="auth.loggedAs"></small><b id="lb-me-name"></b><em><span data-i18n="auth.since"></span> <span id="lb-me-since"></span></em></div></div>
      <button class="lb-btn" type="button" id="lb-logout" data-i18n="auth.logout"></button>
    </div>
  </div>
</div></div>
<div class="lb-modal" id="lb-wallet" hidden><div class="lb-dlg" role="dialog" aria-modal="true">
  <div class="lb-dh"><h3 data-i18n="w.title"></h3>${X_BTN}</div>
  <div class="lb-balcard">
    <small data-i18n="w.balance"></small>
    <div class="lb-big"><b id="lb-w-bal">—</b><span data-i18n="cur.in">in SOL</span></div>
    <div class="lb-net">${IC.sol}<span data-i18n="w.network"></span></div>
    <button class="lb-phantom" type="button" id="lb-phantom">${IC.ghost}<span data-i18n="w.connect"></span><code id="lb-w-addr"></code></button>
  </div>
  <div class="lb-test">${IC.warn}<span data-i18n="w.test"></span></div>
  <div class="lb-tabs"><button type="button" data-tab="deposit" class="on" data-i18n="w.deposit"></button><button type="button" data-tab="withdraw" data-i18n="w.withdraw"></button><button type="button" data-tab="history" data-i18n="w.history"></button></div>
  <form data-pane="deposit" id="lb-dep-form" novalidate>
    <p class="lb-note" data-i18n="w.depHint"></p>
    <div class="lb-quick"><button type="button" data-q="10">+10</button><button type="button" data-q="50">+50</button><button type="button" data-q="100">+100</button><button type="button" data-q="500">+500</button></div>
    <label class="lb-field"><span data-i18n="w.amount"></span><input id="lb-dep-amt" type="number" min="1" max="10000" step="0.01" inputmode="decimal" placeholder="0.00"></label>
    <button class="lb-btn pri" type="submit" data-i18n="w.doDeposit"></button>
  </form>
  <form data-pane="withdraw" id="lb-wd-form" novalidate hidden>
    <label class="lb-field"><span data-i18n="w.address"></span><input id="lb-wd-addr" maxlength="44" spellcheck="false" autocapitalize="off" placeholder="7xKX…"></label>
    <label class="lb-field"><span data-i18n="w.amount"></span><input id="lb-wd-amt" type="number" min="1" max="10000" step="0.01" inputmode="decimal" placeholder="0.00"></label>
    <button class="lb-btn pri" type="submit" data-i18n="w.doWithdraw"></button>
  </form>
  <div data-pane="history" hidden><ul class="lb-hist" id="lb-hist"></ul></div>
</div></div>
<div class="lb-draw" id="lb-draw" hidden>
  <small class="lb-dsub">1 v 1</small>
  <h2 class="lb-dtitle" data-i18n="draw.title"></h2>
  <div class="lb-reelwin"><div class="lb-reel" id="lb-reel"></div></div>
  <div class="lb-dres" id="lb-draw-res"></div>
  <div class="lb-dstake" id="lb-draw-stake"></div>
</div>
<div class="lb-toast" id="lb-toast" role="status" aria-live="polite"></div>`;

// ilustracje kafelków (SVG 320x200): same napisy na tłach; uid = unikalne id gradientów w dokumencie
let artN = 0;
const DEFS = u => `<radialGradient id="vg${u}" cx=".5" cy=".5" r=".72"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
  <radialGradient id="hl${u}" cx=".5" cy=".42" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <linearGradient id="gold${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe8"/><stop offset=".3" stop-color="#ffe9a0"/><stop offset=".5" stop-color="#f3b632"/><stop offset=".51" stop-color="#b06c10"/><stop offset=".8" stop-color="#e9a52a"/><stop offset="1" stop-color="#ffe08a"/></linearGradient>
  <linearGradient id="slv${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#f1f4ff"/><stop offset=".51" stop-color="#cdd6ee"/><stop offset="1" stop-color="#f4f7ff"/></linearGradient>
  <filter id="gr${u}"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${u}"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .09 0"/></filter>
  <filter id="bl${u}" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="ds${u}" x="-30%" y="-10%" width="160%" height="120%"><feDropShadow dx="2.5" dy="1" stdDeviation="2" flood-color="#000" flood-opacity=".55"/></filter>
  <pattern id="ht${u}" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.3" fill="#fff"/></pattern>
  <linearGradient id="hm${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <mask id="mk${u}"><rect width="320" height="200" fill="url(#hm${u})"/></mask>`;
const TXT = 'font-family="Anton,Oswald,Impact,sans-serif" text-anchor="middle" stroke-linejoin="round"';
// duży napis: poświata, wytłoczenie w głąb (kilka warstw), obrys i połysk; y = środek wysokości liter
// cyrylica (czcionka zapasowa Oswald) jest szersza niż Anton – napis dostaje mniejszy rozmiar
function bigText(u, y, size, plain, spans, depth = '#1c0b16') {
  const base = y + size * .36, sw = size * .085;
  return `<g transform="translate(154 ${base}) skewX(-10)">
    <text ${TXT} y="${-size * .02}" font-size="${size}" fill="#fff" opacity=".45" filter="url(#bl${u})">${plain}</text>
    ${[7, 5.5, 4, 2.5].map(d => `<text ${TXT} y="${d}" x="${d * .35}" font-size="${size}" fill="${depth}" stroke="${depth}" stroke-width="${sw}">${plain}</text>`).join('')}
    <text ${TXT} font-size="${size}" stroke="#120a1c" stroke-width="${sw}" paint-order="stroke">${spans}</text></g>`;
}
// pojedynczy znak z wytłoczeniem (do układu 1 VS 1)
function glyph(u, x, base, size, ch, fill, depth = '#1c0b16') {
  const sw = size * .085;
  return `<g transform="translate(${x} ${base}) skewX(-10)">
    <text ${TXT} y="${-size * .02}" font-size="${size}" fill="#fff" opacity=".4" filter="url(#bl${u})">${ch}</text>
    ${[8, 6, 4, 2].map(d => `<text ${TXT} y="${d}" x="${d * .35}" font-size="${size}" fill="${depth}" stroke="${depth}" stroke-width="${sw}">${ch}</text>`).join('')}
    <text ${TXT} font-size="${size}" stroke="#120a1c" stroke-width="${sw}" paint-order="stroke" fill="${fill}">${ch}</text></g>`;
}
const finish = u => `<rect width="320" height="200" fill="url(#vg${u})"/><rect width="320" height="200" filter="url(#gr${u})"/>`;
const halftone = u => `<rect width="320" height="200" fill="url(#ht${u})" opacity=".14" mask="url(#mk${u})"/>`;
const stripes = (n, op) => `<g stroke="#fff" stroke-opacity="${op}" stroke-width="2">${Array.from({ length: n }, (_, i) => `<line x1="${-60 + i * 22}" y1="200" x2="${i * 22}" y2="0"/>`).join('')}</g>`;
// poszarpana krawędź w zygzaku (błyskawica / rozdarty papier) od (x0,0) do (x1,200)
function tear(u, x0, x1) {
  let seed = 97 * u + 13; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const C = [], Lp = [], Rp = [], N = 14;
  for (let i = 0; i <= N; i++) {
    const t = i / N, y = t * 200, bx = x0 + (x1 - x0) * t, z = (i % 2 ? 1 : -1) * (5 + r() * 9) * (i && i < N ? 1 : 0);
    C.push([bx + z, y]);
    for (let k = 0; k < 2; k++) {                       // drobne włókna papieru między punktami zygzaka
      const yy = y + (k ? 200 / N * .5 : 0); if (yy > 200) continue;
      Lp.push([bx + z - (3 + r() * 4), yy]); Rp.push([bx + z + (3 + r() * 5), yy]);
    }
  }
  const pts = a => a.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  return { red: `0,0 ${pts(C)} 0,200`, blue: `320,0 ${pts(C)} 320,200`, paper: `${pts(Lp)} ${pts(Rp.slice().reverse())}` };
}
const ART = {
  // Deathmatch: łuna nad polem bitwy (granat → czerwień → pomarańcz), słońce w pasy, czerwona czaszka, napis
  dm() {
    const u = ++artN, skull = 'M12 1.6C6.9 1.6 3.2 5.3 3.2 10c0 2.8 1.3 4.8 3.1 6v3.1c0 .6.5 1.1 1.1 1.1h1.5v-2.1h1.6v2.1h3v-2.1h1.6v2.1h1.5c.6 0 1.1-.5 1.1-1.1V16c1.8-1.2 3.1-3.2 3.1-6 0-4.7-3.7-8.4-8.8-8.4zM8.5 14.3a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6zm7 0a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6zM12 15.1l-1.2 2.1h2.4z';
    return `<svg class="art" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice"><defs>${DEFS(u)}
      <linearGradient id="dg${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2348"/><stop offset=".55" stop-color="#c2452e"/><stop offset="1" stop-color="#ffb347"/></linearGradient>
      <linearGradient id="ds${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a0"/><stop offset="1" stop-color="#ff8a2a"/></linearGradient>
      <clipPath id="dc${u}"><circle cx="160" cy="120" r="74"/></clipPath></defs>
      <rect width="320" height="200" fill="url(#dg${u})"/>${stripes(18, .05)}${halftone(u)}
      <g clip-path="url(#dc${u})"><rect x="80" y="40" width="160" height="160" fill="url(#ds${u})"/>${[0, 1, 2, 3, 4].map(i => `<rect x="80" y="${130 + i * 13}" width="160" height="${3 + i * 1.6}" fill="#c2452e"/>`).join('')}</g>
      <g transform="translate(124 36) scale(3)"><path fill-rule="evenodd" d="${skull}" fill="#1a0614" opacity=".45" transform="translate(.6 .9)"/><path fill-rule="evenodd" d="${skull}" fill="#ff2b3a" stroke="#1a0614" stroke-width=".7"/></g>
      <rect width="320" height="200" fill="url(#hl${u})"/>
      ${(() => { const w = 'DEATHMATCH'; return bigText(u, 176, 44, w, '<tspan fill="url(#slv' + u + ')">' + w + '</tspan>', '#2a0e06'); })()}
      ${finish(u)}</svg>`;
  },
  test() {
    const u = ++artN, w = 'TEST';
    return `<svg class="art" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice"><defs>${DEFS(u)}
      <linearGradient id="tg${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fc7a2"/><stop offset=".6" stop-color="#22705f"/><stop offset="1" stop-color="#0c2f2c"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#tg${u})"/>${stripes(18, .06)}${halftone(u)}
      <g stroke="#fff" stroke-opacity=".2" stroke-width="2">${[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => `<line x1="${160 + i * 22}" y1="112" x2="${160 + i * 70}" y2="200"/>`).join('')}<path d="M0 112H320M0 132H320M0 162H320" fill="none"/></g>
      <rect width="320" height="200" fill="url(#hl${u})"/>
      ${bigText(u, 100, 72, w, '<tspan fill="url(#slv' + u + ')">' + w + '</tspan>', '#06231f')}
      ${finish(u)}</svg>`;
  },
  range() {
    const u = ++artN;
    return `<svg class="art" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice"><defs>${DEFS(u)}
      <linearGradient id="bg${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffa53a"/><stop offset=".5" stop-color="#e2461f"/><stop offset="1" stop-color="#5e0c10"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#bg${u})"/>${stripes(18, .06)}${halftone(u)}
      <g fill="none" stroke="#fff" stroke-opacity=".14"><circle cx="160" cy="100" r="128" stroke-width="18"/><circle cx="160" cy="100" r="88" stroke-width="15"/><circle cx="160" cy="100" r="50" stroke-width="12"/></g>
      <g stroke="#fff" stroke-opacity=".22" stroke-width="2"><line x1="160" y1="0" x2="160" y2="200"/><line x1="0" y1="100" x2="320" y2="100"/></g>
      <rect width="320" height="200" fill="url(#hl${u})"/>
      ${(() => { const w = String(tr('mode.range.name')).toUpperCase().replace(/[<&>"]/g, ''), fs = Math.min(62, Math.round(600 / Math.max(w.length, 1) * (/[А-яЁё]/.test(w) ? .76 : 1))); return bigText(u, 100, fs, w, '<tspan fill="url(#slv' + u + ')">' + w + '</tspan>', '#4a0d0a'); })()}   <!-- napis w języku gry -->
      ${finish(u)}</svg>`;
  },
  team() { return ART.duel('5'); },
  // arena treningowa: celownik na fioletowym polu, napis w dwóch wierszach w języku gry
  trening() {
    const u = ++artN, w = String(tr('mode.trening.name')).toUpperCase().replace(/[<&>"]/g, ''), i = w.lastIndexOf(' '), l = i > 0 ? [w.slice(0, i), w.slice(i + 1)] : [w];
    const fs = Math.min(56, Math.round(560 / Math.max(...l.map(x => x.length)) * (/[А-яЁё]/.test(w) ? .76 : 1)));
    return `<svg class="art" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice"><defs>${DEFS(u)}
      <linearGradient id="ag${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a57bff"/><stop offset=".5" stop-color="#5a35c9"/><stop offset="1" stop-color="#1c0f52"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#ag${u})"/>${stripes(18, .06)}${halftone(u)}
      <g fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="5"><circle cx="160" cy="100" r="84"/><path d="M160 2v44M160 154v44M62 100h44M214 100h44"/></g>
      <rect width="320" height="200" fill="url(#hl${u})"/>
      ${l.map((x, k) => bigText(u, l.length > 1 ? 100 + (k - .5) * fs * 1.12 : 100, fs, x, '<tspan fill="url(#slv' + u + ')">' + x + '</tspan>', '#170b45')).join('')}
      ${finish(u)}</svg>`;
  },
  duel(ile = '1') {
    // niebieski | biała błyskawica | czerwony; duże jedynki, mniejsze złote VS, wszystko na środku
    const u = ++artN;
    // błyskawica / _ / : stroma, zygzak na środku za VS
    const boltPts = [[166, -4], [184, -4], [160, 93], [186, 93], [176, 204], [158, 204], [170, 107], [144, 107]];
    const P = a => a.map(q => q.join(',')).join(' ');
    const bolt = P(boltPts);
    return `<svg class="art" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice"><defs>${DEFS(u)}
      <linearGradient id="bu${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#21b0f2"/><stop offset="1" stop-color="#0577c4"/></linearGradient>
      <linearGradient id="rd${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff3a3a"/><stop offset="1" stop-color="#c8101c"/></linearGradient>
      <linearGradient id="wb${u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#eef2f8"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe6ef"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#rd${u})"/>
      <polygon points="-4,-4 166,-4 144,107 170,107 158,204 -4,204" fill="url(#bu${u})"/>
      ${stripes(18, .06)}<rect width="320" height="200" fill="url(#hl${u})"/>
      <polygon points="${bolt}" fill="#fff" opacity=".55" filter="url(#bl${u})"/>
      <polygon points="${bolt}" fill="#000" opacity=".3" transform="translate(3 2)"/>
      <polygon points="${bolt}" fill="url(#wb${u})" stroke="#fff" stroke-width="1" stroke-linejoin="miter"/>
      ${glyph(u, 94 - (ile !== '1') * 14, 136, 100, ile, `url(#slv${u})`, '#0a2a66')}${glyph(u, 232 + (ile !== '1') * 14, 136, 100, ile, `url(#slv${u})`, '#5a0712')}
      ${glyph(u, 162, 131, 86, 'VS', `url(#gold${u})`, '#3a1a04')}
      ${finish(u)}</svg>`;
  },
  bot() {
    // zielony „ekran” z siatką i dużym napisem trybu w języku gry
    const u = ++artN;
    return `<svg class="art" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice"><defs>${DEFS(u)}
      <linearGradient id="bg${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3fe0a0"/><stop offset=".5" stop-color="#119a74"/><stop offset="1" stop-color="#063c3a"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#bg${u})"/>${stripes(18, .06)}${halftone(u)}
      <g stroke="#fff" stroke-opacity=".13" stroke-width="2">${Array.from({ length: 9 }, (_, i) => `<line x1="${i * 40}" y1="0" x2="${i * 40}" y2="200"/>`).join('')}${Array.from({ length: 6 }, (_, i) => `<line x1="0" y1="${i * 40}" x2="320" y2="${i * 40}"/>`).join('')}</g>
      <g fill="#fff" fill-opacity=".2"><circle cx="40" cy="40" r="5"/><circle cx="280" cy="160" r="5"/><circle cx="240" cy="40" r="4"/><circle cx="80" cy="160" r="4"/></g>
      <rect width="320" height="200" fill="url(#hl${u})"/>
      ${(() => { const w = String(tr('mode.bot.name')).toUpperCase().replace(/[<&>"]/g, ''), fs = Math.min(62, Math.round(600 / Math.max(w.length, 1) * (/[А-яЁё]/.test(w) ? .76 : 1))); return bigText(u, 100, fs, w, '<tspan fill="url(#slv' + u + ')">' + w + '</tspan>', '#053027'); })()}
      ${finish(u)}</svg>`;
  },
  soon() {
    const u = ++artN;
    return `<svg class="art" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice"><defs>${DEFS(u)}
      <radialGradient id="bg${u}" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#3a5394"/><stop offset=".6" stop-color="#18234a"/><stop offset="1" stop-color="#080d22"/></radialGradient></defs>
      <rect width="320" height="200" fill="url(#bg${u})"/>${stripes(18, .05)}${halftone(u)}
      ${(() => { const w = String(tr('soon.art')).toUpperCase().replace(/[<&>"]/g, ''), fs = Math.min(50, Math.round(560 / Math.max(w.length, 1) * (/[А-яЁё]/.test(w) ? .76 : 1))); return bigText(u, 100, fs, w, '<tspan fill="#d6e1f7">' + w + '</tspan>', '#070b1c'); })()}
      ${finish(u)}</svg>`;
  },
};
export const DEFAULT_LOBBY = 'pole-bitwy';   // domyślne lobby (gdy panel admina nic nie ustawił): pole bitwy o zachodzie słońca
export const LOBBY_MAPS = [
  { id: 'pole-bitwy', name: 'Pole bitwy', desc: 'Zachód słońca, okopy, czołgi i wioska' },
  { id: 'las', name: 'Las', desc: 'Dzień, gęsty las i wioska, bez czołgów' },
  { id: 'hangar', name: 'Hangar', desc: 'Jasny hangar z autami i arsenałem' },
];
export const SKINS = CUSTOM_SKINS;   // skiny z kreatora: tylko dla panelu admina (rysunki były na kształt fasolki)
const DEFAULT_MODES = [
  { id: '1v1', name: '1v1', desc: 'Pojedynek o stawkę · do 6 wygranych rund', icon: 'duel', tag: '1 NA 1' },
  { id: '5v5', name: '5v5', desc: 'Wkrótce', icon: 'team', tag: 'WKRÓTCE', soon: true },   // jeszcze niedostępny: kafelek tylko zapowiada tryb
  { id: 'bot', name: 'Z botem', desc: 'Pojedynek 1 na 1 z botem · bez stawki', icon: 'bot', tag: 'BOT' },
  { id: 'trening', name: 'Arena treningowa', desc: 'Solo · do 20 celów na dowolnej mapie', icon: 'trening', tag: 'SOLO' },
  { id: 'range', name: 'Strzelnica', desc: 'Solo · zestrzel cele', icon: 'range', tag: 'SOLO' },
  { id: 'dm', name: 'Deathmatch', desc: 'Za darmo · do 20 graczy · wchodzisz kiedy chcesz', icon: 'dm', tag: 'FFA' },
  { id: 'test', name: 'Test', desc: 'Otwarty serwer · do 20 graczy · bez logowania', icon: 'test', tag: 'ONLINE' },
];

// deterministyczny generator losowy, żeby las wyglądał zawsze tak samo
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

export function createLobby({ renderer, bean, animate = () => {}, onPlay = () => {}, onSkin = () => {}, modes = DEFAULT_MODES, skinArt = null, pozuj = null, nowyBot = null }) {
  const rnd = rng(7);
  const R = (a, b) => a + (b - a) * rnd();

  // ---------- DOM ----------
  if (!document.getElementById('lb-font')) {
    const l = document.createElement('link');
    l.id = 'lb-font'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600;700;800&family=Rajdhani:wght@500;600;700&family=Oswald:wght@500;600;700&display=swap';
    document.head.appendChild(l);
  }
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const ui = document.createElement('div'); ui.id = 'lb-ui'; ui.innerHTML = HTML; document.body.appendChild(ui);
  const $ = id => ui.querySelector('#' + id);
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };
  // ---------- tryby gry ----------
  const playable = modes.filter(m => !m.soon);
  let mode = playable.find(m => m.id === store.get('fasolka-mode')) || playable.find(m => m.id === '1v1') || playable[0];   // domyślnie 1v1 (widać stawkę i możliwą wygraną)
  const picker = $('lb-picker'), tiles = $('lb-tiles');
  const mName = m => { const k = 'mode.' + m.id + '.name', v = tr(k); return v === k ? m.name : v; };
  const mDesc = m => { const k = 'mode.' + m.id + '.desc', v = tr(k); return v === k ? m.desc : v; };
  const mTag = m => { const k = 'tag.' + m.id, v = tr(k); return v === k ? (m.tag || 'TRYB') : v; };
  function renderMode() {
    $('lb-mode-name').textContent = mName(mode); $('lb-mode-desc').textContent = mDesc(mode);
    $('lb-mode-ic').innerHTML = ART[mode.icon] ? ART[mode.icon]() : '';
    // napisy na obrazkach trybów (Strzelnica, Wkrótce) są w języku gry – po zmianie języka rysujemy je od nowa
    const lk = tr('mode.range.name') + '|' + tr('mode.bot.name') + '|' + tr('mode.trening.name') + '|' + tr('soon.art');
    if (tiles._lk !== lk) { tiles._lk = lk; tiles.querySelectorAll('.lb-tile[data-icon]').forEach(t => { const a = t.querySelector('svg.art'); if (a && ART[t.dataset.icon]) a.outerHTML = ART[t.dataset.icon](); }); }
    tiles.querySelectorAll('.lb-tile').forEach(t => {
      if (t.dataset.id) { const m = modes.find(x => x.id === t.dataset.id); t.classList.toggle('sel', m === mode); t.setAttribute('aria-pressed', m === mode);
        t.querySelector('.tag').textContent = mTag(m); t.setAttribute('aria-label', mName(m) + ' – ' + mDesc(m)); t.title = mDesc(m); }
      else { const m = modes.find(x => x.id === t.dataset.soon); t.querySelector('.tag').textContent = mTag(m); t.setAttribute('aria-label', mName(m) + ' – ' + mDesc(m)); }
    });
    if (uiApi) uiApi.renderStake();
  }
  let uiApi = null;
  modes.forEach(m => {
    const t = document.createElement('button'); t.type = 'button';
    t.className = 'lb-tile' + (m.soon ? ' soon' : '');
    const icon = m.icon || 'soon'; t.dataset.icon = icon;
    t.innerHTML = (ART[icon] ? ART[icon]() : '') + '<i class="tag"></i><i class="check">✓</i>';
    if (m.soon) { t.disabled = true; t.dataset.soon = m.id; }
    else {
      t.dataset.id = m.id;
      t.addEventListener('click', () => { mode = m; store.set('fasolka-mode', m.id); renderMode(); });
      t.addEventListener('dblclick', () => closePicker());
    }
    tiles.appendChild(t);
  });
  const openPicker = () => { picker.hidden = false; };
  const closePicker = () => { picker.hidden = true; };
  $('lb-mode').addEventListener('click', openPicker);
  $('lb-close').addEventListener('click', closePicker);
  picker.addEventListener('click', e => { if (e.target === picker) closePicker(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !picker.hidden) { closePicker(); e.stopPropagation(); } }, true);
  renderMode();
  const plateName = $('lb-plate-name'), plate = $('lb-plate');
  // ---------- skiny: klik w postać otwiera panel ----------
  const skinPanel = $('lb-skins'), skinGrid = $('lb-skin-grid');
  // helm: dodatek zakładany na dowolnego skina; do gry idzie razem ze skinem jako jeden identyfikator (ziarek.js, HELM), w pamięci przeglądarki osobno pod 'bl-helm'
  // peleryna: drugi taki dodatek, pod 'bl-cape'
  let wybrany = SKINY[0].id, helm = store.get('bl-helm') === '1', peleryna = store.get('bl-cape') === '1';
  const helmBtn = $('lb-helm'), pelBtn = $('lb-cape');
  const wybierzSkin = id => { const s = skinO(id); wybrany = s.id; for (const b of skinGrid.children) b.setAttribute('aria-pressed', String(b.dataset.skin === s.id)); helmBtn.setAttribute('aria-pressed', String(helm)); pelBtn.setAttribute('aria-pressed', String(peleryna)); onSkin(s.id + (helm ? HELM : '') + (peleryna ? PELERYNA : '')); return s.id; };
  helmBtn.addEventListener('click', () => { helm = !helm; store.set('bl-helm', helm ? '1' : '0'); wybierzSkin(wybrany); hopT = 0; });
  pelBtn.addEventListener('click', () => { peleryna = !peleryna; store.set('bl-cape', peleryna ? '1' : '0'); wybierzSkin(wybrany); hopT = 0; });
  for (const s of SKINY) {
    const b = document.createElement('button'), i = document.createElement('img'), n = document.createElement('span');
    b.type = 'button'; b.className = 'lb-skin'; b.dataset.skin = s.id; i.alt = ''; n.textContent = s.nazwa;
    b.append(i, n); b.addEventListener('click', () => { store.set('bl-skin', wybierzSkin(s.id)); hopT = 0; }); skinGrid.append(b);
  }
  // zdjęcia postaci robi gra (raz, przy pierwszym otwarciu panelu)
  let zdjecia = false;
  const openSkins = () => {
    skinPanel.hidden = false; closePicker(); if (zdjecia || !skinArt) return; zdjecia = true;
    setTimeout(() => { const art = skinArt(); for (const b of skinGrid.children) if (art[b.dataset.skin]) b.querySelector('img').src = art[b.dataset.skin]; }, 30);
  };
  const closeSkins = () => { skinPanel.hidden = true; };
  $('lb-skin-close').addEventListener('click', closeSkins);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !skinPanel.hidden) { closeSkins(); e.stopPropagation(); } }, true);
  wybierzSkin(store.get('bl-skin'));

  // ---------- scena ----------
  const scene = new THREE.Scene();
  // ---------- mapa lobby: las (dzień), pole bitwy (zachód, okopy, czołgi), hangar albo zatoka (zatoka.js) ----------
  const zielen = [];   // [instancje, wysokość]: trawa i kwiatki (lista została po wycinaniu trawy przed plusem leżącym w kółku; plus teraz lewituje, więc nic się nie wycina)
  function buildForest(SUNSET) {
  const HORIZON = new THREE.Color(SUNSET ? 0xf4a46e : 0xcfe9ff);   // zachód słońca albo dzień
  scene.fog = new THREE.FogExp2(HORIZON, 0.0105);   // lekka mgła: przy postaci niewidoczna, gęstnieje z odległością

  // niebo: gradient na kuli
  const skyU = { top: { value: new THREE.Color(SUNSET ? 0x2b2f6b : 0x1d63d8) }, mid: { value: new THREE.Color(SUNSET ? 0xc8657c : 0x5fb0ff) }, bot: { value: HORIZON } };
  const SKY_GLSL = `uniform vec3 top,mid,bot;
    vec3 skyCol(float h){vec3 c=mix(bot,mid,smoothstep(0.,.18,h));return mix(c,top,smoothstep(.18,.75,h));}`;
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${SKY_GLSL} varying vec3 vP;
      void main(){gl_FragColor=vec4(skyCol(vP.y),1.);
      #include <colorspace_fragment>
      }`,
  })));
  // materiał gór "za mgłą": kolor nieba w tym kierunku zmieszany z barwą góry (amt = ile góry widać)
  const SUN_DIR = (SUNSET ? new THREE.Vector3(-.55, .32, -.77) : new THREE.Vector3(7, 13, 6)).normalize();   // nisko, z lewej za wioską
  function hazeMat(tint, amt, fullAt) {
    return new THREE.ShaderMaterial({
      fog: false,
      uniforms: { ...skyU, tint: { value: new THREE.Color(tint) }, amt: { value: amt }, fullAt: { value: fullAt }, sunDir: { value: SUN_DIR } },
      vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `${SKY_GLSL} uniform vec3 tint,sunDir;uniform float amt,fullAt;varying vec3 vW;
        void main(){
          vec3 d=normalize(vW-cameraPosition),n=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(n,d)>0.)n=-n;
          float l=.8+.25*max(dot(n,sunDir),0.);
          float k=amt*(.3+.7*smoothstep(-6.,fullAt,vW.y));          // u podnóża więcej mgły
          gl_FragColor=vec4(mix(skyCol(max(d.y,0.)),tint*l,k),1.);
          #include <colorspace_fragment>
        }`,
    });
  }
  const rnd2 = rng(19), R2 = (a, b) => a + (b - a) * rnd2();   // osobny generator, żeby nie ruszać układu lasu

  // słońce z poświatą
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(.18, 'rgba(255,250,220,.95)');
    g.addColorStop(.4, 'rgba(255,240,190,.35)'); g.addColorStop(1, 'rgba(255,240,190,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, fog: false, depthWrite: false, transparent: true }));
  if (SUNSET) { sunSprite.position.set(-150, 58, -430); sunSprite.scale.setScalar(240); sunSprite.material.color.set(0xffc078); } else { sunSprite.position.set(150, 150, -420); sunSprite.scale.setScalar(150); } scene.add(sunSprite);

  // światła
  scene.add(SUNSET ? new THREE.HemisphereLight(0xffb898, 0x3d3324, 1.15) : new THREE.HemisphereLight(0xd6ecff, 0x557a33, 1.35));
  const sun = new THREE.DirectionalLight(SUNSET ? 0xff9a52 : 0xfff0d2, SUNSET ? 2.9 : 2.6);
  sun.target.position.set(0, 0, -10); sun.position.copy(SUN_DIR).multiplyScalar(32).add(sun.target.position); sun.castShadow = true;   // cień obejmuje też wioskę
  const fillL = new THREE.DirectionalLight(0x9aa6d8, SUNSET ? 1.05 : 0); fillL.position.set(4, 6, 10); scene.add(fillL);   // chłodne doświetlenie od kamery
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 });
  scene.add(sun, sun.target);

  // teren: płaski w środku, łagodne pagórki dalej
  const heightAt = (x, z) => {
    const d = Math.hypot(x, z * 1.2);
    const k = THREE.MathUtils.smoothstep(d, 45, 110);
    return k * (Math.sin(x * 0.05) * Math.cos(z * 0.045) * 2 + Math.sin(x * 0.017 + 1.3) * 2.5 + 2);
  };
  const grassTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#62b33d'; x.fillRect(0, 0, 256, 256);
    const r = rng(3);
    for (let i = 0; i < 900; i++) {
      const l = r();
      x.fillStyle = l < .5 ? `rgba(70,140,40,${.25 + r() * .3})` : `rgba(140,205,80,${.2 + r() * .3})`;
      x.beginPath(); x.arc(r() * 256, r() * 256, 2 + r() * 9, 0, 7); x.fill();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(90, 90);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  const groundGeo = new THREE.PlaneGeometry(700, 700, 140, 140); groundGeo.rotateX(-Math.PI / 2);
  { const p = groundGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i))); groundGeo.computeVertexNormals(); }
  const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }));
  ground.receiveShadow = true; scene.add(ground);

  // góry na horyzoncie (bliższe pasmo, lekko zamglone)
  const mountMat = hazeMat(SUNSET ? 0x5b4a6c : 0x6f9cc0, SUNSET ? .8 : .78, 40);
  const snowMat = hazeMat(SUNSET ? 0xffcfc0 : 0xf4f8ff, .82, 40);
  for (let i = 0; i < 12; i++) {
    const h = R(28, 52), r = h * R(1.3, 1.8), g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), mountMat); m.position.y = h / 2; g.add(m);
    const s = new THREE.Mesh(new THREE.ConeGeometry(r * .26, h * .26, 9), snowMat); s.position.y = h * .87 + .1; g.add(s);
    g.position.set(-330 + i * 60 + R(-20, 20), -6, R(-300, -250)); g.rotation.y = R(0, 6); scene.add(g);
  }
  // dalekie pasmo: ogromne, ledwo widoczne zza mgły
  const farMat = hazeMat(SUNSET ? 0x6a4f72 : 0x4f74a6, SUNSET ? .3 : .26, 120), farSnow = hazeMat(SUNSET ? 0xffd8c8 : 0xffffff, SUNSET ? .22 : .2, 120);
  for (let i = 0; i < 16; i++) {
    const h = R2(80, 150), r = h * R2(1.4, 2.1), g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), farMat); m.position.y = h / 2; g.add(m);
    const sn = new THREE.Mesh(new THREE.ConeGeometry(r * .22, h * .22, 10), farSnow); sn.position.y = h * .89 + .2; g.add(sn);
    g.position.set(-800 + i * 105 + R2(-30, 30), -10, R2(-640, -540)); g.rotation.y = R2(0, 6); scene.add(g);
  }

  // chmury
  const cloudMat = new THREE.MeshStandardMaterial({ color: SUNSET ? 0xffc9a8 : 0xffffff, emissive: SUNSET ? 0xa0506a : 0x9fb8d8, emissiveIntensity: SUNSET ? .55 : .6, roughness: 1, fog: false });
  const cloudGeo = new THREE.SphereGeometry(1, 18, 12);
  const clouds = [];
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Group(), n = 5 + Math.floor(R(0, 4));
    for (let j = 0; j < n; j++) {
      const p = new THREE.Mesh(cloudGeo, cloudMat), s = R(5, 10) * (1 - Math.abs(j - n / 2) / n);
      p.scale.set(s, s * .8, s); p.position.set((j - n / 2) * 6 + R(-2, 2), R(0, 3), R(-3, 3)); c.add(p);
    }
    const flat = new THREE.Mesh(cloudGeo, cloudMat); flat.scale.set(n * 3.6, 2.2, 7); flat.position.y = -1.5; c.add(flat);
    c.position.set(R(-320, 320), R(45, 110), R(-380, -120)); c.scale.setScalar(R(.8, 1.6));
    c.userData.v = R(.6, 1.6); scene.add(c); clouds.push(c);
  }

  // ptaki: kilka kluczy przelatuje po niebie, machają skrzydłami i czasem szybują
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x2c3746, side: THREE.DoubleSide, fog: false });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([.24, 0, 0, -.22, 0, 0, -.16, 0, .82], 3));
  const birdBody = new THREE.ConeGeometry(.07, .5, 5); birdBody.rotateZ(-Math.PI / 2);   // dziób w +X
  function makeBird() {
    const g = new THREE.Group(), L = new THREE.Mesh(wingGeo, birdMat), Rw = new THREE.Mesh(wingGeo, birdMat);
    Rw.scale.z = -1; g.add(new THREE.Mesh(birdBody, birdMat), L, Rw);
    g.userData = { L, R: Rw, ph: rnd2() * 6.28, f: R2(8, 10.5) }; return g;
  }
  const flocks = [];
  // lot po skosie (nie idealnie w poprzek kadru), żeby z ziemi było widać rozpiętość skrzydeł
  function launchFlock(f, first) {
    const dir = rnd2() < .5 ? 1 : -1, tilt = (rnd2() < .5 ? 1 : -1) * R2(.6, .85);
    const h = dir > 0 ? tilt : Math.PI - tilt;                       // obrót wokół Y; lokalne +X = kierunek lotu
    f.v = new THREE.Vector3(Math.cos(h), 0, -Math.sin(h)); f.group.rotation.y = h;
    f.speed = R2(5.5, 8.5); f.y = R2(13, 21);
    const cross = new THREE.Vector3(R2(-18, 18), f.y, R2(-105, -70));   // gdzie klucz przetnie środek kadru
    const back = first ? R2(5, 25) : R2(90, 200);
    f.group.position.copy(cross).addScaledVector(f.v, -back);
    f.left = back + 140;                                              // ile jeszcze leci, zanim wróci na start
  }
  for (let i = 0; i < 3; i++) {
    const group = new THREE.Group(), n = 3 + Math.floor(R2(0, 5)), birds = [];
    for (let j = 0; j < n; j++) {                       // formacja V za przewodnikiem
      const b = makeBird(), row = Math.ceil(j / 2), side = j % 2 ? 1 : -1;
      b.position.set(-row * 1.7 + R2(-.3, .3), R2(-.35, .35), row * side * 1.5); b.scale.setScalar(R2(1.9, 2.4));
      group.add(b); birds.push(b);
    }
    const f = { group, birds, bob: R2(0, 6) }; launchFlock(f, i === 0); scene.add(group); flocks.push(f);
  }

  // ---------- wioska ~20 m za graczem ----------
  const village = buildVillage(scene, heightAt);
  const battle = SUNSET ? buildBattlefield(scene, heightAt) : { zones: [], update() {} };
  village.zones.push(...battle.zones);   // drzewa omijają też okopy, czołgi i leje

  // ---------- las: gęsty, zwarty, z nieregularnymi koronami (instancje, kołysanie na wietrze) ----------
  const hash3 = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
  const jitter = (g, amt, seed) => { const p = g.attributes.position;                 // te same punkty przesuwają się tak samo (brak dziur)
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = o => hash3(x * 3.1 + o + seed, y * 3.7 + o, z * 2.9) - .5;
      p.setXYZ(i, x + n(1) * amt, y + n(5) * amt * .6, z + n(9) * amt); } return g; };
  const paint = (g, fn) => { const p = g.attributes.position, c = new Float32Array(p.count * 3), col = new THREE.Color();
    for (let i = 0; i < p.count; i++) { fn(p.getX(i), p.getY(i), p.getZ(i), col); c.set([col.r, col.g, col.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  const prep = g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; };
  const TRUNK = new THREE.Color(0x6b4426), tmpC = new THREE.Color();
  const trunkPart = (h, r0, r1) => { const g = new THREE.CylinderGeometry(r1, r0, h, 7); g.translate(0, h / 2, 0); return paint(prep(jitter(g, .04, 3)), (x, y, z, c) => c.copy(TRUNK).multiplyScalar(.75 + .25 * y / h)); };
  function pineGeo(layers, h, r0, seed, dark, light) {
    const parts = [trunkPart(1.5, .27, .16)], D = new THREE.Color(dark), L = new THREE.Color(light);
    for (let k = 0; k < layers; k++) {
      const t = k / (layers - 1), r = r0 * (1 - .74 * t), ch = 2.1 - .7 * t, y0 = .55 + t * (h - .55 - ch);
      const g = new THREE.ConeGeometry(r, ch, 10, 2); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) < -ch / 2 + .01) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) - (Math.round(a / (Math.PI / 5)) % 2 ? .28 : 0) * r / r0); }   // poszarpany, opadający brzeg
      g.translate(0, y0 + ch / 2, 0); jitter(g, .22 * r / r0 + .08, seed + k);
      parts.push(paint(prep(g), (x, y, z, c) => { c.lerpColors(D, L, Math.min(1, y / h * .9 + .1)); const edge = Math.hypot(x, z) / r; c.multiplyScalar(.8 + .3 * edge); }));
    }
    return mergeGeometries(parts);
  }
  function leafGeo(blobs, trunkH, seed, base) {
    const parts = [trunkPart(trunkH, .28, .17)], B = new THREE.Color(base);
    for (const [x, y, z, r] of blobs) {
      const g = new THREE.IcosahedronGeometry(r, 1); g.translate(x, y, z); jitter(g, .32 * r, seed + x * 7);
      const tint = .85 + hash3(x, y, z) * .3;
      parts.push(paint(prep(g), (px, py, pz, c) => { c.copy(B).multiplyScalar(tint * (.62 + .5 * THREE.MathUtils.clamp((py - y + r) / (2 * r), 0, 1))); }));
    }
    return mergeGeometries(parts);
  }
  const TREES = [
    pineGeo(5, 6.4, 1.75, 11, 0x1d5a2a, 0x46a04c),                  // świerk
    pineGeo(4, 5.4, 1.95, 23, 0x235f2c, 0x52a650),                  // jodła, szersza
    leafGeo([[0, 3.3, 0, 1.6], [1.05, 2.8, .3, 1.15], [-.95, 2.95, -.4, 1.2], [.2, 4.1, -.45, 1.05], [-.35, 2.55, .95, 1.0], [.65, 3.75, .85, .95]], 2.3, 31, 0x5fae3c),
    leafGeo([[0, 3.9, 0, 1.35], [.7, 3.2, .4, 1.05], [-.7, 3.4, -.3, 1.05], [.1, 4.9, .1, 1.0], [-.2, 2.8, -.8, .9], [.4, 2.7, .9, .85]], 2.6, 47, 0x4f9e34),
    leafGeo([[0, .55, 0, .75], [.6, .45, .25, .55], [-.55, .5, -.2, .6], [.1, .9, -.35, .5]], .1, 59, 0x4c9a32),   // krzak podszytu
  ];
  const wind = { value: 0 };
  const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .95 });
  treeMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = wind;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 wp = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      #else
        vec3 wp = vec3(0.0);
      #endif
      float hh = max(position.y - 1.2, 0.0);
      transformed.x += sin(uTime * 1.3 + wp.x * .17 + wp.z * .11) * .022 * hh;
      transformed.z += cos(uTime * 1.05 + wp.z * .13 + wp.x * .07) * .016 * hh;`);
  };
  // granica lasu: z tyłu dalej (żeby było widać niebo i góry), po bokach bliżej (rama kadru), nieregularna
  const edgeR = th => 24 + 26 * Math.pow(Math.max(0, Math.cos(th)), 1.5) + 4 * Math.sin(th * 5 + 1.3) + 2.5 * Math.sin(th * 11 + .4);
  const lists = TREES.map(() => ({ near: [], far: [] }));
  const put = (type, x, z, sc, near) => village.zones.some(v => Math.hypot(x - v.x, z - v.z) < v.r) ? 0 : lists[type][near ? 'near' : 'far'].push({ x, z, y: heightAt(x, z) - .1, s: sc, ry: rnd() * 6.28, sx: R(.88, 1.12), sy: R(.9, 1.12) });
  const plant = (x, z, d, e) => {
    const nearEdge = d < e + 6, pine = rnd() < (nearEdge ? .48 : .66);
    const type = pine ? (rnd() < .6 ? 0 : 1) : (rnd() < .55 ? 2 : 3);
    put(type, x, z, pine ? R(.88, 1.22) : R(.85, 1.2), d < 24);
  };
  for (const [step, dmin, dmax, prob] of [[3.4, 0, 70, .62], [4.2, 70, 160, .78]]) {
    for (let gx = -150; gx <= 150; gx += step) for (let gz = -160; gz <= 6; gz += step) {
      const x = gx + R(-.45, .45) * step, z = gz + R(-.45, .45) * step, d = Math.hypot(x, z), th = Math.atan2(x, -z), e = edgeR(th);
      if (d < Math.max(e, dmin) || d >= dmax) continue;
      const clump = Math.sin(x * .085 + 1.7) * Math.cos(z * .075 - .6) * .5 + .5 + (Math.sin(x * .23 - z * .19) * .25);   // kępy i prześwity
      if (rnd() > prob * THREE.MathUtils.clamp(clump * 1.5 - .15, .08, 1.3)) continue;
      plant(x, z, d, e);
    }
  }
  for (let i = 0; i < 90; i++) {                                           // trochę podszytu przy skraju lasu
    const th = R(-2.3, 2.3), r = edgeR(th) + R(-1, 3), x = Math.sin(th) * r, z = -Math.cos(th) * r;
    if (z > 6) continue; put(4, x, z, R(.8, 1.5), r < 22);
  }
  // pojedyncze drzewa i małe kępy na łące w różnych odległościach – dają głębię
  [[-10.5, -5.5, 2], [11.5, -7, 0], [-16, -1.5, 1], [17, -3, 3],
   [-16.5, -13.5, 0], [-15.6, -25, 3], [17.5, -25, 2], [18.6, -21.5, 0], [-21, -30, 1], [-10, -31, 2], [9, -33, 0], [22, -34, 3], [-26, -15, 0], [27, -14, 2]]
    .forEach(([x, z, t]) => put(t, x, z, R(.95, 1.2), Math.hypot(x, z) < 24));
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  lists.forEach((L, type) => { for (const [arr, cast] of [[L.near, true], [L.far, false]]) {
    if (!arr.length) continue;
    const m = new THREE.InstancedMesh(TREES[type], treeMat, arr.length);
    arr.forEach((t, i) => { dummy.position.set(t.x, t.y, t.z); dummy.rotation.set(0, t.ry, 0); dummy.scale.set(t.s * t.sx, t.s * t.sy, t.s * t.sx); dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, tint.setRGB(R(.84, 1.06), R(.88, 1.08), R(.8, 1.0))); });
    m.castShadow = cast; m.receiveShadow = true; scene.add(m);
  } });
  // ciemniejsza ściółka pod drzewami
  { const p = groundGeo.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), k = 1 - .38 * THREE.MathUtils.smoothstep(d, edgeR(Math.atan2(x, -z)) - 1, edgeR(Math.atan2(x, -z)) + 7);
      c.set([k, k * .97 + .03 * (1 - k), k], i * 3); }
    groundGeo.setAttribute('color', new THREE.BufferAttribute(c, 3)); ground.material.vertexColors = true; ground.material.needsUpdate = true; }
  const leafMats = [0x5fae3c, 0x4f9e34, 0x78c043, 0x8acb4c].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true }));
  const blobGeo = new THREE.IcosahedronGeometry(1, 1);

  // krzaki, kamienie
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 1, flatShading: true });
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  [[-2.8, -2.2, .32], [3.4, -2.8, .45], [2.3, 1.0, .18], [-3.9, .3, .24], [7.4, -8.2, .7], ...(SUNSET ? [] : [[-7, -9, .9]])].forEach(([x, z, s]) => {
    const r = new THREE.Mesh(rockGeo, rockMat); r.scale.set(s * 1.3, s * .8, s); r.position.set(x, s * .35, z);
    r.rotation.set(rnd(), rnd() * 6, rnd()); r.castShadow = r.receiveShadow = true; scene.add(r);
  });
  [[-3.4, -3], [4.2, -1.6], [-2, -5.5], [2.8, -6], [-5.6, -1.5], [6.5, -3]].forEach(([x, z]) => {
    const b = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(blobGeo, leafMats[k % 4]); const s = R(.32, .5);
      m.scale.set(s, s * .8, s); m.position.set(R(-.35, .35), s * .55, R(-.25, .25)); m.castShadow = m.receiveShadow = true; b.add(m);
    }
    b.position.set(x, 0, z); scene.add(b);
  });

  // kępki trawy i kwiatki (instancje)
  const bladeGeo = new THREE.ConeGeometry(.025, .2, 3); bladeGeo.translate(0, .1, 0);
  const blades = new THREE.InstancedMesh(bladeGeo, new THREE.MeshStandardMaterial({ roughness: 1 }), 2600);
  const flowerGeo = new THREE.IcosahedronGeometry(.03, 0);
  const flowers = new THREE.InstancedMesh(flowerGeo, new THREE.MeshStandardMaterial({ roughness: .7, emissive: 0x222222 }), 260);
  {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
    const greens = [0x5aa935, 0x6dbd3f, 0x4e9a2e, 0x86cf4f];
    for (let i = 0; i < blades.count; i++) {
      const a = rnd() * 6.283, r = .9 + Math.pow(rnd(), .7) * 16;
      p.set(Math.cos(a) * r, 0, Math.sin(a) * r * .9 - 2); if (p.z > 2.5) p.z = R(-12, 2.5); p.y = heightAt(p.x, p.z);
      e.set(R(-.35, .35), rnd() * 6, R(-.35, .35)); q.setFromEuler(e); const s = R(.6, 1.2); sc.set(s, s * R(.8, 1.3), s);
      blades.setMatrixAt(i, m.compose(p, q, sc)); blades.setColorAt(i, col.set(greens[i % 4]));
    }
    const petals = [0xffffff, 0xffe14a, 0xff7eb6, 0xb58cff, 0xff9a3c];
    for (let i = 0; i < flowers.count; i++) {
      const a = rnd() * 6.283, r = 1.1 + rnd() * 13;
      p.set(Math.cos(a) * r, 0, Math.sin(a) * r * .9 - 2); if (p.z > 2.5) p.z = R(-12, 2.5); p.y = heightAt(p.x, p.z) + R(.1, .2);
      q.identity(); sc.setScalar(R(.8, 1.5));
      flowers.setMatrixAt(i, m.compose(p, q, sc)); flowers.setColorAt(i, col.set(petals[i % petals.length]));
    }
  }
  blades.receiveShadow = true; scene.add(blades, flowers); zielen.push([blades, .3], [flowers, .04]);

  // pyłki unoszące się w powietrzu
  const POLLEN = 140;
  const pollenGeo = new THREE.BufferGeometry();
  const pp = new Float32Array(POLLEN * 3);
  for (let i = 0; i < POLLEN; i++) { pp[i * 3] = R(-8, 8); pp[i * 3 + 1] = R(0, 5); pp[i * 3 + 2] = R(-8, 4); }
  pollenGeo.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pollen = new THREE.Points(pollenGeo, new THREE.PointsMaterial({
    size: .07, map: glowTex, transparent: true, depthWrite: false, color: 0xfff6c8, opacity: .9,
  }));
  scene.add(pollen);

    return (t, dt) => {
      wind.value = t; village.update(t, dt); battle.update(t, dt);
      clouds.forEach(c => { c.position.x += c.userData.v * dt; if (c.position.x > 360) c.position.x = -360; });
      flocks.forEach(f => {
        const p = f.group.position;
        p.addScaledVector(f.v, f.speed * dt); p.y = f.y + Math.sin(t * .45 + f.bob) * .8;
        f.left -= f.speed * dt; if (f.left < 0) launchFlock(f, false);
        f.birds.forEach(b => {
          const u = b.userData, glide = THREE.MathUtils.smoothstep(Math.sin(t * .35 + u.ph), .45, .8);
          const a = THREE.MathUtils.lerp(.15 + Math.sin(t * u.f + u.ph) * .6, .1, glide);
          u.L.rotation.x = -a; u.R.rotation.x = a; b.position.y += Math.cos(t * u.f + u.ph) * .002;
        });
      });
      const pa = pollenGeo.attributes.position;
      for (let i = 0; i < POLLEN; i++) {
        let y = pa.getY(i) + dt * (.12 + (i % 5) * .03); if (y > 5) y = 0;
        pa.setY(i, y); pa.setX(i, pa.getX(i) + Math.sin(t * .8 + i) * dt * .08);
      }
      pa.needsUpdate = true;
    };
  }
  // podgląd mapy lobby z adresu (np. ?lobby=las): zapisuje wybór w tej przeglądarce
  { let q = null; try { q = new URLSearchParams(location.search).get('lobby'); } catch {}
    if (q && LOBBY_MAPS.some(m => m.id === q)) { store.set('fasolka-lobby-map', q); try { sessionStorage.setItem('fasolka-lobby-sync', q); } catch {} } }
  const LOBBY_MAP = LOBBY_MAPS.some(m => m.id === store.get('fasolka-lobby-map')) ? store.get('fasolka-lobby-map') : DEFAULT_LOBBY;   // bez wyboru w panelu admina: pole bitwy
  const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 1200);
  let envUpdate;
  if (LOBBY_MAP === 'hangar') { const h = buildHangar(scene, renderer); envUpdate = (t, dt) => h.update(t, dt); }
  else envUpdate = buildForest(LOBBY_MAP === 'pole-bitwy');

  // cień kontaktowy pod fasolką
  const blob = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = .01; return m;
  })();
  scene.add(blob);

  // hologram pod fasolką: mały, cyjanowy, z obracającymi się kreskami i lekkim snopem światła
  const holoTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.strokeStyle = 'rgba(120,240,255,.95)'; x.lineWidth = 6; x.beginPath(); x.arc(128, 128, 118, 0, 7); x.stroke();
    x.lineWidth = 3; x.strokeStyle = 'rgba(120,240,255,.7)'; x.beginPath(); x.arc(128, 128, 96, 0, 7); x.stroke();
    x.lineWidth = 8; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(128, 128, 107, i * Math.PI / 4, i * Math.PI / 4 + .45); x.stroke(); }
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 96); g.addColorStop(0, 'rgba(90,220,255,.28)'); g.addColorStop(1, 'rgba(90,220,255,.05)'); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 96, 0, 7); x.fill();
    // linie skanowania tylko wewnątrz okręgu: na całym obrazku wystawały za kółko jako obracający się kwadrat
    x.beginPath(); x.arc(128, 128, 118, 0, 7); x.clip();
    x.fillStyle = 'rgba(160,250,255,.18)'; for (let y = 0; y < 256; y += 6) x.fillRect(0, y, 256, 2);                        // linie skanowania
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const ringM = new THREE.MeshBasicMaterial({ map: holoTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .9, toneMapped: false });
  const ROZMIAR = 1.3;                      // postać w lobby jest większa niż w meczu (kamera zostaje w miejscu)
  // kółka leżą na wysokości podeszew: przy tak niskiej kamerze 4 cm wyżej wygląda jak ponad 20 cm głębiej i stopy wychodziły za brzeg.
  // SRODEK_STOP: środek obu stóp względem środka postaci (zmierzony na siatce), o tyle postać jest cofnięta, żeby kółko było równo pod stopami
  const ZIEMIA = .016, SRODEK_STOP = [.045, .095];
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25), ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = ZIEMIA; scene.add(ring);
  // słup światła ma tylko właściciel lobby (gracz); miejsca znajomych i boty mają samo płaskie kółko (decyzja z 2026-12-27)
  const beamTex = (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 64; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 64, 0, 0); g.addColorStop(0, 'rgba(110,235,255,.45)'); g.addColorStop(1, 'rgba(110,235,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 8, 64);
    const t = new THREE.CanvasTexture(c); return t; })();
  const discM = new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: .35, toneMapped: false });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(.52, .57, .5, 32, 1, true), discM); disc.position.y = .27; scene.add(disc);

  // miejsca obok postaci: wolne ma plus, zajęte stojącego bota (na razie sam wygląd lobby, boty nie wchodzą do meczu). Wygląd miejsca: dokładnie to samo kółko co pod graczem (ta sama tekstura, rozmiar i ruch), ale bez słupa światła, w wolnym dodatkowo plus w środku
  // plus lewituje nad pustym kółkiem (prośba z 2026-12-27: „usun ten plus z srodka i dodaj taki nad nim, pasujacy do stylu, ala lewitujacy”): stoi pionowo przodem do kamery, unosi się i lekko kołysze na boki.
  // Styl jak kółko: jasny obrys w barwie linii kółka, słabe wypełnienie jak jego środek i miękka poświata dookoła; jasność i migotanie idą razem z kółkiem. Obrys i wypełnienie z geometrii (ostre), zaokrąglone końce ramion.
  // Obrys i wypełnienie mają zwykłe mieszanie barw, nie dodawanie: przy dodawaniu plus brał kolor tła (na krzaku wychodził zielony i matowy zamiast w kolorze kółka).
  // Wymiary w metrach: PLUS_R od środka do końca ramienia, PLUS_G połowa grubości ramienia, PLUS_L grubość obrysu, PLUS_Y wysokość środka nad ziemią, PLUS_LOT o ile się unosi i opada
  const PLUS_R = .15, PLUS_G = .038, PLUS_L = .012, PLUS_Y = .62, PLUS_LOT = .035;
  const plusObrys = (R, G, r) => { const P = [[G, R, 1], [-G, R, 1], [-G, G], [-R, G, 1], [-R, -G, 1], [-G, -G], [-G, -R, 1], [G, -R, 1], [G, -G], [R, -G, 1], [R, G, 1], [G, G]], wy = [];
    P.forEach(([x, y, okr], n) => { if (!okr) { wy.push([x, y]); return; }
      const a = P[(n + 11) % 12], b = P[(n + 1) % 12], da = Math.hypot(a[0] - x, a[1] - y), db = Math.hypot(b[0] - x, b[1] - y), p = [x + (a[0] - x) / da * r, y + (a[1] - y) / da * r], q = [x + (b[0] - x) / db * r, y + (b[1] - y) / db * r];
      for (let k = 0; k <= 6; k++) { const u = k / 6, v = 1 - u; wy.push([v * v * p[0] + 2 * u * v * x + u * u * q[0], v * v * p[1] + 2 * u * v * y + u * u * q[1]]); } });
    return wy.map(([x, y]) => new THREE.Vector2(x / 1.25, y / 1.25)); };
  const plusGeo = (() => { const r = PLUS_G * .75, wewn = () => plusObrys(PLUS_R - PLUS_L, PLUS_G - PLUS_L, Math.max(.004, r - PLUS_L)), obrys = new THREE.Shape(plusObrys(PLUS_R, PLUS_G, r)); obrys.holes.push(new THREE.Path(wewn()));
    return [new THREE.ShapeGeometry(obrys), new THREE.ShapeGeometry(new THREE.Shape(wewn()))]; })();
  // poświata: rozmyty plus w barwie linii kółka, rysowany raz
  const plusBlask = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), sk = 128 / .52, R = PLUS_R * sk, G = PLUS_G * sk;
    x.shadowColor = 'rgba(120,240,255,1)'; x.shadowBlur = 16; x.fillStyle = 'rgba(120,240,255,.55)'; for (let n = 0; n < 2; n++) { x.beginPath(); x.roundRect(64 - G, 64 - R, G * 2, R * 2, G * .75); x.roundRect(64 - R, 64 - G, R * 2, G * 2, G * .75); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const plusNowy = () => { const g = new THREE.Group(), mat = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, ...o });
    const blask = new THREE.Mesh(new THREE.PlaneGeometry(.52 / 1.25, .52 / 1.25), mat({ map: plusBlask, blending: THREE.AdditiveBlending })), srodek = new THREE.Mesh(plusGeo[1], mat({ color: 0x8eecff })), linia = new THREE.Mesh(plusGeo[0], mat({ color: 0xcdfaff }));
    blask.renderOrder = 1; srodek.renderOrder = 2; linia.renderOrder = 3; g.add(blask, srodek, linia); g.userData = { linia, srodek, blask }; return g; };
  const miejsca = [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([strona, rzad], i) => {   // rzad 0: tuż przy postaci, 1: następny w łuku; razem z graczem pięć miejsc jak w CryptoStrike
     // grupa ma skalę 1,25 (KOLO), więc płaszczyzna 1 x 1 daje dokładnie wymiary kółka gracza
    const g = new THREE.Group(), tlo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ringM.clone()), plus = plusNowy();
    tlo.rotation.x = -Math.PI / 2; plus.position.y = PLUS_Y / 1.25; g.add(tlo, plus); g.visible = false; g.position.y = ZIEMIA; scene.add(g);
    return { strona, rzad, g, tlo, plus, k: 0, widac: 0, pelne: 0, bot: null, ok: false, el: ui.querySelectorAll('.lb-add')[i] }; });

  // fasolka
  const holder = new THREE.Group(); bean.position.set(-SRODEK_STOP[0], 0, -SRODEK_STOP[1]); holder.add(bean); scene.add(holder);
  const hitProxy = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, 1.75, 10), new THREE.MeshBasicMaterial({ visible: false })); hitProxy.position.y = .87 * ROZMIAR; hitProxy.scale.setScalar(ROZMIAR); holder.add(hitProxy); bean.scale.setScalar(ROZMIAR * 1.5 / 1.62);   // postać ma w grze 1,62 m, a lobby było ustawiane pod 1,5 m: tu zostaje ta sama wielkość co dotąd
  let hopT = -1;
  // panel admina (wybór mapy lobby, statystyki) jest teraz osobny: admin.js, link z #admin – patrz lobby-ui.js
  bean.rotation.y = Math.PI;                 // model patrzy w -Z, kamera stoi na +Z

  // ---------- kamera i sterowanie ----------
  const lookAt = new THREE.Vector3();
  let camZ = 5.4;
  // poziom: ile dodatkowych miejsc musi zmieścić kadr. Każde kolejne płynnie poszerza widok; gdy jesteś sam, widok jest taki jak zawsze
  const FOV_NA_OSOBE = 2.5; let poziom = 0, fovBaza = 30, oddal = 0, odjazd = 0;
  // im więcej osób, tym szerszy kadr, kamera trochę dalej i patrzy niżej (nogi nad panelem gry). Przy samej postaci (o = 0) kadr jest taki jak zawsze
  const NIZEJ = .3, wejscie = (o) => 1 - Math.exp(-1.8 * o);
  function ustawKadr(k, o, x = 0, y = 1.2) { const g = wejscie(o); k.fov = fovBaza + o * FOV_NA_OSOBE; k.position.set(x, y, camZ + odjazd * g); k.lookAt(lookAt.x, lookAt.y - NIZEJ * g, lookAt.z); }
  function frameCamera() {
    camera.aspect = innerWidth / innerHeight;
    const portrait = camera.aspect < 0.8;
    fovBaza = LOBBY_MAP === 'hangar' ? (portrait ? 44 : 36) : (portrait ? 42 : 30); camera.fov = fovBaza + oddal * FOV_NA_OSOBE;
    camZ = LOBBY_MAP === 'hangar' ? (portrait ? 6.9 : 6.1) : (portrait ? 7.1 : 6.9);
    lookAt.set(0, portrait ? 1.2 : 1.0, 0);
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', frameCamera); frameCamera();
  // układ miejsc: taki, w którym mieści się ich najwięcej (nie pod panelem gry, nie za brzegiem ekranu, nie na kamieniach i krzakach), a z takich najluźniejszy i z najmniejszym odjazdem kamery.
  // Wszyscy stoją w równych odstępach w lekkim łuku (LUK: o ile głębiej stoi sąsiad gracza, skrajni 4 razy tyle), gracz nie jest wysunięty przed resztę.
  // Zależy tylko od okna, więc dodanie albo usunięcie bota nie przesuwa pozostałych
  const LUK = .22, MR = .59, KOLO = 1.25, rog = new THREE.Vector3(), dok = ui.querySelector('.lb-dock'), kamery = [0, 1, 2, 3, 4].map(() => new THREE.PerspectiveCamera());
  const przeszkody = [[-2.8, -2.2, .42], [3.4, -2.8, .6], [2.3, 1, .25], [-3.4, -3, .8], [4.2, -1.6, .8], [-2, -5.5, .8], [2.8, -6, .8]];   // [x, z, promień] z listy kamieni i krzaków wyżej
  function ulozMiejsca() {
    const d = dok.getBoundingClientRect(), W = innerWidth, H = innerHeight, M = 10;
    const px = (kam, x, z) => { rog.set(x, .05, z).project(kam); return [(rog.x * .5 + .5) * W, (-rog.y * .5 + .5) * H]; };
    const wKadrze = (kam, x, z) => { const a = px(kam, x - MR, z), b = px(kam, x + MR, z), n = px(kam, x, z + MR);
      return a[0] > M && b[0] < W - M && (b[0] < d.left - M || a[0] > d.right + M || n[1] < d.top - M); };
    // miejsce nr i pokazuje się przy poziomie co najmniej i, więc musi być dobre od tego kadru aż do najszerszego
    const wolne = ([x, z], i) => !przeszkody.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + MR) && wKadrze(kamery[i], x, z) && wKadrze(kamery[4], x, z);
    let naj = null;
    for (let od = 0; od <= 2.4; od += .1) { odjazd = od; kamery.forEach((k, i) => { k.aspect = camera.aspect; ustawKadr(k, i); k.updateProjectionMatrix(); k.updateMatrixWorld(); });
      // odstęp między środkami kółek co najmniej 1,25 m: kółka gracza i miejsca mają ten sam promień 0,59 (MR; z powiększeniem pod myszką 0,66), więc bliżej nachodziłyby na siebie
      for (let x = 1.4; x >= 1.25; x -= .05) { const uklad = miejsca.map((m) => { const n = m.rzad + 1; return [m.strona * x * n, -LUK * n * n]; }), ok = uklad.map(wolne);
        const ocena = ok.filter(Boolean).length * 100 + x * 4 - od * 2; if (!naj || ocena > naj.ocena) naj = { ocena, uklad, ok, od }; } }
    odjazd = naj.od; miejsca.forEach((m, i) => { m.ok = naj.ok[i]; m.g.position.x = naj.uklad[i][0]; m.g.position.z = naj.uklad[i][1]; });
    odswiezMiejsca();
  }
  // widać boty i jeden plus: na pierwszym wolnym miejscu
  function odswiezMiejsca() {
    const plusTu = miejsca.findIndex((m) => m.ok && !m.bot), ile = miejsca.filter((m) => m.bot).length, ostatni = miejsca.reduce((a, m, i) => m.bot ? i : a, 0);
    poziom = Math.max(ile, ostatni, plusTu);
    miejsca.forEach((m, i) => { const jest = m.ok && (m.bot || i === plusTu); if (jest && !m.g.visible) m.widac = m.k = 0; m.g.visible = jest; m.el.hidden = !jest; m.el.classList.toggle('zajete', !!m.bot); });
  }
  // plus: wchodzi bot w skinie, którego jest w lobby najmniej. Klik w bota: znika, a gdy za nim po tej samej stronie ktoś stoi, przechodzi na jego miejsce, żeby w środku nie zostawała luka
  const przodem = (x, z) => Math.atan2(-x, camZ - z);
  function idzDo(b, m) { const p = b.g.position, c = m.g.position; b.spacer = zaplanujSpacer({ x: p.x, z: p.z, yaw: b.g.rotation.y }, { x: c.x, z: c.z, yaw: przodem(c.x, c.z) }, b.bean.userData.stopy, b.bean.scale.x * .9, [b.bean.position.x, b.bean.position.z]); b.ts = -.1; }
  const boty = [];   // {g, bean, skin, jest, rosnie, m: miejsce, skad: z którego miejsca idzie, spacer: plan przejścia, ts: jego czas, faza}
  function przelaczBota(m) {
    if (!nowyBot || m.bot && m.bot.rosnie < 1) return;
    if (m.bot) {
      m.bot.jest = false; m.bot = null;
      const dalej = miejsca.find((n) => n.strona === m.strona && n.rzad > m.rzad && n.bot);
      if (dalej) { const b = m.bot = dalej.bot; dalej.bot = null; b.m = m; b.skad = dalej; idzDo(b, m); }
    } else {
      const ile = (id) => (id === wybrany ? 1 : 0) + boty.filter((b) => b.jest && b.skin === id).length, skin = SKINY.map((s) => s.id).reduce((a, b) => ile(b) < ile(a) ? b : a);
      let b = boty.find((b) => !b.jest && !b.rosnie);
      if (b) b.bean.userData.skin(skin);
      else { b = { g: new THREE.Group(), bean: nowyBot(skin), faza: 5 + boty.length * 7.3 }; b.bean.scale.setScalar(bean.scale.x); b.bean.rotation.y = Math.PI; b.bean.position.copy(bean.position); b.g.add(b.bean, blob.clone()); scene.add(b.g); boty.push(b); }
      const wychodzi = boty.find((n) => n.spacer && n.jest && n.skad === m);                                  // ktoś dopiero schodzi z tego miejsca: nowy pojawia się, gdy jest już wolne
      Object.assign(b, { skin, jest: true, rosnie: wychodzi ? -4 * Math.max(0, 1.5 - wychodzi.ts) : 0, m, spacer: null }); b.bean.userData.krok = null; m.bot = b;
    }
    odswiezMiejsca();
  }
  for (const m of miejsca) m.el.addEventListener('click', () => { if (active) przelaczBota(m); });
  addEventListener('resize', ulozMiejsca); new ResizeObserver(ulozMiejsca).observe(dok); ulozMiejsca();

  const canvas = renderer.domElement;
  let active = true, dragging = false, lastX = 0, rotY = 0, rotVel = 0, mx = 0, my = 0, cmx = 0, cmy = 0;
  let beanHover = false, hoverK = 0, downX = 0, downY = 0, moved = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const overBean = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera); return ray.intersectObject(hitProxy, false).length > 0; };
  canvas.addEventListener('pointerdown', e => { if (!active) return; dragging = true; lastX = downX = e.clientX; downY = e.clientY; moved = 0; try { canvas.setPointerCapture(e.pointerId); } catch {} });
  addEventListener('pointermove', e => {
    mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1;
    if (!active) return;
    beanHover = e.target === canvas && overBean(e); ui.classList.toggle('bean-hover', beanHover); plate.classList.toggle('hov', beanHover);
    if (!dragging) return;
    moved = Math.max(moved, Math.hypot(e.clientX - downX, e.clientY - downY));
    const dx = e.clientX - lastX; lastX = e.clientX; rotVel = dx * .012; rotY += rotVel;
  });
  addEventListener('pointerup', e => { if (dragging && active && moved < 6 && e.target === canvas && overBean(e)) { if (!(window.__fasolkaGate && window.__fasolkaGate())) openSkins(); hopT = 0; } dragging = false; });
  canvas.style.cursor = '';
  const syncCursor = () => { canvas.style.cursor = active && beanHover ? 'pointer' : ''; };

  const play = $('lb-play');
  play.addEventListener('click', () => { if (active && !uiApi.open) uiApi.requestPlay(); });

  // ---------- interfejs: menu, ustawienia, konto, portfel, stawki, losowanie mapy ----------
  uiApi = initLobbyUI({
    ui, $, lobbyMap: LOBBY_MAP, lobbyMaps: LOBBY_MAPS.map(m => m.id), isActive: () => active,
    // postacie w sklepie: ten sam wybór co w panelu skinów; model = postać do zdjęć i podglądu 3D (gra)
    skiny: pozuj && { lista: SKINY, model: pozuj, get: () => ({ id: wybrany, helm, cape: peleryna }), set: o => {
      if ('helm' in o) { helm = !!o.helm; store.set('bl-helm', helm ? '1' : '0'); } if ('cape' in o) { peleryna = !!o.cape; store.set('bl-cape', peleryna ? '1' : '0'); }
      const id = wybierzSkin(o.id || wybrany); if (o.id) store.set('bl-skin', id); hopT = 0; } },
    getMode: () => mode.id,
    setName: (n, vip) => { plateName.textContent = n; plateName.classList.toggle('vip-nick', !!vip); },   // vip: złoty nick z poświatą (vip.js)
    play: (id, opts) => { if (active) onPlay(id, opts); },
    refresh: () => renderMode(),
  });

  // ---------- pętla ----------
  const head = new THREE.Vector3();
  // bryła głowy: jej środek wyznacza miejsce napisu z nickiem
  const glowa = (bean.userData.hits || []).find((h) => h.userData.head), srodekGlowy = new THREE.Vector3();
  if (glowa) { glowa.geometry.computeBoundingBox(); glowa.geometry.boundingBox.getCenter(srodekGlowy); }
  let t = 0;
  const state = { wave: 0, dragging: false };
  function update(dt) {
    t += dt;
    if (!dragging) { rotVel *= .93; rotY += rotVel; rotY += (Math.sin(t * .35) * .3 - rotY) * .008; }
    holder.rotation.y = rotY;
    state.dragging = dragging;                    // state.wave zostaje 0: postać nie macha
    animate(bean, t, dt, state);
    hoverK = THREE.MathUtils.damp(hoverK, beanHover ? 1 : !skinPanel.hidden ? .35 : 0, 10, dt); syncCursor();
    bean.userData.mats.skin.userData.U.uRim.value = hoverK * (.75 + .25 * Math.sin(t * 6));   // poświata, gdy kursor jest na postaci
    ring.rotation.z = t * .6; ring.scale.setScalar(1 + hoverK * (.08 + .03 * Math.sin(t * 6)));
    ringM.opacity = (.55 + .45 * hoverK) * (.9 + .1 * Math.sin(t * 23) * Math.sin(t * 3.1)); discM.opacity = .25 + .3 * hoverK; disc.scale.set(1, 1 + hoverK * .6, 1); disc.position.y = .27 * (1 + hoverK * .6);
    if (hopT >= 0) { hopT += dt * 2.8; const k = Math.min(hopT, 1); holder.position.y = Math.sin(k * Math.PI) * .35; if (hopT >= 1) { hopT = -1; holder.position.y = 0; } }

    cmx = THREE.MathUtils.damp(cmx, mx, 2.5, dt); cmy = THREE.MathUtils.damp(cmy, my, 2.5, dt);
    if (Math.abs(oddal - (poziom)) > .0005) { oddal = THREE.MathUtils.damp(oddal, poziom, 2.4, dt); camera.fov = fovBaza + oddal * FOV_NA_OSOBE; camera.updateProjectionMatrix(); }
    ustawKadr(camera, oddal, cmx * .35, 1.2 - cmy * .1);

    envUpdate(t, dt);

    renderer.render(scene, camera);

    // miejsca z plusem i boty; przycisk leży dokładnie na kręgu z plusem albo na całej postaci bota
    for (const b of boty) { const { x, z } = b.m.g.position;
      b.rosnie = b.jest ? Math.min(1, b.rosnie + dt * 4) : Math.max(0, b.rosnie - dt * 7); b.g.visible = b.m.ok && b.rosnie > 0; if (!b.g.visible) { if (!b.jest) b.spacer = b.bean.userData.krok = null; continue; }
      b.g.scale.setScalar(Math.max(1 - Math.pow(1 - b.rosnie, 3), .001));
      if (b.spacer) { b.ts += Math.min(dt, .05); const s = b.spacer.wChwili(Math.max(0, b.ts)); b.g.position.set(s.x, 0, s.z); b.g.rotation.y = s.yaw; b.bean.userData.krok = s.krok; if (b.ts >= b.spacer.T) b.spacer = b.bean.userData.krok = null; }
      if (!b.spacer) { b.g.position.set(x, 0, z); b.g.rotation.y = przodem(x, z); }
      animate(b.bean, t + b.faza, dt, state); b.bean.userData.mats.skin.userData.U.uRim.value = b.jest ? b.m.k * .75 : 0; }
    for (const m of miejsca) { const { x, z } = m.g.position, i = miejsca.indexOf(m);
      m.pelne = Math.max(0, Math.min(1, m.pelne + dt * (m.bot ? 4 : -7)));
      if (!m.g.visible) continue;
      m.widac = THREE.MathUtils.damp(m.widac, 1, 3, dt); m.k = THREE.MathUtils.damp(m.k, m.el.matches(':hover,:focus-visible') ? 1 : 0, 10, dt);
      const pod = 1 + m.k * (.08 + .03 * Math.sin(t * 6)); m.tlo.rotation.z = t * .6; m.g.scale.setScalar(KOLO * pod);
      m.plus.visible = m.pelne < 1;
      { const jas = (.55 + .45 * m.k) * (.9 + .1 * Math.sin(t * 23) * Math.sin(t * 3.1)), w = m.widac * (1 - m.pelne), U = m.plus.userData; m.tlo.material.opacity = jas * m.widac;
        // spokojnie, na poziomie jasności linii kółka: jaśniejszy plus (.75 / .27 / .67 w spoczynku) ściągał na siebie cały wzrok w lobby
        U.linia.material.opacity = (.26 + .44 * jas) * w; U.srodek.material.opacity = (.05 + .16 * jas) * w; U.blask.material.opacity = (.04 + .4 * jas) * w; }
      // plus unosi się i opada, kołysze się wokół pionu (zawsze mniej więcej przodem do kamery) i wyrasta przy pojawieniu.
      // Pod myszką kółko rośnie i tętni (pod), a plus jest jego dzieckiem: bez dzielenia przez pod podskakiwał o kilka centymetrów i drgał razem z kółkiem. Teraz zostaje w miejscu i tylko łagodnie rośnie
      m.plus.scale.setScalar(Math.max(.001, (1 + .06 * m.k) * m.widac * (1.5 - .5 * m.widac) * (1 - m.pelne)) / pod);
      m.plus.position.y = (PLUS_Y + PLUS_LOT * Math.sin(t * 1.7 + i * 1.3)) / 1.25 / pod; m.plus.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z) + .42 * Math.sin(t * .85 + i * 2.1);
      const ekran = (a, b, y = ZIEMIA) => { head.set(a, y, b).project(camera); return [(head.x * .5 + .5) * innerWidth, (-head.y * .5 + .5) * innerHeight]; };
      const R = m.bot ? .36 : MR, l = ekran(x - R, z), p = ekran(x + R, z), g = ekran(x, z, m.bot ? 1.5 * ROZMIAR + .04 : PLUS_Y + PLUS_R + PLUS_LOT + .05), n = ekran(x, z + MR);
      m.el.style.width = p[0] - l[0] + 'px'; m.el.style.height = n[1] - g[1] + 'px'; m.el.style.transform = `translate(${l[0]}px,${g[1]}px)`; }

    // tabliczka z nickiem nad głową
    // w poziomie dokładnie nad głową (postać przenosi ciężar z nogi na nogę i się obraca), w pionie na stałej wysokości, żeby napis nie podskakiwał
    head.set(0, 1.5 * ROZMIAR + .17 + (helm ? .05 : 0), 0); holder.localToWorld(head);   // hełm wystaje nad głowę, więc tabliczka idzie trochę wyżej
    if (glowa) { const y = head.y; glowa.updateWorldMatrix(true, false); glowa.localToWorld(head.copy(srodekGlowy)); head.y = y; }
    head.project(camera);
    plate.style.transform = `translate(${(head.x * .5 + .5) * innerWidth}px,${(-head.y * .5 + .5) * innerHeight}px) translate(-50%,-100%)`;
  }

  function show() { active = true; ui.classList.remove('lb-hidden'); uiApi.onShow(); }
  function hide() { active = false; dragging = false; beanHover = false; picker.hidden = true; skinPanel.hidden = true; uiApi.closeAll(); canvas.style.cursor = ''; ui.classList.add('lb-hidden'); }

  return { scene, camera, boty, update, show, hide, get active() { return active; }, get mode() { return mode.id; }, ui };
}
