// Postać gry: Ziarek i jego skiny (ziarek.js, SKINY). Jedna budowa dla wszystkich: lobby, cele, bot, przeciwnicy z sieci i podium.
// Ruch (chód, bieg, kucanie, skok, trzymanie broni) jest ten sam co u gracza na mapie Test: gracz-ziarek.js.
// Upadek po śmierci i emotki steruje niewidoczny szkielet z index.html (makeBean): Ziarek przejmuje z niego kierunki rąk, nóg i tułowia.
import * as THREE from 'three';
import { nowyZiarek, ustawSkin } from './ziarek.js';
import { zbudujGracza } from './gracz-ziarek.js';
import { CIALO } from './ruch.js';

// Wszystkie postacie w grze mają 1,62 m (tyle samo co gracz na mapie Test i stojące postacie z bohater.js).
// Strefy trafień i wysokość oczu liczone są do tego wzrostu: w index.html przez WZR, na serwerze przez K w mecz.mjs.
// DIM to wymiary niewidocznego szkieletu z index.html (upadek, emotki): daje tylko kierunki kończyn, więc zostaje w dawnych wymiarach.
export const DIM = { hip: 0.66, legX: 0.096, neck: 1.155, shoulder: [0.272, 1.082, 0.008] };
const MODEL = 0.9, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const { damp, clamp } = THREE.MathUtils;

// ubiera szkielet w Ziarka; dopisuje do root.userData: mats (błysk, wygaszanie, poświata), hits (bryły trafień), holder (uchwyt broni), skin(id) i ruch(o, dt)
// duzy: postać w meczu (przeciwnik, ciało po śmierci) jest większa (CIALO w ruch.js), krępa i mocniej obrysowana, żeby było ją dobrze widać z daleka; w lobby zostaje smukła
export function ubierz(root, gasnie, skin, duzy) {
  const SX = duzy ? CIALO.szer : 1, SY = duzy ? CIALO.wys : 1;
  const ud = root.userData, H = zbudujGracza(nowyZiarek({ bezKosci: true, skin, krepy: duzy })), B = H.bones, tilt = H.root.children[0], { mat, obrys, twarz, swiatlo } = H.czesci, pel0 = B.pelvis.position.clone();
  const skala = new THREE.Group(); skala.scale.set(SX, SY, SX); skala.add(H.root); root.add(skala); H.rest();
  const jasniej = duzy ? 0.035 : 0;                                  // przeciwnik nie ginie w cieniu
  // materiał od razu „przezroczysty” (przy kryciu 1 wygląda tak samo), więc ciało gaśnie bez kompilacji nowego shadera w trakcie walki
  if (gasnie) { mat.transparent = obrys.material.transparent = true; mat.forceSinglePass = true; }
  for (const o of [H.czesci.skin, obrys, twarz]) o.userData.beanPart = true;
  // poza kadrem nie rysujemy; kula z zapasem na wymach rąk, skok i upadek (jednostki modelu)
  for (const o of [H.czesci.skin, obrys]) { o.boundingSphere = new THREE.Sphere(V(0, 0.9, 0), 2.2); o.frustumCulled = true; }
  const S = { emissive: new THREE.Color(0, 0, 0), opacity: 1, userData: { U: { uRim: { value: 0 } } } };
  Object.assign(ud, { mats: { skin: S }, hits: H.hits, holder: H.holder, skin: (id) => ustawSkin(H, id), tryb: 'lalka', zk: H });   // zk: szkielet dla upadku całego ciała (upadek.js)

  // ---- lalka: kierunki kończyn ze szkieletu z index.html ----
  const q1 = Q(), q2 = Q(), q3 = Q(), qi = Q(), a = V(), kosci = Object.values(B).filter((b) => !/_pol_/.test(b.name)), zdj = kosci.map(Q), zdjP = V(), zdjT = V(), zdjQ = Q(); let byl = 'lalka', t0 = -1e9;
  const celuj = (bone, rodzic, dir) => { bone.quaternion.setFromUnitVectors(bone.userData.oś, a.copy(dir).applyQuaternion(qi.copy(rodzic).invert()).normalize()); };
  const d = V();
  function lalka() {
    if (byl !== 'lalka') { byl = 'lalka'; t0 = performance.now(); kosci.forEach((b, i) => zdj[i].copy(b.quaternion)); zdjP.copy(B.pelvis.position); zdjT.copy(tilt.position); zdjQ.copy(tilt.quaternion); }
    H.rest(); H.root.position.set(0, 0, 0); H.root.rotation.set(0, 0, 0); tilt.position.set(0, 0, 0); tilt.quaternion.identity();
    const pq = ud.pelvis.quaternion, tq = ud.torso.quaternion; B.pelvis.position.copy(pel0); B.pelvis.position.y += ud.upper.position.y / MODEL;
    B.pelvis.quaternion.copy(pq); B.spine_01.quaternion.copy(qi.copy(pq).invert()).multiply(tq);
    ud.legs.forEach((l, i) => { const s = l.position.x > 0 ? '_r' : '_l', { hip, knee } = l.userData; q1.copy(pq).multiply(hip.quaternion); celuj(B['thigh' + s], pq, d.set(0, -1, 0).applyQuaternion(q1));
      q2.copy(pq).multiply(B['thigh' + s].quaternion); q1.multiply(knee.quaternion); celuj(B['calf' + s], q2, d.set(0, -1, 0).applyQuaternion(q1)); });
    for (const r of ud.arms) { const s = r.userData.def.side > 0 ? '_r' : '_l', { b1, b2 } = r.userData; q1.copy(tq).multiply(r.quaternion).multiply(b1.quaternion); celuj(B['upperarm' + s], tq, d.set(0, 0, 1).applyQuaternion(q1));
      q3.copy(tq).multiply(B['upperarm' + s].quaternion); q1.multiply(b2.quaternion); celuj(B['lowerarm' + s], q3, d.set(0, 0, 1).applyQuaternion(q1)); }
    const k = (performance.now() - t0) / 160;                       // z biegu w upadek albo emotkę przechodzi płynnie
    if (k < 1) { const e = k * k * (3 - 2 * k); kosci.forEach((b, i) => b.quaternion.copy(q1.copy(zdj[i]).slerp(b.quaternion, e))); B.pelvis.position.lerpVectors(zdjP, a.copy(B.pelvis.position), e); tilt.position.copy(zdjT).multiplyScalar(1 - e); tilt.quaternion.copy(zdjQ).slerp(q2.identity(), e); }
  }

  // ---- lobby: swobodne stanie. Ciężar na jednej nodze, druga luźno ugięta z przodu; co kilkanaście sekund ciężar przechodzi na drugą nogę i wraca. Stopy cały czas stoją w miejscu. ----
  // Jednostki modelu, przód postaci to -z, prawa strona to +x. ud.czas = zegar lobby.
  const NOGI = [['_r', 1, 0.118, 0.022, -0.20], ['_l', -1, -0.150, -0.075, 0.40]].map(([s, k, x, z, fi]) => { const t = B['thigh' + s], c = B['calf' + s], f = B['foot' + s];
    return { s, t, c, f, p: B['ball' + s], fi, bio: t.position.clone(), l1: c.position.length(), l2: f.position.length(), cel: V(x, pel0.y + t.position.y + c.position.y + f.position.y, pel0.z + t.position.z + c.position.z + f.position.z + z) }; });
  const RECE = [['_r', 1, -0.03, -0.605, 0.24, -0.35], ['_l', -1, 0, -0.585, 0.32, -0.35]].map(([s, k, x, z, lok, skr]) => ({ s, k, x, z, lok, skr, cl: B['clavicle' + s], up: B['upperarm' + s], lo: B['lowerarm' + s], ha: B['hand' + s], oś: B['hand' + s].position.clone().normalize() }));
  const PALCE = { index: [-0.16, -0.26, -0.16], middle: [-0.24, -0.34, -0.20], ring: [-0.32, -0.40, -0.24], pinky: [-0.38, -0.44, -0.26] };
  const OY = V(0, 1, 0), OX = V(1, 0, 0), eu = new THREE.Euler(), kl = Q(), qy = Q(), bio = V(), kier = V(), pol = V(), kol = V(), osL = V(), st = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
  const odcinek = (bone, rodzic, fi, dir, out) => { qy.setFromAxisAngle(OY, fi); out.setFromUnitVectors(osL.copy(bone.userData.oś).applyQuaternion(qy), dir).multiply(qy); bone.quaternion.copy(rodzic).invert().multiply(out); };
  // miejsca stóp w swobodnym staniu, dla przejść w lobby (spacer.js); ud.krok to poza kroku z planu przejścia, bez niego postać po prostu stoi
  ud.stopy = { _r: [NOGI[0].cel.x, NOGI[0].cel.z, NOGI[0].fi], _l: [NOGI[1].cel.x, NOGI[1].cel.z, NOGI[1].fi] };
  const PAL = 0.105, PAL_Y = 0.03, PIETA = 0.05, stp = { x: 0, y: 0, z: 0, fi: 0, pit: 0 };                // od kostki do nasady palców i do pięty (jednostki kości)
  function stawStope(n, kr) {                                                                             // gdzie jest kostka: stopa obraca się na palcach albo na pięcie
    if (!kr) { stp.x = n.cel.x; stp.y = n.cel.y; stp.z = n.cel.z; stp.fi = n.fi; stp.pit = 0; return stp; }
    const f = kr.stopy[n.s], a = f.pit, os = a < 0 ? PAL : -PIETA, oy = a < 0 ? PAL_Y : 0, c = Math.cos(a), si = Math.sin(a), w = n.cel.y - oy, przod = os - os * c - w * si;
    stp.x = f.x - Math.sin(f.fi) * przod; stp.z = f.z - Math.cos(f.fi) * przod; stp.y = oy - os * si + w * c + f.h; stp.fi = f.fi; stp.pit = a; return stp;
  }
  function stoi(t) {
    const kr = ud.krok, mk = kr ? kr.k : 0;
    H.rest(); H.root.position.set(0, 0, 0); H.root.rotation.set(0, 0, 0); tilt.position.set(0, 0, 0); tilt.quaternion.identity();
    const c = t % 26, przejscie = st((c - 13) / 2.4) - st((c - 21) / 2.4), w0 = 1 - 1.75 * przejscie + 0.05 * Math.sin(t * 0.53) + 0.03 * Math.sin(t * 0.91 + 1), w = kr ? w0 + (kr.w - w0) * mk : w0;      // w: 1 = ciężar na prawej nodze, -1 = na lewej
    const od = Math.sin(t * 1.55), wd = 0.5 + 0.5 * od, ch = Math.sin(t * 0.67), roz = 0.6 * Math.sin(t * 0.31) + 0.4 * Math.sin(t * 0.47 + 2);
    B.pelvis.rotation.set(0.015, -0.03 - 0.07 * w, 0.062 * w); B.spine_01.rotation.set(0.035, 0.02 * w, -0.045 * w); B.spine_02.rotation.set(0.012 * od, 0.035 * w, -0.040 * w); B.spine_03.rotation.set(-0.035 + 0.020 * od, 0.045 * w, -0.022 * w + 0.004 * ch);
    B.neck_01.rotation.set(-0.045 - 0.012 * od, 0.03 * roz, 0.012 * w); B.head.rotation.set(0.045 - 0.014 * od + 0.012 * ch, 0.02 + 0.07 * roz, 0.050 * w - 0.012 * roz);
    if (kr) { const g = kr.g * mk; B.pelvis.rotation.y += 0.10 * g; B.pelvis.rotation.x -= 0.02 * mk; B.spine_01.rotation.x -= 0.045 * mk; B.spine_01.rotation.y -= 0.05 * g; B.spine_02.rotation.y -= 0.07 * g; B.spine_03.rotation.y -= 0.06 * g;
      B.neck_01.rotation.y += kr.glowa * 0.42 + 0.03 * g; B.head.rotation.y += kr.glowa * 0.5 + 0.03 * g; B.neck_01.rotation.x += 0.03 * mk; }
    // biodra tak wysoko, jak pozwala prawie wyprostowana noga podporowa (łagodne minimum z obu nóg)
    const x = 0.012 + 0.044 * w, z = pel0.z - 0.012; let suma = 0; const tw = 0.006 + 0.008 * mk;
    for (const n of NOGI) { bio.copy(n.bio).applyQuaternion(B.pelvis.quaternion); const L = (n.l1 + n.l2) * 0.993, p = stawStope(n, kr), dx = x + bio.x - p.x, dz = z + bio.z - p.z; suma += Math.exp(-(p.y + Math.sqrt(L * L - dx * dx - dz * dz) - bio.y - pel0.y) / tw); }
    if (kr) suma += Math.exp(-(0.035 - 0.068 * mk) / tw);                                           // w marszu biodra jadą równo, trochę niżej niż w staniu: kolana zostają lekko ugięte
    B.pelvis.position.set(x, pel0.y - tw * Math.log(suma) - 0.004 * przejscie * (1 - przejscie), z);
    for (const n of NOGI) {
      bio.copy(n.bio).applyQuaternion(B.pelvis.quaternion).add(B.pelvis.position); const p = stawStope(n, kr), fi = p.fi; kier.set(p.x, p.y, p.z).sub(bio); const L = Math.min(kier.length(), (n.l1 + n.l2) * 0.999), u = (n.l1 * n.l1 - n.l2 * n.l2 + L * L) / (2 * L); kier.normalize();
      pol.set(-Math.sin(fi * 0.8), 0, -Math.cos(fi * 0.8)); pol.addScaledVector(kier, -pol.dot(kier)).normalize(); kol.copy(bio).addScaledVector(kier, u).addScaledVector(pol, Math.sqrt(Math.max(0, n.l1 * n.l1 - u * u)));
      odcinek(n.t, B.pelvis.quaternion, fi * 0.6, a.copy(kol).sub(bio).normalize(), q1); odcinek(n.c, q1, fi * 0.8, a.set(p.x, p.y, p.z).sub(kol).normalize(), q2); n.f.quaternion.copy(q2).invert().multiply(qy.setFromAxisAngle(OY, fi)); if (kr) { n.f.quaternion.multiply(qy.setFromAxisAngle(OX, p.pit)); if (p.pit < 0) n.p.quaternion.multiply(qy.setFromAxisAngle(OX, -p.pit * 0.8)); }
    }
    // ręce wiszą pionowo niezależnie od pochylenia barków, lekko bujają się z oddechem i przenoszeniem ciężaru
    kl.copy(B.pelvis.quaternion).multiply(B.spine_01.quaternion).multiply(B.spine_02.quaternion).multiply(B.spine_03.quaternion);
    for (const r of RECE) {
      const buj = 0.018 * Math.sin(t * 0.67 - 0.7 + r.k * 0.4) - (kr ? 0.30 * r.k * kr.r * mk : 0); r.cl.rotation.set(0, 0, (0.012 * wd - 0.03) * r.k); q1.copy(kl).multiply(r.cl.quaternion);
      q2.setFromEuler(eu.set(r.x + buj, 0, (r.z + 0.012 * wd + 0.07 * mk) * r.k - 0.02 * w)); r.up.quaternion.copy(q1).invert().multiply(q2);
      r.lo.quaternion.setFromEuler(eu.set(r.lok + 0.6 * buj, 0, -0.05 * r.k)).multiply(q3.setFromAxisAngle(r.oś, r.skr * r.k)); r.ha.rotation.set(0.05, 0, -0.07 * r.k);
      for (const f in PALCE) PALCE[f].forEach((v, i) => B[`${f}_0${i + 1}${r.s}`].rotation.set(0, 0, v * r.k));
    }
  }

  // ---- ruch: prędkość z samej zmiany pozycji, więc działa tak samo dla bota i dla graczy z serwera ----
  const p = { pos: V(), vel: V(), yaw: 0, pitch: 0, stepOff: 0, slide: 0, slideK: 0, air: 0, onGround: true, crouch: 0, land: 0, ads: 0, walkPhase: 0, tvr: 25, tvx: 0, tvz: 0 }, byla = V(), v = V(); let jest = false, czas = 0;
  ud.predkosc = () => (performance.now() - czas < 250 ? p.vel : null);   // pęd postaci w chwili śmierci (upadek.js)
  const lewa = (inst) => (uk, out) => { out.copy(inst.gripLTP || inst.gripL); inst.group.localToWorld(out); return uk.worldToLocal(out); };
  // o: {gun, pitch, crouch, air, slide, celuje, y, z, rx, rz, dod}
  ud.ruch = (o, dt) => {
    if (!(dt > 0) || !o.gun) return; const g = o.gun.group, t = performance.now(); if (g.parent !== H.holder) H.holder.add(g);
    p.pos.set(root.position.x / SX, root.position.y / SY, root.position.z / SX); v.copy(p.pos).sub(byla).divideScalar(dt); if (!jest || t - czas > 400 || p.pos.distanceTo(byla) > 1.2) { v.set(0, 0, 0); p.vel.set(0, 0, 0); jest = true; } byla.copy(p.pos); czas = t;
    p.air = clamp(o.air || 0, 0, 1); p.onGround = p.air < 0.3; if (p.onGround) v.y = 0;
    const hv = Math.hypot(v.x, v.z), staje = hv < 0.5 * Math.hypot(p.vel.x, p.vel.z); for (const k of ['x', 'y', 'z']) p.vel[k] = damp(p.vel[k], v[k], p.tvr, dt); if (Math.hypot(p.vel.x, p.vel.z) < 0.03) p.vel.x = p.vel.z = 0;
    p.tvx = staje ? 0 : p.vel.x; p.tvz = staje ? 0 : p.vel.z; p.yaw = root.rotation.y; p.pitch = clamp(o.pitch || 0, -1.2, 1.2); p.crouch = o.crouch || 0; p.slideK = o.slide || 0; p.slide = p.slideK > 0.5 ? 1 : 0; p.ads = damp(p.ads, o.celuje ? 0.6 : 0, 8, dt);
    // poza liczy się w świecie bez skali i bez rodzica (metry modelu), potem wraca pod szkielet postaci
    const rodzic = H.root.parent; H.root.parent = null; tilt.position.set(0, 0, 0); tilt.quaternion.identity(); B.pelvis.position.copy(pel0);
    const lz = lewa(o.gun), dod = o.dod;   // dod: oglądanie broni u innego gracza (index.html inspPoza)
    H.pose(p, { inst: o.gun, celuje: !!o.celuje, x: 0, y: o.y || 0, z: o.z || 0, rx: o.rx || 0, rz: o.rz || 0, po: dod && dod.po }, dod ? (uk, out) => dod.lewa(uk, out, lz) : lz, dt); H.root.parent = rodzic; H.root.position.set(0, 0, 0); H.root.rotation.set(0, 0, 0);
    const h = ud.hr; if (h && h.on) { tilt.rotation.set(h.x * 0.5, h.y * 0.5, h.z * 0.5); tilt.position.y = -h.dip * 0.5; }   // szarpnięcie po trafieniu (ragdoll.js)
    ud.tryb = byl = 'ruch';
  };

  // przed każdym rysowaniem: poza lalki (upadek, emotki, lobby) i kolory
  const licz = H.root.updateMatrixWorld;
  H.root.updateMatrixWorld = function (f) {
    // podczas upadku kości ustawia fizyka całego ciała (upadek.js)
    if (ud.luz) stoi(ud.czas || 0); else if (ud.rd && ud.rd.up) { /* nic */ } else if (ud.rd && ud.rd.on || ud.tryb !== 'ruch') lalka();
    const e = S.emissive, r = S.userData.U.uRim.value * 0.22; mat.emissive.setRGB(swiatlo[0] + jasniej + e.r + r, swiatlo[1] + jasniej + e.g + r * 0.8, swiatlo[2] + jasniej + e.b + r * 0.35);
    if (gasnie) { mat.opacity = twarz.material.opacity = S.opacity; const k = Math.max(0, 1 - (1 - S.opacity) * 4); obrys.material.opacity = k; obrys.visible = k > 0;
      if (H.dodatki) for (const n in H.dodatki) { const d = H.dodatki[n]; d.siatka.material.opacity = S.opacity; d.kontur.material.opacity = k; d.kontur.visible = d.jest && k > 0; } }   // kontur znika pierwszy, żeby nie prześwitywał przez ciało
    return licz.call(this, f);
  };
}
