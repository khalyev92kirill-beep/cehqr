// 3D шкафа-купе: ниша, корпус, секции с наполнением (как у кухни), двери в профиле со сдвигом.
// Строится внутри той же сцены (свет, тени, отражения, размеры — общие).
import * as THREE from 'three';
import { CSS2DObject } from '../vendor/jsm/renderers/CSS2DRenderer.js';
import { KUPE } from './kupe.js';

const MM = 0.001;

function mats(sc) {
  const M = sc.mat;
  M.mirror ??= new THREE.MeshStandardMaterial({ color: '#e8ecef', metalness: 1, roughness: 0.03 });                       // зеркало: отражает снимок комнаты
  M.mirrorDark ??= new THREE.MeshStandardMaterial({ color: '#7d8287', metalness: 1, roughness: 0.05 });
  M.glassMat ??= new THREE.MeshPhysicalMaterial({ color: '#f2f4f5', roughness: 0.45, transmission: 0, transparent: true, opacity: 0.85 });
  M.plaster2 ??= new THREE.MeshStandardMaterial({ color: '#ece7df', roughness: 0.95 });
  return M;
}
// материал вставки двери: зеркало / графитовое зеркало / матовое стекло / лакобель (цвет) / ЛДСП (декор)
function insertMat(sc, id, w, h) {
  const M = mats(sc), dc = sc.decors[id] || {};
  if (dc.insert === 'mirror' || /mirror_s/.test(id)) return M.mirror;
  if (dc.insert === 'mirror_dark') return M.mirrorDark;
  if (dc.insert === 'glass') return M.glassMat;
  return sc.decorMat(id, w, h, true);
}

export function buildKupe(sc) {
  const k = sc.k, it = k.item, lay = sc.lay, T = KUPE.T * MM, M = mats(sc), mt = k.materials;
  sc.kitchen = new THREE.Group(); sc.world.add(sc.kitchen);
  sc.groups = { A: sc.wallGroup('A') }; const g = sc.groups.A;
  const x0 = lay.x0 * MM, W = it.w * MM, H = it.h * MM, D = it.d * MM, dIn = lay.inner.dIn * MM, p = it.plinth * MM;
  const corpus = sc.decorMat(mt.corpus, D, H);
  // ниша: стены по бокам до потолка (для «в нишу» — обе, «угол» — левая это стена комнаты)
  const R = sc.room, Hc = R.ceiling * MM;
  if (it.mount === 'niche') for (const wx of [x0 - 0.3, x0 + W]) sc.box(sc.world, 0.3, Hc, D + 0.05, M.plaster2, wx, 0, 0);
  // корпус: боковины (если не стена), крыша, дно, цоколь
  const shell = m => { sc.shell.push(m); return m; };
  if (it.sides.L === 'panel') shell(sc.box(g, T, H, D, corpus, x0, 0, 0));
  if (it.sides.R === 'panel') shell(sc.box(g, T, H, D, corpus, x0 + W - T, 0, 0));
  if (it.top === 'roof') shell(sc.box(g, W, T, D, corpus, x0, H - T, 0));
  const ti = lay.inner.tL * MM, wIn = lay.inner.wIn * MM;
  shell(sc.box(g, wIn, T, dIn, corpus, x0 + ti, p, 0));
  if (p > 0) sc.box(g, wIn, p, T, corpus, x0 + ti, 0, dIn - 0.05);
  // перегородки между секциями и сами секции (наполнение — как у кухни)
  sc.modRoots = {};
  for (const L of lay.modules) {
    const root = new THREE.Group(); root.position.x = L.a * MM; root.userData.modIdx = L.idx; g.add(root);
    const w = L.w * MM, h = L.h * MM, y0 = L.y0 * MM;
    sc.modRoots[L.idx] = { root, w, h, d: dIn, y0 };
    if (L.idx > 0) shell(sc.box(root, T, h - T, dIn, corpus, 0, y0 + T, 0));       // перегородка слева от секции
    if (L.inner) sc.buildInner(root, L, dIn, corpus);
  }
  // доборы в нише — планки в цвет корпуса от пола до верха
  for (const [fw, fx] of [[lay.inner.fL, x0], [lay.inner.fR, x0 + W - lay.inner.fR * MM]]) if (fw) { const w = fw * MM;
    sc.box(g, w, H, 0.018, corpus, fx, 0, D - 0.018); sc.box(g, 0.016, H, 0.08, corpus, fw === lay.inner.fL ? fx + w - 0.016 : fx, 0, D - 0.098); }
  // рельсы: верхний (у потолка/крыши) и нижний (на полу)
  sc.box(g, W, 0.012, 0.09, M.brushed, x0, H - 0.012 - (it.top === 'roof' ? T : 0), dIn + 0.005);
  sc.box(g, W, 0.006, 0.09, M.brushed, x0, 0.0, dIn + 0.005);
  // двери: профиль + вставки; задний рельс — дальше, передний — ближе
  const pw = KUPE.sys.profW * MM, ph = KUPE.sys.profH * MM, profM = sc.decorMat(it.doors.profile, 0.03, H);
  for (const dr of lay.doors) {
    const grp = new THREE.Group(), dx = x0 + dr.x * MM, dw = dr.w * MM, dh = dr.h * MM, z = dIn + (dr.track ? 0.055 : 0.02);
    grp.position.set(dx, dr.y0 * MM, z); grp.userData.modIdx = undefined; grp.userData.kupeDoor = dr.i; g.add(grp);
    sc.box(grp, pw, dh, 0.03, profM, 0, 0, 0); sc.box(grp, pw, dh, 0.03, profM, dw - pw, 0, 0);                  // вертикали-ручки
    sc.box(grp, dw - 2 * pw, ph, 0.024, profM, pw, 0, 0.003); sc.box(grp, dw - 2 * pw, ph, 0.024, profM, pw, dh - ph, 0.003);
    for (const pt of dr.parts) {
      const iw = dw - 2 * pw, ih = pt.h * MM, mesh = new THREE.Mesh(new THREE.BoxGeometry(iw, ih, 0.008), insertMat(sc, pt.fill, iw, ih));
      mesh.position.set(pw + iw / 2, pt.y * MM + ih / 2, 0.015); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.kupePart = { door: dr.i, part: pt.j }; grp.add(mesh);
      if (pt.j > 0) sc.box(grp, iw, KUPE.sys.divH * MM, 0.022, profM, pw, pt.y * MM - KUPE.sys.divH * MM, 0.004);
    }
    sc.fronts.push(grp);
    // «Открыть»: двери переднего рельса уезжают влево и открывают секции за ними
    if (dr.track) sc.openables.push({ obj: grp, kind: 'slide', x0: dx, dx: -(dr.w - KUPE.sys.overlap) * MM });
  }
}

// размеры: ширина ниши, высота, секции, двери
export function kupeDims(sc, seg) {
  const it = sc.k.item, lay = sc.lay, x0 = lay.x0, z = it.d + 60;
  seg([x0, it.h + 60, z], [x0 + it.w, it.h + 60, z], String(it.w), 3);
  seg([x0 + it.w + 80, 0, z], [x0 + it.w + 80, it.h, z], String(it.h), 3);
  for (const L of lay.modules) seg([L.a + KUPE.T, 120, lay.inner.dIn], [L.a + L.w - KUPE.T, 120, lay.inner.dIn], String(Math.round(L.src.w)), 1);
}
export function kupeCallouts(sc, open) {
  const it = sc.k.item, lay = sc.lay, out = [], P = (x, y, z) => new THREE.Vector3(x * MM, y * MM, z * MM), D = id => (sc.decors[id] || {}).name || '';
  if (open) {
    const seen = new Set();
    for (const L of lay.modules) for (const z of L.zones) if (z.fill && !seen.has(z.fill)) { seen.add(z.fill);
      const names = { rod: 'Штанга для плечиков', drawer: 'Ящики с доводчиком', basket: 'Корзина выдвижная', panto: 'Пантограф', trousers: 'Брючница', shoes: 'Обувная полка' };
      if (names[z.fill]) out.push({ text: names[z.fill], p: P(L.a + z.x + z.w / 2, z.y + Math.min(z.h, 300) / 2, lay.inner.dIn / 2) }); }
    out.push({ text: 'Полки по высоте — как вам удобно', p: P(lay.modules[0].a + 200, it.h * 0.55, lay.inner.dIn - 50) });
  } else {
    const dr = lay.doors[Math.floor(lay.doors.length / 2)] || lay.doors[0];
    if (dr) out.push({ text: 'Двери купе — ' + lay.doors.length + ' шт, ' + lay.dw + ' мм', p: P(lay.x0 + dr.x + dr.w / 2, it.h * 0.7, it.d) });
    out.push({ text: 'Профиль — ' + D(it.doors.profile), p: P(lay.x0 + 15, it.h * 0.5, it.d) });
    out.push({ text: 'Корпус — ' + D(sc.k.materials.corpus), p: P(lay.x0 + it.w / 2, it.plinth + 8, it.d - 120) });
  }
  return out;
}
export { CSS2DObject };
