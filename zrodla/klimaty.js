// Klimaty map 1v1 – tylko grafika. Kolizje, spawny, drabiny i wszystko, co liczy serwer meczów, zostają bez zmian.
//  • Baza → „Salon”: salon luksusowych aut wieczorem (zachód słońca, ulica z ruchem, kamienice z neonami, palmy, reflektory na niebie)
//  • Oaza → „Bagno”: złote, wilgotne popołudnie nad przystanią na bagnie (woda, mgiełka, panorama miasta, ptaki, helikopter, aligatory);
//    sama mapa (sklepik na palach, pomosty, hydroplany, drzewa) jest budowana w kodzie: zrodla/bagno-scena.js + dane w zrodla/oaza-data.js
//  • Iglo → „Igloo”: mroźne, słoneczne popołudnie nad zamarzniętym jeziorem (góry, padający śnieg, kruki);
//    mapa (iglo, chaty, łódź w lodzie, grań) jest budowana w kodzie: zrodla/iglo-scena.js + dane w zrodla/iglo-data.js
//  • Kaskady → „Kaskady”: jesienna wyspa-diorama nad morzem chmur w złotym popołudniu (latające wysepki, spadające liście, ptaki);
//    mapa (tarasy z rudej ziemi, wodospad, staw, warownia, krąg kamieni) jest budowana w kodzie: zrodla/kaskady-scena.js + dane w zrodla/kaskady-data.js
//  • Mars → „Mars”: zakurzone marsjańskie popołudnie nad lewitującą wyspą (księżyce, dalekie wyspy, pył, wir pyłowy, dron);
//    mapa (moduł HAB-01, szklarnia, łazik, iglice) jest budowana w kodzie: zrodla/mars-scena.js + dane w zrodla/mars-data.js
//  • Port → „Port”: złota godzina nad turkusową zatoką (różowe chmury, kontenerowce, mewy, ruch na uliczce, kołyszący się ładunek suwnicy);
//    mapa (kontenery, bary pod mostem, boiska, sklepiki) jest budowana w kodzie: zrodla/port-scena.js + dane w zrodla/port-data.js
//  • Kanion → „Kanion”: złota godzina w piaskowcowym kanionie (podświetlone chmury, góry stołowe, wiatraki, sępy, pył);
//    mapa (skała ze starą kopalnią, łuki skalne, miasteczko ze schodami i arkadami) jest budowana w kodzie: zrodla/kanion-scena.js + dane w zrodla/kanion-data.js
//  • Wyspa → „Wyspa”: słoneczne południe nad turkusowym morzem (jasne niebo z pasmami chmur, mewy);
//    mapa (złota wyspa z klifami, wielkimi rurami i ruiną z sześcianów) jest budowana w kodzie: zrodla/wyspa-scena.js + dane w zrodla/wyspa-data.js
//  • Lodospad → „Lodospad”: różowy zmierzch nad zamarzniętą rzeką (słońce nad jeziorem, podświetlone chmury, góry, padający śnieg, kruki);
//    mapa (most z bali, chaty z pomostami, śnieżne góry z jaskiniami) jest budowana w kodzie: zrodla/lodospad-scena.js + dane w zrodla/lodospad-data.js
//  • Swiatynia → „Świątynia”: zatopiona świątynia w błękitnej jaskini (niebieska mgła, blask ze szczeliny w stropie, świecące pyłki);
//    mapa (ołtarz z okrągłą bramą, wieża, zerwany most, skała z kryształową grotą) jest budowana w kodzie: zrodla/swiatynia-scena.js + dane w zrodla/swiatynia-data.js
//  • Sakura → „Sakura”: nocna diorama ze świecącymi źródłami i drzewem (fioletowe studio, dalekie dioramy, płatki, świetliki);
//    mapa (misa ze źródłem, drzewo, skarpy, skały) jest budowana w kodzie: zrodla/sakura-scena.js + dane w zrodla/sakura-data.js
// Styl fasolki: low poly, płaskie kolory, cieniowanie płaskie. Dekoracje leżą poza polem gry (albo płasko na ziemi), kule ich nie widzą.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { YACHT, halfAt as yachtHalf } from './magazyn-data.js';   // wymiary jachtów (piana przy burtach)
import { HALL } from './baza-data.js';                              // wymiary hali salonu (ulica i zabudowa wokół)
import { SLONCE as SLONCE_W } from './wyspa-data.js';                 // słońce nad wyspą (z boku dla obu stron)
import { SLONCE as SLONCE_L } from './lodospad-data.js';              // niskie słońce nad jeziorem (Lodospad)
import { SLONCE as SLONCE_S } from './swiatynia-data.js';             // światło ze szczeliny w stropie jaskini (Swiatynia)
import { SLONCE } from './kanion-data.js';                           // kierunek słońca (musi wpadać przez szyb kopalni)
import { createBlask } from './blask.js';                           // poświata i obróbka obrazu (Sakura)
import { makeWater2 } from './plener.js';                          // woda z pianą i zmarszczkami (Bagno, Kaskady)

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0);
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const _c = new THREE.Color(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = V3(), _p = V3();
// macierz: pozycja, obrót (najpierw yaw, potem pochylenie) i skala
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
// walec/stożek rozpięty między dwoma punktami
function between(a, b) {
  const d = V3().subVectors(b, a), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  return [new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, V3(1, 1, 1)), len];
}
// poszarpanie brył (kamienie, korony drzew) – te same wierzchołki przesuwają się razem, więc bez szczelin
function jitter(geo, amt, rand) {
  const P = geo.attributes.position, mp = new Map();
  for (let i = 0; i < P.count; i++) {
    const k = P.getX(i).toFixed(3) + ',' + P.getY(i).toFixed(3) + ',' + P.getZ(i).toFixed(3);
    let o = mp.get(k); if (!o) mp.set(k, (o = [(rand() - 0.5) * amt, (rand() - 0.5) * amt, (rand() - 0.5) * amt]));
    P.setXYZ(i, P.getX(i) + o[0], P.getY(i) + o[1], P.getZ(i) + o[2]);
  }
  return geo;
}

// ---------------- zestaw dekoracji: wszystko sklejone w kilka siatek z kolorami w wierzchołkach ----------------
let SOLID = null, GLOW = null;
const mats = () => {
  if (!SOLID) {
    SOLID = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
    GLOW = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  }
  return { SOLID, GLOW };
};
class Kit {
  constructor() { this.L = { solid: [], glow: [] }; }
  add(geo, color, m, kind = 'solid') {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    g.morphAttributes = {}; g.clearGroups();
    if (m) g.applyMatrix4(m);
    const n = g.attributes.position.count, c = _c.set(color), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.L[kind].push(g);
    return g;
  }
  tris(pts, color, kind) {                     // płaska lista punktów (po 3 na trójkąt)
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((p) => [p.x, p.y, p.z]), 3));
    return this.add(g, color, null, kind);
  }
  box(w, h, d, color, m, kind) { return this.add(new THREE.BoxGeometry(w, h, d), color, m, kind); }
  geometry(kind) {
    const l = this.L[kind]; if (!l.length) return null;
    const g = mergeGeometries(l, false); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
  meshes(shadow = true) {
    const { SOLID, GLOW } = mats(), out = [];
    const s = this.geometry('solid'), gl = this.geometry('glow');
    if (s) { const m = new THREE.Mesh(s, SOLID); m.castShadow = shadow; m.receiveShadow = true; out.push(m); }
    if (gl) out.push(new THREE.Mesh(gl, GLOW));
    return out;
  }
}

// ---------------- niebo: panorama (equirect) malowana na canvasie ----------------
function skyTexture({ stops, sun, paint, W = 2048, H = 1024 }) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H);
  for (const [el, col] of stops) g.addColorStop((90 - el) / 180, col);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // kierunek świata -> piksel (jak equirectUv w three.js)
  const px = (dir) => [(Math.atan2(dir.z, dir.x) / (2 * Math.PI) + 0.5) * W, (0.5 - Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1)) / Math.PI) * H];
  const wrap = (fn) => { for (const o of [-W, 0, W]) fn(o); };
  if (sun) {
    const [sx, sy] = px(sun.dir);
    wrap((o) => {
      for (const [r, col] of sun.glow) {
        const rg = x.createRadialGradient(sx + o, sy, 0, sx + o, sy, r);
        rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = rg; x.fillRect(sx + o - r, sy - r, r * 2, r * 2);
      }
      if (sun.disc) { x.fillStyle = sun.disc; x.beginPath(); x.arc(sx + o, sy, sun.r, 0, Math.PI * 2); x.fill(); }
    });
  }
  if (paint) paint(x, W, H, px, wrap);
  const t = new THREE.CanvasTexture(cv);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const elevY = (H, deg) => (0.5 - (deg * Math.PI / 180) / Math.PI) * H;

// ---------------- woda: duża płaszczyzna z falami w shaderze (płaskie cieniowanie = fasetki low poly) ----------------
function makeWater({ size = 900, seg = 150, y, color, rough = 0.2, metal = 0.3, env, envI = 1, amp = 0.12, freq = 0.12, speed = 1, opacity = 1 }) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, flatShading: true, envMap: env || null, envMapIntensity: envI, transparent: opacity < 1, opacity });
  const uT = { value: 0 };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uT;
    sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 wq = (modelMatrix * vec4(transformed, 1.0)).xyz;
      transformed.y += ${amp.toFixed(3)} * (sin(wq.x * ${freq.toFixed(3)} + uT * ${(1.1 * speed).toFixed(3)}) * cos(wq.z * ${(freq * 0.8).toFixed(3)} + uT * ${(1.3 * speed).toFixed(3)})
        + 0.5 * sin((wq.x + wq.z) * ${(freq * 2.1).toFixed(3)} - uT * ${(1.7 * speed).toFixed(3)}));`);
  };
  mat.customProgramCacheKey = () => 'bean-water-' + amp + '-' + freq + '-' + speed;
  const m = new THREE.Mesh(geo, mat); m.position.y = y; m.receiveShadow = true; m.renderOrder = -1;
  return { mesh: m, tick: (t) => { uT.value = t; } };
}

// ======================================================================================================
//                                       elementy low poly
// ======================================================================================================
function addPalm(K, x, y, z, h, rand, C) {
  const lean = rand() * Math.PI * 2, bend = 0.12 + rand() * 0.22, segs = 6, pts = [];
  for (let i = 0; i <= segs; i++) { const t = i / segs; pts.push(V3(x + Math.cos(lean) * bend * h * t * t, y + h * t, z + Math.sin(lean) * bend * h * t * t)); }
  for (let i = 0; i < segs; i++) {
    const [m, len] = between(pts[i], pts[i + 1]), r0 = 0.3 * (1 - (i / segs) * 0.45), r1 = 0.3 * (1 - ((i + 1) / segs) * 0.45);
    K.add(new THREE.CylinderGeometry(r1, r0 * 1.06, len * 1.04, 6, 1), i % 2 ? C.trunk : C.trunk2, m);
  }
  const top = pts[segs], n = 7 + Math.floor(rand() * 3);
  for (let k = 0; k < n; k++) {
    const az = (k / n) * Math.PI * 2 + rand() * 0.4, L = h * (0.38 + rand() * 0.14), lift = 0.2 + rand() * 0.25;
    const dir = V3(Math.cos(az), 0, Math.sin(az)), side = V3(-Math.sin(az), 0, Math.cos(az)), st = [];
    for (let i = 0; i <= 6; i++) {
      const s = i / 6, p = top.clone().addScaledVector(dir, L * s).addScaledVector(UP, L * (lift * s * 2 - 0.85 * s * s));
      const w = L * 0.15 * Math.sin(Math.PI * Math.min(1, s * 1.08 + 0.02));
      st.push([p, p.clone().addScaledVector(side, w).addScaledVector(UP, -w * 0.4), p.clone().addScaledVector(side, -w).addScaledVector(UP, -w * 0.4)]);
    }
    const tri = [];
    for (let i = 0; i < 6; i++) { const [c0, l0, r0] = st[i], [c1, l1, r1] = st[i + 1]; tri.push(c0, l0, c1, l0, l1, c1, c0, c1, r0, r0, c1, r1); }
    K.tris(tri, k % 2 ? C.leaf : C.leaf2);
  }
  for (let k = 0; k < 3; k++) K.add(new THREE.IcosahedronGeometry(0.22, 0), C.nut, M4(top.x + Math.cos(k * 2.1) * 0.3, top.y - 0.3, top.z + Math.sin(k * 2.1) * 0.3));
}

function addLily(K, x, y, z, rand, G = ['#4f7a2e', '#5f8a36'], F = ['#f4a6c8', '#f6f1e6'], pf = 0.22) {
  const r = 0.35 + rand() * 0.45, cut = 0.5;
  K.add(new THREE.CircleGeometry(r, 8, cut / 2, Math.PI * 2 - cut), G[Math.floor(rand() * G.length)], M4(x, y, z, -Math.PI / 2, rand() * 6, 0));
  if (rand() < pf) K.add(new THREE.ConeGeometry(0.13, 0.18, 6), F[Math.floor(rand() * F.length)], M4(x, y + 0.08, z, Math.PI));
}

// szuwary: gęsta kępa trzcin i pałek wodnych (brązowe kolby), czasem kwitnący kosaciec albo krwawnica
const REED_G = ['#6fae2e', '#86c23a', '#5a9a26', '#9cc84a', '#4e8a22', '#b5c75a'];
function addRushes(K, x, y, z, rand, n = 22, hmax = 2.6, rad = 1.6, flowers = true) {
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * rad, bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r;
    const h = hmax * (0.5 + rand() * 0.5) * (1 - 0.35 * (r / rad));
    const la = rand() * Math.PI * 2, lean = 0.08 + rand() * 0.3, tip = V3(bx + Math.cos(la) * lean, y + h, bz + Math.sin(la) * lean);
    const s = V3(-Math.sin(la), 0, Math.cos(la)).multiplyScalar(0.045 + rand() * 0.03);
    K.tris([V3(bx - s.x, y - 0.15, bz - s.z), V3(bx + s.x, y - 0.15, bz + s.z), tip], REED_G[Math.floor(rand() * REED_G.length)]);
    if (hmax > 1.2 && rand() < 0.22) {                                                // pałka wodna (tylko w wysokich szuwarach)
      const k = 0.78 + rand() * 0.08, cx = bx + (tip.x - bx) * k, cz = bz + (tip.z - bz) * k, cy = y + h * k;
      K.add(new THREE.CylinderGeometry(0.07, 0.07, 0.38, 4), rand() < 0.5 ? '#6a3a1c' : '#7a4524', M4(cx, cy, cz, 0, 0, lean * 0.6));
    }
  }
  if (flowers && rand() < 0.55) {
    const iris = rand() < 0.55;
    for (let k = 0, m = 2 + Math.floor(rand() * 4); k < m; k++) {
      const a = rand() * Math.PI * 2, r = rad * (0.7 + rand() * 0.5), fx = x + Math.cos(a) * r, fz = z + Math.sin(a) * r, fh = 0.7 + rand() * 0.5;
      K.add(new THREE.CylinderGeometry(0.025, 0.035, fh, 4), '#4e8a22', M4(fx, y + fh / 2 - 0.1, fz));
      if (iris) K.add(new THREE.ConeGeometry(0.16, 0.22, 5), rand() < 0.75 ? '#ffd23a' : '#ffe680', M4(fx, y + fh, fz, Math.PI));          // żółty kosaciec
      else K.add(new THREE.ConeGeometry(0.07, 0.5, 5), rand() < 0.6 ? '#c04ad8' : '#e46ab8', M4(fx, y + fh + 0.1, fz));                  // krwawnica (fioletowy kłos)
    }
  }
}

// aligator: osobna siatka (pływa), wynurzone tylko grzbiet, łeb i oczy
function gatorGeometry(scale = 1) {
  const K = new Kit(), B = '#3e4a2c', D = '#2f3a22';
  K.box(0.85, 0.3, 1.9, B, M4(0, 0, 0));
  for (let i = 0; i < 5; i++) K.box(0.5, 0.12, 0.22, D, M4(0, 0.18, -0.7 + i * 0.35));
  K.box(0.58, 0.24, 0.6, B, M4(0, 0.02, 1.2));
  K.box(0.42, 0.15, 0.75, B, M4(0, -0.03, 1.8));
  K.box(0.13, 0.11, 0.13, '#c8b040', M4(0.17, 0.15, 1.12)); K.box(0.13, 0.11, 0.13, '#c8b040', M4(-0.17, 0.15, 1.12));
  K.box(0.55, 0.24, 0.85, B, M4(0, 0, -1.3)); K.box(0.36, 0.2, 0.85, D, M4(0, 0, -2.1)); K.box(0.2, 0.16, 0.85, B, M4(0, 0, -2.9));
  for (const [sx, sz] of [[1, 0.6], [-1, 0.6], [1, -0.6], [-1, -0.6]]) K.box(0.3, 0.14, 0.42, D, M4(sx * 0.52, -0.1, sz, 0, sx * 0.4));
  const g = K.geometry('solid'); g.scale(scale, scale, scale); return g;
}

function car(K, x, y, z, yaw, body, body2, { pickup = false, muddy = '#6b5a3c' } = {}) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const P = (lx, ly, lz, rx = 0, rz = 0) => M4(x + lx * c + lz * s, y + ly, z - lx * s + lz * c, rx, yaw, rz);
  K.box(1.9, 0.75, 4.6, body, P(0, 0.75, 0));
  K.box(1.92, 0.3, 4.62, muddy, P(0, 0.45, 0));
  if (pickup) { K.box(1.8, 0.75, 1.9, body2, P(0, 1.45, 0.7)); K.box(1.7, 0.45, 0.06, '#1a1d22', P(0, 1.55, 1.66)); K.box(1.8, 0.4, 2.0, body, P(0, 1.3, -1.25)); K.box(1.5, 0.1, 1.8, '#2c2c2c', P(0, 1.12, -1.25)); }
  else { K.box(1.8, 0.7, 2.6, body2, P(0, 1.45, -0.3)); K.box(1.7, 0.42, 0.06, '#1a1d22', P(0, 1.5, 1.0)); }
  for (const [wx, wz] of [[0.95, 1.5], [-0.95, 1.5], [0.95, -1.5], [-0.95, -1.5]]) K.add(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 8), '#1d1d1f', P(wx, 0.42, wz, 0, Math.PI / 2));
}

// helikopter: kadłub + wirniki (kręcą się) + migające światło
function helicopter(body, stripe) {
  const K = new Kit(), g = new THREE.Group();
  K.box(1.5, 1.3, 3.0, body, M4(0, 0, 0)); K.box(1.3, 0.9, 1.0, '#1b2230', M4(0, 0.05, 1.55)); K.box(1.52, 0.25, 3.02, stripe, M4(0, -0.2, 0));
  K.box(0.32, 0.32, 3.4, body, M4(0, 0.25, -3.0)); K.box(0.12, 1.0, 0.6, stripe, M4(0, 0.6, -4.5));
  K.box(0.1, 0.1, 2.6, '#222', M4(0.6, -0.9, 0.1)); K.box(0.1, 0.1, 2.6, '#222', M4(-0.6, -0.9, 0.1));
  K.box(0.08, 0.5, 0.08, '#222', M4(0.6, -0.7, 0.8)); K.box(0.08, 0.5, 0.08, '#222', M4(-0.6, -0.7, 0.8)); K.box(0.08, 0.5, 0.08, '#222', M4(0.6, -0.7, -0.6)); K.box(0.08, 0.5, 0.08, '#222', M4(-0.6, -0.7, -0.6));
  K.box(0.2, 0.3, 0.2, '#333', M4(0, 0.8, 0));
  K.meshes(false).forEach((m) => g.add(m));
  const { SOLID, GLOW } = mats();
  const rk = new Kit(); rk.box(7.5, 0.05, 0.28, '#2a2a2a', M4(0, 0, 0)); rk.box(0.28, 0.05, 7.5, '#2a2a2a', M4(0, 0, 0));
  const rotor = new THREE.Mesh(rk.geometry('solid'), SOLID); rotor.position.y = 0.98; g.add(rotor);
  const tk = new Kit(); tk.box(0.05, 1.2, 0.16, '#2a2a2a', M4(0, 0, 0));
  const tail = new THREE.Mesh(tk.geometry('solid'), SOLID); tail.position.set(0.12, 0.6, -4.6); g.add(tail);
  const lk = new Kit(); lk.box(0.22, 0.14, 0.22, '#ff2a2a', M4(0, 0, 0), 'glow');
  const light = new THREE.Mesh(lk.geometry('glow'), GLOW); light.position.set(0, -0.72, -0.4); g.add(light);
  return { g, rotor, tail, light };
}

function birds(n, rand, col) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.25, -0.9, 0.35, -0.1, 0, 0, -0.2, 0, 0, 0.25, 0.9, 0.35, -0.1, 0, 0, -0.2], 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
  const list = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mat); m.userData = { a: rand() * 6.28, r: 0.7 + rand() * 0.6, h: (rand() - 0.5) * 6, ph: rand() * 6.28, s: 0.9 + rand() * 0.3 }; list.push(m); }
  return list;
}

// napis neonowy (canvas z poświatą) na ścianie
function neonSign(text, col, { h = 1.6, font = 'italic 900 92px Impact, "Arial Black", sans-serif', frame = true } = {}) {
  const cv = document.createElement('canvas'), x = cv.getContext('2d'); x.font = font;
  const tw = Math.ceil(x.measureText(text).width), W = tw + 110, H = 170; cv.width = W; cv.height = H;
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = col; x.lineJoin = 'round';
  if (frame) { x.shadowBlur = 22; x.strokeStyle = col; x.lineWidth = 7; x.beginPath(); x.roundRect(14, 14, W - 28, H - 28, 26); x.stroke(); x.stroke(); }
  x.shadowBlur = 28; x.strokeStyle = col; x.lineWidth = 9; x.strokeText(text, W / 2, H / 2 + 4); x.strokeText(text, W / 2, H / 2 + 4);
  x.shadowBlur = 8; x.fillStyle = '#fff4fb'; x.fillText(text, W / 2, H / 2 + 4);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry((h * W) / H, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.FrontSide }));
  m.renderOrder = 2;
  return m;
}

// okna wieżowców: kafelek 8×8 okien, część zapalona
function windowsTexture(rand) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d');
  x.fillStyle = '#07050f'; x.fillRect(0, 0, 256, 256);
  const L = ['#ffd48a', '#ffe9c4', '#fff2d8', '#ffd48a', '#7fffe0', '#ff9ad8', '#ffc070', '#ffe9c4'];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const on = rand() < 0.55; x.fillStyle = on ? L[Math.floor(rand() * L.length)] : '#1a1634';
    x.fillRect(i * 32 + 6, j * 32 + 6, 20, 22);
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function towerBox(w, h, d, x, y, z, ry, rand) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, CELL = 25.6, ou = Math.floor(rand() * 8) / 8, ov = Math.floor(rand() * 8) / 8;
  for (let i = 0; i < uv.count; i++) {
    const f = Math.floor(i / 4);
    if (f === 2 || f === 3) { uv.setXY(i, 0.005, 0.005); continue; }
    const fw = f < 2 ? d : w; uv.setXY(i, uv.getX(i) * (fw / CELL) + ou, uv.getY(i) * (h / CELL) + ov);
  }
  g.rotateY(ry); g.translate(x, y + h / 2, z);
  return g;
}

// ======================================================================================================
//                    BAZA → SALON (salon luksusowych aut, wieczór w Vice City)
// ======================================================================================================
// Hala, parking z autami, flagi i szyldy są w baza-data.js. Tu otoczenie widoczne przez witrynę i na miniaturze:
// zachód słońca nad ulicą, ruch aut, pastelowe kamienice art déco z neonami, palmy i latarnie, panorama wieżowców,
// dwa reflektory omiatające niebo (jak przy otwarciu salonu) i helikopter. Wszystko poza halą – kule tego nie widzą.
function themeDealer(M, root) {
  const rand = rng(20261121), { X1, Z: ZE } = HALL;
  const sunOff = V3(26, 30, 9);                            // światło: z boku witryny, wpada do salonu przez szybę
  const sunDir = V3(1, 0.07, 0.2).normalize();             // tarcza słońca nisko nad ulicą (widać ją przez witrynę)
  const FOG = '#c46a94';
  const sky = skyTexture({
    stops: [[90, '#140d36'], [55, '#2b1960'], [32, '#5a2584'], [17, '#a03a8e'], [8, '#e0588c'], [3, '#ff8a72'], [0.6, '#ffb070'], [0, '#e8829a'], [-2, FOG], [-12, '#6a3070'], [-90, '#1d1030']],
    sun: { dir: sunDir, r: 34, disc: '#fff0b8', glow: [[520, 'rgba(255,150,90,.55)'], [230, 'rgba(255,190,110,.7)'], [80, 'rgba(255,236,170,.95)']] },
    paint: (x, W, H) => {
      const r = rng(77);
      for (let i = 0; i < 46; i++) {
        const el = 3 + r() * 26, y = elevY(H, el), cx = r() * W, w = 140 + r() * 520, h = 4 + r() * 12;
        x.fillStyle = el < 13 ? `rgba(255,${150 + r() * 60 | 0},${150 + r() * 40 | 0},${0.25 + r() * 0.3})` : `rgba(${120 + r() * 60 | 0},${50 + r() * 30 | 0},${120 + r() * 40 | 0},${0.3 + r() * 0.3})`;
        for (const o of [-W, 0, W]) { x.beginPath(); x.ellipse(cx + o, y, w / 2, h / 2, 0, 0, Math.PI * 2); x.fill(); }
      }
      x.fillStyle = 'rgba(255,255,255,.75)';
      for (let i = 0; i < 70; i++) x.fillRect(r() * W, elevY(H, 40 + r() * 48), 2, 2);
    },
  });
  const K = new Kit();
  const PAST = ['#f4b8c8', '#9fe0d0', '#ffcf9f', '#c9b6f2', '#9fd0f4', '#f6ecd2', '#ff9ec4', '#b8f0e0'];
  const PC = { trunk: '#8a6a4c', trunk2: '#7a5a40', leaf: '#2f9a52', leaf2: '#24804a', nut: '#5a3a24' };

  // ---- ziemia, ulica z pasami, chodniki ----
  K.add(new THREE.PlaneGeometry(900, 900), '#2c2733', M4(0, -0.03, 0, -Math.PI / 2));
  const SX0 = 39, SX1 = 53;                                // jezdnia za parkingiem
  K.box(SX1 - SX0, 0.02, 800, '#24202c', M4((SX0 + SX1) / 2, -0.01, 0));
  for (const dx of [-0.16, 0.16]) K.box(0.12, 0.02, 800, '#f2c33a', M4((SX0 + SX1) / 2 + dx, 0.005, 0));
  for (const lx of [SX0 + 3.5, SX1 - 3.5]) for (let z = -390; z < 390; z += 9) K.box(0.14, 0.02, 4, '#e8e4ee', M4(lx, 0.006, z));
  for (let x = SX0 + 0.6; x < SX1 - 0.4; x += 1.1) K.box(0.6, 0.02, 3.2, '#e8e4ee', M4(x, 0.007, -44));   // przejście dla pieszych
  K.box(4, 0.15, 800, '#bdb6c9', M4(SX1 + 2, 0.075, 0));
  K.box(0.15, 0.17, 800, '#f4f2f6', M4(SX1 + 0.08, 0.085, 0));
  K.box(3, 0.15, 800, '#bdb6c9', M4(37.5, 0.075, 0));      // chodnik po stronie salonu poza parkingiem (pod parkingiem schowany)

  // ---- kamienice art déco po drugiej stronie ulicy: pastele, białe gzymsy, okna (część zapalona), neony ----
  const rd = rng(4242);                                     // osobny los dla detali fasad (układ kamienic i szyldów bez zmian)
  const signs = [], SIGNS = [['MOTEL', '#ff4fd8'], ['DINER', '#3ff0e0'], ['ARCADE', '#b06bff'], ['TACOS', '#ffd23f'], ['HOTEL', '#ff4fd8'], ['DISCO', '#3ff0e0'], ['SURF SHOP', '#ff7a5a'], ['BEAN CLUB', '#b06bff'], ['PAWN', '#ffd23f'], ['GYM', '#3ff0e0'], ['TATTOO', '#ff4fd8'], ['PIZZA', '#ff7a5a']];
  const facade = (x0, z0, z1, h, d, col, face, si) => {      // face = -1: front w stronę -X (do ulicy), +1: w stronę +X
    const fx = face < 0 ? x0 : x0 + d;
    K.box(d, h, z1 - z0, col, M4(x0 + d / 2, h / 2, (z0 + z1) / 2));
    const fxo = fx + face * 0.06;
    for (let y = 3.6; y < h - 1; y += 3.2) K.box(0.12, 0.22, z1 - z0 + 0.2, '#fbf7f2', M4(fxo, y, (z0 + z1) / 2));
    K.box(0.4, 0.5, z1 - z0 + 0.4, '#fbf7f2', M4(fx, h + 0.25, (z0 + z1) / 2));
    K.box(0.14, 3.0, z1 - z0 - 1, '#1b1636', M4(fxo, 1.6, (z0 + z1) / 2));                       // witryna parteru
    const zc = (z0 + z1) / 2, L = z1 - z0, aw = PAST[(si + 3 + PAST.length) % PAST.length];
    for (let i = 0, n = Math.max(2, Math.round((L - 0.6) / 0.9)); i < n; i++) {                 // markiza w pasy, skośna
      const a = z0 + 0.3 + (i * (L - 0.6)) / n, b = z0 + 0.3 + ((i + 1) * (L - 0.6)) / n;
      K.box(1.25, 0.06, b - a, i % 2 ? '#fbf7f2' : aw, M4(fxo + face * 0.6, 3.25, (a + b) / 2, 0, 0, -face * 0.38));
    }
    for (let z = z0 + 1.1; z < z1 - 0.9; z += 1.7) K.box(0.2, 3.0, 0.1, '#fbf7f2', M4(fxo + face * 0.03, 1.6, z));   // szprosy witryn
    K.box(0.3, 0.12, L - 0.8, '#fbf7f2', M4(fxo + face * 0.08, 0.06, zc));                                         // cokół witryn
    if (h > 10) for (let y = 3.6 + 3.2; y < h - 2.5; y += 6.4) {                                                    // balkony co drugie piętro
      K.box(0.95, 0.14, L - 2.4, '#fbf7f2', M4(fx + face * 0.48, y, zc));
      K.box(0.05, 0.85, L - 2.4, '#2e2a40', M4(fx + face * 0.93, y + 0.5, zc));
      K.box(0.06, 0.06, L - 2.4, '#fbf7f2', M4(fx + face * 0.93, y + 0.95, zc));
    }
    for (let i = 0, n = 1 + Math.floor(rd() * 3); i < n; i++) K.box(1.3, 0.9, 1.1, '#c9c6d4', M4(x0 + d * (0.25 + rd() * 0.5), h + 0.95, z0 + 1.5 + rd() * (L - 3)));   // klimatyzatory na dachu
    if (rd() < 0.45) { const tx = x0 + d * 0.6, tz = z0 + 1.5 + rd() * (L - 3);                                // drewniany zbiornik na wodę
      K.add(new THREE.CylinderGeometry(1.0, 1.0, 1.8, 10), '#8a6a4c', M4(tx, h + 2.4, tz)); K.add(new THREE.ConeGeometry(1.1, 0.6, 10), '#5a4a5e', M4(tx, h + 3.6, tz));
      for (const [ox, oz] of [[0.6, 0.6], [-0.6, 0.6], [0.6, -0.6], [-0.6, -0.6]]) K.box(0.12, 1.0, 0.12, '#3a3448', M4(tx + ox, h + 1.0, tz + oz)); }
    for (let y = 4.4; y < h - 1.6; y += 3.2) for (let z = z0 + 1.4; z < z1 - 1; z += 2.2) {
      const lit = rand() < 0.45;
      K.box(0.1, 1.3, 1.0, lit ? (rand() < 0.75 ? '#ffd48a' : '#7fffe0') : '#2a2340', M4(fxo, y + 0.7, z), lit ? 'glow' : 'solid');
      K.box(0.22, 0.08, 1.2, '#fbf7f2', M4(fxo + face * 0.06, y + 0.02, z)); K.box(0.12, 0.08, 1.15, '#fbf7f2', M4(fxo, y + 1.4, z));   // parapet i nadproże
    }
    if (h > 12 && rand() < 0.7) K.box(0.5, h * 0.35, 1.2, '#fbf7f2', M4(fxo + face * 0.1, h - h * 0.175 + 1.2, (z0 + z1) / 2));   // pionowa „płetwa” art déco
    if (si >= 0) {
      const [txt, c] = SIGNS[si % SIGNS.length], sg = neonSign(txt, c, { h: 1.3 + rand() * 0.5 });
      sg.position.set(fx + face * 0.25, 5.2 + rand() * 1.5, (z0 + z1) / 2 + (rand() - 0.5) * 3); sg.rotation.y = face < 0 ? -Math.PI / 2 : Math.PI / 2; root.add(sg); signs.push(sg);
    }
  };
  let si = 0;
  for (let z = -160; z < 160;) {                           // pierzeja naprzeciwko witryny
    const w = 14 + rand() * 12, h = 8 + rand() * 14, d = 12 + rand() * 8;
    facade(SX1 + 4.2, z, z + w - 0.6, h, d, PAST[Math.floor(rand() * PAST.length)], -1, Math.abs(z + w / 2) < 90 ? si++ : -1);
    z += w;
  }
  for (const s of [-1, 1]) for (let x = -60; x < 34;) {     // zabudowa za końcami hali (od strony serwisów)
    const w = 12 + rand() * 10, h = 7 + rand() * 9, d = 14;
    const z0 = s * (ZE + 12), col = PAST[Math.floor(rand() * PAST.length)];
    K.box(w - 0.6, h, d, col, M4(x + w / 2, h / 2, z0 + s * d / 2)); K.box(w - 0.4, 0.4, d + 0.4, '#fbf7f2', M4(x + w / 2, h + 0.2, z0 + s * d / 2));
    for (let y = 2.4; y < h - 1; y += 3.2) for (let xx = x + 1.2; xx < x + w - 1.2; xx += 2.2) { const lit = rand() < 0.4; K.box(1.0, 1.2, 0.1, lit ? '#ffd48a' : '#2a2340', M4(xx, y + 0.6, z0 - s * 0.05), lit ? 'glow' : 'solid'); }
    x += w;
  }
  for (let z = -70; z < 70;) {                             // magazyny za halą (zachód)
    const w = 16 + rand() * 14, h = 9 + rand() * 6;
    K.box(18, h, w - 0.8, PAST[Math.floor(rand() * PAST.length)], M4(-40, h / 2, z + w / 2)); K.box(18.4, 0.4, w - 0.4, '#fbf7f2', M4(-40, h + 0.2, z + w / 2));
    z += w;
  }

  // ---- palmy i latarnie ----
  for (let z = -150; z < 150; z += 12 + rand() * 4) addPalm(K, SX1 + 2.6, 0.15, z, 8 + rand() * 4, rand, PC);
  for (const z of [-56, -44, 40, 52, 64, -68]) addPalm(K, 37.6, 0.15, z, 8 + rand() * 4, rand, PC);
  for (const [x, z] of [[-26, -36], [-26, 36], [-27, -10], [-27, 14], [30, -38], [30, 38], [-10, -37], [12, 37]]) addPalm(K, x, 0, z, 7 + rand() * 4, rand, PC);
  for (let z = -150; z < 150; z += 24) for (const [x, dir] of [[37.7, 1], [SX1 + 0.6, -1]]) {
    K.add(new THREE.CylinderGeometry(0.09, 0.13, 7, 6), '#2e2a40', M4(x, 3.5, z));
    K.box(2.4, 0.12, 0.12, '#2e2a40', M4(x + dir * 1.1, 7, z));
    K.box(0.7, 0.14, 0.34, '#ffe9c0', M4(x + dir * 2.2, 6.9, z), 'glow');
  }

  // ---- panorama miasta: wieżowce z oknami i neonowymi koronami ----
  const city = [], wt = windowsTexture(rng(5)), NEON = ['#3ff0e0', '#ff4fd8', '#b06bff', '#fff0f8', '#ff7a5a'];
  for (let i = 0; i < 70; i++) {
    const main = i < 44, az = main ? (rand() - 0.5) * 2.4 : rand() * Math.PI * 2;
    const dist = (main ? 150 : 175) + rand() * 70, x = Math.cos(az) * dist, z = Math.sin(az) * dist;
    const w = 10 + rand() * 14, d = 10 + rand() * 14, h = (main ? 34 : 20) + rand() * (main ? 80 : 36), ry = rand() * 0.5;
    city.push(towerBox(w, h, d, x, -1, z, ry, rand));
    let top = h - 1;
    if (rand() < 0.6) { const h2 = h * (0.15 + rand() * 0.25); city.push(towerBox(w * 0.7, h2, d * 0.7, x, top, z, ry, rand)); top += h2; }
    if (rand() < 0.5) {
      const c = NEON[Math.floor(rand() * NEON.length)], ww = w * (top > h ? 0.7 : 1), dd = d * (top > h ? 0.7 : 1);
      for (const [lx, lz, bw, bd] of [[0, dd / 2, ww, 0.4], [0, -dd / 2, ww, 0.4], [ww / 2, 0, 0.4, dd], [-ww / 2, 0, 0.4, dd]]) {
        const cx = Math.cos(ry), sx = Math.sin(ry);
        K.box(bw + 0.2, 0.6, bd + 0.2, c, M4(x + lx * cx + lz * sx, top + 0.2, z - lx * sx + lz * cx, 0, ry), 'glow');
      }
    }
    if (rand() < 0.35) { K.box(0.5, 8 + rand() * 8, 0.5, '#3a2f4a', M4(x, top + 5, z)); K.box(0.8, 0.8, 0.8, '#ff3a3a', M4(x, top + 10, z), 'glow'); }
  }
  // ulica, ziemia, kamienice i miasto rysują się po hali (renderOrder 1): to, co zasłania posadzka i ściany salonu, odrzuca test głębi
  // zamiast liczyć pełne oświetlenie (ziemia 900 × 900 m leży pod całą halą)
  const cityMesh = new THREE.Mesh(mergeGeometries(city, false), new THREE.MeshStandardMaterial({ color: '#3a2c56', roughness: 0.75, metalness: 0.1, emissive: '#ffffff', emissiveMap: wt, emissiveIntensity: 1 }));
  cityMesh.renderOrder = 1; root.add(cityMesh);
  K.meshes(true).forEach((m) => { m.renderOrder = 1; root.add(m); });

  // ---- reflektory na parkingu: snopy światła omiatają niebo ----
  const fade = (() => {                                    // snop jasny przy lampie i zanikający ku górze
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 128; const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#7a7a7a'); g.addColorStop(1, '#000000');
    x.fillStyle = g; x.fillRect(0, 0, 4, 128); return new THREE.CanvasTexture(cv);
  })();
  const beams = [], beamMat = new THREE.MeshBasicMaterial({ color: '#fff0d8', alphaMap: fade, transparent: true, opacity: 0.11, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (const [x, z, ph] of [[31.5, -31.5, 0], [31.5, 31.5, 2.2]]) {
    const bk = new Kit(); bk.box(1.6, 0.6, 1.2, '#2e2a40', M4(x, 0.5, z)); for (const dz of [-0.5, 0.5]) bk.add(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10), '#16141c', M4(x - 0.5, 0.3, z + dz, Math.PI / 2));
    bk.add(new THREE.CylinderGeometry(0.45, 0.4, 0.7, 12), '#c9c6d4', M4(x, 1.2, z)); bk.add(new THREE.CircleGeometry(0.4, 12), '#fff6e0', M4(x, 1.56, z, -Math.PI / 2), 'glow');
    bk.meshes(true).forEach((m) => root.add(m));
    const g = new THREE.Group(); g.position.set(x, 1.55, z); g.rotation.order = 'YXZ';
    const geo = new THREE.ConeGeometry(5, 150, 20, 1, true); geo.rotateX(Math.PI); geo.translate(0, 75, 0);
    const beam = new THREE.Mesh(geo, beamMat); beam.renderOrder = 3; g.add(beam); root.add(g); beams.push({ g, beam, ph });
  }

  // ---- ruch na ulicy, helikopter ----
  const traffic = [], TC = ['#ff3f9a', '#19c3d6', '#f4f2f6', '#ffc82e', '#7a3cff', '#e3233a'];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(), tk = new Kit(), col = TC[i % TC.length];
    car(tk, 0, 0, 0, 0, col, '#2a2340', { muddy: '#2a2633' });
    for (const sx of [-0.6, 0.6]) { tk.box(0.36, 0.16, 0.06, '#fff6e0', M4(sx, 0.72, 2.32), 'glow'); tk.box(0.36, 0.14, 0.06, '#ff2a3a', M4(sx, 0.78, -2.32), 'glow'); }
    tk.meshes(false).forEach((m) => g.add(m));
    const dir = i % 2 ? 1 : -1; g.userData = { lane: dir > 0 ? SX0 + 3.5 / 2 + 0.2 : SX1 - 3.5 / 2 - 0.2, dir, sp: 9 + rand() * 6, off: rand() * 600 };
    g.rotation.y = dir > 0 ? 0 : Math.PI; root.add(g); traffic.push(g);
  }
  const heli = helicopter('#f4efea', '#ff3f7a'); heli.g.scale.setScalar(1.3); root.add(heli.g);
  const flock = birds(8, rand, '#2a1a3a'); flock.forEach((b) => root.add(b));
  // neony w hali, które migoczą (oznaczone w baza-data.js)
  const flick = []; (root.parent || root).traverse((o) => { if (o.userData && o.userData.flicker && o.material) flick.push(o); });

  return {
    sky, fog: FOG, near: 80, far: 430,
    hemi: ['#ffd9ec', '#6a4a7a', 1.35], sun: ['#ffbf8f', 2.5], sunOff, env: sky, envI: 0.6,
    update(t) {
      for (const b of beams) { const a = t * 0.35 + b.ph; b.g.rotation.x = 0.42 + Math.sin(t * 0.5 + b.ph) * 0.12; b.g.rotation.y = Math.sin(a) * 1.1 + Math.PI * 0.3; }
      for (const g of traffic) { const u = g.userData, p = ((t * u.sp + u.off) % 600) - 300; g.position.set(u.lane, 0, u.dir * p); }
      const ha = t * 0.08; heli.g.position.set(70 + Math.cos(ha) * 70, 36 + Math.sin(t * 0.4) * 3, Math.sin(ha) * 80); heli.g.rotation.set(0.08, -ha - Math.PI, 0.12);
      heli.rotor.rotation.y = t * 28; heli.tail.rotation.x = t * 40; heli.light.visible = Math.sin(t * 6) > 0.6;
      flock.forEach((b) => { const u = b.userData, a = u.a + t * 0.18 * u.s; b.position.set(80 + Math.cos(a) * 30 * u.r, 26 + u.h, Math.sin(a) * 40 * u.r); b.rotation.y = -a; b.scale.set(1, Math.sin(t * 9 + u.ph), 1); });
      signs.forEach((s, i) => { if (i % 4 === 1) s.material.opacity = Math.sin(t * 23 + i) > -0.92 && (t % 7 > 0.35) ? 1 : 0.25; });
      flick.forEach((s, i) => { s.material.opacity = (t + i * 2.3) % 9 < 0.5 && Math.sin(t * 31) > 0 ? 0.3 : 1; });
    },
  };
}

// ======================================================================================================
//              OAZA → BAGNO (przystań na bagnie w złotym, wilgotnym świetle późnego popołudnia)
//   Sama mapa (teren, sklepik, pomosty, hydroplany, drzewa) jest w zrodla/bagno-scena.js; tu niebo, światło, woda i daleki świat.
// ======================================================================================================
function themeBayou(M, root) {
  const rand = rng(1984), WL = 0.32;
  const sunOff = V3(-26, 21, -9);                         // słońce nisko z zachodu – z boku dla obu stron mapy
  const FOG = '#dad8c0';
  const sky = skyTexture({
    stops: [[90, '#3a82d6'], [55, '#5a9ce2'], [30, '#8cbfea'], [14, '#c0dbe9'], [6, '#e2e6d8'], [2, '#f3e4c4'], [0, FOG], [-6, '#a8b08a'], [-90, '#3a4a2a']],
    sun: { dir: sunOff.clone().normalize(), r: 30, disc: '#fff4d2', glow: [[640, 'rgba(255,212,150,.34)'], [260, 'rgba(255,224,168,.5)'], [110, 'rgba(255,244,212,.95)']] },
    paint: (x, W, H, px, wrap) => {
      const r = rng(41);
      for (let i = 0; i < 54; i++) {                         // kłębiaste chmury z płaskim spodem, nisko nad horyzontem
        const el = 4 + r() * 20, cy = elevY(H, el), cx = r() * W, s = (0.5 + r() * 0.9) * (1 - el / 46), puffs = [];
        for (let k = 0; k < 7; k++) { const br = (10 + r() * 13) * s; puffs.push([(k - 3) * 12 * s + (r() - 0.5) * 8 * s, br, cy - br * 0.25 - r() * 5 * s, 0.7 + r() * 0.25]); }
        wrap((o) => {
          x.save(); x.beginPath(); x.rect(cx + o - 120 * s, 0, 240 * s, cy); x.clip();
          for (const [dx, br, by, al] of puffs) { x.fillStyle = `rgba(255,${246 + r() * 9 | 0},${232 + r() * 20 | 0},${al})`; x.beginPath(); x.arc(cx + o + dx, by, br, 0, Math.PI * 2); x.fill(); }
          x.restore();
        });
      }
      const y0 = elevY(H, 9), y1 = elevY(H, -1), g = x.createLinearGradient(0, y0, 0, y1);   // wilgotna, ciepła mgiełka nad horyzontem
      g.addColorStop(0, 'rgba(244,230,200,0)'); g.addColorStop(1, 'rgba(244,230,200,.8)'); x.fillStyle = g; x.fillRect(0, y0, W, y1 - y0);
    },
  });

  // ---- woda rozlewiska: zielonkawo-brunatna, przy brzegu przejrzysta, z daleka odbija niebo; drobne zmarszczki i piana przy umocnieniach ----
  const fo = (root.parent || root).userData.foam;
  const water = makeWater2({ y: WL, color: '#5d7c58', deep: '#2b4430', rough: 0.05, env: sky, envI: 1.0, amp: 0.025, freq: 0.32, speed: 0.5, opacity: 0.86, foam: fo && fo.fn, rect: fo && fo.rect, ripple: 0.45 });
  root.add(water.mesh);

  // ---- daleko: pas lasu na horyzoncie i panorama miasta w mgle (północny wschód) ----
  const far = new Kit();
  for (let i = 0; i < 420; i++) {                           // daleki las: niskie, spłaszczone korony (nie „góry”)
    const a = rand() * Math.PI * 2, d = 128 + rand() * 80, s = 3.5 + rand() * 3.5, y = 1.5 + s * 0.6 + rand() * 2.5;
    far.add(jitter(new THREE.IcosahedronGeometry(1, 0), 0.3, rand), ['#4f7a3a', '#5a8642', '#467236'][i % 3], M4(Math.cos(a) * d, y, Math.sin(a) * d, 0, rand() * 6, 0, s * 1.5, s * 0.75, s * 1.5));
  }
  // panorama miasta: sine, płaskie sylwetki w wilgotnej mgiełce (bez cieniowania i bez mgły sceny – sama jest „za mgłą”)
  const city = new Kit(), HAZE = ['#b4c3c9', '#aabbc3', '#bfcace', '#a5b6bf', '#c6cfcf'];
  for (let i = 0; i < 52; i++) {
    const az = 1.0 + (rand() - 0.5) * 1.15, dist = 232 + rand() * 52, x = Math.cos(az) * dist, z = Math.sin(az) * dist;   // kamera widzi do 300 m
    const w = 6 + rand() * 10, d = 6 + rand() * 10, h = 14 + Math.pow(rand(), 1.8) * 44, ry = rand() * 0.6, c = HAZE[Math.floor(rand() * HAZE.length)];
    city.box(w, h, d, c, M4(x, h / 2 - 2, z, 0, ry));
    if (rand() < 0.45) { const h2 = h * (0.12 + rand() * 0.2); city.box(w * 0.65, h2, d * 0.65, c, M4(x, h - 2 + h2 / 2, z, 0, ry)); }
    if (rand() < 0.2) city.add(new THREE.CylinderGeometry(0.3, 0.6, 8, 5), c, M4(x, h - 2 + 4, z));
  }
  const cityMesh = new THREE.Mesh(city.geometry('solid'), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0.82 }));
  cityMesh.renderOrder = -2; root.add(cityMesh);
  far.meshes(false).forEach((m) => root.add(m));

  // ---- ruch: czaple i pelikany, helikopter nad miastem, aligatory poza polem gry ----
  const egrets = birds(10, rand, '#f6f4ec'), pelicans = birds(5, rand, '#6a6458');
  egrets.forEach((b) => root.add(b)); pelicans.forEach((b) => { b.scale.setScalar(1.8); root.add(b); });
  const heli = helicopter('#24425e', '#ffd23a'); heli.g.scale.setScalar(1.3); root.add(heli.g);
  const gGeo = gatorGeometry(1.2), { SOLID } = mats(), gators = [];
  for (const [cx, cz] of [[34, 2], [46, 6], [-36, -3], [-50, -6], [58, 10]]) {
    const m = new THREE.Mesh(gGeo, SOLID); m.castShadow = true; m.userData = { cx, cz, r: 3 + rand() * 4, a: rand() * 6.28, sp: (rand() < 0.5 ? -1 : 1) * (0.05 + rand() * 0.05) };
    root.add(m); gators.push(m);
  }
  const T = {
    sky, fog: FOG, near: 35, far: 290,
    hemi: ['#d2eaff', '#86784a', 1.05], sun: ['#ffd69a', 2.95], sunOff, env: sky, envI: 0.55,
    update(t) {
      water.tick(t);
      for (const g of gators) { const u = g.userData, a = u.a + t * u.sp; g.position.set(u.cx + Math.cos(a) * u.r, WL - 0.04 + Math.sin(t * 0.8 + u.a) * 0.03, u.cz + Math.sin(a) * u.r); g.rotation.y = -a + (u.sp > 0 ? Math.PI : 0); }
      const ha = t * 0.045; heli.g.position.set(150 + Math.cos(ha) * 70, 55 + Math.sin(t * 0.4) * 3, 190 + Math.sin(ha) * 50); heli.g.rotation.set(0.08, -ha - Math.PI, 0.1);
      heli.rotor.rotation.y = t * 28; heli.tail.rotation.x = t * 40; heli.light.visible = Math.sin(t * 6) > 0.6;
      egrets.forEach((b) => { const u = b.userData, a = u.a + t * 0.12 * u.s; b.position.set(-30 + Math.cos(a) * 40 * u.r, 20 + u.h, 40 + Math.sin(a) * 26 * u.r); b.rotation.y = -a; b.scale.set(1.3, 1.3 * Math.sin(t * 7 + u.ph), 1.3); });
      pelicans.forEach((b, i) => { const u = b.userData, x = ((t * 5 + i * 9 + u.ph * 10) % 260) - 130; b.position.set(x, 26 + u.h + i * 1.4, -45 + i * 2.2); b.rotation.y = -Math.PI / 2; b.scale.set(1.8, 1.8 * (0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + u.ph))), 1.8); });
    },
  };
  T.update(0);                                              // helikopter, aligatory i ptaki od razu na swoich trasach (nie w środku mapy)
  return T;
}

// ======================================================================================================
//                    MAGAZYN → JACHTY (dwa jachty na otwartym morzu w słoneczny dzień)
// ======================================================================================================
// Mapa i kolizje: magazyn-data.js. Tu tylko otoczenie: niebo z kłębiastymi chmurami, głębokie morze z falami,
// piana wokół kadłubów, boje, wysepki z palmami, miasto na horyzoncie, przepływający jacht i mewy.
function themeYachts(M, root) {
  const rand = rng(20261120), { CX, HALF, STERN, BOW, WL, GATE_BOAT } = YACHT;
  const sunOff = V3(16, 30, -12);
  const sunDir = sunOff.clone().normalize();
  const FOG = '#cfe6f4';
  const sky = skyTexture({
    stops: [[90, '#1f63c4'], [60, '#2f7ad6'], [35, '#549dea'], [18, '#86bff2'], [8, '#b5daf7'], [2, '#dcefff'], [0, '#e9f5fc'], [-2, FOG], [-15, '#3d7fb5'], [-90, '#163a66']],
    sun: { dir: sunDir, r: 22, disc: '#fffdf2', glow: [[420, 'rgba(255,255,240,.28)'], [160, 'rgba(255,252,230,.55)'], [60, 'rgba(255,255,248,.95)']] },
    paint: (x, W, H, px, wrap) => {
      const r = rng(311);
      // kłębiaste cumulusy nisko nad horyzontem (jak na zdjęciu) i rzadkie pierzaste smugi wyżej
      for (let i = 0; i < 26; i++) {
        const cx = r() * W, el = 2 + r() * 9, cy = elevY(H, el), w = 60 + r() * 170, n = 5 + Math.floor(r() * 6);
        for (let k = 0; k < n; k++) {
          const ox = (k / (n - 1) - 0.5) * w, rr = (14 + r() * 26) * (1 - Math.abs(k / (n - 1) - 0.5)), oy = -rr * (0.3 + r() * 0.5);
          wrap((o) => {
            x.fillStyle = 'rgba(190,210,230,.55)'; x.beginPath(); x.arc(cx + ox + o, cy + oy + rr * 0.25, rr, 0, Math.PI * 2); x.fill();   // cień pod spodem
            x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.arc(cx + ox + o, cy + oy, rr, 0, Math.PI * 2); x.fill();
          });
        }
        wrap((o) => { x.fillStyle = 'rgba(220,234,246,.9)'; x.fillRect(cx - w / 2 - 20 + o, cy - 2, w + 40, 6); });
      }
      for (let i = 0; i < 18; i++) {
        const el = 25 + r() * 40, y = elevY(H, el), cx = r() * W, w = 200 + r() * 420;
        x.fillStyle = `rgba(255,255,255,${0.12 + r() * 0.18})`; wrap((o) => { x.beginPath(); x.ellipse(cx + o, y, w / 2, 3 + r() * 6, -0.05, 0, Math.PI * 2); x.fill(); });
      }
    },
  });

  // ---- morze ----
  const water = makeWater({ y: WL, seg: 110, color: '#1d5a9a', rough: 0.22, metal: 0.35, env: sky, envI: 0.95, amp: 0.13, freq: 0.16, speed: 0.9 });   // 110 segmentów: fale długie, fasetki prawie te same, ~20 tys. trójkątów mniej
  root.add(water.mesh);
  water.mesh.renderOrder = 1;                             // morze po jachtach: piksele zasłonięte pokładem i salonem odrzuca test głębi (było rysowane pierwsze)
  const K = new Kit();
  // piana wzdłuż kadłubów (biały postrzępiony pas przy linii wody) i przy motorówce
  const foam = (pts, w) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bz - az, dz = -(bx - ax), l = Math.hypot(dx, dz) || 1, wa = w * (0.6 + rand() * 0.8), wb = w * (0.6 + rand() * 0.8);
      const A = V3(ax, WL + 0.12, az), B = V3(bx, WL + 0.12, bz), A2 = V3(ax + dx / l * wa, WL + 0.1, az + dz / l * wa), B2 = V3(bx + dx / l * wb, WL + 0.1, bz + dz / l * wb);
      K.tris([A, B, B2, A, B2, A2], i % 3 ? '#f4fbff' : '#d9eefb');
    }
  };
  for (const c of [-CX, CX]) for (const sx of [-1, 1]) {
    const pts = []; for (let z = STERN; z <= BOW - 1; z += 0.5) pts.push([c + sx * yachtHalf(z) * 0.95, z]);
    foam(sx > 0 ? pts : pts.reverse(), 0.8);
  }
  for (const c of [-CX, CX]) foam([[c + HALF * 0.95, STERN - 0.1], [c - HALF * 0.95, STERN - 0.1]], 1.2);
  const bx = CX - HALF; foam([[-bx, GATE_BOAT[0] - 0.05], [bx, GATE_BOAT[0] - 0.05]], 0.5); foam([[bx, GATE_BOAT[1] + 0.05], [-bx, GATE_BOAT[1] + 0.05]], 0.5);
  // boje dookoła (czerwone i białe) – daleko od pokładów, kule ich nie widzą
  const buoys = [];
  for (const [x, z, col] of [[-30, -34, '#e2343c'], [30, -34, '#f4f4f0'], [-32, 34, '#f4f4f0'], [32, 34, '#e2343c'], [0, -40, '#ff8a3d'], [0, 40, '#ff8a3d']]) {
    const b = new THREE.Group(), bk = new Kit();
    bk.add(new THREE.CylinderGeometry(0.5, 0.75, 1.1, 8), col, M4(0, 0.2, 0)); bk.add(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 6), '#333a44', M4(0, 1.3, 0));
    bk.add(new THREE.ConeGeometry(0.28, 0.45, 6), col, M4(0, 2.1, 0)); bk.meshes(true).forEach((m) => b.add(m));
    b.position.set(x, WL, z); b.userData = { ph: rand() * 6.28 }; root.add(b); buoys.push(b);
  }
  // ---- wysepki z palmami i plażą (daleko, za mgiełką) ----
  const PC = { trunk: '#8a6a4c', trunk2: '#7a5a40', leaf: '#2f9a52', leaf2: '#24804a', nut: '#5a3a24' };
  for (const [x, z, r] of [[-150, 120, 26], [-210, -60, 18], [170, 160, 34], [230, -140, 22], [60, 260, 40], [-90, -230, 28]]) {
    const sand = jitter(new THREE.IcosahedronGeometry(1, 2), 0.18, rand); sand.scale(r, r * 0.16, r * 0.8);
    K.add(sand, '#f1dfb0', M4(x, WL - 0.6, z));
    const hill = jitter(new THREE.IcosahedronGeometry(1, 1), 0.25, rand); hill.scale(r * 0.6, r * 0.32, r * 0.45);
    K.add(hill, '#4fa45a', M4(x + r * 0.1, WL + 0.6, z));
    const n = Math.round(r / 4);
    for (let i = 0; i < n; i++) { const a = rand() * 6.28, d = r * (0.25 + rand() * 0.5); addPalm(K, x + Math.cos(a) * d, WL + r * 0.12, z + Math.sin(a) * d * 0.8, 6 + rand() * 6, rand, PC); }
  }
  // latarnia morska na jednej z wysp
  K.add(new THREE.CylinderGeometry(1.4, 2.0, 16, 10), '#f6f2ea', M4(-150, WL + 10, 120)); K.add(new THREE.CylinderGeometry(1.45, 1.45, 3, 10), '#e2343c', M4(-150, WL + 6, 120));
  K.add(new THREE.CylinderGeometry(1.45, 1.45, 3, 10), '#e2343c', M4(-150, WL + 12, 120)); K.add(new THREE.CylinderGeometry(1.1, 1.1, 1.6, 10), '#ffe8a0', M4(-150, WL + 18.8, 120), 'glow');
  K.add(new THREE.ConeGeometry(1.6, 1.8, 10), '#e2343c', M4(-150, WL + 20.5, 120));
  // ---- miasto na horyzoncie (pastelowe wieżowce, jak Vice City z daleka) ----
  const TOW = ['#f3e3cf', '#d9ecf2', '#f6d2dc', '#cfe5e0', '#e8e2f4', '#fdf2df', '#bcd6ea'];
  for (let i = 0; i < 46; i++) {
    const a = -0.55 + (i / 45) * 1.1 + (rand() - 0.5) * 0.02, d = 420 + rand() * 60, w = 10 + rand() * 18, h = 20 + rand() * 70 * (1 - Math.abs(a) * 0.9);
    K.box(w, h, w, TOW[Math.floor(rand() * TOW.length)], M4(Math.sin(a) * d, WL + h / 2, Math.cos(a) * d, a));
    if (rand() < 0.3) K.box(w * 0.5, h * 0.25, w * 0.5, TOW[Math.floor(rand() * TOW.length)], M4(Math.sin(a) * d, WL + h + h * 0.12, Math.cos(a) * d, a));
  }
  K.meshes(false).forEach((m) => root.add(m));
  // ---- przepływający w oddali jacht i skuter z kilwaterem ----
  const far = new THREE.Group(); {
    const fk = new Kit();
    fk.box(4, 1.6, 18, '#f4f6f8', M4(0, 0.6, 0)); fk.box(3.2, 1.4, 9, '#f4f6f8', M4(0, 2.1, -1)); fk.box(3.25, 0.6, 7, '#0e1622', M4(0, 2.2, -0.5));
    fk.box(2.6, 1.0, 4, '#f4f6f8', M4(0, 3.3, -2)); fk.add(new THREE.ConeGeometry(2, 5, 4), '#f4f6f8', M4(0, 0.6, 11, Math.PI / 4, Math.PI / 2, 0, 1, 1, 0.55));
    fk.tris([V3(-2, 0.05, -9), V3(2, 0.05, -9), V3(9, 0.03, -45), V3(-2, 0.05, -9), V3(9, 0.03, -45), V3(-9, 0.03, -45)], '#e4f2fb');
    fk.meshes(false).forEach((m) => far.add(m));
  }
  root.add(far);
  const ski = new THREE.Group(); {
    const sk = new Kit(); sk.box(0.9, 0.5, 2.6, '#ff2e93', M4(0, 0.25, 0)); sk.box(0.5, 0.5, 0.8, '#1b1f26', M4(0, 0.7, -0.3));
    sk.tris([V3(-0.4, 0.04, -1.3), V3(0.4, 0.04, -1.3), V3(2.2, 0.02, -12), V3(-0.4, 0.04, -1.3), V3(2.2, 0.02, -12), V3(-2.2, 0.02, -12)], '#eef7fd');
    sk.meshes(false).forEach((m) => ski.add(m));
  }
  root.add(ski);
  const flock = birds(10, rand, '#f2f4f6'); flock.forEach((b) => root.add(b));
  return {
    sky, fog: FOG, near: 90, far: 560,
    hemi: ['#e6f3ff', '#9cbdd6', 1.35], sun: ['#fff6e6', 3.2], sunOff, env: sky, envI: 0.75,
    update(t) {
      water.tick(t);
      buoys.forEach((b) => { const p = b.userData.ph; b.position.y = WL + Math.sin(t * 1.3 + p) * 0.15; b.rotation.set(Math.sin(t * 1.1 + p) * 0.12, 0, Math.cos(t * 0.9 + p) * 0.12); });
      const fa = t * 0.012; far.position.set(Math.cos(fa) * 190, WL + Math.sin(t * 0.8) * 0.1, Math.sin(fa) * 190); far.rotation.y = -fa + Math.PI;
      const sa = t * 0.09; ski.position.set(Math.cos(sa) * 60, WL + 0.1 + Math.sin(t * 3) * 0.06, 4 + Math.sin(sa) * 46); ski.rotation.set(0, -sa + Math.PI, Math.sin(t * 2) * 0.08);
      flock.forEach((b) => { const u = b.userData, a = u.a + t * 0.22 * u.s; b.position.set(Math.cos(a) * 38 * u.r, 20 + u.h, Math.sin(a) * 34 * u.r); b.rotation.y = -a; b.scale.set(1, Math.sin(t * 8 + u.ph), 1); });
    },
  };
}
// ======================================================================================================
//                 ICE → IGLOO (zimowy obóz nad zamarzniętym jeziorem, mroźne słoneczne popołudnie)
// ======================================================================================================
// Mapa i kolizje: iglo-data.js, grafika: iglo-scena.js. Tu otoczenie: zimowe niebo z cienkimi chmurami, słońce z zachodu
// (z boku dla obu stron – nikt nie patrzy w słońce), ośnieżone góry na horyzoncie, padający śnieg i kruki.
function themeSnow(M, root) {
  const rand = rng(2077);
  const sunOff = V3(-26, 21, 0);
  const FOG = '#dce7f2';
  const sky = skyTexture({
    stops: [[90, '#2f6fc4'], [55, '#4b8ad6'], [30, '#82b2e6'], [14, '#b5d0ee'], [6, '#d9e6f2'], [2, '#efe6e0'], [0, FOG], [-6, '#c9d6e2'], [-90, '#8c9cb0']],
    sun: { dir: sunOff.clone().normalize(), r: 24, disc: '#fffaf0', glow: [[560, 'rgba(255,226,190,.26)'], [220, 'rgba(255,236,206,.42)'], [90, 'rgba(255,250,236,.95)']] },
    paint: (x, W, H, px, wrap) => {
      const r = rng(77);
      for (let i = 0; i < 38; i++) {                          // cienkie, rozciągnięte chmury (mroźne niebo)
        const el = 7 + r() * 30, cy = elevY(H, el), cx = r() * W, len = (90 + r() * 220) * (1 - el / 60), th = 3 + r() * 7;
        wrap((o) => { for (let k = 0; k < 4; k++) { x.fillStyle = `rgba(255,255,255,${0.16 + r() * 0.18})`; x.beginPath(); x.ellipse(cx + o + (k - 1.5) * len * 0.35, cy + (r() - 0.5) * th, len * (0.35 + r() * 0.25), th * (0.6 + r() * 0.5), 0, 0, Math.PI * 2); x.fill(); } });
      }
      const y0 = elevY(H, 7), y1 = elevY(H, -1), g = x.createLinearGradient(0, y0, 0, y1);   // mroźna mgiełka nad horyzontem
      g.addColorStop(0, 'rgba(236,242,248,0)'); g.addColorStop(1, 'rgba(236,242,248,.85)'); x.fillStyle = g; x.fillRect(0, y0, W, y1 - y0);
    },
  });
  // ---- góry na horyzoncie: szaroniebieskie stożki ze śnieżnymi czapami (we mgle) ----
  const far = new Kit(), MT = ['#8ea4c0', '#7f96b4', '#97accb', '#869cb9'];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 + (rand() - 0.5) * 0.12, d = 205 + rand() * 60, h = 34 + rand() * 58, rr = h * (0.95 + rand() * 0.55), x = Math.cos(a) * d, z = Math.sin(a) * d, ry = rand() * 6;
    far.add(new THREE.ConeGeometry(rr, h, 7, 1), MT[i % MT.length], M4(x, h / 2 - 8, z, 0, ry));
    far.add(new THREE.ConeGeometry(rr * 0.4 * 1.04, h * 0.4, 7, 1), '#f2f6fb', M4(x, h - 8 - h * 0.2 + 0.4, z, 0, ry));
    if (rand() < 0.5) { const h2 = h * (0.5 + rand() * 0.3), a2 = a + (rand() - 0.5) * 0.08, d2 = d - 15 - rand() * 15, x2 = Math.cos(a2) * d2, z2 = Math.sin(a2) * d2;
      far.add(new THREE.ConeGeometry(h2, h2, 6, 1), MT[(i + 1) % MT.length], M4(x2, h2 / 2 - 8, z2, 0, ry + 1)); far.add(new THREE.ConeGeometry(h2 * 0.36, h2 * 0.36, 6, 1), '#eef3f9', M4(x2, h2 - 8 - h2 * 0.18 + 0.3, z2, 0, ry + 1)); }
  }
  far.meshes(false).forEach((m) => { m.userData.deco = true; root.add(m); });
  // ---- padający śnieg: płatki krążą w pudełku nad polem gry (ruch w shaderze, bez pracy procesora) ----
  const N = 5000, pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = (rand() * 2 - 1) * 45; pos[i * 3 + 1] = rand() * 28; pos[i * 3 + 2] = (rand() * 2 - 1) * 50; seed[i] = rand() * 6.283; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  geo.boundingSphere = new THREE.Sphere(V3(0, 14, 0), 80);
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cx = cv.getContext('2d'), rg = cx.createRadialGradient(16, 16, 0, 16, 16, 16);
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.45, 'rgba(255,255,255,.85)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = rg; cx.fillRect(0, 0, 32, 32);
  const flake = new THREE.CanvasTexture(cv); flake.colorSpace = THREE.SRGBColorSpace;
  const uT = { value: 0 };
  const mat = new THREE.PointsMaterial({ color: '#ffffff', size: 0.12, map: flake, transparent: true, opacity: 0.95, depthWrite: false, sizeAttenuation: true });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uT;
    sh.vertexShader = 'uniform float uT;\nattribute float aSeed;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.y = mod(position.y - uT * (0.8 + 0.6 * fract(aSeed * 3.7)), 28.0);
      transformed.x = mod(position.x + 45.0 + uT * 0.4 + sin(uT * 0.7 + aSeed) * 0.7, 90.0) - 45.0;
      transformed.z += cos(uT * 0.5 + aSeed * 1.3) * 0.6;`);
  };
  mat.customProgramCacheKey = () => 'bean-snowfall';
  const snow = new THREE.Points(geo, mat); snow.frustumCulled = false; snow.renderOrder = 3; root.add(snow);
  // ---- kruki krążące nad lasem ----
  const ravens = birds(7, rand, '#23232a');
  ravens.forEach((b) => { b.scale.setScalar(1.4); root.add(b); });
  const T = {
    sky, fog: FOG, near: 40, far: 320,
    hemi: ['#d8e8ff', '#9db0c6', 1.05], sun: ['#ffe8cc', 2.45], sunOff, env: sky, envI: 0.5,
    update(t) {
      uT.value = t;
      ravens.forEach((b, i) => { const u = b.userData, a = u.a + t * 0.1 * u.s; b.position.set(40 * Math.cos(a) * u.r + (i % 2 ? 30 : -30), 22 + u.h, 50 * Math.sin(a) * u.r); b.rotation.y = -a; b.scale.set(1.4, 1.4 * Math.sin(t * 6 + u.ph), 1.4); });
    },
  };
  T.update(0);
  return T;
}

// ======================================================================================================
//            KASKADY → jesienna wyspa-diorama nad morzem chmur (złote popołudnie)
// ======================================================================================================
// Mapa i kolizje: kaskady-data.js, grafika: kaskady-scena.js (woda i wodospady animuje root.userData.tick – wołane stąd co klatkę).
// Tu otoczenie: ciepłe niebo z niskim słońcem z zachodu (z boku dla obu stron), morze chmur pod wyspą, latające wysepki
// z drzewami i wodospadami, spadające jesienne liście i ptaki.
function themeCascades(M, root) {
  const rand = rng(1122);
  const sunOff = V3(-24, 19, -7);
  const FOG = '#f1dcc3';
  const sky = skyTexture({
    stops: [[90, '#3a74c8'], [60, '#4f8bd6'], [35, '#86b4e6'], [18, '#bcd3ea'], [8, '#f2d9b8'], [3, '#ffd6a0'], [0, FOG], [-8, '#f4e4d2'], [-90, '#e8d6c4']],
    sun: { dir: sunOff.clone().normalize(), r: 26, disc: '#fff4dc', glow: [[620, 'rgba(255,196,130,.30)'], [240, 'rgba(255,214,160,.45)'], [95, 'rgba(255,244,220,.95)']] },
    paint: (x, W, H, px, wrap) => {
      const r = rng(31);
      for (let i = 0; i < 44; i++) {                          // pierzaste chmury w złotym świetle
        const el = 6 + r() * 34, cy = elevY(H, el), cx = r() * W, len = (70 + r() * 200) * (1 - el / 70), th = 4 + r() * 9;
        wrap((o) => {
          for (let k = 0; k < 5; k++) {
            x.fillStyle = `rgba(255,${236 + Math.floor(r() * 19)},${214 + Math.floor(r() * 30)},${0.18 + r() * 0.22})`;
            x.beginPath(); x.ellipse(cx + o + (k - 2) * len * 0.3, cy + (r() - 0.5) * th, len * (0.3 + r() * 0.25), th * (0.6 + r() * 0.5), 0, 0, Math.PI * 2); x.fill();
          }
        });
      }
    },
  });
  // ---- morze chmur pod wyspą: płaszczyzna z miękkimi kłębami + bryły chmur przy brzegach ----
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const cx = cv.getContext('2d');
  cx.fillStyle = '#f3e3d0'; cx.fillRect(0, 0, 512, 512);
  const cr = rng(5);
  for (let i = 0; i < 160; i++) {
    const x = cr() * 512, y = cr() * 512, rr = 20 + cr() * 70, g = cx.createRadialGradient(x, y, 0, x, y, rr);
    g.addColorStop(0, `rgba(255,255,255,${0.35 + cr() * 0.4})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { cx.save(); cx.translate(ox, oy); cx.fillStyle = g; cx.fillRect(x - rr, y - rr, rr * 2, rr * 2); cx.restore(); }
  }
  const ctex = new THREE.CanvasTexture(cv); ctex.wrapS = ctex.wrapT = THREE.RepeatWrapping; ctex.repeat.set(14, 14); ctex.colorSpace = THREE.SRGBColorSpace;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.MeshBasicMaterial({ map: ctex, color: '#fff1e2' }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -12; sea.userData.deco = true; root.add(sea);
  const puffs = new Kit(), PUFF = ['#fffaf2', '#fbeee0', '#ffffff', '#f6e3cf'];
  for (let i = 0; i < 70; i++) {
    const a = rand() * Math.PI * 2, d = 36 + rand() * 170, x = Math.cos(a) * d * 0.9, z = Math.sin(a) * d * 1.15, s = 4 + rand() * 9;
    for (let k = 0; k < 4; k++) puffs.add(jitter(new THREE.IcosahedronGeometry(s * (0.6 + rand() * 0.5), 1), s * 0.15, rand), PUFF[(i + k) % 4], M4(x + (rand() - 0.5) * s * 2, -11 + rand() * 4, z + (rand() - 0.5) * s * 2, 0, 0, 0, 1, 0.55, 1));
  }
  const pm = new THREE.Mesh(puffs.geometry('solid'), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, emissive: '#f0d6bc', emissiveIntensity: 0.35 }));
  pm.userData.deco = true; root.add(pm);
  // ---- latające wysepki: blok rudej ziemi z trawą, drzewa, skalny stożek pod spodem; niektóre z wodospadem ----
  const isles = [];
  const LV = ['#f0862e', '#d9472b', '#f2b632', '#5f9e35', '#e8742a'], ER = ['#c8693c', '#bd5f36', '#d17545'], PN = ['#2f6b4a', '#357452'];
  const ISL = [[-62, 6, -40, 9], [70, 12, 30, 11], [-48, 18, 72, 7], [55, 2, -78, 8], [-95, 10, 15, 13], [100, 20, -20, 9], [10, 26, 115, 10], [-20, 14, -120, 12]];
  for (const [x, y, z, s] of ISL) {
    const k = new Kit(), h = s * 0.55;
    k.box(s, h, s * 0.8, ER[Math.floor(rand() * 3)], M4(0, -h / 2, 0));
    k.box(s + 0.3, 0.35, s * 0.8 + 0.3, '#86b83f', M4(0, 0.1, 0));
    k.add(jitter(new THREE.ConeGeometry(s * 0.55, s * 1.2, 6, 2), s * 0.08, rand), '#a9522f', M4(0, -h - s * 0.6, 0, Math.PI));
    const n = 1 + Math.floor(rand() * 3);
    for (let i = 0; i < n; i++) {
      const tx = (rand() - 0.5) * s * 0.6, tz = (rand() - 0.5) * s * 0.5, ts = s * (0.12 + rand() * 0.08);
      k.add(new THREE.CylinderGeometry(ts * 0.15, ts * 0.22, ts * 2.2, 5), '#6b4a32', M4(tx, ts * 1.1 + 0.2, tz));
      if (rand() < 0.4) k.add(new THREE.ConeGeometry(ts * 0.9, ts * 3.2, 7), PN[i % 2], M4(tx, ts * 3.2, tz));
      else for (let j = 0; j < 3; j++) k.add(jitter(new THREE.IcosahedronGeometry(ts * (0.8 + rand() * 0.4), 0), ts * 0.15, rand), LV[Math.floor(rand() * LV.length)], M4(tx + (rand() - 0.5) * ts, ts * 2.6 + rand() * ts * 0.6, tz + (rand() - 0.5) * ts));
    }
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rand() * Math.PI * 2;
    for (const m of k.meshes(false)) { m.userData.deco = true; g.add(m); }
    if (rand() < 0.6) {                                                                              // wodospad z krawędzi wysepki
      const fall = new THREE.Mesh(new THREE.PlaneGeometry(s * 0.18, s * 3.2), new THREE.MeshBasicMaterial({ color: '#c9f3f7', transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
      fall.position.set(s * 0.2, -s * 1.5, s * 0.41); fall.userData.deco = true; g.add(fall);
    }
    g.userData = { y, ph: rand() * 6.28, sp: 0.25 + rand() * 0.2 };
    root.add(g); isles.push(g);
  }
  // ---- spadające liście (ruch w shaderze, kolory w wierzchołkach) ----
  const N = 1400, pos = new Float32Array(N * 3), seed = new Float32Array(N), col = new Float32Array(N * 3), C = new THREE.Color();
  const LC = ['#f0862e', '#e8742a', '#d9472b', '#f2b632', '#c93a26'];
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (rand() * 2 - 1) * 30; pos[i * 3 + 1] = rand() * 16; pos[i * 3 + 2] = (rand() * 2 - 1) * 38; seed[i] = rand() * 6.283;
    C.set(LC[i % LC.length]); col[i * 3] = C.r; col[i * 3 + 1] = C.g; col[i * 3 + 2] = C.b;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.boundingSphere = new THREE.Sphere(V3(0, 8, 0), 60);
  const lc = document.createElement('canvas'); lc.width = lc.height = 32; const lx = lc.getContext('2d');
  lx.fillStyle = '#fff'; lx.beginPath(); lx.ellipse(16, 16, 13, 7, 0.6, 0, Math.PI * 2); lx.fill();
  const leafTex = new THREE.CanvasTexture(lc);
  const uT = { value: 0 };
  const lmat = new THREE.PointsMaterial({ size: 0.16, map: leafTex, vertexColors: true, transparent: true, alphaTest: 0.4, depthWrite: true, sizeAttenuation: true });
  lmat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uT;
    sh.vertexShader = 'uniform float uT;\nattribute float aSeed;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.y = mod(position.y - uT * (0.45 + 0.35 * fract(aSeed * 3.7)), 16.0) + 0.3;
      transformed.x = mod(position.x + 30.0 + uT * 0.6 + sin(uT * 1.3 + aSeed) * 1.1, 60.0) - 30.0;
      transformed.z += cos(uT * 0.9 + aSeed * 1.7) * 0.9;`);
  };
  lmat.customProgramCacheKey = () => 'kaskady-leaves';
  const leaves = new THREE.Points(geo, lmat); leaves.frustumCulled = false; leaves.renderOrder = 3; root.add(leaves);
  // ---- ptaki nad wyspą ----
  const flock = birds(9, rand, '#3a2a2a');
  flock.forEach((b) => { b.scale.setScalar(1.2); root.add(b); });
  const T = {
    sky, fog: FOG, near: 60, far: 360,
    hemi: ['#d6e6ff', '#b08a6a', 1.05], sun: ['#ffd9aa', 2.6], sunOff, env: sky, envI: 0.45,
    update(t) {
      uT.value = t; if (root.userData.tick) root.userData.tick(t);
      ctex.offset.set(t * 0.004, t * 0.002);
      for (const g of isles) { const u = g.userData; g.position.y = u.y + Math.sin(t * u.sp + u.ph) * 0.8; g.rotation.y += 0.0004; }
      flock.forEach((b, i) => { const u = b.userData, a = u.a + t * 0.12 * u.s; b.position.set(34 * Math.cos(a) * u.r + (i % 2 ? 18 : -18), 17 + u.h, 44 * Math.sin(a) * u.r); b.rotation.y = -a; b.scale.set(1.2, 1.2 * Math.sin(t * 7 + u.ph), 1.2); });
    },
  };
  T.update(0);
  return T;
}

// ======================================================================================================
//            MARS (baza badawcza na lewitującej wyspie, zakurzone marsjańskie popołudnie)
// ======================================================================================================
// Mapa i kolizje: mars-data.js, grafika: mars-scena.js. Tu otoczenie: maślano-łososiowe niebo z pyłem, małe słońce z niebieską
// poświatą (tak wygląda na Marsie), dwa księżyce, lewitujące wyspy z iglicami w oddali, pył niesiony wiatrem, wir pyłowy, dron nad bazą
// i migające światła mapy (siatki 'mars-blink' ze sceny).
function themeMars(M, root) {
  const rand = rng(1976);
  const sunOff = V3(-24, 21, 0);                                // słońce z zachodu: z boku dla obu stron
  const FOG = '#d6a283';
  const sky = skyTexture({
    stops: [[90, '#6e3d33'], [55, '#8f5243'], [30, '#b46e54'], [14, '#cc8a68'], [6, '#dba07e'], [2, '#e4b393'], [0, FOG], [-8, '#b9765a'], [-90, '#5e3226']],
    sun: { dir: sunOff.clone().normalize(), r: 15, disc: '#fff6e8', glow: [[420, 'rgba(150,190,230,.16)'], [170, 'rgba(170,205,240,.38)'], [60, 'rgba(225,240,255,.9)']] },
    paint: (x, W, H, px, wrap) => {
      const r = rng(41);
      for (let i = 0; i < 46; i++) {                          // pasma pyłu na niebie
        const el = 3 + r() * 24, cy = elevY(H, el), cx = r() * W, len = (120 + r() * 300) * (1 - el / 50), th = 2 + r() * 6;
        const col = `rgba(${230 + r() * 25 | 0},${170 + r() * 40 | 0},${130 + r() * 30 | 0},${0.12 + r() * 0.16})`;
        wrap((o) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx + o, cy, len, th, 0, 0, Math.PI * 2); x.fill(); });
      }
      const y0 = elevY(H, 9), y1 = elevY(H, -2), g = x.createLinearGradient(0, y0, 0, y1);   // gęsty pył nad horyzontem
      g.addColorStop(0, 'rgba(226,170,132,0)'); g.addColorStop(1, 'rgba(226,170,132,.9)'); x.fillStyle = g; x.fillRect(0, y0, W, y1 - y0);
      x.fillStyle = 'rgba(255,240,230,.55)'; for (let i = 0; i < 40; i++) { const y = elevY(H, 50 + r() * 38); x.fillRect(r() * W, y, 2, 2); }
    },
  });
  // ---- księżyce (Fobos i Dejmos): poszarpane, szare bryły wysoko na niebie ----
  const moons = new Kit();
  moons.add(jitter(new THREE.IcosahedronGeometry(9, 1), 2.6, rand), '#8d7e74', M4(-95, 150, -150, 0.3, 0.5, 0, 1.3, 1, 1));
  moons.add(jitter(new THREE.IcosahedronGeometry(4.5, 0), 1.4, rand), '#a3938a', M4(120, 175, 60, 0.2, 1.2, 0, 1.2, 0.9, 1));
  moons.meshes(false).forEach((m) => { m.userData.deco = true; m.material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false }); root.add(m); });
  // ---- dalekie lewitujące wyspy: płaski wierzch z klocków, iglice, zwisające skały (w mgle pyłu) ----
  const far = new Kit(), RK = ['#a9472b', '#9a3f26', '#b5532f', '#8d3822', '#7c3220', '#6b2b1d'];
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 + (rand() - 0.5) * 0.3, d = 95 + rand() * 150, x0 = Math.cos(a) * d, z0 = Math.sin(a) * d, y0 = -28 + rand() * 60, R = 6 + rand() * 14;
    for (let k = 0; k < 9; k++) {
      const ax = (rand() - 0.5) * R * 1.4, az = (rand() - 0.5) * R * 1.4, w = R * (0.35 + rand() * 0.4), dep = R * (0.5 + rand() * 1.3);
      far.add(new THREE.BoxGeometry(w, 1.6, w), RK[k % 3], M4(x0 + ax, y0, z0 + az));
      far.add(new THREE.BoxGeometry(w * 0.7, dep, w * 0.7), RK[3 + (k % 3)], M4(x0 + ax, y0 - 0.8 - dep / 2, z0 + az));
      if (rand() < 0.35) far.add(new THREE.BoxGeometry(w * 0.3, dep * 0.9, w * 0.3), RK[5], M4(x0 + ax + w * 0.2, y0 - dep - dep * 0.3, z0 + az));
    }
    for (let k = 0; k < 2 + Math.floor(rand() * 3); k++) {
      const h = 4 + rand() * R * 1.1, sx = (rand() - 0.5) * R, sz = (rand() - 0.5) * R;
      far.add(new THREE.BoxGeometry(2 + rand() * 2, h, 2 + rand() * 2), RK[k % 3], M4(x0 + sx, y0 + 0.8 + h / 2, z0 + sz));
      far.add(new THREE.BoxGeometry(1.2, h * 0.4, 1.2), RK[(k + 1) % 3], M4(x0 + sx, y0 + 0.8 + h + h * 0.2, z0 + sz));
    }
    if (rand() < 0.4) { far.add(new THREE.BoxGeometry(4, 2.6, 3), '#e4e8ec', M4(x0, y0 + 2.1, z0)); far.add(new THREE.BoxGeometry(0.3, 0.3, 0.3), '#5ff2e6', M4(x0 + 2, y0 + 3.6, z0), 'glow'); }
  }
  far.meshes(false).forEach((m) => { m.userData.deco = true; root.add(m); });
  // ---- pył niesiony wiatrem (ruch w shaderze) i wir pyłowy na horyzoncie ----
  const dust = (N, size, color, opacity, place, move, key) => {
    const pos = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) { const p = place(i); pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2]; seed[i] = rand() * 6.283; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    geo.boundingSphere = new THREE.Sphere(V3(0, 0, 0), 400);
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c2 = cv.getContext('2d'), rg = c2.createRadialGradient(16, 16, 0, 16, 16, 16);
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); c2.fillStyle = rg; c2.fillRect(0, 0, 32, 32);
    const tex = new THREE.CanvasTexture(cv), uT = { value: 0 };
    const mat = new THREE.PointsMaterial({ color, size, map: tex, transparent: true, opacity, depthWrite: false, sizeAttenuation: true });
    mat.onBeforeCompile = (sh) => { sh.uniforms.uT = uT; sh.vertexShader = 'uniform float uT;\nattribute float aSeed;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + move); };
    mat.customProgramCacheKey = () => key;
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 3; root.add(pts);
    return uT;
  };
  const uDust = dust(2600, 0.09, '#f1c09a', 0.7, () => [(rand() * 2 - 1) * 50, rand() * 16, (rand() * 2 - 1) * 55],
    'transformed.x = mod(position.x + 50.0 + uT * (1.6 + 0.8 * fract(aSeed * 2.1)), 100.0) - 50.0; transformed.y += sin(uT * 0.6 + aSeed) * 0.5;', 'bean-mars-dust');
  const uDevil = dust(1400, 0.9, '#c98a64', 0.45, (i) => [0, (i / 1400) * 46, 0],
    'float hh = position.y, rr = 1.5 + hh * 0.22 + sin(hh * 0.4 + uT) * 0.6, aa = aSeed * 3.0 + uT * (2.2 - hh * 0.02);\n' +
    'transformed = vec3(150.0 + cos(aa) * rr + sin(uT * 0.13) * 6.0, -6.0 + hh, -70.0 + sin(aa) * rr);', 'bean-mars-devil');
  // ---- dron krążący nad bazą (migające światło) ----
  const drone = new THREE.Group(), dk = new Kit();
  dk.box(0.7, 0.18, 0.7, '#e4e8ec', M4(0, 0, 0)); dk.box(0.3, 0.1, 0.3, '#3b4149', M4(0, -0.12, 0));
  for (const [ax, az] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { dk.box(0.6, 0.05, 0.08, '#3b4149', M4(ax * 0.35, 0.02, az * 0.35, 0, Math.atan2(az, ax))); dk.add(new THREE.CylinderGeometry(0.28, 0.28, 0.02, 10), '#2a2f36', M4(ax * 0.55, 0.08, az * 0.55)); }
  dk.box(0.1, 0.1, 0.1, '#ff3a2a', M4(0, -0.2, 0.3), 'glow');
  dk.meshes(false).forEach((m) => { m.userData.deco = true; drone.add(m); }); drone.scale.setScalar(1.5); root.add(drone);
  // migające światła mapy (maszty, antena, latarnie) – szukane w scenie mapy
  const blink = []; (root.parent || root).traverse((o) => { if (o.name === 'mars-blink') blink.push(o); });
  const T = {
    sky, fog: FOG, near: 30, far: 260,
    hemi: ['#ffd9c2', '#7a3a26', 1.05], sun: ['#fff0dc', 2.6], sunOff, env: sky, envI: 0.5,
    update(t) {
      uDust.value = t; uDevil.value = t;
      blink.forEach((b, i) => { b.visible = Math.sin(t * 3.2 + i * 1.7) > 0.2; });
      const a = t * 0.16; drone.position.set(Math.cos(a) * 13, 12 + Math.sin(t * 0.7) * 1.2, Math.sin(a) * 20); drone.rotation.set(Math.sin(t) * 0.06, -a, 0.12);
    },
  };
  T.update(0);
  return T;
}

// ======================================================================================================
//            PORT (terminal kontenerowy nad turkusową zatoką, złota godzina)
// ======================================================================================================
// Mapa i kolizje: port-data.js, grafika z nabrzeżem i uliczką: port-scena.js. Tu otoczenie: niebo od lawendy do brzoskwini z różowymi
// kłębiastymi chmurami, turkusowe morze, wyspy z latarnią, kontenerowce na redzie, mewy, auta na jezdni za siatką oraz ruch części mapy:
// ładunek suwnicy ('port-ladunek', 'port-wozek') i kręcące się szyldy nad mostem ('port-obrot').
function themePort(M, root) {
  const rand = rng(1888);
  const sunOff = V3(-31, 23, 0);                                // słońce znad zatoki: z boku dla obu stron, długie cienie w poprzek mapy
  const FOG = '#efc4ad';
  const sky = skyTexture({
    stops: [[90, '#6f86c9'], [58, '#8b97d2'], [34, '#b3a8d6'], [18, '#dcb4c8'], [8, '#f5c2ae'], [2, '#ffd3a6'], [0, FOG], [-6, '#c99a96'], [-90, '#6a6076']],
        paint: (x, W, H, px, wrap) => {
      const r = rng(77), [sx, sy] = px(sunOff.clone().normalize());
      wrap((o) => {                                             // poświata gaśnie do przezroczystości w tym samym kolorze (bez szarej obwódki)
        for (const [R, c, a] of [[560, '255,204,190', 0.5], [230, '255,224,196', 0.6], [80, '255,244,218', 0.95]]) { const g = x.createRadialGradient(sx + o, sy, 0, sx + o, sy, R); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(sx + o - R, sy - R, R * 2, R * 2); }
        x.fillStyle = '#fffaf0'; x.beginPath(); x.ellipse(sx + o, sy, 20, 16, 0, 0, Math.PI * 2); x.fill();
      });
      for (let i = 0; i < 20; i++) {                            // cienkie pasma wysoko
        const cy = elevY(H, 22 + r() * 34), cx = r() * W, len = 90 + r() * 240, th = 2 + r() * 5, col = `rgba(255,${206 + r() * 24 | 0},${206 + r() * 24 | 0},${0.12 + r() * 0.16})`;
        wrap((o) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx + o, cy, len, th, 0, 0, Math.PI * 2); x.fill(); });
      }
      const puff = (cx, cy, s, a) => {                          // kłębiasta chmura z płaskim spodem: cień, środek, rozświetlony wierzch
        const b = []; for (let i = 0; i < 9; i++) { const t = i / 8 - 0.5; b.push([t * 190 * s, -(1 - Math.abs(t) * 1.7) * (18 + r() * 34) * s, (17 + r() * 22) * s * (1 - Math.abs(t) * 0.7)]); }
        wrap((o) => { x.save(); x.beginPath(); x.rect(cx + o - 220 * s, cy - 200 * s, 440 * s, 206 * s); x.clip();
          for (const [dy, k, col] of [[4, 1.1, `rgba(196,150,190,${a})`], [0, 1, `rgba(244,178,190,${a})`], [-6, 0.82, `rgba(255,205,196,${a})`], [-11, 0.55, `rgba(255,232,210,${a})`]]) for (const [bx, by, br] of b) { x.fillStyle = col; x.beginPath(); x.arc(cx + o + bx * s ** 0, cy + by + dy * s, br * k, 0, Math.PI * 2); x.fill(); }
          x.restore(); });
      };
      for (let i = 0; i < 15; i++) puff((i / 15) * W + r() * 90, elevY(H, 7 + r() * 17), 0.55 + r() * 0.8, 0.9);
      const y0 = elevY(H, 7), y1 = elevY(H, -2), g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(255,211,170,0)'); g.addColorStop(1, 'rgba(243,200,174,.95)'); x.fillStyle = g; x.fillRect(0, y0, W, y1 - y0);
    },
  });
  // ---- morze i ląd pod miastem ----
  const water = makeWater({ size: 1000, seg: 96, y: -2.5, color: '#27b3b4', rough: 0.22, metal: 0.12, env: sky, envI: 0.55, amp: 0.16, freq: 0.2, speed: 0.8 });
  water.mesh.userData.deco = true; root.add(water.mesh);
  const deco = (K, shadow = false) => K.meshes(shadow).forEach((m) => { m.userData.deco = true; root.add(m); });
  const land = new Kit();
  land.box(170, 5, 300, '#a1958f', M4(64.6, -2.6, 0));           // ląd na wschód od nabrzeża (wierzch 0,1 m pod placem)
  // piana przy nabrzeżu
  for (const [x0, w0, k] of [[-20.75, 0.55, 1], [-22.3, 0.16, 2.3]]) {      // postrzępiony pas przy murze i cieńszy dalej od brzegu
    let px = x0, pw = w0; for (let z = -96; z < 96; z += 1.5) { const nx = x0 - (Math.sin(z * 0.42 * k) + Math.sin(z * 0.17)) * 0.28 - rand() * 0.22, nw = w0 * (0.25 + rand() * 1.1), q = [V3(px, -2.24, z), V3(nx, -2.24, z + 1.5), V3(nx - nw, -2.24, z + 1.5), V3(px - pw, -2.24, z)]; land.tris([q[0], q[2], q[1], q[0], q[3], q[2]], '#dff3ec'); px = nx; pw = nw; }
  }
  // wyspy i wzgórza po drugiej stronie zatoki
  const wzg = [], gora = (kolor, m) => {                         // zaokrąglone wzgórze z grzbietami, jaśniejsze od góry (gładkie normalne)
    const g0 = new THREE.IcosahedronGeometry(1, 3); g0.deleteAttribute('normal'); g0.deleteAttribute('uv'); const g = mergeVertices(g0, 1e-3), p = g.attributes.position, a = rand() * 6, b = rand() * 6, c = new THREE.Color(kolor), col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.13 * Math.sin(x * 3.1 + a) * Math.cos(z * 2.7 + b) + 0.07 * Math.sin(x * 7.3 + z * 5.1 + b) + 0.04 * Math.sin(z * 11 + y * 8 + a), f = 0.86 + 0.24 * Math.max(0, y) + 0.05 * Math.sin(x * 9 + z * 8); p.setXYZ(i, x * k, y * k, z * k); col[i * 3] = c.r * f; col[i * 3 + 1] = c.g * f; col[i * 3 + 2] = c.b * f; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.applyMatrix4(m); g.computeVertexNormals(); wzg.push(g);
  };
  const pick3 = (l, i) => l[i % l.length];
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * (0.62 + 0.76 * (i / 10)), d = 190 + rand() * 90, x = Math.cos(a) * d, z = Math.sin(a) * d, R = 16 + rand() * 30, h = 9 + rand() * 20;
    for (let k = 0; k < 3; k++) { const q = R * (1 - k * 0.25), a2 = rand() * 6.28; gora(pick3(['#7f9f8c', '#93ad93', '#8896a8', '#9aa7b2'], i + k), M4(x + Math.cos(a2) * R * 0.7 * Math.min(k, 1), -5, z + Math.sin(a2) * R * 0.9 * Math.min(k, 1), 0, rand() * 3, 0, q, h * (0.9 + k * 0.35), q * 1.2)); }
  }
  { const x = -150, z = 62; land.add(jitter(new THREE.ConeGeometry(13, 7, 7), 2, rand), '#8d8286', M4(x, 0, z));   // latarnia morska na skale
    for (let i = 0; i < 5; i++) land.add(new THREE.CylinderGeometry(2.0 - i * 0.2, 2.2 - i * 0.2, 4, 10), i % 2 ? '#f3efe6' : '#d9503f', M4(x, 4 + i * 4, z)); land.add(new THREE.CylinderGeometry(1.2, 1.2, 1.8, 8), '#ffeebc', M4(x, 24.8, z), 'glow'); land.add(new THREE.ConeGeometry(1.8, 1.8, 8), '#3a4468', M4(x, 26.6, z)); }
  deco(land);
  { const m = new THREE.Mesh(mergeGeometries(wzg, false), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.userData.deco = true; root.add(m); }
  // ---- statki: kontenerowiec na redzie, drugi dalej, holownik (płyną powoli, kołyszą się) ----
  const COL = ['#e8743a', '#4668b4', '#e3d6ba', '#2f9a9c', '#cf4b36', '#8f97a8', '#efb02f'];
  const ship = (L, W, hull, rows) => {
    const K = new Kit(), g = new THREE.Group();
    K.box(L, 5, W, hull, M4(0, 1.4, 0)); K.box(L + 0.2, 1, W + 0.2, '#b23a30', M4(0, -1.2, 0)); K.tris([V3(L / 2, 4.6, -W / 2), V3(L / 2, 4.6, W / 2), V3(L / 2 + 9, 5.2, 0), V3(L / 2, -1.5, -W / 2), V3(L / 2, 4.6, -W / 2), V3(L / 2 + 9, 5.2, 0), V3(L / 2, -1.5, W / 2), V3(L / 2 + 9, 5.2, 0), V3(L / 2, 4.6, W / 2), V3(L / 2, -1.5, -W / 2), V3(L / 2 + 9, 5.2, 0), V3(L / 2, -1.5, W / 2)], hull);
    K.box(6, 13, W - 1, '#f3efe6', M4(-L / 2 + 6, 10, 0)); for (let k = 0; k < 4; k++) K.box(6.1, 0.8, W - 0.9, '#33475c', M4(-L / 2 + 6, 7 + k * 2.6, 0)); K.box(3, 4, 3, '#e8743a', M4(-L / 2 + 4, 18.4, 0)); K.box(0.4, 7, 0.4, '#5b6376', M4(-L / 2 + 8, 19, 0));
    const n = Math.floor((L - 16) / 6.6); for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const h = 2 + Math.floor(rand() * 3); for (let l = 0; l < h; l++) K.box(6.1, 2.5, 2.4, COL[Math.floor(rand() * COL.length)], M4(-L / 2 + 14 + i * 6.6, 5.2 + l * 2.6, (j - (rows - 1) / 2) * 2.55)); }
    K.meshes(false).forEach((m) => { m.userData.deco = true; g.add(m); }); root.add(g); return g;
  };
  const s1 = ship(70, 13, '#2f4a7a', 5), s2 = ship(52, 11, '#8a3a34', 4);
  const tug = new THREE.Group(), tk = new Kit(); tk.box(7, 1.8, 3.2, '#d9503f', M4(0, 0.4, 0)); tk.box(7.3, 0.4, 3.4, '#2c313c', M4(0, 1.2, 0)); tk.box(2.6, 2.2, 2.2, '#f3efe6', M4(0.4, 2.4, 0)); tk.box(2.7, 0.7, 2.3, '#33475c', M4(0.4, 2.9, 0)); tk.box(0.8, 1.8, 0.8, '#efb02f', M4(-1.6, 2.5, 0)); tk.meshes(false).forEach((m) => { m.userData.deco = true; tug.add(m); }); root.add(tug);
  // ---- mewy (machają skrzydłami) ----
  const gulls = []; for (let i = 0; i < 9; i++) {
    const g = new THREE.Group(), wings = []; const b = new Kit(); b.box(0.14, 0.14, 0.6, '#f7f3ea', M4(0, 0, 0)); b.box(0.06, 0.05, 0.14, '#efa02f', M4(0, 0, -0.36)); b.meshes(false).forEach((m) => { m.userData.deco = true; g.add(m); });
    for (const s of [-1, 1]) { const w = new Kit(); w.tris([V3(0, 0, -0.16), V3(0, 0, 0.18), V3(s * 0.95, 0.05, 0.1)], '#eef0f2'); w.tris([V3(s * 0.62, 0.035, -0.02), V3(s * 0.7, 0.04, 0.13), V3(s * 1.0, 0.05, 0.12)], '#5b6376'); const p = new THREE.Group(); w.meshes(false).forEach((m) => { m.userData.deco = true; p.add(m); }); g.add(p); wings.push([p, s]); }
    root.add(g); gulls.push({ g, wings, r: 9 + rand() * 26, y: 9 + rand() * 9, a: rand() * 6.28, v: (0.16 + rand() * 0.16) * (rand() < 0.5 ? 1 : -1), cx: -12 + rand() * 14, cz: (rand() - 0.5) * 40 });
  }
  // ---- auta na jezdni za siatką ----
  const cars = []; const LANES = [[24.0, 1, 7.5, '#e0503c', '#ffffff'], [24.0, 1, 7.5, '#4a9fdc', '#eef2f6'], [27.0, -1, 9, '#f0c84a', '#fff6de'], [27.0, -1, 9, '#7b8090', '#e9e4d8']];
  LANES.forEach(([x, dir, v, c, c2], i) => { const K = new Kit(), g = new THREE.Group(); K.box(1.8, 0.6, 4.1, c, M4(0, 0.7, 0)); K.box(1.55, 0.6, 2.0, '#33475c', M4(0, 1.25, 0.2)); K.box(1.58, 0.1, 1.7, i % 2 ? c2 : c, M4(0, 1.58, 0.22)); for (const sx of [-1, 1]) { for (const z of [-1.25, 1.25]) K.add(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 9), '#26272c', M4(sx * 0.82, 0.38, z, 0, 0, Math.PI / 2)); K.box(0.3, 0.15, 0.06, '#fff2c8', M4(sx * 0.6, 0.78, -2.06), 'glow'); K.box(0.3, 0.13, 0.06, '#ff5a4a', M4(sx * 0.6, 0.8, 2.06), 'glow'); } K.meshes(true).forEach((m) => { m.userData.deco = true; g.add(m); }); g.position.x = x; g.rotation.y = dir > 0 ? Math.PI : 0; root.add(g); cars.push({ g, dir, v, o: i * 47 + (i % 2) * 20 }); });
  // ---- ruchome części mapy ----
  const top = root.parent || root, find = (n) => { const l = []; top.traverse((o) => { if (o.name === n) l.push(o); }); return l; };
  const load = find('port-ladunek')[0], trolley = find('port-wozek')[0], spin = find('port-obrot');
  const T = {
    sky, fog: FOG, near: 70, far: 380,
    hemi: ['#cfd2f2', '#a8806c', 1.25], sun: ['#ffd9a0', 2.75], sunOff, env: sky, envI: 0.42,
    update(t) {
      water.tick(t);
      s1.position.set(-150 + Math.sin(t * 0.012) * 26, -2 + Math.sin(t * 0.5) * 0.15, -52); s1.rotation.set(Math.sin(t * 0.4) * 0.006, -0.9, 0);
      s2.position.set(-205, -2, 90 - ((t * 0.9) % 260)); s2.rotation.y = Math.PI / 2;
      tug.position.set(-62 + Math.sin(t * 0.05) * 14, -2.2 + Math.sin(t * 1.1) * 0.12, 22 + Math.cos(t * 0.05) * 26); tug.rotation.set(Math.sin(t * 0.9) * 0.03, -t * 0.05 + Math.PI, Math.sin(t * 1.1) * 0.03);
      for (const b of gulls) { b.g.position.set(b.cx + Math.cos(b.a + t * b.v) * b.r, b.y + Math.sin(t * 0.6 + b.a) * 0.8, b.cz + Math.sin(b.a + t * b.v) * b.r); b.g.rotation.set(0, -(b.a + t * b.v) + (b.v > 0 ? Math.PI : 0), b.v > 0 ? 0.25 : -0.25); const f = Math.sin(t * 5 + b.a * 7) * (0.35 + 0.25 * Math.sin(t * 0.7 + b.a)); for (const [w, s] of b.wings) w.rotation.z = s * (0.15 + f); }
      for (const c of cars) c.g.position.z = c.dir * (((t * c.v + c.o) % 190) - 95);
      if (load) { const x = Math.sin(t * 0.07) * 3.2; load.position.x = trolley.position.x = x; load.rotation.set(Math.sin(t * 0.62) * 0.018, Math.sin(t * 0.21) * 0.1, Math.sin(t * 0.8 + 1) * 0.022); }
      spin.forEach((o, i) => { o.rotation.y = t * 0.7 * (i % 2 ? -1 : 1); });
    },
  };
  T.update(0);
  return T;
}

// ======================================================================================================
//            KANION (piaskowcowy kanion ze starą kopalnią i miasteczkiem, zachód słońca)
// ======================================================================================================
// Mapa i kolizje: kanion-data.js, grafika ze ścianami kanionu: kanion-scena.js. Tu otoczenie: turkusowo-złote niebo z podświetlonymi chmurami,
// warstwowe góry stołowe i iglice na horyzoncie, wiatrak na skale, krążące sępy, unoszący się pył oraz ruch części mapy: wiadro na linie
// kołowrotu ('kanion-wiadro'), woda w kopalni ('kanion-woda').
function themeKanion(M, root) {
  const rand = rng(2807), sunOff = V3(...SLONCE), FOG = '#ad6e62', tarcza = V3(-1, 0.57, 0);                     // tarcza słońca tuż nad krawędzią kanionu
  const sky = skyTexture({
    stops: [[90, '#2c4488'], [62, '#4458a0'], [44, '#7c6fae'], [31, '#c0809e'], [21, '#f08f78'], [12, '#ffae62'], [4, '#ffc574'], [0, '#ee9a72'], [-6, '#c97a58'], [-90, '#6a4038']],
    paint: (x, W, H, px, wrap) => {
      const r = rng(41), [sx, sy] = px(tarcza.clone().normalize());
      wrap((o) => { for (const [R, c, a] of [[520, '255,168,92', 0.6], [230, '255,196,112', 0.62], [92, '255,232,170', 0.95]]) { const g = x.createRadialGradient(sx + o, sy, 0, sx + o, sy, R); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(sx + o - R, sy - R, R * 2, R * 2); } x.fillStyle = '#fff3cf'; x.beginPath(); x.arc(sx + o, sy, 24, 0, Math.PI * 2); x.fill(); });
      for (let i = 0; i < 26; i++) { const cy = elevY(H, 26 + r() * 34), cx = r() * W, len = 80 + r() * 260, th = 2 + r() * 5, col = `rgba(255,${150 + r() * 50 | 0},${120 + r() * 50 | 0},${0.14 + r() * 0.2})`; wrap((o) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx + o, cy, len, th, 0, 0, Math.PI * 2); x.fill(); }); }
      const puff = (cx, cy, s, a) => {                          // kłębiasta chmura: cały kształt w cieniu, na nim coraz jaśniejsze, rozmyte plamy od strony słońca
        const b = []; for (let i = 0; i < 24; i++) { const t = r() - 0.5, q = Math.max(0.08, 1 - Math.abs(t) * 1.9); b.push([t * 260 * s, -(r() ** 1.3) * q * 66 * s, (12 + r() * 22) * s * (0.6 + q * 0.6)]); }
        wrap((o) => { x.save(); x.beginPath(); x.rect(cx + o - 280 * s, cy - 240 * s, 560 * s, 246 * s); x.clip();
          for (const [dx, dy, k, m, col] of [[0, 0, 1.06, 0.9, '178,100,122'], [-0.06, -0.12, 0.98, 0.55, '222,118,108'], [-0.12, -0.3, 0.86, 0.3, '255,170,104'], [-0.2, -0.5, 0.62, 0.1, '255,222,156']]) for (const [bx, by, br] of b) { const X = cx + o + bx + dx * br, Y = cy + by + dy * br, R = br * k, h = 0.45 + 0.55 * Math.min(1, -by / (40 * s)), al = a * (m < 0.9 ? h : 1), g = x.createRadialGradient(X, Y, R * m, X, Y, R); g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.beginPath(); x.arc(X, Y, R, 0, Math.PI * 2); x.fill(); }
          x.restore(); });
      };
      for (let i = 0; i < 17; i++) puff((i / 17) * W + r() * 90, elevY(H, 11 + r() * 24), 0.45 + r() * 0.75, 0.94);
      const y0 = elevY(H, 13), y1 = elevY(H, -2), g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(255,180,110,0)'); g.addColorStop(1, 'rgba(240,160,114,.96)'); x.fillStyle = g; x.fillRect(0, y0, W, y1 - y0);
      x.fillStyle = 'rgba(34,16,62,.32)'; x.fillRect(0, 0, W, H);      // całe niebo o ton ciemniejsze (mgła FOG ma ten sam odcień)
    },
  });
  // ---- góry stołowe i iglice: wielokątne bryły z warstw, coraz jaśniejsze w oddali (mgła) ----
  const P = [], C = [], kol = ['#c9764a', '#d98c58', '#bb6a45', '#e09c66', '#cc7f50'], c = new THREE.Color();
  const tri = (a, b, d, k) => { for (const v of [a, b, d]) P.push(v.x, v.y, v.z); for (let i = 0; i < 3; i++) C.push(k.r, k.g, k.b); };
  const gora = (x, z, R, h, n = 9) => {
    const a0 = rand() * 6, RR = Array.from({ length: n }, () => 0.78 + rand() * 0.42), wys = [[0, 1.5], [0.2, 1.16], [0.26, 1.03], [0.55, 0.96], [0.6, 0.86], [0.9, 0.8], [1, 0.74]], ring = wys.map(([t, q], j) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * 6.283, w = R * RR[i] * q * (0.96 + rand() * 0.08); return V3(x + Math.cos(a) * w, -2 + h * t, z + Math.sin(a) * w * (0.8 + 0.2 * Math.sin(a0))); }));
    for (let j = 0; j + 1 < ring.length; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; c.set(kol[(j * 2 + (i % 2)) % kol.length]).multiplyScalar(0.92 + rand() * 0.14); if (wys[j + 1][1] - wys[j][1] < -0.08 && j) c.lerp(new THREE.Color('#f0c48a'), 0.4); tri(ring[j][i], ring[j + 1][i], ring[j + 1][k], c); tri(ring[j][i], ring[j + 1][k], ring[j][k], c); }
    c.set('#eebd84'); const top = V3(x, -2 + h * 1.01, z); for (let i = 0; i < n; i++) tri(ring[6][i], top, ring[6][(i + 1) % n], c);
  };
  for (let i = 0; i < 15; i++) { const a = (i / 15) * 6.283 + rand() * 0.25, d = 112 + rand() * 60; gora(Math.cos(a) * d, Math.sin(a) * d, 13 + rand() * 17, 34 + rand() * 30, 9); if (rand() < 0.75) gora(Math.cos(a + 0.2) * (d - 18), Math.sin(a + 0.2) * (d - 18), 4 + rand() * 4, 26 + rand() * 26, 7); }
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283 + rand() * 0.3, d = 205 + rand() * 60; gora(Math.cos(a) * d, Math.sin(a) * d, 30 + rand() * 34, 48 + rand() * 46, 10); }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mats().SOLID); m.userData.deco = true; root.add(m); }
  { const g = new THREE.CircleGeometry(300, 40); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#dcae78', roughness: 1 })); m.position.y = -0.35; m.userData.deco = true; root.add(m); }
  // ---- wiatrak kopalniany na skale (obraca się), po jednym za każdą stroną ----
  const smigla = []; for (const s of [1, -1]) {
    const K = new Kit(), x = -24.5 * s, z = -20 * s, y0 = 11.5, h = 9.5; for (const a of [-1, 1]) for (const b of [-1, 1]) { const [m, l] = between(V3(x + a * 1.35, y0 - 1.6, z + b * 1.35), V3(x + a * 0.25, y0 + h, z + b * 0.25)); K.add(new THREE.CylinderGeometry(0.08, 0.1, l, 5), '#8a5a34', m); }
    for (let i = 1; i < 5; i++) { const t = i / 5, q = 1.35 - 1.1 * t, y = y0 + h * t - 0.4; for (const a of [-1, 1]) { K.box(q * 2, 0.09, 0.07, '#a06a3c', M4(x, y, z + a * q)); K.box(0.07, 0.09, q * 2, '#a06a3c', M4(x + a * q, y, z)); } } K.box(0.7, 0.5, 1.5, '#6d4425', M4(x, y0 + h + 0.1, z)); K.meshes(false).forEach((m) => { m.userData.deco = true; root.add(m); });
    const g = new THREE.Group(), W = new Kit(); W.add(new THREE.CylinderGeometry(0.22, 0.22, 0.25, 8), '#4b4f58', M4(0, 0, 0, Math.PI / 2)); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; W.add(new THREE.BoxGeometry(0.42, 1.75, 0.03), i % 3 ? '#f1dfba' : s > 0 ? '#d9603a' : '#2f9a9c', M4(0, 0, 0, 0, 0, a).multiply(M4(0, 1.45, 0, 0, 0.5))); } W.add(new THREE.TorusGeometry(1.5, 0.03, 4, 24), '#4b4f58', M4(0, 0, 0)); W.meshes(false).forEach((m) => { m.userData.deco = true; g.add(m); });
    g.position.set(x, y0 + h + 0.15, z + 0.95 * s); g.rotation.y = s > 0 ? 0 : Math.PI; root.add(g); smigla.push(g);
  }
  // ---- sępy ----
  const sepy = birds(6, rand, '#4a342c').map((m, i) => { m.scale.setScalar(1.5 + rand() * 0.7); m.userData.deco = true; m.frustumCulled = false; root.add(m); return { m, r: 16 + rand() * 22, y: 24 + rand() * 12, a: i * 1.05 + rand(), v: 0.09 + rand() * 0.06, cx: (rand() - 0.5) * 24, cz: (rand() - 0.5) * 36 }; });
  // ---- pył w powietrzu (złote drobiny niesione wiatrem) ----
  const n = 150, pos = new Float32Array(n * 3), baza = Array.from({ length: n }, () => [rand() * 34 - 17, 0.3 + rand() * 6, rand() * 56 - 28, rand() * 6.28, 0.25 + rand() * 0.5]), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.boundingSphere = new THREE.Sphere(V3(0, 3, 0), 40);
  const pc = document.createElement('canvas'); pc.width = pc.height = 32; { const x = pc.getContext('2d'), g = x.createRadialGradient(16, 16, 1, 16, 16, 15); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }
  const pyl = new THREE.Points(pg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(pc), color: '#ffe6b0', size: 0.075, transparent: true, opacity: 0.55, depthWrite: false })); pyl.userData.deco = true; pyl.raycast = () => {}; root.add(pyl);
  // ---- ruchome części mapy ----
  const top = root.parent || root, find = (nn) => { let o = null; top.traverse((q) => { if (q.name === nn) o = q; }); return o; }, wiadro = find('kanion-wiadro'), woda = find('kanion-woda'), aury = find('kanion-aury'), ognie = []; top.traverse((q) => { if (q.name === 'kanion-ogien') ognie.push(q); });
  const T = {
    sky, fog: FOG, near: 62, far: 330,
    hemi: ['#a09ff2', '#9c5f5c', 0.7], sun: ['#ffa64c', 2.2], sunOff, env: sky, envI: 0.3, cien: 0.06,
    update(t) {
      for (const g of smigla) g.rotation.z = t * 0.9;
      for (const b of sepy) { const a = b.a + t * b.v; b.m.position.set(b.cx + Math.cos(a) * b.r, b.y + Math.sin(t * 0.3 + b.a) * 1.2, b.cz + Math.sin(a) * b.r); b.m.rotation.set(0, -a, 0.22); }
      for (let i = 0; i < n; i++) { const [x, y, z, f, v] = baza[i]; pos[i * 3] = ((x + t * v + 17) % 34) - 17; pos[i * 3 + 1] = y + Math.sin(t * 0.6 + f) * 0.35; pos[i * 3 + 2] = z + Math.sin(t * 0.35 + f * 2) * 0.6; } pg.attributes.position.needsUpdate = true;
      if (wiadro) wiadro.rotation.set(Math.sin(t * 0.9) * 0.07, Math.sin(t * 0.33) * 0.5, Math.sin(t * 1.13 + 1) * 0.06);
      if (woda) woda.userData.uT.value = t % 600; if (aury) aury.userData.uT.value = t % 600;
      ognie.forEach((o, i) => { const q = t * 9 + i * 2; o.scale.set(1 + Math.sin(q * 1.3) * 0.08, 1 + Math.sin(q) * 0.13 + Math.sin(q * 2.3) * 0.07, 1 + Math.cos(q * 1.1) * 0.08); o.rotation.y = Math.sin(t * 1.7 + i) * 0.4; });
    },
  };
  T.update(0);
  return T;
}

// ======================================================================================================
//            WYSPA (złota wyspa na turkusowym morzu, słoneczne południe)
// ======================================================================================================
// Mapa i kolizje: wyspa-data.js, grafika z morzem i wysepkami: wyspa-scena.js (ruch wody: userData.tick). Tu tylko niebo, światło i ptaki –
// jasne, turkusowo-błękitne niebo z pasmami chmur jak w Kaskadach i ciepłe słońce z boku. Celowo mało ruchu i mało siatek (mapa ma być lekka).
function themeWyspa(M, root) {
  const rand = rng(3107), sunOff = V3(...SLONCE_W), FOG = '#e9b48c', tarcza = V3(-1, 0.4, 0);
  const sky = skyTexture({
    stops: [[90, '#1f6f94'], [62, '#2f8fae'], [44, '#5cb3bd'], [31, '#9accbe'], [21, '#e0d3a8'], [12, '#ffcb86'], [5, '#ffb76e'], [0, '#f0b288'], [-6, '#e9b08a'], [-90, '#3f8f98']],
    paint: (x, W, H, px, wrap) => {
      const r = rng(53), [sx, sy] = px(tarcza.clone().normalize());
      wrap((o) => { for (const [R, c, a] of [[620, '255,176,96', 0.6], [270, '255,206,120', 0.7], [120, '255,236,176', 0.85], [58, '255,250,222', 0.95]]) { const g = x.createRadialGradient(sx + o, sy, 0, sx + o, sy, R); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(sx + o - R, sy - R, R * 2, R * 2); } x.fillStyle = '#fff7da'; x.beginPath(); x.arc(sx + o, sy, 21, 0, Math.PI * 2); x.fill(); });
      for (let i = 0; i < 30; i++) {                          // wysokie, miękkie smugi
        const el = 22 + r() * 38, cy = elevY(H, el), cx = r() * W, len = (130 + r() * 300) * (1 - el / 130), th = 4 + r() * 10, a = 0.14 + r() * 0.2, col = r() < 0.6 ? '255,236,206' : '255,206,170';
        wrap((o) => { x.save(); x.translate(cx + o, cy); x.scale(len, th); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.5, `rgba(${col},${a * 0.55})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, Math.PI * 2); x.fill(); x.restore(); });
      }
      // miękka, kłębiasta chmura malowana na osobnym płótnie: najpierw kształt, potem światło na całej bryle i jasne brzegi kłębów od słońca
      const puff = (cx, cy, s) => {
        const cw = 640, ch = 340, k = document.createElement('canvas'); k.width = cw; k.height = ch; const c = k.getContext('2d'), kula = (X, Y, R, m, col, al) => { const g = c.createRadialGradient(X, Y, R * m, X, Y, R); g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(X, Y, R, 0, Math.PI * 2); c.fill(); };
        const b = [], wys = [0.55 + r() * 0.45, 0.5 + r() * 0.5, 0.35 + r() * 0.5], obrys = (u) => Math.max(0.05, Math.exp(-(((u + 0.42) / 0.3) ** 2)) * wys[0] * 0.8 + Math.exp(-(((u - 0.05) / 0.34) ** 2)) * wys[1] + Math.exp(-(((u - 0.52) / 0.26) ** 2)) * wys[2] * 0.75);
        for (let i = 0; i < 74; i++) { const u = r() * 1.86 - 0.93, h = obrys(u) * 205, v = i < 30 ? r() * 0.62 : 0.7 + r() * 0.3, R = (i < 30 ? 34 + r() * 26 : 13 + r() * 19) * (1 - Math.abs(u) * 0.42); b.push([cw / 2 + u * 268, ch - 52 - Math.max(0, h * v - R * 0.4), R]); }
        for (const [X, Y, R] of b) kula(X, Y, R, 0.72, '236,190,170', 1); c.globalCompositeOperation = 'source-atop';
        const g = c.createLinearGradient(0, ch - 250, 0, ch - 30); g.addColorStop(0, '#fff2da'); g.addColorStop(0.42, '#ffdcb4'); g.addColorStop(0.72, '#eeb29c'); g.addColorStop(1, '#b893ad'); c.fillStyle = g; c.fillRect(0, 0, cw, ch);
        let d = ((sx - cx + W * 1.5) % W) - W / 2; d = Math.max(-1, Math.min(1, d / 260)); b.sort((p, q) => p[1] - q[1]); for (const [X, Y, R] of b) { const q = Math.min(1, Math.max(0, (ch - 60 - Y) / 170)); kula(X - d * R * 0.2, Y + R * 0.3, R * 1.02, 0.55, '205,150,160', 0.1 + 0.12 * (1 - q)); kula(X + d * R * 0.24, Y - R * 0.2, R * 0.86, 0.15, '255,240,214', 0.2 + 0.32 * q); }
        c.globalCompositeOperation = 'destination-out'; const dn = c.createLinearGradient(0, ch - 62, 0, ch - 24); dn.addColorStop(0, 'rgba(0,0,0,0)'); dn.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = dn; c.fillRect(0, ch - 62, cw, 62); wrap((o) => x.drawImage(k, cx + o - cw * s * 0.5, cy - ch * s, cw * s, ch * s));
      };
      for (let i = 0; i < 9; i++) puff((i / 9) * W + r() * 120, elevY(H, 9 + r() * 13), 0.34 + r() * 0.3); for (let i = 0; i < 9; i++) puff(((i + 0.4) / 9) * W + r() * 90, elevY(H, 3 + r() * 4), 0.2 + r() * 0.2);
      const y0 = elevY(H, 9), y1 = elevY(H, -2), g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(255,196,128,0)'); g.addColorStop(1, 'rgba(240,178,136,.96)'); x.fillStyle = g; x.fillRect(0, y0, W, y1 - y0);
    },
  });
  const flock = birds(7, rand, '#fff6e6'); flock.forEach((b) => { b.userData.deco = true; b.raycast = () => {}; b.frustumCulled = false; root.add(b); });
  // ---- złote pyłki i świetliki niesione wiatrem ----
  const n = 170, pos = new Float32Array(n * 3), baza = Array.from({ length: n }, () => [rand() * 34 - 17, 0.3 + rand() * 6, rand() * 56 - 28, rand() * 6.28, 0.2 + rand() * 0.4]), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.boundingSphere = new THREE.Sphere(V3(0, 3, 0), 40);
  const pc = document.createElement('canvas'); pc.width = pc.height = 32; { const x = pc.getContext('2d'), g = x.createRadialGradient(16, 16, 1, 16, 16, 15); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }
  const pyl = new THREE.Points(pg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(pc), color: '#ffe9b4', size: 0.085, transparent: true, opacity: 0.7, depthWrite: false })); pyl.userData.deco = true; pyl.raycast = () => {}; root.add(pyl);
  let tick = null; (root.parent || root).traverse((o) => { if (o.userData.tick) tick = o.userData.tick; });
  const T = {
    sky, fog: FOG, near: 60, far: 330,
    hemi: ['#94a2ff', '#a8705e', 0.7], sun: ['#ffc285', 2.95], sunOff, env: sky, envI: 0.34, cien: 0.05, miekki: 1.6,
    update(t) {
      if (tick) tick(t);
      for (let i = 0; i < n; i++) { const [x, y, z, f, v] = baza[i]; pos[i * 3] = ((x + t * v + 17) % 34) - 17; pos[i * 3 + 1] = y + Math.sin(t * 0.6 + f) * 0.4; pos[i * 3 + 2] = z + Math.sin(t * 0.35 + f * 2) * 0.6; } pg.attributes.position.needsUpdate = true;
      flock.forEach((b, i) => { const u = b.userData, a = u.a + t * 0.11 * u.s; b.position.set(32 * Math.cos(a) * u.r + (i % 2 ? 14 : -14), 19 + u.h, 40 * Math.sin(a) * u.r); b.rotation.y = -a; b.scale.set(1, Math.sin(t * 5 + u.ph), 1); });
    },
  };
  T.update(0);
  return T;
}

// ======================================================================================================
//            SAKURA → nocna diorama ze świecącymi źródłami (fioletowe „studio”, jak na obrazku wzorcowym)
// ======================================================================================================
// Mapa i kolizje: sakura-data.js, grafika: sakura-scena.js (światło wody i liści jest wypieczone w siatkach mapy).
// Tu otoczenie (low poly): gładkie nocne niebo z gwiazdami, ciosany księżyc, chmury z brył pod dioramą, pasma gór z ośnieżonym szczytem,
// latające wyspy z drzewami i wodospadami, opadające płatki i świetliki; na koniec poświata (blask.js). Światło główne pada prawie z góry, więc żadna strona nie gra „pod światło”.
const sat01 = (x) => Math.max(0, Math.min(1, x));
function themeSakura(M, root) {
  const rand = rng(327), FOG = '#62488f', sunOff = V3(...root.parent.userData.sun), uTime = { value: 0 };
  // Niebo liczone w liczbach zmiennoprzecinkowych (bez pasów i kratki, które na gładkim, ciemnym tle robi zwykła tekstura 8-bitowa):
  // czysty gradient indygo → fiolet z jedną szeroką, ledwo widoczną łuną. Gwiazdy są osobno, jako punkty.
  const sky = (() => {
    const W = 512, H = 256, D = new Float32Array(W * H * 3), r = rng(77), C = new THREE.Color(), srgb = (h) => { C.set(h).convertLinearToSRGB(); return [C.r, C.g, C.b]; }, el = (e) => (0.5 - e / 180) * H;
    const st = [[90, '#14163f'], [55, '#1f225a'], [30, '#2f2c72'], [14, '#473a88'], [5, '#634996'], [0, '#74529c'], [-6, '#5d3c80'], [-20, '#40265f'], [-45, '#2a1746'], [-90, '#1a0e36']].map(([e, h]) => [e, srgb(h)]);
    for (let y = 0; y < H; y++) { const e = 90 - ((y + 0.5) / H) * 180; let i = 0; while (i < st.length - 2 && st[i + 1][0] > e) i++; const t = sat01((st[i][0] - e) / (st[i][0] - st[i + 1][0])), k = t * t * (3 - 2 * t) * 0.5 + t * 0.5; for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) D[(y * W + x) * 3 + c] = st[i][1][c] + (st[i + 1][1][c] - st[i][1][c]) * k; }
    const blob = (cx, cy, R, col, al) => { for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(H, cy + R); y++) for (let x = Math.floor(cx - R); x < cx + R; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / R; if (d >= 1) continue; const k = al * (1 - d * d) * (1 - d * d), i = (y * W + ((x % W) + W) % W) * 3; for (let c = 0; c < 3; c++) D[i + c] += (col[c] - D[i + c]) * k; } };
    blob(W * 0.52, el(16), 150, [0.50, 0.36, 0.80], 0.22); blob(W * 0.02, el(10), 120, [0.62, 0.36, 0.70], 0.16);
    const q = new Uint16Array(W * H * 4), li = (v) => THREE.DataUtils.toHalfFloat(v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 3, o = ((H - 1 - y) * W + x) * 4; q[o] = li(D[i]); q[o + 1] = li(D[i + 1]); q[o + 2] = li(D[i + 2]); q[o + 3] = 15360; }
    const t = new THREE.DataTexture(q, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
    t.userData.at = (az, e) => { const x = ((az / 6.28319 + 0.5) * W - 0.5 + W) % W, y = Math.max(0, Math.min(H - 1.001, el(e) - 0.5)), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, g = (a, b, c) => D[(b * W + (a % W)) * 3 + c]; return [0, 1, 2].map((c) => { const q = (g(i, j, c) * (1 - u) + g(i + 1, j, c) * u) * (1 - v) + (g(i, j + 1, c) * (1 - u) + g(i + 1, j + 1, c) * u) * v; return q <= 0.04045 ? q / 12.92 : Math.pow((q + 0.055) / 1.055, 2.4); }); }; return t;
  })();
  // Tekstura nieba zostaje tylko do odbić na broni. Widoczne niebo to kopuła z tym samym gradientem w wierzchołkach, rysowana po mapie:
  // liczą się tylko piksele, w których naprawdę widać niebo.
  { const NA = 48, NE = 44, P = [], K = [], I = []; for (let j = 0; j <= NE; j++) { const q = (j / NE) * 2 - 1, e = Math.sign(q) * Math.pow(Math.abs(q), 1.5) * 90; for (let i = 0; i <= NA; i++) { const a = (i / NA) * 6.28319 - 3.14159, c = Math.cos(e * 0.0174533); P.push(Math.cos(a) * c, Math.sin(e * 0.0174533), Math.sin(a) * c); K.push(...sky.userData.at(a, e)); } }
    for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, vertexShader: 'attribute vec3 color; varying vec3 vC; void main() { vC = color; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww; }', fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0);\n#include <colorspace_fragment>\n}' }));
    m.frustumCulled = false; m.renderOrder = 9; m.name = 'niebo'; m.userData.deco = m.userData.nakladka = true; root.add(m); }
  // ---- całe dalekie tło (chmury, góry, księżyc, wyspy) to jedna siatka z gotowym kolorem ścianek: jedno rysowanie zamiast kilkunastu ----
  // ruch liczy shader: aM = [-1, 0] krąży z chmurami, [1, faza] unosi się jak wyspa, [0, 0] stoi. Ścianki, których nie widać z pola gry, odpadają.
  const TLO = { p: [], c: [], m: [] }, uTlo = { value: new THREE.Vector2() }, TLO_MOVE = 'vec3 q = position; if (aM.x < 0.0) { float c = cos(uTlo.y), s = sin(uTlo.y); q.xz = vec2(q.x * c + q.z * s, q.z * c - q.x * s); } else q.y += aM.x * sin(uTlo.x * 0.22 + aM.y) * 0.7;';
  const tlo = (p, c, mx = 0, my = 0, from = Infinity) => { for (let i = 0; i < p.length; i += 9) {      // from: od tego miejsca to zamknięte bryły zwrócone na zewnątrz, więc można pominąć ich niewidoczne strony
    if (i >= from) { const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (Math.hypot(nx, nz) * 32 + Math.max(ny * -0.7, ny * 18) - (nx * p[i] + ny * p[i + 1] + nz * p[i + 2]) <= 0) continue; }
    for (let e = 0; e < 9; e++) { TLO.p.push(p[i + e]); TLO.c.push(c[i + e]); } for (let e = 0; e < 3; e++) TLO.m.push(mx, my); } };
  const soft = (stops) => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'), g = c.createRadialGradient(128, 128, 0, 128, 128, 128); for (const [t, col] of stops) g.addColorStop(t, col); c.fillStyle = g; c.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
  // ---- gwiazdy: ostre punkty w każdej rozdzielczości, każda migocze własnym rytmem ----
  { const n = 380, pos = new Float32Array(n * 3), dat = new Float32Array(n * 3), col = new Float32Array(n * 3), r = rng(91), C = new THREE.Color(), pal = ['#ffffff', '#e4dcff', '#c9d4ff', '#ffe3d0', '#ffc9e0'];
    for (let i = 0; i < n; i++) { const t = r() * 6.283, el = (i % 2 ? 9 + Math.pow(r(), 0.8) * 78 : 46 + Math.sin(t + Math.PI + 0.9) * 24 + (r() + r() - 1) * 16) * Math.PI / 180, R = 262; pos.set([Math.cos(t) * Math.cos(el) * R, Math.sin(el) * R, Math.sin(t) * Math.cos(el) * R], i * 3); const b = r(); dat.set([b > 0.97 ? 5.6 : b > 0.85 ? 3.4 : 1.7 + r() * 0.9, r() * 6.283, (0.35 + r() * 0.65) * sat01((el * 57.3 - 6) / 16)], i * 3); C.set(pal[Math.floor(r() * 5)]); col.set([C.r, C.g, C.b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.BufferAttribute(dat, 3)); g.setAttribute('aC', new THREE.BufferAttribute(col, 3)); const uH = { value: 900 };
    const m = new THREE.ShaderMaterial({ uniforms: { uT: uTime, uH }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'uniform float uT; uniform float uH; attribute vec3 aD; attribute vec3 aC; varying vec3 vC; varying float vS; void main() { float k = aD.z * (0.72 + 0.28 * sin(uT * (0.7 + aD.y * 0.35) + aD.y * 9.0)); vC = aC * k; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = max(1.5, aD.x * uH / 800.0); vS = aD.x; }',
      fragmentShader: 'varying vec3 vC; varying float vS; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q), a = 1.0 - smoothstep(0.25, 1.0, r); if (vS > 5.0) a = a * a + 0.8 * max(0.0, 1.0 - abs(q.x) * 7.0) * (1.0 - abs(q.y)) + 0.8 * max(0.0, 1.0 - abs(q.y) * 7.0) * (1.0 - abs(q.x)); gl_FragColor = vec4(vC * a, 1.0); }' });
    const q = new THREE.Points(g, m); q.frustumCulled = false; q.renderOrder = -4; q.userData.deco = true; q.onBeforeRender = (R) => { uH.value = R.getDrawingBufferSize(new THREE.Vector2()).y; }; root.add(q); }
  // ---- morze chmur: ciemna tafla z dużych fasetek, a na niej kłęby z brył; wszystko powoli krąży wokół dioramy ----
  { const r = rng(733), P = [], K3 = [], L = V3(0.62, 0.7, 0.2).normalize(), C = (h) => new THREE.Color(h), e1 = V3(), e2 = V3(), n0 = V3(), top = C('#a08ad8'), mid = C('#765bb0'), low = C('#4a3380'), warm = C('#d08a92'), far = C('#6a4b96');
    const put = (a, b, c, col) => { for (const q of [a, b, c]) { P.push(q.x, q.y, q.z); K3.push(col.r, col.g, col.b); } };
    // tafla
    const R = [0, 20, 32, 46, 64, 88, 120, 165, 250], N = 34, ring = R.map((d, j) => Array.from({ length: N }, (_, i) => { const a = ((i + (j % 2) * 0.5) / N) * 6.283; return V3(Math.cos(a) * d * (0.94 + r() * 0.12), -4.6 + (j > 1 && j < 8 ? (r() - 0.5) * 1.6 : 0), Math.sin(a) * d * (0.94 + r() * 0.12)); }));
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const e = (i + 1) % N, [a, b, c, d] = [ring[j][i], ring[j][e], ring[j + 1][i], ring[j + 1][e]], f = () => C('#36235f').lerp(C('#553a86'), r() * 0.8).lerp(far, sat01((R[j] - 40) / 150)); if (j % 2) { put(a, b, d, f()); put(a, d, c, f()); } else { put(a, b, c, f()); put(b, d, c, f()); } }
    const puffs = P.length;                                    // kłęby: spłaszczone, ciosane kule w skupiskach
    for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.283 + r() * 0.3, d = i % 3 === 0 ? 34 + r() * 12 : 48 + r() * 96, big = 3.2 + d * 0.05 + r() * 2.5, n = 3 + Math.floor(r() * 3), t0 = a + Math.PI / 2;
      for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * big * 0.95, q = big * (0.62 + r() * 0.42) * (1 - Math.abs(k / Math.max(1, n - 1) - 0.5) * 0.7), g = jitter(new THREE.IcosahedronGeometry(q, 1), q * 0.14, r), G = g.index ? g.toNonIndexed() : g, A = G.attributes.position, cx = Math.cos(a) * d + Math.cos(t0) * o + (r() - 0.5) * big * 0.5, cz = Math.sin(a) * d + Math.sin(t0) * o + (r() - 0.5) * big * 0.5;
        for (let v = 0; v < A.count; v += 3) { const T3 = [0, 1, 2].map((w) => V3().fromBufferAttribute(A, v + w)).map((w) => V3(cx + w.x * 1.25, -4.9 + w.y * 0.5, cz + w.z * 1.05)); if (Math.max(T3[0].y, T3[1].y, T3[2].y) < -5) continue; n0.crossVectors(e1.subVectors(T3[1], T3[0]), e2.subVectors(T3[2], T3[0])).normalize(); const l = n0.dot(L) * 0.5 + 0.5, c = low.clone().lerp(mid, sat01(l * 1.9)).lerp(top, sat01(l * 2.2 - 1.15)); c.lerp(warm, 0.42 * sat01(1 - (d - 30) / 22) * sat01(-(n0.x * Math.cos(a) + n0.z * Math.sin(a)) + 0.3)).lerp(far, sat01((d - 60) / 130)).multiplyScalar(0.95 + r() * 0.1); put(...T3, c); } } }
    tlo(P, K3, -1, 0, puffs); }
  // ---- góry: trzy pasma ciosanych grzbietów, im dalej, tym bliżej koloru nieba; na zachodzie ośnieżony szczyt (przeciwwaga dla księżyca) ----
  { const P = [], K3 = [], C = (h) => new THREE.Color(h), r = rng(412), lightV = V3(0.86, 0.42, 0.28).normalize(), A = V3(), B = V3(), N3 = V3();
    const face = (a, b, c, dark, lit, mist, y0, y1) => { A.subVectors(b, a); B.subVectors(c, a); N3.crossVectors(A, B).normalize(); const my = (a.y + b.y + c.y) / 3; if (N3.dot(V3(-(a.x + b.x + c.x), 0, -(a.z + b.z + c.z))) < 0) N3.negate(); const l = Math.max(0, N3.dot(lightV)), base = C(dark).lerp(C(lit), Math.min(1, l * 1.25 + r() * 0.07)); for (const q of [a, b, c]) { const k = base.clone().lerp(C(mist), 1 - sat01((q.y - y0) / (y1 - y0))); P.push(q.x, q.y, q.z); K3.push(k.r, k.g, k.b); } };
    const range = (R, h0, h1, n, dark, lit, mist, seed) => { const q = rng(seed), H = [], rows = []; for (let i = 0; i < n; i++) { const t = i / n * 6.283; H.push(h0 + (h1 - h0) * Math.pow(sat01(0.5 + 0.32 * Math.sin(t * 5 + seed) + 0.24 * Math.sin(t * 11 + seed * 2) + 0.16 * Math.sin(t * 23 + seed * 3)), 1.35) * (i % 2 ? 0.8 + q() * 0.12 : 0.95 + q() * 0.2)); }
      for (let j = 0; j < 4; j++) rows.push(H.map((h, i) => { const a = ((i + (j % 2 ? 0.5 : 0) + (j < 3 ? (q() - 0.5) * 0.5 : 0)) / n) * 6.283, k = [0, 0.36, 0.7, 1][j], d = R * (0.8 + 0.2 * k) + (j < 3 ? (q() - 0.5) * R * 0.05 : 0); return V3(Math.cos(a) * d, j ? h * k * (0.9 + q() * 0.2) : -7, Math.sin(a) * d); }));
      for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const e = (i + 1) % n, a = rows[j][i], b = rows[j][e], c = rows[j + 1][i], d = rows[j + 1][e]; if (j % 2) { face(a, b, d, dark, lit, mist, -1, h1 * 0.5); face(a, d, c, dark, lit, mist, -1, h1 * 0.5); } else { face(a, b, c, dark, lit, mist, -1, h1 * 0.5); face(b, d, c, dark, lit, mist, -1, h1 * 0.5); } } };
    range(232, 14, 46, 96, '#4a3a84', '#8772bd', '#6c4d97', 3); range(178, 9, 27, 84, '#3f2f74', '#7a5fae', '#68488f', 8); range(128, 4, 13, 72, '#33255f', '#69509a', '#5f4189', 5);
    { const cx = -214, cz = -26, n = 30, prof = [[84, -7], [60, 9], [39, 26], [22, 43], [11, 57], [5.5, 63]], rows = prof.map(([d, y], j) => Array.from({ length: n }, (_, i) => { const a = (i + (j % 2) * 0.5) / n * 6.283, w = d * (0.95 + r() * 0.1); return V3(cx + Math.cos(a) * w, y + (j ? (r() - 0.5) * 2.4 : 0), cz + Math.sin(a) * w); }));
      for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) { const e = (i + 1) % n, a = rows[j][i], b = rows[j][e], c = rows[j + 1][i], d = rows[j + 1][e], sn = (i2) => j > 3 || (j === 3 && (i * 7 + i2) % 5 > 0) || (j === 2 && (i * 5 + i2) % 7 === 0), f = (x, y, z, i2) => face(x, y, z, sn(i2) ? '#7468ae' : '#44357c', sn(i2) ? '#c9bbee' : '#7d68b4', '#6c4d97', 0, 30); if (j % 2) { f(a, b, d, 0); f(a, d, c, 1); } else { f(a, b, c, 0); f(b, d, c, 1); } } }
    tlo(P, K3); }
  // ---- księżyc nisko nad wschodnią skarpą (+x): stały punkt orientacyjny, z boku obu graczy, więc nikogo nie oślepia ----
  { const r = rng(5), at = V3(222, 84, 36), g0 = jitter(new THREE.IcosahedronGeometry(23, 2), 0.9, r), g = g0.index ? g0.toNonIndexed() : g0, A = g.attributes.position, col = new Float32Array(A.count * 3), L = at.clone().normalize().multiplyScalar(-1).add(V3(0.1, 0.55, -0.5)).normalize(), C = new THREE.Color(), d0 = new THREE.Color('#8f74cc'), d1 = new THREE.Color('#efe4ff');
    for (let v = 0; v < A.count; v += 3) { const q = [0, 1, 2].map((w) => V3().fromBufferAttribute(A, v + w)), n = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).normalize(); C.copy(d0).lerp(d1, sat01(n.dot(L) * 0.95 + 0.08 + (r() - 0.5) * 0.16)); if (r() < 0.12) C.multiplyScalar(0.86); for (let w = 0; w < 3; w++) col.set([C.r, C.g, C.b], (v + w) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); { const q = g.index ? g.toNonIndexed() : g; q.translate(at.x, at.y, at.z); tlo(q.attributes.position.array, q.attributes.color.array, 0, 0, 0); }
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft([[0, 'rgba(214,190,255,1)'], [0.22, 'rgba(190,150,250,.5)'], [0.55, 'rgba(150,104,220,.14)'], [1, 'rgba(120,80,200,0)']]), transparent: true, opacity: 0.5, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); h.position.copy(at).multiplyScalar(1.12); h.scale.setScalar(190); h.renderOrder = -4; h.userData.deco = true; root.add(h); }
  // ---- latające wyspy: ciosana skała zwężająca się ku dołowi, drzewo o świecących liściach, oczko i wodospad spadający w chmury ----
  // Światło jest policzone od razu w kolorach ścianek, bo wyspy są daleko i nic im światła nie zmienia.
  const isles = [], RK = ['#7c5588', '#6b4779', '#8d6595', '#a57a9f'], UN = ['#54386a', '#472e5e', '#634575', '#3c2752'], LV = ['#ffe6c2', '#ffd09a', '#fff2dd', '#ff9d5a', '#e23440'];
  const glowTex = soft([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,.42)'], [0.6, 'rgba(255,255,255,.09)'], [1, 'rgba(255,255,255,0)']]);
  const ADD = { p: [], c: [], u: [], m: [] }, addG = (g, u, m) => { const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, C = q.attributes.color; for (let i = 0; i < P.count; i++) { ADD.p.push(P.getX(i), P.getY(i), P.getZ(i)); ADD.c.push(C.getX(i), C.getY(i), C.getZ(i)); const w = u ? q.attributes.uv : null; ADD.u.push(w ? w.getX(i) * 2 - 1 : 0, w ? w.getY(i) * 2 - 1 : 0, u || 1); ADD.m.push(...m); } };      // świecące dodatki: wodospady i poświaty wysp, też jedna siatka
  const quad = (x, y, z, s, col, W, m) => { const g = new THREE.PlaneGeometry(s, s), p = V3(x, y, z).applyMatrix4(W), c = new THREE.Color(col); g.applyMatrix4(new THREE.Matrix4().lookAt(V3(0, 2, 0), p, UP).setPosition(p)); g.setAttribute('color', new THREE.Float32BufferAttribute([c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b], 3)); addG(g, 0.2, m); };     // poświata zwrócona do środka mapy
  const sunN = sunOff.clone().normalize(), CL = (h, i) => { const c = new THREE.Color(h); return [c.r * i, c.g * i, c.b * i]; }, cS = CL('#e4d2ff', 1.85 / Math.PI), cU = CL('#a898f0', 1.34 / Math.PI), cD = CL('#8c4c66', 1.34 / Math.PI), cE = [[0.0290, -0.0015, -0.0145], [0.0153, 0.0025, -0.0067], [0.0827, 0.0152, -0.0288]];
  const isleTris = (g, W, lit, mid, m) => { const q = g.applyMatrix4(W), p = q.attributes.position.array, c = q.attributes.color.array, a = V3(), b = V3(), n = V3(), o = mid.clone().applyMatrix4(W);
    for (let i = 0; i < p.length; i += 9) { a.set(p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]); b.set(p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]); n.crossVectors(a, b).normalize();
      if (p.length === 9 && n.x * (p[i] - o.x) + n.y * (p[i + 1] - o.y) + n.z * (p[i + 2] - o.z) < 0) { n.negate(); for (let e = 0; e < 3; e++) { const t = p[i + 3 + e]; p[i + 3 + e] = p[i + 6 + e]; p[i + 6 + e] = t; } }      // ściany bryły wyspy zawsze na zewnątrz
      const l = Math.max(0, n.dot(sunN)), h = n.y * 0.5 + 0.5; for (let e = 0; e < 9; e++) { const w = e % 3, k = lit ? cS[w] * l + cD[w] + (cU[w] - cD[w]) * h + cE[w][0] + cE[w][1] * n.y + cE[w][2] * n.y * n.y : 1; c[i + e] *= k; } }
    tlo(p, c, m[0], m[1], 0); };
  for (const [x, y, z, s] of [[-58, 7, -40, 13], [58, 7, 40, 13], [-84, 15, 46, 18], [84, 15, -46, 18], [-20, 10, 88, 16], [20, 10, -88, 16], [66, 19, 104, 20], [-66, 19, -104, 20]]) {
    const k = new Kit(), mv = [1, (isles.length % 2) * 2.6], W = M4(x, y, z, 0, Math.atan2(z, -x) + 0.35, 0), n = 11, ring = (d, yy, j) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283, w = s * d * (1 - j / 2 + rand() * j); return V3(Math.cos(a) * w, s * yy + (rand() - 0.5) * s * j * 0.16, Math.sin(a) * w); });
    const R = [ring(0.5, 0.0, 0.16), ring(0.47, -0.09, 0.2), ring(0.33, -0.3, 0.34), ring(0.17, -0.52, 0.5)], tip = V3((rand() - 0.5) * s * 0.1, -s * 0.8, (rand() - 0.5) * s * 0.1), top = V3(0, s * 0.03, 0);
    for (let i = 0; i < n; i++) { const e = (i + 1) % n; k.tris([top, R[0][e], R[0][i]], i % 2 ? '#a06a5c' : '#94604f'); for (let j = 0; j < 3; j++) { const c = () => (j ? UN : RK)[Math.floor(rand() * 4)]; k.tris([R[j][i], R[j][e], R[j + 1][e]], c()); k.tris([R[j][i], R[j + 1][e], R[j + 1][i]], c()); } k.tris([R[3][i], R[3][e], tip], UN[i % 4]); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.4, d = s * (0.32 + rand() * 0.1), r = s * (0.04 + rand() * 0.05); if (i < 2) continue; k.add(jitter(new THREE.DodecahedronGeometry(r, 0), r * 0.4, rand), RK[i % 4], M4(Math.cos(a) * d, r * 0.5, Math.sin(a) * d, 0, rand() * 3, 0, 1, 0.9 + rand() * 0.8, 1)); }
    for (let i = 0; i < 7; i++) { const a = rand() * 6.283, d = s * (0.25 + rand() * 0.18), h = s * (0.1 + rand() * 0.12); k.add(new THREE.ConeGeometry(h * 0.28, h, 6), '#4b3560', M4(Math.cos(a) * d, h * 0.5, Math.sin(a) * d)); }
    k.add(new THREE.CylinderGeometry(s * 0.17, s * 0.17, s * 0.02, 9), '#cfc6ff', M4(s * 0.16, s * 0.03, s * 0.05), 'glow');
    const tx = -s * 0.16, tz = -s * 0.1, th = s * 0.42; k.add(new THREE.CylinderGeometry(s * 0.02, s * 0.042, th, 6), '#6a3440', M4(tx, th / 2, tz, 0, 0, 0.1));
    for (let i = 0; i < 6; i++) { const a = i * 1.047, [m, len] = between(V3(tx - s * 0.02, th * 0.84, tz), V3(tx + Math.cos(a) * s * 0.18, th * (1.12 + rand() * 0.25), tz + Math.sin(a) * s * 0.18)); k.add(new THREE.CylinderGeometry(s * 0.006, s * 0.013, len, 4), '#6a3440', m); }
    for (let i = 0; i < 150; i++) { const a = rand() * 6.283, e = rand(), d = s * 0.27 * Math.sqrt(rand()), q = s * (0.01 + rand() * 0.011); k.add(new THREE.TetrahedronGeometry(q * 1.3, 0), LV[Math.floor(rand() * (i % 8 ? 4 : 5))], M4(tx + Math.cos(a) * d, th * (1.04 + e * 0.5) - d * 0.28, tz + Math.sin(a) * d, rand() * 3, rand() * 3, 0, 0.6, 1.6, 0.35), 'glow'); }
    for (const t of ['solid', 'glow']) for (const g of k.L[t]) isleTris(g, W, t === 'solid', V3(0, -s * 0.2, 0), mv);
    { const q = new THREE.PlaneGeometry(s * 0.13, s * 1.15, 3, 6), c = new Float32Array(q.attributes.position.count * 3); for (let i = 0; i < c.length / 3; i++) { const v = q.attributes.position.getY(i) / (s * 1.15) + 0.5, e = 1 - Math.abs(q.attributes.position.getX(i)) / (s * 0.065) * 0.75, w = v * v * e * 0.62; c.set([w * 0.72, w * 0.66, w], i * 3); } q.setAttribute('color', new THREE.BufferAttribute(c, 3)); q.rotateY(Math.PI / 2 - 0.3); q.translate(s * 0.49, -s * 0.56, s * 0.15); addG(q.applyMatrix4(W), 0, mv); }
    quad(tx, th * 1.22, tz, s * 0.95, '#ff9a5e', W, mv); quad(s * 0.16, s * 0.1, s * 0.05, s * 0.6, '#b9adff', W, mv); rand(); isles.push(1);
  }
  { const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(TLO.p, 3)); g.setAttribute('color', new F(TLO.c, 3)); g.setAttribute('aM', new F(TLO.m, 2));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTlo, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) }, fog: true, side: THREE.DoubleSide, vertexShader: 'uniform vec2 uTlo; attribute vec3 color; attribute vec2 aM; varying vec3 vC;\n#include <fog_pars_vertex>\nvoid main() { ' + TLO_MOVE + ' vC = color; vec4 mv = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv;\n#ifdef USE_FOG\nvFogDepth = aM.x > 0.5 ? -mv.z : 0.0;\n#endif\n}', fragmentShader: 'varying vec3 vC;\n#include <fog_pars_fragment>\nvoid main() { gl_FragColor = vec4(vC, 1.0);\n#include <colorspace_fragment>\n#include <fog_fragment>\n}' }));
    m.frustumCulled = false; m.renderOrder = 5; m.name = 'tlo'; m.userData.deco = m.userData.nakladka = true; root.add(m);
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new F(ADD.p, 3)); h.setAttribute('color', new F(ADD.c, 3)); h.setAttribute('aU', new F(ADD.u, 3)); h.setAttribute('aM', new F(ADD.m, 2));
    const w = new THREE.Mesh(h, new THREE.ShaderMaterial({ uniforms: { uTlo }, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform vec2 uTlo; attribute vec3 color; attribute vec3 aU; attribute vec2 aM; varying vec3 vC; varying vec3 vU; void main() { ' + TLO_MOVE + ' vC = color; vU = aU; gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0); }',
      fragmentShader: 'varying vec3 vC; varying vec3 vU; void main() { float r = length(vU.xy), f = r < 0.25 ? 1.0 - r * 2.32 : r < 0.6 ? 0.42 - (r - 0.25) * 0.943 : max(0.0, 0.09 - (r - 0.6) * 0.225); gl_FragColor = vec4(vC, 1.0);\n#include <colorspace_fragment>\ngl_FragColor.a = vU.z * f; }' }));
    w.frustumCulled = false; w.name = 'tlo-swiatla'; w.userData.deco = true; root.add(w); }
  // ---- opadające płatki i świetliki (ruch w shaderze) ----
  const drift = (N, size, cols, opacity, blending, move, key, tex) => {
    const pos = new Float32Array(N * 3), seed = new Float32Array(N), col = new Float32Array(N * 3), C = new THREE.Color();
    for (let i = 0; i < N; i++) { pos[i * 3] = (rand() * 2 - 1) * 24; pos[i * 3 + 1] = rand() * 12; pos[i * 3 + 2] = (rand() * 2 - 1) * 33; seed[i] = rand() * 6.283; C.set(cols[i % cols.length]); col[i * 3] = C.r; col[i * 3 + 1] = C.g; col[i * 3 + 2] = C.b; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.boundingSphere = new THREE.Sphere(V3(0, 6, 0), 60);
    const u = { value: 0 }, mat = new THREE.PointsMaterial({ size, map: tex, vertexColors: true, transparent: true, opacity, alphaTest: blending ? 0 : 0.4, depthWrite: !blending, sizeAttenuation: true, fog: !blending });
    if (blending) mat.blending = blending;
    mat.onBeforeCompile = (sh) => { sh.uniforms.uT = u; sh.vertexShader = 'uniform float uT;\nattribute float aSeed;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + move); };
    mat.customProgramCacheKey = () => key; const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.renderOrder = 3; p.userData.deco = true; root.add(p); return u;
  };
  const pc = document.createElement('canvas'); pc.width = pc.height = 32; const p2 = pc.getContext('2d'); p2.fillStyle = '#fff'; p2.beginPath(); p2.ellipse(16, 16, 13, 7.5, 0.7, 0, Math.PI * 2); p2.fill();
  const uPet = drift(420, 0.13, ['#ffb79c', '#ff8f7c', '#ffd6b4', '#e8505a'], 1, null, 'transformed.y = mod(position.y - uT * (0.32 + 0.25 * fract(aSeed * 3.7)), 12.0) + 0.3; transformed.x += sin(uT * 0.8 + aSeed) * 0.9; transformed.z += cos(uT * 0.6 + aSeed * 1.7) * 0.9;', 'sakura-platki', new THREE.CanvasTexture(pc));
  const uFly = drift(170, 0.2, ['#ffc98a', '#ffdcae', '#b9adff'], 0.85, THREE.AdditiveBlending, 'transformed.y = 0.8 + position.y * 0.45 + sin(uT * 0.5 + aSeed * 3.0) * 0.6; transformed.x += sin(uT * 0.31 + aSeed * 5.0) * 1.6; transformed.z += cos(uT * 0.27 + aSeed * 2.0) * 1.6;', 'sakura-swietliki', glowTex);
  const T = {
    sky: new THREE.Color('#5d3c80'), fog: FOG, near: 16, far: 200,
    hemi: ['#a898f0', '#8c4c66', 1.34], sun: ['#e4d2ff', 1.85], sunOff, env: sky, envI: 0.5, blask: createBlask({ power: 0.185, from: 0.45, contrast: 0.16, saturation: 1.04, light: true }),
    update(t) {
      uTime.value = uPet.value = uFly.value = t; const tick = (root.parent || root).userData.tick; if (tick) tick(t);
      uTlo.value.set(t, t * 0.0022);
    },
  };
  T.update(0);
  return T;
}

// ======================================================================================================
//            LODOSPAD (leśna dolina z zamarzniętą rzeką, różowy zmierzch)
// ======================================================================================================
// Mapa i kolizje: lodospad-data.js, grafika z lasem, jeziorem i lodospadem: lodospad-scena.js (ruch wody, dymu i ognia: userData.tick).
// Tu otoczenie: lawendowo-brzoskwiniowe niebo ze słońcem nisko nad jeziorem (z boku dla obu stron), ośnieżone góry, drobny śnieg i kruki.
// Światło otoczenia jest jasne i chłodne, słońce ciepłe i miękkie: cienie są niebieskawe, ale nigdzie nie jest ciemno.
function themeLodospad(M, root) {
  const rand = rng(1912), FOG = '#e3b3c0', tarcza = V3(1, 0.17, 0.1);
  const sky = skyTexture({
    stops: [[90, '#4c5fae'], [62, '#6a76c0'], [44, '#9184c6'], [31, '#bd90bf'], [21, '#e29cac'], [12, '#f7ac9c'], [5, '#ffc6a0'], [0, '#f3b3ad'], [-6, '#d49fb4'], [-90, '#7f7299']],
    paint: (x, W, H, px, wrap) => {
      const r = rng(63), [sx, sy] = px(tarcza.clone().normalize());
      wrap((o) => { for (const [R, c, a] of [[560, '255,178,128', 0.6], [250, '255,206,146', 0.62], [96, '255,238,196', 0.95]]) { const g = x.createRadialGradient(sx + o, sy, 0, sx + o, sy, R); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(sx + o - R, sy - R, R * 2, R * 2); } x.fillStyle = '#fff6dc'; x.beginPath(); x.arc(sx + o, sy, 25, 0, Math.PI * 2); x.fill(); });
      for (let i = 0; i < 46; i++) {                          // długie, rozmyte smugi chmur podświetlone od dołu
        const el = 14 + r() * 46, cy = elevY(H, el), cx = r() * W, len = (150 + r() * 330) * (1 - el / 130), th = 5 + r() * 13, k = r(), col = k < 0.5 ? '255,190,178' : k < 0.8 ? '255,214,196' : '214,160,206', a = 0.16 + r() * 0.24;
        wrap((o) => { x.save(); x.translate(cx + o, cy); x.scale(len, th); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.5, `rgba(${col},${a * 0.55})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, Math.PI * 2); x.fill(); x.restore(); });
      }
      const puff = (cx, cy, s, a) => {                          // miękka chmura: fioletowy spód, coraz cieplejsze plamy od strony słońca
        const b = []; for (let i = 0; i < 24; i++) { const t = r() - 0.5, q = Math.max(0.08, 1 - Math.abs(t) * 1.9); b.push([t * 300 * s, -(r() ** 1.3) * q * 58 * s, (12 + r() * 22) * s * (0.6 + q * 0.6)]); } let dx0 = ((sx - cx + W * 1.5) % W) - W / 2; dx0 = Math.sign(dx0) * Math.min(1, Math.abs(dx0) / 300);
        wrap((o) => { x.save(); x.beginPath(); x.rect(cx + o - 320 * s, cy - 240 * s, 640 * s, 246 * s); x.clip();
          for (const [dx, dy, k, m, col] of [[0, 0, 1.12, 0.6, '196,138,184'], [0.06, -0.12, 1.0, 0.3, '236,160,174'], [0.12, -0.24, 0.92, 0.1, '255,190,176']]) for (const [bx, by, br] of b) { const X = cx + o + bx + dx * br * dx0, Y = cy + by + dy * br, R = br * k, h = 0.45 + 0.55 * Math.min(1, -by / (40 * s)), al = a * (m < 0.85 ? h : 1), g = x.createRadialGradient(X, Y, R * m, X, Y, R); g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.beginPath(); x.arc(X, Y, R, 0, Math.PI * 2); x.fill(); }
          x.restore(); });
      };
      for (let i = 0; i < 11; i++) puff((i / 11) * W + r() * 120, elevY(H, 9 + r() * 9), 0.4 + r() * 0.5, 0.5);
      const y0 = elevY(H, 10), y1 = elevY(H, -2), g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(248,182,170,0)'); g.addColorStop(1, 'rgba(240,186,186,.9)'); x.fillStyle = g; x.fillRect(0, y0, W, y1 - y0);
    },
  });
  // ---- góry: wielokątne szczyty ze śniegiem, od strony słońca różowe, po drugiej fioletowe ----
  const P = [], C = [], c = new THREE.Color(), q = new THREE.Color(), L = V3(...SLONCE_L).normalize(), a1 = V3(), a2 = V3(), nn = V3();
  const tri = (a, b, d, sn) => { nn.copy(a1.subVectors(b, a)).cross(a2.subVectors(d, a)).normalize(); const l = Math.max(0, nn.dot(L)); c.set(sn ? '#b9b0dc' : '#8a7fae').lerp(q.set(sn ? '#ffe0da' : '#d69aa6'), 0.12 + l * 0.95); for (const v of [a, b, d]) { P.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); } };
  const szczyt = (x, z, R, h) => { const n = 9, a0 = rand() * 6, rr = Array.from({ length: n }, (_, i) => (i % 2 ? 0.74 : 1.02) + rand() * 0.2), K = [[1, 0], [0.62, 0.36], [0.34, 0.64], [0.13, 0.88]].map(([k, y], j) => rr.map((w, i) => { const a = a0 + (i / n) * 6.283 + (rand() - 0.5) * 0.16; return V3(x + Math.cos(a) * R * k * w, -3 + h * (y + (j ? (rand() - 0.5) * 0.08 : 0)), z + Math.sin(a) * R * k * w); })), top = V3(x, -3 + h, z); for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, sn = j > 0 || rand() < 0.35; tri(K[j][i], K[j + 1][i], K[j + 1][k], sn); tri(K[j][i], K[j + 1][k], K[j][k], j > 1 || (j && rand() < 0.7)); } for (let i = 0; i < n; i++) tri(K[3][i], top, K[3][(i + 1) % n], true); };
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + rand() * 0.16, w = Math.cos(a - 0.1), d = 175 + rand() * 60, h = (w > 0.8 ? 14 : 34) + rand() * (w > 0.8 ? 14 : 44); szczyt(Math.cos(a) * d, Math.sin(a) * d, h * (1.15 + rand() * 0.5), h); }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.userData.deco = true; m.raycast = () => {}; root.add(m); }
  { const g = new THREE.RingGeometry(52, 260, 48, 1, 0.62, 5.04); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#ddd6ea', roughness: 1 })); m.position.y = -0.4; m.userData.deco = true; m.raycast = () => {}; root.add(m); }
  // ---- dalekie ściany lasu: proste, ośnieżone stożki ----
  { const K = new Kit(); for (let i = 0; i < 150; i++) { const a = rand() * 6.283, w = Math.cos(a - 0.1); if (w > 0.84) continue; const d = 62 + rand() * 46, h = 8 + rand() * 7, x = Math.cos(a) * d, z = Math.sin(a) * d, y = 4 + rand() * 4; K.add(new THREE.ConeGeometry(h * 0.27, h, 6, 1), i % 2 ? '#8f8fb4' : '#a29cc0', M4(x, y + h / 2 - 3, z, 0, rand() * 6)); K.add(new THREE.ConeGeometry(h * 0.2, h * 0.62, 6, 1), '#efe0ea', M4(x, y + h * 0.71 - 3, z, 0, rand() * 6)); } K.meshes(false).forEach((m) => { m.userData.deco = true; m.raycast = () => {}; root.add(m); }); }
  // ---- drobny, spokojny śnieg (ruch w shaderze) ----
  const N = 2600, pos = new Float32Array(N * 3), seed = new Float32Array(N); for (let i = 0; i < N; i++) { pos[i * 3] = (rand() * 2 - 1) * 36; pos[i * 3 + 1] = rand() * 22; pos[i * 3 + 2] = (rand() * 2 - 1) * 44; seed[i] = rand() * 6.283; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1)); geo.boundingSphere = new THREE.Sphere(V3(0, 11, 0), 70);
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; { const x = cv.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); } const flake = new THREE.CanvasTexture(cv), uT = { value: 0 };
  // pod dachem i w jaskini nie pada: płatek niższy niż strop chowa się pod ziemię
  const mat = new THREE.PointsMaterial({ color: '#fff4f6', size: 0.085, map: flake, transparent: true, opacity: 0.85, depthWrite: false }); mat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uT; sh.vertexShader = 'uniform float uT;\nattribute float aSeed;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.y = mod(position.y - uT * (0.45 + 0.4 * fract(aSeed * 3.7)), 22.0);
      transformed.x = mod(position.x + 36.0 + uT * 0.22 + sin(uT * 0.6 + aSeed) * 0.6, 72.0) - 36.0;
      transformed.z += cos(uT * 0.45 + aSeed * 1.3) * 0.5;
      vec2 sA = transformed.xz * (transformed.z < 0.0 ? 1.0 : -1.0);
      if (transformed.y < 3.3 && ((sA.x > -16.0 && sA.x < -5.4 && sA.y > -15.5 && sA.y < -6.1) || (sA.x > 5.0 && sA.x < 14.8 && sA.y > -12.4 && sA.y < -3.4))) transformed.y = -5.0;
      if (transformed.y < 2.3 && abs(transformed.x) < 2.2 && abs(transformed.z) < 3.2) transformed.y = -5.0;`);
  }; mat.customProgramCacheKey = () => 'bean-lodospad-snieg'; const snow = new THREE.Points(geo, mat); snow.frustumCulled = false; snow.renderOrder = 3; snow.userData.deco = true; snow.raycast = () => {}; root.add(snow);
  // ---- kruki nad lasem ----
  const kruki = birds(6, rand, '#3a2f45'); kruki.forEach((b) => { b.userData.deco = true; b.scale.setScalar(1.3); root.add(b); });
  const top = root.parent || root; let tick = null; top.traverse((o) => { if (o.userData.tick) tick = o.userData.tick; });
  const T = {
    sky, fog: FOG, near: 48, far: 330, hemi: ['#bfc6ff', '#b8a0c2', 1.04], sun: ['#ffbd90', 2.35], sunOff: V3(...SLONCE_L), env: sky, envI: 0.42, cien: 0.05,
    update(t) { uT.value = t; if (tick) tick(t); kruki.forEach((b, i) => { const u = b.userData, a = u.a + t * 0.09 * u.s; b.position.set(34 * Math.cos(a) * u.r + (i % 2 ? 26 : -26), 22 + u.h, 44 * Math.sin(a) * u.r); b.rotation.y = -a; b.scale.set(1.3, 1.3 * Math.sin(t * 5.5 + u.ph), 1.3); }); },
  };
  T.update(0);
  return T;
}

// ======================================================================================================
//   Swiatynia („Świątynia”): zatopiona świątynia w wielkiej, błękitnej jaskini
// ======================================================================================================
// Mapa i kolizje: swiatynia-data.js, grafika z jaskinią, wrotami i ogniem: swiatynia-scena.js (ruch wody i płomieni: userData.tick).
// Tu otoczenie: granatowa głąb jaskini z jaśniejszą mgłą przy ziemi i świecące pyłki. Światło otoczenia jest dość jasne i chłodne,
// a główne wpada z góry przez szczelinę: fasolki dobrze odcinają się od niebieskiego tła.
function themeSwiatynia(M, root) {
  const rand = rng(2027), FOG = '#3d5f96', szczelina = V3(...SLONCE_S).normalize();
  const sky = skyTexture({ W: 1024, H: 512,
    stops: [[90, '#1a2a55'], [55, '#223768'], [30, '#2b4a80'], [14, '#355890'], [4, '#40659c'], [-6, '#38598c'], [-90, '#1f3260']],
    paint: (x, W, H, px, wrap) => {
      const r = rng(41), [sx, sy] = px(szczelina);
      wrap((o) => { for (const [R, c, a] of [[210, '120,160,235', 0.5], [90, '170,200,255', 0.55]]) { const g = x.createRadialGradient(sx + o, sy, 0, sx + o, sy, R); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(sx + o - R, sy - R, R * 2, R * 2); } });
      for (let i = 0; i < 60; i++) { const cx = r() * W, h = 40 + r() * 90, w = 14 + r() * 34, a = 0.10 + r() * 0.16; wrap((o) => { x.fillStyle = `rgba(24,42,84,${a})`; x.beginPath(); x.moveTo(cx + o - w, 60); x.lineTo(cx + o + w, 60); x.lineTo(cx + o + w * 0.15, 90 + h); x.closePath(); x.fill(); x.beginPath(); x.moveTo(cx + o - w * 1.3, H * 0.56); x.lineTo(cx + o + w * 1.3, H * 0.56); x.lineTo(cx + o, H * 0.56 - h); x.closePath(); x.fill(); }); }   // skały w głębi
    },
  });
  // ---- pyłki: błękitne i różowe, powoli krążą nad wodą (ruch w shaderze) ----
  const N = 420, pos = new Float32Array(N * 3), seed = new Float32Array(N), col = new Float32Array(N * 3), c = new THREE.Color(), uT = { value: 0 };
  for (let i = 0; i < N; i++) { pos[i * 3] = (rand() * 2 - 1) * 24; pos[i * 3 + 1] = 0.3 + rand() ** 1.5 * 9; pos[i * 3 + 2] = (rand() * 2 - 1) * 32; seed[i] = rand() * 6.283; c.set(['#8fe9ff', '#bfe4ff', '#ff9fd8', '#ffd890'][Math.floor(rand() * 4)]); c.toArray(col, i * 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; { const x = cv.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }
  const mat = new THREE.PointsMaterial({ size: 0.075, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }); mat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uT; sh.vertexShader = 'uniform float uT;\nattribute float aSeed;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed += vec3(sin(uT * 0.21 + aSeed), 0.55 * sin(uT * 0.33 + aSeed * 2.3), cos(uT * 0.17 + aSeed * 1.7)) * 0.9;`);
  }; mat.customProgramCacheKey = () => 'bean-swiatynia-pylki'; const pylki = new THREE.Points(geo, mat); pylki.frustumCulled = false; pylki.renderOrder = 3; pylki.userData.deco = true; pylki.raycast = () => {}; root.add(pylki);
  const top = root.parent || root; let tick = null; top.traverse((o) => { if (o.userData.tick) tick = o.userData.tick; });
  const T = {
    sky, fog: FOG, near: 20, far: 88, hemi: ['#b9c6ff', '#6a6fae', 1.5], sun: ['#ffe6dc', 2.3], sunOff: V3(...SLONCE_S), env: sky, envI: 0.6, cien: 0.05,
    update(t) { uT.value = t; if (tick) tick(t); },
  };
  T.update(0);
  return T;
}

const THEMES = { Baza: themeDealer, Oaza: themeBayou, Magazyn: themeYachts, Iglo: themeSnow, Kaskady: themeCascades, Mars: themeMars, Port: themePort, Kanion: themeKanion, Wyspa: themeWyspa, Lodospad: themeLodospad, Swiatynia: themeSwiatynia, Sakura: themeSakura };

// klocki low poly wspólne z mapami budowanymi w kodzie (zrodla/bagno-scena.js)
export { Kit, M4, V3, between, jitter, rng, mats, addPalm, addRushes, addLily, neonSign };

// ======================================================================================================
//   createClimates: dekorowanie map po wczytaniu + przełączanie nieba, mgły i świateł przy zmianie mapy
// ======================================================================================================
export function createClimates({ scene, hemi, sun }) {
  const base = {
    sky: scene.background, fog: scene.fog.color.clone(), near: scene.fog.near, far: scene.fog.far,
    hemi: [hemi.color.clone(), hemi.groundColor.clone(), hemi.intensity], sun: [sun.color.clone(), sun.intensity],
    sunOff: V3(14, 26, 10), env: scene.environment, envI: scene.environmentIntensity, update() {},
  };
  const themes = {};
  const sunOff = base.sunOff.clone();
  let cur = null, curName = null, t = 0;
  return {
    sunOff,
    get current() { return curName; },
    decorate(M, root) {
      const fn = THEMES[M.name]; if (!fn) return;
      const ground = M.meshes.find((o) => /^(M_sand|M_groundOut)$/.test(o.material && o.material.name)) || M.ground;
      const deco = new THREE.Group(); deco.name = 'Klimat'; root.add(deco);
      themes[M.name] = fn(M, deco, M.meshes, ground);
    },
    use(name) {
      const T = (name && themes[name]) || null;
      if (T === cur && name === curName) return;
      cur = T; curName = T ? name : null;
      const A = T || base;
      scene.background = A.sky;
      scene.fog.color.set(A.fog); scene.fog.near = A.near; scene.fog.far = A.far;
      hemi.color.set(A.hemi[0]); hemi.groundColor.set(A.hemi[1]); hemi.intensity = A.hemi[2];
      sun.color.set(A.sun[0]); sun.intensity = A.sun[1]; sunOff.copy(A.sunOff);
      scene.environment = A.env; scene.environmentIntensity = A.envI;
      sun.shadow.radius = A.miekki || 1; sun.shadow.intensity = A.sila ?? 1; sun.shadow.normalBias = A.cien || 0;                      // odsunięcie cienia wzdłuż normalnej (duże ściany skał prawie równoległe do słońca)
    },
    // pełny stan nieba i świateł (miniatury map renderują się w klimacie mapy, a potem wszystko wraca – też niebo Strzelnicy)
    save() {
      return { bg: scene.background, fog: [scene.fog.color.clone(), scene.fog.near, scene.fog.far], hemi: [hemi.color.clone(), hemi.groundColor.clone(), hemi.intensity],
        sun: [sun.color.clone(), sun.intensity], off: sunOff.clone(), env: scene.environment, envI: scene.environmentIntensity, cien: sun.shadow.normalBias, miekki: sun.shadow.radius, sila: sun.shadow.intensity, cur, curName };
    },
    restore(s) {
      scene.background = s.bg; scene.fog.color.copy(s.fog[0]); scene.fog.near = s.fog[1]; scene.fog.far = s.fog[2];
      hemi.color.copy(s.hemi[0]); hemi.groundColor.copy(s.hemi[1]); hemi.intensity = s.hemi[2];
      sun.color.copy(s.sun[0]); sun.intensity = s.sun[1]; sunOff.copy(s.off);
      scene.environment = s.env; scene.environmentIntensity = s.envI; sun.shadow.normalBias = s.cien; sun.shadow.radius = s.miekki; sun.shadow.intensity = s.sila; cur = s.cur; curName = s.curName;
    },
    update(dt) { t += dt; if (cur) cur.update(t, dt); },
    post(renderer) { if (cur && cur.blask) cur.blask.render(renderer); },   // obróbka gotowego obrazu świata (przed narysowaniem broni)
  };
}
