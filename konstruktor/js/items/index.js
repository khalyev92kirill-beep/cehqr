// Реестр изделий (кроме кухни): у каждого — данные, раскладка, цена, 3D, плоские виды, шторки.
// app.js / scene.js / list.js обращаются сюда одной развилкой: ITEMS[k.kind] (для кухни — undefined).
import { KUPE, sanitizeKupe, layoutKupe, priceKupe, setSections } from './kupe.js';
import { buildKupe, kupeDims, kupeCallouts } from './kupe3d.js';
import { renderKupeWall, renderKupePlan } from './kupe2d.js';
import { kupeSheet } from './kupe-ui.js';
import { PER, sanitizePer, layoutPer, pricePer, buildPer, perDims, perCallouts, renderPerPlan, perSheet } from './peregorodka.js';
import { GAR, sanitizeGar, layoutGar, priceGar, buildGar, garDims, garCallouts, renderGarWall, renderGarPlan, garSheet, garRoom, autoWall } from './garderob.js';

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
};
