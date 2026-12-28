// AK-47 – model liczony w kodzie (kontrakt: SPEC.md). Początek układu = dłoń na chwycie pistoletowym, lufa w −Z, góra +Y.
// Proporcje z prawdziwego AK-47 (drewno, stalowy łukowy magazynek), kształty czyste i lekko pogrubione, kontur jak u postaci.
// Po zmianie kształtu chwytu, łoża albo magazynka trzeba policzyć dłonie od nowa: narzedzia/chwyt-dloni.mjs ak47
import { THREE, side, front, cyl, rbox, loft, canvasTex, merged, placed, mesh, tusz, tuszGeo, V3 } from './_kit.js';

const BORE = 0.078;                 // oś lufy nad dłonią
const SIGHT_Y = 0.130;              // linia celownika (czubek muszki = dno szczerbinki + ~3.5 mm)
const REAR_Z = -0.205, FRONT_Z = -0.5375, MUZZLE_Z = -0.57, BUTT_Z = 0.314;   // BUTT_Z = oparcie oka przy celowaniu; sama kolba jest krótsza, żeby nie wystawała za ramię
const RB = 0.034, RT = 0.090;       // spód i góra skrzyni zamkowej
const GAZ_Y = BORE + 0.0215;        // oś rury gazowej

// drewno: ciepły brąz z kilkoma miękkimi słojami wzdłuż broni
const slojeTex = () => canvasTex(512, 128, (x, w, h) => {
  x.fillStyle = '#8f4a20'; x.fillRect(0, 0, w, h);
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,170,90,.16)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(60,20,0,.2)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  [[10, 5, '#7e3f17', .5], [27, 2.5, '#a85f2a', .4], [43, 7, '#7a3b15', .4], [62, 3, '#ab632d', .35], [78, 5, '#80401a', .5], [97, 2.5, '#a85f2a', .35], [113, 6, '#7a3b15', .45]].forEach(([y, gr, kol, a], i) => {
    x.globalAlpha = a; x.strokeStyle = kol; x.lineWidth = gr; x.lineCap = 'round'; x.beginPath();
    for (let k = -16; k <= w + 16; k += 16) x.lineTo(k, y + Math.sin(k / w * Math.PI * 2 + i * 1.9) * 4 + Math.sin(k / w * Math.PI * 6 + i) * 1.5); x.stroke();
  });
});
// słoje biegną wzdłuż broni: obraz rzucony z boku
// pion = true: słoje wzdłuż chwytu
const zSlojami = (g, pion = false, dl = 0.24, wys = 0.085) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), b = Math.abs(p.getX(i)) * 0.6; uv[i * 2] = (pion ? y - z * 0.22 : z) / dl; uv[i * 2 + 1] = (pion ? z + y * 0.22 + b : y + b) / wys; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
// ukośne ścięcie przodu (hamulec wylotowy): dolna warga dłuższa
const sciety = (g, z, k) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < z) p.setZ(i, p.getZ(i) + p.getY(i) * k); g.computeVertexNormals(); return g; };
// przekrój bryły między górną i dolną krawędzią
const pas = (z, gora, dol, w, n) => ({ z, y: (gora + dol) / 2, h: (gora - dol) / 2, w, n });
// płaska okrągła główka (nit, oś) na boku broni
const nit = (r, x, y, z, gr = 0.0012) => placed(new THREE.CylinderGeometry(r, r, gr, 14).rotateZ(Math.PI / 2), x, y, z);

// łuk magazynka: s = droga od góry (metry), wynik w układzie magazynka (początek = środek góry w gnieździe)
const T0 = 8 * Math.PI / 180, T1 = 50 * Math.PI / 180, RM = 0.263, MAG_L = RM * (T1 - T0);
const magP = (s) => { if (s < 0) return { y: -s * Math.cos(T0), z: -s * Math.sin(T0), a: Math.PI / 2 - T0 }; const t = T0 + s / RM; return { y: -RM * (Math.sin(t) - Math.sin(T0)), z: -RM * (Math.cos(T0) - Math.cos(t)), a: Math.PI / 2 - t }; };
// bryła wzdłuż łuku: w = połowa szerokości, h = połowa głębokości, od = przesunięcie do przodu (+) albo do tyłu (−)
const magLuk = (w, h, od, s0, s1, n, r, kroki = 14) => loft(Array.from({ length: kroki + 1 }, (_, i) => { const p = magP(s0 + (s1 - s0) * i / kroki); return { y: p.y + od * Math.cos(p.a), z: p.z - od * Math.sin(p.a), w, h, n, a: p.a }; }), { r, segs: 28 });

let M = null, G = null;
function shared() {
  if (M) return;
  const mat = (color, roughness, metalness) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  M = { steel: mat(0x626a76, 0.5, 0.32), dark: mat(0x3b4049, 0.45, 0.36), black: mat(0x0c0d10, 0.85, 0.1), jasny: mat(0xa3acb7, 0.36, 0.6),
    wood: new THREE.MeshStandardMaterial({ color: 0xffffff, map: slojeTex(), metalness: 0, roughness: 0.5 }) };
  const steel = [], dark = [], wood = [], black = [], jasny = [], sBez = [], dBez = [];          // sBez, dBez = drobiazgi bez konturu

  // ---------- skrzynia zamkowa ----------
  steel.push(side([[0.050, RT], [0.068, 0.041], [0.062, RB], [-0.196, RB], [-0.202, 0.040], [-0.202, RT]], 0.037, 0.0028));
  // pokrywa: zaokrąglony grzbiet, z tyłu opada; cztery płytkie żebra
  const P = (z, w, h) => ({ z, y: 0.088, w, h, n: 3.2 });
  dark.push(loft([P(0.047, 0.0150, 0.005), P(0.040, 0.0165, 0.0105), P(0.028, 0.0172, 0.0158), P(0.012, 0.0174, 0.0180), P(-0.197, 0.0174, 0.0180)], { r: 0.0015, segs: 40 }));
  for (const z of [-0.022, -0.067, -0.112, -0.157]) dBez.push(loft([P(z + 0.007, 0.0181, 0.0189), P(z - 0.007, 0.0181, 0.0189)], { r: 0.0012, segs: 40 }));
  // boki: wybranie nad magazynkiem, osie mechanizmu, nity
  for (const sx of [-1, 1]) {
    dBez.push(placed(side([[-0.118, 0.0745], [-0.180, 0.0745], [-0.184, 0.0705], [-0.184, 0.060], [-0.122, 0.060], [-0.118, 0.064]], 0.0008, 0.0002), sx * 0.0184, 0, 0));
    for (const [z, y] of [[-0.050, 0.047], [-0.072, 0.0525], [-0.020, 0.050]]) jasny.push(nit(0.0025, sx * 0.0186, y, z));
    for (const [z, y] of [[-0.189, 0.046], [-0.189, 0.080], [0.046, 0.046], [0.040, 0.078]]) dBez.push(nit(0.0021, sx * 0.0186, y, z));
  }
  // prawa strona: okno zamka i dźwignia przełącznika ognia
  black.push(placed(rbox(0.0024, 0.0130, 0.150, 0.0008, 2), 0.0178, 0.0850, -0.092));
  dark.push(placed(side([[0.040, 0.064], [0.040, 0.052], [0.020, 0.0475], [-0.070, 0.0430], [-0.084, 0.0445], [-0.084, 0.0525], [-0.070, 0.0545], [0.010, 0.062], [0.030, 0.066]], 0.0018, 0.0006), 0.0195, 0, 0));
  dark.push(placed(rbox(0.0055, 0.0075, 0.013, 0.0015, 2), 0.0222, 0.0480, -0.0775));
  jasny.push(nit(0.0046, 0.0204, 0.058, 0.030, 0.0026));
  // kabłąk, spust, zatrzask magazynka
  steel.push(side([[-0.010, 0.036], [-0.012, -0.004], [-0.020, -0.0115], [-0.088, -0.0115], [-0.098, -0.004], [-0.104, 0.010], [-0.104, 0.036]], 0.013, 0.0012,
    [[[-0.1005, 0.034], [-0.1005, 0.010], [-0.095, -0.002], [-0.0865, -0.008], [-0.0215, -0.008], [-0.0155, -0.002], [-0.0135, 0.034]]]));   // otwór w przeciwnym kierunku niż obrys
  // język spustu w tylnej części kabłąka, blisko chwytu (jak w AK): tam sięga opuszka palca wskazującego
  // osobna część: przy strzale cofa się razem z palcem (obrót wokół osi u góry, SPUST_OS)
  const spust = placed(side([[-0.036, 0.0335], [-0.048, 0.0335], [-0.049, 0.010], [-0.045, -0.003], [-0.0375, -0.0005], [-0.040, 0.011]], 0.0065, 0.0014), 0, -SPUST_OS[0], -SPUST_OS[1]);
  dark.push(side([[-0.1045, 0.030], [-0.1045, 0.004], [-0.1085, -0.0105], [-0.113, -0.0115], [-0.1125, 0.004], [-0.1100, 0.030]], 0.011, 0.001));

  // ---------- szczerbinka ----------
  steel.push(side([[-0.197, 0.086], [-0.197, 0.108], [-0.212, 0.1125], [-0.246, 0.1125], [-0.268, 0.104], [-0.272, 0.096], [-0.272, 0.086]], 0.028, 0.003));
  dark.push(placed(rbox(0.011, 0.0028, 0.060, 0.0008, 2), 0, 0.1155, -0.237, -0.066));                                              // listek
  dBez.push(placed(rbox(0.019, 0.0055, 0.008, 0.0012, 2), 0, 0.1162, -0.232, -0.066));                                              // suwak
  dark.push(placed(front([[-0.0105, SIGHT_Y - 0.017], [0.0105, SIGHT_Y - 0.017], [0.0105, SIGHT_Y + 0.0045], [0.0062, SIGHT_Y + 0.0045], [0.0016, SIGHT_Y - 0.0035], [-0.0016, SIGHT_Y - 0.0035], [-0.0062, SIGHT_Y + 0.0045], [-0.0105, SIGHT_Y + 0.0045]], 0.005, 0.0006), 0, 0, REAR_Z));

  // ---------- lufa, rura gazowa, blok gazowy ----------
  dark.push(cyl(0.0078, -0.200, -0.556, 28).translate(0, BORE, 0));
  dark.push(cyl(0.0080, -0.265, -0.446, 24).translate(0, GAZ_Y, 0));
  for (const z of [-0.412, -0.4245]) black.push(placed(new THREE.CylinderGeometry(0.0019, 0.0019, 0.0164, 10).rotateZ(Math.PI / 2), 0, GAZ_Y, z));   // otwory rury
  steel.push(side([[-0.438, 0.066], [-0.438, 0.108], [-0.449, 0.108], [-0.473, 0.087], [-0.473, 0.066]], 0.019, 0.003));
  jasny.push(cyl(0.0024, -0.440, -0.561, 12).translate(0, BORE - 0.0122, 0));                                                        // wycior
  jasny.push(placed(new THREE.SphereGeometry(0.0033, 12, 8), 0, BORE - 0.0122, -0.561));

  // ---------- muszka ----------
  steel.push(side([[-0.521, 0.066], [-0.521, 0.090], [-0.530, SIGHT_Y - 0.0175], [-0.546, SIGHT_Y - 0.0175], [-0.554, 0.090], [-0.554, 0.066]], 0.0145, 0.0028));
  { const z = [], w = [], n = 16, cy = SIGHT_Y - 0.006; for (let i = 0; i <= n; i++) { const t = Math.PI * (0.5 + 0.21 + 1.58 * i / n); z.push([Math.cos(t) * 0.0128, cy + Math.sin(t) * 0.0128]); w.unshift([Math.cos(t) * 0.0102, cy + Math.sin(t) * 0.0102]); }
    steel.push(placed(front([...z, ...w], 0.0125, 0.001), 0, 0, FRONT_Z)); }
  black.push(placed(new THREE.CylinderGeometry(0.0011, 0.0014, 0.018, 8), 0, SIGHT_Y - 0.009, FRONT_Z));                             // muszka (cienka)
  // hamulec wylotowy ze ścięciem, otwór lufy
  dark.push(sciety(cyl(0.0102, -0.552, -0.574, 28), -0.56, 0.5).translate(0, BORE, 0));
  black.push(sciety(cyl(0.0050, -0.566, -0.5746, 20), -0.57, 0.5).translate(0, BORE, 0));

  // ---------- drewno ----------
  wood.push(loft([pas(-0.203, 0.0915, 0.039, 0.0205, 3.4), pas(-0.250, 0.0915, 0.040, 0.0222, 3.4), pas(-0.300, 0.0915, 0.042, 0.0236, 3.4), pas(-0.350, 0.0915, 0.0455, 0.0228, 3.4), pas(-0.406, 0.0915, 0.049, 0.0205, 3.4)], { r: 0.003, segs: 40 }));   // łoże
  const Gn = (z, w) => ({ z, y: GAZ_Y, w, h: w, n: 2.2 });
  wood.push(loft([Gn(-0.274, 0.0160), Gn(-0.335, 0.0170), Gn(-0.396, 0.0160)], { r: 0.003, segs: 36 }));                             // nakładka rury gazowej
  dark.push(loft([Gn(-0.268, 0.0167), Gn(-0.277, 0.0167)], { r: 0.001, segs: 36 }), loft([Gn(-0.393, 0.0167), Gn(-0.402, 0.0167)], { r: 0.001, segs: 36 }));   // okucia nakładki
  steel.push(loft([pas(-0.403, 0.0927, 0.0478, 0.0217, 3.4), pas(-0.414, 0.0927, 0.0482, 0.0215, 3.4)], { r: 0.0015, segs: 40 }));   // okucie łoża
  const H = Math.PI / 2 - 0.22, CHWYT_I = wood.length;                                                                                                      // chwyt pistoletowy
  wood.push(loft([{ y: 0.038, z: -0.002, w: 0.0166, h: 0.0262 }, { y: 0.012, z: 0.003, w: 0.0172, h: 0.0250 }, { y: -0.020, z: 0.0095, w: 0.0177, h: 0.0246 }, { y: -0.050, z: 0.0165, w: 0.0182, h: 0.0256 }, { y: -0.078, z: 0.0235, w: 0.0186, h: 0.0276 }, { y: -0.092, z: 0.0270, w: 0.0184, h: 0.0284 }].map((s) => ({ ...s, n: 2.6, a: H })), { r: 0.004, segs: 36 }));
  jasny.push(placed(new THREE.CylinderGeometry(0.0062, 0.0062, 0.003, 16), 0, -0.0932, 0.0280, -0.22));                              // nakrętka chwytu
  const K = [pas(0.056, 0.081, 0.037, 0.0160, 3), pas(0.100, 0.0785, 0.026, 0.0168, 3), { ...pas(0.170, 0.071, -0.002, 0.0178, 3), a: -0.05 }, { ...pas(0.240, 0.062, -0.032, 0.0186, 3), a: -0.10 }, { ...pas(0.272, 0.058, -0.045, 0.0188, 3), a: -0.15 }];
  wood.push(loft(K, { r: 0.004, segs: 40 }));                                                                                        // kolba
  steel.push(loft([{ ...K[4], z: 0.2695, w: 0.0198, h: K[4].h + 0.001 }, { ...K[4], z: 0.2775, w: 0.0196, h: K[4].h + 0.0008 }], { r: 0.002, segs: 40 }));   // stopka

  G = { steel: merged([...steel, ...sBez]), dark: merged([...dark, ...dBez]), black: merged(black), jasny: merged(jasny), wood: merged(wood.map((g, i) => zSlojami(g, i === CHWYT_I)), true), tusz: tuszGeo([...steel, ...dark, ...wood]) }; G.spust = spust;

  // ---------- magazynek: stalowy łuk z przetłoczeniami ----------
  const mag = [magLuk(0.0148, 0.0290, 0, -0.010, MAG_L, 5, 0.0025, 18)], dod = [];
  for (const od of [-0.015, 0, 0.015]) dod.push(magLuk(0.0158, 0.0032, od, 0.036, MAG_L - 0.014, 3, 0.0015));                      // przetłoczenia boków
  dod.push(magLuk(0.0075, 0.0018, -0.0292, 0.022, MAG_L - 0.010, 3, 0.001));                                                         // grzbiet
  dod.push(placed(rbox(0.012, 0.007, 0.006, 0.001, 2), 0, -0.006, 0.0305));                                                         // zaczep
  const st = [magLuk(0.0160, 0.0303, 0, MAG_L - 0.004, MAG_L + 0.0035, 5, 0.0018, 3)];
  G.mag = merged([...mag, ...dod]); G.magSt = merged(st); G.magTusz = tuszGeo([...mag, ...st]);
  // ---------- suwadło z rączką (prawa strona) ----------
  const raczka = [placed(new THREE.CapsuleGeometry(0.0044, 0.016, 6, 16).rotateZ(Math.PI / 2), 0.0290, 0.0858, -0.125)];
  G.raczka = merged(raczka); G.raczkaTusz = tuszGeo(raczka); G.zamek = placed(rbox(0.0034, 0.0096, 0.100, 0.0012, 2), 0.0188, 0.0850, -0.110);
}

const SPUST_OS = [0.036, -0.042];   // oś języka spustu: y, z

export function build(opts = {}) {
  shared();
  const g = new THREE.Group();
  mesh(G.steel, M.steel, g); mesh(G.dark, M.dark, g); mesh(G.black, M.black, g); mesh(G.jasny, M.jasny, g); mesh(G.wood, M.wood, g); tusz(G.tusz, g);

  // magazynek: początek = środek góry w gnieździe
  const mag = new THREE.Group(); mag.position.set(0, 0.025, -0.14); g.add(mag);
  mesh(G.mag, M.dark, mag); mesh(G.magSt, M.steel, mag); tusz(G.magTusz, mag);

  // suwadło z rączką przeładowania – porusza się przy strzale
  const slide = new THREE.Group(); g.add(slide);
  mesh(G.raczka, M.jasny, slide); mesh(G.zamek, M.jasny, slide); tusz(G.raczkaTusz, slide);

  // język spustu – chwyt.js obraca go przy strzale razem z palcem
  const trigger = new THREE.Group(); trigger.position.set(0, SPUST_OS[0], SPUST_OS[1]); g.add(trigger); mesh(G.spust, M.dark, trigger);

  return {
    id: 'ak47', name: 'AK-47', hands: 'rifle', suppressed: false, group: g,
    parts: { mag, slide, trigger },
    anchors: {
      gripR: V3(0, 0, 0),
      gripL: V3(0, 0.034, -0.352),
      muzzle: V3(0, BORE, MUZZLE_Z),
      sightRear: V3(0, SIGHT_Y, REAR_Z),
      sightFront: V3(0, SIGHT_Y, FRONT_Z),
      magWell: V3(0, 0.025, -0.14),
      ejectPort: V3(0.0225, 0.086, -0.045),
      stockEnd: V3(0, 0.02, BUTT_Z),
    },
    boreY: BORE, flashScale: 1.15,
  };
}
