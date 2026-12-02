// Шторки шкафа-купе (как у кухни: Форма = как стоит, Размеры, Модули = секции, Цвета = корпус/профиль, Дверь — по нажатию).
import { KUPE, inner, SAMPLES } from './kupe.js';

const thumb = (d, esc) => {
  const t = d.tex ? `assets/thumbs/${d.tex}.jpg` : (d.thumbUrl || d.img);
  const safe = u => String(u || '').replace(/["'()\\\s<>]/g, c => encodeURIComponent(c));
  if (t) return `background-image:url(${safe(t)})`;
  if (d.insert === 'mirror' || d.insert === 'glass') return 'background:linear-gradient(135deg,#eef2f5 40%,#fff 50%,#e3e8ec 60%)';
  if (d.insert === 'mirror_dark') return 'background:linear-gradient(135deg,#7d8287 40%,#a2a7ab 50%,#70757a 60%)';
  return `background:${/^#[0-9a-f]{3,8}$/i.test(d.color || '') ? d.color : '#ccc'}`;
};
const sw = (list, cur, attr, esc) => '<div class="sw">' + list.map(d =>
  `<button ${attr}="${esc(d.id)}" class="${cur === d.id ? 'on' : ''}"><span class="chipimg" style="${thumb(d, esc)}"></span>${esc(d.name)}<small>${esc(d.brand || '')}</small></button>`).join('') + '</div>';

export function kupeSheet(name, { k, lay, decorList, decors, esc, sel }) {
  const it = k.item, g = inner(it);
  if (name === 'shape') return `<h3>Как стоит шкаф</h3><div class="note">Ниша — от стены до стены и от пола до потолка.</div><div class="chips" style="margin-top:10px">` +
    Object.entries(KUPE.mounts).map(([v, n]) => `<button class="chip ${it.mount === v ? 'on' : ''}" data-kmount="${v}">${n}</button>`).join('') + '</div>' +
    '<div class="sec">Начать с образца</div><div class="chips">' + Object.entries(SAMPLES).map(([key, s]) => `<button class="chip" data-ksample="${key}">${s.name}</button>`).join('') + '</div>' +
    '<div class="sec">Другое изделие</div><div class="chips"><button class="chip" data-act="pickKind">Сменить изделие</button></div>';
  if (name === 'walls') {
    const f = (key, label, val) => `<label class="field" style="flex:1;min-width:0"><span>${label}</span><input inputmode="numeric" data-kdim="${key}" value="${esc(val)}"${key[0] === 'f' ? ' style="width:56px"' : ''}></label>`;
    return `<h3>Размеры</h3><div class="note">${it.mount === 'free' ? 'Габарит шкафа' : 'Ниша — от стены до стены и от пола до потолка'}, в мм. Кривизну стен замерит мастер.</div>
      <div class="sec">Ширина · высота · глубина</div>${f('w', 'Ширина', it.w)}${f('h', 'Высота', it.h)}${f('d', 'Глубина', it.d)}
      <div class="sec">Сверху и по бокам</div><div class="chips">
        <button class="chip ${it.top === 'ceiling' ? 'on' : ''}" data-ktop="ceiling">До потолка</button><button class="chip ${it.top === 'roof' ? 'on' : ''}" data-ktop="roof">Своя крыша</button>
        <button class="chip ${it.sides.L === 'wall' ? 'on' : ''}" data-kside="L">Слева стена</button><button class="chip ${it.sides.R === 'wall' ? 'on' : ''}" data-kside="R">Справа стена</button></div>
      ${it.sides.L === 'panel' || it.sides.R === 'panel' ? '<div class="note" style="background:#fff7d6;padding:8px 10px;border-radius:10px">Где нет стены — ставим боковину ЛДСП 16 мм, секции станут уже.</div>' : ''}
      ${it.sides.L === 'wall' || it.sides.R === 'wall' ? `<div class="sec">Доборы у стен (0 или 10–50 мм)</div><div style="display:flex;gap:8px">${it.sides.L === 'wall' ? f('fL', 'Слева', (it.fill || {}).L || 0) : ''}${it.sides.R === 'wall' ? f('fR', 'Справа', (it.fill || {}).R || 0) : ''}</div><div class="note">Добор закрывает неровность стены, двери не трут стену.</div>` : ''}
      <div class="sec">Цоколь</div><div class="chips">${[0, 60, 100].map(v => `<button class="chip ${it.plinth === v ? 'on' : ''}" data-kplinth="${v}">${v ? v + ' мм' : 'без цоколя'}</button>`).join('')}</div>
      <div class="row2"><button class="btn main" data-act="kApply">Применить</button></div>`;
  }
  if (name === 'modules') {
    const f = lay.fill.Asec;
    return `<h3>Секции</h3><div class="note">Внутренняя ширина ${esc(g.wIn)} мм: занято ${esc(f.used)}${f.diff ? ` — <b style="color:var(--warn)">${f.diff > 0 ? 'лишние' : 'свободно'} ${esc(Math.abs(f.diff))} мм</b>` : ''}. Перегородки удобнее ставить по стыкам дверей.</div>` +
      it.sections.map((s, i) => `<div class="stepper"><span class="lbl">Секция ${i + 1}</span><button data-ksec="${i}" data-kw="-1">−</button><div class="val">${esc(s.w)} мм</div><button data-ksec="${i}" data-kw="1">+</button></div>`).join('') +
      `<div class="row2"><button class="btn" data-act="kSecDel">− секция</button><button class="btn" data-act="kSecAdd">+ секция</button><button class="btn main" data-act="kSecEven">Поровну</button></div>
       <div class="row2"><button class="btn" data-act="kSecAlign">Выровнять по дверям</button></div>
       <div class="note">Наполнение — кнопка «Наполнение» в 3D или вид «Стена» → «Внутри»: нажмите зону.</div>`;
  }
  if (name === 'colors') {
    return `<h3>Цвета и материалы</h3><div class="sec">Корпус</div>${sw(decorList.filter(d => d.for.includes('corpus')), k.materials.corpus, 'data-kcorpus', esc)}
      <div class="sec">Профиль дверей</div>${sw(decorList.filter(d => d.for.includes('profile')), it.doors.profile, 'data-kprof', esc)}
      <div class="note">Заполнение каждой двери — нажмите дверь в 3D или на виде «Стена».</div>`;
  }
  if (name === 'door') {
    const dr = it.doors.list[sel.door] || it.doors.list[0], L = lay.doors[sel.door] || lay.doors[0], part = Math.min(sel.part, dr.parts.length - 1);
    const ins = decorList.filter(d => d.for.includes('insert'));
    return `<h3>Дверь ${sel.door + 1}${dr.parts.length > 1 ? ' · часть ' + (part + 1) : ''}</h3><div class="note">Ширина двери ${esc(lay.dw)} мм (с нахлёстом), высота ${esc(lay.dh)}. ${lay.warn ? '<b style="color:var(--warn)">' + esc(lay.warn) + '</b>' : 'Размеры дверей уточнит мастер по системе фирмы.'}</div>
      <div class="sec">Сколько дверей</div><div class="chips">${[2, 3, 4].map(n => `<button class="chip ${it.doors.n === n ? 'on' : ''}" data-kdoors="${n}">${n}</button>`).join('')}</div>
      <div class="sec">Деление двери</div><div class="chips">${Object.entries(KUPE.tplNames).map(([t, n]) => `<button class="chip ${dr.tpl === t ? 'on' : ''}" data-ktpl="${t}">${n}</button>`).join('')}</div>
      ${dr.parts.length > 1 ? `<div class="sec">Какая часть</div><div class="chips">${dr.parts.map((p, j) => `<button class="chip ${j === part ? 'on' : ''}" data-kpart="${j}">${j === 0 ? 'нижняя' : j === dr.parts.length - 1 ? 'верхняя' : 'средняя' + (dr.parts.length > 3 ? ' ' + j : '')}</button>`).join('')}</div>` : ''}
      <div class="sec">Заполнение</div>${sw(ins, dr.parts[part].fill, 'data-kfill', esc)}
      <div class="row2"><button class="btn" data-act="kFillAll">Так же на все двери</button><button class="btn main" data-act="zdone">Готово</button></div>`;
  }
  if (name === 'section') {
    const s = it.sections[sel] || it.sections[0];
    return `<h3>Секция ${sel + 1}</h3><div class="stepper"><span class="lbl">Ширина</span><button data-ksec="${sel}" data-kw="-1">−</button><div class="val">${esc(s.w)} мм</div><button data-ksec="${sel}" data-kw="1">+</button></div>
      <div class="sec">Готовые наборы</div><div class="chips"><button class="chip" data-kset="rod">Плечики + полка</button><button class="chip" data-kset="shelves">Полки</button><button class="chip" data-kset="drawers">Ящики снизу</button><button class="chip" data-kset="shoes">Обувь + плечики</button></div>
      <div class="row2"><button class="btn main" data-act="zdone">Готово</button></div>`;
  }
  return '';
}
