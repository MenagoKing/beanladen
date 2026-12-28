// Dawny plac trybu „Test”: mały, płaski, ogrodzony. Tryb Test gra teraz na mapie Bagno (index.html: TEST_MAP, testZOazy),
// a ten plac wczytuje się tylko z dopiskiem ?plac w adresie (pomiary ruchu postaci na równym terenie). Tylko w przeglądarce, bez serwera.
// Kolizje i wygląd powstają z tych samych liczb: SCIANY i SKRZYNIE.
export const HX = 12, HZ = 16;                                  // pół szerokości i pół długości placu
const H = 3, G = 0.4;                                           // wysokość i grubość ogrodzenia
const SCIANY = [[-HX - G, -HZ - G, HX + G, -HZ], [-HX - G, HZ, HX + G, HZ + G], [-HX - G, -HZ, -HX, HZ], [HX, -HZ, HX + G, HZ]];
const SKRZYNIE = [[-7, 2, 1.2], [-5.7, 2.2, 0.8], [6.5, -1, 1.2], [6.5, 7, 1.6]];   // x, z, bok

export const MAP = {
  name: 'Test',
  spawns: [{ name: 'Gracz', x: 0, y: 0, z: -8, yaw: Math.PI }, { name: 'Bot', x: 0, y: 0, z: 3, yaw: 0 }],
  colliders: [...SKRZYNIE.map(([x, z, s]) => [x - s / 2, 0, z - s / 2, x + s / 2, s, z + s / 2]), ...SCIANY.map(([a, b, c, d]) => [a, 0, b, c, H, d])],
};

export async function build(THREE) {
  const { Kit, M4 } = await import('./klimaty.js');
  const root = new THREE.Group(); root.name = 'Test';
  // podłoga z kratką co 1 m (co 4 m grubsza linia)
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d');
  x.fillStyle = '#7f8b74'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { x.fillStyle = '#87937b'; x.fillRect(i * 128, j * 128, 128, 128); }
  x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 6; x.strokeRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(HX * 2 / 4, HZ * 2 / 4);
  const geo = new THREE.PlaneGeometry(HX * 2, HZ * 2); geo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 })); floor.name = 'ground'; root.add(floor);
  const k = new Kit();
  for (const [a, b, c, d] of SCIANY) {
    const w = c - a, l = d - b, cx = (a + c) / 2, cz = (b + d) / 2;
    k.box(w, H - 0.2, l, '#c9b896', M4(cx, (H - 0.2) / 2, cz)); k.box(w + 0.12, 0.2, l + 0.12, '#8a5a3a', M4(cx, H - 0.1, cz));
  }
  for (const [px, pz, s] of SKRZYNIE) {
    const e = s * 0.1; k.box(s - 0.06, s - 0.06, s - 0.06, '#c98a4a', M4(px, s / 2, pz));
    for (const i of [-1, 1]) for (const j of [-1, 1]) {
      const o = s / 2 - e / 2;
      k.box(e, s, e, '#8f5a2c', M4(px + i * o, s / 2, pz + j * o));
      k.box(s, e, e, '#8f5a2c', M4(px, s / 2 + i * o, pz + j * o)); k.box(e, e, s, '#8f5a2c', M4(px + i * o, s / 2 + j * o, pz));
    }
  }
  // teren za ogrodzeniem, żeby nie było widać końca świata
  const out = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#6f8a52', roughness: 1 }));
  out.position.y = -0.05; out.userData.deco = true; root.add(out);
  for (const m of k.meshes()) root.add(m);
  return root;
}
