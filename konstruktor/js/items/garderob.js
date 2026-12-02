// Гардеробная из ЛДСП: открытые секции вдоль стен (линия / Г / П), наполнение — те же зоны, что у кухни и купе.
import * as THREE from 'three';
import { layoutInner, roomOf } from '../model.js';
import { addKromka } from './kupe.js';

const MM = 0.001, T = 16;
const clampN = (v, lo, hi, def) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def; };
export const GAR = { shapes: { I: 'Линия', L: 'Угол Г', U: 'П-образная' }, walls: { I: ['A'], L: ['A', 'B'], U: ['B', 'A', 'C'] }, kitchenShape: { I: 'straight', L: 'L', U: 'U' } };
const WN = { A: 'Стена 1', B: 'Стена 2', C: 'Стена 3' };

// длина ряда секций на стене: стена A — целиком, B и C — от глубины гардеробной (угол занят рядом A)
export const runLen = (it, wall) => wall === 'A' ? it.walls.A : it.walls[wall] - it.d;
export const runStart = (it, wall) => wall === 'A' ? 0 : it.d;
function presetInner(kind, hIn) {
  const top = Math.max(300, hIn - 400);
  if (kind === 'rod') return { split: 'h', pos: top, a: { fill: 'rod' }, b: { fill: null } };
  if (kind === 'rod2') return { split: 'h', pos: top, a: { split: 'h', pos: Math.round(top / 2), a: { fill: 'rod' }, b: { fill: 'rod' } }, b: { fill: null } };
  if (kind === 'shoes') return { split: 'h', pos: top, a: { split: 'h', pos: 320, a: { fill: 'shoes' }, b: { fill: 'rod' } }, b: { fill: null } };
  let n = { fill: null }; for (let y = Math.floor((top - 200) / 350); y >= 1; y--) n = { split: 'h', pos: 350, a: { fill: null }, b: n };
  return { split: 'h', pos: top, a: { split: 'h', pos: 420, a: { fill: 'drawer' }, b: n }, b: { fill: null } };
}
// секции на стене: ширины около 800, наборы по очереди
export function autoWall(it, wall) {
  const L = runLen(it, wall), n = Math.max(1, Math.round((L - T) / 816)), w = Math.floor((L - (n + 1) * T) / n / 10) * 10, kinds = ['rod', 'shelves', 'rod2', 'shoes'];
  const hIn = it.h - it.plinth - 2 * T;
  return Array.from({ length: n }, (_, i) => ({ wall, w: i === n - 1 ? L - (n + 1) * T - w * (n - 1) : w, inner: presetInner(kinds[(i + (wall === 'A' ? 0 : 1)) % 4], hIn) }));
}
export function garDefaults(room) {
  const it = { shape: 'L', walls: { A: 2800, B: 2000, C: 2000 }, h: Math.min(room.ceiling, 2500), d: 550, plinth: 60, sections: [] };
  for (const w of GAR.walls[it.shape]) it.sections.push(...autoWall(it, w));
  return it;
}
export function sanitizeGar(src, room) {
  const d0 = garDefaults(room); if (!src || typeof src !== 'object') return d0;
  const W = src.walls && typeof src.walls === 'object' ? src.walls : {};
  const it = { shape: GAR.shapes[src.shape] ? src.shape : d0.shape, walls: { A: clampN(W.A, 900, 6000, 2800), B: clampN(W.B, 900, 6000, 2000), C: clampN(W.C, 900, 6000, 2000) },
    h: clampN(src.h, 1800, Math.min(3200, room.ceiling), d0.h), d: clampN(src.d, 300, 700, 550), plinth: [0, 60, 100].includes(+src.plinth) ? +src.plinth : 60, sections: [] };
  const clean = (n, dep) => { if (!n || typeof n !== 'object') return { fill: null };
    if ((n.split === 'h' || n.split === 'v') && dep < 8) return { split: n.split, pos: clampN(n.pos, 0, 4000, 300), a: clean(n.a, dep + 1), b: clean(n.b, dep + 1) };
    return { fill: ['drawer', 'rod', 'basket', 'panto', 'trousers', 'shoes'].includes(n.fill) ? n.fill : null }; };
  const walls = GAR.walls[it.shape];
  for (const s of (Array.isArray(src.sections) ? src.sections : []).slice(0, 40))
    if (s && typeof s === 'object' && walls.includes(s.wall)) it.sections.push({ wall: s.wall, w: clampN(s.w, 300, 1200, 800), inner: clean(s.inner, 0) });
  for (const w of walls) if (!it.sections.some(s => s.wall === w)) it.sections.push(...autoWall(it, w));
  return it;
}
export function garRoom(it, room) { return { ...room, walls: { ...room.walls, A: it.walls.A, B: it.shape === 'I' ? 600 : it.walls.B, C: it.walls.C } }; }

export function layoutGar(k) {
  const it = k.item, S = { ...k.sizes, board: T }, mods = [], fill = {};
  for (const wall of GAR.walls[it.shape]) {
    let x = runStart(it, wall);
    k.item.sections.forEach((sec, idx) => { if (sec.wall !== wall) return;
      const L = { idx, src: sec, type: 'gar_sec', kind: 'sec', row: 'sec', wall, a: x, w: sec.w + 2 * T, y0: it.plinth, h: it.h - it.plinth, d: it.d, top: true, shelves: [], facades: [], legs: 0 };
      layoutInner(L, sec, S); mods.push(L); x += sec.w + T; });
    const used = x + T - runStart(it, wall), cap = runLen(it, wall);
    fill[wall + 'sec'] = { used, cap, diff: used - cap };
  }
  const pts = [];
  for (const m of mods) for (const [aa, zz] of [[m.a, 0], [m.a + m.w, 0], [m.a, m.d], [m.a + m.w, m.d]]) for (const yy of [0, it.h]) pts.push(wp(k, m.wall, aa, yy, zz));
  return { kind: 'garderob', modules: mods, runs: { counter: {}, apron: {}, plinth: {} }, fill, fitPts: pts };
}
// мировые мм для стены (как у кухни)
function wp(k, wall, a, y, z) { if (wall === 'A') return [a, y, z]; if (wall === 'B') return [z, y, a]; return [k.room.walls.A - z, y, a]; }

const r2 = x => Math.round(x * 100) / 100;
export function priceGar(k, lay, P, decors) {
  const it = k.item, M = k.materials, D = id => decors[id] || { name: id, group: '' }, F = P.furnitura || {};
  const lines = [], missing = [], missingLines = []; let G = 'body';
  const U = { 'м²': 'm2', 'м': 'mp', 'шт': 'pc' };
  const add = (name, qty, unit, price) => { const q = unit === 'шт' ? qty : r2(qty); if (!(q > 0)) return;
    if (price == null || Number.isNaN(price)) { missing.push(name); missingLines.push({ g: G, name, qty: q, unit: U[unit] || 'pc' }); return; }
    if (price > 0) lines.push({ g: G, u: U[unit] || 'pc', name, qty: q, unit, price, sum: Math.round(q * price) }); };
  let body = 0, kromka = 0, np = 0; const hw = { polk: 0, drawer: 0, rod: 0, basket: 0, panto: 0, trousers: 0, shoes: 0 };
  for (const wall of GAR.walls[it.shape]) {
    const secs = lay.modules.filter(m => m.wall === wall), L = runLen(it, wall);
    body += (secs.length + 1) * it.h * it.d + 2 * L * it.d + L * it.plinth; kromka += (secs.length + 1) * it.h + 2 * L; np += secs.length + 3;
  }
  for (const L of lay.modules) {
    for (const p of L.panels) { body += (p.dir === 'h' ? p.w : p.h) * (it.d - 20); kromka += p.dir === 'h' ? p.w : p.h; np++; if (p.dir === 'h') hw.polk += 4; }
    for (const z of L.zones) { if (z.fill && hw[z.fill] !== undefined) hw[z.fill]++; if (z.fill === 'drawer') body += (2 * (it.d - 70) + 2 * z.w) * 150; }
  }
  add('Корпус — ' + D(M.corpus).name, body / 1e6, 'м²', (P.korpus_m2 || {})[D(M.corpus).group]);
  G = 'other'; addKromka(add, P, kromka, np * 2 * it.d);
  G = 'hw';
  add('Полкодержатели', hw.polk, 'шт', F.polkoderzhatel); add('Штанга с держателями', hw.rod, 'шт', F.shtanga);
  add('Ящики (направляющие)', hw.drawer, 'шт', F.napravlyayushchie); add('Корзина выдвижная', hw.basket, 'шт', F.korzina);
  add('Пантограф', hw.panto, 'шт', F.pantograf); add('Брючница', hw.trousers, 'шт', F.bryuchnica); add('Обувная полка', hw.shoes, 'шт', F.obuvnica);
  add('Опоры', lay.modules.length * 2 + GAR.walls[it.shape].length * 2, 'шт', F.opora);
  const goods = lines.reduce((s, l) => s + l.sum, 0);
  if (P.sborka_procent === 0) { } else if (P.sborka_procent != null) { const sb = Math.round(goods * P.sborka_procent / 100); lines.push({ g: 'work', u: 'pc', name: `Сборка и монтаж (${P.sborka_procent}%)`, qty: 1, unit: '', price: sb, sum: sb }); } else missing.push('Сборка и монтаж');
  if (P.dostavka === 0) { } else if (P.dostavka != null) lines.push({ g: 'work', u: 'pc', name: 'Доставка', qty: 1, unit: '', price: P.dostavka, sum: P.dostavka }); else missing.push('Доставка');
  const total = lines.reduce((s, l) => s + l.sum, 0), rz = P.razbros || { ot: 0.95, do: 1.15 };
  return { lines, missing, missingLines, total, ot: Math.round(total * rz.ot), do: Math.round(total * rz.do), neVhodit: 'двери, подсветка, зеркала' };
}

// ---------- 3D ----------
export function buildGar(sc) {
  const k = sc.k, it = k.item, lay = sc.lay, t = T * MM, corpus = sc.decorMat(k.materials.corpus, it.d * MM, it.h * MM);
  sc.kitchen = new THREE.Group(); sc.world.add(sc.kitchen); sc.groups = {}; sc.modRoots = {};
  for (const w of GAR.walls[it.shape]) sc.groups[w] = sc.wallGroup(w);
  const d = it.d * MM, H = it.h * MM, p = it.plinth * MM;
  for (const wall of GAR.walls[it.shape]) {
    const g = sc.groups[wall], a0 = runStart(it, wall), L = runLen(it, wall), x = sc.sx(wall, a0, L), len = L * MM;
    sc.shell.push(sc.box(g, len, t, d, corpus, x, H - t, 0));                     // крыша ряда
    sc.shell.push(sc.box(g, len, t, d, corpus, x, p, 0));                         // дно
    if (p) sc.box(g, len, p, t, corpus, x, 0, d - 0.05);                          // цоколь
  }
  for (const L of lay.modules) {
    const g = sc.groups[L.wall], root = new THREE.Group(); root.position.x = sc.sx(L.wall, L.a, L.w); root.userData.modIdx = L.idx; g.add(root);
    const w = L.w * MM, h = L.h * MM, y0 = L.y0 * MM;
    sc.modRoots[L.idx] = { root, w, h, d, y0 };
    sc.shell.push(sc.box(root, t, h, d, corpus, 0, y0, 0)); sc.shell.push(sc.box(root, t, h, d, corpus, w - t, y0, 0));
    if (L.inner) sc.buildInner(root, L, d, corpus);
  }
}
export function garDims(sc, seg) {
  const k = sc.k, it = k.item;
  for (const L of sc.lay.modules) { const a = L.a + T, b = L.a + L.w - T, y = it.h + 60, z = it.d + 40; seg(wp(k, L.wall, a, y, z), wp(k, L.wall, b, y, z), String(Math.round(L.src.w)), 1); }
  for (const wall of GAR.walls[it.shape]) seg(wp(k, wall, 0, 15, it.d + 260), wp(k, wall, it.walls[wall], 15, it.d + 260), String(it.walls[wall]), 3);
  const hw = it.shape === 'U' ? 'C' : 'A', ha = it.walls[hw] + 90;
  seg(wp(k, hw, ha, 0, 300), wp(k, hw, ha, it.h, 300), String(it.h), 2);
}
export function garCallouts(sc, open) {
  const k = sc.k, out = [], seen = new Set(), names = { rod: 'Штанга для плечиков', drawer: 'Ящики с доводчиком', basket: 'Корзина выдвижная', panto: 'Пантограф', trousers: 'Брючница', shoes: 'Обувная полка' };
  for (const L of sc.lay.modules) for (const z of L.zones) if (z.fill && !seen.has(z.fill) && names[z.fill]) { seen.add(z.fill);
    out.push({ text: names[z.fill], p: new THREE.Vector3(...wp(k, L.wall, L.a + z.x + z.w / 2, z.y + Math.min(z.h, 300) / 2, k.item.d / 2)).multiplyScalar(MM) }); }
  return out;
}
// ---------- 2D ----------
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const [a, v] of Object.entries(attrs)) e.setAttribute(a, v); if (parent) parent.appendChild(e); return e; };
const tx = (p, x, y, s, size, at = {}) => { const t = el('text', { x, y, 'font-size': size, 'text-anchor': 'middle', 'dominant-baseline': 'middle', ...at }, p); t.textContent = s; return t; };
const FL = { rod: 'Штанга', drawer: 'Ящик', basket: 'Корзина', panto: 'Пантограф', trousers: 'Брючница', shoes: 'Обувь' };
export function renderGarWall(svg, k, lay, wall, { sel = null, onZone = () => { } } = {}) {
  svg.innerHTML = ''; const it = k.item, Wl = it.walls[wall], H = it.h, pad = 220, Y = y => H - y;
  svg.setAttribute('viewBox', `${-pad} ${-pad} ${Wl + 2 * pad} ${H + 2 * pad}`);
  el('rect', { x: -pad, y: -pad, width: Wl + 2 * pad, height: H + 2 * pad, class: 'bg' }, svg);
  el('rect', { x: 0, y: 0, width: Wl, height: H, class: 'wallface' }, svg);
  const ex = (a, w) => wall === 'B' ? Wl - a - w : a;
  if (wall !== 'A') el('rect', { x: ex(0, it.d), y: 0, width: it.d, height: H, class: 'corner' }, svg);
  for (const L of lay.modules.filter(m => m.wall === wall)) {
    const ox = ex(L.a, L.w);
    for (const z of L.zones) { const on = sel && sel.modIdx === L.idx && sel.path === z.path, zx = wall === 'B' ? ox + L.w - z.x - z.w : ox + z.x;
      const r = el('rect', { x: zx, y: Y(z.y + z.h), width: z.w, height: z.h, fill: on ? '#fff3c4' : '#f4f1ec', stroke: on ? '#f5b400' : '#b9b4ac', 'stroke-width': on ? 18 : 5, style: 'cursor:pointer' }, svg);
      r.addEventListener('click', e => { e.stopPropagation(); onZone({ modIdx: L.idx, path: z.path }); });
      if (z.fill) tx(svg, zx + z.w / 2, Y(z.y + z.h / 2), FL[z.fill] || z.fill, 70, { class: 'mt', 'pointer-events': 'none' }); }
    el('rect', { x: ox, y: Y(it.h), width: T, height: it.h - it.plinth, fill: '#8d877d' }, svg); el('rect', { x: ox + L.w - T, y: Y(it.h), width: T, height: it.h - it.plinth, fill: '#8d877d' }, svg);
    tx(svg, ox + L.w / 2, H + 90, String(Math.round(L.src.w)), 70, { class: 'mw' });
  }
  el('line', { x1: -pad, y1: H, x2: Wl + pad, y2: H, class: 'floor' }, svg);
  tx(svg, Wl / 2, -110, `${WN[wall]} · ${Wl}`, 80, { class: 'mw' });
}
export function renderGarPlan(svg, k, lay) {
  svg.innerHTML = ''; const it = k.item, R = roomOf(k), W = R.width, D = Math.max(it.walls.B, it.walls.C) + 600;
  svg.setAttribute('viewBox', `-300 -300 ${W + 600} ${D + 600}`);
  el('rect', { x: -300, y: -300, width: W + 600, height: D + 600, class: 'bg' }, svg);
  el('line', { x1: -60, y1: -60, x2: W, y2: -60, class: 'wall' }, svg); el('line', { x1: -60, y1: -60, x2: -60, y2: D, class: 'wall' }, svg);
  if (it.shape === 'U') el('line', { x1: it.walls.A + 60, y1: -60, x2: it.walls.A + 60, y2: D, class: 'wall' }, svg);
  for (const L of lay.modules) { const p = wp(k, L.wall, L.a, 0, 0), q = wp(k, L.wall, L.a + L.w, 0, it.d);
    const g = el('g', { class: 'mod' }, svg); el('rect', { x: Math.min(p[0], q[0]) + 6, y: Math.min(p[2], q[2]) + 6, width: Math.abs(q[0] - p[0]) - 12, height: Math.abs(q[2] - p[2]) - 12, rx: 10 }, g);
    tx(g, (p[0] + q[0]) / 2, (p[2] + q[2]) / 2, String(Math.round(L.src.w)), 80, { class: 'mw' }); }
}
// ---------- шторки ----------
export function garSheet(name, { k, lay, decorList, esc, sel }) {
  const it = k.item, walls = GAR.walls[it.shape];
  if (name === 'shape') return `<h3>Гардеробная</h3><div class="note">Открытые секции из ЛДСП вдоль стен.</div><div class="chips" style="margin-top:10px">` +
    Object.entries(GAR.shapes).map(([v, n]) => `<button class="chip ${it.shape === v ? 'on' : ''}" data-gshape="${v}">${n}</button>`).join('') + '</div><div class="sec">Другое изделие</div><div class="chips"><button class="chip" data-act="pickKind">Сменить изделие</button></div>';
  if (name === 'walls') return `<h3>Размеры</h3><div class="note">Длины стен, высота и глубина секций, мм.</div>` +
    walls.map(w => `<label class="field"><span>${WN[w]}</span><input inputmode="numeric" data-gwall="${w}" value="${esc(it.walls[w])}"></label>`).join('') +
    `<div style="display:flex;gap:8px"><label class="field" style="flex:1"><span>Высота</span><input inputmode="numeric" data-gdim="h" value="${esc(it.h)}"></label><label class="field" style="flex:1"><span>Глубина</span><input inputmode="numeric" data-gdim="d" value="${esc(it.d)}"></label></div>
    <div class="row2"><button class="btn main" data-act="gApply">Разложить секции</button></div>`;
  if (name === 'modules') return `<h3>Секции по стенам</h3>` + walls.map(w => { const f = lay.fill[w + 'sec'];
    return `<div class="wallrow"><b>${WN[w]} · ${esc(it.walls[w])}</b><div class="f ${f && f.diff ? 'bad' : ''}">занято ${esc(f ? f.used : 0)} из ${esc(f ? f.cap : 0)}</div>` +
      it.sections.map((s, i) => s.wall === w ? `<div class="stepper"><span class="lbl">${esc(s.w)}</span><button data-ksec="${i}" data-kw="-1">−</button><div class="val">${esc(s.w)} мм</div><button data-ksec="${i}" data-kw="1">+</button></div>` : '').join('') +
      `<div class="acts"><button data-gadd="${w}">+ секция</button><button data-gdel="${w}">− секция</button><button data-gauto="${w}">Поровну</button></div></div>`; }).join('');
  if (name === 'colors') return `<h3>Цвет ЛДСП</h3><div class="sw">${decorList.filter(d => d.for.includes('corpus') || d.for.includes('facade')).filter((d, i, a) => a.findIndex(x => x.id === d.id) === i).map(d => {
    const t = d.tex ? `background-image:url(assets/thumbs/${d.tex}.jpg)` : `background:${/^#[0-9a-f]{3,8}$/i.test(d.color || '') ? d.color : '#ccc'}`;
    return `<button data-kcorpus="${esc(d.id)}" class="${k.materials.corpus === d.id ? 'on' : ''}"><span class="chipimg" style="${t}"></span>${esc(d.name)}</button>`; }).join('')}</div>`;
  if (name === 'section') { const s = it.sections[sel] || it.sections[0];
    return `<h3>Секция · ${WN[s.wall]}</h3><div class="stepper"><span class="lbl">Ширина</span><button data-ksec="${sel}" data-kw="-1">−</button><div class="val">${esc(s.w)} мм</div><button data-ksec="${sel}" data-kw="1">+</button></div>
      <div class="sec">Готовые наборы</div><div class="chips"><button class="chip" data-gset="rod">Плечики</button><button class="chip" data-gset="rod2">Две штанги</button><button class="chip" data-gset="shelves">Ящик + полки</button><button class="chip" data-gset="shoes">Обувь + плечики</button></div>
      <div class="row2"><button class="btn main" data-act="zdone">Готово</button></div>`; }
  return '';
}
export const garPreset = presetInner;
