// M4A1-S – karabinek typu AR z tłumikiem, model liczony w kodzie (kontrakt: SPEC.md). Początek układu = dłoń na chwycie pistoletowym, lufa w −Z, góra +Y.
// Ten sam styl co AK-47: prawdziwe proporcje i części, czyste kształty, kontur jak u postaci.
// Po zmianie kształtu chwytu, łoża albo magazynka trzeba policzyć dłonie od nowa: narzedzia/chwyt-dloni.mjs m4a1s
import { THREE, box, side, lathe, cyl, rbox, loft, roundPoly, merged, placed, mesh, tusz, tuszGeo, pas, nit, tuleja, V3 } from './_kit.js';

const BORE = 0.0775, SIGHT_Y = 0.141;
const REAR_Z = 0.058, FRONT_Z = -0.4555, MUZZLE_Z = -0.688, BUTT_Z = 0.294;
const UT = 0.1015, UB = 0.055, LB = 0.004;      // góra i spód górnej komory, spód dolnej
let G_raczka = null;
const RURA_Y = 0.0745;                           // oś rury kolby
const MAG_Z = -0.120;                            // środek gniazda magazynka
const LOZE_Y = BORE - 0.001;

// magazynek: prosty u góry, niżej łagodny łuk do przodu; s = droga od góry (metry)
const S0 = 0.055, RM = 0.22, MAG_L = 0.150;
const magP = (s) => { if (s < S0) return { y: -s, z: 0, a: Math.PI / 2 }; const t = (s - S0) / RM; return { y: -S0 - RM * Math.sin(t), z: -RM * (1 - Math.cos(t)), a: Math.PI / 2 - t }; };
const magLuk = (w, h, od, s0, s1, n, r, kroki = 14) => loft(Array.from({ length: kroki + 1 }, (_, i) => { const p = magP(s0 + (s1 - s0) * i / kroki); return { y: p.y + od * Math.cos(p.a), z: p.z - od * Math.sin(p.a), w, h, n, a: p.a }; }), { r, segs: 28 });

let M = null, G = null;
function shared() {
  if (M) return;
  const mat = (color, roughness, metalness) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  M = { alu: mat(0x67707c, 0.5, 0.32), poly: mat(0x3a3f48, 0.6, 0.12), dark: mat(0x464c56, 0.45, 0.36), supp: mat(0x505762, 0.42, 0.4), mag: mat(0x7d8692, 0.5, 0.32),
    black: mat(0x0c0d10, 0.85, 0.1), jasny: mat(0xa3acb7, 0.36, 0.6) };
  const alu = [], poly = [], dark = [], supp = [], black = [], jasny = [], aBez = [], dBez = [];          // aBez, dBez = drobiazgi bez konturu

  // ---------- górna komora z szyną ----------
  alu.push(loft([pas(0.075, UT, UB, 0.0168, 4), pas(-0.170, UT, UB, 0.0168, 4)], { r: 0.003, segs: 40 }));
  alu.push(placed(rbox(0.0205, 0.0055, 0.470, 0.001, 2), 0, 0.1025, -0.164));                                                       // szyna aż po koniec łoża
  for (let i = 0; i < 47; i++) aBez.push(placed(box(0.0205, 0.003, 0.0055), 0, 0.1066, 0.064 - i * 0.01));                          // zęby szyny
  // rączka przeładowania: osobna część (G.raczka), odciągana przy przeładowaniu; pręt za nią chowa się w komorze
  const raczka = [placed(rbox(0.046, 0.0065, 0.014, 0.002), 0, 0.0955, 0.081)];
  G_raczka = { geo: merged([...raczka, placed(rbox(0.011, 0.0048, 0.070, 0.001, 2), 0, 0.0955, 0.0385)]), tusz: tuszGeo(raczka) };
  // prawa strona: okno zamka z odchyloną pokrywą, odbijacz łusek, dosyłacz
  black.push(placed(rbox(0.0012, 0.0150, 0.056, 0.0004, 2), 0.0166, 0.0835, -0.074));
  dBez.push(placed(rbox(0.0026, 0.0100, 0.054, 0.001, 2), 0.0172, 0.0695, -0.074));
  alu.push(placed(rbox(0.0075, 0.0150, 0.016, 0.0025), 0.0158, 0.0835, -0.034));
  alu.push(placed(rbox(0.0100, 0.0125, 0.030, 0.004), 0.0165, 0.0745, 0.012));
  jasny.push(cyl(0.0046, 0.0245, 0.034, 16).translate(0.0185, 0.0745, 0));

  // ---------- dolna komora, gniazdo magazynka ----------
  alu.push(side([[0.075, 0.0565], [0.075, 0.034], [0.058, 0.022], [0.034, 0.020], [-0.018, 0.020], [-0.022, LB], [-0.090, LB], [-0.090, 0.0565]], 0.0315, 0.0025));
  alu.push(side([[-0.086, 0.0565], [-0.0875, -0.0145], [-0.150, -0.0195], [-0.157, 0.012], [-0.160, 0.0565]], 0.0350, 0.003));
  // kabłąk (otwór w przeciwnym kierunku niż obrys), spust
  alu.push(side([[-0.024, 0.008], [-0.025, -0.024], [-0.031, -0.0305], [-0.082, -0.0305], [-0.090, -0.022], [-0.092, 0.008]], 0.012, 0.0012,
    [[[-0.0885, 0.006], [-0.087, -0.0205], [-0.0805, -0.027], [-0.032, -0.027], [-0.0285, -0.0225], [-0.0275, 0.006]]]));
  // język spustu bliżej chwytu, tam gdzie sięga opuszka palca; osobna część: przy strzale cofa się razem z palcem (obrót wokół osi u góry, SPUST_OS)
  const spust = placed(side([[-0.0325, 0.006], [-0.0435, 0.006], [-0.0445, -0.008], [-0.0405, -0.018], [-0.034, -0.0155], [-0.0365, -0.006]], 0.0062, 0.0014), 0, -SPUST_OS[0], -SPUST_OS[1]);
  // osie, kołki, przyciski
  for (const sx of [-1, 1]) {
    jasny.push(nit(0.0026, sx * 0.0160, 0.049, 0.062), nit(0.0026, sx * 0.0177, 0.044, -0.151));
    dBez.push(nit(0.0018, sx * 0.0159, 0.024, -0.048), nit(0.0018, sx * 0.0159, 0.032, -0.027));
  }
  dBez.push(nit(0.0048, 0.0162, 0.027, -0.078, 0.003));                                                                             // zwalniacz magazynka (prawa)
  dBez.push(placed(rbox(0.0026, 0.024, 0.0095, 0.001, 2), -0.0166, 0.046, -0.082));                                                 // zatrzask zamka (lewa)
  dBez.push(placed(side([[0.022, 0.0435], [0.022, 0.0385], [-0.004, 0.0375], [-0.008, 0.041], [-0.004, 0.0445]], 0.002, 0.0006), -0.0166, 0, 0));   // bezpiecznik (lewa)
  jasny.push(nit(0.0034, -0.0164, 0.041, 0.018, 0.002), nit(0.0030, 0.0160, 0.041, 0.018));

  // ---------- chwyt, rura i kolba ----------
  const H = Math.PI / 2 - 0.27;
  poly.push(loft([{ y: 0.036, z: -0.002, w: 0.0158, h: 0.0295 }, { y: 0.010, z: 0.0052, w: 0.0161, h: 0.0262 }, { y: -0.020, z: 0.0135, w: 0.0164, h: 0.0240 }, { y: -0.050, z: 0.0218, w: 0.0168, h: 0.0232 },
    { y: -0.072, z: 0.0280, w: 0.0171, h: 0.0236 }, { y: -0.084, z: 0.0313, w: 0.0171, h: 0.0240 }].map((s) => ({ ...s, n: 2.6, a: H })), { r: 0.004, segs: 36 }));
  dark.push(tuleja(0.0170, 0.088, 0.0745, 0.0015).translate(0, RURA_Y, 0));                                                         // nakrętka rury
  dark.push(cyl(0.0130, 0.080, 0.215, 24).translate(0, RURA_Y, 0));
  poly.push(side(roundPoly([[0.286, 0.0915], [0.286, -0.030], [0.266, -0.027], [0.160, 0.048], [0.118, 0.054], [0.118, 0.0915]], [0.005, 0.006, 0.008, 0.012, 0.005, 0.005], 4), 0.033, 0.005,
    [roundPoly([[0.262, -0.006], [0.262, 0.046], [0.196, 0.046]], 0.004, 3)]));                                                     // kolba z trójkątnym wycięciem
  black.push(placed(rbox(0.0345, 0.123, 0.008, 0.003), 0, 0.0305, 0.2885));                                                         // stopka

  // ---------- łoże, lufa, muszka ----------
  const Hg = (z, w, h) => ({ z, y: LOZE_Y, w, h, n: 2.8 });
  poly.push(loft([Hg(-0.181, 0.0212, 0.0232), Hg(-0.200, 0.0218, 0.0236), Hg(-0.380, 0.0214, 0.0234), Hg(-0.402, 0.0204, 0.0224)], { r: 0.004, segs: 40 }));
  for (const sx of [-1, 1]) for (const z of [-0.222, -0.290, -0.358]) black.push(placed(rbox(0.0010, 0.0075, 0.046, 0.0004, 2), sx * 0.0214, LOZE_Y, z));   // szczeliny łoża
  dark.push(lathe([[0, -0.168], [0.0258, -0.168], [0.0262, -0.1745], [0.0236, -0.185], [0, -0.185]], 36).translate(0, LOZE_Y, 0));  // pierścień łoża
  dark.push(tuleja(0.0168, -0.398, -0.407, 0.0015).translate(0, BORE, 0));
  dark.push(cyl(0.0085, -0.400, -0.512, 24).translate(0, BORE, 0));
  dBez.push(cyl(0.0030, -0.400, -0.446, 12).translate(0, BORE + 0.0195, 0));                                                        // rurka gazowa
  dark.push(side([[-0.4525, 0.134], [-0.441, 0.096], [-0.441, 0.064], [-0.470, 0.064], [-0.470, 0.096], [-0.4585, 0.134]], 0.014, 0.002,
    [[[-0.4575, 0.124], [-0.4655, 0.099], [-0.4455, 0.099], [-0.4535, 0.124]]]));                                                   // podstawa muszki z prześwitem
  dBez.push(placed(rbox(0.008, 0.009, 0.014, 0.002), 0, 0.060, FRONT_Z));
  for (const sx of [-1, 1]) dark.push(placed(rbox(0.0022, 0.013, 0.009, 0.0008, 2), sx * 0.0062, 0.1365, FRONT_Z));                 // osłony muszki
  black.push(placed(new THREE.CylinderGeometry(0.0011, 0.0013, 0.012, 8), 0, SIGHT_Y - 0.006, FRONT_Z));
  // przeziernik: podstawa na szynie, słupek, pierścień (środek = linia celownika)
  dark.push(placed(rbox(0.0215, 0.0075, 0.022, 0.002), 0, 0.1108, REAR_Z + 0.002));
  dark.push(placed(rbox(0.0090, 0.022, 0.0045, 0.0012, 2), 0, 0.1225, REAR_Z));
  dark.push(placed(new THREE.TorusGeometry(0.0070, 0.0021, 8, 24), 0, SIGHT_Y, REAR_Z));

  // ---------- tłumik ----------
  supp.push(lathe([[0, -0.497], [0.0120, -0.497], [0.0135, -0.500], [0.0135, -0.508], [0.0185, -0.514], [0.0200, -0.520], [0.0200, -0.536], [0.0188, -0.5375], [0.0188, -0.5415], [0.0200, -0.543],
    [0.0200, -0.553], [0.0188, -0.5545], [0.0188, -0.5585], [0.0200, -0.560], [0.0200, -0.676], [0.0185, -0.684], [0.0165, MUZZLE_Z], [0, MUZZLE_Z]], 36).translate(0, BORE, 0));
  black.push(cyl(0.0056, -0.6875, -0.6886, 20).translate(0, BORE, 0));

  G = { alu: merged([...alu, ...aBez]), poly: merged(poly), dark: merged([...dark, ...dBez]), supp: merged(supp), black: merged(black), jasny: merged(jasny), tusz: tuszGeo([...alu, ...poly, ...dark, ...supp]) }; G.spust = spust;

  // ---------- magazynek ----------
  const mag = [magLuk(0.0118, 0.0295, 0, -0.014, MAG_L, 5, 0.002, 18)], dod = [];
  for (const od of [-0.012, 0.010]) dod.push(magLuk(0.0126, 0.0030, od, 0.042, MAG_L - 0.012, 3, 0.0014));                          // przetłoczenia boków
  const st = [magLuk(0.0131, 0.0308, 0, MAG_L - 0.003, MAG_L + 0.0035, 5, 0.0016, 3)];
  G.mag = merged([...mag, ...dod]); G.magSt = merged(st); G.magTusz = tuszGeo([...mag, ...st]);
  G.zamek = placed(rbox(0.0016, 0.0110, 0.030, 0.0005, 2), 0.0170, 0.0835, -0.086); G.raczka = G_raczka.geo; G.raczkaTusz = G_raczka.tusz;
}

const SPUST_OS = [0.022, -0.0375], SPUST_KAT = 0.19;   // oś języka spustu (y, z) i obrót przy strzale

export function build(opts = {}) {
  shared();
  const g = new THREE.Group();
  mesh(G.alu, M.alu, g); mesh(G.poly, M.poly, g); mesh(G.dark, M.dark, g); mesh(G.supp, M.supp, g); mesh(G.black, M.black, g); mesh(G.jasny, M.jasny, g); tusz(G.tusz, g);

  const mag = new THREE.Group(); mag.position.set(0, 0, MAG_Z); g.add(mag);
  mesh(G.mag, M.mag, mag); mesh(G.magSt, M.dark, mag); tusz(G.magTusz, mag);

  // zamek widoczny w oknie wyrzutowym – cofa się przy strzale
  const slide = new THREE.Group(); g.add(slide);
  mesh(G.zamek, M.jasny, slide);
  const charge = new THREE.Group(); g.add(charge); mesh(G.raczka, M.dark, charge); tusz(G.raczkaTusz, charge);

  // język spustu – chwyt.js obraca go przy strzale razem z palcem
  const trigger = new THREE.Group(); trigger.position.set(0, SPUST_OS[0], SPUST_OS[1]); g.add(trigger); mesh(G.spust, M.dark, trigger); trigger.userData.kat = SPUST_KAT;

  return {
    id: 'm4a1s', name: 'M4A1-S', hands: 'rifle', suppressed: true, group: g,
    parts: { mag, slide, trigger, charge },
    anchors: {
      gripR: V3(0, 0, 0),
      gripL: V3(0, 0.028, -0.29),
      muzzle: V3(0, BORE, MUZZLE_Z),
      sightRear: V3(0, SIGHT_Y, REAR_Z),
      sightFront: V3(0, SIGHT_Y, FRONT_Z),
      magWell: V3(0, 0.02, MAG_Z),
      ejectPort: V3(0.0195, 0.0835, -0.072),
      stockEnd: V3(0, 0.011, BUTT_Z),
    },
    boreY: BORE, flashScale: 0.3,
  };
}
