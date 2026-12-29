// Tło lobby PRZYSTAŃ: cicha zatoka o zmierzchu. Postać stoi na okrągłym, mokrym podeście z podświetlanymi dyskami, za nią pomost i woda z drogą księżyca,
// po lewej osada na palach, po prawej lewitująca wyspa z ruiną i wodospadem. Styl i rzeczy z mapy Wyspa (wyspa-rzeczy.js), miękkie światło z siatka-swiatla.js.
//
//  * Kadr: boki ciemne i blisko, środek za postacią spokojny i jasny, jeden duży punkt zaczepienia po prawej nad panelem gry.
//  * Odbicia w wodzie i w podeście: scena odbita rysuje się raz do małej tekstury (i ponownie dopiero, gdy kamera się odsunie), a shader ją rozmywa i faluje.
//  * Wszystko stoi tylko tam, gdzie sięga kamera lobby; siatki są sklejone, więc karta dostaje kilkadziesiąt poleceń na klatkę.
// buildPrzystan(scene, renderer) -> { update(t, dt, kamera), dyski(miejsca, moc gracza) }   (postać stoi w (0, 0, 0), kamera patrzy w stronę −Z)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tanie, dalekie, lisciaste } from './gladkie.js';
import { sciana, pnacze, siec, zwoj, kolo } from './ozdoby.js';
import { mats } from './klimaty.js';
import { policzSwiatlo, oswietl } from './siatka-swiatla.js';
import { X, Strona, zeruj, PI, H2, hash, pick, smooth, szum, shade, drew, kam, tkan, farba, KAMIEN, RUINA, MECH, TURKUS, DREW, ZELAZO, LINA, KREM, warstwy, mur, skala, nawis, kostkaT, krazkowiec, kostkowiec, zebro, agawy, kepa, krzew, kamyki, plytaP, krysztaly, bal, skrzynia, beczka, dzban, worki, latarnia, slup, girlanda, choragiew, plotL, lodz, chatka, aury, wyciety, M4, V3, rng, kostka, glaz, Kit } from './wyspa-rzeczy.js';

const PODEST = -0.05, SRZ = -0.3, RP = 3.8, ZIEMIA = -0.16, MORZE = -0.5;       // wierzch podestu, jego środek i promień, poziom ziemi i morza (dyski kończą się na y = 0, tam stoją stopy)
const KS = { az: -12.4, el: 7.6, r: 2.5 };                                     // księżyc: kierunek i promień w stopniach
const kierunek = (az, el) => { const a = (az * PI) / 180, e = (el * PI) / 180; return V3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
const KSIEZYC = kierunek(KS.az, KS.el), GORA = V3(-0.5, 0.82, -0.42).normalize();   // GORA: skąd naprawdę pada światło księżyca (wyżej niż tarcza, żeby cienie były krótkie)
const NIEBO = { el: [0, 2.6, 6.5, 11.5, 19], kol: ['#ffa793', '#e07aa6', '#8a5bb8', '#443c9c', '#1f2266'] }, MGLA = '#b56f9f';
const SZUM = 'float h2(vec2 p){ p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); } float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }';
const WARSTWA = 3;                                                              // warstwa postaci odbijających się w podeście
const lin = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
const ozd = (m, n, ro) => { m.name = n; m.raycast = () => {}; if (ro) m.renderOrder = ro; return m; };

// ---------------- niebo: gradient, gwiazdy, księżyc i malowane chmury ----------------
function chmury() {
  const W = 2048, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), r = rng(811), py = (el) => H - ((el + 2) / 28) * H, mx = (KS.az / 110 + 0.5) * W, my = py(KS.el);
  // kłębiasta chmura malowana na osobnym płótnie: kształt, światło na całej bryle, jasne brzegi kłębów od strony księżyca
  const kleb = (cx, cy, s, a = 1) => {
    const cw = 640, ch = 340, k = document.createElement('canvas'); k.width = cw; k.height = ch; const c = k.getContext('2d'), kula = (X1, Y, R, m, col, al) => { const g = c.createRadialGradient(X1, Y, R * m, X1, Y, R); g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(X1, Y, R, 0, 7); c.fill(); };
    const b = [], w = [0.55 + r() * 0.45, 0.5 + r() * 0.5, 0.35 + r() * 0.5], ob = (u) => Math.max(0.05, Math.exp(-(((u + 0.42) / 0.3) ** 2)) * w[0] * 0.8 + Math.exp(-(((u - 0.05) / 0.34) ** 2)) * w[1] + Math.exp(-(((u - 0.52) / 0.26) ** 2)) * w[2] * 0.75);
    for (let i = 0; i < 74; i++) { const u = r() * 1.86 - 0.93, h = ob(u) * 205, v = i < 30 ? r() * 0.62 : 0.7 + r() * 0.3, R = (i < 30 ? 34 + r() * 26 : 13 + r() * 19) * (1 - Math.abs(u) * 0.42); b.push([cw / 2 + u * 268, ch - 52 - Math.max(0, h * v - R * 0.4), R]); }
    for (const [X1, Y, R] of b) kula(X1, Y, R, 0.72, '150,110,180', 1); c.globalCompositeOperation = 'source-atop';
    const g = c.createLinearGradient(0, ch - 250, 0, ch - 30); g.addColorStop(0, '#a98fd8'); g.addColorStop(0.45, '#c78cc4'); g.addColorStop(0.75, '#f09bab'); g.addColorStop(1, '#ffb79a'); c.fillStyle = g; c.fillRect(0, 0, cw, ch);
    const od = Math.hypot(cx - mx, cy - my), d = Math.max(-1, Math.min(1, (mx - cx) / 200)), bl = Math.exp(-od / 420); b.sort((p, q) => p[1] - q[1]);
    for (const [X1, Y, R] of b) { const q = Math.min(1, Math.max(0, (ch - 60 - Y) / 170)); kula(X1 - d * R * 0.2, Y + R * 0.32, R * 1.02, 0.5, '92,66,150', 0.12 + 0.12 * q); kula(X1 + d * R * 0.26, Y - R * 0.24, R * 0.84, 0.15, '255,232,240', (0.12 + 0.3 * q) * (0.45 + 0.9 * bl)); }
    c.globalCompositeOperation = 'destination-out'; const dn = c.createLinearGradient(0, ch - 70, 0, ch - 24); dn.addColorStop(0, 'rgba(0,0,0,0)'); dn.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = dn; c.fillRect(0, ch - 70, cw, 70);
    x.globalAlpha = a; for (const o of [-W, 0, W]) x.drawImage(k, cx + o - cw * s * 0.5, cy - ch * s, cw * s, ch * s); x.globalAlpha = 1;
  };
  for (let i = 0; i < 20; i++) { const cy = py(6 + r() * 15), cx = r() * W, l = 150 + r() * 260, th = 5 + r() * 9; for (const o of [-W, 0, W]) { x.save(); x.translate(cx + o, cy); x.scale(l, th); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(206,160,226,.3)'); g.addColorStop(1, 'rgba(206,160,226,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); } }   // wysokie, cienkie smugi
  for (const [az, el, s, a] of [[-46, 5.2, 0.62], [-33, 3.6, 0.5], [-21, 5.0, 0.46], [-3.5, 3.4, 0.5], [9, 5.6, 0.42], [24, 6.6, 0.56], [38, 4.4, 0.6], [50, 6.5, 0.5]]) kleb((az / 110 + 0.5) * W, py(el), s, a ?? 1);
  for (let i = 0; i < 9; i++) kleb(((i + 0.3 + r() * 0.4) / 9) * W, py(0.9 + r() * 1.4), 0.24 + r() * 0.16, 0.9);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function niebo(CZAS) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: CZAS, uCh: { value: chmury() }, uK: { value: KSIEZYC } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; uniform sampler2D uCh; uniform vec3 uK; varying vec3 vP; ${SZUM}
      void main(){ vec3 d = normalize(vP); float el = degrees(asin(d.y)), az = degrees(atan(d.x, -d.z)), e = abs(el);
        vec3 c = ${lin(NIEBO.kol[0])}; ${NIEBO.kol.slice(1).map((k, i) => `c = mix(c, ${lin(k)}, smoothstep(${NIEBO.el[i].toFixed(1)}, ${NIEBO.el[i + 1].toFixed(1)}, e));`).join(' ')}
        vec2 g = vec2(az, el) * 2.4, gi = floor(g), gf = fract(g) - 0.5; float h = h2(gi + 7.0); vec2 go = (vec2(h2(gi + 3.0), h2(gi + 19.0)) - 0.5) * 0.7; c += vec3(0.9, 0.9, 1.0) * step(0.72, h) * smoothstep(0.07 + 0.05 * h, 0.0, length(gf - go)) * (0.55 + 0.45 * sin(uT * (1.0 + h * 2.0) + h * 40.0)) * smoothstep(6.0, 13.0, el) * 0.8;
        float k = degrees(acos(clamp(dot(d, uK), -1.0, 1.0))), R = ${KS.r.toFixed(2)}; c += vec3(1.0, 0.72, 0.78) * (exp(-k * 0.42) * 0.42 + exp(-k * 0.13) * 0.13);
        if (k < R + 0.1) { vec2 q = vec2(az - ${KS.az.toFixed(2)}, el - ${KS.el.toFixed(2)}) / R; float pl = smoothstep(0.36, 0.62, nz(q * 1.6 + 4.2) * 0.62 + nz(q * 4.1 + 9.0) * 0.38), cz = sqrt(max(0.0, 1.0 - dot(q, q))); vec3 t = mix(vec3(1.0, 0.89, 0.84), vec3(0.76, 0.50, 0.64), pl * 0.66) * (0.74 + 0.27 * cz); c = mix(c, t, smoothstep(R, R - 0.07, k)); }
        vec4 o = texture2D(uCh, vec2(az / 110.0 + 0.5 + uT * 0.00012, clamp((el + 2.0) / 28.0, 0.0, 1.0))); o.rgb += vec3(1.0, 0.8, 0.82) * exp(-k * 0.3) * 0.3; c = mix(c, o.rgb, o.a * smoothstep(-0.5, 0.6, el));
        c += (h2(gl_FragCoord.xy) - 0.5) / 200.0; gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; return ozd(m, 'Niebo', 2);                    // rysowane po bryłach: karta liczy tylko odsłonięte niebo
}

// ---------------- odbicia: scena odbita w poziomej płaszczyźnie, narysowana do małej tekstury ----------------
function lustro(y, w, h) {
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), kam2 = new THREE.PerspectiveCamera(62, w / h, 0.1, 1200), M = { value: new THREE.Matrix4() }, pl = new THREE.Plane(), q = new THREE.Vector4(), cp = new THREE.Vector4();
  return { u: { uOdb: { value: rt.texture }, uOdbM: M }, rysuj(renderer, scene, cam, celY, warstwa = 0) {
    kam2.layers.set(warstwa);
    kam2.up.set(0, -1, 0); kam2.position.set(cam.position.x * 0, 2 * y - cam.position.y, cam.position.z); kam2.lookAt(0, 2 * y - celY, 0); kam2.updateMatrixWorld(); kam2.updateProjectionMatrix();
    M.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(kam2.projectionMatrix).multiply(kam2.matrixWorldInverse);
    pl.setFromNormalAndCoplanarPoint(V3(0, 1, 0), V3(0, y + 0.01, 0)).applyMatrix4(kam2.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const P = kam2.projectionMatrix.elements;   // bliska płaszczyzna obcięcia leży na lustrze: to, co pod nim, się nie odbija
    q.set((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cp.multiplyScalar(2 / cp.dot(q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w;
    const st = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, kam2); renderer.setRenderTarget(st);
  } };
}

// ---------------- woda ----------------
const brzegR = (x, z) => { const a = Math.atan2(z - SRZ, x), s = Math.sin(a); return 7.2 + 7.6 * smooth(-0.94, -0.5, s) + 0.3 * Math.sin(a * 5 + 1) + 0.16 * Math.sin(a * 11 + 2); };
function woda(CZAS, odb) {
  const g = new THREE.PlaneGeometry(900, 440, 1, 1).rotateX(-H2).translate(0, 0, -216), m = new THREE.ShaderMaterial({ uniforms: { uT: CZAS, uK: { value: KSIEZYC }, ...odb.u },
    vertexShader: 'uniform mat4 uOdbM; varying vec3 vW; varying vec4 vO; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vO = uOdbM * w; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; uniform vec3 uK; uniform sampler2D uOdb; varying vec3 vW; varying vec4 vO; ${SZUM}
      void main(){ vec3 v = vW - cameraPosition; float d = length(v); v /= d; vec2 p = vW.xz; float bl = 1.0 / (1.0 + d * 0.03);
        float a = nz(p * vec2(0.34, 0.5) + vec2(uT * 0.10, uT * 0.07)), b = nz(p * vec2(0.9, 1.5) - vec2(uT * 0.17, uT * 0.12) + a), c = nz(p * vec2(2.3, 3.9) + vec2(uT * 0.33, -uT * 0.27));
        vec2 n = vec2((a - 0.5) * 0.2 + (b - 0.5) * 0.17 + (c - 0.5) * 0.12, (b - 0.5) * 0.24 + (a - 0.5) * 0.16 + (c - 0.5) * 0.14); vec3 N = normalize(vec3(n.x * bl, 1.0, n.y * bl));
        float f = 0.06 + 0.94 * pow(1.0 - max(dot(-v, N), 0.0), 3.6); vec2 uv = vO.xy / vO.w, w = vec2(n.x * 0.16, n.y * 0.42) * (0.1 + 1.6 / (1.0 + d * 0.1)); float lo = 1.1 + 1.4 * bl;
        vec3 o = textureLod(uOdb, uv + w, lo).rgb * 0.5 + textureLod(uOdb, uv + w * 1.5 + vec2(0.0, 0.012), lo + 0.6).rgb * 0.3 + textureLod(uOdb, uv + w * 0.6 - vec2(0.0, 0.014), lo + 0.6).rgb * 0.2;
        vec3 g = mix(vec3(0.012, 0.075, 0.17), vec3(0.03, 0.22, 0.31), smoothstep(0.25, 0.8, a * 0.6 + b * 0.4)) + vec3(0.02, 0.10, 0.12) * pow(1.0 - abs(b + c - 1.0), 7.0) * bl * 2.0;
        vec3 k = mix(g, o * vec3(0.98, 0.90, 1.0), f);
        vec3 R = reflect(v, N); R.y = abs(R.y); float s = max(dot(normalize(vec3(R.x, R.y * 0.42, R.z)), normalize(vec3(uK.x, uK.y * 0.42, uK.z))), 0.0); k += vec3(1.0, 0.74, 0.66) * (pow(s, 900.0) * 1.3 * smoothstep(0.44, 0.78, c * 0.55 + b * 0.5) + pow(s, 120.0) * 0.16);   // droga księżyca
        float br = length(vec2(p.x, p.y + 0.3)) - 7.2 - 7.6 * smoothstep(-0.94, -0.5, (p.y + 0.3) / length(vec2(p.x, p.y + 0.3))), fa = br + (b - 0.5) * 0.9; k = mix(k, vec3(0.78, 0.66, 0.86), clamp(smoothstep(0.55, 0.1, fa) + smoothstep(0.14, 0.0, abs(fa - 1.2 - 0.3 * sin(uT * 0.7 + a * 5.0))) * 0.45, 0.0, 1.0) * 0.55);
        k = mix(k, ${lin('#d98aa6')}, smoothstep(60.0, 330.0, d) * 0.86) + (h2(gl_FragCoord.xy + 3.0) - 0.5) / 220.0; gl_FragColor = vec4(k, 1.0);
        #include <colorspace_fragment>
      }` }), o = new THREE.Mesh(g, m); o.position.y = MORZE; o.frustumCulled = false; return ozd(o, 'Woda', 1);
}

// ---------------- podest i dyski ----------------
// podest: płyty w kręgach liczone w shaderze (ostre z każdej odległości), mokre plamy, odbicia, świecąca listwa i poświata dysków
function podest(CZAS, DYSK, odb, odC, swiatlo) {
  const b = new THREE.MeshLambertMaterial({ color: '#ffffff' }); b.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uT: CZAS, uDy: DYSK, ...odb.u, uCi: odC.u.uOdb, uCiM: odC.u.uOdbM }); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uOdbM, uCiM; varying vec3 vWp; varying vec4 vOd, vCi;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz; vOd = uOdbM * vec4(vWp, 1.0); vCi = uCiM * vec4(vWp, 1.0);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uT; uniform vec4 uDy[5]; uniform sampler2D uOdb, uCi; varying vec3 vWp; varying vec4 vOd, vCi; float mokro, fugaP; ${SZUM}`)
      .replace('#include <color_fragment>', `{ vec2 p = vWp.xz - vec2(0.0, ${SRZ.toFixed(2)}), q = p + (vec2(nz(p * 2.6), nz(p * 2.6 + 40.0)) - 0.5) * 0.05; float r = length(q), a = atan(q.y, q.x) / 6.28318 + 0.5, n = r < 1.25 ? 1.0 : r < 2.2 ? 9.0 : r < 3.1 ? 15.0 : 22.0, kr = r < 1.25 ? 0.0 : r < 2.2 ? 1.0 : r < 3.1 ? 2.0 : 3.0, s = (a + kr * 0.137) * n, i = floor(s), e = fract(s);
        float dj = min(min(abs(r - 1.25), abs(r - 2.2)), abs(r - 3.1)); if (kr > 0.5) dj = min(dj, min(e, 1.0 - e) / n * 6.28318 * r); float los = h2(vec2(i + 3.0, kr * 7.0 + 1.0)); fugaP = 1.0 - smoothstep(0.005, 0.021, dj);
        float pl = nz(p * 0.9 + 3.0) * 0.6 + nz(p * 2.3 + 8.0) * 0.4, dr = nz(p * 7.0) * 0.6 + nz(p * 17.0) * 0.4; mokro = clamp(smoothstep(0.40, 0.62, nz(p * vec2(0.62, 0.95) + 21.0) * 0.75 + dr * 0.25 + (los - 0.5) * 0.12) + fugaP * 0.5, 0.0, 1.0);
        vec3 k = mix(${lin('#8d83a6')}, ${lin('#aa9cb4')}, pl) * (0.88 + 0.2 * los) * (0.93 + 0.14 * dr); k *= 1.0 + 0.16 * smoothstep(0.07, 0.021, dj) * (1.0 - fugaP); k = mix(k, ${lin('#54496f')}, fugaP * 0.6); k *= mix(1.0, 0.62, mokro); if (vWp.y < ${(PODEST - 0.02).toFixed(3)}) { k = ${lin('#7d7396')}; mokro = 0.0; }
        for (int j = 0; j < 5; j++) { float d = length(vWp.xz - uDy[j].xy); k *= 1.0 - 0.5 * uDy[j].w * smoothstep(0.82, 0.6, d); } diffuseColor.rgb = k; }`)
      .replace('#include <opaque_fragment>', `if (vWp.y > ${(PODEST - 0.02).toFixed(3)}) { vec3 v = normalize(vWp - cameraPosition); vec2 p = vWp.xz; float r = length(p - vec2(0.0, ${SRZ.toFixed(2)})), f = 0.03 + 0.97 * pow(1.0 - max(-v.y, 0.0), 4.2), si = min(0.9, f * mix(0.62, 1.7, mokro)) * (1.0 - fugaP * 0.6);
          vec2 fa = (vec2(nz(p * 5.0), nz(p * 5.0 + 9.0)) - 0.5) * vec2(0.012, 0.03) * mix(1.6, 0.7, mokro), uv = vOd.xy / vOd.w + fa; float lo = mix(4.4, 2.4, mokro), ro = mix(0.03, 0.013, mokro); vec3 o = (textureLod(uOdb, uv + vec2(0.0, ro), lo).rgb + textureLod(uOdb, uv, lo).rgb + textureLod(uOdb, uv - vec2(0.0, ro), lo).rgb) * 0.3333;
          vec4 ci = textureLod(uCi, vCi.xy / vCi.w + fa * 0.8, mix(3.0, 1.5, mokro)); o = o * (1.0 - ci.a) + ci.rgb; si = max(si, ci.a * mix(0.16, 0.34, mokro) * (1.0 - fugaP * 0.6));
          outgoingLight = outgoingLight * (1.0 - si * 0.8) + o * si;
          float li = smoothstep(0.03, 0.012, abs(r - 3.46)), fala = 0.7 + 0.3 * sin(atan(p.x, -p.y - 0.3) * 3.0 - uT * 0.9); outgoingLight = mix(outgoingLight, vec3(0.28, 0.95, 1.0) * fala, li * 0.85); outgoingLight += vec3(0.05, 0.34, 0.42) * exp(-abs(r - 3.46) * 9.0) * fala * 0.42;
          for (int j = 0; j < 5; j++) { float d = max(length(p - uDy[j].xy) - 0.6, 0.0); outgoingLight += vec3(0.08, 0.62, 0.72) * uDy[j].z * (exp(-d * 3.4) * 0.5 + exp(-d * 1.1) * 0.12) * step(0.001, d); } }
        #include <opaque_fragment>`);
  }; b.customProgramCacheKey = () => 'przystan-podest';
  const P = [[0, 0], [RP - 0.09, 0], [RP - 0.03, -0.018], [RP, -0.07], [RP, -0.3]], g = new THREE.LatheGeometry(P.reverse().map(([r, y]) => new THREE.Vector2(r, y)), 96), m = new THREE.Mesh(g, oswietl(b, swiatlo, { mrok: 0.25, silaPasa: 0, silaBoku: 0, silaRantu: 0 })); m.position.set(0, PODEST, SRZ); m.receiveShadow = true; return ozd(m, 'Podest');
}
// dysk: metalowa obręcz i szklany wierzch, który rozjaśnia się, gdy ktoś na nim stoi
function dyski(CZAS, DYSK) {
  const G = new THREE.Group(), obr = new THREE.LatheGeometry([[0.575, -0.012], [0.58, 0.002], [0.592, 0.006], [0.608, 0.003], [0.622, -0.012], [0.63, -0.06]].reverse().map(([r, y]) => new THREE.Vector2(r, y)), 72), szk = new THREE.CircleGeometry(0.58, 64).rotateX(-H2).translate(0, -0.002, 0), L = [];
  const mo = new THREE.MeshStandardMaterial({ color: '#8f96b8', roughness: 0.34, metalness: 0.15 }); mo.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNw, vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz; vNw = mat3(modelMatrix) * objectNormal;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vNw, vWp;').replace('#include <opaque_fragment>', 'vec3 rf = reflect(normalize(vWp - cameraPosition), normalize(vNw)); outgoingLight += mix(vec3(0.95, 0.5, 0.52), vec3(0.16, 0.14, 0.42), smoothstep(0.0, 0.45, abs(rf.y))) * 0.42 + vec3(1.0, 0.85, 0.85) * pow(max(dot(rf, normalize(vec3(-0.2, 0.3, -1.0))), 0.0), 24.0) * 0.6;\n#include <opaque_fragment>'); }; mo.customProgramCacheKey = () => 'przystan-obrecz';
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(), u = { uT: CZAS, uM: { value: 0 }, uF: { value: i * 1.7 } }, s = new THREE.Mesh(szk, new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU = position.xz / 0.58; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uT, uM, uF; varying vec2 vU; varying vec3 vW; ${SZUM}
        void main(){ float r = length(vU), f = pow(1.0 - max(normalize(cameraPosition - vW).y, 0.0), 3.0), w = nz(vU * 2.6 + vec2(uT * 0.22, uF)) * 0.6 + nz(vU * 5.0 - vec2(uF, uT * 0.3)) * 0.4;
          vec3 c = mix(vec3(0.020, 0.030, 0.085), vec3(0.62, 0.36, 0.52), f * 0.62) + vec3(0.05, 0.28, 0.36) * smoothstep(0.86, 1.0, r) * 0.7;
          vec3 a = mix(vec3(0.34, 0.98, 1.0), vec3(0.04, 0.60, 0.74), smoothstep(0.0, 0.92, r)) * (0.84 + 0.26 * w); a = mix(a, vec3(0.62, 1.0, 1.0), smoothstep(0.88, 0.97, r) * 0.8); a += vec3(0.3, 0.36, 0.34) * exp(-r * r * 5.0) * 0.5;
          gl_FragColor = vec4(mix(c, a, uM * (0.95 + 0.05 * sin(uT * 1.9 + uF))), 1.0);
          #include <colorspace_fragment>
        }` })), o = new THREE.Mesh(obr, mo); ozd(s, 'Dysk'); ozd(o, 'Obrecz'); g.add(s, o); g.visible = false; G.add(g); L.push({ g, u, moc: 0 });
  }
  L[0].g.visible = true; return { G, ustaw(i, x, z, moc, widac, dt) { const d = L[i]; d.g.visible = widac; d.moc += (moc - d.moc) * Math.min(1, dt * 6); d.u.uM.value = d.moc; d.g.position.set(x, 0, z); DYSK.value[i].set(x, z, widac ? d.moc : 0, widac ? 1 : 0); } };
}

// ---------------- ląd: łagodna zatoczka, piasek, trawa ----------------
const wysZ = (x, z) => { const r = Math.hypot(x, z - SRZ), R = brzegR(x, z), a = Math.abs(x); return ZIEMIA + smooth(4.4, 9.5, a) * (0.34 + 0.5 * szum(x * 0.34 + 4, z * 0.34)) * smooth(4, -2, z) - smooth(R - 1.3, R + 0.4, r) * 0.95; };
const kZ = (h) => new THREE.Color(h), Z1 = kZ('#c9a06c'), Z2 = kZ('#dcb884'), Z3 = kZ('#9c7a62'), Z4 = kZ('#5e8f84'), Z5 = kZ('#3f6f74');
function kolorZ(x, z, c) { const a = szum(x * 0.4 + 12, z * 0.4 + 5), b = szum(x * 1.3 + 3, z * 1.3 + 19), r = Math.hypot(x, z - SRZ), R = brzegR(x, z); c.copy(Z1).lerp(Z2, smooth(0.35, 0.8, a)).lerp(Z3, smooth(0.5, 0.9, b) * 0.5).lerp(Z4, smooth(0.42, 0.68, szum(x * 0.5 + 40, z * 0.5 + 9)) * 0.75).lerp(Z5, smooth(R - 1.0, R - 0.1, r) * 0.8); return c.multiplyScalar(0.72 + 0.28 * smooth(RP, RP + 0.55, r)); }
function lad(mat) {
  const n = 80, Rs = [3.7, 3.95, 4.3, 4.8, 5.4, 6.1, 6.9, 7.8, 8.8, 10, 11.6, 13.4, 15.6], V = [], c = new THREE.Color(), P = [], C = [], N = []; for (let j = 0; j < Rs.length; j++) for (let i = 0; i <= n; i++) { const a = (i / n) * PI * 2, x = Math.cos(a) * Rs[j], z = SRZ + Math.sin(a) * Rs[j], h = 0.1; kolorZ(x, z, c); V.push({ p: [x, wysZ(x, z), z], c: [c.r, c.g, c.b], n: V3(wysZ(x - h, z) - wysZ(x + h, z), 2 * h, wysZ(x, z - h) - wysZ(x, z + h)).normalize().toArray() }); }
  for (let j = 0; j + 1 < Rs.length; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, d = a + n + 1, e = d + 1; if (Rs[j] > brzegR(V[a].p[0], V[a].p[2]) + 1) continue; for (const k of [a, b, e, a, e, d]) { P.push(...V[k].p); C.push(...V[k].c); N.push(...V[k].n); } }
  // źdźbła trawy: u nasady barwa ziemi, na czubku jaśniej; normalne w górę, więc światło układa się miękko
  const r = rng(77), t = new THREE.Color(), cz = kZ('#d9c58a'), tu = kZ('#7fc0ae'); for (let i = 0; i < 2600; i++) { const x = (r() * 2 - 1) * 12, z = 3.5 - r() * 13.5, q = Math.hypot(x, z - SRZ), R = brzegR(x, z); if (q < RP + 0.12 || q > R - 0.55 || (q > RP + 0.35 && szum(x * 0.6 + 7, z * 0.6 + 3) < 0.36 + r() * 0.2)) continue; kolorZ(x, z, c); t.copy(c).lerp(szum(x * 0.5 + 50, z * 0.5) > 0.5 ? tu : cz, 0.6); const y = wysZ(x, z), h0 = 0.12 + 0.2 * szum(x * 0.7 + 11, z * 0.7);
    for (let k = 0; k < 4; k++) { const a = r() * 6.28, d = r() * 0.16, bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d, o = r() * 6.28, w = 0.022 + r() * 0.02, h = h0 * (0.6 + r() * 0.8), l = h * (0.2 + r() * 0.5); for (const [u, v] of [[-1, 0], [1, 0], [0, 1]]) { P.push(bx + Math.cos(o) * w * u + Math.cos(a) * l * v, y + h * v - (v ? 0 : 0.02), bz + Math.sin(o) * w * u + Math.sin(a) * l * v); const e = v ? t : c; C.push(e.r, e.g, e.b); N.push(Math.cos(a) * 0.25 * v, 0.97, Math.sin(a) * 0.25 * v); } } }
  const m = P.length / 3, uv = new Float32Array(m * 2), g = new THREE.BufferGeometry(); for (let i = 0; i < m; i++) { uv[i * 2] = P[i * 3] / 2.6; uv[i * 2 + 1] = P[i * 3 + 2] / 2.6; } for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', uv, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); g.setAttribute('typ', new THREE.BufferAttribute(new Float32Array(m).fill(3), 1));
  const o = new THREE.Mesh(g, mat); o.receiveShadow = true; o.frustumCulled = false; return ozd(o, 'Lad');
}

// ---------------- bliski plan ----------------
function lewa(S, r) {                                                         // skały z mchem, duże drzewo i latarnie: ciemna rama po lewej
  const k = 'D', y = (x, z) => wysZ(x, z) - 0.05; for (const [x, z, w, h, d, i] of [[-5.6, -4.3, 2.2, 1.35, 1.7, 0], [-7.2, -4.9, 2.4, 2.3, 2.0, 1], [-4.75, -5.35, 1.2, 0.75, 1.0, 2], [-8.9, -4.0, 2.4, 1.6, 2.2, 3], [-6.4, -2.6, 1.3, 0.6, 1.1, 4]]) { skala(S, k, x - w / 2, z - d / 2, x + w / 2, z + d / 2, y(x, z), y(x, z) + h, KAMIEN[i], r, { scina: 0.5, gora: 0.3, n: 5, b: 0.09, nalot: 0.6 }); tkan(() => S.add(k, glaz(w * 0.8, 0.22, d * 0.78, r, { scina: 0.35, gora: 0.12, n: 2, b: 0.09, spod: false }), pick(r, MECH), M4(x, y(x, z) + h - 0.08, z))); }
  kostkowiec(S, k, -5.05, y(-5, -3.4), -3.35, 5.0, rng(DRZEWO), { gr: 0.17, n: 17, male: 1.18, lekko: false }); krazkowiec(S, k, -6.5, y(-6.5, -6.2), -6.3, 5.2, r, { gr: 0.11, kolko: 0.5 }); kostkowiec(S, k, -8.6, y(-8.6, -6.6), -6.6, 5.6, r, { gr: 0.15, n: 10, male: 1.5, lekko: false }); krazkowiec(S, k, -4.35, y(-4.3, -6.5), -6.6, 3.0, r, { kolko: 0.34 });
  slup(S, -3.55, -5.1, 2.35, 0.35, r, { y: y(-3.5, -5.1), i: 1.05, zas: 1.4 }); latarnia(S, -4.62, y(-4.6, -4.2) + 0.2, -3.95, { i: 0.6, zas: 1.0 });
  skrzynia(S, k, -4.35, y(-4.3, -4.6), -4.75, 0.8, 0.62, 0.7, r, 0.35); beczka(S, k, -5.05, y(-5, -4.2) + 0.02, -2.75, 0.3, 0.8, r); worki(S, k, -4.35, y(-4.3, -3.2), -3.1, r, 2, 0.7); zwoj(S, sciana('z+', -4.35, -4.3), 0, y(-4.3, -4.4) + 0.38, 0.15);
  for (const [x, z, n, q] of [[-4.3, -3.75, 4, 0.2], [-5.7, -3.2, 5, 0.3], [-3.9, -5.7, 3, 0.18], [-7.4, -3.2, 5, 0.34], [-5.3, -5.6, 4, 0.26]]) krzew(S, x, y(x, z), z, r, { n, r: q, kwiat: n > 4 ? '#ff8fb0' : null }); for (const [x, z, l] of [[-4.05, -2.6, 0.4], [-3.05, -5.9, 0.34], [-6.3, -1.7, 0.5]]) agawy(S, k, x, z, l, r, y(x, z)); zebro(S, k, -5.9, y(-5.9, -5.6), -5.5, 1.5, 0.3, r);
}
function prawa(S, r) {                                                        // odłamany filar ruiny z chorągwią, pnączem i kryształami: rama po prawej
  const k = 'D', y = (x, z) => wysZ(x, z) - 0.05, x0 = 5.0, z0 = -3.9, y0 = y(x0, z0); let h = y0; for (const [w, hh, a, dx, c] of [[1.62, 0.42, 0.06, 0, 3], [1.36, 1.2, 0.02, 0.02, 0], [1.28, 1.05, -0.05, -0.03, 1], [1.34, 1.1, 0.04, 0.04, 2], [1.2, 0.8, -0.09, 0.02, 0]]) { if (hh > 1) kostkaT(S, k, w, hh, w, M4(x0 + dx, h, z0, 0, a), r, { kol: RUINA[c], b: 0.09, wzor: c % 3, boki: [0, 3] }); else warstwy(kam(() => S.add(k, kostka(w, hh, w, 0.09), RUINA[c], M4(x0 + dx, h + hh / 2, z0, 0, a))), 0.3); h += hh - 0.01; }
  warstwy(kam(() => S.add(k, kostka(3.2, 0.62, 1.3, 0.09), RUINA[2], M4(x0 + 1.15, h + 0.24, z0, 0, 0.03, 0.1))), 0.35); wyciety(S, k, 1.9, 3, M4(x0 + 1.4, h + 0.5, z0 - 0.1, 0.1, 0.4, 0.16), r, { wyc: 3, b: 0.05 }); nawis(S, k, [[x0 - 0.5, z0 + 0.68], [x0 + 2.8, z0 + 0.7]].reverse(), h + 0.55, r, { gr: 0.26, wys: 0.05 });
  choragiew(S, k, M4(x0 - 0.08, h - 0.86, z0 + 0.78), 0.82, 1.75, '#1f8f8e', '#f7e3b0', r); pnacze(S, sciana('z+', z0 + 0.7, x0), 0.0, 0.72, h - 0.02, 2.0, r, { bok: 1, lisc: 0.15 }); pnacze(S, sciana('x-', x0 - 0.68, z0), -0.6, 0.5, h - 0.6, 1.5, r, { bok: 1, lisc: 0.13 });
  S.box(k, 0.62, 0.07, 0.07, ZELAZO, M4(x0 - 0.84, y0 + 2.5, z0 + 0.3)); latarnia(S, x0 - 0.98, y0 + 2.02, z0 + 0.3, { i: 0.95, haczyk: 0.12, zas: 1.4 });
  skala(S, k, 5.3, -5.2, 7.6, -3.3, y(6.4, -4.2), y(6.4, -4.2) + 1.1, KAMIEN[1], r, { scina: 0.5, gora: 0.3, n: 5, b: 0.09 }); skala(S, k, 6.9, -7.4, 9.6, -5.2, y(8, -6), y(8, -6) + 2.0, KAMIEN[3], r, { scina: 0.6, gora: 0.35, n: 5, b: 0.09 }); kostkowiec(S, k, 7.4, y(7.4, -5), -4.9, 5.6, r, { gr: 0.15, n: 10, male: 1.5, lekko: false }); krazkowiec(S, k, 5.9, y(5.9, -6.4), -6.5, 4.6, r, { gr: 0.1, kolko: 0.46 }); krazkowiec(S, k, 9.2, y(9, -4.6), -4.4, 5.0, r, { gr: 0.1, kolko: 0.46 });
  krysztaly(S, 3.75, y(3.7, -4.6), -4.75, 0.52, r, { sila: 1.0 }); krysztaly(S, 5.5, y(5.5, -2.7), -2.8, 0.4, r, { sila: 0.8 }); dzban(S, k, 3.6, y(3.6, -3.6), -3.55, 0.5, r); beczka(S, k, 5.75, y(5.7, -3), -3.05, 0.32, 0.85, r); for (const [x, z, n, q] of [[4.2, -5.4, 4, 0.24], [5.1, -2.9, 4, 0.24], [6.4, -2.8, 5, 0.32], [3.5, -5.6, 3, 0.18]]) krzew(S, x, y(x, z), z, r, { n, r: q, kwiat: n > 4 ? '#ff8fb0' : null }); agawy(S, k, 3.35, -4.1, 0.36, r, y(3.3, -4.1)); agawy(S, k, 4.5, -2.6, 0.42, r, y(4.5, -2.6));
}
const DRZEWO = 12;
const POM = { a: [-1.75, -6.5], b: [-5.6, -20.5], w: 1.5, y: -0.02 };
function pomost(S, r) {                                                       // drewniany pomost prowadzący wzrok w stronę księżyca
  const { a, b, w, y } = POM, l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, fi = Math.atan2(ux, uz), p = (t, u) => [a[0] + ux * t - uz * u, a[1] + uz * t + ux * u], n = Math.round(l / 0.3);
  drew(() => { for (let i = 0; i < n; i++) { const [x, z] = p((i + 0.5) * 0.3, 0); S.add('D', kostka(w * (0.97 + r() * 0.06), 0.07, 0.27, 0.018), shade(pick(r, DREW), 0.86 + r() * 0.2), M4(x, y - 0.035 + (r() - 0.5) * 0.012, z, 0, fi + (r() - 0.5) * 0.02)); } for (const e of [-1, 1]) bal(S, 'D', V3(...[p(0, e * w * 0.38)].flatMap(([x, z]) => [x, y - 0.14, z])), V3(...[p(l, e * w * 0.38)].flatMap(([x, z]) => [x, y - 0.14, z])), 0.14, DREW[3]); });
  const L = []; for (let t = 0.4, i = 0; t < l; t += 2.25, i++) for (const e of [-1, 1]) { const [x, z] = p(t, e * w * 0.52), h = 0.72 + r() * 0.16; bal(S, 'D', V3(x, MORZE - 0.6, z), V3(x + (r() - 0.5) * 0.05, y + h, z), 0.15, pick(r, DREW)); S.add('R', new THREE.TorusGeometry(0.1, 0.025, 3, 7), LINA, M4(x, y + h - 0.16, z, H2)); L.push([e, i, x, y + h - 0.16, z]); }
  for (const [e, i, x, yy, z] of L) { const q = L.find((o) => o[0] === e && o[1] === i + 1); if (q) S.add('R', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(x, yy, z), V3((x + q[2]) / 2, (yy + q[3]) / 2 - 0.22, (z + q[4]) / 2), V3(q[2], q[3], q[4])]), 5, 0.022, 3), LINA, M4(0, 0, 0)); }
  for (const [t, e] of [[4.6, -1], [9.4, 1], [l - 0.3, -1]]) { const [x, z] = p(t, e * w * 0.55); slup(S, x, z, 2.1, fi + (e > 0 ? PI : 0), r, { y, i: t < 6 ? 1.3 : 0, zas: 1.3 }); } { const [x, z] = p(l - 0.7, 0.3); skrzynia(S, 'D', x, y, z, 0.6, 0.48, 0.5, r, fi); const [q, s] = p(l - 1.5, 0.42); beczka(S, 'D', q, y, s, 0.24, 0.62, r); }
  for (const [x, z, q] of [[-1.3, -5.1, 0.5], [-1.7, -5.85, 0.44], [-0.5, -4.75, 0.36], [0.9, -5.0, 0.42], [2.0, -5.3, 0.38]]) plytaP(S, x, z, q, r, pick(r, KAMIEN), 0.05, wysZ(x, z) - 0.01); kamyki(S, 1.4, -6.0, 6, r, 0.9, KAMIEN, wysZ(1.4, -6)); kamyki(S, -3.0, -6.6, 5, r, 0.6, KAMIEN, wysZ(-3, -6.6)); for (const [x, z, s] of [[2.9, -6.9, 0.5], [3.9, -7.6, 0.75], [-3.4, -7.4, 0.55]]) warstwy(kam(() => S.add('D', glaz(s * 2, s * 1.1, s * 1.6, r, { scina: s * 0.5, gora: s * 0.35, n: 4, b: 0.07 }), pick(r, KAMIEN), M4(x, MORZE - 0.1, z, 0, r() * 6))), 0.5);
  for (const [x, z, n] of [[0.6, -6.2, 9], [1.9, -6.4, 11], [-0.7, -6.35, 8], [2.7, -5.9, 11], [-2.6, -5.9, 10], [3.1, -4.9, 9]]) kepa(S, x, z, r, n, wysZ(x, z), pick(r, ['#6fae9f', '#8fc2a8', '#d5c184']));
  girlanda(S, V3(-4.9, 3.5, -3.6), V3(-2.45, 2.55, -7.4), 0.42, 9, { kol: ['#58d8c8', '#ff9d6a', '#ff7fa8'] }); bal(S, 'D', V3(-2.45, wysZ(-2.45, -7.2) - 0.4, -7.4), V3(-2.45, 2.65, -7.4), 0.12, DREW[1]);
}

// ---------------- dalszy plan ----------------
function osada(S, r) {                                                        // chatki na palach ze świecącymi oknami
  const hy = MORZE + 0.75; for (const [x, z, w, d, h, ry] of [[-14.2, -33, 3.4, 4.0, 2.3, 0.5], [-10.2, -38, 3.2, 3.6, 2.2, 0.15], [-17.8, -39, 3.8, 4.2, 2.6, 0.8], [-7.0, -44, 3.4, 3.8, 2.3, -0.1], [-23.5, -44, 4.0, 4.4, 2.6, 0.6]]) {
    drew(() => { S.add('F', kostka(w + 2.0, 0.22, d + 2.0, 0.05), DREW[1], M4(x, hy - 0.11, z, 0, ry)); for (const a of [-1, 0, 1]) for (const b of [-1, 1]) { const p = V3(a * (w / 2 + 0.7), 0, b * (d / 2 + 0.7)).applyMatrix4(M4(x, 0, z, 0, ry)); S.rod('F', V3(p.x, MORZE - 0.8, p.z), V3(p.x, hy + (b > 0 ? 0.6 : 0), p.z), 0.12, DREW[3], 6); } for (const yy of [0.32, 0.56]) { const m = M4(x, hy + yy, z, 0, ry).multiply(M4(0, 0, d / 2 + 0.7)); S.add('F', new THREE.BoxGeometry(w + 1.5, 0.06, 0.06), DREW[2], m); } });
    chatka(S, x, hy, z, w, d, h, r, { ry: ry - H2, k: 'F', prosta: true });
  }
  for (const [a, b] of [[[-14.2, -33], [-10.2, -38]], [[-14.2, -33], [-17.8, -39]], [[-10.2, -38], [-7, -44]], [[-17.8, -39], [-23.5, -44]]]) { bal(S, 'F', V3(a[0], hy - 0.1, a[1]), V3(b[0], hy - 0.1, b[1]), 0.12, DREW[0], 1.1); girlanda(S, V3(a[0], hy + 2.7, a[1] + 1.6), V3(b[0], hy + 2.7, b[1] + 1.6), 0.6, 7); }
  for (const [x, z, h] of [[-12.4, -36, 5], [-20.6, -42, 5.4]]) krazkowiec(S, 'F', x, hy - 0.4, z, h, r); lodz(S, 'F', M4(-11.6, MORZE - 0.1, -31.5, 0, 1.2), 3.2, 1.2, 0.6, r);
}
function wyspy(S, r) {                                                        // skaliste wyspy i dalekie grzbiety we mgle, latarnia morska
  const sk = (x, z, s, h, mchu) => { warstwy(kam(() => S.add('F', glaz(s * 2, h + 1, s * 1.8, r, { scina: s * 0.6, gora: s * 0.35, n: 3, b: 0, spod: false }), pick(r, KAMIEN), M4(x, MORZE - 1, z, 0, r() * 6))), 0.15); if (mchu) tkan(() => S.add('F', glaz(s * 1.55, 0.6 + s * 0.05, s * 1.35, r, { scina: s * 0.4, gora: 0.25, n: 1, b: 0, spod: false }), pick(r, MECH), M4(x, MORZE + h - 0.3, z))); };
  for (const [x, z, s, h] of [[-26, -52, 3.4, 4.6], [-30, -50, 2.6, 2.8], [-15, -53, 3.0, 3.6], [-19.5, -55, 3.6, 5.2], [-10, -56, 2.4, 2.4], [30, -44, 3.0, 3.4], [33, -42, 2.2, 2.0], [11.5, -40, 1.0, 0.9], [9.6, -41.6, 1.4, 1.3], [27.5, -60, 2.4, 2.2], [4.6, -30, 0.7, 0.5], [6.0, -31, 1.1, 0.9]]) sk(x, z, s, h, s > 1.4);
  for (const [x, z, h] of [[-26, -52, 5.4], [-19, -55, 5.6], [-15.6, -53, 4.6], [31, -44, 5]]) kostkowiec(S, 'F', x, MORZE + (h > 5.3 ? 4.5 : 3.3), z, h * 0.9, r, { n: 7, male: 1.7, gr: 0.14 });
  // latarnia morska na dalekiej skale
  { const wx = 11.6, wz = -92, y0 = MORZE + 2.4; for (let i = 0; i < 6; i++) sk(wx + Math.cos(i) * 3.2, wz + Math.sin(i) * 2.6, 2.4 + r(), 1.4 + r() * 1.6, i % 2 === 0); for (let i = 0; i < 5; i++) farba(() => S.add('F', new THREE.CylinderGeometry(1.35 - (i + 1) * 0.11, 1.35 - i * 0.11, 1.9, 14, 1), i % 2 ? '#c9563f' : KREM, M4(wx, y0 + 1.9 * (i + 0.5), wz))); const yt = y0 + 9.5; S.add('F', new THREE.CylinderGeometry(1.2, 1.05, 0.24, 14), ZELAZO, M4(wx, yt + 0.1, wz)); S.glow(new THREE.CylinderGeometry(0.56, 0.56, 1.1, 10), '#ffe7a8', M4(wx, yt + 0.75, wz)); farba(() => S.add('F', new THREE.ConeGeometry(1.0, 0.9, 14), '#ba4a38', M4(wx, yt + 1.75, wz))); S.lampa(wx, yt + 0.75, wz, 0, { h: 8, m: 0.8, mig: 0.02, kol: '#ffc36a' }); }
  for (const [x, z, s, h] of [[-120, -190, 40, 15], [-70, -230, 44, 21], [-24, -260, 34, 13], [26, -250, 40, 17], [84, -220, 46, 24], [140, -180, 40, 17], [-170, -150, 40, 18], [190, -150, 44, 20]]) for (let i = 0; i < 5; i++) { const a = r() * 6.28, d = s * (i ? 0.62 : 0), q = s * (i ? 0.3 + r() * 0.3 : 0.6), hh = h * (i ? 0.35 + r() * 0.45 : 1); warstwy(kam(() => S.add('F', glaz(q * 2, hh + 2, q * 1.8, r, { scina: q * 0.7, gora: q * 0.5, n: 4, b: 0, spod: false }), KAMIEN[i % 4], M4(x + Math.cos(a) * d, MORZE - 2, z + Math.sin(a) * d, 0, a))), 0); }
}
const LEW = V3(17.0, 7.6, -54);
function lewitujaca(S, r) {                                                   // wyspa w powietrzu: wierzch w y = 0, pod spodem skalny lej i kryształy
  const sk = (w, h, d, x, y, z, c, a = r() * 6) => warstwy(kam(() => S.add('F', glaz(w, h, d, r, { scina: w * 0.2, gora: w * 0.16, dol: 0.1, n: 5, b: 0.12, spod: true }), KAMIEN[c], M4(x, y, z, PI, a))), 0);
  sk(12.2, 1.5, 8.6, 0, -0.3, 0, 0, 0.1); sk(9.4, 1.7, 7.0, -0.6, -1.4, 0.2, 1, 0.5); sk(6.4, 1.7, 5.2, 0.4, -2.7, 0.1, 3, 0.2); sk(3.6, 1.7, 3.2, 0.0, -4.0, 0.2, 1, 0.8); for (const [w, h, x, y, z, c] of [[3.2, 1.8, -4.4, -1.2, 1.8, 3], [2.8, 2.0, 4.4, -1.2, 1.4, 1], [2.2, 1.7, 2.6, -2.5, 2.0, 0], [2.2, 1.8, -2.7, -2.6, 1.6, 4], [2.0, 1.4, 5.6, -0.9, -0.6, 0]]) sk(w, h, w * 0.9, x, y, z, c);
  tkan(() => { S.add('F', glaz(12.0, 0.7, 8.2, r, { scina: 2.4, gora: 0.4, n: 3, b: 0.2, spod: true }), MECH[0], M4(0, -0.5, 0, 0, 0.1)); for (const [x, z, w] of [[-3.6, 2.2, 3.6], [3.4, 2.4, 3.2], [0.2, 2.9, 3.2], [5.0, 0.4, 2.6]]) S.add('F', glaz(w, 0.8, w * 0.7, r, { scina: 0.8, gora: 0.4, n: 2, b: 0.18, spod: true }), pick(r, MECH), M4(x, -0.45, z)); });
  wyciety(S, 'F', 3.7, 4, M4(-1.9, 0.0, -0.6, 0.08, 0.45, -0.12), r, { wyc: 6, b: 0.08, mchu: 0.3 }); wyciety(S, 'F', 2.5, 3, M4(1.6, 0.05, -0.2, -0.05, -0.3, 0.1), r, { wyc: 4, b: 0.07, mchu: 0.3 }); wyciety(S, 'F', 1.7, 3, M4(-1.5, 3.72, -0.4, 0.1, 0.9, 0.08), r, { wyc: 2, b: 0.06 }); for (const [x, z, s] of [[-4.2, 1.9, 0.9], [0.1, 2.2, 0.75], [3.9, 1.6, 0.95]]) kostkaT(S, 'F', s, s, s, M4(x, 0.05, z, 0, r()), r, { ramka: false, b: 0.08 });
  kostkowiec(S, 'F', 4.4, 0.1, 0.2, 3.0, r, { n: 8, male: 1.35, gr: 0.12 }); kostkowiec(S, 'F', -4.9, 0.1, 0.5, 2.7, r, { n: 7, male: 1.25, gr: 0.11 }); krazkowiec(S, 'F', 2.7, 0.1, 2.2, 2.3, r); krazkowiec(S, 'F', -2.9, 0.1, 2.6, 1.9, r); kostkowiec(S, 'F', 1.7, 2.5, -0.2, 1.7, r, { n: 6, male: 1.0 });
  for (const [x, y, z, s] of [[0.0, -6.3, 0.3, 1.7], [-2.6, -4.6, 1.9, 1.1], [2.6, -4.4, 2.2, 1.0]]) for (let i = 0; i < 5; i++) { const a = i * 1.3 + x, l = i ? 0.35 : 0.05, h = s * (i ? 0.7 : 1.2) * (0.8 + r() * 0.4), m = M4(x + Math.cos(a) * s * 0.16 * (i ? 1 : 0), y + s * 0.6, z + Math.sin(a) * s * 0.16, PI - Math.sin(a) * l, 0, Math.cos(a) * l); S.glow(new THREE.CylinderGeometry(h * 0.16, h * 0.13, h * 0.75, 6), ['#7ff3f0', '#4fd3e8', '#b0fbff'][i % 3], m.clone().multiply(M4(0, h * 0.37, 0))); S.glow(new THREE.ConeGeometry(h * 0.16, h * 0.32, 6), '#dffcff', m.clone().multiply(M4(0, h * 0.9, 0))); }
  for (const [x, y, z, h, m] of [[0, -5.9, 1.8, 6.5, 0.6], [-2.6, -4.6, 2.6, 4, 0.5], [2.6, -4.4, 2.8, 4, 0.5], [0, -3.0, 4.2, 10, 0.2]]) S.lampa(x, y, z, 0, { h, m, mig: 0.05, kol: '#3fd6e6' }); latarnia(S, 0.9, 0.45, 2.7, { i: 0, m: 1.0 });
}
// płachta wodospadu z krawędzi wyspy do morza i mgiełka u dołu
function wodospad(x, z, y0, y1, w, CZAS) {
  const g = new THREE.PlaneGeometry(1, 1, 4, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, t = 0.5 - p.getY(i); p.setXYZ(i, x + u * w * (0.5 + 0.12 * t), y0 + (y1 - y0) * t ** 1.2, z + 0.75 * Math.sqrt(t) + (1 - u * u) * 0.1); }
  return ozd(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: CZAS }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform float uT; varying vec2 vU; ${SZUM}
    void main(){ float t = 1.0 - vU.y, v = pow(t, 0.7) * 9.0, a = nz(vec2(vU.x * 7.0, v * 0.9 - uT * 2.6)), b = nz(vec2(vU.x * 16.0 + 4.0, v * 1.6 - uT * 3.6)), e = smoothstep(0.0, 0.16, vU.x + (a - 0.5) * 0.14) * smoothstep(1.0, 0.84, vU.x + (b - 0.5) * 0.14), s = smoothstep(0.32, 0.78, a * 0.6 + b * 0.5);
      vec3 c = mix(vec3(0.20, 0.42, 0.66), vec3(0.92, 0.90, 1.0), clamp(s * 0.85 + smoothstep(0.75, 1.0, t) * 0.6, 0.0, 1.0)); gl_FragColor = vec4(c, e * (0.5 + s * 0.4) * smoothstep(0.0, 0.03, t) * (1.0 - smoothstep(0.8, 1.0, t) * 0.7));
      #include <colorspace_fragment>
    }` })), 'Wodospad', 3);
}
// ławice mgły nad wodą i przy brzegu; wolno płyną w bok
function mgla(CZAS) {
  const L = []; const r = rng(404), d = (x, y, z, w, h, a, k) => L.push([x, y, z, r() * 40, w, h, a, k]); for (let i = 0; i < 9; i++) d(-30 + i * 8 + r() * 5, MORZE + 0.9, -34 - r() * 26, 22 + r() * 14, 2.6 + r() * 1.6, 0.34, 0); for (let i = 0; i < 7; i++) d(-60 + i * 20, MORZE + 2.4, -80 - r() * 50, 60, 6 + r() * 3, 0.36, 0); for (let i = 0; i < 5; i++) d(-12 + i * 6, MORZE + 0.45, -13 - r() * 9, 11, 1.3, 0.2, 0); for (let i = 0; i < 6; i++) d(LEW.x + 1.5 + (r() - 0.5) * 4, MORZE + 0.8 + r() * 0.8, LEW.z + 5.9, 6 + r() * 3, 2.4 + r() * 1.4, 0.4, 1); d(-6.4, 0.25, -7.2, 7, 1.0, 0.16, 0); d(5.8, 0.25, -7.4, 7, 1.0, 0.16, 0);
  L.sort((a, b) => a[2] - b[2]); const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), A = new Float32Array(L.length * 4), B = new Float32Array(L.length * 4); L.forEach((l, i) => { A.set(l.slice(0, 4), i * 4); B.set(l.slice(4), i * 4); }); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('gdzie', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('par', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = L.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: CZAS }, transparent: true, depthWrite: false, vertexShader: 'uniform float uT; attribute vec4 gdzie, par; varying vec2 vU; varying vec4 vI; void main(){ vec3 c = gdzie.xyz; c.x += sin(uT * 0.05 + gdzie.w) * par.x * 0.12; vec4 p = viewMatrix * vec4(c, 1.0); p.xy += position.xy * par.xy; vU = position.xy * 2.0; vI = vec4(gdzie.w, par.z, par.w, par.x / par.y); gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform float uT; varying vec2 vU; varying vec4 vI; ${SZUM} void main(){ float e = max(0.0, 1.0 - dot(vU, vU)); if (e <= 0.0) discard; float n = nz(vec2(vU.x * vI.w * 0.5 + vI.x + uT * 0.05, vU.y * 1.3 + vI.x)) * 0.65 + nz(vec2(vU.x * vI.w * 1.2 - uT * 0.07, vU.y * 2.6 + vI.x * 2.0)) * 0.35; gl_FragColor = vec4(mix(vec3(0.82, 0.46, 0.60), vec3(0.62, 0.66, 0.95), vI.z), e * e * smoothstep(0.15, 0.85, n + e * 0.2) * vI.y);
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; return ozd(m, 'Mgla', 4);
}
// świetliki: ciepłe nad brzegiem, turkusowe nad podestem; ruch liczy karta
function swietliki(CZAS) {
  const r = rng(99), n = 90, P = [], D = []; for (let i = 0; i < n; i++) { const t = i % 3 === 0; P.push(t ? (r() - 0.5) * 7 : (r() - 0.5) * 18, t ? r() * 2.6 : 0.1 + r() * 3.4, t ? -4 + r() * 5 : -11 + r() * 10); D.push(r() * 6.28, t ? 1 : 0, 0.6 + r() * 0.8); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('par', new THREE.Float32BufferAttribute(D, 3)); const u = { uT: CZAS, uH: { value: 900 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform float uT, uH; attribute vec3 par; varying vec4 vK; void main(){ vec3 p = position; float f = par.x; p += vec3(sin(uT * 0.31 * par.z + f) * 0.55, sin(uT * 0.5 * par.z + f * 2.0) * 0.22, cos(uT * 0.27 * par.z + f * 3.0) * 0.4); if (par.y > 0.5) p.y = mod(p.y + uT * 0.1 * par.z, 2.6); vec4 v = modelViewMatrix * vec4(p, 1.0); float b = 0.45 + 0.55 * sin(uT * 1.3 * par.z + f * 5.0); vK = vec4(mix(vec3(1.0, 0.72, 0.34), vec3(0.36, 0.95, 1.0), par.y), max(b, 0.0) * (par.y > 0.5 ? 0.55 * smoothstep(0.0, 0.3, p.y) * smoothstep(2.6, 1.8, p.y) : 0.9)); gl_PointSize = uH * 0.075 * par.z / -v.z; gl_Position = projectionMatrix * v; }', fragmentShader: 'varying vec4 vK; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vK.rgb * vK.a * (exp(-r * r * 14.0) + 0.22 * (1.0 - r) * (1.0 - r)), 1.0); }' })); m.frustumCulled = false; return [ozd(m, 'Swietliki', 6), u];
}
// smuga latarni morskiej: dwa stożki światła obracające się wokół lampy
function smuga() {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([1, -1].flatMap((e) => [0, 0, 0, 34 * e, 6, 0, 34 * e, -6, 0]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0.5, 1, 1, 1, 0, 0, 0.5, 1, 1, 1, 0], 2));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; void main(){ float w = abs(vU.y - 0.5) / max(vU.x * 0.5, 0.001), s = max(0.0, 1.0 - w); s = s * s * (3.0 - 2.0 * s); gl_FragColor = vec4(vec3(1.0, 0.76, 0.50) * s * pow(1.0 - vU.x, 1.7) * 0.2, 1.0); }' })), G = new THREE.Group(); G.add(ozd(m, 'Smuga', 5)); G.position.set(11.6, MORZE + 12.65, -92); return G;
}

// światło dalekiego planu policzone raz i zapisane w barwie wierzchołków: niebo, księżyc, jaśniejszy brzeg od horyzontu, chłodny cień u dołu i blask lamp
function wypal(g, poz, lampy) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, a = new THREE.Color('#8b84ff').multiplyScalar(0.5), b = new THREE.Color('#5a3f8c').multiplyScalar(0.62), k = new THREE.Color('#c9c4ff').multiplyScalar(0.62), h = new THREE.Color('#ff9fb0').multiplyScalar(0.34), q = new THREE.Color(), L = lampy.filter((l) => l.h > 1.2 && l.h < 9 && l.v.z < -24).map((l) => ({ v: l.v.clone().sub(poz), r: l.h * 1.6, c: new THREE.Color(l.kol).multiplyScalar(l.m * 1.7) }));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), t = ny * 0.5 + 0.5, d = Math.max(0, nx * GORA.x + ny * GORA.y + nz * GORA.z), e = Math.max(0, -nz * 0.75 + Math.abs(nx) * 0.35 - ny * 0.1), cie = 0.62 + 0.38 * smooth(MORZE, MORZE + 3.4, y + poz.y); let R = (b.r + (a.r - b.r) * t) * cie + k.r * d + h.r * e, G = (b.g + (a.g - b.g) * t) * cie + k.g * d + h.g * e, B = (b.b + (a.b - b.b) * t) * cie + k.b * d + h.b * e;
    for (const l of L) { const dx = l.v.x - x, dy = l.v.y - y, dz = l.v.z - z, s = dx * dx + dy * dy + dz * dz; if (s > l.r * l.r) continue; const o = Math.sqrt(s) + 0.001, f = (1 - o / l.r) ** 2 * Math.max(0.12, (nx * dx + ny * dy + nz * dz) / o * 0.7 + 0.3); R += l.c.r * f; G += l.c.g * f; B += l.c.b * f; }
    q.setRGB(c.getX(i) * R, c.getY(i) * G, c.getZ(i) * B); c.setXYZ(i, q.r, q.g, q.b);
  } c.needsUpdate = true;
}

// ======================================================================================================
export function buildPrzystan(scene, renderer) {
  const CZAS = { value: 0 }, root = new THREE.Group(), S = new Strona(1); root.name = 'Przystan'; zeruj();
  lewa(S, rng(4101)); prawa(S, rng(4202)); pomost(S, rng(4303)); osada(S, rng(4404)); wyspy(S, rng(4505));
  // osobne grupy, które się poruszają: lewitująca wyspa, odłamki wokół niej, łódź przy pomoście, daleki żaglowiec
  const nowe = () => { const K = {}; for (const k of ['H', 'D', 'R', 'F']) K[k] = new Kit(); K.L = new Kit(true); K.LF = new Kit(true); return K; }, blisko = X.K, GR = [];
  const osobno = (poz, fn) => { const n = X.AURY.length; X.K = nowe(); fn(); const g = new THREE.Group(); g.position.copy(poz); for (const a of X.AURY.slice(n)) a.v.add(poz); GR.push([g, X.K]); X.K = blisko; return g; };
  X.FAR = true; const wyspa = osobno(LEW, () => lewitujaca(S, rng(4606))), od = [[-8.6, 1.4, 1.0, 1.0], [-7.2, -2.2, 2.6, 0.7], [8.4, 2.4, 1.2, 1.0], [7.2, -3.0, 1.8, 0.8], [-4.8, -4.4, 2.0, 0.55], [-10.2, -0.4, -1.0, 0.45]].map(([x, y, z, s], i) => osobno(V3(x, y, z).add(LEW), () => { const r = rng(500 + i); warstwy(kam(() => S.add('F', glaz(s * 2, s * 1.7, s * 1.6, r, { scina: s * 0.5, gora: s * 0.4, dol: s * 0.4, n: 5, b: 0.08 }), KAMIEN[i % 5], M4(0, -s * 0.9, 0, 0, i)))); if (s > 0.8) tkan(() => S.add('F', glaz(s * 1.5, 0.3, s * 1.2, r, { scina: s * 0.4, gora: 0.12, n: 1, b: 0.1 }), MECH[i % 4], M4(0, s * 0.72, 0, 0, i))); }));
  const zaglowiec = osobno(V3(6, MORZE - 0.2, -74), () => lodz(S, 'F', M4(0, 0, 0, 0, H2 + 0.2), 7, 2.3, 1.3, rng(61), { zagiel: 8.4 })); X.FAR = false; const lodka = osobno(V3(3.5, MORZE - 0.1, -14.2), () => { lodz(S, 'D', M4(0, 0, 0, 0, 1.15), 3.4, 1.3, 0.66, rng(71)); latarnia(S, 1.2, 0.98, 0.52, { i: 0, m: 0.9 }); bal(S, 'D', V3(1.38, 0.3, 0.62), V3(1.42, 1.5, 0.62), 0.06, DREW[1]); bal(S, 'D', V3(1.42, 1.42, 0.62), V3(1.16, 1.42, 0.5), 0.045, DREW[1]); });

  // miękkie światło: siatka wokół podestu, przesłaniają ją skały i filar
  const BR = [[-6.7, -0.3, -5.2, -4.5, 1.1, -3.4], [-8.4, -0.3, -5.9, -6.0, 2.1, -3.9], [-10.1, -0.3, -5.1, -7.7, 1.5, -2.9], [4.3, -0.3, -4.6, 5.7, 4.6, -3.2], [5.6, 4.2, -4.6, 7.8, 6.4, -3.2], [5.3, -0.3, -5.2, 7.6, 1.0, -3.3], [6.9, -0.3, -7.4, 9.6, 1.9, -5.2], [-4.8, -0.3, -5.1, -3.95, 0.5, -4.4], [-RP * 0.7, -0.3, SRZ - RP * 0.7, RP * 0.7, PODEST - 0.02, SRZ + RP * 0.7]], c = new THREE.Color();
  for (const a of X.AURY) if (a.v.z > -24 && a.kol === '#ff9a3d') { a.m *= 0.62; a.kol = '#ff7f2e'; }   // z bliska mniejsza poświata, żeby szkło latarni zostało bursztynowe
  const swiatlo = policzSwiatlo({ bryly: BR, zakres: [-10, -0.5, -12, 10, 6, 4], lampy: X.LAMPY.filter((l) => l.z > -14).map((l) => ({ ...l, i: l.i * 0.5 })), slonce: GORA, sciana: [0.2, 0.16, 0.26], grunt: (x, z) => { kolorZ(x, z, c); return [c.r * 0.5, c.g * 0.5, c.b * 0.7]; }, symetria: false, obok: [0.05, 0.035, 0.07, 0.95] });
  const O = { mrok: 0.2, pas: '#ff7f9a', silaPasa: 0.07, bok: '#6a7cf0', silaBoku: 0.09, rant: '#ffb0c4', silaRantu: 0.2 }, SOLID = oswietl(tanie(), swiatlo, O), LISC = oswietl(lisciaste(), swiatlo, { ...O, silaRantu: 0.26 }), GRUNT = oswietl(tanie(), swiatlo, { ...O, silaBoku: 0, silaRantu: 0.05 }), { GLOW } = mats();
  const zloz = (K, G) => { const skl = (ks, kind, mat, cien, n) => { const l = ks.map((k) => K[k].geometry(kind)).filter(Boolean); if (!l.length) return; const m = ozd(new THREE.Mesh(l.length > 1 ? mergeGeometries(l, false) : l[0], mat), n); m.castShadow = cien; m.receiveShadow = n !== 'Dalekie' && kind === 'solid'; if (n === 'Dalekie') wypal(m.geometry, G.position, X.AURY); G.add(m); }; skl(['H', 'D'], 'solid', SOLID, true, 'Bliskie'); skl(['R'], 'solid', SOLID, false, 'Drobiazgi'); skl(['F'], 'solid', dalekie(), false, 'Dalekie'); skl(['L'], 'solid', LISC, true, 'Liscie'); skl(['LF'], 'solid', LISC, false, 'LiscieDal'); skl(['H', 'D', 'R', 'F'], 'glow', GLOW, false, 'Swiecace'); };
  zloz(blisko, root); for (const [g, K] of GR) { zloz(K, g); root.add(g); }

  const DYSK = { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 0, 0)) }, odW = lustro(MORZE, 1024, 512), odP = lustro(PODEST, 768, 384), odC = lustro(PODEST, 640, 320), nb = niebo(CZAS), wd = woda(CZAS, odW), pd = podest(CZAS, DYSK, odP, odC, swiatlo), dy = dyski(CZAS, DYSK), [sw, uS] = swietliki(CZAS), sm = smuga(), mg = mgla(CZAS), au = aury(CZAS), wo = wodospad(LEW.x + 1.5, LEW.z + 4.35, LEW.y + 0.06, MORZE, 1.5, CZAS);
  root.add(nb, wd, pd, dy.G, lad(GRUNT), sw, sm, mg, au, wo); scene.add(root); scene.fog = new THREE.Fog(MGLA, 26, 330);

  // światła: niebo, księżyc zza pleców (rant i cień), ciepłe miękkie światło z przodu na postać i turkus z dysku od dołu
  const ks = new THREE.DirectionalLight('#c3c6ff', 1.9); ks.position.copy(GORA).multiplyScalar(18).add(V3(0, 0, -2)); ks.target.position.set(0, 0, -2); ks.castShadow = true; ks.shadow.mapSize.set(1536, 1536); ks.shadow.bias = -0.0005; ks.shadow.normalBias = 0.02; ks.shadow.radius = 2.4; Object.assign(ks.shadow.camera, { left: -10.5, right: 10.5, top: 9, bottom: -9, near: 1, far: 40 });
  const przod = new THREE.SpotLight('#ffd9c2', 46, 16, 0.42, 1, 1.4); przod.position.set(2.6, 4.6, 7.6); przod.target.position.set(0, 0.7, -0.2); const dol = new THREE.PointLight('#4fe9ff', 0.4, 3.2, 1.6); dol.position.set(0, 0.2, 0.55); scene.add(new THREE.HemisphereLight('#9a92ff', '#4a3b78', 0.86), ks, ks.target, przod, przod.target, dol);

  const poza = [wd, pd, dy.G, sw, mg], postacie = []; scene.traverse((o) => { if (o.isLight) o.layers.enable(WARSTWA); }); let zZ = 1e9, klatka = 1; const cel = { y: 1 };
  const pc = new THREE.Color(), odbij = (kamera) => { const st = poza.map((o) => o.visible), cz = renderer.shadowMap.autoUpdate; poza.forEach((o) => { o.visible = false; }); const inne = scene.children.filter((o) => o !== root && !o.isLight && o.visible); inne.forEach((o) => { o.visible = false; }); odW.rysuj(renderer, scene, kamera, cel.y); renderer.shadowMap.autoUpdate = false; odP.rysuj(renderer, scene, kamera, cel.y); renderer.shadowMap.autoUpdate = cz; inne.forEach((o) => { o.visible = true; }); poza.forEach((o, i) => { o.visible = st[i]; }); };
  return {
    update(t, dt, kamera) {
      CZAS.value = t % 3600; uS.uH.value = renderer.domElement.height; nb.position.copy(kamera.position); nb.position.y = 0;
      wyspa.position.y = LEW.y + Math.sin(t * 0.35) * 0.16; wyspa.rotation.z = Math.sin(t * 0.23) * 0.006; od.forEach((g, i) => { g.position.y = LEW.y + [1.4, -2.2, 2.4, -3.0, -4.4, -0.4][i] + Math.sin(t * (0.4 + i * 0.05) + i * 2) * 0.35; g.rotation.y = Math.sin(t * 0.12 + i) * 0.35; g.rotation.x = Math.sin(t * 0.3 + i) * 0.12; });
      lodka.position.y = MORZE - 0.12 + Math.sin(t * 0.9) * 0.035; lodka.rotation.set(Math.sin(t * 0.7) * 0.018, 0, Math.sin(t * 0.9 + 1) * 0.035); zaglowiec.position.x = 5.2 + 3.6 * Math.sin(t * 0.03); zaglowiec.rotation.z = Math.sin(t * 0.6) * 0.03; sm.rotation.y = t * 0.5;
      dol.intensity = 0.4 * (0.94 + 0.06 * Math.sin(t * 1.9)); if (Math.abs(kamera.position.z - zZ) > 0.35) { zZ = kamera.position.z; odbij(kamera); }
      if (postacie.length && (klatka = (klatka + 1) % 2) === 0) {                 // odbicie postaci w mokrym podeście: tylko one, bez obrysów, w małej teksturze, co drugą klatkę (i tak jest rozmyte)
        const mw = scene.matrixWorldAutoUpdate, al = renderer.getClearAlpha(), sc = renderer.shadowMap.autoUpdate; renderer.getClearColor(pc); renderer.setClearColor(0x000000, 0); scene.matrixWorldAutoUpdate = false; renderer.shadowMap.autoUpdate = false; odC.rysuj(renderer, scene, kamera, cel.y, WARSTWA); scene.matrixWorldAutoUpdate = mw; renderer.shadowMap.autoUpdate = sc; renderer.setClearColor(pc, al);
      }
    },
    // postać, która ma się odbijać w podeście
    odbijaj(o) { o.traverse((q) => { if (!q.material || q.material.side !== THREE.BackSide) q.layers.enable(WARSTWA); }); postacie.push(o); },
    // dyski: 0 = gracz, 1–4 = miejsca obok (świecą, gdy ktoś na nich stoi)
    dyski(miejsca, moc, dt) { dy.ustaw(0, 0, 0, moc, true, dt); miejsca.forEach((m, i) => dy.ustaw(i + 1, m.g.position.x, m.g.position.z, m.pelne * 0.8 + m.k * 0.15 * (1 - m.pelne), m.ok, dt)); },
  };
}
