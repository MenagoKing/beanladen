// Lekki materiał plenerowy: te same faktury i atrybuty co surfaceMaterial() w plener.js (geometria z finishKit / terrainGrid), ale dużo tańszy
// dla karty graficznej: jedna próbka tekstury na piksel (rzut od strony, w którą patrzy ściana), bez reliefu i bez odbić nieba.
// Odbite światło nieba zastępuje prosty przejściowy kolor: z góry nieba, od dołu ziemi. Używa go mapa Wyspa.
import * as THREE from 'three';
import { TEX, detailTexture } from './plener.js';

export function lekki({ niebo = '#a9dbe6', ziemia = '#c98f5a', moc = 1.2, sila = 0.75 } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), N = TEX.length, v4 = (l) => new THREE.Vector4(...l).multiplyScalar(sila);
  const u = { uDet: { value: detailTexture() }, uP: { value: TEX.map((t) => new THREE.Vector4(t[0], t[2], t[6], 0)) }, uMA: { value: TEX.map((t) => v4(t[4])) }, uMB: { value: TEX.map((t) => v4(t[5])) }, uGora: { value: new THREE.Color(niebo).multiplyScalar(moc) }, uDol: { value: new THREE.Color(ziemia).multiplyScalar(moc) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 aSurf; uniform vec4 uP[${N}]; uniform vec4 uMA[${N}]; uniform vec4 uMB[${N}];
varying vec3 vTP; varying vec3 vWN; varying vec4 vMa; flat varying vec2 vLA;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
int lkI = int(floor(aSurf.z + 0.002)); float lkK = clamp(aSurf.z - float(lkI), 0.0, 1.0); vec4 lkP = uP[lkI];
vTP = (modelMatrix * vec4(transformed, 1.0)).xyz * lkP.x; vWN = mat3(modelMatrix) * objectNormal;
vMa = mix(uMA[lkI], uMB[lkI], lkP.z > 0.5 ? clamp(aSurf.w, 0.0, 1.0) : 0.0) * 2.0 * lkK;
vLA = vec2(lkP.y, lkP.z > 0.5 ? -1.0 : floor(aSurf.w + 0.01));`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform highp sampler2DArray uDet; uniform vec3 uGora; uniform vec3 uDol;
varying vec3 vTP; varying vec3 vWN; varying vec4 vMa; flat varying vec2 vLA;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 a = abs(vWN), dx = dFdx(vTP), dy = dFdy(vTP); vec2 q, gx, gy;                // oś słojów (vLA.y) obraca fakturę wzdłuż belki
  if (a.y >= a.x && a.y >= a.z) { if (vLA.y > -0.5 && vLA.y < 0.5) { q = vTP.zx; gx = dx.zx; gy = dy.zx; } else { q = vTP.xz; gx = dx.xz; gy = dy.xz; } }
  else if (a.x >= a.z) { if (vLA.y > 1.5) { q = vTP.yz; gx = dx.yz; gy = dy.yz; } else { q = vTP.zy; gx = dx.zy; gy = dy.zy; } }
  else { if (vLA.y > -0.5 && vLA.y < 0.5) { q = vTP.yx; gx = dx.yx; gy = dy.yx; } else { q = vTP.xy; gx = dx.xy; gy = dy.xy; } }
  diffuseColor.rgb *= 1.0 + dot(textureGrad(uDet, vec3(q, vLA.x), gx, gy) - 0.5, vMa);
}`)
      .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\nirradiance += mix(uDol, uGora, 0.5 + 0.5 * normalize(vWN).y);');
  };
  m.customProgramCacheKey = () => 'lekki-1';
  const teren = m.clone(); teren.onBeforeCompile = m.onBeforeCompile; teren.customProgramCacheKey = m.customProgramCacheKey; teren.shadowSide = THREE.BackSide;   // otwarty teren: bez prążków własnego cienia
  return { bryly: m, teren };
}
