// Реестр изделий (кроме кухни): у каждого — данные, раскладка, цена, 3D, плоские виды, шторки.
// app.js / scene.js / list.js обращаются сюда одной развилкой: ITEMS[k.kind] (для кухни — undefined).
import { KUPE, sanitizeKupe, layoutKupe, priceKupe, setSections } from './kupe.js';
import { buildKupe, kupeDims, kupeCallouts } from './kupe3d.js';
import { renderKupeWall, renderKupePlan } from './kupe2d.js';
import { kupeSheet } from './kupe-ui.js';
import { PER, sanitizePer, layoutPer, pricePer, buildPer, perDims, perCallouts, renderPerPlan, perSheet } from './peregorodka.js';
import { RAS, sanitizeRas, layoutRas, priceRas, buildRas, rasDims, rasCallouts, renderRasWall, renderRasPlan, rasSheet, autoSecs } from './raspashnoy.js';
import { STL, sanitizeStl, layoutStl, priceStl, buildStl, stlDims, stlCallouts, renderStlWall, renderStlPlan, stlSheet } from './stellazh.js';
import { GAR, sanitizeGar, layoutGar, priceGar, buildGar, garDims, garCallouts, renderGarWall, renderGarPlan, garSheet, garRoom, autoWall } from './garderob.js';

const doorsN = it => it.sections.reduce((s, x) => s + x.doors, 0);
const doorsWord = n => n % 10 === 1 && n % 100 !== 11 ? 'дверь' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'двери' : 'дверей';
const WN = { A: 'Стена 1', B: 'Стена 2', C: 'Стена 3' };
// материалы для листа клиента: [подпись, id декора]
const doorMats = it => [['Профиль', it.doors.profile], ...[...new Set(it.doors.list.flatMap(d => d.parts.map(p => p.fill)))].slice(0, 3).map(id => ['Вставка', id])];
const doorIds = it => [it.doors.profile, ...it.doors.list.flatMap(d => d.parts.map(p => p.fill))];

export const ITEMS = {
  kupe: {
    name: 'Шкаф-купе', leadKind: 'Шкаф', title: 'Ваш шкаф-купе', sheetTitle: 'Дизайн-проект шкафа-купе',
    sanitize: sanitizeKupe, layout: layoutKupe, price: priceKupe, build: buildKupe, dims: kupeDims, callouts: kupeCallouts,
    shape: () => 'straight', modules: it => it.sections,
    room: (it, room) => ({ ...room, walls: { ...room.walls, A: it.w + (it.mount === 'corner' ? 900 : 1500), B: 600 } }),
    sub: it => `${KUPE.mounts[it.mount]} · ${it.doors.n} двери · ${it.w} × ${it.h} мм`,
    listSub: it => `${KUPE.mounts[it.mount]} · ${it.doors.n} двери · ${it.w} × ${it.h} × ${it.d} мм`,
    mats: k => [['Корпус', k.materials.corpus], ...doorMats(k.item)],
    sum: it => `Шкаф-купе · ${it.w} × ${it.h}`, decorIds: doorIds,
    sheets: ['shape', 'walls', 'modules', 'colors', 'door', 'section'], sheet: kupeSheet,
    views: () => ['doors', 'inside'], viewName: v => v === 'doors' ? 'Двери' : 'Внутри',
    wall2d: (svg, k, lay, decors, o) => renderKupeWall(svg, k, lay, decors, { mode: o.view, sel: o.sel, onDoor: o.onDoor, onZone: o.onZone, dims: o.dims }),
    plan2d: renderKupePlan,
    fillText: (k, lay) => { const f = lay.fill.Asec; return `секции <b class="${f.diff ? 'bad' : ''}">${f.used}</b> из ${f.cap} · двери по ${lay.dw} мм`; },
    auto: it => setSections(it, it.sections.length), sectionSheet: true,
  },
  peregorodka: {
    name: 'Перегородка-купе', leadKind: 'Другое', title: 'Ваша перегородка-купе', sheetTitle: 'Дизайн-проект перегородки-купе',
    sanitize: (src, room, dec) => sanitizePer(src, room, dec), layout: layoutPer, price: pricePer, build: buildPer, dims: perDims, callouts: perCallouts,
    shape: () => 'straight', modules: () => [],
    room: (it, room) => ({ ...room, walls: { ...room.walls, A: it.w + 1800, B: 600 } }),
    sub: it => `${it.n} полотна · ${PER.tracks[it.track].toLowerCase()} · ${it.w} × ${it.h} мм`,
    listSub: it => `${it.n} полотна · ${PER.tracks[it.track].toLowerCase()} · проём ${it.w} × ${it.h} мм`,
    mats: k => doorMats(k.item),
    sum: it => `Перегородка-купе · ${it.w} × ${it.h}`, decorIds: doorIds,
    sheets: ['shape', 'walls', 'modules', 'colors', 'door'], sheet: (name, ctx) => name === 'door' ? kupeSheet('door', ctx).replace('Сколько дверей', 'Сколько полотен').replace(/Дверь (\d)/, 'Полотно $1') : perSheet(name, ctx),
    views: () => ['doors'], viewName: () => 'Полотна',
    wall2d: (svg, k, lay, decors, o) => renderKupeWall(svg, { ...k, item: { ...k.item, plinth: 0 } }, lay, decors, { mode: 'doors', sel: o.sel, onDoor: o.onDoor, dims: o.dims }),
    plan2d: renderPerPlan,
    fillText: (k, lay) => `полотна по ${lay.dw} мм · ${k.item.fixed ? 'глухих ' + k.item.fixed : 'все сдвигаются'}`,
    auto: null, sectionSheet: false,
  },
  garderob: {
    name: 'Гардеробная', leadKind: 'Гардероб', title: 'Ваша гардеробная', sheetTitle: 'Дизайн-проект гардеробной',
    sanitize: (src, room) => sanitizeGar(src, room), layout: layoutGar, price: priceGar, build: buildGar, dims: garDims, callouts: garCallouts,
    shape: it => GAR.kitchenShape[it.shape], modules: it => it.sections, room: garRoom,
    sub: it => `${GAR.shapes[it.shape]} · ${GAR.walls[it.shape].map(w => it.walls[w]).join(' × ')} мм · высота ${it.h}`,
    listSub: it => `${GAR.shapes[it.shape]} · ${GAR.walls[it.shape].map(w => WN[w].toLowerCase() + ' ' + it.walls[w]).join(' · ')} · высота ${it.h}, глубина ${it.d} мм`,
    mats: k => [['Корпус', k.materials.corpus]],
    sum: it => `Гардеробная · ${GAR.shapes[it.shape]}`, decorIds: () => [],
    sheets: ['shape', 'walls', 'modules', 'colors', 'section'], sheet: garSheet,
    views: it => GAR.walls[it.shape], viewName: (v, it) => `${WN[v]} · ${it.walls[v]}`,
    wall2d: (svg, k, lay, decors, o) => renderGarWall(svg, k, lay, o.view, { sel: o.sel, onZone: o.onZone }),
    plan2d: renderGarPlan,
    fillText: (k, lay, v) => { const f = lay.fill[v + 'sec']; return f ? `занято <b class="${f.diff ? 'bad' : ''}">${f.used}</b> из ${f.cap}` : ''; },
    auto: (it, v) => { it.sections = [...it.sections.filter(s => s.wall !== v), ...autoWall(it, v)]; }, sectionSheet: true,
  },
  raspashnoy: {
    name: 'Распашной шкаф', leadKind: 'Шкаф', title: 'Ваш распашной шкаф', sheetTitle: 'Дизайн-проект распашного шкафа',
    sanitize: (src, room) => sanitizeRas(src, room), layout: layoutRas, price: priceRas, build: buildRas, dims: rasDims, callouts: rasCallouts,
    shape: () => 'straight', modules: it => it.sections,
    room: (it, room) => ({ ...room, walls: { ...room.walls, A: it.w + 1500, B: 600 } }),
    sub: it => `${doorsN(it)} ${doorsWord(doorsN(it))} · ${it.ant ? 'с антресолью' : 'без антресоли'} · ${it.w} × ${it.h} мм`,
    listSub: it => `${it.sections.length} секц. · ${doorsN(it)} ${doorsWord(doorsN(it))} · ${it.ant ? 'с антресолью' : 'без антресоли'} · ${it.w} × ${it.h} × ${it.d} мм`,
    mats: k => [['Фасады', k.materials.facadeLow], ['Корпус', k.materials.corpus]],
    sum: it => `Распашной шкаф · ${it.w} × ${it.h}`, decorIds: () => [],
    sheets: ['shape', 'walls', 'modules', 'colors', 'section'], sheet: rasSheet,
    views: () => ['doors', 'inside'], viewName: v => v === 'doors' ? 'Двери' : 'Внутри',
    wall2d: (svg, k, lay, decors, o) => renderRasWall(svg, k, lay, decors, { mode: o.view, sel: o.sel, onZone: o.onZone, dims: o.dims }),
    plan2d: renderRasPlan,
    fillText: (k, lay) => { const f = lay.fill.Asec; return `занято <b class="${f.diff ? 'bad' : ''}">${f.used}</b> из ${f.cap}${lay.ant ? ' · антресоль ' + lay.ant : ''}`; },
    auto: it => autoSecs(it), sectionSheet: true,
  },
  stellazh: {
    name: 'Стеллаж', leadKind: 'Другое', title: 'Ваш стеллаж', sheetTitle: 'Дизайн-проект стеллажа',
    sanitize: (src, room) => sanitizeStl(src, room), layout: layoutStl, price: priceStl, build: buildStl, dims: stlDims, callouts: stlCallouts,
    shape: () => 'straight', modules: () => [],
    room: (it, room) => ({ ...room, walls: { ...room.walls, A: it.w + 1500, B: 600 } }),
    sub: it => `${STL.fronts[it.fronts]} · ${it.cols} × ${it.rows} · ${it.w} × ${it.h} мм`,
    listSub: it => `${STL.fronts[it.fronts]} · ${STL.mounts[it.mount].toLowerCase()} · ${it.cols} × ${it.rows} ячеек · ${it.w} × ${it.h} × ${it.d} мм`,
    mats: k => k.item.fronts === 'open' ? [['Корпус', k.materials.corpus]] : [['Дверцы', k.materials.facadeLow], ['Корпус', k.materials.corpus]],
    sum: it => `Стеллаж · ${it.w} × ${it.h}`, decorIds: () => [],
    sheets: ['shape', 'walls', 'modules', 'colors'], sheet: stlSheet,
    views: () => ['front'], viewName: () => 'Вид спереди',
    wall2d: (svg, k, lay, decors, o) => renderStlWall(svg, k, lay, decors, { dims: o.dims }),
    plan2d: renderStlPlan,
    fillText: (k, lay) => `ячейка ${lay.cw} × ${lay.rh} мм`,
    auto: null, sectionSheet: false,
  },
};
