// «Нарисуй шкаф» — модель шкафа (этап 1). Чистые функции: без DOM, работают и в браузере, и в node (проверки bench).
// Формат данных — в _info/hod.txt снимка 439. Коротко:
//   { v:1, kind:'shkaf', W,H,D (мм, габарит), T (плита), plinth (цоколь), back:{on,t} (ХДФ), decor, root (дерево ячеек), fronts:[] (этап 2), next }
//   узел-ячейка: { id, split:null|'v'|'h', kids:[узлы], size (чистый размер вдоль деления родителя, мм), lock (размер задан числом) }
//   'v' — перегородки (дети слева направо), 'h' — полки (дети СНИЗУ вверх, Z21). Ячейка без деления — лист (сюда на этапе 2 ляжет fill).
// Корпус: бока до пола на всю высоту; крыша, дно и цоколь — между боками; дно лежит на цоколе; ХДФ накладная сзади.

export const LIM = { W: [300, 2812], H: [400, 2780], D: [250, 900], MAXLEN: 2780, SHEET: [2800, 2070], USE: 0.85, SAG: 1000 };
export const PLINTHS = [0, 60, 80, 100];
export const THICK = [16, 18, 22];

export function defaults() {
  return { v: 1, kind: 'shkaf', W: 1800, H: 2400, D: 600, T: 16, plinth: 60, back: { on: true, t: 3 }, decor: 'oak_natural',
    snap: 50, minCell: 150, root: { id: 'n1', split: null }, fronts: [], next: 2 };
}

const clone = o => JSON.parse(JSON.stringify(o));
const num = (v, a, b, d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };

// ---------- чистка входа (черновик с устройства может быть битым/старым) ----------
export function sanitize(src) {
  const d = defaults(); if (!src || typeof src !== 'object' || src.kind !== 'shkaf') return d;
  const m = { ...d, W: num(src.W, ...LIM.W, d.W), H: num(src.H, ...LIM.H, d.H), D: num(src.D, ...LIM.D, d.D),
    T: THICK.includes(+src.T) ? +src.T : 16, plinth: PLINTHS.includes(+src.plinth) ? +src.plinth : 60,
    back: { on: !(src.back && src.back.on === false), t: 3 }, decor: typeof src.decor === 'string' ? src.decor.slice(0, 40) : d.decor,
    snap: 50, minCell: 150, fronts: Array.isArray(src.fronts) ? src.fronts.slice(0, 200) : [], next: 2 };
  let maxId = 1, cnt = 0;
  const clean = (n, depth) => {
    if (!n || typeof n !== 'object' || depth > 12 || ++cnt > 400) return null;
    const id = /^n\d{1,6}$/.test(n.id) ? n.id : 'n' + (++maxId + 1000);
    maxId = Math.max(maxId, +id.slice(1));
    const o = { id, split: null };
    if (n.size != null) o.size = num(n.size, 0, 4000, 0);
    if (n.lock) o.lock = true;
    if (n.fill != null) o.fill = n.fill;
    if ((n.split === 'v' || n.split === 'h') && Array.isArray(n.kids) && n.kids.length >= 2) {
      const kids = n.kids.map(k => clean(k, depth + 1)).filter(Boolean);
      if (kids.length >= 2) { o.split = n.split; o.kids = kids; delete o.fill; }
    }
    return o;
  };
  m.root = clean(src.root, 0) || d.root; delete m.root.size; delete m.root.lock;
  m.next = maxId + 1;
  const ids = new Set(); walk(m.root, n => { if (ids.has(n.id)) n.id = 'n' + (m.next++); ids.add(n.id); });
  normalize(m.root);
  const r = fit(m, m.root, inner(m).w, inner(m).h);
  return r ? defaults() : m;
}

// ---------- обход ----------
export function walk(n, f, par = null, idx = -1) { f(n, par, idx); if (n.kids) n.kids.forEach((k, i) => walk(k, f, n, i)); }
export function findNode(m, id) { let r = null; walk(m.root, (n, p, i) => { if (n.id === id) r = { n, p, i }; }); return r; }
export const inner = m => ({ w: m.W - 2 * m.T, h: m.H - m.plinth - 2 * m.T });
const axisOf = split => split === 'v' ? 'x' : 'y';

// самый маленький чистый размер узла вдоль оси (x — ширина, y — высота)
export function minSize(m, n, axis) {
  if (!n.split) return m.minCell;
  const ks = n.kids.map(k => minSize(m, k, axis));
  return axisOf(n.split) === axis ? ks.reduce((a, b) => a + b, 0) + (n.kids.length - 1) * m.T : Math.max(...ks);
}

// ---------- раскладка: прямоугольники ячеек и плит в мм (x от левого края шкафа, y от пола — Z21) ----------
export function layout(m) {
  const T = m.T, I = inner(m), boards = [], cells = [], nodes = {};
  boards.push({ kind: 'side', name: 'Бок', x: 0, y: 0, w: T, h: m.H, len: m.H, wid: m.D });
  boards.push({ kind: 'side', name: 'Бок', x: m.W - T, y: 0, w: T, h: m.H, len: m.H, wid: m.D });
  boards.push({ kind: 'top', name: 'Крыша', x: T, y: m.H - T, w: I.w, h: T, len: I.w, wid: m.D });
  boards.push({ kind: 'bottom', name: 'Дно', x: T, y: m.plinth, w: I.w, h: T, len: I.w, wid: m.D });
  if (m.plinth) boards.push({ kind: 'plinth', name: 'Цоколь', x: T, y: 0, w: I.w, h: m.plinth, len: I.w, wid: m.plinth });
  const put = (n, x, y, w, h, path) => {
    nodes[n.id] = { x, y, w, h, path };
    if (!n.split) { cells.push({ id: n.id, x, y, w, h, path }); return; }
    let c = n.split === 'v' ? x : y;
    n.kids.forEach((k, i) => {
      const s = k.size;
      if (n.split === 'v') put(k, c, y, s, h, path.concat([[n.id, 'v', i]])); else put(k, x, c, w, s, path.concat([[n.id, 'h', i]]));
      c += s;
      if (i < n.kids.length - 1) {
        if (n.split === 'v') boards.push({ kind: 'part', name: 'Перегородка', x: c, y, w: T, h, len: h, wid: m.D, node: n.id, i });
        else boards.push({ kind: 'shelf', name: 'Полка', x, y: c, w, h: T, len: w, wid: m.D, node: n.id, i });
        c += T;
      }
    });
  };
  put(m.root, T, m.plinth + T, I.w, I.h, []);
  return { boards, cells, nodes, inner: I };
}

// ---------- список деталей ----------
export function parts(m, decorName = '') {
  const L = layout(m), mat = `ЛДСП ${m.T}${decorName ? ' · ' + decorName : ''}`, map = new Map(), order = ['side', 'top', 'bottom', 'plinth', 'part', 'shelf'];
  for (const b of L.boards) {
    const key = b.kind + '|' + b.len + '|' + b.wid;
    if (!map.has(key)) map.set(key, { kind: b.kind, name: b.name, len: b.len, wid: b.wid, qty: 0, mat, ldsp: true });
    map.get(key).qty++;
  }
  const rows = [...map.values()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || b.len - a.len || b.wid - a.wid);
  if (m.back.on) rows.push({ kind: 'back', name: 'Задняя стенка', len: m.H - m.plinth - 4, wid: m.W - 4, qty: 1, mat: `ХДФ ${m.back.t} мм`, ldsp: false });
  const area = r => r.len * r.wid * r.qty / 1e6;
  const ldsp = rows.filter(r => r.ldsp).reduce((s, r) => s + area(r), 0), hdf = rows.filter(r => !r.ldsp).reduce((s, r) => s + area(r), 0);
  const sheetA = LIM.SHEET[0] * LIM.SHEET[1] / 1e6 * LIM.USE;
  const warn = [];
  for (const r of rows) if (r.kind === 'shelf' && r.len > LIM.SAG) warn.push(`Полка ${r.len} мм длиннее ${LIM.SAG} — может прогнуться, лучше поставить перегородку`);
  return { rows, ldsp: +ldsp.toFixed(3), hdf: +hdf.toFixed(3), sheets: Math.ceil(ldsp / sheetA - 1e-9), hdfSheets: m.back.on ? Math.ceil(hdf / sheetA - 1e-9) : 0,
    count: rows.filter(r => r.ldsp).reduce((s, r) => s + r.qty, 0), warn };
}

// ---------- распределение размера между детьми ----------
// sizes — текущие, locks — закреплённые (заданы числом), mins — минимумы, target — нужная сумма. Возвращает целые мм или null (не помещается).
export function distribute(sizes, locks, mins, target) {
  const n = sizes.length;
  if (mins.reduce((a, b) => a + b, 0) > target) return null;
  let s = sizes.map((v, i) => Math.max(v, mins[i]));
  const pass = free => {
    for (let g = 0; g < 50; g++) {
      const delta = target - s.reduce((a, b) => a + b, 0); if (Math.abs(delta) < 1e-6) return true;
      const act = free.filter(i => delta > 0 || s[i] > mins[i] + 1e-9); if (!act.length) return false;
      const base = act.reduce((a, i) => a + s[i], 0);
      let clipped = false;
      for (const i of act) {
        const v = s[i] + delta * (base > 0 ? s[i] / base : 1 / act.length);
        if (v < mins[i]) { s[i] = mins[i]; clipped = true; } else s[i] = v;
      }
      if (!clipped) return true;
    }
    return Math.abs(target - s.reduce((a, b) => a + b, 0)) < 1e-6;
  };
  const unl = [...Array(n).keys()].filter(i => !locks[i]);
  if (!(unl.length && pass(unl))) pass([...Array(n).keys()]);
  // целые мм: округлить, остаток — по одному мм самым большим незакреплённым
  let r = s.map(v => Math.round(v)), diff = target - r.reduce((a, b) => a + b, 0);
  const ord = [...Array(n).keys()].sort((a, b) => (locks[a] - locks[b]) || (r[b] - r[a]));
  for (let k = 0; diff !== 0 && k < 10 * n; k++) { const i = ord[k % n]; const st = Math.sign(diff); if (r[i] + st >= mins[i]) { r[i] += st; diff -= st; } }
  return diff === 0 ? r : null;
}

// подогнать узел под новый чистый размер w×h (рекурсивно). Возвращает ошибку-строку или null.
export function fit(m, n, w, h) {
  if (!n.split) return null;
  const ax = axisOf(n.split), len = ax === 'x' ? w : h, other = ax === 'x' ? h : w;
  for (const k of n.kids) if (minSize(m, k, ax === 'x' ? 'y' : 'x') > other) return 'мало места';
  const target = len - (n.kids.length - 1) * m.T;
  const sz = distribute(n.kids.map(k => k.size || 0), n.kids.map(k => k.lock ? 1 : 0), n.kids.map(k => minSize(m, k, ax)), target);
  if (!sz) return 'мало места';
  for (let i = 0; i < n.kids.length; i++) {
    n.kids[i].size = sz[i];
    const e = ax === 'x' ? fit(m, n.kids[i], sz[i], h) : fit(m, n.kids[i], w, sz[i]); if (e) return e;
  }
  return null;
}

// одно деление на узел: ребёнок с тем же направлением — вливаем в родителя; узел с одним ребёнком — схлопываем
export function normalize(n) {
  if (!n.split) { delete n.kids; return; }
  n.kids.forEach(normalize);
  const out = [];
  for (const k of n.kids) {
    if (k.split === n.split) { for (const g of k.kids) out.push(g); } else out.push(k);
  }
  n.kids = out;
  if (n.kids.length === 1) {
    const k = n.kids[0]; n.split = k.split; if (k.kids) n.kids = k.kids; else delete n.kids;
    if (k.fill != null) n.fill = k.fill;
    if (n.split && n.kids) normalize(n); else n.split = null;
  }
}

// ---------- действия (каждое возвращает { m } — новая модель — или { err } — понятный отказ) ----------
const done = (m, extra) => ({ m, ...(extra || {}) });

// поставить линию в ячейку-лист: dir 'v' — перегородка, 'h' — полка; a — чистый размер левой/нижней части, мм
export function addLine(m0, leafId, dir, a) {
  const m = clone(m0), f = findNode(m, leafId); if (!f || f.n.split) return { err: 'Выберите пустую ячейку' };
  const L = layout(m).nodes[leafId], len = dir === 'v' ? L.w : L.h, mc = m.minCell;
  if (len < 2 * mc + m.T) return { err: `Ячейка ${len} мм — мало места: нужно не меньше ${2 * mc + m.T} мм (две по ${mc} + плита ${m.T})` };
  a = Math.round(a);
  if (a < mc || len - a - m.T < mc) return { err: `Слишком близко к краю: ячейка не может быть меньше ${mc} мм` };
  const b = len - a - m.T;
  if (f.p && f.p.split === dir) {
    const nn = { id: 'n' + (m.next++), split: null, size: b };
    f.n.size = a; delete f.n.lock; f.p.kids.splice(f.i + 1, 0, nn);
  } else {
    f.n.split = dir; f.n.kids = [{ id: 'n' + (m.next++), split: null, size: a }, { id: 'n' + (m.next++), split: null, size: b }];
    if (f.n.fill != null) { f.n.kids[0].fill = f.n.fill; delete f.n.fill; }
  }
  return done(m);
}

// разделить ячейку-лист поровну на k частей
export function divide(m0, leafId, dir, k) {
  const m = clone(m0), f = findNode(m, leafId); if (!f || f.n.split) return { err: 'Выберите пустую ячейку' };
  const L = layout(m).nodes[leafId], len = dir === 'v' ? L.w : L.h, room = len - (k - 1) * m.T;
  if (room < k * m.minCell) return { err: `На ${k} не делится: ячейка ${len} мм, нужно не меньше ${k * m.minCell + (k - 1) * m.T} мм` };
  const sz = eq(room, k);
  const kids = sz.map(s => ({ id: 'n' + (m.next++), split: null, size: s }));
  if (f.p && f.p.split === dir) {
    // вливаем в ряд родителя: размеры частей — от этой ячейки
    f.p.kids.splice(f.i, 1, ...kids);
  } else { f.n.split = dir; f.n.kids = kids; }
  return done(m);
}
const eq = (room, k) => { const b = Math.floor(room / k), r = room - b * k; return Array.from({ length: k }, (_, i) => b + (i < r ? 1 : 0)); };

// сделать весь ряд (детей узла) поровну
export function equalize(m0, nodeId) {
  const m = clone(m0), f = findNode(m, nodeId); if (!f || !f.n.split) return { err: 'Нет ряда' };
  const n = f.n, L = layout(m).nodes[nodeId], ax = axisOf(n.split), len = ax === 'x' ? L.w : L.h;
  const sz = eq(len - (n.kids.length - 1) * m.T, n.kids.length);
  for (let i = 0; i < n.kids.length; i++) if (minSize(m, n.kids[i], ax) > sz[i]) return { err: 'Поровну не выйти: в одной из ячеек много деталей' };
  n.kids.forEach((k, i) => { k.size = sz[i]; delete k.lock; fit(m, k, ax === 'x' ? sz[i] : L.w, ax === 'x' ? L.h : sz[i]); });
  return done(m);
}

// передвинуть линию i узла: a — новый чистый размер ребёнка i (сосед i+1 забирает разницу). lock — закрепить (ввод числом)
export function moveLine(m0, nodeId, i, a, lock = false) {
  const m = clone(m0), f = findNode(m, nodeId); if (!f || !f.n.split || i < 0 || i >= f.n.kids.length - 1) return { err: 'Нет такой линии' };
  return setSizeIn(m, f.n, i, i + 1, a, lock);
}

// задать чистый размер ребёнка i числом: забирает соседняя ячейка (следующая, у последней — предыдущая)
export function setSize(m0, nodeId, i, a, jForce) {
  const m = clone(m0), f = findNode(m, nodeId); if (!f || !f.n.split || !f.n.kids[i]) return { err: 'Нет такой ячейки' };
  const n = f.n; let j = i + 1 < n.kids.length ? i + 1 : i - 1;
  if (jForce != null && n.kids[jForce] && jForce !== i) j = jForce;
  else if (n.kids[j].lock) { const alt = [...n.kids.keys()].find(q => q !== i && !n.kids[q].lock); if (alt != null) j = alt; }
  return setSizeIn(m, n, i, j, a, true);
}

function setSizeIn(m, n, i, j, a, lock) {
  const ax = axisOf(n.split), L = layout(m).nodes[n.id], A = n.kids[i], B = n.kids[j];
  a = Math.round(a);
  const sum = A.size + B.size, minA = minSize(m, A, ax), minB = minSize(m, B, ax);
  if (a < minA) return { err: `Меньше нельзя: здесь не меньше ${minA} мм` };
  if (sum - a < minB) return { err: `Больше нельзя: соседней ячейке нужно не меньше ${minB} мм — здесь до ${sum - minB} мм` };
  A.size = a; B.size = sum - a;
  if (lock) A.lock = true; else delete A.lock;
  for (const k of [A, B]) { const e = ax === 'x' ? fit(m, k, k.size, L.h) : fit(m, k, L.w, k.size); if (e) return { err: 'Не помещается внутренняя раскладка' }; }
  return done(m);
}

// убрать линию i узла: ячейки i и i+1 сливаются. Если в обеих есть деления — остаётся раскладка левой/нижней (возврат — «Отменить»)
export function removeLine(m0, nodeId, i) {
  const m = clone(m0), f = findNode(m, nodeId); if (!f || !f.n.split || i < 0 || i >= f.n.kids.length - 1) return { err: 'Нет такой линии' };
  const n = f.n, A = n.kids[i], B = n.kids[i + 1], ax = axisOf(n.split), L = layout(m).nodes[n.id];
  let keep = A, lost = false;
  if (!A.split && B.split) keep = B; else if (A.split && B.split) lost = true;
  const merged = { ...keep, id: keep.id, size: A.size + B.size + m.T };
  delete merged.lock;
  n.kids.splice(i, 2, merged);
  const e = ax === 'x' ? fit(m, merged, merged.size, L.h) : fit(m, merged, L.w, merged.size);
  if (e) return { err: 'Не убрать: внутри не помещается' };
  normalize(m.root);
  return done(m, lost ? { note: 'Деления второй ячейки убраны вместе с линией — вернуть: «Отменить»' } : null);
}

// габарит, толщина, цоколь: всё внутри пересчитывается пропорционально, размеры, заданные числом, держатся
export function setBox(m0, patch) {
  const m = clone(m0); Object.assign(m, patch);
  for (const [k, [a, b]] of [['W', LIM.W], ['H', LIM.H], ['D', LIM.D]]) {
    if (!(m[k] >= a && m[k] <= b)) return { err: `${{ W: 'Ширина', H: 'Высота', D: 'Глубина' }[k]}: от ${a} до ${b} мм` + (k !== 'D' ? ' (деталь не длиннее листа 2800 минус обпил)' : '') };
  }
  const I = inner(m), mw = minSize(m, m.root, 'x'), mh = minSize(m, m.root, 'y');
  if (I.w < mw) return { err: `Уже нельзя: с этими перегородками ширина не меньше ${mw + 2 * m.T} мм` };
  if (I.h < mh) return { err: `Ниже нельзя: с этими полками высота не меньше ${mh + 2 * m.T + m.plinth} мм` };
  const e = fit(m, m.root, I.w, I.h); if (e) return { err: 'Не помещается: ' + e };
  return done(m);
}

// перевод в узел конструктора кухни (docs: 2026-12-03-konstruktor-shkafy-plan.md, `inner`): { split, pos (мм от низа/левого края зоны до середины плиты), a, b } | { fill }
export function toKitchenInner(m, n = m.root) {
  if (!n.split) return { fill: n.fill ?? null };
  const T = m.T;
  const chain = (i, off) => {
    if (i === n.kids.length - 1) return toKitchenInner(m, n.kids[i]);
    return { split: n.split, pos: n.kids[i].size + T / 2, a: toKitchenInner(m, n.kids[i]), b: chain(i + 1, off + n.kids[i].size + T) };
  };
  return chain(0, 0);
}

// подсказки прилипания для линии в ячейке длиной len: середина, трети, шаг snap; плюс «вровень» с другими плитами (abs — их координаты внутри ячейки)
export function snapCandidates(m, len, abs = []) {
  const T = m.T, mc = m.minCell, c = [];
  const ok = a => a >= mc && len - a - T >= mc;
  const half = (len - T) / 2; if (ok(half)) c.push({ a: Math.round(half), why: 'середина', pr: 2 });
  const third = (len - 2 * T) / 3; if (ok(third)) c.push({ a: Math.round(third), why: 'треть', pr: 1 }); if (ok(2 * third + T)) c.push({ a: Math.round(2 * third + T), why: 'две трети', pr: 1 });
  for (const a of abs) if (ok(a)) c.push({ a: Math.round(a), why: 'вровень', pr: 3 });
  return c;
}
export function snapA(m, len, raw, mmPerPx, abs = [], lo = m.minCell, hi = len - m.T - m.minCell) {
  if (hi < lo) return null;
  const tol = 12 * mmPerPx;
  let best = null;
  for (const c of snapCandidates(m, len, abs)) { if (c.a < lo || c.a > hi) continue; const d = Math.abs(c.a - raw); if (d <= tol && (!best || c.pr > best.pr || (c.pr === best.pr && d < best.d))) best = { ...c, d }; }
  if (best) return { a: best.a, why: best.why };
  let a = Math.round(raw / m.snap) * m.snap; a = Math.min(hi, Math.max(lo, a));
  return { a, why: '' };
}
