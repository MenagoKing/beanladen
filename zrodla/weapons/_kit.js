// Wspólne narzędzia do modelowania broni (patrz SPEC.md). Układ: metry, −Z do przodu, +Y w górę, +X w prawo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE, mergeGeometries };

const V2 = (a, b) => new THREE.Vector2(a, b);

// Zaokrągla narożniki wielokąta [[a,b],...]: radii = liczba lub tablica (0 = ostry narożnik), seg = podział łuku.
export function roundPoly(pts, radii = 0.002, seg = 4) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n], r = Array.isArray(radii) ? radii[i] : radii;
    if (!r) { out.push(p1); continue; }
    const d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), t1 = Math.min(r, d1 / 2), t2 = Math.min(r, d2 / 2);
    const a = [p1[0] + (p0[0] - p1[0]) * t1 / d1, p1[1] + (p0[1] - p1[1]) * t1 / d1], b = [p1[0] + (p2[0] - p1[0]) * t2 / d2, p1[1] + (p2[1] - p1[1]) * t2 / d2];
    for (let k = 0; k <= seg; k++) { const u = k / seg, v = 1 - u; out.push([v * v * a[0] + 2 * u * v * p1[0] + u * u * b[0], v * v * a[1] + 2 * u * v * p1[1] + u * u * b[1]]); }
  }
  return out;
}

// Profil boczny: punkty [z, y] (jak patrzysz z prawej strony), wyciągnięty wzdłuż X, wyśrodkowany w x = 0.
// holes: tablice punktów [z,y] otworów. bevel: promień fazki (całkowita szerokość = width).
export function side(pts, width, bevel = 0.0015, holes = [], curveSeg = 10) {
  const sh = new THREE.Shape(pts.map(p => V2(p[0], p[1])));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(p => V2(p[0], p[1]))));
  const bt = Math.min(bevel, width / 2 - 1e-4), depth = Math.max(1e-4, width - 2 * bt);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bt > 0, bevelThickness: bt, bevelSize: bt, bevelSegments: 2, curveSegments: curveSeg });
  g.rotateY(-Math.PI / 2); g.translate(depth / 2, 0, 0); g.computeVertexNormals();
  return g;
}

// Profil czołowy: punkty [x, y] wyciągnięte wzdłuż Z na długość len, wyśrodkowane w z = 0.
export function front(pts, len, bevel = 0.0012, holes = [], curveSeg = 12) {
  const sh = new THREE.Shape(pts.map(p => V2(p[0], p[1])));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(p => V2(p[0], p[1]))));
  const bt = Math.min(bevel, len / 2 - 1e-4), depth = Math.max(1e-4, len - 2 * bt);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bt > 0, bevelThickness: bt, bevelSize: bt, bevelSegments: 2, curveSegments: curveSeg });
  g.translate(0, 0, -depth / 2); g.computeVertexNormals();
  return g;
}

// Bryła obrotowa wokół osi Z. Profil: [r, z] od TYŁU do PRZODU (z malejące). Zamyka końce, jeśli r > 0.
export function lathe(profile, segs = 32) {
  const pts = profile.map(p => V2(p[0], -p[1]));
  const g = new THREE.LatheGeometry(pts, segs);
  g.rotateX(-Math.PI / 2); g.computeVertexNormals();
  return g;
}

// Walec wzdłuż Z od z0 do z1 (promień r, opcjonalnie r1 na końcu z1), z zaślepkami.
export function cyl(r, z0, z1, segs = 24, r1 = r) {
  const len = Math.abs(z1 - z0), g = new THREE.CylinderGeometry(r1, r, len, segs);   // góra = r1 (przód), dół = r (tył)
  g.rotateX(-Math.PI / 2); g.translate(0, 0, (z0 + z1) / 2); return g;
}

// Rura (pierścień) wzdłuż Z: zewnętrzny rOut, wewnętrzny rIn – do otworów lufy / tłumika.
export function tube(rOut, rIn, z0, z1, segs = 32) {
  const g = lathe([[rIn, z0], [rOut, z0], [rOut, z1], [rIn, z1]], segs); return g;
}

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// Zaokrąglona skrzynka (wymiary w, h, d; promień zaokrąglenia r)
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export function rbox(w, h, d, r = 0.002, seg = 3) { return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-5, h / 2 - 1e-5, d / 2 - 1e-5)); }

// Przeciągnięcie prostokątnego przekroju wzdłuż krzywej w płaszczyźnie YZ (magazynek łukowy, kabłąk itp.).
// path: tablica punktów [y, z] od góry; wid(i, t) i dep(i, t) → szerokość (x) i głębokość (wzdłuż normalnej) w kroku i.
export function sweep(path, steps, wid, dep, capEnds = true) {
  const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(0, p[0], p[1])));
  const rings = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, c = curve.getPoint(t), tg = curve.getTangent(t), n = new THREE.Vector3(1, 0, 0).cross(tg).normalize();   // n leży w płaszczyźnie YZ
    const w = wid(i, t) / 2, d = dep(i, t) / 2;
    rings.push([
      new THREE.Vector3(-w, 0, 0).addScaledVector(n, -d).add(c), new THREE.Vector3(w, 0, 0).addScaledVector(n, -d).add(c),
      new THREE.Vector3(w, 0, 0).addScaledVector(n, d).add(c), new THREE.Vector3(-w, 0, 0).addScaledVector(n, d).add(c)]);
  }
  const pos = [], tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 0; i < steps; i++) for (let k = 0; k < 4; k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % 4], c = rings[i + 1][(k + 1) % 4], d = rings[i + 1][k];
    tri(a, c, b); tri(a, d, c);
  }
  if (capEnds) for (const [ring, flip] of [[rings[0], false], [rings[steps], true]]) {
    if (!flip) { tri(ring[0], ring[1], ring[2]); tri(ring[0], ring[2], ring[3]); } else { tri(ring[0], ring[2], ring[1]); tri(ring[0], ring[3], ring[2]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

// Proceduralne tekstury
export function canvasTex(w, h, draw, repeat = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
let _seed = 7; const rnd = () => (_seed = (_seed * 16807) % 2147483647) / 2147483647;
export function woodTexture(base = [122, 74, 38], dark = [74, 40, 18], repeat = [1, 3]) {
  return canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = `rgb(${base})`; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {                                // słoje: długie, lekko faliste linie
      const px = rnd() * w, a = .05 + rnd() * .22, wd = .6 + rnd() * 2.2;
      x.strokeStyle = `rgba(${dark},${a})`; x.lineWidth = wd; x.beginPath(); x.moveTo(px, 0);
      for (let y = 0; y <= h; y += 16) x.lineTo(px + Math.sin(y * .03 + i) * 3 + (rnd() - .5) * 1.4, y); x.stroke();
    }
    for (let i = 0; i < 220; i++) { x.fillStyle = `rgba(${dark},${rnd() * .09})`; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 3 + rnd() * 22) }
  }, repeat);
}
// Faktura „stipple” (kropki) jako mapa nierówności – dla polimerowych chwytów
export function stippleBump(cell = 0.0042) {
  const t = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const cx = i * 16 + 8 + (j % 2) * 8, cy = j * 16 + 8, g = x.createRadialGradient(cx, cy, 0, cx, cy, 6); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#7a7a7a'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 6, 0, 7); x.fill(); }
  }, [1 / (cell * 8), 1 / (cell * 8)], false);
  return t;
}
// Delikatna tekstura nierówności metalu (parkeryzacja)
export function metalNoise(repeat = [4, 4]) {
  return canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) { const v = 100 + rnd() * 60; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(rnd() * w, rnd() * h, 1, 1) }
  }, repeat, false);
}

// Scal wiele geometrii w jedną (jedna siatka, jeden materiał). keepUv: zostaw UV (np. dla drewna).
export function merged(list, keepUv = false) {
  const out = list.map(g => {
    g = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(keepUv && k === 'uv')) g.deleteAttribute(k);
    if (keepUv && !g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    return g;
  });
  return mergeGeometries(out);
}
// Pomocniki ułożenia
export function placed(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  g = g.clone(); const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1));
  g.applyMatrix4(m); return g;
}
export function mesh(g, m, parent, shadow = true) { const o = new THREE.Mesh(g, m); o.castShadow = shadow; if (parent) parent.add(o); return o; }
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---- styl gry: miękkie bryły i kontur jak u postaci ----
// Bryła z kolejnych przekrojów o zaokrąglonych rogach. Przekrój: { y, z, w, h, n, a, x } = środek, połowa szerokości (X) i wysokości, kształt (2 = owal, 5 = zaokrąglony prostokąt),
// a = pochylenie płaszczyzny przekroju: 0 – prostopadły do lufy (h w górę), π/2 – poziomy (h do przodu). r = zaokrąglenie obu końców.
export function loft(prz, { segs = 28, r = 0.003 } = {}) {
  const L = [...prz], zwez = (s, o, k) => { const t = k * Math.PI / 2, c = 1 - Math.cos(t), d = Math.hypot(o.y - s.y, o.z - s.z) || 1, u = r * (1 - Math.sin(t)); return { ...s, y: s.y + (o.y - s.y) / d * u, z: s.z + (o.z - s.z) / d * u, w: Math.max(1e-4, s.w - r * c), h: Math.max(1e-4, s.h - r * c) }; };
  if (r) { const p = L[0], p2 = L[1], k = L[L.length - 1], k2 = L[L.length - 2]; L.splice(0, 1, ...[1, 0.66, 0.33, 0].map((t) => zwez(p, p2, t))); L.pop(); L.push(...[0, 0.33, 0.66, 1].map((t) => zwez(k, k2, t))); }
  const pos = [], idx = [], N = L.length;
  for (const s of L) for (let i = 0; i < segs; i++) {
    const t = (i + 0.5) / segs * Math.PI * 2, e = 2 / (s.n || 4), c = Math.cos(t), q = Math.sin(t), x = Math.sign(c) * Math.abs(c) ** e * s.w, h = Math.sign(q) * Math.abs(q) ** e * s.h, a = s.a || 0;
    pos.push((s.x || 0) + x, s.y + h * Math.cos(a), s.z - h * Math.sin(a));
  }
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < segs; i++) { const a = j * segs + i, b = j * segs + (i + 1) % segs, c = a + segs, d = b + segs; idx.push(a, b, d, a, d, c); }
  for (const [j, o] of [[0, 1], [N - 1, 0]]) { const s = L[j], m = pos.length / 3; pos.push(s.x || 0, s.y, s.z); for (let i = 0; i < segs; i++) { const a = j * segs + i, b = j * segs + (i + 1) % segs; o ? idx.push(m, b, a) : idx.push(m, a, b); } }
  // ścianki mają patrzeć na zewnątrz niezależnie od kierunku przekrojów
  let v = 0; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]; v += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]); }
  if (v < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Kontur: ta sama siatka wypchnięta wzdłuż uśrednionych normalnych (bez szpar na ostrych krawędziach), stała grubość na ekranie jak kontur postaci (OBRYS w ziarek.js)
export function tuszGeo(list) {
  const g = merged(list), p = g.attributes.position, n = g.attributes.normal, m = new Map(), kl = (i) => Math.round(p.getX(i) * 2e5) + ',' + Math.round(p.getY(i) * 2e5) + ',' + Math.round(p.getZ(i) * 2e5);
  for (let i = 0; i < p.count; i++) { const k = kl(i), s = m.get(k) || m.set(k, { v: new THREE.Vector3(), l: [] }).get(k), q = new THREE.Vector3().fromBufferAttribute(n, i); if (!s.l.some((o) => o.dot(q) > 0.98)) { s.l.push(q); s.v.add(q); } }
  for (let i = 0; i < p.count; i++) { const v = m.get(kl(i)).v; if (v.lengthSq() > 1e-6) { const q = v.clone().normalize(); n.setXYZ(i, q.x, q.y, q.z); } }
  return g;
}
let _tusz = null;
export function tuszMat() {
  if (_tusz) return _tusz;
  _tusz = new THREE.MeshBasicMaterial({ color: 0x21160f, side: THREE.BackSide });
  _tusz.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `float ekran = -(modelViewMatrix * vec4(transformed, 1.0)).z * 2.0 / projectionMatrix[1][1] / length(modelViewMatrix[0].xyz);
float grub = max(clamp(ekran * 0.0021, 0.0004, 0.0092), ekran * 0.0008);
transformed += normalize(normal) * grub;
#include <project_vertex>
mvPosition.xyz += normalize(mvPosition.xyz) * grub * length(modelViewMatrix[0].xyz) * 1.2;
gl_Position = projectionMatrix * mvPosition;`);
  };
  _tusz.customProgramCacheKey = () => 'tusz-broni'; return _tusz;
}
export function tusz(g, parent) { const o = mesh(g, tuszMat(), parent, false); o.userData.gear = o.userData.kontur = true; return o; }   // gear: skiny broni go nie malują

// przekrój bryły (do loft) między górną i dolną krawędzią
export const pas = (z, gora, dol, w, n = 3) => ({ z, y: (gora + dol) / 2, h: (gora - dol) / 2, w, n });
// płaska okrągła główka (nit, oś, przycisk) na boku broni
export const nit = (r, x, y, z, gr = 0.0012) => placed(new THREE.CylinderGeometry(r, r, gr, 14).rotateZ(Math.PI / 2), x, y, z);
// pierścień albo tuleja wokół osi Z z zaokrąglonymi krawędziami: promień r, od z0 do z1 (z0 > z1), f = fazka
export const tuleja = (r, z0, z1, f = 0.0015, segs = 32, r0 = 0) => lathe([[r0, z0], [r - f, z0], [r, z0 - f], [r, z1 + f], [r - f, z1], [r0, z1]], segs);
