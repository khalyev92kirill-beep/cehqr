// Модель кухни: из простых данных (модуль = стена + ряд + тип + ширина) считает
// расположение, фасады, полки, фурнитуру. Этим пользуются 3D, план, стена и цена —
// поэтому то, что клиент видит, и то, что он платит, всегда совпадает.
// Все размеры здесь в миллиметрах.

export const TYPE_NAMES = {
  corner: 'Угловой', sink: 'Мойка', oven: 'Под духовку', drawers: 'Ящики', door: 'Тумба', tall: 'Пенал',
  corner_up: 'Угловой', door_up: 'Шкаф', dryer: 'Сушка', hood: 'Вытяжка', col_fridge: 'Колонна: холодильник', col_oven: 'Колонна: духовка+СВЧ'
};
export const ROW_TYPES = {
  low: ['door', 'drawers', 'sink', 'oven', 'corner', 'tall', 'col_fridge', 'col_oven'],
  up: ['door_up', 'dryer', 'hood', 'corner_up'],
  island: ['door', 'drawers', 'sink', 'oven']
};
export const SHAPES = { straight: 'Прямая', L: 'Угловая (Г)', U: 'П-образная', island: 'С островом' };
export const WALL_NAMES = { A: 'Стена 1', B: 'Стена 2', C: 'Стена 3', I: 'Остров' };
export const WIDTH = { min: 150, max: 1200, step: 50 };
// колонны до верха ряда: пенал, под холодильник, под духовку+СВЧ
export const isTall = t => t === 'tall' || t === 'col_fridge' || t === 'col_oven';
// планка 50 мм у угла: соседний ряд начинается не вплотную к угловому модулю, чтобы ручки не бились
export const FILLER = 50;

// какие стены есть у формы
export function wallsOf(k) {
  return { straight: ['A'], L: ['A', 'B'], U: ['B', 'A', 'C'], island: ['A', 'I'] }[k.shape] || ['A'];
}
export const hasWall = (k, w) => wallsOf(k).includes(w);

// длина стены и где на ней могут стоять нижние / верхние модули (мм от угла)
export function runOf(k, wall) {
  const S = k.sizes, W = k.room.walls;
  if (wall === 'A') return { len: W.A, low: [0, W.A], up: [0, W.A] };
  if (wall === 'I') return { len: k.room.island.len, low: [0, k.room.island.len], up: null };
  const len = W[wall];
  return { len, low: [S.topD + FILLER, len], up: [S.upD + FILLER, len] };
}

// размеры комнаты (мм): ширина по стене A, глубина по боковым стенам
export function roomOf(k) {
  const W = k.room.walls, S = k.sizes;
  const width = k.shape === 'U' ? W.A : W.A + 1000;
  let depth = Math.max(hasWall(k, 'B') ? W.B : 0, hasWall(k, 'C') ? W.C : 0) + 1500;
  if (k.shape === 'island') depth = Math.max(depth, S.topD + k.room.island.gap + 900 + 1300);
  depth = Math.max(depth, 3000);
  const wz0 = (hasWall(k, 'B') ? W.B : 600) + 350;
  const win = wz0 + 1000 <= depth - 150 ? { from: wz0, to: wz0 + 1000, sill: 900, top: 2400 } : null;
  return { width, depth, ceiling: k.room.ceiling, window: win };
}
export function islandPos(k) {
  const S = k.sizes, len = k.room.island.len;
  return { x0: (k.room.walls.A - len) / 2, zBack: S.topD + k.room.island.gap + S.topD, len };
}
// точка (стена, вдоль стены от угла, высота, от стены) → мировые мм [x, y, z]
export function toWorld(k, wall, a, y, z) {
  if (wall === 'A') return [a, y, z];
  if (wall === 'B') return [z, y, a];
  if (wall === 'C') return [k.room.walls.A - z, y, a];
  const I = islandPos(k); return [I.x0 + I.len - a, y, I.zBack - z];
}

// ---------- автораскладка ----------
// делит длину на модули стандартной ширины; остаток — в последний модуль
function split(len, pref = 600) {
  if (len < WIDTH.min) return [];
  let n = Math.max(1, Math.round(len / pref));
  while (len / n > 1000) n++;
  while (n > 1 && len / n < 300) n--;
  const base = Math.floor(len / n / 50) * 50, out = Array(n).fill(base);
  out[n - 1] += len - base * n;
  return out;
}
export function autoLayout(k) {
  const P = planKitchen(k), mods = [];
  for (const wall of wallsOf(k)) mods.push(...autoLow(k, wall, P));
  k.modules = mods;
  for (const wall of wallsOf(k)) autoUppers(k, wall);
  return k;
}
// ширина нижнего углового модуля: на узкой П-образной — уже, чтобы оба угла поместились
export function cornerW(k) {
  const A = k.room.walls.A;
  return k.shape === 'U' ? Math.max(800, Math.min(1000, Math.floor((A - 600) / 2 / 50) * 50)) : (A >= 1800 ? 1000 : 800);
}
// план: сколько места на каждой стене и где мойка, где плита
// правило: мойка и плита на разных стенах или на одной с промежутком не меньше 600 мм
export function planKitchen(k) {
  const W = k.room.walls, S = k.sizes, cw = cornerW(k), av = {}, cor = {};
  for (const wall of wallsOf(k)) {
    if (wall === 'A') {
      const n = (hasWall(k, 'B') ? 1 : 0) + (hasWall(k, 'C') ? 1 : 0);
      let mid = W.A - n * cw, c = cw;
      if (n && mid > 0 && mid < 300) { c = cw + Math.floor(mid / n); mid = W.A - n * c; } // мелкий остаток — в угловые
      cor.A = c; const tall = k.options.tall && !n && mid >= 2400;
      av.A = mid - (tall ? 600 : 0); av.tallA = tall;
    } else if (wall === 'I') av.I = k.room.island.len;
    else { const len = W[wall] - S.topD - FILLER, tall = k.options.tall && wall === 'B' && k.shape === 'L' && len >= 1200; av[wall] = len - (tall ? 600 : 0); av['tall' + wall] = tall; }
  }
  const others = { U: ['C', 'B'], L: ['B'], island: ['I'], straight: [] }[k.shape] || [];
  const sinkWall = av.A >= 600 ? 'A' : others.find(w => av[w] >= 600) || null;
  let ovenWall = null;
  if (k.shape === 'island' && av.I >= 1200 && sinkWall === 'A') ovenWall = 'I'; // у острова плита — на острове, над ней островная вытяжка
  else if (sinkWall === 'A' && av.A >= 1800) ovenWall = 'A';
  else ovenWall = others.find(w => av[w] >= (w === sinkWall ? 1800 : 600)) || (sinkWall === 'A' && av.A >= 1200 ? 'A' : null);
  return { av, cor, sinkWall, ovenWall };
}
const fillers = (len, startDoor = false) => split(len).map((w, i) => ({ type: (i + (startDoor ? 1 : 0)) % 2 ? 'door' : 'drawers', w }));
function autoLow(k, wall, P) {
  const out = [], push = (type, w, extra = {}) => out.push({ wall, row: 'low', type, w, ...extra });
  const avail = P.av[wall], sink = P.sinkWall === wall, oven = P.ovenWall === wall;
  let seq = [];
  if (sink && oven) { // одна стена: мойка, промежуток ≥ 600, плита
    const rest = avail - 1200; let gap = rest, after = 0;
    if (rest >= 1200) { gap = Math.max(600, Math.floor(rest / 2 / 50) * 50); after = rest - gap; }
    if (after > 0 && after < 300) { gap += after; after = 0; }
    seq = [{ type: 'sink', w: 600 }, ...fillers(gap), { type: 'oven', w: 600 }, ...fillers(after, true)];
  } else if (sink || oven) {
    const t = sink ? 'sink' : 'oven', rest = avail - 600; let seq0 = 0;
    if (sink && wall === 'A') seq = rest < 300 ? [{ type: t, w: 600 + rest }] : [{ type: t, w: 600 }, ...fillers(rest)]; // мойка ближе к углу
    else { let before = Math.floor(rest / 2 / 50) * 50; if (before < 300) before = 0; let after = rest - before;
      if (after > 0 && after < 300) { if (before) before += after; else seq0 = after; after = 0; }
      seq = [...fillers(before), { type: t, w: 600 + seq0 }, ...fillers(after, true)]; }
  } else seq = fillers(avail);
  // точно по длине: разница — в последний наполнитель (или в мойку/пенал)
  const sum = seq.reduce((q, m) => q + m.w, 0), diff = avail - sum;
  if (diff) { const tgt = [...seq].reverse().find(m => m.type === 'drawers' || m.type === 'door') || seq.find(m => m.type === 'sink') || seq[seq.length - 1];
    if (tgt) tgt.w += diff; else if (avail >= 150) seq.push({ type: 'door', w: avail }); }
  if (wall === 'A' && hasWall(k, 'B')) push('corner', P.cor.A, { blind: 'L' });
  for (const s of seq) if (s.w > 0) push(s.type, s.w);
  if (P.av['tall' + wall]) push('tall', 600);
  if (wall === 'A' && hasWall(k, 'C')) push('corner', P.cor.A, { blind: 'R' });
  return out;
}
// верхние — по границам нижних (над мойкой сушка, над плитой вытяжка)
export function autoUppers(k, wall) {
  k.modules = k.modules.filter(m => !(m.wall === wall && m.row === 'up'));
  const r = runOf(k, wall);
  if (!r.up || !k.options.uppers) return;
  const low = placed(k, wall, 'low');
  const ups = [];
  const cL = wall === 'A' && hasWall(k, 'B'), cR = wall === 'A' && hasWall(k, 'C');
  let start = r.up[0], end = r.up[1];
  if (cL) { ups.push({ type: 'corner_up', w: 600, blind: 'L', a: 0 }); start = 600; }
  if (cR) end -= 600;
  // участки без колонн (пенал, холодильник, духовка в колонне — до потолка, над ними верхних нет)
  const talls = low.filter(m => isTall(m.type)).map(m => [m.a, m.a + m.w]).sort((p, q) => p[0] - q[0]);
  const spans = []; let cur = start;
  for (const [ta, tb] of talls) { if (tb <= cur) continue; if (ta > cur) spans.push([cur, Math.min(ta, end)]); cur = Math.max(cur, tb); }
  if (cur < end) spans.push([cur, end]);
  for (const [s0, s1] of spans) {
    if (s1 - s0 < WIDTH.min) continue;
    const cuts = [s0];
    for (const m of low) { const b = m.a + m.w; if (b > s0 + 250 && b < s1 - 250) cuts.push(b); }
    cuts.push(s1);
    for (let i = 0; i < cuts.length - 1; i++) {
      const a = cuts[i], w = cuts[i + 1] - a;
      const under = low.find(m => m.a <= a + 1 && m.a + m.w >= a + w - 1);
      const type = under && under.type === 'sink' ? 'dryer' : under && under.type === 'oven' ? 'hood' : 'door_up';
      if (w > 1000 && type === 'door_up') { const h = Math.round(w / 2 / 50) * 50; ups.push({ type, w: h }, { type, w: w - h }); }
      else ups.push({ type, w });
    }
  }
  if (cR) ups.push({ type: 'corner_up', w: 600, blind: 'R' });
  // вставляем после нижних этой стены, сохраняя порядок
  const idx = k.modules.findLastIndex(m => m.wall === wall) + 1;
  k.modules.splice(idx, 0, ...ups.map(u => ({ wall, row: 'up', type: u.type, w: u.w, ...(u.blind ? { blind: u.blind } : {}) })));
}
function placed(k, wall, row) {
  const r = runOf(k, wall); let a = row === 'up' ? r.up[0] : r.low[0];
  return k.modules.filter(m => m.wall === wall && m.row === row).map(m => { const o = { ...m, a }; a += m.w; return o; });
}

// ---------- раскладка (позиции, фасады, полки) ----------
// высота верхнего ряда: «стандарт» 720, 900 или «до потолка» (верх вровень с потолком или с карнизом 0–50 мм).
// Выше 1000 мм — сверху антресоль с отдельными фасадами (подъёмники); пеналы тянутся до той же высоты.
export const UPPER_MODES = { std: 'Стандарт 720', h900: '900', ceil: 'До потолка' };
export function upperOf(k) {
  const base = k.sizesBase || k.sizes, mode = UPPER_MODES[k.options.upper] ? k.options.upper : 'std';
  const cor = Math.max(0, Math.min(50, Math.round(+k.options.cornice || 0)));
  const top = mode === 'ceil' ? k.room.ceiling - cor : base.upBottom + (mode === 'h900' ? 900 : 720);
  const H = Math.max(500, top - base.upBottom);
  const main = H > 1000 ? Math.max(600, Math.min(900, H - 350)) : H;
  return { mode, H, main, ant: H - main, top: base.upBottom + H, cornice: mode === 'ceil' ? cor : 0 };
}
export function layoutKitchen(k) {
  if (!k.sizesBase) k.sizesBase = { ...k.sizes };
  const U = upperOf(k);
  k.sizes = { ...k.sizesBase, upH: U.H, upMain: U.main, upAnt: U.ant, upTop: U.top, cornice: U.cornice };
  const S = k.sizes, cursor = {}, out = [];
  k.modules.forEach((m, idx) => {
    if (!hasWall(k, m.wall)) return;
    const r = runOf(k, m.wall), key = m.wall + m.row;
    if (cursor[key] === undefined) cursor[key] = m.row === 'up' ? r.up[0] : r.low[0];
    let a = cursor[key];
    // верхний модуль не встаёт поверх колонны — перескакивает за неё
    if (m.row === 'up') for (const t of out) if (t.wall === m.wall && t.kind === 'tall' && a < t.a + t.w && a + m.w > t.a) a = t.a + t.w;
    cursor[key] = a + m.w;
    const L = layoutModule(m, a, S); L.idx = idx; layoutInner(L, m, S); out.push(L);
  });
  return { modules: out, runs: runsOf(out, k), fill: fillOf(k, out) };
}

// сколько занято на каждой стене/ряду
function fillOf(k, mods) {
  const f = {};
  for (const wall of wallsOf(k)) {
    const r = runOf(k, wall);
    for (const row of ['low', 'up']) {
      const rr = row === 'up' ? r.up : r.low; if (!rr) continue;
      const list = mods.filter(m => m.wall === wall && m.row === row);
      let used = list.reduce((s, m) => s + m.w, 0);
      let cap = rr[1] - rr[0];
      if (row === 'up') for (const t of mods.filter(m => m.wall === wall && isTall(m.type))) cap -= Math.max(0, Math.min(rr[1], t.a + t.w) - Math.max(rr[0], t.a));
      if (row === 'up' && !k.options.uppers && !list.length) continue;
      f[wall + row] = { used, cap, diff: used - cap };
    }
  }
  return f;
}

const DRAWER_PARTS = [140, 290, 290];
function layoutModule(m, a, S) {
  const g = S.gap, hg = g / 2;
  const L = { src: m, type: m.type, wall: m.wall, row: m.row, a, w: m.w, facades: [], shelves: [], legs: 0,
              sink: false, hob: false, oven: false, dryer: false, hood: false, top: true };
  const tall = isTall(m.type);
  if (m.row === 'up') { L.kind = 'up'; L.d = S.upD; L.y0 = S.upBottom; L.h = S.upH; }
  else { L.kind = tall ? 'tall' : 'low'; L.d = S.lowD; L.y0 = S.plinth; L.h = tall ? (S.upBottom + S.upH - S.plinth) : S.lowH; L.legs = m.w >= 800 ? 6 : 4; }
  const y0 = L.y0, h = L.h, w = m.w;
  const doors = (x0, wid, yy, hh, n, hinge) => {
    for (let i = 0; i < n; i++) {
      const dw = wid / n;
      L.facades.push({ kind: 'door', x: x0 + i * dw + hg, y: yy + hg, w: dw - g, h: hh - g, hinge: n === 2 ? (i === 0 ? 'L' : 'R') : (hinge || 'L') });
    }
  };
  const mid = (yy, hh, n) => { const r = []; for (let i = 1; i <= n; i++) r.push(yy + hh * i / (n + 1)); return r; };
  const nDoors = w >= 700 ? 2 : 1;
  const ant = S.upAnt || 0, mainH = ant ? S.upMain : h, antY = S.upBottom + (S.upMain || S.upH);
  // антресоль: подъёмный фасад над основной частью
  // антресоль до 600 мм — подъёмный фасад, выше — распашные двери
  const antresol = (x0, wid) => { if (!ant) return; if (ant > 600) { const n0 = L.facades.length; doors(x0, wid, antY, ant, wid >= 700 ? 2 : 1, m.hinge); L.facades.slice(n0).forEach(f => f.ant = true); }
    else L.facades.push({ kind: 'flap', ant: true, x: x0 + hg, y: antY + hg, w: wid - g, h: ant - g, hinge: 'T' }); };
  if (ant && (L.kind === 'up' || L.kind === 'tall')) L.fixedY = antY;   // перегородка под антресолью — неподвижная
  switch (m.type) {
    case 'door': case 'door_up': case 'dryer':
      if (L.kind === 'up') { doors(0, w, y0, mainH, nDoors, m.hinge); antresol(0, w); }
      else doors(0, w, y0, h, nDoors, m.hinge);
      if (m.type === 'dryer') L.dryer = true; else L.shelves = mid(y0, L.kind === 'up' ? mainH : h, 1);
      if (L.fixedY) L.shelves.push(L.fixedY);
      break;
    case 'sink':
      doors(0, w, y0, h, nDoors, m.hinge || 'R'); L.sink = true; L.top = false; break;
    case 'drawers': {
      let yy = y0 + h;
      for (const p of DRAWER_PARTS) { const ph = p * h / 720; yy -= ph; L.facades.push({ kind: 'drawer', x: hg, y: yy + hg, w: w - g, h: ph - g }); }
      break;
    }
    case 'oven': {
      const oh = 595;
      L.facades.push({ kind: 'oven', x: hg, y: y0 + h - oh + hg, w: w - g, h: oh - g });
      L.facades.push({ kind: 'drawer', x: hg, y: y0 + hg, w: w - g, h: h - oh - g });
      L.oven = true; L.hob = true; break;
    }
    case 'corner': case 'corner_up': {
      const bw = Math.min(m.type === 'corner' ? S.topD : S.upD, w - 150), R = m.blind === 'R';
      L.facades.push({ kind: 'blind', x: (R ? w - bw : 0) + hg, y: y0 + hg, w: bw - g, h: h - g });
      const dh = L.kind === 'up' ? mainH : h;
      doors(R ? 0 : bw, w - bw, y0, dh, 1, R ? 'L' : 'R');
      if (L.kind === 'up') antresol(R ? 0 : bw, w - bw);
      L.shelves = mid(y0, dh, 1); if (L.fixedY) L.shelves.push(L.fixedY); L.blind = R ? 'R' : 'L';
      break;
    }
    case 'hood': {
      // над вытяжкой: короб от 360 мм над низом верхнего ряда до верха ряда (при «до потолка» — до потолка)
      L.y0 = S.upBottom + 360; L.h = S.upH - 360; L.hood = true; delete L.fixedY;
      const fh = ant ? antY - L.y0 : L.h;
      L.facades.push({ kind: 'flap', x: hg, y: L.y0 + hg, w: w - g, h: fh - g, hinge: 'T' });
      antresol(0, w);
      break;
    }
    case 'col_fridge': {   // встроенный холодильник: морозилка внизу, холодильник выше, сверху антресоль
      const upTo = (ant ? antY : S.upBottom + S.upH) - y0, fr = Math.min(760, upTo - 900);
      doors(0, w, y0, fr, 1, m.hinge); doors(0, w, y0 + fr, upTo - fr, 1, m.hinge); antresol(0, w);
      L.fridge = { y: y0 + 20, h: Math.min(1860, upTo - 30) }; L.shelves = L.fixedY ? [L.fixedY] : [];
      break;
    }
    case 'col_oven': {     // духовка на уровне глаз, над ней СВЧ, снизу два ящика, сверху дверь и антресоль
      const upTo = (ant ? antY : S.upBottom + S.upH) - y0, dr = 720, ov = 595, mw = 380;
      L.facades.push({ kind: 'drawer', x: hg, y: y0 + hg, w: w - g, h: dr / 2 - g }, { kind: 'drawer', x: hg, y: y0 + dr / 2 + hg, w: w - g, h: dr / 2 - g });
      L.facades.push({ kind: 'oven', x: hg, y: y0 + dr + hg, w: w - g, h: ov - g });
      L.facades.push({ kind: 'oven', mw: true, x: hg, y: y0 + dr + ov + hg, w: w - g, h: mw - g });
      const rest = upTo - dr - ov - mw; if (rest > 150) doors(0, w, y0 + dr + ov + mw, rest, 1, m.hinge);
      antresol(0, w); L.shelves = [y0 + dr, y0 + dr + ov, y0 + dr + ov + mw, ...(L.fixedY ? [L.fixedY] : [])];
      L.ovenCol = true; break;
    }
    case 'tall': {
      // пенал до верха верхнего ряда (при «до потолка» — до потолка), антресоль вровень с верхними шкафами
      const lowerH = 1350, upTo = (ant ? antY : S.upBottom + S.upH) - y0;
      doors(0, w, y0, lowerH, nDoors, m.hinge);
      doors(0, w, y0 + lowerH, upTo - lowerH, nDoors, m.hinge);
      antresol(0, w);
      L.shelves = [...mid(y0, lowerH, 3), ...mid(y0 + lowerH, upTo - lowerH, 1)]; if (L.fixedY) L.shelves.push(L.fixedY);
      break;
    }
  }
  return L;
}

// столешница, фартук, цоколь по стенам (мм вдоль стены от угла)
function runsOf(mods, k) {
  const runs = { counter: {}, apron: {}, plinth: {} };
  for (const wall of wallsOf(k)) {
    const low = mods.filter(m => m.wall === wall && m.row !== 'up');
    if (!low.length) continue;
    // столешница — непрерывные куски без пеналов
    const segs = []; let cur = null;
    for (const m of low) {
      if (m.kind === 'tall') { cur = null; continue; }
      if (cur && Math.abs(cur[1] - m.a) < 1) cur[1] = m.a + m.w; else { cur = [m.a, m.a + m.w]; segs.push(cur); }
    }
    if ((wall === 'B' || wall === 'C') && segs.length && Math.abs(segs[0][0] - (k.sizes.topD + FILLER)) < 1) segs[0][0] = k.sizes.topD;
    runs.counter[wall] = segs;
    // планки у угла (низ и верх) — для 3D и цены
    if (wall === 'B' || wall === 'C') { runs.fillers = runs.fillers || [];
      if (low.length && Math.abs(low[0].a - (k.sizes.topD + FILLER)) < 1) runs.fillers.push({ wall, row: 'low', a: k.sizes.topD });
      const up = mods.filter(m => m.wall === wall && m.row === 'up'); if (up.length && Math.abs(up[0].a - (k.sizes.upD + FILLER)) < 1) runs.fillers.push({ wall, row: 'up', a: k.sizes.upD }); }
    if (wall !== 'I') runs.apron[wall] = segs.map(([a, b]) => [wall === 'A' || a > k.sizes.topD + 1 ? a : 0, b]);
    const a = Math.min(...low.map(m => m.a)), b = Math.max(...low.map(m => m.a + m.w));
    runs.plinth[wall] = [[wall === 'B' || wall === 'C' ? k.sizes.lowD - 50 : a, b]];
  }
  return runs;
}

// ---------- наполнение (зоны внутри корпуса) ----------
// Узел зоны: { fill: null|'drawer'|'rod'|'dryer'|'basket' }  или  { split: 'h'|'v', pos, a, b }
// split 'h' — полка (pos — мм от низа зоны до середины полки), 'v' — перегородка (pos — от левого края).
export const FILL_NAMES = { shelf: 'Полка', part: 'Перегородка', drawer: 'Ящик', rod: 'Штанга', dryer: 'Сушка', basket: 'Корзина', panto: 'Пантограф', trousers: 'Брючница', shoes: 'Обувная полка' };
// какие виды наполнения показывать в шторке зоны: кухне — свои, шкафам — свои
export const FILL_SETS = { kitchen: ['shelf', 'part', 'drawer', 'rod', 'dryer', 'basket'], kupe: ['shelf', 'part', 'drawer', 'rod', 'basket', 'panto', 'trousers', 'shoes'] };
export const canFill = L => !L.sink && !L.oven && !L.hood && L.type !== 'drawers' && L.type !== 'col_fridge' && L.type !== 'col_oven';
function defaultInner(L, S) {
  const t = S.board, base = L.y0 + t;
  const chain = (ys, b) => ys.length ? { split: 'h', pos: ys[0] - b, ...(ys[0] === L.fixedY ? { fixed: true } : {}), a: { fill: L.dryer && ys[0] === L.fixedY ? 'dryer' : null }, b: chain(ys.slice(1), ys[0]) } : { fill: L.dryer && !L.fixedY ? 'dryer' : null };
  return chain([...L.shelves].sort((p, q) => p - q), base);
}
export function nodeAt(root, path) { let n = root; for (const c of path) n = n[c]; return n; }
export function parentOf(root, path) { return path ? nodeAt(root, path.slice(0, -1)) : null; }
export function layoutInner(L, m, S) {
  L.panels = []; L.zones = [];
  if (!canFill(L)) { L.inner = null; L.fills = { dryer: L.dryer ? 1 : 0 }; return; }
  const t = S.board;
  L.innerDefault = defaultInner(L, S);
  if (m.inner) m.inner = fixInner(m.inner, L.fixedY);   // поменяли высоту: добавить или убрать перегородку антресоли
  L.inner = m.inner || L.innerDefault;
  const fills = { drawer: 0, rod: 0, dryer: 0, basket: 0, panto: 0, trousers: 0, shoes: 0 };
  const walk = (n, r, path) => {
    if (n.split === 'h') {
      if (n.fixed && L.fixedY) n.pos = L.fixedY - r.y;
      const pos = Math.max(t, Math.min(r.h - t, n.pos));
      L.panels.push({ dir: 'h', x: r.x, y: r.y + pos - t / 2, w: r.w, h: t, path });
      walk(n.a, { x: r.x, y: r.y, w: r.w, h: pos - t / 2 }, path + 'a');
      walk(n.b, { x: r.x, y: r.y + pos + t / 2, w: r.w, h: r.h - pos - t / 2 }, path + 'b');
    } else if (n.split === 'v') {
      const pos = Math.max(t, Math.min(r.w - t, n.pos));
      L.panels.push({ dir: 'v', x: r.x + pos - t / 2, y: r.y, w: t, h: r.h, path });
      walk(n.a, { x: r.x, y: r.y, w: pos - t / 2, h: r.h }, path + 'a');
      walk(n.b, { x: r.x + pos + t / 2, y: r.y, w: r.w - pos - t / 2, h: r.h }, path + 'b');
    } else {
      L.zones.push({ path, ...r, fill: n.fill || null });
      if (n.fill) fills[n.fill]++;
    }
  };
  walk(L.inner, { x: t, y: L.y0 + t, w: L.w - 2 * t, h: L.h - (L.top ? 2 : 1) * t }, '');
  L.fills = fills; L.dryer = fills.dryer > 0;
  L.shelves = L.panels.filter(p => p.dir === 'h').map(p => p.y + t / 2);
}

// ---------- проверка проекта из ссылки (#p= / #pj=) ----------
// Ссылку может прислать кто угодно: берём только известные поля, числа — в пределах, строки — из списков.
const clampN = (v, lo, hi, def) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def; };
const ALL_TYPES = new Set([...ROW_TYPES.low, ...ROW_TYPES.up, ...ROW_TYPES.island]);
const FILLS = new Set(['drawer', 'rod', 'dryer', 'basket', 'panto', 'trousers', 'shoes']);
function cleanInner(n, depth) {
  if (!n || typeof n !== 'object') return { fill: null };
  if ((n.split === 'h' || n.split === 'v') && depth < 8)
    return { split: n.split, pos: clampN(n.pos, 0, 4000, 300), ...(n.fixed === true && n.split === 'h' ? { fixed: true } : {}), a: cleanInner(n.a, depth + 1), b: cleanInner(n.b, depth + 1) };
  return { fill: FILLS.has(n.fill) ? n.fill : null };
}
export function sanitizeProject(st, defaults) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  const d = defaults, R = st.room && typeof st.room === 'object' ? st.room : {}, Wd = d.room.walls, Wi = R.walls && typeof R.walls === 'object' ? R.walls : {};
  const isl = R.island && typeof R.island === 'object' ? R.island : {};
  const out = {
    shape: Object.prototype.hasOwnProperty.call(SHAPES, st.shape) ? st.shape : d.shape,
    room: { ceiling: clampN(R.ceiling, 2400, 3200, d.room.ceiling),
      walls: { A: clampN(Wi.A, 300, 10000, Wd.A), B: clampN(Wi.B, 300, 10000, Wd.B), C: clampN(Wi.C, 300, 10000, Wd.C) },
      island: { len: clampN(isl.len, 600, 4000, d.room.island.len), gap: clampN(isl.gap, 600, 2000, d.room.island.gap) } },
    options: { tall: st.options ? !!st.options.tall : d.options.tall, uppers: st.options ? st.options.uppers !== false : d.options.uppers,
      upper: st.options && UPPER_MODES[st.options.upper] ? st.options.upper : d.options.upper,
      plinth: st.options && ['graphite', 'facade', 'alu'].includes(st.options.plinth) ? st.options.plinth : (d.options.plinth || 'facade'), cornice: clampN(st.options && st.options.cornice, 0, 50, d.options.cornice || 0) },
    materials: {}, modules: null, project: null
  };
  const M = st.materials && typeof st.materials === 'object' ? st.materials : {};
  for (const slot of ['facadeLow', 'facadeUp', 'corpus', 'top', 'apron'])   // id декора: только безопасные знаки; есть ли он в каталоге — проверит страница
    out.materials[slot] = typeof M[slot] === 'string' && /^[A-Za-z0-9_:.-]{1,80}$/.test(M[slot]) ? M[slot] : d.materials[slot];
  if (Array.isArray(st.modules)) {
    out.modules = [];
    for (const m of st.modules.slice(0, 80)) {
      if (!m || typeof m !== 'object' || !['A', 'B', 'C', 'I'].includes(m.wall) || !['low', 'up'].includes(m.row) || !ALL_TYPES.has(m.type)) continue;
      const rowKey = m.wall === 'I' ? 'island' : m.row;
      if (!ROW_TYPES[rowKey].includes(m.type) || (m.wall === 'I' && m.row === 'up')) continue;
      const c = { wall: m.wall, row: m.row, type: m.type, w: clampN(m.w, WIDTH.min, WIDTH.max, 600) };
      if (m.blind === 'L' || m.blind === 'R') c.blind = m.blind;
      if (m.hinge === 'L' || m.hinge === 'R') c.hinge = m.hinge;
      if (m.inner) c.inner = cleanInner(m.inner, 0);
      out.modules.push(c);
    }
    if (!out.modules.length) out.modules = null;
  }
  const P = st.project && typeof st.project === 'object' ? st.project : {};
  if (typeof P.no === 'string' && /^[А-ЯA-Z]-\d{6}-\d{3}$/.test(P.no)) out.project = { no: P.no, date: typeof P.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(P.date) ? P.date : new Date().toISOString().slice(0, 10) };
  return out;
}

// неподвижная перегородка антресоли в дереве наполнения
const hasFixed = n => !!n && (n.fixed || (!!n.split && (hasFixed(n.a) || hasFixed(n.b))));
function stripFixed(n) { if (!n || !n.split) return n; if (n.fixed) return stripFixed(n.a); return { ...n, a: stripFixed(n.a), b: stripFixed(n.b) }; }
function fixInner(tree, fixedY) {
  if (!fixedY) return hasFixed(tree) ? stripFixed(tree) : tree;
  return hasFixed(tree) ? tree : { split: 'h', pos: 0, fixed: true, a: tree, b: { fill: null } };
}
