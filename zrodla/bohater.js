// Bohater: smukły niebieski ludek w kreskówkowym stylu, gładka siatka z pełnym szkieletem (52 kości, nazwy jak w Unreal/Fortnite). Na razie stoi tylko na mapie Test.
// Model: bohater-glb.js (tworzy go narzedzia/rzezba-bohatera.mjs). Kości: hero.bones.upperarm_r, hero.bones.spine_02 itd.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import SRC from './bohater-glb.js';

const WZROST = 1.62, SKALA = WZROST / 1.8;                       // wzrost w grze (reszta postaci ma podobny)
// luźna poza stojąca: ręce wzdłuż ciała, lekko ugięte łokcie i palce, stopy oparte płasko
const POZA = { upperarm: [0.05, 0, -0.55], lowerarm: [0.22, 0, -0.06], hand: [0.03, 0, -0.04], index_01: [0, 0, -0.10], middle_01: [0, 0, -0.16], ring_01: [0, 0, -0.22], pinky_01: [0, 0, -0.28], index_02: [0, 0, -0.18], middle_02: [0, 0, -0.22], ring_02: [0, 0, -0.26], pinky_02: [0, 0, -0.30] };
// bryły trafień: kość, koniec (kość albo przesunięcie w metrach modelu), promień
const CIOSY = [['head', [0, 0.03, 0], 0.168, true], ['spine_02', 'neck_01', 0.095], ['pelvis', 'spine_02', 0.120]];
for (const s of ['_r', '_l']) CIOSY.push(['upperarm' + s, 'lowerarm' + s, 0.040], ['lowerarm' + s, 'hand' + s, 0.036], ['hand' + s, 'middle_02' + s, 0.036], ['thigh' + s, 'calf' + s, 0.045], ['calf' + s, 'foot' + s, 0.045], ['foot' + s, 'ball' + s, 0.038]);

const SKORA = '#66dcff', SWIATLO = [0.02, 0.10, 0.14], KONTUR = '#123a55', WLOSY = '#f07a1c';
// rysunek twarzy (1024 x 939 px na płatek 30 x 27,5 cm): oczy, brwi i szeroki uśmiech
function rysujTwarz() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 939; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round';
  for (const k of [-1, 1]) {
    const ex = 512 + k * 98, ey = 318; x.fillStyle = '#0c0f14'; x.beginPath(); x.ellipse(ex, ey, 50, 56, 0, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(ex + 12, ey - 14, 18, 0, 7); x.fill();
    x.strokeStyle = KONTUR; x.lineWidth = 13; x.beginPath(); x.moveTo(ex - 52, ey - 100 + (k < 0 ? 6 : 14)); x.quadraticCurveTo(ex, ey - 142, ex + 52, ey - 100 + (k < 0 ? 14 : 6)); x.stroke();
  }
  const usta = () => { x.beginPath(); x.moveTo(170, 478); x.quadraticCurveTo(512, 610, 854, 478); x.bezierCurveTo(872, 640, 730, 796, 512, 796); x.bezierCurveTo(294, 796, 152, 640, 170, 478); x.closePath(); };
  x.save(); usta(); x.clip(); x.fillStyle = '#5a0f1c'; x.fillRect(0, 0, 1024, 939);
  x.fillStyle = '#e2475c'; x.beginPath(); x.ellipse(540, 800, 150, 92, -0.08, 0, 7); x.fill();
  x.fillStyle = '#fffdf2'; x.strokeStyle = '#3a0a14'; x.lineWidth = 6;
  const zab = (px, py, w, h) => { x.beginPath(); x.moveTo(px - w, py - 40); x.lineTo(px - w, py + h * 0.35); x.quadraticCurveTo(px - w * 0.9, py + h, px, py + h); x.quadraticCurveTo(px + w * 0.9, py + h, px + w, py + h * 0.35); x.lineTo(px + w, py - 40); x.closePath(); x.fill(); x.stroke(); };
  for (let i = -3; i <= 3; i++) { const px = 512 + i * 88, t = (px - 170) / 684; zab(px, 478 + 264 * t * (1 - t), 40, 62 - Math.abs(i) * 5); }                 // górny rząd zębów wzdłuż wargi
  x.restore(); usta(); x.strokeStyle = KONTUR; x.lineWidth = 14; x.stroke();
  x.lineWidth = 12; for (const k of [-1, 1]) { x.beginPath(); x.moveTo(512 + k * 352, 440); x.quadraticCurveTo(512 + k * 392, 480, 512 + k * 366, 530); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t;
}
// kontur jak w kreskówce: ta sama siatka wypchnięta wzdłuż normalnych, rysowana od środka; w zagłębieniach (pachy, szyja) zanika
// o.px: stała grubość na ekranie, taka sama na całym ciele i w każdym widoku (część wysokości obrazu; 0.002 = 2 piksele z 1000), niezależna od zbliżenia kamery i skali postaci; o.cien: [najcieńszy, najgrubszy] w jednostkach modelu: po dojściu do najgrubszego kreska nie rośnie, więc z daleka maleje razem z postacią;
// o.pxMin: najcieńsza kreska na ekranie (część wysokości obrazu), żeby kontur dalekiej postaci się nie rwał;
// o.min: ile konturu zostaje w zagłębieniach (0 = znika); o.dal: grubość rośnie z odległością (metry na metr), więc kreska ma na ekranie stałą szerokość i nie rwie się z daleka;
// o.dlon: od tego |x| modelu (dłonie) kontur zostaje cienki, żeby palce się nie zlewały (o.dlonG: [przyrost z odległością, najcieńszy, najgrubszy]); o.odsun: odsunięcie w głębi (duże chowa kontur za podłogą i kreska się rwie);
// o.prog: jak głęboką część otoczki wolno rysować (materiał BackSide ma odwróconą normalną: 0 = sama krawędź, 1 = cała); za niski próg zostawia szczelinę między ciałem a grubą kreską;
// o.wglab: kontur cofnięty od kamery o tę część swojej grubości, żeby w zgięciach (kolano, pachwina) nie wystawały z ciała postrzępione ząbki; o.wglabD: to samo dla dłoni (mało, żeby linie między palcami były pełne)
export const kontur = (gr, kol = KONTUR, o = {}) => { const m = new THREE.MeshBasicMaterial({ color: kol, side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: o.odsun ? o.odsun[0] : 3, polygonOffsetUnits: o.odsun ? o.odsun[1] : 60 }); m.onBeforeCompile = (s) => { s.vertexShader = o.px ? s.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
// odległość od kamery liczona po ustawieniu kości, więc grubość zgadza się też dla uniesionych rąk
float ekran = -(modelViewMatrix * vec4(transformed, 1.0)).z * 2.0 / projectionMatrix[1][1] / length(modelViewMatrix[0].xyz);
float grub = max(clamp(ekran * ${o.px.toFixed(6)}, ${o.cien[0].toFixed(4)}, ${o.cien[1].toFixed(4)}), ekran * ${(o.pxMin || 0).toFixed(6)});
transformed += normalize(objectNormal) * grub;`) : s.vertexShader.replace('#include <begin_vertex>', `float grub = ${gr.toFixed(4)};\n${o.dal ? `grub = clamp(-(modelViewMatrix * vec4(position, 1.0)).z * ${o.dal.toFixed(4)}, grub, 0.05);\n` : ''}${o.dlon ? `grub = mix(grub, ${o.dlonG ? `clamp(-(modelViewMatrix * vec4(position, 1.0)).z * ${o.dlonG[0].toFixed(4)}, ${o.dlonG[1].toFixed(4)}, ${o.dlonG[2].toFixed(4)})` : 'min(grub, 0.0042)'}, smoothstep(${(o.dlon - 0.02).toFixed(3)}, ${(o.dlon + 0.02).toFixed(3)}, abs(position.x)));\n` : ''}#ifdef USE_SKINNING\ngrub *= mix(${(o.min || 0).toFixed(2)}, 1.0, smoothstep(0.62, 0.86, color.g));\n#endif\nvec3 transformed = position + normalize(normal) * grub;`);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n#ifdef USE_SKINNING\nattribute vec4 color;\n#endif\nvarying vec3 vKN, vKV;').replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_SKINNING\nvKN = transformedNormal;\n#else\nvKN = normalMatrix * normal;\n#endif\nvKV = -mvPosition.xyz;' + (o.wglab ? '\nmvPosition.xyz += normalize(mvPosition.xyz) * grub * ' + (o.wglabD == null ? o.wglab.toFixed(2) : `mix(${o.wglab.toFixed(2)}, ${o.wglabD.toFixed(2)}, smoothstep(0.450, 0.490, abs(position.x)))`) + ';\ngl_Position = projectionMatrix * mvPosition;' : ''));
  // kontur tylko tam, gdzie powierzchnia odwraca się od kamery: nic ciemnego nie przebija przez skórę
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKN, vKV;').replace('void main() {', 'void main() {\nif (dot(normalize(vKN), normalize(vKV)) > ' + (o.prog || 0.42).toFixed(2) + ') discard;'); }; m.customProgramCacheKey = () => 'kontur' + gr + JSON.stringify(o); return m; };

function czuprynka(bones, ton) {                                  // kilka pomarańczowych kosmyków na czubku głowy
  const wl = new THREE.MeshToonMaterial({ color: WLOSY, gradientMap: ton }), wk = kontur(0.10), kos = new THREE.SphereGeometry(1, 14, 10), obr = [];
  for (const [a, t, l] of [[0, 0, 0.046], [0.4, 0.75, 0.042], [1.65, 0.8, 0.044], [2.9, 0.75, 0.042], [4.15, 0.8, 0.044], [5.4, 0.75, 0.042]]) for (const m of [wl, wk]) {
    const h = new THREE.Mesh(kos, m), o = new THREE.Vector3(Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t)); h.scale.set(0.019, l, 0.019); h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), o);
    h.position.set(0, 0.326, 0).addScaledVector(o, l * 0.75); h.castShadow = m === wl; bones.head.add(h); if (m === wk) obr.push(h);
  }
  return obr;                                                    // same kontury (znikają w podglądzie kości)
}
// wygląd: model, kolory, twarz i dodatki; szkielet, trafienia i ruch są wspólne dla wszystkich bohaterów
const NIEBIESKI = { src: SRC, ciosy: CIOSY, glowaY: 0.165, skora: SKORA, swiatlo: SWIATLO, kontur: KONTUR, twarz: rysujTwarz, dodatki: czuprynka, malowanie: '' };

export async function wczytajModel(SRC) {
  const buf = SRC.length < 4096 ? await (await fetch(SRC)).arrayBuffer() : Uint8Array.from(atob(SRC), (c) => c.charCodeAt(0)).buffer;   // adres pliku (zwykły build) albo base64
  const g = await new Promise((ok, err) => new GLTFLoader().parse(buf, '', ok, err));
  return g.scene;
}
export const createHero = async (W = NIEBIESKI) => zbudujBohatera(W, await wczytajModel(W.src));
// scena = model z wczytajModel (albo jego kopia: SkeletonUtils.clone)
export function zbudujBohatera(W, scena) {
  const SWIATLO = W.swiatlo, g = { scene: scena };
  const root = new THREE.Group(), tilt = new THREE.Group(), bones = {}; let skin = null; root.name = 'Bohater'; root.add(tilt); tilt.add(g.scene); g.scene.scale.setScalar(SKALA); g.scene.position.y = 0.007;
  g.scene.traverse((o) => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh) skin = o; });
  // kości pomocnicze (nazwa_pol_r): pół obrotu swojej kości, liczone tuż przed przeliczeniem macierzy, więc zawsze zgodne z bieżącą pozą
  for (const n in bones) { const m = n.match(/^(.+)_pol(_[rl])$/); if (!m) continue; const zr = bones[m[1] + m[2]], licz = bones[n].updateMatrixWorld; bones[n].updateMatrixWorld = function (f) { this.quaternion.identity().slerp(zr.quaternion, 0.5); return licz.call(this, f); }; }
  const ton = new THREE.DataTexture(new Uint8Array([150, 150, 205, 255, 255]), 5, 1, THREE.RedFormat); ton.minFilter = ton.magFilter = THREE.LinearFilter; ton.needsUpdate = true;
  const mat = new THREE.MeshToonMaterial({ color: W.skora, gradientMap: ton, side: THREE.DoubleSide });
  // skóra rysowana obustronnie, światło zawsze z gładkiej normalnej: brak dziurek i ciemnych kropek
  mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
    if (W.malowanie) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <color_fragment>', W.malowanie); } };
  mat.customProgramCacheKey = () => 'bohater' + W.skora;
  skin.material = mat; skin.castShadow = true; skin.frustumCulled = false;
  const obrys = new THREE.SkinnedMesh(skin.geometry, kontur(W.grubosc || 0.0045, W.kontur, W.obrys)); obrys.bind(skin.skeleton, skin.bindMatrix); obrys.frustumCulled = false; skin.parent.add(obrys);
  const twarz = g.scene.getObjectByName('Twarz'); twarz.material = new THREE.MeshBasicMaterial({ map: W.twarz(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); twarz.renderOrder = 2;
  const dodatki = [obrys, ...W.dodatki(bones, ton)];
  const hits = W.ciosy.map(([a, b, r, head]) => {                  // niewidoczne kapsuły przypięte do kości: szybkie i dokładne trafienia
    const e = Array.isArray(b) ? new THREE.Vector3(...b) : bones[a].worldToLocal(bones[b].getWorldPosition(new THREE.Vector3())), m = new THREE.Mesh(new THREE.CapsuleGeometry(r, e.length(), 3, 8));
    m.position.copy(e).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), e.clone().normalize()); if (head) m.position.y = W.glowaY; m.visible = false; m.userData.head = !!head; bones[a].add(m); return m;
  });
  // podgląd szkieletu: ośmiościan na każdą kość (od stawu do następnego stawu), widoczny przez ciało
  const helper = new THREE.Group(); helper.visible = false; const kosc = [], km = new THREE.MeshBasicMaterial({ color: '#ffc61a', depthTest: false, transparent: true, fog: false }), oct = new THREE.OctahedronGeometry(1, 0);
  if (!W.bezKosci) for (const n in bones) for (const c of bones[n].children.filter((o) => o.isBone)) { const L = c.position.length(), m = new THREE.Mesh(oct, km), w = Math.min(0.016, L * 0.13); m.renderOrder = 10; m.visible = false; m.scale.set(w, L / 2, w); m.position.copy(c.position).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.position.clone().normalize()); bones[n].add(m); kosc.push(m); }
  const rest = () => { for (const n in bones) bones[n].rotation.set(0, 0, 0); for (const n in POZA) for (const [s, k] of [['_r', 1], ['_l', -1]]) { const [x, y, z] = POZA[n]; bones[n + s].rotation.set(x, y * k, z * k); } };
  const axis = new THREE.Vector3(1, 0, 0), kick = new THREE.Vector2(), kv = new THREE.Vector2(), q = new THREE.Vector3(); let fall = 0, fv = 0, flash = 0, headK = 0;
  const local = (dir) => q.set(dir ? dir.x : 0, 0, dir ? dir.z : 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), -root.rotation.y).normalize();
  const H = { root, bones, hits, rest, helper, czesci: { skin, mat, obrys, twarz, swiatlo: SWIATLO }, hp: 100, dead: 0, off: true, paperMode: false,
    reset() { H.hp = 100; H.dead = 0; fall = fv = flash = headK = 0; kick.set(0, 0); kv.set(0, 0); tilt.quaternion.identity(); tilt.position.set(0, 0, 0); mat.emissive.setRGB(...SWIATLO); rest(); },
    hit(dir, head) { const d = local(dir); kv.x += d.z * 3.2; kv.y -= d.x * 3.2; headK = head ? 1 : 0.35; flash = 0.12; },
    die(dir, life) { H.dead = life; const d = local(dir); axis.set(d.z, 0, -d.x).normalize(); fall = 0; fv = 1.4; },
    showBones(on) { helper.visible = on; for (const m of kosc) m.visible = on; for (const o of dodatki) o.visible = !on; mat.transparent = on; mat.opacity = on ? 0.45 : 1; mat.depthWrite = !on; mat.needsUpdate = true; },
    update(dt) {
      if (flash > 0) flash -= dt; const k = Math.max(0, flash / 0.12); mat.emissive.setRGB(SWIATLO[0] + 0.6 * k, SWIATLO[1] + 0.05 * k, SWIATLO[2]);
      for (const a of ['x', 'y']) { kv[a] += (-kick[a] * 170 - kv[a] * 15) * dt; kick[a] += kv[a] * dt; }                                  // sprężysta reakcja na trafienie
      if (H.dead > 0) { H.dead -= dt; if (H.dead <= 0) { H.reset(); return true; } fv += 7.5 * Math.sin(Math.min(fall + 0.15, 1.5)) * dt; fall += fv * dt; if (fall > Math.PI / 2) { fall = Math.PI / 2; fv *= -0.18; if (Math.abs(fv) < 0.3) fv = 0; } }
      const s = Math.sin(fall), l = Math.min(1, fall / 1.2);
      rest(); tilt.quaternion.setFromAxisAngle(axis, fall); tilt.position.y = s * 0.135;
      bones.spine_02.rotation.set(kick.x * 0.5, 0, kick.y * 0.5); bones.spine_03.rotation.set(kick.x * 0.5, 0, kick.y * 0.5); bones.head.rotation.set(kick.x * headK * 1.6, 0, kick.y * headK * 1.6);
      if (l > 0) { bones.upperarm_r.rotation.z += 0.55 * l; bones.upperarm_l.rotation.z -= 0.75 * l; bones.thigh_r.rotation.z += 0.12 * l; bones.thigh_l.rotation.z -= 0.16 * l; bones.head.rotation.y = 0.45 * l; }   // bezwładne ręce i nogi
      return false;
    } };
  rest(); root.updateWorldMatrix(true, true); return H;
}
