// Цена кухни — «внутри просто и денежно».
// Корпус и фасад — за м², столешница/фартук/цоколь — за метр, фурнитура — штуки.
// Количество округляем до сотых (как видит клиент), сумму строки — до рубля,
// чтобы любую строку можно было проверить на калькуляторе.
// Цены — по ценовой группе декора (data/decors.json → group, data/price.json).

const r2 = x => Math.round(x * 100) / 100;

export function computePrice(kitchen, layout, P, decors) {
  const S = kitchen.sizes, M = kitchen.materials, t = S.board;
  const D = id => decors[id] || { name: id, group: '' };
  let korpus = 0, back = 0; const fasad = {};
  const hw = { petlya: 0, napravlyayushchie: 0, ruchka: 0, podemnik: 0, sushka: 0, opora: 0, polkoderzhatel: 0, vnutr: 0, shtanga: 0, korzina: 0, tolkatel: 0 };

  for (const m of layout.modules) {
    const { w, h, d } = m;
    korpus += 2 * h * d + 2 * (w - 2 * t) * d;
    // наполнение: полки и перегородки — корпусом, ящики/штанги/корзины/сушки — фурнитурой
    for (const p of m.panels || []) { korpus += (p.dir === 'h' ? p.w : p.h) * (d - 30); if (p.dir === 'h') hw.polkoderzhatel += 4; }
    const F = m.fills || {};
    hw.sushka += F.dryer || 0; hw.shtanga += F.rod || 0; hw.korzina += F.basket || 0;
    if (F.drawer) { hw.vnutr += F.drawer; for (const z of m.zones.filter(z => z.fill === 'drawer')) korpus += (2 * (d - 70) + 2 * z.w) * 150; }
    back += w * h;
    hw.opora += m.legs;
    const decor = m.row === 'up' ? M.facadeUp : M.facadeLow;
    for (const f of m.facades) {
      if (f.kind === 'oven') continue;                 // фронт духовки — это техника
      fasad[decor] = (fasad[decor] || 0) + f.w * f.h;
      const noHandle = f.ant;   // антресоли — без ручек, открываются нажатием (толкатель)
      if (noHandle) hw.tolkatel += 1;
      if (f.kind === 'door') { hw.petlya += f.h <= 900 ? 2 : f.h <= 1500 ? 3 : 4; if (!noHandle) hw.ruchka += 1; }   // высокие фасады — больше петель
      if (f.kind === 'drawer') { hw.napravlyayushchie += 1; hw.ruchka += 1; }
      if (f.kind === 'flap') { hw.podemnik += 1; if (!noHandle) hw.ruchka += 1; }
    }
  }
  // планки 50 мм у угла — как фасад
  for (const fl of layout.runs.fillers || []) { const dec = fl.row === 'up' ? M.facadeUp : M.facadeLow, hh = fl.row === 'up' ? S.upH : S.lowH; fasad[dec] = (fasad[dec] || 0) + 50 * hh; }
  const len = (runs, only) => Object.entries(runs).filter(([w]) => w !== 'fillers').filter(([w]) => !only || only(w))
    .reduce((s, [, segs]) => s + segs.reduce((q, [a, b]) => q + (b - a), 0), 0) / 1000;
  const lines = [], missing = [], missingLines = []; let G = 'other';
  const U = { 'м²': 'm2', 'м': 'mp', 'шт': 'pc' };
  // нет цены в прайсе фирмы — строку не выдумываем, а помечаем «уточнит мастер»
  const add = (name, qty, unit, price) => {
    const q = unit === 'шт' ? qty : r2(qty);
    if (!(q > 0)) return;
    if (price == null || Number.isNaN(price)) { missing.push(name); missingLines.push({ g: G, name, qty: q, unit: U[unit] || 'pc' }); return; }
    if (price > 0) lines.push({ g: G, u: U[unit] || 'pc', name, qty: q, unit, price, sum: Math.round(q * price) });
  };
  const pr = (table, id) => (table || {})[D(id).group];

  G = 'body'; add('Корпуса — ' + D(M.corpus).name, korpus / 1e6, 'м²', pr(P.korpus_m2, M.corpus));
  G = 'back'; add('Задние стенки, ХДФ', back / 1e6, 'м²', P.zadnyaya_m2);
  G = 'front'; for (const [dec, a] of Object.entries(fasad)) add('Фасады — ' + D(dec).name, a / 1e6, 'м²', pr(P.fasad_m2, dec));
  G = 'top'; add('Столешница — ' + D(M.top).name, len(layout.runs.counter, w => w !== 'I'), 'м', pr(P.stoleshnica_mp, M.top));
  add('Столешница острова — ' + D(M.top).name, len(layout.runs.counter, w => w === 'I'), 'м',
      pr(P.stoleshnica_mp, M.top) == null ? null : Math.round(pr(P.stoleshnica_mp, M.top) * (P.stoleshnica_ostrov_k || 1)));
  G = 'apron'; add('Фартук — ' + D(M.apron).name, len(layout.runs.apron), 'м', pr(P.fartuk_mp, M.apron));
  G = 'plinth'; add('Цоколь', len(layout.runs.plinth), 'м', P.cokol_mp);
  const F = P.furnitura || {};
  G = 'hw'; add('Петли с доводчиком', hw.petlya, 'шт', F.petlya);
  add('Направляющие ящиков (комплект)', hw.napravlyayushchie, 'шт', F.napravlyayushchie);
  add('Ручки-скобы', hw.ruchka, 'шт', F.ruchka);
  add('Подъёмник', hw.podemnik, 'шт', F.podemnik);
  add('Сушка для посуды', hw.sushka, 'шт', F.sushka);
  add('Внутренние ящики (направляющие)', hw.vnutr, 'шт', F.napravlyayushchie);
  add('Штанга с держателями', hw.shtanga, 'шт', F.shtanga);
  add('Корзина выдвижная', hw.korzina, 'шт', F.korzina);
  add('Толкатели (открывание нажатием)', hw.tolkatel, 'шт', F.tolkatel);
  add('Опоры', hw.opora, 'шт', F.opora);
  add('Полкодержатели', hw.polkoderzhatel, 'шт', F.polkoderzhatel);

  const goods = lines.reduce((s, l) => s + l.sum, 0);
  if (P.sborka_procent === 0) { /* фирма не берёт за сборку отдельно */ } else if (P.sborka_procent != null) { const sborka = Math.round(goods * P.sborka_procent / 100);
    lines.push({ g: 'work', u: 'pc', name: `Сборка и монтаж (${P.sborka_procent}%)`, qty: 1, unit: '', price: sborka, sum: sborka }); } else missing.push('Сборка и монтаж');
  if (P.dostavka === 0) { } else if (P.dostavka != null) lines.push({ g: 'work', u: 'pc', name: 'Доставка', qty: 1, unit: '', price: P.dostavka, sum: P.dostavka }); else missing.push('Доставка');
  const total = lines.reduce((s, l) => s + l.sum, 0);
  const rz = P.razbros || { ot: 0.95, do: 1.15 };
  return { lines, missing, missingLines, total, ot: Math.round(total * rz.ot), do: Math.round(total * rz.do), neVhodit: P.ne_vhodit || 'мойка, смеситель, техника (варочная, духовка, вытяжка)' };
}

export const rub = n => n.toLocaleString('ru-RU').replace(/[ ,]/g, ' ') + ' ₽';
