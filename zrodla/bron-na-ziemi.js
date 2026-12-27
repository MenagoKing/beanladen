// Broń na ziemi (serwer Test). Cały lot przychodzi gotowy z serwera (serwer/bron-fizyka.mjs: klatki [ms, x, y, z, qx, qy, qz, qw, siła uderzenia]),
// tu jest tylko odtwarzanie: płynne przejście między klatkami, wylot z rąk tego, kto rzucił, dźwięk przy każdym uderzeniu i wybór broni pod klawisz E.
import { applyWeaponSkin } from './weapon-skins.js';

const SIEGA = 2.4, Z_REKI = 0.2, OBROT_Z_REKI = 0.13;   // m; s: po tylu broń z dłoni jest już dokładnie na torze z serwera
// woda: poziom lustra wody na mapie (albo null); plusk(pozycja, id): dźwięk wpadnięcia do wody
export function createBronNaZiemi({ THREE, scene, kamera, vmKam, createWeapon, skala, dzwiek, woda = null, plusk = null }) {
  const leza = new Map(), wolne = {}, box = new THREE.Box3(), a = new THREE.Vector3(), b = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const gladko = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

  function model(id) {
    const z = wolne[id] && wolne[id].pop(); if (z) return z;
    const w = createWeapon(id, { fx: false }), g = w.group, s = skala(w); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(s); g.updateMatrixWorld(true);
    box.setFromObject(g); box.getCenter(a); g.position.sub(a);                          // środek obrysu broni w środku obrotu (tak samo liczy serwer)
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    const root = new THREE.Group(); root.add(g);
    return { id, w, root, skala: s, srodek: a.clone().divideScalar(s) };
  }
  // wpadnięcie do wody: plusk i dwa rozchodzące się kręgi na powierzchni
  const kregi = [], wolneKregi = []; let geoK = null;
  function chlup(pos, id, t) {
    if (plusk) plusk(pos, id);
    for (let j = 0; j < 2; j++) {
      const m = wolneKregi.pop() || new THREE.Mesh(geoK || (geoK = new THREE.RingGeometry(0.84, 1, 28).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: 0xe6efe0, transparent: true, depthWrite: false }));
      m.position.set(pos.x, woda + 0.015, pos.z); m.renderOrder = 2; m.visible = false; scene.add(m); kregi.push({ m, t: t + j * 0.17 });
    }
  }
  function krokKregow(t) {
    for (let j = kregi.length - 1; j >= 0; j--) {
      const c = kregi[j], u = (t - c.t) / 0.75; if (u < 0) continue;
      if (u >= 1) { scene.remove(c.m); wolneKregi.push(c.m); kregi.splice(j, 1); continue; }
      c.m.visible = true; c.m.scale.setScalar(0.1 + 0.6 * (1 - (1 - u) ** 2)); c.m.material.opacity = 0.55 * (1 - u);
    }
  }
  function usun(n) { const o = leza.get(n); if (!o) return; leza.delete(n); scene.remove(o.m.root); (wolne[o.m.id] = wolne[o.m.id] || []).push(o.m); }
  // zReki: { grupa, fps } – broń, którą rzucający trzymał; lot zaczyna się w jego dłoniach i w ułamku sekundy schodzi na tor z serwera
  function poloz(id, r, t, zReki) {
    usun(r.n); const m = model(id); applyWeaponSkin(m.w, r.sk || '');
    const o = { n: r.n, id, m, k: r.k, t0: t, i: 1, dp: null, dq: null, spi: false }; leza.set(r.n, o);
    if (zReki && r.k.length > 1) {
      const g = zReki.grupa; g.updateWorldMatrix(true, false); a.copy(m.srodek); g.localToWorld(a); o.dq = g.getWorldQuaternion(new THREE.Quaternion());
      if (zReki.fps) {
        // broń przy kamerze jest rysowana osobną kamerą (inny kąt widzenia i skala): tu to samo miejsce na ekranie i ta sama wielkość, ale już w świecie gry
        kamera.updateWorldMatrix(true, false); kamera.worldToLocal(a); g.getWorldScale(b);
        const sk = m.skala / b.x, kat = Math.tan(vmKam.fov * Math.PI / 360) / Math.tan(kamera.fov * Math.PI / 360);
        a.set(a.x * sk, a.y * sk, a.z * sk * kat); kamera.localToWorld(a);
      }
      o.dp = a.clone().sub(b.set(r.k[0][1], r.k[0][2], r.k[0][3]));
    }
    ustaw(o, t); scene.add(m.root);
  }
  function ustaw(o, t) {
    const ms = (t - o.t0) * 1000, k = o.k, n = k.length - 1, R = o.m.root;
    while (o.i < n && k[o.i][0] <= ms) { const u = k[o.i]; if (u[8]) dzwiek(a.set(u[1], u[2], u[3]), woda !== null && u[2] < woda ? u[8] * 0.3 : u[8], o.id); o.i++; }   // pod wodą uderzenie o dno jest stłumione
    const p = k[o.i - 1], q = k[Math.min(n, o.i)], f = ms >= k[n][0] || o.i > n ? 1 : Math.max(0, (ms - p[0]) / Math.max(1, q[0] - p[0]));
    R.position.set(p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f, p[3] + (q[3] - p[3]) * f);
    R.quaternion.slerpQuaternions(qa.set(p[4], p[5], p[6], p[7]), qb.set(q[4], q[5], q[6], q[7]), f);
    const s = ms / 1000;
    if (o.dp) { if (s < Z_REKI) R.position.addScaledVector(o.dp, 1 - gladko(s / Z_REKI)); if (s < OBROT_Z_REKI) R.quaternion.copy(qa.copy(o.dq).slerp(R.quaternion, gladko(s / OBROT_Z_REKI))); }
    if (woda !== null) { const y = R.position.y; if (o.py >= woda && y < woda) chlup(R.position, o.id, t); o.py = y; }
    if (ms >= k[n][0] && s >= Z_REKI) { o.spi = true; if (n > 0 && k[n][8] && o.i <= n) { o.i = n + 1; dzwiek(R.position, woda !== null && R.position.y < woda ? k[n][8] * 0.3 : k[n][8], o.id); } }
  }
  return {
    poloz, usun, krok(t) { for (const o of leza.values()) if (!o.spi) ustaw(o, t); if (kregi.length) krokKregow(t); },
    czysc() { for (const n of [...leza.keys()]) usun(n); for (const c of kregi) { scene.remove(c.m); wolneKregi.push(c.m); } kregi.length = 0; },
    // broń, na którą gracz patrzy: w zasięgu ręki i najbliżej środka ekranu
    pod(oko, kier) {
      let naj = null, min = 0.38;
      for (const o of leza.values()) {
        a.copy(o.m.root.position).sub(oko); const L = a.length(), w = a.dot(kier); if (L > SIEGA || w < 0.2) continue;
        const bok = a.addScaledVector(kier, -w).length(); if (bok < min) { min = bok; naj = o; }
      }
      return naj;
    },
    get ile() { return leza.size; }, lista: () => [...leza.values()].map((o) => ({ n: o.n, id: o.id, p: o.m.root.position.toArray().map((v) => +v.toFixed(2)), q: o.m.root.quaternion.toArray().map((v) => +v.toFixed(3)), spi: o.spi })),
  };
}
