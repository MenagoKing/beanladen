// USP-S – pistolet z tłumikiem i wysokimi przyrządami, model liczony w kodzie (kontrakt: SPEC.md). Początek układu = dłoń na chwycie, lufa w −Z, góra +Y.
// Ten sam styl co AK-47: prawdziwe proporcje i części, czyste kształty, kontur jak u postaci.
// Po zmianie kształtu chwytu albo kabłąka trzeba policzyć dłonie od nowa: narzedzia/chwyt-dloni.mjs usps
import { THREE, box, roundPoly, side, front, lathe, cyl, rbox, merged, placed, mesh, tusz, tuszGeo, nit, loft, V3 } from './_kit.js';

const BORE = 0.0415;
const SLIDE_TOP = 0.0565, SLIDE_BOT = 0.027;
const SIGHT_Y = 0.0685, REAR_Z = 0.0455, FRONT_Z = -0.1235;
const SLIDE_REAR = 0.052, SLIDE_FRONT = -0.1295;
const SUPP_FRONT = -0.325;
const TG = 0.3, RAKE = Math.atan(TG), GRIP_BOT = -0.0735;
const zc = y => 0.003 - TG * y;                                 // oś środkowa chwytu na wysokości y

let M = null, G = null;
function shared() {
  if (M) return;
  const mat = (color, roughness, metalness) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  M = { slide: mat(0x5b626e, 0.45, 0.36), frame: mat(0x3e434d, 0.62, 0.1), supp: mat(0x4b525d, 0.42, 0.4), black: mat(0x0c0d10, 0.85, 0.1), jasny: mat(0xa3acb7, 0.36, 0.6),
    white: new THREE.MeshStandardMaterial({ color: 0xf2f2ee, metalness: 0, roughness: 0.5, emissive: 0x303030 }) };
  // zamek (rusza się przy strzale): bryły z konturem, czarne wstawki, jasne części, białe znaki
  const zamek = [], zCz = [], zJ = [], zW = [];
  // rama: bryły z konturem, stalowe drobiazgi, czarne wstawki, jasne części
  const rama = [], rSt = [], rCz = [], rJ = [];

  // ---------- zamek: przekrój ze ściętymi górnymi krawędziami (nie klocek), zaokrąglone końce ----------
  const ZF = 0.002, HW = 0.0131, SK = 0.0468, GW = 0.0080;      // fazka końców, połowa szerokości, początek skosu, połowa szerokości grzbietu
  zamek.push(placed(front(roundPoly([[-HW + ZF, SLIDE_BOT + ZF], [HW - ZF, SLIDE_BOT + ZF], [HW - ZF, SK], [GW - ZF * 0.6, SLIDE_TOP - ZF], [-GW + ZF * 0.6, SLIDE_TOP - ZF], [-HW + ZF, SK]], 0.0012, 2),
    SLIDE_REAR - SLIDE_FRONT, ZF), 0, 0, (SLIDE_REAR + SLIDE_FRONT) / 2));
  zamek.push(placed(rbox(0.0125, 0.0018, 0.160, 0.0008, 2), 0, SLIDE_TOP + 0.0003, -0.034));                                     // grzbiet
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 6; i++) zCz.push(placed(box(0.0012, 0.0140, 0.0017), sx * 0.01290, 0.0388, 0.0390 - i * 0.0046));         // nacięcia z tyłu
    for (let i = 0; i < 3; i++) zCz.push(placed(box(0.0012, 0.0140, 0.0017), sx * 0.01290, 0.0388, -0.099 - i * 0.0046));        // nacięcia z przodu
  }
  // okno wyrzutowe (prawa strona i prawy skos) z widoczną komorą
  zCz.push(placed(rbox(0.0016, 0.0100, 0.040, 0.0004, 2), 0.01270, 0.0415, -0.022));
  zCz.push(placed(rbox(0.0016, 0.0100, 0.040, 0.0004, 2), 0.01030, 0.0517, -0.022, 0, 0, 0.49));
  zJ.push(placed(rbox(0.0014, 0.0068, 0.021, 0.0005, 2), 0.01320, 0.0415, -0.0280));
  zamek.push(placed(rbox(0.0014, 0.0042, 0.0105, 0.0005, 2), 0.01320, 0.0415, 0.0050));                                          // pazur wyciągu
  // wysokie przyrządy (ponad tłumikiem): muszka z kropką, szczerbinka z białymi kreskami
  zamek.push(placed(rbox(0.0052, 0.0042, 0.011, 0.0008, 2), 0, SLIDE_TOP + 0.0016, FRONT_Z));
  zamek.push(placed(rbox(0.0028, 0.0098, 0.0072, 0.0006, 2), 0, SLIDE_TOP + 0.0069, FRONT_Z));
  zW.push(placed(new THREE.CylinderGeometry(0.00125, 0.00125, 0.0008, 12).rotateX(Math.PI / 2), 0, SIGHT_Y - 0.0028, FRONT_Z + 0.0044));
  zamek.push(placed(front([[-0.0084, SLIDE_TOP - 0.001], [0.0084, SLIDE_TOP - 0.001], [0.0084, SIGHT_Y], [0.0039, SIGHT_Y], [0.0039, 0.0646], [-0.0039, 0.0646], [-0.0039, SIGHT_Y], [-0.0084, SIGHT_Y]], 0.0095, 0.0007), 0, 0, REAR_Z));
  for (const x of [-0.0062, 0.0062]) zW.push(placed(box(0.0012, 0.004, 0.0006), x, SIGHT_Y - 0.002, REAR_Z + 0.0049));

  // ---------- lufa gwintowana (stoi w miejscu) ----------
  rSt.push(cyl(0.0079, -0.120, -0.156, 24).translate(0, BORE, 0));
  rJ.push(lathe([[0.0086, -0.1300], [0.0118, -0.1300], [0.0118, -0.1322], [0.0086, -0.1322]], 24).translate(0, BORE, 0));

  // ---------- rama: wąski szkielet, obły chwyt i cienki kabłąk ----------
  const gripPts = [[0.0490, 0.0275], [0.0495, 0.0180], [0.0400, 0.0070], [0.0330, -0.0040], [0.0450, -0.0420], [0.0550, GRIP_BOT], [0.0005, GRIP_BOT], [-0.024, 0.0], [-0.0315, 0.0125], [-0.0355, 0.0275]];
  rama.push(side(roundPoly(gripPts, [0.003, 0.006, 0.012, 0.014, 0.03, 0.006, 0.0045, 0.015, 0.012, 0.004], 5), 0.0236, 0.0048));
  // chwyt o owalnym przekroju: poziome przekroje wzdłuż pochylonej rękojeści (przód i tył jak obrys szkieletu), najszerszy w połowie
  const zf = y => -0.0293 - 0.3333 * y, zb = y => 0.0369 - 0.317 * y;
  const chw = (y, w, n = 2.7, kh = 1, dw = 0) => ({ y, z: (zf(y) + zb(y)) / 2, h: (zb(y) - zf(y)) / 2 * kh, w: w + dw, n, a: Math.PI / 2 });
  const CHW = [[0.003, 0.0126], [-0.008, 0.0141], [-0.022, 0.0150], [-0.038, 0.0153], [-0.054, 0.0150], [-0.068, 0.0147], [-0.0775, 0.0145]];
  rama.push(loft(CHW.map(([y, w]) => chw(y, w)), { r: 0.0035, segs: 36 }));
  rama.push(side([[-0.1245, 0.0262], [-0.1245, 0.0152], [-0.092, 0.0152], [-0.087, 0.0122], [-0.036, 0.0122], [-0.036, 0.0262]], 0.0225, 0.0025));   // przód ramy z szyną
  rama.push(side([[-0.0721, 0.0132], [-0.0721, -0.0095], [-0.0685, -0.0131], [-0.0245, -0.0131], [-0.0195, -0.0085], [-0.0195, 0.0132]], 0.0125, 0.0012,
    [[[-0.0699, 0.0102], [-0.0699, -0.0089], [-0.0669, -0.0119], [-0.0341, -0.0119], [-0.0311, -0.0089], [-0.0311, 0.0102]].reverse()]));   // cienki kabłąk (otwór w przeciwnym kierunku niż obrys)
  for (const z of [-0.116, -0.102]) rCz.push(placed(box(0.0229, 0.0016, 0.0046), 0, 0.0128, z));                                 // wycięcia szyny
  // ciemniejsze okładziny: ta sama obła bryła, odrobinę szersza i krótsza, więc wystaje tylko po bokach
  rCz.push(loft(CHW.slice(2, 6).map(([y, w]) => chw(y, w, 3, 0.62, 0.0005)), { r: 0.004, segs: 36 }));
  // kurek, spust, dźwignia bezpiecznika, zwalniacz zamka, zwalniacz magazynka, kołek
  rSt.push(side([[0.0500, 0.0540], [0.0560, 0.0555], [0.0605, 0.0520], [0.0595, 0.0470], [0.0550, 0.0460], [0.0530, 0.0300], [0.0480, 0.0300]], 0.0072, 0.0014));
  // język spustu bliżej chwytu, tam gdzie sięga opuszka palca; osobna część: przy strzale cofa się razem z palcem (obrót wokół osi u góry, SPUST_OS)
  const spust = placed(side([[-0.041, 0.0118], [-0.037, 0.0118], [-0.036, 0.0025], [-0.040, -0.0085], [-0.045, -0.0078], [-0.042, 0.0]], 0.0050, 0.0012), 0, -SPUST_OS[0], -SPUST_OS[1]);
  rSt.push(placed(side([[0.040, 0.0245], [0.018, 0.0245], [0.0135, 0.0190], [0.0170, 0.0135], [0.038, 0.0160]], 0.0026, 0.0007), -0.0124, 0, 0));
  rSt.push(placed(side([[-0.008, 0.025], [-0.044, 0.025], [-0.0465, 0.0215], [-0.044, 0.0180], [-0.009, 0.0180]], 0.002, 0.0005), -0.0122, 0, 0));
  rSt.push(placed(new THREE.CylinderGeometry(0.0044, 0.0044, 0.0285, 16).rotateZ(Math.PI / 2), 0, 0.0005, -0.0235));
  for (const sx of [-1, 1]) rJ.push(nit(0.0022, sx * 0.0114, 0.0222, -0.0945));

  // ---------- tłumik ----------
  const supp = [lathe([[0, -0.150], [0.0100, -0.150], [0.0136, -0.152], [0.0155, -0.158], [0.0155, -0.172], [0.0146, -0.1735], [0.0146, -0.1775], [0.0155, -0.179], [0.0155, -0.189], [0.0146, -0.1905],
    [0.0146, -0.1945], [0.0155, -0.196], [0.0155, -0.314], [0.0144, -0.321], [0.0126, SUPP_FRONT], [0, SUPP_FRONT]], 36).translate(0, BORE, 0)];
  rCz.push(cyl(0.0048, SUPP_FRONT + 0.0005, SUPP_FRONT - 0.0006, 20).translate(0, BORE, 0));

  G = { zamek: merged(zamek), zCz: merged(zCz), zJ: merged(zJ), zW: merged(zW), zTusz: tuszGeo(zamek),
    rama: merged(rama), rSt: merged(rSt), rCz: merged(rCz), rJ: merged(rJ), supp: merged(supp), rTusz: tuszGeo([...rama, ...supp]) }; G.spust = spust;
  const mag = rbox(0.0238, 0.0985, 0.0308, 0.003, 3).translate(0, -0.04925, 0), st = rbox(0.0282, 0.0075, 0.0560, 0.003, 3).rotateX(RAKE).translate(0, -0.1021, -0.0015);   // stopka pozioma jak dno chwytu, z podpórką palca
  G.mag = mag; G.magSt = st; G.magTusz = tuszGeo([mag, st]); G.magFollow = box(0.021, 0.002, 0.0272).translate(0, 0.0005, 0);
}

const SPUST_OS = [0.016, -0.039], SPUST_KAT = 0.24;   // oś języka spustu (y, z) i obrót przy strzale

export function build(opts = {}) {
  shared();
  const g = new THREE.Group();
  const slide = new THREE.Group(); g.add(slide);
  mesh(G.zamek, M.slide, slide); mesh(G.zCz, M.black, slide); mesh(G.zJ, M.jasny, slide); mesh(G.zW, M.white, slide); tusz(G.zTusz, slide);
  // rama, lufa i tłumik stoją w miejscu
  mesh(G.rama, M.frame, g); mesh(G.rSt, M.slide, g); mesh(G.rCz, M.black, g); mesh(G.rJ, M.jasny, g); mesh(G.supp, M.supp, g); tusz(G.rTusz, g);

  // magazynek: początek = środek góry w gnieździe, oś pochylona jak chwyt
  const mag = new THREE.Group(); mag.position.set(0, 0.02, zc(0.02)); mag.rotation.x = -RAKE; g.add(mag);
  mesh(G.mag, M.slide, mag); mesh(G.magSt, M.slide, mag); mesh(G.magFollow, M.jasny, mag); tusz(G.magTusz, mag);

  // język spustu – chwyt.js obraca go przy strzale razem z palcem
  const trigger = new THREE.Group(); trigger.position.set(0, SPUST_OS[0], SPUST_OS[1]); g.add(trigger); mesh(G.spust, M.slide, trigger); trigger.userData.kat = SPUST_KAT;

  return {
    id: 'usps', name: 'USP-S', hands: 'pistol', suppressed: true, group: g,
    parts: { mag, slide, trigger },
    anchors: {
      gripR: V3(0, 0, 0),
      gripL: V3(-0.0195, -0.04, zc(-0.04)),
      muzzle: V3(0, BORE, SUPP_FRONT),
      sightRear: V3(0, SIGHT_Y, REAR_Z),
      sightFront: V3(0, SIGHT_Y, FRONT_Z),
      magWell: V3(0, 0.02, zc(0.02)),
      ejectPort: V3(0.0132, 0.0440, -0.022),
      stockEnd: V3(0, 0.016, 0.0495),
    },
    boreY: BORE, flashScale: 0.25,
  };
}
