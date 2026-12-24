// Ręce Ziarka w widoku z oczu (mapa Test, klawisz V): ten sam model co w widoku zza pleców, z siatki zostają same ręce.
import * as THREE from 'three';
import { createZiarek } from './ziarek.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { clamp } = THREE.MathUtils;
const ZGIECIE = { index: [-0.75, -0.95, -0.6], middle: [-0.85, -1.0, -0.6], ring: [-0.9, -1.0, -0.6], pinky: [-0.95, -1.0, -0.6] };
// przestrzeń kamery: barki poza kadrem (R, L) i kierunki łokci; skala dopasowana do skali broni przy kamerze
const UKLAD = { rifle: { R: V(0.21, -0.30, 0.02), L: V(-0.13, -0.33, -0.16), lR: V(0.8, -1, 0.25), lL: V(-0.9, -1, 0.1) },
  pistol: { R: V(0.21, -0.30, -0.02), L: V(-0.15, -0.31, -0.04), lR: V(0.8, -1, 0.2), lL: V(-0.9, -1, 0.1) } }, SKALA = 0.96;
// przy oczach kontur musi być cieńszy niż z kamery za plecami
const KONTUR_OCZY = { min: 0.55, dal: 0.0040, dlon: 0.47, dlonG: [0.0034, 0.0007, 0.0020], odsun: [0, 0], prog: 0.93, wglab: 0.7 };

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

  const q = new THREE.Quaternion(), qp = new THREE.Quaternion(), M = new THREE.Matrix4(), M0 = new THREE.Matrix4(), a = V(), b = V(), d = V(), e = V(), n = V(), wrist = V(), bark = V(), lokiec = V(), cel = V(), gq = new THREE.Quaternion(), kq = new THREE.Quaternion();
  const rece = [['_r', 1], ['_l', -1]].map(([s, k]) => ({ s, k, cl: B['clavicle' + s], up: B['upperarm' + s], lo: B['lowerarm' + s], ha: B['hand' + s], F: V(0.72 * k, -0.694, 0).normalize(), P: V(-0.694 * k, -0.72, 0).normalize() }));
  for (const r of rece) { r.up.userData.oś = r.lo.position.clone().normalize(); r.lo.userData.oś = r.ha.position.clone().normalize(); }
  for (const r of rece) for (const f in ZGIECIE) ZGIECIE[f].forEach((v, i) => B[`${f}_0${i + 1}${r.s}`].rotation.set(0, 0, v * r.k));
  const celuj = (bone, dir) => { bone.parent.getWorldQuaternion(qp).invert(); bone.quaternion.setFromUnitVectors(e.copy(bone.userData.oś), n.copy(dir).applyQuaternion(qp).normalize()); bone.updateWorldMatrix(false, true); };
  const baza = (m, F, P) => m.makeBasis(F, P, new THREE.Vector3().crossVectors(F, P));
  const l1 = rece[0].up.getWorldPosition(a).distanceTo(rece[0].lo.getWorldPosition(b)), l2 = b.distanceTo(rece[0].ha.getWorldPosition(d)), MAX = (l1 + l2) * 0.985;
  // wszystkie wektory w świecie: S = bark, T = punkt chwytu, F = kierunek palców, P = wnętrze dłoni, lok = strona łokcia
  function ustaw(r, S, T, F, P, lok) {
    P.addScaledVector(F, -P.dot(F)).normalize(); wrist.copy(T).addScaledVector(F, -0.045 * SKALA).addScaledVector(P, -0.022 * SKALA);
    // za daleki cel (przeładowanie, oglądanie broni): bark idzie za dłonią, ręka się nie rozciąga
    d.copy(wrist).sub(S); let L = d.length(); d.normalize(); bark.copy(S); if (L > MAX) { bark.addScaledVector(d, L - MAX); L = MAX; } L = Math.max(L, 0.08);
    r.up.getWorldPosition(a); r.cl.parent.worldToLocal(a); b.copy(bark); r.cl.parent.worldToLocal(b); r.cl.position.add(b.sub(a)); r.cl.updateWorldMatrix(false, true);
    const x = clamp((l1 * l1 - l2 * l2 + L * L) / (2 * L), -l1, l1), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)); lok.addScaledVector(d, -lok.dot(d)).normalize();
    lokiec.copy(bark).addScaledVector(d, x).addScaledVector(lok, y);
    celuj(r.up, a.copy(lokiec).sub(bark)); celuj(r.lo, b.copy(wrist).sub(lokiec));
    q.setFromRotationMatrix(baza(M, F, P).multiply(baza(M0, r.F, r.P).transpose())); r.ha.parent.getWorldQuaternion(qp).invert(); r.ha.quaternion.copy(qp).multiply(q); r.ha.updateWorldMatrix(false, true);
  }
  const S = V(), F = V(), P = V(), lok = V();
  // inst = broń przy kamerze, prawy / lewy = punkty chwytu w układzie widoku (rodzica rąk)
  function pose(inst, prawy, lewy) {
    const u = root.parent, U = UKLAD[inst.pistol ? 'pistol' : 'rifle']; root.updateWorldMatrix(true, true); inst.group.getWorldQuaternion(gq); u.getWorldQuaternion(kq);
    ustaw(rece[0], u.localToWorld(S.copy(U.R)), u.localToWorld(cel.copy(prawy)), F.set(-0.15, -0.25, -1).normalize().applyQuaternion(gq), P.set(-1, 0, 0).applyQuaternion(gq), lok.copy(U.lR).applyQuaternion(kq));
    if (inst.pistol) { F.set(0.45, -0.1, -1); P.set(1, 0, 0.2); } else { F.set(0.55, 0.15, -0.8); P.set(0.15, 1, 0); }
    ustaw(rece[1], u.localToWorld(S.copy(U.L)), u.localToWorld(cel.copy(lewy)), F.normalize().applyQuaternion(gq), P.applyQuaternion(gq), lok.copy(U.lL).applyQuaternion(kq));
  }
  return { root, pose, UKLAD };
}
