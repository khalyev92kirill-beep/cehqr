// Связка: данные → раскладка → цена → 3D / план / стена → шторки.
import { FILL_SETS, UPPER_MODES, upperOf, sanitizeProject, layoutKitchen, autoLayout, autoUppers, wallsOf, runOf, TYPE_NAMES, ROW_TYPES, SHAPES, WALL_NAMES, WIDTH, FILL_NAMES, nodeAt, parentOf } from './model.js';
import { buildList } from './list.js';
import { computePrice, rub } from './price.js';
import { makeSheetJpeg, ONE_P } from './list.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cssUrl = u => String(u || '').replace(/["'()\\\s<>]/g, c => encodeURIComponent(c));
const thumbOf = d => d.tex ? `assets/thumbs/${d.tex}.jpg` : (d.thumbUrl || d.img);
import { KitchenScene } from './scene.js';
import { renderPlan, renderWall } from './plan2d.js';
// изделия кроме кухни — в своих файлах (план: docs/zadaniya/2026-12-03-konstruktor-shkafy-plan.md)
import { INSERT_KINDS, KUPE, sanitizeKupe, layoutKupe, priceKupe, setDoors, setSections, autoDoors, alignToDoors, SAMPLES } from './items/kupe.js';
import { renderKupeWall, renderKupePlan } from './items/kupe2d.js';
import { kupeSheet } from './items/kupe-ui.js';
import { ITEMS } from './items/index.js';
import { setPanels, autoPanels } from './items/peregorodka.js';
import { GAR, autoWall as garAutoWall, garPreset } from './items/garderob.js';
import { autoSecs, rasPreset, antOf } from './items/raspashnoy.js';
import { fixGrid, autoCols, autoRows } from './items/stellazh.js';
import { OBRAZCY, coverOf, findObr, applyKitchenObr } from './obrazcy.js';

const q = new URLSearchParams(location.search);
const $ = id => document.getElementById(id);
const [k0, decorsJson, modelsCfg, firmLocal] = await Promise.all(['kitchen', 'decors', 'models', 'firm'].map(n => fetch(`./data/${n}.json`).then(r => r.json())));
// ---------- связь с фирмой (Work24link): ?f=КОД → konsCfg; адрес сервера — как у страницы заявки /z/ (../config.json → stagesUrl) ----------
const FIRM = ((/[?&]f=([A-Za-z0-9]{5,8})(?:&|$)/.exec(location.search) || [])[1] || '').toUpperCase();
let URLS = '', CFG = null, CFG_ERR = '', CFG_STATE = 'none';   // none | cache | loading | fresh | error
const api = qq => URLS + (URLS.indexOf('?') >= 0 ? '&' : '?') + qq + (FIRM ? '&firm=' + FIRM : '');
try { const c = await fetch('../config.json', { cache: 'no-cache' }).then(r => r.json()); URLS = (c && c.stagesUrl) || ''; } catch { }
// ответ konsCfg храним в браузере (своя запись на каждый код фирмы): показываем сразу, а свежий подгружаем параллельно.
// Сервер отвечает медленно (5–8 с) — 3D не ждёт его. Сохранённое старше суток не показываем.
// без ?f= — общий конструктор платформы: клиент выбирает город, заявка уходит до 3 фирмам города (konsCity / konsCfgCity / leadSendMulti)
const MULTI = !FIRM;
let CITY = null, CITIES = null;              // {n, k} выбранный город; список городов
const cityKey = () => CITY ? String(CITY.k) : '';
let FKEY = FIRM || '', CKEY = 'w24-kons-cfg-' + FKEY;

const HOUR = 3600e3, DAY = 24 * HOUR;
const lsGet = key => { try { return localStorage.getItem(key); } catch { return null; } };
const lsSet = (key, v) => { try { localStorage.setItem(key, v); } catch { } };
const lsDel = key => { try { localStorage.removeItem(key); } catch { } };
function readCfgCache() {
  try { const o = JSON.parse(lsGet(CKEY) || 'null'); return o && typeof o.t === 'number' && o.cfg && o.cfg.ok === true && o.f === FKEY ? o : null; } catch { return null; }
}
if (MULTI) {   // выбранный раньше город и сохранённый ответ по нему
  try { const c = JSON.parse(localStorage.getItem('w24-kons-city') || 'null'); if (c && typeof c.k === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(c.k) && typeof c.n === 'string') CITY = { k: c.k, n: c.n.slice(0, 60) }; } catch { }
  FKEY = CITY ? 'CITY-' + CITY.k : ''; CKEY = 'w24-kons-city-' + (CITY ? CITY.k : '');
}
let cfgCache = FKEY ? readCfgCache() : null;
if (cfgCache && Date.now() - cfgCache.t < DAY) { CFG = cfgCache.cfg; CFG_STATE = 'cache'; } else cfgCache = null;
const KUPE_KEYS = ['kupe_rels_verh', 'kupe_rels_niz', 'kupe_rolik', 'kupe_stopor', 'kupe_uplotnitel', 'plenka_bezop', 'pantograf', 'bryuchnica', 'obuvnica', 'peregorodka_podves', 'konfirmat', 'krepl_stena'];
const GROUP_FOR = { front: 'facade', body: 'corpus', top: 'top', apron: 'apron', insert: 'insert', profile: 'profile' };
const DEF_LOOK = { facade: { rough: 0.55, cc: 0.2 }, corpus: { rough: 0.6, cc: 0 }, top: { rough: 0.5, cc: 0.4 }, apron: { rough: 0.5, cc: 0.3 } };
// декоры: фирмы (из номенклатуры, с картинкой) или запасные свои; цен у запасных нет
function decorsFromCfg(list) {
  const out = [];
  for (const d of list || []) {
    const kind = GROUP_FOR[d.group]; if (!kind || (!d.img && !d.color)) continue;
    const okImg = !d.img || /^(https:\/\/|assets\/|\.\/assets\/)/.test(d.img);   // картинки — только https (или свои файлы)
    if (!okImg) continue;
    const imgId = typeof d.imgId === 'string' && /^[A-Za-z0-9_-]{5,80}$/.test(d.imgId) ? d.imgId : '';
    out.push({ id: d.group + ':' + d.id, name: String(d.name || '').slice(0, 60), brand: '', group: d.priceGroup || '', img: d.img || '', imgId, color: d.color || '', ...(insKind(d) ? { insert: insKind(d) } : {}),
      size: d.size || 0.8, sat: 1, for: [kind], ...DEF_LOOK[kind] });
  }
  return out;
}
let firmDecors = [], decorList = [], decors = {}, prices = null, SEND_ON = false, CONSENT_DRAFT = false, TOK = '';   // TOK — одноразовый токен страницы для рассылки (snap310)
// всё, что зависит от ответа фирмы, пересчитываем здесь (и при первом показе, и когда пришёл свежий ответ)
function deriveCfg() {
  firmDecors = CFG ? decorsFromCfg(CFG.decors) : [];
  decorList = [...firmDecors];
  // запасные свои декоры для видов, которых нет у фирмы (одна запись на декор — со всеми его видами)
  const need = ['facade', 'corpus', 'top', 'apron', 'insert', 'profile'].filter(kind => !decorList.some(d => d.for.includes(kind)));
  for (const d of decorsJson.list) { const kinds = d.for.filter(x => need.includes(x)); if (kinds.length) decorList.push({ ...d, for: kinds, fallback: true }); }
  if (MULTI) { prices = CFG && CFG.prices ? { from: pricesFromCity(CFG.prices, 'from'), to: pricesFromCity(CFG.prices, 'to') } : null;
    // пока текст согласия не утверждён (consent.draft) — отправку нескольким фирмам не даём
    CONSENT_DRAFT = !!(CFG && CFG.consent && CFG.consent.draft);
    SEND_ON = !!(URLS && CITY && CFG && CFG.firms > 0) && !CONSENT_DRAFT; }
  else { prices = CFG && CFG.showPrice !== false ? pricesFromCfg(CFG.prices) : null;
    SEND_ON = !!(URLS && CFG && CFG.on !== false); }
  // уже загруженные картинки не грузим заново: переносим их в новые записи с тем же id и той же картинкой
  const old = decors; decors = Object.fromEntries(decorList.map(d => { const o = old[d.id]; if (o && o._set && o.img === d.img && o.tex === d.tex) { d._set = o._set; d.thumbUrl = o.thumbUrl; } return [d.id, d]; }));
}
// общий конструктор: цена группы одинакова для всех декоров группы — «от» (дешёвая фирма) и «до» (дорогая)
function pricesFromCity(pr, which) {
  const num = o => (o && typeof o[which] === 'number' && o[which] >= 0) ? o[which] : undefined;
  const G = pr.groups || {}, grp = key => new Proxy({}, { get: () => num(G[key]) });
  const fx = key => num((pr.fix || {})[key]), W = pr.works || {};
  return { korpus_m2: grp('body'), fasad_m2: grp('front'), stoleshnica_mp: grp('top'), fartuk_mp: grp('apron'), vstavka_m2: grp('insert'), profil_mp: grp('profile'), kromka_mp: fx('kromka'), kromka2_mp: fx('kromka2'), stoleshnica_ostrov_k: 1.5,
    zadnyaya_m2: fx('zadnyaya'), cokol_mp: fx('cokol'),
    furnitura: Object.fromEntries(['petlya', 'napravlyayushchie', 'ruchka', 'podemnik', 'sushka', 'opora', 'polkoderzhatel', 'shtanga', 'korzina', 'tolkatel', ...KUPE_KEYS].map(x => [x, fx(x)])),
    sborka_procent: num(W.assembly), dostavka: num(W.delivery), razbros: { ot: 1, do: 1 } };
}
// цены: только из konsCfg (уже клиентские цены фирмы); нет — «Цены уточнит мастер», ничего не выдумываем
// вид вставки купе: от сервера (insert) или по началу id (zerkd/zerk/stek/lakob — так id ставит приложение)
const INS_ID = { zerkd: 'mirror_dark', zerk: 'mirror', stek: 'glass', lakob: 'lakobel' };
function insKind(d) { if (INSERT_KINDS.includes(d.insert)) return d.insert; if (d.group !== 'insert') return ''; const m = /^(zerkd|zerk|stek|lakob)/.exec(String(d.id || '')); return m ? INS_ID[m[1]] : ''; }
function pricesFromCfg(pr) {
  if (!pr) return null;
  const flat = {}; for (const [key, v] of Object.entries(pr)) if (key !== 'works' && v && typeof v.price === 'number') flat[key] = v.price;
  const g = key => (pr[key] && typeof pr[key].price === 'number') ? pr[key].price : undefined;
  return { korpus_m2: flat, fasad_m2: flat, stoleshnica_mp: flat, fartuk_mp: flat, vstavka_m2: flat, profil_mp: flat, kromka_mp: g('kromka'), kromka2_mp: g('kromka2'), stoleshnica_ostrov_k: 1.5, zadnyaya_m2: g('zadnyaya'), cokol_mp: g('cokol'),
    furnitura: Object.fromEntries(['petlya', 'napravlyayushchie', 'ruchka', 'podemnik', 'sushka', 'opora', 'polkoderzhatel', 'shtanga', 'korzina', 'tolkatel', ...KUPE_KEYS].map(x => [x, g(x)])),
    sborka_procent: pr.works ? pr.works.assembly : undefined, dostavka: pr.works ? pr.works.delivery : undefined };
}
deriveCfg();
// ---------- проект по ссылке: состояние лежит в адресе (#p=…) ----------
const b64u = u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function pack(obj) { const st = new Blob([JSON.stringify(obj)]).stream().pipeThrough(new CompressionStream('deflate-raw')); return b64u(new Uint8Array(await new Response(st).arrayBuffer())); }
async function unpack(s) { const st = new Blob([unb64u(s)]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return JSON.parse(await new Response(st).text()); }
let k = k0;
const hq = new URLSearchParams(location.hash.slice(1)), hp = hq.get('p'), hj = hq.get('pj');
// #p= — сжатый проект (ссылка «Поделиться»), #pj= — тот же проект просто в base64 (удобно приложению фирмы)
let LINK_ST = null;
if (hp || hj) { try { const st = hp ? await unpack(hp) : JSON.parse(new TextDecoder().decode(unb64u(hj))); LINK_ST = st;
  const c = sanitizeProject(st, k0);   // всё из ссылки — через проверку: только известные поля, числа в пределах
  if (c) k = { ...k0, ...c, sizes: k0.sizes, project: c.project || undefined }; }
  catch (e) { console.warn('ссылка на проект не прочиталась', e); } }
if (!k.project) { const d = new Date(), p2 = n => String(n).padStart(2, '0');
  k.project = { no: `К-${String(d.getFullYear()).slice(2)}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${Math.floor(100 + Math.random() * 900)}`, date: d.toISOString().slice(0, 10) }; }
function setFirm() { k.firm = MULTI ? { name: CITY ? 'Мебельные фирмы — ' + CITY.n : 'Мебельные фирмы вашего города' } : CFG && CFG.firm ? CFG.firm : (URLS ? {} : firmLocal); document.title = 'Конструктор кухни' + (k.firm && k.firm.name ? ' — ' + k.firm.name : ''); }
setFirm();
const projectState = () => ITEMS[k.kind]
  ? { v: 2, kind: k.kind, room: { ceiling: k.room.ceiling, walls: k.room.walls }, materials: k.materials, item: k.item, project: k.project }
  : { v: 1, shape: k.shape, room: k.room, options: k.options, materials: k.materials, modules: k.modules, project: k.project };
async function shareUrl() {
  const url = location.origin + location.pathname + (FIRM ? '?f=' + FIRM : '') + '#p=' + await pack(projectState()); history.replaceState(null, '', url); return url;
}
// выбранные цвета должны быть из списка фирмы; выбранный и ещё существующий — не трогаем (без «прыжков»)
function pickMaterials() {
  let changed = false;
  for (const [slot, kind] of [['facadeLow', 'facade'], ['facadeUp', 'facade'], ['corpus', 'corpus'], ['top', 'top'], ['apron', 'apron']]) {
    if (k.materials[slot] && decors[k.materials[slot]] && decors[k.materials[slot]].for.includes(kind)) continue;
    const list = decorList.filter(d => d.for.includes(kind)); if (!list.length) continue;
    const want = k0.materials[slot], pick = list.find(d => d.id === want || d.id.split(':')[1] === want || d.id.split(':')[1]?.split('-')[0] === want)
      || (['facadeUp', 'corpus'].includes(slot) ? list.find(d => /бел/i.test(d.name)) : null) || list[0];
    k.materials = { ...k.materials, [slot]: pick.id }; changed = true;
  }
  return changed;
}
pickMaterials();
if (q.get('shape')) k.shape = q.get('shape');
if (q.get('upper') && UPPER_MODES[q.get('upper')]) k.options = { ...k.options, upper: q.get('upper') };
if (q.get('ceiling')) k.room = { ...k.room, ceiling: Math.max(2400, Math.min(3200, +q.get('ceiling') || 2700)) };
// проба модели без правки файла: ?model_oven=assets/models/oven.glb
for (const key of Object.keys(modelsCfg)) if (q.get('model_' + key)) modelsCfg[key] = q.get('model_' + key);
// ---------- вид изделия (кухня / шкаф-купе); старые ссылки без kind — кухня ----------
k.kind = 'kitchen';
function kupeDecor() { const pick = (kind, re) => { const l = decorList.filter(d => d.for.includes(kind)); return ((l.find(d => re.test(d.id + ' ' + d.name)) || l[0]) || {}).id; };
  return { ldsp: pick('insert', /oak_white|дуб бел/i), mirror: pick('insert', /mirror_s|зеркало сер/i), glass: pick('insert', /glass|стекло/i), profile: pick('profile', /silver|серебр/i) }; }
function kSync() {   // секции изделия = «модули» для наполнения; комната — под изделие
  const I = ITEMS[k.kind], it = k.item; k.shape = I.shape(it); k.modules = I.modules(it); k.room = I.room(it, k.room);
}
// декоры дверей купе — из списка фирмы (пришёл ответ фирмы — заменяем запасные на её; совпадающие по имени — сохраняем)
function fixKupeDecors() {
  if (!k.item || !k.item.doors) return; const it = k.item, kd = kupeDecor();
  const fit = (old, kind, def) => { if (decors[old] && decors[old].for.includes(kind)) return old;
    const m = decorList.find(d => d.for.includes(kind) && (d.id.split(':')[1] === old || (d.id.split(':')[1] || '').split('-')[0] === old || d.id.split(':')[1] === (old.split(':')[1] || '').split('-')[0]));
    return m ? m.id : def; };
  it.doors.profile = fit(it.doors.profile, 'profile', kd.profile);
  for (const dr of it.doors.list) for (const p of dr.parts) p.fill = fit(p.fill, 'insert', /mirror|зерк/i.test(p.fill) ? kd.mirror : kd.ldsp);
}
function initKind(kind, srcItem) {
  if (!ITEMS[kind]) { k.kind = 'kitchen'; return; }
  k.kind = kind; k.item = ITEMS[kind].sanitize(srcItem, k.room, kupeDecor()); kSync();
}
const KIND_Q = q.get('kind');
let kindChosen = !!LINK_ST || KIND_Q === 'kitchen' || !!ITEMS[KIND_Q];
if (LINK_ST ? ITEMS[LINK_ST.kind] : ITEMS[KIND_Q]) initKind(LINK_ST ? LINK_ST.kind : KIND_Q, LINK_ST && LINK_ST.item);
if (!k.modules) autoLayout(k);
if (!LINK_ST && q.get('obr')) { const kd = ITEMS[KIND_Q] ? KIND_Q : 'kitchen', s = findObr(kd, q.get('obr'));
  if (s && kd === 'kitchen') { applyKitchenObr(k, s); autoLayout(k); } else if (s) initKind(kd, s.make(k.room, kupeDecor())); }
if (k.kind === 'kupe' && !LINK_ST && SAMPLES[q.get('sample')]) { k.item = sanitizeKupe(SAMPLES[q.get('sample')].make(k.room, kupeDecor()), k.room, kupeDecor()); kSync(); }   // ?sample=s2|s3|sn — образец купе
$('bShare').onclick = async () => {
  const url = await shareUrl();
  try { if (navigator.share && innerWidth < 900) { await navigator.share({ title: (ITEMS[k.kind] ? ITEMS[k.kind].name : 'Проект кухни') + ' № ' + k.project.no, url }); return; } } catch { return; }
  try { await navigator.clipboard.writeText(url); toast('Ссылка на проект скопирована'); } catch { prompt('Ссылка на проект:', url); }
};
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 2600); }
// пример наполнения для показа (?demo=1)
if (q.get('demo')) for (const m of k.modules) {
  if (m.type === 'door' && m.row === 'low' && !m.inner) m.inner = { split: 'h', pos: 330, a: { fill: 'drawer' }, b: { fill: 'basket' } };
  if (m.type === 'tall') m.inner = { split: 'h', pos: 1300, a: { split: 'h', pos: 450, a: { fill: 'basket' }, b: { split: 'h', pos: 420, a: { fill: null }, b: { fill: null } } }, b: { fill: 'rod' } };
  if (m.type === 'door_up' && m.w >= 600 && !m.inner) m.inner = { split: 'v', pos: Math.round(m.w / 2) - 16, a: { split: 'h', pos: 330, a: { fill: null }, b: { fill: null } }, b: { fill: null } };
}
k.upManual = {};

let lay, price, view = '3d', planRow = 'low', curWall = wallsOf(k)[0], selRef = null, sheetName = null;
const selIdx = () => selRef ? k.modules.indexOf(selRef) : -1;

// ---------- 3D ----------
const weak = q.get('q') === 'low' || (Math.min(screen.width, screen.height) < 500 && (navigator.hardwareConcurrency || 4) <= 4);
const num = n => q.has(n) ? +q.get(n) : undefined;
// запасной путь картинки декора: GET konsImg&id=… → {ok, mime, b64} → Blob → адрес для текстуры
async function imgFallback(dc) {
  if (!URLS || !dc.imgId) return null;
  try { const j = await fetch(api('action=konsImg&id=' + encodeURIComponent(dc.imgId)), { cache: 'force-cache' }).then(r => r.json());
    if (!j || !j.ok || typeof j.b64 !== 'string' || !/^image\/(png|jpe?g|webp|gif)$/i.test(j.mime || '')) return null;
    const bin = atob(j.b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return URL.createObjectURL(new Blob([u8], { type: j.mime }));
  } catch { return null; }
}
const ks = new KitchenScene($('view'), { imgFallback, lowQuality: weak, noAdapt: q.has('snap'), exposure: num('exp'), env: num('env'), sun: num('sun'), spot: num('spot'), under: num('under'), ao: num('ao') });
await ks.init(decors, modelsCfg);
ks.onPick = idx => { if (ITEMS[k.kind]) { if (idx >= 0 && ITEMS[k.kind].sectionSheet) { secSel = idx; openSheet('section'); } return; } select(idx >= 0 ? k.modules[idx] : null, true); };
ks.onKupePick = s => { kupeSel = { door: s.door, part: s.part || 0 }; openSheet('door'); };
// ---------- наполнение ----------
let zoneSel = null, fillOn = false;
ks.onZonePick = z => { zoneSel = z ? { modIdx: z.modIdx, path: z.path } : null; ks.setZoneSel(zoneSel); if (z) openSheet('zone'); else if (sheetName === 'zone') closeSheet(); };
function setFill(v) {
  fillOn = v; $('bFill').classList.toggle('on', v); $('fillHint').hidden = !v; ks.setFillMode(v);
  if (v) { setOpen(false, true); select(null); } else { zoneSel = null; if (sheetName === 'zone') closeSheet(); }
}
function zoneCtx() {
  if (!zoneSel) return null; const m = k.modules[zoneSel.modIdx]; const L = lay.modules.find(x => x.src === m);
  const z = L && L.zones.find(q => q.path === zoneSel.path); return z ? { m, L, z } : null;
}
function editZone(fn, nextPath) {
  const c = zoneCtx(); if (!c) return;
  if (!c.m.inner) c.m.inner = structuredClone(c.L.innerDefault);
  fn(c.m.inner, nodeAt(c.m.inner, c.z.path), parentOf(c.m.inner, c.z.path), c.z);
  if (nextPath !== undefined) zoneSel = { modIdx: zoneSel.modIdx, path: nextPath };
  refresh(); ks.setZoneSel(zoneSel); openSheet('zone', true);
}
function clearNode(n) { for (const key of Object.keys(n)) delete n[key]; n.fill = null; }

let building = null, again = false;
async function rebuild3d() {
  if (building) { again = true; return building; }
  building = (async () => { do { again = false; await ks.build(k, lay); } while (again); building = null; })();
  return building;
}
function refresh({ rebuild = true } = {}) {
  const I = ITEMS[k.kind], calc = P => I ? I.price(k, lay, P, decors) : computePrice(k, lay, P, decors);
  lay = I ? I.layout(k) : layoutKitchen(k);
  document.querySelector('.title b').textContent = I ? I.title : 'Ваша кухня';
  $('bFill').style.display = k.kind === 'peregorodka' || k.kind === 'stellazh' ? 'none' : '';   // у перегородки и стеллажа нет наполнения
  if (MULTI && prices) { const pf = calc(prices.from), pt = calc(prices.to);
    price = { ...pt, multi: true, from: pf, ot: pf.total, do: pt.total, missing: pt.missing }; }
  else price = prices && !MULTI ? calc(prices) : null;
  const W = k.room.walls, ws = wallsOf(k);
  $('sub').textContent = I ? I.sub(k.item) : `${SHAPES[k.shape]} · ${ws.filter(w => w !== 'I').map(w => W[w]).join(' × ')} мм`;
  saveLast();
  const loadingPrice = !price && CFG_STATE === 'loading';
  const nn = n => n.toLocaleString('ru-RU').replace(/[\u00a0,]/g, ' ');
  if (MULTI) {
    $('priceRange').textContent = !CITY ? (CITIES && !CITIES.length ? 'Пока нет фирм в вашем городе' : 'Выберите город') : price ? `от ${nn(price.ot)} до ${rub(price.do)}` : loadingPrice ? 'Загружаем цены фирм…' : 'Цену назовут фирмы';
    $('priceLbl').textContent = CITY ? `${CITY.n} · вилка цен фирм` + (CFG && CFG.firms ? ` (${CFG.firms})` : '') + ' · сменить город' : 'Город';
  } else {
    $('priceRange').textContent = price ? `от ${nn(price.ot)} до ${rub(price.do)}` : loadingPrice ? 'Загружаем цены фирмы…' : 'Цены уточнит мастер';
    $('priceLbl').textContent = price ? 'Примерная цена · ориентир' : (CFG_ERR === 'link' ? 'Ссылка фирмы не работает' : 'Цена');
  }
  $('bSend').textContent = MULTI ? 'Отправить фирмам (до 3)' : 'Отправить мастеру';
  $('priceMore').hidden = !price;
  $('bSend').hidden = !SEND_ON && !(MULTI && CONSENT_DRAFT && CITY);
  $('bSend').disabled = !SEND_ON;
  if (MULTI && CONSENT_DRAFT && CITY) $('bSend').textContent = 'Скоро: отправка нескольким фирмам';
  if (!ws.includes(curWall)) curWall = ws[0];
  render2d();
  if (rebuild) rebuild3d().then(() => ks.setSelected(selIdx()));
  else ks.setSelected(selIdx());
  if (sheetName && sheetName !== 'module') openSheet(sheetName, true);
}

// ---------- плоские виды ----------
let wallMode = 'doors', kupeSel = { door: 0, part: 0 }, secSel = 0;
function render2d() {
  const I = ITEMS[k.kind];
  if (I) {
    if (view === 'plan') I.plan2d($('svg2d'), k, lay);
    if (view === 'wall') {
      const views = I.views(k.item); if (!views.includes(wallMode)) wallMode = views[0];
      I.wall2d($('svg2d'), k, lay, decors, { view: wallMode, sel: wallMode === 'doors' ? (sheetName === 'door' ? kupeSel : null) : zoneSel,
        onDoor: s => { kupeSel = s; openSheet('door'); render2d(); }, onZone: z => ks.onZonePick(z) });
      $('wallTabs').innerHTML = views.map(v => `<button data-km="${v}" class="${wallMode === v ? 'on' : ''}">${esc(I.viewName(v, k.item))}</button>`).join('');
      $('wallFill').innerHTML = I.fillText(k, lay, wallMode);
      $('bAutoWall').hidden = !I.auto;
    }
    return;
  }
  $('bAutoWall').hidden = false;
  const opts = { selected: selIdx(), onPick: idx => select(k.modules[idx], true) };
  if (view === 'plan') renderPlan($('svg2d'), k, lay, { ...opts, row: planRow });
  if (view === 'wall') {
    renderWall($('svg2d'), k, lay, curWall, opts);
    $('wallTabs').innerHTML = wallsOf(k).map(w => `<button data-w="${w}" class="${w === curWall ? 'on' : ''}">${WALL_NAMES[w]} · ${esc(runOf(k, w).len)}</button>`).join('');
    const parts = ['low', 'up'].map(r => lay.fill[curWall + r]).filter(Boolean);
    $('wallFill').innerHTML = parts.map((f, i) => `${i ? 'верх' : 'низ'} <b class="${f.diff ? 'bad' : ''}">${esc(f.used)}</b> из ${esc(f.cap)}`).join(' · ');
  }
}
function setView(v) {
  view = v;
  document.querySelectorAll('#viewSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $('flat').hidden = v === '3d'; $('ctx3d').hidden = v !== '3d'; $('ctxPlan').hidden = v !== 'plan'; $('ctxWall').hidden = v !== 'wall';
  ks.paused = v !== '3d';
  render2d(); insets();
}
$('viewSeg').onclick = e => { const b = e.target.closest('button'); if (b) setView(b.dataset.v); };
$('ctxPlan').onclick = e => { const b = e.target.closest('button'); if (!b) return; planRow = b.dataset.row;
  $('ctxPlan').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); render2d(); };
$('wallTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.km) { wallMode = b.dataset.km; render2d(); return; } curWall = b.dataset.w; render2d(); };
$('bAutoWall').onclick = () => { const I = ITEMS[k.kind]; if (I) { if (I.auto) { I.auto(k.item, wallMode); kSync(); refresh(); } return; } autoWall(curWall); };
// свайп между стенами
let sx0 = null;
$('flat').addEventListener('pointerdown', e => { sx0 = e.clientX; });
$('flat').addEventListener('pointerup', e => {
  if (view !== 'wall' || sx0 === null) return; const dx = e.clientX - sx0; sx0 = null; if (Math.abs(dx) < 60) return;
  const ws = wallsOf(k), i = ws.indexOf(curWall); curWall = ws[(i + (dx < 0 ? 1 : -1) + ws.length) % ws.length]; render2d();
});
$('flat').addEventListener('click', e => { if (e.target.closest('.mod')) return; });

function autoWall(wall) {
  const others = k.modules.filter(m => m.wall !== wall);
  const tmp = { ...k, modules: [] }; autoLayout(tmp);
  const fresh = tmp.modules.filter(m => m.wall === wall);
  k.modules = [...others, ...fresh]; k.upManual[wall] = false; selRef = null; closeSheet(); refresh();
}

// ---------- 3D-кнопки ----------
let open = false, dims = false;
const setOpen = (v, jump) => { open = v; $('bOpen').classList.toggle('on', v); $('bOpen').querySelector('span').textContent = v ? 'Закрыть' : 'Открыть'; jump ? ks.jump(v) : ks.setOpen(v); };
const setDims = v => { dims = v; $('bDims').classList.toggle('on', v); ks.setDims(v); };
$('bFill').onclick = () => setFill(!fillOn);
$('bOpen').onclick = () => { if (fillOn) setFill(false); setOpen(!open); };
$('bDims').onclick = () => setDims(!dims);
$('bEntry').onclick = () => ks.setView('entry');
$('bPrice').onclick = () => { if (MULTI && (!CITY || !price)) openSheet('city'); else if (price) openSheet('price'); };
$('bSend').onclick = () => openSheet('send');
$('steps').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s === 'list') openList(); else openSheet(b.dataset.s); };
async function openList() {
  const el = $('list'); el.hidden = false; document.body.classList.add('listing');
  el.innerHTML = '<div class="lwait">Готовим лист для клиента…</div>';
  await new Promise(r => setTimeout(r, 30));
  await buildList(el, { k, lay, price, decors, ks });
  window.__listReady = true;
}

// ---------- выбор модуля и его шторка ----------
function select(m, show) {
  selRef = m; ks.setSelected(selIdx()); render2d();
  if (m && show) openSheet('module'); else if (!m && sheetName === 'module') closeSheet();
}
function changed(m) {
  // нижний ряд поменяли — верх этой стены подстраиваем сам, если клиент верх не трогал
  if (m.row === 'up') k.upManual[m.wall] = true;
  else if (!k.upManual[m.wall]) autoUppers(k, m.wall);
  refresh(); openSheet('module', true);
}

// ---------- шторки ----------
const SHAPE_ICONS = {
  straight: '<rect x="10" y="10" width="70" height="12" fill="#bdb9b2" stroke="#666"/>',
  L: '<path d="M10 10h70v12H22v28H10z" fill="#bdb9b2" stroke="#666"/>',
  U: '<path d="M10 10h70v40H68V22H22v28H10z" fill="#bdb9b2" stroke="#666"/>',
  island: '<rect x="10" y="10" width="70" height="12" fill="#bdb9b2" stroke="#666"/><rect x="25" y="36" width="40" height="10" fill="#e4e1dc" stroke="#666"/>'
};
function closeSheet() { sheetName = null; $('sheet').classList.remove('on'); document.querySelectorAll('#steps button').forEach(b => b.classList.remove('on')); insets(); }
function openSheet(name, keep) {
  sheetName = name; const B = $('sheetBody'); let h = '';
  document.querySelectorAll('#steps button').forEach(b => b.classList.toggle('on', b.dataset.s === name));
  if (ITEMS[k.kind] && ITEMS[k.kind].sheets.includes(name)) h = ITEMS[k.kind].sheet(name, { k, lay, decorList, decors, esc, sel: name === 'door' ? kupeSel : secSel });
  else if (name === 'city') {
    h = `<h3>Ваш город</h3><div class="note">Заявку получат до 3 мебельных фирм вашего города, каждая пришлёт своё предложение.</div>` +
      (CITIES === null ? '<div class="note">Загружаем список городов…</div>' : !CITIES.length ? '<div class="note">Пока нет фирм в вашем городе. Конструктором можно пользоваться — отправка заявок появится, когда фирмы подключатся.</div>'
        : '<div class="chips" style="margin-top:10px">' + CITIES.map((c, i) => `<button class="chip ${CITY && CITY.k === c.k ? 'on' : ''}" data-city="${i}">${esc(c.n)}</button>`).join('') + '</div>');
  } else if (name === 'price' && price && price.multi) {
    const F = Object.fromEntries(price.from.lines.map(l => [l.name, l]));
    h = `<h3>Из чего складывается цена</h3><div class="note">Вилка по ценам фирм города ${esc(CITY ? CITY.n : '')}: от самой доступной до самой дорогой. Каждая фирма пришлёт своё предложение; точная цена — после замера.</div><table>` +
      price.lines.map(l => `<tr><td>${esc(l.name)}</td><td class="n">${l.unit ? esc(l.qty.toLocaleString('ru-RU') + ' ' + l.unit) : ''}</td><td class="s">${F[l.name] && F[l.name].sum !== l.sum ? rub(F[l.name].sum) + ' – ' : ''}${rub(l.sum)}</td></tr>`).join('') +
      `<tr class="tot"><td>Итого</td><td></td><td class="s">${rub(price.ot)} – ${rub(price.do)}</td></tr></table><div class="note">Не входит: ${esc(price.neVhodit)}.</div>` + (price.missing.length ? `<div class="note">Цену назовут фирмы: ${esc(price.missing.join(', '))}.</div>` : '');
  } else if (name === 'price') {
    if (!price) return closeSheet();
    h = `<h3>Из чего складывается цена</h3><div class="note">По ценам фирмы. Это ориентир — точная цена после замера.</div><table>` +
      price.lines.map(l => `<tr><td>${esc(l.name)}</td><td class="n">${l.unit ? l.qty.toLocaleString('ru-RU') + ' ' + l.unit + ' × ' + rub(l.price) : ''}</td><td class="s">${rub(l.sum)}</td></tr>`).join('') +
      `<tr class="tot"><td>Итого по расчёту</td><td></td><td class="s">${rub(price.total)}</td></tr></table><div class="note">Не входит: ${esc(price.neVhodit)}.</div>` + (price.missing.length ? `<div class="note">Цену уточнит мастер: ${esc(price.missing.join(', '))}.</div>` : '');
  } else if (name === 'send') {
    const f = k.firm || {};
    h = (MULTI ? `<h3>Отправить фирмам</h3><div class="note">Проект ${ITEMS[k.kind] ? "(" + ITEMS[k.kind].name.toLowerCase() + ")" : "кухни"} и лист с видами получат до 3 мебельных фирм города ${esc(CITY ? CITY.n : '')}. Каждая пришлёт своё предложение.</div>`
      : `<h3>Отправить мастеру</h3><div class="note">${esc(f.name || 'Фирма')} получит проект ${ITEMS[k.kind] ? '(' + esc(ITEMS[k.kind].name.toLowerCase()) + ')' : 'кухни'}, лист с видами${price ? ' и примерную цену' : ''} и свяжется с вами.</div>`) + `
      <form id="sendForm" autocomplete="on">
      <div class="sec">Как к вам обращаться</div><label class="field"><input id="sNm" name="name" maxlength="60" placeholder="Имя" style="text-align:left;width:100%"></label>
      <div class="sec">Телефон</div><label class="field"><input id="sTel" name="tel" type="tel" inputmode="tel" maxlength="20" placeholder="+7 …" style="text-align:left;width:100%"></label>
      <input id="sSite" name="site" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">
      <label class="toggle" style="align-items:flex-start;gap:10px;justify-content:flex-start"><input type="checkbox" id="sCons" style="flex:none;margin-top:2px"><span>Согласен на обработку данных — <a href="#" id="sConsLink">прочитать</a></span></label>
      <div class="note" id="sConsText" hidden></div>
      <div class="note" id="sErr" style="color:var(--warn)" hidden></div>
      <div class="row2"><button class="btn main" id="sGo" type="submit">Отправить</button></div></form>`;
  } else if (name === 'sent') {
    h = `<h3>Заявка отправлена</h3><div class="note" style="font-size:14px">${MULTI ? `Заявка отправлена в ${esc(SENT_N)} ${SENT_N === 1 ? 'фирму' : SENT_N < 5 ? 'фирмы' : 'фирм'}, они свяжутся с вами. Проект № ${esc(k.project.no)}.` : `Мастер получил проект № ${esc(k.project.no)} и скоро свяжется с вами.`}</div><div class="row2"><button class="btn main" data-act="closeSent">Хорошо</button></div>`;
  } else if (name === 'shape') {
    h = `<h3>Форма кухни</h3><div class="note">Модули разложатся сами — потом поправите.</div><div class="shapes">` +
      Object.entries(SHAPES).map(([s, n]) => `<button data-shape="${s}" class="${k.shape === s ? 'on' : ''}"><svg viewBox="0 0 90 56">${SHAPE_ICONS[s]}</svg>${n}</button>`).join('') + '</div><div class="sec">Образцы и другие изделия</div><div class="chips"><button class="chip" data-act="pickKind">Сменить изделие</button></div>';
  } else if (name === 'walls') {
    const W = k.room.walls, ws = wallsOf(k);
    const f = (key, label, val) => `<div class="sec">${label}</div><label class="field"><span>Длина, мм</span><input inputmode="numeric" data-k="${key}" value="${esc(val)}"></label>`;
    h = `<h3>Размеры</h3><div class="note">В миллиметрах, как в рулетке.</div>` +
      ws.filter(w => w !== 'I').map(w => f(w, WALL_NAMES[w], W[w])).join('') +
      (ws.includes('I') ? f('I', 'Остров', k.room.island.len) : '') +
      `<div class="sec">Высота потолка</div><label class="field"><span>мм, 2400–3200</span><input inputmode="numeric" data-k="ceiling" value="${esc(k.room.ceiling)}"></label>` +
      `<div class="sec">Верхние шкафы по высоте</div><div class="chips">` + Object.entries(UPPER_MODES).map(([key, n]) => `<button class="chip ${k.options.upper === key ? 'on' : ''}" data-upper="${key}">${n}</button>`).join('') + '</div>' +
      (k.options.upper === 'ceil' ? `<label class="field"><span>Карниз над шкафами, мм (0–50)</span><input inputmode="numeric" data-cornice="1" value="${esc(k.options.cornice || 0)}"></label>` : '') +
      (() => { const U = upperOf(k); return `<div class="note">Верхний ряд ${esc(U.H)} мм${U.ant ? ` — шкаф ${esc(U.main)} + антресоль ${esc(U.ant)}` : ''}; пеналы — до той же высоты.</div>`; })() +
      `<div class="sec">Состав</div><label class="toggle">Верхние шкафы<input type="checkbox" data-o="uppers" ${k.options.uppers ? 'checked' : ''}></label>` +
      `<label class="toggle">Пенал${k.shape === 'U' || k.shape === 'L' ? ' (на стене 2)' : ''}<input type="checkbox" data-o="tall" ${k.options.tall ? 'checked' : ''}></label>` +
      `<div class="row2"><button class="btn main" data-act="applyWalls">Разложить модули</button></div>`;
  } else if (name === 'modules') {
    h = `<h3>Модули</h3><div class="note">Нажмите модуль в 3D, на плане или на стене, чтобы поменять тип и ширину.</div>` +
      wallsOf(k).map(w => {
        const rows = ['low', 'up'].map(r => [r, lay.fill[w + r]]).filter(x => x[1]);
        return `<div class="wallrow"><b>${WALL_NAMES[w]} · ${esc(runOf(k, w).len)}</b>` + rows.map(([r, f]) =>
          `<div class="f ${f.diff ? 'bad' : ''}">${r === 'up' ? 'Верх' : 'Низ'}: заполнено ${esc(f.used)} из ${esc(f.cap)}${f.diff > 0 ? ` — лишние ${esc(f.diff)} мм` : f.diff < 0 ? ` — свободно ${esc(-f.diff)} мм` : ''}</div>`).join('') +
          `<div class="acts"><button data-add="${w}:low">+ нижний</button>${runOf(k, w).up && k.options.uppers ? `<button data-add="${w}:up">+ верхний</button>` : ''}<button data-auto="${w}">Авто-раскладка</button></div></div>`;
      }).join('');
  } else if (name === 'colors') {
    const M = k.materials;
    const sw = (slot, kind) => `<div class="sw">` + decorList.filter(d => d.for.includes(kind)).map(d =>
      `<button data-slot="${slot}" data-id="${esc(d.id)}" class="${M[slot] === d.id ? 'on' : ''}"><span class="chipimg" style="${thumbOf(d) ? `background-image:url(${cssUrl(thumbOf(d))});filter:saturate(${+d.sat || 1}) brightness(${+d.bright || 1})` : `background:${/^#[0-9a-f]{3,8}$/i.test(d.color) ? d.color : '#ccc'}`}"></span>${esc(d.name)}<small>${esc(d.brand)}</small></button>`).join('') + '</div>';
    h = `<h3>Цвета и материалы</h3><div class="note">${firmDecors.length ? 'Материалы фирмы ' + esc(k.firm.name || '') : 'Примерные материалы — точные подберёт мастер'}.</div>` +
      `<div class="sec">Фасады низа</div>${sw('facadeLow', 'facade')}<div class="sec">Фасады верха</div>${sw('facadeUp', 'facade')}` +
      `<div class="sec">Корпус</div>${sw('corpus', 'corpus')}<div class="sec">Столешница</div>${sw('top', 'top')}<div class="sec">Фартук</div>${sw('apron', 'apron')}` +
      `<div class="sec">Цоколь</div><div class="chips">` + [['facade', 'В цвет фасада'], ['graphite', 'Графит'], ['alu', 'Алюминий']].map(([v, n]) => `<button class="chip ${(k.options.plinth || 'facade') === v ? 'on' : ''}" data-plinth="${v}">${n}</button>`).join('') + '</div>';
  } else if (name === 'zone') {
    const c = zoneCtx(); if (!c) return closeSheet();
    const { m, z } = c, par = parentOf(c.m.inner || c.L.innerDefault, z.path);
    const deep = z.path.length >= 8;
    const can = { shelf: z.h >= 220 && !deep, part: z.w >= 280 && !deep, drawer: z.h >= 140 && m.row !== 'up', rod: z.h >= 350, dryer: z.w >= 250, basket: z.h >= 140, panto: z.h >= 450, trousers: z.h >= 300, shoes: z.h >= 150 };
    const FS = FILL_SETS[ITEMS[k.kind] ? 'kupe' : 'kitchen'];
    h = `<h3>Зона ${esc(Math.round(z.w))} × ${esc(Math.round(z.h))} мм</h3><div class="note">${ITEMS[k.kind] ? 'Секция ' + esc(zoneSel.modIdx + 1) + ' · ' + esc(m.w) + ' мм' : esc(TYPE_NAMES[m.type]) + ' ' + esc(m.w) + ' · ' + WALL_NAMES[m.wall].toLowerCase()} · нажмите, что поставить</div>
      <div class="chips" style="margin-top:10px">${Object.entries(FILL_NAMES).filter(([key]) => FS.includes(key)).map(([key, n]) => `<button class="chip ${z.fill === key ? 'on' : ''}" data-fill="${key}" ${can[key] ? '' : 'disabled style="opacity:.4"'}>${n}</button>`).join('')}</div>` +
      (par && !par.fixed ? `<div class="stepper"><span class="lbl">${par.split === 'h' ? 'Полка' : 'Перегородка'}</span><button data-move="-1">${par.split === 'h' ? '▼' : '◀'}</button><div class="val">${esc(Math.round(par.pos))} мм</div><button data-move="1">${par.split === 'h' ? '▲' : '▶'}</button></div>` : '') +
      `<div class="row2">${par && !par.fixed ? `<button class="btn" data-act="unsplit">Убрать ${par.split === 'h' ? 'полку' : 'перегородку'}</button>` : ''}<button class="btn main" data-act="zdone">Готово</button></div>
      <div class="note">Каждая полка, ящик, штанга, сушка и корзина сразу попадают в цену.</div>`;
  } else if (name === 'module') {
    const m = selRef; if (!m) return closeSheet();
    const L = lay.modules.find(x => x.src === m), rowKey = m.wall === 'I' ? 'island' : m.row === 'up' ? 'up' : 'low';
    const oneDoor = L && L.facades.filter(f => f.kind === 'door').length === 1 && !['corner', 'corner_up'].includes(m.type);
    h = `<h3>${esc(TYPE_NAMES[m.type])} · ${m.row === 'up' ? 'верхний ряд' : 'нижний ряд'} · ${WALL_NAMES[m.wall].toLowerCase()}</h3>
      <div class="chips" style="margin-top:10px">${ROW_TYPES[rowKey].map(t => `<button class="chip ${t === m.type ? 'on' : ''}" data-type="${t}">${TYPE_NAMES[t]}</button>`).join('')}</div>
      <div class="stepper"><span class="lbl">Ширина</span><button data-w="-1">−</button><div class="val">${esc(m.w)} мм</div><button data-w="1">+</button></div>
      ${oneDoor ? `<div class="stepper"><span class="lbl">Петли</span><button class="chip ${(m.hinge || L.facades[0].hinge) === 'L' ? 'on' : ''}" data-hinge="L" style="width:auto;flex:1">слева</button><button class="chip ${(m.hinge || L.facades[0].hinge) === 'R' ? 'on' : ''}" data-hinge="R" style="width:auto;flex:1">справа</button></div>` : ''}
      <div class="row2"><button class="btn" data-act="del">Удалить</button><button class="btn main" data-act="done">Готово</button></div>`;
  }
  h = h.split('<button class="chip" data-act="pickKind">Сменить изделие</button>').join('<button class="chip" data-act="pickObr">Образцы</button><button class="chip" data-act="pickKind">Сменить изделие</button>');
  B.innerHTML = h; $('sheet').classList.add('on'); B.parentElement.scrollTop = keep ? B.parentElement.scrollTop : 0; insets();
}
$('sheetBody').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.act === 'pickObr') { closeSheet(); showObr(k.kind); return; }
  if (d.act === 'pickKind') { closeSheet(); showPlates(); return; }
  if (ITEMS[k.kind] && itemClick(d)) return;
  if (d.plinth) { k.options = { ...k.options, plinth: d.plinth }; refresh(); return; }
  if (d.upper) { k.options.upper = d.upper; const ce = $('sheetBody').querySelector('input[data-k=ceiling]');
    if (ce) k.room.ceiling = Math.max(2400, Math.min(3200, Math.round(+ce.value || k.room.ceiling))); refresh(); openSheet('walls', true); return; }
  if (d.city !== undefined && CITIES && CITIES[+d.city]) { setCity(CITIES[+d.city]); closeSheet(); return; }
  if (d.fill) {
    const key = d.fill;
    if (key === 'shelf') editZone((r, n, p, z) => { const old = n.fill; clearNode(n); Object.assign(n, { fill: undefined, split: 'h', pos: Math.round(z.h / 2), a: { fill: ['drawer', 'basket'].includes(old) ? old : null }, b: { fill: ['rod', 'dryer'].includes(old) ? old : null } }); delete n.fill; }, zoneSel.path + 'b');
    else if (key === 'part') editZone((r, n, p, z) => { const old = n.fill; clearNode(n); Object.assign(n, { split: 'v', pos: Math.round(z.w / 2), a: { fill: old }, b: { fill: null } }); delete n.fill; }, zoneSel.path + 'b');
    else editZone((r, n) => { n.fill = n.fill === key ? null : key; });
    return;
  }
  if (d.move) { editZone((r, n, p) => { if (!p.fixed) p.pos = Math.round(p.pos + 32 * d.move); }); return; }
  if (d.act === 'unsplit') { editZone((r, n, p) => { if (!p.fixed) clearNode(p); }, zoneSel.path.slice(0, -1)); return; }
  if (d.act === 'zdone') { zoneSel = null; ks.setZoneSel(null); closeSheet(); return; }
  if (d.shape) { k.shape = d.shape; autoLayout(k); k.upManual = {}; selRef = null; curWall = wallsOf(k)[0]; ks.viewSet = false; refresh(); }
  else if (d.slot) { k.materials[d.slot] = d.id; if (d.slot === 'top' && decors[d.id].for.includes('apron')) k.materials.apron = d.id; refresh(); }
  else if (d.add) { const [w, row] = d.add.split(':'); const m = { wall: w, row, type: row === 'up' ? 'door_up' : 'door', w: 400 };
    const idx = k.modules.findLastIndex(x => x.wall === w && x.row === row); k.modules.splice(idx + 1, 0, m); if (row === 'up') k.upManual[w] = true; selRef = m; refresh(); openSheet('module'); }
  else if (d.auto) autoWall(d.auto);
  else if (d.type && selRef) { selRef.type = d.type; delete selRef.inner; if (d.type === 'corner') { selRef.w = Math.max(selRef.w, 900); selRef.blind ||= 'L'; }
    if (d.type === 'corner_up') { selRef.w = Math.max(selRef.w, 600); selRef.blind ||= 'L'; } changed(selRef); }
  else if (d.w && selRef) { selRef.w = Math.min(WIDTH.max, Math.max(WIDTH.min, Math.round((selRef.w + d.w * WIDTH.step) / WIDTH.step) * WIDTH.step)); changed(selRef); }
  else if (d.hinge && selRef) { selRef.hinge = d.hinge; changed(selRef); }
  else if (d.act === 'del' && selRef) { const m = selRef; k.modules.splice(k.modules.indexOf(m), 1); selRef = null; closeSheet(); if (m.row === 'up') k.upManual[m.wall] = true; else if (!k.upManual[m.wall]) autoUppers(k, m.wall); refresh(); }
  else if (d.act === 'done') { select(null); closeSheet(); }
  else if (d.act === 'closeSent') closeSheet();
  else if (d.act === 'applyWalls') {
    $('sheetBody').querySelectorAll('input[data-k]').forEach(i => { const v = Math.max(600, Math.min(9000, Math.round(+i.value || 0)));
      if (i.dataset.k === 'ceiling') k.room.ceiling = Math.max(2400, Math.min(3200, v)); else if (i.dataset.k === 'I') k.room.island.len = Math.min(v, 3600); else k.room.walls[i.dataset.k] = v; });
    $('sheetBody').querySelectorAll('input[data-o]').forEach(i => { k.options[i.dataset.o] = i.checked; });
    const ci = $('sheetBody').querySelector('input[data-cornice]'); if (ci) k.options.cornice = Math.max(0, Math.min(50, Math.round(+ci.value || 0)));
    autoLayout(k); k.upManual = {}; selRef = null; ks.viewSet = false; closeSheet(); refresh();
  }
};
// закрыть шторку тапом по свободному месту
$('view').addEventListener('pointerdown', () => { if (sheetName && !['module', 'zone'].includes(sheetName) && innerWidth < 900) closeSheet(); });

// отступы под панели — чтобы «вид от входа» помещался между ними
function insets() { requestAnimationFrame(applyInsets); }
function applyInsets() {
  {
    const t = $('top').getBoundingClientRect().bottom + 6;
    const sheetOn = $('sheet').classList.contains('on') && innerWidth < 900;
    const b = innerHeight - (sheetOn ? innerHeight - $('sheet').offsetHeight : $('bottom').getBoundingClientRect().top) + 6;
    const bb = Math.min(b, innerHeight * 0.6), deskSheet = $('sheet').classList.contains('on') && innerWidth >= 900;
    $('flat').style.padding = `${t}px ${deskSheet ? 430 : 12}px ${bb}px 12px`;
    const rr = deskSheet ? 430 : 0;
    const ch = Math.abs(t - ks.insets.top) + Math.abs(bb - ks.insets.bottom) + Math.abs(rr - (ks.insets.right || 0)) > 20;
    ks.setInsets(t, bb, rr);
    if (ch && view === '3d' && ks.kitchen && window.__ready) ks.setView('entry'); // кухня остаётся видна над шторкой
  }
}
addEventListener('resize', insets);

// ---------- старт ----------
refresh({ rebuild: false });
insets(); await new Promise(r => requestAnimationFrame(r)); window.__tPaint = Math.round(performance.now()); // цена и панели уже на экране, 3D ещё строится
await rebuild3d();
setDims(q.get('dims') === '1');
if (q.get('open') === '1') setOpen(true, true);
if (q.get('sel')) select(k.modules[+q.get('sel')], false);
if (q.get('view')) { if (q.get('wall')) curWall = q.get('wall'); if (q.get('row')) planRow = q.get('row'); setView(q.get('view')); }
if (q.get('fill') === '1') { setFill(true); if (q.get('zone')) { const [mi, p] = q.get('zone').split(':'); ks.onZonePick({ modIdx: +mi, path: p || '' }); } }
if (q.get('sheet') === 'list') { applyInsets(); ks.setView('entry', true); await openList(); }
else if (q.get('sheet')) { if (MULTI) setTimeout(() => window.__cfgDone.then(() => { refresh({ rebuild: false }); openSheet(q.get('sheet')); }), 0); else openSheet(q.get('sheet')); }
applyInsets(); ks.setView('entry', true);
// ---------- действия шкафа-купе ----------
const SETS = { rod: hIn => ({ split: 'h', pos: Math.max(300, hIn - 450), a: { fill: 'rod' }, b: { fill: null } }),
  shelves: hIn => { let n = { fill: null }; const top = Math.max(300, hIn - 450); for (let y = Math.floor((top - 200) / 350); y >= 1; y--) n = { split: 'h', pos: 350, a: { fill: null }, b: n }; return { split: 'h', pos: top, a: n, b: { fill: null } }; },
  drawers: hIn => ({ split: 'h', pos: Math.max(300, hIn - 450), a: { split: 'h', pos: 400, a: { fill: 'drawer' }, b: { split: 'h', pos: 380, a: { fill: 'rod' }, b: { fill: null } } }, b: { fill: null } }),
  shoes: hIn => ({ split: 'h', pos: Math.max(300, hIn - 450), a: { split: 'h', pos: 300, a: { fill: 'shoes' }, b: { fill: 'rod' } }, b: { fill: null } }) };
// действия шторок: перегородка и гардеробная — свои, общие (двери, секции, корпус, смена изделия) — у купе
function itemClick(d) {
  if (k.kind === 'kupe') return kupeClick(d);
  const it = k.item, done = (sheet, keep = true) => { kSync(); refresh(); if (sheet) openSheet(sheet, keep); return true; };
  if (k.kind === 'peregorodka') {
    if (d.ptrack) { it.track = d.ptrack; return done('shape'); }
    if (d.pside) { it.side = d.pside; return done('shape'); }
    if (d.pfixed !== undefined) { it.fixed = +d.pfixed; return done('shape'); }
    if (d.pn) { setPanels(it, +d.pn, kupeDecor()); return done('walls'); }
    if (d.kdoors) { setPanels(it, +d.kdoors, kupeDecor()); kupeSel = { door: 0, part: 0 }; return done('door'); }
    if (d.act === 'pApply') { const v = key => +($('sheetBody').querySelector(`input[data-pdim="${key}"]`) || {}).value;
      const w = Math.max(900, Math.min(6000, Math.round(v('w') || it.w))), wc = w !== it.w; it.w = w; it.h = Math.max(1800, Math.min(Math.min(3200, k.room.ceiling), Math.round(v('h') || it.h)));
      if (wc) setPanels(it, autoPanels(w), kupeDecor()); ks.viewSet = false; closeSheet(); return done(null); }
    if (d.ksec !== undefined || d.kset || d.kcorpus) return false;
    return kupeClick(d);   // деление и заполнение полотна, профиль, смена изделия
  }
  if (k.kind === 'garderob') {
    if (d.gshape) { it.shape = d.gshape; it.sections = []; for (const w of GAR.walls[it.shape]) it.sections.push(...garAutoWall(it, w)); ks.viewSet = false; return done('shape'); }
    if (d.act === 'gApply') { $('sheetBody').querySelectorAll('input[data-gwall]').forEach(i => { it.walls[i.dataset.gwall] = Math.max(900, Math.min(6000, Math.round(+i.value || it.walls[i.dataset.gwall]))); });
      const v = key => +($('sheetBody').querySelector(`input[data-gdim="${key}"]`) || {}).value;
      it.h = Math.max(1800, Math.min(Math.min(3200, k.room.ceiling), Math.round(v('h') || it.h))); it.d = Math.max(300, Math.min(700, Math.round(v('d') || it.d)));
      it.sections = []; for (const w of GAR.walls[it.shape]) it.sections.push(...garAutoWall(it, w)); ks.viewSet = false; closeSheet(); return done(null); }
    if (d.gauto) { it.sections = [...it.sections.filter(s => s.wall !== d.gauto), ...garAutoWall(it, d.gauto)]; return done('modules'); }
    if (d.gadd) { const ws = it.sections.filter(s => s.wall === d.gadd); it.sections.push({ wall: d.gadd, w: 600, inner: garPreset('shelves', it.h - it.plinth - 32) }); void ws; return done('modules'); }
    if (d.gdel) { const i = it.sections.map(s => s.wall).lastIndexOf(d.gdel); if (i >= 0 && it.sections.filter(s => s.wall === d.gdel).length > 1) it.sections.splice(i, 1); return done('modules'); }
    if (d.gset) { const s = it.sections[secSel]; if (s) s.inner = garPreset(d.gset, it.h - it.plinth - 32); return done('section'); }
    if (d.kdoors || d.ktpl || d.kfill || d.kprof) return false;
    return kupeClick(d);   // ширина секции, цвет ЛДСП, смена изделия
  }
  if (k.kind === 'raspashnoy') {
    const hIn = () => antOf(it).main - it.plinth - 32;
    if (d.rant !== undefined) { it.ant = d.rant === '1'; return done('shape'); }
    if (d.rtop) { it.h = d.rtop === 'ceil' ? k.room.ceiling : Math.min(it.h, k.room.ceiling - 100); ks.viewSet = false; return done(d.rtop === 'ceil' ? 'shape' : 'walls'); }
    if (d.act === 'rApply') { const v = key => +($('sheetBody').querySelector(`input[data-rdim="${key}"]`) || {}).value;
      const w = Math.max(600, Math.min(4800, Math.round(v('w') || it.w))), wc = w !== it.w; it.w = w;
      it.h = Math.max(1800, Math.min(Math.min(3200, k.room.ceiling), Math.round(v('h') || it.h))); it.d = Math.max(350, Math.min(700, Math.round(v('d') || it.d)));
      if (wc) autoSecs(it); ks.viewSet = false; closeSheet(); return done(null); }
    if (d.rdoors !== undefined) { const s = it.sections[+d.rdoors]; if (s) s.doors = d.n ? +d.n : s.doors === 2 ? 1 : 2; return done(sheetName); }
    if (d.rhinge) { const s = it.sections[secSel]; if (s) s.hinge = d.rhinge; return done('section'); }
    if (d.act === 'rEven') { autoSecs(it); return done('modules'); }
    if (d.act === 'rAdd') { if (it.sections.length < 12) { it.sections.push({ w: 500, doors: 1, hinge: 'R', inner: rasPreset('shelves', hIn()) }); const n = it.sections.length, w = Math.floor((it.w - (n + 1) * 16) / n);
      it.sections.forEach((s, i) => { s.w = i === n - 1 ? it.w - (n + 1) * 16 - w * (n - 1) : w; s.doors = s.w > 600 ? 2 : 1; }); } return done('modules'); }
    if (d.act === 'rDel') { if (it.sections.length > 1) { it.sections.pop(); const n = it.sections.length, w = Math.floor((it.w - (n + 1) * 16) / n);
      it.sections.forEach((s, i) => { s.w = Math.min(1100, i === n - 1 ? it.w - (n + 1) * 16 - w * (n - 1) : w); s.doors = s.w > 600 ? 2 : 1; }); } return done('modules'); }
    if (d.gset) { const s = it.sections[secSel]; if (s) s.inner = rasPreset(d.gset, hIn()); return done('section'); }
    if (d.rfacade) { k.materials = { ...k.materials, facadeLow: d.rfacade }; return done('colors'); }
    if (d.ksec !== undefined && d.kw) { const s = it.sections[+d.ksec]; s.w = Math.max(300, Math.min(1100, s.w + 50 * +d.kw)); return done(sheetName); }
    if (d.kdoors || d.ktpl || d.kfill || d.kprof) return false;
    return kupeClick(d);   // цоколь, цвет корпуса, смена изделия
  }
  if (k.kind === 'stellazh') {
    if (d.sfront) { it.fronts = d.sfront; return done('shape'); }
    if (d.smount) { it.mount = d.smount; return done('shape'); }
    if (d.sback !== undefined) { it.back = d.sback === '1'; return done('shape'); }
    if (d.splinth !== undefined) { it.plinth = +d.splinth; fixGrid(it); return done('walls'); }
    if (d.act === 'sApply') { const v = key => +($('sheetBody').querySelector(`input[data-sdim="${key}"]`) || {}).value;
      const w = Math.max(400, Math.min(4000, Math.round(v('w') || it.w))), h = Math.max(600, Math.min(Math.min(3000, k.room.ceiling), Math.round(v('h') || it.h)));
      if (w !== it.w) it.cols = autoCols(w); if (h !== it.h) it.rows = autoRows(h);
      it.w = w; it.h = h; it.d = Math.max(250, Math.min(600, Math.round(v('d') || it.d))); fixGrid(it); ks.viewSet = false; closeSheet(); return done(null); }
    if (d.scols) { it.cols += +d.scols; fixGrid(it); return done('modules'); }
    if (d.srows) { it.rows += +d.srows; fixGrid(it); return done('modules'); }
    if (d.act === 'sAuto') { it.cols = autoCols(it.w); it.rows = autoRows(it.h - it.plinth); fixGrid(it); return done('modules'); }
    if (d.rfacade) { k.materials = { ...k.materials, facadeLow: d.rfacade }; return done('colors'); }
    if (d.kcorpus || d.act === 'pickKind') return kupeClick(d);
    return false;
  }
  return false;
}
function kupeClick(d) {
  const it = k.item, done = (sheet, keep = true) => { kSync(); refresh(); if (sheet) openSheet(sheet, keep); return true; };
  const ins = () => it.doors.list[kupeSel.door] || it.doors.list[0];
  if (d.kmount) { it.mount = d.kmount; it.sides = d.kmount === 'niche' ? { L: 'wall', R: 'wall' } : d.kmount === 'corner' ? { L: 'wall', R: 'panel' } : { L: 'panel', R: 'panel' };
    it.top = d.kmount === 'free' ? 'roof' : 'ceiling'; if (d.kmount === 'free') it.h = Math.min(it.h, k.room.ceiling - 100); setSections(it, it.sections.length); ks.viewSet = false; return done('shape'); }
  if (d.ktop) { it.top = d.ktop; setSections(it, it.sections.length); return done('walls'); }
  if (d.kside) { it.sides[d.kside] = it.sides[d.kside] === 'wall' ? 'panel' : 'wall'; setSections(it, it.sections.length); return done('walls'); }
  if (d.kplinth !== undefined) { it.plinth = +d.kplinth; return done('walls'); }
  if (d.act === 'kApply') { const v = key => +($('sheetBody').querySelector(`input[data-kdim="${key}"]`) || {}).value;
    const w = Math.max(900, Math.min(4800, Math.round(v('w') || it.w))), h = Math.max(1800, Math.min(3200, Math.round(v('h') || it.h))), dd = Math.max(400, Math.min(800, Math.round(v('d') || it.d)));
    const wChanged = w !== it.w; it.w = w; it.h = h; it.d = dd;
    const fm = key => { const x = Math.round(v(key) || 0); return x >= 10 ? Math.min(50, x) : 0; };
    it.fill = { L: it.sides.L === 'wall' ? fm('fL') : 0, R: it.sides.R === 'wall' ? fm('fR') : 0 };
    if (wChanged) { setDoors(it, autoDoors(w), kupeDecor()); setSections(it, it.doors.n); } else setSections(it, it.sections.length);
    ks.viewSet = false; closeSheet(); return done(null); }
  if (d.ksec !== undefined && d.kw) { const s = it.sections[+d.ksec]; s.w = Math.max(300, Math.min(1500, s.w + 50 * +d.kw)); return done(sheetName); }
  if (d.act === 'kSecAdd') { if (it.sections.length < 8) setSections(it, it.sections.length + 1); return done('modules'); }
  if (d.act === 'kSecDel') { if (it.sections.length > 1) { it.sections.pop(); setSections(it, it.sections.length); } return done('modules'); }
  if (d.act === 'kSecEven') { setSections(it, it.sections.length); return done('modules'); }
  if (d.act === 'kSecAlign') { alignToDoors(it); return done('modules'); }
  if (d.ksample && SAMPLES[d.ksample]) { k.item = sanitizeKupe(SAMPLES[d.ksample].make(k.room, kupeDecor()), k.room, kupeDecor()); ks.viewSet = false; closeSheet(); return done(null); }
  if (d.kcorpus) { k.materials = { ...k.materials, corpus: d.kcorpus }; return done('colors'); }
  if (d.kprof) { it.doors.profile = d.kprof; return done('colors'); }
  if (d.kdoors) { setDoors(it, +d.kdoors, kupeDecor()); kupeSel = { door: 0, part: 0 }; return done('door'); }
  if (d.ktpl) { const dr = ins(), old = dr.parts; dr.tpl = d.ktpl; dr.parts = KUPE.tpls[d.ktpl].map((f, j) => ({ f, fill: (old[j] || old[0]).fill })); kupeSel.part = 0; return done('door'); }
  if (d.kpart !== undefined) { kupeSel.part = +d.kpart; openSheet('door', true); render2d(); return true; }
  if (d.kfill) { const dr = ins(); dr.parts[Math.min(kupeSel.part, dr.parts.length - 1)].fill = d.kfill; return done('door'); }
  if (d.act === 'kFillAll') { const dr = ins(); it.doors.list = it.doors.list.map(() => ({ tpl: dr.tpl, parts: dr.parts.map(p => ({ ...p })) })); return done('door'); }
  if (d.kset) { const L = lay.modules[secSel]; if (L) { it.sections[secSel].inner = SETS[d.kset](L.h - KUPE.T); } return done('section'); }
  if (d.act === 'pickKind') { closeSheet(); showPlates(); return true; }
  return false;
}
// ---------- выбор изделия (плитки) и «мой проект на этом телефоне» ----------
var saveT = 0;
function saveLast() { clearTimeout(saveT); if (!kindChosen) return; saveT = setTimeout(async () => { try {
  const sum = ITEMS[k.kind] ? ITEMS[k.kind].sum(k.item) : `Кухня · ${SHAPES[k.shape]} · ${k.room.walls.A}`;
  localStorage.setItem('w24-kons-last', JSON.stringify({ t: Date.now(), sum, p: await pack(projectState()) })); } catch { } }, 1500); }
function showPlates() {
  const el = $('plates'); let last = null; try { last = JSON.parse(localStorage.getItem('w24-kons-last') || 'null'); } catch { }
  const tiles = [['kitchen', 'Кухня', 'прямая, Г, П, остров', '<rect x="8" y="10" width="44" height="9" rx="1"/><rect x="8" y="24" width="44" height="18" rx="1"/><path d="M22 24v18M37 24v18"/>'],
    ['kupe', 'Шкаф-купе', 'в нишу или у стены', '<rect x="14" y="8" width="32" height="38" rx="1"/><path d="M30 8v38M19 16l6-6M19 22l9-9"/>'],
    ['raspashnoy', 'Распашной шкаф', 'до потолка, с антресолью', '<rect x="12" y="8" width="36" height="38" rx="1"/><path d="M12 14h36M24 14v32M36 14v32"/>'],
    ['peregorodka', 'Перегородка-купе', 'межкомнатная, в проём', '<path d="M8 8h44M8 46h44M14 8v38M26 8v38M38 8v38"/>'],
    ['garderob', 'Гардеробная', 'линия, угол Г, П', '<path d="M10 8v38M50 8v38M10 22h14M24 8v38M36 8v38M36 30h14"/>'],
    ['stellazh', 'Стеллаж', 'открытый или с дверцами', '<rect x="12" y="8" width="36" height="38"/><path d="M24 8v38M36 8v38M12 21h36M12 33h36"/>']];
  el.innerHTML = `<div class="pl-in"><div class="pl-firm">${esc(k.firm && k.firm.name ? k.firm.name + ' · конструктор' : 'Конструктор мебели')}</div><h1>Что будем собирать?</h1><p>Размеры, цвета и цена — на следующих шагах. Можно сменить потом.</p>
    <div class="pl-grid">${tiles.map(([kind, n, sub, ic]) => `<button class="pl-tile" ${kind ? `data-kind="${kind}"` : 'disabled'}><svg viewBox="0 0 60 54" fill="none" stroke="currentColor" stroke-width="2.4">${ic}</svg><b>${n}</b><span>${sub}</span></button>`).join('')}</div>
    ${last && last.p ? `<div class="pl-sec">Продолжить</div><button class="pl-last" data-last="1"><span class="pl-ic"></span><span><b>Мой проект на этом телефоне</b><small>${esc(last.sum || '')}</small></span><i>›</i></button>` : ''}</div>`;
  el.hidden = false; ks.paused = true;   // пока выбирают изделие — 3D не рисуем (бережём телефон)
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.last) { location.hash = 'p=' + last.p; location.reload(); return; }
    if (!b.dataset.kind) return;
    showObr(b.dataset.kind); };
}
// шаг 2 (макет А2): образцы изделия с обложками (рендеры конструктора) и «Начать с пустого»
function showObr(kind) {
  const el = $('plates'), list = OBRAZCY[kind] || [], name = ITEMS[kind] ? ITEMS[kind].name : 'Кухня';
  el.innerHTML = `<div class="pl-in"><button class="pl-back" data-back="1">‹ Все изделия</button><h1>${esc(name)}</h1><p>Начните с образца — размеры, цвета и наполнение поменяете потом. Цена посчитается сразу.</p>
    <div class="pl-obr">${list.map(s => `<button class="pl-card" data-obr="${s.id}"><span class="pl-img"><img src="${coverOf(kind, s.id)}" alt="" loading="lazy" onerror="this.remove()"></span><b>${esc(s.name)}</b><small>${esc(s.sub)}</small></button>`).join('')}</div>
    <button class="pl-empty" data-empty="1">Начать с пустого</button></div>`;
  el.hidden = false; ks.paused = true; el.scrollTop = 0;
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.back) { showPlates(); return; }
    if (b.dataset.obr || b.dataset.empty) startKind(kind, b.dataset.obr || null); };
}
function startKind(kind, obrId) {
  // кухня из другого изделия — через перезагрузку (как раньше), образец — параметром obr
  if (kind === 'kitchen' && k.kind !== 'kitchen') { const s = new URLSearchParams(location.search); s.set('kind', 'kitchen'); if (obrId) s.set('obr', obrId); else s.delete('obr'); location.href = location.pathname + '?' + s.toString(); return; }
  const el = $('plates'); kindChosen = true; el.hidden = true; ks.paused = view !== '3d';
  const s = obrId ? findObr(kind, obrId) : null;
  if (kind === 'kitchen') { if (s) { applyKitchenObr(k, s); autoLayout(k); k.upManual = {}; curWall = wallsOf(k)[0]; } }
  else if (s || kind !== k.kind || obrId === null) initKind(kind, s ? s.make(k.room, kupeDecor()) : undefined);
  ks.viewSet = false; selRef = null; refresh(); saveLast();
}
if (q.get('km') === 'inside') wallMode = 'inside';
if (!kindChosen) showPlates();
if (!LINK_ST && OBRAZCY[q.get('obrs')]) showObr(q.get('obrs'));   // ?obrs=<вид> — сразу шаг образцов (ссылка «образцы шкафов-купе»)
window.__k = { k, lay: () => lay, price: () => price, ks, shareUrl, cfg: CFG, project: () => projectState(), obr: (kind, id) => startKind(kind, id) };
// ---------- «Отправить мастеру» → leadSend с полем kons ----------
function dev() { const key = 'w24-dev'; let v = ''; try { v = localStorage.getItem(key) || ''; if (!v) { v = 'd' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem(key, v); } } catch { v = 'd' + Math.random().toString(36).slice(2, 14); } return v; }
// текст согласия — тот же, что на странице заявки /z/ (утверждён Кириллом 30.11)
function consentText() { if (MULTI) return CFG && CFG.consent && typeof CFG.consent.text === 'string' ? CFG.consent.text.slice(0, 3000) : 'Текст согласия загружается — попробуйте чуть позже.'; return consentText1(); }
function consentText1() { const I = k.firm || {}, n = I.name || 'компания'; return 'Нажимая «Отправить», я соглашаюсь, что ' + n + (I.inn ? ', ИНН ' + I.inn : '') + (I.addr ? ', адрес ' + I.addr : '') + ' получит мои имя, телефон, фото и описание заказа и использует их только чтобы связаться со мной и рассчитать заказ. Данные не передаются другим. Отозвать согласие — по телефону фирмы' + (I.phone ? ' ' + I.phone : '') + '.'; }
const ERR_MULTI = { consent_draft: 'Скоро: отправка нескольким фирмам — текст согласия ещё утверждается.', city: 'Выберите город ещё раз — список обновился.', nofirms: 'В вашем городе сейчас нет фирм, принимающих заявки.', consent: 'Нужно согласие на обработку данных.', empty: 'Заполните имя и телефон.', kons: 'Проект не прочитался — обновите страницу и попробуйте ещё раз.', off: 'Сейчас заявки не принимаются — попробуйте позже.', often: 'Слишком много заявок с этого телефона или устройства за сутки.' };
let SENT_N = 0;
const ERR = { often: 'Слишком много заявок с этого телефона или устройства за сутки. Позвоните в компанию.', big: 'Проект получился слишком большим — уберите часть наполнения и попробуйте ещё раз.', consent: 'Нужно согласие на обработку данных.', empty: 'Заполните имя и телефон.', link: 'Ссылка не работает — позвоните в компанию.', lic: 'Компания сейчас не принимает заявки через эту страницу — позвоните им.', save: 'Не получилось сохранить — попробуйте чуть позже.' };
$('sheetBody').addEventListener('click', e => { if (e.target.id === 'sConsLink') { e.preventDefault(); const t = $('sConsText'); t.textContent = consentText(); t.hidden = !t.hidden; } });
let SENDING = false;
$('sheetBody').addEventListener('submit', async e => {
  if (e.target.id !== 'sendForm') return; e.preventDefault(); if (SENDING) return;
  const err = t => { const x = $('sErr'); x.hidden = !t; x.textContent = t || ''; };
  const nm = $('sNm').value.trim(), tel = $('sTel').value.trim(); err('');
  if (!nm) { err('Напишите, как к вам обращаться.'); $('sNm').focus(); return; }
  if (tel.replace(/\D/g, '').length < 10) { err('Телефон — с кодом, минимум 10 цифр.'); $('sTel').focus(); return; }
  if (!$('sCons').checked) { err('Нужно согласие на обработку данных — поставьте галочку.'); return; }
  if (MULTI && !(CFG && CFG.consent && CFG.consent.text)) { err('Текст согласия ещё не загрузился — попробуйте через минуту.'); return; }
  const project = projectState();
  if (JSON.stringify(project).length > 20000) { err(ERR.big); return; }
  // строки расчёта для пробной сметы фирмы (цена — клиентская из konsCfg; цен не показывают — без цены)
  const r2 = x => Math.round(x * 100) / 100;
  let lines = price && !price.multi ? [...price.lines.map(l => ({ g: l.g, name: l.name, qty: r2(l.qty), unit: l.u, price: l.price })), ...price.missingLines]
    : (r => [...r.lines.filter(l => l.g !== 'work').map(l => ({ g: l.g, name: l.name, qty: r2(l.qty), unit: l.u })), ...r.missingLines])(ITEMS[k.kind] ? ITEMS[k.kind].price(k, lay, ONE_P, decors) : computePrice(k, lay, ONE_P, decors));
  lines = lines.slice(0, 200).map(l => ({ ...l, name: String(l.name).slice(0, 120) }));
  if (JSON.stringify({ project, lines }).length > 20000) lines = undefined;
  SENDING = true; const go = $('sGo'); go.disabled = true; go.textContent = 'Готовим лист…';
  try {
    const sheet = await makeSheetJpeg({ k, lay, price, decors, ks }, 600 * 1024);
    go.textContent = 'Отправляю…';
    const ws = wallsOf(k), W = k.room.walls, I = ITEMS[k.kind];
    const body = { action: MULTI ? 'leadSendMulti' : 'leadSend', ...(FIRM ? { firm: FIRM } : {}), ...(MULTI ? { city: cityKey(), consentV: CFG.consent.v, tok: TOK } : {}), name: nm, phone: tel, kind: I ? I.leadKind : 'Кухня',   // вид заявки — из списка сервера (Кухня/Шкаф/Гардероб/Другое)
      size: I ? I.listSub(k.item) : SHAPES[k.shape] + ' · ' + ws.filter(w => w !== 'I').map(w => W[w]).join(' × ') + ' мм',
      budget: price ? `${price.ot}–${price.do}` : '', text: '3D-проект из конструктора № ' + k.project.no + (I ? ' (' + I.name.toLowerCase() + ')' : ' (модулей: ' + k.modules.length + ')'),
      photos: [], sketch: '', consent: true, site: $('sSite').value, dev: dev(),
      kons: { v: 1, project, priceFrom: price ? price.ot : null, priceTo: price ? price.do : null, ...(lines ? { lines } : {}), sheetPng: sheet, link: await shareUrl() } };
    const j = await fetch(URLS, { method: 'POST', body: JSON.stringify(body) }).then(r => r.json());
    SENDING = false;
    if (MULTI) await refreshTok();   // токен одноразовый — берём новый
    if (j && j.ok) { SENT_N = Math.max(1, Math.min(3, +j.sent || 1)); openSheet('sent'); return; }
    if (MULTI && j && ERR_MULTI[j.error]) { go.disabled = false; go.textContent = 'Отправить'; err(ERR_MULTI[j.error]); return; }
    go.disabled = false; go.textContent = 'Отправить';
    if (j && j.error === 'off') { err('Сейчас заявки не принимаются. Позвоните' + (j.tel ? ' ' + j.tel : ' по телефону фирмы') + '.'); return; }
    err(j && j.error === 'busy' ? (j.msg || 'Сейчас много заявок — позвоните по телефону фирмы.') : (ERR[j && j.error] || 'Не отправилось. Проверьте интернет и попробуйте ещё раз.'));
  } catch (x) { SENDING = false; go.disabled = false; go.textContent = 'Отправить'; err('Не отправилось. Проверьте интернет и попробуйте ещё раз.'); console.warn(x); }
});
async function refreshTok() { if (!MULTI || !URLS || !CITY) return; try { const j = await fetch(api('action=konsCfgCity&city=' + encodeURIComponent(cityKey())), { cache: 'no-cache' }).then(r => r.json()); if (j && j.ok) TOK = String(j.tok || ''); } catch { } }
// ---------- свежий ответ фирмы (stale-while-revalidate) ----------
function applyCfg() {
  deriveCfg(); setFirm(); pickMaterials(); fixKupeDecors(); ks.decors = decors; refresh();
  if (sheetName === 'colors' || sheetName === 'send') openSheet(sheetName, true);
}
async function loadCfg() {
  if (!URLS) { window.__cfgState = CFG_STATE; return; }
  if (MULTI && !CITY) { window.__cfgState = CFG_STATE; return; }
  if (!CFG) { CFG_STATE = 'loading'; refresh({ rebuild: false }); }
  let j = null, err = '';
  const want = cityKey();
  try { j = await fetch(api(MULTI ? 'action=konsCfgCity&city=' + encodeURIComponent(want) : 'action=konsCfg'), { cache: 'no-cache' }).then(r => r.json()); if (!j || !j.ok) { err = (j && j.error) || 'cfg'; j = null; } }
  catch { err = 'net'; }
  if (MULTI && want !== cityKey()) return;   // пока ждали — клиент выбрал другой город
  if (MULTI && j) { TOK = String(j.tok || ''); delete j.tok; }   // токен не хранится и не сравнивается — он новый на каждый запрос
  if (MULTI && err === 'city') { CITY = null; try { localStorage.removeItem('w24-kons-city'); } catch { } lsDel(CKEY); CFG = null; applyCfg(); openSheet('city'); window.__cfgState = 'error'; return; }
  if (j) {
    const same = CFG && JSON.stringify(CFG) === JSON.stringify(j);
    lsSet(CKEY, JSON.stringify({ t: Date.now(), f: FKEY, cfg: j }));
    CFG_STATE = 'fresh'; CFG_ERR = '';
    if (!same) { CFG = j; applyCfg(); window.__cfgApplied = (window.__cfgApplied || 0) + 1; }
    if (CFG.on === false) toast('Фирма сейчас не принимает заявки — позвоните' + (k.firm.phone ? ' ' + k.firm.phone : ''));
  } else if (err === 'link') {          // такой фирмы нет — сохранённое не показываем
    lsDel(CKEY); CFG = null; CFG_ERR = 'link'; CFG_STATE = 'error'; applyCfg(); toast('Ссылка фирмы не работает — цены и отправка недоступны');
  } else {                              // сервер не ответил — остаётся сохранённое (если оно не старше суток)
    CFG_ERR = err; CFG_STATE = 'error'; if (!CFG) refresh({ rebuild: false });
  }
  window.__cfgState = CFG_STATE;
}
// общий конструктор: список городов (сохраняем на сутки), выбор города
async function loadCities() {
  try { const c = JSON.parse(lsGet('w24-kons-cities') || 'null'); if (c && Array.isArray(c.cities) && Date.now() - c.t < DAY) CITIES = c.cities; } catch { }
  if (!URLS) { CITIES = CITIES || []; return; }
  try { const j = await fetch(api('action=konsCity'), { cache: 'no-cache' }).then(r => r.json());
    if (j && j.ok && Array.isArray(j.cities)) { CITIES = j.cities.filter(c => c && typeof c.k === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(c.k) && typeof c.n === 'string').slice(0, 300).map(c => ({ k: c.k, n: c.n.slice(0, 60) }));
      lsSet('w24-kons-cities', JSON.stringify({ t: Date.now(), cities: CITIES })); } } catch { }
  if (!CITIES) CITIES = [];
  if (CITY && !CITIES.some(c => c.k === CITY.k)) { CITY = null; CFG = null; applyCfg(); }
}
function setCity(c) {
  CITY = { k: c.k, n: c.n }; try { localStorage.setItem('w24-kons-city', JSON.stringify(CITY)); } catch { }
  FKEY = 'CITY-' + CITY.k; CKEY = 'w24-kons-city-' + CITY.k;
  const cc = readCfgCache(); CFG = cc && Date.now() - cc.t < DAY ? cc.cfg : null; CFG_STATE = CFG ? 'cache' : 'none';
  applyCfg(); window.__cfgDone = loadCfg();
}
// для снимков: ?city=… — выбрать город сразу
if (MULTI && q.get('city') && /^[A-Za-z0-9_-]{1,40}$/.test(q.get('city'))) { CITY = { k: q.get('city'), n: q.get('city') }; FKEY = 'CITY-' + CITY.k; CKEY = 'w24-kons-city-' + CITY.k; }
window.__cfgDone = MULTI ? loadCities().then(() => { if (CITY && CITIES) { const c = CITIES.find(x => x.k === CITY.k); if (c) CITY.n = c.n; } refresh({ rebuild: false }); if (!CITY) { if (!(q.has('snap') && q.get('sheet'))) openSheet('city'); return; } return loadCfg(); }) : loadCfg();
const L = $('loader'); if (q.has('snap')) L.remove(); else { L.style.opacity = 0; setTimeout(() => L.remove(), 450); }
window.__ready = true;
