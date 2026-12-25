// Ziarek, maskotka BEANLADEN: ziarno kawy w butach. Własna postać gry (model: narzedzia/rzezba-ziarka.mjs).
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { wczytajModel, zbudujBohatera } from './bohater.js';
import SRC from './ziarek-glb.js';

const OBRYS = { px: 0.0021, cien: [0.0008, 0.0092], pxMin: 0.0008, odsun: [0, 0], prog: 0.93, wglab: 1.6, wglabD: 0.15 };
const KONTUR = '#38200f', SKORA = '#cf8f4e', POWIEKA = '#b3743a';
const CIOSY = [['head', [0, 0.06, 0], 0.142, true], ['spine_02', 'neck_01', 0.105], ['pelvis', 'spine_02', 0.098]];
for (const s of ['_r', '_l']) CIOSY.push(['upperarm' + s, 'lowerarm' + s, 0.045], ['lowerarm' + s, 'hand' + s, 0.040], ['hand' + s, 'middle_02' + s, 0.036], ['thigh' + s, 'calf' + s, 0.054], ['calf' + s, 'foot' + s, 0.048], ['foot' + s, 'ball' + s, 0.050]);

// malowanie według miejsca na ciele (metry modelu): kremowy brzuch, ciemne buty z jasną podeszwą
const lin = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
const MALOWANIE = `
{ float e = 0.0025; vec3 k = diffuseColor.rgb;
  float br = length(vec2(vR.x / 0.067, (vR.y - 1.045) / 0.150)); if (vR.z < 0.0) k = mix(${lin('#f3dcae')}, k, smoothstep(0.97, 1.0, br));
  k = mix(${lin('#5a3420')}, k, smoothstep(0.135 - e, 0.135 + e, vR.y)); k = mix(${lin('#e9cf9d')}, k, smoothstep(0.020 - e, 0.020 + e, vR.y));
  diffuseColor.rgb = k; }`;

function rysujTwarz() {                                           // 1024 x 1150 px na płatek 23,6 x 26,5 cm
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1150; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round';
  for (const k of [-1, 1]) {
    const ex = 512 + k * 178, ey = 400, rx = 128, ry = 158, oko = () => { x.beginPath(); x.ellipse(ex, ey, rx, ry, k * 0.06, 0, 7); };
    x.save(); oko(); x.clip(); x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 1024, 1150);
    x.fillStyle = '#4f8f3a'; x.beginPath(); x.ellipse(ex - k * 26, ey + 24, 74, 84, 0, 0, 7); x.fill();
    x.fillStyle = '#17120d'; x.beginPath(); x.ellipse(ex - k * 26, ey + 24, 42, 50, 0, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(ex - k * 26 + 24, ey - 4, 19, 0, 7); x.fill();
    const py = ey - (k < 0 ? 62 : 38); x.fillStyle = POWIEKA; x.fillRect(ex - 200, ey - 260, 400, py - ey + 260); x.strokeStyle = KONTUR; x.lineWidth = 15; x.beginPath(); x.moveTo(ex - 170, py + k * 12); x.lineTo(ex + 170, py - k * 12); x.stroke(); x.restore();
    oko(); x.strokeStyle = KONTUR; x.lineWidth = 15; x.stroke();
    x.lineWidth = 34; x.beginPath(); if (k < 0) { x.moveTo(ex - 104, 206); x.quadraticCurveTo(ex, 142, ex + 104, 196); } else { x.moveTo(ex - 104, 222); x.quadraticCurveTo(ex + 10, 186, ex + 108, 196); } x.stroke();
  }
  // zawadiacki półuśmiech z jednym zębem
  x.fillStyle = '#fffdf2'; x.strokeStyle = KONTUR; x.lineWidth = 11; x.beginPath(); x.moveTo(604, 818); x.lineTo(612, 868); x.quadraticCurveTo(640, 884, 664, 858); x.lineTo(668, 794); x.closePath(); x.fill(); x.stroke();
  x.lineWidth = 19; x.beginPath(); x.moveTo(330, 778); x.bezierCurveTo(430, 860, 620, 852, 734, 724); x.stroke();
  x.lineWidth = 15; x.beginPath(); x.moveTo(706, 700); x.quadraticCurveTo(752, 706, 766, 752); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t;
}

const ZIAREK = { src: SRC, ciosy: CIOSY, glowaY: 0.170, skora: SKORA, swiatlo: [0.07, 0.04, 0.02], kontur: KONTUR, obrys: OBRYS, dodatki: () => [], malowanie: MALOWANIE };
// model i rysunek twarzy są wspólne dla wszystkich Ziarków, każdy ma własny szkielet i materiał
let wzor = null, buzia = null;
export const wczytajZiarka = async () => { wzor = wzor || await wczytajModel(SRC); };
export const nowyZiarek = (zmiany) => zbudujBohatera({ ...ZIAREK, twarz: () => buzia || (buzia = rysujTwarz()), ...zmiany }, clone(wzor));   // dopiero po wczytajZiarka()
export const createZiarek = async (zmiany) => { await wczytajZiarka(); return nowyZiarek(zmiany); };
