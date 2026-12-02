// Стеллаж: сетка ячеек из ЛДСП — открытый, с дверцами внизу или везде; крепится к стене или стоит сам (тогда с задней стенкой).
import * as THREE from 'three';
import { hingesOf, colorsSheet } from './raspashnoy.js';
import { addKromka } from './kupe.js';

const MM = 0.001, T = 16, FT = 18, GAP = 2, CELL_MIN = 200;
const clampN = (v, lo, hi, def) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def; };
export const STL = { fronts: { open: 'Открытый', low: 'Дверцы внизу', all: 'Дверцы везде' }, mounts: { wall: 'К стене', free: 'Отдельно стоящий' } };
const maxCols = it => Math.max(1, Math.min(8, Math.floor((it.w - T) / (CELL_MIN + T))));
const maxRows = it => Math.max(1, Math.min(10, Math.floor((it.h - it.plinth - T) / (CELL_MIN + T))));
export const autoCols = w => Math.max(1, Math.min(8, Math.round((w - T) / (400 + T))));
export const autoRows = h => Math.max(1, Math.min(10, Math.round((h - T) / (350 + T))));
export function stlDefaults() { return { w: 1600, h: 2000, d: 350, cols: 4, rows: 5, fronts: 'low', mount: 'wall', plinth: 60, back: true }; }
export function fixGrid(it) { it.cols = Math.max(1, Math.min(maxCols(it), it.cols)); it.rows = Math.max(1, Math.min(maxRows(it), it.rows)); return it; }
export function sanitizeStl(src, room) {
  const d0 = stlDefaults(); if (!src || typeof src !== 'object') return d0;
  const it = { w: clampN(src.w, 400, 4000, d0.w), h: clampN(src.h, 600, Math.min(3000, room.ceiling), d0.h), d: clampN(src.d, 250, 600, d0.d),
    cols: clampN(src.cols, 1, 8, d0.cols), rows: clampN(src.rows, 1, 10, d0.rows), fronts: STL.fronts[src.fronts] ? src.fronts : d0.fronts,
    mount: STL.mounts[src.mount] ? src.mount : d0.mount, plinth: [0, 60, 100].includes(+src.plinth) ? +src.plinth : 60, back: src.back !== false };
  return fixGrid(it);
}
const backOf = it => it.mount === 'free' || it.back;   // отдельно стоящему задняя стенка нужна для жёсткости

// раскладка: колонки, полки, ячейки, дверцы (по одной на ячейку, петли — к ближней боковине)
export function layoutStl(k) {
  const it = k.item, cw = (it.w - (it.cols + 1) * T) / it.cols, rh = (it.h - it.plinth - (it.rows + 1) * T) / it.rows;
  const cells = [], doors = [];
  for (let c = 0; c < it.cols; c++) for (let r = 0; r < it.rows; r++) {
    const x = T + c * (cw + T), y = it.plinth + T + r * (rh + T), cell = { c, r, x, y, w: cw, h: rh };
    cells.push(cell);
    if (it.fronts === 'all' || (it.fronts === 'low' && r === 0))
      doors.push({ c, r, x: x - T / 2 + GAP / 2, y: y - T / 2 + GAP / 2, w: cw + T - GAP, h: rh + T - GAP, hinge: c < it.cols / 2 ? 'L' : 'R' });
  }
  const pts = [];
  for (const [a, z] of [[0, 0], [it.w, 0], [0, it.d + FT], [it.w, it.d + FT]]) for (const y of [0, it.h]) pts.push([a, y, z]);
  return { kind: 'stellazh', modules: [], cells, doors, cw: Math.round(cw), rh: Math.round(rh), back: backOf(it), runs: { counter: {}, apron: {}, plinth: {} }, fill: {}, fitPts: pts };
}

const r2 = x => Math.round(x * 100) / 100;
export function priceStl(k, lay, P, decors) {
  const it = k.item, M = k.materials, D = id => decors[id] || { name: id, group: '' }, F = P.furnitura || {};
  const lines = [], missing = [], missingLines = []; let G = 'body';
  const U = { 'м²': 'm2', 'м': 'mp', 'шт': 'pc' };
  const add = (name, qty, unit, price) => { const q = unit === 'шт' ? qty : r2(qty); if (!(q > 0)) return;
    if (price == null || Number.isNaN(price)) { missing.push(name); missingLines.push({ g: G, name, qty: q, unit: U[unit] || 'pc' }); return; }
    if (price > 0) lines.push({ g: G, u: U[unit] || 'pc', name, qty: q, unit, price, sum: Math.round(q * price) }); };
  const body = (it.cols + 1) * it.h * it.d + (it.rows + 1) * it.cols * lay.cw * it.d + it.w * it.plinth;
  const kromka = (it.cols + 1) * it.h + (it.rows + 1) * it.w;
  add('Корпус — ' + D(M.corpus).name, body / 1e6, 'м²', (P.korpus_m2 || {})[D(M.corpus).group]);
  if (lay.back) { G = 'back'; add('Задняя стенка, ХДФ', it.w * it.h / 1e6, 'м²', P.zadnyaya_m2); }
  if (lay.doors.length) { G = 'front'; add('Дверцы — ' + D(M.facadeLow).name, lay.doors.reduce((s, f) => s + f.w * f.h, 0) / 1e6, 'м²', (P.fasad_m2 || {})[D(M.facadeLow).group]); }
  G = 'other'; addKromka(add, P, kromka, ((it.cols + 1) + (it.rows + 1) * it.cols) * 2 * it.d);
  G = 'hw';
  add('Петли с доводчиком', lay.doors.reduce((s, f) => s + hingesOf(f.h), 0), 'шт', F.petlya); add('Ручки', lay.doors.length, 'шт', F.ruchka);
  add('Конфирматы и стяжки', ((it.cols + 1) * (it.rows + 1)) * 2, 'шт', F.konfirmat);
  if (it.mount === 'wall') add('Крепление к стене (уголки, дюбели)', Math.max(2, it.cols + 1), 'шт', F.krepl_stena);
  if (it.plinth) add('Опоры', (it.cols + 1) * 2, 'шт', F.opora);
  const goods = lines.reduce((s, l) => s + l.sum, 0);
  if (P.sborka_procent === 0) { } else if (P.sborka_procent != null) { const sb = Math.round(goods * P.sborka_procent / 100); lines.push({ g: 'work', u: 'pc', name: `Сборка и монтаж (${P.sborka_procent}%)`, qty: 1, unit: '', price: sb, sum: sb }); } else missing.push('Сборка и монтаж');
  if (P.dostavka === 0) { } else if (P.dostavka != null) lines.push({ g: 'work', u: 'pc', name: 'Доставка', qty: 1, unit: '', price: P.dostavka, sum: P.dostavka }); else missing.push('Доставка');
  const total = lines.reduce((s, l) => s + l.sum, 0), rz = P.razbros || { ot: 0.95, do: 1.15 };
  return { lines, missing, missingLines, total, ot: Math.round(total * rz.ot), do: Math.round(total * rz.do), neVhodit: 'подсветка, декор, демонтаж старой мебели' };
}

// ---------- 3D ----------
export function buildStl(sc) {
  const k = sc.k, it = k.item, lay = sc.lay, t = T * MM, d = it.d * MM, H = it.h * MM, p = it.plinth * MM, W = it.w * MM, ft = FT * MM;
  const corpus = sc.decorMat(k.materials.corpus, d, H);
  sc.kitchen = new THREE.Group(); sc.world.add(sc.kitchen); sc.groups = { A: sc.wallGroup('A') }; sc.modRoots = {};
  const g = sc.groups.A, cw = lay.cw * MM;
  for (let c = 0; c <= it.cols; c++) sc.shell.push(sc.box(g, t, H, d, corpus, c * (cw + t), 0, 0));          // боковины и стойки
  for (let r = 0; r <= it.rows; r++) for (let c = 0; c < it.cols; c++)                                        // полки, дно, крыша
    sc.shell.push(sc.box(g, cw, t, d, corpus, t + c * (cw + t), r === it.rows ? H - t : p + r * (lay.rh * MM + t), 0));
  if (p) sc.box(g, W, p, t, corpus, 0, 0, d - 0.04);
  if (lay.back) sc.box(g, W, H, 0.004, sc.mat.white, 0, 0, 0.002);
  if (it.mount === 'wall') for (let c = 0; c <= it.cols; c += Math.max(1, it.cols)) sc.box(g, 0.03, 0.03, 0.02, sc.mat.brushed, c * (cw + t) + (c ? -0.03 : t), H - t - 0.035, 0.004);   // уголки крепления у верха
  for (const f of lay.doors) {
    const fx = f.x * MM, fy = f.y * MM, fw = f.w * MM, fh = f.h * MM, R = f.hinge === 'R';
    const panel = sc.rbox(fw, fh, ft, 0.002, sc.decorMat(k.materials.facadeLow, fw, fh, true), 3);
    const pivot = new THREE.Group(); g.add(pivot); sc.fronts.push(pivot);
    pivot.position.set(R ? fx + fw : fx, fy, d); panel.position.set(R ? -fw / 2 : fw / 2, fh / 2, ft / 2); pivot.add(panel);
    pivot.add(sc.handle(R ? -fw + 0.04 : fw - 0.04, f.r === 0 && it.rows > 1 ? fh - 0.1 : fh / 2, ft, true));
    sc.openables.push({ obj: pivot, kind: 'door', sign: R ? 1 : -1 });
  }
}
export function stlDims(sc, seg) {
  const it = sc.k.item, z = it.d + 60;
  seg([0, it.h + 60, z], [it.w, it.h + 60, z], String(it.w), 2);
  seg([it.w + 90, 0, z], [it.w + 90, it.h, z], String(it.h), 2);
  const c0 = sc.lay.cells[0]; if (c0) seg([c0.x, c0.y + c0.h / 2, z], [c0.x + c0.w, c0.y + c0.h / 2, z], String(sc.lay.cw), 1);
}
export function stlCallouts(sc, open) {
  const it = sc.k.item, lay = sc.lay, out = [], P = (a, y, z) => new THREE.Vector3(a, y, z).multiplyScalar(MM);
  out.push({ text: `Ячейки ${lay.cw} × ${lay.rh} мм`, p: P(it.w / 2, it.h - T - lay.rh / 2, it.d / 2) });
  if (it.mount === 'wall') out.push({ text: 'Крепление к стене', p: P(T + 15, it.h - T - 20, 10) });
  if (lay.doors.length) out.push({ text: `Дверцы на петлях — ${lay.doors.length} шт`, p: P(lay.doors[0].x + lay.doors[0].w / 2, lay.doors[0].y + lay.doors[0].h / 2, it.d + FT) });
  return out;
}
// ---------- 2D ----------
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const [a, v] of Object.entries(attrs)) e.setAttribute(a, v); if (parent) parent.appendChild(e); return e; };
const tx = (p, x, y, s, size, at = {}) => { const t = el('text', { x, y, 'font-size': size, 'text-anchor': 'middle', 'dominant-baseline': 'middle', ...at }, p); t.textContent = s; return t; };
export function renderStlWall(svg, k, lay, decors, { dims = false } = {}) {
  svg.innerHTML = ''; const it = k.item, W = it.w, H = it.h, pad = dims ? 320 : 180, Y = y => H - y;
  svg.setAttribute('viewBox', `${-pad} ${-pad} ${W + 2 * pad} ${H + 2 * pad}`);
  el('rect', { x: -pad, y: -pad, width: W + 2 * pad, height: H + 2 * pad, class: 'bg' }, svg);
  el('rect', { x: 0, y: 0, width: W, height: H, fill: '#8d877d' }, svg);
  for (const c of lay.cells) el('rect', { x: c.x, y: Y(c.y + c.h), width: c.w, height: c.h, fill: lay.back ? '#f1eee8' : '#fbfaf8' }, svg);
  if (it.plinth) el('rect', { x: 0, y: Y(it.plinth), width: W, height: it.plinth, fill: '#bdb8b0' }, svg);
  const dc = decors[k.materials.facadeLow] || {}, fc = /^#[0-9a-f]{3,8}$/i.test(dc.color || '') ? dc.color : '#d6d1c8';
  for (const f of lay.doors) { const R = f.hinge === 'R';
    el('rect', { x: f.x, y: Y(f.y + f.h), width: f.w, height: f.h, fill: fc, stroke: '#6d6a64', 'stroke-width': 6, rx: 4 }, svg);
    const n = hingesOf(f.h), hx = R ? f.x + f.w - 40 : f.x + 16;
    for (let i = 0; i < n; i++) { const hy = f.y + 80 + (f.h - 160) * (i / (n - 1)); el('rect', { x: hx, y: Y(hy) - 25, width: 24, height: 50, fill: '#55555a', rx: 6 }, svg); }
    el('polyline', { points: `${R ? f.x : f.x + f.w},${Y(f.y + f.h)} ${R ? f.x + f.w : f.x},${Y(f.y + f.h / 2)} ${R ? f.x : f.x + f.w},${Y(f.y)}`, fill: 'none', stroke: '#9a958d', 'stroke-width': 4, 'stroke-dasharray': '30 20' }, svg); }
  el('line', { x1: -pad, y1: H, x2: W + pad, y2: H, class: 'floor' }, svg);
  tx(svg, W / 2, H + 100, `${it.cols} × ${it.rows} ячеек · ячейка ${lay.cw} × ${lay.rh}`, 70, { class: 'mw' });
  if (dims) { tx(svg, W / 2, -120, String(W), 80, { class: 'mw' }); tx(svg, W + 160, H / 2, String(H), 80, { class: 'mw', transform: `rotate(-90 ${W + 160} ${H / 2})` }); }
}
export function renderStlPlan(svg, k, lay) {
  svg.innerHTML = ''; const it = k.item, W = it.w, D = it.d + 500;
  svg.setAttribute('viewBox', `-300 -300 ${W + 600} ${D + 600}`);
  el('rect', { x: -300, y: -300, width: W + 600, height: D + 600, class: 'bg' }, svg);
  el('line', { x1: -300, y1: it.mount === 'wall' ? -40 : -260, x2: W + 300, y2: it.mount === 'wall' ? -40 : -260, class: 'wall' }, svg);
  const g = el('g', { class: 'mod' }, svg); el('rect', { x: 6, y: 6, width: W - 12, height: it.d - 12, rx: 10 }, g);
  for (let c = 1; c < it.cols; c++) el('line', { x1: c * (lay.cw + T) + T / 2, y1: 0, x2: c * (lay.cw + T) + T / 2, y2: it.d, stroke: '#6d6d6d', 'stroke-width': 8 }, svg);
  tx(svg, W / 2, it.d + 260, `${W} × ${it.d} · ${STL.mounts[it.mount].toLowerCase()}`, 80, { class: 'mw' });
}
// ---------- шторки ----------
export function stlSheet(name, { k, lay, decorList, esc }) {
  const it = k.item;
  if (name === 'shape') return `<h3>Стеллаж</h3><div class="note">Сетка ячеек из ЛДСП. Можно открытый или с дверцами.</div>
    <div class="sec">Дверцы</div><div class="chips">${Object.entries(STL.fronts).map(([v, n]) => `<button class="chip ${it.fronts === v ? 'on' : ''}" data-sfront="${v}">${n}</button>`).join('')}</div>
    <div class="sec">Установка</div><div class="chips">${Object.entries(STL.mounts).map(([v, n]) => `<button class="chip ${it.mount === v ? 'on' : ''}" data-smount="${v}">${n}</button>`).join('')}</div>
    <div class="note">${it.mount === 'wall' ? 'Крепим к стене уголками у верха — стеллаж не опрокинется.' : 'Отдельно стоящий — с задней стенкой для жёсткости. Высокий лучше всё же крепить к стене.'}</div>
    ${it.mount === 'wall' ? `<div class="chips"><button class="chip ${it.back ? 'on' : ''}" data-sback="1">С задней стенкой</button><button class="chip ${!it.back ? 'on' : ''}" data-sback="0">Без задней стенки</button></div>` : ''}
    <div class="sec">Другое изделие</div><div class="chips"><button class="chip" data-act="pickKind">Сменить изделие</button></div>`;
  if (name === 'walls') { const f = (key, label, val) => `<label class="field" style="flex:1;min-width:0"><span>${label}</span><input inputmode="numeric" data-sdim="${key}" value="${esc(val)}"></label>`;
    return `<h3>Размеры</h3><div class="note">Ширина, высота и глубина, мм.</div>${f('w', 'Ширина', it.w)}${f('h', 'Высота', it.h)}${f('d', 'Глубина', it.d)}
      <div class="sec">Цоколь</div><div class="chips">${[0, 60, 100].map(v => `<button class="chip ${it.plinth === v ? 'on' : ''}" data-splinth="${v}">${v ? v + ' мм' : 'Без цоколя'}</button>`).join('')}</div>
      <div class="row2"><button class="btn main" data-act="sApply">Применить</button></div>`; }
  if (name === 'modules') return `<h3>Ячейки</h3><div class="note">Ячейка ${esc(lay.cw)} × ${esc(lay.rh)} мм (не меньше ${CELL_MIN}).</div>
    <div class="stepper"><span class="lbl">Колонок</span><button data-scols="-1">−</button><div class="val">${esc(it.cols)}</div><button data-scols="1">+</button></div>
    <div class="stepper"><span class="lbl">Полок по высоте</span><button data-srows="-1">−</button><div class="val">${esc(it.rows)}</div><button data-srows="1">+</button></div>
    <div class="row2"><button class="btn main" data-act="sAuto">Как удобно (около 400 × 350)</button></div>`;
  if (name === 'colors') return colorsSheet(k, decorList, esc, it.fronts !== 'open');
  return '';
}
