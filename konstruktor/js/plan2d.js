// Плоские виды: «План» (сверху, как макет varA) и «Стена» (спереди, как макет varB).
// Рисуем SVG в миллиметрах; нажатие на модуль → onPick(индекс модуля).
import { TYPE_NAMES, WALL_NAMES, wallsOf, runOf, roomOf, toWorld, islandPos } from './model.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e); return e;
};
const text = (parent, x, y, s, size, attrs = {}) => { const t = el('text', { x, y, 'font-size': size, 'text-anchor': 'middle', 'dominant-baseline': 'middle', ...attrs }, parent); t.textContent = s; return t; };

// размерная линия с засечками и подписью
function dimLine(svg, x1, y1, x2, y2, label, side = -1, fs = 70) {
  const g = el('g', { class: 'dimg' }, svg), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, t = 30;
  el('line', { x1, y1, x2, y2 }, g);
  for (const [x, y] of [[x1, y1], [x2, y2]]) el('line', { x1: x - t * (dx + dy) / L / 1.4, y1: y - t * (dy - dx) / L / 1.4, x2: x + t * (dx + dy) / L / 1.4, y2: y + t * (dy - dx) / L / 1.4 }, g);
  const tx = (x1 + x2) / 2 + nx * side * fs * 0.8, ty = (y1 + y2) / 2 + ny * side * fs * 0.8;
  text(g, tx, ty, label, fs, Math.abs(dy) > Math.abs(dx) ? { transform: `rotate(-90 ${tx} ${ty})` } : {});
}
// заливка фасада декором (картинка-узор или цвет)
function decorFill(svg, id, dc) {
  if (!dc) return '#dcd9d3'; if (!dc.tex && !dc.img) return /^#[0-9a-f]{3,8}$/i.test(dc.color || '') ? dc.color : '#dcd9d3';
  let defs = svg.querySelector('defs') || el('defs', {}, svg); const pid = 'p_' + id;
  if (!svg.querySelector('#' + CSS.escape(pid))) { const p = el('pattern', { id: pid, patternUnits: 'userSpaceOnUse', width: 700, height: 700 }, defs);
    el('image', { href: dc.tex ? 'assets/thumbs/' + dc.tex + '.jpg' : (dc.thumbUrl || dc.img), width: 700, height: 700, preserveAspectRatio: 'none', style: `filter:saturate(${dc.sat ?? 1}) brightness(${dc.bright ?? 1})` }, p); }
  return `url(#${pid})`;
}

function modRect(svg, m, rect, selected, onPick, vertical, fill) {
  const g = el('g', { class: 'mod' + (selected ? ' sel' : ''), 'data-idx': m.idx }, svg);
  el('rect', { ...rect, rx: 12, ...(fill ? { style: 'fill:' + fill } : {}) }, g);
  if (fill) return g;
  const cx = rect.x + rect.width / 2, cy = rect.y + rect.height / 2;
  const small = Math.min(rect.width, rect.height) < 330;
  const fs = small ? 70 : 92;
  const rot = vertical && rect.width < 400 ? { transform: `rotate(-90 ${cx} ${cy})` } : {};
  const tg = el('g', rot, g);
  text(tg, cx, cy - fs * 0.6, TYPE_NAMES[m.type] || m.type, fs, { class: 'mt' });
  text(tg, cx, cy + fs * 0.65, String(m.w), fs * 0.9, { class: 'mw' });
  g.addEventListener('click', e => { e.stopPropagation(); onPick(m.idx); });
}

export function renderPlan(svg, k, lay, { row = 'low', selected = -1, onPick = () => {}, dims = false } = {}) {
  svg.innerHTML = '';
  const R = roomOf(k), S = k.sizes, W = k.room.walls;
  let maxZ = 0, maxX = 0;
  for (const m of lay.modules) for (const p of [toWorld(k, m.wall, m.a + m.w, 0, m.d), toWorld(k, m.wall, m.a, 0, 0)]) { maxZ = Math.max(maxZ, p[2]); maxX = Math.max(maxX, p[0]); }
  if (wallsOf(k).includes('I')) maxZ = Math.max(maxZ, islandPos(k).zBack + 300);
  const pad = dims ? 260 : 0;
  const x0 = -200 - pad, z0 = -200 - pad, x1 = (k.shape === 'U' ? R.width : maxX) + 200 + pad, z1 = Math.max(maxZ + 450, 1600) + pad;
  svg.setAttribute('viewBox', `${x0} ${z0} ${x1 - x0} ${z1 - z0}`);
  el('rect', { x: x0, y: z0, width: x1 - x0, height: z1 - z0, class: 'bg' }, svg);
  // стены
  const wl = (xa, za, xb, zb) => el('line', { x1: xa, y1: za, x2: xb, y2: zb, class: 'wall' }, svg);
  wl(-60, -60, k.shape === 'U' ? R.width + 60 : x1, -60); wl(-60, -60, -60, z1);
  if (k.shape === 'U') wl(R.width + 60, -60, R.width + 60, z1);
  if (R.window) el('line', { x1: -60, y1: R.window.from, x2: -60, y2: Math.min(R.window.to, z1), class: 'win' }, svg);
  // столешница (контур) для нижнего ряда
  if (row === 'low') for (const [wall, segs] of Object.entries(lay.runs.counter)) for (const [a, b] of segs) {
    const dep = wall === 'I' ? S.topD + 300 : S.topD, z0c = wall === 'I' ? -300 : 0;
    const p = toWorld(k, wall, a, 0, z0c), q = toWorld(k, wall, b, 0, z0c + dep);
    el('rect', { x: Math.min(p[0], q[0]), y: Math.min(p[2], q[2]), width: Math.abs(q[0] - p[0]), height: Math.abs(q[2] - p[2]), class: 'top' }, svg);
  }
  for (const m of lay.modules) {
    const isRow = row === 'low' ? m.row !== 'up' : m.row === 'up';
    if (!isRow) continue;
    const p = toWorld(k, m.wall, m.a, 0, 0), q = toWorld(k, m.wall, m.a + m.w, 0, m.d);
    const r = { x: Math.min(p[0], q[0]) + 6, y: Math.min(p[2], q[2]) + 6, width: Math.abs(q[0] - p[0]) - 12, height: Math.abs(q[2] - p[2]) - 12 };
    modRect(svg, m, r, m.idx === selected, onPick, m.wall === 'B' || m.wall === 'C');
  }
  // подписи стен
  const lab = (x, y, s, warn) => text(svg, x, y, s, 105, { class: 'wl' + (warn ? ' warn' : '') });
  const fl = w => lay.fill[w + row];
  const warn = w => fl(w) && fl(w).diff !== 0 ? (fl(w).diff > 0 ? `  · лишние ${fl(w).diff}` : `  · свободно ${-fl(w).diff}`) : '';
  lab(W.A / 2 + (k.shape === 'L' ? 300 : 0), (row === 'up' ? S.upD : S.topD) + 260, `${WALL_NAMES.A} · ${W.A}${warn('A')}`, warn('A'));
  // подписи боковых стен — вертикально вдоль модулей, чтобы на П-образной не налезали
  const vlab = (x, z, s, w) => { const t = lab(x, z, s, w); t.setAttribute('transform', `rotate(-90 ${x} ${z})`); };
  if (wallsOf(k).includes('B')) vlab((row === 'up' ? S.upD : S.topD) + 150, W.B / 2 + 300, `${WALL_NAMES.B} · ${W.B}${warn('B')}`, warn('B'));
  if (wallsOf(k).includes('C')) vlab(R.width - (row === 'up' ? S.upD : S.topD) - 150, W.C / 2 + 300, `${WALL_NAMES.C} · ${W.C}${warn('C')}`, warn('C'));
  if (wallsOf(k).includes('I') && row === 'low') { const I = islandPos(k); lab(I.x0 + I.len / 2, I.zBack + 180, `${WALL_NAMES.I} · ${I.len}${warn('I')}`, warn('I')); }
  if (dims) {
    dimLine(svg, 0, -230, W.A, -230, String(W.A), -1, 85);
    if (wallsOf(k).includes('B')) dimLine(svg, -230, 0, -230, W.B, String(W.B), 1, 85);
    if (wallsOf(k).includes('C')) dimLine(svg, W.A + 230, 0, W.A + 230, W.C, String(W.C), -1, 85);
    if (wallsOf(k).includes('I')) { const I = islandPos(k); dimLine(svg, I.x0, I.zBack + 420, I.x0 + I.len, I.zBack + 420, String(I.len), -1, 75);
      dimLine(svg, I.x0 - 120, S.topD, I.x0 - 120, I.zBack - S.topD, String(I.zBack - 2 * S.topD), 1, 65); }
  }
  if (row === 'up' && !lay.modules.some(m => m.row === 'up')) text(svg, R.width / 2, 900, 'Верхних шкафов нет', 110, { class: 'wl' });
}

// вид стены спереди: нижний и верхний ряд
export function renderWall(svg, k, lay, wall, { selected = -1, onPick = () => {}, dims = false, decors = null } = {}) {
  svg.innerHTML = '';
  const S = k.sizes, r = runOf(k, wall), len = r.len, top = Math.max(S.upBottom + S.upH, k.room.ceiling) + 150;
  const e = (a, w) => wall === 'B' ? len - a - w : a;     // слева направо, как видно из комнаты
  const Y = y => top - y;
  svg.setAttribute('viewBox', dims ? `-200 -260 ${len + 760} ${top + 560}` : `-120 -40 ${len + 240} ${top + 200}`);
  el('rect', { x: -120, y: -40, width: len + 240, height: top + 240, class: 'bg' }, svg);
  el('rect', { x: 0, y: 0, width: len, height: top, class: 'wallface' }, svg);
  // занятый угол
  if (wall === 'B' || wall === 'C') {
    const cx = e(0, S.topD);
    el('rect', { x: cx, y: Y(S.plinth + S.lowH + S.top), width: S.topD, height: S.lowH + S.top + S.plinth, class: 'corner' }, svg);
    text(svg, cx + S.topD / 2, Y(S.plinth + S.lowH / 2), 'угол', 80, { class: 'mw' });
  }
  // столешница и цоколь
  for (const [a, b] of lay.runs.counter[wall] || []) el('rect', { x: e(a, b - a), y: Y(S.plinth + S.lowH + S.top), width: b - a, height: S.top, class: 'ctop' }, svg);
  for (const [a, b] of lay.runs.plinth[wall] || []) el('rect', { x: e(a, b - a), y: Y(S.plinth), width: b - a, height: S.plinth, class: 'plinth' }, svg);
  for (const m of lay.modules.filter(m => m.wall === wall)) {
    const rect = { x: e(m.a, m.w) + 5, y: Y(m.y0 + m.h) + 5, width: m.w - 10, height: m.h - 10 };
    const dc = decors && decors[m.row === 'up' ? k.materials.facadeUp : k.materials.facadeLow];
    modRect(svg, m, rect, m.idx === selected, onPick, false, decors ? decorFill(svg, dc?.id || 'x', dc) : null);
    if (decors) for (const f of m.facades) { const fx = e(m.a, m.w) + (wall === 'B' ? m.w - f.x - f.w : f.x); el('rect', { x: fx, y: Y(f.y + f.h), width: f.w, height: f.h, class: f.kind === 'oven' ? 'ovenf' : 'facf', style: f.kind === 'oven' ? '' : 'fill:' + decorFill(svg, dc?.id || 'x', dc) }, svg); }
    if (dims) dimLine(svg, e(m.a, m.w), m.row === 'up' ? Y(m.y0 + m.h) - 110 : top + 110, e(m.a, m.w) + m.w, m.row === 'up' ? Y(m.y0 + m.h) - 110 : top + 110, String(m.w), m.row === 'up' ? 1 : -1);
  }
  if (dims) {
    const S2 = k.sizes, hs = [0, S2.plinth, S2.plinth + S2.lowH, S2.plinth + S2.lowH + S2.top, S2.upBottom, ...(S2.upAnt ? [S2.upBottom + S2.upMain] : []), S2.upBottom + S2.upH].filter((v, i, a) => i === 0 || v > a[i - 1]), X = len + 160;
    for (let i = 0; i < hs.length - 1; i++) dimLine(svg, X, Y(hs[i]), X, Y(hs[i + 1]), String(hs[i + 1] - hs[i]), 1, 60);
    dimLine(svg, X + 260, Y(0), X + 260, Y(k.room.ceiling), String(k.room.ceiling), 1, 70);
    el('line', { x1: 0, y1: Y(k.room.ceiling), x2: len, y2: Y(k.room.ceiling), class: 'ceil' }, svg);
  }
  el('line', { x1: -120, y1: top, x2: len + 120, y2: top, class: 'floor' }, svg);
  // общий размер
  if (dims) dimLine(svg, 0, top + 250, len, top + 250, String(len), -1, 80);
  else { el('line', { x1: 0, y1: top + 90, x2: len, y2: top + 90, class: 'dimline' }, svg); text(svg, len / 2, top + 150, String(len), 90, { class: 'mw' }); }
}
