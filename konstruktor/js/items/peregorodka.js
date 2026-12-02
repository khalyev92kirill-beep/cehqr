// Перегородка-купе: раздвижные полотна в проёме (как двери купе — то же деление и заполнение).
// Проём — в межкомнатной стене поперёк комнаты. Рельс: по полу (с верхней направляющей) или подвесной.
import * as THREE from 'three';
import { KUPE } from './kupe.js';

const MM = 0.001;
const clampN = (v, lo, hi, def) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def; };
const ID = v => typeof v === 'string' && /^[A-Za-z0-9_:.-]{1,80}$/.test(v) ? v : '';
export const PER = { tracks: { floor: 'Рельс по полу', hang: 'Подвесная' }, sides: { L: 'Влево', R: 'Вправо' }, Z: 1700, X0: 600 };
export const autoPanels = w => w < 1600 ? 2 : w < 2600 ? 3 : 4;

function doorsFor(n, old, dec, fixed) {
  return Array.from({ length: n }, (_, i) => old[i] || { tpl: 'three', parts: [{ fill: dec.ldsp }, { fill: dec.glass || dec.mirror }, { fill: dec.ldsp }].map((p, j, a) => ({ f: 1 / a.length, fill: p.fill })) });
}
export function perDefaults(room, dec) {
  const w = 2000, n = autoPanels(w);
  return { w, h: Math.min(room.ceiling, 2600), n, track: 'floor', side: 'L', fixed: 0, doors: { n, profile: dec.profile, list: doorsFor(n, [], dec) } };
}
export function sanitizePer(src, room, dec) {
  const d0 = perDefaults(room, dec);
  if (!src || typeof src !== 'object') return d0;
  const n = clampN(src.n, 2, 4, d0.n), it = { w: clampN(src.w, 900, 6000, d0.w), h: clampN(src.h, 1800, Math.min(3200, room.ceiling), d0.h), n,
    track: src.track === 'hang' ? 'hang' : 'floor', side: src.side === 'R' ? 'R' : 'L', fixed: clampN(src.fixed, 0, n - 1, 0),
    doors: { n, profile: ID(src.doors && src.doors.profile) || d0.doors.profile, list: [] } };
  const L = src.doors && Array.isArray(src.doors.list) ? src.doors.list : [];
  for (let i = 0; i < n; i++) { const s = L[i] && typeof L[i] === 'object' ? L[i] : d0.doors.list[i % d0.doors.list.length];
    const tpl = Object.prototype.hasOwnProperty.call(KUPE.tpls, s.tpl) ? s.tpl : 'whole', parts = Array.isArray(s.parts) ? s.parts : [];
    it.doors.list.push({ tpl, parts: KUPE.tpls[tpl].map((f, j) => ({ f, fill: ID(parts[j] && parts[j].fill) || dec.ldsp })) }); }
  return it;
}
export function setPanels(it, n, dec) { it.n = n; it.doors.n = n; it.doors.list = doorsFor(n, it.doors.list, dec); it.fixed = Math.min(it.fixed, n - 1); }

export function layoutPer(k) {
  const it = k.item, sy = KUPE.sys, n = it.n, dw = Math.round((it.w + (n - 1) * sy.overlap) / n), dh = it.h - (it.track === 'hang' ? 25 : 35);
  const doors = it.doors.list.map((dr, i) => {
    const innerH = dh - 2 * sy.profH - (dr.parts.length - 1) * sy.divH; let y = sy.profH;
    const parts = dr.parts.map((p, j) => { const ph = Math.round(innerH * p.f); const o = { j, y, h: ph, fill: p.fill }; y += ph + sy.divH; return o; });
    // неподвижные полотна — со стороны, противоположной откатыванию
    const fixed = it.side === 'L' ? i >= n - it.fixed : i < it.fixed;
    return { i, x: i * (dw - sy.overlap), w: dw, h: dh, y0: it.track === 'hang' ? 12 : 18, track: i % 2, parts, tpl: dr.tpl, fixed };
  });
  const warn = dw > 1300 ? 'Полотна шире 1300 мм — лучше добавить полотно' : dw < 500 ? 'Полотна уже 500 мм — лучше убрать полотно' : '';
  const x0 = PER.X0, z = PER.Z;
  return { kind: 'peregorodka', modules: [], doors, x0, dw, dh, warn, runs: { counter: {}, apron: {}, plinth: {} }, fill: {},
    fitPts: [[x0 - 300, 0, z], [x0 + it.w + 300, 0, z], [x0 - 300, it.h, z], [x0 + it.w + 300, it.h, z], [x0, 0, z - 400], [x0 + it.w, 0, z + 400]] };
}

const r2 = x => Math.round(x * 100) / 100;
export function pricePer(k, lay, P, decors) {
  const it = k.item, D = id => decors[id] || { name: id, group: '' }, F = P.furnitura || {};
  const lines = [], missing = [], missingLines = []; let G = 'front';
  const U = { 'м²': 'm2', 'м': 'mp', 'шт': 'pc' };
  const add = (name, qty, unit, price) => { const q = unit === 'шт' ? qty : r2(qty); if (!(q > 0)) return;
    if (price == null || Number.isNaN(price)) { missing.push(name); missingLines.push({ g: G, name, qty: q, unit: U[unit] || 'pc' }); return; }
    if (price > 0) lines.push({ g: G, u: U[unit] || 'pc', name, qty: q, unit, price, sum: Math.round(q * price) }); };
  const pr = (t, id) => (t || {})[D(id).group];
  const ins = {}; let glass = 0, prof = 0;
  for (const dr of lay.doors) { prof += 2 * dr.h + 2 * dr.w + (dr.parts.length - 1) * dr.w;
    for (const p of dr.parts) { const a = (dr.w - 2 * KUPE.sys.profW) * p.h; ins[p.fill] = (ins[p.fill] || 0) + a; if (/mirror|glass|zerk|stek|lakob/i.test(p.fill + ' ' + D(p.fill).group)) glass += a; } }
  for (const [id, a] of Object.entries(ins)) add('Полотна — ' + D(id).name, a / 1e6, 'м²', pr(P.vstavka_m2, id));
  add('Профиль — ' + D(it.doors.profile).name, prof / 1000, 'м', pr(P.profil_mp, it.doors.profile));
  G = 'hw';
  const moving = lay.doors.filter(d => !d.fixed).length;
  add('Направляющая верхняя', it.w / 1000 * (it.track === 'hang' ? 1 : 1), 'м', F.kupe_rels_verh);
  if (it.track === 'floor') { add('Направляющая нижняя', it.w / 1000, 'м', F.kupe_rels_niz); add('Ролики (комплект на полотно)', moving, 'шт', F.kupe_rolik); }
  else add('Подвесной механизм', moving, 'шт', F.peregorodka_podves);
  add('Стопоры', moving, 'шт', F.kupe_stopor);
  add('Плёнка безопасности на стекло/зеркало', glass / 1e6, 'м²', F.plenka_bezop);
  const goods = lines.reduce((s, l) => s + l.sum, 0);
  if (P.sborka_procent === 0) { } else if (P.sborka_procent != null) { const sb = Math.round(goods * P.sborka_procent / 100); lines.push({ g: 'work', u: 'pc', name: `Сборка и монтаж (${P.sborka_procent}%)`, qty: 1, unit: '', price: sb, sum: sb }); } else missing.push('Сборка и монтаж');
  if (P.dostavka === 0) { } else if (P.dostavka != null) lines.push({ g: 'work', u: 'pc', name: 'Доставка', qty: 1, unit: '', price: P.dostavka, sum: P.dostavka }); else missing.push('Доставка');
  const total = lines.reduce((s, l) => s + l.sum, 0), rz = P.razbros || { ot: 0.95, do: 1.15 };
  return { lines, missing, missingLines, total, ot: Math.round(total * rz.ot), do: Math.round(total * rz.do), neVhodit: 'подготовка проёма, отделка стен' };
}

// ---------- 3D ----------
export function buildPer(sc) {
  const k = sc.k, it = k.item, lay = sc.lay, M = sc.mat, H = sc.room.ceiling * MM, W = sc.room.width * MM;
  sc.kitchen = new THREE.Group(); sc.world.add(sc.kitchen); sc.groups = {};
  M.plaster2 ??= new THREE.MeshStandardMaterial({ color: '#ece7df', roughness: 0.95 });
  M.mirror ??= new THREE.MeshStandardMaterial({ color: '#e8ecef', metalness: 1, roughness: 0.03 });
  M.glassMat ??= new THREE.MeshPhysicalMaterial({ color: '#f2f4f5', roughness: 0.45, transparent: true, opacity: 0.85 });
  const x0 = lay.x0 * MM, w = it.w * MM, h = it.h * MM, z = PER.Z * MM, T = 0.1;
  // стена с проёмом поперёк комнаты
  sc.box(sc.kitchen, x0, H, T, M.plaster2, 0, 0, z - T / 2);
  sc.box(sc.kitchen, Math.max(0.1, W - x0 - w), H, T, M.plaster2, x0 + w, 0, z - T / 2);
  if (h < H - 0.01) sc.box(sc.kitchen, w, H - h, T, M.plaster2, x0, h, z - T / 2);
  // направляющие
  sc.box(sc.kitchen, w, 0.03, 0.09, M.brushed, x0, h - 0.03, z - 0.045);
  if (it.track === 'floor') sc.box(sc.kitchen, w, 0.008, 0.09, M.brushed, x0, 0, z - 0.045);
  const pw = KUPE.sys.profW * MM, ph = KUPE.sys.profH * MM, profM = sc.decorMat(it.doors.profile, 0.03, h);
  const insM = (id, iw, ih) => { const d = sc.decors[id] || {}; return d.insert === 'mirror' ? M.mirror : d.insert === 'glass' ? M.glassMat : sc.decorMat(id, iw, ih, true); };
  for (const dr of lay.doors) {
    const g = new THREE.Group(), dx = x0 + dr.x * MM, dw = dr.w * MM, dh = dr.h * MM;
    g.position.set(dx, dr.y0 * MM, z + (dr.track ? 0.005 : -0.035)); g.userData.kupeDoor = dr.i; sc.kitchen.add(g);
    sc.box(g, pw, dh, 0.03, profM, 0, 0, 0); sc.box(g, pw, dh, 0.03, profM, dw - pw, 0, 0);
    sc.box(g, dw - 2 * pw, ph, 0.024, profM, pw, 0, 0.003); sc.box(g, dw - 2 * pw, ph, 0.024, profM, pw, dh - ph, 0.003);
    for (const pt of dr.parts) { const iw = dw - 2 * pw, ih = pt.h * MM, m = new THREE.Mesh(new THREE.BoxGeometry(iw, ih, 0.008), insM(pt.fill, iw, ih));
      m.position.set(pw + iw / 2, pt.y * MM + ih / 2, 0.015); m.castShadow = m.receiveShadow = true; m.userData.kupePart = { door: dr.i, part: pt.j }; g.add(m);
      if (pt.j > 0) sc.box(g, iw, KUPE.sys.divH * MM, 0.022, profM, pw, pt.y * MM - KUPE.sys.divH * MM, 0.004); }
    sc.fronts.push(g);
    if (!dr.fixed && dr.track) sc.openables.push({ obj: g, kind: 'slide', x0: dx, dx: (it.side === 'L' ? -1 : 1) * (dr.w - KUPE.sys.overlap) * MM });
  }
}
export function perDims(sc, seg) {
  const it = sc.k.item, x0 = sc.lay.x0, z = PER.Z + 200;
  seg([x0, it.h + 80, z], [x0 + it.w, it.h + 80, z], String(it.w), 3);
  seg([x0 + it.w + 90, 0, z], [x0 + it.w + 90, it.h, z], String(it.h), 3);
}
export function perCallouts(sc, open) {
  const it = sc.k.item, lay = sc.lay, P = (x, y, z) => new THREE.Vector3(x * MM, y * MM, z * MM), D = id => (sc.decors[id] || {}).name || '';
  const dr = lay.doors[0];
  return [{ text: `Полотна — ${lay.doors.length} шт по ${lay.dw} мм`, p: P(lay.x0 + dr.x + dr.w / 2, it.h * 0.6, PER.Z + 30) },
    { text: PER.tracks[it.track], p: P(lay.x0 + it.w / 2, it.track === 'hang' ? it.h - 15 : 4, PER.Z) },
    { text: 'Профиль — ' + D(it.doors.profile), p: P(lay.x0 + 15, it.h * 0.4, PER.Z + 30) }];
}
// ---------- 2D план ----------
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const [a, v] of Object.entries(attrs)) e.setAttribute(a, v); if (parent) parent.appendChild(e); return e; };
export function renderPerPlan(svg, k, lay) {
  svg.innerHTML = ''; const it = k.item, W = it.w, pad = 500;
  svg.setAttribute('viewBox', `${-pad} ${-300} ${W + 2 * pad} 600`);
  el('rect', { x: -pad, y: -300, width: W + 2 * pad, height: 600, class: 'bg' }, svg);
  el('rect', { x: -pad, y: -50, width: pad, height: 100, fill: '#2a2a2a' }, svg); el('rect', { x: W, y: -50, width: pad, height: 100, fill: '#2a2a2a' }, svg);
  for (const dr of lay.doors) el('rect', { x: dr.x, y: dr.track ? 5 : -35, width: dr.w, height: 30, fill: dr.fixed ? '#9a958d' : '#4a4a4a' }, svg);
  const t = el('text', { x: W / 2, y: 150, 'font-size': 90, 'text-anchor': 'middle', class: 'mw' }, svg); t.textContent = `${W} · ${PER.tracks[it.track]} · откат ${it.side === 'L' ? 'влево' : 'вправо'}`;
}
// ---------- шторки ----------
export function perSheet(name, { k, lay, decorList, esc }) {
  const it = k.item;
  if (name === 'shape') return `<h3>Перегородка-купе</h3><div class="note">Раздвижные полотна в проёме между комнатами.</div>
    <div class="sec">Рельс</div><div class="chips">${Object.entries(PER.tracks).map(([v, n]) => `<button class="chip ${it.track === v ? 'on' : ''}" data-ptrack="${v}">${n}</button>`).join('')}</div>
    <div class="sec">Куда уезжают полотна</div><div class="chips">${Object.entries(PER.sides).map(([v, n]) => `<button class="chip ${it.side === v ? 'on' : ''}" data-pside="${v}">${n}</button>`).join('')}</div>
    <div class="sec">Глухих (неподвижных) полотен</div><div class="chips">${Array.from({ length: it.n }, (_, i) => `<button class="chip ${it.fixed === i ? 'on' : ''}" data-pfixed="${i}">${i}</button>`).join('')}</div>
    <div class="sec">Другое изделие</div><div class="chips"><button class="chip" data-act="pickKind">Сменить изделие</button></div>`;
  if (name === 'walls') return `<h3>Размеры проёма</h3><div class="note">Ширина и высота проёма, мм. Точно — на замере.</div>
    <div style="display:flex;gap:8px"><label class="field" style="flex:1"><span>Ширина</span><input inputmode="numeric" data-pdim="w" value="${esc(it.w)}"></label><label class="field" style="flex:1"><span>Высота</span><input inputmode="numeric" data-pdim="h" value="${esc(it.h)}"></label></div>
    <div class="sec">Сколько полотен</div><div class="chips">${[2, 3, 4].map(n => `<button class="chip ${it.n === n ? 'on' : ''}" data-pn="${n}">${n}</button>`).join('')}</div>
    ${lay.warn ? `<div class="note" style="color:var(--warn)">${esc(lay.warn)}</div>` : `<div class="note">Полотно ${esc(lay.dw)} мм с нахлёстом.</div>`}
    <div class="row2"><button class="btn main" data-act="pApply">Применить</button></div>`;
  if (name === 'colors') return `<h3>Профиль и полотна</h3><div class="sec">Профиль</div><div class="sw">${decorList.filter(d => d.for.includes('profile')).map(d => `<button data-kprof="${esc(d.id)}" class="${it.doors.profile === d.id ? 'on' : ''}"><span class="chipimg" style="background:${/^#[0-9a-f]{3,8}$/i.test(d.color || '') ? d.color : '#ccc'}"></span>${esc(d.name)}</button>`).join('')}</div>
    <div class="note">Заполнение полотна — нажмите полотно в 3D или на виде «Стена».</div>`;
  if (name === 'modules') return `<h3>Полотна</h3><div class="note">Нажмите полотно — деление и заполнение. Число полотен — в «Размерах».</div>`;
  return '';
}
