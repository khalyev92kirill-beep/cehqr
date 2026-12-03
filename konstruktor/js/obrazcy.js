// Образцы (макет А2): 3–4 готовых изделия на каждый вид — «Начать с образца / с пустого».
// Размеры типовые для Якутска: ЛДСП 16 мм, шкафы до потолка 2700 (берётся потолок комнаты). Цвета — фирмы (не задаём), цену считает обычная смета.
// Файл без 3D (без three) — его же берёт сценарий проверки. Обложки — рендеры самого конструктора: assets/thumbs/obrazcy/<вид>_<id>.jpg (tools/oblozhki.js).
import { SAMPLES as KUPE_S } from './items/kupe.js';

const rasSec = (w, doors, hinge = 'L') => ({ w, doors, hinge });   // наполнение — по умолчанию изделия
export const OBRAZCY = {
  kitchen: [
    { id: 'k1', name: 'Прямая 2400', sub: 'мойка, плита, верх до потолка', make: () => ({ shape: 'straight', walls: { A: 2400 }, options: { tall: false, upper: 'ceil' } }) },
    { id: 'k2', name: 'Прямая 3000 с пеналом', sub: 'пенал под технику, верх до потолка', make: () => ({ shape: 'straight', walls: { A: 3000 }, options: { tall: true, upper: 'ceil' } }) },
    { id: 'k3', name: 'Угловая 3000 × 2000', sub: 'с пеналом, верх до потолка', make: () => ({ shape: 'L', walls: { A: 3000, B: 2000 }, options: { tall: true, upper: 'ceil' } }) },
    { id: 'k4', name: 'Угловая 2600 × 1800', sub: 'верхние шкафы 720 мм', make: () => ({ shape: 'L', walls: { A: 2600, B: 1800 }, options: { tall: false, upper: 'std' } }) },
  ],
  kupe: [
    { id: 's2', name: 'В нишу, 2 двери', sub: 'зеркало + ЛДСП, 1600 мм', make: (room, dec) => KUPE_S.s2.make(room, dec) },
    { id: 's3', name: 'В нишу, 3 двери', sub: 'зеркальная вставка, 2400 мм', make: (room, dec) => KUPE_S.s3.make(room, dec) },
    { id: 'sn', name: 'В нишу до потолка', sub: 'с доборами 30 мм, 2000 мм', make: (room, dec) => KUPE_S.sn.make(room, dec) },
    { id: 'sc', name: 'У стены, с боковиной', sub: '2 двери, 1800 мм', make: (room, dec) => ({ mount: 'corner', w: 1800, h: room.ceiling, d: 600, sides: { L: 'wall', R: 'panel' }, top: 'ceiling', plinth: 60,
      doors: { n: 2, profile: dec.profile, list: [{ tpl: 'whole', parts: [{ f: 1, fill: dec.mirror }] }, { tpl: 'whole', parts: [{ f: 1, fill: dec.ldsp }] }] } }) },
  ],
  raspashnoy: [
    { id: 'r2', name: 'Двухстворчатый 1000', sub: 'с антресолью до потолка', make: room => ({ w: 1000, h: room.ceiling, d: 600, plinth: 60, ant: true, sections: [rasSec(968, 2)] }) },
    { id: 'r3', name: 'Трёхстворчатый 1400', sub: 'с антресолью до потолка', make: room => ({ w: 1400, h: room.ceiling, d: 600, plinth: 60, ant: true, sections: [rasSec(450, 1, 'L'), rasSec(902, 2)] }) },
    { id: 'r4', name: 'Четыре двери 1800', sub: 'с антресолью до потолка', make: room => ({ w: 1800, h: room.ceiling, d: 600, plinth: 60, ant: true, sections: [rasSec(876, 2), rasSec(876, 2)] }) },
    { id: 'rp', name: 'В прихожую 1200', sub: 'без антресоли, глубина 450', make: room => ({ w: 1200, h: Math.min(2400, room.ceiling), d: 450, plinth: 60, ant: false, sections: [rasSec(576, 1, 'L'), rasSec(576, 1, 'R')] }) },
  ],
  garderob: [
    { id: 'gi', name: 'Вдоль стены 2400', sub: 'штанги, полки, ящик', make: room => ({ shape: 'I', walls: { A: 2400, B: 2000, C: 2000 }, h: Math.min(room.ceiling, 2500), d: 550, plinth: 60 }) },
    { id: 'gl', name: 'Угловая 2800 × 2000', sub: 'буквой Г', make: room => ({ shape: 'L', walls: { A: 2800, B: 2000, C: 2000 }, h: Math.min(room.ceiling, 2500), d: 550, plinth: 60 }) },
    { id: 'gu', name: 'П-образная 2000 × 2800 × 2000', sub: 'комната-гардеробная', make: room => ({ shape: 'U', walls: { A: 2800, B: 2000, C: 2000 }, h: Math.min(room.ceiling, 2500), d: 550, plinth: 60 }) },
  ],
  peregorodka: [
    { id: 'p2', name: '2 полотна, проём 1600', sub: 'рельс по полу', make: room => ({ w: 1600, h: Math.min(room.ceiling, 2600), n: 2, track: 'floor', side: 'L', fixed: 0 }) },
    { id: 'p3', name: '3 полотна, проём 2400', sub: 'рельс по полу', make: room => ({ w: 2400, h: Math.min(room.ceiling, 2600), n: 3, track: 'floor', side: 'L', fixed: 0 }) },
    { id: 'p4', name: '4 полотна, проём 3200', sub: 'подвесная, без порога', make: room => ({ w: 3200, h: Math.min(room.ceiling, 2600), n: 4, track: 'hang', side: 'L', fixed: 0 }) },
  ],
  stellazh: [
    { id: 't1', name: 'Открытый 1200 × 2000', sub: '3 × 5 ячеек, к стене', make: () => ({ w: 1200, h: 2000, d: 350, cols: 3, rows: 5, fronts: 'open', mount: 'wall', plinth: 60, back: true }) },
    { id: 't2', name: 'С дверцами внизу 1600', sub: '4 × 5 ячеек, к стене', make: () => ({ w: 1600, h: 2000, d: 350, cols: 4, rows: 5, fronts: 'low', mount: 'wall', plinth: 60, back: true }) },
    { id: 't3', name: 'Книжный до потолка 2400', sub: '6 × 7 ячеек, к стене', make: room => ({ w: 2400, h: room.ceiling, d: 300, cols: 6, rows: 7, fronts: 'low', mount: 'wall', plinth: 60, back: true }) },
    { id: 't4', name: 'Закрытый 800 × 1800', sub: 'дверцы везде, отдельно стоящий', make: () => ({ w: 800, h: 1800, d: 400, cols: 2, rows: 4, fronts: 'all', mount: 'free', plinth: 60, back: true }) },
  ],
};
export const coverOf = (kind, id) => `assets/thumbs/obrazcy/${kind}_${id}.jpg`;
export const findObr = (kind, id) => (OBRAZCY[kind] || []).find(s => s.id === id) || null;
// кухня: образец задаёт форму, стены и опции; модули раскладываются сами (autoLayout)
export function applyKitchenObr(k, s) {
  const o = s.make(k.room);
  k.shape = o.shape; k.room = { ...k.room, walls: { ...k.room.walls, ...o.walls } }; k.options = { ...k.options, ...(o.options || {}) };
  return k;
}
