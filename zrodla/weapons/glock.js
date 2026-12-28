// Glock-18 – pistolet z polimerową ramą, model liczony w kodzie (kontrakt: SPEC.md). Początek układu = dłoń na chwycie, lufa w −Z, góra +Y.
// Ten sam styl co AK-47: prawdziwe proporcje i części, czyste kształty, kontur jak u postaci.
// Po zmianie kształtu chwytu albo kabłąka trzeba policzyć dłonie od nowa: narzedzia/chwyt-dloni.mjs glock
import { THREE, box, roundPoly, side, front, cyl, rbox, merged, placed, mesh, tusz, tuszGeo, nit, loft, V3 } from './_kit.js';

const BORE = 0.0405;
const SLIDE_TOP = 0.0555, SLIDE_BOT = 0.026;
const SIGHT_Y = 0.062, REAR_Z = 0.0415, FRONT_Z = -0.1155;
const SLIDE_REAR = 0.050, SLIDE_FRONT = -0.1245, MUZZLE_Z = -0.1252;
const TG = 0.2974, RAKE = Math.atan(TG);                       // pochylenie chwytu: dół cofnięty do tyłu
const zc = y => 0.003 - TG * y;                                 // oś środkowa chwytu na wysokości y
const GRIP_BOT = -0.0765;

let M = null, G = null;
function shared() {
  if (M) return;
  const mat = (color, roughness, metalness) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  M = { slide: mat(0x5a616d, 0.45, 0.36), frame: mat(0x3b4049, 0.62, 0.1), black: mat(0x0c0d10, 0.85, 0.1), jasny: mat(0xa3acb7, 0.36, 0.6),
    white: new THREE.MeshStandardMaterial({ color: 0xf2f2ee, metalness: 0, roughness: 0.5, emissive: 0x303030 }) };
  // zamek (rusza się przy strzale): bryły z konturem, czarne wstawki, jasne części, białe znaki
  const zamek = [], zCz = [], zJ = [], zW = [];
  // rama: bryły z konturem, stalowe drobiazgi, czarne wstawki, jasne części
  const rama = [], rSt = [], rCz = [], rJ = [];

  // ---------- zamek: lekko ścięte górne krawędzie, zaokrąglone końce (nie klocek) ----------
  const ZF = 0.0018, HW = 0.01275, SK = 0.0500, GW = 0.0098;    // fazka końców, połowa szerokości, początek skosu, połowa szerokości grzbietu
  zamek.push(placed(front(roundPoly([[-HW + ZF, SLIDE_BOT + ZF], [HW - ZF, SLIDE_BOT + ZF], [HW - ZF, SK], [GW - ZF * 0.6, SLIDE_TOP - ZF], [-GW + ZF * 0.6, SLIDE_TOP - ZF], [-HW + ZF, SK]], 0.0012, 2),
    SLIDE_REAR - SLIDE_FRONT, ZF), 0, 0, (SLIDE_REAR + SLIDE_FRONT) / 2));
  zamek.push(placed(rbox(0.0150, 0.0018, 0.164, 0.0008, 2), 0, SLIDE_TOP + 0.0003, -0.03675));                                    // lekko wypukły grzbiet
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 6; i++) zCz.push(placed(box(0.0012, 0.0170, 0.0017), sx * 0.01255, 0.0390, 0.0360 - i * 0.0046));        // nacięcia z tyłu
    for (let i = 0; i < 3; i++) zCz.push(placed(box(0.0012, 0.0170, 0.0017), sx * 0.01255, 0.0390, -0.098 - i * 0.0046));        // nacięcia z przodu
  }
  // okno wyrzutowe (prawa strona i prawy skos) z widoczną komorą
  zCz.push(placed(rbox(0.0016, 0.0095, 0.036, 0.0004, 2), 0.01240, 0.0440, -0.022));
  zCz.push(placed(rbox(0.0016, 0.0065, 0.036, 0.0004, 2), 0.01090, 0.0528, -0.022, 0, 0, 0.49));
  zJ.push(placed(rbox(0.0014, 0.0065, 0.019, 0.0005, 2), 0.01290, 0.0440, -0.0275));
  zamek.push(placed(rbox(0.0014, 0.0040, 0.0100, 0.0005, 2), 0.01290, 0.0440, 0.0025));                                           // pazur wyciągu
  // przełącznik ognia ciągłego (lewa strona, z tyłu)
  zCz.push(nit(0.0040, -0.01270, 0.0440, 0.0437));
  zJ.push(nit(0.0020, -0.01300, 0.0440, 0.0437));
  // wylot: lufa i żerdź sprężyny
  zJ.push(cyl(0.0072, -0.1238, -0.1256, 24).translate(0, BORE, 0));
  zCz.push(cyl(0.0043, -0.1250, -0.1259, 20).translate(0, BORE, 0), cyl(0.0030, -0.1240, -0.1250, 16).translate(0, BORE - 0.0112, 0));
  // przyrządy: muszka z kropką, szczerbinka z białymi kreskami
  zamek.push(placed(rbox(0.0030, 0.0068, 0.0075, 0.0006, 2), 0, SLIDE_TOP + 0.0032, FRONT_Z));
  zW.push(placed(new THREE.CylinderGeometry(0.00115, 0.00115, 0.0008, 12).rotateX(Math.PI / 2), 0, SIGHT_Y - 0.0027, FRONT_Z + 0.0041));
  zamek.push(placed(front([[-0.0075, SLIDE_TOP - 0.001], [0.0075, SLIDE_TOP - 0.001], [0.0075, SIGHT_Y], [0.0036, SIGHT_Y], [0.0036, 0.0587], [-0.0036, 0.0587], [-0.0036, SIGHT_Y], [-0.0075, SIGHT_Y]], 0.0085, 0.0006), 0, 0, REAR_Z));
  for (const x of [-0.0054, 0.0054]) zW.push(placed(box(0.0011, 0.0035, 0.0006), x, SIGHT_Y - 0.0018, REAR_Z + 0.0044));

  // ---------- rama: wąski szkielet, obły chwyt i cienki kabłąk ----------
  const gripPts = [[0.0470, 0.0265], [0.0475, 0.0170], [0.0385, 0.0070], [0.0320, -0.0040], [0.0440, -0.0420], [0.0513, GRIP_BOT], [0.0003, GRIP_BOT], [-0.0225, 0.0], [-0.0295, 0.0125], [-0.0345, 0.0265]];
  rama.push(side(roundPoly(gripPts, [0.003, 0.006, 0.012, 0.014, 0.03, 0.007, 0.0045, 0.014, 0.012, 0.004], 5), 0.0228, 0.0045));
  // chwyt o owalnym przekroju: poziome przekroje wzdłuż pochylonej rękojeści (przód i tył jak obrys szkieletu), najszerszy w połowie
  const zf = y => -0.0274 - 0.298 * y, zb = y => y > -0.042 ? 0.0356 - 0.3158 * y : 0.0400 - 0.2116 * y;
  const chw = (y, w, n = 2.7, kh = 1, dw = 0) => ({ y, z: (zf(y) + zb(y)) / 2, h: (zb(y) - zf(y)) / 2 * kh, w: w + dw, n, a: Math.PI / 2 });
  const CHW = [[0.003, 0.0122], [-0.008, 0.0136], [-0.022, 0.0145], [-0.038, 0.0148], [-0.054, 0.0146], [-0.068, 0.0143], [-0.0802, 0.0141]];
  rama.push(loft(CHW.map(([y, w]) => chw(y, w)), { r: 0.0035, segs: 36 }));
  rama.push(side([[-0.1210, 0.0255], [-0.1210, 0.0143], [-0.088, 0.0143], [-0.083, 0.0115], [-0.034, 0.0115], [-0.034, 0.0255]], 0.0218, 0.0025));   // przód ramy z szyną
  rama.push(side([[-0.0691, 0.0128], [-0.0691, -0.0082], [-0.0657, -0.0116], [-0.0255, -0.0116], [-0.0215, -0.0076], [-0.0215, 0.0128]], 0.0120, 0.0012,
    [[[-0.0669, 0.0098], [-0.0669, -0.0079], [-0.0639, -0.0104], [-0.0341, -0.0104], [-0.0311, -0.0079], [-0.0311, 0.0098]].reverse()]));   // cienki kabłąk (otwór w przeciwnym kierunku niż obrys)
  rCz.push(placed(box(0.0222, 0.0016, 0.0046), 0, 0.0121, -0.1000));                                                             // wycięcie szyny
  // ciemniejsze okładziny: ta sama obła bryła, odrobinę szersza i krótsza, więc wystaje tylko po bokach
  rCz.push(loft(CHW.slice(2, 6).map(([y, w]) => chw(y, w, 3, 0.62, 0.0005)), { r: 0.004, segs: 36 }));
  // spust z bezpiecznikiem, zwalniacz zamka, przycisk magazynka, zaczep rozbiórki, kołki
  // język spustu bliżej chwytu, tam gdzie sięga opuszka palca; osobna część: przy strzale cofa się razem z palcem (obrót wokół osi u góry, SPUST_OS)
  const spust = placed(side([[-0.0395, 0.0112], [-0.0355, 0.0112], [-0.0345, 0.002], [-0.0385, -0.0073], [-0.0438, -0.0066], [-0.0408, 0.0]], 0.0050, 0.0012), 0, -SPUST_OS[0], -SPUST_OS[1]);
  rSt.push(placed(side([[-0.010, 0.0235], [-0.038, 0.0235], [-0.0405, 0.0205], [-0.0385, 0.0170], [-0.011, 0.0170]], 0.0019, 0.0005), -0.0118, 0, 0));
  rSt.push(nit(0.0042, -0.0128, 0.0015, -0.0220, 0.0022));
  rSt.push(placed(rbox(0.0016, 0.0042, 0.011, 0.0006, 2), -0.0112, 0.0222, -0.0445));
  for (const sx of [-1, 1]) rJ.push(nit(0.0021, sx * 0.0111, 0.0215, -0.0915), nit(0.0019, sx * 0.0116, 0.0170, 0.0080));

  G = { zamek: merged(zamek), zCz: merged(zCz), zJ: merged(zJ), zW: merged(zW), zTusz: tuszGeo(zamek),
    rama: merged(rama), rSt: merged(rSt), rCz: merged(rCz), rJ: merged(rJ), rTusz: tuszGeo(rama) }; G.spust = spust;
  const mag = rbox(0.0232, 0.1005, 0.0302, 0.003, 3).translate(0, -0.05025, 0), st = rbox(0.0275, 0.0075, 0.0530, 0.003, 3).rotateX(RAKE).translate(0, -0.1041, 0);   // stopka pozioma jak dno chwytu
  G.mag = mag; G.magSt = st; G.magTusz = tuszGeo([mag, st]); G.magFollow = box(0.0206, 0.002, 0.0268).translate(0, 0.0005, 0);
}

const SPUST_OS = [0.016, -0.0375], SPUST_KAT = 0.24;   // oś języka spustu (y, z) i obrót przy strzale

export function build(opts = {}) {
  shared();
  const g = new THREE.Group();
  const slide = new THREE.Group(); g.add(slide);
  mesh(G.zamek, M.slide, slide); mesh(G.zCz, M.black, slide); mesh(G.zJ, M.jasny, slide); mesh(G.zW, M.white, slide); tusz(G.zTusz, slide);
  mesh(G.rama, M.frame, g); mesh(G.rSt, M.slide, g); mesh(G.rCz, M.black, g); mesh(G.rJ, M.jasny, g); tusz(G.rTusz, g);

  // magazynek: początek = środek góry w gnieździe, oś pochylona jak chwyt
  const mag = new THREE.Group(); mag.position.set(0, 0.02, zc(0.02)); mag.rotation.x = -RAKE; g.add(mag);
  mesh(G.mag, M.slide, mag); mesh(G.magSt, M.slide, mag); mesh(G.magFollow, M.jasny, mag); tusz(G.magTusz, mag);

  // język spustu – chwyt.js obraca go przy strzale razem z palcem
  const trigger = new THREE.Group(); trigger.position.set(0, SPUST_OS[0], SPUST_OS[1]); g.add(trigger); mesh(G.spust, M.slide, trigger); trigger.userData.kat = SPUST_KAT;

  return {
    id: 'glock', name: 'Glock-18', hands: 'pistol', suppressed: false, group: g,
    parts: { mag, slide, trigger },
    anchors: {
      gripR: V3(0, 0, 0),
      gripL: V3(-0.019, -0.04, zc(-0.04)),
      muzzle: V3(0, BORE, MUZZLE_Z),
      sightRear: V3(0, SIGHT_Y, REAR_Z),
      sightFront: V3(0, SIGHT_Y, FRONT_Z),
      magWell: V3(0, 0.02, zc(0.02)),
      ejectPort: V3(0.0128, 0.0445, -0.022),
      stockEnd: V3(0, 0.016, 0.0465),
    },
    boreY: BORE, flashScale: 0.6,
  };
}
