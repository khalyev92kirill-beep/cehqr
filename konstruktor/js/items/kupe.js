// Шкаф-купе: данные, проверка из ссылки, раскладка (секции + двери) и цена.
// Секции и наполнение — те же узлы, что у кухни (полка / перегородка / ящик / штанга …), поэтому
// шторка зоны, 3D-наполнение и строки сметы работают по тем же правилам.
// Все размеры — мм. Шкаф стоит у стены A, левый край ниши — x0.
import { layoutInner } from '../model.js';

export const KUPE = {
  mounts: { niche: 'В нишу', corner: 'Угол, одна стена', free: 'Отдельно' },
  tpls: { whole: [1], two: [0.5, 0.5], three: [1 / 3, 1 / 3, 1 / 3], edges: [0.17, 0.66, 0.17], four: [0.25, 0.25, 0.25, 0.25] },
  tplNames: { whole: 'целая', two: '2 части', three: '3 части', edges: 'узк. края', four: '4 части' },
  // системные константы (средние; у фирмы могут быть свои — «размеры дверей уточнит мастер»)
  sys: { overlap: 26, hGap: 40, profW: 30, profH: 20, divH: 10, maxDoorW: 1200, minDoorW: 450, maxDoorH: 2750 },
  T: 16, TRACK: 100   // толщина ЛДСП; глубина места под двери (рельсы)
};
const clampN = (v, lo, hi, def) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def; };
const ID = v => typeof v === 'string' && /^[A-Za-z0-9_:.-]{1,80}$/.test(v) ? v : '';

// вставки, которым нужна плёнка безопасности (лакобель — крашеное стекло, тоже)
export const INSERT_KINDS = ['mirror', 'mirror_dark', 'glass', 'lakobel'];
export const needsFilm = d => INSERT_KINDS.includes(d && d.insert);
// кромка: есть цена 2 мм — видимые торцы 2 мм, скрытые 0,4; нет — как раньше, одной строкой по видимым
export function addKromka(add, P, vis, hid) {
  if (P.kromka2_mp != null) { add('Кромка 2 мм (видимые торцы)', vis / 1000, 'м', P.kromka2_mp); add('Кромка 0,4 мм (скрытые торцы)', hid / 1000, 'м', P.kromka_mp); }
  else add('Кромка', vis / 1000, 'м', P.kromka_mp);
}
const fillMM = v => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= 10 ? Math.min(50, n) : 0; };   // добор: нет или 10–50 мм
export const autoDoors = w => w < 1800 ? 2 : w < 2700 ? 3 : 4;

// наполнение секции по умолчанию: штанга / полки / ящики снизу — по очереди
function defaultInner(i, hIn) {
  const top = Math.max(300, hIn - 450);   // полка антресоли
  const kinds = ['rod', 'shelves', 'drawers'];
  const k = kinds[i % 3];
  if (k === 'rod') return { split: 'h', pos: top, a: { fill: 'rod' }, b: { fill: null } };
  if (k === 'drawers') return { split: 'h', pos: top, a: { split: 'h', pos: 400, a: { fill: 'drawer' }, b: { split: 'h', pos: 380, a: { fill: null }, b: { fill: null } } }, b: { fill: null } };
  let node = { fill: null }, y = top;   // полки через ~350
  const ys = []; for (let p = 350; p < top - 200; p += 350) ys.push(p);
  for (let j = ys.length - 1; j >= 0; j--) node = { split: 'h', pos: (j ? ys[j] - ys[j - 1] : ys[j]), a: { fill: null }, b: node };
  return { split: 'h', pos: top, a: node, b: { fill: null } };
}

export function kupeDefaults(room, decor) {
  const w = 2400, h = room.ceiling, d = 600, n = autoDoors(w);
  const it = { mount: 'niche', w, h, d, sides: { L: 'wall', R: 'wall' }, top: 'ceiling', plinth: 60,
    doors: { n, profile: decor.profile, list: [] }, sections: [] };
  setDoors(it, n, decor);
  setSections(it, n);
  return it;
}
// двери: число и заполнение по умолчанию (крайние — ЛДСП, средняя — зеркало)
export function setDoors(it, n, decor) {
  const old = it.doors.list || [];
  it.doors.n = n;
  it.doors.list = Array.from({ length: n }, (_, i) => old[i] || { tpl: 'whole', parts: [{ f: 1, fill: i === Math.floor(n / 2) && n % 2 ? decor.mirror : decor.ldsp }] });
}
// секции по числу дверей, ширины поровну
export function setSections(it, n) {
  const g = inner(it), wIn = g.wIn - (n - 1) * KUPE.T, old = it.sections || [];
  const base = Math.floor(wIn / n / 10) * 10;
  it.sections = Array.from({ length: n }, (_, i) => ({ w: i === n - 1 ? wIn - base * (n - 1) : base, inner: old[i] && old[i].inner ? old[i].inner : defaultInner(i, g.hIn) }));
}
// внутренние размеры: ширина между боковинами, высота от дна до верха
export function inner(it) {
  const T = KUPE.T, fl = it.fill || { L: 0, R: 0 }, tL = (it.sides.L === 'panel' ? T : 0) + (fl.L || 0), tR = (it.sides.R === 'panel' ? T : 0) + (fl.R || 0);
  const yBot = it.plinth + T, yTop = it.top === 'roof' ? it.h - T : it.h;
  return { tL, tR, fL: fl.L || 0, fR: fl.R || 0, wIn: it.w - tL - tR, yBot, yTop, hIn: yTop - yBot, dIn: it.d - KUPE.TRACK };
}

// ---------- проверка проекта из ссылки ----------
export function sanitizeKupe(src, room, decor) {
  const d0 = kupeDefaults(room, decor);
  if (!src || typeof src !== 'object') return d0;
  const it = {
    mount: Object.prototype.hasOwnProperty.call(KUPE.mounts, src.mount) ? src.mount : d0.mount,
    w: clampN(src.w, 900, 4800, d0.w), h: clampN(src.h, 1800, 3200, d0.h), d: clampN(src.d, 400, 800, d0.d),
    sides: { L: src.sides && src.sides.L === 'panel' ? 'panel' : 'wall', R: src.sides && src.sides.R === 'panel' ? 'panel' : 'wall' },
    top: src.top === 'roof' ? 'roof' : 'ceiling', plinth: [0, 60, 100].includes(+src.plinth) ? +src.plinth : 60,
    fill: { L: fillMM(src.fill && src.fill.L), R: fillMM(src.fill && src.fill.R) },
    doors: { n: clampN(src.doors && src.doors.n, 2, 4, d0.doors.n), profile: ID(src.doors && src.doors.profile) || d0.doors.profile, list: [] }, sections: []
  };
  const L = src.doors && Array.isArray(src.doors.list) ? src.doors.list : [];
  for (let i = 0; i < it.doors.n; i++) {
    const s = L[i] && typeof L[i] === 'object' ? L[i] : {}, tpl = Object.prototype.hasOwnProperty.call(KUPE.tpls, s.tpl) ? s.tpl : 'whole';
    const fr = KUPE.tpls[tpl], parts = Array.isArray(s.parts) ? s.parts : [];
    it.doors.list.push({ tpl, parts: fr.map((f, j) => ({ f, fill: ID(parts[j] && parts[j].fill) || decor.ldsp })) });
  }
  const clean = (n, dep) => { if (!n || typeof n !== 'object') return { fill: null };
    if ((n.split === 'h' || n.split === 'v') && dep < 8) return { split: n.split, pos: clampN(n.pos, 0, 4000, 300), a: clean(n.a, dep + 1), b: clean(n.b, dep + 1) };
    return { fill: ['drawer', 'rod', 'basket', 'panto', 'trousers', 'shoes'].includes(n.fill) ? n.fill : null }; };
  const S = Array.isArray(src.sections) ? src.sections.slice(0, 8) : [];
  for (const s of S) if (s && typeof s === 'object') it.sections.push({ w: clampN(s.w, 300, 1500, 800), inner: clean(s.inner, 0) });
  if (!it.sections.length) setSections(it, it.doors.n);
  return it;
}

// ---------- раскладка ----------
// sizes — кухонные размеры (толщина ЛДСП и т.п.); x0 — где ниша начинается в комнате
export function layoutKupe(k) {
  const it = k.item, T = KUPE.T, g = inner(it), S = { ...k.sizes, board: T };
  const x0 = it.mount === 'corner' ? 0 : 600;
  // секции: каждая «видит» свои боковины (соседние делят перегородку) — как модуль кухни
  const mods = []; let x = g.tL;
  it.sections.forEach((sec, i) => {
    const L = { idx: i, src: sec, type: 'kupe_sec', kind: 'sec', row: 'sec', wall: 'A', a: x0 + x - T, x: x - T, w: sec.w + 2 * T, y0: it.plinth, h: g.yTop - it.plinth,
      d: g.dIn, top: it.top === 'roof', shelves: [], facades: [], legs: 0 };
    layoutInner(L, sec, S); mods.push(L); x += sec.w + T;
  });
  const used = it.sections.reduce((s, q) => s + q.w, 0) + (it.sections.length - 1) * T;
  // двери купе: ширина с нахлёстом, чередуются на заднем/переднем рельсе
  const n = it.doors.n, sy = KUPE.sys, wD = it.w - g.fL - g.fR, dw = Math.round((wD + (n - 1) * sy.overlap) / n), dh = it.h - sy.hGap;
  const doors = it.doors.list.map((dr, i) => {
    const innerH = dh - 2 * sy.profH - (dr.parts.length - 1) * sy.divH; let y = sy.profH;
    const parts = dr.parts.map((p, j) => { const ph = Math.round(innerH * p.f); const o = { j, y, h: ph, fill: p.fill }; y += ph + sy.divH; return o; });
    return { i, x: g.fL + i * (dw - sy.overlap), w: dw, h: dh, y0: 10, track: i % 2, parts, tpl: dr.tpl };
  });
  const warn = dw > sy.maxDoorW ? 'Двери шире 1200 мм — лучше добавить дверь' : dw < sy.minDoorW ? 'Двери уже 450 мм — лучше убрать дверь' : dh > sy.maxDoorH ? 'Двери выше 2750 мм — уточнит мастер' : '';
  const fitPts = [[x0, 0, 0], [x0 + it.w, 0, 0], [x0, it.h, 0], [x0 + it.w, it.h, 0], [x0, 0, it.d], [x0 + it.w, 0, it.d], [x0, it.h, it.d], [x0 + it.w, it.h, it.d]];
  return { kind: 'kupe', modules: mods, doors, x0, inner: g, dw, dh, warn, fitPts, runs: { counter: {}, apron: {}, plinth: {} },
    fill: { Asec: { used, cap: g.wIn, diff: used - g.wIn } } };
}

// ---------- цена ----------
// ключи — как в плане (docs/zadaniya/2026-12-03-konstruktor-shkafy-plan.md, раздел 3)
const r2 = x => Math.round(x * 100) / 100;
export function priceKupe(k, lay, P, decors) {
  const it = k.item, T = KUPE.T, g = lay.inner, M = k.materials, D = id => decors[id] || { name: id, group: '' };
  const lines = [], missing = [], missingLines = []; let G = 'other';
  const U = { 'м²': 'm2', 'м': 'mp', 'шт': 'pc' };
  const add = (name, qty, unit, price) => {
    const q = unit === 'шт' ? qty : r2(qty); if (!(q > 0)) return;
    if (price == null || Number.isNaN(price)) { missing.push(name); missingLines.push({ g: G, name, qty: q, unit: U[unit] || 'pc' }); return; }
    if (price > 0) lines.push({ g: G, u: U[unit] || 'pc', name, qty: q, unit, price, sum: Math.round(q * price) });
  };
  const pr = (table, id) => (table || {})[D(id).group];
  const F = P.furnitura || {}, dIn = g.dIn;
  // корпус: боковины (если не стена), крыша, дно, перегородки, полки, цоколь-планка, короба ящиков
  let body = 0, kromka = 0, np = 0;
  if (g.fL || g.fR) { body += it.h * (g.fL + g.fR + 160); kromka += 2 * it.h; }   // доборные планки с загибом
  if (it.sides.L === 'panel') { body += it.h * it.d; kromka += it.h; np++; }
  if (it.sides.R === 'panel') { body += it.h * it.d; kromka += it.h; np++; }
  if (it.top === 'roof') { body += it.w * it.d; kromka += it.w; np++; }
  body += g.wIn * dIn; kromka += g.wIn; np++;                                         // дно
  body += (it.sections.length - 1) * g.hIn * dIn; kromka += (it.sections.length - 1) * g.hIn; np += it.sections.length - 1;   // перегородки
  if (it.plinth) body += g.wIn * it.plinth;
  const hw = { polk: 0, drawer: 0, rod: 0, basket: 0, panto: 0, trousers: 0, shoes: 0 };
  for (const L of lay.modules) {
    for (const p of L.panels) { body += (p.dir === 'h' ? p.w : p.h) * (dIn - 30); kromka += p.dir === 'h' ? p.w : p.h; np++; if (p.dir === 'h') hw.polk += 4; }
    for (const z of L.zones) { if (z.fill && hw[z.fill] !== undefined) hw[z.fill]++; if (z.fill === 'drawer') body += (2 * (dIn - 70) + 2 * z.w) * 150; }
  }
  G = 'body'; add('Корпус — ' + D(M.corpus).name, body / 1e6, 'м²', pr(P.korpus_m2, M.corpus));
  if (it.mount === 'free') { G = 'back'; add('Задняя стенка, ХДФ', it.w * it.h / 1e6, 'м²', P.zadnyaya_m2); }
  G = 'other'; addKromka(add, P, kromka, np * 2 * dIn);
  // двери: вставки по виду заполнения, профиль
  const ins = {}; let glass = 0, prof = 0;
  for (const dr of lay.doors) {
    prof += 2 * dr.h + 2 * dr.w + (dr.parts.length - 1) * dr.w;
    for (const p of dr.parts) { const a = (dr.w - 2 * KUPE.sys.profW) * p.h; ins[p.fill] = (ins[p.fill] || 0) + a; if (needsFilm(D(p.fill))) glass += a; }
  }
  G = 'front';
  for (const [id, a] of Object.entries(ins)) add('Двери — ' + D(id).name, a / 1e6, 'м²', pr(P.vstavka_m2, id));
  add('Профиль купе — ' + D(it.doors.profile).name, prof / 1000, 'м', pr(P.profil_mp, it.doors.profile));
  G = 'hw';
  add('Направляющая верхняя', it.w / 1000, 'м', F.kupe_rels_verh);
  add('Направляющая нижняя', it.w / 1000, 'м', F.kupe_rels_niz);
  add('Ролики (комплект на дверь)', lay.doors.length, 'шт', F.kupe_rolik);
  add('Стопоры', lay.doors.length, 'шт', F.kupe_stopor);
  if (F.kupe_uplotnitel != null) add('Уплотнитель щёточный', 2 * lay.dh * lay.doors.length / 1000, 'м', F.kupe_uplotnitel);
  add('Плёнка безопасности на зеркало/стекло', glass / 1e6, 'м²', F.plenka_bezop);
  add('Полкодержатели', hw.polk, 'шт', F.polkoderzhatel);
  add('Штанга с держателями', hw.rod, 'шт', F.shtanga);
  add('Ящики (направляющие)', hw.drawer, 'шт', F.napravlyayushchie);
  add('Корзина выдвижная', hw.basket, 'шт', F.korzina);
  add('Пантограф', hw.panto, 'шт', F.pantograf);
  add('Брючница', hw.trousers, 'шт', F.bryuchnica);
  add('Обувная полка', hw.shoes, 'шт', F.obuvnica);
  if (it.mount === 'free') add('Опоры', 4 + Math.max(0, it.sections.length - 1) * 2, 'шт', F.opora);
  const goods = lines.reduce((s, l) => s + l.sum, 0);
  if (P.sborka_procent === 0) { } else if (P.sborka_procent != null) { const sb = Math.round(goods * P.sborka_procent / 100); lines.push({ g: 'work', u: 'pc', name: `Сборка и монтаж (${P.sborka_procent}%)`, qty: 1, unit: '', price: sb, sum: sb }); } else missing.push('Сборка и монтаж');
  if (P.dostavka === 0) { } else if (P.dostavka != null) lines.push({ g: 'work', u: 'pc', name: 'Доставка', qty: 1, unit: '', price: P.dostavka, sum: P.dostavka }); else missing.push('Доставка');
  const total = lines.reduce((s, l) => s + l.sum, 0), rz = P.razbros || { ot: 0.95, do: 1.15 };
  return { lines, missing, missingLines, total, ot: Math.round(total * rz.ot), do: Math.round(total * rz.do), neVhodit: 'подсветка, монтаж ниши (выравнивание стен и потолка)' };
}

// секции по стыкам дверей: перегородка встаёт за нахлёстом двух дверей
export function alignToDoors(it) {
  const g = inner(it), T = KUPE.T, n = it.doors.n, sy = KUPE.sys, wD = it.w - g.fL - g.fR, dw = Math.round((wD + (n - 1) * sy.overlap) / n);
  const joints = Array.from({ length: n - 1 }, (_, i) => g.fL + (i + 1) * (dw - sy.overlap) + sy.overlap / 2);
  const old = it.sections; let start = g.tL; const out = [];
  joints.forEach((j, i) => { out.push({ w: Math.max(300, Math.round(j - T / 2 - start)), inner: old[i] ? old[i].inner : old[0].inner }); start = j + T / 2; });
  out.push({ w: Math.max(300, Math.round(it.w - g.tR - start)), inner: old[n - 1] ? old[n - 1].inner : old[old.length - 1].inner });
  it.sections = out;
}
// образцы: готовые шкафы для быстрого старта
export const SAMPLES = {
  s2: { name: '2 двери: зеркало + ЛДСП', make: (room, dec) => ({ mount: 'niche', w: 1600, h: room.ceiling, d: 600, sides: { L: 'wall', R: 'wall' }, top: 'ceiling', plinth: 60, fill: { L: 0, R: 0 },
    doors: { n: 2, profile: dec.profile, list: [{ tpl: 'whole', parts: [{ f: 1, fill: dec.ldsp }] }, { tpl: 'whole', parts: [{ f: 1, fill: dec.mirror }] }] } }) },
  s3: { name: '3 двери', make: (room, dec) => ({ mount: 'niche', w: 2400, h: room.ceiling, d: 600, sides: { L: 'wall', R: 'wall' }, top: 'ceiling', plinth: 60, fill: { L: 0, R: 0 },
    doors: { n: 3, profile: dec.profile, list: [{ tpl: 'whole', parts: [{ f: 1, fill: dec.ldsp }] }, { tpl: 'three', parts: [{ fill: dec.ldsp }, { fill: dec.mirror }, { fill: dec.ldsp }] }, { tpl: 'whole', parts: [{ f: 1, fill: dec.ldsp }] }] } }) },
  sn: { name: 'В нишу до потолка', make: (room, dec) => ({ mount: 'niche', w: 2000, h: room.ceiling, d: 650, sides: { L: 'wall', R: 'wall' }, top: 'ceiling', plinth: 0, fill: { L: 30, R: 30 },
    doors: { n: 2, profile: dec.profile, list: [0, 1].map(() => ({ tpl: 'edges', parts: [{ fill: dec.ldsp }, { fill: dec.mirror }, { fill: dec.ldsp }] })) } }) },
};
