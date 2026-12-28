// Ziarek, maskotka BEANLADEN: ziarno kawy w butach. Własna postać gry (model: narzedzia/rzezba-ziarka.mjs).
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { wczytajModel, zbudujBohatera, dodajSkret } from './bohater.js';
import { nowyHelm } from './helm.js';
import { nowaPeleryna } from './peleryna.js';
import SRC from './ziarek-glb.js';

const OBRYS = { px: 0.0021, cien: [0.0008, 0.0092], pxMin: 0.0008, odsun: [0, 0], prog: 0.93, wglab: 1.6, wglabD: 0.15 };
const CIOSY = [['head', [0, 0.06, 0], 0.142, true], ['spine_02', 'neck_01', 0.105], ['pelvis', 'spine_02', 0.098]];
for (const s of ['_r', '_l']) CIOSY.push(['upperarm' + s, 'lowerarm' + s, 0.045], ['lowerarm' + s, 'hand' + s, 0.040], ['hand' + s, 'middle_02' + s, 0.036], ['thigh' + s, 'calf' + s, 0.054], ['calf' + s, 'foot' + s, 0.048], ['foot' + s, 'ball' + s, 0.050]);

// malowanie według miejsca na ciele (metry modelu): owalny brzuch, skarpeta, but, podeszwa; kolory przychodzą ze skina
const WZORY = 'uniform vec3 uBrzuch, uButy, uPodeszwa, uSkarpeta;\nuniform float uSkarpetaY;';
const MALOWANIE = `
{ float e = 0.0025; vec3 k = diffuseColor.rgb;
  float br = length(vec2(vR.x / 0.067, (vR.y - 1.045) / 0.150)); if (vR.z < 0.0) k = mix(uBrzuch, k, smoothstep(0.97, 1.0, br));
  k = mix(uSkarpeta, k, smoothstep(uSkarpetaY - e, uSkarpetaY + e, vR.y));
  k = mix(uButy, k, smoothstep(0.135 - e, 0.135 + e, vR.y)); k = mix(uPodeszwa, k, smoothstep(0.020 - e, 0.020 + e, vR.y));
  diffuseColor.rgb = k; }`;
const noweKolory = () => ({ uBrzuch: { value: new THREE.Color() }, uButy: { value: new THREE.Color() }, uPodeszwa: { value: new THREE.Color() }, uSkarpeta: { value: new THREE.Color() }, uSkarpetaY: { value: 0 } });

// ---- skiny: to samo ciało, ruch i kontur; różnią się kolorami, butami i twarzą ----
// skora, brzuch, buty, podeszwa, skarpeta (do wysokości skarpetaY w metrach modelu, 0 = bez skarpet), kontur, swiatlo = delikatna poświata, żeby cień nie był czarny
// twarz: powieka (kolor), teczowka, powieki [lewa, prawa] = wysokość nad środkiem oka w px (mniej = bardziej przymknięte), skos powieki, brwi, usta
export const SKINY = [
  { id: 'ziarek', nazwa: 'Ziarek', skora: '#cf8f4e', brzuch: '#f3dcae', buty: '#5a3420', podeszwa: '#e9cf9d', skarpeta: '#ffffff', skarpetaY: 0, kontur: '#38200f', swiatlo: [0.07, 0.04, 0.02],
    powieka: '#b3743a', teczowka: '#4f8f3a', powieki: [62, 38], skos: 12, brwi: brwiCwane, usta: ustaZab },
  { id: 'mietek', nazwa: 'Miętek', skora: '#55dfb0', brzuch: '#e9f7d3', buty: '#263a5e', podeszwa: '#f1efe4', skarpeta: '#ffffff', skarpetaY: 0, kontur: '#10352f', swiatlo: [0.02, 0.11, 0.09],
    powieka: '#38b389', teczowka: '#8a5427', powieki: [12, 12], skos: -8, brwi: brwiLuz, usta: ustaLuz },
  { id: 'malinek', nazwa: 'Malinek', skora: '#ee5f9c', brzuch: '#ffd6cc', buty: '#f4efe6', podeszwa: '#7c2745', skarpeta: '#ffc94d', skarpetaY: 0.185, kontur: '#4a1026', swiatlo: [0.07, 0.02, 0.07],
    powieka: '#c9437c', teczowka: '#3a6fc4', powieki: [122, 122], skos: 0, brwi: brwiWesole, usta: ustaSmiech },
];
// Dodatki do skina dopisuje się do identyfikatora po plusie: 'mietek+helm' to Miętek w hełmie. Jeden napis wędruje wszędzie tam, gdzie skin (lobby, serwer, inni gracze), więc serwer nie wymaga zmian.
export const HELM = '+helm', PELERYNA = '+cape';
const DODATKI = [['helm', nowyHelm], ['cape', nowaPeleryna]];   // nazwa po plusie i funkcja, która zakłada dodatek na postać
export const maDodatek = (id, nazwa) => String(id || '').split('+').includes(nazwa);
export const skinO = (id) => { const baza = String(id || '').split('+')[0]; return SKINY.find((s) => s.id === baza) || SKINY[0]; };   // nieznany albo pusty identyfikator = Ziarek

// brwi: k = -1 lewa, 1 prawa; ex = środek oka
function brwiCwane(x, k, ex) { if (k < 0) { x.moveTo(ex - 104, 206); x.quadraticCurveTo(ex, 142, ex + 104, 196); } else { x.moveTo(ex - 104, 222); x.quadraticCurveTo(ex + 10, 186, ex + 108, 196); } }
function brwiLuz(x, k, ex) { x.moveTo(ex - k * 96, 200); x.quadraticCurveTo(ex + k * 6, 172, ex + k * 108, 212); }
function brwiWesole(x, k, ex) { x.moveTo(ex - k * 92, 176); x.quadraticCurveTo(ex + k * 10, 104, ex + k * 106, 184); }
// zawadiacki półuśmiech z jednym zębem
function ustaZab(x) {
  x.fillStyle = '#fffdf2'; x.lineWidth = 11; x.beginPath(); x.moveTo(604, 818); x.lineTo(612, 868); x.quadraticCurveTo(640, 884, 664, 858); x.lineTo(668, 794); x.closePath(); x.fill(); x.stroke();
  x.lineWidth = 19; x.beginPath(); x.moveTo(330, 778); x.bezierCurveTo(430, 860, 620, 852, 734, 724); x.stroke();
  x.lineWidth = 15; x.beginPath(); x.moveTo(706, 700); x.quadraticCurveTo(752, 706, 766, 752); x.stroke();
}
// spokojny uśmiech jednym kącikiem
function ustaLuz(x) {
  x.lineWidth = 19; x.beginPath(); x.moveTo(372, 790); x.bezierCurveTo(470, 822, 590, 818, 690, 742); x.stroke();
  x.lineWidth = 15; x.beginPath(); x.moveTo(664, 722); x.quadraticCurveTo(706, 728, 718, 768); x.stroke();
}
// szeroki otwarty uśmiech: zęby u góry, język na dole
function ustaSmiech(x) {
  const usta = () => { x.beginPath(); x.moveTo(330, 716); x.quadraticCurveTo(512, 772, 694, 716); x.bezierCurveTo(684, 872, 600, 938, 512, 938); x.bezierCurveTo(424, 938, 340, 872, 330, 716); x.closePath(); };
  x.save(); usta(); x.clip(); x.fillStyle = '#5a1328'; x.fillRect(300, 680, 430, 280); x.fillStyle = '#ff8a94'; x.beginPath(); x.ellipse(512, 938, 116, 74, 0, 0, 7); x.fill();
  x.fillStyle = '#fffdf6'; x.beginPath(); x.moveTo(320, 690); x.lineTo(704, 690); x.lineTo(690, 762); x.quadraticCurveTo(512, 822, 334, 762); x.closePath(); x.fill(); x.restore();
  usta(); x.lineWidth = 19; x.stroke();
}

export function rysujTwarz(s) {                                   // 1024 x 1150 px na płatek 23,6 x 26,5 cm
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1150; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round';
  for (const k of [-1, 1]) {
    const ex = 512 + k * 178, ey = 400, rx = 128, ry = 158, oko = () => { x.beginPath(); x.ellipse(ex, ey, rx, ry, k * 0.06, 0, 7); };
    x.save(); oko(); x.clip(); x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 1024, 1150);
    x.fillStyle = s.teczowka; x.beginPath(); x.ellipse(ex - k * 26, ey + 24, 74, 84, 0, 0, 7); x.fill();
    x.fillStyle = '#17120d'; x.beginPath(); x.ellipse(ex - k * 26, ey + 24, 42, 50, 0, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(ex - k * 26 + 24, ey - 4, 19, 0, 7); x.fill();
    const py = ey - s.powieki[k < 0 ? 0 : 1], sk = k * s.skos; x.fillStyle = s.powieka; x.fillRect(ex - 200, ey - 260, 400, py - ey + 260); x.strokeStyle = s.kontur; x.lineWidth = 15; x.beginPath(); x.moveTo(ex - 170, py + sk); x.lineTo(ex + 170, py - sk); x.stroke(); x.restore();
    oko(); x.strokeStyle = s.kontur; x.lineWidth = 15; x.stroke();
    x.lineWidth = 34; x.beginPath(); s.brwi(x, k, ex); x.stroke();
  }
  x.strokeStyle = s.kontur; s.usta(x); return c;
}
const buzie = {};                                                  // jeden rysunek twarzy na skin, wspólny dla wszystkich postaci
export function twarzSkina(id) {
  const s = skinO(id); if (buzie[s.id]) return buzie[s.id];
  const t = buzie[s.id] = new THREE.CanvasTexture(rysujTwarz(s)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t;
}
// zmienia wygląd gotowej postaci: same kolory i obrazek twarzy, bez nowego modelu i bez kompilacji shadera
export function ustawSkin(H, id) {
  const s = skinO(id), { mat, obrys, twarz, swiatlo, kolory: k } = H.czesci;
  // dodatki (hełm, peleryna): budowane dopiero przy pierwszym założeniu, potem tylko pokazywane i chowane; ręce z widoku z oczu (bezDodatkow) ich nie mają
  if (!H.bezDodatkow) for (const [nazwa, nowy] of DODATKI) { const jest = maDodatek(id, nazwa), D = H.dodatki || (H.dodatki = {}); if (jest && !D[nazwa]) D[nazwa] = nowy(H, OBRYS); const d = D[nazwa]; if (d) d.siatka.visible = d.kontur.visible = d.jest = jest; }
  if (H.skin === s.id) return; H.skin = s.id;
  mat.color.set(s.skora); obrys.material.color.set(s.kontur); twarz.material.map = twarzSkina(s.id); s.swiatlo.forEach((v, i) => { swiatlo[i] = v; }); mat.emissive.setRGB(...swiatlo);
  k.uBrzuch.value.set(s.brzuch); k.uButy.value.set(s.buty); k.uPodeszwa.value.set(s.podeszwa); k.uSkarpeta.value.set(s.skarpeta); k.uSkarpetaY.value = s.skarpetaY;
}

const ZIAREK = { src: SRC, ciosy: CIOSY, glowaY: 0.170, skora: SKINY[0].skora, kontur: SKINY[0].kontur, obrys: OBRYS, dodatki: () => [], malowanie: MALOWANIE, wzory: WZORY };
// ---- krępa sylwetka przeciwników w meczu: chudy Ziarek z daleka był kreską. Ta sama siatka wypchnięta wzdłuż normalnych (metry modelu), wspólna dla wszystkich;
// głowa, dłonie i stopy zostają, więc chwyt broni, twarz i hełm się nie zmieniają. Bryły trafień grubieją tak samo.
const GRUBOSC = [[/^(pelvis|spine)/, 0.036], [/^clavicle/, 0.026], [/^neck/, 0.014], [/^thigh/, 0.026], [/^calf/, 0.020], [/^upperarm/, 0.022], [/^lowerarm/, 0.015]];
const ile = (n) => { const g = GRUBOSC.find(([r]) => r.test(n)); return g ? g[1] : 0; };
const CIOSY_KREPE = CIOSY.map(([a, b, r, head]) => [a, b, r + ile(a), head]), OBRYS_KREPY = { ...OBRYS, px: 0.0027 };
let krepa = null;
function pogrub(H) {
  const { skin, obrys } = H.czesci;
  if (!krepa) {
    const g = krepa = skin.geometry.clone(), p = g.attributes.position, n = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, d = skin.skeleton.bones.map((b) => ile(b.name));
    for (let i = 0; i < p.count; i++) { let w = 0; for (const k of ['X', 'Y', 'Z', 'W']) w += d[si['get' + k](i)] * sw['get' + k](i); p.setXYZ(i, p.getX(i) + n.getX(i) * w, p.getY(i) + n.getY(i) * w, p.getZ(i) + n.getZ(i) * w); }
  }
  skin.geometry = obrys.geometry = krepa; H.krepy = ile;
}

// model i rysunki twarzy są wspólne dla wszystkich postaci, każda ma własny szkielet, materiał i kolory
let wzor = null;
export const wczytajZiarka = async () => { wzor = wzor || dodajSkret(await wczytajModel(SRC)); };
// dopiero po wczytajZiarka(); zmiany.skin = identyfikator skina, zmiany.krepy = sylwetka przeciwnika w meczu
export const nowyZiarek = (zmiany = {}) => { const H = zbudujBohatera({ ...ZIAREK, swiatlo: [...SKINY[0].swiatlo], kolory: noweKolory(), twarz: () => twarzSkina(zmiany.skin), ...(zmiany.krepy ? { ciosy: CIOSY_KREPE, obrys: OBRYS_KREPY } : {}), ...zmiany }, clone(wzor)); if (zmiany.krepy) pogrub(H); ustawSkin(H, zmiany.skin); return H; };
export const createZiarek = async (zmiany) => { await wczytajZiarka(); return nowyZiarek(zmiany); };
