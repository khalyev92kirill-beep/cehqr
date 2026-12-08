// «Нарисуй шкаф» — этап 1: рисование спереди + живое 3D + список деталей. Запросов к серверу нет; черновик — на устройстве.
import * as M from './model.js';
import { Drawing, findIn } from './draw2d.js';
import { DECORS, decorById } from './decors.js';

const $ = id => document.getElementById(id);
const KEY = 'w24-shkaf-v1', HMAX = 100;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nf = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const q = new URLSearchParams(location.search);

// ---------- тема: как в приложении (vt-theme), иначе системная; ?theme=dark|light — для кадров ----------
function theme() {
  let t = q.get('theme'); if (!t) { try { t = localStorage.getItem('vt-theme'); } catch (_) { } }
  if (t === 'dark' || t === 'light') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
}
theme();
const isDark = () => document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);

// ---------- состояние ----------
let model = load(), sel = null, past = [], future = [], liveM = null, scene = null, view = 'draw';
function load() { try { const s = localStorage.getItem(KEY); if (s) return M.sanitize(JSON.parse(s)); } catch (_) { } return M.defaults(); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(model)); } catch (_) { } }

const app = {
  model: () => model,
  select(s, quiet) { sel = s; if (!quiet) { draw.sel = s; draw.render(); bar(); } else { draw.sel = null; } },
  hint(t, bad) { const h = $('hint'); h.textContent = t; h.classList.toggle('bad', !!bad); clearTimeout(app._ht); app._ht = setTimeout(() => { h.textContent = HINT; h.classList.remove('bad'); }, 2600); },
  toast,
  tryAdd: (id, dir, a) => M.addLine(model, id, dir, a),
  tryMove: (node, i, a) => M.moveLine(model, node, i, a),
  live(m) { liveM = m; build3d(m || model); },
  commitAdd(id, dir, a) { const r = M.addLine(model, id, dir, a); liveM = null; if (r.err) { toast(r.err); refresh(); return; } push(r.m, { type: 'line', ...lineOf(model, r.m, id, dir) }); },
  commitMove(node, i, a, s) { const r = M.moveLine(model, node, i, a); liveM = null; if (r.err) { toast(r.err); refresh(); return; } push(r.m, s); },
  edit: openEdit
};
const HINT = 'Нарисуйте шкаф: проведите в ячейке сверху вниз — перегородка, слева направо — полка';

// какая линия появилась (чтобы сразу выбрать её — видно размер и можно править числом)
function lineOf(m0, m1, leafId, dir) {
  const f = M.findNode(m1, leafId);
  if (f && f.n.split === dir) return { node: f.n.id, i: 0 };
  if (f && f.p && f.p.split === dir) return { node: f.p.id, i: f.i };
  return {};
}

function push(m, s) {
  past.push(JSON.stringify(model)); if (past.length > HMAX) past.shift(); future = [];
  model = m; sel = s || null; save(); refresh();
}
function undo() { if (!past.length) return toast('Отменять нечего'); future.push(JSON.stringify(model)); model = JSON.parse(past.pop()); sel = null; save(); refresh(); }
function redo() { if (!future.length) return toast('Повторять нечего'); past.push(JSON.stringify(model)); model = JSON.parse(future.pop()); sel = null; save(); refresh(); }
function act(r, s) { if (r.err) { toast(r.err); return false; } push(r.m, s === undefined ? sel : s); if (r.note) toast(r.note); return true; }

// ---------- 3D ----------
let t3 = 0;
function build3d(m) {
  if (!scene) return;
  const ms = scene.build(m); t3 = ms;
  window.__shkaf.lastMs = ms;
}

// ---------- перерисовка всего ----------
function validSel() {
  if (!sel) return null;
  if (sel.type === 'cell') return M.layout(model).cells.some(c => c.id === sel.id) ? sel : null;
  if (sel.type === 'line') { const n = findIn(model.root, sel.node); return n && n.split && sel.i < n.kids.length - 1 ? sel : null; }
  return null;
}
function refresh() {
  sel = validSel(); draw.sel = sel; draw.render(); fields(); bar(); build3d(model); partsMini();
  if ($('sheet').classList.contains('on') && $('sheet').dataset.k === 'parts') openParts();
}
function fields() { for (const k of ['W', 'H', 'D']) { const i = $('f' + k); if (document.activeElement !== i) i.value = model[k]; } }

// ---------- нижняя строка: что выбрано и что с этим можно сделать ----------
function bar() {
  const c = $('ctx'), L = M.layout(model);
  $('bUndo').disabled = !past.length; $('bRedo').disabled = !future.length;
  if (sel && sel.type === 'cell') {
    const cell = L.cells.find(x => x.id === sel.id);
    c.innerHTML = `<div class="ctxt"><b>Ячейка ${cell.w} × ${cell.h} мм</b><span class="x">чистый размер, внутри плит</span></div>
      <div class="eqrow"><div class="eqg"><span>Перегородки поровну</span><div>${[2, 3, 4].map(k => `<button class="btn sq" data-div="v${k}" aria-label="Перегородками на ${k}">${k}</button>`).join('')}</div></div><div class="eqg"><span>Полки поровну</span><div>${[2, 3, 4].map(k => `<button class="btn sq" data-div="h${k}" aria-label="Полками на ${k}">${k}</button>`).join('')}</div></div></div>`;
  } else if (sel && sel.type === 'line') {
    const n = findIn(model.root, sel.node), b = L.boards.find(x => x.node === sel.node && x.i === sel.i), sh = b.kind === 'shelf';
    const A = n.kids[sel.i], B = n.kids[sel.i + 1];
    c.innerHTML = `<div class="ctxt"><b>${sh ? 'Полка' : 'Перегородка'} ${b.len} мм</b><span>${sh ? 'снизу' : 'слева'} ${A.size} · ${sh ? 'сверху' : 'справа'} ${B.size} мм <span class="x"> — нажмите число на чертеже, чтобы задать точно</span></span></div>
      <div class="row"><button class="btn" data-act="eqrow">${sh ? 'Полки ряда поровну' : 'Секции поровну'}</button><button class="btn danger" data-act="del">Удалить</button></div>`;
  } else {
    const n = L.boards.filter(b => b.kind === 'part' || b.kind === 'shelf').length;
    c.innerHTML = `<div class="ctxt"><b>${n ? 'Нажмите ячейку или линию' : 'Пустой корпус'}</b><span class="keep">${n ? 'ячейка — делить поровну · линия — тащить, удалить · число — задать точно' : 'проведите пальцем внутри: сверху вниз — перегородка, слева направо — полка'}</span></div>`;
  }
}

// ---------- правка числом (у самого размера на чертеже) ----------
let edRef = null;
function openEdit(ref, rect) {
  const inp = $('numEdit'), host = $('pane2d').getBoundingClientRect(), val = refValue(ref);
  if (val == null) return;
  edRef = ref; inp.value = val; inp.hidden = false;
  const w = 96, x = Math.min(host.width - w - 8, Math.max(8, rect.left - host.left + rect.width / 2 - w / 2)), y = Math.min(host.height - 52, Math.max(4, rect.top - host.top + rect.height / 2 - 22));
  inp.style.left = x + 'px'; inp.style.top = y + 'px';
  inp.setAttribute('aria-label', refLabel(ref));
  inp.focus(); inp.select();
}
function refValue(r) {
  if (r.box) { const I = M.inner(model); return r.inner ? (r.box === 'W' ? I.w : I.h) : model[r.box]; }
  const n = findIn(model.root, r.node); return n && n.kids && n.kids[r.i] ? n.kids[r.i].size : null;
}
const refLabel = r => r.box ? ({ W: 'Ширина', H: 'Высота' }[r.box] + (r.inner ? ' внутри, мм' : ' шкафа, мм')) : (r.ax === 'h' ? 'Высота ячейки, мм' : 'Ширина ячейки, мм');
function commitEdit(ok) {
  const inp = $('numEdit'); if (inp.hidden) return; inp.hidden = true;
  const r = edRef; edRef = null; if (!ok || !r) return;
  const v = Math.round(+String(inp.value).replace(/\s/g, '').replace(',', '.'));
  if (!Number.isFinite(v) || v <= 0) return toast('Нужно число в миллиметрах');
  if (v === refValue(r)) return;
  if (r.box) { const p = r.box === 'W' ? (r.inner ? v + 2 * model.T : v) : (r.inner ? v + 2 * model.T + model.plinth : v); return act(M.setBox(model, { [r.box]: p })); }
  act(M.setSize(model, r.node, r.i, v, r.j), sel);
}

// ---------- список деталей ----------
function partsMini() { const P = M.parts(model, decorById(model.decor).name); $('bParts').querySelector('small').textContent = `${P.count} дет · ${P.sheets} л`; window.__shkaf.parts = P; }
function openParts() {
  const P = M.parts(model, decorById(model.decor).name);
  sheet('parts', `<div class="sh-h"><h2>Детали шкафа</h2><button class="btn ghost" data-act="close" aria-label="Закрыть">Закрыть</button></div>
    <p class="sub">Из нарисованного: ${model.W} × ${model.H} × ${model.D} мм, плита ${model.T} мм, цоколь ${model.plinth || 'нет'}${model.plinth ? ' мм' : ''}. Длина — вдоль текстуры.</p>
    <div class="tbl"><table><thead><tr><th>Деталь</th><th class="n">Длина</th><th class="n">Ширина</th><th class="n">Кол-во</th><th>Материал</th></tr></thead><tbody>
    ${P.rows.map(r => `<tr><td>${esc(r.name)}</td><td class="n">${r.len}</td><td class="n">${r.wid}</td><td class="n">${r.qty}</td><td class="mat">${esc(r.mat)}</td></tr>`).join('')}
    </tbody></table></div>
    <div class="tot"><div><small>ЛДСП ${model.T} мм</small><b>${String(P.ldsp.toFixed(2)).replace('.', ',')} м²</b></div><div><small>Листов 2800 × 2070</small><b>${P.sheets}</b></div>${model.back.on ? `<div><small>ХДФ</small><b>${String(P.hdf.toFixed(2)).replace('.', ',')} м²</b></div>` : ''}</div>
    <p class="sub">Листы — по площади при использовании 85 % (обрезки, пропил). Точно — после раскроя на этапе «детали в заказ».</p>
    ${P.warn.map(w => `<p class="warnp">${esc(w)}</p>`).join('')}
    <button class="btn main wide" data-act="next">Дальше: наполнение — скоро</button>`);
}
function openCorpus() {
  sheet('corpus', `<div class="sh-h"><h2>Корпус</h2><button class="btn ghost" data-act="close">Закрыть</button></div>
    <div class="grp"><div class="gl">Декор ЛДСП</div><div class="swatches">${swatches()}</div></div>
    <div class="grp"><div class="gl">Толщина плиты</div><div class="chips">${M.THICK.map(t => `<button class="chip ${model.T === t ? 'on' : ''}" data-t="${t}">${t} мм</button>`).join('')}</div></div>
    <div class="grp"><div class="gl">Цоколь</div><div class="chips">${M.PLINTHS.map(p => `<button class="chip ${model.plinth === p ? 'on' : ''}" data-pl="${p}">${p ? p + ' мм' : 'Без цоколя'}</button>`).join('')}</div></div>
    <div class="grp"><div class="gl">Задняя стенка</div><div class="chips"><button class="chip ${model.back.on ? 'on' : ''}" data-back="1">ХДФ 3 мм</button><button class="chip ${!model.back.on ? 'on' : ''}" data-back="0">Без задней стенки</button></div></div>
    <p class="sub">Бока до пола на всю высоту, крыша и дно — между боками, дно стоит на цоколе. При смене размера ячейки меняются пропорционально, размеры, заданные числом, держатся.</p>`);
}
const swatches = () => DECORS.map(d => `<button class="sw ${model.decor === d.id ? 'on' : ''}" data-decor="${d.id}" aria-label="${esc(d.name)}"><i style="${d.tex ? `background-image:url(assets/thumbs/${d.tex}.jpg)` : `background:${d.color}`}"></i><span>${esc(d.name)}</span></button>`).join('');
function sheet(k, html) { const s = $('sheet'); s.dataset.k = k; $('sheetBody').innerHTML = html; s.classList.add('on'); $('veil').classList.add('on'); }
function closeSheet() { $('sheet').classList.remove('on'); $('veil').classList.remove('on'); }

let tt = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 3200); }

// ---------- события ----------
const draw = new Drawing($('pane2d'), app);
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { if (e.target.id === 'veil') closeSheet(); return; }
  const d = b.dataset;
  if (b.id === 'bUndo') return undo();
  if (b.id === 'bRedo') return redo();
  if (b.id === 'bParts') return openParts();
  if (b.id === 'bCorpus') return openCorpus();
  if (b.id === 'bReset') { if (act({ m: M.defaults() }, null)) toast('Начали заново — вернуть: «Отменить»'); return; }
  if (d.v) { setView(d.v); return; }
  if (d.div && sel && sel.type === 'cell') { const dir = d.div[0], k = +d.div.slice(1); act(M.divide(model, sel.id, dir, k), null); return; }
  if (d.act === 'del' && sel && sel.type === 'line') { act(M.removeLine(model, sel.node, sel.i), null); return; }
  if (d.act === 'eqrow' && sel && sel.type === 'line') { act(M.equalize(model, sel.node), sel); return; }
  if (d.act === 'close') return closeSheet();
  if (d.act === 'next') return toast('Наполнение ячеек (полки, штанги, ящики, двери) — следующий этап, скоро');
  if (d.decor) { const m = { ...model, decor: d.decor }; act({ m }, sel); document.querySelectorAll('[data-decor]').forEach(x => x.classList.toggle('on', x.dataset.decor === d.decor)); return; }
  if (d.t) { if (act(M.setBox(model, { T: +d.t }))) openCorpus(); return; }
  if (d.pl) { if (act(M.setBox(model, { plinth: +d.pl }))) openCorpus(); return; }
  if (d.back) { act({ m: { ...model, back: { ...model.back, on: d.back === '1' } } }); openCorpus(); return; }
});
for (const k of ['W', 'H', 'D']) {
  const i = $('f' + k);
  const go = () => { const v = Math.round(+String(i.value).replace(/\s/g, '')); if (!Number.isFinite(v) || v === model[k]) { i.value = model[k]; return; } if (!act(M.setBox(model, { [k]: v }))) i.value = model[k]; };
  i.addEventListener('change', go); i.addEventListener('keydown', e => { if (e.key === 'Enter') { i.blur(); } });
  i.addEventListener('focus', () => setTimeout(() => i.select(), 0));
}
$('numEdit').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); commitEdit(true); } if (e.key === 'Escape') commitEdit(false); });
$('numEdit').addEventListener('blur', () => commitEdit(true));
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && sel && sel.type === 'line') { act(M.removeLine(model, sel.node, sel.i), null); }
  else if (e.key === 'Escape') { if ($('sheet').classList.contains('on')) closeSheet(); else app.select(null); }
});
function setView(v) {
  view = v; document.body.dataset.view = v;
  document.querySelectorAll('#seg button').forEach(b => { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-pressed', b.dataset.v === v); });
  requestAnimationFrame(() => { draw.render(); if (scene) scene.resize(); });
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (scene) scene.setBg(bg3d()); });
const bg3d = () => isDark() ? '#2b3036' : '#e8e5df';

// ---------- запуск ----------
window.__shkaf = { get model() { return model; }, M, app, get sel() { return sel; }, set sel(s) { sel = s; refresh(); }, undo, redo, refresh, lastMs: 0, parts: null,
  get scene() { return scene; }, draw, toastText: () => $('toast').classList.contains('on') ? $('toast').textContent : '', depth: () => ({ past: past.length, future: future.length }), push: m => push(m, null), key: KEY };
$('hint').textContent = HINT;
document.body.dataset.view = view;
$('decRow').innerHTML = swatches();
refresh();
// 3D грузим следом, чтобы чертёж был виден сразу (старт за секунду, даже если 3D на слабом телефоне думает дольше)
(async () => {
  try {
    const { ShkafScene } = await import('./scene3d.js');
    const low = matchMedia('(pointer: coarse)').matches || innerWidth < 900 || q.get('low') === '1';
    scene = new ShkafScene($('view3d'), { low: q.get('ao') === '1' ? false : low, bg: bg3d() });
    build3d(model);
    const mat = scene.material(model.decor); if (mat.userData.ready) mat.userData.ready.then(() => { window.__shkaf.texReady = true; });
    else window.__shkaf.texReady = true;
    window.__shkaf.ready3d = true;
  } catch (e) { console.error(e); $('view3d').innerHTML = '<p class="no3d">3D не запустилось на этом устройстве — чертёж и список деталей работают.</p>'; window.__shkaf.ready3d = 'err'; }
})();
