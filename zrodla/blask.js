// Poświata i obróbka obrazu (na razie tylko mapa Sakura): po narysowaniu świata kopiuje gotowy obraz z ekranu, rozmywa jego najjaśniejsze miejsca
// na czterech coraz mniejszych poziomach (od 1/4 szerokości ekranu) i nakłada z powrotem razem z kontrastem, barwą cieni i lekkim przyciemnieniem rogów.
// light: rozmycie zaczyna się od 1/8 szerokości i ma trzy poziomy (5 małych przebiegów zamiast 7).
// Broń z pierwszej osoby rysuje się później, więc zostaje ostra. Wygładzanie krawędzi zostaje z płótna gry. Inne mapy tego nie używają.
import * as THREE from 'three';

const VS = 'varying vec2 vU; void main() { vU = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export function createBlask({ power = 0.62, from = 0.42, contrast = 0.2, saturation = 1.08, vignette = 0.3, shadow = [0.012, 0.004, 0.035], light = false, levels = light ? 3 : 4 } = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(g); quad.frustumCulled = false; scene.add(quad); scene.matrixWorldAutoUpdate = false;
  const mat = (fragmentShader, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra });
  const down = mat(`varying vec2 vU; uniform sampler2D tS; uniform vec2 px; uniform float first; uniform float from;
    vec3 s(vec2 o) { return texture2D(tS, vU + o * px).rgb; }
    vec3 j(vec2 o) { vec3 c = s(o); c *= c; float m = max(c.r, max(c.g, c.b)); return c * smoothstep(from, 1.0, m) * 1.15; }      // tylko jasne miejsca; c·c i sqrt zamiast potęgi 2,2
    void main() { if (first > 1.5) gl_FragColor = vec4((j(vec2(-3.0, -1.0)) + j(vec2(-1.0, 3.0)) + j(vec2(1.0, -3.0)) + j(vec2(3.0, 1.0)) + j(vec2(-1.0, -1.0)) + j(vec2(1.0, 1.0)) + j(vec2(-3.0, 3.0)) + j(vec2(3.0, -3.0))) * 0.125, 1.0);      // 8 próbek po 4 piksele z pola 8 × 8
      else if (first > 0.5) gl_FragColor = vec4((j(vec2(-1.0, -1.0)) + j(vec2(1.0, -1.0)) + j(vec2(-1.0, 1.0)) + j(vec2(1.0, 1.0))) * 0.25, 1.0);      // 4 próbki między pikselami = średnia z 16 pikseli
      else gl_FragColor = vec4(s(vec2(0.0)) * 0.25 + (s(vec2(-1.0, -1.0)) + s(vec2(1.0, -1.0)) + s(vec2(-1.0, 1.0)) + s(vec2(1.0, 1.0))) * 0.125 + (s(vec2(-2.0, 0.0)) + s(vec2(2.0, 0.0)) + s(vec2(0.0, -2.0)) + s(vec2(0.0, 2.0))) * 0.0625, 1.0); }`,
  { tS: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 1 }, from: { value: from } });
  const up = mat(`varying vec2 vU; uniform sampler2D tS; uniform vec2 px; uniform float k;
    void main() { vec3 c = texture2D(tS, vU).rgb * 4.0; c += (texture2D(tS, vU + vec2(-1.0, 0.0) * px).rgb + texture2D(tS, vU + vec2(1.0, 0.0) * px).rgb + texture2D(tS, vU + vec2(0.0, -1.0) * px).rgb + texture2D(tS, vU + vec2(0.0, 1.0) * px).rgb) * 2.0;
      c += texture2D(tS, vU + vec2(-1.0, -1.0) * px).rgb + texture2D(tS, vU + vec2(1.0, -1.0) * px).rgb + texture2D(tS, vU + vec2(-1.0, 1.0) * px).rgb + texture2D(tS, vU + vec2(1.0, 1.0) * px).rgb; gl_FragColor = vec4(c / 16.0 * k, 1.0); }`,
  { tS: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
  const last = mat(`varying vec2 vU; uniform sampler2D tS; uniform sampler2D tB; uniform float power; uniform float contrast; uniform float satu; uniform float vig; uniform vec3 shad; uniform float asp;
    void main() {
      vec3 c = texture2D(tS, vU).rgb; c *= c; vec3 b = texture2D(tB, vU).rgb * power;
      c = c + b * (1.0 - 0.55 * c);                                  // jasne miejsca nie przepalają się do bieli
      vec2 q = (vU - 0.5) * vec2(min(asp, 1.8) * 0.62, 1.0); c *= 1.0 - vig * smoothstep(0.32, 0.86, length(q));
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(vec3(0.0), mix(vec3(l), c, satu)); c += shad * (1.0 - smoothstep(0.0, 0.16, l)) * 0.5;
      c = sqrt(min(c, vec3(1.0))); c = mix(c, c * c * (3.0 - 2.0 * c), contrast);
      c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;     // bez pasów na gładkim niebie
      gl_FragColor = vec4(c, 1.0);
    }`, { tS: { value: null }, tB: { value: null }, power: { value: power }, contrast: { value: contrast }, satu: { value: saturation }, vig: { value: vignette }, shad: { value: new THREE.Vector3(...shadow) }, asp: { value: 1.6 } });
  let copy = null, rts = [], W = 0, H = 0, direct = null; const size = new THREE.Vector2();
  const resize = (w, h) => {
    if (copy) copy.dispose(); for (const r of rts) r.dispose(); W = w; H = h; copy = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); rts = []; direct = null;
    w = Math.max(2, w >> (light ? 2 : 1)); h = Math.max(2, h >> (light ? 2 : 1));
    for (let i = 0; i < levels; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); rts.push(new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })); }
  };
  // Obraz z ekranu trafia do tekstury jednym blitem (wygładzanie i kopia naraz, taniej niż copyFramebufferToTexture); gdyby karta go odrzuciła, zostaje zwykła kopia.
  const grab = (renderer) => {
    const gl = renderer.getContext();
    if (direct !== false) {
      renderer.initRenderTarget(copy); if (direct === null) while (gl.getError());
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, renderer.properties.get(copy).__webglFramebuffer);
      gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (direct === null) direct = gl.getError() === 0;
    }
    if (!direct) renderer.copyFramebufferToTexture(copy.texture);
  };
  return {
    materials: [down, up, last],
    render(renderer) {
      if (renderer.getRenderTarget()) return;                         // miniatury i pomiary do tekstury: bez obróbki
      renderer.getDrawingBufferSize(size); if (size.x !== W || size.y !== H) resize(size.x, size.y);
      const auto = renderer.autoClear, sh = renderer.shadowMap.autoUpdate; grab(renderer); renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
      const pass = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(scene, cam); };
      let src = copy.texture, sw = W, sh2 = H;
      for (let i = 0; i < levels; i++) { down.uniforms.tS.value = src; down.uniforms.px.value.set(1 / sw, 1 / sh2); down.uniforms.first.value = i ? 0 : light ? 2 : 1; pass(down, rts[i]); src = rts[i].texture; sw = rts[i].width; sh2 = rts[i].height; }
      for (let i = levels - 1; i > 0; i--) { up.uniforms.tS.value = rts[i].texture; up.uniforms.px.value.set(1 / rts[i].width, 1 / rts[i].height); up.uniforms.k.value = 0.86; pass(up, rts[i - 1]); }
      last.uniforms.tS.value = copy.texture; last.uniforms.tB.value = rts[0].texture; last.uniforms.asp.value = W / H; pass(last, null);
      renderer.autoClear = auto; renderer.shadowMap.autoUpdate = sh;
    },
  };
}
