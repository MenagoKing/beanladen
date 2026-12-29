// Miękkie światło mapy policzone raz przy budowie i wygładzane w shaderze na każdym pikselu.
//
//  * Mapa jest wypełniona siatką punktów co 0,5 m. W każdym punkcie wiemy, ile widać stamtąd nieba (zacienienie kątów, wnętrz i podcieni),
//    ile ciepłego światła odbija się od nasłonecznionego piasku i ścian oraz ile dociera z latarni (ściany zasłaniają lampy).
//  * Zakładamy mapę symetryczną względem środka (obrót o 180°): widok nieba liczymy tylko dla połowy punktów (lobby nie jest symetryczne: symetria = false).
//  * Wynik siedzi w jednej małej teksturze 3D. Materiał czyta ją raz na piksel, więc przejścia są gładkie i nie trzeba zagęszczać siatek.
//  * Do tego dochodzi malarskie wykończenie: ciepły pas na granicy światła i cienia oraz chłodne dopełnienie ścian odwróconych od słońca.
import * as THREE from 'three';

const MAX = 4;                                                                 // najjaśniejsze światło, jakie mieści tekstura
const W = 0.25;                                                                // bok sześcianiku, na które dzielimy bryły zasłaniające światło
const KIER = (() => { const L = [], n = 30; for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; L.push([Math.cos(a) * r, y, Math.sin(a) * r]); } return L; })();

// bryly: [x0, y0, z0, x1, y1, z1]; zakres: [x0, y0, z0, x1, y1, z1]; lampy: {x, y, z, i, r, kol}; slonce: kierunek do słońca
// grunt(x, z): barwa podłoża [r, g, b] (liniowa), sciana: średnia barwa brył, obok: światło poza zakresem siatki [r, g, b, niebo]
export function policzSwiatlo({ bryly, zakres, lampy = [], slonce, grunt, sciana = [0.42, 0.3, 0.24], krok = 0.5, zasieg = 6.5, symetria = true, obok = [0.09, 0.055, 0.03, 0.92] }) {
  const [X0, Y0, Z0, X1, Y1, Z1] = zakres, vx = Math.ceil((X1 - X0) / W), vy = Math.ceil((Y1 - Y0) / W), vz = Math.ceil((Z1 - Z0) / W), V = new Uint8Array(vx * vy * vz), gr = 0.09;
  for (const b of bryly) {
    const i0 = Math.max(0, Math.ceil((b[0] - gr - X0) / W - 0.5)), i1 = Math.min(vx - 1, Math.floor((b[3] + gr - X0) / W - 0.5)), j0 = Math.max(0, Math.ceil((b[1] - gr - Y0) / W - 0.5)), j1 = Math.min(vy - 1, Math.floor((b[4] + gr * 0.3 - Y0) / W - 0.5)), k0 = Math.max(0, Math.ceil((b[2] - gr - Z0) / W - 0.5)), k1 = Math.min(vz - 1, Math.floor((b[5] + gr - Z0) / W - 0.5));
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) V.fill(1, (k * vy + j) * vx + i0, (k * vy + j) * vx + i1 + 1);
  }
  // marsz promienia: −1 = wyszedł na zewnątrz, w przeciwnym razie odległość trafienia
  const marsz = (x, y, z, dx, dy, dz, max, s, rosnie = 0) => {
    for (let t = s; t < max; t += s + t * rosnie) {
      const py = y + dy * t; if (py < 0) return t; if (py >= Y1) return -1; const i = ((x + dx * t - X0) / W) | 0, k = ((z + dz * t - Z0) / W) | 0; if (i < 0 || k < 0 || i >= vx || k >= vz) return -1;
      if (V[(k * vy + (((py - Y0) / W) | 0)) * vx + i]) return t;
    } return -1;
  };
  const nx = Math.round((X1 - X0) / krok) + 1, ny = Math.round((Y1 - Y0) / krok) + 1, nz = Math.round((Z1 - Z0) / krok) + 1, N = nx * ny * nz, A = new Float32Array(N * 4), SL = new Float32Array(N), pusty = new Uint8Array(N), S = slonce.clone().normalize();
  const px = (i) => X0 + i * krok, py = (j) => Y0 + j * krok, pz = (k) => Z0 + k * krok, nr = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = px(i), y = Math.max(0.04, py(j)), z = pz(k), q = nr(i, j, k), a = Math.min(vx - 1, ((x - X0) / W) | 0), b = Math.min(vy - 1, ((y - Y0) / W) | 0), c = Math.min(vz - 1, ((z - Z0) / W) | 0);
    if (V[(c * vy + b) * vx + a]) { pusty[q] = 1; continue; } SL[q] = marsz(x, y, z, S.x, S.y, S.z, 22, 0.4) < 0 ? 1 : 0;
  }
  const GR = new Float32Array(nx * nz * 3); for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) GR.set(grunt(px(i), pz(k)), (k * nx + i) * 3);   // barwa podłoża zapamiętana raz
  // mapy są symetryczne (obrót o 180°), więc jeden promień obsługuje dwa punkty naraz; wysoko, gdzie jest pusto, wystarczy co trzeci promień
  const odb = (x, y, z, dx, dy, dz, t, O) => {
      const u = Math.max(0, t - 0.4), hx = x + dx * u, hy = y + dy * u, hz = z + dz * u, h = nr(Math.max(0, Math.min(nx - 1, Math.round((hx - X0) / krok))), Math.max(0, Math.min(ny - 1, Math.round((hy - Y0) / krok))), Math.max(0, Math.min(nz - 1, Math.round((hz - Z0) / krok)))), s = SL[h] / (1 + t * 0.12);
      if (!s) return; if (y + dy * t < 0.06) { const e = (Math.max(0, Math.min(nz - 1, Math.round((z + dz * t - Z0) / krok))) * nx + Math.max(0, Math.min(nx - 1, Math.round((x + dx * t - X0) / krok)))) * 3; O[0] += GR[e] * s; O[1] += GR[e + 1] * s; O[2] += GR[e + 2] * s; } else { O[0] += sciana[0] * s; O[1] += sciana[1] * s; O[2] += sciana[2] * s; }
  }, OA = [0, 0, 0], OB = [0, 0, 0];
  for (let k = 0; k <= (symetria ? nz >> 1 : nz - 1); k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let q = nr(i, j, k), h2 = symetria ? nr(nx - 1 - i, j, nz - 1 - k) : q; if (pusty[q] && pusty[h2]) continue; let x = px(i), z = pz(k); if (pusty[q]) { [q, h2] = [h2, q]; x = -x; z = -z; } const y = Math.max(0.04, py(j)), co = y > 5 ? 3 : 1; let nb = 0, wg = 0; OA.fill(0); OB.fill(0);
    for (let e = (i + k) % co; e < KIER.length; e += co) {
      const [dx, dy, dz] = KIER[e], t = marsz(x, y, z, dx, dy, dz, zasieg, 0.3, 0.13); if (dy > 0) { const w = 0.3 + 0.7 * dy; wg += w; if (t < 0) nb += w; }
      if (t < 0) continue; odb(x, y, z, dx, dy, dz, t, OA); if (symetria) odb(-x, y, -z, -dx, dy, -dz, t, OB);
    }
    const m = (1.9 * co) / KIER.length; for (const [h, O] of [[h2, OB], [q, OA]]) { A[h * 4] = O[0] * m; A[h * 4 + 1] = O[1] * m; A[h * 4 + 2] = O[2] * m; A[h * 4 + 3] = nb / wg; }
  }
  // latarnie: łagodny zanik, ściany zasłaniają
  const c = new THREE.Color(); for (const l of lampy) {
    const R = 4.6 * l.r; c.set(l.kol); for (let k = Math.max(0, Math.ceil((l.z - R - Z0) / krok)); k <= Math.min(nz - 1, (l.z + R - Z0) / krok); k++) for (let j = Math.max(0, Math.ceil((l.y - R - Y0) / krok)); j <= Math.min(ny - 1, (l.y + R - Y0) / krok); j++) for (let i = Math.max(0, Math.ceil((l.x - R - X0) / krok)); i <= Math.min(nx - 1, (l.x + R - X0) / krok); i++) {
      const q = nr(i, j, k); if (pusty[q]) continue; const x = px(i), y = Math.max(0.04, py(j)), z = pz(k), dx = l.x - x, dy = l.y - y, dz = l.z - z, d = Math.hypot(dx, dy, dz); if (d >= R) continue;
      const o = d < 0.7 || marsz(x, y, z, dx / d, dy / d, dz / d, d - 0.4, 0.25) < 0 ? 1 : 0.1, w = 1 - (d / R) ** 2, v = (l.i * o * w * w * 1.15) / (0.42 + (d * d * 0.62) / (l.r * l.r)); A[q * 4] += c.r * v; A[q * 4 + 1] += c.g * v; A[q * 4 + 2] += c.b * v;
    }
  }
  // punkty schowane w ścianach biorą światło od sąsiadów, żeby przy powierzchni nie było ciemnych plam
  const SAS = [1, -1, nx, -nx, nx * ny, -nx * ny]; let P = pusty; for (let e = 0; e < 3; e++) { const Q = P.slice(); for (let q = 0; q < N; q++) { if (!P[q]) continue; let n = 0, r = 0, g = 0, b = 0, a = 0; for (const s of SAS) { const h = q + s; if (h < 0 || h >= N || P[h]) continue; n++; r += A[h * 4]; g += A[h * 4 + 1]; b += A[h * 4 + 2]; a += A[h * 4 + 3]; } if (n) { A[q * 4] = r / n; A[q * 4 + 1] = g / n; A[q * 4 + 2] = b / n; A[q * 4 + 3] = a / n; Q[q] = 0; } } P = Q; }
  const H = new Uint8Array(N * 4); for (let i = 0; i < H.length; i++) H[i] = i % 4 === 3 ? A[i] * 255 : Math.sqrt(Math.min(1, A[i] / MAX)) * 255;   // pierwiastek: więcej odcieni w cieniu
  const t = new THREE.Data3DTexture(H, nx, ny, nz); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true;
  // próbka dla brył bez tego materiału (liście, woda): [r, g, b, niebo]
  const probka = (x, y, z) => { const q = nr(Math.max(0, Math.min(nx - 1, Math.round((x - X0) / krok))), Math.max(0, Math.min(ny - 1, Math.round((y - Y0) / krok))), Math.max(0, Math.min(nz - 1, Math.round((z - Z0) / krok)))) * 4; return [A[q], A[q + 1], A[q + 2], A[q + 3]]; };
  return { probka, u: {
    uSw: { value: t }, uSw0: { value: new THREE.Vector3(X0 - krok / 2, Y0 - krok / 2, Z0 - krok / 2) }, uSwR: { value: new THREE.Vector3(nx * krok, ny * krok, nz * krok) }, uSwS: { value: S }, uSwG: { value: new THREE.Vector4((X1 - X0) / 2 - 0.5, (Z1 - Z0) / 2 - 0.5, (X0 + X1) / 2, (Z0 + Z1) / 2) }, uSwO: { value: new THREE.Vector4(...obok) },
  } };
}

// Dokłada światło siatki do gotowego materiału (Standard albo Lambert) i zwraca nowy; oryginał zostaje nietknięty.
//  mrok: jak ciemno jest tam, gdzie nie widać nieba; pas: ciepły pas na granicy cienia; bok: dopełnienie ścian bocznych; rant: jasny brzeg pod kątem
export function oswietl(baza, swiatlo, { mrok = 0.16, pas = '#ff7a3a', silaPasa = 0.16, bok = '#8f9fe0', silaBoku = 0.13, rant = '#ffd9b0', silaRantu = 0.1, odbicie = 1 } = {}) {
  const m = baza.clone(), stare = baza.onBeforeCompile, kl = baza.customProgramCacheKey(), kol = (c, s) => ({ value: new THREE.Color(c).multiplyScalar(s) }), u = { ...swiatlo.u, uSwP: kol(pas, silaPasa), uSwB: kol(bok, silaBoku), uSwK: kol(rant, silaRantu), uSwM: { value: new THREE.Vector2(mrok, odbicie) } };
  m.onBeforeCompile = (sh, r) => {
    stare.call(baza, sh, r); Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSwP; varying vec3 vSwN;').replace('#include <project_vertex>', '#include <project_vertex>\nvSwP = (modelMatrix * vec4(transformed, 1.0)).xyz; vSwN = mat3(modelMatrix) * objectNormal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler3D uSw; uniform vec3 uSw0, uSwR, uSwS, uSwP, uSwB, uSwK; uniform vec4 uSwG, uSwO; uniform vec2 uSwM; varying vec3 vSwP; varying vec3 vSwN;')
      .replace('#include <aomap_fragment>', `{
  vec3 n = vSwN * faceDirection; vec4 s = texture(uSw, (vSwP + n * 0.36 - uSw0) / uSwR); s.rgb *= s.rgb * 4.0; vec2 dz = max(abs(vSwP.xz - uSwG.zw) - uSwG.xy, 0.0); s = mix(s, uSwO, clamp(max(dz.x, dz.y) * 0.8, 0.0, 1.0));
  float nieb = uSwM.x + (1.0 - uSwM.x) * s.a * s.a * (3.0 - 2.0 * s.a), l = dot(n, uSwS), k = 1.0 - clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0), p = clamp((l + 0.45) * 1.9, 0.0, 1.0) * clamp((0.55 - l) * 2.1, 0.0, 1.0);
  vec3 d = s.rgb * uSwM.y + uSwB * (abs(n.z) + 0.35 * max(-l, 0.0)) * nieb + uSwP * (p * p * s.a);
  reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * nieb + diffuseColor.rgb * (d + uSwK * (k * k * k * nieb)); reflectedLight.indirectSpecular *= nieb;
}`);
  };
  m.customProgramCacheKey = () => kl + '|siatka-swiatla'; return m;
}
