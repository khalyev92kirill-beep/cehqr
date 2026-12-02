// Распашной шкаф: корпус из ЛДСП у стены, по умолчанию до потолка, сверху антресоль со своими дверцами.
// Секции на 1 или 2 двери, внутри — те же зоны наполнения, что у кухни и купе. Петли — по высоте фасада, как у кухни.
import * as THREE from 'three';
import { layoutInner } from '../model.js';
import { addKromka } from './kupe.js';

const MM = 0.001, T = 16, FT = 18, GAP = 2;
const clampN = (v, lo, hi, def) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def; };
export const RAS = { mainMax: 2200, antMin: 350, antMax: 700, secMin: 300, secMax: 1100 };
// петли по высоте фасада — то же правило, что в цене кухни
export const hingesOf = h => h <= 900 ? 2 : h <= 1500 ? 3 : 4;

// высота основной части (от пола до полки антресоли) и антресоли
export function antOf(it) {
  if (!it.ant) return { main: it.h, ant: 0 };
  let ant = Math.min(RAS.antMax, Math.max(RAS.antMin, it.h - RAS.mainMax));
  if (it.h - ant < 1500) ant = 0;
  return { main: it.h - ant, ant };
}
export function rasPreset(kind, hIn) {
  const top = Math.max(300, hIn - 350);
  if (kind === 'rod') return { split: 'h', pos: top, a: { fill: 'rod' }, b: { fill: null } };
  if (kind === 'rod2') return { split: 'h', pos: top, a: { split: 'h', pos: Math.round(top / 2), a: { fill: 'rod' }, b: { fill: 'rod' } }, b: { fill: null } };
  if (kind === 'shoes') return { split: 'h', pos: top, a: { split: 'h', pos: 320, a: { fill: 'shoes' }, b: { fill: 'rod' } }, b: { fill: null } };
  let n = { fill: null }; for (let y = Math.floor((top - 200) / 350); y >= 1; y--) n = { split: 'h', pos: 350, a: { fill: null }, b: n };
  return { split: 'h', pos: top, a: { split: 'h', pos: 420, a: { fill: 'drawer' }, b: n }, b: { fill: null } };
}
const hInOf = it => antOf(it).main - it.plinth - 2 * T;
// секции поровну: двухдверные до 1000 мм, узкие (до 600) — на одну дверь
export function autoSecs(it, keepInner = true) {
  let n = 1; while ((it.w - (n + 1) * T) / n > 1000) n++;
  const w = Math.floor((it.w - (n + 1) * T) / n), kinds = ['rod', 'shelves', 'rod2', 'shoes'], old = it.sections || [];
  it.sections = Array.from({ length: n }, (_, i) => ({ w: i === n - 1 ? it.w - (n + 1) * T - w * (n - 1) : w, doors: w > 600 ? 2 : 1, hinge: i % 2 ? 'R' : 'L',
    inner: keepInner && old[i] ? old[i].inner : rasPreset(kinds[i % 4], hInOf(it)) }));
}
export function rasDefaults(room) {
  const it = { w: 1800, h: room.ceiling, d: 600, plinth: 60, ant: true, sections: [] };
  autoSecs(it, false); return it;
}
export function sanitizeRas(src, room) {
  const d0 = rasDefaults(room); if (!src || typeof src !== 'object') return d0;
  const it = { w: clampN(src.w, 600, 4800, d0.w), h: clampN(src.h, 1800, Math.min(3200, room.ceiling), d0.h), d: clampN(src.d, 350, 700, 600),
    plinth: [0, 60, 100].includes(+src.plinth) ? +src.plinth : 60, ant: src.ant !== false, sections: [] };
  const clean = (n, dep) => { if (!n || typeof n !== 'object') return { fill: null };
    if ((n.split === 'h' || n.split === 'v') && dep < 8) return { split: n.split, pos: clampN(n.pos, 0, 4000, 300), a: clean(n.a, dep + 1), b: clean(n.b, dep + 1) };
    return { fill: ['drawer', 'rod', 'basket', 'panto', 'trousers', 'shoes'].includes(n.fill) ? n.fill : null }; };
  for (const s of (Array.isArray(src.sections) ? src.sections : []).slice(0, 12))
    if (s && typeof s === 'object') it.sections.push({ w: clampN(s.w, RAS.secMin, RAS.secMax, 800), doors: +s.doors === 1 ? 1 : 2, hinge: s.hinge === 'R' ? 'R' : 'L', inner: clean(s.inner, 0) });
  if (!it.sections.length) autoSecs(it, false);
  return it;
}

// раскладка: секции (модули с наполнением) + фасады (основные и антресоль)
export function layoutRas(k) {
  const it = k.item, S = { ...k.sizes, board: T }, { main, ant } = antOf(it), mods = [], n = it.sections.length;
  let x = 0;
  it.sections.forEach((sec, idx) => {
    const L = { idx, src: sec, type: 'ras_sec', kind: 'sec', row: 'sec', wall: 'A', a: x, w: sec.w + 2 * T, y0: it.plinth, h: main - it.plinth, d: it.d, top: true, shelves: [], facades: [], legs: 0 };
    layoutInner(L, sec, S);
    // накладные фасады: на общей боковине — по половине толщины каждому
    const x0 = (idx === 0 ? 0 : T / 2) + GAP / 2, x1 = (idx === n - 1 ? L.w : L.w - T / 2) - GAP / 2, fw = x1 - x0;
    const rows = [{ y: it.plinth + GAP / 2, h: (ant ? main - T / 2 : it.h) - it.plinth - GAP, ant: false }];
    if (ant) rows.push({ y: main - T / 2 + GAP / 2, h: it.h - main + T / 2 - GAP, ant: true });
    for (const r of rows) {
      if (sec.doors === 2) { const w2 = (fw - GAP) / 2;
        L.facades.push({ kind: 'door', x: x0, y: r.y, w: w2, h: r.h, hinge: 'L', ant: r.ant }, { kind: 'door', x: x0 + w2 + GAP, y: r.y, w: w2, h: r.h, hinge: 'R', ant: r.ant }); }
      else L.facades.push({ kind: 'door', x: x0, y: r.y, w: fw, h: r.h, hinge: sec.hinge, ant: r.ant });
    }
    mods.push(L); x += sec.w + T;
  });
  const used = x + T, pts = [];
  for (const [a, z] of [[0, 0], [it.w, 0], [0, it.d + FT], [it.w, it.d + FT]]) for (const y of [0, it.h]) pts.push([a, y, z]);
  return { kind: 'raspashnoy', modules: mods, main, ant, runs: { counter: {}, apron: {}, plinth: {} }, fill: { Asec: { used, cap: it.w, diff: used - it.w } }, fitPts: pts };
}

const r2 = x => Math.round(x * 100) / 100;
export function priceRas(k, lay, P, decors) {
  const it = k.item, M = k.materials, D = id => decors[id] || { name: id, group: '' }, F = P.furnitura || {};
  const lines = [], missing = [], missingLines = []; let G = 'body';
  const U = { 'м²': 'm2', 'м': 'mp', 'шт': 'pc' };
  const add = (name, qty, unit, price) => { const q = unit === 'шт' ? qty : r2(qty); if (!(q > 0)) return;
    if (price == null || Number.isNaN(price)) { missing.push(name); missingLines.push({ g: G, name, qty: q, unit: U[unit] || 'pc' }); return; }
    if (price > 0) lines.push({ g: G, u: U[unit] || 'pc', name, qty: q, unit, price, sum: Math.round(q * price) }); };
  const n = lay.modules.length;
  let body = (n + 1) * it.h * it.d + 2 * it.w * it.d + it.w * it.plinth + (lay.ant ? it.w * (it.d - 20) : 0);
  let kromka = (n + 1) * it.h + 2 * it.w + (lay.ant ? it.w : 0), fas = 0, np = n + 3 + (lay.ant ? 1 : 0);
  const hw = { polk: 0, drawer: 0, rod: 0, basket: 0, panto: 0, trousers: 0, shoes: 0, petlya: 0, ruchka: 0, tolkatel: 0 };
  for (const L of lay.modules) {
    for (const p of L.panels) { body += (p.dir === 'h' ? p.w : p.h) * (it.d - 20); kromka += p.dir === 'h' ? p.w : p.h; np++; if (p.dir === 'h') hw.polk += 4; }
    for (const z of L.zones) { if (z.fill && hw[z.fill] !== undefined) hw[z.fill]++; if (z.fill === 'drawer') body += (2 * (it.d - 70) + 2 * z.w) * 150; }
    for (const f of L.facades) { fas += f.w * f.h; hw.petlya += hingesOf(f.h); if (f.ant) hw.tolkatel++; else hw.ruchka++; }
  }
  add('Корпус — ' + D(M.corpus).name, body / 1e6, 'м²', (P.korpus_m2 || {})[D(M.corpus).group]);
  G = 'back'; add('Задняя стенка, ХДФ', it.w * it.h / 1e6, 'м²', P.zadnyaya_m2);
  G = 'front'; add('Фасады — ' + D(M.facadeLow).name, fas / 1e6, 'м²', (P.fasad_m2 || {})[D(M.facadeLow).group]);
  G = 'other'; addKromka(add, P, kromka, np * 2 * it.d);
  G = 'hw';
  add('Петли с доводчиком', hw.petlya, 'шт', F.petlya); add('Ручки-скобы', hw.ruchka, 'шт', F.ruchka); add('Толкатели (антресоль без ручек)', hw.tolkatel, 'шт', F.tolkatel);
  add('Полкодержатели', hw.polk, 'шт', F.polkoderzhatel); add('Штанга с держателями', hw.rod, 'шт', F.shtanga);
  add('Ящики (направляющие)', hw.drawer, 'шт', F.napravlyayushchie); add('Корзина выдвижная', hw.basket, 'шт', F.korzina);
  add('Пантограф', hw.panto, 'шт', F.pantograf); add('Брючница', hw.trousers, 'шт', F.bryuchnica); add('Обувная полка', hw.shoes, 'шт', F.obuvnica);
  add('Опоры', (n + 1) * 2, 'шт', F.opora);
  const goods = lines.reduce((s, l) => s + l.sum, 0);
  if (P.sborka_procent === 0) { } else if (P.sborka_procent != null) { const sb = Math.round(goods * P.sborka_procent / 100); lines.push({ g: 'work', u: 'pc', name: `Сборка и монтаж (${P.sborka_procent}%)`, qty: 1, unit: '', price: sb, sum: sb }); } else missing.push('Сборка и монтаж');
  if (P.dostavka === 0) { } else if (P.dostavka != null) lines.push({ g: 'work', u: 'pc', name: 'Доставка', qty: 1, unit: '', price: P.dostavka, sum: P.dostavka }); else missing.push('Доставка');
  const total = lines.reduce((s, l) => s + l.sum, 0), rz = P.razbros || { ot: 0.95, do: 1.15 };
  return { lines, missing, missingLines, total, ot: Math.round(total * rz.ot), do: Math.round(total * rz.do), neVhodit: 'подсветка, зеркала, демонтаж старой мебели' };
}

// ---------- 3D ----------
export function buildRas(sc) {
  const k = sc.k, it = k.item, lay = sc.lay, t = T * MM, d = it.d * MM, H = it.h * MM, p = it.plinth * MM, W = it.w * MM, ft = FT * MM;
  const corpus = sc.decorMat(k.materials.corpus, d, H);
  sc.kitchen = new THREE.Group(); sc.world.add(sc.kitchen); sc.groups = { A: sc.wallGroup('A') }; sc.modRoots = {};
  const g = sc.groups.A;
  sc.shell.push(sc.box(g, W, t, d, corpus, 0, H - t, 0));                 // крыша
  sc.shell.push(sc.box(g, W, t, d, corpus, 0, p, 0));                     // дно
  if (p) sc.box(g, W, p, t, corpus, 0, 0, d - 0.05);                      // цоколь
  if (lay.ant) sc.shell.push(sc.box(g, W, t, d - 0.02, corpus, 0, lay.main * MM - t, 0.01));   // полка антресоли
  sc.box(g, W, H, 0.004, sc.mat.white, 0, 0, 0.002);                       // задняя стенка
  for (const L of lay.modules) {
    const root = new THREE.Group(); root.position.x = L.a * MM; root.userData.modIdx = L.idx; g.add(root);
    const w = L.w * MM, h = it.h * MM;
    sc.modRoots[L.idx] = { root, w, h: L.h * MM, d, y0: L.y0 * MM };
    sc.shell.push(sc.box(root, t, h, d, corpus, 0, 0, 0)); sc.shell.push(sc.box(root, t, h, d, corpus, w - t, 0, 0));
    if (L.inner) sc.buildInner(root, L, d, corpus);
    for (const f of L.facades) {
      const fx = f.x * MM, fy = f.y * MM, fw = f.w * MM, fh = f.h * MM, R = f.hinge === 'R';
      const panel = sc.rbox(fw, fh, ft, 0.002, sc.decorMat(k.materials.facadeLow, fw, fh, true), 3);
      const pivot = new THREE.Group(); root.add(pivot); sc.fronts.push(pivot);
      pivot.position.set(R ? fx + fw : fx, fy, d); panel.position.set(R ? -fw / 2 : fw / 2, fh / 2, ft / 2); pivot.add(panel);
      if (!f.ant) pivot.add(sc.handle(R ? -fw + 0.04 : fw - 0.04, Math.min(fh - 0.12, Math.max(0.12, 1.0 - fy)), ft, true));
      sc.openables.push({ obj: pivot, kind: 'door', sign: R ? 1 : -1 });
    }
  }
}
export function rasDims(sc, seg) {
  const it = sc.k.item, z = it.d + 60;
  seg([0, it.h + 60, z], [it.w, it.h + 60, z], String(it.w), 2);
  seg([it.w + 90, 0, z], [it.w + 90, it.h, z], String(it.h), 2);
  if (sc.lay.ant) seg([-90, sc.lay.main, z], [-90, it.h, z], String(it.h - sc.lay.main), 1);
  for (const L of sc.lay.modules) seg([L.a + T, 30, z], [L.a + L.w - T, 30, z], String(Math.round(L.src.w)), 1);
}
export function rasCallouts(sc, open) {
  const k = sc.k, it = k.item, lay = sc.lay, out = [], seen = new Set(), names = { rod: 'Штанга для плечиков', drawer: 'Ящики с доводчиком', basket: 'Корзина выдвижная', panto: 'Пантограф', trousers: 'Брючница', shoes: 'Обувная полка' };
  const P = (a, y, z) => new THREE.Vector3(a, y, z).multiplyScalar(MM);
  if (open) { for (const L of lay.modules) for (const zn of L.zones) if (zn.fill && !seen.has(zn.fill) && names[zn.fill]) { seen.add(zn.fill); out.push({ text: names[zn.fill], p: P(L.a + zn.x + zn.w / 2, zn.y + Math.min(zn.h, 300) / 2, it.d / 2) }); } }
  else {
    const f0 = lay.modules[0] && lay.modules[0].facades[0], hn = lay.modules.reduce((s, L) => s + L.facades.reduce((q, f) => q + hingesOf(f.h), 0), 0);
    if (f0) out.push({ text: `Петли с доводчиком — ${hn} шт`, p: P(f0.x + 30, f0.y + f0.h / 2, it.d + FT) });
    if (lay.ant) out.push({ text: 'Антресоль — открывается нажатием', p: P(it.w / 2, (lay.main + it.h) / 2, it.d + FT) });
    out.push({ text: 'Корпус — ' + ((sc.decors[k.materials.corpus] || {}).name || ''), p: P(it.w - 8, it.h / 3, it.d - 100) });
  }
  return out;
}
// ---------- 2D ----------
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const [a, v] of Object.entries(attrs)) e.setAttribute(a, v); if (parent) parent.appendChild(e); return e; };
const tx = (p, x, y, s, size, at = {}) => { const t = el('text', { x, y, 'font-size': size, 'text-anchor': 'middle', 'dominant-baseline': 'middle', ...at }, p); t.textContent = s; return t; };
const FL = { rod: 'Штанга', drawer: 'Ящик', basket: 'Корзина', panto: 'Пантограф', trousers: 'Брючница', shoes: 'Обувь' };
const colorOf = (decors, id) => { const d = decors[id] || {}; return /^#[0-9a-f]{3,8}$/i.test(d.color || '') ? d.color : '#d6d1c8'; };
export function renderRasWall(svg, k, lay, decors, { mode = 'doors', sel = null, onZone = () => { }, dims = false } = {}) {
  svg.innerHTML = ''; const it = k.item, W = it.w, H = it.h, pad = dims ? 320 : 180, Y = y => H - y;
  svg.setAttribute('viewBox', `${-pad} ${-pad} ${W + 2 * pad} ${H + 2 * pad}`);
  el('rect', { x: -pad, y: -pad, width: W + 2 * pad, height: H + 2 * pad, class: 'bg' }, svg);
  el('rect', { x: 0, y: 0, width: W, height: H, class: 'wallface' }, svg);
  if (mode === 'doors') {
    const fc = colorOf(decors, k.materials.facadeLow);
    for (const L of lay.modules) for (const f of L.facades) {
      const x = L.a + f.x, R = f.hinge === 'R';
      el('rect', { x, y: Y(f.y + f.h), width: f.w, height: f.h, fill: fc, stroke: '#6d6a64', 'stroke-width': 6, rx: 4 }, svg);
      // петли: метки у края навеса, число — по высоте фасада
      const n = hingesOf(f.h), hx = R ? x + f.w - 40 : x + 16;
      for (let i = 0; i < n; i++) { const hy = f.y + 100 + (f.h - 200) * (n === 1 ? 0.5 : i / (n - 1)); el('rect', { x: hx, y: Y(hy) - 30, width: 24, height: 60, fill: '#55555a', rx: 6 }, svg); }
      // линия открывания: вершина — на стороне петель (как на чертежах)
      const fx = R ? x + f.w : x; el('polyline', { points: `${R ? x : x + f.w},${Y(f.y + f.h)} ${fx},${Y(f.y + f.h / 2)} ${R ? x : x + f.w},${Y(f.y)}`, fill: 'none', stroke: '#9a958d', 'stroke-width': 4, 'stroke-dasharray': '30 20' }, svg);
      if (!f.ant) { const hy = Math.min(f.y + f.h - 120, Math.max(f.y + 120, 1000)), hx2 = R ? x + 50 : x + f.w - 50; el('line', { x1: hx2, y1: Y(hy - 80), x2: hx2, y2: Y(hy + 80), stroke: '#333', 'stroke-width': 14, 'stroke-linecap': 'round' }, svg); }
    }
    lay.modules.forEach(L => tx(svg, L.a + L.w / 2, H + 90, `${L.src.doors === 2 ? '2 двери' : '1 дверь'} · ${Math.round(L.src.w)}`, 70, { class: 'mw' }));
  } else {
    if (it.plinth) el('rect', { x: 0, y: Y(it.plinth), width: W, height: it.plinth, fill: '#d9d5ce' }, svg);
    if (lay.ant) { el('rect', { x: 0, y: Y(it.h), width: W, height: it.h - lay.main, fill: '#efece6', stroke: '#b9b4ac', 'stroke-width': 5 }, svg); tx(svg, W / 2, Y((it.h + lay.main) / 2), 'Антресоль', 70, { class: 'mw' }); }
    for (const L of lay.modules) {
      for (const z of L.zones) { const on = sel && sel.modIdx === L.idx && sel.path === z.path;
        const r = el('rect', { x: L.a + z.x, y: Y(z.y + z.h), width: z.w, height: z.h, fill: on ? '#fff3c4' : '#f4f1ec', stroke: on ? '#f5b400' : '#b9b4ac', 'stroke-width': on ? 18 : 5, style: 'cursor:pointer' }, svg);
        r.addEventListener('click', e => { e.stopPropagation(); onZone({ modIdx: L.idx, path: z.path }); });
        if (z.fill) tx(svg, L.a + z.x + z.w / 2, Y(z.y + z.h / 2), FL[z.fill] || z.fill, 70, { class: 'mt', 'pointer-events': 'none' }); }
      for (const p of L.panels) el('rect', { x: L.a + p.x, y: Y(p.y + p.h), width: p.w, height: p.h, fill: '#8d877d' }, svg);
      el('rect', { x: L.a, y: 0, width: T, height: H - it.plinth, fill: '#8d877d' }, svg); el('rect', { x: L.a + L.w - T, y: 0, width: T, height: H - it.plinth, fill: '#8d877d' }, svg);
      tx(svg, L.a + L.w / 2, H + 90, String(Math.round(L.src.w)), 70, { class: 'mw' });
    }
  }
  el('line', { x1: -pad, y1: H, x2: W + pad, y2: H, class: 'floor' }, svg);
  if (dims) { tx(svg, W / 2, -120, String(W), 80, { class: 'mw' }); tx(svg, W + 160, H / 2, String(H), 80, { class: 'mw', transform: `rotate(-90 ${W + 160} ${H / 2})` }); }
}
export function renderRasPlan(svg, k, lay) {
  svg.innerHTML = ''; const it = k.item, W = it.w, D = it.d + 700;
  svg.setAttribute('viewBox', `-300 -300 ${W + 600} ${D + 600}`);
  el('rect', { x: -300, y: -300, width: W + 600, height: D + 600, class: 'bg' }, svg);
  el('line', { x1: -300, y1: -40, x2: W + 300, y2: -40, class: 'wall' }, svg);
  for (const L of lay.modules) { const g = el('g', { class: 'mod' }, svg); el('rect', { x: L.a + 6, y: 6, width: L.w - 12, height: it.d - 12, rx: 10 }, g); tx(g, L.a + L.w / 2, it.d / 2, String(Math.round(L.src.w)), 80, { class: 'mw' });
    // двери: дуги открывания
    for (const f of L.facades.filter(f => !f.ant)) { const R = f.hinge === 'R', x0 = L.a + (R ? f.x + f.w : f.x), r = f.w;
      el('path', { d: `M ${x0} ${it.d + FT} L ${x0} ${it.d + FT + r} A ${r} ${r} 0 0 ${R ? 1 : 0} ${R ? x0 - r : x0 + r} ${it.d + FT}`, fill: 'none', stroke: '#b9b4ac', 'stroke-width': 5, 'stroke-dasharray': '24 16' }, svg); } }
  tx(svg, W / 2, it.d + 560, `${W} × ${it.d}`, 80, { class: 'mw' });
}
// ---------- шторки ----------
const swatch = (d, esc) => { const t = d.tex ? `background-image:url(assets/thumbs/${d.tex}.jpg)` : `background:${/^#[0-9a-f]{3,8}$/i.test(d.color || '') ? d.color : '#ccc'}`; return `<span class="chipimg" style="${t}"></span>${esc(d.name)}`; };
const uniq = l => l.filter((d, i, a) => a.findIndex(x => x.id === d.id) === i);
export function colorsSheet(k, decorList, esc, withFacade) {
  return (withFacade ? `<h3>Фасады</h3><div class="sw">${uniq(decorList.filter(d => d.for.includes('facade'))).map(d => `<button data-rfacade="${esc(d.id)}" class="${k.materials.facadeLow === d.id ? 'on' : ''}">${swatch(d, esc)}</button>`).join('')}</div>` : '') +
    `<h3>Корпус</h3><div class="sw">${uniq(decorList.filter(d => d.for.includes('corpus'))).map(d => `<button data-kcorpus="${esc(d.id)}" class="${k.materials.corpus === d.id ? 'on' : ''}">${swatch(d, esc)}</button>`).join('')}</div>`;
}
export function rasSheet(name, { k, lay, decorList, esc, sel }) {
  const it = k.item;
  if (name === 'shape') return `<h3>Распашной шкаф</h3><div class="note">Корпус у стены, двери на петлях с доводчиком. Сверху — антресоль до потолка.</div>
    <div class="sec">Антресоль</div><div class="chips"><button class="chip ${it.ant ? 'on' : ''}" data-rant="1">С антресолью</button><button class="chip ${!it.ant ? 'on' : ''}" data-rant="0">Без антресоли</button></div>
    <div class="sec">Высота</div><div class="chips"><button class="chip ${it.h === k.room.ceiling ? 'on' : ''}" data-rtop="ceil">До потолка (${esc(k.room.ceiling)})</button><button class="chip ${it.h !== k.room.ceiling ? 'on' : ''}" data-rtop="low">Ниже потолка</button></div>
    <div class="sec">Другое изделие</div><div class="chips"><button class="chip" data-act="pickKind">Сменить изделие</button></div>`;
  if (name === 'walls') { const f = (key, label, val) => `<label class="field" style="flex:1;min-width:0"><span>${label}</span><input inputmode="numeric" data-rdim="${key}" value="${esc(val)}"></label>`;
    return `<h3>Размеры</h3><div class="note">Ширина, высота и глубина шкафа, мм. Высота до потолка — точно на замере.</div>${f('w', 'Ширина', it.w)}${f('h', 'Высота', it.h)}${f('d', 'Глубина', it.d)}
      <div class="sec">Цоколь</div><div class="chips">${[0, 60, 100].map(v => `<button class="chip ${it.plinth === v ? 'on' : ''}" data-kplinth="${v}">${v ? v + ' мм' : 'Без цоколя'}</button>`).join('')}</div>
      <div class="row2"><button class="btn main" data-act="rApply">Применить</button></div>`; }
  if (name === 'modules') { const f = lay.fill.Asec;
    return `<h3>Секции</h3><div class="note">Ширина шкафа ${esc(it.w)} мм: занято <b class="${f.diff ? 'bad' : ''}">${esc(f.used)}</b>. Узкая секция — на одну дверь, широкая — на две.</div>` +
      it.sections.map((s, i) => `<div class="stepper"><span class="lbl">Секция ${i + 1}</span><button data-ksec="${i}" data-kw="-1">−</button><div class="val">${esc(s.w)} мм</div><button data-ksec="${i}" data-kw="1">+</button></div><div class="chips" style="margin:-2px 0 10px"><button class="chip ${s.doors === 1 ? 'on' : ''}" data-rdoors="${i}" data-n="1">1 дверь</button><button class="chip ${s.doors === 2 ? 'on' : ''}" data-rdoors="${i}" data-n="2">2 двери</button></div>`).join('') +
      `<div class="row2"><button class="btn" data-act="rDel">− секция</button><button class="btn" data-act="rAdd">+ секция</button><button class="btn main" data-act="rEven">Поровну</button></div>`; }
  if (name === 'colors') return colorsSheet(k, decorList, esc, true);
  if (name === 'section') { const s = it.sections[sel] || it.sections[0];
    return `<h3>Секция ${sel + 1}</h3><div class="stepper"><span class="lbl">Ширина</span><button data-ksec="${sel}" data-kw="-1">−</button><div class="val">${esc(s.w)} мм</div><button data-ksec="${sel}" data-kw="1">+</button></div>
      <div class="sec">Двери</div><div class="chips"><button class="chip ${s.doors === 1 ? 'on' : ''}" data-rdoors="${sel}" data-n="1">Одна</button><button class="chip ${s.doors === 2 ? 'on' : ''}" data-rdoors="${sel}" data-n="2">Две</button>
      ${s.doors === 1 ? `<button class="chip ${s.hinge === 'L' ? 'on' : ''}" data-rhinge="L">Петли слева</button><button class="chip ${s.hinge === 'R' ? 'on' : ''}" data-rhinge="R">Петли справа</button>` : ''}</div>
      <div class="sec">Готовые наборы</div><div class="chips"><button class="chip" data-gset="rod">Плечики</button><button class="chip" data-gset="rod2">Две штанги</button><button class="chip" data-gset="shelves">Ящик + полки</button><button class="chip" data-gset="shoes">Обувь + плечики</button></div>
      <div class="row2"><button class="btn main" data-act="zdone">Готово</button></div>`; }
  return '';
}
