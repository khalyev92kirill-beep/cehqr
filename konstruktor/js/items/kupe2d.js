// Плоские виды шкафа-купе: «Стена» (двери или «внутри» — секции с наполнением) и «План» (сверху).
import { KUPE } from './kupe.js';
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (parent) parent.appendChild(e); return e; };
const text = (p, x, y, s, size, attrs = {}) => { const t = el('text', { x, y, 'font-size': size, 'text-anchor': 'middle', 'dominant-baseline': 'middle', ...attrs }, p); t.textContent = s; return t; };
const FILL_LABEL = { rod: 'Штанга', drawer: 'Ящик', basket: 'Корзина', panto: 'Пантограф', trousers: 'Брючница', shoes: 'Обувь' };
// цвет вставки на чертеже
function insertColor(decors, id) {
  const d = decors[id] || {};
  if (d.insert === 'mirror' || d.insert === 'glass') return '#e3e9ee'; if (d.insert === 'mirror_dark') return '#8c9196';
  return /^#[0-9a-f]{3,8}$/i.test(d.color || '') ? d.color : '#d6d1c8';
}
export function renderKupeWall(svg, k, lay, decors, { mode = 'doors', sel = null, onDoor = () => { }, onZone = () => { }, dims = false } = {}) {
  svg.innerHTML = '';
  const it = k.item, W = it.w, H = it.h, pad = dims ? 320 : 160;
  svg.setAttribute('viewBox', `${-pad} ${-pad} ${W + 2 * pad} ${H + 2 * pad}`);
  el('rect', { x: -pad, y: -pad, width: W + 2 * pad, height: H + 2 * pad, class: 'bg' }, svg);
  const Y = y => H - y;
  el('rect', { x: 0, y: 0, width: W, height: H, class: 'wallface' }, svg);
  if (mode === 'doors') {
    for (const dr of [...lay.doors].sort((a, b) => a.track - b.track)) {
      const g = el('g', {}, svg);
      el('rect', { x: dr.x, y: Y(dr.y0 + dr.h), width: dr.w, height: dr.h, fill: '#4a4a4a', rx: 6 }, g);
      for (const p of dr.parts) {
        const on = sel && sel.door === dr.i && sel.part === p.j;
        const r = el('rect', { x: dr.x + KUPE.sys.profW, y: Y(dr.y0 + p.y + p.h), width: dr.w - 2 * KUPE.sys.profW, height: p.h, fill: insertColor(decors, p.fill),
          stroke: on ? '#f5b400' : 'none', 'stroke-width': on ? 28 : 0, style: 'cursor:pointer' }, g);
        r.addEventListener('click', e => { e.stopPropagation(); onDoor({ door: dr.i, part: p.j }); });
        const dd = decors[p.fill] || {};
        if (dd.insert === 'mirror' || dd.insert === 'glass' || dd.insert === 'mirror_dark') { const cx = dr.x + dr.w / 2, cy = Y(dr.y0 + p.y + p.h / 2); el('line', { x1: cx - 90, y1: cy + 160, x2: cx + 40, y2: cy - 160, stroke: '#fff', 'stroke-width': 14, 'pointer-events': 'none' }, g); }
      }
      text(svg, dr.x + dr.w / 2, H + 90, `${k.kind === 'peregorodka' ? 'Полотно' : 'Дверь'} ${dr.i + 1}${dr.track ? ' · перед.' : ''}`, 80, { class: 'mw' });
    }
  } else {
    // внутри: секции, полки, перегородки, наполнение; нажатие — зона
    el('rect', { x: 0, y: Y(it.plinth), width: W, height: it.plinth, class: 'plinth' }, svg);
    for (const L of lay.modules) {
      const ox = L.a - lay.x0;
      for (const z of L.zones) {
        const on = sel && sel.modIdx === L.idx && sel.path === z.path;
        const r = el('rect', { x: ox + z.x, y: Y(z.y + z.h), width: z.w, height: z.h, fill: on ? '#fff3c4' : '#f4f1ec', stroke: on ? '#f5b400' : '#b9b4ac', 'stroke-width': on ? 18 : 5, style: 'cursor:pointer' }, svg);
        r.addEventListener('click', e => { e.stopPropagation(); onZone({ modIdx: L.idx, path: z.path }); });
        if (z.fill) text(svg, ox + z.x + z.w / 2, Y(z.y + z.h / 2), FILL_LABEL[z.fill] || z.fill, 70, { class: 'mt', 'pointer-events': 'none' });
        if (z.fill === 'rod') el('line', { x1: ox + z.x + 30, y1: Y(z.y + z.h - 70), x2: ox + z.x + z.w - 30, y2: Y(z.y + z.h - 70), stroke: '#777', 'stroke-width': 16, 'pointer-events': 'none' }, svg);
        text(svg, ox + z.x + z.w / 2, Y(z.y + 40), `${Math.round(z.w)}×${Math.round(z.h)}`, 46, { class: 'mw', 'pointer-events': 'none' });
      }
      for (const p of L.panels) el('rect', { x: ox + p.x, y: Y(p.y + p.h), width: p.w, height: p.h, fill: '#8d877d' }, svg);
      if (L.idx > 0) el('rect', { x: ox, y: Y(L.y0 + L.h), width: KUPE.T, height: L.h, fill: '#8d877d' }, svg);
    }
  }
  el('line', { x1: -pad, y1: H, x2: W + pad, y2: H, class: 'floor' }, svg);
  // размеры
  el('line', { x1: 0, y1: -70, x2: W, y2: -70, class: 'dimline' }, svg); text(svg, W / 2, -120, String(W), 80, { class: 'mw' });
  el('line', { x1: W + 70, y1: 0, x2: W + 70, y2: H, class: 'dimline' }, svg); text(svg, W + 140, H / 2, String(H), 80, { class: 'mw', transform: `rotate(-90 ${W + 140} ${H / 2})` });
  if (mode !== 'doors') for (const L of lay.modules) text(svg, L.a - lay.x0 + L.w / 2, H + 90, String(Math.round(L.src.w)), 70, { class: 'mw' });
}
export function renderKupePlan(svg, k, lay) {
  svg.innerHTML = '';
  const it = k.item, W = it.w, D = it.d, pad = 400;
  svg.setAttribute('viewBox', `${-pad} ${-pad} ${W + 2 * pad} ${D + 2 * pad}`);
  el('rect', { x: -pad, y: -pad, width: W + 2 * pad, height: D + 2 * pad, class: 'bg' }, svg);
  el('line', { x1: -pad / 2, y1: -30, x2: W + pad / 2, y2: -30, class: 'wall' }, svg);
  if (it.mount === 'niche') { el('rect', { x: -260, y: -60, width: 260, height: D + 60, fill: '#2a2a2a' }, svg); el('rect', { x: W, y: -60, width: 260, height: D + 60, fill: '#2a2a2a' }, svg); }
  if (it.mount === 'corner') el('rect', { x: -260, y: -60, width: 260, height: D + 200, fill: '#2a2a2a' }, svg);
  for (const L of lay.modules) {
    const g = el('g', { class: 'mod' }, svg);
    el('rect', { x: L.a - lay.x0 + (L.idx ? KUPE.T : 0), y: 0, width: L.src.w + (L.idx ? 0 : KUPE.T), height: lay.inner.dIn, rx: 10 }, g);
    text(g, L.a - lay.x0 + L.w / 2, lay.inner.dIn / 2, String(Math.round(L.src.w)), 80, { class: 'mw' });
  }
  for (const dr of lay.doors) el('rect', { x: dr.x, y: lay.inner.dIn + (dr.track ? 55 : 20), width: dr.w, height: 26, fill: '#4a4a4a' }, svg);
  el('line', { x1: 0, y1: D + 140, x2: W, y2: D + 140, class: 'dimline' }, svg); text(svg, W / 2, D + 210, `${W} × ${D}`, 90, { class: 'mw' });
}
