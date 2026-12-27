// Ręce Ziarka w widoku z oczu (mapa Test, klawisz V): ten sam model co w widoku zza pleców, z siatki zostają same ręce.
import * as THREE from 'three';
import { createZiarek, ustawSkin } from './ziarek.js';
import { rozlozSkret } from './bohater.js';
import { ulozDlon } from './chwyt.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { clamp } = THREE.MathUtils;
// przestrzeń kamery: barki poza kadrem (R, L) i kierunki łokci; skala dopasowana do skali broni przy kamerze
const UKLAD = { rifle: { R: V(0.21, -0.30, 0.02), L: V(-0.13, -0.33, -0.16), lR: V(0.8, -1, 0.25), lL: V(-0.9, -1, 0.1) },
  pistol: { R: V(0.21, -0.30, -0.02), L: V(-0.15, -0.29, 0.00), lR: V(0.8, -1, 0.2), lL: V(-0.6, -0.9, 0.4) } };
// AK jak w CS:GO: broń leży na otwartej dłoni, więc przedramię idzie do niej od dołu ekranu
// ramL: ramię idzie tu prawie naprzeciw swojej osi spoczynkowej, gdzie najkrótszy obrót jest niestabilny, więc liczy się od kierunku d, z obrotem o wokół własnej osi
UKLAD.ak47 = { ...UKLAD.rifle, L: V(-0.12, -0.53, -0.30), lL: V(-1, 0.3, 0.5), ramL: { d: V(0.2, 0.85, -0.45).normalize(), o: 2.9 } };
const SKALA = 0.96;
// oglądanie broni: tyle zgięcia nadgarstka (rad) najwyżej zostaje
const ZGIECIE = 0.45, POD_KOLBA = 0.35;
// ta sama grubość kreski na ekranie co w widoku zza pleców
const KONTUR_OCZY = { px: 0.0021, cien: [0.0004, 0.0040], odsun: [0, 0], prog: 0.93, wglab: 1.6, wglabD: 0.15 };

export async function createFpsArms() {
  const H = await createZiarek({ grubosc: 0.0010, obrys: KONTUR_OCZY }), B = H.bones, root = H.root;
  for (const k in B) B[k].rotation.set(0, 0, 0);
  // zostają trójkąty należące do ramion, przedramion i dłoni
  let skin = null; root.traverse((o) => { if (o.name === 'Twarz') o.visible = false; if (o.isSkinnedMesh && !skin) skin = o; });
  const g0 = skin.geometry, si = g0.attributes.skinIndex, sw = g0.attributes.skinWeight, ix = g0.index, reka = skin.skeleton.bones.map((b) => /^(upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)/.test(b.name));
  const nal = (i) => { let s = 0; for (let k = 0; k < 4; k++) if (reka[si.getComponent(i, k)]) s += sw.getComponent(i, k); return s > 0.6; }, zost = [];
  for (let t = 0; t < ix.count; t += 3) { const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2); if (nal(a) && nal(b) && nal(c)) zost.push(a, b, c); }
  const g1 = g0.clone(); g1.setIndex(zost);
  // skóra barku trzymała się też tułowia i obojczyka: przepinam ją na ramię, bo ręka jest tu osobno i inaczej ciągnęłaby się w kolec
  const nr = (n) => skin.skeleton.bones.findIndex((b) => b.name === n), ram = [nr('upperarm_r'), nr('upperarm_l')], si1 = g1.attributes.skinIndex;
  for (const i of new Set(zost)) for (let k = 0; k < 4; k++) if (!reka[si1.getComponent(i, k)]) si1.setComponent(i, k, ram[g1.attributes.position.getX(i) > 0 ? 0 : 1]);
  root.traverse((o) => { if (o.isSkinnedMesh && o.geometry === g0) o.geometry = g1; });
  root.scale.setScalar(SKALA); root.updateWorldMatrix(true, true);

  const q = new THREE.Quaternion(), qp = new THREE.Quaternion(), a = V(), b = V(), d = V(), e = V(), n = V(), wrist = V(), bark = V(), lokiec = V(), cel = V(), pr = V(), os = V(), nowy = V(), lokN = V(), b4 = new THREE.Quaternion(), gq = new THREE.Quaternion(), kq = new THREE.Quaternion();
  const rece = [['_r', 1], ['_l', -1]].map(([s, k]) => ({ s, k, cl: B['clavicle' + s], up: B['upperarm' + s], lo: B['lowerarm' + s], ha: B['hand' + s] }));
  for (const r of rece) { r.up.userData.oś = r.lo.position.clone().normalize(); r.lo.userData.oś = r.ha.position.clone().normalize(); }
  const celuj = (bone, dir) => { bone.parent.getWorldQuaternion(qp).invert(); bone.quaternion.setFromUnitVectors(e.copy(bone.userData.oś), n.copy(dir).applyQuaternion(qp).normalize()); bone.updateWorldMatrix(false, true); };
  const l1 = rece[0].up.getWorldPosition(a).distanceTo(rece[0].lo.getWorldPosition(b)), l2 = b.distanceTo(rece[0].ha.getWorldPosition(d)), MAX = (l1 + l2) * 0.985;
  // wszystko w świecie: S = bark, wrist i q = nadgarstek i obrót dłoni z chwyt.js, lok = strona łokcia
  // nat = 0..1: oglądanie broni (F). Barku nie widać, więc przedramię ustawia się za dłonią, a nadgarstek zostaje prawie prosty
  const celujOd = (bone, dir, ram) => {
    bone.parent.getWorldQuaternion(qp).invert(); e.copy(bone.userData.oś); b.copy(ram.d).applyQuaternion(kq).applyQuaternion(qp).normalize(); n.copy(dir).applyQuaternion(qp).normalize();
    bone.quaternion.setFromUnitVectors(b, n).multiply(b4.setFromAxisAngle(b, ram.o)).multiply(b4.setFromUnitVectors(e, b)); bone.updateWorldMatrix(false, true);
  };
  function ustaw(r, S, lok, nat = 0, kolba = false, ram = null) {
    if (nat > 0) {
      const p0 = d.copy(wrist).sub(S), L0 = Math.max(Math.min(p0.length(), MAX), 0.08); p0.normalize();
      const x0 = clamp((l1 * l1 - l2 * l2 + L0 * L0) / (2 * L0), -l1, l1), y0 = Math.sqrt(Math.max(0, l1 * l1 - x0 * x0)); a.copy(lok).addScaledVector(p0, -lok.dot(p0)).normalize();
      // zwykły łokieć (lokiec), zwykły kierunek przedramienia (pr) i kierunek, przy którym nadgarstek jest prosty (os)
      lokiec.copy(wrist).addScaledVector(p0, x0 - L0).addScaledVector(a, y0); pr.copy(wrist).sub(lokiec).normalize(); os.set(0.72 * r.k, -0.694, 0).normalize().applyQuaternion(q);
      const kat = pr.angleTo(os), zost = ZGIECIE * (1 - Math.exp(-kat / ZGIECIE));
      if (kat > 1e-3) pr.applyAxisAngle(b.crossVectors(pr, os).normalize(), (kat - zost) * nat);
      // karabin: prawe przedramię schodzi pod kolbę (układ broni: +Z = do tyłu), inaczej kolba przebija nadgarstek
      if (kolba && r.k > 0) { a.copy(pr).negate().applyQuaternion(b4.copy(gq).invert()); const gr = -POD_KOLBA * Math.max(0, a.z); if (a.y > gr) { a.y += (gr - a.y) * nat; pr.copy(a.normalize().applyQuaternion(gq)).negate(); } }
      lokiec.copy(wrist).addScaledVector(pr, -l2);
      // bark dosunięty do nowego łokcia; ramię prawie w linii z przedramieniem, bo przy złożonej ręce obrót przedramienia przeskakiwał
      a.copy(S).sub(lokiec); if (a.lengthSq() < 1e-6) a.copy(pr).negate(); a.normalize().multiplyScalar(1 - 0.5 * nat).addScaledVector(pr, -nat).normalize(); nowy.copy(lokiec).addScaledVector(a, l1); S = nowy; lok.copy(lokiec).sub(S); lokN.copy(lokiec);
    }
    // za daleki cel (przeładowanie, oglądanie broni): bark idzie za dłonią, ręka się nie rozciąga
    d.copy(wrist).sub(S); let L = d.length(); d.normalize(); bark.copy(S); if (L > MAX) { bark.addScaledVector(d, L - MAX); L = MAX; } L = Math.max(L, 0.08);
    r.up.getWorldPosition(a); r.cl.parent.worldToLocal(a); b.copy(bark); r.cl.parent.worldToLocal(b); r.cl.position.add(b.sub(a)); r.cl.updateWorldMatrix(false, true);
    const x = clamp((l1 * l1 - l2 * l2 + L * L) / (2 * L), -l1, l1), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)); lok.addScaledVector(d, -lok.dot(d)).normalize();
    lokiec.copy(bark).addScaledVector(d, x).addScaledVector(lok, y);
    // oglądanie broni: bark i łokieć są już wyznaczone wyżej (bark – łokieć – nadgarstek to gotowy trójkąt). Ponowne liczenie łokcia przy prawie
    // prostej ręce wybierało jego stronę z wektora bliskiego zeru i łokieć przeskakiwał o kilka centymetrów w jednej klatce
    if (nat > 0) { bark.copy(S); lokiec.copy(lokN); r.up.getWorldPosition(a); r.cl.parent.worldToLocal(a); b.copy(bark); r.cl.parent.worldToLocal(b); r.cl.position.add(b.sub(a)); r.cl.updateWorldMatrix(false, true); }
    a.copy(lokiec).sub(bark); if (ram) celujOd(r.up, a, ram); else celuj(r.up, a); celuj(r.lo, b.copy(wrist).sub(lokiec));
    r.ha.parent.getWorldQuaternion(qp).invert(); r.ha.quaternion.copy(qp).multiply(q); r.ha.updateWorldMatrix(false, true);
    rozlozSkret(r.lo, r.ha, r.s);
  }
  const S = V(), lok = V();
  // inst = broń przy kamerze, prawy / lewy = punkty chwytu w układzie widoku (rodzica rąk)
  function pose(inst, prawy, lewy, nat = 0) {
    const u = root.parent, U = UKLAD[inst.id] || UKLAD[inst.pistol ? 'pistol' : 'rifle']; root.updateWorldMatrix(true, true); inst.group.getWorldQuaternion(gq); u.getWorldQuaternion(kq);
    ulozDlon(B, false, inst, u.localToWorld(cel.copy(prawy)), gq, wrist, q); ustaw(rece[0], u.localToWorld(S.copy(U.R)), lok.copy(U.lR).applyQuaternion(kq), nat, !inst.pistol);
    ulozDlon(B, true, inst, u.localToWorld(cel.copy(lewy)), gq, wrist, q, true); ustaw(rece[1], u.localToWorld(S.copy(U.L)), lok.copy(U.lL).applyQuaternion(kq), nat, false, U.ramL);
  }
  H.bezDodatkow = true;   // same ręce: hełmu ani peleryny nie ma na czym nosić
  return { root, pose, UKLAD, skin: (id) => ustawSkin(H, id) };
}
