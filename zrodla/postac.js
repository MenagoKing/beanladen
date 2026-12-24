// Postać gry: Ziarek. Jeden wygląd dla wszystkich: lobby, cele, bot, przeciwnicy z sieci i podium.
// Ruch (chód, bieg, kucanie, skok, trzymanie broni) jest ten sam co u gracza na mapie Test: gracz-ziarek.js.
// Upadek po śmierci i emotki steruje niewidoczny szkielet z index.html (makeBean): Ziarek przejmuje z niego kierunki rąk, nóg i tułowia.
import * as THREE from 'three';
import { nowyZiarek } from './ziarek.js';
import { zbudujGracza } from './gracz-ziarek.js';

// wymiary szkieletu: strefy trafień liczy serwer (głowa od 1,12 m, tułów, nogi), a Ziarek ma w meczu 1,5 m, żeby się w nich mieścił
export const DIM = { hip: 0.66, legX: 0.096, neck: 1.155, shoulder: [0.272, 1.082, 0.008] };
const SKALA = 1.5 / 1.62, MODEL = 0.9, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const { damp, clamp } = THREE.MathUtils;

// ubiera szkielet w Ziarka; dopisuje do root.userData: mats (błysk, wygaszanie, poświata), hits (bryły trafień), holder (uchwyt broni) i ruch(o, dt)
export function ubierz(root, gasnie) {
  const ud = root.userData, H = zbudujGracza(nowyZiarek({ bezKosci: true })), B = H.bones, tilt = H.root.children[0], { mat, obrys, twarz, swiatlo } = H.czesci, pel0 = B.pelvis.position.clone();
  const skala = new THREE.Group(); skala.scale.setScalar(SKALA); skala.add(H.root); root.add(skala); H.rest();
  // materiał od razu „przezroczysty” (przy kryciu 1 wygląda tak samo), więc ciało gaśnie bez kompilacji nowego shadera w trakcie walki
  if (gasnie) { mat.transparent = obrys.material.transparent = true; mat.forceSinglePass = true; }
  for (const o of [H.czesci.skin, obrys, twarz]) o.userData.beanPart = true;
  // poza kadrem nie rysujemy; kula z zapasem na wymach rąk, skok i upadek (jednostki modelu)
  for (const o of [H.czesci.skin, obrys]) { o.boundingSphere = new THREE.Sphere(V(0, 0.9, 0), 2.2); o.frustumCulled = true; }
  const S = { emissive: new THREE.Color(0, 0, 0), opacity: 1, userData: { U: { uRim: { value: 0 } } } };
  Object.assign(ud, { mats: { skin: S }, hits: H.hits, holder: H.holder, tryb: 'lalka' });

  // ---- lalka: kierunki kończyn ze szkieletu z index.html ----
  const q1 = Q(), q2 = Q(), q3 = Q(), qi = Q(), a = V(), kosci = Object.values(B).filter((b) => !/_pol_/.test(b.name)), zdj = kosci.map(Q), zdjP = V(), zdjT = V(), zdjQ = Q(); let byl = 'lalka', t0 = -1e9;
  const celuj = (bone, rodzic, dir) => { bone.quaternion.setFromUnitVectors(bone.userData.oś, a.copy(dir).applyQuaternion(qi.copy(rodzic).invert()).normalize()); };
  const d = V();
  function lalka() {
    if (byl !== 'lalka') { byl = 'lalka'; t0 = performance.now(); kosci.forEach((b, i) => zdj[i].copy(b.quaternion)); zdjP.copy(B.pelvis.position); zdjT.copy(tilt.position); zdjQ.copy(tilt.quaternion); }
    H.rest(); H.root.position.set(0, 0, 0); H.root.rotation.set(0, 0, 0); tilt.position.set(0, 0, 0); tilt.quaternion.identity();
    const pq = ud.pelvis.quaternion, tq = ud.torso.quaternion; B.pelvis.position.copy(pel0); B.pelvis.position.y += ud.upper.position.y / SKALA / MODEL;
    B.pelvis.quaternion.copy(pq); B.spine_01.quaternion.copy(qi.copy(pq).invert()).multiply(tq);
    ud.legs.forEach((l, i) => { const s = l.position.x > 0 ? '_r' : '_l', { hip, knee } = l.userData; q1.copy(pq).multiply(hip.quaternion); celuj(B['thigh' + s], pq, d.set(0, -1, 0).applyQuaternion(q1));
      q2.copy(pq).multiply(B['thigh' + s].quaternion); q1.multiply(knee.quaternion); celuj(B['calf' + s], q2, d.set(0, -1, 0).applyQuaternion(q1)); });
    // luźna postawa (lobby): ręce zostają z pozy stojącej
    if (!ud.luz) for (const r of ud.arms) { const s = r.userData.def.side > 0 ? '_r' : '_l', { b1, b2 } = r.userData; q1.copy(tq).multiply(r.quaternion).multiply(b1.quaternion); celuj(B['upperarm' + s], tq, d.set(0, 0, 1).applyQuaternion(q1));
      q3.copy(tq).multiply(B['upperarm' + s].quaternion); q1.multiply(b2.quaternion); celuj(B['lowerarm' + s], q3, d.set(0, 0, 1).applyQuaternion(q1)); }
    const k = (performance.now() - t0) / 160;                       // z biegu w upadek albo emotkę przechodzi płynnie
    if (k < 1) { const e = k * k * (3 - 2 * k); kosci.forEach((b, i) => b.quaternion.copy(q1.copy(zdj[i]).slerp(b.quaternion, e))); B.pelvis.position.lerpVectors(zdjP, a.copy(B.pelvis.position), e); tilt.position.copy(zdjT).multiplyScalar(1 - e); tilt.quaternion.copy(zdjQ).slerp(q2.identity(), e); }
  }

  // ---- ruch: prędkość z samej zmiany pozycji, więc działa tak samo dla bota i dla graczy z serwera ----
  const p = { pos: V(), vel: V(), yaw: 0, pitch: 0, stepOff: 0, slide: 0, slideK: 0, air: 0, onGround: true, crouch: 0, land: 0, ads: 0, walkPhase: 0, tvr: 25, tvx: 0, tvz: 0 }, byla = V(), v = V(); let jest = false, czas = 0;
  const lewa = (inst) => (uk, out) => { out.copy(inst.gripLTP || inst.gripL); inst.group.localToWorld(out); return uk.worldToLocal(out); };
  // o: {gun, pitch, crouch, air, slide, celuje, y, z, rx, rz}
  ud.ruch = (o, dt) => {
    if (!(dt > 0) || !o.gun) return; const g = o.gun.group, t = performance.now(); if (g.parent !== H.holder) H.holder.add(g);
    p.pos.copy(root.position).divideScalar(SKALA); v.copy(p.pos).sub(byla).divideScalar(dt); if (!jest || t - czas > 400 || p.pos.distanceTo(byla) > 1.2) { v.set(0, 0, 0); p.vel.set(0, 0, 0); jest = true; } byla.copy(p.pos); czas = t;
    p.air = clamp(o.air || 0, 0, 1); p.onGround = p.air < 0.3; if (p.onGround) v.y = 0;
    const hv = Math.hypot(v.x, v.z), staje = hv < 0.5 * Math.hypot(p.vel.x, p.vel.z); for (const k of ['x', 'y', 'z']) p.vel[k] = damp(p.vel[k], v[k], p.tvr, dt); if (Math.hypot(p.vel.x, p.vel.z) < 0.03) p.vel.x = p.vel.z = 0;
    p.tvx = staje ? 0 : p.vel.x; p.tvz = staje ? 0 : p.vel.z; p.yaw = root.rotation.y; p.pitch = clamp(o.pitch || 0, -1.2, 1.2); p.crouch = o.crouch || 0; p.slideK = o.slide || 0; p.slide = p.slideK > 0.5 ? 1 : 0; p.ads = damp(p.ads, o.celuje ? 0.6 : 0, 8, dt);
    // poza liczy się w świecie bez skali i bez rodzica (metry modelu), potem wraca pod szkielet postaci
    const rodzic = H.root.parent; H.root.parent = null; tilt.position.set(0, 0, 0); tilt.quaternion.identity(); B.pelvis.position.copy(pel0);
    H.pose(p, { inst: o.gun, celuje: !!o.celuje, x: 0, y: o.y || 0, z: o.z || 0, rx: o.rx || 0, rz: o.rz || 0 }, lewa(o.gun), dt); H.root.parent = rodzic; H.root.position.set(0, 0, 0); H.root.rotation.set(0, 0, 0);
    const h = ud.hr; if (h && h.on) { tilt.rotation.set(h.x * 0.5, h.y * 0.5, h.z * 0.5); tilt.position.y = -h.dip * 0.5; }   // szarpnięcie po trafieniu (ragdoll.js)
    ud.tryb = byl = 'ruch';
  };

  // przed każdym rysowaniem: poza lalki (upadek, emotki, lobby) i kolory
  const licz = H.root.updateMatrixWorld;
  H.root.updateMatrixWorld = function (f) {
    if (ud.rd && ud.rd.on || ud.tryb !== 'ruch') lalka();
    const e = S.emissive, r = S.userData.U.uRim.value * 0.22; mat.emissive.setRGB(swiatlo[0] + e.r + r, swiatlo[1] + e.g + r * 0.8, swiatlo[2] + e.b + r * 0.35);
    if (gasnie) { mat.opacity = twarz.material.opacity = S.opacity; const k = Math.max(0, 1 - (1 - S.opacity) * 4); obrys.material.opacity = k; obrys.visible = k > 0; }   // kontur znika pierwszy, żeby nie prześwitywał przez ciało
    return licz.call(this, f);
  };
}
